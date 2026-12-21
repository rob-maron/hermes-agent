// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type * as HermesApi from '@/hermes'
import { TRANSLATIONS } from '@/i18n'
import { queryClient } from '@/lib/query-client'
import * as gateway from '@/store/gateway'
import * as metrics from '@/store/ia-metrics'
import { $shellChoice } from '@/store/shell-variant'

import { parseCatalog } from '../catalog/catalog-data'
import { $catalogCardView } from '../catalog/store'
import { CapabilitiesView } from '../index'

const getSkills = vi.fn()

vi.mock('@/hermes', async importOriginal => ({
  ...(await importOriginal<typeof HermesApi>()),
  getSkills: () => getSkills(),
  getToolsets: async () => [{ name: 'web', label: 'Web Search', description: 'web_search', enabled: true }],
  getProfiles: async () => ({ profiles: [{ name: 'default', is_default: true }] }),
  getOfficialSkills: async () => ({ skills: [] }),
  getHermesConfigRecord: async () => ({})
}))

beforeEach(() => {
  $shellChoice.set(true)
  $catalogCardView.set(true)
  getSkills.mockResolvedValue([])
  queryClient.setQueryData(['public-catalog', 'skills'], [])
  queryClient.setQueryData(['public-catalog', 'plugins'], [])
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  $shellChoice.set(null)
  queryClient.clear()
})

async function marketAt(path = '/capabilities') {
  await act(async () => {
    render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <CapabilitiesView surface="capabilities" />
        </MemoryRouter>
      </QueryClientProvider>
    )
  })
  await screen.findByRole('heading', { level: 1 })
}

