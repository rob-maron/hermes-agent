import './yours.css'

import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { CheckboxMark } from '@/components/ui/checkbox'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RowButton } from '@/components/ui/row-button'
import { SearchField } from '@/components/ui/search-field'
import { useI18n } from '@/i18n'

import type { SkillCategory } from '../catalog/skills-category-groups'

import { type originCounts, YOUR_ORIGINS, type yourCategoryGroups, type YourFilters, type YourSort } from './your-skill'
import { useOriginLabels } from './yours-card'

type CategoryGroups = ReturnType<typeof yourCategoryGroups>

export function YoursSortMenu({
  offered,
  onChange,
  value
}: {
  offered: YourSort[]
  onChange: (sort: YourSort) => void
  value: YourSort
}) {
  const { t } = useI18n()
  const copy = t.catalog.market.yours

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="secondary">
          {copy.sort(copy.sorts[value])}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup onValueChange={next => onChange(next as YourSort)} value={value}>
          {offered.map(sort => (
            <DropdownMenuRadioItem key={sort} value={sort}>
              {copy.sorts[sort]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** A category's row is ticked once every spelling it folds is chosen. */
const isChosen = (category: SkillCategory, chosen: string[]) => category.values.every(value => chosen.includes(value))

export function chosenCategories(groups: CategoryGroups, chosen: string[]) {
  return groups.flatMap(group => group.categories).filter(category => isChosen(category, chosen))
}

/** What Your skills can be narrowed by: where a skill came from, and its categories. */
export function YoursFilters({
  filters,
  groups,
  onChange,
  origins,
  resultCount
}: {
  filters: YourFilters
  groups: CategoryGroups
  onChange: (patch: Partial<YourFilters>) => void
  origins: ReturnType<typeof originCounts>
  resultCount: number
}) {
  const { t } = useI18n()
  const c = t.catalog
  const copy = c.market.categories
  const labels = useOriginLabels()
  const [open, setOpen] = useState(false)
  const [find, setFind] = useState('')
  const { categories: chosen, origin } = filters
  const needle = find.trim().toLowerCase()
  const selected = chosenCategories(groups, chosen)
  const active = selected.length + Number(origin !== 'all')
  const held = YOUR_ORIGINS.filter(id => origins[id] > 0 || id === origin)

  const shown = groups
    .map(group => ({
      ...group,
      categories: group.categories.filter(category => category.label.toLowerCase().includes(needle))
    }))
    .filter(group => group.categories.length)

  const toggle = (category: SkillCategory) =>
    onChange({
      categories: isChosen(category, chosen)
        ? chosen.filter(value => !category.values.includes(value))
        : [...chosen, ...category.values.filter(value => !chosen.includes(value))]
    })

  return (
    <Popover
      onOpenChange={next => {
        setOpen(next)
        setFind('')
      }}
      open={open}
    >
      <PopoverTrigger asChild>
        <Button size="sm" variant="secondary">
          {active > 0 ? c.filtersActive(active) : c.filters}
        </Button>
      </PopoverTrigger>
      {/* The popover's field and buttons are the page's own controls, so it takes the page's paint. */}
      <PopoverContent align="end" className="grid w-72 gap-(--portal-space-tight) p-(--portal-space-compact)" data-page-surface="" variant="menu">
        <header className="flex items-center justify-between gap-(--portal-space-tight)">
          <span className="yours-category-title">{c.filters}</span>
          {active > 0 && (
            <Button onClick={() => onChange({ categories: [], origin: 'all' })} size="inline" variant="link">
              {copy.clear}
            </Button>
          )}
        </header>
        {held.length > 1 && (
          <div aria-label={c.market.yours.originLabel} className="flex flex-wrap gap-1.5" role="group">
            {(['all', ...held] as const).map(id => (
              <Button
                aria-pressed={origin === id}
                key={id}
                onClick={() => onChange({ origin: id })}
                size="xs"
                variant={origin === id ? 'default' : 'outline'}
              >
                {id === 'all' ? c.market.yours.all : `${labels[id]} ${origins[id]}`}
              </Button>
            ))}
          </div>
        )}
        <SearchField aria-label={copy.find} onChange={setFind} placeholder={copy.find} value={find} variant="box" />
        <div className="grid max-h-68 gap-0.5 overflow-y-auto">
          {shown.length === 0 && <p className="yours-category-hint p-(--portal-space-compact) text-center">{copy.noMatches}</p>}
          {shown.map(group => (
            <div aria-label={group.label} key={group.label} role="group">
              <div aria-hidden className="yours-category-group">
                {group.label}
              </div>
              {group.categories.map(category => {
                const checked = isChosen(category, chosen)

                return (
                  <RowButton
                    aria-checked={checked}
                    className="yours-category-row flex w-full items-center gap-(--portal-space-tight) text-start"
                    key={category.key}
                    onClick={() => toggle(category)}
                    role="checkbox"
                  >
                    <CheckboxMark checked={checked} />
                    <span>{category.label}</span>
                    <span className="text-(--portal-text-tertiary)">({category.count})</span>
                  </RowButton>
                )
              })}
            </div>
          ))}
        </div>
        <footer className="flex items-center justify-between gap-(--portal-space-tight) border-t border-(--portal-stroke-hairline) pt-(--portal-space-tight)">
          <span className="yours-category-hint">
            {chosen.length ? copy.selected(selected.length) : copy.selectSome}
          </span>
          <Button onClick={() => setOpen(false)} size="sm">
            {copy.show(resultCount)}
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  )
}

/** The categories in force, each removable, with "Clear all". Shown only while one is chosen. */
export function YoursAppliedFilters({
  categories,
  onClear,
  onRemove
}: {
  categories: SkillCategory[]
  onClear: () => void
  onRemove: (category: SkillCategory) => void
}) {
  const { t } = useI18n()
  const copy = t.catalog.market.yours

  if (categories.length === 0) {
    return null
  }

  return (
    <div className="yours-applied-filters flex flex-wrap items-center gap-(--portal-space-tight)">
      {categories.map(category => (
        <Button
          aria-label={copy.removeFilter(category.label)}
          key={category.key}
          onClick={() => onRemove(category)}
          size="xs"
          variant="chip"
        >
          {category.label}
          <Codicon name="close" />
        </Button>
      ))}
      <Button onClick={onClear} size="inline" variant="link">
        {copy.clearAll}
      </Button>
    </div>
  )
}
