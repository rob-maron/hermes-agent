import { memoArgs } from '@/lib/memo-args'

import { categoryLabel } from '../catalog/skills-category-groups'
import { TEAM_CATEGORY_GROUPS, type TeamCategory, teamCategory, type TeamCategoryGroup } from '../team/team-categories'
import type { TeamCategoryOption } from '../team/team-filtering'

import type { YourSkill } from './your-skill'

// The agent's own skills file under the categories Team Skills uses (`teamCategory`), so the two
// directories share their filter and the names on their cards. These read `YourSkill`s; Team
// Skills keeps its own over `TeamSkill`s.

/** The category a skill files under: one of the team's ten areas where its folder (or, for a team
 *  skill, the team's listing) plainly names one, else the folder itself, named the way the
 *  Community catalog names its categories: "Autonomous AI Agents", not "Autonomous Ai Agents". */
export function yourCategory(folder: string | null | undefined): TeamCategory | null {
  const category = teamCategory(folder)

  return category && !category.area ? { ...category, title: categoryLabel(category.id) } : category
}

/** The categories the skills carry, grouped as the category filter lists them, each with how many
 *  skills it holds. Empty when no skill has a category. */
export const yourCategoryGroups = memoArgs((skills: YourSkill[]) => {
  const options = new Map<string, TeamCategoryOption>()

  for (const { category } of skills) {
    if (category) {
      const option = options.get(category.id) ?? { category, count: 0 }

      option.count += 1
      options.set(category.id, option)
    }
  }

  const grouped = (group: TeamCategoryGroup) => [...options.values()].filter(option => option.category.group === group)

  return TEAM_CATEGORY_GROUPS.map(group => ({ group, options: grouped(group) })).filter(
    ({ options: rows }) => rows.length
  )
})
