import './market.css'

import { type ReactNode, useCallback, useMemo, useState } from 'react'

import { EmptyState } from '@/components/ui/empty-state'
import { useI18n } from '@/i18n'

import { PageToolsBar } from '../../page-search-shell'
import { type CatalogChrome, CatalogChromeContext } from '../catalog/catalog-chrome'
import { MARKET_TITLE } from '../catalog/catalog-drilldown'

import { MarketOverviewContext } from './market-overview'
import { MarketPlugins } from './market-plugins'

interface MarketHomeProps {
  /** The Plugins tab and the Skills tab, each wired as its own view wires it: the overview only
   *  redraws what they list, so installs, details and their dialogs stay theirs. */
  plugins: ReactNode
  skills: ReactNode
  /** The header's search. */
  query: string
  onShowPlugins: () => void
}

/** Hermes Market's overview (All): the plugin catalog's featured and official picks, one hairline,
 *  then the team's most installed skills and the first community ones. A search narrows every
 *  section and drops the ones left empty. */
export function MarketHome({ onShowPlugins, plugins, query, skills }: MarketHomeProps) {
  const { t } = useI18n()
  const [shown, setShown] = useState({ plugins: true, skills: true })

  const report = useCallback(
    (group: 'plugins' | 'skills', value: boolean) =>
      setShown(current => (current[group] === value ? current : { ...current, [group]: value })),
    []
  )

  const overview = useMemo(() => ({ divided: shown.plugins, report }), [report, shown.plugins])

  const chrome = useMemo<CatalogChrome>(
    () => ({ preview: parts => <MarketPlugins onShowAll={onShowPlugins} parts={parts} /> }),
    [onShowPlugins]
  )

  return (
    <MarketOverviewContext.Provider value={overview}>
      <div className="market-page" data-market="all">
        <CatalogChromeContext.Provider value={chrome}>{plugins}</CatalogChromeContext.Provider>
        {skills}
        {!shown.plugins && !shown.skills && query.trim() && (
          <EmptyState title={t.catalog.team.market.noMatches(query.trim())} />
        )}
      </div>
    </MarketOverviewContext.Provider>
  )
}

/** The header's search owns the query on the Plugins view: its tools row draws no field. */
const HEADER_SEARCH: CatalogChrome = { searchHidden: true }

interface MarketPluginsViewProps {
  /** Hermes Market's Plugins view; anywhere else the content renders as it is. */
  active: boolean
  /** A category page is open: it draws its own header and keeps its tools in its own flow. */
  inline: boolean
  /** The agent installs go to, at the end of the tools row. */
  scope?: ReactNode
  children: ReactNode
}

/** Hermes Market's Plugins view: the whole plugin catalog under a tools row of its own (its filters,
 *  its sort and its setup actions), since the page has no tab row for a second row to sit under. */
export function MarketPluginsView({ active, children, inline, scope }: MarketPluginsViewProps) {
  if (!active) {
    return <>{children}</>
  }

  return (
    <PageToolsBar action={scope} hidden={inline} title={MARKET_TITLE}>
      <CatalogChromeContext.Provider value={HEADER_SEARCH}>{children}</CatalogChromeContext.Provider>
    </PageToolsBar>
  )
}
