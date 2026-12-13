import type { ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { PixelIcon } from '@/components/ui/pixel-icon'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'

/** A heading's info button: the section's one-line description lives only in its tooltip. */
export function MarketInfo({ about, section }: { about: string; section: string }) {
  const { t } = useI18n()

  return (
    <Tip className="market-info-tip" label={about}>
      <Button aria-label={t.catalog.team.market.about(section)} className="market-info" size="icon-xs" variant="ghost">
        <PixelIcon name="circle-info" />
      </Button>
    </Tip>
  )
}

/** A heading's link to the whole list ("View all plugins →"). */
export function MarketLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return (
    <Button onClick={onClick} size="inline" variant="link">
      {children}
      <Codicon name="arrow-right" />
    </Button>
  )
}

/** The organization a team source serves, beside its headings. */
export function OrganizationChip({ name }: { name: string | null }) {
  return name ? <Badge variant="default">{name}</Badge> : null
}

/** One of the overview's two groups: "Plugins", "Skills". */
export function MarketGroupHeading({ action, info, title }: { action?: ReactNode; info: string; title: string }) {
  return (
    <header className="market-group-heading">
      <h2>{title}</h2>
      <MarketInfo about={info} section={title} />
      {action && <span className="market-heading-action">{action}</span>}
    </header>
  )
}

/** A section inside a group: its name, what follows it on the line (a chip, an info button), an
 *  optional line under it, and its link at the end. */
export function MarketSectionHeading({
  action,
  children,
  note,
  title
}: {
  action?: ReactNode
  children?: ReactNode
  note?: ReactNode
  title: string
}) {
  return (
    <header>
      <div className="market-section-title">
        <h3>{title}</h3>
        {children}
        {action && <span className="market-heading-action">{action}</span>}
      </div>
      {note && <p className="market-section-note">{note}</p>}
    </header>
  )
}
