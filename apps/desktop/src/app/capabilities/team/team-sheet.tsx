import './team.css'

import { useQuery } from '@tanstack/react-query'
import { type RefObject, useEffect, useRef, useState } from 'react'

import { profileScopeKey } from '@/api/client'
import { previewProvider } from '@/api/skill-catalog'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { AvatarChip } from '@/components/ui/avatar-chip'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  useSheetExitPayload
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { ChevronDown } from '@/lib/icons'
import { queryClient } from '@/lib/query-client'
import { useToastFloor } from '@/lib/toast-floor'
import type { CatalogManageAction } from '@/types/skill-catalog'

import { CatalogRecommendedBadge } from '../catalog/catalog-metadata'
import { PROVIDER_CATALOG_KEY, PROVIDER_PREVIEW_KEY } from '../catalog/provider-catalog'
import type { SkillCatalogFrame } from '../catalog/skill-catalog'

import type { TeamAgent } from './team-agents'
import { teamCategoryLabel } from './team-categories'
import { TeamManageStep } from './team-manage-step'
import { TeamSheetAuthor, TeamStatusPill, teamUsage } from './team-pieces'
import { type AgentAccess, TeamSheetAgents, useAgentAccess } from './team-sheet-agents'
import {
  TeamSheetAbout,
  TeamSheetActivity,
  TeamSheetAdvanced,
  TeamSheetChecks,
  TeamSheetVersions
} from './team-sheet-sections'
import type { TeamSkill, TeamSource } from './team-skill'

export interface TeamSkillSheetProps {
  agents: TeamAgent[]
  onClose: () => void
  parts: SkillCatalogFrame
  /** The skill to show; null closes the sheet. */
  skill: TeamSkill | null
  source: TeamSource
}

type Copy = TeamSkillsTranslations

/** The steps a Manage menu offers, in the design's order: what gives the skill back first, then
 *  what takes it away. The menu lists exactly the ones the source offers this viewer. */
const MANAGE_ORDER: readonly CatalogManageAction[] = ['restore', 'publish', 'unpublish', 'takedown']
const REMOVES: readonly CatalogManageAction[] = ['unpublish', 'takedown']

