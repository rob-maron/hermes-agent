import { useQuery } from '@tanstack/react-query'
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'

import { capabilityScoped } from '@/api/client'
import { Button } from '@/components/ui/button'
import { Loader } from '@/components/ui/loader'
import { getOfficialSkills, type ProfileScope, profileScopeKey } from '@/hermes'
import { useI18n } from '@/i18n'
import { memoArgs } from '@/lib/memo-args'
import { installHubSkill, notifyHubActionFailed } from '@/store/hub-actions'
import { notify } from '@/store/notifications'
import { usePortalShell } from '@/store/shell-variant'
import type { SkillHubSourcesResponse, SkillInfo } from '@/types/hermes'
import type { CatalogSource } from '@/types/skill-catalog'

import { isEditableProvenance } from '../skills/skill-provenance'
import { skillSearchTerms } from '../skills/skills-data'

import { CatalogAddButton } from './catalog-add-button'
import { CatalogAlert } from './catalog-alert'
import { CatalogBrowser, type CatalogOwnList } from './catalog-browser'
import type { CatalogEntry } from './catalog-data'
import type { SourceMore } from './catalog-discovery'
import { useProviderAction } from './provider-action'
import { useProviderCatalog, useProviderUpdates } from './provider-catalog'
import { ProviderActions, ProviderDetail, ProviderNotices } from './provider-detail'
import { ProviderReviewDialog } from './provider-review-dialog'
import { buildSkillCatalog, withSourceEntries } from './skill-catalog-data'
import { type SkillsView, SkillsViewSwitch } from './skills-view'
import { bootstrapKey, sourceLifecycle } from './source-lifecycle'

interface SkillCatalogProps {
  skills: SkillInfo[]
  agentLayout?: boolean
  /** List the agent's own skills only (no library rows, no library fetch); see CatalogBrowser. */
  installedOnly?: boolean
  /** The agent list sits in the Capabilities page frame; see CatalogBrowser. */
  pageFrame?: boolean
  /** The agent installs land on, named when the page could pick another. */
  installTarget?: string
  profile: ProfileScope
  query?: string
  onQueryChange?: (value: string) => void
  drilldownActive?: boolean
  onDrilldownChange?: (active: boolean) => void
  actions?: ReactNode
  installedPending?: boolean
  notice?: ReactNode
  renderDetailPane?: (skill: SkillInfo) => ReactNode
  onDetailEscape?: () => boolean
  onDetailExit?: () => void
  renderInstalledDetail: (skill: SkillInfo, inDialog?: boolean) => ReactNode
  renderInstalledAction?: (skill: SkillInfo, surface?: 'detail' | 'item') => ReactNode | false
  /** The on/off control for a skill a plugin source manages, which takes no generic row action: it
   *  changes this profile's config, never the skill's files. */
  renderToggle?: (skill: SkillInfo) => ReactNode
  /** The redesigned page's view, with its switch; absent where the page has one layout. */
  view?: SkillsView
  onViewChange?: (next: SkillsView) => void
  /** Hermes Market (redesign) frames the catalog itself: its overview and its Skills directory draw
   *  the team's skills on their own and the public catalog through `browser`. */
  frame?: (parts: SkillCatalogFrame) => ReactNode
  /** A framed catalog also hands its frame the agent's own list (`SkillCatalogFrame.yours`), which
   *  carries the controls an agent's list has: these stand in for the catalog's there. */
  ownList?: Pick<SkillCatalogProps, 'actions' | 'renderInstalledAction' | 'renderToggle'>
}

/** One of the agent's own skills: its catalog entry, and the installed skill behind it. */
export interface OwnedSkill {
  entry: CatalogEntry
  skill?: SkillInfo
}

