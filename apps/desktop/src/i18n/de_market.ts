import type { MarketTranslations } from './en_market'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export const deMarket: MarketTranslations = {
  subtitle:
    'Entdecke Skills, die deinem Agenten neue Aufgaben beibringen, und Plugins, die Hermes um Werkzeuge erweitern.',
  home: {
    prompt: 'Wobei soll dir ein Skill oder Plugin helfen?',
    more: 'Mehr',
    moreFilters: 'Weitere Filter',
    sharedBy: 'Geteilt von',
    backToFilters: 'Zurück zu den Filtern',
    installation: 'Installation',
    any: 'Alle',
    tier: 'Plugin-Stufe',
    source: 'Skill-Quelle',
    localSearch: 'Lokale Katalogsuche',
    conversation: 'Marktsuche',
    sidebar: 'In Seitenleiste öffnen',
    followUp: 'Folgefrage stellen…',
    resources: 'Ressourcen dieser Suche',
    notice: 'Die Suche sendet deine Frage und öffentliche Treffer an dein konfiguriertes Modell.',
    thinking: 'Katalog wird durchsucht…',
    blocked: 'Deine Organisation sperrt dieses Modell. Die lokale Suche bleibt verfügbar.',
    failed: 'Die intelligente Suche ist nicht verfügbar. Die lokale Suche funktioniert weiterhin.',
    assetTool: (medium, name) => `Für ${medium}-Inhalte kannst du ${name} ausprobieren.`,
    resultsFor: title => `Ergebnisse für ${title}`,
    viewSkill: 'Skill ansehen',
    viewPlugin: 'Plugin ansehen',
    tool: 'Werkzeug',
    server: 'MCP-Server',
    connector: 'Konnektor',
    viewTool: 'Werkzeuge ansehen',
    viewMcp: 'MCP ansehen',
    viewConnector: 'Konnektor ansehen',
    quality: 'Alltagshilfen',
    qualityInfo: 'Entdecke Werkzeuge, Tastenkürzel und Anpassungen für Hermes.',
    community: 'Community und verifizierte Plugins',
    communityInfo: 'Plugins der Community und verifizierter Entwickler.',
    submit: 'Plugin oder Skill einreichen?',
    seeSkills: 'Alle Skills'
  },
  scopes: { all: 'Alle', plugins: 'Plugins', skills: 'Skills' },
  scopesLabel: 'Anzeigen',
  openSearch: 'Suchen',
  types: { skill: 'Skill', plugin: 'Plugin' },
  by: name => `von ${name}`,
  examples: {
    email: 'E-Mails finden, die eine Antwort brauchen',
    test: 'Herausfinden, warum ein Test fehlschlägt',
    sources: 'Quellen finden, die eine Aussage belegen',
    notes: 'Meine Obsidian-Notizen ordnen',
    chat: 'Etwas aus einem früheren Chat finden',
    model: 'Ein 3D-Modell in Blender erstellen'
  },
  skillsInfo: 'Wiederholbare Aufgaben, die mit dir geteilt oder von der Hermes-Community veröffentlicht wurden.',
  community: 'Community-Skills',
  communityInfo: 'Beliebte offene Skills, veröffentlicht von der Hermes-Community.',
  noMatches: query => `Keine Plugins oder Skills entsprechen „${query}“.`,
  directory: {
    views: { yours: 'Ihre Skills', community: 'Community' },
    viewsLabel: 'Skills aus',
    yoursSubtitle: 'Die Skills dieses Agenten. Hier schalten Sie jeden einzeln ein oder aus.'
  },
  yours: {
    originLabel: 'Nach Herkunft des Skills filtern',
    own: 'Ihre',
    all: 'Alle',
    removeFilter: filter => `Filter entfernen: ${filter}`,
    clearAll: 'Alle entfernen',
    allSkills: 'Alle Skills',
    matchingSkills: 'Passende Skills',
    skillCount: count => plural(count, 'Skill', 'Skills'),
    sort: label => `Sortierung: ${label}`,
    sorts: { used: 'Am häufigsten genutzt', name: 'Name' },
    noMatches: 'Keine Skills entsprechen diesen Filtern.',
    empty: 'Noch keine Skills',
    emptyHint: 'Skills, die dieser Agent lernt, und solche, die Sie hinzufügen, erscheinen hier.',
    open: name => `${name} öffnen`
  },
  categories: {
    find: 'Kategorie suchen…',
    noMatches: 'Keine passenden Kategorien',
    selected: count => `${count} ausgewählt`,
    selectSome: 'Eine oder mehrere auswählen',
    show: count => `${plural(count, 'Skill', 'Skills')} anzeigen`,
    clear: 'Zurücksetzen'
  }
}
