import { memoArgs } from '@/lib/memo-args'
import type { CatalogManageAction, CatalogSkillStatus, CatalogSource } from '@/types/skill-catalog'

import type { CatalogEntry } from '../catalog/catalog-data'
import type { CatalogLifecycle } from '../catalog/catalog-lifecycle'

import { type TeamCategory, teamCategory, titleCase } from './team-categories'

/** Where this agent stands with a team skill. `local` is a skill of the same name the source does
 *  not manage; `removed` one whose managed copy was deleted by hand. */
export type TeamInstallState = 'none' | 'installed' | 'update' | 'local' | 'removed' | 'pending' | 'unavailable'

/** The name a team source gives the signed-in person, as a skill's author (catalog-data.ts) and as
 *  the one who published or changed it. It is the source's English word, never shown as it comes. */
export const VIEWER_AUTHOR = 'You'

/** What a count of a team skill measures: the teammates who used it lately, or its installs. */
export type TeamMeasure = 'used' | 'installed'

/** A team skill as the market, the directory and the sheet read it. */
export interface TeamSkill {
  /** The source's identifier for it (`<source>:<item>`). */
  id: string
  entry: CatalogEntry
  /** The name as words (a slug-style name is title-cased for display only). */
  name: string
  description: string
  /** Who shared it, by name; null when the source names no one or it is the viewer (see `mine`). */
  author: string | null
  category: TeamCategory | null
  /** How many teammates used it lately; null when the source counts no use, or keeps this skill's
   *  count to itself (too few used it to show). */
  used: number | null
  /** How many installed it; null when the source sends no count. */
  installs: number | null
  /** Whether it is live; a skill that is not is hidden from members and cannot be installed. */
  status: CatalogSkillStatus
  statusBy: 'author' | 'admin' | null
  statusReason: string | null
  install: TeamInstallState
  /** The version this agent has. */
  installedVersion: string | null
  /** The version an install or update lands on, as the source serves it (its recommended one when
   *  the team picked one). */
  version: string | null
  /** The team's Recommended pick. */
  recommended: boolean
  /** The viewer shared it. */
  mine: boolean
  /** What the viewer may do to it now. */
  manage: CatalogManageAction[]
  publishedAt: number | null
  requirements: string[]
  /** Name, description, category and author in lower case, for the directory's search. */
  search: string
}

function installState(entry: CatalogEntry): TeamInstallState {
  const state = entry.management?.managed_state ?? entry.provider?.managed_state ?? 'not_installed'

  if (state === 'installed') {
    return entry.updateAvailable ? 'update' : 'installed'
  }

  return state === 'unmanaged_local' ? 'local' : state === 'not_installed' ? 'none' : state
}

/** A row no source gave lifecycle facts reads as a live skill nobody here may manage. */
const NO_LIFECYCLE: CatalogLifecycle = {
  installs: null,
  manage: [],
  mine: false,
  publishedAt: null,
  requirements: [],
  status: 'active',
  statusBy: null,
  statusChangedAt: null,
  statusReason: null,
  usageUnit: null
}

type Listing = Omit<NonNullable<CatalogEntry['listing']>, 'category'> & { category: string | null }

/** How the source lists a skill. An installed entry is this agent's copy: its name is the copy's
 *  path and its folder the plugin's install layout, not a category, so the source's own listing
 *  names, describes and files it. A copy the source did not list this time (its search failed) goes
 *  by its folder name, uncategorized. */
function listingOf(entry: CatalogEntry): Listing {
  if (entry.listing) {
    return entry.listing
  }

  const copy = Boolean(entry.management)

  return {
    author: entry.provider?.author ?? null,
    category: copy ? null : entry.category,
    description: entry.description,
    name: copy ? (entry.name.split('/').pop() ?? entry.name) : entry.name
  }
}