/** A skill's tile: the first letters of its first two words. */
const initials = (name: string) =>
  name
    .split(/[\s/_-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('')

const has = (skill: TeamSkill) => skill.install === 'installed' || skill.install === 'update'

/** The pill beside the name: whether the skill is live, and where this agent stands with it. */
function sheetStatus(skill: TeamSkill, copy: Copy['card'], installed: string) {
  if (skill.status === 'taken_down') {
    return { label: copy.status.takenDown, variant: 'destructive' as const }
  }

  if (skill.status === 'unpublished') {
    return { label: copy.status.unpublished, variant: 'muted' as const }
  }

  if (has(skill)) {
    return {
      label: skill.installedVersion ? copy.installedVersion(skill.installedVersion) : installed,
      variant: 'success' as const
    }
  }

  return skill.install === 'local'
    ? { label: copy.status.localCopy, variant: 'muted' as const }
    : { label: copy.status.published, variant: 'success' as const }
}

function TeamSheetHeader({ skill }: { skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const facts = [
    skill.category && teamCategoryLabel(skill.category, copy.categories.areas),
    skill.version && copy.card.version(skill.version),
    teamUsage(skill, copy.usage)
  ].filter(Boolean)

  return (
    <SheetHeader className="team-sheet-header">
      <AvatarChip className="team-sheet-tile" name={skill.name}>
        {initials(skill.name)}
      </AvatarChip>
      <div className="team-sheet-heading">
        <div className="team-sheet-title-row">
          <SheetTitle>{skill.name}</SheetTitle>
          <TeamStatusPill {...sheetStatus(skill, copy.card, t.catalog.installed)} />
          <CatalogRecommendedBadge entry={skill.entry} />
        </div>
        <SheetDescription className="team-sheet-byline">
          <TeamSheetAuthor lead={copy.sheet.sharedBy} skill={skill} />
          {facts.map(fact => (
            <span key={fact}>{fact}</span>
          ))}
        </SheetDescription>
      </div>
    </SheetHeader>
  )
}

/** Why the skill cannot be installed: it is not live. Says who made it so, and the reason when the
 *  source gives this viewer one (its author and admins). */
function TeamSheetBanner({ skill }: { skill: TeamSkill }) {
  const { t } = useI18n()
  const copy = t.catalog.team.sheet

  if (skill.status === 'active') {
    return null
  }

  const by =
    skill.status === 'taken_down'
      ? copy.hiddenBy.takenDown
      : skill.statusBy === 'admin'
        ? copy.hiddenBy.admin
        : skill.mine
          ? copy.hiddenBy.you
          : copy.hiddenBy.author

  return (
    <Alert variant="destructive">
      <Codicon name="warning" />
      <AlertTitle>{copy.hidden}</AlertTitle>
      <AlertDescription>
        {[by, skill.statusReason && copy.reason(skill.statusReason)].filter(Boolean).join(' ')}
      </AlertDescription>
    </Alert>
  )
}

function ManageMenu({
  onPick,
  skill,
  trigger
}: {
  onPick: (action: CatalogManageAction) => void
  skill: TeamSkill
  trigger: RefObject<HTMLButtonElement | null>
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.manage
  const offered = MANAGE_ORDER.filter(action => skill.manage.includes(action))

  if (offered.length === 0) {
    return null
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button ref={trigger} variant="outline">
          {copy.menu}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top">
        {offered.map(action => (
          <DropdownMenuItem
            key={action}
            onSelect={() => onPick(action)}
            variant={REMOVES.includes(action) ? 'destructive' : 'default'}
          >
            {copy.steps[action].title}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

interface FooterProps {
  access: AgentAccess
  controller: SkillCatalogFrame['controller']
  /** The Manage menu's button: where focus returns once a step ends. */
  manageTrigger: RefObject<HTMLButtonElement | null>
  onManage: (action: CatalogManageAction) => void
  /** The Agents picker is in play: several agents, and a skill that can be installed. */
  picking: boolean
  skill: TeamSkill
}

type ActionProps = Pick<FooterProps, 'access' | 'controller' | 'picking' | 'skill'>

/** The primary action's label: an update or a reinstall names itself; with the picker,
 *  Install names how many agents and becomes "Save agent access" once any agent has the skill. */
function primaryLabel(
  { access, picking, skill }: Pick<FooterProps, 'access' | 'picking' | 'skill'>,
  copy: Copy['sheet']
) {
  if (skill.install === 'update' && !(picking && access.dirty)) {
    return copy.updateTo(skill.version ?? '')
  }

  if (picking && access.installed.length > 0) {
    return copy.saveAccess
  }

  if (!picking || access.chosen.length === 0) {
    return skill.install === 'removed' ? copy.reinstall : copy.install
  }

  return access.chosen.length === access.selectable.length ? copy.installForAll : copy.installFor(access.chosen.length)
}

/** The way out, once an agent has the skill: with the picker it leaves every agent that has it; on
 *  its own it is this agent's reviewed uninstall, and the footer's one button when nothing else is
 *  left to do. */
function RemovalButton({ access, controller, picking, skill, waiting }: ActionProps & { waiting: boolean }) {
  const { t } = useI18n()
  const copy = t.catalog.team.sheet

  if (picking) {
    return access.installed.length > 0 ? (
      <Button disabled={waiting} onClick={() => void access.removeAll()} variant="ghost">
        {access.installed.length > 1 ? copy.uninstallAll : copy.uninstall}
      </Button>
    ) : null
  }

  return has(skill) ? (
    <Button
      disabled={waiting}
      onClick={() => void controller.begin(skill.entry, 'uninstall')}
      variant={skill.install === 'installed' ? 'outline' : 'ghost'}
    >
      {copy.uninstall}
    </Button>
  ) : null
}

/** The sheet's floor: Manage at the start for a viewer who may, then the way out and the primary
 *  action. A skill that is not live keeps a disabled Install with the reason over it. */
function TeamSheetFooter({ access, controller, manageTrigger, onManage, picking, skill }: FooterProps) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const floor = useToastFloor<HTMLDivElement>()
  const waiting = access.busy || Boolean(controller.state?.busy)
  const updating = skill.install === 'update' && !(picking && access.dirty)
  // With one agent that already has the current version there is nothing left to install.
  const settled = !picking && skill.install === 'installed'

  const blocked =
    skill.status !== 'active'
      ? copy.sheet.blocked(skill.status === 'taken_down' ? copy.card.status.takenDown : copy.card.status.unpublished)
      : !picking && skill.install === 'local'
        ? copy.agents.local
        : null

  const act = () => {
    if (updating) {
      void controller.begin(skill.entry, 'update')
    } else if (picking) {
      void access.save()
    } else {
      void controller.install(skill.entry)
    }
  }

  return (
    <div className="team-sheet-floor" data-sheet-footer="" ref={floor}>
      <footer className="team-sheet-footer">
        {blocked && <p className="team-sheet-blocked">{blocked}</p>}
        <ManageMenu onPick={onManage} skill={skill} trigger={manageTrigger} />
        <span className="team-sheet-footer-end">
          <RemovalButton access={access} controller={controller} picking={picking} skill={skill} waiting={waiting} />
          {!settled && (
            <Button
              disabled={
                Boolean(blocked) || waiting || (picking && !updating && access.installed.length > 0 && !access.dirty)
              }
              loading={waiting}
              onClick={act}
            >
              {primaryLabel({ access, picking, skill }, copy.sheet)}
            </Button>
          )}
        </span>
      </footer>
    </div>
  )
}

/** A member opened a skill the source no longer lists (it was taken down or unpublished). */
function TeamSheetUnavailable({ onClose }: { onClose: () => void }) {
  const { t } = useI18n()
  const copy = t.catalog.team
  const floor = useToastFloor<HTMLDivElement>()
  const close = useRef<HTMLButtonElement>(null)

  // This state replaces a skill that was on screen: its one control takes the focus that skill held.
  useEffect(() => {
    close.current?.focus({ preventScroll: true })
  }, [])

  return (
    <>
      <div className="team-sheet-scroll" data-sheet-scroll="">
        <SheetHeader className="team-sheet-card team-sheet-unavailable">
          <Badge variant="muted">{copy.card.status.unavailable}</Badge>
          <SheetTitle>{copy.sheet.unavailableTitle}</SheetTitle>
          <SheetDescription>{copy.sheet.unavailableBody}</SheetDescription>
        </SheetHeader>
      </div>
      <div className="team-sheet-floor" data-sheet-footer="" ref={floor}>
        <footer className="team-sheet-footer">
          <span className="team-sheet-footer-end">
            <Button onClick={onClose} ref={close} variant="outline">
              {copy.sheet.close}
            </Button>
          </span>
        </footer>
      </div>
    </>
  )
}

type BodyProps = Omit<TeamSkillSheetProps, 'skill'> & { skill: TeamSkill }

/** What the source's detail adds to the row: its checks, versions and files, or why it has none. */
function TeamSheetDetail({ detail, shown }: { detail: ReturnType<typeof useSkillDetail>; shown: string | null }) {
  const { t } = useI18n()

  if (detail.isPending) {
    return <Skeleton className="team-sheet-row-skeleton" />
  }

  if (!detail.data) {
    return (
      <Alert variant="warning">
        <Codicon name="warning" />
        <AlertTitle>{t.catalog.team.sheet.loadFailed}</AlertTitle>
        <AlertDescription>
          <Button onClick={() => void detail.refetch()} size="xs" variant="text">
            {t.catalog.retry}
          </Button>
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <>
      <TeamSheetChecks checks={detail.data.security_checks ?? []} />
      <TeamSheetVersions shown={shown} versions={detail.data.versions ?? []} />
      <TeamSheetAdvanced detail={detail.data} />
    </>
  )
}

/** The source's detail of the version the row shows, as this agent's profile sees it. */
function useSkillDetail(parts: SkillCatalogFrame, skill: TeamSkill) {
  return useQuery({
    queryFn: () => previewProvider(parts.profile, skill.id, skill.version ?? undefined),
    queryKey: [PROVIDER_PREVIEW_KEY, profileScopeKey(parts.profile), skill.id, skill.version],
    retry: false
  })
}

function TeamSheetBody({ agents, onClose, parts, skill, source }: BodyProps) {
  const [step, setStep] = useState<CatalogManageAction | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const manageTrigger = useRef<HTMLButtonElement>(null)
  // Counts the times a step was left, so each return moves focus once.
  const [returns, setReturns] = useState(0)
  const live = skill.status === 'active'
  const picking = live && agents.length > 1
  const access = useAgentAccess(agents, skill, picking)
  const detail = useSkillDetail(parts, skill)

  // A step replaced the body, so the button that opened it is gone: back on the skill, focus
  // returns to the Manage menu instead of falling to the sheet itself.
  useEffect(() => {
    if (returns > 0) {
      manageTrigger.current?.focus({ preventScroll: true })
    }
  }, [returns])

  const leaveStep = (said: string | null) => {
    setNotice(said)
    setStep(null)
    setReturns(count => count + 1)
  }

  const gone = Boolean(detail.error) && String(detail.error).includes('not_found')

  // The source no longer shows this viewer the skill, so the directory's card for it is stale too.
  useEffect(() => {
    if (gone) {
      void queryClient.invalidateQueries({ queryKey: [PROVIDER_CATALOG_KEY] })
    }
  }, [gone])

  if (gone) {
    return <TeamSheetUnavailable onClose={onClose} />
  }

  if (step) {
    return (
      <TeamManageStep
        action={step}
        onBack={() => leaveStep(notice)}
        onDone={outcome => leaveStep(outcome.notice)}
        profile={parts.profile}
        skill={skill}
      />
    )
  }

  return (
    <>
      <div className="team-sheet-scroll" data-sheet-scroll="">
        <TeamSheetHeader skill={skill} />
        <TeamSheetBanner skill={skill} />
        {notice && (
          <Alert variant="warning">
            <Codicon name="info" />
            <AlertDescription>{notice}</AlertDescription>
          </Alert>
        )}
        {picking && <TeamSheetAgents access={access} skill={skill} />}
        {source.admin && !live && <TeamSheetActivity activity={detail.data?.activity ?? []} />}
        <TeamSheetAbout detail={detail.data} organization={source.organization} skill={skill} />
        <TeamSheetDetail detail={detail} shown={skill.version} />
      </div>
      <TeamSheetFooter
        access={access}
        controller={parts.controller}
        manageTrigger={manageTrigger}
        onManage={action => {
          setNotice(null)
          setStep(action)
        }}
        picking={picking}
        skill={skill}
      />
    </>
  )
}

/** A team skill, in a sheet from the stage's end: who shared it and where it stands, the agents it
 *  is installed for, what it does, the source's checks and versions, and (for a viewer who may) its
 *  lifecycle steps, each a step inside the sheet. Esc, the scrim and × close it; focus returns to
 *  the card that opened it. */
export function TeamSkillSheet({ agents, onClose, parts, skill, source }: TeamSkillSheetProps) {
  // Opened by a card's click, not a Radix trigger: remember what had focus so closing returns there.
  const opener = useRef<HTMLElement | null>(null)
  const { payload, release } = useSheetExitPayload(skill ? { skill } : null)

  return (
    <Sheet onOpenChange={next => !next && onClose()} open={skill !== null}>
      <SheetContent
        className="team-sheet"
        // The page's control language (buttons, fields, menus) applies inside the sheet too.
        data-page-surface=""
        onCloseAutoFocus={event => {
          if (opener.current?.isConnected) {
            event.preventDefault()
            opener.current.focus({ preventScroll: true })
          }

          opener.current = null
        }}
        onExitComplete={release}
        onOpenAutoFocus={() => {
          opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
        }}
        side="right"
      >
        {payload && (
          <TeamSheetBody
            agents={agents}
            key={payload.skill.id}
            onClose={onClose}
            parts={parts}
            skill={payload.skill}
            source={source}
          />
        )}
      </SheetContent>
    </Sheet>
  )
}
