import { memoArgs } from '@/lib/memo-args'

import { TEAM_CATEGORY_GROUPS, type TeamCategory, type TeamCategoryGroup } from './team-categories'
import { byMostInstalled, byNewest, mostInstalled, type TeamSkill } from './team-skill'

/** The directory's status filter: by install state, or by a state that needs attention. `retired`
 *  is every skill that is not live (unpublished or taken down). */
export type TeamStatusFilter = 'all' | 'installed' | 'notInstalled' | 'update' | 'local' | 'retired'

export type TeamSort = 'installed' | 'newest'

export interface TeamFilters {
  query: string
  status: TeamStatusFilter
  /** Category ids (`TeamCategory.id`); empty is every category. */
  categories: string[]
  sort: TeamSort
}

export const NO_FILTERS: TeamFilters = { categories: [], query: '', sort: 'installed', status: 'all' }

/** The Popular shelf: the ten most installed live skills among those at least this many use, shown
 *  only while nothing filters the page and at least three qualify. */
const POPULAR_THRESHOLD = 15
const POPULAR_LIMIT = 10
const POPULAR_MINIMUM = 3

const installed = (skill: TeamSkill) => skill.install === 'installed' || skill.install === 'update'
const live = (skill: TeamSkill) => skill.status === 'active'

const STATUS: Record<TeamStatusFilter, (skill: TeamSkill) => boolean> = {
  all: () => true,
  installed,
  local: skill => live(skill) && skill.install === 'local',
  notInstalled: skill => !installed(skill),
  retired: skill => !live(skill),
  update: skill => live(skill) && skill.install === 'update'
}

export const filtersActive = (filters: TeamFilters) =>
  filters.status !== 'all' || filters.categories.length > 0 || filters.query.trim().length > 0

/** The skills the page lists: every filter applied, in the chosen order. */
export const filterTeamSkills = memoArgs((skills: TeamSkill[], filters: TeamFilters) => {
  const query = filters.query.trim().toLowerCase()
  const chosen = new Set(filters.categories)

  return skills
    .filter(
      skill =>
        STATUS[filters.status](skill) &&
        (chosen.size === 0 || (skill.category !== null && chosen.has(skill.category.id))) &&
        (!query || skill.search.includes(query))
    )
    .sort(filters.sort === 'newest' ? byNewest : byMostInstalled)
})

/** How many skills each status filter would list, over everything the viewer can see. */
export const statusCounts = memoArgs((skills: TeamSkill[]) => {
  const count = (status: TeamStatusFilter) => skills.filter(STATUS[status]).length

  return {
    all: skills.length,
    installed: count('installed'),
    local: count('local'),
    notInstalled: count('notInstalled'),
    retired: count('retired'),
    update: count('update')
  } satisfies Record<TeamStatusFilter, number>
})

export interface TeamCategoryOption {
  category: TeamCategory
  count: number
}

/** The categories the loaded skills carry, grouped as the filter lists them, each with how many
 *  skills it holds. Empty when no skill has a category: the page then draws no category control. */
export const categoryGroups = memoArgs((skills: TeamSkill[]) => {
  const options = new Map<string, TeamCategoryOption>()

  for (const { category } of skills) {
    if (category) {
      const option = options.get(category.id) ?? { category, count: 0 }

      option.count += 1
      options.set(category.id, option)
    }
  }

  const grouped = (group: TeamCategoryGroup) => [...options.values()].filter(option => option.category.group === group)

  return TEAM_CATEGORY_GROUPS.map(group => ({ group, options: grouped(group) })).filter(
    ({ options: rows }) => rows.length
  )
})

/** The Popular shelf's cards and the count they all reach, or null when the shelf does not show. */
export const popularSkills = memoArgs((skills: TeamSkill[]) => {
  const popular = mostInstalled(skills)
    .filter(skill => (skill.usage ?? 0) >= POPULAR_THRESHOLD)
    .slice(0, POPULAR_LIMIT)

  return popular.length >= POPULAR_MINIMUM ? { skills: popular, threshold: POPULAR_THRESHOLD } : null
})