function teamSkill(entry: CatalogEntry): TeamSkill {
  const install = installState(entry)
  const installed = install === 'installed' || install === 'update'
  const latest = entry.management?.latest_version ?? entry.provider?.version ?? entry.version
  const lifecycle = entry.lifecycle ?? NO_LIFECYCLE
  const listed = listingOf(entry)
  const category = teamCategory(listed.category)
  const name = titleCase(listed.name)
  const named = listed.author ?? (entry.author || null)
  const author = named === VIEWER_AUTHOR ? null : named
  // A row's one count is its use or its installs, as the row says (unsaid, it is installs: what an
  // older source counts); a row that counts use may give its installs beside it.
  const counted = entry.sourceUsage ?? null
  const used = lifecycle.usageUnit === 'members' ? counted : null

  return {
    author,
    category,
    description: listed.description,
    entry,
    id: entry.identifier,
    install,
    installedVersion: installed ? (entry.management?.installed_version ?? entry.version) || null : null,
    installs: lifecycle.installs ?? (lifecycle.usageUnit === 'members' ? null : counted),
    manage: lifecycle.manage,
    mine: lifecycle.mine || named === VIEWER_AUTHOR,
    name,
    publishedAt: lifecycle.publishedAt,
    recommended: Boolean(entry.recommendedVersion),
    requirements: lifecycle.requirements,
    search: [name, listed.name, listed.description, listed.category, category?.title, author].join('\n').toLowerCase(),
    status: lifecycle.status,
    statusBy: lifecycle.statusBy,
    statusReason: lifecycle.statusReason,
    used,
    version: latest || null
  }
}

/** The rows the offered sources serve, as team skills. */
export const teamSkills = memoArgs((entries: CatalogEntry[]) => entries.map(teamSkill))

type Order = (a: TeamSkill, b: TeamSkill) => number

/** Most installed first; a skill with no count sorts last, then by name. */
const byInstalls: Order = (a, b) => (b.installs ?? -1) - (a.installs ?? -1) || a.name.localeCompare(b.name)

/** Most used first; the skills whose use the source does not show follow, most installed first. */
const byUsed: Order = (a, b) => (b.used ?? -1) - (a.used ?? -1) || byInstalls(a, b)

const BY: Record<TeamMeasure, Order> = { installed: byInstalls, used: byUsed }
const live = (skill: TeamSkill) => skill.status === 'active'

/** "Most used" and "Most installed" as the directory lists them: live skills before the ones that
 *  are not, the team's Recommended picks before the rest, each by the measure's count. */
export const byMost = (measure: TeamMeasure): Order => {
  const by = BY[measure]

  return (a, b) => Number(live(b)) - Number(live(a)) || Number(b.recommended) - Number(a.recommended) || by(a, b)
}

export const byNewest: Order = (a, b) =>
  Number(live(b)) - Number(live(a)) || (b.publishedAt ?? 0) - (a.publishedAt ?? 0) || byUsed(a, b)

/** A skill's own count under a measure; null when the source shows none. */
export const measured = (skill: TeamSkill, measure: TeamMeasure) => (measure === 'used' ? skill.used : skill.installs)

/** What a team is ranked by until someone chooses: use, where the source shows it for any skill,
 *  else installs (a small team, where every count of use is kept back, or an older source). */
export const teamMeasure = memoArgs((skills: TeamSkill[]): TeamMeasure =>
  skills.some(skill => skill.used !== null) ? 'used' : 'installed'
)

/** The live skills with a count to show under a measure, highest first: the market's spotlight and
 *  the directory's Popular shelf rank by it. */
export const topSkills = memoArgs((skills: TeamSkill[], measure: TeamMeasure) =>
  skills.filter(skill => live(skill) && (measured(skill, measure) ?? skill.installs) !== null).sort(BY[measure])
)

/** What the offered sources say about the team as one view. Several sources are possible in the
 *  contract; the page speaks for the first that names itself. */
export interface TeamSource {
  /** A team source is offered: without one the market has no Team Skills at all. */
  offered: boolean
  organization: string | null
  /** An admin sees skills that are not live, their Activity, and may take any skill down. */
  admin: boolean
  /** The sources that take the agent's own skills as a share. */
  sharing: CatalogSource[]
}

export const teamSource = memoArgs((sources: CatalogSource[]): TeamSource => {
  const ready = sources.filter(source => source.state === 'ready')

  return {
    admin: ready.some(source => source.role === 'admin'),
    offered: ready.length > 0,
    organization: ready.find(source => source.organization)?.organization ?? null,
    sharing: ready.filter(source => source.shares === true)
  }
})
