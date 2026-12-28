// Two galaxies that meet: the Milky Way and Andromeda from today on, as they fall together, pass through each other, come back and become
// one round galaxy. What the numbers of a frame are (layMeeting), and the way of the two (layWay); galaxies_meet_shaders.ts holds the
// programs, galaxies_meet_pass.ts steps the stars on the card and draws them.
//
// - Where they stand and how they move today is measured (van der Marel and others 2012, Hubble's proper motions): Andromeda 770
//   kiloparsecs off, nearing at 109 km/s and going aside at 17; both discs' tilts too. So is what each holds: a disc, a bulge, and a dark halo of
//   some 1.5e12 Suns, Hernquist's.
// - The two fall by each other's halos and are braked in them (Chandrasekhar's friction), so they do not part again. Nothing is set by hand to
//   make them meet when they do: the first passage falls at 3.86 thousand million years and the merger at 5.5, where the N-body work of 2012 has
//   3.87 (+0.42 -0.32) and 5.86 (+1.61 -0.72).
// - Every star flies by itself in the pull of both, a step 2 million years long (leapfrog). The bridges, the tails, the shells and the round heap
//   that is left are what their paths make of it.
// - Arms are the galaxy's own law (galaxy.ts): a wave the stars pass through, which lights the young ones at its crest, where a star still goes
//   round in its disc. Torn out of it, it shows none.
//
// Simplifications, on the operator's standing word (09.12.2026), taken 28.12.2026:
// - The stars feel the two galaxies' pulls and not each other's (Toomre and Toomre 1972): each galaxy's mass keeps its shape, its disc's rounding
//   off as the two become one. It leaves out a disc's own waves and bars, stars that draw together in a tail, and the last share of the mixing. It
//   stops holding in the thousand million years after the merger, whose heap nature makes rounder. Nature's: each star and the dark
//   matter pulled by all, a tree or a mesh of a million bodies: some 10 to 50 ms a step on the card, a film's four thousand steps minutes.
// - No gas and no dust: no dark lanes, no burst of new stars where the gas is driven together. The young stars' light fades over
//   half a thousand million years once the two are one. Nature's: the equations of the gas in three dimensions beside the stars.
// - Friction slows a galaxy whole, its stars as far as TAKEN of it with it. Nature's: the wake each halo leaves in the other.
//
// Lengths are kiloparsecs, times millions of years, masses 1e10 Suns. x points from the Sun to the Milky Way's middle, y the way the Sun goes
// round, z to its north.

