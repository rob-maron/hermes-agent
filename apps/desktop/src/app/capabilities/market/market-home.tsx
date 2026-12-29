import './market.css'

import { useStore } from '@nanostores/react'
import { type ReactNode, type SetStateAction, useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react'

import { $apiRequestScope, resolveOwnerNow } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { EmptyState } from '@/components/ui/empty-state'
import { Skeleton } from '@/components/ui/skeleton'
import type { ProfileScope } from '@/hermes'
import { useI18n } from '@/i18n'
import { openExternalLink } from '@/lib/external-link'

import { PagePinnedHeader } from '../../page-search-shell'
import type { CatalogKind } from '../catalog/catalog-data'
import type { MarketSkillsView } from '../catalog/skills-view'
import { PluginActions } from '../plugins/plugins-tab'

import { type DiscoverFilters, filterCount, initialFilters } from './market-curation'
import { useDiscoverySources } from './market-discovery-sources'
import { type MarketFilterPanel, MarketFilters } from './market-filters'
import { MarketControls, MarketControlsSlot, MarketIntroduction, MarketTabs } from './market-header'
import { heldChoices, type ListChoices, ListChoicesContext, listFilters, NO_LIST_CHOICES } from './market-list'
import { marketAction, type MarketImpression } from './market-metrics'
import type { MarketNavigation, MarketScope } from './market-navigation'
import { type MarketCatalog, type MarketGroup, MarketOverviewContext } from './market-overview'
import { ResourceCards, useMarketResources } from './market-resources'
import { type MarketSearch, useMarketSearch } from './market-search'
import { MarketShelves } from './market-shelves'

function previewLimit(results: boolean, panel: MarketFilterPanel) {
  // The filter menu needs categories from the whole library, even before a filter is chosen.
  return results || panel === 'filters' || panel === 'more' ? undefined : 2
}

/** Skills and Plugins only mount their catalogs once a search is submitted. Wait for them to report. */
const unread: MarketGroup = {
  catalog: [],
  feed: [],
  eligible: [],
  failed: false,
  visible: true,
  names: [],
  loading: true
}

function useMarketGroups(pluginsReachable: boolean) {
  const [reported, setReported] = useState<Record<CatalogKind, MarketGroup>>({ plugins: unread, skills: unread })
  const report = useCallback((kind: CatalogKind, group: MarketGroup) => {
    setReported(prev => ({ ...prev, [kind]: group }))
  }, [])
  // Plugins on a machine the app can't reach never report, so nothing should wait for them.
  const groups = useMemo(
    () => (pluginsReachable ? reported : { ...reported, plugins: { ...unread, loading: false } }),
    [pluginsReachable, reported]
  )
  return { groups, report }
}

/** A tab's filters, and which shelves it has counted, start over when it opens. On Skills and Plugins the
 *  results of a search start from the open list's filters, and each list and agent has its own. */
function useTabFilters(tab: MarketScope, view: MarketView, agent: string, toTop: () => void) {
  const [panel, setPanel] = useState<MarketFilterPanel>(null)
  const [choices, setChoices] = useState<ListChoices>(NO_LIST_CHOICES)
  const [chosen, setChosen] = useState<DiscoverFilters | null>(null)
  const [seen, setSeen] = useState(() => new Set<MarketImpression>())
  const [shown, setShown] = useState({ agent, tab, view })
  if (shown.tab !== tab) {
    setPanel(null)
    setChosen(null)
    setSeen(new Set())
  }
  if (shown.tab !== tab || shown.view !== view || shown.agent !== agent) {
    setShown({ agent, tab, view })
    setChoices(NO_LIST_CHOICES)
  }
  const inherited = useMemo(() => listFilters(tab, choices), [choices, tab])
  const change = useCallback(
    (next: SetStateAction<DiscoverFilters>) =>
      setChosen(current => (typeof next === 'function' ? next(current ?? inherited) : next)),
    [inherited]
  )
  // The header stays in reach while the list is scrolled, so a new choice starts again from the first row.
  const list = useMemo(() => {
    const choose: typeof setChoices = next => {
      toTop()
      setChoices(next)
    }
    return [choices, choose] as const
  }, [choices, toTop])
  return {
    change,
    // The last tab's choice is on its way out.
    chosen: shown.tab === tab ? chosen : null,
    filters: chosen ?? inherited,
    list,
    panel,
    seen,
    setChoices,
    setChosen,
    setPanel
  }
}

/** Filters picked over the results last as long as they do. Clearing a search returns the list to its
 *  own order, as in the full catalogs, and keeps its filters. */
function useSearchEnd(tab: MarketScope, view: MarketView, open: boolean, searching: boolean, state: TabFilters) {
  const { chosen, setChoices, setChosen, setPanel } = state
  const [last, setLast] = useState({ open, searching })
  if (last.open === open && last.searching === searching) {
    return
  }
  setLast({ open, searching })
  if (last.open && !open) {
    setPanel(null)
    setChosen(null)
    // Picking a filter called off the search, so apply it to the list that comes back.
    if (chosen && searching && tab !== 'all' && (tab === 'plugins' || view === 'discover')) {
      setChoices(current => heldChoices(current, tab, chosen))
    }
  }
  if (last.searching && !searching) {
    setChoices(current => (current.sort === 'auto' ? current : { ...current, sort: 'auto' }))
    setChosen(null)
  }
}

type TabFilters = ReturnType<typeof useTabFilters>

/** Every tab starts at its first row, wherever the last one was scrolled. */
function useScrollToTop(tab: MarketScope, view: MarketView) {
  const body = useRef<HTMLDivElement>(null)
  const toTop = useCallback(() => {
    const scroller = body.current?.closest('[data-slot="page-scroll"]')
    if (scroller) {
      scroller.scrollTop = 0
    }
  }, [])
  useLayoutEffect(toTop, [tab, toTop, view])
  return { body, toTop }
}

/** What a tab searches as you type decides which event it counts. */
function searchEvent(tab: MarketScope, view: MarketView) {
  if (tab === 'plugins') {
    return 'plugins_search'
  }
  return tab === 'all' || view === 'contributed' ? 'search_used' : view === 'yours' ? 'yours_search' : 'skills_search'
}

type MarketView = MarketSkillsView | 'contributed'

/** Discover always shows the overview. Skills and Plugins show it in place of their list once a search is
 *  submitted, or while typing over a plugin's page, which can't read this search. */
function showsOverview(tab: MarketScope, view: MarketView, search: MarketSearch, query: string) {
  return tab === 'all' || Boolean(search.answer || search.pending || (view === 'contributed' && query.trim()))
}

/** An unavailable feed cannot establish that the search has no matches. */
const nothingListed = (groups: Record<CatalogKind, MarketGroup>) =>
  Object.values(groups).every(group => !group.visible && !group.failed)

/** What to match among the agent's own tools and apps, which only an unfiltered model answer adds. */
const resourceTerms = ({ answer }: MarketSearch, filtered: boolean) =>
  filtered || answer?.turns.at(-1)?.local ? undefined : answer?.terms

/** Someone is writing a request on Discover, and has no answer yet. */
const draftsTask = (tab: MarketScope, search: MarketSearch, query: string) =>
  tab === 'all' && !search.answer && !search.failed && /\S\s+\S/.test(query)

function MarketFooter() {
  const c = useI18n().t.catalog
  return (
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
  )
}

/** What fills the page when neither catalog has a row to show. */
function MarketNoResults({ pending, query }: { pending: boolean; query: string }) {
  const c = useI18n().t.catalog
  const text = query.trim()
  if (pending) {
    return <Skeleton aria-busy className="market-results-head h-72" />
  }
  return (
    <EmptyState
      className="market-results-head"
      description={c.tryAnother}
      title={text ? c.market.noMatches(text) : c.noResults}
    />
  )
}

interface MarketHomeProps {
  /** What Skills or Plugins lists. Discover draws its own shelves. */
  children?: ReactNode
  plugins: ReactNode
  pluginsReachable: boolean
  skills: ReactNode
  query: string
  onQueryChange: (value: string) => void
  navigation: MarketNavigation
  /** Search results took the place of the open list, so nothing in it is open any more. */
  onOverview: () => void
  profile: ProfileScope
  scope?: ReactNode
  tab: MarketScope
  /** The page open on Skills. `contributed` is a plugin's own page, which can't read this search. */
  view: MarketView
}

/** Hermes Market's three tabs. The banner, search and tab row are one header that never remounts, and
 *  a submitted search shows its results in place of the open tab's list. */
export function MarketHome({
  children,
  plugins,
  pluginsReachable,
  skills,
  query,
  onQueryChange,
  navigation,
  onOverview,
  profile,
  scope,
  tab,
  view
}: MarketHomeProps) {
  const { t } = useI18n()
  const c = t.catalog
  const ambient = useStore($apiRequestScope)
  const owner = useMemo(
    () => resolveOwnerNow(typeof profile === 'string' ? { profile } : (profile ?? ambient)),
    [ambient, profile]
  )
  const { body, toTop } = useScrollToTop(tab, view)
  const tabFilters = useTabFilters(tab, view, `${owner.connectionId}:${owner.profile}`, toTop)
  const { change, filters, list, panel, seen, setPanel } = tabFilters
  const [controls, setControls] = useState<HTMLElement | null>(null)
  const { groups, report } = useMarketGroups(pluginsReachable)
  const search = useMarketSearch(owner, filters, groups)
  const { answer, clear } = search
  useLayoutEffect(clear, [clear, tab])
  const discover = tab === 'all'
  const overviewOpen = showsOverview(tab, view, search, query)
  useSearchEnd(tab, view, overviewOpen, discover || Boolean(answer || search.pending || query.trim()), tabFilters)
  // A plugin's page can't read this search, so text left from another list would only cover it.
  useLayoutEffect(() => {
    if (view === 'contributed') {
      onQueryChange('')
    }
  }, [onQueryChange, view])
  useLayoutEffect(() => {
    if (overviewOpen) {
      onOverview()
    }
  }, [onOverview, overviewOpen])
  const filtered = filterCount(filters) - Number(!discover) > 0
  const resources = useMarketResources(profile, resourceTerms(search, filtered))
  const empty = !resources.length && nothingListed(groups)
  const [belowSkills, setBelowSkills] = useState<HTMLDivElement | null>(null)
  const browsing = !filtered && filters.sort === 'auto'
  const results = !browsing || Boolean(answer || query.trim())
  const { providers, sources } = useDiscoverySources(owner, previewLimit(results, panel))
  const changeQuery = useCallback(
    (value: string) => {
      toTop()
      onQueryChange(value)
    },
    [onQueryChange, toTop]
  )
  function showAll(kind: CatalogKind, category?: string) {
    clear()
    onQueryChange('')
    if (category || (kind === 'skills' && sources.length)) {
      refine({ ...initialFilters, kind, categories: category ? [category] : [] })
    } else {
      navigation(kind, kind === 'skills' ? 'discover' : undefined)
    }
  }
  // Filters stay in reach while scrolled, so start again from the best match.
  const refine = (next: SetStateAction<DiscoverFilters>) => {
    toTop()
    change(next)
  }
  const preview = (kind: CatalogKind, parts: MarketCatalog) => (
    <MarketShelves kind={kind} onShowAll={showAll} parts={parts} />
  )
  const follow = (field: 'categories' | 'tags', value: string) => {
    marketAction(field === 'categories' ? 'filter_category' : 'filter_tag')
    refine(current => ({ ...current, [field]: [value] }))
  }
  // Discover keeps its shelves while drafting a task with no literal matches. Never replace filtered or
  // submitted results.
  const fallback = empty && browsing && draftsTask(tab, search, query)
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
    <MarketControlsSlot.Provider value={controls}>
      <MarketOverviewContext.Provider value={overviewOpen ? overview : null}>
        <PagePinnedHeader>
          <div className="market-page market-top">
            <MarketIntroduction
              blank={view === 'contributed'}
              event={searchEvent(tab, view)}
              onQueryChange={changeQuery}
              query={query}
              resources={resources}
              search={search}
            />
            <div className="market-browse flex min-h-10 flex-wrap items-center justify-between gap-2.5">
              <MarketTabs onScopeChange={navigation} scope={tab} />
              <div className="market-controls ms-auto flex flex-wrap items-center gap-2.5" ref={setControls} />
            </div>
          </div>
        </PagePinnedHeader>
        <div className="market-body flex min-h-0 flex-1 flex-col" ref={body}>
          {overviewOpen ? (
            <div className="market-page market-overview" data-market={tab}>
              {providers}
              <MarketControls>
                <MarketFilters
                  change={refine}
                  filters={filters}
                  locked={!discover}
                  panel={panel}
                  plugins={groups.plugins.catalog}
                  query={answer?.title ?? query}
                  scope={scope}
                  setPanel={setPanel}
                  skills={groups.skills.catalog}
                  sources={sources}
                />
                {pluginsReachable && tab !== 'skills' && <PluginActions market profile={profile} />}
              </MarketControls>
              {answer && (
                <div className="market-results-head mb-5 flex items-center justify-between gap-3 ps-5">
                  <h2 className="truncate text-xl font-semibold">{c.market.home.resultsFor(answer.title)}</h2>
                  <Button
                    onClick={() => {
                      clear()
                      changeQuery('')
                    }}
                    size="sm"
                    variant="secondary"
                  >
                    {c.clearSearch}
                  </Button>
                </div>
              )}
              <div className={answer ? 'market-grid market-matches grid [reading-flow:grid-rows]' : 'contents'}>
                {plugins}
                {skills}
                {answer && <ResourceCards items={resources} />}
              </div>
              <div ref={setBelowSkills} />
              {empty && !fallback && <MarketNoResults pending={Boolean(search.pending)} query={query} />}
              <MarketFooter />
            </div>
          ) : (
            <ListChoicesContext.Provider value={list}>{children}</ListChoicesContext.Provider>
          )}
        </div>
      </MarketOverviewContext.Provider>
    </MarketControlsSlot.Provider>
  )
}
