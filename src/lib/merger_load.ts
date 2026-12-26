// Loads merger_attach.ts, a chunk of its own, for the page (the first time a second hole is shown) and a film's render
// (before its first frame), which hand it to the scene (scene.setMergerPhases) as a planet's map is: the scene reads no
// network, and the page's first script carries none of the tables.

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
