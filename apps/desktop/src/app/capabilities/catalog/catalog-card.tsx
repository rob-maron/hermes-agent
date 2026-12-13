import './catalog.css'

import { type CSSProperties, memo, type ReactNode, useState } from 'react'

import { AvatarChip } from '@/components/ui/avatar-chip'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'
import { cn } from '@/lib/utils'

import { catalogAuthor, type CatalogEntry, catalogLabel } from './catalog-data'
import {
  CatalogDates,
  CatalogHeaderMeta,
  CatalogMetadata,
  CatalogRating,
  CatalogRecommendedBadge
} from './catalog-metadata'

export function catalogIcon(category: string) {
  const icons: Record<string, string> = {
    desktop: 'layout',
    tools: 'tools',
    memory: 'database',
    platform: 'plug',
    models: 'hubot',
    web: 'globe',
    automation: 'run-all',
    voice: 'mic',
    'software-development': 'code',
    'autonomous-ai-agents': 'hubot',
    productivity: 'checklist',
    creative: 'paintcan',
    research: 'beaker',
    science: 'beaker',
    security: 'shield',
    media: 'play',
    apple: 'device-desktop'
  }

  return icons[category] ?? 'extensions'
}

export function CatalogImage({ src, className }: { src: string; className?: string }) {
  const [failed, setFailed] = useState(false)

  return failed ? null : (
    <img
      alt=""
      className={cn('block w-full object-contain', className)}
      decoding="async"
      loading="lazy"
      onError={() => setFailed(true)}
      referrerPolicy="no-referrer"
      src={src}
    />
  )
}

/** An official or verified plugin's logo beside its name (`logoUrl`): the app's square
 *  identity chip around the picture, or around the author's initial when the picture
 *  does not load. Draws nothing for an entry without one. Size and radius are the
 *  caller's (`className`). Decorative: the card already names the plugin and its author. */
export function CatalogLogo({ entry, className }: { entry: CatalogEntry; className?: string }) {
  const [failed, setFailed] = useState(false)

  if (!entry.logoUrl) {
    return null
  }

  return (
    <AvatarChip aria-hidden className={cn('overflow-hidden', className)} data-catalog-logo name={entry.author || entry.name}>
      {failed ? undefined : (
        <img
          alt=""
          className="size-full object-cover"
          decoding="async"
          loading="lazy"
          onError={() => setFailed(true)}
          referrerPolicy="no-referrer"
          src={entry.logoUrl}
        />
      )}
    </AvatarChip>
  )
}

// Shared classes, not per-card inline custom properties: identical declarations
// let the style engine reuse computed styles across cards. catalog.css paints them.
const CARD_ACCENTS = [
  '[--catalog-accent:var(--ui-blue)]',
  '[--catalog-accent:var(--ui-orange)]',
  '[--catalog-accent:var(--ui-purple)]',
  '[--catalog-accent:var(--ui-green)]',
  '[--catalog-accent:var(--ui-red)]',
  '[--catalog-accent:var(--ui-cyan)]',
  '[--catalog-accent:var(--ui-yellow)]'
]

export type CatalogCardVariant = 'default' | 'hero' | 'showcase' | 'compact' | 'horizontal'

interface CatalogCardProps {
  variant?: CatalogCardVariant
  entry: CatalogEntry
  action: ReactNode
  accentIndex: number
  onOpen: (entry: CatalogEntry) => void
  onCategory: (category: string) => void
  onTag: (tag: string) => void
  onSearch: (value: string) => void
  style?: CSSProperties
  /** In its source's own shelf (Team skills), whose heading already names the source. */
  shelved?: boolean
}

const isEditorialArt = (entry: CatalogEntry) => Boolean(entry.imageUrl?.includes('official-art'))

/** Every card shows its artwork, the hero included (its slot is the right 42%, see catalog-discovery.css). */
const showsCardImage = (entry: CatalogEntry) => Boolean(entry.imageUrl)

function CatalogCardFooter({ entry, action, hero, shelved }: { entry: CatalogEntry; action: ReactNode; hero: boolean; shelved?: boolean }) {
  return (
    <div className="catalog-card-footer">
      <CatalogHeaderMeta entry={entry} shelved={shelved} />
      <span className="flex shrink-0 items-center gap-3">
        <CatalogRating entry={entry} />
        {hero && <span className="catalog-hero-action relative z-10 shrink-0">{action}</span>}
      </span>
    </div>
  )
}