import { layGalaxyView } from './galaxy'
import { createSceneColor, readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'
import { KPC_MYR_PER_KM_S, KPC_PER_KLY } from './units'

/** Newton's constant there: 4.30091e-6 kpc (km/s)^2 a Sun */
const PULL = 4.30091e4 * KPC_MYR_PER_KM_S * KPC_MYR_PER_KM_S
/** A step, millions of years, and how many the way holds: ten thousand million years */
export const MEET_STEP = 2
export const MEET_STEPS = 5000
/** The most stars, and those a row of their texture holds */
export const MEET_STARS_MOST = 1048576
export const MEET_ROW = 1024
/** The height of a disc's mass, and how far from its middle a galaxy's stars are braked with it */
export const DISC_HIGH = 0.4
export const TAKEN = 25

/** What each of the two holds, the Milky Way first: its halo's mass and size, its disc's, its bulge's (van der Marel 2012; Bland-Hawthorn and Gerhard 2016; Tamm 2012) */
export const GALAXIES = [
  { halo: 140, haloSize: 50, disc: 6, discSize: 3.2, bulge: 1, bulgeSize: 0.6 },
  { halo: 170, haloSize: 55, disc: 10.5, discSize: 5.2, bulge: 2.2, bulgeSize: 1 }
] as const
/** A disc's mass is as wide as this many of its stars' own scales (Miyamoto and Nagai's to an exponential one) */
export const DISC_WIDE = 1.1
/** and once the two are one it is round, this wide */
export const BALL_WIDE = 1.3

// Andromeda from the Milky Way today and its speed, km/s (van der Marel 2012, table 3)
const AWAY = [-378.9, 612.7, -283.1]
const MOVES = [66.1, -76.3, 45.1]
/** The way aside that speed holds, km/s */
export const MEASURED_ASIDE = 17
const toward = (l: number, b: number) => {
  const [a, c] = [l * Math.PI / 180, b * Math.PI / 180]
  return [Math.cos(c) * Math.cos(a), Math.cos(c) * Math.sin(a), Math.sin(c)]
}
/** The axes the two discs turn about, by the right hand: the Milky Way's to its south, Andromeda's by its tilt on the sky */
export const SPINS = [[0, 0, -1], toward(240, -30)] as const

/** The pull of galaxy `k` at (x, y, z) from its middle, its disc round (what the way of a middle asks), into `out` */
export function roundPull (k: number, x: number, y: number, z: number, heavy: number, out: Float64Array) {
  const { halo, haloSize, disc, discSize, bulge, bulgeSize } = GALAXIES[k]
  const r2 = x * x + y * y + z * z
  const r = Math.sqrt(r2 + 1e-3)
  const wide = BALL_WIDE * discSize
  const by = -PULL * heavy * ((halo / (r + haloSize) ** 2 + bulge / (r + bulgeSize) ** 2) / r + disc / (r2 + wide * wide) ** 1.5)
  out[0] = by * x
  out[1] = by * y
  out[2] = by * z
}

/** Of a step, what the card is sent: the two middles, what brakes each, and how far the two are one */
export const WAY_NUMBERS = 13
export interface MeetingWay {
  /** WAY_NUMBERS a step: the Milky Way's middle, Andromeda's, the pull each is braked by, `one` from 0 to 1 */
  steps: Float32Array
  /** The step the two are one at, past which their young stars go out */
  merged: number
  aside: number
  heavy: number
}
export const createMeetingWay = (): MeetingWay => ({ steps: new Float32Array(WAY_NUMBERS * (MEET_STEPS + 1)), merged: MEET_STEPS, aside: NaN, heavy: NaN })

const massOf = (k: number) => GALAXIES[k].halo + GALAXIES[k].disc + GALAXIES[k].bulge
const DARK = 0.13
/** Lays the way of the two for a speed `aside`, km/s, and both `heavy` times as heavy as measured */
export function layWay (way: MeetingWay, aside: number, heavy: number) {
  way.aside = aside
  way.heavy = heavy
  way.merged = MEET_STEPS
  const far = Math.hypot(...AWAY)
  const out = AWAY.map(x => x / far)
  const nearing = MOVES[0] * out[0] + MOVES[1] * out[1] + MOVES[2] * out[2]
  const sideways = MOVES.map((v, i) => v - nearing * out[i])
  const side = Math.hypot(...sideways)
  const [x, v] = [[...AWAY], out.map((o, i) => (nearing * o + sideways[i] / side * aside) * KPC_MYR_PER_KM_S)]
  const whole = heavy * (massOf(0) + massOf(1))
  // The middle of both stands still
  const shares = [massOf(1) / (massOf(0) + massOf(1)), massOf(0) / (massOf(0) + massOf(1))]
  const [first, second] = [new Float64Array(3), new Float64Array(3)]
  // Whether they have met, whether they fall together again after it, how far apart they last were
  let [met, back] = [false, false]
  let last = Infinity
  let one = 0
  for (let step = 0; step <= MEET_STEPS; step++) {
    const r = Math.hypot(x[0], x[1], x[2])
    const speed = Math.hypot(v[0], v[1], v[2]) + 1e-9
    // What each does to the other's middle, at one place from both
    roundPull(1, -x[0], -x[1], -x[2], heavy, first)
    roundPull(0, x[0], x[1], x[2], heavy, second)
    // Chandrasekhar's friction of a halo in the other's: the matter there, the mass that is still held within the way between them
    const [a, b] = GALAXIES.map(({ halo, haloSize }) => heavy * halo * haloSize / (4 * Math.PI * (r + 2) * (r + 2 + haloSize) ** 3))
    const held = Math.min((r / (r + 52)) ** 2 + 0.05, 1)
    const quick = speed / (Math.SQRT2 * DARK)
    const slower = erf(quick) - 2 * quick / Math.sqrt(Math.PI) * Math.exp(-quick * quick)
    const drag = Math.min(4 * Math.PI * PULL * PULL * whole * held * (a + b) * slower / speed ** 2, 0.02) + 0.02 * speed * Math.exp(-r * r / 36)
    if (r > last) met = true
    else if (met && r < last) back = true
    last = r
    if (back) one = Math.max(one, 1 - r / 60)
    if (way.merged === MEET_STEPS && one > 0.99) way.merged = step
    const at = WAY_NUMBERS * step
    for (let i = 0; i < 3; i++) {
      way.steps[at + i] = -shares[0] * x[i]
      way.steps[at + 3 + i] = shares[1] * x[i]
      // What moves a middle over the other's pull there: its friction, and the little by which the two pulls do not even out
      const nears = second[i] - first[i] - drag * v[i] / speed
      way.steps[at + 6 + i] = -shares[0] * nears - first[i]
      way.steps[at + 9 + i] = shares[1] * nears - second[i]
      v[i] += nears * MEET_STEP
      x[i] += v[i] * MEET_STEP
    }
    way.steps[at + 12] = one
  }
}

// Abramowitz and Stegun 7.1.26, within 1.5e-7
function erf (x: number) {
  const t = 1 / (1 + 0.3275911 * x)
  return 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x)
}

