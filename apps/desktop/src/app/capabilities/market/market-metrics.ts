import { atom } from 'nanostores'
import { useEffect, useRef } from 'react'

import { captureIaRecorder, observeIaState, recordIaAction } from '@/store/ia-metrics'
import type { IA_ACTIONS, IaAction } from '@/store/ia-metrics-contract'

import type { MarketShelf } from './market-overview'

type MarketEvent = (typeof IA_ACTIONS.market)[number]

export type MarketImpression = IaAction

export function marketAction(event: MarketEvent, via: 'click' | 'menu' | 'state' = 'click') {
  recordIaAction(`ia.market.${event}`, via)
}

// A visit only counts if it is still current when the consent gate opens.
export function useMarketState(event: MarketEvent | null) {
  useEffect(() => {
    if (!event) {
      return
    }
    const visible = atom(false)
    const stop = observeIaState(`ia.market.${event}`, visible, new Set())
    const update = () => visible.set(!document.hidden)
    document.addEventListener('visibilitychange', update)
    queueMicrotask(update)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', update)
    }
  }, [event])
}

/** One terminal result per intentional action, attributed to the owner who started it. */
export function previewResult(kind: 'install' | 'update') {
  const record = captureIaRecorder()
  let complete = false
  return (result: 'success' | 'failure' | 'cancel') => {
    if (complete || !['success', 'failure', 'cancel'].includes(result)) {
      return
    }
    complete = true
    record(`ia.market.${kind}_preview_${result}`)
  }
}

export function useShelfVisibility<T extends HTMLElement = HTMLHeadingElement>(
  seen: Set<MarketImpression>,
  shelf: MarketShelf | 'preview'
) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const heading = ref.current
    const action = `ia.market.visible_${shelf}` as const
    if (!heading || seen.has(action) || typeof IntersectionObserver === 'undefined') {
      return
    }
    let visible = false
    const holds = atom(false)
    const stop = observeIaState(action, holds, seen)
    const update = () => holds.set(visible && !document.hidden)
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.boundingClientRect.height > 0 && entry.isIntersecting && entry.intersectionRatio >= 0.5
        update()
      },
      { threshold: 0.5 }
    )
    observer.observe(heading)
    document.addEventListener('visibilitychange', update)
    return () => {
      stop()
      observer.disconnect()
      document.removeEventListener('visibilitychange', update)
    }
  }, [shelf, seen])
  return ref
}
