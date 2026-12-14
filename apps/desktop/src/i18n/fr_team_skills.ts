import type { TeamSkillsTranslations } from './types_team_skills'

// French takes the singular for 0 and 1.
const plural = (count: number, one: string, many: string) => `${count} ${count === 0 || count === 1 ? one : many}`

// Hermes Market, the Team Skills directory and the skill sheet, wired into fr_catalog.ts as `team`.
export const frTeamSkills: TeamSkillsTranslations = {
  market: {
    subtitle: 'Parcourez les plugins et les skills du catalogue et de votre organisation.',
    scopes: { all: 'Tout', plugins: 'Plugins', skills: 'Skills' },
    scopesLabel: 'Afficher',
    search: 'Rechercher des plugins et des skills',
    openSearch: 'Rechercher',
    closeSearch: 'Fermer la recherche',
    about: section => `À propos de ${section}`,
    plugins: 'Plugins',
    pluginsInfo: 'Étendez Hermes avec des fournisseurs de modèles, des outils de bureau et des environnements isolés.',
    viewAllPlugins: 'Voir tous les plugins',
    officialBy: { before: 'Conçus et maintenus par', after: '.' },
    skills: 'Skills',
    skillsInfo: 'Des guides et des workflows réutilisables, issus de votre organisation et de la communauté.',
    teamInfo: 'Des skills vérifiés, partagés par les membres de votre organisation.',
    viewAllTeam: (organization, count) =>
      `Voir tous les ${organization ? `skills de ${organization}` : 'skills d’équipe'}${count === null ? '' : ` (${count})`}`,
    mostInstalled: organization =>
      organization ? `N° 1 des installations chez ${organization}` : 'N° 1 des installations',
    mostUsed: organization => (organization ? `N° 1 des utilisations chez ${organization}` : 'N° 1 des utilisations'),
    community: 'Skills de la communauté',
    communityInfo: 'Des skills ouverts et populaires, publiés par la communauté Hermes.',
    viewAllCommunity: 'Voir tous les skills de la communauté',
    noMatches: query => `Aucun plugin ni skill ne correspond à « ${query} ».`
  },
  usage: {
    members: count => plural(count, 'collègue', 'collègues'),
    installs: count => plural(count, 'installation', 'installations'),
    membersAtLeast: count => `${count}+ collègues`,
    installsAtLeast: count => `${count}+ installations`
  },
  directory: {
    title: 'Skills d’équipe',
    skillsCrumb: 'Skills',
    views: { yours: 'Vos skills', team: 'Skills d’équipe', community: 'Communauté' },
    viewsLabel: 'Skills de',
    subtitle: organization =>
      organization
        ? `Des skills prêts à l’emploi, partagés par vos collègues chez ${organization}.`
        : 'Des skills prêts à l’emploi, partagés par vos collègues.',
    share: 'Partager un skill',
    shareChoose: 'Choisissez un skill à partager',
    shareEmpty: 'Cet agent n’a pas encore de skill à lui à partager.',
    search: 'Rechercher des skills, des sujets ou des collègues',
    installFilterLabel: 'Filtrer par installation',
    filters: {
      all: 'Tous',
      installed: 'Installés',
      notInstalled: 'Non installés',
      update: 'Mise à jour disponible',
      local: 'Copie locale',
      retired: 'Retirés'
    },
    allStatuses: 'Tous les statuts',
    allCategories: 'Toutes les catégories',
    statusChip: status => `Statut : ${status}`,
    removeFilter: filter => `Retirer le filtre : ${filter}`,
    clearAll: 'Tout effacer',
    attention: 'À traiter',
    updates: count => plural(count, 'mise à jour disponible', 'mises à jour disponibles'),
    popular: organization => (organization ? `Populaires chez ${organization}` : 'Populaires dans votre équipe'),
    popularNote: (limit, threshold) => `Les ${limit} plus installés (${threshold})`,
    popularUsedNote: (limit, threshold) => `Les ${limit} plus utilisés (${threshold})`,
    previous: 'Précédent',
    next: 'Suivant',
    allSkills: 'Tous les skills',
    matchingSkills: 'Skills correspondants',
    skillCount: count => plural(count, 'skill', 'skills'),
    sort: label => `Tri : ${label}`,
    sorts: { used: 'Les plus utilisés', installed: 'Les plus installés', newest: 'Les plus récents' },
    noMatches: 'Aucun skill ne correspond à ces filtres.',
    empty: 'Aucun skill d’équipe pour l’instant',
    emptyHint: 'Les skills partagés par vos collègues apparaîtront ici.',
    loadFailed: 'Impossible de charger les skills d’équipe.',
    yoursSubtitle: 'Les skills de cet agent. Activez ou désactivez chacun ici.'
  },
  categories: {
    title: 'Catégories',
    find: 'Rechercher une catégorie…',
    noMatches: 'Aucune catégorie correspondante',
    selected: count => plural(count, 'sélectionnée', 'sélectionnées'),
    selectSome: 'Sélectionnez-en une ou plusieurs',
    show: count => `Afficher ${plural(count, 'skill', 'skills')}`,
    clear: 'Effacer',
    more: (first, more) => `${first} +${more}`,
    groups: {
      company: 'Toute l’entreprise',
      build: 'Concevoir et livrer',
      market: 'Mise sur le marché',
      operations: 'Opérations et gouvernance',
      other: 'Autres'
    },
    areas: {
      allOrg: 'Toute l’organisation',
      engineering: 'Ingénierie',
      product: 'Produit',
      design: 'Design',
      marketing: 'Marketing',
      sales: 'Ventes et GTM',
      support: 'Support client',
      finance: 'Finance et opérations',
      people: 'Personnel et RH',
      legal: 'Juridique et sécurité'
    }
  },
  card: {
    open: name => `Ouvrir ${name}`,
    rank: rank => `#${rank}`,
    you: 'Vous',
    update: version => `Mettre à jour vers v${version}`,
    reinstall: 'Réinstaller',
    status: {
      published: 'Publié',
      unpublished: 'Dépublié',
      takenDown: 'Retiré',
      localCopy: 'Copie locale',
      removed: 'Supprimé',
      pending: 'En attente',
      unavailable: 'Indisponible'
    },
    installedVersion: version => `Installé · v${version}`,
    version: version => `v${version}`
  },
  sheet: {
    sharedBy: 'Partagé par',
    hidden: 'Ce skill est masqué et fermé aux nouvelles installations.',
    hiddenBy: {
      you: 'Dépublié par vous.',
      author: 'Dépublié par son auteur.',
      admin: 'Dépublié par un administrateur.',
      takenDown: 'Retiré par un administrateur.'
    },
    reason: reason => `Motif : « ${reason} »`,
    quote: text => `« ${text} »`,
    about: 'À propos',
    showMore: 'Afficher plus',
    showLess: 'Afficher moins',
    meta: { version: 'Version', published: 'Publié', requirements: 'Prérequis', team: 'Équipe' },
    latest: version => `v${version} (la plus récente)`,
    securityChecks: 'Contrôles de sécurité',
    passed: count => plural(count, 'réussi', 'réussis'),
    passedOf: (passed, total) => `${passed} réussis sur ${total}`,
    checkStatus: { passed: 'Réussi', failed: 'Échoué', unknown: 'Non vérifié' },
    versionHistory: 'Historique des versions',
    versionCount: count => plural(count, 'version', 'versions'),
    viewing: 'Affichée',
    advanced: 'Avancé',
    advancedNote: 'Détails techniques et source',
    contentHash: 'Empreinte du contenu',
    copyHash: 'Copier l’empreinte du contenu',
    activity: 'Activité',
    activityCount: count => plural(count, 'activité', 'activités'),
    activityKinds: {
      published: 'Publié',
      unpublished: 'Dépublié',
      taken_down: 'Retiré',
      restored: 'Restauré'
    },
    by: name => `par ${name}`,
    byYou: 'par vous',
    byRole: { author: 'par son auteur', admin: 'par un administrateur' },
    install: 'Installer le skill',
    installFor: count => `Installer pour ${plural(count, 'agent', 'agents')}`,
    installForAll: 'Installer pour tous les agents',
    updateTo: version => `Mettre à jour vers v${version}`,
    reinstall: 'Réinstaller le skill',
    saveAccess: 'Enregistrer l’accès des agents',
    uninstall: 'Désinstaller',
    uninstallAll: 'Désinstaller de tous les agents',
    blocked: status => `Installation bloquée. Statut du skill : ${status}`,
    unavailableTitle: 'Skill indisponible',
    unavailableBody:
      'Ce skill n’est plus disponible dans l’annuaire de votre organisation. Les membres ne peuvent voir ni les skills retirés ni les motifs de leur retrait.',
    close: 'Fermer',
    loadFailed: 'Impossible de charger les détails de ce skill.'
  },
  agents: {
    title: 'Agents',
    canUse: skill => `Agents qui peuvent utiliser ${skill}`,
    none: 'Aucun agent sélectionné pour l’instant',
    choose: 'Choisir des agents',
    scopedTo: names => `Limité à : ${names}`,
    count: count => plural(count, 'agent', 'agents'),
    all: 'Tous les agents',
    applyAll: 'Appliquer à tous les agents',
    applyAllHint: 'Tous les agents que vous avez aujourd’hui',
    selectToInstall: 'Sélectionnez au moins un agent avant d’installer.',
    selectToSave: 'Sélectionnez au moins un agent avant d’enregistrer.',
    unavailable: 'Les skills d’équipe ne sont pas disponibles pour cet agent.',
    checking: 'Vérification…',
    local: 'Possède sa propre copie d’un skill de ce nom.',
    needsReview: 'Doit être examiné avant de pouvoir être installé.',
    failed: (agent, reason) => `${agent} : ${reason}`,
    partial: 'Certains agents n’ont pas pu être modifiés',
    saved: 'Accès des agents enregistré'
  },
  manage: {
    menu: 'Gérer le skill',
    back: 'Retour au skill',
    roles: { author: 'Action de l’auteur', admin: 'Action d’administrateur' },
    by: 'par',
    willBe: 'Ce skill sera :',
    recorded: 'Consigné dans le journal d’activité',
    cancel: 'Annuler',
    steps: {
      unpublish: {
        title: 'Dépublier le skill',
        body: '',
        effects: ['Retiré de l’annuaire principal.', 'Fermé aux nouvelles installations.'],
        note: 'Les installations existantes et l’historique des versions sont conservés. Vous pouvez rétablir sa disponibilité à tout moment.',
        reasonLabel: 'Motif de la dépublication',
        reasonPlaceholder: 'p. ex. Mise à jour du modèle pour la grille du 4ᵉ trimestre…',
        reasonRequired: 'Un motif est requis pour dépublier ce skill',
        confirm: 'Dépublier',
        done: 'Skill dépublié'
      },
      takedown: {
        title: 'Retirer le skill',
        body: '',
        effects: ['Retiré de l’annuaire principal.', 'Fermé aux nouvelles installations.'],
        note: 'L’historique des versions est conservé à des fins d’audit. Vous pourrez restaurer le skill une fois le problème résolu.',
        reasonLabel: 'Motif du retrait',
        reasonPlaceholder: 'p. ex. Expose des identifiants ou des données privées…',
        reasonRequired: 'Un motif est requis pour retirer ce skill',
        confirm: 'Retirer',
        done: 'Skill retiré'
      },
      restore: {
        title: 'Restaurer le skill',
        body: '',
        effects: ['Remis dans l’annuaire principal.', 'Rouvert aux nouvelles installations.'],
        note: '',
        reasonLabel: 'Motif de la restauration',
        reasonPlaceholder: 'p. ex. Le développeur a retiré les identifiants codés en dur',
        reasonRequired: 'Un motif est requis pour restaurer ce skill',
        confirm: 'Restaurer',
        done: 'Skill restauré'
      },
      publish: {
        title: 'Publier le skill',
        body: 'Ce skill reviendra dans l’annuaire principal et tous les utilisateurs pourront l’installer.',
        effects: [],
        note: 'Le journal d’activité consigne qu’il a été publié de nouveau.',
        reasonLabel: '',
        reasonPlaceholder: '',
        reasonRequired: '',
        confirm: 'Publier',
        done: 'Skill publié'
      }
    },
    reasonTooLong: 'Ce motif est trop long. Raccourcissez-le, puis réessayez.',
    changed: 'Ce skill a changé pendant que vous le consultiez. Voici son état le plus récent.',
    denied: 'Vous n’êtes pas autorisé à faire cela sur ce skill.',
    gone: 'Ce skill n’est plus disponible.',
    signIn: 'Votre connexion a expiré. Reconnectez-vous, puis réessayez.',
    unavailable: 'Les skills d’équipe sont injoignables pour le moment. Réessayez dans un instant.',
    failed: 'L’opération n’a pas abouti. Réessayez.'
  }
}
