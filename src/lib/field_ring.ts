// The dashed circle Light Front draws round the main hole where its field for light ends (gridFrontField,
// shown at gridFrontFieldLine): the textbook's "strong gravitational field" drawn as a zone. Each dash is one
// row of a photon table (photons.ts layout), a short arc of the circle sampled by its length, so the photon
// program draws it on the sheet's surface as it draws photons, hidden behind the hole's shadow; it is filled
// once when the circle's radius changes, never per frame

import { PHOTON_COLUMNS, PHOTON_SAMPLES, layTicks, setClock, type PhotonClock } from './photons'
import { createPhotonSettings, type PhotonSettings } from './photon_program'
import { readSceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'

// How many dashes go round the circle and the share of each dash's place they fill are knobs (Field Line Dashes,
// Field Line Fill: gridFrontFieldDashes, gridFrontFieldDash), which the scene reads (G9)

export interface FieldRingSettings extends PhotonSettings {
  // The circle's radius, in throat radii from the hole
  radius: number
}

export function createFieldRingSettings (): FieldRingSettings {
  return { ...createPhotonSettings(), radius: 0 }
}

// The arc's length at each sample of the table being filled
const ticks = new Float64Array(PHOTON_SAMPLES)

/**
 * Every dash into the table: row i starts at its own angle and runs along the circle, a sample at each run of
 * a clock that reaches the dash's length (the run it is drawn at), which it sets in `clock`
 */
export function traceFieldRing (table: Float32Array, count: number, ring: FieldRingSettings, clock: PhotonClock) {
  const radius = Math.max(ring.radius, 0.01)
  setClock(clock, 0, Math.max(ring.run, 0.01))
  layTicks(clock, ticks)
  for (let row = 0; row < count; row++) {
    const base = row * PHOTON_COLUMNS * 2
    const start = row / count * 2 * Math.PI
    for (let s = 0; s < PHOTON_SAMPLES; s++) {
      const angle = start + ticks[s] / radius
      table[base + 2 * s] = radius * Math.cos(angle)
      table[base + 2 * s + 1] = radius * Math.sin(angle)
    }
    table[base + 2 * PHOTON_SAMPLES] = 0
    table[base + 2 * PHOTON_SAMPLES + 1] = 0
    table[base + 2 * PHOTON_SAMPLES + 2] = -1
    table[base + 2 * PHOTON_SAMPLES + 3] = 0
  }
}

/**
 * Lays the dashed circle where Light Front's field for light ends (Field Line), while the sheet has a throat
 * (`throat` its radius); its trace is made again (`version`) only when the field's reach moves.
 */
export function layFieldRing (ring: FieldRingSettings, state: SimulationSettings, throat: number) {
  ring.brightness = throat > 0 && state.gridFrontField > 0 ? state.gridFrontFieldLine : 0
  if (ring.brightness > 0) {
    ring.count = state.gridFrontFieldDashes
    ring.x = 0
    ring.y = 0
    ring.traceX = 0
    ring.traceY = 0
    const dash = state.gridFrontFieldDash * 2 * Math.PI * state.gridFrontField / state.gridFrontFieldDashes
    ring.run = dash
    ring.trail = dash
    ring.width = state.gridFrontFieldWidth
    ring.fade = 1
    if (ring.radius !== state.gridFrontField) {
      ring.radius = state.gridFrontField
      ring.version++
    }
    readSceneColor(ring.color, state.gridFrontFieldColor)
  }
}
