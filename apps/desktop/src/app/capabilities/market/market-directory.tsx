import type { ReactNode } from 'react'

import { useI18n } from '@/i18n'

import type { CatalogKind } from '../catalog/catalog-data'
import type { MarketSkillsView } from '../catalog/skills-view'

interface MarketDirectoryProps {
  children: ReactNode
  /** A plugin's page is open in place of a built-in one. It brings its own title. */
  contributed: boolean
  /** A category page has its own title and trail. */
  drilldown: boolean
  handOff?: ReactNode
  kind: CatalogKind
  scope?: ReactNode
  /** Your skills, Community and any page a plugin adds. */
  switcher?: ReactNode
  view: MarketSkillsView
}

/** What Skills or Plugins lists, under a title that scrolls with it. */
export function MarketDirectory(props: MarketDirectoryProps) {
  const { children, contributed, drilldown, handOff, kind, scope, switcher, view } = props
  const { t } = useI18n()
  const copy = t.catalog.market
  const { views, yoursSubtitle } = copy.directory
  const own = view === 'yours'
  const [title, note] =
    kind === 'plugins'
      ? [copy.scopes.plugins, handOff]
      : own
        ? [views.yours, yoursSubtitle]
        : [copy.community, copy.communityInfo]

  return (
    <>
      {!(drilldown && !contributed && (kind === 'plugins' || !own)) && (
        <header className="market-directory-head flex flex-wrap items-center justify-between gap-3">
          {!contributed && (
            <div className="ps-5">
              <h2 className="text-xl font-semibold">{title}</h2>
              {note && <p className="mt-1 text-[0.8125rem] leading-5 font-medium text-(--ui-text-secondary)">{note}</p>}
            </div>
          )}
          <div className="ms-auto flex max-w-full flex-wrap items-center gap-2.5">
            {!contributed && scope}
            {switcher}
          </div>
        </header>
      )}
      {children}
    </>
  )
}
