import { expect, it } from 'vitest'

import { parseCatalog } from '../catalog/catalog-data'
import { bestCatalogMatches } from '../catalog/catalog-query'

import { pluginShelves } from './market-curation'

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
