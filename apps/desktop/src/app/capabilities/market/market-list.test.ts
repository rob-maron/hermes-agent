import { expect, it } from 'vitest'

import { filterCount, initialFilters } from './market-curation'
import { heldChoices, listFilters, NO_LIST_CHOICES } from './market-list'

it('starts a submitted search from what the open list was showing', () => {
  const facets = { ...NO_LIST_CHOICES.facets, categories: ['memory'], sources: ['official'], installedOnly: true }

  expect(listFilters('plugins', { ...NO_LIST_CHOICES, facets, sort: 'name' })).toEqual({
    ...initialFilters,
    kind: 'plugins',
    categories: ['memory'],
    plugins: ['official'],
    installation: 'installed',
    sort: 'name'
  })
  expect(filterCount(listFilters('all', NO_LIST_CHOICES))).toBe(0)
})

it('hands a filter picked over a search back to the list, and leaves its other choices alone', () => {
  const choices = { ...NO_LIST_CHOICES, facets: { ...NO_LIST_CHOICES.facets, updatesOnly: true } }
  const picked = { ...listFilters('plugins', choices), categories: ['memory'], plugins: ['official'] }
  const held = heldChoices(choices, 'plugins', picked)

  expect(listFilters('plugins', held)).toEqual(picked)
  expect(held.facets.updatesOnly).toBe(true)
  expect(held.yours).toBe(choices.yours)
})
