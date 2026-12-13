import { useState } from 'react'

import { Button } from '@/components/ui/button'
import { CheckboxMark } from '@/components/ui/checkbox'
import { Codicon } from '@/components/ui/codicon'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { RowButton } from '@/components/ui/row-button'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { ChevronDown } from '@/lib/icons'

import { teamCategoryLabel } from './team-categories'
import type { categoryGroups, statusCounts, TeamStatusFilter } from './team-filtering'

type Counts = ReturnType<typeof statusCounts>
type CategoryGroups = ReturnType<typeof categoryGroups>
type DirectoryCopy = TeamSkillsTranslations['directory']

/** The statuses that say something needs attention, each with the dot its pill wears. */
const ATTENTION: { id: TeamStatusFilter; tone: 'info' | 'warn' | 'danger' }[] = [
  { id: 'update', tone: 'info' },
  { id: 'local', tone: 'warn' },
  { id: 'retired', tone: 'danger' }
]

/** A status filter's name. "All" is the member switch's word for it; the admin menu says "All statuses". */
export const statusLabel = (status: TeamStatusFilter, copy: DirectoryCopy) => copy.filters[status]

/** The statuses that show as an applied-filter chip (the install states already show on their control). */
export const chipStatus = (status: TeamStatusFilter) => ATTENTION.some(item => item.id === status)

