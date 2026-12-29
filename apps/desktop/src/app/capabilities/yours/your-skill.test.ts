import { describe, expect, it } from 'vitest'

import type { CatalogEntry } from '../catalog/catalog-data'
import type { OwnedSkill } from '../catalog/skill-catalog'

import {
  filterYourSkills,
  NO_YOUR_FILTERS,
  originCounts,
  yourCategory,
  yourCategoryGroups,
  type YourSkill,
  yourSkills,
  yourSorts
} from './your-skill'

type Row = {
  name: string
  source?: string
  category?: string
  usage?: number
  locked?: boolean
}

/** One of the agent's skills as the catalog parses it, with only what a case reads. */
const entry = ({ name, source = 'local', category = 'uncategorized', usage, locked }: Row) =>
  ({
    id: `installed:${name}`,
    name,
    description: `${name} description`,
    category,
    source,
    ...(usage === undefined ? {} : { usage }),
    ...(locked ? { locked: true } : {})
  }) as unknown as CatalogEntry

const skills = (rows: Row[]) => yourSkills(rows.map((row): OwnedSkill => ({ entry: entry(row) })))

const names = (list: YourSkill[]) => list.map(skill => skill.name)

describe('one of the agent’s skills', () => {
  it('says where it came from: written here, the community catalog or Hermes itself', () => {
    const list = skills([
      { name: 'release-notes' },
      { name: 'pdf', source: 'built-in' },
      { name: 'paper-search', source: 'hub' }
    ])

    expect(list.map(skill => skill.origin)).toEqual(['own', 'builtIn', 'community'])
  })

  it('reads a slug-style name as words and keeps a name its author wrote', () => {
    expect(names(skills([{ name: 'weekly-digest' }, { name: 'Standup notes' }]))).toEqual([
      'Weekly Digest',
      'Standup notes'
    ])
  })

  it('carries its lock and this agent’s activity', () => {
    const [locked, fresh] = skills([{ name: 'weekly-digest', locked: true, usage: 7 }, { name: 'standup-summary' }])

    expect(locked).toMatchObject({ locked: true, uses: 7 })
    expect(fresh).toMatchObject({ locked: false, uses: 0 })
  })
})

describe('your skills’ categories', () => {
  it('name a folder the way the catalog does, with acronyms kept, and skip an uncategorized one', () => {
    expect(yourCategory('autonomous-ai-agents')?.label).toBe('Autonomous AI Agents')
    expect(yourCategory('Autonomous AI Agents')?.key).toBe(yourCategory('autonomous-ai-agents')?.key)
    expect(yourCategory('uncategorized')).toBeNull()
    expect(yourCategory(null)).toBeNull()
  })

  it('group under the catalog’s parents, each counting its skills', () => {
    const groups = yourCategoryGroups(
      skills([
        { name: 'arxiv', category: 'research' },
        { name: 'weekly-digest', category: 'research' },
        { name: 'notes' }
      ])
    )

    expect(
      groups.flatMap(group => group.categories.map(category => [group.label, category.label, category.count]))
    ).toEqual([['Science & research', 'Research', 2]])
  })
})

describe('the Your skills listing', () => {
  const list = skills([
    { name: 'arxiv', source: 'built-in', category: 'research', usage: 5 },
    { name: 'weekly-digest', category: 'research', usage: 18 },
    { name: 'release-notes', category: 'engineering', usage: 31 },
    { name: 'humanizer', source: 'hub', category: 'creative' },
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
    expect(names(filterYourSkills(list, { ...NO_YOUR_FILTERS, query: 'Help me with taking notes' }))).toEqual([
      'Notebook'
    ])
  })

  it('offers Most used only once the agent has used a skill, and lists by name until then', () => {
    expect(yourSorts(list)).toEqual(['used', 'name'])

    const unused = skills([{ name: 'weekly-digest' }, { name: 'arxiv', source: 'built-in' }])

    expect(yourSorts(unused)).toEqual(['name'])
    expect(names(filterYourSkills(unused, NO_YOUR_FILTERS))).toEqual(['Arxiv', 'Weekly Digest'])
  })

  it('counts the skills from each origin', () => {
    expect(originCounts(list)).toEqual({ builtIn: 2, community: 1, own: 2 })
  })
})
