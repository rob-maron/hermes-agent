import { afterEach, describe, expect, it, vi } from 'vitest'

import curation from '../../../../../shared/src/catalog-curation.json'

import { catalogAuthor, fetchCatalog, parseCatalog } from './catalog-data'

afterEach(() => vi.unstubAllGlobals())

describe('public catalog data', () => {
  it('preserves every source and distinct install identifier, including same-named skills', () => {
    const rows = ['official', 'github', 'community', 'future-source'].map(source => ({
      name: 'research',
      identifier: `${source}/research`,
      source,
      author: `${source} maintainer`,
      description: `Research from ${source}`,
      category: 'research',
      categoryLabel: 'Research',
      tags: [`${source}-tag`],
      envVars: [`${source.toUpperCase()}_KEY`]
    }))

    // Same source, different identifier is also a distinct install target.
    rows.push({ ...rows[0], identifier: 'official/alternate/research' })

    const entries = parseCatalog('skills', rows)

    expect(entries).toHaveLength(rows.length)
    expect(new Set(entries.map(entry => entry.id)).size).toBe(rows.length)
    rows.forEach(row => {
      const entry = entries.find(candidate => candidate.identifier === row.identifier)
      expect(entry).toMatchObject({
        name: row.name,
        identifier: row.identifier,
        source: row.source,
        author: row.author,
        description: row.description,
        categoryLabel: row.categoryLabel,
        tags: row.tags,
        requirements: row.envVars
      })
      expect(entry?.search).toContain(row.source)
      expect(entry?.search).toContain(row.tags[0])
    })
  })

  it('keeps catalog identity separate from the source-qualified skill install target', () => {
    const [entry] = parseCatalog('skills', [
      {
        name: 'Apple Design',
        identifier: 'apple-design',
        source: 'ClawHub',
        installCmd: 'hermes skills install clawhub/apple-design'
      }
    ])

    expect(entry.identifier).toBe('apple-design')
    expect(entry.installIdentifier).toBe('clawhub/apple-design')
  })

  it('keeps each plugin tier, pinned install target, and published detail metadata together', () => {
    const rows = ['official', 'community', 'future-tier'].map(tier => ({
      name: `${tier}-plugin`,
      tier,
      repo: `https://github.com/example/${tier}-plugins`,
      subdir: 'packages/weather',
      sha: 'a'.repeat(40),
      maintainer: `${tier} maintainer`,
      overview: `Overview for ${tier}`,
      version: '1.2.3',
      requiresHermes: '>=0.17',
      platforms: ['macos', 'linux'],
      docsUrl: `https://example.com/${tier}/docs`,
      capabilities: {
        providesTools: [`${tier}_forecast`],
        providesHooks: ['on_session_start'],
        requiresEnv: ['WEATHER_KEY']
      }
    }))

    const entries = parseCatalog('plugins', rows)

    expect(entries).toHaveLength(rows.length)
    rows.forEach(row => {
      const entry = entries.find(candidate => candidate.name === row.name)
      expect(entry).toMatchObject({
        name: row.name,
        source: row.tier,
        repo: row.repo,
        sha: row.sha,
        subdir: row.subdir,
        author: row.maintainer,
        overview: row.overview,
        version: row.version,
        requiresHermes: row.requiresHermes,
        platforms: row.platforms,
        docsUrl: row.docsUrl,
        sourceUrl: row.repo,
        tools: row.capabilities.providesTools,
        hooks: row.capabilities.providesHooks,
        requirements: row.capabilities.requiresEnv
      })
      expect(entry?.search).toContain(row.capabilities.providesTools[0])
    })
  })

  it.each(['skills', 'plugins'] as const)('fetches only the published %s snapshot and parses it', async kind => {
    const rows = [
      {
        name: 'weather',
        identifier: 'official/weather',
        source: 'official',
        tier: 'official',
        repo: 'https://github.com/example/weather',
        sourceUrl: 'https://github.com/example/weather/blob/main/SKILL.md'
      }
    ]

    const fetch = vi.fn().mockResolvedValue({ ok: true, json: async () => rows })
    vi.stubGlobal('fetch', fetch)

    expect(await fetchCatalog(kind)).toEqual(parseCatalog(kind, rows))
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      `https://nousresearch.github.io/hermes-agent/docs/api/${kind}.json`,
      expect.objectContaining({ credentials: 'omit', signal: expect.any(AbortSignal) })
    )
  })

  it('only renders plugin images hosted on GitHub so the browser never fans out to third-party hosts', () => {
    const base = { name: 'x', tier: 'community', repo: 'https://github.com/o/r', sha: 'a'.repeat(40), version: '1.4.0' }

    const [github, offhost, http] = parseCatalog('plugins', [
      { ...base, name: 'github', image: 'https://raw.githubusercontent.com/o/r/abc/banner.png' },
      { ...base, name: 'offhost', image: 'https://cdn.example.com/banner.png' },
      { ...base, name: 'http', image: 'http://github.com/o/r/banner.png' }
    ])

    expect(github.imageUrl).toBe('https://raw.githubusercontent.com/o/r/abc/banner.png')
    expect(github.version).toBe('1.4.0')
    expect(offhost.imageUrl).toBeNull()
    expect(http.imageUrl).toBeNull()
  })

  it("marks official and verified plugins with their GitHub owner's avatar, and nothing else", () => {
    const [[curated, account]] = Object.entries(curation.logos.plugins)

    const [official, verified, hosted, community, elsewhere] = parseCatalog('plugins', [
      { name: 'official', tier: 'official', repo: 'https://github.com/acme/tools' },
      { name: 'verified', tier: 'verified', repo: 'https://github.com/acme-labs/plugin' },
      { name: curated, tier: 'verified', repo: 'https://github.com/someone/plugin' },
      { name: 'community', tier: 'community', repo: 'https://github.com/someone/plugin' },
      { name: 'elsewhere', tier: 'verified', repo: 'https://gitlab.com/acme/plugin' }
    ])

    expect(official.logoUrl).toBe('https://github.com/acme.png?size=96')
    expect(verified.logoUrl).toBe('https://github.com/acme-labs.png?size=96')
    // The curation file names the account for a plugin hosted away from its maker's own.
    expect(hosted.logoUrl).toBe(`https://github.com/${account}.png?size=96`)
    expect(community.logoUrl).toBeUndefined()
    expect(elsewhere.logoUrl).toBeUndefined()

    const [skill] = parseCatalog('skills', [{ name: 'skill', source: 'official', repo: 'https://github.com/acme/skills' }])

    expect(skill.logoUrl).toBeUndefined()
  })

  it('rejects a non-catalog response instead of treating an error payload as an empty catalog', () => {
    expect(() => parseCatalog('skills', { error: 'Service unavailable' })).toThrow('Invalid catalog response')
  })
})

