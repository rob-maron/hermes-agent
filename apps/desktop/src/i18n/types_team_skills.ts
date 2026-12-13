import type { CatalogManageAction } from '@/types/skill-catalog'

/** One lifecycle step's copy (Unpublish, Take down, Restore, Publish), as the skill sheet shows it. */
export interface TeamSkillsManageStep {
  /** The menu item and the step's title. */
  title: string
  /** What happens to the skill: one sentence (a step that takes no reason), or short lines under
   *  "This skill will be:". One of the two is empty. */
  body: string
  effects: string[]
  /** The small print under the effects. */
  note: string
  /** The reason field's label, placeholder and "required" error; empty for a step that takes none. */
  reasonLabel: string
  reasonPlaceholder: string
  reasonRequired: string
  confirm: string
  /** The notice once the change is made. */
  done: string
}

/** The ten areas the category filter groups a team's skills under. */
export type TeamSkillsArea =
  | 'allOrg'
  | 'engineering'
  | 'product'
  | 'design'
  | 'marketing'
  | 'sales'
  | 'support'
  | 'finance'
  | 'people'
  | 'legal'

/** Hermes Market's one-page overview, the Team Skills directory and the skill sheet (redesign). */
export interface TeamSkillsTranslations {
  market: {
    subtitle: string
    scopes: Record<'all' | 'plugins' | 'skills', string>
    scopesLabel: string
    search: string
    openSearch: string
    closeSearch: string
    /** The label of a section heading's info button. */
    about: (section: string) => string
    plugins: string
    pluginsInfo: string
    viewAllPlugins: string
    /** "Built and maintained by [mark] Nous Research.": the words before and after the name. */
    officialBy: { before: string; after: string }
    skills: string
    skillsInfo: string
    teamInfo: string
    /** `organization` and `count` are absent when the source does not say them. */
    viewAllTeam: (organization: string | null, count: number | null) => string
    mostInstalled: (organization: string | null) => string
    /** The spotlight's lead where the source shows how many teammates use a skill. */
    mostUsed: (organization: string | null) => string
    community: string
    communityInfo: string
    viewAllCommunity: string
    noMatches: (query: string) => string
  }
  /** How many use a skill, worded by what the source counts. */
  usage: {
    members: (count: number) => string
    installs: (count: number) => string
    /** "15+ teammates": the least a skill on the Popular shelf has. */
    membersAtLeast: (count: number) => string
    installsAtLeast: (count: number) => string
  }
  directory: {
    title: string
    skillsCrumb: string
    /** The Skills directory's switch: the agent's own skills, the team's, the public catalog. */
    views: Record<'yours' | 'team' | 'community', string>
    viewsLabel: string
    subtitle: (organization: string | null) => string
    share: string
    shareChoose: string
    shareEmpty: string
    search: string
    installFilterLabel: string
    filters: Record<'all' | 'installed' | 'notInstalled' | 'update' | 'local' | 'retired', string>
    allStatuses: string
    allCategories: string
    statusChip: (status: string) => string
    removeFilter: (filter: string) => string
    clearAll: string
    attention: string
    updates: (count: number) => string
    popular: (organization: string | null) => string
    popularNote: (limit: number, threshold: string) => string
    /** The shelf's note where it is ranked by use, not by installs. */
    popularUsedNote: (limit: number, threshold: string) => string
    previous: string
    next: string
    allSkills: string
    matchingSkills: string
    skillCount: (count: number) => string
    sort: (label: string) => string
    sorts: Record<'used' | 'installed' | 'newest', string>
    noMatches: string
    empty: string
    emptyHint: string
    loadFailed: string
    /** The line under "Your skills". */
    yoursSubtitle: string
    /** The heading over the category tiles, and how many there are. */
    browse: string
    categoryCount: (count: number) => string
    /** The tile and page of the skills that carry no category. */
    uncategorized: string
    /** A search inside one category that finds nothing there: the way to its matches elsewhere. */
    elsewhere: (count: number) => string
  }
  categories: {
    title: string
    find: string
    noMatches: string
    selected: (count: number) => string
    selectSome: string
    show: (count: number) => string
    clear: string
    /** The trigger's label with several chosen: the first and how many more. */
    more: (first: string, more: number) => string
    groups: Record<'company' | 'build' | 'market' | 'operations' | 'other', string>
    areas: Record<TeamSkillsArea, string>
  }
  card: {
    open: (name: string) => string
    rank: (rank: number) => string
    you: string
    update: (version: string) => string
    reinstall: string
    status: Record<
      'published' | 'unpublished' | 'takenDown' | 'localCopy' | 'removed' | 'pending' | 'unavailable',
      string
    >
    installedVersion: (version: string) => string
    version: (version: string) => string
  }
  sheet: {
    sharedBy: string
    hidden: string
    hiddenBy: Record<'you' | 'author' | 'admin' | 'takenDown', string>
    reason: (reason: string) => string
    /** A reason as someone gave it, in the language's quotation marks. */
    quote: (text: string) => string
    about: string
    showMore: string
    showLess: string
    meta: Record<'version' | 'published' | 'requirements' | 'team', string>
    latest: (version: string) => string
    securityChecks: string
    passed: (count: number) => string
    passedOf: (passed: number, total: number) => string
    checkStatus: Record<'passed' | 'failed' | 'unknown', string>
    versionHistory: string
    versionCount: (count: number) => string
    viewing: string
    advanced: string
    advancedNote: string
    contentHash: string
    copyHash: string
    activity: string
    activityCount: (count: number) => string
    activityKinds: Record<'published' | 'unpublished' | 'taken_down' | 'restored', string>
    by: (name: string) => string
    /** The viewer did it. */
    byYou: string
    /** Who did it when the source names no one: "by the author", "by an admin". */
    byRole: Record<'author' | 'admin', string>
    install: string
    installFor: (count: number) => string
    installForAll: string
    updateTo: (version: string) => string
    reinstall: string
    saveAccess: string
    uninstall: string
    uninstallAll: string
    blocked: (status: string) => string
    unavailableTitle: string
    unavailableBody: string
    close: string
    loadFailed: string
  }
  agents: {
    title: string
    canUse: (skill: string) => string
    none: string
    choose: string
    scopedTo: (names: string) => string
    count: (count: number) => string
    all: string
    applyAll: string
    applyAllHint: string
    selectToInstall: string
    selectToSave: string
    unavailable: string
    checking: string
    /** The agent has a skill of this name that the team source does not manage. */
    local: string
    needsReview: string
    failed: (agent: string, reason: string) => string
    partial: string
    saved: string
  }
  manage: {
    menu: string
    back: string
    roles: Record<'author' | 'admin', string>
    /** The word before the author's avatar and name: "{skill} · by {author}". */
    by: string
    willBe: string
    recorded: string
    cancel: string
    steps: Record<CatalogManageAction, TeamSkillsManageStep>
    reasonTooLong: string
    changed: string
    denied: string
    gone: string
    signIn: string
    unavailable: string
    failed: string
  }
}
