import './market.css'

import { Badge } from '@/components/ui/badge'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'

import { CatalogRecommendedBadge } from '../catalog/catalog-metadata'
import { teamCategoryLabel } from '../team/team-categories'
import { useTeamSkillsView } from '../team/team-context'
import { TeamSkillAction, teamUsage } from '../team/team-pieces'
import type { TeamSkill } from '../team/team-skill'

/** How many team skills the overview spotlights: the most installed, the first one large. */
export const SPOTLIGHT_SHOWN = 3

/** The bundled artworks a spotlight card may wear (market.css holds each one's thumbnail): the
 *  pictures of Desktop's own artwork set that read under a veil at any crop. */
const SPOTLIGHT_ART = ['ascend', 'cathedral', 'forest', 'angel', 'sword', 'throne', 'lattice', 'wing'] as const
/** How many focal crops market.css defines. */
const SPOTLIGHT_FOCI = 4

interface SpotlightArt {
  artwork: (typeof SPOTLIGHT_ART)[number]
  focus: number
}

function hash(text: string) {
  let value = 0

  for (const char of text) {
    value = (value * 31 + char.charCodeAt(0)) >>> 0
  }

  return value
}

/** Each card's picture and crop, from its skill's id: the same skill always wears the same art, and
 *  the cards side by side never share one. */
function spotlightArt(skills: TeamSkill[]): SpotlightArt[] {
  const used = new Set<number>()

  return skills.map(skill => {
    let index = hash(skill.id) % SPOTLIGHT_ART.length

    while (used.has(index)) {
      index = (index + 1) % SPOTLIGHT_ART.length
    }

    used.add(index)

    return { artwork: SPOTLIGHT_ART[index]!, focus: hash(`${skill.id}:focus`) % SPOTLIGHT_FOCI }
  })
}

function SpotlightCard({
  art,
  lead,
  organization,
  skill
}: {
  art: SpotlightArt
  lead: boolean
  organization: string | null
  skill: TeamSkill
}) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const view = useTeamSkillsView()
  const usage = teamUsage(skill, copy.usage)
  // The lead is ranked by use wherever it shows a count of it (see `spotlightSkills`).
  const first = skill.used === null ? copy.market.mostInstalled : copy.market.mostUsed
  const category = skill.category ? teamCategoryLabel(skill.category, copy.categories.areas) : null
  const { sharedBy, sharedByYou } = t.catalog.provider
  const shared = skill.mine ? sharedByYou : skill.author ? sharedBy(skill.author) : null
  const name = (
    <RowButton
      aria-haspopup="dialog"
      aria-label={copy.card.open(skill.name)}
      className="market-card-open"
      onClick={() => view.open(skill)}
    >
      <h4>{skill.name}</h4>
    </RowButton>
  )

  return (
    <article className="market-spotlight-card" data-lead={lead || undefined} data-skill-id={skill.id}>
      {/* One of Desktop's bundled artworks under a veil: these cards are its one use in the market. */}
      <span aria-hidden className="market-spotlight-art" data-artwork={art.artwork} data-focus={art.focus} />
      {lead ? (
        <>
          <header className="market-spotlight-head">
            {/* "#1 Most used" is a claim about a count, and says which: without one the pill is not drawn. */}
            {usage && <Badge variant="default">{[first(organization), usage].join(' · ')}</Badge>}
            <span className="market-spotlight-marks">
              <CatalogRecommendedBadge entry={skill.entry} />
            </span>
          </header>
          {name}
        </>
      ) : (
        <header className="market-spotlight-head">
          {name}
          <span className="market-spotlight-marks">
            <CatalogRecommendedBadge entry={skill.entry} />
            {category && <span className="market-spotlight-category">{category}</span>}
          </span>
        </header>
      )}
      <p className="market-spotlight-description">{skill.description}</p>
      <footer className="market-spotlight-footer">
        <span className="market-spotlight-byline">
          {(lead ? [shared, category] : [skill.mine ? copy.card.you : skill.author, usage]).filter(Boolean).join(' · ')}
        </span>
        <span className="market-card-action">
          <TeamSkillAction skill={skill} />
        </span>
      </footer>
    </article>
  )
}

/** The team's most installed skills: the first as one large card beside the next two. */
export function MarketSpotlight({ organization, skills }: { organization: string | null; skills: TeamSkill[] }) {
  const [lead, ...rest] = skills
  const [leadArt, ...restArt] = spotlightArt(skills)

  if (!lead || !leadArt) {
    return null
  }

  return (
    <div className="market-spotlight" data-count={skills.length}>
      <SpotlightCard art={leadArt} lead organization={organization} skill={lead} />
      {rest.length > 0 && (
        <div className="market-spotlight-side">
          {rest.map((skill, index) => (
            <SpotlightCard
              art={restArt[index] ?? leadArt}
              key={skill.id}
              lead={false}
              organization={organization}
              skill={skill}
            />
          ))}
        </div>
      )}
    </div>
  )
}
