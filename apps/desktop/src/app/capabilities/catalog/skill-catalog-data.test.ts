import { describe, expect, it } from 'vitest'

import type { SkillHubUpdatesResponse } from '@/api/skills'
import type { SkillInfo } from '@/types/hermes'
import type { CatalogSource } from '@/types/skill-catalog'

import type { CatalogEntry } from './catalog-data'
import official from './provider-fixtures/official-ready.json'
import search from './provider-fixtures/search-first-page.json'
import updatesReadyFixture from './provider-fixtures/updates-ready.json'
import { buildSkillCatalog, providerUpdateVerdict, withSourceEntries } from './skill-catalog-data'

const source = official.provider_sources[0] as CatalogSource
const identifier = search.results[0].identifier
const updatesReady = updatesReadyFixture as SkillHubUpdatesResponse
const checkRow = updatesReady.updates[0]

// The provider `installed` endpoint is a bounded local read: it never knows the
// latest published version, so the row arrives with `latest_version: null` and
// the provider's generic `update` + `uninstall` offers.
function managed(overrides: Partial<Record<keyof SkillInfo, unknown>> = {}): SkillInfo {
  return {
    name: 'Example skill', description: 'Managed', category: 'uncategorized', enabled: true, provenance: 'provider',
    provider: { ...search.results[0].provider, managed_state: 'installed', actions: ['update', 'uninstall'] },
    identifier, target_relative_path: 'example-skill', installed_version: '1', latest_version: null,
    managed_state: 'installed', installation_revision: 'r1', actions: ['update', 'uninstall'],
    ...overrides
  } as SkillInfo
}

function entryFor(skill: SkillInfo, updates: Parameters<typeof buildSkillCatalog>[3], sources: CatalogSource[] = [source]) {
  const entry = buildSkillCatalog([skill], undefined, official as never, updates, sources).entries.find(row => row.identifier === identifier)

  expect(entry?.provider).toBeTruthy()

  return entry!
}

describe('providerUpdateVerdict', () => {
  it('is unknown until the check has answered', () => {
    expect(providerUpdateVerdict(identifier, undefined, [source])).toBe('unknown')
  })

  it('reads update_available from the check row keyed by identifier', () => {
    expect(providerUpdateVerdict(identifier, updatesReady, [source])).toBe('update_available')
    expect(providerUpdateVerdict(`${source.id}:other-skill`, updatesReady, [source])).toBe('current')
  })

  it('treats a successful check with no row for the install as current', () => {
    expect(providerUpdateVerdict(identifier, { updates: [] }, [source])).toBe('current')
    // Stock hub rows are keyed by name, never by a provider identifier.
    expect(providerUpdateVerdict(identifier, { updates: [{ name: 'Example skill', identifier: 'github:org/example', source: 'github' }] }, [source])).toBe('current')
  })

  it('stays unknown when the check failed for the source or the source is not ready', () => {
    expect(providerUpdateVerdict(identifier, { updates: [], provider_errors: [{ source: source.id, code: 'timeout', message: 'Catalog request timed out.' }] }, [source])).toBe('unknown')
    expect(providerUpdateVerdict(identifier, { updates: [], provider_errors: [{ source: 'plugin.other.team', code: 'timeout', message: '' }] }, [source])).toBe('current')
    expect(providerUpdateVerdict(identifier, { updates: [] }, [{ ...source, state: 'sign_in_required' }])).toBe('unknown')
    expect(providerUpdateVerdict(identifier, { updates: [] }, [])).toBe('unknown')
  })

  it.each(['current', 'removed', 'pending', 'unavailable', 'blocked'] as const)('maps a %s check row without inventing an update', state => {
    expect(providerUpdateVerdict(identifier, { updates: [{ ...checkRow, state }] }, [source])).toBe(state === 'current' ? 'current' : 'unknown')
  })

  it('treats a check row about another installed version as stale', () => {
    // The install the row describes (v1 → v2) was completed: the local row now reads the row's latest version.
    expect(providerUpdateVerdict(identifier, updatesReady, [source], '2')).toBe('current')
    // The local row moved somewhere the row never described: the re-check decides.
    expect(providerUpdateVerdict(identifier, updatesReady, [source], '3')).toBe('unknown')
    // The row describes the local version, or carries no version at all: it stands.
    expect(providerUpdateVerdict(identifier, updatesReady, [source], '1')).toBe('update_available')
    expect(providerUpdateVerdict(identifier, { updates: [{ ...checkRow, installed_version: null }] }, [source], '2')).toBe('update_available')
    expect(providerUpdateVerdict(identifier, updatesReady, [source])).toBe('update_available')
  })
})

