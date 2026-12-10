import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { previewProvider } from '@/api/skill-catalog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { getSkillContent, type ProfileScope, profileScopeKey } from '@/hermes'
import { useI18n } from '@/i18n'
import type { CatalogFinding, CatalogReview } from '@/types/skill-catalog'

import { parseFrontmatter } from '../skills/frontmatter'

import type { useProviderAction } from './provider-action'
import { PROVIDER_PREVIEW_KEY } from './provider-catalog'
import { reviewConsent } from './provider-consent'
import { Disclosure, SkillPreview } from './skill-preview'

type ProviderCopy = ReturnType<typeof useI18n>['t']['catalog']['provider']
type ActionState = NonNullable<ReturnType<typeof useProviderAction>['state']>

/** An item is `<source>:<id>`, and source ids hold no colon; a share's id is the local skill name. */
const itemName = (identifier: string) => identifier.slice(identifier.indexOf(':') + 1)

/** A share review's summary: its first line says how the team gets it, the rest is the copy the
 *  team's card shows (the description, and who wrote it when Hermes did). */
const shareSummary = (review: CatalogReview) => {
  const [lead = '', ...card] = review.summary.split('\n')

  return { lead, card }
}

/** More warnings than this fold behind their count. */
const OPEN_FINDINGS = 3

interface ReviewFindingsProps {
  review: CatalogReview
  busy: boolean
  acknowledged: string[]
  onAcknowledge: (ids: string[]) => void
}

/** What the scan found, by file. Many warnings fold behind their count, and the ones that need an
 *  OK can all be accepted at once. */
function ReviewFindings({ review, busy, acknowledged, onAcknowledge }: ReviewFindingsProps) {
  const { t } = useI18n()
  const c = t.catalog.provider
  const { findings } = review.scan
  const required = findings.filter(finding => finding.acknowledgement_required).map(finding => finding.id)
  const files = [...new Set(findings.map(finding => finding.file))]
  const accepted = required.length > 0 && required.every(id => acknowledged.includes(id))

  const toggle = (finding: CatalogFinding, checked: boolean) =>
    onAcknowledge(checked ? [...acknowledged, finding.id] : acknowledged.filter(id => id !== finding.id))

  const list = (
    <div className="grid gap-3">
      {files.map(file => (
        <section className="grid gap-1.5" key={file}>
          <code className="text-[0.6875rem] text-(--ui-text-tertiary)">{file}</code>
          <ul className="grid gap-2">
            {findings
              .filter(finding => finding.file === file)
              .map(finding => (
                <li className="grid gap-0.5 text-xs" key={finding.id}>
                  <span className="text-[0.6875rem] text-(--ui-text-tertiary)">
                    {finding.severity} · {finding.category}
                    {finding.line ? ` · ${finding.line}` : ''}
                  </span>
                  {finding.acknowledgement_required ? (
                    <label className="flex items-start gap-2">
                      <Checkbox checked={acknowledged.includes(finding.id)} disabled={busy} onCheckedChange={checked => toggle(finding, checked === true)} />
                      <span>{finding.description}</span>
                    </label>
                  ) : (
                    <p>{finding.description}</p>
                  )}
                </li>
              ))}
          </ul>
        </section>
      ))}
    </div>
  )

  const count = c.warnings(findings.length, files.length)

  return (
    <>
      <section className="grid gap-2 rounded-lg border border-(--ui-stroke-tertiary) p-3">
        {findings.length > OPEN_FINDINGS ? <Disclosure label={count}>{list}</Disclosure> : <>
          {findings.length > 0 && <span className="text-xs font-medium">{count}</span>}
          {list}
        </>}
        {review.scan.summary && <p className="text-[0.6875rem] text-(--ui-text-tertiary)">{review.scan.summary}</p>}
        {required.length > 1 && (
          <label className="flex items-center gap-2 border-t border-(--ui-stroke-tertiary) pt-2 text-xs font-medium">
            <Checkbox checked={accepted} disabled={busy} onCheckedChange={checked => onAcknowledge(checked === true ? required : [])} />
            {c.acceptAll(required.length)}
          </label>
        )}
      </section>
      {review.setup_guidance.length > 0 && (
        <section className="grid gap-1 text-xs">
          <p className="font-medium">{c.setup}</p>
          {review.setup_guidance.map(step => (
            <div key={step.id}>
              <h4>{step.summary}</h4>
              <p className="whitespace-pre-wrap">{step.detail}</p>
            </div>
          ))}
        </section>
      )}
    </>
  )
}

/** The SKILL.md a review is about: a share's local copy, the exact version an install or update
 *  brings (the same preview a team skill's detail reads), and none for a removal. Undefined while
 *  it loads. */
function useReviewedSkillMd(review: CatalogReview, profile: ProfileScope): string | undefined {
  const share = review.action === 'share'
  const incoming = review.action === 'install' || review.action === 'update'

  const local = useQuery({
    enabled: share,
    queryKey: ['skill-content', itemName(review.identifier), profileScopeKey(profile)],
    queryFn: () => getSkillContent(itemName(review.identifier), profile),
    staleTime: 60_000
  })

  const remote = useQuery({
    enabled: incoming,
    queryKey: [PROVIDER_PREVIEW_KEY, profileScopeKey(profile), review.identifier, review.version],
    queryFn: () => previewProvider(profile, review.identifier, review.version || undefined),
    retry: false,
    staleTime: 60_000
  })

  if (share) {
    return local.isPending ? undefined : (local.data?.content ?? '')
  }

  return incoming ? (remote.isPending ? undefined : (remote.data?.skill_md ?? '')) : ''
}