describe('plugin-served usage', () => {
  it("reads a row's usage as its source's count, never this profile's", () => {
    const [entry] = parseCatalog('skills', [{ name: 'notes', identifier: 'plugin.team:notes', source: 'plugin.team', usage: 341 }])

    expect([entry.sourceUsage, entry.usage]).toEqual([341, undefined])
  })

  it('reads the version its source recommends, and none when the row names none', () => {
    const [picked, plain] = parseCatalog('skills', [
      { name: 'notes', identifier: 'plugin.team:notes', source: 'plugin.team', recommended_version: '3' },
      { name: 'retro', identifier: 'plugin.team:retro', source: 'plugin.team', recommended_version: null }
    ])

    expect([picked.recommendedVersion, plain.recommendedVersion]).toEqual(['3', undefined])
  })
})

describe('plugin-served lifecycle', () => {
  const row = (fields: object) => ({
    name: 'notes',
    identifier: 'plugin.team:notes',
    source: 'plugin.team',
    provider: { label: 'Team Skills', actions: ['install'] },
    ...fields
  })

  it('reads a row with no lifecycle fields as a live skill nobody here may manage', () => {
    const [entry] = parseCatalog('skills', [row({})])

    expect(entry.lifecycle).toEqual({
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
    })
  })

  it('reads why a skill is not live and what the viewer may do, dropping what the contract does not name', () => {
    const [entry] = parseCatalog('skills', [
      row({
        status: 'taken_down',
        status_by: 'admin',
        status_reason: 'Exposes credentials',
        status_changed_at_ms: 1765411200000,
        mine: true,
        manage: ['restore', 'approve', 'unpublish'],
        usage_unit: 'installs',
        published_at_ms: 1765000000000,
        requirements: ['Hermes 0.21.5+', '']
      })
    ])

    expect(entry.lifecycle).toEqual({
      installs: null,
      manage: ['unpublish', 'restore'],
      mine: true,
      publishedAt: 1765000000000,
      requirements: ['Hermes 0.21.5+'],
      status: 'taken_down',
      statusBy: 'admin',
      statusChangedAt: 1765411200000,
      statusReason: 'Exposes credentials',
      usageUnit: 'installs'
    })
  })

  it('gives a row of the public catalog no lifecycle', () => {
    const [entry] = parseCatalog('skills', [{ name: 'notes', identifier: 'official/notes', source: 'official' }])

    expect(entry.lifecycle).toBeUndefined()
  })
})

it('names who shared a team skill, and says "you" for the viewer\'s own', () => {
  const shared = { sharedBy: (name: string) => `Shared by ${name}`, sharedByYou: 'Shared by you' }
  const provider = { label: 'Team skills' } as Parameters<typeof catalogAuthor>[0]['provider']
  const row = (author: string) => ({ author, source: 'plugin.team', provider })

  expect(catalogAuthor(row('Ada Lovelace'), shared)).toBe('Shared by Ada Lovelace')
  expect(catalogAuthor(row('You'), shared)).toBe('Shared by you')
  expect(catalogAuthor(row(''), shared)).toBe('')
  expect(catalogAuthor({ author: 'NousResearch', source: 'official' }, shared)).toBe('NousResearch')
})
