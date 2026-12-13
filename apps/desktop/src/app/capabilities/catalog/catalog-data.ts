import { skillCatalogInstallIdentifier } from '@hermes/shared'
import { queryOptions, useQuery } from '@tanstack/react-query'

import { CATALOG_ORIGIN } from '@/lib/plugin-catalog'
import { queryClient } from '@/lib/query-client'
import type { CatalogManagedInstallation, CatalogProvider } from '@/types/skill-catalog'

import { curatedFeaturedRank, curationOwnsArtwork, officialCatalogArtwork, pluginLogoUrl } from './catalog-curation'
import { downloadCatalog } from './catalog-download'
import type { CatalogFeedMessage, CatalogFeedNext, CatalogFeedRequest } from './catalog-feed.worker'
import CatalogFeedWorker from './catalog-feed.worker?worker&inline'
import { type CatalogLifecycle, catalogLifecycle } from './catalog-lifecycle'

export type CatalogKind = 'skills' | 'plugins'

export interface CatalogEntry {
  id: string
  name: string
  description: string
  overview: string
  category: string
  categoryLabel: string
  source: string
  provider?: CatalogProvider
  /** A plugin-served row's lifecycle facts (live or not, who may manage it, what its usage counts). */
  lifecycle?: CatalogLifecycle
  /** On an installed plugin-served entry: how its source lists the skill. The entry itself stays
   *  this profile's copy (its own name and folder); the team's surfaces show the source's words,
   *  and file it under the source's category (`uncategorized` when the source gives none). */
  listing?: { name: string; description: string; author: string | null; category: string }
  management?: CatalogManagedInstallation
  author: string
  identifier: string
  installIdentifier?: string | null
  repo: string
  sha: string
  subdir: string
  version: string
  requiresHermes: string
  tags: string[]
  platforms: string[]
  requirements: string[]
  tools: string[]
  hooks: string[]
  middleware?: string[]
  commands?: string[]
  license?: string
  sourceUrl: string | null
  docsUrl: string | null
  /** Catalog-provided media, restricted to the same GitHub hosts as the website. */
  imageUrl: string | null
  /** An official or verified plugin's mark: its GitHub owner's avatar (see `pluginLogoUrl`). */
  logoUrl?: string
  screenshots?: string[]
  addedAt?: string
  /** Installed skill the user locked against agent edits. */
  locked?: boolean
  /** Installed skill's use count (skills only). */
  usage?: number
  /** How many of the serving source's users use it, as a plugin-served row reports (skills only).
   *  Catalog cards and "Most used" rank by it; `usage` stays this profile's own count. */
  sourceUsage?: number
  /** The version the serving source recommends, as a plugin-served row reports (skills only):
   *  a team's Recommended pick. */
  recommendedVersion?: string
  /** Installed entry with a newer upstream version. */
  updateAvailable?: boolean
  updatedAt?: string
  stars: number | null
  /** 1-based curated hero rank from the catalog feed (`catalog-curation.json`). */
  featured?: number
  search: string
  /** Name and identifier in search form (see `searchText`), for name-first ranking. */
  searchNames: string[]
  /** Tools, commands, category, author and tags in search form, the ranker's metadata tier. */
  searchMetadata: string
}

// The public domain redirects here without CORS headers on the redirect.
// Use the docs' actual static host, not GitHub's API or repository endpoints.
const CATALOG_BASE = 'https://nousresearch.github.io/hermes-agent/docs/api'
/** A download with no new bytes for this long is aborted (inactivity, not total time). */
const CATALOG_STALL_MS = 60_000
/** Rows per message from the feed worker: a slice is parsed and listed in a few milliseconds, so
 *  the window keeps answering input while a ~100k-row snapshot arrives. */
const FEED_SLICE_ROWS = 1000
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter(v => typeof v === 'string') : [])

const IMAGE_HOSTS = new Set(['raw.githubusercontent.com', 'github.com'])

