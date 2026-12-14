/** "Your skills" in Hermes Market (redesign): the agent's own skills, on the cards and category
 *  tiles Team Skills uses. What it shares with Team Skills (the directory's headings, the card's
 *  open label, the category names) is read from `catalog.team`. */
export interface YourSkillsTranslations {
  /** The directory's search box. */
  search: string
  /** The name of the filter by where a skill came from (yours, the team's, built in). */
  originLabel: string
  sorts: Record<'used' | 'name', string>
  /** The agent has no skills at all. */
  empty: string
  emptyHint: string
  /** On the card of a skill the viewer has already shared with the team. */
  shared: string
}
