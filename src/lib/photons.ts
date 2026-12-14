// Photons of the space sheet's flash (Photons, gridFrontPhotons): particles that are light itself, each flying
// from the flash at the speed of light along the real path of light past the main hole, so the rays bend round
// it, the front lags over it, its two halves cross behind it, a few photons wind round the photon sphere and
// some fall in.
//
// The physics is Light Front's (light_front.ts), its medium and its scale taken from there: a static
// Schwarzschild hole is, for light, a medium, in isotropic coordinates the index n(ρ) = (1 + rs/4ρ)³ /
// (1 − rs/4ρ) (frontIndex), and the coordinate time light takes is the optical path, dt = n ds; lengths here
// are the medium's, in throat radii (the throat the critical impact parameter), and rs is FRONT_RS. The
// sheet shows a place of the medium by its own measure, where it shows matter that far from the hole
// (sheetRadius in light_front.ts): the photon program lays the traced places by it. The eikonal there gives
// the time light's first arrival takes; here a ray is d/ds(n dr/ds) = ∇n, the null geodesic itself, written
// with p = n dr/ds, whose length is n, and coordinate time as the clock: dr/dt = p / n², dp/dt = ∇n / n. So
// the photons' front and the lit band are one front, in one medium (LightMedium, light_front.ts): the index
// Light Strength and Light Field make of the hole's, and the floor that takes light, a star's surface or the rim.
//
// The cost. A photon's path depends only on where the flash is from the hole, so the paths are traced once
// when that place or the count changes, on the main thread, into a table of places by coordinate time
// (`tracePhotons`), which goes up to the graphics card as a texture; each frame the photon program
// (photon_program.ts) reads every photon at the run's time and draws its trail back along its own path. No
// frame integrates anything, and the same run draws the same picture. A second hole is not traced: its well
// neither bends nor takes the photons.
//
// Round a hole spinning along the sheet's normal the photons are Kerr's light in its equator (sheet_light.ts):
// sent evenly in the frame of a clock at the flash that does not turn against space, each followed by its
// constants, and laid straight on the sheet by its measure, so their rows hold places of the sheet's own plane.
// They are taken at the circle light runs round with the spin, the throat's rim. One going round with the spin
// runs faster and passes nearer than one going against it, and the two critical ones circle at 0.779 and 1.955
// r_s round a spin of 0.9: on the rim and at 0.952 of the round throat's radius on the sheet.

