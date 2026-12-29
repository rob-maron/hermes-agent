import { expect, it } from 'vitest'

import { parseCatalog } from '../catalog/catalog-data'
import { bestCatalogMatches } from '../catalog/catalog-query'

import { pluginShelves, publisherArt } from './market-curation'

it('keeps catalog order within each Discover section and shows each plugin once', () => {
  const rows = parseCatalog('plugins', [
    { name: 'zulu', tier: 'official', category: 'desktop' },
    { name: 'utility', tier: 'community', category: 'desktop' },
    { name: 'beta', tier: 'verified', category: 'desktop' },
    { name: 'alpha', tier: 'official', featured: 1 },
    { name: 'other', tier: 'community' },
    { name: 'extra', tier: 'verified' },
    { name: 'third', tier: 'verified' }
  ])
  expect(pluginShelves(rows)).toEqual({
    official: [rows[0], rows[3]],
    partner: [rows[2], rows[5]],
    tools: [rows[1]],
    community: [rows[4], rows[6]]
  })
  expect(pluginShelves([...rows].reverse()).official).toEqual([rows[3], rows[0]])
})

it('uses catalog relevance for alternate task phrases and preserves feed order for ties', () => {
  const rows = parseCatalog('skills', [
    { name: 'brief', description: 'Create a mesh' },
    { name: 'guide', tags: ['mesh'] },
    { name: 'mesh-editor' },
    { name: 'mesh' },
    { name: 'design-app' },
    { name: 'unrelated' }
  ])
  const terms = ['Design app', 'mesh', '---']
  expect(bestCatalogMatches(rows, terms, 5)).toEqual([rows[3], rows[4], rows[2], rows[1], rows[0]])
  expect(bestCatalogMatches(rows, terms, 2)).toEqual([rows[3], rows[4]])
  expect(bestCatalogMatches(rows, ['---'], 4)).toEqual([])
})

it('matches whole words in conversational search while keeping punctuation and non-Latin text searchable', () => {
  const rows = parseCatalog('skills', [
    { name: 'builds', description: 'Requires a guide' },
    { name: 'ui-review' },
    { name: 'manual', description: 'Review the UI.' },
    { name: 'c++-tools' },
    { name: '视频分析' },
    { name: 'révision' }
  ])
  expect(bestCatalogMatches(rows, ['UI'], 6)).toEqual([rows[1], rows[2]])
  expect(bestCatalogMatches(rows, ['C++'], 6)).toEqual([rows[3]])
  expect(bestCatalogMatches(rows, ['视频'], 6)).toEqual([rows[4]])
  expect(bestCatalogMatches(rows, ['vision'], 6)).toEqual([])
})

it('requires a name or a specific phrase in visible text for local suggestions', () => {
  const rows = parseCatalog('skills', [
    { name: 'welcomes', description: 'Builds a schedule for new hires', author: 'UI' },
    { name: 'analysis', description: 'Requires a video model' },
    { name: 'unrelated', description: 'Used by the UI team' },
    { name: 'ui-review' },
    { name: 'design', description: 'Inspect a user interface.' }
  ])
  expect(bestCatalogMatches(rows, ['ui', 'user interface'], 6, 'local')).toEqual([rows[3], rows[4]])
})

it("shows a company's own logo only on listings that company verified", () => {
  const [own, claimed, other] = parseCatalog('plugins', [
    { name: 'own', author: 'NVIDIA', tier: 'verified' },
    { name: 'claimed', author: 'NVIDIA', tier: 'community' },
    { name: 'other', author: 'Someone', tier: 'verified' }
  ])
  expect(publisherArt(own)).toBeTruthy()
  expect(publisherArt(claimed)).toBeUndefined()
  expect(publisherArt(other)).toBeUndefined()
})
