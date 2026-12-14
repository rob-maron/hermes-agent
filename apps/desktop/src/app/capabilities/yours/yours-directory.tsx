import '../team/team.css'
import './yours.css'

import { EmptyState } from '@/components/ui/empty-state'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useI18n } from '@/i18n'

import type { CatalogOwnList } from '../catalog/catalog-browser'
import { teamCategoryLabel } from '../team/team-categories'
import { TeamGridSkeleton } from '../team/team-directory'
import { TeamAppliedFilters, TeamCategoryFilter } from '../team/team-filters'

import { yourCategoryGroups } from './your-categories'
import {
  filterYourSkills,
  originCounts,
  YOUR_ORIGINS,
  type YourFilters,
  yourFiltersActive,
  type YourSkill,
  yourSorts
} from './your-skill'
import type { YoursBrowse } from './yours-browse'
import { useOriginLabels, YoursCard, type YourSkillControls } from './yours-card'
import { YoursSearch, YoursShelf, YoursSortMenu } from './yours-parts'

/** All | Yours 3 | Team Skills 4 | Built in 44: where a skill came from. An origin the agent has
 *  nothing from is left out, and so is the whole control when everything has one origin. */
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
  const copy = t.catalog.team
  const labels = useOriginLabels()
  const held = YOUR_ORIGINS.filter(origin => counts[origin] > 0 || origin === value)

  if (held.length < 2) {
    return null
  }

  return (
    <div aria-label={t.catalog.yours.originLabel} role="group">
      <SegmentedControl<YourFilters['origin']>
        onChange={onChange}
        options={[
          { id: 'all', label: copy.directory.filters.all },
          ...held.map(origin => ({ id: origin, label: `${labels[origin]} ${counts[origin]}` }))
        ]}
        sizing="content"
        value={value}
      />
    </div>
  )
}

interface YoursGridProps {
  controls: YourSkillControls
  pending: boolean
  skills: YourSkill[]
}

/** Every listed skill, three to a row; or a line saying the filters leave none. */
function YoursGrid({ controls, pending, skills }: YoursGridProps) {
  const { t } = useI18n()
  const copy = t.catalog.team

  if (pending) {
    return <TeamGridSkeleton />
  }

  if (skills.length === 0) {
    return <EmptyState title={copy.directory.noMatches} />
  }

  return (
    <div className="team-grid">
      {skills.map(skill => (
        <YoursCard controls={controls} key={skill.id} skill={skill} />
      ))}
    </div>
  )
}

interface YoursDirectoryProps {
  browse: YoursBrowse
  /** A card's controls, but for `open`: the catalog's browser opens the details. */
  controls: Omit<YourSkillControls, 'open'>
  /** What the catalog's browser keeps for the list: its details dialog, notices and tools. */
  list: CatalogOwnList
  skills: YourSkill[]
}

/** The agent's own skills, on the directory Team Skills uses: one toolbar (search, where a skill
 *  came from, the category filter, the list's own tools) over every skill in a three-column grid,
 *  each card naming its category. An agent with no skills at all gets one line saying where they
 *  will come from, with no count or order over it. */
export function YoursDirectory({ browse, controls, list, skills }: YoursDirectoryProps) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const d = copy.directory
  const { filters, set } = browse

  const groups = yourCategoryGroups(skills)
  const listed = filterYourSkills(skills, filters)
  const sorts = yourSorts(skills)
  const active = yourFiltersActive(filters)
  const none = skills.length === 0 && !list.pending

  const chosen = groups
    .flatMap(group => group.options)
    .filter(option => filters.categories.includes(option.category.id))
    .map(option => ({ id: option.category.id, label: teamCategoryLabel(option.category, copy.categories.areas) }))

  return (
    <div className="team-directory" data-yours-page="all">
      <div className="team-toolbar">
        <YoursSearch onChange={query => set({ query })} value={filters.query} />
        <OriginFilter counts={originCounts(skills)} onChange={origin => set({ origin })} value={filters.origin} />
        {groups.length > 0 && (
          <TeamCategoryFilter
            allLabel={d.allCategories}
            chosen={filters.categories}
            groups={groups}
            onChange={categories => set({ categories })}
            resultCount={listed.length}
          />
        )}
        <span className="yours-tools">{list.tools}</span>
      </div>
      <TeamAppliedFilters
        categories={chosen}
        onClear={() => set({ categories: [] })}
        onRemoveCategory={id => set({ categories: filters.categories.filter(item => item !== id) })}
        onRemoveStatus={() => undefined}
        status={null}
      />
      {list.notice}
      {none ? (
        <EmptyState description={t.catalog.yours.emptyHint} title={t.catalog.yours.empty} />
      ) : (
        <YoursShelf
          end={
            sorts.length > 1 ? (
              <YoursSortMenu offered={sorts} onChange={sort => set({ sort })} value={filters.sort ?? 'used'} />
            ) : undefined
          }
          note={list.pending ? undefined : d.skillCount(listed.length)}
          title={active ? d.matchingSkills : d.allSkills}
        >
          <YoursGrid
            controls={{ ...controls, open: skill => list.open(skill.entry) }}
            pending={list.pending}
            skills={listed}
          />
        </YoursShelf>
      )}
      {list.dialog(listed.map(skill => skill.entry))}
    </div>
  )
}
