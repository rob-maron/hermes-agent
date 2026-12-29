import { IconRosetteDiscountCheckFilled } from '@tabler/icons-react'
import { Lightbulb, Plug } from 'lucide-react'
import { type Ref, useContext, useLayoutEffect, useMemo, useRef, useState } from 'react'

import verifiedMark from '@/assets/market-verified.svg'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { PixelIcon } from '@/components/ui/pixel-icon'
import { RowButton } from '@/components/ui/row-button'
import { Tip } from '@/components/ui/tooltip'
import { ContribBoundary } from '@/contrib/react/boundary'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'

import { catalogIcon, CatalogImage, CatalogLogo } from '../catalog/catalog-card'
import { pluginTier } from '../catalog/catalog-curation'
import { type CatalogEntry, catalogLabel } from '../catalog/catalog-data'

import { publisherArt } from './market-curation'
import { isPreview, type PreviewEntry } from './market-discovery-sources'
import { marketAction, type MarketImpression, previewResult, useShelfVisibility } from './market-metrics'
import { type MarketCatalog, MarketOverviewContext, type MarketShelf, resultOrder } from './market-overview'

/** The type leads the chips and never gives way to them: a card says what it is without its heading. */
function TypeChip({ skill }: { skill: boolean }) {
  const { t } = useI18n()
  const Icon = skill ? Lightbulb : Plug
  return (
    <span className="market-type inline-flex items-center gap-1">
      <Icon aria-hidden size={14} />
      {t.catalog.market.types[skill ? 'skill' : 'plugin']}
    </span>
  )
}

