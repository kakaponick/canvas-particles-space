// A supernova as physics gives it, from the star before the blast to the remnant it leaves, read off the Blast Clock:
// the numbers a frame's passes take (supernova_pass.ts draws them, supernova_glsl.ts and supernova_knots.ts are their
// text). Nothing here keeps time of its own: one clock value and one set of settings is one picture.
//
// - The clock runs the star's own time ever faster (supernovaDays): a breakout lasts hours, a plateau a hundred days,
//   a remnant ten thousand years, so a second of the clock is Star Pace days at first and e times as many every Star
//   Rush seconds.
// - The ejecta fly freely, each piece at the speed it left with (v = r / t), so their structure is one shape in speeds
//   that only grows. Around them the shocks run by Truelove and McKee's solution (1999, uniform ejecta in even gas):
//   the forward shock ahead, the reverse shock back through the ejecta, both from one time, supernovaCharacter.
// - The light: the breakout, the photosphere that cools as t^-0.45 (Rabinak and Waxman 2011) down to where hydrogen
//   recombines, which holds its heat while the recombination runs inward through the ejecta (Popov 1993), slower than
//   they fly out, so its ball never shrinks: at the plateau's end it goes clear where it stands, and the decays of nickel
//   and cobalt shine through.
//
// A simplification (the operator's settled word on this work, 25.12.2026): these solutions stand in for the gas's own
// equations. Left out are shocks that bounce back, the heat of nickel blowing its bubble as a flow and a cloud's own
// crushing; the shape they leave is laid by noise. It holds for even gas round uniform ejecta, over the whole of the
// knobs' ranges, and stops holding where the gas round the star is a wind or a cloud. Nature's law here is a
// simulation of a gas in three dimensions, seconds of the card a frame.
//
// Lengths are in the forward shock's own radius, 1, unless a name says otherwise. Its radius on the picture is the
// view's (supernovaRun), and the blast's matter is where it is drawn: nature's grows a millionfold between the breakout and the old remnant, so the picture's
// scale draws back as it grows, every length at one moment in one proportion.

import type { BodyCamera } from './body_layer'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'

// Days in a year
const YEAR = 365.25
// The speed of the edge of uniform ejecta in the solution's own unit, sqrt(10 / 3), and the forward shock's as it starts,
// 1.10 times that (Truelove and McKee 1999, n = 0)
export const EDGE_SPEED = Math.sqrt(10 / 3)
const FORWARD_SPEED = 2.01
// The share of the sky's bend that a hole's lens gives what lies "behind" it, seen from "away" before it: a ray turned at
// the lens has only that far to stray, so an Einstein ring's square goes as the share (theta^2 = 2 r_s d / (D (D + d)))
//
// A simplification (the operator's standing word, 09.12.2026, taken 26.12.2026): the far half of a blast bends as if all
// of it lay at one depth, 0.8 of the way out to the contact between the ejecta and the swept gas (bent,
// supernova_pass.ts). Left out: each point's own depth. Beside it a ray followed directly draws the ring wider: at D =
// 117 r_s by 2 % for d = D, 5 % for 0.3 D and 12 % for 0.1 D (the Supernova Remnant preset's), at 30, the default
// hole's, by 4, 11 and 23 %. Nature's law would march the gas along the bent ray, a pass more, about 2 ms
export const bentShare = (behind: number, away: number) => behind / (away + behind)
// The solution's time where the blast has forgotten its ejecta (their t_ST, n = 0)
export const SEDOV_FROM = 0.495
// The reverse shock's numbers in that solution, which a knot's shader reads turned round (metAt, supernova_knots.ts)
export const REVERSE = { pace: 1.83, early: 3.26, late: 0.779, slows: 0.106, turns: 0.533 }
// The heat hydrogen recombines at, kelvin, where the photosphere stays on the plateau
export const RECOMBINES = 5800

// The days the shock takes to come through a giant's whole face, light's own time across it and the shock's fingers together
const BREAKS_IN = 0.3

// The heat the breakout's flash is coloured by, kelvin
export const FLASH_KELVIN = 12000
// How much of the flash's light is left on the ball as it leaves the star's surface, which meets the star's own face
// there, and the days it dies away in
const FLASH_LEFT = 1.25
const FLASH_DAYS = 1.6

