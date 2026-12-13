import { SegmentedControl } from '@/components/ui/segmented-control'
import { useI18n } from '@/i18n'

import { useRouteEnumParam } from '../../hooks/use-route-enum-param'
import { useAgentCapabilityCopy } from '../ui/agent-capability-copy'

import { SKILLS_VIEW_PARAM } from './store'

/** The redesigned Capabilities page's Skills views: the agent's own skills (the default), the public
 *  catalog (labelled Marketplace; `discover` in the URL), and the skills plugin-served sources offer.
 *  The sources view exists only while a source is offered; its name is the source's own label. */
export const SKILLS_VIEWS = ['yours', 'discover', 'sources'] as const

export type SkillsView = (typeof SKILLS_VIEWS)[number]

export function SkillsViewSwitch({
  value,
  onChange,
  sourcesLabel
}: {
  value: SkillsView
  onChange: (next: SkillsView) => void
  /** The offered sources' label; the view is left out while none is offered. */
  sourcesLabel: string | null
}) {
  const copy = useAgentCapabilityCopy()

  return (
    <SegmentedControl
      onChange={onChange}
      options={[
        { id: 'yours', label: copy.skills.viewYours },
        { id: 'discover', label: copy.skills.viewMarketplace },
        ...(sourcesLabel ? [{ id: 'sources' as const, label: sourcesLabel }] : [])
      ]}
      sizing="content"
      value={value}
    />
  )
}

/** Hermes Market's Skills directory (redesign): the public catalog (Community), and the team's
 *  skills while a team source is offered. The URL keeps the names the three-way switch gave them. */
export const MARKET_SKILLS_VIEWS = ['discover', 'sources'] as const

export type MarketSkillsView = (typeof MARKET_SKILLS_VIEWS)[number]

/** The directory's view, in the URL. It opens on the team's skills; with no team source the page
 *  shows the catalog whatever the URL says. */
export function useMarketSkillsView() {
  return useRouteEnumParam(SKILLS_VIEW_PARAM, MARKET_SKILLS_VIEWS, 'sources')
}

/** Community | Team Skills. The page leaves the switch out while no team source is offered. */
export function MarketSkillsSwitch({
  value,
  onChange
}: {
  value: MarketSkillsView
  onChange: (next: MarketSkillsView) => void
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  return (
    <div aria-label={copy.viewsLabel} role="group">
      <SegmentedControl
        onChange={onChange}
        options={[
          { id: 'discover', label: copy.views.community },
          { id: 'sources', label: copy.views.team }
        ]}
        sizing="content"
        value={value}
      />
    </div>
  )
}

/** How the Skills tab lays out its catalog. Hermes Market frames the catalog itself (`market`:
 *  its overview and its Skills directory). Any other redesigned Capabilities page switches views
 *  (its URL names one; absent = the agent's own skills); an agent's settings list that agent's
 *  skills, leading to the catalog through their banner; classic shows the catalog. */
export function useSkillsLayout(redesign: boolean, agentLayout: boolean, market = false) {
  const [view, setView] = useRouteEnumParam(SKILLS_VIEW_PARAM, SKILLS_VIEWS, 'yours')
  const switchable = redesign && !agentLayout && !market
  const yours = agentLayout || (switchable && view === 'yours')
  const ownList = switchable && yours

  return {
    agentLayout: yours,
    installedOnly: ownList,
    pageFrame: ownList,
    view: switchable ? view : undefined,
    onViewChange: switchable ? setView : undefined
  }
}