/** What a page that frames the catalog is handed. */
export interface SkillCatalogFrame {
  /** The public catalog's browser, wired as this catalog wires it, without the sources' rows. */
  browser: ReactNode
  /** The agent's own skills (what it has from the sources included), drawn by the page: the
   *  catalog's browser keeps their details dialog and hands `render` the rest. */
  yours: (render: (list: CatalogOwnList) => ReactNode) => ReactNode
  /** Those skills: each installed entry with the skill it stands for, once the list has it. */
  owned: OwnedSkill[]
  /** A skill's on/off switch, as the agent's own list carries it. */
  toggle: (skill: SkillInfo) => ReactNode
  /** The offered plugin-served sources. */
  sources: CatalogSource[]
  /** No bootstrap has answered yet, so `sources` is not known to be empty. */
  sourcesPending: boolean
  /** Every row the sources serve, joined with what this agent has installed from them. Not live
   *  rows are included where the source and the viewer's role allow. */
  teamEntries: CatalogEntry[]
  /** Each source's paging, and the fetch for the next page. */
  providers: ReturnType<typeof useProviderCatalog>
  /** Ask the sources again whether they are ready (a retry for one that is not). */
  refreshSources: () => void
  /** This agent already has the public catalog's entry. */
  isInstalled: (entry: CatalogEntry) => boolean
  /** Review-backed install, update, uninstall and share for this agent. */
  controller: ReturnType<typeof useProviderAction>
  /** The agent's own skills a source would take as a share. */
  shareable: SkillInfo[]
  profile: ProfileScope
  installTarget?: string
}

/** The profile's installed skills as catalog rows, with the lookups the browser matches the public
 *  feed against. Memoized across visits on the query results' identities: the browser's own
 *  ~100k-row merge is keyed on what this returns, so a fresh object per mount would redo it all. */
const installedSkillCatalog = memoArgs(function installedSkillCatalog(
  ...args: Parameters<typeof buildSkillCatalog>
) {
  const catalog = buildSkillCatalog(...args)

  // Skills install by name, so a same-named entry can never be added beside the installed one.
  const isInstalled = (entry: CatalogEntry) => isCatalogSkillInstalled(entry, catalog)

  // The name guarantee above only holds for first-party namespaces, where a
  // shared name is the same skill. Community feeds carry distinct skills that
  // reuse popular names, so a community row whose name is taken by an installed
  // skill is neither that skill nor installable beside it — hide it instead of
  // showing it as installed. Rows already merged into an installed one (their
  // id is the installed row's) stay visible.
  const isSuperseded = (entry: CatalogEntry) =>
    !entry.provider && entry.source !== 'official' && !entry.id.startsWith('installed:') && catalog.skillsByName.has(entry.name)

  return { ...catalog, isInstalled, isSuperseded }
})

function isCatalogSkillInstalled(entry: CatalogEntry, catalog: ReturnType<typeof buildSkillCatalog>) {
  if (entry.provider) {
    return catalog.skillsById.has(entry.id) || entry.provider.managed_state === 'installed'
  }

  if (catalog.skillsById.has(entry.id) || catalog.skillsByName.has(entry.name)) {
    return true
  }

  const matched = catalog.matchInstalled(entry)

  if (matched && catalog.skillsById.has(matched.id)) {
    return true
  }

  const optional = catalog.officialFor(entry)

  return catalog.installedIdentifiers.has(optional?.identifier ?? entry.installIdentifier ?? entry.identifier)
}

// publish() filters its descriptor array on every read; the descriptor objects still belong to
// the cached bootstrap body. Key by those objects so unchanged sources do not bust the feed memo.
const stableProviderSources = memoArgs((...sources: CatalogSource[]) => sources)

const providerSourceLabels = memoArgs((sources: CatalogSource[]) =>
  sources.length ? Object.fromEntries(sources.map(source => [source.id, source.label])) : undefined
)

/** The offered sources as one view: their ids (a stable list, for the browser's source filter) and
 *  the switch label, which is the source's own name. */
