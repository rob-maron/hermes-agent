import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { ChevronRight } from '@/lib/icons'

import { teamCategoryLabel } from './team-categories'
import { EVERY_SKILL, type TeamCategoryTile } from './team-filtering'
import { TeamIconBadge } from './team-pieces'

/** A tile's name, which is also its page's: the category's, "All skills" or "Uncategorized". */
export function teamTileLabel(tile: TeamCategoryTile, copy: TeamSkillsTranslations): string {
  if (tile.category) {
    return teamCategoryLabel(tile.category, copy.categories.areas)
  }

  return tile.id === EVERY_SKILL ? copy.directory.allSkills : copy.directory.uncategorized
}

/** The directory's first page: one tile a category, each with how many skills it holds. A tile
 *  opens the category's own page. */
export function TeamCategoryTiles({ onOpen, tiles }: { onOpen: (id: string) => void; tiles: TeamCategoryTile[] }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const categories = tiles.filter(tile => tile.category).length

  return (
    <section className="team-shelf" data-team-shelf="categories">
      <header className="team-shelf-head">
        <h2>{copy.directory.browse}</h2>
        <span className="team-shelf-note">{copy.directory.categoryCount(categories)}</span>
      </header>
      <div className="team-tiles">
        {tiles.map(tile => (
          <RowButton className="team-tile" data-category={tile.id} key={tile.id} onClick={() => onOpen(tile.id)}>
            <TeamIconBadge category={tile.category} />
            <span className="team-tile-text">
              <span className="team-tile-name">{teamTileLabel(tile, copy)}</span>
              <span className="team-tile-count">{copy.directory.skillCount(tile.count)}</span>
            </span>
            <ChevronRight aria-hidden className="team-tile-chevron" />
          </RowButton>
        ))}
      </div>
    </section>
  )
}
