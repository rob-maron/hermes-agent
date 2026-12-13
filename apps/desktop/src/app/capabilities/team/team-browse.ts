import { useMemo, useState } from 'react'

import { NO_FILTERS, type TeamFilters } from './team-filtering'

/** Where the Team Skills directory stands: on its category tiles (`page` null) or on the page one
 *  of them opened, with the filters in force. The page's header reads it too (its trail and name),
 *  so it lives above the directory. */
export interface TeamBrowse {
  /** A tile's id (`TeamCategoryTile.id`), or null on the tiles. */
  page: string | null
  filters: TeamFilters
  set: (patch: Partial<TeamFilters>) => void
  /** Opens a tile's page, or returns to the tiles (null), with nothing filtered. */
  open: (page: string | null) => void
  /** Leaves the page for the search's matches across every category. */
  widen: () => void
}

export function useTeamBrowse(): TeamBrowse {
  const [state, setState] = useState<Pick<TeamBrowse, 'filters' | 'page'>>({ filters: NO_FILTERS, page: null })

  return useMemo(
    () => ({
      ...state,
      // The order someone chose is theirs: it carries from page to page.
      open: page => setState(current => ({ filters: { ...NO_FILTERS, sort: current.filters.sort }, page })),
      set: patch => setState(current => ({ ...current, filters: { ...current.filters, ...patch } })),
      widen: () => setState(current => ({ filters: { ...current.filters, categories: [] }, page: null }))
    }),
    [state]
  )
}
