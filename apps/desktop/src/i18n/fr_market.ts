import type { MarketTranslations } from './en_market'

const plural = (count: number, one: string, many: string) => `${count} ${count === 0 || count === 1 ? one : many}`

export const frMarket: MarketTranslations = {
  subtitle:
    'Découvrez des compétences qui enseignent de nouvelles tâches à votre agent et des plugins qui ajoutent des outils à Hermes.',
  home: {
    prompt: 'Que souhaitez-vous faire avec une compétence ou un plugin ?',
    more: 'Plus',
    moreFilters: 'Plus de filtres',
    sharedBy: 'Partagé par',
    backToFilters: 'Retour aux filtres',
    installation: 'Installation',
    any: 'Tout',
    tier: 'Niveau du plugin',
    source: 'Source de la compétence',
    localSearch: 'Recherche locale dans le catalogue',
    conversation: 'Recherche sur le marché',
    sidebar: 'Ouvrir dans le volet latéral',
    followUp: 'Poser une autre question…',
    resources: 'Ressources de cette recherche',
    notice: 'La recherche envoie votre question et les résultats publics au modèle configuré.',
    thinking: 'Recherche dans le catalogue…',
    blocked: 'Votre organisation bloque ce modèle. La recherche locale reste disponible.',
    failed: 'La recherche intelligente est indisponible. La recherche locale reste accessible.',
    assetTool: (medium, name) => `Pour créer des contenus ${medium}, essayez ${name}.`,
    resultsFor: title => `Résultats pour ${title}`,
    viewSkill: 'Voir la compétence',
    viewPlugin: 'Voir le plugin',
    tool: 'Outil',
    server: 'Serveur MCP',
    connector: 'Connecteur',
    viewTool: 'Voir les outils',
    viewMcp: 'Voir le MCP',
    viewConnector: 'Voir le connecteur',
    quality: 'Améliorations du quotidien',
    qualityInfo: 'Découvrez des outils, des raccourcis et des options de personnalisation.',
    community: 'Plugins communautaires et vérifiés',
    communityInfo: 'Explorez les plugins de la communauté et des développeurs vérifiés.',
    submit: 'Envie de proposer un plugin ou une compétence ?',
    seeSkills: 'Voir les compétences'
  },
  scopes: { all: 'Tout', plugins: 'Plugins', skills: 'Skills' },
  scopesLabel: 'Afficher',
  openSearch: 'Rechercher',
  types: { skill: 'Skill', plugin: 'Plugin' },
  by: name => `par ${name}`,
  examples: {
    email: 'Trouver les e-mails qui attendent une réponse',
    test: 'Comprendre pourquoi un test échoue',
    sources: 'Trouver des sources pour appuyer une affirmation',
    notes: 'Organiser mes notes Obsidian',
    chat: 'Retrouver un élément d’une ancienne conversation',
    model: 'Créer un modèle 3D dans Blender'
  },
  skillsInfo: 'Tâches réutilisables partagées avec vous ou publiées par la communauté Hermes.',
  community: 'Skills de la communauté',
  communityInfo: 'Des skills ouverts et populaires, publiés par la communauté Hermes.',
  noMatches: query => `Aucun plugin ni skill ne correspond à « ${query} ».`,
  directory: {
    views: { yours: 'Vos skills', community: 'Communauté' },
    viewsLabel: 'Skills de',
    yoursSubtitle: 'Les skills de cet agent. Activez ou désactivez chacun ici.'
  },
  yours: {
    originLabel: 'Filtrer selon la provenance du skill',
    own: 'Les vôtres',
    all: 'Tous',
    removeFilter: filter => `Retirer le filtre : ${filter}`,
    clearAll: 'Tout effacer',
    allSkills: 'Tous les skills',
    matchingSkills: 'Skills correspondants',
    skillCount: count => plural(count, 'skill', 'skills'),
    sort: label => `Tri : ${label}`,
    sorts: { used: 'Les plus utilisés', name: 'Nom' },
    noMatches: 'Aucun skill ne correspond à ces filtres.',
    empty: 'Aucun skill pour le moment',
    emptyHint: 'Les skills que cet agent apprend, et ceux que vous ajoutez, apparaissent ici.',
    open: name => `Ouvrir ${name}`
  },
  categories: {
    find: 'Rechercher une catégorie…',
    noMatches: 'Aucune catégorie correspondante',
    selected: count => plural(count, 'sélectionnée', 'sélectionnées'),
    selectSome: 'Sélectionnez-en une ou plusieurs',
    show: count => `Afficher ${plural(count, 'skill', 'skills')}`,
    clear: 'Effacer'
  }
}
