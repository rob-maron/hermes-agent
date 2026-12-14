import '../team/team.css'
import './yours.css'

import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'
import { Lock } from '@/lib/icons'

import { TeamCardCategory, TeamStatusPill } from '../team/team-pieces'
import { useAgentCapabilityCopy } from '../ui/agent-capability-copy'

import type { YourOrigin, YourSkill } from './your-skill'

/** What a card of the agent's own skill needs from the page that lists it. */
export interface YourSkillControls {
  /** Another action is running: every button waits for it. */
  busy: boolean
  open: (skill: YourSkill) => void
  /** The team source that takes shares, by its own name; null where none does. */
  shareTo: string | null
  share: (skill: YourSkill) => void
  /** The skill's on/off switch. */
  toggle: (skill: YourSkill) => ReactNode
  /** Starts the review of a team skill's update. */
  update: (skill: YourSkill) => void
}

/** Where a skill came from, in the words the directory's filter uses. */
export function useOriginLabels(): Record<YourOrigin, string> {
  const { t } = useI18n()
  const agent = useAgentCapabilityCopy()
  const { views } = t.catalog.team.directory

  return { builtIn: agent.skills.builtIn, community: views.community, own: agent.skills.yours, team: views.team }
}

/** One of the agent's own skills, on Team Skills' card (team.css): its category's badge and name (a
 *  lock opposite them when the user locked it), its name and two lines of what it does, then a
 *  hairline over where it came from with this agent's activity, and its controls. The switch is the card's control; the
 *  agent's own skill adds the share, and a team skill its waiting update. The whole card opens the
 *  skill's details, where Edit, the lock and removal are. */
export function YoursCard({ controls, skill }: { controls: YourSkillControls; skill: YourSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const agent = useAgentCapabilityCopy()
  const origins = useOriginLabels()
  const version = skill.entry.management?.latest_version
  const byline = [origins[skill.origin], skill.uses > 0 ? agent.skills.uses(skill.uses) : null].filter(Boolean)

  return (
    <article className="team-card" data-origin={skill.origin} data-skill-id={skill.id}>
      <TeamCardCategory category={skill.category}>
        {skill.locked && (
          <span aria-label={t.skills.locked} className="yours-card-lock" role="img" title={t.skills.lockHint}>
            <Lock />
          </span>
        )}
      </TeamCardCategory>
      <RowButton
        aria-haspopup="dialog"
        aria-label={copy.card.open(skill.name)}
        className="team-card-open"
        onClick={() => controls.open(skill)}
      >
        <h3>{skill.name}</h3>
      </RowButton>
      <p className="team-card-description">{skill.description}</p>
      <footer className="team-card-footer">
        <span className="team-byline">{byline.join(' · ')}</span>
        <span className="team-card-action yours-card-controls">
          {skill.shared ? (
            <TeamStatusPill label={t.catalog.yours.shared} variant="success" />
          ) : (
            skill.shareable &&
            controls.shareTo && (
              <Button disabled={controls.busy} onClick={() => controls.share(skill)} size="xs" variant="outline">
                {t.catalog.provider.shareTo(controls.shareTo)}
              </Button>
            )
          )}
          {skill.entry.updateAvailable && skill.origin === 'team' && (
            <Button disabled={controls.busy} onClick={() => controls.update(skill)} size="xs">
              {version ? copy.card.update(version) : t.catalog.updateAvailable}
            </Button>
          )}
          {controls.toggle(skill)}
        </span>
      </footer>
    </article>
  )
}
