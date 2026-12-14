import { deTeamSkills } from './de_team_skills'
import { deYourSkills } from './de_your_skills'
import type { TranslationOverrides } from './define-locale'

// Provider-source copy for Capabilities > Skills, wired into de.ts as `catalog`.
export const deCatalog = {
  provider: {
    review: (action: string) => `${action} prüfen`,
    confirm: (action: string) => `${action} bestätigen`,
    actions: { install: 'Installation', update: 'Aktualisierung', uninstall: 'Deinstallation', share: 'Freigabe' },
    shareTo: source => `Mit ${source} teilen`,
    shareFrom: 'Geteilt aus',
    shareTitle: name => `${name} teilen`,
    sharedBy: name => `Geteilt von ${name}`,
    sharedByYou: 'Von dir geteilt',
    recommended: 'Empfohlen',
    recommendedVersionNewer: (recommended, shown) => `Empfohlene Version: V${recommended}. V${shown} ist neuer.`,
    recommendedVersionViewing: (recommended, shown) => `Empfohlene Version: V${recommended}. Sie sehen V${shown}.`,
    shareVersion: version => `Version ${version}`,
    shareFiles: count => `${count} ${count === 1 ? 'Datei' : 'Dateien'}`,
    shareSections: 'Abschnitte',
    titles: { install: name => `${name} installieren`, update: name => `${name} aktualisieren`, uninstall: name => `${name} deinstallieren` },
    acceptAll: count => `Alle ${count} Warnungen akzeptieren`,
    warnings: (count, files) => `${count} ${count === 1 ? 'Warnung' : 'Warnungen'}${files > 1 ? ` in ${files} Dateien` : ''}`,
    managed: 'Aus dieser Quelle installiert. Lokale Bearbeitung ist erlaubt. Bei lokalen Änderungen fragen Update und Entfernen zuerst nach.',
    loading: 'Quelle wird geladen…',
    empty: 'Diese Quelle enthält keine passenden Skills.',
    signIn: 'Melden Sie sich über das bereitstellende Plugin an, um diese Quelle zu durchsuchen.',
    unavailable: 'Diese Quelle ist nicht verfügbar. Ihre lokalen Skills bleiben unverändert.',
    incomplete: 'Die Prüfung ist unvollständig oder die Anbieter-Richtlinie erlaubt keine Bestätigung.',
    changed: 'Diese Prüfung ist nicht mehr aktuell. Schließen Sie sie und fordern Sie eine neue Prüfung an.',
    unknown: 'Das Ergebnis ist noch nicht bekannt. Stellen Sie die ursprüngliche Bestätigung wieder her, bevor Sie eine weitere Aktion starten.',
    recover: 'Ursprünglichen Vorgang wiederherstellen',
    setup: 'Nur Einrichtungshinweise. Die Bestätigung führt diese Anweisungen nicht aus.',
    more: (source: string) => `Mehr laden: ${source}`,
    preview: 'Skill-Vorschau',
    status: {
      not_installed: 'Nicht installiert', installed: 'Installiert', removed: 'Außerhalb dieser Quelle entfernt',
      unmanaged_local: 'Nicht verwaltete lokale Kopie', pending: 'Vorgang ausstehend', unavailable: 'Quelle nicht verfügbar',
      unknown: 'Ergebnis unbekannt', completed: 'Abgeschlossen', failed: 'Vorgang abgelehnt'
    }
  },
  team: deTeamSkills,
  yours: deYourSkills
} satisfies TranslationOverrides['catalog']
