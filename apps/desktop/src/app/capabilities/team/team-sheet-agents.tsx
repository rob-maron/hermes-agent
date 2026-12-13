import { useState } from 'react'

import { AgentOrb } from '@/components/ui/agent-orb'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { CheckboxMark } from '@/components/ui/checkbox'
import { Codicon } from '@/components/ui/codicon'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { ChevronDown } from '@/lib/icons'
import { notify } from '@/store/notifications'

import { type AgentFailure, applyAgentAccess, type TeamAgent, type TeamAgentState, useAgentStates } from './team-agents'
import type { TeamSkill } from './team-skill'

/** How many chosen agents' orbs the picker's button shows before it just counts them. */
const ORBS_SHOWN = 3

/** Which agents a team skill is installed for, as the sheet edits it. One install targets one agent,
 *  so the choice is a draft until Install or Save runs it agent by agent. */
export interface AgentAccess {
  agents: TeamAgent[]
  states: Map<string, TeamAgentState>
  /** The agents that have the skill now. */
  installed: TeamAgent[]
  /** The agents the skill should end up on. */
  chosen: TeamAgent[]
  /** The agents an install can reach: every one but those whose team source does not answer, those
   *  still being asked, and those holding their own copy of the name. */
  selectable: TeamAgent[]
  /** The choice differs from what is installed. */
  dirty: boolean
  /** Install or Save was pressed with no agent chosen. */
  invalid: boolean
  busy: boolean
  failures: AgentFailure[]
  toggle: (agent: TeamAgent) => void
  toggleAll: () => void
  /** Run the choice. Marks the choice invalid instead when it names no agent. */
  save: () => Promise<void>
  /** Remove the skill from every agent that has it. */
  removeAll: () => Promise<void>
}

const canChoose = (state: TeamAgentState | undefined) => state === 'installed' || state === 'available'

/** The Agents picker's state for one skill. `enabled` is false where there is nothing to pick (one
 *  agent, or a skill that is not live): no other agent's profile is then asked. */
export function useAgentAccess(agents: TeamAgent[], skill: TeamSkill, enabled: boolean): AgentAccess {
  const { t } = useI18n()
  const { states } = useAgentStates(agents, skill, enabled)
  const [draft, setDraft] = useState<string[] | null>(null)
  const [invalid, setInvalid] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failures, setFailures] = useState<AgentFailure[]>([])

  const installed = agents.filter(agent => states.get(agent.id) === 'installed')
  const selectable = agents.filter(agent => canChoose(states.get(agent.id)))
  const installedIds = installed.map(agent => agent.id)
  const selectableIds = selectable.map(agent => agent.id)
  const chosenIds = draft ?? installedIds
  const chosen = selectable.filter(agent => chosenIds.includes(agent.id))
  const dirty = chosen.length !== installed.length || chosen.some(agent => !installed.includes(agent))

  // Each change starts from the draft as it stands, so two quick toggles both count.
  const change = (next: (ids: string[]) => string[]) => {
    setDraft(ids => next((ids ?? installedIds).filter(id => selectableIds.includes(id))))
    setInvalid(false)
  }

  const run = async (add: TeamAgent[], remove: TeamAgent[]) => {
    setBusy(true)
    setFailures([])

    const failed = await applyAgentAccess(skill, add, remove)

    setBusy(false)
    setFailures(failed)

    if (failed.length === 0) {
      notify({ kind: 'success', message: t.catalog.team.agents.saved })
    }
  }

  return {
    agents,
    busy,
    chosen,
    dirty,
    failures,
    installed,
    invalid,
    removeAll: async () => {
      setDraft([])
      await run([], installed)
      setDraft(null)
    },
    save: async () => {
      if (chosen.length === 0) {
        setInvalid(true)

        return
      }

      await run(
        chosen.filter(agent => !installed.includes(agent)),
        installed.filter(agent => !chosen.includes(agent))
      )
    },
    selectable,
    states,
    toggle: agent => change(ids => (ids.includes(agent.id) ? ids.filter(id => id !== agent.id) : [...ids, agent.id])),
    toggleAll: () => change(ids => (ids.length === selectableIds.length ? [] : selectableIds))
  }
}