// URL.parse, not `new URL` in try/catch: most skill rows carry no repo or docs
// URL, and 200k thrown TypeErrors cost ~0.7s of main thread per catalog load.
const parseUrl = (value: unknown) => URL.parse(text(value))

/** Mirrors scripts/validate_plugin_catalog.py: https on a GitHub host, else no image. */
export function catalogImageUrl(value: unknown): string | null {
  const url = parseUrl(value)
  const host = url?.hostname.toLowerCase() ?? ''

  return url?.protocol === 'https:' && (IMAGE_HOSTS.has(host) || host.endsWith('.githubusercontent.com'))
    ? url.href
    : null
}

function webUrl(value: unknown): string | null {
  const url = parseUrl(value)

  return url?.protocol === 'https:' || url?.protocol === 'http:' ? url.href : null
}

/** Display form of a source or category id: domains stay verbatim (`browse.sh`),
 *  slugs read as words (`software-development` → `Software Development`). */
export const catalogLabel = (value: string) =>
  value.includes('.') ? value : value.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase())

/** The count a catalog card shows and "Most used" ranks by: the source's, when it reports one. */
export const shownUsage = (entry: CatalogEntry) => entry.sourceUsage ?? entry.usage

/** The name a team source (Collective Wisdom) gives the signed-in person as a skill's author. */
const PROVIDER_VIEWER = 'You'

type SharedByCopy = { sharedBy: (name: string) => string; sharedByYou: string }

/** The author line beside the source badge: empty when there is no author or it would only repeat the badge.
 *  A provider row's badge is its provider label (`catalog-metadata.tsx`), so that label counts as the badge too.
 *  With `shared`, a provider row reads "Shared by {name}", or "Shared by you" for the viewer's own. */
export const catalogAuthor = (
  { author, source, provider }: Pick<CatalogEntry, 'author' | 'source'> & Partial<Pick<CatalogEntry, 'provider'>>,
  shared?: SharedByCopy
) => {
  const badge = (provider?.label ?? catalogLabel(source)).toLowerCase()

  if (!author || author.toLowerCase() === badge || author.toLowerCase() === catalogLabel(source).toLowerCase()) {
    return ''
  }

  if (!provider || !shared) {
    return author
  }

  return author === PROVIDER_VIEWER ? shared.sharedByYou : shared.sharedBy(author)
}

const isoDate = (value: unknown) => (Number.isFinite(Date.parse(text(value))) ? text(value) : undefined)

/** Search form of text or a query: lowercase, `-`/`_` read as spaces, whitespace collapsed. */
export function searchText(value: string) {
  const lower = value.toLowerCase()

  // Most names are already plain words; skip the regex pass over a 100k-row feed when nothing changes.
  return /[-_\s]/.test(lower) ? lower.replace(/[-_\s]+/g, ' ').trim() : lower
}

/** Name and identifier in search form, once each (they are usually the same slug). */
function searchNames(name: string, identifier: string) {
  const byName = searchText(name)
  const byIdentifier = identifier === name ? byName : searchText(identifier)

  return byIdentifier === byName ? [byName] : [byName, byIdentifier]
}

/** Where an entry points: install id, source/docs links, artwork. */
function catalogLinks(kind: CatalogKind, row: any, rawName: string, source: string) {
  return {
    installIdentifier:
      kind === 'skills'
        ? skillCatalogInstallIdentifier({
            name: rawName,
            source,
            identifier: text(row.identifier),
            installIdentifier: text(row.installIdentifier)
          })
        : null,
    sourceUrl: webUrl(row.repo || row.sourceUrl),
    docsUrl:
      webUrl(row.docsUrl) || (text(row.docsPath) ? `${CATALOG_ORIGIN}/docs/user-guide/skills/${text(row.docsPath)}` : null),
    imageUrl: curationOwnsArtwork(kind, row) ? officialCatalogArtwork(kind, row) : catalogImageUrl(row.image),
    // For plugins `source` is the tier.
    logoUrl: kind === 'plugins' ? pluginLogoUrl(rawName, source, text(row.repo)) : undefined,
    screenshots:
      kind === 'plugins'
        ? strings(row.screenshots)
            .map(catalogImageUrl)
            .filter((url): url is string => url !== null)
        : []
  }
}

