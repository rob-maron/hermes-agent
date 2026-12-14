import './team.css'

import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'

import { CatalogRecommendedBadge } from '../catalog/catalog-metadata'

import { useTeamSkillsView } from './team-context'
import { TeamCardCategory, TeamSkillAction, teamUsage } from './team-pieces'
import type { TeamMeasure, TeamSkill } from './team-skill'

/** "Ada Lovelace · 19 teammates": who shared it and its count under `measure` (see `teamUsage`). */
export function TeamByline({ measure, skill }: { measure?: TeamMeasure; skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const author = skill.mine ? copy.card.you : skill.author
  const parts = [author, teamUsage(skill, copy.usage, measure)].filter(Boolean)

  return <span className="team-byline">{parts.join(' · ')}</span>
}

/** A team skill in the directory: its category's badge and name (the team's Recommended mark and a
 *  Popular rank opposite), its name and two lines of what it does, then who shared it and its
 *  control. The whole card opens the sheet; `rank` is its place on the Popular shelf, and
 *  `measure` the count the page is ranked by. */
export function TeamCard({ measure, rank, skill }: { measure?: TeamMeasure; rank?: number; skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const view = useTeamSkillsView()

  return (
    <article className="team-card" data-skill-id={skill.id} data-status={skill.status}>
      <TeamCardCategory category={skill.category}>
        <CatalogRecommendedBadge entry={skill.entry} />
        {rank !== undefined && <span className="team-card-rank">{copy.card.rank(rank)}</span>}
      </TeamCardCategory>
      <RowButton
        aria-haspopup="dialog"
        aria-label={copy.card.open(skill.name)}
        className="team-card-open"
        onClick={() => view.open(skill)}
      >
        <h3>{skill.name}</h3>
      </RowButton>
      <p className="team-card-description">{skill.description}</p>
      <footer className="team-card-footer">
        <TeamByline measure={measure} skill={skill} />
        <span className="team-card-action">
          <TeamSkillAction skill={skill} />
        </span>
      </footer>
    </article>
  )
}
