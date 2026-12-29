import { createContext, type Dispatch, type SetStateAction, useContext, useState } from 'react'

import { type CatalogFacets, type CatalogSortChoice, EMPTY_FACETS } from '../catalog/catalog-query'
import { NO_YOUR_FILTERS, type YourFilters } from '../yours/your-skill'

import { type DiscoverFilters, initialFilters } from './market-curation'
import type { MarketScope } from './market-navigation'

/** What narrows the list on Skills or Plugins. */
export interface ListChoices {
  facets: CatalogFacets
  sort: CatalogSortChoice
  yours: YourFilters
}

export const NO_LIST_CHOICES: ListChoices = { facets: EMPTY_FACETS, sort: 'auto', yours: NO_YOUR_FILTERS }

type HeldChoices = readonly [ListChoices, Dispatch<SetStateAction<ListChoices>>]

/** Holds the choices above the list in Hermes Market, where a submitted search takes the list's place. */
export const ListChoicesContext = createContext<HeldChoices | null>(null)

export function useListChoices(): HeldChoices {
  const held = useContext(ListChoicesContext)
  const own = useState(NO_LIST_CHOICES)
  return held ?? own
}

/** The other way round: a filter picked while a search runs cancels it, and the list takes it over. */
export const heldChoices = (
  choices: ListChoices,
  kind: 'plugins' | 'skills',
  filters: DiscoverFilters
): ListChoices => ({
  ...choices,
  sort: filters.sort,
  facets: {
    ...choices.facets,
    categories: filters.categories,
    tags: filters.tags,
    sources: filters[kind],
    installedOnly: filters.installation === 'installed'
  }
})

/** The same choices for the results of a submitted search, so it searches what the list was showing. */
export function listFilters(kind: MarketScope, { facets, sort }: ListChoices): DiscoverFilters {
  return {
    ...initialFilters,
    kind,
    categories: facets.categories,
    tags: facets.tags,
    installation: facets.installedOnly ? 'installed' : 'any',
    sort,
    ...(kind !== 'all' && { [kind]: facets.sources })
  }
}
