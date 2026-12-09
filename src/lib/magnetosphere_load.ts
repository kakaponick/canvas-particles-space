// The table of a neutron star's twisted magnetosphere (magnetosphere.ts), as the page and a film's render read
// it: a chunk of its own (magnetosphere_table.ts), fetched the first time a twisted star is shown, or before a
// film's first frame, and handed to the scene (scene.setMagnetosphere), as a planet's map is. The scene reads no
// network, and the page's first script carries none of it.

import { decodeMagnetosphere, type Magnetosphere } from './magnetosphere'
import type { SimulationSettings } from './simulation_presets'

let reading: Promise<Magnetosphere> | null = null

/** Reads the table once for the page's life; a failed read is tried again at the next call. */
export function readMagnetosphereTable (): Promise<Magnetosphere> {
  if (!reading) {
    reading = import('./magnetosphere_table')
      .then(module => decodeMagnetosphere(module.MAGNETOSPHERE_TABLE))
      .catch(error => {
        reading = null
        throw error
      })
  }
  return reading
}

/** Whether settings show a twisted star, whose loops need the table. */
export function showsTwistedStar (state: Pick<SimulationSettings, 'neutronStar' | 'neutronTwist'>) {
  return state.neutronStar > 0 && state.neutronTwist > 0
}
