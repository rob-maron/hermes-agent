import type { MarketTranslations } from './en_market'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

export const esMarket: MarketTranslations = {
  subtitle: 'Descubre habilidades que enseñan nuevas tareas a tu agente y plugins que añaden herramientas a Hermes.',
  home: {
    prompt: '¿Con qué te gustaría que te ayudara una habilidad o un plugin?',
    more: 'Más',
    moreFilters: 'Más filtros',
    sharedBy: 'Compartido por',
    backToFilters: 'Volver a los filtros',
    installation: 'Instalación',
    any: 'Todas',
    tier: 'Nivel del plugin',
    source: 'Origen de la habilidad',
    localSearch: 'Búsqueda local en el catálogo',
    conversation: 'Búsqueda en el mercado',
    sidebar: 'Abrir en la barra lateral',
    followUp: 'Haz otra pregunta…',
    resources: 'Recursos de esta búsqueda',
    notice: 'La búsqueda envía tu pregunta y los resultados públicos al modelo configurado.',
    thinking: 'Buscando en el catálogo…',
    blocked: 'Tu organización bloquea este modelo. Puedes seguir buscando localmente.',
    failed: 'La búsqueda inteligente no está disponible. La búsqueda local sigue funcionando.',
    assetTool: (medium, name) => `Para crear recursos de ${medium}, prueba ${name}.`,
    resultsFor: title => `Resultados para ${title}`,
    viewSkill: 'Ver habilidad',
    viewPlugin: 'Ver plugin',
    tool: 'Herramienta',
    server: 'Servidor MCP',
    connector: 'Conector',
    viewTool: 'Ver herramientas',
    viewMcp: 'Ver MCP',
    viewConnector: 'Ver conector',
    quality: 'Mejoras para el día a día',
    qualityInfo: 'Descubre herramientas, atajos y opciones de personalización.',
    community: 'Plugins de la comunidad y verificados',
    communityInfo: 'Explora plugins de la comunidad y de desarrolladores verificados.',
    submit: '¿Quieres enviar un plugin o una habilidad?',
    seeSkills: 'Ver habilidades'
  },
  scopes: { all: 'Todo', plugins: 'Plugins', skills: 'Skills' },
  scopesLabel: 'Mostrar',
  openSearch: 'Buscar',
  types: { skill: 'Skill', plugin: 'Plugin' },
  by: name => `de ${name}`,
  examples: {
    email: 'Encontrar correos que necesitan respuesta',
    test: 'Averiguar por qué falla una prueba',
    sources: 'Buscar fuentes que respalden una afirmación',
    notes: 'Organizar mis notas de Obsidian',
    chat: 'Encontrar algo de un chat anterior',
    model: 'Crear un modelo 3D en Blender'
  },
  skillsInfo: 'Tareas reutilizables compartidas contigo o publicadas por la comunidad de Hermes.',
  community: 'Skills de la comunidad',
  communityInfo: 'Skills abiertas y populares publicadas por la comunidad de Hermes.',
  noMatches: query => `Ningún plugin ni skill coincide con «${query}».`,
  directory: {
    views: { yours: 'Tus skills', community: 'Comunidad' },
    viewsLabel: 'Skills de',
    yoursSubtitle: 'Las skills que tiene este agente. Activa o desactiva cada una aquí.'
  },
  yours: {
    originLabel: 'Filtrar por el origen de la skill',
    own: 'Tuyas',
    all: 'Todas',
    removeFilter: filter => `Quitar filtro: ${filter}`,
    clearAll: 'Borrar todo',
    allSkills: 'Todas las skills',
    matchingSkills: 'Skills que coinciden',
    skillCount: count => plural(count, 'skill', 'skills'),
    sort: label => `Orden: ${label}`,
    sorts: { used: 'Más usadas', name: 'Nombre' },
    noMatches: 'Ninguna skill coincide con esos filtros.',
    empty: 'Aún no hay skills',
    emptyHint: 'Aquí aparecen las skills que aprende este agente y las que añades tú.',
    open: name => `Abrir ${name}`
  },
  categories: {
    find: 'Buscar una categoría…',
    noMatches: 'Ninguna categoría coincide',
    selected: count => plural(count, 'seleccionada', 'seleccionadas'),
    selectSome: 'Selecciona una o varias',
    show: count => `Mostrar ${plural(count, 'skill', 'skills')}`,
    clear: 'Borrar'
  }
}
