import type { TranslationOverrides } from './define-locale'
import { frTeamSkills } from './fr_team_skills'
import { frYourSkills } from './fr_your_skills'

// Provider-source copy for Capabilities > Skills, wired into fr.ts as `catalog`.
export const frCatalog = {
  provider: {
    review: (action: string) => `Vérifier ${action}`,
    confirm: (action: string) => `Confirmer ${action}`,
    actions: { install: 'l’installation', update: 'la mise à jour', uninstall: 'la désinstallation', share: 'le partage' },
    shareTo: source => `Partager vers ${source}`,
    shareFrom: 'Partagé depuis',
    shareTitle: name => `Partager ${name}`,
    sharedBy: name => `Partagé par ${name}`,
    sharedByYou: 'Partagé par vous',
    recommended: 'Recommandé',
    recommendedVersionNewer: (recommended, shown) =>
      `Version recommandée : V${recommended}. V${shown} est plus récente.`,
    recommendedVersionViewing: (recommended, shown) =>
      `Version recommandée : V${recommended}. Vous consultez V${shown}.`,
    shareVersion: version => `Version ${version}`,
    shareFiles: count => `${count} ${count === 1 ? 'fichier' : 'fichiers'}`,
    shareSections: 'Sections',
    titles: { install: name => `Installer ${name}`, update: name => `Mettre à jour ${name}`, uninstall: name => `Désinstaller ${name}` },
    acceptAll: count => `Accepter les ${count} avertissements`,
    warnings: (count, files) => `${count} ${count === 1 ? 'avertissement' : 'avertissements'}${files > 1 ? ` dans ${files} fichiers` : ''}`,
    managed: 'Installé depuis cette source. Vous pouvez le modifier localement. Si vous avez des modifications locales, une mise à jour ou une suppression demande d’abord confirmation.',
    loading: 'Chargement de la source…',
    empty: 'Cette source ne contient aucune compétence correspondante.',
    signIn: 'Connectez-vous via le plugin fournisseur pour parcourir cette source.',
    unavailable: 'Cette source est indisponible. Vos compétences locales sont inchangées.',
    incomplete: 'La vérification est incomplète ou la politique du fournisseur n’autorise pas la confirmation.',
    changed: 'Cette vérification n’est plus à jour. Fermez-la et demandez une nouvelle vérification.',
    unknown: 'Le résultat n’est pas encore connu. Récupérez la confirmation d’origine avant de lancer une autre action.',
    recover: 'Récupérer l’opération d’origine',
    setup: 'Instructions de configuration uniquement. La confirmation n’exécute pas ces instructions.',
    more: (source: string) => `Charger plus : ${source}`,
    preview: 'Aperçu de la compétence',
    status: {
      not_installed: 'Non installée', installed: 'Installée', removed: 'Supprimée hors de cette source',
      unmanaged_local: 'Copie locale non gérée', pending: 'Opération en attente', unavailable: 'Source indisponible',
      unknown: 'Résultat inconnu', completed: 'Terminée', failed: 'Opération refusée'
    }
  },
  team: frTeamSkills,
  yours: frYourSkills
} satisfies TranslationOverrides['catalog']
