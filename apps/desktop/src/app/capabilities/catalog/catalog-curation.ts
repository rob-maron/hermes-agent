import { isOfficialSkillSource } from '@hermes/shared'

import curation from '../../../../../shared/src/catalog-curation.json'

const { artwork, featured, logos } = curation

const images = import.meta.glob<string>('../../../../../../website/static/img/catalog/*.jpg', {
  eager: true,
  import: 'default',
  query: '?url'
})

const artworkUrl = (filename: string | undefined) =>
  filename ? images[`../../../../../../website/static/img/catalog/${filename}`] ?? null : null

interface CurationRow {
  name?: string
  category?: string
  identifier?: string
  source?: string
  tier?: string
}

/** Official identities whose art the curation file owns: a reassignment there
 *  must win over a feed published with the old mapping. */
export function curationOwnsArtwork(kind: 'skills' | 'plugins', row: CurationRow): boolean {
  return kind === 'skills' ? isOfficialSkillSource(row.source) : row.tier === 'bundled'
}

/** Only first-party catalog identities receive editorial artwork. */
export function officialCatalogArtwork(kind: 'skills' | 'plugins', row: CurationRow): string | null {
  if (!curationOwnsArtwork(kind, row)) {return null}

  return kind === 'skills'
    ? artworkUrl((artwork.skills as Record<string, string>)[`${row.category}/${row.name}`])
    : artworkUrl((artwork.plugins as Record<string, string>)[row.identifier ?? ''])
}

const GITHUB_OWNER_RE = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\//

/** The mark beside an official or verified plugin's name: the avatar of the GitHub
 *  account its repo lives under, or of the account the curation file names for it
 *  (`logos.plugins`, for a plugin hosted away from its maker's own account). No
 *  other tier gets one: a community repo's owner is usually a person. Served by
 *  GitHub, like every other catalog picture. */
export function pluginLogoUrl(name: string, tier: string, repo: string): string | undefined {
  if (tier !== 'official' && tier !== 'verified') {return undefined}

  const owner = (logos.plugins as Record<string, string>)[name] ?? GITHUB_OWNER_RE.exec(repo)?.[1]

  return owner ? `https://github.com/${owner}.png?size=96` : undefined
}

/** Curated hero rank from the bundled curation file, for feeds published before
 *  the extractors stamped `featured`. Same keys the extractors use, so the app
 *  and the site agree once the feed catches up. */
export function curatedFeaturedRank(kind: 'skills' | 'plugins', row: CurationRow): number | undefined {
  const key = kind === 'skills'
    ? (isOfficialSkillSource(row.source) ? `${row.category}/${row.name}` : '')
    : (row.tier === 'official' ? row.name ?? '' : '')

  const rank = (featured[kind] as string[]).indexOf(key) + 1

  return key && rank ? rank : undefined
}

export type PluginTier = 'official' | 'verified' | 'community'

/** Trust order: the tier filter, chips and shelves all read it. */
export const PLUGIN_TIER_ORDER: readonly PluginTier[] = ['official', 'verified', 'community']

/** Catalog tier straight from the feed (`tier` in plugin-catalog/*.yaml):
 *  official and bundled are Nous, verified is granted by Nous to plugins from
 *  the company behind the integration, everything else is community —
 *  including installed-only values (`user`, `git`, desktop kinds). */
export function pluginTier(entry: { source: string }): PluginTier {
  if (entry.source === 'official' || entry.source === 'bundled') {
    return 'official'
  }

  return entry.source === 'verified' ? 'verified' : 'community'
}
