// @vitest-environment jsdom
import { afterEach, expect, it, vi } from 'vitest'

import { manageProvider, searchProvider } from './skill-catalog'

const scope = { connectionId: 'search-test', profile: 'alice' }

afterEach(() => vi.restoreAllMocks())

it('serializes searches across queries and releases the queue after a real rejection', async () => {
  let reject!: (error: Error) => void
  const api = vi.fn().mockImplementationOnce(() => new Promise((_, fail) => { reject = fail })).mockResolvedValue({ results: [] })
  window.hermesDesktop = { api } as unknown as typeof window.hermesDesktop
  const first = searchProvider(scope, 'one', 'old query', null).catch(error => error)
  const second = searchProvider(scope, 'two', 'new query', null)
  await vi.waitFor(() => expect(api).toHaveBeenCalled())
  const callsBeforeFailure = api.mock.calls.length
  reject(new Error('429 Catalog search is busy'))
  expect(await first).toEqual(new Error('429 Catalog search is busy'))
  await second
  expect(callsBeforeFailure).toBe(1)
  expect(api).toHaveBeenCalledTimes(2)
})

it('keeps independent connection and profile search queues', async () => {
  const releases: (() => void)[] = []
  const api = vi.fn().mockImplementation(() => new Promise(resolve => { releases.push(() => resolve({ results: [] })) }))
  window.hermesDesktop = { api } as unknown as typeof window.hermesDesktop
  const pending = [scope, { ...scope, profile: 'bob' }, { ...scope, connectionId: 'other' }].map(pin => searchProvider(pin, 'one', '', null))
  await vi.waitFor(() => expect(api).toHaveBeenCalledTimes(3))
  releases.forEach(release => release())
  await Promise.all(pending)
})

it('asks a source for its skills that are not live only when told to', async () => {
  const api = vi.fn().mockResolvedValue({ results: [] })
  window.hermesDesktop = { api } as unknown as typeof window.hermesDesktop
  await searchProvider(scope, 'plugin.team', '', null)
  await searchProvider(scope, 'plugin.team', '', null, undefined, true)
  const [plain, withInactive] = api.mock.calls.map(([request]) => new URLSearchParams(String(request.path).split('?')[1]))

  expect(plain.has('include_inactive')).toBe(false)
  expect(withInactive.get('include_inactive')).toBe('true')
})

it('sends a lifecycle change with its reason, and publish with none', async () => {
  const api = vi.fn().mockResolvedValue({ entry: {} })
  window.hermesDesktop = { api } as unknown as typeof window.hermesDesktop
  await manageProvider(scope, 'plugin.team:notes', 'takedown', 'Exposes credentials')
  await manageProvider(scope, 'plugin.team:notes', 'publish', null)

  expect(api.mock.calls.map(([request]) => [request.path, request.method, request.body])).toEqual([
    ['/api/skills/hub/manage', 'POST', { identifier: 'plugin.team:notes', action: 'takedown', reason: 'Exposes credentials' }],
    ['/api/skills/hub/manage', 'POST', { identifier: 'plugin.team:notes', action: 'publish' }]
  ])
})
