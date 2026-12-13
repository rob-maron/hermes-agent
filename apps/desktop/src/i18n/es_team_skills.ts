import type { TeamSkillsTranslations } from './types_team_skills'

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`

// Hermes Market, the Team Skills directory and the skill sheet, wired into es_catalog.ts as `team`.
export const esTeamSkills: TeamSkillsTranslations = {
  market: {
    subtitle: 'Explora plugins y skills del catálogo y de tu organización.',
    scopes: { all: 'Todo', plugins: 'Plugins', skills: 'Skills' },
    scopesLabel: 'Mostrar',
    search: 'Buscar plugins y skills',
    openSearch: 'Buscar',
    closeSearch: 'Cerrar búsqueda',
    about: section => `Acerca de ${section}`,
    plugins: 'Plugins',
    pluginsInfo: 'Amplía Hermes con proveedores de modelos, herramientas de escritorio y entornos aislados.',
    viewAllPlugins: 'Ver todos los plugins',
    officialBy: { before: 'Creados y mantenidos por', after: '.' },
    skills: 'Skills',
    skillsInfo: 'Guías y flujos de trabajo reutilizables de tu organización y de la comunidad.',
    teamInfo: 'Skills verificadas que comparten tus compañeros de organización.',
    viewAllTeam: (organization, count) =>
      `Ver todas las ${organization ? `skills de ${organization}` : 'skills del equipo'}${count === null ? '' : ` (${count})`}`,
    mostInstalled: organization =>
      organization ? `N.º 1 en instalaciones en ${organization}` : 'N.º 1 en instalaciones',
    community: 'Skills de la comunidad',
    communityInfo: 'Skills abiertas y populares publicadas por la comunidad de Hermes.',
    viewAllCommunity: 'Ver todas las skills de la comunidad',
    noMatches: query => `Ningún plugin ni skill coincide con «${query}».`
  },
  usage: {
    members: count => plural(count, 'compañero', 'compañeros'),
    installs: count => plural(count, 'instalación', 'instalaciones'),
    membersAtLeast: count => `${count}+ compañeros`,
    installsAtLeast: count => `${count}+ instalaciones`
  },
  directory: {
    title: 'Skills del equipo',
    skillsCrumb: 'Skills',
    views: { community: 'Comunidad', team: 'Skills del equipo' },
    viewsLabel: 'Skills de',
    subtitle: organization =>
      organization
        ? `Skills listas para usar que comparten tus compañeros de ${organization}.`
        : 'Skills listas para usar que comparten tus compañeros.',
    share: 'Compartir skill',
    shareChoose: 'Elige una skill para compartir',
    shareEmpty: 'Este agente aún no tiene skills propias que compartir.',
    search: 'Buscar skills, temas o compañeros',
    installFilterLabel: 'Filtrar por instalación',
    filters: {
      all: 'Todas',
      installed: 'Instaladas',
      notInstalled: 'No instaladas',
      update: 'Actualización disponible',
      local: 'Copia local',
      retired: 'Retiradas'
    },
    allStatuses: 'Todos los estados',
    allCategories: 'Todas las categorías',
    statusChip: status => `Estado: ${status}`,
    removeFilter: filter => `Quitar filtro: ${filter}`,
    clearAll: 'Borrar todo',
    attention: 'Requiere tu atención',
    updates: count => plural(count, 'actualización disponible', 'actualizaciones disponibles'),
    popular: organization => (organization ? `Populares en ${organization}` : 'Populares en tu equipo'),
    popularNote: (limit, threshold) => `Las ${limit} más instaladas (${threshold})`,
    previous: 'Anterior',
    next: 'Siguiente',
    allSkills: 'Todas las skills',
    matchingSkills: 'Skills que coinciden',
    skillCount: count => plural(count, 'skill', 'skills'),
    sort: label => `Orden: ${label}`,
    sorts: { installed: 'Más instaladas', newest: 'Más recientes' },
    noMatches: 'Ninguna skill coincide con esos filtros.',
    empty: 'Aún no hay skills del equipo',
    emptyHint: 'Las skills que compartan tus compañeros aparecerán aquí.',
    loadFailed: 'No se pudieron cargar las skills del equipo.'
  },
  categories: {
    title: 'Categorías',
    find: 'Buscar una categoría…',
    noMatches: 'Ninguna categoría coincide',
    selected: count => plural(count, 'seleccionada', 'seleccionadas'),
    selectSome: 'Selecciona una o varias',
    show: count => `Mostrar ${plural(count, 'skill', 'skills')}`,
    clear: 'Borrar',
    more: (first, more) => `${first} +${more}`,
    groups: {
      company: 'Toda la empresa',
      build: 'Crear y lanzar',
      market: 'Salida al mercado',
      operations: 'Operaciones y gobierno',
      other: 'Otras'
    },
    areas: {
      allOrg: 'Toda la organización',
      engineering: 'Ingeniería',
      product: 'Producto',
      design: 'Diseño',
      marketing: 'Marketing',
      sales: 'Ventas y GTM',
      support: 'Atención al cliente',
      finance: 'Finanzas y operaciones',
      people: 'Personas y RR. HH.',
      legal: 'Legal y seguridad'
    }
  },
  card: {
    open: name => `Abrir ${name}`,
    rank: rank => `#${rank}`,
    you: 'Tú',
    update: version => `Actualizar a v${version}`,
    reinstall: 'Reinstalar',
    status: {
      published: 'Publicada',
      unpublished: 'Despublicada',
      takenDown: 'Retirada',
      localCopy: 'Copia local',
      removed: 'Eliminada',
      pending: 'Pendiente',
      unavailable: 'No disponible'
    },
    installedVersion: version => `Instalada · v${version}`,
    version: version => `v${version}`
  },
  sheet: {
    sharedBy: 'Compartida por',
    hidden: 'Esta skill está oculta y no admite nuevas instalaciones.',
    hiddenBy: {
      you: 'La despublicaste tú.',
      author: 'La despublicó su autor.',
      admin: 'La despublicó un administrador.',
      takenDown: 'La retiró un administrador.'
    },
    reason: reason => `Motivo: «${reason}»`,
    quote: text => `«${text}»`,
    about: 'Acerca de',
    showMore: 'Mostrar más',
    showLess: 'Mostrar menos',
    meta: { version: 'Versión', published: 'Publicada', requirements: 'Requisitos', team: 'Equipo' },
    latest: version => `v${version} (la más reciente)`,
    securityChecks: 'Comprobaciones de seguridad',
    passed: count => plural(count, 'superada', 'superadas'),
    passedOf: (passed, total) => `${passed} de ${total} superadas`,
    checkStatus: { passed: 'Superada', failed: 'Fallida', unknown: 'Sin comprobar' },
    versionHistory: 'Historial de versiones',
    versionCount: count => plural(count, 'versión', 'versiones'),
    viewing: 'En pantalla',
    advanced: 'Avanzado',
    advancedNote: 'Detalles técnicos y código fuente',
    contentHash: 'Hash del contenido',
    copyHash: 'Copiar el hash del contenido',
    activity: 'Actividad',
    activityCount: count => plural(count, 'actividad', 'actividades'),
    activityKinds: {
      published: 'Publicada',
      unpublished: 'Despublicada',
      taken_down: 'Retirada',
      restored: 'Restaurada'
    },
    by: name => `por ${name}`,
    byYou: 'por ti',
    byRole: { author: 'por su autor', admin: 'por un administrador' },
    install: 'Instalar skill',
    installFor: count => `Instalar para ${plural(count, 'agente', 'agentes')}`,
    installForAll: 'Instalar para todos los agentes',
    updateTo: version => `Actualizar a v${version}`,
    reinstall: 'Reinstalar skill',
    saveAccess: 'Guardar acceso de agentes',
    uninstall: 'Desinstalar',
    uninstallAll: 'Desinstalar de todos los agentes',
    blocked: status => `Instalación bloqueada. Estado de la skill: ${status}`,
    unavailableTitle: 'Skill no disponible',
    unavailableBody:
      'Esta skill ya no está disponible en el directorio de tu organización. Los miembros no pueden ver las skills retiradas ni los motivos de su retirada.',
    close: 'Cerrar',
    loadFailed: 'No se pudieron cargar los detalles de esta skill.'
  },
  agents: {
    title: 'Agentes',
    canUse: skill => `Agentes que pueden usar ${skill}`,
    none: 'Aún no hay agentes seleccionados',
    choose: 'Elegir agentes',
    scopedTo: names => `Limitada a: ${names}`,
    count: count => plural(count, 'agente', 'agentes'),
    all: 'Todos los agentes',
    applyAll: 'Aplicar a todos los agentes',
    applyAllHint: 'Todos los agentes que tienes ahora',
    selectToInstall: 'Selecciona al menos un agente antes de instalar.',
    selectToSave: 'Selecciona al menos un agente antes de guardar.',
    unavailable: 'Las skills del equipo no están disponibles para este agente.',
    checking: 'Comprobando…',
    local: 'Tiene su propia copia de una skill con este nombre.',
    needsReview: 'Requiere una revisión antes de poder instalarse.',
    failed: (agent, reason) => `${agent}: ${reason}`,
    partial: 'No se pudo cambiar algunos agentes',
    saved: 'Acceso de agentes guardado'
  },
  manage: {
    menu: 'Gestionar skill',
    back: 'Volver a la skill',
    roles: { author: 'Acción del autor', admin: 'Acción de administrador' },
    by: 'por',
    willBe: 'Esta skill quedará:',
    recorded: 'Se anota en el registro de actividad',
    cancel: 'Cancelar',
    steps: {
      unpublish: {
        title: 'Despublicar skill',
        body: '',
        effects: ['Fuera del directorio principal.', 'Bloqueada para nuevas instalaciones.'],
        note: 'Las instalaciones existentes y el historial de versiones se conservan. Puedes restablecer la disponibilidad cuando quieras.',
        reasonLabel: 'Motivo de la despublicación',
        reasonPlaceholder: 'p. ej., Actualizando la plantilla para los criterios del cuarto trimestre…',
        reasonRequired: 'Hace falta un motivo para despublicar esta skill',
        confirm: 'Despublicar',
        done: 'Skill despublicada'
      },
      takedown: {
        title: 'Retirar skill',
        body: '',
        effects: ['Fuera del directorio principal.', 'Bloqueada para nuevas instalaciones.'],
        note: 'El historial de versiones se conserva para auditoría. Puedes restaurar la skill cuando el problema esté resuelto.',
        reasonLabel: 'Motivo de la retirada',
        reasonPlaceholder: 'p. ej., Expone credenciales o datos privados…',
        reasonRequired: 'Hace falta un motivo para retirar esta skill',
        confirm: 'Retirar',
        done: 'Skill retirada'
      },
      restore: {
        title: 'Restaurar skill',
        body: '',
        effects: ['De vuelta en el directorio principal.', 'Abierta a nuevas instalaciones.'],
        note: '',
        reasonLabel: 'Motivo de la restauración',
        reasonPlaceholder: 'p. ej., El desarrollador quitó las credenciales incrustadas',
        reasonRequired: 'Hace falta un motivo para restaurar esta skill',
        confirm: 'Restaurar',
        done: 'Skill restaurada'
      },
      publish: {
        title: 'Publicar skill',
        body: 'Esta skill volverá al directorio principal y todos los usuarios podrán instalarla.',
        effects: [],
        note: 'El registro de actividad anota que se publicó de nuevo.',
        reasonLabel: '',
        reasonPlaceholder: '',
        reasonRequired: '',
        confirm: 'Publicar',
        done: 'Skill publicada'
      }
    },
    reasonTooLong: 'Este motivo es demasiado largo. Acórtalo e inténtalo de nuevo.',
    changed: 'Esta skill cambió mientras la mirabas. Este es su estado más reciente.',
    denied: 'No tienes permiso para hacer eso con esta skill.',
    gone: 'Esta skill ya no está disponible.',
    signIn: 'Tu inicio de sesión caducó. Vuelve a iniciar sesión e inténtalo otra vez.',
    unavailable: 'Ahora mismo no se puede acceder a las skills del equipo. Inténtalo de nuevo en un momento.',
    failed: 'No se pudo completar. Inténtalo de nuevo.'
  }
}
