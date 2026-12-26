// Sheet Beams (gridBeams): two beams of light along the space sheet's dented surface at one pace, side by side across
// the main hole's well. The textbook picture of why light past a mass comes late: the far beam keeps to the flat sheet,
// the near one runs down the well's wall and up, so the same run takes it less far.
// - A picture, not general relativity's delay (Light Front's eikonal, light_front.ts): only the sheet's drawn depth
//   lengthens the way, and the beams cross the plane straight, unbent
// - Each fills a row of a photon table (photons.ts layout), drawn by the photon program, riding the sheet as photons do

import { LONGEST_RUN, PHOTON_COLUMNS, PHOTON_SAMPLES, layTicks, setClock, type PhotonClock } from './photons'
import { kerrSheetThroat } from './sheet_kerr'
import { sheetDent, spaceScale, type GridSettings } from './space_grid'
import { readSceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import { createPhotonSettings, type PhotonSettings } from './photon_program'

// The walk's step across the plane, throat radii: WALK_STEP near the well, far finer than a tick of run, and WALK_SHARE
// of the distance farther out, where the surface's slope falls with distance (as r^-2 under slowed time, r^-1/2 under
// curved space) and a chord misses the surface's length by its curvature squared. Both beams walk to their table's end
// in some 2 ms from any start, 1 100 radii out included, within 0.002 radii of the surface's own length
// (scripts/laws/sheet_measure.mjs)
const WALK_STEP = 0.004
const WALK_SHARE = 0.002

export interface BeamSettings extends PhotonSettings {
  // Throat radii: `start` along the plane's first direction from the hole; `near`, `far` each beam's distance from the
  // hole's line, on opposite sides
  start: number
  near: number
  far: number
  // Throat radii, as sheetDent takes them: the well's depth at the throat; a star's surface, 0 for a hole
  depth: number
  star: number
  // As the surface is drawn: Well Shape, the sheet's edge in throat radii, and the space well's unit in the depth's
  // (spaceScale in space_grid.ts)
  shape: number
  rim: number
  scale: number
  // Main hole's spin along the sheet's normal (GridSettings.spin); the surface is its equator
  spin: number
}

export function createBeamSettings (): BeamSettings {
  return { ...createPhotonSettings(), start: -12, near: 1.3, far: 8, depth: 0, star: 0, shape: 0, rim: 1, scale: spaceScale(1), spin: 0 }
}

// Twin of sheetDepth in SHEET_GLSL: the main hole's depth under `beams`' well, throat radii
function depthAt (x: number, y: number, beams: BeamSettings) {
  return beams.depth * sheetDent(Math.hypot(x, y), 1, beams.star, beams.shape, beams.rim, beams.scale, beams.spin)
}

// Fills row `row` with the beam's place across the plane at each run of `ticks` along the surface, from (start, lane)
// along the first direction. At the throat, `throatRim` throat radii out, it stops
function walk (table: Float32Array, row: number, start: number, lane: number, beams: BeamSettings, ticks: Float64Array, throatRim: number) {
  const base = row * PHOTON_COLUMNS * 2
  let x = start
  let z = depthAt(x, lane, beams)
  let run = 0
  let taken = -1
  table[base] = x
  table[base + 1] = lane
  for (let s = 1; s < PHOTON_SAMPLES; s++) {
    const target = ticks[s]
    while (taken < 0 && run < target) {
      const across = Math.max(WALK_STEP, WALK_SHARE * Math.hypot(x, lane))
      const nextX = x + across
      if (Math.hypot(nextX, lane) <= throatRim) {
        taken = run
        break
      }
      const nextZ = depthAt(nextX, lane, beams)
      const step = Math.hypot(across, nextZ - z)
      if (run + step >= target) {
        const share = (target - run) / step
        x += across * share
        z += (nextZ - z) * share
        run = target
        break
      }
      x = nextX
      z = nextZ
      run += step
    }
    table[base + 2 * s] = x
    table[base + 2 * s + 1] = lane
  }
  // Past the table it flies on along the plane; one taken stays at the throat
  table[base + 2 * PHOTON_SAMPLES] = taken < 0 ? 1 : 0
  table[base + 2 * PHOTON_SAMPLES + 1] = 0
  table[base + 2 * PHOTON_SAMPLES + 2] = taken
  table[base + 2 * PHOTON_SAMPLES + 3] = 0
}

/**
 * Makes a filler of both beams' table, each with its own `ticks` scratch (the renderer's, a law's). It centres `clock`
 * where they cross the well's line, reaching LONGEST_RUN, so the table holds them as far as Beam Run reaches from any
 * Beam Start. Row 0 the near beam, row 1 the far one on the other side of the hole, so it never crosses the near one's
 * dip on screen
 */
export function createBeamTrace () {
  const ticks = new Float64Array(PHOTON_SAMPLES)
  return (table: Float32Array, count: number, beams: BeamSettings, clock: PhotonClock) => {
    const throatRim = beams.spin > 0 ? kerrSheetThroat(beams.spin) : 1
    setClock(clock, -beams.start, LONGEST_RUN)
    layTicks(clock, ticks)
    walk(table, 0, beams.start, beams.near, beams, ticks, throatRim)
    if (count > 1) walk(table, 1, beams.start, -beams.far, beams, ticks, throatRim)
  }
}

/**
 * Lays Sheet Beams on the sheet as `grid` lies (throat, dent, spin); retraced (`version`) only when what they run along
 * moves
 */
export function layBeams (beams: BeamSettings, grid: GridSettings, state: SimulationSettings) {
  beams.brightness = grid.throat > 0 ? state.gridBeams : 0
  if (beams.brightness > 0) {
    beams.count = 2
    beams.x = 0
    beams.y = 0
    beams.traceX = 0
    beams.traceY = 0
    beams.run = state.gridBeamRun
    beams.trail = state.gridBeamTrail
    beams.width = state.gridBeamWidth
    beams.fade = state.gridBeamFade
    const depth = grid.depth / grid.throat
    const rim = grid.span / Math.max(grid.throat, 0.000001)
    const scale = spaceScale(grid.wellWidth)
    if (beams.start !== state.gridBeamX || beams.near !== state.gridBeamNear || beams.far !== state.gridBeamFar || beams.depth !== depth || beams.star !== grid.star ||
      beams.shape !== grid.shape || beams.rim !== rim || beams.scale !== scale || beams.spin !== grid.spin) {
      beams.start = state.gridBeamX
      beams.near = state.gridBeamNear
      beams.far = state.gridBeamFar
      beams.depth = depth
      beams.star = grid.star
      beams.shape = grid.shape
      beams.rim = rim
      beams.scale = scale
      beams.spin = grid.spin
      beams.version++
    }
    readSceneColor(beams.color, state.gridBeamColor)
  }
}
