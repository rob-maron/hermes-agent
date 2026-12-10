import type { AgentCapabilityCopy } from '../ui/agent-capability-copy'

import { type CatalogEntry, type CatalogKind, catalogLabel } from './catalog-data'

/** Rows each installed section lists before "Show all", so every section title stays within
 *  reach however many skills an agent has. */
export const SECTION_PREVIEW = 5

/** Library entries "Not added to this agent" lists before paging (895:14967 draws a handful). */
export const AVAILABLE_PREVIEW = 8

export interface AgentCatalogSection {
  id: 'yours' | `source:${string}` | 'added' | 'built-in' | 'on-agent' | 'in-app' | 'available'
  title: string
  /** The note under the title, given how many rows the card shows of how many. */
  describe: (shown: number, total: number) => string
  entries: CatalogEntry[]
  /** Rows the card shows before "Show all"; the library section pages instead. */
  preview?: number
}

interface SectionInput {
  kind: CatalogKind
  entries: CatalogEntry[]
  isInstalled: (entry: CatalogEntry) => boolean
  copy: AgentCapabilityCopy
  /** Plugin-served sources by id: skills installed from one get a section under its own name. */
  sources?: Record<string, string>
  /** Order each installed skills section by this agent's own use, most used first, then by name.
   *  Off while searching, where the match ranking leads. */
  byUse?: boolean
}

const builtIn = (entry: CatalogEntry) => entry.source === 'built-in'
/** The agent's own skills: what Hermes learned and what the user wrote (`local` rows); the rest came from a catalog. */
const own = (entry: CatalogEntry) => entry.source === 'local'
const fromSource = (entry: CatalogEntry) => Boolean(entry.provider)
// Installed packages carry their half: desktop-only ones are app-wide (plugins-tab.tsx installedEntries).
const appWide = (entry: CatalogEntry) => entry.category === 'desktop'

const mostUsedFirst = (entries: CatalogEntry[]) =>
  [...entries].sort((a, b) => (b.usage ?? 0) - (a.usage ?? 0) || a.name.localeCompare(b.name))

/** One agent's catalog by origin. Skills: the agent's own, one section per plugin-served source
 *  (titled by the source), what came from the catalog, then Built in (which every agent has, so it
 *  comes last), each opening on its first SECTION_PREVIEW rows;
 *  Plugins: On this agent / Runs in the app. Not added (the library) closes both, unless the page
 *  lists installed entries only. Empty sections drop out. */
export function agentCatalogSections({ kind, entries, isInstalled, copy, sources, byUse }: SectionInput): AgentCatalogSection[] {
  const installed = entries.filter(isInstalled)
  const available = entries.filter(entry => !isInstalled(entry))

  const notAdded: AgentCatalogSection = {
    id: 'available',
    title: copy.notAdded,
    describe: () => copy.notAddedDesc,
    entries: available
  }

  const sections: AgentCatalogSection[] =
    kind === 'skills'
      ? [
          {
            id: 'yours',
            title: copy.skills.yours,
            describe: () => copy.skills.yoursDesc,
            entries: installed.filter(own),
            preview: SECTION_PREVIEW
          },
          ...Object.entries(sources ?? {}).map(
            ([id, label]): AgentCatalogSection => ({
              id: `source:${id}`,
              title: label,
              describe: () => copy.skills.sourceDesc,
              entries: installed.filter(entry => fromSource(entry) && entry.source === id),
              preview: SECTION_PREVIEW
            })
          ),
          {
            id: 'added',
            title: copy.skills.added,
            describe: () => copy.skills.addedDesc,
            entries: installed.filter(entry => !builtIn(entry) && !own(entry) && !fromSource(entry)),
            preview: SECTION_PREVIEW
          },
          {
            id: 'built-in',
            title: copy.skills.builtIn,
            describe: copy.skills.builtInDesc,
            entries: installed.filter(builtIn),
            preview: SECTION_PREVIEW
          },
          notAdded
        ]
      : [
          {
            id: 'on-agent',
            title: copy.plugins.onAgent,
            describe: () => copy.plugins.onAgentDesc,
            entries: installed.filter(entry => !appWide(entry))
          },
          {
            id: 'in-app',
            title: copy.plugins.inApp,
            describe: () => copy.plugins.inAppDesc,
            entries: installed.filter(appWide)
          },
          notAdded
        ]

  return sections
    .filter(section => section.entries.length > 0)
    .map(section => (byUse && kind === 'skills' && section.id !== 'available' ? { ...section, entries: mostUsedFirst(section.entries) } : section))
}

/** A row's tags: a skill's category, then its activity once it has some; a plugin's source (895:14967, 895:16810). */
export function agentCatalogTags(kind: CatalogKind, entry: CatalogEntry, uses?: (count: number) => string): string[] {
  const tag = kind === 'skills' ? entry.categoryLabel && catalogLabel(entry.categoryLabel) : entry.source && catalogLabel(entry.source)
  const used = kind === 'skills' && uses && entry.usage ? [uses(entry.usage)] : []

  return [...(tag ? [tag] : []), ...used]
}
