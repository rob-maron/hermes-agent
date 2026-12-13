import { describe, expect, it } from 'vitest'

import type { CatalogEntry } from '../catalog/catalog-data'

import { teamCategory } from './team-categories'
import { categoryGroups, filterTeamSkills, NO_FILTERS, popularSkills, statusCounts } from './team-filtering'
import { mostInstalled, teamSkills } from './team-skill'

type Row = {
  name: string
  usage?: number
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
      manage: [],
      mine: false,
      publishedAt: null,
      requirements: [],
      status,
      statusBy: null,
      statusChangedAt: null,
      statusReason: null,
      usageUnit: 'members'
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

  it('lists Most installed as: live first, the team’s Recommended picks before the rest, each by count', () => {
    expect(names(filterTeamSkills(skills, NO_FILTERS))).toEqual([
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
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, status: 'retired' }))).toEqual(['pulled'])
  })

  it('searches names, categories and authors, and narrows to the chosen categories', () => {
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, query: ' DevOps ' }))).toEqual(['picked'])
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, query: 'hopper' }))).toEqual(['picked'])
    expect(names(filterTeamSkills(skills, { ...NO_FILTERS, categories: ['engineering'] }))).toEqual(['busy', 'quiet'])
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

  it('ranks Popular by count alone, live skills at the threshold only, and hides it under three', () => {
    expect(names(mostInstalled(skills))).toEqual(['busy', 'stale', 'picked', 'local', 'quiet'])
    expect(names(popularSkills(skills)?.skills ?? [])).toEqual(['busy', 'stale', 'picked', 'local'])
    expect(
      popularSkills(skills.filter(skill => skill.entry.name !== 'local' && skill.entry.name !== 'picked'))
    ).toBeNull()
  })
})
