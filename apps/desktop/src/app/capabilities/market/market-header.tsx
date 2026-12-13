import './market.css'

import { type FocusEvent, type KeyboardEvent as ReactKeyboardEvent, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { PixelIcon } from '@/components/ui/pixel-icon'
import { SearchField } from '@/components/ui/search-field'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { Tip } from '@/components/ui/tooltip'
import { useI18n } from '@/i18n'
import { isEditableTarget } from '@/lib/keybinds/combo'

import type { MarketScope } from './market-navigation'

/** Something modal owns the keyboard: `/` is not the page's to take. */
const OVERLAY = '[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"], [aria-modal="true"]'

interface MarketHeaderControlsProps {
  query: string
  onQueryChange: (query: string) => void
  scope: MarketScope
  onScopeChange: (scope: MarketScope) => void
}

/** Hermes Market's header controls, at the end of its title row: a search that opens in place from
 *  its button or the `/` key (Escape or its clear button closes and clears it), then the
 *  All | Plugins | Skills switch that stands where the page's tabs were. */
export function MarketHeaderControls({ query, onQueryChange, scope, onScopeChange }: MarketHeaderControlsProps) {
  const { t } = useI18n()
  const copy = t.catalog.team.market
  const [open, setOpen] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const opener = useRef<HTMLButtonElement>(null)
  // Counts the times the field was closed by hand, so each one returns focus to its button once.
  const [returns, setReturns] = useState(0)
  // A query typed elsewhere (a category page's own search) keeps the field showing it.
  const expanded = open || Boolean(query)

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const modified = event.metaKey || event.ctrlKey || event.altKey

      if (event.key !== '/' || event.defaultPrevented || event.repeat || modified || isEditableTarget(event.target)) {
        return
      }

      if (document.querySelector(OVERLAY) === null) {
        event.preventDefault()
        setOpen(true)
        input.current?.focus()
      }
    }

    window.addEventListener('keydown', onKeyDown)

    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // The field mounts on open: focus it once it exists.
  useEffect(() => {
    if (open) {
      input.current?.focus()
    }
  }, [open])

  // Closing by hand removes the field that held focus: it returns to the button standing in its
  // place instead of falling to the page. (A field folded by focus leaving it moves nothing.)
  useEffect(() => {
    if (returns > 0) {
      opener.current?.focus({ preventScroll: true })
    }
  }, [returns])

  const close = () => {
    onQueryChange('')
    setOpen(false)
    setReturns(count => count + 1)
  }

  const onEscape = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }

  // An empty field folds back into its button once focus leaves it.
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!query && !event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false)
    }
  }

  return (
    <div className="market-header-controls">
      {expanded ? (
        <div className="market-header-search" onBlur={onBlur}>
          <SearchField
            aria-label={copy.search}
            inputRef={input}
            onChange={onQueryChange}
            onClear={close}
            onKeyDown={onEscape}
            placeholder={copy.search}
            trailingAction={
              query ? undefined : (
                <Button aria-label={copy.closeSearch} onClick={close} size="icon-xs" variant="ghost">
                  <Codicon name="close" />
                </Button>
              )
            }
            value={query}
            variant="box"
          />
        </div>
      ) : (
        <Tip label={copy.openSearch}>
          <Button aria-label={copy.openSearch} onClick={() => setOpen(true)} ref={opener} size="icon" variant="outline">
            <PixelIcon name="search" />
          </Button>
        </Tip>
      )}
      <div aria-label={copy.scopesLabel} role="group">
        <SegmentedControl
          onChange={onScopeChange}
          options={[
            { id: 'all', label: copy.scopes.all },
            { id: 'plugins', label: copy.scopes.plugins },
            { id: 'skills', label: copy.scopes.skills }
          ]}
          sizing="content"
          value={scope}
        />
      </div>
    </div>
  )
}
