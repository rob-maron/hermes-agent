import { memoArgs } from '@/lib/memo-args'
import type { SkillInfo } from '@/types/hermes'

import { type CatalogEntry, catalogLabel } from '../catalog/catalog-data'
import type { OwnedSkill } from '../catalog/skill-catalog'
import { categoryKey, categoryLabel, skillCategoryGrouping } from '../catalog/skills-category-groups'
import { taskMatcher } from '../market/market-task'

export type YourOrigin = 'own' | 'community' | 'builtIn'

export const YOUR_ORIGINS: YourOrigin[] = ['own', 'community', 'builtIn']

export interface YourSkill {
  entry: CatalogEntry
  /** The installed skill; null in the moment before the agent's list has it. */
  info: SkillInfo | null
  name: string
  category: ReturnType<typeof yourCategory>
  origin: YourOrigin
  uses: number
  locked: boolean
  search: string
}

function originOf(entry: CatalogEntry): YourOrigin {
  if (entry.source === 'built-in') {
    return 'builtIn'
  }

  return entry.source === 'local' ? 'own' : 'community'
}

export function yourCategory(folder: string | null | undefined) {
  const value = folder?.trim() ?? ''
  const key = categoryKey(value)

  return key && key !== 'uncategorized' ? { key, label: categoryLabel(value) } : null
}

function yourSkill({ entry, skill }: OwnedSkill): YourSkill {
  const category = yourCategory(entry.category)
  // Title-case slugs only. Keep the author's own spelling for everything else.
  const name = /^[a-z0-9]+(?:[-_.][a-z0-9]+)*$/.test(entry.name) ? catalogLabel(entry.name.replaceAll('.', '-')) : entry.name

  return {
    category,
    entry,
    info: skill ?? null,
    locked: Boolean(entry.locked),
    name,
    origin: originOf(entry),
    search: [name, entry.name, entry.description, entry.category, category?.label].join('\n').toLowerCase(),
    uses: entry.usage ?? 0
  }
}

export const yourSkills = memoArgs((owned: OwnedSkill[]) => owned.map(yourSkill))

export const yourCategoryGroups = memoArgs((skills: YourSkill[]) => {
  const counts = new Map<string, { label: string; count: number }>()

  for (const { category } of skills) {
    if (category) {
      const row = counts.get(category.key) ?? { count: 0, label: category.label }

      row.count += 1
      counts.set(category.key, row)
    }
  }

  return counts.size ? skillCategoryGrouping([...counts]).groups : []
})

export type YourSort = 'used' | 'name'

export const yourSorts = memoArgs((skills: YourSkill[]): YourSort[] =>
  skills.some(skill => skill.uses > 0) ? ['used', 'name'] : ['name']
)

export interface YourFilters {
  query: string
  origin: YourOrigin | 'all'
  categories: string[]
  /** The order the viewer chose; null until they choose, and most used leads. */
  sort: YourSort | null
}

export const NO_YOUR_FILTERS: YourFilters = { categories: [], origin: 'all', query: '', sort: null }

type Order = (a: YourSkill, b: YourSkill) => number

const byName: Order = (a, b) => a.name.localeCompare(b.name)

const BY: Record<YourSort, Order> = {
  name: byName,
  used: (a, b) => b.uses - a.uses || byName(a, b)
}

export const yourFiltersActive = (filters: YourFilters) =>
  filters.origin !== 'all' || filters.categories.length > 0 || filters.query.trim().length > 0

export const filterYourSkills = memoArgs((skills: YourSkill[], filters: YourFilters) => {
  const query = filters.query.trim().toLowerCase()
  const matches = taskMatcher(query)
  const chosen = new Set(filters.categories)

  return skills
    .filter(
      skill =>
        (filters.origin === 'all' || skill.origin === filters.origin) &&
        (chosen.size === 0 || (skill.category !== null && chosen.has(skill.category.key))) &&
        (skill.search.includes(query) || matches(skill.search))
    )
    .sort(BY[filters.sort ?? 'used'])
})

export const originCounts = memoArgs((skills: YourSkill[]) => {
  const counts: Record<YourOrigin, number> = { builtIn: 0, community: 0, own: 0 }

  for (const skill of skills) {
    counts[skill.origin] += 1
  }

  return counts
})
