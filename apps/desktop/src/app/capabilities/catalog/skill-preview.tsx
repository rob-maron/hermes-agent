import { type ReactNode, useState } from 'react'

import { DisclosureCaret } from '@/components/ui/disclosure-caret'
import { Skeleton } from '@/components/ui/skeleton'
import { useI18n } from '@/i18n'

import { parseFrontmatter } from '../skills/frontmatter'

/** A skill body's section titles, which a preview shows in place of the whole text: its `##`
 *  headings, else its `###` ones, else its `#` ones when there are several. Fenced code is skipped. */
export function skillOutline(body: string): string[] {
  const headings: { level: number; title: string }[] = []
  let fenced = false

  for (const line of body.split('\n')) {
    if (/^\s*(```|~~~)/.test(line)) {
      fenced = !fenced
    } else if (!fenced) {
      const match = /^(#{1,3})\s+(.+?)[\s#]*$/.exec(line)

      if (match) {
        headings.push({ level: match[1]!.length, title: match[2]!.replace(/[*_`]/g, '') })
      }
    }
  }

  const at = (level: number) => headings.filter(heading => heading.level === level).map(heading => heading.title)

  return [at(2), at(3), at(1)].find((titles, index) => titles.length > (index === 2 ? 1 : 0)) ?? []
}

/** A quiet show/hide row: detail one click away. */
export function Disclosure({ label, children }: { label: ReactNode; children: ReactNode }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="grid gap-1.5">
      <button
        aria-expanded={open}
        className="inline-flex items-center gap-1 justify-self-start text-xs text-(--ui-text-secondary) hover:text-(--ui-text-primary)"
        onClick={() => setOpen(value => !value)}
        type="button"
      >
        <DisclosureCaret open={open} />
        {label}
      </button>
      {open && children}
    </div>
  )
}

interface SkillPreviewProps {
  /** Left out where the page already heads it with the skill's name and description (a team
   *  skill's detail): the card then holds only its sections. */
  name?: string
  version?: null | string
  description?: string
  /** Smaller lines under the description, such as who wrote the copy. */
  notes?: string[]
  /** The SKILL.md as it will land; undefined while it loads, empty when there is none to show. */
  skillMd?: string
  /** Every file the skill carries. */
  files: string[]
}

/** A skill as the person deciding on it meets it, the same whether they share or install it: a card
 *  with its description and sections, the SKILL.md and the file list a click away. */
export function SkillPreview({ name, version, description, notes = [], skillMd, files }: SkillPreviewProps) {
  const { t } = useI18n()
  const c = t.catalog.provider
  const outline = skillMd ? skillOutline(parseFrontmatter(skillMd).body) : []
  const card = Boolean(name) || skillMd === undefined || outline.length > 0

  return (
    <>
      {card && <article className="grid gap-2 rounded-lg border border-(--ui-stroke-tertiary) p-3">
        {name && (
          <header className="flex items-baseline gap-2">
            <h3 className="min-w-0 truncate text-sm font-semibold">{name}</h3>
            {version && <span className="shrink-0 text-xs text-(--ui-text-tertiary)">{c.shareVersion(version)}</span>}
          </header>
        )}
        {description && <p className="text-xs leading-relaxed text-(--ui-text-secondary)">{description}</p>}
        {notes.map(note => (
          <p className="text-[0.6875rem] text-(--ui-text-tertiary)" key={note}>
            {note}
          </p>
        ))}
        {skillMd === undefined ? (
          <Skeleton className="h-3.5 w-3/4" />
        ) : (
          outline.length > 0 && (
            <div className={name ? 'grid gap-0.5 border-t border-(--ui-stroke-tertiary) pt-2' : 'grid gap-0.5'}>
              <span className="text-[0.6875rem] font-medium text-(--ui-text-tertiary)">{c.shareSections}</span>
              <p className="line-clamp-3 text-xs text-(--ui-text-secondary)">{outline.join(' · ')}</p>
            </div>
          )
        )}
      </article>}
      {skillMd && (
        <Disclosure label="SKILL.md">
          <pre
            className="max-h-72 overflow-auto rounded-md border border-(--ui-stroke-tertiary) bg-muted/40 p-2.5 font-mono text-xs leading-relaxed whitespace-pre-wrap break-words"
            data-selectable-text="true"
          >
            {skillMd}
          </pre>
        </Disclosure>
      )}
      {files.length > 0 && (
        <Disclosure label={c.shareFiles(files.length)}>
          <ul className="grid gap-0.5 pl-4 text-xs text-(--ui-text-secondary)">
            {files.map(path => (
              <li key={path}>
                <code>{path}</code>
              </li>
            ))}
          </ul>
        </Disclosure>
      )}
    </>
  )
}
