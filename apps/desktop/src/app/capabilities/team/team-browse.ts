import { useMemo, useState } from 'react'

import { NO_FILTERS, type TeamFilters } from './team-filtering'

/** The filters in force on the Team Skills directory. The page's header owns it, so the filters
 *  last while the directory redraws. */
export interface TeamBrowse {
  filters: TeamFilters
  set: (patch: Partial<TeamFilters>) => void
}

export function useTeamBrowse(): TeamBrowse {
  const [filters, setFilters] = useState<TeamFilters>(NO_FILTERS)

  return useMemo(() => ({ filters, set: patch => setFilters(current => ({ ...current, ...patch })) }), [filters])
}
