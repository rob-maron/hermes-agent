import type { TeamSkillsArea, TeamSkillsTranslations } from '@/i18n/types_team_skills'
import type { PixelIconName } from '@/lib/pixel-icon-registry'

export type TeamCategoryGroup = keyof TeamSkillsTranslations['categories']['groups']

/** A team skill's category as the directory files it: one of the ten areas, or the source's own
 *  slug under "Other". A source sends a free-text slug (the author's skills folder), so only slugs
 *  that plainly name an area are mapped to one. */
export interface TeamCategory {
  /** The filter's key: the area, or the slug as the source sent it. */
  id: string
  area: TeamSkillsArea | null
  /** The slug in title case, for a category outside the ten areas. */
  title: string
  icon: PixelIconName
  group: TeamCategoryGroup
}

/** The icon badge of a skill with no category, and of a category outside the ten areas. */
export const TEAM_CATEGORY_ICON: PixelIconName = 'icon-category'

const AREAS: Record<TeamSkillsArea, { group: TeamCategoryGroup; icon: PixelIconName; slugs: string[] }> = {
  allOrg: { group: 'company', icon: 'globe', slugs: ['all-org', 'org', 'company', 'company-wide', 'general'] },
  engineering: {
    group: 'build',
    icon: 'code',
    slugs: ['engineering', 'eng', 'software-engineering', 'development']
  },
  product: { group: 'build', icon: 'box', slugs: ['product', 'product-management', 'pm'] },
  design: { group: 'build', icon: 'colors-swatch', slugs: ['design', 'ux', 'ui'] },
  marketing: { group: 'market', icon: 'flag', slugs: ['marketing', 'growth'] },
  sales: { group: 'market', icon: 'chart-line', slugs: ['sales', 'gtm', 'sales-gtm', 'go-to-market'] },
  support: {
    group: 'market',
    icon: 'headphone',
    slugs: ['support', 'customer-support', 'cs', 'customer-success']
  },
  finance: { group: 'operations', icon: 'coins', slugs: ['finance', 'finance-ops', 'accounting'] },
  people: {
    group: 'operations',
    icon: 'users',
    slugs: ['people', 'hr', 'people-hr', 'human-resources', 'recruiting']
  },
  legal: {
    group: 'operations',
    icon: 'shield',
    slugs: ['legal', 'security', 'legal-security', 'compliance']
  }
}

/** The areas in the order the filter lists them, group by group. */
export const TEAM_AREAS = Object.keys(AREAS) as TeamSkillsArea[]

export const TEAM_CATEGORY_GROUPS: TeamCategoryGroup[] = ['company', 'build', 'market', 'operations', 'other']

const AREA_BY_SLUG = new Map(TEAM_AREAS.flatMap(area => AREAS[area].slugs.map(slug => [slug, area] as const)))

/** `Sales & GTM`, `sales_gtm` and `sales-gtm` are one slug. */
const slugOf = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** A slug or a slug-style name as words: `incident-postmortem` reads "Incident Postmortem". Text
 *  that already has spaces or capitals is the author's own wording and is kept. */
export function titleCase(value: string): string {
  if (!/^[a-z0-9]+(?:[-_.][a-z0-9]+)*$/.test(value)) {
    return value
  }

  return value
    .split(/[-_.]/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/** The category a source's slug files under; null when the row has none. */
export function teamCategory(value: string | null | undefined): TeamCategory | null {
  const slug = slugOf(value ?? '')

  if (!slug || slug === 'uncategorized') {
    return null
  }

  const area = AREA_BY_SLUG.get(slug) ?? null

  return area
    ? { area, group: AREAS[area].group, icon: AREAS[area].icon, id: area, title: '' }
    : { area: null, group: 'other', icon: TEAM_CATEGORY_ICON, id: slug, title: titleCase(slug) }
}

/** The category's name: the area's, or the source's own slug as words. */
export const teamCategoryLabel = (category: TeamCategory, areas: Record<TeamSkillsArea, string>) =>
  category.area ? areas[category.area] : category.title
