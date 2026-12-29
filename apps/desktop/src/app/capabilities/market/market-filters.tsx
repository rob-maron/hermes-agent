import { type ReactNode, useMemo } from 'react'

import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { useI18n } from '@/i18n'

import { catalogSortLabels } from '../catalog/catalog-browser'
import { type CatalogEntry, catalogLabel } from '../catalog/catalog-data'
import {
  catalogCategories,
  type CatalogSort,
  catalogSortValues,
  catalogSources,
  catalogTags,
  EMPTY_FACETS
} from '../catalog/catalog-query'

import { type DiscoverFilters, filterCount, initialFilters } from './market-curation'
import type { SkillSource } from './market-discovery-sources'
import { marketAction } from './market-metrics'

export type MarketFilterPanel = 'filters' | 'more' | 'sort' | null

interface BrowseProps {
  panel: MarketFilterPanel
  setPanel: (panel: MarketFilterPanel) => void
  filters: DiscoverFilters
  change: (next: DiscoverFilters) => void
  sources: SkillSource[]
  skills: CatalogEntry[]
  plugins: CatalogEntry[]
  query: string
  scope?: ReactNode
  /** Skills and Plugins search one kind, so the choice of kind goes away and doesn't count as a filter. */
  locked: boolean
}

const listActions = {
  categories: 'filter_category',
  tags: 'filter_tag',
  plugins: 'filter_source',
  skills: 'filter_source',
  sharedBy: 'filter_shared_by'
} as const
type ListKey = keyof typeof listActions

function choices(skills: CatalogEntry[], plugins: CatalogEntry[]) {
  const categories = new Map<string, { label: string; count: number }>()
  const tags = new Map<string, number>()
  const sorts = new Set<CatalogSort>(['discover', 'name'])
  for (const [kind, entries] of [
    ['plugins', plugins],
    ['skills', skills]
  ] as const) {
    for (const [id, row] of catalogCategories(entries)) {
      categories.set(id, { ...row, count: row.count + (categories.get(id)?.count ?? 0) })
    }
    for (const tag of catalogTags(entries, EMPTY_FACETS.tags, 4)) {
      tags.set(tag.value, (tags.get(tag.value) ?? 0) + (tag.count ?? 0))
    }
    for (const sort of catalogSortValues(entries, kind)) {
      sorts.add(sort)
    }
  }
  return {
    categories: [...categories].sort((a, b) => b[1].count - a[1].count),
    tags: [...tags].sort((a, b) => b[1] - a[1]).map(([tag]) => tag),
    skills: catalogSources(skills, 'skills'),
    plugins: catalogSources(plugins, 'plugins'),
    sorts
  }
}

