import { createContext, useContext } from 'react'

import type { TeamSkill, TeamSource } from './team-skill'

/** What every card of a team skill needs from the page that lists it. */
export interface TeamSkillsView {
  source: TeamSource
  /** Open the skill's sheet. */
  open: (skill: TeamSkill) => void
  /** The card button's own action. With one agent it is the action itself (a one-click install, or
   *  the update's review); with several, the sheet, where the agents are chosen. */
  act: (skill: TeamSkill) => void
  /** The skill whose action is running; every other card's button waits for it. */
  busy: string | null
}

export const TeamSkillsContext = createContext<TeamSkillsView | null>(null)

export function useTeamSkillsView(): TeamSkillsView {
  const view = useContext(TeamSkillsContext)

  if (!view) {
    throw new Error('A team skill is drawn outside its page')
  }

  return view
}
