import { describe, expect, it } from 'vitest'

import { findWords, refinesTask, taskWords } from './market-words'

const named = (query: string) => taskWords(query).flatMap(({ filler, word }) => (filler ? [] : [word]))

describe('taskWords', () => {
  it('sets the words that name the task apart from those that only ask for it', () => {
    for (const wording of [
      '3D models',
      'I want to make 3D models',
      "I'd love to make 3D models",
      'What is the best way to make 3-D models?',
      'quickly make beautiful 3D models for free'
    ]) {
      expect(named(wording)).toEqual(['3d', 'models'])
    }
    expect(named('Find emails that need a reply')).toEqual(['emails', 'reply'])
  })

  it('takes an asking word for a thing after an article, and when there is no other word', () => {
    expect(named('Sketch a figure')).toEqual(['sketch', 'figure'])
    expect(named('set up a help desk')).toEqual(['help', 'desk'])
    expect(named('make it better')).toEqual(['make', 'better'])
  })

  it('keeps small words that are part of a longer one', () => {
    expect(named('to do list')).toEqual(['to', 'do', 'list'])
    expect(named('sign-up form')).toEqual(['sign', 'up', 'form'])
  })
})

describe('findWords', () => {
  const finds = (word: string, text: string) => findWords(word).isIn(text)

  it.each([
    ['modeling', 'models'],
    ['modelling', 'model'],
    ['writing', 'write'],
    ['generate', 'generator'],
    ['generation', 'generating'],
    ['api', 'apis'],
    ['apps', 'app'],
    ['bug', 'bugs'],
    ['run', 'running'],
    ['query', 'queries'],
    ['memories', 'memory'],
    ['movies', 'movie']
  ])('finds %s as %s, and the other way round', (one, other) => {
    expect(finds(one, `a ${other} tool`)).toBe(true)
    expect(finds(other, `a ${one} tool`)).toBe(true)
  })

  it.each([
    ['past', 'paste'],
    ['note', 'not'],
    ['note', 'notion'],
    ['news', 'new'],
    ['marketing', 'market'],
    ['modelo', 'modelopt'],
    ['canvas', 'canva']
  ])('does not take %s for %s', (one, other) => {
    expect(finds(one, `a ${other} tool`)).toBe(false)
    expect(finds(other, `a ${one} tool`)).toBe(false)
  })

  it('finds who or what does it', () => {
    expect(finds('write', 'a resume writer')).toBe(true)
    expect(finds('solve', 'a problem solver')).toBe(true)
  })

  it('finds words that are next to each other, and counts them', () => {
    expect(findWords('pull', 'requests').isIn('review a pull request')).toBe(true)
    expect(findWords('pull', 'requests').isIn('requests to pull')).toBe(false)
    expect(findWords('model').count('a model of models')).toBe(2)
  })
})

it('tells a follow-up that narrows the task from a new one', () => {
  expect(refinesTask('on my mac')).toBe(true)
  expect(refinesTask('add animations')).toBe(true)
  expect(refinesTask('plan a wedding')).toBe(false)
})
