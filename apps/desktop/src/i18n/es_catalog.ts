import type { TranslationOverrides } from './define-locale'
import { esTeamSkills } from './es_team_skills'
import { esYourSkills } from './es_your_skills'

// Provider-source copy for Capabilities > Skills, wired into es.ts as `catalog`.
export const esCatalog = {
  provider: {
    review: (action: string) => `Revisar ${action}`,
    confirm: (action: string) => `Confirmar ${action}`,
    actions: { install: 'la instalación', update: 'la actualización', uninstall: 'la desinstalación', share: 'la publicación' },
    shareTo: source => `Compartir en ${source}`,
    shareFrom: 'Compartido desde',
    shareTitle: name => `Compartir ${name}`,
    sharedBy: name => `Compartido por ${name}`,
    sharedByYou: 'Compartido por ti',
    recommended: 'Recomendado',
    recommendedVersionNewer: (recommended, shown) => `Versión recomendada: V${recommended}. V${shown} es más reciente.`,
    recommendedVersionViewing: (recommended, shown) => `Versión recomendada: V${recommended}. Estás viendo V${shown}.`,
    shareVersion: version => `Versión ${version}`,
    shareFiles: count => `${count} ${count === 1 ? 'archivo' : 'archivos'}`,
    shareSections: 'Secciones',
    titles: { install: name => `Instalar ${name}`, update: name => `Actualizar ${name}`, uninstall: name => `Desinstalar ${name}` },
    acceptAll: count => `Aceptar las ${count} advertencias`,
    warnings: (count, files) => `${count} ${count === 1 ? 'advertencia' : 'advertencias'}${files > 1 ? ` en ${files} archivos` : ''}`,
    managed: 'Instalado desde esta fuente. Puedes editarlo localmente. Si tienes cambios locales, actualizar o eliminar pide confirmación primero.',
    loading: 'Cargando la fuente…',
    empty: 'Esta fuente no tiene skills que coincidan.',
    signIn: 'Inicia sesión a través del plugin proveedor para explorar esta fuente.',
    unavailable: 'Esta fuente no está disponible. Tus skills locales no han cambiado.',
    incomplete: 'La revisión está incompleta o la política del proveedor no permite confirmar.',
    changed: 'Esta revisión ya no está vigente. Ciérrala y solicita una nueva revisión.',
    unknown: 'Aún no se conoce el resultado. Recupera la confirmación original antes de iniciar otra acción.',
    recover: 'Recuperar la operación original',
    setup: 'Solo indicaciones de configuración. Confirmar no ejecuta estas instrucciones.',
    more: (source: string) => `Cargar más de ${source}`,
    preview: 'Vista previa de la skill',
    status: {
      not_installed: 'No instalada', installed: 'Instalada', removed: 'Eliminada fuera de esta fuente',
      unmanaged_local: 'Copia local no gestionada', pending: 'Operación pendiente', unavailable: 'Fuente no disponible',
      unknown: 'Resultado desconocido', completed: 'Completada', failed: 'Operación rechazada'
    }
  },
  team: esTeamSkills,
  yours: esYourSkills
} satisfies TranslationOverrides['catalog']
