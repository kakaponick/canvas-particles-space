// The surrogate of the hole two leave (remnant_fit.ts), as the page and a film's render read it: a chunk of its
// own (remnant_table.ts), fetched the first time a second hole is shown, or before a film's first frame, and
// handed to the scene (scene.setRemnant), as a planet's map is. The scene reads no network, and the page's first
// script carries none of it.

import { decodeRemnant, type Remnant } from './remnant_fit'

let reading: Promise<Remnant> | null = null

/** Reads the table once for the page's life; a failed read is tried again at the next call. */
export function readRemnantTable (): Promise<Remnant> {
  if (!reading) {
    reading = import('./remnant_table')
      .then(module => decodeRemnant(module.REMNANT_TABLE))
      .catch(error => {
        reading = null
        throw error
      })
  }
  return reading
}
