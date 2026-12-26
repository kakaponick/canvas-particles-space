// The table of the hole two leave (remnant_fit.ts): a chunk of its own (remnant_table.ts) that the page fetches the
// first time a second hole is shown, and a film's render before its first frame, and hands to scene.setRemnant, as a
// planet's map. The scene reads no network, and the page's first script carries none of it.

import { decodeRemnant, type Remnant } from './remnant_fit'

let reading: Promise<Remnant> | null = null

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
