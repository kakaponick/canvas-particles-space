// The merger's phases (merger_attach.ts, the tables of SEOBNRv5HM's own run), as the page and a film's render read
// them: a chunk of their own, fetched the first time a second hole is shown, or before a film's first frame, and
// handed to the scene (scene.setMergerPhases), as a planet's map is. The scene reads no network, and the page's
// first script carries none of them.

import type { MergerPhases } from './merger_fits'

let reading: Promise<MergerPhases> | null = null

/** Reads the tables once for the page's life; a failed read is tried again at the next call. */
export function readMergerPhases (): Promise<MergerPhases> {
  if (!reading) {
    reading = import('./merger_attach')
      .catch(error => {
        reading = null
        throw error
      })
  }
  return reading
}
