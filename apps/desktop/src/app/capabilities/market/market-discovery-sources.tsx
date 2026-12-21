import { type ReactNode, useCallback, useLayoutEffect, useMemo, useState } from 'react'

import { profileScopeKey, type ResolvedOwner } from '@/api/client'
import { ContribBoundary } from '@/contrib/react/boundary'
import type { MarketSkillsTabData, MarketSkillPreview as Preview } from '@/sdk/plugin-contract'

import { type CatalogEntry, parseCatalog } from '../catalog/catalog-data'
import { useSkillsTabs } from '../catalog/skills-view'

interface Source {
  id: string
  slot: string
  limit?: number
  label: string
  byline: string
  component: NonNullable<MarketSkillsTabData['discover']>
}

export interface SkillSource {
  id: string
  label: string
  entries: PreviewEntry[]
}

export interface PreviewEntry extends CatalogEntry {
  byline: string
  preview: Preview
}

export function isPreview(entry: CatalogEntry): entry is PreviewEntry {
  return 'preview' in entry
}

// Only the searchable fields enter the catalog matcher. These rows stay out of shared caches.
function sourceRows(id: string, label: string, byline: string, items: Preview[]): SkillSource {
  const valid = new Map<string, Preview>()
  if (Array.isArray(items)) {
    for (const item of items) {
      if (
        typeof item?.id === 'string' &&
        item.id.trim() &&
        typeof item.name === 'string' &&
        item.name.trim() &&
        typeof item.open === 'function'
      ) {
        valid.set(item.id, item)
      }
    }
  }
  const entries = parseCatalog(
    'skills',
    Array.from(valid.values(), item => ({
      name: item.name,
      identifier: item.id,
      source: id,
      author: item.author,
      description: item.description,
      category: typeof item.category === 'string' ? item.category.toLowerCase() : undefined,
      categoryLabel: item.category
    }))
  )
  return {
    id,
    label,
    entries: entries.map(entry => ({ ...entry, preview: valid.get(entry.identifier)!, byline }))
  }
}

type Update = (key: string, value: SkillSource | null) => void

function SourceMount({ source, update, profile }: { source: Source; update: Update; profile: ResolvedOwner }) {
  const { id, slot, label, byline, component: Provider } = source
  // Keep the setter local. A late response from an unmounted provider cannot republish private rows.
  const [items, publish] = useState<Preview[]>([])
  useLayoutEffect(() => {
    update(slot, sourceRows(id, label, byline, items))
  }, [byline, id, items, label, slot, update])
  useLayoutEffect(() => () => update(slot, null), [slot, update])
  return <Provider limit={source.limit} profile={profile} publish={publish} />
}

export function useDiscoverySources(profile: ResolvedOwner, limit?: number) {
  const tabs = useSkillsTabs()
  const [active, setActive] = useState(new Map<string, SkillSource>())
  const update = useCallback<Update>(
    (key, value) =>
      setActive(current => {
        if (!value && !current.has(key)) {
          return current
        }
        const next = new Map(current)
        if (value) {
          next.set(key, value)
        } else {
          next.delete(key)
        }
        return next
      }),
    []
  )
  return useMemo(() => {
    const providers: ReactNode[] = []
    const sources: SkillSource[] = []
    for (const { id, key, data, label } of tabs) {
      const tab = data as MarketSkillsTabData | undefined
      if (key == null || typeof tab?.discover !== 'function') {
        continue
      }
      const sharedBy = (typeof tab.sharedBy === 'string' && tab.sharedBy.trim()) || label
      const byline = (typeof tab.label === 'string' && tab.label.trim()) || sharedBy
      const slot = `${key}:${profileScopeKey(profile)}`
      const source = { id, slot, label: sharedBy, byline, component: tab.discover, limit }
      providers.push(
        <ContribBoundary id={id} key={slot} variant="chip">
          <SourceMount profile={profile} source={source} update={update} />
        </ContribBoundary>
      )
      const ready = active.get(slot)
      if (ready?.entries.length) {
        sources.push(ready)
      }
    }
    return { providers, sources }
  }, [active, limit, profile, tabs, update])
}