/** Members and authors: All | Installed N | Not installed N. */
export function TeamInstallFilter({
  counts,
  onChange,
  value
}: {
  counts: Counts
  onChange: (status: TeamStatusFilter) => void
  value: TeamStatusFilter
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  return (
    <div aria-label={copy.installFilterLabel} role="group">
      <SegmentedControl<TeamStatusFilter>
        onChange={onChange}
        options={[
          { id: 'all', label: copy.filters.all },
          { id: 'installed', label: `${copy.filters.installed} ${counts.installed}` },
          { id: 'notInstalled', label: `${copy.filters.notInstalled} ${counts.notInstalled}` }
        ]}
        sizing="content"
        value={value}
      />
    </div>
  )
}

/** Admins: one menu of the install states, then the states that need attention with their counts. */
export function TeamStatusMenu({
  counts,
  onChange,
  value
}: {
  counts: Counts
  onChange: (status: TeamStatusFilter) => void
  value: TeamStatusFilter
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory
  const item = (status: TeamStatusFilter, label: string, tone?: string) => (
    <DropdownMenuRadioItem key={status} value={status}>
      {tone && <span aria-hidden className="team-status-dot" data-tone={tone} />}
      {label}
      <span className="team-filter-count">({counts[status]})</span>
    </DropdownMenuRadioItem>
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="team-filter-trigger" data-active={value !== 'all' || undefined} variant="outline">
          {value === 'all' ? copy.allStatuses : statusLabel(value, copy)}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup onValueChange={next => onChange(next as TeamStatusFilter)} value={value}>
          {item('all', copy.allStatuses)}
          {item('installed', copy.filters.installed)}
          {item('notInstalled', copy.filters.notInstalled)}
          <DropdownMenuSeparator />
          {ATTENTION.map(({ id, tone }) => item(id, copy.filters[id], tone))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** "All categories", the one chosen, or the first and how many more. */
function categoryTriggerLabel(groups: CategoryGroups, chosen: string[], copy: TeamSkillsTranslations['categories']) {
  const names = groups
    .flatMap(group => group.options)
    .filter(option => chosen.includes(option.category.id))
    .map(option => teamCategoryLabel(option.category, copy.areas))

  const [first, ...rest] = names

  if (first === undefined) {
    return null
  }

  return rest.length ? copy.more(first, rest.length) : first
}

/** The category filter: a field to find one, the categories in their groups with how many skills
 *  each holds, and a footer that says what is chosen and closes on the result. A tick applies at
 *  once, so the page behind shows the result while the popover is open. */
export function TeamCategoryFilter({
  allLabel,
  chosen,
  groups,
  onChange,
  resultCount
}: {
  allLabel: string
  chosen: string[]
  groups: CategoryGroups
  onChange: (categories: string[]) => void
  resultCount: number
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.categories
  const [open, setOpen] = useState(false)
  const [find, setFind] = useState('')
  const needle = find.trim().toLowerCase()

  const shown = groups
    .map(group => ({
      ...group,
      options: group.options.filter(option =>
        teamCategoryLabel(option.category, copy.areas).toLowerCase().includes(needle)
      )
    }))
    .filter(group => group.options.length)

  const toggle = (id: string) => onChange(chosen.includes(id) ? chosen.filter(item => item !== id) : [...chosen, id])

  return (
    <Popover
      onOpenChange={next => {
        setOpen(next)
        setFind('')
      }}
      open={open}
    >
      <PopoverTrigger asChild>
        <Button className="team-filter-trigger" data-active={chosen.length > 0 || undefined} variant="outline">
          {categoryTriggerLabel(groups, chosen, copy) ?? allLabel}
          <ChevronDown />
        </Button>
      </PopoverTrigger>
      {/* The popover's field and buttons are the page's own controls, so it takes the page's paint. */}
      <PopoverContent align="end" className="team-category-popover" data-page-surface="" variant="menu">
        <header className="team-category-head">
          <span className="team-category-title">{copy.title}</span>
          {chosen.length > 0 && (
            <Button onClick={() => onChange([])} size="inline" variant="link">
              {copy.clear}
            </Button>
          )}
        </header>
        <SearchField aria-label={copy.find} onChange={setFind} placeholder={copy.find} value={find} variant="box" />
        <div className="team-category-list">
          {shown.length === 0 && <p className="team-category-empty">{copy.noMatches}</p>}
          {shown.map(({ group, options }) => (
            <div aria-label={copy.groups[group]} key={group} role="group">
              <div aria-hidden className="team-category-group">
                {copy.groups[group]}
              </div>
              {options.map(({ category, count }) => {
                const checked = chosen.includes(category.id)

                return (
                  <RowButton
                    aria-checked={checked}
                    className="team-category-row"
                    key={category.id}
                    onClick={() => toggle(category.id)}
                    role="checkbox"
                  >
                    <CheckboxMark checked={checked} />
                    <span>{teamCategoryLabel(category, copy.areas)}</span>
                    <span className="team-filter-count">({count})</span>
                  </RowButton>
                )
              })}
            </div>
          ))}
        </div>
        <footer className="team-category-foot">
          <span className="team-category-hint">{chosen.length ? copy.selected(chosen.length) : copy.selectSome}</span>
          <Button onClick={() => setOpen(false)} size="sm">
            {copy.show(resultCount)}
          </Button>
        </footer>
      </PopoverContent>
    </Popover>
  )
}

/** The filters in force, each removable, with "Clear all". Shown only while a status that has no
 *  control of its own, or a category, is applied. */
export function TeamAppliedFilters({
  categories,
  onClear,
  onRemoveCategory,
  onRemoveStatus,
  status
}: {
  categories: { id: string; label: string }[]
  onClear: () => void
  onRemoveCategory: (id: string) => void
  onRemoveStatus: () => void
  status: string | null
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  if (!status && categories.length === 0) {
    return null
  }

  const chip = (key: string, label: string, onRemove: () => void) => (
    <Button aria-label={copy.removeFilter(label)} key={key} onClick={onRemove} size="xs" variant="chip">
      {label}
      <Codicon name="close" />
    </Button>
  )

  return (
    <div className="team-applied-filters">
      {status && chip('status', copy.statusChip(status), onRemoveStatus)}
      {categories.map(({ id, label }) => chip(id, label, () => onRemoveCategory(id)))}
      <Button onClick={onClear} size="inline" variant="link">
        {copy.clearAll}
      </Button>
    </div>
  )
}
