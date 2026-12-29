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
    const picks = { text: JSON.stringify({ answer: 'Build a mesh with [[1]].', picks: [0, 1, 99, '2'] }) }
    rpc.mockResolvedValueOnce(terms).mockResolvedValueOnce(picks)
    setFeed('plugins', [{ name: 'modeler', description: 'Mesh editing', tier: 'official' }])
    setFeed('skills', [
      { name: 'geometry', description: 'Create a mesh', source: 'official' },
      { name: 'unrelated', description: 'Edit prose', source: 'official' }
    ])
    getSkills.mockResolvedValueOnce([{ name: 'private-mesh', description: 'private details', provenance: 'local' }])
    await marketAt()
    const input = prompt()
    expect(input.getAttribute('placeholder')).toBe(market.examples.email)
    fireEvent.change(input, { target: { value: 'I want to make a 3D app' } })
    expect(rpc).not.toHaveBeenCalled()
    fireEvent.click(screen.getByRole('button', { name: market.openSearch }))
    expect(await screen.findByText('Build a mesh with Geometry.')).toBeTruthy()
    expect(screen.getAllByRole('button', { name: market.home.viewSkill })).toHaveLength(1)
    const skillCard = screen.getByRole('button', { name: market.home.viewSkill }).closest('article')!
    const pluginCard = screen.getByRole('button', { name: market.home.viewPlugin }).closest('article')!
    expect(Number(skillCard.style.order)).toBeLessThan(Number(pluginCard.style.order))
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
      text: JSON.stringify({ answer: 'Build a prototype with [[1]].', picks: [] })
    })
    const follow = within(sheet).getByRole('textbox', { name: market.home.followUp })
    fireEvent.change(follow, { target: { value: 'What comes next?' } })
    fireEvent.submit(follow.closest('form')!)
    expect(await within(sheet).findByText('Build a prototype with Geometry.')).toBeTruthy()
    const requests = rpc.mock.calls.filter(call => call[2] === 'llm.oneshot')
    expect(requests).toHaveLength(4)
    expect(requests[2][3]?.input).toContain('Build a mesh with Geometry.')
    expect(JSON.stringify(requests)).not.toMatch(/private|Internal mesh service/)
    fireEvent.keyDown(sheet, { key: 'Escape' })
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    fireEvent.click(screen.getByRole('button', { name: clearSearch }))
    expect(prompt()).toBeTruthy()
    expect(screen.queryByText('Build a prototype with Geometry.')).toBeNull()
  })

  it('uses catalog references in the answer for both cards and sidebar even when absent from extra picks', async () => {
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify({ title: 'Build', terms: ['planner', 'editor'], medium: 'none' }) })
      .mockResolvedValueOnce({
        text: JSON.stringify({ answer: 'Start with [[1]], then use [[0]] to plan changes.', picks: [1, 1, 99] })
      })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('plugins', [
      { name: 'other', description: 'Required tools: none' },
      { name: 'planner', description: 'Planning tools', tier: 'official' }
    ])
    setFeed('skills', [{ name: 'editor', description: 'Create a project', source: 'official' }])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'Help me build a project' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText('Start with Editor, then use Planner to plan changes.')).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Planner' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Editor' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: market.home.sidebar }))
    const sheet = await screen.findByRole('dialog')
    expect(
      within(sheet)
        .getAllByRole('listitem')
        .map(item => item.textContent)
    ).toEqual(['Editor · Skills', 'Planner · Plugins'])
    expect(rpc.mock.calls.filter(call => call[2] === 'llm.oneshot')).toHaveLength(2)
  })

  it('keeps valid cards but suppresses prose referring to a missing catalog index', async () => {
    vi.spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify({ title: 'Review', terms: ['review'] }) })
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: 'Use [[0]] and [[17]].', picks: [0] }) })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('skills', [reviewSkill])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'Check my code' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByRole('button', { name: 'Review' })).toBeTruthy()
    await screen.findByRole('textbox', { name: market.home.followUp })
    expect(screen.queryByText(/\[\[17\]\]/)).toBeNull()
  })

  it('retains late direct task names and supporting workflows ahead of a crowded generic expansion', async () => {
    const task = { title: 'Plan an Orbit game', terms: ['planning', 'ui', 'texture', 'sprites'] }
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify(task) })
      .mockRejectedValue(new Error('Ranking unavailable'))
    setFeed(
      'plugins',
      Array.from({ length: 8 }, (_, i) => ({ name: 'planning', identifier: 'plugin-' + i }))
    )
    setFeed('skills', [
      ...Array.from({ length: 8 }, (_, i) => ({ name: 'ui', identifier: 'guide-' + i, source: 'community' })),
      ...Array.from({ length: 4000 }, (_, i) => ({ name: 'other-' + i, source: 'community' })),
      { name: 'create-orbit-game', source: 'official' },
      { name: 'sprites', source: 'official' }
    ])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'I want to make an ORBIT game' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText(market.home.localSearch)).toBeTruthy()
    const { catalog } = JSON.parse(String(rpc.mock.calls[1][3]?.input))
    const names = catalog.map((row: { name: string }) => row.name)
    expect(names[0]).toBe('Create Orbit Game')
    expect(names).toContain('Sprites')
    expect(names).toHaveLength(new Set(names).size)
    expect(screen.getByRole('button', { name: 'Create Orbit Game' })).toBeTruthy()
  })

  it('keeps tools for inferred assets when generic names fill the plugin shortlist', async () => {
    const task = {
      title: 'Build a virtual exhibit',
      medium: 'animation',
      terms: ['virtual', 'virtual exhibit', 'gallery']
    }
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify(task) })
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: 'Plan with [[0]], then produce clips in [[2]].' }) })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('skills', [
      { name: 'virtual', description: 'Manage subscriptions', source: 'community' },
      { name: 'virtual-exhibit', source: 'community' }
    ])
    setFeed('plugins', [
      ...Array.from({ length: 10 }, (_, i) => ({ name: 'gallery-' + i })),
      { name: 'other', description: 'Inspect reanimation logs' },
      { name: 'studio', description: 'Generate animation from drawings' },
      { name: 'clips', description: 'Record animation and export clips' },
      { name: 'editor', description: 'Make changes to animation frame rates' },
      { name: 'motion', description: 'Image-to-animation generator' }
    ])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'Build a virtual exhibit' } })
    fireEvent.submit(prompt().closest('form')!)
    const reply = 'For animation assets, try Motion. Plan with Virtual Exhibit, then produce clips in Studio.'
    expect(await screen.findByText(reply)).toBeTruthy()
    const { catalog } = JSON.parse(String(rpc.mock.calls[1][3]?.input))
    expect(catalog[0].titleMatch).toBe(true)
    expect(catalog[1]).toMatchObject({ name: 'Motion', generates: 'animation' })
    expect(catalog).toHaveLength(9)
    expect(screen.getByRole('button', { name: 'Studio' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Motion' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Clips' })).toBeNull()
  })

  it('keeps an explicit output match even when the answer only mentions the main skill', async () => {
    const task = { title: 'Make a trailer', medium: 'video', terms: ['trailer'] }
    vi.spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify(task) })
      .mockResolvedValueOnce({
        text: JSON.stringify({ answer: 'Start with Trailer [[1]].', picks: [1], assetExclusion: 'no assets' })
      })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('skills', [{ name: 'trailer', source: 'community' }])
    setFeed('plugins', [{ name: 'cinema', description: 'Text to video generation' }])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'Make a trailer' } })
    fireEvent.submit(prompt().closest('form')!)
    const reply = 'For video assets, try Cinema. Start with Trailer.'
    expect(await screen.findByText(reply)).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Cinema' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: market.home.sidebar }))
    expect(within(await screen.findByRole('dialog')).getByText(reply)).toBeTruthy()
  })

  it('drops a rejected asset generator even when mentioned in the answer and picks', async () => {
    const task = { title: 'Debug a script', medium: 'animation', terms: ['debug'] }
    const result = {
      answer: 'Skip [[0]]. Use [[1]] to debug the script.',
      picks: [0, 1],
      assetExclusion: 'without creating assets'
    }
    vi.spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify(task) })
      .mockResolvedValueOnce({ text: JSON.stringify(result) })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('plugins', [{ name: 'motion', description: 'Image-to-animation generator' }])
    setFeed('skills', [{ name: 'debug', source: 'community' }])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'Fix my script without creating assets' } })
    fireEvent.submit(prompt().closest('form')!)
    await screen.findByRole('button', { name: market.home.sidebar })
    expect(screen.getByRole('button', { name: 'Debug' })).toBeTruthy()
    expect(screen.queryByText(/Motion/)).toBeNull()
  })

  it('finds the requested assets when generated search terms are too specific for any entry', async () => {
    const task = {
      title: 'Game assets',
      language: 'en',
      terms: ['free game models 3D assets', 'scene export pipeline']
    }
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify(task) })
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: 'Try [[0]].' }) })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('plugins', [
      { name: 'models-and-other-tools', description: 'Choose a chat model' },
      { name: 'sculptor', description: 'Create 3D models from sketches' }
    ])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'I need models and other 3D assets for a game' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText('Try Sculptor.')).toBeTruthy()
    const { catalog } = JSON.parse(String(rpc.mock.calls[1][3]?.input))
    expect(catalog.map((row: { name: string }) => row.name)).toEqual(['Sculptor'])
  })

  it('keeps the ranked picks and drops wrong-script prose before continuing the conversation', async () => {
    const terms = { text: JSON.stringify({ language: 'en', title: 'Game assets', terms: ['mesh'] }) }
    const wrong = 'Для моделей и контента лучше всего подойдёт редактор трёхмерной графики.'
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce(terms)
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: wrong + ' [[1]]', picks: [1] }) })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('skills', [
      { name: 'mesh', description: 'Mesh primer', source: 'official' },
      { name: 'mesh-editor', description: 'Build a 3D model.', source: 'official' }
    ])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'I want to make a game and need 3D models' } })
    fireEvent.submit(prompt().closest('form')!)
    const follow = await screen.findByRole('textbox', { name: market.home.followUp })
    expect(screen.queryByText(wrong, { exact: false })).toBeNull()
    expect(screen.getByRole('button', { name: 'Mesh Editor' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Mesh' })).toBeNull()
    expect(rpc.mock.calls[1][3]?.instructions).toContain('English')
    rpc.mockResolvedValueOnce(terms).mockResolvedValueOnce({
      text: JSON.stringify({ answer: 'Try [[1]].', picks: [1] })
    })
    fireEvent.change(follow, { target: { value: 'Which one?' } })
    fireEvent.submit(follow.closest('form')!)
    expect(await screen.findByText('Try Mesh Editor.')).toBeTruthy()
    const requests = rpc.mock.calls.filter(call => call[2] === 'llm.oneshot')
    expect(requests).toHaveLength(4)
    expect(JSON.stringify(requests)).not.toContain(wrong)
  })

  it('accepts a Russian answer to a Russian question in an English interface', async () => {
    const answer = 'Используйте [[0]] для проверки кода.'
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify({ language: 'ru', title: 'Проверка', terms: ['review'] }) })
      .mockResolvedValueOnce({ text: JSON.stringify({ answer, picks: [0] }) })
      .mockRejectedValue(new Error('Optional sources offline'))
    setFeed('skills', [reviewSkill])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'Как проверить мой код?' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText('Используйте Review для проверки кода.')).toBeTruthy()
    expect(rpc.mock.calls[1][3]?.instructions).toContain('Russian')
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
      { name: 'game-tips', source: 'official' },
      { name: 'make an orbit game ' + 'long paragraph '.repeat(10), source: 'community' }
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

  it('keeps follow-ups on the device after an unavailable model, until cleared', async () => {
    const rpc = vi.spyOn(gateway, 'requestGatewayForAgent').mockRejectedValue(new Error('provider_policy_may_restrict'))
    setFeed('skills', [
      { name: 'orbit-game', source: 'official' },
      { name: 'orbit-game', identifier: 'copy/orbit-game', source: 'community' },
      { name: 'orbit-animations', source: 'official' },
      { name: 'other-animations', source: 'official' }
    ])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'make an orbit game' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText(market.home.localSearch)).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Orbit Game' })).toBeTruthy()
    expect(screen.getAllByRole('button', { name: 'Orbit Game' })).toHaveLength(1)
    const follow = screen.getByRole('textbox', { name: market.home.followUp })
    fireEvent.change(follow, { target: { value: 'add animations' } })
    fireEvent.submit(follow.closest('form')!)
    expect(await screen.findByRole('button', { name: 'Orbit Animations' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Other Animations' })).toBeNull()
    expect(screen.queryByText(market.home.blocked)).toBeNull()
    expect(rpc.mock.calls.filter(call => call[2] === 'llm.oneshot')).toHaveLength(1)
    fireEvent.click(screen.getByRole('button', { name: clearSearch }))
    expect(prompt()).toBeTruthy()
  })

  it('keeps expanded catalog matches if the second model call fails', async () => {
    const rpc = vi
      .spyOn(gateway, 'requestGatewayForAgent')
      .mockResolvedValueOnce({ text: JSON.stringify({ title: 'Proofread', terms: ['review'] }) })
      .mockRejectedValue(new Error('offline'))
    setFeed('skills', [reviewSkill])
    await marketAt()
    fireEvent.change(prompt(), { target: { value: 'check my writing' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText(market.home.localSearch)).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Review' })).toBeTruthy()
    expect(rpc.mock.calls.filter(call => call[2] === 'llm.oneshot')).toHaveLength(2)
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
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: 'Try [[0]].', picks: [0] }) })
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
    expect(await screen.findByText('Try Review Checklist.')).toBeTruthy()
    const request = JSON.parse(String(rpc.mock.calls[1][3]?.input))
    expect(request.catalog.map((item: { name: string }) => item.name)).toEqual(['Review Checklist'])
    expect(screen.getByRole('button', { name: 'Review Checklist' })).toBeTruthy()
  })

  it('searches within the open list, and gives the list back with its filters once cleared', async () => {
    vi.spyOn(gateway, 'requestGatewayForAgent').mockRejectedValue(new Error('offline'))
    setFeed('plugins', [
      { name: 'recall-notes', category: 'memory', tier: 'official', stars: 5 },
      { name: 'meeting-notes', category: 'productivity', tier: 'official', stars: 9 }
    ])
    await marketAt('/capabilities?tab=plugins')
    fireEvent.click(await screen.findByRole('button', { name: c.filters }))
    const panel = await screen.findByRole('dialog', { name: c.filters })
    fireEvent.click(within(panel).getByRole('button', { name: 'Memory' }))
    fireEvent.keyDown(panel, { key: 'Escape' })
    expect(await screen.findByRole('button', { name: c.filtersActive(1) })).toBeTruthy()

    fireEvent.change(prompt(), { target: { value: 'take some notes' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(
      await screen.findByRole('heading', { level: 2, name: market.home.resultsFor('take some notes') })
    ).toBeTruthy()
    expect(await screen.findByRole('button', { name: 'Recall Notes' })).toBeTruthy()
    expect(screen.queryByText(/meeting.notes/i)).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: clearSearch }))
    expect(await screen.findByRole('heading', { level: 2, name: market.scopes.plugins })).toBeTruthy()
    expect(screen.getByRole('button', { name: c.filtersActive(1) })).toBeTruthy()
    expect(screen.queryByText(/meeting.notes/i)).toBeNull()
  })

  it('applies a filter picked during a search to the list that comes back', async () => {
    vi.spyOn(gateway, 'requestGatewayForAgent').mockReturnValue(new Promise(() => {}))
    setFeed('plugins', [
      { name: 'recall-notes', category: 'memory', tier: 'official', stars: 5 },
      { name: 'meeting-notes', category: 'productivity', tier: 'official', stars: 9 }
    ])
    await marketAt('/capabilities?tab=plugins')
    fireEvent.change(prompt(), { target: { value: 'take some notes' } })
    fireEvent.submit(prompt().closest('form')!)
    expect(await screen.findByText(market.home.thinking)).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: c.filters }))
    fireEvent.click(await screen.findByRole('button', { name: 'Memory' }))

    await waitFor(() => expect(screen.queryByText(market.home.thinking)).toBeNull())
    expect(await screen.findByRole('button', { name: c.filtersActive(1) })).toBeTruthy()
    expect(screen.queryByRole('dialog', { name: c.filters })).toBeNull()
    expect((prompt() as HTMLInputElement).value).toBe('take some notes')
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
      .mockResolvedValueOnce({ text: JSON.stringify({ title: 'Planning', terms: [] }) })
      .mockResolvedValueOnce({ text: JSON.stringify({ answer: 'Try [[0]].', picks: [0] }) })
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
