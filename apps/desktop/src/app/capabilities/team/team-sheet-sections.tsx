import { type ReactNode, useLayoutEffect, useRef, useState } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { CopyButton } from '@/components/ui/copy-button'
import { DisclosureCaret } from '@/components/ui/disclosure-caret'
import { RowButton } from '@/components/ui/row-button'
import { useI18n } from '@/i18n'
import type { TeamSkillsTranslations } from '@/i18n/types_team_skills'
import { formatDate } from '@/lib/time'
import type { CatalogActivityRow, CatalogPreview, CatalogSecurityCheck, CatalogVersionRow } from '@/types/skill-catalog'

import { SkillPreview } from '../catalog/skill-preview'

import { type TeamSkill, VIEWER_AUTHOR } from './team-skill'

const day = (ms: number | null, locale: string) => (ms === null ? null : formatDate(new Date(ms), locale))

/** "by Grace Hopper", or the locale's own words when the source names the viewer. */
const byline = (name: string, copy: TeamSkillsTranslations['sheet']) =>
  name === VIEWER_AUTHOR ? copy.byYou : copy.by(name)

/** One titled row of the sheet that opens to show more: the title, a short note at the end ("4
 *  passed"), and its body once opened. */
function SheetRow({ children, note, title }: { children: ReactNode; note: string; title: string }) {
  const [open, setOpen] = useState(false)

  return (
    <section className="team-sheet-row" data-open={open || undefined}>
      <RowButton aria-expanded={open} className="team-sheet-row-head" onClick={() => setOpen(value => !value)}>
        <span className="team-sheet-row-title">{title}</span>
        <span className="team-sheet-row-note">{note}</span>
        <DisclosureCaret open={open} />
      </RowButton>
      {open && <div className="team-sheet-row-body">{children}</div>}
    </section>
  )
}

/** What the skill does, clamped to a few lines with "Show more" only when there is more, over the
 *  facts the source sends about the shown version. A fact with no value has no cell. */
