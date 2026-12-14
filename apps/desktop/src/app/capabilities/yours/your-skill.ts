import { memoArgs } from '@/lib/memo-args'
import type { SkillInfo } from '@/types/hermes'

import type { CatalogEntry } from '../catalog/catalog-data'
import type { OwnedSkill } from '../catalog/skill-catalog'
import { type TeamCategory, titleCase } from '../team/team-categories'

import { yourCategory } from './your-categories'

/** Where one of the agent's skills came from: it wrote or learned it (or the user did), its team
 *  shared it, it was added from the community catalog, or it ships with Hermes. */
export type YourOrigin = 'own' | 'team' | 'community' | 'builtIn'

/** The origins in the order the filter lists them. */
export const YOUR_ORIGINS: YourOrigin[] = ['own', 'team', 'community', 'builtIn']

/** One of the agent's own skills as the "Your skills" directory reads it. */
export interface YourSkill {
  /** The catalog entry's id. */
  id: string
  entry: CatalogEntry
  /** The installed skill; null in the moment before the agent's list has it. */
  info: SkillInfo | null
  /** The name as words (a slug-style name is title-cased for display only). */
  name: string
  description: string
  category: TeamCategory | null
  origin: YourOrigin
  /** This agent's own activity with it. */
  uses: number
  /** The user locked it against the agent's edits. */
  locked: boolean
  /** A team source would take it as a share. */
  shareable: boolean
  /** The team already lists it as the viewer's. */
  shared: boolean
  /** Name, description and category in lower case, for the directory's search. */
  search: string
}

function originOf({ entry, skill }: OwnedSkill): YourOrigin {
  if (entry.provider || skill?.provider) {
    return 'team'
  }

  if (entry.source === 'built-in') {
    return 'builtIn'
  }

  return entry.source === 'local' ? 'own' : 'community'
}

interface Listed {
  name: string
  description: string
  category: string | null
}

/** How a team skill is listed. This agent's copy is named by its path and filed by the plugin's
 *  install layout, so the team's own listing names, describes and files it; a copy the team did
 *  not list this time goes by its folder name, uncategorized. Team Skills reads its rows the same
 *  way. */
function teamListing(entry: CatalogEntry): Listed {
  if (entry.listing) {
    return entry.listing
  }

  const copy = Boolean(entry.management)

  return {
    category: copy ? null : entry.category,
    description: entry.description,
    name: copy ? (entry.name.split('/').pop() ?? entry.name) : entry.name
  }
}

/** A skill from a team source goes by the team's listing (see `teamListing`); anything else by its
 *  own name and its folder. */
function yourSkill(owned: OwnedSkill, shareable: ReadonlySet<string>, shared: ReadonlySet<string>): YourSkill {
  const { entry, skill } = owned
  const origin = originOf(owned)
  const listed: Listed = origin === 'team' ? teamListing(entry) : entry
  const category = yourCategory(listed.category)
  const name = titleCase(listed.name)

  return {
    category,
    description: listed.description,
    entry,
    id: entry.id,
    info: skill ?? null,
    locked: Boolean(entry.locked),
    name,
    origin,
    search: [name, listed.name, listed.description, listed.category, category?.title].join('\n').toLowerCase(),
    shareable: shareable.has(entry.name),
    shared: origin === 'own' && shared.has(entry.name),
    uses: entry.usage ?? 0
  }
}

/** The names the team lists as the viewer's own shares. */
const sharedNames = memoArgs(
  (team: CatalogEntry[]) =>
    new Set(team.filter(entry => entry.lifecycle?.mine).map(entry => entry.listing?.name ?? entry.name))
)

const shareableNames = memoArgs((skills: SkillInfo[]) => new Set(skills.map(skill => skill.name)))

/** The agent's own skills. `shareable` are the ones a team source would take; `team` is every row
 *  the team serves, which says what the viewer has already shared. */
export const yourSkills = memoArgs((owned: OwnedSkill[], shareable: SkillInfo[], team: CatalogEntry[]) => {
  const takes = shareableNames(shareable)
  const has = sharedNames(team)

  return owned.map(skill => yourSkill(skill, takes, has))
})

/** The orders a page lists in: this agent's most used first (then by name), or by name. */
export type YourSort = 'used' | 'name'

export const YOUR_SORTS: YourSort[] = ['used', 'name']

const BY_NAME_ONLY: YourSort[] = ['name']

/** The orders a page offers: "Most used" only once this agent has used one of its skills (Team
 *  Skills likewise leaves it off where there is no use to rank by); before that, by name alone. */
export const yourSorts = memoArgs((skills: YourSkill[]): YourSort[] =>
  skills.some(skill => skill.uses > 0) ? YOUR_SORTS : BY_NAME_ONLY
)

export interface YourFilters {
  query: string
  origin: YourOrigin | 'all'
  /** Category ids (`TeamCategory.id`); empty is every category. */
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

/** The skills the page lists: every filter applied, in the order in force. */
export const filterYourSkills = memoArgs((skills: YourSkill[], filters: YourFilters) => {
  const query = filters.query.trim().toLowerCase()
  const chosen = new Set(filters.categories)

  return skills
    .filter(
      skill =>
        (filters.origin === 'all' || skill.origin === filters.origin) &&
        (chosen.size === 0 || (skill.category !== null && chosen.has(skill.category.id))) &&
        (!query || skill.search.includes(query))
    )
    .sort(BY[filters.sort ?? 'used'])
})

/** How many skills each origin holds. */
export const originCounts = memoArgs((skills: YourSkill[]) => {
  const counts: Record<YourOrigin, number> = { builtIn: 0, community: 0, own: 0, team: 0 }

  for (const skill of skills) {
    counts[skill.origin] += 1
  }

  return counts
})