const sourcesView = memoArgs((sources: CatalogSource[]) => ({
  ids: sources.map(source => source.id),
  label: sources.length ? sources.map(source => source.label).join(' · ') : null
}))

/** Sources that take the profile's own skills right now. */
const sharingSources = memoArgs((sources: CatalogSource[]) =>
  sources.filter(source => source.state === 'ready' && source.shares === true)
)

/** A team skill's controls. Install is one click: the Marketplace's + on a card, "Install" in the
 *  detail. Update and removal stay reviewed; a managed skill's on/off switch sits beside them. */
function ProviderEntryActions({ entry, surface, controller, target, toggle }: { entry: CatalogEntry; surface?: 'detail' | 'item'; controller: ReturnType<typeof useProviderAction>; target?: string; toggle: ReactNode }) {
  const { t } = useI18n()
  const offered = entry.management?.actions ?? entry.provider!.actions
  const reviewed = offered.filter(action => action !== 'install')
  const busy = Boolean(controller.state)

  return (
    <span className="inline-flex items-center gap-2">
      {offered.includes('install') && (
        <CatalogAddButton
          disabled={busy}
          installed={false}
          installing={controller.state?.identifier === entry.identifier && controller.state.busy}
          label={`${t.catalog.install} ${entry.name}`}
          labeled={surface === 'detail'}
          name={entry.name}
          onInstall={() => void controller.install(entry)}
          prominent={surface === 'detail'}
          target={target}
        />
      )}
      {reviewed.length > 0 && (
        <ProviderActions actions={reviewed} disabled={busy} entry={entry} onAction={(item, action) => void controller.begin(item, action)} />
      )}
      {toggle}
    </span>
  )
}

const NO_SKILLS: SkillInfo[] = []

const supplementalEntries = memoArgs((catalog: ReturnType<typeof installedSkillCatalog>, ...entries: CatalogEntry[]) =>
  withSourceEntries(catalog, entries)
)

type InstalledCatalog = ReturnType<typeof installedSkillCatalog>

/** What the browser lists. A framed catalog (Hermes Market) shows the sources' rows on its own
 *  page, so its browser is the public catalog alone: no source rows, shelves or filter. */
const browserFeed = memoArgs(
  (framed: boolean, catalog: InstalledCatalog, entries: CatalogEntry[], sources: CatalogSource[], more?: SourceMore) =>
    framed
      ? {
          entries: catalog.entries.filter(entry => !entry.provider),
          isSuperseded: (entry: CatalogEntry) => Boolean(entry.provider) || catalog.isSuperseded(entry),
          sourceMore: undefined,
          sources: undefined
        }
      : { entries, isSuperseded: catalog.isSuperseded, sourceMore: more, sources: providerSourceLabels(sources) }
)

const teamRows = memoArgs((entries: CatalogEntry[]) => entries.filter(entry => entry.provider))

const ownedSkills = memoArgs((entries: CatalogEntry[], catalog: InstalledCatalog): OwnedSkill[] =>
  entries.filter(catalog.isInstalled).map(entry => ({ entry, skill: catalog.skillsById.get(entry.id) }))
)

const NO_TOGGLE = () => null

const shareableSkills = memoArgs((skills: SkillInfo[]) => skills.filter(skill => isEditableProvenance(skill.provenance)))

/** A framed catalog loads every row its sources serve (the page filters them itself). */
const sourceQuery = (framed: boolean, query?: string) => (framed ? '' : (query ?? ''))

interface SkillCatalogNoticesProps extends HubIdentityLoadingProps {
  hubError: Error | null
  officialError: Error | null
  onRefreshHub: () => void
  onRefreshOfficial: () => void
}

