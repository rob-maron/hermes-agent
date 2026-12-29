// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { TRANSLATIONS } from '@/i18n'

import { MarketIntroduction } from './market-header'
import type { MarketSearch } from './market-search'

afterEach(cleanup)

const { market } = TRANSLATIONS.en.catalog
const idle: MarketSearch = { answer: null, pending: '', failed: null, ask: async () => false, clear: () => {} }

it('keeps newer keys when the page catches up with an earlier search, and follows a search set elsewhere', async () => {
  const onQueryChange = vi.fn()
  const field = (query: string) => (
    <MarketIntroduction
      event="plugins_search"
      onQueryChange={onQueryChange}
      query={query}
      resources={[]}
      search={idle}
    />
  )
  const { rerender } = render(field(''))
  const input = screen.getByRole<HTMLInputElement>('textbox', { name: market.home.prompt })

  fireEvent.change(input, { target: { value: 'rev' } })
  await waitFor(() => expect(onQueryChange).toHaveBeenLastCalledWith('rev'))
  fireEvent.change(input, { target: { value: 'review' } })
  rerender(field('rev'))
  expect(input.value).toBe('review')

  await waitFor(() => expect(onQueryChange).toHaveBeenLastCalledWith('review'))
  rerender(field('review'))
  rerender(field(''))
  expect(input.value).toBe('')
})
