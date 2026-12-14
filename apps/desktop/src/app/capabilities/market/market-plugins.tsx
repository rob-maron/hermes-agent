import './market.css'

import { BrandMark } from '@/components/brand-mark'
import { Codicon } from '@/components/ui/codicon'
import { RowButton } from '@/components/ui/row-button'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'

import { catalogIcon, CatalogImage, CatalogLogo } from '../catalog/catalog-card'
import type { CatalogPreviewParts } from '../catalog/catalog-chrome'
import { type CatalogEntry, catalogLabel } from '../catalog/catalog-data'
import { pluginHighlights } from '../catalog/catalog-discovery'
import { CatalogFeaturedSlider } from '../catalog/catalog-featured-slider'
import { CatalogHeaderMeta } from '../catalog/catalog-metadata'

import { useMarketGroup } from './market-overview'
import { MarketGroupHeading, MarketLink, MarketSectionHeading } from './market-section'

/** How many plugins of each tier the overview shows; the Plugins view lists them all. */
const TIER_SHOWN = 3

/** One verified or official plugin: its cover art (its logo when it has none), its logo beside
 *  its name, its description, then its tags and its install control (or, once installed, the
 *  switch the Plugins view gives it). The whole card opens its detail. */
function MarketPluginCard({ entry, parts }: { entry: CatalogEntry; parts: CatalogPreviewParts }) {
  const name = catalogLabel(entry.name)

  return (
    <article className="market-plugin-card" data-entry-id={entry.id}>
      <div className="market-plugin-cover">
        {entry.imageUrl ? (
          <CatalogImage className="market-plugin-cover-image" key={entry.imageUrl} src={entry.imageUrl} />
        ) : entry.logoUrl ? (
          <CatalogLogo className="size-12 rounded-(--portal-radius-tile)" entry={entry} key={entry.logoUrl} />
        ) : (
          <Codicon name={catalogIcon(entry.category)} />
        )}
      </div>
      <div className="market-plugin-copy">
        {/* The logo beside the name, as on the Plugins view's cards. */}
        <div className="flex min-w-0 items-center gap-2.5">
          <CatalogLogo entry={entry} key={entry.logoUrl} />
          <RowButton
            aria-haspopup="dialog"
            aria-label={name}
            className="market-card-open"
            onClick={() => parts.onOpen?.(entry)}
          >
            <h4>{name}</h4>
          </RowButton>
        </div>
        <p>{entry.description}</p>
      </div>
      <footer className="market-plugin-footer">
        <CatalogHeaderMeta entry={entry} />
        <span className="market-card-action">{parts.action?.(entry, true)}</span>
      </footer>
    </article>
  )
}

function MarketPluginsSkeleton() {
  return (
    <section aria-busy className="market-group" data-market-group="plugins">
      <Skeleton className="market-skeleton-heading" />
      <Skeleton className="market-skeleton-hero" />
      {['verified', 'official'].map(tier => (
        <div className="market-official" key={tier}>
          {Array.from({ length: TIER_SHOWN }, (_, index) => (
            <Skeleton className="market-skeleton-card" key={index} />
          ))}
        </div>
      ))}
    </section>
  )
}

/** The overview's Plugins group: this week's featured picks in the catalog's own hero slider, then
 *  the first plugins of each tier in the Plugins view's order (verified, then official). A search
 *  narrows them all; with no match the group is not drawn. */
export function MarketPlugins({ onShowAll, parts }: { onShowAll: () => void; parts: CatalogPreviewParts }) {
  const { t } = useI18n()
  const copy = t.catalog.team.market
  const { featured, tiers } = pluginHighlights(parts.entries)
  const shown = featured.length > 0 || tiers.length > 0

  useMarketGroup('plugins', shown || parts.loading)

  if (parts.loading) {
    return <MarketPluginsSkeleton />
  }

  if (!shown) {
    return null
  }

  return (
    <section className="market-group" data-market-group="plugins">
      <MarketGroupHeading
        action={<MarketLink onClick={onShowAll}>{copy.viewAllPlugins}</MarketLink>}
        info={copy.pluginsInfo}
        title={copy.plugins}
      />
      {featured.length > 0 && parts.card && (
        <section className="market-section" data-catalog-section="featured">
          <MarketSectionHeading title={t.catalog.featured} />
          <CatalogFeaturedSlider slides={featured.map((entry, index) => parts.card!(entry, index, 'hero'))} />
        </section>
      )}
      {tiers.map(({ tier, items }) => (
        <section className="market-section" data-market-tier={tier} key={tier}>
          <MarketSectionHeading
            note={
              tier === 'official' ? (
                <>
                  {copy.officialBy.before} <BrandMark className="market-nous-mark" /> Nous Research
                  {copy.officialBy.after}
                </>
              ) : (
                t.catalog.tiers[tier].blurb
              )
            }
            title={t.catalog.tiers[tier].title}
          />
          {/* One strip per tier; the class keeps the name of its first use. */}
          <div className="market-official">
            {items.slice(0, TIER_SHOWN).map(entry => (
              <MarketPluginCard entry={entry} key={entry.id} parts={parts} />
            ))}
          </div>
        </section>
      ))}
    </section>
  )
}