/** A failed bootstrap read (with its retry), and classic's loading cue while the hub fills in. */
function SkillCatalogNotices({ hubError, officialError, onRefreshHub, onRefreshOfficial, ...loading }: SkillCatalogNoticesProps) {
  const { t } = useI18n()

  return (
    <>
      {(officialError || hubError) && (
        <CatalogAlert
          onRetry={() => {
            if (officialError) {
              onRefreshOfficial()
            }

            if (hubError) {
              onRefreshHub()
            }
          }}
          retryLabel={t.skills.refresh}
          title={t.skills.skillsLoadFailed}
        >
          {(hubError ?? officialError)?.message}
        </CatalogAlert>
      )}
      <HubIdentityLoading {...loading} />
    </>
  )
}

interface HubIdentityLoadingProps extends Pick<SkillCatalogProps, 'installedPending' | 'notice'> {
  hasHubSkills: boolean
  hubPending: boolean
}

/** The redesign holds its frame still while the hub fills in; classic keeps its loading cue. */
function HubIdentityLoading({ hasHubSkills, hubPending, installedPending, notice }: HubIdentityLoadingProps) {
  const { t } = useI18n()
  const redesign = usePortalShell()

  return !redesign && hasHubSkills && hubPending && !installedPending && !notice ? (
    <Loader
      className="mx-auto my-2 size-6 text-(--ui-text-tertiary)"
      label={t.skills.loading}
      type="rose-curve"
    />
  ) : null
}

/** Public discovery and the profile's local skills share one browser. Management
 * stays in SkillsTab; catalog install actions have exactly one owner here. */
export function SkillCatalog(props: SkillCatalogProps) {
  return <ScopedSkillCatalog key={profileScopeKey(props.profile)} {...props} />
}

