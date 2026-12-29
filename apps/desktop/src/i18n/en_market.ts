const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export const enMarket = {
  subtitle: 'Find skills that teach your agent new tasks and plugins that add tools to Hermes.',
  home: {
    prompt: 'What would you like a skill or plugin to help you do?',
    more: 'More',
    moreFilters: 'More filters',
    sharedBy: 'Shared by',
    backToFilters: 'Back to filters',
    installation: 'Installation',
    any: 'Any',
    tier: 'Plugin tier',
    source: 'Skill source',
    localSearch: 'Local catalog search',
    conversation: 'Market search',
    sidebar: 'Open in sidebar',
    followUp: 'Ask a follow-up…',
    resources: 'Resources in this search',
    notice: 'Search sends your question and public results to your configured model.',
    thinking: 'Searching the catalog…',
    blocked: 'Your organization blocks this model. Local search is still available.',
    failed: 'Smart search is unavailable. Local search still works.',
    assetTool: (medium: string, name: string) => `For ${medium} assets, try ${name}.`,
    resultsFor: (title: string) => `Results for ${title}`,
    viewSkill: 'View skill',
    viewPlugin: 'View plugin',
    tool: 'Tool',
    server: 'MCP server',
    connector: 'Connector',
    viewTool: 'View tools',
    viewMcp: 'View MCP',
    viewConnector: 'View connector',
    quality: 'Quality of Life Improvements',
    qualityInfo: 'Find new tools, keyboard shortcuts and ways to customize Hermes.',
    community: 'Community and verified plugins',
    communityInfo: 'Explore plugins from the community and verified developers.',
    submit: 'Looking to submit a plugin or skill?',
    seeSkills: 'See all skills'
  },
  scopes: { all: 'All', plugins: 'Plugins', skills: 'Skills' },
  scopesLabel: 'Show',
  openSearch: 'Search',
  types: { skill: 'Skill', plugin: 'Plugin' },
  by: (name: string) => `by ${name}`,
  /** What the empty search field suggests, one at a time. They are examples, never submitted. */
  examples: {
    email: 'Find emails that need a reply',
    test: 'Figure out why a test is failing',
    sources: 'Find sources to back up a claim',
    notes: 'Organize my Obsidian notes',
    chat: 'Find something from a past chat',
    model: 'Make a 3D model in Blender'
  },
  skillsInfo: 'Repeatable tasks shared with you or published by the Hermes community.',
  community: 'Community Skills',
  communityInfo: 'Popular open skills published by the Hermes community.',
  noMatches: (query: string) => `No plugins or skills match “${query}”.`,
  directory: {
    views: { yours: 'Your skills', community: 'Community' },
    viewsLabel: 'Skills from',
    yoursSubtitle: 'The skills this agent has. Switch each one on or off here.'
  },
  yours: {
    originLabel: 'Filter by where a skill came from',
    own: 'Yours',
    all: 'All',
    removeFilter: (filter: string) => `Remove filter: ${filter}`,
    clearAll: 'Clear all',
    allSkills: 'All skills',
    matchingSkills: 'Matching skills',
    skillCount: (count: number) => plural(count, 'skill', 'skills'),
    sort: (label: string) => `Sort: ${label}`,
    sorts: { used: 'Most used', name: 'Name' },
    noMatches: 'No skills match those filters.',
    empty: 'No skills yet',
    emptyHint: 'Skills this agent learns, and the ones you add, show up here.',
    open: (name: string) => `Open ${name}`
  },
  categories: {
    find: 'Find a category…',
    noMatches: 'No matching categories',
    selected: (count: number) => `${count} selected`,
    selectSome: 'Select one or more',
    show: (count: number) => `Show ${plural(count, 'skill', 'skills')}`,
    clear: 'Clear'
  }
}

export type MarketTranslations = typeof enMarket
