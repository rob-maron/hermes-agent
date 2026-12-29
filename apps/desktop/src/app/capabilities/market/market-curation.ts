import nvidiaLogo from '@/assets/market-nvidia.svg'

import { pluginTier } from '../catalog/catalog-curation'
import type { CatalogEntry, CatalogKind } from '../catalog/catalog-data'
import type { CatalogSortChoice } from '../catalog/catalog-query'

export interface DiscoverFilters {
  kind: CatalogKind | 'all'
  installation: 'any' | 'installed' | 'available'
  categories: string[]
  tags: string[]
  plugins: string[]
  skills: string[]
  sharedBy: string[]
  sort: CatalogSortChoice
}

export const initialFilters: DiscoverFilters = {
  kind: 'all',
  installation: 'any',
  categories: [],
  tags: [],
  plugins: [],
  skills: [],
  sharedBy: [],
  sort: 'auto'
}

export function filterCount(filters: DiscoverFilters) {
  return (
    filters.sharedBy.length +
    filters.categories.length +
    filters.tags.length +
    filters.plugins.length +
    filters.skills.length +
    Number(filters.kind !== 'all') +
    Number(filters.installation !== 'any')
  )
}

// Keep the public shortlist and the visible results on the same sources.
export function includesKind(filters: DiscoverFilters, kind: CatalogKind) {
  return (
    (filters.kind === 'all' || filters.kind === kind) &&
    (filters[kind].length > 0 || (!filters.skills.length && !filters.plugins.length))
  )
}

export function includesPublic(filters: DiscoverFilters, kind: CatalogKind) {
  return !filters.sharedBy.length || (kind === 'skills' && filters.sharedBy.includes('community'))
}

// These publishers' listings carry an illustration. Show the company's own logo instead.
const PUBLISHER_ART = new Map([['nvidia', nvidiaLogo]])

/** Only a verified listing's author is the company itself, so only that tier can borrow its logo. */
export function publisherArt(entry: Pick<CatalogEntry, 'author' | 'source'>) {
  return pluginTier(entry) === 'verified' ? PUBLISHER_ART.get(entry.author.toLowerCase()) : undefined
}

// The compact row previews the existing Desktop category in published order.
export const desktopCategory = 'desktop'

export function pluginShelves(entries: CatalogEntry[]) {
  const official: CatalogEntry[] = []
  const partner: CatalogEntry[] = []
  const tools: CatalogEntry[] = []
  const community: CatalogEntry[] = []

  // Keep catalog order within each section and show each plugin only once.
  for (const entry of entries) {
    const tier = pluginTier(entry)
    if (tier === 'official' && official.length < 4) {
      official.push(entry)
    } else if (tier === 'verified' && partner.length < 2) {
      partner.push(entry)
    } else if (entry.category === desktopCategory && tools.length < 8) {
      tools.push(entry)
    } else if (tier !== 'official' && community.length < 5) {
      community.push(entry)
    }
  }
  return { official, partner, tools, community }
}