// The share of the edge's speed the fireball is opaque to at first
const OPAQUE_TO = 0.97
// The shock's radius as the blast leaves the star, in the star's: what is opaque of the ejecta behind it fills the star's face
const LEAVES = FORWARD_SPEED / EDGE_SPEED / OPAQUE_TO

// The nature a blast is worked out from, by the store's keys
export type SupernovaSettings = Pick<SimulationSettings, 'blast' | 'star' | 'supernova' | 'supernovaPace' | 'supernovaRush' | 'supernovaSize' |
'supernovaGrowth' | 'supernovaMass' | 'supernovaEnergy' | 'supernovaGas' | 'supernovaNickel' | 'supernovaKick' | 'starRadiusStart' | 'starRadiusGrowth'>

export interface SupernovaFrame {
  // 0 none, 1 the star before the blast, 2 the blast
  stage: number
  // Days since the explosion, by the star's own time
  days: number
  // The forward shock's radius on the picture, shares of the short side; the star's before the blast
  reach: number
  // How far the ejecta's free edge would have flown, the reverse shock and the contact between ejecta and swept gas
  edge: number
  reverse: number
  contact: number
  // The photosphere's place in the ejecta's speeds (the edge 1), and its heat, kelvin
  photosphere: number
  kelvin: number
  // The optical depth from the middle of the ejecta to its edge once hydrogen has recombined
  depth: number
  // How much brighter than a photosphere of its heat the ball still is with the breakout's flash, 1 once it is over
  flash: number
  // The decays' heat, against a plateau's light, in the picture's own measure
  glow: number
  // How far into the blast the breakout is: 0 the shock reaches the surface, 1 past it
  breakout: number
  // How old a shock the outer gas shows: 0 a fast one, which lights no line, 1 the cooled sheets of an old one
  aged: number
  // The shocks' own time (supernovaCharacter), which says when the reverse shock met each piece of the ejecta
  age: number
  // How brightly the shocked ejecta shine, how much of their light is left
  shocked: number
  // How much of its own shape the blast has: 0 as it leaves the star's round surface, 1 once most of its reach is flown
  flown: number
  // How much of the lopsided shape shows: little on the envelope, which leaves nearly round, all of it once the core is bare
  lopsided: number
  // The way the explosion's middle has moved from what it left, in the shock's radius (the kick)
  kicked: number
}

export const createSupernovaFrame = (): SupernovaFrame => ({
  stage: 0, days: 0, reach: 0, edge: 1, reverse: 0.9, contact: 0.95, photosphere: 1, kelvin: 3500, depth: 0, flash: 1, glow: 0, breakout: 1, aged: 0, age: 0, shocked: 0, flown: 0, lopsided: 0, kicked: 0
})

/** The star's own days since it exploded, `clock` seconds on the Blast Clock. */
export const supernovaDays = (clock: number, pace: number, rush: number) => clock <= 0 ? 0 : pace * rush * Math.expm1(clock / rush)

/** The time the blast's shocks run by, days (Truelove and McKee's t_ch): `mass` suns, `energy` 1e51 erg, `gas` atoms a cm^3. */
export const supernovaCharacter = (mass: number, energy: number, gas: number) => 423 * YEAR * mass ** (5 / 6) / Math.sqrt(energy) / Math.cbrt(gas)

/** The forward shock's radius at `t` of that time, in the solution's own length. */
export const forwardShock = (t: number) => t < SEDOV_FROM
  ? FORWARD_SPEED * t * (1 + 1.72 * t ** 1.5) ** (-2 / 3)
  : (1.42 * t - 0.254) ** 0.4

