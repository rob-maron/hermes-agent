import { useMemo } from 'react'
import { createPortal } from 'react-dom'

import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'

import type { CatalogKind } from '../catalog/catalog-data'

import { desktopCategory, pluginShelves } from './market-curation'
import { type MarketCatalog, useMarketGroup } from './market-overview'
import { MarketSection } from './market-section'

interface ShelvesProps {
  kind: CatalogKind
  parts: MarketCatalog
  onShowAll: (kind: CatalogKind, category?: string) => void
}

export function MarketShelves({ kind, parts, onShowAll }: ShelvesProps) {
  const { t } = useI18n()
  const c = t.catalog
  const copy = c.market.home
  const { belowSkills, seen, results, query, entries, sources } = useMarketGroup(kind, parts)
  const skills = kind === 'skills'
  const rows = useMemo(() => {
    if (!skills || results) {
      return entries
    }
    // Take one card per tab before a second. Keep the source arrays immutable across reloads.
    const shared = [0, 1].flatMap(i => sources.flatMap(source => source.entries.slice(i, i + 1)))
    return [shared[0], entries[0], shared[1], ...entries.slice(1, 4)].filter(Boolean).slice(0, 4)
  }, [entries, results, skills, sources])

  if (!rows.length || (!skills && parts.loading)) {
    return parts.loading ? <Skeleton aria-busy className="my-8 h-72" /> : null
  }
  const shared = { parts, seen }
  if (results || skills) {
    return (
      <MarketSection
        {...shared}
        entries={rows}
        // A narrow window scrolls the cards sideways, and would stay on a card that others come in front of.
        key={`${query} ${rows[0].id}`}
        link={skills ? copy.seeSkills : undefined}
        note={results ? c.results(rows.length) : c.market.skillsInfo}
        onShowAll={() => onShowAll(kind)}
        shelf={!results ? 'skills' : skills ? 'skill_results' : 'plugin_results'}
        title={c.market.scopes[kind]}
      />
    )
  }
  const shelves = pluginShelves(entries)
  const section = (shelf: keyof typeof shelves, title: string, note: string, category?: string) =>
    shelves[shelf].length > 0 && (
      <MarketSection
        {...shared}
        entries={shelves[shelf]}
        note={note}
        onShowAll={() => onShowAll(kind, category)}
        shelf={shelf}
        title={title}
      />
    )
  return (
    <>
      {section('official', c.tiers.official.title, c.tiers.official.blurb)}
      {belowSkills &&
        createPortal(
          <>
            {section('partner', c.tiers.verified.title, c.tiers.verified.blurb)}
            {section('tools', copy.quality, copy.qualityInfo, desktopCategory)}
            {section('community', copy.community, copy.communityInfo)}
          </>,
          belowSkills
        )}
    </>
  )
}