/** The frontmatter `description` of a SKILL.md, the copy a skill's card shows. */
const describedAs = (skillMd: string | undefined) =>
  skillMd ? parseFrontmatter(skillMd).meta.find(([key]) => key === 'description')?.[1] : undefined

interface ReviewPlanProps {
  review: CatalogReview
  name: string
  busy: boolean
  profile: ProfileScope
  onConfirm: (ids: string[]) => void
  onClose: () => void
}

/** Every reviewed action reads the same: the skill as a preview card, what the scan found, and a
 *  footer that stays put while a long review scrolls. Acknowledgements belong to one review: keyed
 *  by its token, a fresh review starts unticked. */
function ReviewPlan({ review, name, busy, profile, onConfirm, onClose }: ReviewPlanProps) {
  const { t } = useI18n()
  const c = t.catalog.provider
  const [acknowledged, setAcknowledged] = useState<string[]>([])
  const { required, confirmable } = reviewConsent(review)
  const expired = Boolean(review.expires_at_ms && Date.now() >= review.expires_at_ms)
  const disabled = busy || expired || acknowledged.length !== required.length || !required.every(id => acknowledged.includes(id))
  const flagged = review.scan.findings.length > 0 || review.scan.policy !== 'allow'
  const skillMd = useReviewedSkillMd(review, profile)
  const [description, ...notes] = review.action === 'share' ? shareSummary(review).card : [describedAs(skillMd) ?? '']

  return (
    <>
      <div className="-mx-1 grid min-h-0 flex-1 content-start gap-3 overflow-y-auto px-1" data-slot="review-body">
        <SkillPreview description={description} files={review.files.map(file => file.path)} name={name} notes={notes} skillMd={skillMd} version={review.version} />
        {flagged && <ReviewFindings acknowledged={acknowledged} busy={busy} onAcknowledge={setAcknowledged} review={review} />}
        {expired && <p role="alert">{c.changed}</p>}
        {!confirmable && <p role="status">{c.incomplete}</p>}
      </div>
      <DialogFooter>
        <Button disabled={busy} onClick={onClose} size="sm" variant="secondary">
          {t.common.cancel}
        </Button>
        {confirmable && (
          <Button disabled={disabled} onClick={() => onConfirm(acknowledged)} size="sm">
            {c.confirm(c.actions[review.action])}
          </Button>
        )}
      </DialogFooter>
    </>
  )
}

/** A review is titled by its skill and led by what happens: how a share reaches the team, which
 *  agent an install or update lands on (when there is more than one), or the provider's summary. */
function reviewHeading(state: ActionState, c: ProviderCopy, installTo: string, target?: string) {
  const name = state.name ?? itemName(state.identifier)

  if (state.action === 'share') {
    return { name, title: c.shareTitle(name), description: state.review ? shareSummary(state.review).lead : '' }
  }

  const lands = state.action === 'install' || state.action === 'update'

  return { name, title: c.titles[state.action](name), description: lands && target ? `${installTo}: ${target}` : (state.review?.summary ?? '') }
}

interface ProviderReviewDialogProps {
  controller: ReturnType<typeof useProviderAction>
  profile: ProfileScope
  /** The agent an install lands on, named when the page could have picked another. */
  target?: string
}

export function ProviderReviewDialog({ controller, profile, target }: ProviderReviewDialogProps) {
  const { t } = useI18n()
  const c = t.catalog.provider
  const state = controller.state!
  const operation = state.operation
  const plan = state.review && !operation && !state.uncertain
  const heading = reviewHeading(state, c, t.catalog.installTo, target)

  return (
    <Dialog onOpenChange={open => { if (!open) { controller.close() } }} open>
      <DialogContent bodyClassName="flex flex-col overflow-hidden">
        <DialogHeader>
          <DialogTitle>{heading.title}</DialogTitle>
          <DialogDescription>{heading.description}</DialogDescription>
        </DialogHeader>
        {state.busy && <p role="status">{t.skills.loading}</p>}
        {state.error && <p role="alert">{state.error}</p>}
        {plan ? (
          <ReviewPlan busy={state.busy} key={state.review!.review_token ?? state.review!.review_id} name={heading.name} onClose={controller.close} onConfirm={ids => void controller.confirm(ids)} profile={profile} review={state.review!} />
        ) : (
          <>
            {operation ? (
              <>
                <p role="status">{operation.outcome ?? c.status[operation.state]}</p>
                <p>{operation.message}</p>
                {(operation.state === 'pending' || operation.state === 'unknown') && <Button disabled={state.busy} onClick={() => void controller.resume()} size="sm">{c.recover}</Button>}
              </>
            ) : state.uncertain ? (
              <>
                <p role="status">{c.unknown}</p>
                <Button disabled={state.busy} onClick={() => void controller.resume()} size="sm">{c.recover}</Button>
              </>
            ) : (
              !state.busy && !state.review && <p>{c.changed}</p>
            )}
            <Button disabled={state.busy} onClick={controller.close} size="sm" variant="secondary">{t.common.close}</Button>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
