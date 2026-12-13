import './team.css'

import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'

import { CatalogRecommendedBadge } from '../catalog/catalog-metadata'

import { teamCategoryLabel } from './team-categories'
import { useTeamSkillsView } from './team-context'
import { TeamIconBadge, TeamSkillAction, teamUsage } from './team-pieces'
import type { TeamSkill } from './team-skill'

/** "Ada Lovelace · 19 teammates": who shared it and how many use it, whichever the source says. */
export function TeamByline({ skill }: { skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const author = skill.mine ? copy.card.you : skill.author
  const parts = [author, teamUsage(skill, copy.usage)].filter(Boolean)

  return <span className="team-byline">{parts.join(' · ')}</span>
}

/** A team skill in the directory: its category's badge and name, the skill's name and two lines of
 *  what it does, then who shared it and its control. The whole card opens the sheet; `rank` is its
 *  place on the Popular shelf. */
export function TeamCard({ rank, skill }: { rank?: number; skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const view = useTeamSkillsView()

  return (
    <article className="team-card" data-skill-id={skill.id} data-status={skill.status}>
      <header className="team-card-category">
        <TeamIconBadge category={skill.category} />
        {skill.category && (
          <span className="team-card-category-label">{teamCategoryLabel(skill.category, copy.categories.areas)}</span>
        )}
        <span className="team-card-marks">
          <CatalogRecommendedBadge entry={skill.entry} />
          {rank !== undefined && <span className="team-card-rank">{copy.card.rank(rank)}</span>}
        </span>
      </header>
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
        <TeamByline skill={skill} />
        <span className="team-card-action">
          <TeamSkillAction skill={skill} />
        </span>
      </footer>
    </article>
  )
}
