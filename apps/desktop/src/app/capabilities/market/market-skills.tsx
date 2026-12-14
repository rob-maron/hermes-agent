import './market.css'

import { useEffect, useMemo, useState } from 'react'

import { PageBreadcrumb } from '@/app/redesign/page-breadcrumb'
import { PageHeader } from '@/app/redesign/page-header'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'

import { PageToolsBar } from '../../page-search-shell'
import { CatalogAlert } from '../catalog/catalog-alert'
import { type CatalogChrome, CatalogChromeContext } from '../catalog/catalog-chrome'
import { MARKET_TITLE } from '../catalog/catalog-drilldown'
import type { SkillCatalogFrame } from '../catalog/skill-catalog'
import { MarketSkillsSwitch, useMarketSkillsView } from '../catalog/skills-view'
import { useTeamAgents } from '../team/team-agents'
import { useTeamBrowse } from '../team/team-browse'
import { TeamSkillsContext, type TeamSkillsView } from '../team/team-context'
import { TeamDirectory, TeamGridSkeleton, TeamShareButton } from '../team/team-directory'
import { TeamSkillSheet } from '../team/team-sheet'
import {
  byMost,
  teamMeasure,
  type TeamSkill,
  teamSkills,
  teamSource,
  type TeamSource,
  topSkills
} from '../team/team-skill'
import { yourSkills } from '../yours/your-skill'
import { useYoursBrowse } from '../yours/yours-browse'
import { YoursDirectory } from '../yours/yours-directory'

import { MarketCommunity } from './market-community'
import type { SkillsMarket } from './market-navigation'
import { useMarketGroup } from './market-overview'
import { MarketGroupHeading, MarketInfo, MarketLink, MarketSectionHeading, OrganizationChip } from './market-section'
import { MarketSpotlight, SPOTLIGHT_SHOWN } from './market-spotlight'

type Providers = SkillCatalogFrame['providers']

/** The directory filters the team's skills on the page, and the market counts them: both need
 *  every page a source serves, so the next one is fetched as soon as the last arrives. */
function useEveryPage(providers: Providers) {
  const { fetchNextPage, hasNextPage, isFetchingNextPage } = providers

  useEffect(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage()
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage])

  return providers.isSuccess && !hasNextPage
}

/** The three skills the overview spotlights: the most used where the source shows use, else the
 *  most installed, or (a source that sends no counts) the first the directory would list. A search
 *  keeps only its matches. */
function spotlightSkills(skills: TeamSkill[], query: string): TeamSkill[] {
  const measure = teamMeasure(skills)
  const ranked = topSkills(skills, measure)
  const pool = ranked.length ? ranked : skills.filter(skill => skill.status === 'active').sort(byMost(measure))
  const needle = query.trim().toLowerCase()

  return pool.filter(skill => !needle || skill.search.includes(needle)).slice(0, SPOTLIGHT_SHOWN)
}

interface SkillsViewProps {
  market: SkillsMarket
  parts: SkillCatalogFrame
  skills: TeamSkill[]
  source: TeamSource
  /** Every page of the team's skills has loaded. */
  complete: boolean
}

/** The overview's Skills group: the team's spotlight (absent with no team source), then the first
 *  community skills, which the public catalog's own browser lists through its preview. */
function SkillsOverview({ complete, market, parts, skills, source }: SkillsViewProps) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const [community, setCommunity] = useState(true)
  const { showSkills } = market.navigation
  const { isInstalled } = parts
  const searching = market.query.trim().length > 0
  const pending = source.offered && parts.providers.isPending
  const spotlight = source.offered ? spotlightSkills(skills, market.query) : []
  const shown = community || pending || spotlight.length > 0
  const divided = useMarketGroup('skills', shown)
  const count = complete ? skills.filter(skill => skill.status === 'active').length : null

  const chrome = useMemo<CatalogChrome>(
    () => ({
      preview: preview => (
        <MarketCommunity
          isInstalled={isInstalled}
          onShowAll={() => showSkills('discover')}
          onShown={setCommunity}
          parts={preview}
          searching={searching}
        />
      )
    }),
    [isInstalled, searching, showSkills]
  )

  return (
    <section className="market-group" data-divided={divided || undefined} data-market-group="skills" hidden={!shown}>
      <MarketGroupHeading info={copy.market.skillsInfo} title={copy.market.skills} />
      {(pending || spotlight.length > 0) && (
        <section className="market-section" data-market-section="team">
          <MarketSectionHeading
            action={
              <MarketLink onClick={() => showSkills('sources')}>
                {copy.market.viewAllTeam(source.organization, count)}
              </MarketLink>
            }
            title={copy.directory.title}
          >
            <OrganizationChip name={source.organization} />
            <MarketInfo about={copy.market.teamInfo} section={copy.directory.title} />
          </MarketSectionHeading>
          {pending ? (
            <Skeleton className="market-skeleton-spotlight" />
          ) : (
            <MarketSpotlight organization={source.organization} skills={spotlight} />
          )}
        </section>
      )}
      <CatalogChromeContext.Provider value={chrome}>{parts.browser}</CatalogChromeContext.Provider>
    </section>
  )
}

