import { describe, expect, it } from 'vitest'

import { type CatalogKind, parseCatalog } from '../catalog/catalog-data'
import { type CatalogSort, EMPTY_FACETS } from '../catalog/catalog-query'

import { queryMarket, rankTask, taskMatcher, taskQuery } from './market-task'

interface Listing {
  description?: string
  identifier?: string
  name: string
}

const search = (rows: Listing[], query: string, kind: CatalogKind = 'skills', sort: CatalogSort = 'discover') =>
  queryMarket(parseCatalog(kind, rows), EMPTY_FACETS, query, () => false, kind, sort).map(entry => entry.name)

const named = (...names: string[]): Listing[] => names.map(name => ({ name }))

it('names the task in a request, and finds it in any form', () => {
  expect(taskQuery('I want to review a pull request')).toBe('review pull request')
  expect(taskMatcher('Help me with taking notes')('note taking')).toBe(true)
  expect(taskMatcher('review pull requests')('reviews a request')).toBe(false)
  expect(taskMatcher('')('anything')).toBe(false)
})

describe('queryMarket', () => {
  const rows = [
    { name: 'profile-models', description: 'Compare AI models and make a report.' },
    { name: 'mesh-tool', description: 'Create a 3D model from a photo.' },
    { name: '3d-modeling' },
    { name: 'blender-3d-models' },
    { name: 'blender', description: 'Scenes and rendering.' }
  ]

  it('ranks the same tools first for every wording, and never a tool about another kind of model', () => {
    const topic = search(rows, '3D modelling')
    expect(topic).toEqual(['3d-modeling', 'blender-3d-models', 'mesh-tool'])
    expect(search(rows, 'I want to make 3D models')).toEqual(topic)
    expect(search(rows, 'What is the best way to make 3-D models?')).toEqual(topic)
  })

  it('follows a real change of intent', () => {
    expect(search(rows, 'I want to use Blender')[0]).toBe('blender')
    expect(search(rows, 'I want to make 3D models in Blender')[0]).toBe('blender-3d-models')
  })

  it('puts a tool the request names ahead of those that only describe the task', () => {
    const tools = [
      { name: 'studio', description: 'Make a 3D model and export it to Blender.' },
      { name: 'blender', description: 'Scenes and rendering.' },
      { name: 'models', description: 'Compare AI models.' },
      { name: 'model-notes', description: 'Notes about AI models.' }
    ]
    expect(search(tools, 'I want to make 3D models in Blender')).toEqual(['blender', 'studio'])
  })

  it('goes by the subject, not by the words around it', () => {
    expect(search(named('make-offers-good', 'marp-presentations'), 'make good presentations')).toEqual([
      'marp-presentations'
    ])
  })

  it('ignores words that no listing has', () => {
    expect(search(named('blender', 'sheets'), 'Use Rhino instead of Blender')).toEqual(['blender'])
    expect(search(named('python', 'sheets'), 'напиши код на python')).toEqual(['python'])
  })

  it('puts a tool made for the task ahead of one that only mentions it', () => {
    const tools = [
      { name: 'atlas', description: 'Maps, charts, tables, timelines, boards, 3D models and many more things to see.' },
      { name: 'meshly', description: 'Text to 3D models. Rig and print 3D models.' }
    ]
    expect(search(tools, 'I want to make 3D models')).toEqual(['meshly', 'atlas'])
  })

  it('keeps a one-word name behind those that cover more of the request', () => {
    const notes = [
      { name: 'meeting' },
      { name: 'meeting-notes', description: 'Pull the tasks out of a call.' },
      { name: 'meeting-notes-to-tasks' },
      { name: 'task-notes' }
    ]
    expect(search(notes, 'Turn meeting notes into tasks').slice(0, 2)).toEqual([
      'meeting-notes-to-tasks',
      'meeting-notes'
    ])
  })

  it('leads with a listing that has the typed name or words', () => {
    expect(search(named('3d-model-generator', '3d-models'), '3D models')[0]).toBe('3d-models')
    expect(search(named('text-to-speech', 'speech-to-text'), 'speech to text')[0]).toBe('speech-to-text')
  })

  it('matches whole words, not the start of another one', () => {
    expect(search(named('paste-chat', 'past-chat-finder'), 'Find something from a past chat')).toEqual([
      'past-chat-finder'
    ])
  })

  it('does not rank a listing by a name that is a whole paragraph', () => {
    const paragraph = 'personnel ' + 'screen recording lookup '.repeat(8)
    expect(search(named(paragraph, 'screen-recording-kit'), 'screen recording')[0]).toBe('screen-recording-kit')
  })

  it('keeps the chosen order among equal matches, and one name from filling the first row', () => {
    const photos = named('photo-frame', 'photo-album', 'photo-notes')
    expect(search(photos, 'I want to edit photos', 'plugins', 'name')).toEqual([
      'photo-album',
      'photo-frame',
      'photo-notes'
    ])
    const managers = [
      { name: 'memory-manager', identifier: 'one/memory-manager' },
      { name: 'memory-manager', identifier: 'two/memory-manager' },
      { name: 'auto-memory-manager' }
    ]
    expect(search(managers, 'manage my memory')).toEqual(['memory-manager', 'auto-memory-manager', 'memory-manager'])
  })
})

describe('rankTask in a conversation', () => {
  const rank = (rows: Listing[], question: string, earlier: string) =>
    rankTask(parseCatalog('skills', rows), question, [earlier])

  it('narrows the last task, leading with the newest words', () => {
    const found = rank(
      named('orbit-game', 'orbit-animations', 'other-animations'),
      'add animations',
      'make an orbit game'
    )
    expect(found[0].entry.name).toBe('orbit-animations')
    expect(found.filter(({ continues }) => continues).map(({ entry }) => entry.name)).toEqual(['orbit-animations'])
  })

  it('leaves the last task for a new one', () => {
    const found = rank(named('review-requests', 'wedding-planner'), 'plan a wedding', 'review a pull request')
    expect(found.map(({ entry }) => entry.name)).toEqual(['wedding-planner'])
  })

  it('stays on the task when a follow-up says nothing about it', () => {
    const found = rank(named('pull-request-review', 'thank-you-notes'), 'thanks', 'review a pull request')
    expect(found.map(({ entry }) => entry.name)).toEqual(['pull-request-review'])
  })
})