describe('Market search', { timeout: 60_000 }, () => {
  const c = TRANSLATIONS.en.catalog
  const { market, clearSearch } = c
  const prompt = () => screen.getByRole('textbox', { name: market.home.prompt })
  const setFeed = (kind: 'plugins' | 'skills', rows: unknown[]) =>
    queryClient.setQueryData(['public-catalog', kind], parseCatalog(kind, rows))
  const reviewSkill = {
    name: 'review',
    identifier: 'official/review',
    source: 'official',
    category: 'development',
    description: 'Review code'
  }

  it('grounds submitted questions in the public catalog and continues the same search in the sidebar', async () => {
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockImplementation(async (_connection, _profile, method) => {
        if (method === 'connectors.catalog') {
          return { connectors: [{ name: 'Cloud files', slug: 'files', description: 'Store project materials' }] }
        }
        if (method === 'mcp.servers.list') {
          return { servers: [{ name: 'Internal mesh service', command: 'private command' }] }
        }
        throw new Error('Unexpected call')
      })
    const terms = { text: JSON.stringify({ title: '3D design', terms: ['mesh', 'cloud files', 'web search'] }) }
    const picks = { text: JSON.stringify({ answer: 'Start by building a mesh.', picks: [0, 1, 1, 99, '2'] }) }
    rpc.mockResolvedValueOnce(terms).mockResolvedValueOnce(picks)
    setFeed('plugins', [{ name: 'modeler', description: 'Mesh editing', tier: 'official' }])
    setFeed('skills', [
      { name: 'geometry', description: 'Create a mesh', source: 'official' },
      { name: 'unrelated', description: 'Edit prose', source: 'official' }
    ])
    getSkills.mockResolvedValueOnce([{ name: 'private-mesh', description: 'private details', provenance: 'local' }])
    await marketAt()
    const input = prompt()
    expect(input.getAttribute('placeholder')).toBe(market.search)
    fireEvent.change(input, { target: { value: 'I want to make a 3D app' } })
    expect(rpc).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: market.openSearch }))
    expect(await screen.findByText('Start by building a mesh.')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: market.home.viewSkill })).toHaveLength(1)
    expect(screen.getByRole('button', { name: market.home.viewPlugin })).toBeTruthy()
    expect(screen.queryByText('Unrelated')).toBeNull()
    expect(await screen.findByText('Internal mesh service')).toBeTruthy()
    expect(screen.getByRole('link', { name: market.home.viewConnector }).getAttribute('href')).toContain(
      'connector=files'
    )
    expect(screen.getByRole('link', { name: market.home.viewTool }).getAttribute('href')).toContain('tab=toolsets')
    expect(JSON.stringify(rpc.mock.calls[1][3])).toContain('Geometry')
    expect(JSON.stringify(rpc.mock.calls)).not.toMatch(/private|Internal mesh service/)
    fireEvent.click(screen.getByRole('button', { name: market.home.sidebar }))
    const sheet = await screen.findByRole('dialog')
    expect(within(sheet).getByText(market.home.resources)).toBeTruthy()
    rpc.mockResolvedValueOnce(terms).mockResolvedValueOnce({
      text: JSON.stringify({ answer: 'Build a prototype first.', picks: [1] })
    })
    const follow = within(sheet).getByRole('textbox', { name: market.home.followUp })
    fireEvent.change(follow, { target: { value: 'What comes next?' } })
    fireEvent.submit(follow.closest('form')!)
    expect(await within(sheet).findByText('Build a prototype first.')).toBeTruthy()
    const requests = rpc.mock.calls.filter(call => call[2] === 'llm.oneshot')
    expect(requests).toHaveLength(4)
    expect(requests[2][3]?.input).toContain('Start by building a mesh.')
    expect(JSON.stringify(requests)).not.toMatch(/private|Internal mesh service/)
    fireEvent.keyDown(sheet, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: clearSearch }))
    expect(prompt()).toBeTruthy()
    expect(screen.queryByText('Build a prototype first.')).toBeNull()
  })

  it.each([
    'No provider satisfies your organization’s provider policy.',
    'Model cannot be served under your organization’s zero-retention policy.',
    'model_blocked_by_org_policy'
  ])('keeps local task matches without retrying a policy refusal (%s)', async message => {
    const rpc = vi.spyOn(gateway, 'requestGatewayForAgent').mockRejectedValueOnce(new Error(message))
    setFeed('skills', [
      { name: 'create-orbit-game', source: 'official' },
      { name: 'orbit-game-ideas', source: 'official' },
      { name: 'make-a-list', source: 'official' },
      { name: 'game-tips', source: 'official' }
    ])
    await marketAt()
    const input = prompt()
    fireEvent.change(input, { target: { value: 'make a list' } })
    fireEvent.change(input, { target: { value: 'make an orbit game' } })
    expect(rpc).not.toHaveBeenCalled()
    fireEvent.submit(input.closest('form')!)
    expect(await screen.findByText(market.home.blocked)).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Create Orbit Game' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Orbit Game Ideas' })).toBeTruthy()
    expect(screen.queryByText('Make A List')).toBeNull()
    expect(screen.queryByText('Game Tips')).toBeNull()
    expect(rpc).toHaveBeenCalledTimes(1)
    expect(rpc.mock.calls[0][3]?.input).toContain('make an orbit game')
  })

  it('does not report an ambiguous upstream 404 as an organization block', async () => {
    vi.spyOn(gateway, 'requestGatewayForAgent').mockRejectedValueOnce(
      new Error('provider_policy_may_restrict: Your organization’s provider policy is in force and may be the reason.')
    )
    await marketAt()
    const input = prompt()
    fireEvent.change(input, { target: { value: 'review' } })
    fireEvent.submit(input.closest('form')!)
    expect(await screen.findByText(market.home.failed)).toBeTruthy()
    expect(screen.queryByText(market.home.blocked)).toBeNull()
  })

  it('keeps local results on model failure and ignores a response after the search is cleared', async () => {
    const rpc = vi.spyOn(gateway, 'requestGatewayForAgent').mockRejectedValueOnce(new Error('offline'))
    setFeed('skills', [{ name: 'review', source: 'official' }])
    await marketAt('/capabilities?connection=remote&agentProfile=writer')
    const input = prompt()
    fireEvent.change(input, { target: { value: 'review' } })
    fireEvent.submit(input.closest('form')!)
    expect(await screen.findByText(market.home.failed)).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Review' })).toBeTruthy()
    expect(rpc.mock.calls[0].slice(0, 3)).toEqual(['remote', 'writer', 'llm.oneshot'])
    const late = Promise.withResolvers<{ text: string }>()
    rpc.mockImplementationOnce(() => late.promise)
    fireEvent.submit(input.closest('form')!)
    fireEvent.click(screen.getByRole('button', { name: clearSearch }))
    await act(async () => late.resolve({ text: JSON.stringify({ title: 'Late', terms: ['review'] }) }))
    expect(rpc).toHaveBeenCalledTimes(2)
    expect(screen.queryByText(market.home.thinking)).toBeNull()
    expect(screen.queryByText(market.home.failed)).toBeNull()
  })

  it('only recommends visible public records for the selected installation filter', async () => {
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify({ title: 'Review', terms: ['review'] }) })
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: 'Try the checklist.', picks: [0] }) })
    setFeed('skills', [
      reviewSkill,
      { name: 'review', identifier: 'other/review', source: 'community', description: 'Shadowed review' },
      { name: 'review-checklist', source: 'official' }
    ])
    getSkills.mockResolvedValueOnce([{ name: 'review', provenance: 'bundled', description: 'Private text' }])
    await marketAt()
    fireEvent.click(screen.getByRole('button', { name: c.filters }))
    fireEvent.click(await screen.findByRole('button', { name: TRANSLATIONS.en.assistant.catalogInstall.notInstalled }))
    fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.en.common.done }))
    fireEvent.change(prompt(), { target: { value: 'review code' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText('Try the checklist.')).toBeTruthy()
    const request = JSON.parse(String(rpc.mock.calls[1][3]?.input))
    expect(request.catalog.map((item: { name: string }) => item.name)).toEqual(['Review Checklist'])
    expect(screen.getByRole('button', { name: 'Review Checklist' })).toBeTruthy()
  })

  it('keeps the draft and cancels a stale recommendation when the user changes the filter', async () => {
    const reply = Promise.withResolvers<{ text: string }>()
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify({ title: 'Review', terms: ['review'] }) })
      .mockReturnValueOnce(reply.promise)
    const actions = vi.spyOn(metrics, 'recordIaAction')
    setFeed('skills', [reviewSkill])
    await marketAt()
    fireEvent.focus(prompt())
    fireEvent.change(prompt(), { target: { value: 'rev' } })
    fireEvent.change(prompt(), { target: { value: 'review' } })
    fireEvent.submit(prompt().closest('form')!)
    await waitFor(() => expect(rpc).toHaveBeenCalledTimes(2))
    expect(actions.mock.calls.filter(([id]) => id.startsWith('ia.market.search'))).toEqual([
      ['ia.market.search_used', 'click'],
      ['ia.market.search_submit', 'click']
    ])
    fireEvent.click(screen.getByRole('button', { name: c.filters }))
    fireEvent.click(await screen.findByRole('button', { name: TRANSLATIONS.en.assistant.catalogInstall.notInstalled }))
    fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.en.common.done }))
    await act(async () => reply.resolve({ text: JSON.stringify({ answer: 'Stale answer', picks: [0] }) }))
    expect(screen.queryByText('Stale answer')).toBeNull()
    expect((prompt() as HTMLInputElement).value).toBe('review')
    expect(rpc).toHaveBeenCalledTimes(2)
  })

  it('waits for a public catalog already loading before asking for recommendations', async () => {
    const queryKey = ['public-catalog', 'skills']
    queryClient.removeQueries({ queryKey })
    const feed = Promise.withResolvers<ReturnType<typeof parseCatalog>>()
    const load = vi.fn(() => feed.promise)
    const loading = queryClient.fetchQuery({ queryKey, queryFn: load })
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify({ title: 'Planning', terms: ['planning'] }) })
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: 'Try the planning guide.', picks: [0] }) })
      .mockRejectedValue(new Error('Optional sources offline'))
    await marketAt()
    const input = prompt()
    fireEvent.change(input, { target: { value: 'Help me plan' } })
    await act(async () => fireEvent.submit(input.closest('form')!))
    expect(rpc).toHaveBeenCalledTimes(1)
    feed.resolve(parseCatalog('skills', [{ name: 'planning-guide', source: 'official' }]))
    await loading
    expect(await screen.findByRole('button', { name: market.home.viewSkill })).toBeTruthy()
    expect(JSON.stringify(rpc.mock.calls[1][3])).toContain('Planning Guide')
    expect(load).toHaveBeenCalledTimes(1)
  })
})
