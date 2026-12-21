import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'

import type { MarketSkillsView } from '../catalog/skills-view'
import { SKILLS_VIEW_PARAM } from '../catalog/store'

/** What Hermes Market shows: its overview of both catalogs, or one of them. */
export type MarketScope = 'all' | 'plugins' | 'skills'

export type MarketNavigation = (scope: MarketScope, view?: MarketSkillsView) => void

/** Moves between the market's views. One navigation writes both the scope and the Skills view, so a
 *  link from the overview lands on the right directory view; like every tab switch it replaces the
 *  history entry. */
export function useMarketNavigation(): MarketNavigation {
  const { hash, pathname, search } = useLocation()
  const navigate = useNavigate()

  return useCallback(
    (scope: MarketScope, view?: MarketSkillsView) => {
      const params = new URLSearchParams(search)

      // The URL names only what differs from the defaults: the overview, and the view the Skills
      // directory opens on (the agent's own skills).
      if (scope === 'all') {
        params.delete('tab')
      } else {
        params.set('tab', scope)
      }

      if (view && view !== 'yours') {
        params.set(SKILLS_VIEW_PARAM, view)
      } else {
        params.delete(SKILLS_VIEW_PARAM)
      }

      const next = params.toString()

      void navigate({ hash, pathname, search: next ? `?${next}` : '' }, { replace: true })
    },
    [hash, navigate, pathname, search]
  )
}
