import './market.css'

import type { ReactNode } from 'react'

import { PageHeader } from '@/app/redesign/page-header'
import { useI18n } from '@/i18n'

import { PageToolsBar } from '../../page-search-shell'

interface SkillsViewProps {
  children: ReactNode
  drilldown: boolean
  own: boolean
  scope?: ReactNode
}

export function MarketSkills({ children, drilldown, own, scope }: SkillsViewProps) {
  const { t } = useI18n()
  const copy = t.catalog.market
  const { views, yoursSubtitle } = copy.directory

  return (
    <>
      {(own || !drilldown) && (
        <PageHeader
          actions={own ? scope : undefined}
          className="skills-directory-header"
          description={own ? yoursSubtitle : copy.communityInfo}
          title={own ? views.yours : copy.community}
        />
      )}
      {own ? children : (
        <PageToolsBar action={scope} hidden={drilldown} title={copy.community}>
          {children}
        </PageToolsBar>
      )}
    </>
  )
}
