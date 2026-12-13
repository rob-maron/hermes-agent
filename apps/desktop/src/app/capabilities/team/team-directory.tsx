import './team.css'

import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { EmptyState } from '@/components/ui/empty-state'
import { Kbd } from '@/components/ui/kbd'
import { SearchField } from '@/components/ui/search-field'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { ChevronDown, Plus } from '@/lib/icons'
import { isEditableTarget } from '@/lib/keybinds/combo'
import type { SkillInfo } from '@/types/hermes'

import { CatalogAlert } from '../catalog/catalog-alert'
import type { SkillCatalogFrame } from '../catalog/skill-catalog'

import type { TeamBrowse } from './team-browse'
import { TeamCard } from './team-card'
import { teamCategoryLabel } from './team-categories'
import {
  categoryGroups,
  categoryTiles,
  EVERY_SKILL,
  filtersActive,
  filterTeamSkills,
  openedTile,
  popularSkills,
  sortMeasure,
  statusCounts,
  type TeamFilters,
  type TeamSort,
  teamSort,
  teamSorts,
  tileSkills
} from './team-filtering'
import {
  chipStatus,
  statusLabel,
  TeamAppliedFilters,
  TeamCategoryFilter,
  TeamInstallFilter,
  TeamStatusMenu
} from './team-filters'
import { TeamPopular } from './team-popular'
import type { TeamMeasure, TeamSkill, TeamSource } from './team-skill'
import { TeamCategoryTiles } from './team-tiles'

/** Something modal owns the keyboard: `/` is not the page's to take. */
const OVERLAY = '[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"], [aria-modal="true"]'

