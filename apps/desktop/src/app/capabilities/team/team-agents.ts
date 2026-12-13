import { useQueries, useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'

import { type ProfileScope, profileScopeKey } from '@/api/client'
import { confirmProvider, previewProvider, reviewProvider } from '@/api/skill-catalog'
import { getProfiles } from '@/hermes'
import { queryClient } from '@/lib/query-client'
import { invalidateSlashCompletions } from '@/lib/slash-completion-cache'
import type { ManagedState } from '@/types/skill-catalog'

import { PROVIDER_CATALOG_KEY, PROVIDER_PREVIEW_KEY } from '../catalog/provider-catalog'
import { reviewConsent } from '../catalog/provider-consent'
import { CAPABILITY_PROFILES_KEY } from '../scope-selector'

import type { TeamSkill } from './team-skill'

/** An agent a team skill can be installed for: a profile on the page's own backend. */
export interface TeamAgent {
  /** The profile's name. */
  id: string
  name: string
  /** What it is for, as its profile describes it; else the model it runs. */
  detail: string | null
  /** How its own installs and reads are addressed. */
  profile: ProfileScope
  /** The agent the page is on: its state comes with the page's own rows. */
  current: boolean
}

/** Where one agent stands with a skill. `unavailable`: the team source does not answer for that
 *  agent (its plugin is off or it is signed out there), so nothing can be installed for it.
 *  `local`: it has a skill of the same name that the source does not manage, which an install
 *  would not replace. */
export type TeamAgentState = 'installed' | 'available' | 'local' | 'unavailable' | 'checking'

const connectionOf = (scope: ProfileScope) =>
  scope && typeof scope === 'object' ? (scope.connectionId ?? '').trim() || null : null

/** Every agent on the backend the page's agent lives on. One install targets one agent, so a skill
 *  used by several is installed once per agent (see `applyAgentAccess`). */
export function useTeamAgents(scope: ProfileScope): TeamAgent[] {
  const connectionId = connectionOf(scope)
  const own = profileScopeKey(scope)

  const { data } = useQuery({
    queryKey: connectionId ? [...CAPABILITY_PROFILES_KEY, connectionId] : CAPABILITY_PROFILES_KEY,
    queryFn: () => getProfiles(connectionId ? { connectionId } : undefined),
    staleTime: 60_000
  })

  return useMemo(
    () =>
      (data?.profiles ?? []).map(profile => {
        const target: ProfileScope = connectionId ? { connectionId, profile: profile.name } : profile.name
        const current = profileScopeKey(target) === own

        return {
          current,
          detail: profile.description?.trim() || profile.model,
          id: profile.name,
          name: profile.display_name || profile.name,
          // The page's agent keeps the page's own scope, so its reads share the page's cache.
          profile: current ? scope : target
        }
      }),
    [connectionId, data, own, scope]
  )
}

const STATES: Record<ManagedState, TeamAgentState> = {
  installed: 'installed',
  not_installed: 'available',
  pending: 'unavailable',
  removed: 'available',
  unavailable: 'unavailable',
  unmanaged_local: 'local'
}

/** The page's own agent, from the row the page already holds. */
function ownState(skill: TeamSkill): TeamAgentState {
  if (skill.install === 'installed' || skill.install === 'update') {
    return 'installed'
  }

  return skill.install === 'local'
    ? 'local'
    : skill.install === 'none' || skill.install === 'removed'
      ? 'available'
      : 'unavailable'
}

/** Each agent's own state with the skill, read from that agent's profile: the page's agent from the
 *  page's row, every other one from the source's detail as that profile sees it. */
export function useAgentStates(agents: TeamAgent[], skill: TeamSkill, enabled: boolean) {
  const others = agents.filter(agent => !agent.current)

  const results = useQueries({
    queries: others.map(agent => ({
      enabled,
      queryFn: () => previewProvider(agent.profile, skill.id),
      queryKey: [PROVIDER_PREVIEW_KEY, profileScopeKey(agent.profile), skill.id, 'agent-state'],
      retry: false,
      staleTime: 30_000
    }))
  })

  const states = new Map<string, TeamAgentState>()

  for (const agent of agents) {
    if (agent.current) {
      states.set(agent.id, ownState(skill))
    } else {
      const result = results[others.indexOf(agent)]

      states.set(
        agent.id,
        result?.data ? STATES[result.data.entry.provider.managed_state] : result?.error ? 'unavailable' : 'checking'
      )
    }
  }

  return { ready: !enabled || !results.some(result => result.isPending), states }
}

export interface AgentFailure {
  agent: TeamAgent
  /** The install needs a decision (a finding to acknowledge) that only its review can take. */
  needsReview: boolean
  reason: string
}

/** A failed operation in its own words when it has them (`{ code, message }`), else as it came. */
const failureText = (error: unknown) =>
  typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string'
    ? error.message
    : JSON.stringify(error)

/** One install or removal for one agent, the way a one-click install runs: a fresh review, then its
 *  confirmation when the review asks for no decision. */
async function applyOne(
  agent: TeamAgent,
  skill: TeamSkill,
  action: 'install' | 'uninstall'
): Promise<AgentFailure | null> {
  try {
    const review = await reviewProvider(agent.profile, skill.id, action, skill.version ?? undefined)
    const consent = reviewConsent(review)

    if (!consent.confirmable || consent.required.length) {
      return { agent, needsReview: true, reason: review.scan.summary || review.summary }
    }

    const operation = await confirmProvider(agent.profile, review, [])

    if ('error' in operation) {
      return { agent, needsReview: false, reason: failureText(operation.error) }
    }

    return operation.state === 'completed' || operation.state === 'pending'
      ? null
      : { agent, needsReview: false, reason: operation.message }
  } catch (error) {
    return { agent, needsReview: false, reason: error instanceof Error ? error.message : String(error) }
  }
}

/** Make the skill installed for exactly the chosen agents: install it for each newly chosen one and
 *  remove it from each one dropped, one agent after another (a backend admits one reviewed action
 *  per profile at a time). Answers with the agents it could not change. */
export async function applyAgentAccess(
  skill: TeamSkill,
  add: TeamAgent[],
  remove: TeamAgent[]
): Promise<AgentFailure[]> {
  const failures: AgentFailure[] = []

  for (const [agents, action] of [
    [add, 'install'],
    [remove, 'uninstall']
  ] as const) {
    for (const agent of agents) {
      const failure = await applyOne(agent, skill, action)

      if (failure) {
        failures.push(failure)
      }
    }
  }

  await refreshTeamCatalog()

  return failures
}

/** Read again everything a team skill's state is drawn from: after an install, a removal or a
 *  lifecycle change the rows, the details and the agent's own skill list are all stale. Settles
 *  once the reads on screen have their new answers, so a caller can stay busy until then. */
export async function refreshTeamCatalog() {
  invalidateSlashCompletions()

  // The wider catalog reads follow in their own time; nothing a team skill shows waits on them.
  for (const key of ['official-skills', 'skill-hub-sources']) {
    void queryClient.invalidateQueries({ queryKey: [key] })
  }

  await Promise.allSettled(
    ['skills-list', PROVIDER_CATALOG_KEY, PROVIDER_PREVIEW_KEY].map(key =>
      queryClient.invalidateQueries({ queryKey: [key] })
    )
  )
}
