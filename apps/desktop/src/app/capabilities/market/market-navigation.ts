import { type ReactNode, useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router'

import type { MarketSkillsView } from '../catalog/skills-view'
import { SKILLS_VIEW_PARAM } from '../catalog/store'

/** What Hermes Market shows: its overview of both catalogs, or one of them. */
export type MarketScope = 'all' | 'plugins' | 'skills'

export interface MarketNavigation {
  show: (scope: MarketScope) => void
  showPlugins: () => void
  /** The Skills directory, on the public catalog or on the team's skills. */
  showSkills: (view: MarketSkillsView) => void
}

/** How the Skills tab frames itself inside Hermes Market (redesign). */
export interface SkillsMarket {
  /** The overview's Skills sections, or the Skills directory. */
  mode: 'overview' | 'directory'
  navigation: MarketNavigation
  /** The market header's search, which filters the overview's sections. */
  query: string
  /** The agent installs go to, for a catalog view's tools bar. */
  scope?: ReactNode
}

/** Moves between the market's views. One navigation writes both the scope and the Skills view, so a
 *  link from the overview lands on the right directory view; like every tab switch it replaces the
 *  history entry. */
export function useMarketNavigation(): MarketNavigation {
  const { hash, pathname, search } = useLocation()
  const navigate = useNavigate()

  return useMemo(() => {
    const go = (scope: MarketScope, view?: MarketSkillsView) => {
      const params = new URLSearchParams(search)

      // The URL names only what differs from the defaults: the overview, and the team's skills.
      if (scope === 'all') {
        params.delete('tab')
      } else {
        params.set('tab', scope)
      }

      if (view === 'discover') {
        params.set(SKILLS_VIEW_PARAM, view)
      } else {
        params.delete(SKILLS_VIEW_PARAM)
      }

      const next = params.toString()

      void navigate({ hash, pathname, search: next ? `?${next}` : '' }, { replace: true })
    }

    return {
      show: scope => go(scope),
      showPlugins: () => go('plugins'),
      showSkills: view => go('skills', view)
    }
  }, [hash, navigate, pathname, search])
}