function ScopedSkillCatalog({
  skills,
  agentLayout,
  installedOnly,
  installTarget,
  pageFrame,
  profile,
  query,
  onQueryChange,
  drilldownActive,
  onDrilldownChange,
  actions,
  installedPending,
  notice,
  renderDetailPane,
  onDetailEscape,
  onDetailExit,
  renderInstalledDetail,
  renderInstalledAction,
  renderToggle,
  view,
  onViewChange,
  frame,
  ownList: ownTools
}: SkillCatalogProps) {
  const { t } = useI18n()
  const h = t.skills.hub
  const framed = Boolean(frame)

  // "Try …" nudges from the user's own skills: search reads categories, not just names.
  const searchHints = useMemo(
    () => (skills.length ? skillSearchTerms(skills).map(term => t.common.tryHint(term)) : undefined),
    [skills, t]
  )

  const mounted = useRef(true)
  const pending = useRef(new Set<string>())
  const [installing, setInstalling] = useState<ReadonlySet<string>>(new Set())

  // eslint-disable-next-line hermes-desktop/no-atom-mirrored-ref -- lifecycle guard drops stale async completions; it does not mirror an atom
  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false
    }
  }, [])

  // Descriptor authority is keyed by scope and outlives this component, like the bodies it orders.
  const scope = profileScopeKey(profile)
  const lifecycle = sourceLifecycle(scope)

  const {
    data: officialData,
    dataUpdatedAt: officialUpdatedAt,
    isPending: officialPending,
    error: officialError,
    refetch: refreshOfficial
  } = useQuery({
    queryKey: bootstrapKey('official', scope),
    queryFn: () => lifecycle.issue('official', () => getOfficialSkills(profile)),
    staleTime: 60_000,
    retry: false
  })

  const hasHubSkills = skills.some(skill => skill.provenance === 'hub')
  const hasManagedSkills = skills.some(skill => skill.provenance === 'provider')

  const {
    data: hubData,
    dataUpdatedAt: hubUpdatedAt,
    isPending: hubPending,
    error: hubError,
    refetch: refreshHub
  } = useQuery({
    queryKey: bootstrapKey('hub', scope),
    // SkillInfo has provenance, not a source identifier. Read the installed
    // lock map rather than guessing identity from a community skill's name.
    // The older getSkillHubSources helper cannot carry a connection pin.
    queryFn: () =>
      lifecycle.issue('hub', () =>
        window.hermesDesktop.api<SkillHubSourcesResponse>({
          ...capabilityScoped(profile),
          path: '/api/skills/hub/sources',
          timeoutMs: 45_000
        })
      ),
    enabled: hasHubSkills,
    staleTime: 60_000,
    retry: false
  })

  const published = lifecycle.publish(
    { data: officialData, dataUpdatedAt: officialUpdatedAt, enabled: true },
    { data: hubData, dataUpdatedAt: hubUpdatedAt, enabled: hasHubSkills }
  )

  const providerSources = stableProviderSources(...published.sources)
  const bootstrapPending = officialPending || (hasHubSkills && hubPending)
  const check = useProviderUpdates(profile, { hasHubSkills, hasManagedSkills, bootstrapPending }, providerSources)
  const updatesData = check.data

  // A source retry goes back to the bootstrap that published its descriptor.
  const refreshSources = published.origin === 'hub' ? refreshHub : refreshOfficial
  const providers = useProviderCatalog(providerSources, profile, sourceQuery(framed, query), framed)
  const providerAction = useProviderAction(profile)
  const { reviewing } = providerAction
  const catalog = installedSkillCatalog(skills, hubData, officialData, updatesData, providerSources)

  const installIdentifier = (entry: CatalogEntry) => catalog.officialFor(entry)?.identifier ?? entry.installIdentifier

  const identityPending = hasHubSkills && (hubPending || Boolean(hubError))

  const install = (entry: CatalogEntry) => {
    const identifier = installIdentifier(entry)

    if (
      installedPending ||
      identityPending ||
      !identifier ||
      catalog.isInstalled(entry) ||
      pending.current.has(identifier)
    ) {
      return
    }

    pending.current.add(identifier)
    setInstalling(new Set(pending.current))
    notify({ kind: 'success', title: h.installStarted(entry.name), message: h.actionLog })
    void installHubSkill(identifier, profile)
      .catch(err => {
        if (mounted.current) {
          notifyHubActionFailed(err, h.actionFailed, entry.name, profile)
        }
      })
      .finally(() => {
        pending.current.delete(identifier)

        if (mounted.current) {
          setInstalling(new Set(pending.current))
        }
      })
  }

  const offered = sourcesView(providerSources)
  // Sharing lives in the library; an agent's settings list only what that agent may use.
  const sharing = agentLayout && !pageFrame ? [] : sharingSources(providerSources)
  // A sources view whose sources were all retired falls back to the catalog.
  const shownView = view === 'sources' && !offered.label ? 'discover' : view
  const entries = supplementalEntries(catalog, ...providers.entries)
  const sourceNotices = (
    <ProviderNotices catalog={providers} check={check} onRefresh={() => void refreshSources()} sources={providerSources} />
  )
  // A one-click install draws no dialog unless its review needs a decision.
  const review = reviewing && (
    <ProviderReviewDialog controller={providerAction} key={`${providerAction.state!.identifier}:${providerAction.state!.action}`} profile={profile} target={installTarget} />
  )

  // The catalog's browser. `ownList` makes it a framed catalog's second one: the agent's own list,
  // which lists what it has from the sources too and is drawn by the page, with its own controls.
  const renderBrowser = (ownList?: (list: CatalogOwnList) => ReactNode) => {
    const own = Boolean(ownList)
    const feed = browserFeed(framed && !own, catalog, entries, providerSources, providers.sourceMore)
    const ownAction = own ? ownTools?.renderInstalledAction : renderInstalledAction
    const toggleOf = own ? ownTools?.renderToggle : renderToggle

    return (
    <CatalogBrowser
      actions={own ? ownTools?.actions : actions}
      agentLayout={own || agentLayout}
      detailSuppressed={reviewing}
      drilldownActive={drilldownActive}
      installedEntries={feed.entries}
      installedOnly={own || installedOnly}
      installedPending={installedPending || identityPending}
      isInstalled={catalog.isInstalled}
      isInstalling={entry => installing.has(installIdentifier(entry) ?? '')}
      isSuperseded={feed.isSuperseded}
      kind="skills"
      matchInstalled={catalog.matchInstalled}
      notice={
        <>
          {notice}
          {!framed && sourceNotices}
          <SkillCatalogNotices
            hasHubSkills={hasHubSkills}
            hubError={hubError}
            hubPending={hubPending}
            installedPending={installedPending}
            notice={notice}
            officialError={officialError}
            onRefreshHub={() => void refreshHub()}
            onRefreshOfficial={() => void refreshOfficial()}
          />
        </>
      }
      onDetailEscape={onDetailEscape}
      onDetailExit={onDetailExit}
      onDrilldownChange={onDrilldownChange}
      onInstall={install}
      onlySources={shownView === 'sources' ? offered.ids : undefined}
      onQueryChange={own ? undefined : onQueryChange}
      ownList={ownList}
      pageFrame={own || pageFrame}
      // The page that draws the agent's own list searches it itself.
      query={own ? '' : query}
      renderDetailPane={entry => {
        const skill = catalog.skillsById.get(entry.id)

        return skill && renderDetailPane ? renderDetailPane(skill) : null
      }}
      renderInstalledAction={(entry, surface) => {
        const skill = catalog.skillsById.get(entry.id)
        const toggle = skill?.provider ? toggleOf?.(skill) : null

        if (entry.provider) {
          return <ProviderEntryActions controller={providerAction} entry={entry} surface={surface} target={installTarget} toggle={toggle} />
        }

        if (!skill) { return null }

        // A managed skill whose source is not registered yet (or any more) still switches on and off.
        if (skill.provider) { return toggle || null }

        const action = ownAction ? ownAction(skill, surface) : null

        // The agent's own skills (the editable ones: not built in, not from a catalog) can be offered to a source that takes shares.
        if (!sharing.length || !isEditableProvenance(skill.provenance)) { return action }

        return (
          <span className="inline-flex items-center gap-2">
            {sharing.map(source => (
              <Button
                disabled={!!providerAction.state}
                key={source.id}
                onClick={() => void providerAction.share(source.id, skill.name)}
                size="xs"
                variant="outline"
              >
                {t.catalog.provider.shareTo(source.label)}
              </Button>
            ))}
            {action}
          </span>
        )
      }}
      renderInstalledDetail={(entry, inDialog) => {
        if (entry.provider) { return <ProviderDetail entry={entry} key={entry.id} profile={profile} /> }
        const skill = catalog.skillsById.get(entry.id)

        if (skill?.provider) {
          return <p role="status">{bootstrapPending ? t.skills.loading : t.catalog.provider.unavailable}</p>
        }

        return skill ? renderInstalledDetail(skill, inDialog) : null
      }}
      searchHints={searchHints}
      sourceMore={feed.sourceMore}
      sources={feed.sources}
    />
    )
  }

  const browser = renderBrowser()

  if (frame) {
    return (
      <>
        {review}
        {frame({
          browser,
          controller: providerAction,
          installTarget,
          isInstalled: catalog.isInstalled,
          profile,
          providers,
          refreshSources: () => void refreshSources(),
          shareable: sharing.length ? shareableSkills(skills) : NO_SKILLS,
          sources: providerSources,
          sourcesPending: officialPending && providerSources.length === 0,
          owned: ownedSkills(entries, catalog),
          teamEntries: teamRows(entries),
          toggle: ownTools?.renderToggle ?? NO_TOGGLE,
          yours: renderBrowser
        })}
      </>
    )
  }

  return (
    <>
    {view && onViewChange && (
      <div className="capabilities-subnav">
        <SkillsViewSwitch onChange={onViewChange} sourcesLabel={offered.label} value={shownView ?? 'yours'} />
      </div>
    )}
    {review}
    {browser}
    </>
  )
}
