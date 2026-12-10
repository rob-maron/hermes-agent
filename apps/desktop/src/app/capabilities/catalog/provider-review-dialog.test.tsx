import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'

import { queryClient } from '@/lib/query-client'
import type { CatalogReview } from '@/types/skill-catalog'

import type { useProviderAction } from './provider-action'
import { ProviderReviewDialog } from './provider-review-dialog'
import { skillOutline } from './skill-preview'

afterEach(() => { cleanup(); queryClient.clear() })

const share: CatalogReview = {
  review_id: 'review-1',
  action: 'share',
  identifier: 'plugin.team:incident-timeline',
  version: '1',
  installation_revision: null,
  target_relative_path: 'incident-timeline',
  summary: 'Your team can install it right away; the server scans it again first.\nBuild a timestamped incident timeline.',
  files: [{ path: 'SKILL.md', size: 2048, change: 'add' }, { path: 'skill.manifest.json', size: 310, change: 'add' }],
  preview_complete: true,
  scan: { verdict: 'safe', policy: 'allow', summary: 'Local checks passed.', findings: [], complete: true },
  acknowledgements_required: [],
  policy_revision: 'policy-1',
  content_digest: 'sha256:abc',
  setup_guidance: [],
  confirmable: true,
  review_token: 'token-1',
  expires_at_ms: Date.now() + 60_000
}

const skill = '---\nname: incident-timeline\n---\n# Incident timeline\n\nPaste the chat and logs.\n\n## When to use\n\n## Steps\n'

it('shows a share as its card and sections, with the SKILL.md and files a click away', async () => {
  const api = vi.fn(async (_request: { path: string }) => ({ content: skill, name: 'incident-timeline', path: '' }))
  window.hermesDesktop = { api } as unknown as typeof window.hermesDesktop
  const confirm = vi.fn()

  const controller = {
    state: { identifier: share.identifier, action: 'share', busy: false, review: share },
    confirm,
    close: vi.fn(),
    resume: vi.fn()
  } as unknown as ReturnType<typeof useProviderAction>

  render(<QueryClientProvider client={queryClient}><ProviderReviewDialog controller={controller} profile="alice" /></QueryClientProvider>)

  expect(screen.getByRole('heading', { name: 'Share incident-timeline' })).toBeTruthy()
  expect(screen.getByText('Your team can install it right away; the server scans it again first.')).toBeTruthy()
  expect(screen.getByText('Build a timestamped incident timeline.')).toBeTruthy()
  expect(await screen.findByText('When to use · Steps')).toBeTruthy()
  expect(api.mock.calls[0]![0]).toMatchObject({ path: '/api/skills/content?name=incident-timeline' })

  expect(screen.queryByText(/Paste the chat and logs/)).toBeNull()
  expect(screen.queryByText('Local checks passed.')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'SKILL.md' }))
  expect(screen.getByText(/Paste the chat and logs/)).toBeTruthy()

  expect(screen.queryByText('skill.manifest.json')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '2 files' }))
  expect(screen.getByText('skill.manifest.json')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Confirm share' }))
  expect(confirm).toHaveBeenCalledWith([])
})

it('outlines a skill by its sections, skipping code and a lone title', () => {
  expect(skillOutline('# Title\n## When to use\n```\n## not a heading\n```\n## **Steps**')).toEqual(['When to use', 'Steps'])
  expect(skillOutline('# Title\n### Setup\n### Usage')).toEqual(['Setup', 'Usage'])
  expect(skillOutline('# Title\nJust prose.')).toEqual([])
})

it('folds many warnings behind their count and accepts every required one at once', async () => {
  window.hermesDesktop = { api: vi.fn(async () => ({ content: skill, name: 'incident-timeline', path: '' })) } as unknown as typeof window.hermesDesktop
  const finding = (id: string, file: string, required: boolean) => ({ id, severity: 'medium' as const, category: 'network', file, line: 3, description: `Finding ${id}`, acknowledgement_required: required })
  const flagged: CatalogReview = {
    ...share,
    scan: { ...share.scan, policy: 'acknowledge', findings: [finding('a', 'SKILL.md', true), finding('b', 'SKILL.md', true), finding('c', 'run.sh', false), finding('d', 'run.sh', false)] },
    acknowledgements_required: ['a', 'b']
  }
  const confirm = vi.fn()
  const controller = { state: { identifier: share.identifier, action: 'share', busy: false, review: flagged }, confirm, close: vi.fn(), resume: vi.fn() } as unknown as ReturnType<typeof useProviderAction>

  render(<QueryClientProvider client={queryClient}><ProviderReviewDialog controller={controller} profile="alice" /></QueryClientProvider>)

  expect(screen.queryByText('Finding a')).toBeNull()
  const send = screen.getByRole<HTMLButtonElement>('button', { name: 'Confirm share' })
  expect(send.disabled).toBe(true)
  fireEvent.click(screen.getByRole('checkbox', { name: 'Accept all 2 warnings' }))
  expect(send.disabled).toBe(false)
  fireEvent.click(screen.getByRole('button', { name: '4 warnings in 2 files' }))
  expect(screen.getByText('Finding c')).toBeTruthy()
  fireEvent.click(send)
  expect(confirm).toHaveBeenCalledWith(['a', 'b'])
})
