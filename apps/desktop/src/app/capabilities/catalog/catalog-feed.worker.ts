// A dedicated worker, bundled through the `?worker` import in `catalog-data.ts`. The page imports
// this file's types only: importing a value would run the listener below on the page itself.
import { downloadCatalog } from './catalog-download'

/** What the page asks the feed worker for: one snapshot, handed back `sliceRows` rows at a time. */
export type CatalogFeedRequest = { url: string; stallMs: number; sliceRows: number }

/** The page's answer to a `rows` message once it has listed them: send the next slice. */
export type CatalogFeedNext = 'next'

/** What the worker answers: the snapshot's rows as JSON text, one slice per `next` in feed order,
 *  then `done`; or the one `error` that ended it. */
export type CatalogFeedMessage = { type: 'rows'; json: string } | { type: 'done' } | { type: 'error'; message: string }

const post = (message: CatalogFeedMessage) => postMessage(message)

/** Sends the next slice (or `done`); set once the snapshot is parsed. */
let sendNext: (() => void) | undefined

/** The skills snapshot is ~70 MB of JSON. Downloaded and parsed on the page's thread, its text
 *  and its parsed rows are several hundred megabytes allocated in one burst, and one pause that
 *  freezes the whole window for as long as the machine takes to find that memory. Here they are
 *  this thread's memory and this thread's pause, released when the page ends the worker. The rows
 *  go back as JSON text in slices the page parses in a few milliseconds each: text crosses
 *  threads as one copy, where a structured clone of the same rows would be rebuilt object by
 *  object on the page's thread. One slice per `next` from the page, so slices never queue up
 *  ahead of the page's own work. */
addEventListener('message', (event: MessageEvent<CatalogFeedRequest | CatalogFeedNext>) => {
  if (event.data === 'next') {
    sendNext?.()

    return
  }

  const { url, stallMs, sliceRows } = event.data

  void downloadCatalog(url, stallMs)
    .then(rows => {
      if (!Array.isArray(rows)) {
        throw new Error('Invalid catalog response')
      }

      let start = 0

      sendNext = () => {
        if (start >= rows.length) {
          post({ type: 'done' })

          return
        }

        post({ type: 'rows', json: JSON.stringify(rows.slice(start, start + sliceRows)) })
        start += sliceRows
      }

      sendNext()
    })
    .catch((error: unknown) => post({ type: 'error', message: error instanceof Error ? error.message : String(error) }))
})
