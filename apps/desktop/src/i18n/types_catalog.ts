import type { TeamSkillsTranslations } from './types_team_skills'
import type { YourSkillsTranslations } from './types_your_skills'

export interface CatalogTranslations {
  add: string
  added: string
  discover: string
  featured: string
  explorePlugins: string
  exploreSkills: string
  mostStarred: string
  newest: string
  recentlyUpdated: string
  mostUsed: string
  relevance: string
  updateAvailable: string
  updatesAvailable: (count: number) => string
  alphabetical: string
  sortBy: string
  seeAll: string
  related: string
  tags: string
  screenshots: string
  listView: string
  cardView: string
  installTitle: (name: string) => string
  installDescription: string
  installTo: string
  thisComputer: string
  installing: string
  installComplete: (name: string) => string
  destinationChanged: string
  install: string
  installed: string
  searchSkills: string
  searchCategories: string
  noCategoryMatches: (query: string) => string
  clearSearch: string
  showAllCategories: (count: number) => string
  searchPlugins: string
  allSources: string
  allCategories: string
  about: string
  author: string
  source: string
  category: string
  version: string
  platforms: string
  requires: string
  tools: string
  hooks: string
  middleware: string
  commands: string
  license: string
  addedDate: string
  updatedDate: string
  repository: string
  documentation: string
  noResults: string
  tryAnother: string
  clearFilters: string
  filters: string
  loadFailed: string
  retry: string
  more: string
  pinned: string
  snapshotHint: string
  installHint: string
  results: (count: number) => string
  back: string
  tier: string
  previousSlide: string
  nextSlide: string
  slideOf: (index: number, count: number) => string
  tierLabels: Record<'official' | 'verified' | 'community', string>
  tiers: {
    official: { title: string; blurb: string }
    verified: { title: string; blurb: string }
  }
  moreToExplore: string
  moreToExploreBlurb: string
  skillsFor: (category: string) => string
  discoverKind: (kind: string) => string
  developer: {
    heading: string
    title: string
    pitch: string
    pitchFollowUp: string
    submit: string
    docs: string
  }
  provider: {
    review: (action: string) => string
    confirm: (action: string) => string
    actions: Record<'install' | 'update' | 'uninstall' | 'share', string>
    /** A My skills row's button that offers one of the agent's own skills to a source. */
    shareTo: (source: string) => string
    /** The review's line naming the local skill a share reads from. */
    shareFrom: string
    /** A share review's title, naming the skill being offered. */
    shareTitle: (name: string) => string
    /** Who shared a team skill: a teammate's name, or the signed-in person. */
    sharedBy: (name: string) => string
    sharedByYou: string
    /** A team source's Recommended chip, and the Portal's line under a detail's title when it shows
     *  a newer version than the recommended one, or any other version. */
    recommended: string
    recommendedVersionNewer: (recommended: string, shown: string) => string
    recommendedVersionViewing: (recommended: string, shown: string) => string
    shareVersion: (version: string) => string
    /** A share review's folded list of the files it sends. */
    shareFiles: (count: number) => string
    shareSections: string
    /** A review's title per action; a share's is `shareTitle`. */
    titles: Record<'install' | 'update' | 'uninstall', (name: string) => string>
    acceptAll: (count: number) => string
    /** How many warnings a scan found, and across how many files when more than one. */
    warnings: (count: number, files: number) => string
    managed: string
    loading: string
    empty: string
    signIn: string
    unavailable: string
    incomplete: string
    changed: string
    unknown: string
    recover: string
    setup: string
    more: (source: string) => string
    preview: string
    status: Record<'not_installed' | 'installed' | 'removed' | 'unmanaged_local' | 'pending' | 'unavailable' | 'unknown' | 'completed' | 'failed', string>
  }
  /** Hermes Market's overview, the Team Skills directory and the skill sheet (redesign). */
  team: TeamSkillsTranslations
  /** Hermes Market's "Your skills" directory (redesign). */
  yours: YourSkillsTranslations
  toolsets: {
    mostUsed: string
    mostUsedBlurb: string
    essentials: string
    essentialsBlurb: string
    toolCount: (count: number) => string
    callCount: (count: string, calls: number) => string
    themes: Record<'work' | 'create' | 'recall' | 'connect' | 'more', { label: string; blurb: string }>
  }
}
