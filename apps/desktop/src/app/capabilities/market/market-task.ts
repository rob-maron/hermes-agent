import { type CatalogEntry, searchText } from '../catalog/catalog-data'
import { filterCatalog, queryCatalog, sortCatalog } from '../catalog/catalog-query'

import { findWords, refinesTask, type TaskWord, taskWords } from './market-words'

// Some registries put whole paragraphs in the name field. Rank only names
// that fit the same budget we use for the model's catalog.
export const nameLimit = 100
export const hasListingName = (entry: CatalogEntry) => (entry.title ?? entry.name).length <= nameLimit

const coreWords = (query: string) =>
  taskWords(query)
    .filter(({ filler }) => !filler)
    .map(({ word }) => word)

/** The words that name the task, so "I want to review a pull request" is "review pull request". */
export const taskQuery = (query: string) => coreWords(query).join(' ')

/** Whether a text has every word that names the task, in any form. */
export function taskMatcher(query: string) {
  const task = coreWords(query).map(word => findWords(word))
  return (text: string) => task.length > 0 && task.every(({ isIn }) => isIn(text))
}

/** How much of the best match a listing has to cover. */
const enough = 0.6
/** What words like "make" and "best" count for, next to 1 for those that name the task. */
const fillerWeight = 0.05
/** What the words around Latin ones count for in another script, where the Latin ones are names. */
const aroundNames = 0.3
/** What the words of earlier questions count for when the newest one narrows them. */
const continued = 0.5
/** For words that are next to each other in the request and in the listing. */
const together = 0.25
/** For a name that has the whole task. */
const complete = 0.3
/** For a name that is the task, or its telling word, as "Blender" is for "3D models in Blender". */
const calledFor = 0.4

/** What a word is worth in a listing's text, next to 1 in its name. It is worth more the more often it
 *  comes up for the length of the text, so what a tool is for beats a passing mention (as in BM25). */
const worthInText = (count: number, length: number) => (count ? 0.3 + (0.6 * count) / (count + 0.3 + 0.9 * length) : 0)

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0)