/** Ranking signals: dates, stars, curated rank. */
function catalogSignals(kind: CatalogKind, row: any) {
  return {
    addedAt: isoDate(row.addedAt),
    updatedAt: isoDate(row.updatedAt),
    stars: typeof row.stars === 'number' && Number.isFinite(row.stars) ? row.stars : null,
    // A plugin-served row may say how many of its source's users use it.
    ...(typeof row.usage === 'number' && Number.isFinite(row.usage) && row.usage >= 0 ? { sourceUsage: row.usage } : {}),
    // ...and which version it recommends.
    ...(text(row.recommended_version) ? { recommendedVersion: text(row.recommended_version) } : {}),
    featured: typeof row.featured === 'number' && row.featured > 0 ? row.featured : curatedFeaturedRank(kind, row)
  }
}

function catalogEntry(kind: CatalogKind, row: any): CatalogEntry {
  const rawName = text(row.name)
  // Registry rows occasionally carry a stray front-matter delimiter ("---")
  // as their name; show the slug instead of a blank title.
  const name = /[\p{L}\p{N}]/u.test(rawName) ? rawName : text(row.identifier) || rawName
  const source = text(kind === 'plugins' ? row.tier : row.source)
  const identifier = text(row.identifier) || rawName
  const caps = row.capabilities ?? {}
  const category = text(row.category) || 'uncategorized'
  const categoryLabel = text(row.categoryLabel) || category
  const tags = strings(row.tags)
  const tools = strings(caps.providesTools)
  const hooks = strings(caps.providesHooks)
  const middleware = strings(caps.providesMiddleware)
  const commands = strings(row.commands)
  const platforms = strings(row.platforms)
  const requirements = strings(kind === 'plugins' ? caps.requiresEnv : row.envVars)
  const author = text(row.maintainer ?? row.author)
  const description = text(row.description)

  return {
    ...(row.provider ? { provider: row.provider as CatalogProvider, lifecycle: catalogLifecycle(row) } : {}),
    id: row.provider ? identifier : `${source}:${identifier}`,
    name,
    description,
    overview: text(row.overview),
    category,
    categoryLabel,
    source,
    author,
    identifier,
    repo: text(row.repo),
    sha: text(row.sha),
    subdir: text(row.subdir),
    version: text(row.version),
    requiresHermes: text(row.requiresHermes),
    tags,
    tools,
    hooks,
    middleware,
    commands,
    license: text(row.license) || undefined,
    platforms,
    requirements,
    ...catalogLinks(kind, row, rawName, source),
    ...catalogSignals(kind, row),
    search: [
      name,
      identifier,
      catalogLabel(name),
      description,
      text(row.overview),
      author,
      category,
      categoryLabel,
      source,
      ...tags,
      ...tools,
      ...hooks,
      ...platforms,
      ...requirements,
      ...commands,
      ...middleware
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase(),
    // Normalized once here, off the typing path: per-keystroke normalization of a 100k-row feed
    // cost ~180 ms on a one-letter search. The display label (`catalogLabel`) normalizes to the
    // same text as the name, so name and identifier cover it.
    searchNames: searchNames(name, identifier),
    searchMetadata: searchText([...tools, ...commands, category, categoryLabel, author, ...tags].filter(Boolean).join(' '))
  }
}

/** Lists one run of feed rows. A later row with an id already listed replaces the earlier one. */
function addCatalogRows(kind: CatalogKind, entries: Map<string, CatalogEntry>, rows: unknown[]) {
  for (const row of rows) {
    if (row && typeof row === 'object' && text((row as { name?: unknown }).name)) {
      const entry = catalogEntry(kind, row)

      entries.set(entry.id, entry)
    }
  }
}

export function parseCatalog(kind: CatalogKind, data: unknown): CatalogEntry[] {
  if (!Array.isArray(data)) {
    throw new Error('Invalid catalog response')
  }

  const entries = new Map<string, CatalogEntry>()

  addCatalogRows(kind, entries, data)

  return [...entries.values()]
}

/** Rejects `fetchCatalogOffThread` when the worker itself never ran (its script did not load, or
 *  the page may not start one); `fetchCatalog` then downloads in place. */
const FEED_WORKER_UNAVAILABLE = new Error('Catalog feed worker unavailable')

/** The snapshot through the feed worker: downloaded and parsed off the page's thread, then listed
 *  here one slice per message, each its own short task, with the next slice asked for only once
 *  this one is listed. The worker ends with the download, and its memory with it. */
function fetchCatalogOffThread(kind: CatalogKind, url: string): Promise<CatalogEntry[]> {
  return new Promise((resolve, reject) => {
    let worker: Worker

    try {
      worker = new CatalogFeedWorker()
    } catch {
      reject(FEED_WORKER_UNAVAILABLE)

      return
    }

    const entries = new Map<string, CatalogEntry>()

    worker.onmessage = ({ data }: MessageEvent<CatalogFeedMessage>) => {
      if (data.type === 'rows') {
        addCatalogRows(kind, entries, JSON.parse(data.json) as unknown[])
        worker.postMessage('next' satisfies CatalogFeedNext)

        return
      }

      worker.terminate()

      if (data.type === 'done') {
        resolve([...entries.values()])
      } else {
        reject(new Error(data.message))
      }
    }

    // The worker reports every failure of the download as a message, so an error event is a
    // worker that did not start.
    worker.onerror = () => {
      worker.terminate()
      reject(FEED_WORKER_UNAVAILABLE)
    }

    worker.postMessage({ url, stallMs: CATALOG_STALL_MS, sliceRows: FEED_SLICE_ROWS } satisfies CatalogFeedRequest)
  })
}

/** One published snapshot as catalog entries. The download and the parse of the whole text run in
 *  a worker (`catalog-feed.worker.ts`), so the window never freezes on a ~70 MB feed; without a
 *  worker (tests, or a page that cannot start one) the same download runs in place. */
export async function fetchCatalog(kind: CatalogKind): Promise<CatalogEntry[]> {
  const url = `${CATALOG_BASE}/${kind}.json`

  if (typeof Worker === 'function') {
    try {
      return await fetchCatalogOffThread(kind, url)
    } catch (error) {
      if (error !== FEED_WORKER_UNAVAILABLE) {
        throw error
      }
    }
  }

  return parseCatalog(kind, await downloadCatalog(url, CATALOG_STALL_MS))
}

const catalogQuery = (kind: CatalogKind) =>
  queryOptions({
    queryKey: ['public-catalog', kind],
    queryFn: () => fetchCatalog(kind),
    staleTime: 30 * 60_000,
    // The skills snapshot parses to ~100k rows; release it once the page has
    // been left long enough that a revisit is a fresh browse anyway.
    gcTime: 30 * 60_000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    refetchOnMount: false,
    retryOnMount: false,
    retry: false
  })

export function useCatalog(kind: CatalogKind, wanted = true) {
  return useQuery({
    ...catalogQuery(kind),
    // A failed catalog stays parked across remounts (tab switches) until the
    // user explicitly chooses Try again. A page that lists only what is installed never asks.
    enabled: query => wanted && query.state.status !== 'error'
  })
}

/** Warm a catalog while the browser is idle so switching tabs doesn't pay the fetch + parse. */
export function prefetchCatalogWhenIdle(kind: CatalogKind) {
  const prefetch = () => void queryClient.prefetchQuery(catalogQuery(kind))

  if (typeof window.requestIdleCallback === 'function') {
    let cancelled = false

    const id = window.requestIdleCallback(() => {
      if (!cancelled) {
        prefetch()
      }
    }, { timeout: 5_000 })

    return () => {
      cancelled = true

      if (typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(id)
      }
    }
  }

  const id = window.setTimeout(prefetch, 0)

  return () => {
    window.clearTimeout(id)
  }
}
