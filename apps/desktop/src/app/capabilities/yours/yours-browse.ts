import { useMemo, useState } from 'react'

import { NO_YOUR_FILTERS, type YourFilters } from './your-skill'

/** The filters in force on the "Your skills" directory. The page's header owns it, so the filters
 *  last while the directory redraws. */
export interface YoursBrowse {
  filters: YourFilters
  set: (patch: Partial<YourFilters>) => void
}

export function useYoursBrowse(): YoursBrowse {
  const [filters, setFilters] = useState<YourFilters>(NO_YOUR_FILTERS)

  return useMemo(() => ({ filters, set: patch => setFilters(current => ({ ...current, ...patch })) }), [filters])
}
