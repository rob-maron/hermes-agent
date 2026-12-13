import './market.css'

import { useEffect } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { RowButton } from '@/components/ui/row-button'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'
import { Check } from '@/lib/icons'

import { catalogIcon } from '../catalog/catalog-card'
import type { CatalogPreviewParts } from '../catalog/catalog-chrome'
import { type CatalogEntry, catalogLabel } from '../catalog/catalog-data'

import { MarketInfo, MarketLink, MarketSectionHeading } from './market-section'

/** How many community skills the overview lists: two rows of two. */
const COMMUNITY_SHOWN = 4

/** Tell the section above what was drawn, after the render that drew it. */
function useReport(onShown: (shown: boolean) => void, shown: boolean) {
  useEffect(() => onShown(shown), [onShown, shown])
}

/** The rows the overview lists. A search lists its matches as the catalog ranks them. Without one
 *  the catalog's own order leads with what ships built in, so the skills this agent does not have
 *  yet come first: a market shows what there is to get. */
function communityRows(entries: CatalogEntry[], searching: boolean, isInstalled: (entry: CatalogEntry) => boolean) {
  if (searching) {
    return entries.slice(0, COMMUNITY_SHOWN)
  }

  const rows: CatalogEntry[] = []
  const held: CatalogEntry[] = []

  // The public feed runs to ~100k rows: stop at the first four the agent lacks.
  for (const entry of entries) {
    if (rows.length === COMMUNITY_SHOWN) {
      break
    }

    if (!isInstalled(entry)) {
      rows.push(entry)
    } else if (held.length < COMMUNITY_SHOWN) {
      held.push(entry)
    }
  }

  return [...rows, ...held].slice(0, COMMUNITY_SHOWN)
}

function MarketCommunityRow({
  entry,
  installed,
  parts
}: {
  entry: CatalogEntry
  installed: boolean
  parts: CatalogPreviewParts
}) {
  const { t } = useI18n()
  const name = catalogLabel(entry.name)
  const open = () => parts.onOpen?.(entry)
  // An installed skill that has a control of its own (a source's switch) keeps it; one with none
  // says so, and opens what the agent has.
  const action = parts.action?.(entry, true)

  return (
    <article className="market-community-row" data-entry-id={entry.id}>
      <span aria-hidden className="market-icon-badge">
        <Codicon name={catalogIcon(entry.category)} />
      </span>
      <div className="market-community-copy">
        <RowButton aria-haspopup="dialog" aria-label={name} className="market-card-open" onClick={open}>
          <h4>{name}</h4>
        </RowButton>
        <p>{entry.description}</p>
      </div>
      <span className="market-card-action">
        {installed && !action ? (
          <Button onClick={open} size="xs" variant="outline">
            <Check />
            {t.catalog.installed}
          </Button>
        ) : (
          action
        )}
      </span>
    </article>
  )
}

/** The overview's Community Skills: four rows of the public catalog. Reports upward whether it
 *  drew anything. */
export function MarketCommunity({
  isInstalled,
  onShown,
  onShowAll,
  parts,
  searching
}: {
  isInstalled: (entry: CatalogEntry) => boolean
  onShown: (shown: boolean) => void
  onShowAll: () => void
  parts: CatalogPreviewParts
  /** A search is on: the rows are its matches, in its order. */
  searching: boolean
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.market
  const rows = communityRows(parts.entries, searching, isInstalled)
  const shown = rows.length > 0 || parts.loading

  useReport(onShown, shown)

  if (!shown) {
    return null
  }

  return (
    <section className="market-section" data-market-section="community">
      <MarketSectionHeading
        action={<MarketLink onClick={onShowAll}>{copy.viewAllCommunity}</MarketLink>}
        title={copy.community}
      >
        <MarketInfo about={copy.communityInfo} section={copy.community} />
      </MarketSectionHeading>
      <div aria-busy={parts.loading || undefined} className="market-community">
        {parts.loading
          ? Array.from({ length: COMMUNITY_SHOWN }, (_, index) => (
              <Skeleton className="market-skeleton-row" key={index} />
            ))
          : rows.map(entry => (
              <MarketCommunityRow entry={entry} installed={isInstalled(entry)} key={entry.id} parts={parts} />
            ))}
      </div>
    </section>
  )
}
