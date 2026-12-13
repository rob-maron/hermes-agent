import './team.css'

import { Badge } from '@/components/ui/badge'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'

import { CatalogRecommendedBadge } from '../catalog/catalog-metadata'

import { teamCategoryLabel } from './team-categories'
import { useTeamSkillsView } from './team-context'
import { TeamSkillAction, teamUsage } from './team-pieces'
import type { TeamMeasure, TeamSkill } from './team-skill'

/** "Ada Lovelace · 19 teammates": who shared it and its count under `measure` (see `teamUsage`). */
export function TeamByline({ measure, skill }: { measure?: TeamMeasure; skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const author = skill.mine ? copy.card.you : skill.author
  const parts = [author, teamUsage(skill, copy.usage, measure)].filter(Boolean)

  return <span className="team-byline">{parts.join(' · ')}</span>
}

/** A team skill in the directory: its name, two lines of what it does, its tags (the team's
 *  Recommended mark, then its category), then who shared it and its control. The whole card opens
 *  the sheet; `rank` is its place on the Popular shelf. `filed` drops the category where the page's
 *  own heading already names it; `measure` is the count the page is ranked by. */
export function TeamCard({
  filed = false,
  measure,
  rank,
  skill
}: {
  filed?: boolean
  measure?: TeamMeasure
  rank?: number
  skill: TeamSkill
}) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const view = useTeamSkillsView()

  return (
    <article className="team-card" data-skill-id={skill.id} data-status={skill.status}>
      <header className="team-card-head">
        <RowButton
          aria-haspopup="dialog"
          aria-label={copy.card.open(skill.name)}
          className="team-card-open"
          onClick={() => view.open(skill)}
        >
          <h3>{skill.name}</h3>
        </RowButton>
        {rank !== undefined && <span className="team-card-rank">{copy.card.rank(rank)}</span>}
      </header>
      <p className="team-card-description">{skill.description}</p>
      <div className="team-card-tags">
        <CatalogRecommendedBadge entry={skill.entry} />
        {skill.category && !filed && (
          <Badge className="max-w-full" size="xs" variant="muted">
            <span className="truncate">{teamCategoryLabel(skill.category, copy.categories.areas)}</span>
          </Badge>
        )}
      </div>
      <footer className="team-card-footer">
        <TeamByline measure={measure} skill={skill} />
        <span className="team-card-action">
          <TeamSkillAction skill={skill} />
        </span>
      </footer>
    </article>
  )
}
