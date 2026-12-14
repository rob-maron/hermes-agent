import type { TeamSkillsTranslations } from './types_team_skills'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

// Hermes Market, the Team Skills directory and the skill sheet, wired into de_catalog.ts as `team`.
export const deTeamSkills: TeamSkillsTranslations = {
  market: {
    subtitle: 'Plugins und Skills aus dem Katalog und Ihrer Organisation durchsuchen.',
    scopes: { all: 'Alle', plugins: 'Plugins', skills: 'Skills' },
    scopesLabel: 'Anzeigen',
    search: 'Plugins und Skills suchen',
    openSearch: 'Suchen',
    closeSearch: 'Suche schließen',
    about: section => `Über ${section}`,
    plugins: 'Plugins',
    pluginsInfo: 'Erweitern Sie Hermes um Modellanbieter, Desktop-Tools und abgeschottete Laufzeitumgebungen.',
    viewAllPlugins: 'Alle Plugins anzeigen',
    officialBy: { before: 'Entwickelt und gepflegt von', after: '.' },
    skills: 'Skills',
    skillsInfo: 'Wiederverwendbare Playbooks und Workflows aus Ihrer Organisation und der Community.',
    teamInfo: 'Geprüfte Skills, die Teammitglieder Ihrer Organisation geteilt haben.',
    viewAllTeam: (organization, count) =>
      `Alle ${organization ? `Skills von ${organization}` : 'Team-Skills'} anzeigen${count === null ? '' : ` (${count})`}`,
    mostInstalled: organization =>
      organization ? `#1 Am häufigsten installiert bei ${organization}` : '#1 Am häufigsten installiert',
    mostUsed: organization =>
      organization ? `#1 Am häufigsten genutzt bei ${organization}` : '#1 Am häufigsten genutzt',
    community: 'Community-Skills',
    communityInfo: 'Beliebte offene Skills, veröffentlicht von der Hermes-Community.',
    viewAllCommunity: 'Alle Community-Skills anzeigen',
    noMatches: query => `Keine Plugins oder Skills entsprechen „${query}“.`
  },
  usage: {
    members: count => plural(count, 'Teammitglied', 'Teammitglieder'),
    installs: count => plural(count, 'Installation', 'Installationen'),
    membersAtLeast: count => `${count}+ Teammitglieder`,
    installsAtLeast: count => `${count}+ Installationen`
  },
  directory: {
    title: 'Team-Skills',
    skillsCrumb: 'Skills',
    views: { yours: 'Ihre Skills', team: 'Team-Skills', community: 'Community' },
    viewsLabel: 'Skills aus',
    subtitle: organization =>
      organization
        ? `Einsatzbereite Skills, geteilt von Teammitgliedern bei ${organization}.`
        : 'Einsatzbereite Skills, geteilt von Ihren Teammitgliedern.',
    share: 'Skill teilen',
    shareChoose: 'Skill zum Teilen auswählen',
    shareEmpty: 'Dieser Agent hat noch keine eigenen Skills zum Teilen.',
    search: 'Skills, Themen oder Teammitglieder suchen',
    installFilterLabel: 'Nach Installation filtern',
    filters: {
      all: 'Alle',
      installed: 'Installiert',
      notInstalled: 'Nicht installiert',
      update: 'Update verfügbar',
      local: 'Lokale Kopie',
      retired: 'Inaktiv'
    },
    allStatuses: 'Alle Status',
    allCategories: 'Alle Kategorien',
    statusChip: status => `Status: ${status}`,
    removeFilter: filter => `Filter entfernen: ${filter}`,
    clearAll: 'Alle entfernen',
    attention: 'Erfordert Ihre Aufmerksamkeit',
    updates: count => plural(count, 'Update verfügbar', 'Updates verfügbar'),
    popular: organization => (organization ? `Beliebt bei ${organization}` : 'Beliebt in Ihrem Team'),
    popularNote: (limit, threshold) => `Top ${limit} nach Installationen (${threshold})`,
    popularUsedNote: (limit, threshold) => `Top ${limit} nach Nutzung (${threshold})`,
    previous: 'Zurück',
    next: 'Weiter',
    allSkills: 'Alle Skills',
    matchingSkills: 'Passende Skills',
    skillCount: count => plural(count, 'Skill', 'Skills'),
    sort: label => `Sortierung: ${label}`,
    sorts: { used: 'Am häufigsten genutzt', installed: 'Am häufigsten installiert', newest: 'Neueste' },
    noMatches: 'Keine Skills entsprechen diesen Filtern.',
    empty: 'Noch keine Team-Skills',
    emptyHint: 'Skills, die Ihre Teammitglieder teilen, erscheinen hier.',
    loadFailed: 'Team-Skills konnten nicht geladen werden.',
    yoursSubtitle: 'Die Skills dieses Agenten. Hier schalten Sie jeden einzeln ein oder aus.'
  },
  categories: {
    title: 'Kategorien',
    find: 'Kategorie suchen…',
    noMatches: 'Keine passenden Kategorien',
    selected: count => `${count} ausgewählt`,
    selectSome: 'Eine oder mehrere auswählen',
    show: count => `${plural(count, 'Skill', 'Skills')} anzeigen`,
    clear: 'Zurücksetzen',
    more: (first, more) => `${first} +${more}`,
    groups: {
      company: 'Unternehmensweit',
      build: 'Entwickeln & ausliefern',
      market: 'Go-to-Market',
      operations: 'Betrieb & Governance',
      other: 'Sonstige'
    },
    areas: {
      allOrg: 'Gesamte Organisation',
      engineering: 'Engineering',
      product: 'Produkt',
      design: 'Design',
      marketing: 'Marketing',
      sales: 'Vertrieb & GTM',
      support: 'Kundensupport',
      finance: 'Finanzen & Betrieb',
      people: 'Personal & HR',
      legal: 'Recht & Sicherheit'
    }
  },
  card: {
    open: name => `${name} öffnen`,
    rank: rank => `#${rank}`,
    you: 'Sie',
    update: version => `Update v${version}`,
    reinstall: 'Neu installieren',
    status: {
      published: 'Veröffentlicht',
      unpublished: 'Zurückgezogen',
      takenDown: 'Gesperrt',
      localCopy: 'Lokale Kopie',
      removed: 'Entfernt',
      pending: 'Ausstehend',
      unavailable: 'Nicht verfügbar'
    },
    installedVersion: version => `Installiert · v${version}`,
    version: version => `v${version}`
  },
  sheet: {
    sharedBy: 'Geteilt von',
    hidden: 'Dieser Skill ist ausgeblendet und für neue Installationen gesperrt.',
    hiddenBy: {
      you: 'Von Ihnen zurückgezogen.',
      author: 'Vom Autor zurückgezogen.',
      admin: 'Von einem Admin zurückgezogen.',
      takenDown: 'Von einem Admin gesperrt.'
    },
    reason: reason => `Grund: „${reason}“`,
    quote: text => `„${text}“`,
    about: 'Info',
    showMore: 'Mehr anzeigen',
    showLess: 'Weniger anzeigen',
    meta: { version: 'Version', published: 'Veröffentlicht', requirements: 'Voraussetzungen', team: 'Team' },
    latest: version => `v${version} (aktuell)`,
    securityChecks: 'Sicherheitsprüfungen',
    passed: count => `${count} bestanden`,
    passedOf: (passed, total) => `${passed} von ${total} bestanden`,
    checkStatus: { passed: 'Bestanden', failed: 'Fehlgeschlagen', unknown: 'Nicht geprüft' },
    versionHistory: 'Versionsverlauf',
    versionCount: count => plural(count, 'Version', 'Versionen'),
    viewing: 'Angezeigt',
    advanced: 'Erweitert',
    advancedNote: 'Technische Details & Quelle',
    contentHash: 'Inhalts-Hash',
    copyHash: 'Inhalts-Hash kopieren',
    activity: 'Aktivität',
    activityCount: count => plural(count, 'Aktivität', 'Aktivitäten'),
    activityKinds: {
      published: 'Veröffentlicht',
      unpublished: 'Zurückgezogen',
      taken_down: 'Gesperrt',
      restored: 'Wiederhergestellt'
    },
    by: name => `von ${name}`,
    byYou: 'von Ihnen',
    byRole: { author: 'vom Autor', admin: 'von einem Admin' },
    install: 'Skill installieren',
    installFor: count => `Für ${count} Agenten installieren`,
    installForAll: 'Für alle Agenten installieren',
    updateTo: version => `Auf v${version} aktualisieren`,
    reinstall: 'Skill neu installieren',
    saveAccess: 'Agentenzugriff speichern',
    uninstall: 'Deinstallieren',
    uninstallAll: 'Bei allen Agenten deinstallieren',
    blocked: status => `Installation gesperrt. Status des Skills: ${status}`,
    unavailableTitle: 'Skill nicht verfügbar',
    unavailableBody:
      'Dieser Skill ist im Verzeichnis Ihrer Organisation nicht mehr verfügbar. Mitglieder können gesperrte Skills und die Gründe einer Sperrung nicht einsehen.',
    close: 'Schließen',
    loadFailed: 'Die Details dieses Skills konnten nicht geladen werden.'
  },
  agents: {
    title: 'Agenten',
    canUse: skill => `Agenten, die ${skill} verwenden können`,
    none: 'Noch keine Agenten ausgewählt',
    choose: 'Agenten auswählen',
    scopedTo: names => `Beschränkt auf: ${names}`,
    count: count => plural(count, 'Agent', 'Agenten'),
    all: 'Alle Agenten',
    applyAll: 'Auf alle Agenten anwenden',
    applyAllHint: 'Alle Agenten, die Sie derzeit haben',
    selectToInstall: 'Wählen Sie vor der Installation mindestens einen Agenten aus.',
    selectToSave: 'Wählen Sie vor dem Speichern mindestens einen Agenten aus.',
    unavailable: 'Team-Skills sind für diesen Agenten nicht verfügbar.',
    checking: 'Wird geprüft…',
    local: 'Hat eine eigene Kopie eines Skills mit diesem Namen.',
    needsReview: 'Muss vor der Installation geprüft werden.',
    failed: (agent, reason) => `${agent}: ${reason}`,
    partial: 'Einige Agenten konnten nicht geändert werden',
    saved: 'Agentenzugriff gespeichert'
  },
  manage: {
    menu: 'Skill verwalten',
    back: 'Zurück zum Skill',
    roles: { author: 'Autor-Aktion', admin: 'Admin-Aktion' },
    by: 'von',
    willBe: 'Dieser Skill wird:',
    recorded: 'Wird im Aktivitätsprotokoll festgehalten',
    cancel: 'Abbrechen',
    steps: {
      unpublish: {
        title: 'Skill zurückziehen',
        body: '',
        effects: ['Aus dem Hauptverzeichnis entfernt.', 'Für neue Installationen gesperrt.'],
        note: 'Bestehende Installationen und der Versionsverlauf bleiben erhalten. Sie können die Verfügbarkeit jederzeit wiederherstellen.',
        reasonLabel: 'Grund für das Zurückziehen',
        reasonPlaceholder: 'z. B. Vorlage wird für die Q4-Kriterien überarbeitet…',
        reasonRequired: 'Zum Zurückziehen dieses Skills ist ein Grund erforderlich',
        confirm: 'Zurückziehen',
        done: 'Skill zurückgezogen'
      },
      takedown: {
        title: 'Skill sperren',
        body: '',
        effects: ['Aus dem Hauptverzeichnis entfernt.', 'Für neue Installationen gesperrt.'],
        note: 'Der Versionsverlauf bleibt zur Nachvollziehbarkeit erhalten. Sie können den Skill wiederherstellen, sobald das Problem behoben ist.',
        reasonLabel: 'Grund für die Sperrung',
        reasonPlaceholder: 'z. B. Legt Zugangsdaten oder private Daten offen…',
        reasonRequired: 'Zum Sperren dieses Skills ist ein Grund erforderlich',
        confirm: 'Sperren',
        done: 'Skill gesperrt'
      },
      restore: {
        title: 'Skill wiederherstellen',
        body: '',
        effects: ['Wieder im Hauptverzeichnis aufgeführt.', 'Für neue Installationen freigegeben.'],
        note: '',
        reasonLabel: 'Grund für die Wiederherstellung',
        reasonPlaceholder: 'z. B. Entwickler hat fest eingetragene Zugangsdaten entfernt',
        reasonRequired: 'Zum Wiederherstellen dieses Skills ist ein Grund erforderlich',
        confirm: 'Wiederherstellen',
        done: 'Skill wiederhergestellt'
      },
      publish: {
        title: 'Skill veröffentlichen',
        body: 'Dieser Skill wird wieder ins Hauptverzeichnis aufgenommen und kann von allen installiert werden.',
        effects: [],
        note: 'Das Aktivitätsprotokoll hält fest, dass er erneut veröffentlicht wurde.',
        reasonLabel: '',
        reasonPlaceholder: '',
        reasonRequired: '',
        confirm: 'Veröffentlichen',
        done: 'Skill veröffentlicht'
      }
    },
    reasonTooLong: 'Dieser Grund ist zu lang. Kürzen Sie ihn und versuchen Sie es erneut.',
    changed: 'Dieser Skill hat sich geändert, während Sie ihn angesehen haben. Hier ist sein aktueller Stand.',
    denied: 'Sie dürfen das bei diesem Skill nicht tun.',
    gone: 'Dieser Skill ist nicht mehr verfügbar.',
    signIn: 'Ihre Anmeldung ist abgelaufen. Melden Sie sich erneut an und versuchen Sie es noch einmal.',
    unavailable: 'Team-Skills sind derzeit nicht erreichbar. Versuchen Sie es gleich noch einmal.',
    failed: 'Das hat nicht geklappt. Versuchen Sie es erneut.'
  }
}
