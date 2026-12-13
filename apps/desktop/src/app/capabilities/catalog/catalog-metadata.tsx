import { compactNumber } from '@hermes/shared'
import { type ReactNode, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { CheckCircle2 } from '@/lib/icons'
import { fmtDateTime, relativeTime } from '@/lib/time'

import { type CatalogEntry, catalogLabel, shownUsage } from './catalog-data'

/** Trust tiers read at a glance (same tones as the installed-plugin pill); the rest stay muted. */
const SOURCE_TONE: Record<string, 'default' | 'success'> = { official: 'default', verified: 'success' }

interface CatalogMetadataProps {
  entry: CatalogEntry
  onCategory?: (category: string) => void
  onTag?: (tag: string) => void
  /** Values without a facet (platforms, tools, env vars) browse by search. */
  onSearch?: (value: string) => void
  /** Capability counts open the entry, where each value is listed. */
  onOpen?: () => void
  /** Details show everything; cards can disclose the rest without opening. */
  limit?: number
  /** Leads the first chip row: a card's Recommended chip, where it costs the name no room. */
  lead?: ReactNode
}

interface CatalogChip {
  id: string
  label: string
  hint?: string
  quiet?: boolean
  onClick?: () => void
}

/** Source and version, leading the card footer. Stars sit opposite them. `shelved` drops the source
 *  where the shelf's own heading already names it. */
export function CatalogHeaderMeta({ entry, shelved = false }: { entry: CatalogEntry; shelved?: boolean }) {
  return (
    <span className="flex min-w-0 items-center justify-start gap-1">
      {entry.source && !shelved && (
        <Badge className="max-w-full" size="xs" variant={SOURCE_TONE[entry.source] ?? 'muted'}>
          {entry.source === 'verified' && <CheckCircle2 aria-hidden className="size-3 shrink-0" />}
          <span className="truncate">{entry.provider?.label ?? catalogLabel(entry.source)}</span>
        </Badge>
      )}
      {entry.updateAvailable && <CatalogUpdateBadge />}
      {entry.version && (
        <Badge size="xs" variant="muted">
          v{entry.version}
        </Badge>
      )}
    </span>
  )
}

/** The team's Recommended chip, as the Portal shows it: on cards (leading their chips) and rows
 *  whenever the source recommends any version; beside the detail's title only for the recommended
 *  version (`shownOnly`), which otherwise carries `CatalogRecommendedLine`. */
export function CatalogRecommendedBadge({ entry, shownOnly = false }: { entry: CatalogEntry; shownOnly?: boolean }) {
  const { t } = useI18n()
  const version = entry.recommendedVersion

  if (!version || (shownOnly && entry.version && version !== entry.version)) {
    return null
  }

  return (
    <Badge className="shrink-0" size="xs" variant="success">
      {t.catalog.provider.recommended}
    </Badge>
  )
}

/** The Portal's line under a detail's title when it shows a version the source doesn't recommend. */
export function CatalogRecommendedLine({ entry }: { entry: CatalogEntry }) {
  const { t } = useI18n()
  const { recommendedVersion: recommended, version: shown } = entry

  if (!recommended || !shown || recommended === shown) {
    return null
  }

  const newer = Number(shown) > Number(recommended)

  return (
    <p className="mt-1 text-xs text-(--ui-text-secondary)">
      {newer
        ? t.catalog.provider.recommendedVersionNewer(recommended, shown)
        : t.catalog.provider.recommendedVersionViewing(recommended, shown)}
    </p>
  )
}

function CatalogUpdateBadge() {
  const { t } = useI18n()

  return (
    <Badge size="xs" variant="warn">
      {t.catalog.updateAvailable}
    </Badge>
  )
}

export function CatalogRating({ entry }: { entry: CatalogEntry }) {
  const { t } = useI18n()

  const usage = shownUsage(entry) ?? 0

  if (usage > 0) {
    // A source's count is people (how many of its users use it); a profile's own is uses.
    const label = entry.sourceUsage === undefined ? t.skills.usageCount(usage) : t.skills.sourceUsers(usage)

    return (
      <span className="flex shrink-0 items-center gap-0.5 text-[0.65rem] text-(--ui-text-tertiary)" title={label}>
        <Codicon name="pulse" size="0.65rem" />
        {compactNumber(usage)}
      </span>
    )
  }

  if (entry.stars === null || entry.stars <= 0) {return null}

  return (
    <span className="flex shrink-0 items-center gap-0.5 text-[0.65rem] text-(--ui-text-tertiary)">
      <Codicon name="star-full" size="0.65rem" />
      {compactNumber(entry.stars)}
    </span>
  )
}

/** One metadata projection for Skills and Plugins, in cards, lists and details. */
export function CatalogMetadata({ entry, onCategory, onTag, onSearch, onOpen, limit, lead }: CatalogMetadataProps) {
  const { t } = useI18n()
  const c = t.catalog
  const [expanded, setExpanded] = useState(false)
  const interactive = Boolean(onCategory || onTag)
  const tags = [...new Set(entry.tags)]
  const search = (value: string) => (onSearch ? () => onSearch(value) : undefined)

  const primary: CatalogChip[] = [
    {
      id: 'category',
      label: catalogLabel(entry.categoryLabel),
      onClick: onCategory ? () => onCategory(entry.category) : undefined
    },
    ...entry.platforms.map(value => ({
      id: `platform:${value}`,
      label: value === 'macos' ? 'macOS' : catalogLabel(value),
      quiet: true,
      onClick: search(value)
    }))
  ]

  const capabilities = [
    { id: 'tools', label: c.tools, values: entry.tools },
    { id: 'hooks', label: c.hooks, values: entry.hooks },
    { id: 'middleware', label: c.middleware, values: entry.middleware ?? [] }
  ]

  const primaryLabels = new Set(primary.map(chip => chip.label.trim().toLowerCase()))

  for (const chip of primary) {
    const matchingTag = tags.find(tag => tag.trim().toLowerCase() === chip.label.trim().toLowerCase())

    if (matchingTag && onTag && (chip.quiet || !chip.onClick)) {
      chip.onClick = () => onTag(matchingTag)
    }
  }

  const secondary: CatalogChip[] = [
    ...capabilities
      .filter(group => group.values.length)
      .map(group => ({ id: group.id, label: `${group.label} ${group.values.length}`, quiet: true, onClick: onOpen })),
    ...tags
      .filter(value => !primaryLabels.has(value.trim().toLowerCase()))
      .map(value => ({ id: `tag:${value}`, label: value, onClick: onTag ? () => onTag(value) : undefined })),
    ...entry.requirements.map(value => ({
      id: `env:${value}`,
      label: value,
      hint: c.requires,
      quiet: true,
      onClick: search(value)
    }))
  ]

  const commands = (entry.commands ?? []).map(value => `/${value.replace(/^\//, '')}`)
  const visible = expanded ? secondary : secondary.slice(0, limit ?? 1)
  const remaining = secondary.length - visible.length

  const chip = ({ id, label, hint, quiet, onClick }: CatalogChip) => {
    const content = onClick ? (
      <Button className="max-w-full" onClick={onClick} size="xs" variant={quiet ? 'ghost' : 'chip'}>
        <span className="truncate">{label}</span>
      </Button>
    ) : (
      <Badge className="max-w-full" variant="muted">
        <span className="truncate">{label}</span>
      </Badge>
    )

    return hint ? (
      <Tip key={id} label={hint}>
        {content}
      </Tip>
    ) : (
      <span className="inline-flex max-w-full" key={id}>
        {content}
      </span>
    )
  }

  return (
    <span className="flex flex-col gap-2" data-catalog-metadata>
      <span className="flex flex-wrap items-center gap-1">
        {lead}
        {primary.filter(item => item.label).map(chip)}
      </span>
      {secondary.length > 0 && (
        <span className="flex flex-wrap items-center gap-1" data-catalog-tags>
          {visible.map(chip)}
          {remaining > 0 &&
            (interactive ? (
              <Button
                aria-label={`${c.more} (${remaining})`}
                onClick={() => setExpanded(true)}
                size="xs"
                variant="ghost"
              >
                +{remaining}
              </Button>
            ) : (
              <Badge variant="muted">+{remaining}</Badge>
            ))}
        </span>
      )}
      {commands.length > 0 && (
        <span className="truncate font-mono text-[0.65rem] text-(--ui-text-tertiary)" data-catalog-commands>
          {commands.join('  ')}
        </span>
      )}
    </span>
  )
}

export function CatalogDates({ entry }: { entry: CatalogEntry }) {
  const { t } = useI18n()

  const dates = [
    { label: t.catalog.addedDate, value: entry.addedAt },
    { label: t.catalog.updatedDate, value: entry.updatedAt !== entry.addedAt ? entry.updatedAt : undefined }
  ].filter((date): date is { label: string; value: string } => Boolean(date.value))

  if (!dates.length) {
    return null
  }

  return (
    <span className="flex flex-wrap gap-x-2 gap-y-1 text-[0.65rem] text-(--ui-text-tertiary)">
      {dates.map(({ label, value }) => (
        <time dateTime={value} key={label} title={fmtDateTime.format(Date.parse(value))}>
          {label} {relativeTime(Date.parse(value))}
        </time>
      ))}
    </span>
  )
}
