import { describe, expect, it } from 'vitest'

import type { SkillInfo } from '@/types/hermes'

import type { CatalogEntry } from '../catalog/catalog-data'
import type { OwnedSkill } from '../catalog/skill-catalog'

import { yourCategory } from './your-categories'
import { filterYourSkills, NO_YOUR_FILTERS, originCounts, type YourSkill, yourSkills, yourSorts } from './your-skill'

type Row = {
  name: string
  source?: string
  category?: string
  usage?: number
  locked?: boolean
  /** Served by a team source: its listing, or `copy` for a managed copy it did not list. */
  team?: { listing?: { name: string; category: string }; copy?: boolean }
  /** The team lists this row as the viewer's own share. */
  mine?: boolean
}

/** One of the agent's skills as the catalog parses it, with only what a case reads. */
const entry = ({ name, source = 'local', category = 'uncategorized', usage, locked, team, mine }: Row) =>
  ({
    id: `${source}:${name}`,
    name,
    description: `${name} description`,
    category,
    source,
    ...(team || mine !== undefined
      ? { provider: { author: '', managed_state: 'installed', version: '1' }, lifecycle: { mine: Boolean(mine) } }
      : {}),
    ...(team?.listing ? { listing: { ...team.listing, description: 'as listed', author: null } } : {}),
    ...(team?.copy ? { management: {} } : {}),
    ...(usage === undefined ? {} : { usage }),
    ...(locked ? { locked: true } : {})
  }) as unknown as CatalogEntry

const owned = (...rows: Row[]): OwnedSkill[] => rows.map(row => ({ entry: entry(row) }))

const skills = (rows: Row[], options: { shareable?: string[]; team?: Row[] } = {}) =>
  yourSkills(
    owned(...rows),
    (options.shareable ?? []).map(name => ({ name }) as SkillInfo),
    (options.team ?? []).map(entry)
  )

const names = (list: YourSkill[]) => list.map(skill => skill.name)

describe('one of the agent’s skills', () => {
  it('says where it came from: written here, its team, the community catalog or Hermes itself', () => {
    const list = skills([
      { name: 'release-notes' },
      { name: 'pdf', source: 'built-in' },
      { name: 'paper-search', source: 'skills-sh' },
      { name: 'team/handbook-qa', team: { listing: { name: 'Handbook Q&A', category: 'all-org' } } }
    ])

    expect(list.map(skill => skill.origin)).toEqual(['own', 'builtIn', 'community', 'team'])
  })

  it('goes by its team’s listing when the team served it, and by its folder name when the team no longer lists it', () => {
    const [listed, unlisted] = skills([
      { name: 'team/handbook-qa', category: 'team', team: { listing: { name: 'Handbook Q&A', category: 'all-org' } } },
      { name: 'team/old-checklist', category: 'team', team: { copy: true } }
    ])

    expect(listed.name).toBe('Handbook Q&A')
    expect(listed.category?.area).toBe('allOrg')
    expect(unlisted.name).toBe('Old Checklist')
    expect(unlisted.category).toBeNull()
  })

  it('reads a slug-style name as words and keeps a name its author wrote', () => {
    expect(names(skills([{ name: 'weekly-digest' }, { name: 'Standup notes' }]))).toEqual([
      'Weekly Digest',
      'Standup notes'
    ])
  })

  it('carries its lock, its activity, whether a team would take it and whether the viewer already shared it', () => {
    const [locked, sharedOwn, teamOwn] = skills(
      [
        { name: 'weekly-digest', locked: true, usage: 7 },
        { name: 'standup-summary' },
        { name: 'team/standup', team: { listing: { name: 'standup-summary', category: 'all-org' } } }
      ],
      {
        shareable: ['weekly-digest', 'standup-summary'],
        team: [
          { name: 'standup-summary', team: { listing: { name: 'standup-summary', category: 'all-org' } }, mine: true }
        ]
      }
    )

    expect(locked).toMatchObject({ locked: true, shareable: true, shared: false, uses: 7 })
    expect(sharedOwn).toMatchObject({ locked: false, shareable: true, shared: true, uses: 0 })
    // A team skill is the team's: it is never "shared with team" from here.
    expect(teamOwn.shared).toBe(false)
  })
})

describe('your skills’ categories', () => {
  it('file a folder that names a team area under that area, and any other folder by its own name with acronyms kept', () => {
    expect(yourCategory('engineering')?.area).toBe('engineering')
    expect(yourCategory('autonomous-ai-agents')).toMatchObject({ area: null, title: 'Autonomous AI Agents' })
    expect(yourCategory('uncategorized')).toBeNull()
    expect(yourCategory(null)).toBeNull()
  })
})

describe('the Your skills listing', () => {
  const list = skills([
    { name: 'arxiv', source: 'built-in', category: 'research', usage: 5 },
    { name: 'weekly-digest', category: 'research', usage: 18 },
    { name: 'release-notes', category: 'engineering', usage: 31 },
    { name: 'humanizer', source: 'skills-sh', category: 'creative' },
    { name: 'notebook', source: 'built-in', category: 'note-taking' }
  ])

  it('lists the most used first, then by name, until the viewer sorts by name', () => {
    expect(names(filterYourSkills(list, NO_YOUR_FILTERS))).toEqual([
      'Release Notes',
      'Weekly Digest',
      'Arxiv',
      'Humanizer',
      'Notebook'
    ])
    expect(names(filterYourSkills(list, { ...NO_YOUR_FILTERS, sort: 'name' }))).toEqual([
      'Arxiv',
      'Humanizer',
      'Notebook',
      'Release Notes',
      'Weekly Digest'
    ])
  })

  it('narrows by origin, by category and by a search that also reads the category’s name', () => {
    expect(names(filterYourSkills(list, { ...NO_YOUR_FILTERS, origin: 'builtIn' }))).toEqual(['Arxiv', 'Notebook'])
    expect(names(filterYourSkills(list, { ...NO_YOUR_FILTERS, categories: ['research'] }))).toEqual([
      'Weekly Digest',
      'Arxiv'
    ])
    expect(names(filterYourSkills(list, { ...NO_YOUR_FILTERS, query: 'note taking' }))).toEqual(['Notebook'])
  })

  it('offers Most used only once the agent has used a skill, and lists by name until then', () => {
    expect(yourSorts(list)).toEqual(['used', 'name'])

    const unused = skills([{ name: 'weekly-digest' }, { name: 'arxiv', source: 'built-in' }])

    expect(yourSorts(unused)).toEqual(['name'])
    expect(names(filterYourSkills(unused, NO_YOUR_FILTERS))).toEqual(['Arxiv', 'Weekly Digest'])
  })

  it('counts the skills from each origin', () => {
    expect(originCounts(list)).toEqual({ builtIn: 2, community: 1, own: 2, team: 0 })
  })
})