/** The words to look for and how much each says about the task: the fewer names have it, the more. */
function taskTerms(names: string[], query: string, earlier: string[]) {
  const newest = taskWords(query)
  const seen = new Set(newest.map(({ key }) => key))
  const before = earlier.flatMap(taskWords).filter(({ filler, key }) => !filler && !seen.has(key) && seen.add(key))
  // A new task only uses the last one to break ties.
  const share = refinesTask(query) ? continued : 0.001
  const latin = ({ filler, word }: TaskWord) => !filler && /^[\p{Script=Latin}\p{N}+#.]+$/u.test(word)
  const mixed = newest.some(latin)
  return [...newest.map(word => ({ ...word, share: 1 })), ...before.map(word => ({ ...word, share }))]
    .map(term => {
      const found = findWords(term.word)
      const hits = new Set(names.flatMap((name, i) => (found.isIn(name) ? [i] : [])))
      // Rarer than one name in a thousand says no more about the task.
      const rarity = Math.log(1 + names.length / Math.max(hits.size, names.length / 1000, 1))
      const role = term.filler ? fillerWeight : mixed && !latin(term) ? aroundNames : 1
      return { ...term, found, hits, weight: rarity * term.share * role }
    })
    .sort((a, b) => b.weight - a.weight)
}

type Term = ReturnType<typeof taskTerms>[number]

/** The listings with enough of the task anywhere in them, and those named for a telling word of it. */
function covering(entries: CatalogEntry[], task: Term[], telling: Set<number>) {
  const total = sum(task.map(({ weight }) => weight))
  const covered = new Map<number, number>()
  let best = 0
  entries.forEach((entry, i) => {
    let weight = 0
    let left = total
    for (const term of task) {
      left -= term.weight
      if (term.hits.has(i) || term.found.isIn(entry.search)) {
        weight += term.weight
      } else if (weight + left < best * enough && !telling.has(i)) {
        return
      }
    }
    if (weight) {
      best = Math.max(best, weight)
      covered.set(i, weight)
    }
  })
  return [...covered].flatMap(([i, weight]) => (weight >= best * enough || telling.has(i) ? [i] : []))
}

export interface TaskMatch {
  /** A follow-up that narrows the task: this listing has words of both. */
  continues: boolean
  entry: CatalogEntry
  /** How much of the task its name has, from 0 to 1. */
  named: number
  score: number
}

/** Ranks listings by how much of a request they cover, best first and in feed order when equal. The
 *  `earlier` questions of a conversation, newest first, count for less. */
export function rankTask(entries: CatalogEntry[], query: string, earlier: string[] = []): TaskMatch[] {
  const names = entries.map(entry => (hasListingName(entry) ? entry.searchNames[0] : ''))
  const terms = taskTerms(names, query, earlier)
  const task = terms.filter(({ filler }) => !filler)
  const total = sum(task.map(({ weight }) => weight))
  const known = task.filter(({ hits }) => hits.size)
  const telling = new Set(known.filter(({ weight }) => weight > known[0].weight * 0.9).flatMap(({ hits }) => [...hits]))
  const asked = task.filter(({ share }) => share === 1)
  const before = task.filter(({ share }) => share === continued)
  const pairs = asked.flatMap(first =>
    asked
      .filter(({ place }) => place === first.place + 1)
      .map(next => ({ found: findWords(first.word, next.word), weight: first.weight + next.weight }))
  )
  const usualLength = sum(entries.map(({ search }) => search.length)) / entries.length
  return covering(entries, task, telling)
    .map(i => {
      const { search } = entries[i]
      const inText = ({ found }: Pick<Term, 'found'>) => worthInText(found.count(search), search.length / usualLength)
      const has = ({ found, hits }: Term) => hits.has(i) || found.isIn(search)
      const inName = terms.filter(({ hits }) => hits.has(i))
      const missing = task.filter(({ hits }) => !hits.has(i))
      const named = sum(inName.map(({ filler, weight }) => (filler ? 0 : weight)))
      const covered =
        sum(inName.map(({ weight }) => weight)) +
        sum(missing.map(term => term.weight * inText(term))) +
        together * sum(pairs.map(pair => pair.weight * (pair.found.isIn(names[i]) ? 1 : inText(pair))))
      const only = names[i].split(' ').length === inName.length && (inName.length === 1 || !missing.length)
      const bonus = only && telling.has(i) ? calledFor : missing.length ? 0 : complete
      return {
        continues: before.some(has) && asked.some(has),
        entry: entries[i],
        named: named / total,
        score: covered / total + bonus
      }
    })
    .sort((a, b) => b.score - a.score)
}

/** `queryCatalog` for Hermes Market, whose search invites whole requests instead of keywords. Every
 *  wording of a task gets the same results, best first. */
export function queryMarket(...args: Parameters<typeof queryCatalog>) {
  const [visible, facets, query, isInstalled, kind, sort] = args
  const literal = queryCatalog(...args)
  const words = taskWords(query)
  if (!/\S\s+\S/.test(query) || !words.length) {
    return literal
  }
  const phrase = searchText(query)
  // Leaving out small words can lose a meaning, as in "speech to text". Names with the typed words lead then.
  const shortened = words.length < phrase.split(' ').length
  const typed = literal.filter(entry =>
    entry.searchNames.some(name => (shortened ? name.includes(phrase) : name === phrase))
  )
  // The order applies within broad levels of relevance, as in the full catalogs.
  const byRelevance = sort === 'relevance' || sort === 'discover'
  const levels = new Map<number, CatalogEntry[]>()
  const names = new Set<string>()
  for (const { entry, score } of rankTask(filterCatalog(visible, facets, '', isInstalled, kind), query)) {
    const [name] = entry.searchNames
    // Many listings share a name, and they shouldn't fill the first row.
    const level = Math.round((byRelevance && names.has(name) ? score - together : score) * 5)
    names.add(name)
    levels.set(level, [...(levels.get(level) ?? []), entry])
  }
  const ranked = [...levels].sort(([a], [b]) => b - a).flatMap(([, rows]) => sortCatalog(rows, sort, kind))
  return [...new Set([...typed, ...ranked, ...literal])]
}
