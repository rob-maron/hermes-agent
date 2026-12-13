import { createContext, useContext, useEffect } from 'react'

type MarketGroup = 'plugins' | 'skills'

interface MarketOverview {
  /** A group says whether it has anything to show, so the page can tell a search with no matches. */
  report: (group: MarketGroup, shown: boolean) => void
  /** The Plugins group is showing: the Skills group draws the one hairline between them. */
  divided: boolean
}

/** The overview's two groups are drawn deep inside their own catalogs (each filters its own feed);
 *  this is how they tell the page above what they ended up showing. */
export const MarketOverviewContext = createContext<MarketOverview | null>(null)

export function useMarketGroup(group: MarketGroup, shown: boolean): boolean {
  const overview = useContext(MarketOverviewContext)
  const report = overview?.report

  useEffect(() => report?.(group, shown), [group, report, shown])

  return overview?.divided ?? false
}
