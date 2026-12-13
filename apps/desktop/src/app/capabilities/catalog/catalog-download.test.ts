// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fetchCatalog, parseCatalog } from './catalog-data'

beforeEach(() => {
  vi.useFakeTimers()
  // Node's native timeout uses internal timers; keep the baseline's browser
  // timeout on the same deterministic clock as the response fixture.
  vi.spyOn(AbortSignal, 'timeout').mockImplementation(ms => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(new DOMException('Timed out', 'TimeoutError')), ms)

    return controller.signal
  })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function serveStream() {
  let writer!: ReadableStreamDefaultController<Uint8Array>
  let signal!: AbortSignal
  const encoder = new TextEncoder()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url, options) => {
      signal = options.signal

      return new Response(
        new ReadableStream<Uint8Array>({
          start(controller) {
            writer = controller
            signal.addEventListener('abort', () =>
              controller.error(new DOMException('The user aborted a request.', 'AbortError'))
            )
          }
        })
      )
    })
  )

  return {
    send: (text: string) => writer.enqueue(encoder.encode(text)),
    close: () => writer.close(),
    fail: (error: Error) => writer.error(error),
    signal: () => signal
  }
}

describe('catalog download liveness', () => {
  it.each(['skills', 'plugins'] as const)(
    'finishes a progressing %s download beyond the old total deadline',
    async kind => {
      const stream = serveStream()

      const result = fetchCatalog(kind).then(
        value => ({ value }),
        error => ({ error })
      )

      await vi.advanceTimersByTimeAsync(40_000)
      stream.send('[{"name":"slow-')
      await vi.advanceTimersByTimeAsync(40_000)
      expect(stream.signal().aborted).toBe(false)
      stream.send('catalog","source":"official"}]')
      stream.close()
      expect(await result).toMatchObject({ value: [{ name: 'slow-catalog' }] })
      expect(vi.getTimerCount()).toBe(0)
    }
  )

  it('reports a stalled body as a timeout, not user cancellation', async () => {
    const stream = serveStream()
    const result = fetchCatalog('skills').catch(error => error)
    await vi.advanceTimersByTimeAsync(40_000)
    stream.send('[')
    await vi.advanceTimersByTimeAsync(60_001)
    expect(stream.signal().aborted).toBe(true)
    expect((await result).message).toMatch(/timed out/i)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('bounds waiting for response headers', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_url, options) =>
          new Promise((_resolve, reject) => {
            options.signal.addEventListener('abort', () =>
              reject(new DOMException('The user aborted a request.', 'AbortError'))
            )
          })
      )
    )
    const result = fetchCatalog('skills').catch(error => error)
    await vi.advanceTimersByTimeAsync(60_001)
    expect((await result).message).toMatch(/timed out/i)
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(['[]', 'not json'])('cleans its deadline after completion or malformed JSON: %s', async body => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(body))
    )
    const result = await fetchCatalog('skills').catch(error => error)

    if (body === '[]') {
      expect(result).toEqual([])
    } else {
      expect(result).toBeInstanceOf(SyntaxError)
    }

    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves transport errors and releases its deadline', async () => {
    const stream = serveStream()
    const error = new Error('connection reset')
    const result = fetchCatalog('skills').catch(error => error)
    await vi.advanceTimersByTimeAsync(1)
    stream.fail(error)
    expect(await result).toBe(error)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('preserves HTTP errors and releases its deadline', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('', { status: 503 }))
    )
    await expect(fetchCatalog('plugins')).rejects.toThrow('Catalog HTTP 503')
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('catalog download through the feed worker', () => {
  const rows = [
    { name: 'one', identifier: 'a/one', source: 'github' },
    { name: 'two', identifier: 'a/two', source: 'github' }
  ]

  /** Stands in for the feed worker: records what the page sends it, and answers as the test says. */
  function stubWorker() {
    const sent: unknown[] = []
    const made: FakeWorker[] = []

    class FakeWorker {
      onmessage: ((event: { data: unknown }) => void) | null = null
      onerror: (() => void) | null = null
      terminated = false

      constructor() {
        made.push(this)
      }

      postMessage(message: unknown) {
        sent.push(message)
      }

      terminate() {
        this.terminated = true
      }
    }

    vi.stubGlobal('Worker', FakeWorker)

    return {
      sent,
      answer: (data: unknown) => made[0]?.onmessage?.({ data }),
      fail: () => made[0]?.onerror?.(),
      terminated: () => made[0]?.terminated
    }
  }

  it('lists each slice the worker sends, asks for the next one, and ends the worker', async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const feed = stubWorker()
    const result = fetchCatalog('skills')

    expect(feed.sent).toEqual([
      { url: 'https://nousresearch.github.io/hermes-agent/docs/api/skills.json', stallMs: 60_000, sliceRows: 1000 }
    ])

    feed.answer({ type: 'rows', json: JSON.stringify([rows[0]]) })
    feed.answer({ type: 'rows', json: JSON.stringify([rows[1]]) })
    expect(feed.sent.slice(1)).toEqual(['next', 'next'])
    feed.answer({ type: 'done' })

    expect(await result).toEqual(parseCatalog('skills', rows))
    expect(feed.terminated()).toBe(true)
    // The page's own thread downloaded nothing.
    expect(fetch).not.toHaveBeenCalled()
  })

  it("fails with the worker's download error, without a second download in place", async () => {
    const fetch = vi.fn()
    vi.stubGlobal('fetch', fetch)
    const feed = stubWorker()
    const result = fetchCatalog('plugins').catch(error => error)

    feed.answer({ type: 'error', message: 'Catalog HTTP 503' })

    expect((await result).message).toBe('Catalog HTTP 503')
    expect(feed.terminated()).toBe(true)
    expect(fetch).not.toHaveBeenCalled()
  })

  it('downloads in place when the worker cannot start', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify(rows)))
    )
    const feed = stubWorker()
    const result = fetchCatalog('skills')

    feed.fail()

    expect(await result).toEqual(parseCatalog('skills', rows))
    expect(feed.terminated()).toBe(true)
  })
})
