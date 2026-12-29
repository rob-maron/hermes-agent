import { useContext, useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { Codicon } from '@/components/ui/codicon'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useI18n } from '@/i18n'

import { marketAction } from './market-metrics'
import { MarketOverviewContext } from './market-overview'
import type { MarketResources } from './market-resources'
import type { MarketSearch } from './market-search'

export function MarketConversation({ search, resources }: { search: MarketSearch; resources: MarketResources }) {
  const { t } = useI18n()
  const copy = t.catalog.market.home
  const { groups } = useContext(MarketOverviewContext)!
  const [draft, setDraft] = useState('')
  const [open, setOpen] = useState(false)
  const transcript = useRef<HTMLDivElement>(null)
  const { answer, failed, pending } = search
  useEffect(() => {
    const el = transcript.current
    if (el) {
      el.scrollTop = el.scrollHeight
    }
  }, [answer, failed, pending, open])
  if (!answer) {
    return null
  }
  const last = answer.turns[answer.turns.length - 1]
  const listings = [...groups.plugins.names, ...groups.skills.names].sort((a, b) => a.order - b.order)
  const title = last.local ? copy.localSearch : copy.conversation
  function followUp() {
    return (
      <form
        className="flex items-center rounded-lg bg-(--chrome-action-hover) px-2"
        onSubmit={async event => {
          event.preventDefault()
          if (await search.ask(draft)) {
            setDraft('')
          }
        }}
      >
        <input
          aria-label={copy.followUp}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent p-1 text-sm"
          maxLength={1200}
          onChange={event => setDraft(event.currentTarget.value)}
          placeholder={copy.followUp}
          readOnly={Boolean(pending)}
          value={draft}
        />
        <Button
          aria-label={t.catalog.market.openSearch}
          disabled={!draft.trim() || Boolean(pending)}
          size="icon-xs"
          type="submit"
          variant="ghost"
        >
          <Codicon name="arrow-right" />
        </Button>
      </form>
    )
  }
  const status = pending ? <p role="status">{copy.thinking}</p> : failed ? <p role="alert">{copy[failed]}</p> : null
  return (
    <Sheet
      onOpenChange={value => {
        setOpen(value)
        if (value) {
          marketAction('search_sidebar')
        }
      }}
      open={open}
    >
      <div className="market-prompt grid min-w-0 gap-0.5 text-sm">
        <div className="flex min-w-0 items-center justify-between gap-2 font-semibold">
          <span className="shrink-0">{title}</span>
          <span className="min-w-0 flex-1 truncate font-normal text-(--ui-text-secondary)">
            {pending || last.question}
          </span>
          <SheetTrigger asChild>
            <Button size="sm" variant="ghost">
              {copy.sidebar}
            </Button>
          </SheetTrigger>
        </div>
        <div className="market-conversation flex min-w-0 flex-col gap-1 rounded-lg border border-(--ui-stroke-secondary) bg-(--market-faint) p-2">
          <div aria-live="polite" className="market-answer overflow-y-auto px-1 leading-5 wrap-anywhere">
            {!status && last.local === 'blocked' && <p>{copy.blocked}</p>}
            {status ?? (last.answer || t.catalog.noResults)}
          </div>
          {followUp()}
        </div>
      </div>
      <SheetContent className="flex flex-col gap-0 sm:max-w-[30rem]">
        <SheetHeader className="border-b border-(--ui-stroke-secondary) p-5 pe-14">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription>{answer.title}</SheetDescription>
        </SheetHeader>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-5 text-sm leading-5 wrap-anywhere" ref={transcript}>
          <div className="space-y-5" role="log">
            {answer.turns.map((turn, i) => (
              <div className="space-y-5" key={i}>
                <p className="ms-auto max-w-[88%] rounded-xl bg-(--chrome-action-hover) p-3">{turn.question}</p>
                <p>{turn.answer || t.catalog.noResults}</p>
              </div>
            ))}
            {pending && <p className="text-end">{pending}</p>}
            {status}
          </div>
          {listings.length + resources.length > 0 && (
            <section className="space-y-2 pt-4">
              <h3 className="font-semibold">{copy.resources}</h3>
              <ul className="text-(--ui-text-secondary)">
                {listings.map(({ name, kind }, index) => (
                  <li key={kind + index}>
                    {name} · {t.catalog.market.scopes[kind]}
                  </li>
                ))}
                {resources.map(item => (
                  <li key={item.href}>
                    {item.name} · {copy[item.type]}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <div className="p-5">{followUp()}</div>
      </SheetContent>
    </Sheet>
  )
}
