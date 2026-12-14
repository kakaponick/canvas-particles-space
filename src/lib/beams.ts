// Sheet Beams (gridBeams): two beams of light that run along the space sheet's dented surface at one pace,
// side by side across the main hole's well, the textbook's picture of why light past a mass comes late: the
// far beam keeps to the flat sheet, the near one runs down the well's wall and back up, so the same run along
// the surface takes it less far ahead. A picture, not general relativity's delay (that is Light Front's
// eikonal, light_front.ts): here only the sheet's drawn depth lengthens the way, and the beams go straight
// across the plane, unbent. Each beam fills one row of a photon table (photons.ts layout), so the photon
// program draws it, riding the sheet as the photons do: on the table's clock, its core where the beams cross
// the well's line, so the table holds them as far as Beam Run reaches from any start Beam Start sets. It is
// filled when the beams' lanes, their start or the well change, never per frame while they stand

import { LONGEST_RUN, PHOTON_COLUMNS, PHOTON_SAMPLES, layTicks, setClock, type PhotonClock } from './photons'
import { kerrSheetThroat } from './sheet_kerr'
import { sheetDent, spaceScale, type GridSettings } from './space_grid'
import { readSceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import { createPhotonSettings, type PhotonSettings } from './photon_program'

// The step the walk along the surface takes across the plane, in throat radii: far finer than a tick of run
// near the well, and WALK_SHARE of the distance from it farther out, where the surface's slope falls with the
// distance (as its inverse square under slowed time, its root under curved space) and a step's chord leaves
// the surface's length by its curvature squared: both beams are walked to the end of their table in some 2 ms
// from any start, 1 100 radii out included, and stand within 0.002 radii of the surface's own length
// (scripts/laws/sheet_measure.mjs)
const WALK_STEP = 0.004
const WALK_SHARE = 0.002

export interface BeamSettings extends PhotonSettings {
  // Where both beams start across the plane, in throat radii from the hole along its first direction, and how
  // far from the hole's line each runs, in throat radii (the near beam on one side, the far one on the other)
  start: number
  near: number
  far: number
  // The well's depth at the throat in throat radii, and a star's surface in throat radii (0: a hole), as the
  // sheet's dent takes them
  depth: number
  star: number
  // Well Shape and the sheet's edge in throat radii, as the surface is drawn, and the well of space's unit in
  // the depth's (spaceScale in space_grid.ts)
  shape: number
  rim: number
  scale: number
  // The main hole's spin along the sheet's normal, whose equator the surface is (GridSettings.spin)
  spin: number
}

export function createBeamSettings (): BeamSettings {
  return { ...createPhotonSettings(), start: -12, near: 1.3, far: 8, depth: 0, star: 0, shape: 0, rim: 1, scale: spaceScale(1), spin: 0 }
}

// The depth of the sheet at a place, in throat radii, as SHEET_GLSL's sheetDepth gives it for the main hole
// under `beams`' well
function depthAt (x: number, y: number, beams: BeamSettings) {
  return beams.depth * sheetDent(Math.hypot(x, y), 1, beams.star, beams.shape, beams.rim, beams.scale, beams.spin)
}

// One beam into table row `row`: its place across the plane at each of the table's runs `ticks` along the
// surface, starting at (start, lane) and running along the plane's first direction. A beam that meets the
// throat, `throatRim` throat radii from the hole, stops there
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
      // The last step is cut where the run reaches the sample, so the sample stands on it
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
 * What lays both beams into a table, on a clock centred where they cross the well's line and reaching
 * LONGEST_RUN, which it sets in `clock`: row 0 the near one, row 1 the far one on the other side of the hole,
 * so it never runs across the near one's dip on the screen. Each is made with the drawer that fills its table
 * (the renderer's, or a law's), with the runs of the table being walked its own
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
 * Lays the sheet's two beams (Sheet Beams) on the sheet as `grid` lies, its throat, dent and spin; their trace is
 * made again (`version`) only when what it runs along moves.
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
