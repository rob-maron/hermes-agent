/** Downloads one published catalog snapshot and returns its parsed JSON. It imports nothing from
 *  the app: the feed worker (`catalog-feed.worker.ts`) runs it off the page's thread, and
 *  `fetchCatalog` runs it in place where there is no worker.
 *
 *  Bounds inactivity, not total transfer time: a large skills snapshot can take minutes on a
 *  healthy slow connection. Headers and each body chunk get the same `stallMs` deadline; an
 *  actually stalled download still terminates. */
export async function downloadCatalog(url: string, stallMs: number): Promise<unknown> {
  const controller = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined

  const armDeadline = () => {
    clearTimeout(timer)
    timer = setTimeout(() => controller.abort(), stallMs)
  }

  armDeadline()

  try {
    // Same published snapshots as the docs galleries; no per-entry fan-out.
    const response = await fetch(url, { credentials: 'omit', signal: controller.signal })

    if (!response.ok) {
      throw new Error(`Catalog HTTP ${response.status}`)
    }

    if (!response.body) {
      return await response.json()
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    const chunks: string[] = []
    armDeadline()

    try {
      while (true) {
        const { done, value } = await reader.read()

        if (done) {
          break
        }

        if (value.byteLength > 0) {
          armDeadline()
        }

        chunks.push(decoder.decode(value, { stream: true }))
      }
    } finally {
      reader.releaseLock()
    }

    clearTimeout(timer)
    chunks.push(decoder.decode())

    return JSON.parse(chunks.join(''))
  } catch (error) {
    // Chromium can turn our abort into "The user aborted a request." The
    // controller, not that browser-dependent exception name, owns the cause.
    if (controller.signal.aborted) {
      throw new Error(`Catalog download timed out after ${stallMs / 1000} seconds without progress. Please try again.`)
    }

    throw error
  } finally {
    clearTimeout(timer)
  }
}