/** `/` puts the caret in the directory's search from anywhere on the page that is not typing. */
function useSearchHotkey() {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const modified = event.metaKey || event.ctrlKey || event.altKey

      if (event.key !== '/' || event.defaultPrevented || event.repeat || modified || isEditableTarget(event.target)) {
        return
      }

      if (document.querySelector(OVERLAY) === null && input.current) {
        event.preventDefault()
        input.current.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return input
}

/** "+ Share skill": the agent's own skills, each starting the share review the source already has. */
export function TeamShareButton({ onShare, skills }: { onShare: (skill: SkillInfo) => void; skills: SkillInfo[] }) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button>
          <Plus />
          {copy.share}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>{skills.length ? copy.shareChoose : copy.shareEmpty}</DropdownMenuLabel>
        {skills.map(skill => (
          <DropdownMenuItem key={skill.name} onSelect={() => onShare(skill)}>
            {skill.name}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The order a page lists in. `offered` is what the team's counts can rank by: "Most used" is not
 *  on the menu where the source shows no use. */
function TeamSortMenu({
  offered,
  onChange,
  value
}: {
  offered: TeamSort[]
  onChange: (sort: TeamSort) => void
  value: TeamSort
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost">
          {copy.sort(copy.sorts[value])}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup onValueChange={next => onChange(next as TeamSort)} value={value}>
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

/** The grid while the first page of the team's skills is on its way. */
export function TeamGridSkeleton() {
  return (
    <div aria-busy className="team-grid">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton className="team-card-skeleton" key={index} />
      ))}
    </div>
  )
}

interface TeamGridProps {
  /** One category's own page: its cards leave the category to the page's heading. */
  filed: boolean
  filtered: boolean
  /** What the page is ranked by, and so the count its cards show. */
  measure: TeamMeasure
  pending: boolean
  skills: TeamSkill[]
  /** How many skills outside this category the same filters would list, and the way to them. */
  elsewhere?: { count: number; onShow: () => void }
}

/** Every listed skill, three to a row; or why there is none to list. */
function TeamGrid({ elsewhere, filed, filtered, measure, pending, skills }: TeamGridProps) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  if (pending) {
    return <TeamGridSkeleton />
  }

  if (skills.length === 0) {
    return filtered ? (
      <EmptyState
        action={
          elsewhere && elsewhere.count > 0 ? (
            <Button onClick={elsewhere.onShow} variant="outline">
              {copy.elsewhere(elsewhere.count)}
            </Button>
          ) : undefined
        }
        title={copy.noMatches}
      />
    ) : (
      <EmptyState description={copy.emptyHint} title={copy.empty} />
    )
  }

  return (
    <div className="team-grid">
      {skills.map(skill => (
        <TeamCard filed={filed} key={skill.id} measure={measure} skill={skill} />
      ))}
    </div>
  )
}

/** "Needs your attention": the updates waiting for this agent, one press from the filtered list. A
 *  local copy has no action to take (the source offers no merge), so it is not counted here. */
function TeamAttention({ onShow, updates }: { onShow: () => void; updates: number }) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  if (updates === 0) {
    return null
  }

  return (
    <div className="team-attention">
      <span className="team-attention-label">{copy.attention}</span>
      <Button onClick={onShow} size="xs" variant="ghost">
        <span aria-hidden className="team-status-dot" data-tone="info" />
        {copy.updates(updates)}
      </Button>
    </div>
  )
}

/** "Top 10 most used (15+ teammates)" or "Top 10 most installed (15+ installs)", by what the shelf
 *  is ranked by. */
function popularNote(popular: NonNullable<ReturnType<typeof popularSkills>>, copy: TeamSkillsTranslations) {
  const { length } = popular.skills

  return popular.measure === 'used'
    ? copy.directory.popularUsedNote(length, copy.usage.membersAtLeast(popular.threshold))
    : copy.directory.popularNote(length, copy.usage.installsAtLeast(popular.threshold))
}

interface TeamToolbarProps {
  admin: boolean
  browse: TeamBrowse
  counts: ReturnType<typeof statusCounts>
  /** The category filter's options; none on a page that is one category's own. */
  groups: ReturnType<typeof categoryGroups>
  resultCount: number
}

/** The directory's one toolbar: search, the status filter the viewer's role gets, and the category
 *  filter on a page that lists more than one category. */
function TeamToolbar({ admin, browse: { filters, set }, counts, groups, resultCount }: TeamToolbarProps) {
  const { t } = useI18n()
  const d = t.catalog.team.directory
  const search = useSearchHotkey()

  return (
    <div className="team-toolbar">
      <SearchField
        aria-label={d.search}
        containerClassName="team-search"
        escapeClears
        inputRef={search}
        onChange={query => set({ query })}
        placeholder={d.search}
        trailingAction={filters.query ? undefined : <Kbd>/</Kbd>}
        value={filters.query}
        variant="box"
      />
      {admin ? (
        <TeamStatusMenu counts={counts} onChange={status => set({ status })} value={filters.status} />
      ) : (
        <TeamInstallFilter counts={counts} onChange={status => set({ status })} value={filters.status} />
      )}
      {groups.length > 0 && (
        <TeamCategoryFilter
          allLabel={d.allCategories}
          chosen={filters.categories}
          groups={groups}
          onChange={categories => set({ categories })}
          resultCount={resultCount}
        />
      )}
    </div>
  )
}

interface TeamListingProps extends TeamGridProps {
  /** The Sort menu, at the heading's end. */
  sort: ReactNode
  title: string
}

/** A page's skills under one heading: how many there are, the order they are in, then the grid. */
function TeamListing({ sort, title, ...grid }: TeamListingProps) {
  const { t } = useI18n()

  return (
    <section className="team-shelf" data-team-shelf="all">
      <header className="team-shelf-head">
        <h2>{title}</h2>
        {!grid.pending && (
          <span className="team-shelf-note">{t.catalog.team.directory.skillCount(grid.skills.length)}</span>
        )}
        <span className="team-shelf-end">{sort}</span>
      </header>
      <TeamGrid {...grid} />
    </section>
  )
}

/** The listing's heading: the status it is pinned to, or "Matching skills" under any other filter. */
function listingTitle(filters: TeamFilters, d: TeamSkillsTranslations['directory']) {
  if (chipStatus(filters.status)) {
    return statusLabel(filters.status, d)
  }

  return filtersActive(filters) ? d.matchingSkills : d.allSkills
}

/** Why the team's skills did not load, in the source's own words; null when they did. */
const loadFailure = (providers: SkillCatalogFrame['providers']) =>
  providers.error?.message ?? (providers.failures.length ? providers.failures.join('\n') : null)

interface TeamDirectoryProps {
  browse: TeamBrowse
  providers: SkillCatalogFrame['providers']
  skills: TeamSkill[]
  source: TeamSource
}

/** The Team Skills directory. It opens on its category tiles, and a tile opens that category's
 *  page: one toolbar (search, the status filter the viewer's role gets), what needs the viewer's
 *  attention, then the category's skills in a three-column grid. A search or a status filter on
 *  the tiles lists its matches from every category in their place. The "All skills" tile's page
 *  adds the category filter and the Popular shelf; a team whose skills carry no category has no
 *  tiles, and that page is its whole directory. */
export function TeamDirectory({ browse, providers, skills, source }: TeamDirectoryProps) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const d = copy.directory
  const { filters, set } = browse
  const root = useRef<HTMLDivElement>(null)

  const tiles = categoryTiles(skills)
  const tile = openedTile(tiles, browse.page)
  const page = tile?.id ?? null
  // Every skill on one page: the "All skills" tile's, or the whole directory where there are no tiles.
  const everything = page === EVERY_SKILL || tiles.length === 0
  // One category's own page, as against a page that lists skills from several.
  const filed = !everything && page !== null
  const held = page ? tileSkills(skills, page) : skills

  // The order is the team's, not the page's: a category with no count of use keeps "Most used".
  const sort = teamSort(filters.sort, skills)
  const counts = statusCounts(held)
  const groups = everything ? categoryGroups(skills) : []
  const listed = filterTeamSkills(held, filters, sort)
  const active = filtersActive(filters)
  const browsing = !everything && page === null && !active
  const popular = everything && !active ? popularSkills(skills) : null
  const pinned = chipStatus(filters.status)
  const failure = loadFailure(providers)

  const chosen = groups
    .flatMap(group => group.options)
    .filter(option => filters.categories.includes(option.category.id))
    .map(option => ({ id: option.category.id, label: teamCategoryLabel(option.category, copy.categories.areas) }))

  // A page opens at its head, as a category page of the public catalog does.
  useLayoutEffect(() => {
    const scroller = root.current?.closest<HTMLElement>('[data-slot="page-scroll"]')

    if (scroller) {
      scroller.scrollTop = 0
    }
  }, [page])

  return (
    <div className="team-directory" data-team-page={page ?? 'categories'} ref={root}>
      <TeamToolbar admin={source.admin} browse={browse} counts={counts} groups={groups} resultCount={listed.length} />
      <TeamAppliedFilters
        categories={chosen}
        onClear={() => set({ categories: [], status: 'all' })}
        onRemoveCategory={id => set({ categories: filters.categories.filter(item => item !== id) })}
        onRemoveStatus={() => set({ status: 'all' })}
        status={pinned ? statusLabel(filters.status, d) : null}
      />
      {failure && (
        <CatalogAlert onRetry={() => void providers.refetch()} retryLabel={t.catalog.retry} title={d.loadFailed}>
          {failure}
        </CatalogAlert>
      )}
      {!source.admin && !active && <TeamAttention onShow={() => set({ status: 'update' })} updates={counts.update} />}
      {popular && (
        <TeamPopular
          by={popular.measure}
          note={popularNote(popular, copy)}
          skills={popular.skills}
          title={d.popular(source.organization)}
        />
      )}
      {browsing ? (
        <TeamCategoryTiles onOpen={browse.open} tiles={tiles} />
      ) : (
        <TeamListing
          elsewhere={
            filed ? { count: filterTeamSkills(skills, filters, sort).length, onShow: browse.widen } : undefined
          }
          filed={filed}
          filtered={active}
          measure={sortMeasure(sort, skills)}
          pending={providers.isPending}
          skills={listed}
          sort={<TeamSortMenu offered={teamSorts(skills)} onChange={chosen => set({ sort: chosen })} value={sort} />}
          title={listingTitle(filters, d)}
        />
      )}
    </div>
  )
}
