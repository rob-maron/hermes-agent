import { createContext, type CSSProperties, type ReactNode } from 'react'

import type { CatalogCardVariant } from './catalog-card'
import type { CatalogEntry } from './catalog-data'

/** What a page that draws the browser's results itself is handed: the rows the page's query leaves,
 *  and the browser's own card, action and detail for each. */
export interface CatalogPreviewParts {
  /** The browser's results, in its order. Empty while the feed loads and when nothing matches. */
  entries: CatalogEntry[]
  /** The feed has not answered yet. */
  loading: boolean
  /** Absent with no rows to draw. */
  card?: (
    entry: CatalogEntry,
    index: number,
    variant: CatalogCardVariant,
    placement?: CSSProperties,
    shelved?: boolean
  ) => ReactNode
  /** The entry's install control, or its installed state. `labeled` spells the verb out. */
  action?: (entry: CatalogEntry, labeled?: boolean) => ReactNode
  /** Opens the browser's own detail for the entry. */
  onOpen?: (entry: CatalogEntry) => void
}

/** How the page around a catalog browser frames it. Empty everywhere but Hermes Market (redesign). */
export interface CatalogChrome {
  /** The page header owns the search: the tools row draws no field of its own. */
  searchHidden?: boolean
  /** Draw this in place of the browser's controls and shelves (the market overview's sections).
   *  The browser keeps the feed, the installs and the detail. */
  preview?: (parts: CatalogPreviewParts) => ReactNode
}

export const CatalogChromeContext = createContext<CatalogChrome>({})
