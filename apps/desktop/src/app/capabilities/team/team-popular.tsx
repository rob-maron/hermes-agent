import { useCallback, useLayoutEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Reel } from '@/components/ui/reel'
import { useI18n } from '@/i18n'
import { ChevronLeft, ChevronRight } from '@/lib/icons'

import { TeamCard } from './team-card'
import type { TeamMeasure, TeamSkill } from './team-skill'

/** How far one press of previous/next moves the shelf, as a share of what is on screen. */
const PAGE = 0.75

const reducedMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** The Popular shelf: the team's most installed skills, ranked, in one row that scrolls sideways.
 *  About three and a third cards show, so the clipped one says there is more; the row fades at an
 *  edge only while cards are hidden behind it. */
export function TeamPopular({
  by,
  note,
  skills,
  title
}: {
  /** What the shelf is ranked by, and so the count its cards show. */
  by: TeamMeasure
  /** "Top 10 most used (15+ teammates)". */
  note: string
  skills: TeamSkill[]
  title: string
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ end: false, start: false })

  const measure = useCallback(() => {
    const node = track.current

    if (!node) {
      return
    }

    // RTL scrolls from 0 into negative offsets.
    const offset = Math.abs(node.scrollLeft)
    const next = { end: offset + node.clientWidth < node.scrollWidth - 1, start: offset > 1 }

    setEdges(current => (current.end === next.end && current.start === next.start ? current : next))
  }, [])

  useLayoutEffect(() => {
    const node = track.current

    measure()

    if (!node || typeof ResizeObserver === 'undefined') {
      return
    }

    const observer = new ResizeObserver(measure)

    observer.observe(node)

    return () => observer.disconnect()
  }, [measure, skills.length])

  const page = (direction: 1 | -1) => {
    const node = track.current

    if (node) {
      const rtl = getComputedStyle(node).direction === 'rtl'

      node.scrollBy({
        behavior: reducedMotion() ? 'auto' : 'smooth',
        left: direction * (rtl ? -1 : 1) * node.clientWidth * PAGE
      })
    }
  }

  return (
    <section className="team-shelf" data-team-shelf="popular">
      <header className="team-shelf-head">
        <h2>{title}</h2>
        <span className="team-shelf-note">{note}</span>
        <span className="team-shelf-end">
          <Button
            aria-label={copy.previous}
            disabled={!edges.start}
            onClick={() => page(-1)}
            size="icon-xs"
            variant="ghost"
          >
            <ChevronLeft />
          </Button>
          <Button aria-label={copy.next} disabled={!edges.end} onClick={() => page(1)} size="icon-xs" variant="ghost">
            <ChevronRight />
          </Button>
        </span>
      </header>
      {/* A new ranking is a new row: kept, the snapped row would hold on to its old first card and
          open part-way along when a skill lands ahead of it. */}
      <Reel
        className="team-popular-track"
        data-fade-end={edges.end || undefined}
        data-fade-start={edges.start || undefined}
        key={skills.map(skill => skill.id).join('\n')}
        onScroll={measure}
        ref={track}
      >
        {skills.map((skill, index) => (
          <TeamCard key={skill.id} measure={by} rank={index + 1} skill={skill} />
        ))}
      </Reel>
    </section>
  )
}
