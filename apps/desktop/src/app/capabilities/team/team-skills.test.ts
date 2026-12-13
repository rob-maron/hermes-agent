import { describe, expect, it } from 'vitest'

import type { CatalogEntry } from '../catalog/catalog-data'

import { teamCategory } from './team-categories'
import {
  categoryGroups,
  categoryTiles,
  EVERY_SKILL,
  filterTeamSkills,
  NO_CATEGORY,
  NO_FILTERS,
  openedTile,
  popularSkills,
  statusCounts,
  teamSort,
  teamSorts,
  tileSkills
} from './team-filtering'
import { teamSkills, topSkills } from './team-skill'

type Row = {
  name: string
  /** The row's one count, and what it counts (teammates unless said). */
  usage?: number
  unit?: 'members' | 'installs'
  /** How many installed it, beside a count of use. */
  installs?: number
  category?: string
  state?: string
  update?: boolean
  status?: 'active' | 'unpublished' | 'taken_down'
  recommended?: boolean
  author?: string
}

/** A source's row as the catalog parses it, with only what a case reads. */
const entry = ({
  name,
  usage,
  unit = 'members',
  installs,
  category,
  state = 'not_installed',
  update,
  status = 'active',
  recommended,
  author
}: Row) =>
  ({
    identifier: `plugin.team:${name}`,
    name,
    description: `${name} description`,
    category: category ?? 'uncategorized',
    author: '',
    provider: { author: author ?? 'Ada Lovelace', managed_state: state, version: '2' },
    lifecycle: {
      installs: installs ?? null,
      manage: [],
      mine: false,
      publishedAt: null,
      requirements: [],
      status,
      statusBy: null,
      statusChangedAt: null,
      statusReason: null,
      usageUnit: unit
    },
    ...(usage === undefined ? {} : { sourceUsage: usage }),
    ...(update ? { updateAvailable: true } : {}),
    ...(recommended ? { recommendedVersion: '2' } : {})
  }) as unknown as CatalogEntry

const names = (skills: { entry: CatalogEntry }[]) => skills.map(skill => skill.entry.name)

describe('a team skill', () => {
  it('reads a slug-style name as words, and the viewer as its author by `mine`, never by name', () => {
    const [slug, worded, own] = teamSkills([
      entry({ name: 'incident-postmortem' }),
      entry({ name: 'Q3 planning' }),
      entry({ name: 'notes', author: 'You' })
    ])

    expect([slug.name, worded.name]).toEqual(['Incident Postmortem', 'Q3 planning'])
    expect([slug.author, slug.mine]).toEqual(['Ada Lovelace', false])
    expect([own.author, own.mine]).toEqual([null, true])
  })

  it('reads a row’s one count as use or installs by what the row says, and its installs beside its use', () => {
    const [both, older, kept] = teamSkills([
      entry({ name: 'both', usage: 5, installs: 40 }),
      entry({ name: 'older', usage: 7, unit: 'installs' }),
      entry({ name: 'kept', installs: 3 })
    ])

    expect([both.used, both.installs]).toEqual([5, 40])
    expect([older.used, older.installs]).toEqual([null, 7])
    expect([kept.used, kept.installs]).toEqual([null, 3])
  })

  it('says where this agent stands with it', () => {
    const states = teamSkills([
      entry({ name: 'a' }),
      entry({ name: 'b', state: 'installed' }),
      entry({ name: 'c', state: 'installed', update: true }),
      entry({ name: 'd', state: 'unmanaged_local' })
    ]).map(skill => skill.install)

    expect(states).toEqual(['none', 'installed', 'update', 'local'])
  })

  it('files a slug that plainly names an area under it, and any other under Other by its own words', () => {
    expect(teamCategory('Sales & GTM')).toMatchObject({ area: 'sales', group: 'market', id: 'sales' })
    expect(teamCategory('devops')).toMatchObject({ area: null, group: 'other', id: 'devops', title: 'Devops' })
    expect([teamCategory(null), teamCategory('uncategorized')]).toEqual([null, null])
  })
})

