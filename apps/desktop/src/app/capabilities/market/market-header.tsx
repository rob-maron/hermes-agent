import './market.css'

import { useEffect, useId, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { useI18n } from '@/i18n'
import { isEditableTarget } from '@/lib/keybinds/combo'

import { MarketConversation } from './market-conversation'
import { marketAction } from './market-metrics'
import type { MarketScope } from './market-navigation'
import type { MarketResources } from './market-resources'
import type { MarketSearch } from './market-search'

/** Something modal owns the keyboard: `/` is not the page's to take. */
const OVERLAY = '[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"], [aria-modal="true"]'

interface SearchProps {
  query: string
  onQueryChange: (query: string) => void
  search: MarketSearch
  resources: MarketResources
}

interface TabProps {
  scope: MarketScope
  onScopeChange: (scope: MarketScope) => void
}

export function useSearchShortcut(enabled = true) {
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

export function MarketIntroduction({ query: applied, onQueryChange, search, resources }: SearchProps) {
  const { t } = useI18n()
  const copy = t.catalog.market
  const input = useSearchShortcut(!search.answer)
  const fieldId = useId()
  // Keep keystrokes in the field. Only a settled query reaches the two catalogs.
  const [query, setQuery] = useState(applied)
  useEffect(() => setQuery(applied), [applied])
  useEffect(() => {
    if (query === applied) {
      return
    }
    const timer = window.setTimeout(() => onQueryChange(query), 220)
    return () => window.clearTimeout(timer)
  }, [applied, onQueryChange, query])

  function change(value: string) {
    if (search.pending || search.failed) {
      search.clear()
    }
    if (!query.trim() && value.trim()) {
      marketAction('search_used')
    }
    setQuery(value)
    if (!value) {
      onQueryChange('')
    }
  }
  return (
    <header className="market-intro relative isolate grid items-start gap-4">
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
            onQueryChange(query)
            if (await search.ask(query)) {
              setQuery('')
              onQueryChange('')
            }
          }}
        >
          <label htmlFor={fieldId}>{copy.home.prompt}</label>
          <div className="market-input relative flex flex-col overflow-hidden">
            <input
              autoComplete="off"
              id={fieldId}
              maxLength={1200}
              onChange={e => change(e.currentTarget.value)}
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
              placeholder={copy.search}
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
              <div className="flex items-center justify-between gap-2 px-3 pb-2.5">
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