/** The line under an agent's name: why it cannot be chosen, else the model it runs. */
function agentDetail(agent: TeamAgent, state: TeamAgentState | undefined, copy: TeamSkillsTranslations['agents']) {
  if (state === 'checking') {
    return copy.checking
  }

  if (state === 'unavailable') {
    return copy.unavailable
  }

  return state === 'local' ? copy.local : agent.detail
}

function AgentRow({ access, agent }: { access: AgentAccess; agent: TeamAgent }) {
  const { t } = useI18n()
  const state = access.states.get(agent.id)
  const checked = access.chosen.includes(agent)
  const detail = agentDetail(agent, state, t.catalog.team.agents)

  return (
    <RowButton
      aria-checked={checked}
      className="team-agent-row"
      disabled={!canChoose(state) || access.busy}
      onClick={() => access.toggle(agent)}
      role="checkbox"
    >
      <AgentOrb className="team-agent-orb" profile={agent.id} />
      <span className="team-agent-copy">
        <span className="team-agent-name">{agent.name}</span>
        {detail && <span className="team-agent-detail">{detail}</span>}
      </span>
      <CheckboxMark checked={checked} />
    </RowButton>
  )
}

/** The picker's button: "Choose agents", or the chosen agents' orbs and how many. */
function AgentPickerLabel({ access }: { access: AgentAccess }) {
  const { t } = useI18n()
  const copy = t.catalog.team.agents
  const { chosen, selectable } = access

  if (chosen.length === 0) {
    return <>{copy.choose}</>
  }

  return (
    <>
      <span aria-hidden className="team-agent-orbs">
        {chosen.slice(0, ORBS_SHOWN).map(agent => (
          <AgentOrb className="team-agent-orb" key={agent.id} profile={agent.id} />
        ))}
      </span>
      {chosen.length === selectable.length && selectable.length > 1 ? copy.all : copy.count(chosen.length)}
    </>
  )
}

/** "Agents that can use {skill}": the agents the skill is installed for, picked from a popover that
 *  leads with "Apply to all agents". A fresh install starts with none chosen. */
export function TeamSheetAgents({ access, skill }: { access: AgentAccess; skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team.agents
  const { chosen, selectable } = access
  const all = selectable.length > 0 && chosen.length === selectable.length

  return (
    <section className="team-sheet-block">
      <h3>{copy.title}</h3>
      <div className="team-sheet-card team-sheet-agents" data-invalid={access.invalid || undefined}>
        <div className="team-sheet-agents-copy">
          <span className="team-sheet-agents-title">{copy.canUse(skill.name)}</span>
          <span className="team-sheet-agents-note">
            {chosen.length ? copy.scopedTo(chosen.map(agent => agent.name).join(', ')) : copy.none}
          </span>
        </div>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              aria-invalid={access.invalid || undefined}
              className="team-agent-trigger"
              disabled={access.busy}
              variant={access.invalid ? 'destructiveOutline' : 'outline'}
            >
              <AgentPickerLabel access={access} />
              <ChevronDown />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="team-agent-popover" variant="menu">
            <RowButton
              aria-checked={all}
              className="team-agent-row"
              disabled={selectable.length === 0 || access.busy}
              onClick={access.toggleAll}
              role="checkbox"
            >
              <span aria-hidden className="team-agent-all">
                <Codicon name="star-full" />
              </span>
              <span className="team-agent-copy">
                <span className="team-agent-name">{copy.applyAll}</span>
                <span className="team-agent-detail">{copy.applyAllHint}</span>
              </span>
              <CheckboxMark checked={all} />
            </RowButton>
            <div className="team-agent-list" role="group">
              {access.agents.map(agent => (
                <AgentRow access={access} agent={agent} key={agent.id} />
              ))}
            </div>
          </PopoverContent>
        </Popover>
      </div>
      {access.invalid && (
        <p className="team-sheet-error" role="alert">
          {access.installed.length ? copy.selectToSave : copy.selectToInstall}
        </p>
      )}
      {access.failures.length > 0 && (
        <Alert variant="destructive">
          <Codicon name="warning" />
          <AlertTitle>{copy.partial}</AlertTitle>
          <AlertDescription>
            <ul className="team-sheet-failures">
              {access.failures.map(failure => (
                <li key={failure.agent.id}>
                  {copy.failed(failure.agent.name, failure.needsReview ? copy.needsReview : failure.reason)}
                </li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}
    </section>
  )
}
