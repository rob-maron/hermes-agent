import { useMemo } from 'react'

import { MARKET_SKILLS_TABS_AREA } from '@/app/routes'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { ContribBoundary, ContribRender } from '@/contrib/react/boundary'
import { useContributions } from '@/contrib/react/use-contributions'
import { registry } from '@/contrib/registry'
import { useI18n } from '@/i18n'

import { useRouteEnumParam } from '../../hooks/use-route-enum-param'

import { SKILLS_VIEW_PARAM } from './store'

/** The built-in destinations linked from the overview. */
export type MarketSkillsView = 'yours' | 'discover'

export function useSkillsTabs() {
  const tabs = useContributions(MARKET_SKILLS_TABS_AREA)
  return useMemo(
    () =>
      tabs.flatMap(tab =>
        typeof tab.title === 'string' && tab.title.trim() && typeof tab.render === 'function'
          ? [{ id: tab.id, label: tab.title, data: tab.data, render: tab.render, key: registry.registrationKey(tab) }]
          : []
      ),
    [tabs]
  )
}

/** Use one registry snapshot for the switch, URL and body. An absent plugin falls back to the
 *  default without rewriting a deep link while plugins are still loading. */
export function useMarketSkillsView(
  active: boolean,
  directory?: { views: Record<'yours' | 'community', string>; viewsLabel: string }
) {
  const { t } = useI18n()
  const tabs = useSkillsTabs()
  const options = [
    { id: 'yours', label: directory?.views.yours ?? t.skills.tabSkills },
    ...tabs,
    ...(directory ? [{ id: 'discover', label: directory.views.community }] : [])
  ]
  const [view, setView] = useRouteEnumParam(
    SKILLS_VIEW_PARAM,
    options.map(option => option.id),
    'yours'
  )
  const builtin: MarketSkillsView = view === 'discover' ? 'discover' : 'yours'

  if (!active || options.length === 1) {
    return { builtin, header: null, plugin: null }
  }

  const current = tabs.find(tab => tab.id === view)
  const switcher = (
    <div aria-label={directory?.viewsLabel ?? t.skills.tabSkills} className="max-w-full overflow-x-auto" role="group">
      <SegmentedControl
        onChange={next => {
          if (next !== view) {
            setView(next)
          }
        }}
        options={options}
        sizing="content"
        value={view}
      />
    </div>
  )
  const plugin = current ? (
    <ContribBoundary id={current.id} key={current.key}>
      <ContribRender render={current.render} />
    </ContribBoundary>
  ) : null

  // Classic has a combined catalog. Only a contributed page needs a scroller of its own.
  if (!directory) {
    return {
      builtin,
      header: <div className="flex shrink-0 justify-end px-3 py-2">{switcher}</div>,
      plugin: plugin && <div className="min-h-0 flex-1 overflow-y-auto">{plugin}</div>
    }
  }

  return { builtin, plugin, header: switcher }
}
