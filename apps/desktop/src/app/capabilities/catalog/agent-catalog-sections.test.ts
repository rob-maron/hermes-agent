import { describe, expect, it } from 'vitest'

import { agentCapabilityCopy } from '../ui/agent-capability-copy'

import { agentCatalogSections, agentCatalogTags, SECTION_PREVIEW } from './agent-catalog-sections'
import type { CatalogEntry } from './catalog-data'

const copy = agentCapabilityCopy('en')

const entry = (id: string, patch: Partial<CatalogEntry> = {}) =>
  ({ id, name: id, source: 'community', category: 'general', categoryLabel: 'General', ...patch }) as CatalogEntry

describe('agentCatalogSections', () => {
  it('splits an agent’s skills into yours, a section per source, the catalog, built in and not added', () => {
    const installed = new Set(['notes', 'standup', 'notion', 'honcho', 'call-summary'])

    const team = { id: 'team', plugin_id: 'cw', label: 'Team', version: '1', author: null,
      managed_state: 'installed' as const, scan_verdict: 'safe' as const, actions: [] }

    const sections = agentCatalogSections({
      kind: 'skills',
      copy,
      entries: [
        entry('notes', { source: 'local' }),
        entry('standup', { source: 'local' }),
        entry('notion', { source: 'built-in' }),
        entry('honcho'),
        entry('call-summary', { source: 'plugin.team', provider: team }),
        entry('dynamic-workflow')
      ],
      isInstalled: item => installed.has(item.id),
      sources: { 'plugin.team': 'Team' }
    })

    expect(sections.map(section => [section.title, section.entries.map(item => item.id)])).toEqual([
      ['Yours', ['notes', 'standup']],
      ['Team', ['call-summary']],
      ['Added from the Marketplace', ['honcho']],
      ['Built in', ['notion']],
      ['Not added to this agent', ['dynamic-workflow']]
    ])
    expect(sections[3]!.describe(7, 58)).toBe('Ship with every agent. Showing 7 of 58.')
  })

  it('opens each installed section on its most used skills, by name after that', () => {
    const own = (id: string, usage?: number) => entry(id, { source: 'local', usage })

    const [yours] = agentCatalogSections({
      kind: 'skills',
      copy,
      entries: [own('zeta', 2), own('alpha'), own('beta', 9), own('gamma'), own('delta', 2), own('eta'), own('theta')],
      isInstalled: () => true,
      byUse: true
    })

    expect(yours!.entries.map(item => item.id)).toEqual(['beta', 'delta', 'zeta', 'alpha', 'eta', 'gamma', 'theta'])
    expect(yours!.preview).toBe(SECTION_PREVIEW)
  })

  it('keeps app-wide desktop plugins apart from the agent’s own copies', () => {
    const sections = agentCatalogSections({
      kind: 'plugins',
      copy,
      entries: [entry('langfuse'), entry('accent-picker', { category: 'desktop' })],
      isInstalled: () => true
    })

    expect(sections.map(section => [section.title, section.entries.map(item => item.id)])).toEqual([
      ['On this agent', ['langfuse']],
      ['Runs in the app', ['accent-picker']]
    ])
  })

  it('tags skills with their category and plugins with their provenance', () => {
    expect(agentCatalogTags('skills', entry('pdf', { categoryLabel: 'Productivity' }))).toEqual(['Productivity'])
    expect(agentCatalogTags('skills', entry('pdf', { categoryLabel: 'Productivity', usage: 22 }), copy.skills.uses)).toEqual([
      'Productivity',
      'Activity 22'
    ])
    expect(agentCatalogTags('skills', entry('pdf', { categoryLabel: 'Productivity', usage: 0 }), copy.skills.uses)).toEqual([
      'Productivity'
    ])
    expect(agentCatalogTags('skills', entry('pdf', { categoryLabel: 'software-development' }))).toEqual(['Software Development'])
    expect(agentCatalogTags('plugins', entry('kanban', { source: 'official' }))).toHaveLength(1)
  })
})