export function TeamSheetAbout({
  detail,
  organization,
  skill
}: {
  detail: CatalogPreview | undefined
  organization: string | null
  skill: TeamSkill
}) {
  const { locale, t } = useI18n()
  const copy = t.catalog.team
  const text = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [overflows, setOverflows] = useState(false)

  useLayoutEffect(() => {
    const node = text.current

    if (node && !expanded) {
      setOverflows(node.scrollHeight > node.clientHeight + 1)
    }
  }, [expanded, skill.description])

  const versions = detail?.versions ?? []
  const shown = versions.find(row => row.version === skill.version)
  const version =
    skill.version && (versions[0]?.version === skill.version ? copy.sheet.latest : copy.card.version)(skill.version)

  // A row that shows a version other than the latest comes without its date and requirements: the
  // detail of that version has them.
  const published = skill.publishedAt ?? detail?.entry.published_at_ms ?? shown?.published_at_ms ?? null
  const requirements = skill.requirements.length ? skill.requirements : (detail?.entry.requirements ?? [])

  const cells = [
    [copy.sheet.meta.version, version],
    [copy.sheet.meta.published, day(published, locale)],
    [copy.sheet.meta.requirements, requirements.join(' · ')],
    [copy.sheet.meta.team, organization]
  ].filter((cell): cell is [string, string] => Boolean(cell[1]))

  return (
    <section className="team-sheet-block">
      <h3>{copy.sheet.about}</h3>
      <div className="team-sheet-card">
        <p className="team-sheet-about" data-clamped={!expanded || undefined} ref={text}>
          {skill.description}
        </p>
        {(overflows || expanded) && (
          <Button className="team-sheet-more" onClick={() => setExpanded(value => !value)} size="inline" variant="link">
            {expanded ? copy.sheet.showLess : copy.sheet.showMore}
          </Button>
        )}
        {cells.length > 0 && (
          <dl className="team-sheet-meta">
            {cells.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  )
}

const CHECK_ICON: Record<CatalogSecurityCheck['status'], string> = {
  failed: 'warning',
  passed: 'check',
  unknown: 'circle-outline'
}

/** The source's checks on the shown version. The note counts the ones that passed; a check that did
 *  not pass says so, with the source's detail. Absent when the source sends none. */
export function TeamSheetChecks({ checks }: { checks: CatalogSecurityCheck[] }) {
  const { t } = useI18n()
  const copy = t.catalog.team.sheet
  const passed = checks.filter(check => check.status === 'passed').length

  if (checks.length === 0) {
    return null
  }

  return (
    <SheetRow
      note={passed === checks.length ? copy.passed(passed) : copy.passedOf(passed, checks.length)}
      title={copy.securityChecks}
    >
      <ul className="team-sheet-checks">
        {checks.map(check => (
          <li data-status={check.status} key={check.id}>
            <Codicon name={CHECK_ICON[check.status]} />
            <div>
              <span className="team-sheet-check-label">{check.label}</span>
              {check.status !== 'passed' && (
                <span className="team-sheet-check-status">{copy.checkStatus[check.status]}</span>
              )}
              {check.detail && <p>{check.detail}</p>}
            </div>
          </li>
        ))}
      </ul>
    </SheetRow>
  )
}

/** Every published version, newest first, with the one the sheet shows marked. */
export function TeamSheetVersions({ shown, versions }: { shown: string | null; versions: CatalogVersionRow[] }) {
  const { locale, t } = useI18n()
  const copy = t.catalog.team

  if (versions.length === 0) {
    return null
  }

  return (
    <SheetRow note={copy.sheet.versionCount(versions.length)} title={copy.sheet.versionHistory}>
      <ol className="team-sheet-timeline">
        {versions.map(row => {
          const date = day(row.published_at_ms, locale)

          return (
            <li data-current={row.version === shown || undefined} key={row.version}>
              <div className="team-sheet-timeline-head">
                <span className="team-sheet-timeline-title">{copy.card.version(row.version)}</span>
                {row.version === shown && (
                  <Badge size="xs" variant="default">
                    {copy.sheet.viewing}
                  </Badge>
                )}
                <span className="team-sheet-timeline-note">
                  {[row.author && byline(row.author, copy.sheet), date].filter(Boolean).join(' | ')}
                </span>
              </div>
              {row.summary && <p>{row.summary}</p>}
            </li>
          )
        })}
      </ol>
    </SheetRow>
  )
}

/** The technical facts: the content hash of the shown version (with copy), then the SKILL.md and
 *  the files as every skill preview shows them. */
export function TeamSheetAdvanced({ detail }: { detail: CatalogPreview }) {
  const { t } = useI18n()
  const copy = t.catalog.team.sheet

  return (
    <SheetRow note={copy.advancedNote} title={copy.advanced}>
      <div className="team-sheet-advanced">
        {detail.content_hash && (
          <div className="team-sheet-hash">
            <span className="team-sheet-hash-label">{copy.contentHash}</span>
            <code data-selectable-text="true">{detail.content_hash}</code>
            <CopyButton appearance="icon" buttonSize="icon-xs" label={copy.copyHash} text={detail.content_hash} />
          </div>
        )}
        <SkillPreview files={detail.files.map(file => file.path)} skillMd={detail.skill_md} />
      </div>
    </SheetRow>
  )
}

/** The lifecycle events the source holds (its latest status change and publication), newest first.
 *  A row names who did it when the source does, else their role, else only the event. */
export function TeamSheetActivity({ activity }: { activity: CatalogActivityRow[] }) {
  const { locale, t } = useI18n()
  const copy = t.catalog.team.sheet

  if (activity.length === 0) {
    return null
  }

  return (
    <section className="team-sheet-block">
      <header className="team-sheet-block-head">
        <h3>{copy.activity}</h3>
        <span>{copy.activityCount(activity.length)}</span>
      </header>
      <ol className="team-sheet-card team-sheet-timeline" data-activity="">
        {activity.map((row, index) => {
          const who = row.actor ? byline(row.actor, copy) : row.actor_role ? copy.byRole[row.actor_role] : null

          return (
            <li data-current={index === 0 || undefined} key={`${row.kind}:${row.at_ms ?? index}`}>
              <div className="team-sheet-timeline-head">
                <span className="team-sheet-timeline-title">{copy.activityKinds[row.kind]}</span>
                <span className="team-sheet-timeline-note">
                  {[who, day(row.at_ms, locale)].filter(Boolean).join(' | ')}
                </span>
              </div>
              {row.reason && <p>{copy.quote(row.reason)}</p>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
