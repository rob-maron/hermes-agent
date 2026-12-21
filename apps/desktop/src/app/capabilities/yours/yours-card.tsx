import type { ReactNode } from 'react'

import { PixelIcon } from '@/components/ui/pixel-icon'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'
import { Lock } from '@/lib/icons'

import type { CatalogOwnList } from '../catalog/catalog-browser'
import { marketAction } from '../market/market-metrics'
import { useAgentCapabilityCopy } from '../ui/agent-capability-copy'

import type { YourOrigin, YourSkill } from './your-skill'

export interface YourSkillControls {
  open: CatalogOwnList['open']
  toggle: (skill: YourSkill) => ReactNode
}

export function useOriginLabels(): Record<YourOrigin, string> {
  const { t } = useI18n()
  const agent = useAgentCapabilityCopy()
  const copy = t.catalog.market

  return { builtIn: agent.skills.builtIn, community: copy.directory.views.community, own: copy.yours.own }
}

export function YoursCard({ open, skill, toggle }: YourSkillControls & { skill: YourSkill }) {
  const { t } = useI18n()
  const origins = useOriginLabels()
  const byline = [origins[skill.origin], skill.uses > 0 ? t.skills.usageCount(skill.uses) : null].filter(Boolean)

  return (
    <article className="yours-card relative flex min-w-0 flex-col gap-(--portal-space-tight) rounded-(--portal-radius-settings-card) bg-(--portal-surface-card) p-4.5" data-origin={skill.origin} data-skill-id={skill.entry.id}>
      <header className="yours-card-category mb-1 flex min-w-0 items-center gap-(--portal-space-compact)">
        <span
          aria-hidden
          className="grid size-9 shrink-0 place-items-center rounded-(--portal-radius-floating) bg-(--portal-surface-brand-card) text-(--portal-text-brand) [&>svg]:size-4.5"
        >
          <PixelIcon name="icon-category" />
        </span>
        {skill.category && <span className="min-w-0 truncate">{skill.category.label}</span>}
        <span className="ms-auto inline-flex shrink-0 items-center gap-(--portal-space-tight)">
          {skill.locked && (
            <span aria-label={t.skills.locked} className="relative inline-flex shrink-0 text-(--portal-text-tertiary) [&>svg]:size-3.5" role="img" title={t.skills.lockHint}>
              <Lock />
            </span>
          )}
        </span>
      </header>
      <RowButton
        aria-haspopup="dialog"
        aria-label={t.catalog.market.yours.open(skill.name)}
        className="yours-card-open block min-w-0 flex-1 text-start"
        onClick={() => {
          marketAction('yours_open')
          open(skill.entry)
        }}
      >
        <h3 className="truncate">{skill.name}</h3>
      </RowButton>
      <p className="yours-card-description line-clamp-2 min-h-[3em] leading-normal">{skill.entry.description}</p>
      <footer className="mt-auto flex min-h-8 min-w-0 items-center gap-(--portal-space-tight) border-t border-(--portal-stroke-hairline) pt-(--portal-space-compact)">
        <span className="min-w-0 truncate text-(length:--portal-type-meta-size) text-(--portal-text-tertiary)">{byline.join(' · ')}</span>
        <span className="relative ms-auto inline-flex min-h-5 shrink-0 items-center gap-(--portal-space-compact)">
          {toggle(skill)}
        </span>
      </footer>
    </article>
  )
}