export const CatalogCard = memo(function CatalogCard({ entry, action, accentIndex, onOpen, onCategory, onTag, onSearch, variant = 'default', style, shelved }: CatalogCardProps) {
  const { t } = useI18n()
  const author = catalogAuthor(entry, t.catalog.provider)

  return (
    <article
      className={cn(
        'group relative flex min-w-0 flex-col overflow-hidden rounded-lg border',
        CARD_ACCENTS[accentIndex % CARD_ACCENTS.length]
      )}
      data-catalog-card
      data-catalog-editorial-art={(variant !== 'hero' && isEditorialArt(entry)) || undefined}
      data-catalog-variant={variant}
      data-entry-id={entry.id}
      style={style}
    >
      {showsCardImage(entry) && <CatalogImage className="catalog-card-image aspect-[2/1]" key={entry.imageUrl!} src={entry.imageUrl!} />}
      {variant !== 'default' && <div className="catalog-card-topline">
        <span className="min-w-0 truncate" title={author || undefined}>{author}</span>
        {/* z-10: this slot precedes the title button, whose card-wide ::after
            would otherwise paint over it and swallow the click. */}
        {variant !== 'hero' && <span className="relative z-10 shrink-0">{action}</span>}
      </div>}
      <div className="catalog-card-copy flex min-h-0 w-full flex-col gap-2 p-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <CatalogLogo className={variant === 'hero' ? 'size-9 rounded-[9px]' : undefined} entry={entry} key={entry.logoUrl} />
          {/* Its ::after stretches over the whole card, so any empty spot opens the
              detail; real controls sit above it (`relative`). One focus stop per card. */}
          <RowButton
            aria-haspopup="dialog"
            aria-label={entry.name}
            className="min-w-0 flex-1 text-left font-semibold leading-snug after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none focus-visible:after:outline-2 focus-visible:after:outline-primary focus-visible:after:-outline-offset-2"
            onClick={() => onOpen(entry)}
          >
            <span className="catalog-card-title line-clamp-2 min-w-0 break-words text-lg">{variant === 'default' ? entry.name : catalogLabel(entry.name)}</span>
          </RowButton>
          {variant !== 'default' && <CatalogRecommendedBadge entry={entry} />}
          {variant === 'default' && action && (
            <span className="relative shrink-0 opacity-[.66] transition-opacity group-hover:opacity-100 group-hover:transition-none group-focus-within:opacity-100 group-focus-within:transition-none">
              {action}
            </span>
          )}
        </div>
        {/* In a fixed-height grid cell the description is what gives way. */}
        <div className="flex min-h-0 min-w-0 flex-col gap-2">
          {/* The chips wrap under a name that needs the room: who shared a team skill matters more. */}
          {variant === 'default' && <span className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 text-[length:var(--conversation-caption-font-size)] text-(--ui-text-tertiary)">
            <span className="max-w-full min-w-0 flex-auto truncate" title={author || undefined}>{author}</span>
            <span className="flex max-w-full min-w-0 items-center gap-2">
              <CatalogHeaderMeta entry={entry} shelved={shelved} />
              <CatalogRating entry={entry} />
            </span>
          </span>}
          <span className="catalog-card-description line-clamp-4 min-h-0 text-[length:var(--conversation-caption-font-size)] leading-relaxed text-(--ui-text-secondary)">
            {entry.description}
          </span>
        </div>
      </div>
      {variant === 'default' && (
        // Chips and dates share one footer that sits on the card's floor, so every card in a row
        // aligns its metadata even when the entry has no dates to show.
        <div className="catalog-card-footer-block mt-auto">
          <div className="catalog-card-metadata px-3 pb-3 [&_button]:relative">
            <CatalogMetadata
              entry={entry}
              lead={<CatalogRecommendedBadge entry={entry} />}
              onCategory={onCategory}
              onOpen={() => onOpen(entry)}
              onSearch={onSearch}
              onTag={onTag}
            />
          </div>
          {entry.addedAt || (entry.updatedAt && entry.updatedAt !== entry.addedAt) ? (
            <div className="catalog-card-dates px-3 pb-3">
              <CatalogDates entry={entry} />
            </div>
          ) : null}
        </div>
      )}
      {variant !== 'default' && <CatalogCardFooter action={action} entry={entry} hero={variant === 'hero'} shelved={shelved} />}
    </article>
  )
})
