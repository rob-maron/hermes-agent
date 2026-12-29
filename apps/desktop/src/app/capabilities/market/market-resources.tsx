import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { Link } from 'react-router'

import { CONNECTIONS_ROUTE, SETTINGS_ROUTE } from '@/app/routes'
import { Codicon } from '@/components/ui/codicon'
import { getApiRequestConnection, type ProfileScope, profileScopeKey } from '@/hermes'
import { useI18n } from '@/i18n'

import { toolsetDisplayLabel } from '../../settings/helpers'
import { searchText } from '../catalog/catalog-data'
import { bestCatalogMatches } from '../catalog/catalog-query'
import { connectorsCatalogQueryKey } from '../connectors/data/keys'
import { connectorCatalog, listMcpServers } from '../connectors/data/rpc'
import { useToolsetsQuery } from '../toolsets/toolsets-data'

import { marketAction } from './market-metrics'

// These sources can include private configurations. Match them on device and build only
// internal links from the selected profile. The model never sees them or supplies a URL.
export function useMarketResources(profile: ProfileScope, terms?: string[]) {
  const enabled = Boolean(terms)
  const { data: tools } = useToolsetsQuery(profile, enabled)
  const { data: apps } = useQuery({
    enabled,
    queryKey: connectorsCatalogQueryKey(profile),
    queryFn: () => connectorCatalog(profile),
    retry: false,
    staleTime: 60_000
  })
  const { data: servers } = useQuery({
    enabled,
    queryKey: ['market-servers', profileScopeKey(profile)],
    queryFn: async () =>
      (await listMcpServers(profile)).servers.map(({ name, description }) => ({ name, description })),
    retry: false,
    gcTime: 0,
    staleTime: 60_000
  })
  const connection =
    (profile && typeof profile === 'object' ? profile.connectionId : getApiRequestConnection()) || 'local'
  const agentProfile = (typeof profile === 'string' ? profile : profile?.profile) || 'default'

  return useMemo(() => {
    if (!terms) {
      return []
    }
    const scope = { agentProfile, connection }
    function resource(type: 'tool' | 'server' | 'connector', id: string, name: string, description: string) {
      const href =
        type === 'tool'
          ? SETTINGS_ROUTE + '?' + new URLSearchParams({ ...scope, panel: 'capabilities', tab: 'toolsets' }).toString()
          : CONNECTIONS_ROUTE + '?' + new URLSearchParams({ ...scope, [type]: id }).toString()
      return {
        type,
        name,
        description,
        href,
        searchNames: [searchText(name)],
        searchMetadata: searchText(id),
        search: searchText([name, id, description].join(' '))
      }
    }
    return [
      ...bestCatalogMatches(
        (tools ?? []).map(t => resource('tool', t.name, toolsetDisplayLabel(t), t.description)),
        terms,
        1,
        'local'
      ),
      ...bestCatalogMatches(
        (servers ?? []).map(s => resource('server', s.name, s.name, s.description ?? '')),
        terms,
        1,
        'local'
      ),
      ...bestCatalogMatches(
        (apps?.connectors ?? []).map(c => resource('connector', c.slug, c.name, c.description)),
        terms,
        2,
        'local'
      )
    ]
  }, [agentProfile, apps, connection, servers, terms, tools])
}

export type MarketResources = ReturnType<typeof useMarketResources>

export function ResourceCards({ items }: { items: MarketResources }) {
  const { t } = useI18n()
  const copy = t.catalog.market.home
  return items.map(({ name, href, description, type }) => (
    <article className="market-tile relative flex min-w-0 flex-col rounded-[10px]" key={href}>
      <div className="market-symbol grid size-8 place-items-center rounded-md">
        <Codicon name={type === 'tool' ? 'tools' : 'plug'} />
      </div>
      <h3 className="mt-3 truncate text-[0.9375rem] leading-5 font-semibold">{name}</h3>
      <p className="line-clamp-2 min-h-8 leading-4 text-(--ui-text-secondary)">{description}</p>
      <div className="text-xs text-(--ui-text-secondary)">{copy[type]}</div>
      <footer className="mt-auto flex items-center justify-end">
        <Link
          className="rounded-md bg-(--market-faint) px-3 py-1.5 after:absolute after:inset-0"
          onClick={() => marketAction('search_resource')}
          to={href}
        >
          {type === 'tool' ? copy.viewTool : type === 'server' ? copy.viewMcp : copy.viewConnector}
        </Link>
      </footer>
    </article>
  ))
}
