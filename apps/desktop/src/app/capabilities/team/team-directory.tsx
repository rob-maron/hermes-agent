import './team.css'

import { useEffect, useRef, useState } from 'react'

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

import { TeamCard } from './team-card'
import { teamCategoryLabel } from './team-categories'
import {
  categoryGroups,
  filtersActive,
  filterTeamSkills,
  NO_FILTERS,
  popularSkills,
  statusCounts,
  type TeamFilters,
  type TeamSort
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
import type { TeamSkill, TeamSource } from './team-skill'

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

function TeamSortMenu({ onChange, value }: { onChange: (sort: TeamSort) => void; value: TeamSort }) {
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
          <DropdownMenuRadioItem value="installed">{copy.sorts.installed}</DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="newest">{copy.sorts.newest}</DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** The grid while the first page of the team's skills is on its way. */
function TeamGridSkeleton() {
  return (
    <div aria-busy className="team-grid">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton className="team-card-skeleton" key={index} />
      ))}
    </div>
  )
}

/** Every listed skill, three to a row; or why there is none to list. */
function TeamGrid({ filtered, pending, skills }: { filtered: boolean; pending: boolean; skills: TeamSkill[] }) {
  const { t } = useI18n()
  const copy = t.catalog.team.directory

  if (pending) {
    return <TeamGridSkeleton />
  }

  if (skills.length === 0) {
    return filtered ? (
      <EmptyState title={copy.noMatches} />
    ) : (
      <EmptyState description={copy.emptyHint} title={copy.empty} />
    )
  }

  return (
    <div className="team-grid">
      {skills.map(skill => (
        <TeamCard key={skill.id} skill={skill} />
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

/** "Top 10 most installed (15+ teammates)", worded by what the source counts. */
function popularNote(popular: NonNullable<ReturnType<typeof popularSkills>>, copy: TeamSkillsTranslations) {
  const unit = popular.skills[0]?.usageUnit === 'members' ? copy.usage.membersAtLeast : copy.usage.installsAtLeast

  return copy.directory.popularNote(popular.skills.length, unit(popular.threshold))
}

interface TeamDirectoryProps {
  providers: SkillCatalogFrame['providers']
  skills: TeamSkill[]
  source: TeamSource
}

/** The Team Skills directory: one toolbar (search, the status filter the viewer's role gets, the
 *  category filter), the filters in force, what needs the viewer's attention, the Popular shelf
 *  while nothing filters the page, then every skill in a three-column grid. */
export function TeamDirectory({ providers, skills, source }: TeamDirectoryProps) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const d = copy.directory
  const [filters, setFilters] = useState<TeamFilters>(NO_FILTERS)
  const search = useSearchHotkey()
  const set = (patch: Partial<TeamFilters>) => setFilters(current => ({ ...current, ...patch }))

  const counts = statusCounts(skills)
  const groups = categoryGroups(skills)
  const listed = filterTeamSkills(skills, filters)
  const active = filtersActive(filters)
  const popular = active ? null : popularSkills(skills)
  const pinned = chipStatus(filters.status)
  const failure = providers.error?.message ?? (providers.failures.length ? providers.failures.join('\n') : null)

  const chosen = groups
    .flatMap(group => group.options)
    .filter(option => filters.categories.includes(option.category.id))
    .map(option => ({ id: option.category.id, label: teamCategoryLabel(option.category, copy.categories.areas) }))

  return (
    <div className="team-directory">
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
        {source.admin ? (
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
            resultCount={listed.length}
          />
        )}
      </div>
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
        <TeamPopular note={popularNote(popular, copy)} skills={popular.skills} title={d.popular(source.organization)} />
      )}
      <section className="team-shelf" data-team-shelf="all">
        <header className="team-shelf-head">
          <h2>{pinned ? statusLabel(filters.status, d) : active ? d.matchingSkills : d.allSkills}</h2>
          {!providers.isPending && <span className="team-shelf-note">{d.skillCount(listed.length)}</span>}
          <span className="team-shelf-end">
            <TeamSortMenu onChange={sort => set({ sort })} value={filters.sort} />
          </span>
        </header>
        <TeamGrid filtered={active} pending={providers.isPending} skills={listed} />
      </section>
    </div>
  )
}