describe('the Team Skills directory', () => {
  const skills = teamSkills([
    entry({ name: 'quiet', usage: 4, category: 'engineering' }),
    entry({ name: 'busy', usage: 90, category: 'engineering', state: 'installed' }),
    entry({ name: 'picked', usage: 20, category: 'devops', recommended: true, author: 'Grace Hopper' }),
    entry({ name: 'stale', usage: 30, state: 'installed', update: true }),
    entry({ name: 'local', usage: 16, state: 'unmanaged_local' }),
    entry({ name: 'pulled', usage: 200, state: 'installed', status: 'taken_down' }),
    entry({ name: 'uncounted' })
  ])

  it('lists Most used as: live first, the team’s Recommended picks before the rest, each by count', () => {
    expect(names(filterTeamSkills(skills, NO_FILTERS, 'used'))).toEqual([
      'picked',
      'busy',
      'stale',
      'local',
      'quiet',
      'uncounted',
      'pulled'
    ])
  })

  it('counts each status over everything the viewer sees; attention states count live skills only', () => {
    expect(statusCounts(skills)).toEqual({ all: 7, installed: 3, local: 1, notInstalled: 4, retired: 1, update: 1 })
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, status: 'retired' }, 'used'))).toEqual(['pulled'])
  })

  it('searches names, categories and authors, and narrows to the chosen categories', () => {
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, query: ' DevOps ' }, 'used'))).toEqual(['picked'])
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, query: 'hopper' }, 'used'))).toEqual(['picked'])
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, categories: ['engineering'] }, 'used'))).toEqual([
      'busy',
      'quiet'
    ])
  })

  it('groups the categories the loaded skills carry, with counts, and none when no skill has one', () => {
    expect(
      categoryGroups(skills).map(({ group, options }) => [
        group,
        options.map(({ category, count }) => [category.id, count])
      ])
    ).toEqual([
      ['build', [['engineering', 2]]],
      ['other', [['devops', 1]]]
    ])
    expect(categoryGroups(teamSkills([entry({ name: 'plain' })]))).toEqual([])
  })

  it('opens on a tile for every skill, one per category in a fixed order, and one for the skills with none', () => {
    const tiles = categoryTiles(skills)

    // The ten areas keep their own order, any other category follows.
    expect(tiles.map(tile => [tile.id, tile.count])).toEqual([
      [EVERY_SKILL, 7],
      ['engineering', 2],
      ['devops', 1],
      [NO_CATEGORY, 4]
    ])
    // A tile's page holds its skills as the source lists them, and shows them in the team's order.
    const sort = teamSort(null, skills)

    expect(names(tileSkills(skills, 'engineering'))).toEqual(['quiet', 'busy'])
    expect(names(filterTeamSkills(tileSkills(skills, 'engineering'), NO_FILTERS, sort))).toEqual(['busy', 'quiet'])
    expect(names(filterTeamSkills(tileSkills(skills, NO_CATEGORY), NO_FILTERS, sort))).toEqual([
      'stale',
      'local',
      'uncounted',
      'pulled'
    ])
    expect(tileSkills(skills, EVERY_SKILL)).toBe(skills)

    // A page id no skill answers to (a category that emptied) is the tiles again.
    expect(openedTile(tiles, 'devops')?.count).toBe(1)
    expect(openedTile(tiles, 'marketing')).toBeNull()
    expect(openedTile(tiles, null)).toBeNull()
  })

  it('has no tiles when no skill carries a category: the directory is then one page of every skill', () => {
    expect(categoryTiles(teamSkills([entry({ name: 'plain' }), entry({ name: 'bare', usage: 3 })]))).toEqual([])
  })

  it('ranks Popular by count alone, live skills at the threshold only, and hides it under three', () => {
    expect(names(topSkills(skills, 'used'))).toEqual(['busy', 'stale', 'picked', 'local', 'quiet'])
    expect(popularSkills(skills)?.measure).toBe('used')
    expect(names(popularSkills(skills)?.skills ?? [])).toEqual(['busy', 'stale', 'picked', 'local'])
    expect(
      popularSkills(skills.filter(skill => skill.entry.name !== 'local' && skill.entry.name !== 'picked'))
    ).toBeNull()

    // Where too few skills show enough use for a shelf, it ranks by installs.
    const mostlyKept = teamSkills([
      entry({ name: 'seen', usage: 20, installs: 25 }),
      entry({ name: 'wide', installs: 60 }),
      entry({ name: 'fair', installs: 30 })
    ])

    expect(popularSkills(mostlyKept)?.measure).toBe('installed')
    expect(names(popularSkills(mostlyKept)?.skills ?? [])).toEqual(['wide', 'fair', 'seen'])
  })

  it('opens on Most used where the source shows use, and on Most installed where it shows none', () => {
    // `kept`: too few teammates used it for the source to say how many.
    const counted = teamSkills([
      entry({ name: 'steady', usage: 5, installs: 40 }),
      entry({ name: 'hot', usage: 9, installs: 12 }),
      entry({ name: 'kept', installs: 30 }),
      entry({ name: 'fresh', installs: 2 })
    ])

    expect(teamSorts(counted)).toEqual(['used', 'installed', 'newest'])
    expect(teamSort(null, counted)).toBe('used')
    // Most used: the skills with a count of use, then the rest by installs.
    expect(names(filterTeamSkills(counted, NO_FILTERS, 'used'))).toEqual(['hot', 'steady', 'kept', 'fresh'])
    expect(names(filterTeamSkills(counted, NO_FILTERS, 'installed'))).toEqual(['steady', 'kept', 'hot', 'fresh'])

    // A small team: every count of use is kept back, so there is no "Most used" to offer or keep.
    const small = teamSkills([entry({ name: 'one', installs: 1 }), entry({ name: 'three', installs: 3 })])

    expect(teamSorts(small)).toEqual(['installed', 'newest'])
    expect(teamSort('used', small)).toBe('installed')
    expect(names(filterTeamSkills(small, NO_FILTERS, teamSort(null, small)))).toEqual(['three', 'one'])
  })
})