// Keep the feed order. Measure the real translated chips and reserve the width of the
// overflow count before committing to the last visible chip.
function CategoryChips({ labels }: { labels: string[] }) {
  const row = useRef<HTMLDivElement>(null)
  const [limit, setLimit] = useState(3)
  const total = labels.length
  useLayoutEffect(() => {
    const el = row.current
    if (!el || typeof ResizeObserver === 'undefined') {
      return
    }
    const measure = () => {
      const sizes = Array.from(el.querySelectorAll<HTMLElement>('[data-measure]'), item => item.offsetWidth)
      const gap = parseFloat(getComputedStyle(el).columnGap) || 0
      const max = Math.min(3, total)
      let count = max
      while (count > 0) {
        const used = sizes.slice(0, count).reduce((sum, n) => sum + n, 0) + gap * (count - 1)
        if (used + (total > count ? gap + sizes[max + count] : 0) <= el.clientWidth) {
          break
        }
        count--
      }
      setLimit(count)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    el.querySelectorAll<HTMLElement>('[data-measure]').forEach(item => observer.observe(item))
    measure()
    return () => observer.disconnect()
  }, [labels, total])
  const sample = labels.slice(0, 3)
  return (
    <div className="relative flex min-w-0 flex-1 gap-1.25 overflow-hidden" ref={row}>
      <div aria-hidden className="invisible absolute top-0 left-0 flex gap-1.25">
        {sample.map(label => (
          <span data-measure key={label}>
            {label}
          </span>
        ))}
        {Array.from({ length: sample.length + 1 }, (_, i) => (
          <span data-measure key={i}>
            +{total - i}
          </span>
        ))}
      </div>
      {sample.slice(0, limit).map(label => (
        <span key={label}>{label}</span>
      ))}
      {total > limit && (
        <Tip label={labels.slice(limit).join(', ')}>
          <span aria-label={labels.slice(limit).join(', ')} tabIndex={0}>
            +{total - limit}
          </span>
        </Tip>
      )}
    </div>
  )
}

function PreviewAction({ entry, open }: { entry: PreviewEntry; open: () => void }) {
  const { t } = useI18n()
  const { action, installed } = entry.preview
  if (
    !action ||
    typeof action.run !== 'function' ||
    typeof action.label !== 'string' ||
    (action.kind !== 'install' && action.kind !== 'update')
  ) {
    return installed ? (
      <Button onClick={open} size="sm" variant="outline">
        <Codicon name="check" />
        {t.catalog.installed}
      </Button>
    ) : null
  }
  const install = action.kind === 'install'
  const run = () => {
    marketAction(install ? 'install_preview' : 'update_preview')
    action.run(previewResult(action.kind))
  }
  return (
    <Button onClick={run} size="sm" variant={install ? 'secondary' : 'default'}>
      {action.label}
    </Button>
  )
}

interface CardProps {
  entry: CatalogEntry
  shelf: MarketShelf
}

function CardIcon({ entry }: Pick<CardProps, 'entry'>) {
  const icon = isPreview(entry) && entry.preview.icon
  return (
    <span aria-hidden className="market-symbol grid size-8 shrink-0 place-items-center rounded-md">
      {icon ? <PixelIcon height="22" name={icon} width="22" /> : <Codicon name={catalogIcon(entry.category)} />}
    </span>
  )
}

/** Artwork leads these two shelves, and the publisher sits beside the name instead of above it. */
const showsArtwork = (shelf: MarketShelf) => shelf === 'community' || shelf === 'partner'

function CoverArt({ entry }: Pick<CardProps, 'entry'>) {
  const brand = publisherArt(entry)
  if (brand) {
    return (
      <div aria-hidden className="market-art market-art-brand">
        <img alt="" src={brand} />
      </div>
    )
  }
  return (
    <>
      <div aria-hidden className="market-art market-art-fallback">
        {entry.logoUrl ? (
          <CatalogLogo className="market-art-logo" entry={entry} />
        ) : (
          <Codicon name={catalogIcon(entry.category)} size={64} />
        )}
      </div>
      {entry.imageUrl && <CatalogImage className="market-art" key={entry.imageUrl} src={entry.imageUrl} />}
    </>
  )
}

function CardArt({ entry, shelf }: CardProps) {
  const { t } = useI18n()
  if (showsArtwork(shelf)) {
    return (
      <>
        <CoverArt entry={entry} />
        {pluginTier(entry) === 'verified' && (
          <span className="market-verified absolute inline-flex items-center gap-1">
            <img alt="" src={verifiedMark} />
            {t.catalog.tierLabels.verified}
          </span>
        )}
      </>
    )
  }
  if (shelf === 'tools') {
    return null
  }
  return (
    <div className="market-identity flex items-center gap-2 text-(--ui-text-secondary)">
      {entry.logoUrl && shelf === 'plugin_results' ? (
        <CatalogLogo className="size-8" entry={entry} />
      ) : (
        <CardIcon entry={entry} />
      )}
      {isPreview(entry) && typeof entry.preview.badge === 'string' && (
        <Badge size="xs" variant="success">
          {entry.preview.badge}
        </Badge>
      )}
    </div>
  )
}

function Byline({ entry, shelf }: CardProps) {
  const { t } = useI18n()
  return (
    <span className="market-byline truncate text-xs text-(--ui-text-secondary)" title={entry.author || undefined}>
      {shelf === 'partner' && (
        <CatalogLogo className="me-1 inline-block size-4 rounded-sm align-[-0.25rem]" entry={entry} />
      )}
      {t.catalog.market.by(entry.author || catalogLabel(entry.source))}
    </span>
  )
}

function Publisher({ entry, shelf }: CardProps) {
  const { t } = useI18n()
  if (isPreview(entry)) {
    return (
      <div className="market-publisher flex min-h-5 min-w-0 items-center justify-between gap-1 text-xs text-(--ui-text-secondary)">
        <span className="truncate">{[entry.byline, entry.author].filter(Boolean).join(' · ')}</span>
      </div>
    )
  }
  const skill = shelf === 'skills' || shelf === 'skill_results'
  const tier = skill ? null : pluginTier(entry)
  const official = tier === 'official'
  const author = skill ? entry.author.split(/\s+\(/, 1)[0] || entry.author : entry.author
  return (
    <div className="market-publisher flex min-h-5 min-w-0 items-center justify-between gap-1 text-xs text-(--ui-text-secondary)">
      {!official && (
        <span className="flex-1 truncate" title={entry.author || undefined}>
          {skill && entry.author ? t.catalog.tierLabels.community + ' · ' : ''}
          {author || catalogLabel(entry.source)}
        </span>
      )}
      {tier && tier !== 'community' && (
        <Badge className="min-w-0 shrink rounded px-1.5 text-xs" variant={official ? 'default' : 'success'}>
          <IconRosetteDiscountCheckFilled aria-hidden size={12} />
          <span className="truncate">
            {t.catalog.tierLabels[tier]}
            {official && entry.author ? ' · ' + entry.author : ''}
          </span>
        </Badge>
      )}
    </div>
  )
}

function categories(entry: CatalogEntry) {
  if (isPreview(entry)) {
    return entry.preview.category ? [entry.categoryLabel] : []
  }
  const tags = entry.tags.map(tag => tag.charAt(0).toUpperCase() + tag.slice(1))
  return [...new Set([catalogLabel(entry.categoryLabel), ...tags].filter(Boolean))]
}

function CardAction({ entry, shelf, parts, open }: CardProps & { parts: MarketCatalog; open: () => void }) {
  const { t } = useI18n()
  if (isPreview(entry)) {
    return <PreviewAction entry={entry} open={open} />
  }
  const skill = shelf === 'skills' || shelf === 'skill_results'
  return (
    parts.action(entry, true) ||
    (skill && parts.isInstalled(entry) && (
      <Button onClick={open} size="sm" variant="secondary">
        {t.catalog.installed}
      </Button>
    ))
  )
}

function MarketCard({
  entry,
  parts,
  shelf,
  impression
}: CardProps & { parts: MarketCatalog; impression?: Ref<HTMLElement> }) {
  const preview = isPreview(entry)
  const overview = useContext(MarketOverviewContext)
  const smart = overview?.answer
  const skill = preview || shelf === 'skills' || shelf === 'skill_results'
  const kind = skill ? 'skills' : 'plugins'
  const order = overview ? resultOrder(overview.answer, overview.filters.sort, kind, entry) : 0
  const { t } = useI18n()
  const name = preview ? entry.name : (entry.title ?? catalogLabel(entry.name))
  const labels = useMemo(() => categories(entry), [entry])
  const open = () => {
    marketAction(preview ? 'open_preview' : `open_${shelf}`)
    if (preview) {
      entry.preview.open()
    } else {
      parts.onOpen(entry)
    }
  }
  const artwork = showsArtwork(shelf)
  const usage = preview && typeof entry.preview.usageLabel === 'string' ? entry.preview.usageLabel : null
  return (
    <article
      className={cn(
        'market-tile relative isolate flex min-w-0 flex-col overflow-hidden rounded-[10px] transition-colors',
        preview && 'market-preview'
      )}
      data-entry-id={preview ? undefined : entry.id}
      ref={impression}
      style={order ? { order } : undefined}
    >
      <CardArt entry={entry} shelf={shelf} />
      <div className="market-heading flex min-w-0 items-baseline gap-1.5">
        <RowButton
          aria-haspopup="dialog"
          aria-label={name}
          className="block min-w-0 cursor-pointer text-start after:absolute after:inset-0 after:z-1"
          onClick={open}
        >
          <h3 className="truncate text-[0.9375rem] leading-5 font-semibold">{name}</h3>
        </RowButton>
        {artwork && <Byline entry={entry} shelf={shelf} />}
      </div>
      <p className="line-clamp-2 min-h-8 leading-4 text-(--ui-text-secondary)">
        {entry.description.replace(/`([^`]+)`/g, '$1')}
      </p>
      {!artwork && <Publisher entry={entry} shelf={shelf} />}
      <div className="market-chips flex min-w-0 gap-1.25 whitespace-nowrap">
        <TypeChip skill={skill} />
        {labels.length > 0 && <CategoryChips labels={labels} />}
      </div>
      <footer className="flex min-w-0 items-center justify-between gap-1 text-xs text-(--ui-text-secondary)">
        <span>{usage ?? (entry.stars !== null && <>★ {entry.stars.toLocaleString()}</>)}</span>
        <span className="market-card-action">
          {smart ? (
            <Button onClick={open} size="sm" variant="secondary">
              {kind === 'skills' ? t.catalog.market.home.viewSkill : t.catalog.market.home.viewPlugin}
            </Button>
          ) : (
            <CardAction entry={entry} open={open} parts={parts} shelf={shelf} />
          )}
        </span>
      </footer>
    </article>
  )
}

function PreviewCard({ seen, ...props }: CardProps & Pick<ShelfProps, 'seen' | 'parts'>) {
  const ref = useShelfVisibility<HTMLElement>(seen, 'preview')
  return (
    <ContribBoundary id={props.entry.source} variant="chip">
      <MarketCard {...props} impression={ref} />
    </ContribBoundary>
  )
}

interface ShelfProps {
  shelf: MarketShelf
  seen: Set<MarketImpression>
  title: string
  note?: string
  link?: string
  onShowAll: () => void
  parts: MarketCatalog
  entries: CatalogEntry[]
}

export function MarketSection({ shelf, seen, title, note, link, onShowAll, parts, entries }: ShelfProps) {
  const { t } = useI18n()
  const heading = useShelfVisibility(seen, shelf)
  const results = shelf === 'plugin_results' || shelf === 'skill_results'
  const overview = useContext(MarketOverviewContext)
  const [extra, setExtra] = useState(0)
  const limit = extra + (!overview?.query && (shelf === 'skill_results' || overview?.filters.kind === 'plugins') ? 24 : 4)
  const more = results && entries.length > limit
  const displayed = results && !overview?.answer ? entries.slice(0, limit) : entries
  const cards = displayed.map(entry =>
    isPreview(entry) ? (
      <PreviewCard entry={entry} key={'preview:' + entry.id} parts={parts} seen={seen} shelf={shelf} />
    ) : (
      <MarketCard entry={entry} key={entry.id} parts={parts} shelf={shelf} />
    )
  )
  if (overview?.answer) {
    return cards
  }
  return (
    <section className="market-section min-w-0" data-market-shelf={shelf}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold" ref={heading}>
            {title}
          </h2>
          {note && <p className="mt-1 text-[0.8125rem] leading-5 font-medium text-(--ui-text-secondary)">{note}</p>}
        </div>
        <div className="ms-auto shrink-0">
          {(!results || more) && (
            <Button
              onClick={() => {
                marketAction(`all_${shelf}`)
                if (more) {
                  setExtra(n => n + 24)
                } else {
                  onShowAll()
                }
              }}
              size="sm"
              variant="secondary"
            >
              {more ? t.catalog.more : (link ?? t.catalog.seeAll)}{' '}
              <PixelIcon height={16} name="arrow-right" width={16} />
            </Button>
          )}
        </div>
      </header>
      <div className="market-grid grid">{cards}</div>
    </section>
  )
}
