import { SegmentedControl } from '@/components/ui/segmented-control'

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

/** How the Skills tab lays out its catalog. The redesigned Capabilities page switches views (its URL
 *  names one; absent = the agent's own skills); an agent's settings list that agent's skills, leading
 *  to the catalog through their banner; classic shows the catalog. */
export function useSkillsLayout(redesign: boolean, agentLayout: boolean) {
  const [view, setView] = useRouteEnumParam(SKILLS_VIEW_PARAM, SKILLS_VIEWS, 'yours')
  const switchable = redesign && !agentLayout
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
