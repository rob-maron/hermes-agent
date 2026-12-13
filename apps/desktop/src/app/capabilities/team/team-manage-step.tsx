import { useEffect, useId, useRef, useState } from 'react'

import type { ProfileScope } from '@/api/client'
import { manageProvider } from '@/api/skill-catalog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Field, FieldHint } from '@/components/ui/field'
import { SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Textarea } from '@/components/ui/textarea'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { ChevronLeft } from '@/lib/icons'
import { useToastFloor } from '@/lib/toast-floor'
import { notify } from '@/store/notifications'
import type { CatalogManageAction } from '@/types/skill-catalog'

import { refreshTeamCatalog } from './team-agents'
import { TeamSheetAuthor } from './team-pieces'
import type { TeamSkill } from './team-skill'

/** The source takes a reason of at most this many UTF-8 bytes. */
const REASON_BYTES = 1024

const reasonBytes = (text: string) => new TextEncoder().encode(text).length

/** The steps that take the skill away from the team read as destructive; the ones that give it back
 *  as the page's primary action. */
const REMOVES: readonly CatalogManageAction[] = ['unpublish', 'takedown']

/** Who the step acts as: taking down and restoring are an admin's; unpublishing and publishing are
 *  the author's when the viewer shared the skill, else an admin's. */
const roleOf = (action: CatalogManageAction, skill: TeamSkill) =>
  (action === 'unpublish' || action === 'publish') && skill.mine ? 'author' : 'admin'

/** What the sheet does once a step ends: nothing more, or back to the skill with a line to read. */
export type ManageOutcome = { notice: string | null }

/** How a refused change reads, by the source's error code. `back` returns to the skill, whose row is
 *  read again: the step is no longer the right one for the state it is in. */
function refusal(error: unknown, copy: TeamSkillsTranslations['manage']): { back: boolean; message: string } {
  const text = String(error)

  if (text.includes('review_changed')) {
    return { back: true, message: copy.changed }
  }

  if (text.includes('not_found')) {
    return { back: true, message: copy.gone }
  }

  const stay = (
    [
      ['permission_denied', copy.denied],
      ['sign_in_required', copy.signIn],
      ['provider_unavailable', copy.unavailable]
    ] as const
  ).find(([code]) => text.includes(code))

  return { back: false, message: stay?.[1] ?? copy.failed }
}

/** One lifecycle step inside the sheet: what will happen to the skill, the reason the source records
 *  for it (every step but Publish takes one), and its confirmation. */
export function TeamManageStep({
  action,
  onBack,
  onDone,
  profile,
  skill
}: {
  action: CatalogManageAction
  onBack: () => void
  onDone: (outcome: ManageOutcome) => void
  profile: ProfileScope
  skill: TeamSkill
}) {
  const { t } = useI18n()
  const copy = t.catalog.team.manage
  const step = copy.steps[action]
  const field = useId()
  const floor = useToastFloor<HTMLDivElement>()
  const reasonField = useRef<HTMLTextAreaElement>(null)
  const back = useRef<HTMLButtonElement>(null)
  const [reason, setReason] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const takesReason = action !== 'publish'
  const removes = REMOVES.includes(action)
  const role = roleOf(action, skill)
  const tooLong = reasonBytes(reason.trim()) > REASON_BYTES

  // The step replaced the control that opened it: focus goes to what the step asks for, the
  // reason, or to the way back when it asks for nothing.
  useEffect(() => {
    const first = reasonField.current ?? back.current

    first?.focus({ preventScroll: true })
  }, [])

  const submit = async () => {
    const given = reason.trim()

    if (takesReason && (!given || tooLong)) {
      setProblem(given ? copy.reasonTooLong : step.reasonRequired)
      reasonField.current?.focus()

      return
    }

    setBusy(true)
    setFailure(null)

    try {
      await manageProvider(profile, skill.id, action, takesReason ? given : null)
      await refreshTeamCatalog()
      notify({ kind: 'success', message: step.done })
      onDone({ notice: null })
    } catch (error) {
      const refused = refusal(error, copy)

      if (refused.back) {
        await refreshTeamCatalog()
        onDone({ notice: refused.message })
      } else {
        setFailure(refused.message)
        setBusy(false)
      }
    }
  }

  return (
    <>
      <div className="team-sheet-scroll" data-sheet-scroll="">
        <Button className="team-manage-back" disabled={busy} onClick={onBack} ref={back} size="sm" variant="outline">
          <ChevronLeft />
          {copy.back}
        </Button>
        <SheetHeader className="team-sheet-header" data-step="">
          <div className="team-sheet-heading">
            <div className="team-sheet-title-row">
              <SheetTitle>{step.title}</SheetTitle>
              <Badge variant={removes ? 'destructive' : 'default'}>{copy.roles[role]}</Badge>
            </div>
            <SheetDescription className="team-sheet-byline">
              <span>{skill.name}</span>
              <TeamSheetAuthor lead={copy.by} skill={skill} />
            </SheetDescription>
          </div>
        </SheetHeader>
        <div className="team-sheet-card team-manage-effects">
          {step.effects.length > 0 ? (
            <>
              <p className="team-manage-lead">{copy.willBe}</p>
              <ul>
                {step.effects.map(effect => (
                  <li key={effect}>{effect}</li>
                ))}
              </ul>
            </>
          ) : (
            <p>{step.body}</p>
          )}
          {step.note && <p className="team-manage-note">{step.note}</p>}
        </div>
        {takesReason && (
          <div className="team-manage-reason">
            <Field
              htmlFor={field}
              label={
                <>
                  <span>
                    {step.reasonLabel} <span aria-hidden>*</span>
                  </span>
                  <span className="team-manage-recorded">{copy.recorded}</span>
                </>
              }
            >
              <Textarea
                aria-describedby={problem ? `${field}-error` : undefined}
                aria-invalid={Boolean(problem) || undefined}
                aria-required
                disabled={busy}
                id={field}
                onChange={event => {
                  const next = event.target.value

                  setReason(next)
                  setProblem(reasonBytes(next.trim()) > REASON_BYTES ? copy.reasonTooLong : null)
                }}
                placeholder={step.reasonPlaceholder}
                ref={reasonField}
                rows={3}
                spellCheck
                value={reason}
              />
            </Field>
            {problem && (
              <div id={`${field}-error`} role="alert">
                <FieldHint error>{problem}</FieldHint>
              </div>
            )}
          </div>
        )}
        {failure && (
          <Alert variant="destructive">
            <Codicon name="warning" />
            <AlertDescription>{failure}</AlertDescription>
          </Alert>
        )}
      </div>
      <div className="team-sheet-floor" data-sheet-footer="" ref={floor}>
        <footer className="team-sheet-footer">
          <Button disabled={busy} onClick={onBack} variant="ghost">
            {copy.cancel}
          </Button>
          <span className="team-sheet-footer-end">
            <Button
              disabled={busy || tooLong}
              loading={busy}
              onClick={() => void submit()}
              variant={removes ? 'destructive' : 'default'}
            >
              {step.confirm}
            </Button>
          </span>
        </footer>
      </div>
    </>
  )
}
