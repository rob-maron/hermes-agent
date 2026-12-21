import './market.css'

import { useStore } from '@nanostores/react'
import { type ReactNode, useCallback, useMemo, useState } from 'react'

import { $apiRequestScope, resolveOwnerNow } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { EmptyState } from '@/components/ui/empty-state'
import type { ProfileScope } from '@/hermes'
import { useI18n } from '@/i18n'
import { openExternalLink } from '@/lib/external-link'

import type { CatalogKind } from '../catalog/catalog-data'
import { PluginActions } from '../plugins/plugins-tab'

import { filterCount, initialFilters } from './market-curation'
import { useDiscoverySources } from './market-discovery-sources'
import { type MarketFilterPanel, MarketFilters } from './market-filters'
import { MarketIntroduction, MarketTabs } from './market-header'
import { marketAction, type MarketImpression } from './market-metrics'
import type { MarketNavigation } from './market-navigation'
import { type MarketCatalog, type MarketGroup, MarketOverviewContext } from './market-overview'
import { ResourceCards, useMarketResources } from './market-resources'
import { useMarketSearch } from './market-search'
import { MarketShelves } from './market-shelves'

function previewLimit(results: boolean, panel: MarketFilterPanel) {
  // The filter menu needs categories from the whole library, even before a filter is chosen.
  return results || panel === 'filters' || panel === 'more' ? undefined : 2
}

function useMarketGroups() {
  const [groups, setGroups] = useState<Record<CatalogKind, MarketGroup>>(() => {
    const initial = { catalog: [], feed: [], eligible: [], failed: false, visible: true, names: [], loading: false }
    return { plugins: initial, skills: initial }
  })
  const report = useCallback((kind: CatalogKind, group: MarketGroup) => {
    setGroups(prev => ({ ...prev, [kind]: group }))
  }, [])
  return { groups, report }
}

interface MarketHomeProps {
  plugins: ReactNode
  pluginsReachable: boolean
  skills: ReactNode
  query: string
  onQueryChange: (value: string) => void
  navigation: MarketNavigation
  profile: ProfileScope
  scope?: ReactNode
}

export function MarketHome({
  plugins,
  pluginsReachable,
  skills,
  query,
  onQueryChange,
  navigation,
  profile,
  scope
}: MarketHomeProps) {
  const { t } = useI18n()
  const c = t.catalog
  const ambient = useStore($apiRequestScope)
  const owner = useMemo(
    () => resolveOwnerNow(typeof profile === 'string' ? { profile } : (profile ?? ambient)),
    [ambient, profile]
  )
  const [panel, setPanel] = useState<MarketFilterPanel>(null)
  const [filters, change] = useState(initialFilters)
  const { groups, report } = useMarketGroups()
  const search = useMarketSearch(owner, filters, groups)
  const { answer } = search
  const filtered = filterCount(filters) > 0
  const resources = useMarketResources(profile, filtered ? undefined : answer?.terms)
  // An unavailable feed cannot establish that the search has no matches.
  const empty = !resources.length && Object.values(groups).every(group => !group.visible && !group.failed)
  const [belowSkills, setBelowSkills] = useState<HTMLDivElement | null>(null)
  const [seen] = useState(() => new Set<MarketImpression>())
  const browsing = !filtered && filters.sort === 'auto'
  const results = !browsing || Boolean(answer || query.trim())
  const { providers, sources } = useDiscoverySources(owner, previewLimit(results, panel))
  function showAll(kind: CatalogKind, category?: string) {
    search.clear()
    onQueryChange('')
    if (category || (kind === 'skills' && sources.length)) {
      change({ ...initialFilters, kind, categories: category ? [category] : [] })
    } else {
      navigation(kind, kind === 'skills' ? 'discover' : undefined)
    }
  }
  const preview = (kind: CatalogKind, parts: MarketCatalog) => (
    <MarketShelves kind={kind} onShowAll={showAll} parts={parts} />
  )
  const follow = (field: 'categories' | 'tags', value: string) => {
    marketAction(field === 'categories' ? 'filter_category' : 'filter_tag')
    change(current => ({ ...current, [field]: [value] }))
  }
  // Keep browsing while drafting a task with no literal matches. Never replace filtered or submitted results.
  const fallback = empty && browsing && !answer && !search.failed && /\S\s+\S/.test(query)
  const showEmpty = empty && !fallback && !search.pending
  const overview = {
    report,
    follow,
    filters,
    results,
    belowSkills,
    seen,
    sources,
    query,
    preview,
    answer,
    groups,
    fallback
  }

  return (
    <MarketOverviewContext.Provider value={overview}>
      <div className="market-page mx-auto w-full text-sm text-(--ui-text-primary)" data-market="all">
        {providers}
        <MarketIntroduction onQueryChange={onQueryChange} query={query} resources={resources} search={search} />
        <div className="market-browse flex min-h-10 flex-wrap items-center justify-between gap-2.5">
          <MarketTabs onScopeChange={navigation} scope="all" />
          <div className="market-controls ms-auto flex flex-wrap items-center gap-2.5">
            <MarketFilters
              change={change}
              filters={filters}
              panel={panel}
              plugins={groups.plugins.catalog}
              query={answer?.title ?? query}
              scope={scope}
              setPanel={setPanel}
              skills={groups.skills.catalog}
              sources={sources}
            />
            {pluginsReachable && <PluginActions market profile={profile} />}
          </div>
        </div>
        {answer && (
          <div className="mb-5 flex items-center justify-between gap-3 px-4">
            <h2 className="truncate text-xl font-semibold">{c.market.home.resultsFor(answer.title)}</h2>
            <Button
              onClick={() => {
                search.clear()
                onQueryChange('')
              }}
              size="sm"
              variant="secondary"
            >
              {c.clearSearch}
            </Button>
          </div>
        )}
        <div className={answer ? 'market-grid market-matches mb-10 grid' : 'contents'}>
          {plugins}
          {skills}
          {answer && <ResourceCards items={resources} />}
        </div>
        <div ref={setBelowSkills} />
        {showEmpty && (
          <EmptyState
            description={c.tryAnother}
            title={query.trim() ? c.market.noMatches(query.trim()) : c.noResults}
          />
        )}
        <footer className="inline-flex flex-wrap items-center gap-2.5 rounded-lg bg-(--market-faint) px-2.5 py-1 text-(--ui-text-secondary)">
          <Codicon name="code" />
          {c.market.home.submit}
          <Button
            onClick={() => {
              marketAction('build')
              void openExternalLink('https://hermesagent.com/docs/developer-guide/plugins')
            }}
            size="sm"
            variant="secondary"
          >
            {c.developer.title} <Codicon name="link-external" />
          </Button>
        </footer>
      </div>
    </MarketOverviewContext.Provider>
  )
}