export const MEETING_COPIES = ['meetArms', 'meetRange', 'meetPoint', 'meetSeed'] as const

export interface MeetingFrame extends Record<typeof MEETING_COPIES[number], number> {
  /** 0 leaves it undrawn */
  brightness: number
  stars: number
  /** Millions of years from today, and how much of that it went by itself; carried from frame to frame */
  clock: number
  paced: number
  way: MeetingWay
  view: Float64Array
  focal: number
  middleX: number
  middleY: number
  across: number
  old: SceneColor
  young: SceneColor
  hydrogen: SceneColor
}

export const createMeetingFrame = (): MeetingFrame => ({
  meetArms: 1, meetRange: 1, meetPoint: 1, meetSeed: 1, brightness: 0, stars: 0, clock: 0, paced: 0, way: createMeetingWay(), view: new Float64Array(12), focal: 1,
  middleX: 0, middleY: 0, across: 1, old: createSceneColor(), young: createSceneColor(), hydrogen: createSceneColor()
})

interface Placed { focal: number, vanishX: number, vanishY: number, holeWorldX: number, holeWorldY: number, holeWorldZ: number }

/** Lays a frame's two galaxies, the middle of both at the main hole's place; `pose`, `pivot`: the camera's; `dt`: the frame's seconds */
export function layMeeting (frame: MeetingFrame, state: SimulationSettings, place: Placed, pose: ArrayLike<number>, pivot: number, shortSide: number, dt: number) {
  frame.brightness = state.meet
  frame.paced += state.meetPace * dt
  if (state.meet <= 0) return
  for (let i = 0; i < MEETING_COPIES.length; i++) frame[MEETING_COPIES[i]] = state[MEETING_COPIES[i]]
  frame.stars = Math.min(Math.round(state.meetStars), MEET_STARS_MOST)
  frame.clock = Math.min(Math.max(state.meetClock + frame.paced, 0), MEET_STEP * MEET_STEPS)
  if (frame.way.aside !== state.meetAside || frame.way.heavy !== state.meetMass) layWay(frame.way, state.meetAside, state.meetMass)
  frame.focal = place.focal
  frame.middleX = place.vanishX
  frame.middleY = place.vanishY
  frame.across = shortSide / (state.meetSpan * KPC_PER_KLY)
  layGalaxyView(frame.view, pose, pivot, place.holeWorldX, place.holeWorldY, place.holeWorldZ, frame.across * pivot / place.focal, 0, 0, 0)
  readSceneColor(frame.old, state.meetOld)
  readSceneColor(frame.young, state.meetYoung)
  readSceneColor(frame.hydrogen, state.meetHydrogen)
}
