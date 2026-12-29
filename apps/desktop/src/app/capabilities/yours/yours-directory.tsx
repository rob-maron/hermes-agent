import './yours.css'

import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'

import type { CatalogOwnList } from '../catalog/catalog-browser'
import { MarketControls } from '../market/market-header'
import { useListChoices } from '../market/market-list'
import { marketAction } from '../market/market-metrics'

import {
  filterYourSkills,
  originCounts,
  yourCategoryGroups,
  type YourFilters,
  yourFiltersActive,
  type YourSkill,
  yourSorts
} from './your-skill'
import { YoursCard, type YourSkillControls } from './yours-card'
import { chosenCategories, YoursAppliedFilters, YoursFilters, YoursSortMenu } from './yours-parts'

interface YoursDirectoryProps {
  list: CatalogOwnList
  query: string
  skills: YourSkill[]
  toggle: YourSkillControls['toggle']
}

export function YoursDirectory({ list, query, skills, toggle }: YoursDirectoryProps) {
  const { t } = useI18n()
  const copy = t.catalog.market.yours
  const [choices, setChoices] = useListChoices()
  const filters = { ...choices.yours, query }
  const set = (patch: Partial<YourFilters>) => {
    marketAction('yours_filter')
    setChoices(current => ({ ...current, yours: { ...current.yours, ...patch } }))
  }

  const groups = yourCategoryGroups(skills)
  const listed = filterYourSkills(skills, filters)
  const sorts = yourSorts(skills)
  const active = yourFiltersActive(filters)
  const none = skills.length === 0 && !list.pending

  return (
    <div className="yours-directory mx-auto grid w-full grid-cols-1" data-yours-page="all">
      <MarketControls>
        <YoursFilters
          filters={filters}
          groups={groups}
          onChange={set}
          origins={originCounts(skills)}
          resultCount={listed.length}
        />
        {sorts.length > 1 && (
          <YoursSortMenu offered={sorts} onChange={sort => set({ sort })} value={filters.sort ?? 'used'} />
        )}
        {list.tools}
      </MarketControls>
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
