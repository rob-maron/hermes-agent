import { createContext, type ReactNode, useContext, useEffect, useMemo } from 'react'

import { type CatalogEntry, type CatalogKind, catalogLabel } from '../catalog/catalog-data'
import { bestCatalogMatches, EMPTY_FACETS, filterCatalog, resolveCatalogSort } from '../catalog/catalog-query'

import { type DiscoverFilters, includesKind, includesPublic } from './market-curation'
import { isPreview, type SkillSource } from './market-discovery-sources'
import type { MarketImpression } from './market-metrics'
import type { MarketAnswer } from './market-search'
import { queryMarket } from './market-task'

export type MarketShelf = 'official' | 'skills' | 'partner' | 'tools' | 'community' | 'plugin_results' | 'skill_results'

export interface MarketCatalog {
  // Keep the full result set out of every card's props. React's development
  // performance tracing otherwise walks up to 100k entries when queries change.
  getEntries: () => Pick<MarketGroup, 'catalog' | 'feed' | 'eligible' | 'failed'> & { rows: CatalogEntry[] }
  loading: boolean
  isInstalled: (entry: CatalogEntry) => boolean
  action: (entry: CatalogEntry, labeled?: boolean) => ReactNode
  onOpen: (entry: CatalogEntry) => void
}

export interface MarketGroup {
  catalog: CatalogEntry[]
  feed: CatalogEntry[]
  loading: boolean
  eligible: CatalogEntry[]
  failed: boolean
  visible: boolean
  names: { name: string; kind: CatalogKind; order: number }[]
}

interface MarketOverview {
  preview: (kind: CatalogKind, parts: MarketCatalog) => ReactNode
  report: (kind: CatalogKind, group: MarketGroup) => void
  groups: Record<CatalogKind, MarketGroup>
  fallback: boolean
  follow: (field: 'categories' | 'tags', value: string) => void
  filters: DiscoverFilters
  answer: MarketAnswer | null
  sources: SkillSource[]
  query: string
  results: boolean
  seen: Set<MarketImpression>
  belowSkills: HTMLDivElement | null
}

export const InMarket = createContext(false)
export const MarketOverviewContext = createContext<MarketOverview | null>(null)

// Installed entries can take a local id. Their public source and identifier stay stable.
export function resultOrder(
  answer: MarketAnswer | null,
  sort: DiscoverFilters['sort'],
  kind: CatalogKind,
  entry: CatalogEntry
) {
  if (!answer || isPreview(entry) || (sort !== 'auto' && sort !== 'relevance')) {
    return 0
  }
  const id = entry.source + ':' + entry.identifier
  const rank = answer.matches.findIndex(match => match.kind === kind && match.entry.id === id)
  return rank < 0 ? 0 : rank - answer.matches.length
}

export function useMarketGroup(group: CatalogKind, parts: MarketCatalog) {
  const overview = useContext(MarketOverviewContext)!
  const { report, answer, results, fallback } = overview
  const { sort } = overview.filters
  const { loading } = parts
  const { rows: entries, catalog, feed, eligible, failed } = parts.getEntries()
  const visible = loading || entries.length > 0 || (group === 'skills' && !results && overview.sources.length > 0)
  useEffect(() => {
    const names = answer
      ? entries.map(entry => ({
          name: isPreview(entry) ? entry.name : (entry.title ?? catalogLabel(entry.name)),
          kind: group,
          order: resultOrder(answer, sort, group, entry)
        }))
      : []
    report(group, { catalog, feed, failed, visible, names, loading, eligible })
  }, [answer, catalog, entries, failed, feed, group, eligible, loading, report, sort, visible])
  return { ...overview, results: results && !fallback, entries: fallback ? overview.groups[group].catalog : entries }
}

function matchingRows(
  entries: CatalogEntry[],
  filters: DiscoverFilters,
  kind: CatalogKind,
  installed: MarketCatalog['isInstalled']
) {
  const { categories, tags, installation } = filters
  const facets = {
    ...EMPTY_FACETS,
    categories,
    tags,
    sources: filters[kind],
    installedOnly: installation === 'installed'
  }
  const rows = filterCatalog(entries, facets, '', installed, kind)
  return installation === 'available' ? rows.filter(entry => !installed(entry)) : rows
}

// Discover and the full catalog use the same query. Private rows live only in this component.
// Keep them out of the public cache, details, keyboard navigation and install paths.
export function useDiscoverResults(
  kind: CatalogKind,
  catalog: CatalogEntry[],
  feed: CatalogEntry[],
  query: string,
  installed: (entry: CatalogEntry) => boolean,
  failed: boolean,
  close: () => void
) {
  const overview = useContext(MarketOverviewContext)
  const { filters, sources, results, answer } = overview ?? {}
  // Share the visible catalog and installation filters with conversational search.
  const eligible = useMemo(() => {
    if (!filters) {
      return catalog
    }
    return includesKind(filters, kind) && includesPublic(filters, kind)
      ? matchingRows(catalog, filters, kind, installed)
      : []
  }, [catalog, filters, installed, kind])
  const recommended = useMemo(() => {
    if (!answer) {
      return eligible
    }
    const keys = new Map(
      answer.matches.flatMap(({ kind: type, entry }, i) => (type === kind ? [[entry.id, i] as const] : []))
    )
    // Resolve back to the current feed, including any merged installation state.
    const rank = (entry: CatalogEntry) => keys.get(entry.source + ':' + entry.identifier) ?? -1
    return eligible.filter(entry => rank(entry) >= 0).sort((a, b) => rank(a) - rank(b))
  }, [answer, eligible, kind])
  const rows = useMemo(() => {
    if (!filters || !results) {
      return catalog
    }
    const { sharedBy, sort } = filters
    if (!includesKind(filters, kind)) {
      return []
    }
    const shared =
      kind === 'skills' && !filters.skills.length
        ? sources?.filter(s => !sharedBy.length || sharedBy.includes(s.id)).flatMap(s => s.entries)
        : undefined
    const isInstalled = (entry: CatalogEntry) =>
      isPreview(entry) ? Boolean(entry.preview.installed) : installed(entry)
    // A source can omit install state. Unknown rows belong only in the unfiltered list.
    const known =
      filters.installation === 'any' ? shared : shared?.filter(entry => typeof entry.preview.installed === 'boolean')
    const local = known?.length ? matchingRows(known, filters, kind, isInstalled) : []
    const previews = answer ? bestCatalogMatches(local, answer.terms, 2, 'local') : local
    const candidates = previews.length ? [...recommended, ...previews] : recommended
    const order =
      answer && (sort === 'auto' || sort === 'relevance') ? 'discover' : resolveCatalogSort(sort, kind, query)
    return queryMarket(candidates, EMPTY_FACETS, answer ? '' : query, isInstalled, kind, order)
  }, [answer, catalog, filters, installed, kind, query, recommended, results, sources])
  const publicRows = useMemo(
    () => (results && kind === 'skills' && sources?.length ? rows.filter(entry => !isPreview(entry)) : rows),
    [kind, results, rows, sources]
  )
  if (!overview) {
    return null
  }

  // The overview owns the visible filters. The catalog's local facets belong to its own page.
  const follow = (field: 'categories' | 'tags', value: string) => {
    overview.follow(field, value)
    close()
  }

  return {
    getEntries: () => ({ rows, catalog, feed, eligible, failed }),
    publicRows: overview.fallback ? catalog : publicRows,
    preview: overview.preview,
    onCategory: (category: string) => follow('categories', category),
    onTag: (tag: string) => follow('tags', tag)
  }
}
