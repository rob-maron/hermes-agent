import '../team/team.css'

import { type ReactNode, useEffect, useRef } from 'react'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu'
import { Kbd } from '@/components/ui/kbd'
import { SearchField } from '@/components/ui/search-field'
import { useI18n } from '@/i18n'
import { ChevronDown } from '@/lib/icons'
import { isEditableTarget } from '@/lib/keybinds/combo'

import type { YourSort } from './your-skill'

// The "Your skills" directory's search, sort and shelf, drawn with Team Skills' classes (team.css)
// so the two directories look alike. Team Skills keeps its own; these only read its styles.

/** Something modal owns the keyboard: `/` is not the page's to take. */
const OVERLAY = '[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"], [aria-modal="true"]'

/** `/` puts the caret in the directory's search from anywhere on the page that is not typing. */
function useSearchHotkey() {
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const modified = event.metaKey || event.ctrlKey || event.altKey

      if (event.key !== '/' || event.defaultPrevented || event.repeat || modified || isEditableTarget(event.target)) {
        return
      }

      if (document.querySelector(OVERLAY) === null && input.current) {
        event.preventDefault()
        input.current.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return input
}

/** The directory's search box, with the `/` that reaches it while it is empty. */
export function YoursSearch({ onChange, value }: { onChange: (query: string) => void; value: string }) {
  const { t } = useI18n()
  const input = useSearchHotkey()
  const label = t.catalog.yours.search

  return (
    <SearchField
      aria-label={label}
      containerClassName="team-search"
      escapeClears
      inputRef={input}
      onChange={onChange}
      placeholder={label}
      trailingAction={value ? undefined : <Kbd>/</Kbd>}
      value={value}
      variant="box"
    />
  )
}

/** The order a page lists in: most used, or by name. */
export function YoursSortMenu({
  offered,
  onChange,
  value
}: {
  offered: YourSort[]
  onChange: (sort: YourSort) => void
  value: YourSort
}) {
  const { t } = useI18n()
  const labels = t.catalog.yours.sorts

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost">
          {t.catalog.team.directory.sort(labels[value])}
          <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuRadioGroup onValueChange={next => onChange(next as YourSort)} value={value}>
          {offered.map(sort => (
            <DropdownMenuRadioItem key={sort} value={sort}>
              {labels[sort]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** A page's skills under one heading: how many there are beside it and, at its end, the page's
 *  Sort menu. */
export function YoursShelf({
  children,
  end,
  note,
  title
}: {
  children: ReactNode
  end?: ReactNode
  note?: ReactNode
  title: string
}) {
  return (
    <section className="team-shelf" data-team-shelf="all">
      <header className="team-shelf-head">
        <h2>{title}</h2>
        {note !== undefined && <span className="team-shelf-note">{note}</span>}
        {end !== undefined && <span className="team-shelf-end">{end}</span>}
      </header>
      {children}
    </section>
  )
}