/** The reverse shock's; 0 once it has run through all the ejecta. */
export const reverseShock = (t: number) => t < SEDOV_FROM
  ? REVERSE.pace * t * (1 + REVERSE.early * t ** 1.5) ** (-2 / 3)
  : Math.max(t * (REVERSE.late - REVERSE.slows * t - REVERSE.turns * Math.log(t)), 0)

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** How long the plateau lasts, days (Popov 1993, a star of 500 suns' radius). */
export const plateauDays = (mass: number, energy: number) => 99 * Math.sqrt(mass / 10) * energy ** (-1 / 6)

/** The light of nickel's and cobalt's decays, `days` old, against what the nickel gives at first (Nadyozhin 1994). */
export const decayHeat = (days: number) => (6.45 * Math.exp(-days / 8.8) + 1.45 * Math.exp(-days / 111.3)) / 7.9

/**
 * How far the drawn shell has run (supernovaRun): its radius, the one it left from and the star's face, where it stands till
 * it leaves, shares of the short side, and the clock's seconds since it left.
 */
export interface SupernovaRun {
  reach: number
  from: number
  face: number
  since: number
}
export const createSupernovaRun = (): SupernovaRun => ({ reach: 0, from: 0, face: 0, since: 0 })

/**
 * Where the shell is drawn `clock` seconds on the Blast Clock: the radius of the forward shock, which leads the ejecta all
 * the way (it leaves 1.10 ahead of their free edge, which later only would have flown past it), so the first of the blast that
 * what stands round the star meets, and the one radius of its matter (blast.ts): what sweeps the field, bends light, clears
 * dust and strikes it. The view gives its size: the radius it left from, where what is opaque of the ejecta behind it fills
 * the star's face, and what it has flown since, a power of the clock (Remnant Growth) that comes to Remnant Size at its tenth
 * second. Till it has come through the star's whole face it stands at that face. Allocates nothing.
 */
export function supernovaRun (state: SupernovaSettings, clock: number, run: SupernovaRun) {
  const left = state.supernovaRush * Math.log1p(BREAKS_IN / (state.supernovaPace * state.supernovaRush))
  run.since = Math.max(clock - left, 0)
  run.face = state.starRadiusStart + state.starRadiusGrowth
  run.from = run.since > 0 ? run.face * LEAVES : run.face
  run.reach = run.from + (run.since > 0 ? state.supernovaSize * (run.since / 10) ** state.supernovaGrowth : 0)
  return run
}
const run = createSupernovaRun()

// How far the ejecta's free edge would have flown, in the forward shock's radius
const freeEdge = (age: number) => EDGE_SPEED * age / Math.max(forwardShock(age), 1e-9)

// Lays the blast `state` tells into `frame`; allocates nothing
export function sampleSupernova (state: SupernovaSettings, frame: SupernovaFrame) {
  const star = state.starRadiusStart + state.starRadiusGrowth * Math.min(Math.max(state.star, 0), 1)
  if (state.supernova <= 0 || (state.blast <= 0 && state.star <= 0)) {
    frame.stage = 0
    return frame
  }
  if (state.blast <= 0) {
    frame.stage = 1
    frame.reach = star
    frame.breakout = 0
    frame.kelvin = 3500
    frame.flash = 1
    frame.days = 0
    frame.kicked = 0
    return frame
  }
  const { supernovaMass: mass, supernovaEnergy: energy } = state
  const days = supernovaDays(state.blast, state.supernovaPace, state.supernovaRush)
  // The shock comes through the star's face, first where its fingers run ahead
  if (days < BREAKS_IN) {
    frame.stage = 1
    frame.reach = supernovaRun(state, state.blast, run).reach
    frame.breakout = days / BREAKS_IN
    frame.kelvin = 3500
    frame.flash = 1
    frame.days = days
    frame.kicked = 0
    return frame
  }
  const age = days / supernovaCharacter(mass, energy, state.supernovaGas)
  const shock = Math.max(forwardShock(age), 1e-9)
  const plateau = plateauDays(mass, energy)
  frame.stage = 2
  frame.days = days
  supernovaRun(state, state.blast, run)
  frame.edge = freeEdge(age)
  frame.reach = run.reach
  frame.flown = smooth(0, 0.6, (run.reach - run.from) / Math.max(run.reach, 1e-9))
  frame.reverse = Math.min(reverseShock(age) / shock, 0.95 * Math.min(frame.edge, 1))
  frame.contact = 0.93 - 0.13 * smooth(0.3, 3, age)
  // The photosphere stands near the edge, then rides the recombination inward at the speeds measured in plateau supernovae,
  // which fall as t^-0.464 (Nugent and others 2006); at the plateau's end, the edge's speed here 4090 km/s, 2700
  const through = Math.min(days / plateau, 1.6)
  // The end of the plateau: hydrogen is spent, and within a month the ball's depth falls a thousandfold where it stands
  const cleared = Math.exp(-7 * Math.min(Math.max((through - 0.85) / 0.4, 0), 1)) * (1 - smooth(1.2, 1.6, through))
  // A plateau's light is hardly polarised, and turns so within days of its end (Leonard and others 2006, SN 2004dj): the
  // envelope is round, the core under it is not
  frame.lopsided = frame.flown * (0.2 + 0.8 * smooth(0.55, 1.15, through))
  frame.photosphere = Math.min(OPAQUE_TO - 0.16 * Math.min(days / 15, 1), 0.66 * through ** -0.464) * (1 - smooth(1.2, 1.6, through))
  // No hotter than the breakout's own colour is shown (supernova_glsl.ts): past it a black body's hue hardly changes
  const cooling = Math.min(18500 * (Math.max(days, 0.02) / 1.16) ** -0.45, FLASH_KELVIN)
  frame.flash = 1 + FLASH_LEFT * Math.exp(-(days - BREAKS_IN) / FLASH_DAYS)
  // The colour's heat: iron's lines take the blue out of a plateau's light, which reddens to some 4000 K by its end
  frame.kelvin = Math.max(cooling, RECOMBINES - 1900 * Math.min(through, 1))
  // Electron scattering's depth, falling as t^-2; hydrogen recombined leaves a hundredth of it
  frame.depth = 0.6 * (plateau / Math.max(days, 1)) ** 2 * cleared
  // What the picture shows of the decays: their light over ten thousandfold laid on the eye's tenfold (its power 0.25)
  const nickel = state.supernovaNickel / 0.07
  const trapped = -Math.expm1(-((520 / Math.max(days, 1)) ** 2))
  const steady = 3e-8 // titanium's, which outlasts cobalt's
  frame.glow = ((decayHeat(days) * trapped + steady) * nickel) ** 0.25 * smooth(0.35 * plateau, 1.05 * plateau, days) * (1 - smooth(8 * YEAR, 80 * YEAR, days))
  frame.breakout = 1
  frame.aged = smooth(0.95, 3.4, age)
  // The shocks meet the ejecta as the gas they sweep adds up; the oldest are cold and thin
  frame.age = age
  frame.shocked = smooth(0.004, 0.12, age)
  frame.kicked = state.supernovaKick / speedOfEdge(mass, energy) * frame.edge
  return frame
}

/** The speed of the ejecta's edge, km/s: uniform ejecta of `mass` suns holding `energy` 1e51 erg. */
export const speedOfEdge = (mass: number, energy: number) => Math.sqrt(10 / 3 * energy * 1e51 / (mass * 1.989e33)) / 1e5

// Whose colours the light is shown in, by Remnant Seen by (supernovaFilter): the eye's, which are the four colour settings
// (null), and two telescopes' pictures, whose filters the eye has not. Hubble's gives [O III] blue, [S II] green and H-alpha
// red (the Veil, 2015). Webb's sees the infrared: argon's and sulphur's lines orange, oxygen's and neon's rose, the gas
// the star shed before cream, the shocked haze a mauve grey (Cassiopeia A, 2023)
export const SUPERNOVA_FILTERS = [
  null,
  { hydrogen: '#ff2a4a', oxygen: '#1f62ff', sulphur: '#94ca1e', smoke: '#6f78a8' },
  { hydrogen: '#f0dcae', oxygen: '#f47c9c', sulphur: '#ff6a34', smoke: '#8f8cba' }
] as const

// The settings the passes take as they are, by the store's keys
export const SUPERNOVA_LOOK = [
  'supernova', 'supernovaKnots', 'supernovaKnotLight', 'supernovaKnotSize', 'supernovaHairs', 'supernovaLumps', 'supernovaHaze',
  'supernovaSheets', 'supernovaFolds', 'supernovaRing', 'supernovaRingSize', 'supernovaRingTilt', 'supernovaRingTurn', 'supernovaWind',
  'supernovaWindSize', 'supernovaSeed', 'supernovaLopsided', 'supernovaRipples', 'supernovaRippleSize', 'supernovaDrawn', 'supernovaThread', 'supernovaCooling',
  'supernovaCooled', 'supernovaVeil', 'supernovaCover', 'supernovaTorn', 'supernovaBare', 'supernovaStretch', 'supernovaNetSize', 'supernovaNetDepth', 'supernovaNetLight'
] as const
export type SupernovaLook = Record<typeof SUPERNOVA_LOOK[number], number> & { hydrogen: SceneColor, oxygen: SceneColor, sulphur: SceneColor, smoke: SceneColor }

/** Whether a frame's haze between the shocks is drawn: while the ejecta they hold are hot, until the shock is old. */
export const hazeShown = (look: Pick<SupernovaLook, 'supernovaHaze'>, frame: SupernovaFrame) => frame.stage > 1 && look.supernovaHaze > 0 && frame.shocked > 0 && frame.aged < 1
/** Whether an old shock's threads are drawn. */
export const threadsShown = (look: Pick<SupernovaLook, 'supernovaSheets'>, frame: SupernovaFrame) => frame.stage > 1 && frame.aged > 0 && look.supernovaSheets > 0

// Where the picture's camera stands: the target's size and the camera's axis and focal length on it, device pixels;
// the blast's place from the camera in its own axes (right, down, ahead) and the short side there, in one unit; and
// the turn from the scene's axes to the camera's, a row an axis
export interface SupernovaView {
  width: number
  height: number
  axisX: number
  axisY: number
  focal: number
  x: number
  y: number
  z: number
  unit: number
  turn: ArrayLike<number>
}

/** Where the picture's camera stands to what is drawn at the centre, seen `scale` times larger than at the depth the camera rests at */
export function layBodyView (view: SupernovaView, camera: BodyCamera, scale: number) {
  view.width = camera.width
  view.height = camera.height
  view.axisX = camera.axisX
  view.axisY = camera.axisY
  view.focal = camera.focal
  view.x = camera.x / scale
  view.y = camera.y / scale
  view.z = camera.z / scale
}

// What a frame hands the passes: the blast's numbers, its look, the picture's camera (the renderer lays the rest of it)
// and how much larger the blast is seen than at the depth the camera rests at
export interface SupernovaLaid {
  frame: SupernovaFrame
  look: SupernovaLook
  view: SupernovaView
  scale: number
}

export function createSupernovaLaid (): SupernovaLaid {
  const look = { hydrogen: createSceneColor(), oxygen: createSceneColor(), sulphur: createSceneColor(), smoke: createSceneColor() } as SupernovaLook
  for (const key of SUPERNOVA_LOOK) look[key] = 0
  return {
    frame: createSupernovaFrame(), look, scale: 1,
    view: { width: 1, height: 1, axisX: 0, axisY: 0, focal: 1, x: 0, y: 0, z: 1, unit: 1, turn: [1, 0, 0, 0, 1, 0, 0, 0, 1] }
  }
}

/**
 * Lays the exploding star for the frame's passes, a stage of advance (scene.ts) calls it. Where it is drawn it stands in the stead
 * of the star's glow and the core's ember on the composite, whose look they are.
 */
export function laySupernova (
  laid: SupernovaLaid, state: SimulationSettings, composite: { starGlow: number, turn: ArrayLike<number> }, blast: { remnantGlow: number }, scale: number, shortSide: number
) {
  sampleSupernova(state, laid.frame)
  // The camera's place, which the blast's dust takes too (blast_dust.ts)
  laid.scale = Math.max(scale, 1e-6)
  laid.view.unit = shortSide
  laid.view.turn = composite.turn
  if (laid.frame.stage === 0 || scale <= 0) {
    laid.frame.stage = 0
    return
  }
  const { look } = laid
  for (let i = 0; i < SUPERNOVA_LOOK.length; i++) {
    const key = SUPERNOVA_LOOK[i]
    look[key] = state[key]
  }
  const seen = SUPERNOVA_FILTERS[Math.round(state.supernovaFilter)] ?? null
  readSceneColor(look.hydrogen, seen ? seen.hydrogen : state.supernovaHydrogenColor)
  readSceneColor(look.oxygen, seen ? seen.oxygen : state.supernovaOxygenColor)
  readSceneColor(look.sulphur, seen ? seen.sulphur : state.supernovaSulphurColor)
  readSceneColor(look.smoke, seen ? seen.smoke : state.supernovaHazeColor)
  composite.starGlow = 0
  blast.remnantGlow = 0
}