/** A team source that is offered but not ready says why (signed out, not reachable), with a retry. */
function SourceNotices({ parts }: { parts: SkillCatalogFrame }) {
  const { t } = useI18n()

  return (
    <>
      {parts.sources
        .filter(source => source.state !== 'ready')
        .map(source => (
          <CatalogAlert
            key={source.id}
            onRetry={parts.refreshSources}
            retryLabel={t.catalog.retry}
            title={source.label}
          >
            {source.message ||
              (source.state === 'sign_in_required' ? t.catalog.provider.signIn : t.catalog.provider.unavailable)}
          </CatalogAlert>
        ))}
    </>
  )
}

/** The Skills directory: "Hermes Market › Skills" over a switch between the agent's own skills, the
 *  team's (while a team source is offered) and the public catalog (Community). It opens on the
 *  team's skills, or on the agent's own where there is no team. A category of the team's skills,
 *  or of the agent's own, is a step of the trail; a category page of the catalog owns the page
 *  head while it is open. */
function SkillsDirectory({ drilldown, market, parts, skills, source }: SkillsViewProps & { drilldown: boolean }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const d = copy.directory
  // Until the sources answer, no team source may only mean "not yet".
  const [view, setView] = useMarketSkillsView(parts.sourcesPending && !source.offered ? null : source.offered)
  const browse = useTeamBrowse()
  const yoursBrowse = useYoursBrowse()
  const team = view === 'sources'
  const own = view === 'yours'
  const mine = yourSkills(parts.owned, parts.shareable, parts.teamEntries)
  const [sharing] = source.sharing

  const heads = {
    discover: { description: copy.market.communityInfo, title: copy.market.community },
    sources: { description: d.subtitle(source.organization), title: d.title },
    yours: { description: d.yoursSubtitle, title: d.views.yours }
  }

  const head = view ? heads[view] : { description: undefined, title: d.skillsCrumb }

  return (
    <>
      {!(drilldown && view === 'discover') && (
        <PageHeader
          actions={
            team && sharing ? (
              <TeamShareButton
                onShare={skill => void parts.controller.share(sharing.id, skill.name)}
                skills={parts.shareable}
              />
            ) : own ? (
              market.owner
            ) : undefined
          }
          breadcrumb={
            <div className="skills-directory-trail">
              <PageBreadcrumb
                items={[
                  { label: MARKET_TITLE, onClick: () => market.navigation.show('all') },
                  { label: d.skillsCrumb }
                ]}
                label={MARKET_TITLE}
              />
              {team && <OrganizationChip name={source.organization} />}
              {view && (
                <span className="skills-directory-switch">
                  <MarketSkillsSwitch onChange={setView} team={source.offered} value={view} />
                </span>
              )}
            </div>
          }
          className="skills-directory-header"
          description={head.description}
          title={head.title}
        />
      )}
      <div className="skills-directory-notices">
        <SourceNotices parts={parts} />
      </div>
      {view === null && (
        <div className="team-directory">
          <TeamGridSkeleton />
        </div>
      )}
      {view === 'sources' && (
        <TeamDirectory browse={browse} providers={parts.providers} skills={skills} source={source} />
      )}
      {own &&
        parts.yours(list => (
          <YoursDirectory
            browse={yoursBrowse}
            controls={{
              busy: Boolean(parts.controller.state),
              share: skill => sharing && void parts.controller.share(sharing.id, skill.entry.name),
              shareTo: sharing?.label ?? null,
              toggle: skill => skill.info && parts.toggle(skill.info),
              update: skill => void parts.controller.begin(skill.entry, 'update')
            }}
            list={list}
            skills={mine}
          />
        ))}
      {view === 'discover' && (
        <PageToolsBar action={market.scope} hidden={drilldown} key="discover" title={head.title}>
          {parts.browser}
        </PageToolsBar>
      )}
    </>
  )
}

/** The Skills tab inside Hermes Market: the overview's Skills sections, or the Skills directory.
 *  Either way one sheet shows a team skill, and its cards share one set of actions. */
export function MarketSkills({
  drilldown,
  market,
  parts
}: {
  drilldown: boolean
  market: SkillsMarket
  parts: SkillCatalogFrame
}) {
  const source = teamSource(parts.sources)
  const skills = teamSkills(parts.teamEntries)
  const agents = useTeamAgents(parts.profile)
  const complete = useEveryPage(parts.providers)
  // The sheet keeps the skill it was opened on while the list reloads or stops listing it (the
  // source then answers "not found" for its detail, and the sheet says so).
  const [opened, setOpened] = useState<TeamSkill | null>(null)
  const { controller } = parts
  const several = agents.length > 1

  const view: TeamSkillsView = {
    act: skill => {
      if (several) {
        setOpened(skill)
      } else if (skill.install === 'update') {
        void controller.begin(skill.entry, 'update')
      } else {
        void controller.install(skill.entry)
      }
    },
    busy: controller.state?.busy ? controller.state.identifier : null,
    open: setOpened,
    source
  }

  const shared = { complete, market, parts, skills, source }

  return (
    <TeamSkillsContext.Provider value={view}>
      {market.mode === 'overview' ? (
        <SkillsOverview {...shared} />
      ) : (
        <SkillsDirectory {...shared} drilldown={drilldown} />
      )}
      <TeamSkillSheet
        agents={agents}
        onClose={() => setOpened(null)}
        parts={parts}
        skill={opened && (skills.find(skill => skill.id === opened.id) ?? opened)}
        source={source}
      />
    </TeamSkillsContext.Provider>
  )
}
