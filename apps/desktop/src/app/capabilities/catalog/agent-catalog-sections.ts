import type { AgentCapabilityCopy } from '../ui/agent-capability-copy'

import { type CatalogEntry, type CatalogKind, catalogLabel } from './catalog-data'

/** Built-in skills the card lists before "Show all" (895:14967 "Showing 7 of 58"). */
export const BUILT_IN_PREVIEW = 7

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
}

const builtIn = (entry: CatalogEntry) => entry.source === 'built-in'
/** The agent's own skills: what Hermes learned and what the user wrote (`local` rows); the rest came from a catalog. */
const own = (entry: CatalogEntry) => entry.source === 'local'
const fromSource = (entry: CatalogEntry) => Boolean(entry.provider)
// Installed packages carry their half: desktop-only ones are app-wide (plugins-tab.tsx installedEntries).
const appWide = (entry: CatalogEntry) => entry.category === 'desktop'

/** One agent's catalog by origin. Skills: the agent's own, one section per plugin-served source
 *  (titled by the source), what came from the catalog, then Built in (which every agent has, so it
 *  comes last);
 *  Plugins: On this agent / Runs in the app. Not added (the library) closes both, unless the page
 *  lists installed entries only. Empty sections drop out. */
export function agentCatalogSections({ kind, entries, isInstalled, copy, sources }: SectionInput): AgentCatalogSection[] {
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
            entries: installed.filter(own)
          },
          ...Object.entries(sources ?? {}).map(
            ([id, label]): AgentCatalogSection => ({
              id: `source:${id}`,
              title: label,
              describe: () => copy.skills.sourceDesc,
              entries: installed.filter(entry => fromSource(entry) && entry.source === id)
            })
          ),
          {
            id: 'added',
            title: copy.skills.added,
            describe: () => copy.skills.addedDesc,
            entries: installed.filter(entry => !builtIn(entry) && !own(entry) && !fromSource(entry))
          },
          {
            id: 'built-in',
            title: copy.skills.builtIn,
            describe: copy.skills.builtInDesc,
            entries: installed.filter(builtIn),
            preview: BUILT_IN_PREVIEW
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

  return sections.filter(section => section.entries.length > 0)
}

/** A row's tags: a skill's category, then its activity once it has some; a plugin's source (895:14967, 895:16810). */
export function agentCatalogTags(kind: CatalogKind, entry: CatalogEntry, uses?: (count: number) => string): string[] {
  const tag = kind === 'skills' ? entry.categoryLabel && catalogLabel(entry.categoryLabel) : entry.source && catalogLabel(entry.source)
  const used = kind === 'skills' && uses && entry.usage ? [uses(entry.usage)] : []

  return [...(tag ? [tag] : []), ...used]
}
