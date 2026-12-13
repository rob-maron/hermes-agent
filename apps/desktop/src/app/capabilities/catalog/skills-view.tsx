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

/** Hermes Market's Skills directory (redesign), in the order its switch lists them: the agent's own
 *  skills, the team's skills while a team source is offered, and the public catalog (Community). */
export const MARKET_SKILLS_VIEWS = ['yours', 'sources', 'discover'] as const

export type MarketSkillsView = (typeof MARKET_SKILLS_VIEWS)[number]

/** The directory's view, in the URL. Absent, it opens on the team's skills, or on the agent's own
 *  where no team source is offered; a URL that names the team's skills falls back the same way.
 *  `team` is null until the sources have answered, and so is a view that waits on them. */
export function useMarketSkillsView(team: boolean | null) {
  const [named, setView] = useRouteEnumParam(
    SKILLS_VIEW_PARAM,
    MARKET_SKILLS_VIEWS,
    team === false ? 'yours' : 'sources'
  )
  const view = named !== 'sources' || team ? named : team === null ? null : 'yours'

  return [view, setView] as const
}

/** Your skills | Team Skills | Community. Team Skills is left out while no team source is offered. */
export function MarketSkillsSwitch({
  onChange,
  team,
  value
}: {
  onChange: (next: MarketSkillsView) => void
  team: boolean
  value: MarketSkillsView
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  return (
    <div aria-label={copy.viewsLabel} role="group">
      <SegmentedControl
        onChange={onChange}
        options={[
          { id: 'yours', label: copy.views.yours },
          ...(team ? [{ id: 'sources' as const, label: copy.views.team }] : []),
          { id: 'discover', label: copy.views.community }
        ]}
        sizing="content"
        value={value}
      />
    </div>
  )
}

/** How the Skills tab lays out its catalog. Hermes Market frames the catalog itself (`market`:
 *  its overview and its Skills directory, which has its own switch above). Any other redesigned
 *  Capabilities page switches views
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
