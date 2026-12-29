import './market.css'

import { createContext, type ReactNode, useCallback, useContext, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useMediaQuery } from '@/hooks/use-media-query'
import { useI18n } from '@/i18n'
import { isEditableTarget } from '@/lib/keybinds/combo'

import { MarketConversation } from './market-conversation'
import { marketAction } from './market-metrics'
import type { MarketScope } from './market-navigation'
import type { MarketResources } from './market-resources'
import type { MarketSearch } from './market-search'

/** Something modal owns the keyboard: `/` is not the page's to take. */
const OVERLAY = '[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"], [aria-modal="true"]'

/** The right side of the tab row, `undefined` outside the Market. */
export const MarketControlsSlot = createContext<HTMLElement | null | undefined>(undefined)

/** Puts a tab's own Filters, Sort and More in the shared header. */
export function MarketControls({ children }: { children: ReactNode }) {
  const slot = useContext(MarketControlsSlot)
  if (slot === undefined) {
    return <>{children}</>
  }
  return slot && createPortal(children, slot)
}

interface SearchProps {
  /** The open page can't read this search, so the field starts over empty. */
  blank?: boolean
  /** Counts a search once, as typing starts. Each tab has its own event. */
  event: 'plugins_search' | 'search_used' | 'skills_search' | 'yours_search'
  query: string
  onQueryChange: (query: string) => void
  search: MarketSearch
  resources: MarketResources
}

interface TabProps {
  scope: MarketScope
  onScopeChange: (scope: MarketScope) => void
}

const exampleTime = 4000

/** Suggests one thing to search for at a time. It only ever changes the placeholder. */
function useExample(paused: boolean) {
  const { t } = useI18n()
  const { email, test, sources, notes, chat, model } = t.catalog.market.examples
  const examples = [email, test, sources, notes, chat, model]
  const total = examples.length
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const [index, setIndex] = useState(0)
  useEffect(() => {
    if (paused || still) {
      return
    }
    const timer = window.setInterval(() => setIndex(i => (i + 1) % total), exampleTime)
    return () => window.clearInterval(timer)
  }, [paused, still, total])
  return examples[still ? 0 : index]
}

function useSearchShortcut(enabled = true) {
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!enabled) {
      return
    }
    const focus = (event: KeyboardEvent) => {
      if (
        event.key !== '/' ||
        !input.current ||
        event.defaultPrevented ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        isEditableTarget(event.target) ||
        document.querySelector(OVERLAY)
      ) {
        return
      }
      event.preventDefault()
      input.current.focus()
    }
    window.addEventListener('keydown', focus)
    return () => window.removeEventListener('keydown', focus)
  }, [enabled])
  return input
}

export function MarketTabs({ scope, onScopeChange }: TabProps) {
  const { t } = useI18n()
  const copy = t.catalog.market
  return (
    <div aria-label={copy.scopesLabel} role="group">
      <SegmentedControl<MarketScope>
        className="rounded-lg p-0.5 [&>button]:rounded-md [&>button]:px-3 [&>button]:py-1.5 [&>button]:text-sm"
        onChange={next => {
          if (next === scope) {
            return
          }
          onScopeChange(next)
        }}
        options={[
          { id: 'all', label: t.catalog.discover },
          { id: 'skills', label: copy.scopes.skills },
          { id: 'plugins', label: copy.scopes.plugins }
        ]}
        sizing="content"
        value={scope}
      />
    </div>
  )
}

export function MarketIntroduction({
  blank = false,
  event: started,
  query: applied,
  onQueryChange,
  search,
  resources
}: SearchProps) {
  const { t } = useI18n()
  const copy = t.catalog.market
  const input = useSearchShortcut(!search.answer)
  const fieldId = useId()
  // Keep keystrokes in the field. Only a settled query reaches the two catalogs.
  const [query, setQuery] = useState(applied)
  const [focused, setFocused] = useState(false)
  const example = useExample(focused || Boolean(query))
  const [sent, setSent] = useState(applied)
  const [seen, setSeen] = useState(applied)
  if (applied !== seen) {
    setSeen(applied)
    // The page hands back what the field sent it. By then there can be newer keys, so only take other text.
    if (applied !== sent) {
      setSent(applied)
      setQuery(applied)
    }
  }
  // The page clears its own copy. Keys that had not settled yet would bring the text back.
  const [wasBlank, setWasBlank] = useState(blank)
  if (blank !== wasBlank) {
    setWasBlank(blank)
    if (blank) {
      setQuery('')
    }
  }
  const send = useCallback(
    (value: string) => {
      setSent(value)
      onQueryChange(value)
    },
    [onQueryChange]
  )
  useEffect(() => {
    if (query === applied) {
      return
    }
    const timer = window.setTimeout(() => send(query), 220)
    return () => window.clearTimeout(timer)
  }, [applied, query, send])

  function change(value: string) {
    if (search.pending || search.failed) {
      search.clear()
    }
    if (!query.trim() && value.trim()) {
      marketAction(started)
    }
    setQuery(value)
    if (!value) {
      send('')
    }
  }
  return (
    <header className="market-intro relative isolate grid items-center gap-4">
      <div className="market-intro-copy">
        <h1>Hermes Market</h1>
        <p>{copy.subtitle}</p>
      </div>
      {search.answer ? (
        <MarketConversation resources={resources} search={search} />
      ) : (
        <form
          className="market-prompt grid min-w-0 gap-2 text-base leading-snug font-semibold"
          onSubmit={async event => {
            event.preventDefault()
            send(query)
            if (await search.ask(query)) {
              setQuery('')
              send('')
              // The answer took the field away without a blur.
              setFocused(false)
            }
          }}
        >
          <label htmlFor={fieldId}>{copy.home.prompt}</label>
          <div className="market-input relative flex flex-col overflow-hidden">
            <input
              autoComplete="off"
              id={fieldId}
              maxLength={1200}
              onBlur={() => setFocused(false)}
              onChange={e => change(e.currentTarget.value)}
              onFocus={() => setFocused(true)}
              onKeyDown={e => {
                if (e.key === 'Escape' && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  e.stopPropagation()
                  if (query) {
                    change('')
                  } else {
                    input.current?.blur()
                  }
                }
              }}
              placeholder={example}
              ref={input}
              type="text"
              value={query}
            />
            {query && (
              <Button
                aria-label={t.catalog.clearSearch}
                className="absolute end-1.5 top-2.5"
                onClick={() => {
                  change('')
                  input.current?.focus()
                }}
                size="icon-xs"
                type="button"
                variant="ghost"
              >
                <Codicon name="close" />
              </Button>
            )}
            {query.trim() && (
              <div className="flex items-center justify-between gap-2 px-3 pb-2">
                <p className="text-xs font-normal text-(--ui-text-secondary)" role={search.failed ? 'alert' : 'status'}>
                  {search.failed ? copy.home[search.failed] : search.pending ? copy.home.thinking : copy.home.notice}
                </p>
                <Button disabled={Boolean(search.pending)} size="sm" type="submit" variant="secondary">
                  {copy.openSearch} <Codicon name="arrow-right" />
                </Button>
              </div>
            )}
          </div>
        </form>
      )}
    </header>
  )
}
