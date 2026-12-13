import { memoArgs } from '@/lib/memo-args'

import { TEAM_AREAS, TEAM_CATEGORY_GROUPS, type TeamCategory, type TeamCategoryGroup } from './team-categories'
import { byMost, byNewest, measured, type TeamMeasure, teamMeasure, type TeamSkill, topSkills } from './team-skill'

/** The directory's status filter: by install state, or by a state that needs attention. `retired`
 *  is every skill that is not live (unpublished or taken down). */
export type TeamStatusFilter = 'all' | 'installed' | 'notInstalled' | 'update' | 'local' | 'retired'

/** The orders a page lists in. "Most used" is offered only where the source shows use. */
export type TeamSort = 'used' | 'installed' | 'newest'

export interface TeamFilters {
  query: string
  status: TeamStatusFilter
  /** Category ids (`TeamCategory.id`); empty is every category. */
  categories: string[]
  /** The order the viewer chose; null until they choose, and the team's own order holds (`teamSort`). */
  sort: TeamSort | null
}

export const NO_FILTERS: TeamFilters = { categories: [], query: '', sort: null, status: 'all' }

/** The orders a team's skills can be listed in, the one a page opens on first: most used where
 *  the source shows use for any skill, else most installed. */
export const teamSorts = memoArgs((skills: TeamSkill[]): TeamSort[] =>
  teamMeasure(skills) === 'used' ? ['used', 'installed', 'newest'] : ['installed', 'newest']
)

/** The order in force: the one chosen while the team's counts still offer it, else the team's own. */
export const teamSort = (chosen: TeamSort | null, skills: TeamSkill[]): TeamSort =>
  chosen && teamSorts(skills).includes(chosen) ? chosen : teamMeasure(skills)

/** What a page's counts say under an order: the count it ranks by, and under "Newest" the one the
 *  team ranks by. */
export const sortMeasure = (sort: TeamSort, skills: TeamSkill[]): TeamMeasure =>
  sort === 'newest' ? teamMeasure(skills) : sort

/** The Popular shelf: the ten most used (or most installed) live skills among those with a count of
 *  at least this many, shown only while nothing filters the page and at least three qualify. */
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

/** The skills the page lists: every filter applied, in the order in force (`teamSort`). */
export const filterTeamSkills = memoArgs((skills: TeamSkill[], filters: TeamFilters, sort: TeamSort) => {
  const query = filters.query.trim().toLowerCase()
  const chosen = new Set(filters.categories)

  return skills
    .filter(
      skill =>
        STATUS[filters.status](skill) &&
        (chosen.size === 0 || (skill.category !== null && chosen.has(skill.category.id))) &&
        (!query || skill.search.includes(query))
    )
    .sort(sort === 'newest' ? byNewest : byMost(sort))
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

/** Two pages the category tiles lead to that are not a category: every skill, and the skills that
 *  carry none. Neither can be a category's id (see `teamCategory`). */
export const EVERY_SKILL = '*'
export const NO_CATEGORY = 'uncategorized'

/** One tile of the directory's first page: a category (or one of the two pages above) and how many
 *  skills it holds. */
export interface TeamCategoryTile {
  id: string
  /** Null for `EVERY_SKILL` and `NO_CATEGORY`. */
  category: TeamCategory | null
  count: number
}

/** The skills behind a tile. */
export const tileSkills = memoArgs((skills: TeamSkill[], id: string) =>
  id === EVERY_SKILL ? skills : skills.filter(skill => (skill.category?.id ?? NO_CATEGORY) === id)
)

/** The ten areas in their own order, then every other category by name: a tile keeps its place
 *  whatever the skills' order. */
const byTileOrder = (a: TeamCategory, b: TeamCategory) =>
  (a.area ? TEAM_AREAS.indexOf(a.area) : TEAM_AREAS.length) -
    (b.area ? TEAM_AREAS.indexOf(b.area) : TEAM_AREAS.length) || a.title.localeCompare(b.title)

/** The tiles the directory opens on: every skill, each category the skills carry, then the skills
 *  with none. Empty when no skill has a category: there is nothing to browse by, and the directory
 *  is one page of every skill. */
export const categoryTiles = memoArgs((skills: TeamSkill[]): TeamCategoryTile[] => {
  const categories = categoryGroups(skills)
    .flatMap(group => group.options.map(option => option.category))
    .sort(byTileOrder)

  if (categories.length === 0) {
    return []
  }

  const tile = (id: string, category: TeamCategory | null): TeamCategoryTile => ({
    category,
    count: tileSkills(skills, id).length,
    id
  })

  return [
    tile(EVERY_SKILL, null),
    ...categories.map(category => tile(category.id, category)),
    tile(NO_CATEGORY, null)
  ].filter(({ count }) => count > 0)
})

/** The tile a page id names; null on the tiles themselves, and for an id no skill answers to any
 *  more. */
export const openedTile = (tiles: TeamCategoryTile[], id: string | null) => tiles.find(tile => tile.id === id) ?? null

function popularBy(skills: TeamSkill[], measure: TeamMeasure) {
  const popular = topSkills(skills, measure)
    .filter(skill => (measured(skill, measure) ?? 0) >= POPULAR_THRESHOLD)
    .slice(0, POPULAR_LIMIT)

  return popular.length >= POPULAR_MINIMUM ? { measure, skills: popular, threshold: POPULAR_THRESHOLD } : null
}

/** The Popular shelf's cards, what they are ranked by and the count they all reach, or null when
 *  the shelf does not show. Ranked by use where enough skills show enough of it, else by installs. */
export const popularSkills = memoArgs(
  (skills: TeamSkill[]) =>
    (teamMeasure(skills) === 'used' ? popularBy(skills, 'used') : null) ?? popularBy(skills, 'installed')
)