import { FRONT_RS, copyMedium, createLightMedium, mediumFlat, mediumKerr, mediumFloor, mediumRun, rayHold, rayStep, sameField, zoneIndexSlope, type LightMedium } from './light_front'
import { KERR_THROAT_M, kerrRadialTime, kerrRadiusAt, kerrRay, kerrRayRate, kerrRayStart, kerrRayStep, kerrRayTaken, kerrSeenAt, kerrSeenSlope, kerrSheetThroat } from './sheet_light'
import { kerrSheetBottom } from './sheet_kerr'
import { laySheetLines, type GridSettings } from './space_grid'
import type { PhotonSettings } from './photon_program'
import { readSceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'

// The horizon's radius in isotropic coordinates, rs / 4
const HORIZON = FRONT_RS / 4
// The medium of the real hole, for a trace given none
const REAL_HOLE = createLightMedium()

// The table: each photon's place at PHOTON_SAMPLES runs of coordinate time (throat radii of light's travel),
// the same runs for every row of a table, then two columns: the photon's velocity at the last sample, along
// which it would fly on straight past the table, and the time it was taken (or -1) with PHOTON_MEDIUM, which
// says the row's places are the medium's and the photon program lays them by the sheet's measure.
//
// The runs are the table's clock (a PhotonClock; `tickAt`, and the photon program's text of it): PHOTON_TICK
// apart round its core, the run at which the flash's light reaches the hole (`photonCore`), from
// PHOTON_CORE_BEFORE radii of run before it to PHOTON_CORE_AFTER after, and past the core each a little longer
// than the one before, as far as light then is from the hole: at a run v past the core's edge they stand
// sqrt(TICK² + (spread v)²) apart, the spread solved for each table so that its last sample stands at the
// run it reaches (`setClock`): Front Run's end for the flash's photons (LONGEST_RUN). Between two samples
// a photon is read by the run, (t - t1) / (t2 - t1) of the way: the sample's index is no even measure of
// time where the ticks grow, and read by it a photon stood 5.7 radii from its place. Light at a run u from
// the core is at least |u| / √2 from the hole (it has come straight from the flash, or gone on from the hole),
// where its path bends by r_s / r² a radius at most, so a straight chord between two samples bows from it by
// r_s (spread |u|)² / (8 r²), under 0.002 radii at the largest spread, that of the farthest flash, and the
// photon's pace changes as little across it. A tick of a quarter radius follows even the photon sphere's
// orbit (0.36 radii round, crossed at a third of light's far speed) in chords whose bow is 0.003 radii, all
// of it within the sphere, which the sheet draws at the throat; the core holds a photon wound round it for
// four turns after the flash's light reaches the hole, which the photons a flash sends evenly never come near
// (photon 1668 of 3136 from 5 radii out, the nearest found, leaves after one). So one table holds light as far
// as Front Run reaches from any flash Front Place sets, with no step of its own: read so, a photon stands on
// the sheet within 0.004 radii of the ray followed directly (0.003 at worst, round the photon sphere; under
// 0.002 from flashes 100, 1 000 and 1 556 radii out, read to the end of Front Run, which scripts/laws/
// sheet_measure.mjs holds). What memory and the trace's time hold it to: the table is PHOTON_COLUMNS × count
// × two floats, 8.5 MB at the most photons, and a trace of 4 096 takes some 0.2 s, as it did when a table
// held 64 radii of run, its steps a fiftieth of the height above the horizon near the hole and a twentieth
// far out (STEP_SHARE, FAR_SHARE)
export const PHOTON_SAMPLES = 256
export const PHOTON_TICK = 0.25
export const PHOTON_CORE_BEFORE = 8
export const PHOTON_CORE_AFTER = 24
export const PHOTON_COLUMNS = PHOTON_SAMPLES + 2
// The longest run a table holds, in throat radii: the end of Front Run (simulation_specs.ts), where light from
// a flash at the corner of Front Place's reach (1 100 radii along each way, 1 556 out) has crossed the far
// corner of every frame round the smallest hole (1 020 radii past it), with its delay. Beam Run ends short of
// it, and the beams' table on a clock of its own reaches it as well (beams.ts)
export const LONGEST_RUN = 2600
// The spreads a clock is solved between: a share of the run past the core so small that the ticks barely grow
// and one so large that the core alone fills the table, for a reach within the core
const LEAST_SPREAD = 0.0001
const MOST_SPREAD = 8

/** A table's clock: the run its core is centred at, the sample it stands at, and how fast the ticks spread past it */
export interface PhotonClock {
  core: number
  first: number
  spread: number
}

export function createPhotonClock (): PhotonClock {
  return { core: 0, first: 0, spread: 1 }
}

// The samples a run `v` from the core's centre stands from it, on a side whose core reaches `edge` radii of
// run, at a spread
function ticksFrom (v: number, edge: number, spread: number): number {
  return v <= edge ? v / PHOTON_TICK : edge / PHOTON_TICK + Math.asinh(spread * (v - edge) / PHOTON_TICK) / spread
}

// ticksFrom the other way: the run from the core's centre `k` samples from it
function runFrom (k: number, edge: number, spread: number): number {
  const inCore = edge / PHOTON_TICK
  return k <= inCore ? k * PHOTON_TICK : edge + PHOTON_TICK * Math.sinh(spread * (k - inCore)) / spread
}

/**
 * Sets `clock` for a table whose core is centred at `core` radii of run and whose last sample stands at the
 * run `reach`: the spread solved by halving, the samples from run 0 to the reach falling as it grows. A reach
 * within the core leaves the ticks no spread to solve, and the table reaches past it
 */
export function setClock (clock: PhotonClock, core: number, reach: number) {
  clock.core = Math.min(Math.max(core, 0), reach)
  const last = PHOTON_SAMPLES - 1
  const count = (spread: number) => ticksFrom(clock.core, PHOTON_CORE_BEFORE, spread) + ticksFrom(reach - clock.core, PHOTON_CORE_AFTER, spread)
  let low = LEAST_SPREAD
  let high = MOST_SPREAD
  if (count(low) <= last) {
    high = low
  } else {
    for (let halving = 0; halving < 60; halving++) {
      const middle = Math.sqrt(low * high)
      if (count(middle) > last) low = middle
      else high = middle
    }
  }
  clock.spread = high
  clock.first = ticksFrom(clock.core, PHOTON_CORE_BEFORE, high)
}

/** The sample, fractional, that run `t` stands at in a table on `clock`: what the photon program reads the table by */
export function tickAt (t: number, clock: PhotonClock): number {
  const u = t - clock.core
  return u < 0 ? clock.first - ticksFrom(-u, PHOTON_CORE_BEFORE, clock.spread) : clock.first + ticksFrom(u, PHOTON_CORE_AFTER, clock.spread)
}

/** The run at sample `k` of a table on `clock`: tickAt the other way */
export function tickTime (k: number, clock: PhotonClock): number {
  const off = k - clock.first
  return off < 0 ? clock.core - runFrom(-off, PHOTON_CORE_BEFORE, clock.spread) : clock.core + runFrom(off, PHOTON_CORE_AFTER, clock.spread)
}

/** The run at each sample of a table on `clock`, into `out` (PHOTON_SAMPLES of them), the first 0 */
export function layTicks (clock: PhotonClock, out: Float64Array) {
  out[0] = 0
  for (let k = 1; k < PHOTON_SAMPLES; k++) out[k] = tickTime(k, clock)
}

/**
 * Where row `row` of a table on `clock` is at run `t`, into `out` (x, y), as the photon program reads it:
 * between the two samples round the run, weighed by the run, or past the last flying on at its velocity there
 */
export function photonAt (table: Float32Array, row: number, t: number, clock: PhotonClock, out: Float64Array) {
  const base = row * PHOTON_COLUMNS * 2
  const tick = tickAt(t, clock)
  if (tick >= PHOTON_SAMPLES - 1) {
    const since = t - tickTime(PHOTON_SAMPLES - 1, clock)
    out[0] = table[base + 2 * (PHOTON_SAMPLES - 1)] + table[base + 2 * PHOTON_SAMPLES] * since
    out[1] = table[base + 2 * (PHOTON_SAMPLES - 1) + 1] + table[base + 2 * PHOTON_SAMPLES + 1] * since
    return
  }
  // At run 0 rounding may put the tick a hair below the first sample
  const i = Math.max(Math.floor(tick), 0)
  const from = tickTime(i, clock)
  const share = (t - from) / (tickTime(i + 1, clock) - from)
  out[0] = table[base + 2 * i] + (table[base + 2 * i + 2] - table[base + 2 * i]) * share
  out[1] = table[base + 2 * i + 1] + (table[base + 2 * i + 3] - table[base + 2 * i + 1]) * share
}

/**
 * The run at which the light of a flash `rho` throat radii from the hole in `medium` (the real hole's if none)
 * reaches its floor straight down the radius, the photon sphere or a star's surface: the core of the photons'
 * table, round which they pass the hole
 */
export function photonCore (rho: number, medium: LightMedium = REAL_HOLE): number {
  return mediumRun(medium, rho)
}

// The most photons a flash sends, the top of Photon Count
export const MAX_PHOTONS = 4096
// What a row's last float holds when its places are the medium's (the flash's photons), to be laid on the
// sheet by its measure; 0 for places of the sheet's own plane (Sheet Beams, the field's circle)
export const PHOTON_MEDIUM = 1

// The longest step of the integration, as a share of the photon's height above the horizon: what the
// arithmetic's precision asks for near the hole (an orbit of the photon sphere takes some 300 steps), rising
// to FAR_SHARE past some FAR_FROM radii, where the field's pull falls as the square of the distance and a
// step's error with its fifth power: over a run of 2 600 radii out from the hole the steps' errors add to
// some 2e-4 radii at a twentieth
const STEP_SHARE = 0.02
const FAR_SHARE = 0.05
const FAR_FROM = 10
// The most steps a photon takes between two samples, so that no photon can stall the trace: outside the photon
// sphere, where every photon is, a tick of the core takes 18 at most, and a photon held at the sphere past the
// core some 70 a radius of run
const MOST_STEPS = 4000

// The medium the photon being traced runs in
let medium = REAL_HOLE

// n(ρ) and n'(ρ) / n(ρ) at ρ in it, into a two-slot array
function index (rho: number, out: Float64Array) {
  zoneIndexSlope(rho, medium.strength, medium.zone, medium.even, out)
}

const at = new Float64Array(2)
// One RK4 step's stages (rayStep), and the photon's (x, y, px, py) it moves
const k = new Float64Array(16)
const ray = new Float64Array(4)

/**
 * One photon from (x, y), throat radii from the hole in `through` (LightMedium, the real hole's if none),
 * heading at `angle`: its place at each run of `ticks` (layTicks) into `table` at row `row` (x, y pairs), then
 * its velocity at the last sample, the time it was taken (-1 if never) and PHOTON_MEDIUM, or 0 where the
 * medium's places are the sheet's own (a zone's flat plane, mediumFlat). It is taken at the medium's floor
 * (mediumFloor), where the well's bottom takes matter (sheetWell in step_sheet.ts): the photon sphere, which
 * light that crosses it inward never leaves and within which the sheet has no place, or a star's surface.
 * Coordinate time would never take it on to the horizon: the index there grows without end. Returns the time
 * it was taken, or -1
 */
export function tracePhoton (table: Float32Array, row: number, x: number, y: number, angle: number, ticks: Float64Array, through: LightMedium = REAL_HOLE): number {
  const base = row * PHOTON_COLUMNS * 2
  medium = through
  const takenAt = mediumFloor(through)
  const laidBy = mediumFlat(through) ? 0 : PHOTON_MEDIUM
  let rho = Math.sqrt(x * x + y * y)
  if (rho <= takenAt) {
    for (let s = 0; s < PHOTON_SAMPLES; s++) {
      table[base + 2 * s] = x
      table[base + 2 * s + 1] = y
    }
    table[base + 2 * PHOTON_SAMPLES] = 0
    table[base + 2 * PHOTON_SAMPLES + 1] = 0
    table[base + 2 * PHOTON_SAMPLES + 2] = 0
    table[base + 2 * PHOTON_SAMPLES + 3] = laidBy
    return 0
  }
  index(rho, at)
  let px = at[0] * Math.cos(angle)
  let py = at[0] * Math.sin(angle)
  table[base] = x
  table[base + 1] = y
  let taken = -1
  let s = 1
  for (; s < PHOTON_SAMPLES; s++) {
    let left = ticks[s] - ticks[s - 1]
    const least = left / MOST_STEPS
    let steps = 0
    while (left > 0 && taken < 0) {
      index(rho, at)
      // A step of length STEP_SHARE of the height above the horizon, in coordinate time n ds, at most the rest
      // of the way to the sample
      const share = STEP_SHARE + (FAR_SHARE - STEP_SHARE) * rho / (rho + FAR_FROM)
      const h = Math.min(left, Math.max(at[0] * share * (rho - HORIZON), least))
      ray[0] = x
      ray[1] = y
      ray[2] = px
      ray[3] = py
      rayStep(medium, ray, h, at, k)
      rho = Math.sqrt(ray[0] * ray[0] + ray[1] * ray[1])
      if (rho > takenAt) rayHold(medium, ray, rho, at)
      else taken = ticks[s] - left + h
      x = ray[0]
      y = ray[1]
      px = ray[2]
      py = ray[3]
      left -= h
      if (++steps >= MOST_STEPS) left = 0
    }
    table[base + 2 * s] = x
    table[base + 2 * s + 1] = y
    if (taken >= 0) break
  }
  // A photon taken stays where it was taken
  for (let rest = s + 1; rest < PHOTON_SAMPLES; rest++) {
    table[base + 2 * rest] = x
    table[base + 2 * rest + 1] = y
  }
  let vx = 0
  let vy = 0
  if (taken < 0) {
    index(rho, at)
    vx = px / (at[0] * at[0])
    vy = py / (at[0] * at[0])
  }
  table[base + 2 * PHOTON_SAMPLES] = vx
  table[base + 2 * PHOTON_SAMPLES + 1] = vy
  table[base + 2 * PHOTON_SAMPLES + 2] = taken
  table[base + 2 * PHOTON_SAMPLES + 3] = laidBy
  return taken
}

// The runs of the table being traced
const ticks = new Float64Array(PHOTON_SAMPLES)

/**
 * Every photon of a flash at (x, y), throat radii from the hole in `through` (its isotropic plane), `count`
 * of them sent evenly in angle: the table `tracePhoton` fills row by row, on a clock centred where the flash's
 * light reaches the floor (photonCore) and reaching LONGEST_RUN, which it sets in `clock`
 */
export function tracePhotons (table: Float32Array, count: number, x: number, y: number, clock: PhotonClock, through: LightMedium = REAL_HOLE) {
  setClock(clock, photonCore(Math.sqrt(x * x + y * y), through), LONGEST_RUN)
  layTicks(clock, ticks)
  for (let row = 0; row < count; row++) tracePhoton(table, row, x, y, (row + 0.5) / count * 2 * Math.PI, ticks, through)
}

/**
 * One photon round a hole spinning at |spin| along the sheet's normal (the spin turning the plane's first
 * direction toward its second above 0, back below), from (x, y) on the sheet, throat radii from the hole,
 * heading at `angle` in the frame there of a clock that does not turn against space: Kerr's light in the
 * equator (sheet_light.ts). Its place on the sheet at each run of `ticks` into `table` at row `row`, then its
 * velocity across the sheet at the last sample, the time it was taken (-1 if never) and 0, the sheet's own
 * plane. Returns the time it was taken, or -1
 */
export function traceKerrPhoton (table: Float32Array, row: number, x: number, y: number, angle: number, ticks: Float64Array, spin: number): number {
  const base = row * PHOTON_COLUMNS * 2
  const a = Math.min(Math.abs(spin), 1)
  const sense = spin < 0 ? -1 : 1
  const seen = Math.hypot(x, y)
  let px = x
  let py = y
  let taken = -1
  table[base] = x
  table[base + 1] = y
  let s = 1
  if (!(seen > kerrSheetThroat(a))) {
    taken = 0
  } else {
    const from = Math.atan2(y, x)
    kerrRayStart(kerrRadiusAt(seen, a), a, sense * (angle - from))
    for (; s < PHOTON_SAMPLES; s++) {
      const target = ticks[s] * KERR_THROAT_M
      let steps = 0
      while (target - kerrRay[3] > 1e-12 * target && taken < 0) {
        kerrRayStep(target - kerrRay[3])
        if (kerrRayTaken()) taken = kerrRay[3] / KERR_THROAT_M
        if (++steps >= MOST_STEPS) break
      }
      const out = kerrSeenAt(kerrRay[0])
      const turn = from + sense * kerrRay[2]
      px = out * Math.cos(turn)
      py = out * Math.sin(turn)
      table[base + 2 * s] = px
      table[base + 2 * s + 1] = py
      if (taken >= 0) break
    }
  }
  // A photon taken stays where it was taken
  for (let rest = s + 1; rest < PHOTON_SAMPLES; rest++) {
    table[base + 2 * rest] = px
    table[base + 2 * rest + 1] = py
  }
  let vx = 0
  let vy = 0
  if (taken < 0) {
    // Out along the radius at the measure's pace and round at the angle's, a throat radius of run apiece
    const out = kerrSeenSlope(kerrRay[0]) * kerrRayRate[0] * KERR_THROAT_M
    const round = kerrSeenAt(kerrRay[0]) * sense * kerrRayRate[2] * KERR_THROAT_M
    const length = Math.hypot(px, py)
    const cx = px / length
    const cy = py / length
    vx = out * cx - round * cy
    vy = out * cy + round * cx
  }
  table[base + 2 * PHOTON_SAMPLES] = vx
  table[base + 2 * PHOTON_SAMPLES + 1] = vy
  table[base + 2 * PHOTON_SAMPLES + 2] = taken
  table[base + 2 * PHOTON_SAMPLES + 3] = 0
  return taken
}

/**
 * Every photon of a flash at (x, y) on the sheet, throat radii from a hole spinning at |spin| along its normal
 * (signed as traceKerrPhoton's), `count` of them sent evenly in angle: on a clock centred where the flash's
 * light reaches the circle light runs round with the spin straight down the radius, the tortoise radius's
 * difference, and reaching LONGEST_RUN, which it sets in `clock`
 */
export function traceKerrPhotons (table: Float32Array, count: number, x: number, y: number, spin: number, clock: PhotonClock) {
  const a = Math.min(Math.abs(spin), 1)
  const seen = Math.hypot(x, y)
  const core = seen > kerrSheetThroat(a) ? kerrRadialTime(2 * kerrSheetBottom(a), kerrRadiusAt(seen, a), a) / KERR_THROAT_M : 0
  setClock(clock, core, LONGEST_RUN)
  layTicks(clock, ticks)
  for (let row = 0; row < count; row++) traceKerrPhoton(table, row, x, y, (row + 0.5) / count * 2 * Math.PI, ticks, spin)
}

// How far the flash may stand from where its photons were traced, in throat radii, before they are traced
// again: the trace moved with it bends the light round a hole that far off, a pixel where the throat is 100
// pixels wide
export const PHOTON_DRIFT = 0.01

// Where the photons are traced from, kept by the scene, which steps every frame of a film, drawn or not, so a
// still and a video trace at the same places: the place traced (NaN: none) and the flash's place last frame,
// and the medium traced in and last frame's (its spin aside, which the trace follows at once)
export interface PhotonTrace {
  x: number
  y: number
  lastX: number
  lastY: number
  medium: LightMedium
  lastMedium: LightMedium
}

export function createPhotonTrace (): PhotonTrace {
  return { x: NaN, y: NaN, lastX: NaN, lastY: NaN, medium: createLightMedium(), lastMedium: createLightMedium() }
}

// Whether a place stands still from one frame to the next, to a double's rounding: an ease's tail moves it a
// little every frame, and a looser test would trace on each of those frames
const still = (a: number, b: number) => Math.abs(a - b) <= 1e-9 * Math.max(Math.abs(a), Math.abs(b), 1)

/**
 * Moves `trace` on by a frame whose flash stands at (x, y), throat radii from the hole, with its light run
 * `run`, in `medium` (LightMedium; none for a trace that follows the place alone). Nothing is traced while the
 * light has not run, and the first frame it has is traced where the flash is, in the medium of that frame.
 * While the place or the medium's field keeps moving (a hole dragged after the flash, the sheet's layout
 * turning as 3D eases in, Light Strength eased) a trace a frame would take a tenth of a second each, so the
 * trace stays, drawn moved with the flash in the medium last traced; the first frame both stand still, the
 * place more than PHOTON_DRIFT from the trace or the medium another, it is traced again. A cut for frame time,
 * taken on 11.12.2026 by the operator's standing word (09.12.2026, a decision is taken as recommended), for the
 * medium's part (B4): what it leaves out, the photons following a medium that changes, while it changes;
 * where it stops holding, any frame whose Light Strength, Light Field, Light Field Even or star's surface
 * moved since the last, Light Front's field following it meanwhile; what nature's law would cost, a trace
 * each such frame, some 0.05 ms a photon, 100 ms of the main thread at the default 2 048
 */
export function followFlash (trace: PhotonTrace, x: number, y: number, run: number, medium?: LightMedium) {
  const stands = still(x, trace.lastX) && still(y, trace.lastY) && (!medium || sameField(medium, trace.lastMedium))
  trace.lastX = x
  trace.lastY = y
  if (medium) copyMedium(trace.lastMedium, medium)
  if (run <= 0) {
    trace.x = NaN
    trace.y = NaN
  } else if (Number.isNaN(trace.x) || (stands && (Math.abs(x - trace.x) + Math.abs(y - trace.y) > PHOTON_DRIFT || (medium && !sameField(medium, trace.medium))))) {
    trace.x = x
    trace.y = y
    if (medium) copyMedium(trace.medium, medium)
  }
  // The spin is followed at once, as the trace always followed it
  if (medium) trace.medium.spin = medium.spin
}

// Where the flash was laid on the sheet: numbers the scene carries from one frame to the next (its `own`), the
// anchor of the sheet's fixed point it was read from and the place it was set to
export interface FlashHeld {
  flashAnchorX: number
  flashAnchorY: number
  flashPlaceX: number
  flashPlaceY: number
}

/**
 * Lays the flash on the sheet, the sheet's drawing (laySheetLines in space_grid.ts), the medium its light runs
 * in, Light Front's field and the flash's photons: `planetAt` a planet's radius on the screen (0 for none),
 * `wellWidth` the well's, `wellStar` a star's surface in the well, `fieldTrace` and `photonTrace` the traces
 * held for the field and the photons.
 */
export function laySheetFlash (
  grid: GridSettings, own: FlashHeld, state: SimulationSettings, planetAt: number, wellWidth: number, wellStar: number,
  fieldTrace: PhotonTrace, photonTrace: PhotonTrace, photons: PhotonSettings
) {
  // The flash on the sheet, which Light Front's band and the photons both run from: its place from the
  // main hole in the plane's units, against the plane's second direction as sheetPoint takes it. It is read
  // from the hole while Front Run is 0 and then held on the sheet: the anchor (where the sheet's fixed point
  // stood from the hole, grid.anchorX/Y) is taken again while the run is 0, while neither draws and when the
  // place changes, and every place fixed on the sheet moves against the hole as its fixed point does
  const flashing = (state.gridSheet > 0 && state.gridFront > 0) || state.gridFrontPhotons > 0
  let flashX = 0
  let flashY = 0
  if (flashing) {
    if (state.gridFrontRun <= 0 || state.gridFrontX !== own.flashPlaceX || state.gridFrontY !== own.flashPlaceY) {
      own.flashAnchorX = grid.anchorX
      own.flashAnchorY = grid.anchorY
      own.flashPlaceX = state.gridFrontX
      own.flashPlaceY = state.gridFrontY
    }
    flashX = state.gridFrontX * grid.throat + grid.anchorX - own.flashAnchorX
    flashY = -state.gridFrontY * grid.throat + grid.anchorY - own.flashAnchorY
  } else {
    own.flashPlaceX = NaN
  }
  // The sheet was laid out before the particles were stepped (above); here is what only its drawing reads
  grid.brightness = state.gridSheet
  // A star's (or a planet's) surface shapes the surface itself, which the photons, the beams and Sheet Marks ride with the
  // lines off too
  grid.star = wellStar
  // The medium all the light on the sheet runs in, one for Light Front, the photons and Light Path
  // (light_front.ts, LightMedium): its field, the floor a star's surface sets, and the spin whose equator the
  // sheet is, signed the way matter on the sheet goes round
  const medium = grid.medium
  medium.strength = state.gridFrontStrength
  medium.zone = state.gridFrontField
  medium.even = state.gridFrontFieldEven
  medium.star = wellStar >= 1 ? wellStar : 0
  medium.spin = grid.spin * grid.spinSense
  laySheetLines(grid, state, planetAt, wellWidth, flashX, flashY)
  // The flash's distance from the main hole Light Front's field is solved for (layFlash in
  // particle_renderer.ts). Round a spin at the real strength the field is laid from Kerr's rays (solveKerrField,
  // sheet_light.ts), 75 to 103 ms a solve, and is held as the photons' trace is (followFlash): while the
  // flash's distance keeps moving it stays as last solved, read about the flash where it now is, and is solved
  // again the first frame the distance stands still. The medium's march, 3 to 6 ms, follows every frame.
  // This is a cut for frame time, taken on 10.12.2026 by the operator's standing word (a decision is taken as
  // recommended). What it leaves out: while a hole is dragged after the flash, or the flash moves, the light's
  // delay round the hole is the one of the distance last solved, so the front's bend behind the hole lags the
  // motion. Where it stops holding: any frame whose flash distance moved since the last, round a spin along
  // the sheet's normal at Light Strength 1 with no Light Field, worst near the hole, where the delay changes
  // fastest with the distance. What nature's law would cost: a solve each such frame, some 90 ms of the main
  // thread a frame
  const flashDistance = Math.hypot(flashX, flashY) / Math.max(grid.throat, 1e-6)
  const kerrField = mediumKerr(medium)
  followFlash(fieldTrace, flashDistance, 0, kerrField && state.gridSheet > 0 && state.gridFront > 0 && grid.throat > 0 ? state.gridFrontRun : 0)
  grid.frontSolve = kerrField && !Number.isNaN(fieldTrace.x) ? fieldTrace.x : flashDistance
  // The flash's photons (photons.ts), at the flash's place and run, riding the sheet as its lit lines do
  photons.brightness = state.gridFrontPhotons
  // A frame with no photons, or a sheet with no throat, starts their trace afresh
  followFlash(photonTrace, flashX / Math.max(grid.throat, 1e-6), flashY / Math.max(grid.throat, 1e-6),
    state.gridFrontPhotons > 0 && grid.throat > 0 ? state.gridFrontRun : 0, medium)
  if (state.gridFrontPhotons > 0) {
    photons.count = state.gridPhotonCount
    photons.x = photonTrace.lastX
    photons.y = photonTrace.lastY
    photons.traceX = photonTrace.x
    photons.traceY = photonTrace.y
    photons.spin = medium.spin
    copyMedium(photons.medium, photonTrace.medium)
    photons.run = state.gridFrontRun
    photons.trail = state.gridPhotonTrail
    photons.width = state.gridPhotonWidth
    photons.fade = state.gridPhotonFade
    readSceneColor(photons.color, state.gridPhotonColor)
  }
}
