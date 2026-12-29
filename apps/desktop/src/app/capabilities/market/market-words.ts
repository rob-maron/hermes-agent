import { searchText } from '../catalog/catalog-data'

const words = (text: string) => new Set(text.split(' '))
const connecting = words(
  'a about also am an and any are as at be been but by can could did do does for from had has have he her his how i if in ' +
    'instead into is it its me my not now of on or our out please rather she should so than thank thanks that the their ' +
    'them then there these they this those to up us was we were what when where which while who why will with would you your'
)
const asking = words(
  'able add build building create creating figure find finding generate get getting give go got help know learn let like ' +
    'looking make making need set show start take tell try trying turn use using want work working'
)
const vague = words(
  'actually anything beautiful best better easily easy everything fast free good great just kind lot love many maybe more ' +
    'most new nice only perfect pretty quick quickly really simple simply some something stuff thing things very way ways well'
)
// After one of these, an asking word is a thing: "a figure", "my help desk".
const article = words('a an my our the your')
// They look like a form of another word, such as "new", but mean something else.
const whole = words('accounting canvas lens marketing news')

const escaped = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** A word and its other forms: the letters they all start with, and the endings each may have. */
function wordForms(word: string): [start: string, endings: string] {
  if (!/^[a-z]{3,}$/.test(word) || whole.has(word)) {
    return [word, '']
  }
  const part = (pattern: RegExp) => pattern.exec(word)?.[1] ?? ''
  const added = 'ed|ers?|ors?|ings?'
  const verb = part(/^(.{3,}at)(?:e|ing|ions?|ors?)$/)
  if (verb) {
    return [verb, `(?:es?|ions?|${added})`]
  }
  const y = part(/^(.+[^aeiou])y$/) || part(/^(.+[^aeiou])ies$/)
  if (y) {
    return [y, '(?:y|ies?)']
  }
  const silent = part(/^(.{3,}[^e])e$/)
  if (silent) {
    return [silent, `(?:es?|${added}${silent.endsWith('iz') ? '|ations?' : ''})`]
  }
  const doing = part(/^(.*[aeiouy].*)ings?$/).replace(/([^aeiou])\1$/, '$1')
  if (doing.length > 2) {
    return [doing, `${doing.at(-1)}?(?:es?|s|${added})?`]
  }
  const thing = part(/^(.{3,}(?:ch|sh|ss|x|z))es$/) || part(/^(.{2,}[^as])s$/) || word
  const twice = thing.at(-1)
  return thing.length > 3 ? [thing, `${twice}?(?:e?s|${added})?`] : [thing, `(?:s|${twice}(?:ed|ers?|ings?))?`]
}

const unspaced = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]/u

/** Finds words next to each other, in any of their forms, and not inside another: "past" is not in "paste". */
export function findWords(...phrase: string[]) {
  const forms = phrase.map(wordForms)
  const words = forms.map(([start, endings]) => escaped(start) + endings).join('[^\\p{L}\\p{N}]+')
  const end = '(?![\\p{L}\\p{M}\\p{N}])'
  const other = [...whole].filter(word => !phrase.includes(word)).join('|')
  const pattern = phrase.some(word => unspaced.test(word))
    ? escaped(phrase.join(' '))
    : `(?<![\\p{L}\\p{M}\\p{N}])(?!(?:${other})${end})${words}${end}`
  const once = new RegExp(pattern, 'u')
  const every = new RegExp(pattern, 'gu')
  // Most texts have none of the letters, and checking for those is much faster.
  const possible = (text: string) => forms.every(([start]) => text.includes(start))
  return {
    isIn: (text: string) => possible(text) && once.test(text),
    count: (text: string) => (possible(text) ? (text.match(every)?.length ?? 0) : 0)
  }
}

export interface TaskWord {
  /** Words such as "make" or "best" ask for something without saying what. */
  filler: boolean
  /** The same for every form of the word. */
  key: string
  /** Where it was typed, to tell which words were next to each other. */
  place: number
  word: string
}

/** The words of a request, without the small ones that only connect the others. */
export function taskWords(query: string): TaskWord[] {
  // A hyphen makes one thing of its words, as in "to-do" or "sign-up". So does starting with "to do".
  const typed = query
    .trim()
    .replace(/^to do\b/i, 'to-do')
    // "3-D" is "3D".
    .replace(/\b(\d)-d\b/gi, '$1d')
    .split(/\s+/)
    .flatMap(part => {
      const parts = searchText(part).split(' ')
      return parts.map(word => ({
        fixed: parts.length > 1,
        word: word
          .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}+#]+$/gu, '')
          .replace(/n['’]t$|['’](?:d|ll|m|re|s|ve)$/, '')
          .replace(/['’]/g, '')
      }))
    })
  const kept = new Map<string, TaskWord>()
  typed.forEach(({ fixed, word }, i) => {
    if (!word || (!fixed && connecting.has(word))) {
      return
    }
    const key = wordForms(word).join('')
    const filler = !fixed && (vague.has(word) || (asking.has(word) && !(i && article.has(typed[i - 1].word))))
    if (!kept.has(key) && kept.size < 12) {
      kept.set(key, { filler, key, place: i, word })
    }
  })
  const task = [...kept.values()]
  // "Make it better" has no other words to go by.
  return task.some(({ filler }) => !filler) ? task : task.map(word => ({ ...word, filler: false }))
}

// A question that opens with one of these adds to the last one.
const joining = words('add also and but except for from in into on only or using with without')

/** Whether a follow-up narrows the task, as in "on my mac", instead of starting another. */
export const refinesTask = (query: string) =>
  joining.has(searchText(query).split(' ')[0]) || taskWords(query).filter(({ filler }) => !filler).length < 2