export function MarketFilters(props: BrowseProps) {
  const { filters, change, skills, plugins, scope, query, sources, panel, setPanel, locked } = props
  const { t } = useI18n()
  const c = t.catalog
  const home = c.market.home
  const searching = Boolean(query.trim())
  const choicesByType = useMemo(() => choices(skills, plugins), [skills, plugins])
  const contributed = sources.flatMap(s => s.entries)
  // Keep private metadata out of the catalog's cross-mount facet caches.
  const categoryRows = new Map(choicesByType.categories)
  for (const entry of contributed) {
    if (!categoryRows.has(entry.category)) {
      categoryRows.set(entry.category, { label: entry.categoryLabel, count: 1 })
    }
  }
  const categories = [...categoryRows.keys()].filter((id, i) => i < 7 || filters.categories.includes(id))
  const tags = [...new Set([...choicesByType.tags.slice(0, 4), ...filters.tags])]
  const sortOptions = new Set(choicesByType.sorts)
  if (searching) {
    sortOptions.add('relevance')
  }
  const labels = catalogSortLabels(c)
  // The default shelves preserve feed order. Most starred is an explicit sort for both catalogs.
  const defaultSort = searching ? 'relevance' : 'discover'
  const selected = filters.sort === 'auto' || !sortOptions.has(filters.sort) ? defaultSort : filters.sort
  const count = filterCount(filters) - Number(locked)
  const owners = new Map(sources.map(s => [s.id, s.label]))
  const installations = { any: home.any, installed: c.installed, available: t.assistant.catalogInstall.notInstalled }

  function toggle(key: ListKey, value: string) {
    const current = filters[key]
    marketAction(listActions[key], 'menu')
    change({
      ...filters,
      ...(key === 'sharedBy' && { plugins: [], skills: [] }),
      ...((key === 'skills' || key === 'plugins') && { sharedBy: [] }),
      [key]: current.includes(value) ? current.filter(item => item !== value) : [...current, value]
    })
  }
  function group(label: string, children: ReactNode) {
    return (
      <div aria-label={label} role="group">
        <h4>{label}</h4>
        <div className="flex flex-wrap items-center gap-1">{children}</div>
      </div>
    )
  }
  function pick(value: string, label: string, active: boolean, click: () => void) {
    return (
      <button aria-pressed={active} key={value} onClick={click} type="button">
        {label}
      </button>
    )
  }
  function optionLabel(key: ListKey, value: string) {
    if (key === 'categories') {
      return catalogLabel(categoryRows.get(value)!.label)
    }
    if (key === 'sharedBy') {
      return owners.get(value) ?? c.tierLabels.community
    }
    if (key === 'plugins' && (value === 'official' || value === 'verified' || value === 'community')) {
      return c.tierLabels[value]
    }
    if (key === 'skills' && value === 'built-in') {
      return t.skills.provenance.bundled
    }
    const id = value.toLowerCase()
    return id === 'github' ? 'GitHub' : id === 'rss' ? 'RSS' : catalogLabel(value)
  }
  function list(key: ListKey, label: string, values: string[]) {
    if (!values.length) {
      return null
    }
    return group(
      label,
      values.map(value => pick(value, optionLabel(key, value), filters[key].includes(value), () => toggle(key, value)))
    )
  }
  function head(label: string) {
    return (
      <header className="flex w-full items-center justify-between">
        <h3>{label}</h3>
        <button onClick={() => setPanel(null)} type="button">
          {t.common.done}
        </button>
      </header>
    )
  }
  function popover(kind: 'filters' | 'sort', trigger: string, children: ReactNode) {
    return (
      <Popover
        onOpenChange={open => {
          if (open && kind === 'filters') {
            marketAction('filters')
          }
          setPanel(open ? kind : null)
        }}
        open={panel === kind || (kind === 'filters' && panel === 'more')}
      >
        <PopoverTrigger asChild>
          <Button size="sm" variant="secondary">
            {trigger}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="end"
          aria-label={kind === 'filters' ? c.filters : c.sortBy}
          className="market-popover flex flex-col items-start gap-4 overflow-y-auto p-4"
          variant="menu"
        >
          {children}
        </PopoverContent>
      </Popover>
    )
  }
  const clear = count > 0 && (
    <button
      className="cursor-pointer rounded-md px-2 py-1 hover:bg-(--market-faint)"
      onClick={() => {
        marketAction('filter_clear')
        change({ ...initialFilters, kind: locked ? filters.kind : 'all', sort: filters.sort })
      }}
      type="button"
    >
      {c.clearFilters}
    </button>
  )
  return (
    <>
      {clear}
      {popover(
        'filters',
        count ? c.filtersActive(count) : c.filters,
        panel === 'more' ? (
          <>
            {head(home.moreFilters)}
            {filters.kind !== 'skills' && list('plugins', home.tier, choicesByType.plugins)}
            {filters.kind !== 'plugins' && list('skills', home.source, choicesByType.skills)}
            {filters.kind !== 'plugins' &&
              owners.size > 0 &&
              list('sharedBy', home.sharedBy, ['community', ...owners.keys()])}
            <button onClick={() => setPanel('filters')} type="button">
              ← {home.backToFilters}
            </button>
          </>
        ) : (
          <>
            {head(c.filters)}
            {!locked &&
              group(
                c.market.scopesLabel,
                (['all', 'skills', 'plugins'] as const).map(kind =>
                  pick(kind, c.market.scopes[kind], kind === filters.kind, () => {
                    if (filters.kind !== kind) {
                      marketAction('filter_kind', 'menu')
                    }
                    change({
                      ...filters,
                      kind,
                      sharedBy: kind === 'plugins' ? [] : filters.sharedBy,
                      plugins: kind === 'skills' ? [] : filters.plugins,
                      skills: kind === 'plugins' ? [] : filters.skills
                    })
                  })
                )
              )}
            {list('categories', c.category, categories)}
            {list('tags', c.tags, tags)}
            {group(
              home.installation,
              (['any', 'installed', 'available'] as const).map(value =>
                pick(value, installations[value], value === filters.installation, () => {
                  if (filters.installation !== value) {
                    marketAction('filter_installation', 'menu')
                  }
                  change({ ...filters, installation: value })
                })
              )
            )}
            {filters.installation !== 'any' && scope}
            <div className="flex flex-wrap items-center gap-1">
              <button onClick={() => setPanel('more')} type="button">
                {home.moreFilters} ›
              </button>
              {clear}
            </div>
          </>
        )
      )}
      {popover(
        'sort',
        c.sortedBy(labels[selected]),
        <>
          {head(c.sortBy)}
          {(Object.keys(labels) as CatalogSort[])
            .filter(key => sortOptions.has(key))
            .map(key => (
              <button
                aria-pressed={selected === key}
                className="market-sort-option group flex w-full cursor-pointer items-center gap-3 py-0.5 aria-pressed:font-semibold"
                key={key}
                onClick={() => {
                  change({ ...filters, sort: key === defaultSort ? 'auto' : key })
                  setPanel(null)
                  if (selected !== key) {
                    marketAction('sort_changed', 'menu')
                  }
                }}
                type="button"
              >
                <span
                  aria-hidden
                  className="size-2.5 shrink-0 rounded-full border border-current group-aria-pressed:bg-current"
                />
                {labels[key]}
              </button>
            ))}
        </>
      )}
    </>
  )
}