describe('buildSkillCatalog provider update offers', () => {
  it('current: no update flag and no update action', () => {
    const entry = entryFor(managed(), { updates: [] })

    expect(entry.updateAvailable).toBe(false)
    expect(entry.management?.actions).toEqual(['uninstall'])
    expect(entry.management?.latest_version).toBeNull()
  })

  it('current overrides a stale local latest_version', () => {
    const entry = entryFor(managed({ latest_version: '2' }), { updates: [] })

    expect(entry.updateAvailable).toBe(false)
    expect(entry.management?.actions).toEqual(['uninstall'])
  })

  it('update_available: flags the update and carries the checked latest version for review', () => {
    const entry = entryFor(managed(), updatesReady)

    expect(entry.updateAvailable).toBe(true)
    expect(entry.management?.actions).toEqual(['update', 'uninstall'])
    expect(entry.management?.latest_version).toBe('2')
  })

  it('update_available never adds an action the provider did not offer', () => {
    const entry = entryFor(managed({ actions: ['uninstall'], provider: { ...search.results[0].provider, managed_state: 'installed', actions: ['uninstall'] } }), updatesReady)

    expect(entry.updateAvailable).toBe(true)
    expect(entry.management?.actions).toEqual(['uninstall'])
  })

  it('a stale check row for a completed update offers nothing at the new version', () => {
    const entry = entryFor(managed({ installed_version: '2', installation_revision: 'r2' }), updatesReady)

    expect(entry.updateAvailable).toBe(false)
    expect(entry.management?.actions).toEqual(['uninstall'])
    expect(entry.management?.latest_version).toBeNull()
  })

  it.each<[string, SkillHubUpdatesResponse | undefined]>([
    ['no check answer yet', undefined],
    ['check failed for the source', { updates: [], provider_errors: [{ source: source.id, code: 'busy', message: 'Catalog provider is busy.' }] }]
  ])('unknown (%s): no update offer until the check reports one, uninstall stays', (_label, updates) => {
    // Right after an install the local row arrives with the provider's generic offers before the
    // check has a verdict: "Review update" must not appear on a skill that is at the latest version.
    const unknownVersion = entryFor(managed(), updates)

    expect(unknownVersion.updateAvailable).toBe(false)
    expect(unknownVersion.management?.actions).toEqual(['uninstall'])

    // A locally stamped newer version is a claim no check confirmed: still not an offer.
    const newerKnown = entryFor(managed({ latest_version: '2' }), updates)

    expect(newerKnown.updateAvailable).toBe(false)
    expect(newerKnown.management?.actions).toEqual(['uninstall'])
  })

  it('unknown never adds an action the provider did not offer', () => {
    const entry = entryFor(managed({ actions: ['uninstall'], provider: { ...search.results[0].provider, managed_state: 'installed', actions: ['uninstall'] } }), undefined)

    expect(entry.management?.actions).toEqual(['uninstall'])
  })

  it('hub rows keep their name-keyed update flag', () => {
    const hub = { name: 'Hub skill', description: '', category: '', enabled: true, provenance: 'hub' } as SkillInfo
    const catalog = buildSkillCatalog([hub], undefined, undefined, { updates: [{ name: 'Hub skill', identifier: 'github:org/hub', source: 'github' }] }, [])

    expect(catalog.entries[0].updateAvailable).toBe(true)
    expect(buildSkillCatalog([hub], undefined, undefined, { updates: [] }, []).entries[0].updateAvailable).toBe(false)
  })
})

describe('withSourceEntries', () => {
  it("gives an installed source skill its source's usage and category, keeps this profile's own count, and adds the rest", () => {
    const installed = { id: 'plugin.team:notes', name: 'notes', usage: 10, category: 'plugin-installs', categoryLabel: 'plugin-installs' } as CatalogEntry

    const rows = [
      { id: 'plugin.team:notes', name: 'notes', sourceUsage: 341, category: 'productivity', categoryLabel: 'productivity' },
      { id: 'plugin.team:retro', name: 'retro', sourceUsage: 23, category: 'uncategorized', categoryLabel: 'uncategorized' }
    ] as CatalogEntry[]

    const entries = withSourceEntries({ entries: [installed], skillsById: new Map([[installed.id, {}]]) }, rows)

    expect(entries.map(entry => [entry.id, entry.usage, entry.sourceUsage, entry.category])).toEqual([
      ['plugin.team:notes', 10, 341, 'productivity'],
      ['plugin.team:retro', undefined, 23, 'uncategorized']
    ])
  })

  it('marks an installed source skill with the version its source recommends', () => {
    const installed = { id: 'plugin.team:notes', name: 'notes', version: '2' } as CatalogEntry
    const rows = [
      { id: 'plugin.team:notes', name: 'notes', category: 'uncategorized', recommendedVersion: '3' }
    ] as CatalogEntry[]
    const [entry] = withSourceEntries({ entries: [installed], skillsById: new Map([[installed.id, {}]]) }, rows)

    expect(entry).toMatchObject({ version: '2', recommendedVersion: '3' })
  })

  it("keeps how the source lists an installed skill, and its lifecycle facts, beside this profile's copy", () => {
    const installed = { id: 'plugin.team:notes', name: 'team/notes', description: 'Local copy', category: 'team', categoryLabel: 'team' } as CatalogEntry
    const lifecycle = { status: 'unpublished', manage: ['publish'] } as CatalogEntry['lifecycle']
    const rows = [
      { id: 'plugin.team:notes', name: 'Meeting Notes', description: 'Turns a transcript into notes', category: 'uncategorized', categoryLabel: 'uncategorized', provider: { author: 'Ada Lovelace' }, lifecycle }
    ] as unknown as CatalogEntry[]
    const [entry] = withSourceEntries({ entries: [installed], skillsById: new Map([[installed.id, {}]]) }, rows)

    expect(entry).toMatchObject({
      name: 'team/notes',
      category: 'team',
      lifecycle,
      listing: { author: 'Ada Lovelace', category: 'uncategorized', description: 'Turns a transcript into notes', name: 'Meeting Notes' }
    })
  })

  it("keeps an installed skill's own category when its source names none", () => {
    const installed = { id: 'plugin.team:notes', name: 'notes', category: 'research', categoryLabel: 'research' } as CatalogEntry
    const rows = [{ id: 'plugin.team:notes', name: 'notes', category: 'uncategorized', categoryLabel: 'uncategorized' }] as CatalogEntry[]

    expect(withSourceEntries({ entries: [installed], skillsById: new Map([[installed.id, {}]]) }, rows)[0].category).toBe('research')
  })
})
