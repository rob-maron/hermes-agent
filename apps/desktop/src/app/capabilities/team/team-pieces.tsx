import type { MouseEvent, ReactNode } from 'react'

import { AvatarChip } from '@/components/ui/avatar-chip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { PixelIcon } from '@/components/ui/pixel-icon'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { Check } from '@/lib/icons'

import { TEAM_CATEGORY_ICON, type TeamCategory, teamCategoryLabel } from './team-categories'
import { useTeamSkillsView } from './team-context'
import type { TeamMeasure, TeamSkill } from './team-skill'

/** The count a skill shows, worded by what it counts ("12 teammates", "12 installs"): how many
 *  used it where `measure` asks for use and the source shows it, else how many installed it; null
 *  with neither. A page ranked by installs asks for installs, so its counts explain its order. */
export function teamUsage(
  skill: TeamSkill,
  copy: TeamSkillsTranslations['usage'],
  measure: TeamMeasure = 'used'
): string | null {
  if (measure === 'used' && skill.used !== null) {
    return copy.members(skill.used)
  }

  return skill.installs === null ? null : copy.installs(skill.installs)
}

/** The square badge that stands for a skill's category (a generic glyph when it has none). */
/** "Shared by [A] Ada Lovelace" on a sheet's byline: the lead-in, the author's initial and their name.
 *  The viewer's own skill reads "You", over the initial of the name the source gave when it gave
 *  one. Nothing when the source names no one. */
export function TeamSheetAuthor({ lead, skill }: { lead: string; skill: TeamSkill }) {
  const { t } = useI18n()
  const shown = skill.mine ? t.catalog.team.card.you : skill.author

  if (!shown) {
    return null
  }

  return (
    <span className="team-sheet-author">
      {lead}
      <AvatarChip aria-hidden className="team-sheet-avatar" name={skill.author ?? shown} />
      {shown}
    </span>
  )
}

export function TeamIconBadge({ category }: { category: TeamCategory | null }) {
  return (
    <span aria-hidden className="team-icon-badge">
      <PixelIcon name={category?.icon ?? TEAM_CATEGORY_ICON} />
    </span>
  )
}

/** A card's first row: its category's badge and name, then the card's marks (the team's
 *  Recommended, a shelf rank, a lock) at the far end. A skill with no category keeps the badge. */
export function TeamCardCategory({ category, children }: { category: TeamCategory | null; children?: ReactNode }) {
  const { t } = useI18n()

  return (
    <header className="team-card-category">
      <TeamIconBadge category={category} />
      {category && (
        <span className="team-card-category-label">{teamCategoryLabel(category, t.catalog.team.categories.areas)}</span>
      )}
      <span className="team-card-marks">{children}</span>
    </header>
  )
}

type StatusCopy = TeamSkillsTranslations['card']['status']

/** The pill a skill wears in place of a button when there is nothing to press: it is not live, or
 *  this agent's copy is one the source does not manage. Null for a skill with an action. */
export function teamStatusPill(skill: TeamSkill, copy: StatusCopy) {
  if (skill.status === 'taken_down') {
    return { label: copy.takenDown, variant: 'destructive' as const }
  }

  if (skill.status === 'unpublished') {
    return { label: copy.unpublished, variant: 'muted' as const }
  }

  const quiet = { local: copy.localCopy, pending: copy.pending, unavailable: copy.unavailable } as const
  const label = skill.install in quiet ? quiet[skill.install as keyof typeof quiet] : null

  return label ? { label, variant: 'muted' as const } : null
}

/** A status pill with the dot the design leads every status with. */
export function TeamStatusPill({ label, variant }: { label: string; variant: 'destructive' | 'muted' | 'success' }) {
  return (
    <Badge variant={variant}>
      <span aria-hidden className="team-status-dot" />
      {label}
    </Badge>
  )
}

/** A card's control: Install, Update vN or Reinstall act (see `TeamSkillsView.act`); Installed opens
 *  the sheet, where its agents are managed; anything else is a status pill. It sits above the
 *  card's own click target, so pressing it never also opens the card. */
export function TeamSkillAction({ skill }: { skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team.card
  const view = useTeamSkillsView()
  const pill = teamStatusPill(skill, copy.status)

  if (pill) {
    return <TeamStatusPill {...pill} />
  }

  const press = (run: (skill: TeamSkill) => void) => (event: MouseEvent) => {
    event.stopPropagation()
    run(skill)
  }

  const waiting = view.busy !== null

  if (skill.install === 'installed') {
    return (
      <Button onClick={press(view.open)} size="xs" variant="outline">
        <Check />
        {t.catalog.installed}
      </Button>
    )
  }

  if (skill.install === 'update') {
    return (
      <Button disabled={waiting} loading={view.busy === skill.id} onClick={press(view.act)} size="xs">
        {skill.version ? copy.update(skill.version) : t.catalog.updateAvailable}
      </Button>
    )
  }

  return (
    <Button disabled={waiting} loading={view.busy === skill.id} onClick={press(view.act)} size="xs" variant="secondary">
      {skill.install === 'removed' ? copy.reinstall : t.catalog.install}
    </Button>
  )
}
