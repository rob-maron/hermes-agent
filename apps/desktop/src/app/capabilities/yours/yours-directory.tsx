import './yours.css'

import { useState } from 'react'

import { EmptyState } from '@/components/ui/empty-state'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'

import type { CatalogOwnList } from '../catalog/catalog-browser'
import { marketAction } from '../market/market-metrics'

import {
  filterYourSkills,
  NO_YOUR_FILTERS,
  originCounts,
  YOUR_ORIGINS,
  yourCategoryGroups,
  type YourFilters,
  yourFiltersActive,
  type YourSkill,
  yourSorts
} from './your-skill'
import { useOriginLabels, YoursCard, type YourSkillControls } from './yours-card'
import { chosenCategories, YoursAppliedFilters, YoursCategoryFilter, YoursSearch, YoursSortMenu } from './yours-parts'

function OriginFilter({
  counts,
  onChange,
  value
}: {
  counts: ReturnType<typeof originCounts>
  onChange: (origin: YourFilters['origin']) => void
  value: YourFilters['origin']
}) {
  const { t } = useI18n()
  const copy = t.catalog.market.yours
  const labels = useOriginLabels()
  const held = YOUR_ORIGINS.filter(origin => counts[origin] > 0 || origin === value)

  if (held.length < 2) {
    return null
  }

  return (
    <div aria-label={copy.originLabel} role="group">
      <SegmentedControl<YourFilters['origin']>
        onChange={onChange}
        options={[
          { id: 'all', label: copy.all },
          ...held.map(origin => ({ id: origin, label: `${labels[origin]} ${counts[origin]}` }))
        ]}
        sizing="content"
        value={value}
      />
    </div>
  )
}

interface YoursDirectoryProps {
  list: CatalogOwnList
  skills: YourSkill[]
  toggle: YourSkillControls['toggle']
}

export function YoursDirectory({ list, skills, toggle }: YoursDirectoryProps) {
  const { t } = useI18n()
  const copy = t.catalog.market.yours
  const [filters, setFilters] = useState<YourFilters>(NO_YOUR_FILTERS)
  const set = (patch: Partial<YourFilters>) => {
    if (patch.query === undefined) {
      marketAction('yours_filter')
    } else if (!filters.query.trim() && patch.query.trim()) {
      marketAction('yours_search')
    }
    setFilters(current => ({ ...current, ...patch }))
  }

  const groups = yourCategoryGroups(skills)
  const listed = filterYourSkills(skills, filters)
  const sorts = yourSorts(skills)
  const active = yourFiltersActive(filters)
  const none = skills.length === 0 && !list.pending

  return (
    <div className="yours-directory mx-auto grid w-full grid-cols-1" data-yours-page="all">
      <div className="yours-toolbar flex min-w-0 flex-wrap items-center gap-(--portal-space-tight)">
        <YoursSearch onChange={query => set({ query })} value={filters.query} />
        <OriginFilter counts={originCounts(skills)} onChange={origin => set({ origin })} value={filters.origin} />
        {groups.length > 0 && (
          <YoursCategoryFilter
            chosen={filters.categories}
            groups={groups}
            onChange={categories => set({ categories })}
            resultCount={listed.length}
          />
        )}
        <span className="ms-auto inline-flex items-center gap-(--portal-space-tight)">{list.tools}</span>
      </div>
      <YoursAppliedFilters
        categories={chosenCategories(groups, filters.categories)}
        onClear={() => set({ categories: [] })}
        onRemove={category => set({ categories: filters.categories.filter(value => !category.values.includes(value)) })}
      />
      {list.notice}
      {none ? (
        <EmptyState description={copy.emptyHint} title={copy.empty} />
      ) : (
        <section className="grid min-w-0 grid-cols-1 gap-(--portal-space-compact)">
          <header className="yours-shelf-head flex min-h-8 min-w-0 flex-wrap items-center gap-(--portal-space-tight)">
            <h2>{active ? copy.matchingSkills : copy.allSkills}</h2>
            {!list.pending && <span className="yours-shelf-note">{copy.skillCount(listed.length)}</span>}
            {sorts.length > 1 && (
              <span className="ms-auto inline-flex items-center gap-1">
                <YoursSortMenu offered={sorts} onChange={sort => set({ sort })} value={filters.sort ?? 'used'} />
              </span>
            )}
          </header>
          {!list.pending && !listed.length ? (
            <EmptyState title={copy.noMatches} />
          ) : (
            <div aria-busy={list.pending || undefined} className="yours-grid grid grid-cols-3 gap-(--portal-settings-card-pad)">
              {list.pending
                ? Array.from({ length: 6 }, (_, i) => (
                    <Skeleton className="h-35 rounded-(--portal-radius-settings-card)" key={i} />
                  ))
                : listed.map(skill => <YoursCard key={skill.entry.id} open={list.open} skill={skill} toggle={toggle} />)}
            </div>
          )}
        </section>
      )}
      {list.dialog(listed.map(skill => skill.entry))}
    </div>
  )
}
