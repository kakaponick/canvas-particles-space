// A second black hole. The two circle their common centre of mass, which is where the scene's black hole
// used to be, at the rate Kepler gives for their masses and distance, so the pair turns faster as it
// closes in. Their mass is their size. As their shadows overlap the main one takes the companion's mass,
// less what the pair's waves carry away; where their horizons meet they are one black hole, of the mass a
// merger of theirs leaves (leaveMass).
//
// The gap between them is the pair's own: it starts at Distance and moves by every change of that knob, and
// while the knob stands still the waves the pair sends out close it, by Peters' law for a circular orbit,
// da / dt = -(64 / 5) G^3 m1 m2 (m1 + m2) / (c^5 a^3), Inspiral times over, held below light (closingTop).
// With Inspiral 0 it is Distance.
//
// On the way in the pair sends out gravitational waves: a two-armed spiral that turns with it and
// strengthens as it tightens, the pattern a binary radiates in the plane of its orbit. The wave is
// strongest as the two become one, and from then on it is the ringing of the hole they leave: a spinning
// one, which rings higher and longer than a hole without spin, as SEOBNRv5HM's merger-ringdown rings, its
// modes about the orbit's axis carried about its own spin (merger_ring.ts).
import { finalMass, peakFrequency } from './merger_fits'
import {
  type Remnant, REMNANT_FITS, REMNANT_KICK, REMNANT_MASS, REMNANT_SPIN, REMNANT_TRAINED, WAVE_REACH, leftAsMet, mirrorShare, remnantShare,
  waveKick
} from './remnant_fit'
import { kerrTone } from './ringdown'
import { LIGHT_KM_S, SHADOW_RADII, THORNE_SPIN, horizonRadius, DEGREE, holeTime, type World } from './units'
import type { SimulationSettings } from './simulation_presets'

// How far the pair's wave moves the sky, in main hole radii times the gap in them, for a second hole of
// the main one's mass: the quadrupole formula's strain h = 4 G^2 m1 m2 / (c^4 a D) of a pair a apart moves
// a point at the distance D by h D / 2 = 2 (G m1 / c^2) (G m2 / c^2) / a, and G m1 / c^2 is half a
// Schwarzschild radius, 1 / (2 SHADOW_RADII) of a radius: 2 / 27. Two equal holes touch at a gap of 2
// radii and move the sky by 1 / 27 of a radius there
const WAVE_SHARE = 2 / (4 * SHADOW_RADII * SHADOW_RADII)
// Peters' law keeps the fourth power of the gap falling evenly: d(a^4) / dt = -(256 / 5) G^3 m1 m2 (m1 + m2)
// / c^5, which in Schwarzschild radii of the main hole (G m1 = 1 / 2) is 6.4 size (1 + size) a second of
// rs / c
const PETERS = 6.4
// The spin two black holes leave, by Hofmann, Barausse and Rezzolla (2016, ApJL 825 L19), their fit with
// n_M = 1 and n_J = 2, which they found the one that does not overfit the 246 aligned runs of numerical
// relativity it was fitted to (residuals of 0.002 rms, the runs' own scatter). The orbit leaves in the hole
// what it holds at the last stable orbit of a test body round a hole of the pair's effective spin, less what
// the plunge and the ringing carry off: |l| = |L_isco(a_eff) - 2 a_tot (E_isco(a_eff) - 1) + sum k_ij
// nu^(1 + i) a_eff^j|. k_00 is not fitted but held to two equal holes without spin leaving 0.68646 (Scheel
// et al. 2009): sqrt(3) / 2 + k_00 / 16 + k_10 / 64 = 0.68646
const SPIN_K01 = -1.2019
const SPIN_K02 = -1.20764
const SPIN_K10 = 3.79245
const SPIN_K11 = 1.18385
const SPIN_K12 = 4.90494
const SPIN_K00 = 16 * (0.68646 - Math.sqrt(3) / 2 - SPIN_K10 / 64)
// How much of each hole's own spin the effective spin counts once more, times the symmetric mass ratio
const SPIN_XI = 0.41616
// Spins at a slant to the orbit are read at their effective angles, Theta + 0.024 sin Theta, which takes the
// bias off the runs with precessing spins
const SPIN_SLANT = 0.024
// The tone of the mode that carries the most of the ringing of the hole they leave, l = 2 and m = 2 or -2
// about its spin (ringdown.ts), and of a hole of its size without spin, which the scene's ringdown is
// measured against
const tone = { pitch: 0, fade: 0 }
const STILL = kerrTone(0, 2, 2, { pitch: 0, fade: 0 })

// Everything here is in radii of the main black hole before it grows, and relative to the pair's centre,
// along the two directions of the plane the pair circles in (pairPlane in scene.ts sets it in the scene)
export interface Pair {
  // Angle of the companion as seen from the main hole, radians in the pair's plane, and the Orbit Phase it was
  // last asked for, radians: once the two are one, the angle they met at
  phase: number
  askedPhase: number
  // The gap between the centres as it stands now, which the pair's waves close (Inspiral), and the Distance
  // it was last asked for: below 0 before the first step of a pair
  gap: number
  asked: number
  // The seconds since the two became one, by the Merger Clock while it runs and by the scene's own clock from
  // their merger otherwise, negative while they are apart; and the second of the scene they met, which the
  // Merger Clock may put before the scene's first
  since: number
  mergedAt: number
  // The companion's radius; 0 while there is none
  companion: number
  // How much the main hole has grown by taking the companion in: 1 apart, (1 + its size) times `remnant` when
  // merged (leaveMass)
  growth: number
  // What the companion still holds of its mass, and so its radius: its size apart, less what the main hole has
  // taken as the two overlap, none once they are one, when `growth` holds all of it. Whatever a hole's mass
  // draws or pulls reads this one (companionRadius of layKick, the stars' second body), never `companion`: a
  // second hole kept whole beside the grown one pulls and bends light with its mass twice, and the two at one
  // place have no metric of two
  left: number
  // The mass of the hole the two leave, in their own whole mass: 1 less the share their waves carry away, as
  // the fit SEOBNRv5HM's merger-ringdown takes gives it for their mass ratio and spins (finalMass)
  remnant: number
  // The velocity the waves kick the hole they leave to, in c along the scene's x, y and z (kickPair); the hole
  // moves at it from the merger on
  kickX: number
  kickY: number
  kickZ: number
  // What numerical relativity's reading of the hole they leave adds to the closed forms', by the surrogate's
  // share (kickPair): to `remnant`, and to the spin as a vector along the scene's x, y and z at Merger Spin 1.
  // None while the two are apart or the closed forms stand alone
  massOff: number
  spinOffX: number
  spinOffY: number
  spinOffZ: number
  mainX: number
  mainY: number
  companionX: number
  companionY: number
  // Radians per second the pair turns; its sign is its direction
  omega: number
  // How far the spiral wave moves the sky where it is strongest, in radii
  wave: number
  // How far the two have become one: 0 until their shadows touch, 1 as one black hole
  merged: number
  // 4 m1 m2 / (m1 + m2)^2: 1 for two equal black holes, less the more they differ
  symmetry: number
  // The angle of the pair as the two became one, and the way they were turning: 1 or -1
  mergedPhase: number
  mergedTurn: number
  // The ringing of the hole they leave against that of a hole of its size without spin, in the mode that
  // carries the most of it: how many times higher its pitch is, and how many times longer it rings
  ringPitch: number
  ringLength: number
  // The spin of the hole they leave, a/M (mergeSpins), and the way its axis points in the scene's x, y and z
  spin: number
  spinX: number
  spinY: number
  spinZ: number
  // How precession has carried the orbit's plane and the holes' spins (precessPair): the turn from the plane
  // as Orbit Tilt sets it and the spins as the knobs set them, three unit quaternions of the scene's x, y and z:
  // the plane's, carried without a turn of its own about its normal, the main hole's spin's and the second's
  // (CARRIED)
  carried: Float64Array
  // The last step's gap at its start, in Schwarzschild radii of the main hole, how fast its fourth power fell
  // over it a second by Peters' law (0 without Inspiral), and the top speed the gap closes at, r_s a second
  // (closingTop): what precessPair integrates its turn over
  stepFrom: number
  closing: number
  top: number
  // The gap at which the two horizons meet and the two are one, in Schwarzschild radii of the main hole
  // (horizonGap)
  meet: number
  // The Orbit Floor the last step held the turn at, in Schwarzschild radii of the main hole (orbitFloor)
  floor: number
  // Each hole's own velocity in the pair's plane at the step's end, by the pair's clock, in radii of the main
  // hole a second: the turn and the closing, none once the two are one
  mainVX: number
  mainVY: number
  companionVX: number
  companionVY: number
}

export function createPair (): Pair {
  return {
    phase: 0, askedPhase: 0, gap: 0, asked: -1, mergedAt: -1, since: -1, companion: 0, growth: 1, left: 0, remnant: 1, kickX: 0, kickY: 0, kickZ: 0, massOff: 0, spinOffX: 0, spinOffY: 0, spinOffZ: 0, mainX: 0, mainY: 0, companionX: 0, companionY: 0, omega: 0, wave: 0,
    merged: 0, symmetry: 0, mergedPhase: 0, mergedTurn: 1, ringPitch: 1, ringLength: 1, spin: 0, spinX: 0, spinY: 0, spinZ: 1,
    carried: Float64Array.from({ length: CARRIED.length }, (_, k) => k % 4 === 0 ? 1 : 0), stepFrom: 0, closing: 0, top: Infinity, meet: 2, floor: 0,
    mainVX: 0, mainVY: 0, companionVX: 0, companionVY: 0
  }
}

// The closing's law (E42). Peters' law closes the gap at u = C / (4 a^3), C the rate its fourth power falls at,
// which passes light where the two are near and Inspiral is high: at Inspiral 300 two equal holes 5.7 r_s apart
// close at 5.2 c. The gap closes at u w / (u + w), w the top speed closingTop gives, so the time a gap takes to
// close from a to b is (a^4 - b^4) / C + (a - b) / w: Peters' while u is small beside w, never past w, and no hole
// at or past light. The two are one where their horizons meet (horizonGap), at whatever moment the closing reaches
// that gap.
//
// A simplification, with its three facts, taken on 12.12.2026 under the operator's standing word (09.12.2026): what
// it leaves out is Peters' rate times Inspiral where it nears light, the share u / (u + w) of it: at Inspiral 1 of
// the order of (v / c)^6, inside Peters' own first post-Newtonian error (two equal holes without spin at the
// default Orbit Floor close 17% slower than Peters' where their horizons meet, 2.5% at 4 r_s, 0.2% at 10, 0.02%
// at 20); at Inspiral 300 the same pair closes 6% slower at 20 r_s, 0.4% at 50. Where it stops holding: wherever the closing
// nears light, which Peters' law times Inspiral meets inside some (Inspiral)^(1/3) 2 r_s; above Inspiral 1 no
// law of nature holds the gap at all. What nature's would cost: at Inspiral 1 the late inspiral and plunge of an
// effective-one-body model (SEOBNRv5's dynamics, which the merger's tables already run offline) laid as a table a
// pair, read by the clock and the card as the gap is now worked out; above Inspiral 1 nature has none.

// The chirp's law (E8). The pair stops speeding up where its wave's frequency, 2 Omega, is the one (2,2) starts its
// ringing at, SEOBNRv5HM's |omega_22| at the peak (peakFrequency, merger_fits.ts), so the chirp runs on into the
// ringing with no jump: by Kepler's law, Omega^2 a^3 = M, at the gap a = M (2 / |omega_22|)^(2/3) in the pair's whole
// mass M, the Orbit Floor, times the knob, 1 the real thing: 0.604 of the gap the shadows touch at for two equal holes
// without spin, 0.527 and 0.662 for spins of 0.8 along the orbit and against it, 0.651 at q = 4, 0.690 at q = 10 and
// 0.728 at q = 100. The fit reads the masses and each hole's spin along the orbit's angular momentum, through the
// spin the model calls chi, (m1^2 chi1 + m2^2 chi2) / (m1^2 + m2^2): the pair's spin along the orbit over m1^2 + m2^2.
//
// A simplification, with its three facts, taken on 12.12.2026 under the operator's standing word (09.12.2026): a step
// holds the floor at the spins as they stand at its start (scene.ts lays it before the step, from the spins precession
// carried to there). What it leaves out is the floor's move within a step, where precession moves the pair's spin
// along the orbit: the precession the scene follows (precessPair) keeps it for two equal holes, for one hole that spins
// alone and for spins along the orbit, so there the floor stands still for the pair's whole life and nothing is left
// out (the floor stands within 4e-12 of itself, and a merger's moment and phase at 60 and 240 frames a second within
// 1e-13); between unequal holes that both spin off the orbit's axis the pair's spin along it, S . m, moves at
// -(Omega_1 - Omega_2) . (S1 x S2) / L, and a step holds the floor up to that move over a frame off, so the turn
// below the floor hangs on the frame rate. Where it stops holding: Size other than 1, both spins off the orbit's
// axis, Precession above 0, the gap at the floor or inside it, where the floor paces the turn (above it the floor
// moves only the top speed, closingTop): Size 0.5, Spin 0.9 at 50 degrees and the second's 0.7 at 120 closing at
// Inspiral 1 from 1.3 floors, the floor moves 0.66% to the merger and the phase the two meet at stands 3.7e-4 rad
// apart at 60 and 240 frames a second, the moment 2.9e-7 s; at Precession 40 1.9%, 1.2e-3 rad and 1.0e-6 s. What
// nature's would cost: the floor carried inside the
// precession's Runge and Kutta pieces and the closing integrated against it (closedPhase, closingSpan, the pair's
// clock), no closed form left for the phase below the floor.

// The last floor worked out and what it was worked out from (size, closest, along1, along2, then the floor), so a
// frame whose pair has not changed works out nothing
const floorMemo = new Float64Array(5).fill(NaN)

/**
 * The Orbit Floor, the gap the pair turns no faster inside, in Schwarzschild radii of the main hole: `closest` times
 * the gap at which its 2 Omega is |omega_22| at the peak (the chirp's law above), for a second hole of `size` main
 * holes' mass and each hole's spin (a / M) along the orbit's angular momentum, the main hole's `along1` and the
 * second's `along2`. Allocates nothing.
 */
export function orbitFloor (size: number, closest: number, along1: number, along2: number) {
  if (size === floorMemo[0] && closest === floorMemo[1] && along1 === floorMemo[2] && along2 === floorMemo[3]) return floorMemo[4]
  const mainHeavier = size <= 1
  const ratio = mainHeavier ? 1 / size : size
  const peak = peakFrequency(ratio, mainHeavier ? along1 : along2, mainHeavier ? along2 : along1)
  floorMemo[0] = size
  floorMemo[1] = closest
  floorMemo[2] = along1
  floorMemo[3] = along2
  floorMemo[4] = closest * (1 + size) / 2 * Math.cbrt(4 / (peak * peak))
  return floorMemo[4]
}

/**
 * The gap two holes are one at, where their horizons meet: the sum of their horizons' radii, the main hole's of
 * spin `spin1` and the second's, of `size` main holes' mass and spin `spin2`, in Schwarzschild radii of the main
 * hole.
 */
export function horizonGap (size: number, spin1: number, spin2: number) {
  return horizonRadius(spin1) + size * horizonRadius(spin2)
}

/**
 * The top speed the gap closes at, so that neither hole ever moves at or past light: the faster hole, the
 * lighter, moves at max(m1, m2) / M of the gap's speed, which turns at `kepler` / sqrt(h) at most, h the larger of
 * the Orbit Floor `floor` and the gap the horizons meet at `meet`; so the gap closes at most at sqrt((light M /
 * max(m1, m2))^2 - kepler^2 / h). `ratio` is the second hole's mass over the main one's, `light` light's speed and
 * `kepler` the pair's Kepler's constant, in the units the closing is counted in.
 */
export function closingTop (kepler: number, light: number, ratio: number, floor: number, meet: number) {
  const share = (1 + ratio) / Math.max(1, ratio)
  return Math.sqrt(Math.max(light * light * share * share - kepler * kepler / Math.max(floor, meet), 0))
}

/**
 * The time the gap takes to close from `from` to `to` (to <= from) by the closing's law, its fourth power falling
 * by `closing` and its speed topped at `top`: (from^4 - to^4) / closing + (from - to) / top, as a product so a short
 * span loses no digits.
 */
export function closingSpan (from: number, to: number, closing: number, top: number) {
  return closingBy(from, from - to, closing, top)
}

// closingSpan by the gap closed `d` itself, which a short span knows to more digits than the two gaps' difference
function closingBy (from: number, d: number, closing: number, top: number) {
  const to = from - d
  return d * ((from + to) * (from * from + to * to) / closing + 1 / top)
}

/**
 * How far the gap closes from `from` over the time `dt` (closingSpan's inverse), no farther than to none: from
 * above the root one of Newton's steps, then on from below it (the span is concave in the gap closed). A closing
 * of none, or one whose top speed is none, closes nothing: the pair's time stands at Orbit Speed 0, where the
 * span to any gap is without end. Allocates nothing.
 */
export function closedGap (from: number, closing: number, top: number, dt: number) {
  if (!(dt > 0) || !(closing > 0) || !(top > 0)) return 0
  // Each part alone closes more: the least of them is above the root
  const peters = closing * dt / (from * from * from * from)
  let d = Math.min(top * dt, from * (peters >= 1 ? 1 : -Math.expm1(0.25 * Math.log1p(-peters))))
  for (let step = 0; step < 100; step++) {
    const b = from - d
    const next = Math.max(d - (closingBy(from, d, closing, top) - dt) / (4 * b * b * b / closing + 1 / top), 0)
    if (step > 0 && !(next > d)) return d
    d = next
  }
  return d
}

/**
 * The gap `left` before the merger by the closing's law: meet + e, closingSpan(meet + e, meet) = left, its root from
 * above by Newton's steps (the span is convex in e). Bounded as far back as light asks it, 1e16 r_s / c and more.
 */
export function gapBefore (meet: number, closing: number, top: number, left: number) {
  if (!(left > 0)) return meet
  const m3 = meet * meet * meet
  // Each part alone, and Peters' at the meet's own speed, opens more: the least is above the root
  let e = Math.min(top * left, closing * left / (4 * m3), Math.sqrt(Math.sqrt(closing * left)))
  for (let step = 0; step < 100; step++) {
    const a = meet + e
    const next = e - (e * ((a + meet) * (a * a + meet * meet) / closing + 1 / top) - left) / (4 * a * a * a / closing + 1 / top)
    if (!(next < e)) return a
    e = next
  }
  return meet + e
}

/**
 * The gap's first three rates by the closing's law at the gap `a`, into `out` from 1 (out[0] = a): a' = -1 / g',
 * g' = 4 a^3 / closing + 1 / top, a'' = g'' a'^3 and a''' = g''' a'^4 + 3 g''^2 a'^5.
 */
export function gapRates (a: number, closing: number, top: number, out: Float64Array | number[]) {
  const da = -1 / (4 * a * a * a / closing + 1 / top)
  const g2 = 12 * a * a / closing
  const da2 = da * da
  out[0] = a
  out[1] = da
  out[2] = g2 * da2 * da
  out[3] = 24 * a / closing * da2 * da2 + 3 * g2 * g2 * da2 * da2 * da
  return out
}

const gapAt = new Float64Array(4)

/**
 * The moment the gap reaches the Orbit Floor `floor` by the closing's law, from a law's moment 0 whose merger is at
 * `merger`: never (-Infinity) without a closing, after the merger (Infinity) where the floor lies inside the gap the
 * two merge at.
 */
export function closingFloor (closing: number, top: number, meet: number, floor: number, merger: number) {
  if (!(closing > 0)) return -Infinity
  return floor > meet ? merger - closingSpan(floor, meet, closing, top) : Infinity
}

/**
 * The phase a pair turns over `dt` seconds while the closing's law closes its orbit from `span`, its fourth power
 * falling by `closing` a second and its speed topped at `top`, omega = `kepler` / max(a, `floor`)^1.5 (stepPair's
 * lengths). Above the floor dt = -(4 a^3 / closing + 1 / top) da, so the integral is 8 kepler / (5 closing) (span^2.5
 * - a^2.5) + 2 kepler / top (a^-0.5 - span^-0.5), each difference taken from the gap closed (closedGap) so a step
 * that closes little loses no digits; the time past the floor turns at the floor's omega.
 */
export function closedPhase (kepler: number, span: number, closing: number, floor: number, dt: number, top = Infinity) {
  if (span <= floor) return kepler / (floor * Math.sqrt(floor)) * dt
  if (!(closing > 0)) return kepler / (span * Math.sqrt(span)) * dt
  const within = Math.min(dt, closingSpan(span, floor, closing, top))
  const d = closedGap(span, closing, top, within)
  const end = span - d
  const root = Math.sqrt(span)
  const shrink = -Math.expm1(2.5 * Math.log1p(-d / span))
  const bound = top < Infinity ? 2 * kepler / top * d / (root * Math.sqrt(end) * (root + Math.sqrt(end))) : 0
  return 1.6 * kepler / closing * span * span * root * shrink + bound + kepler / (floor * Math.sqrt(floor)) * (dt - within)
}

/**
 * Advances the pair by `dt` seconds. `size` is the companion's radius and `distance` the gap asked for
 * between the centres (the Distance knob), both in main hole radii; `speed` is the rate of the pair's time
 * (Orbit Speed, 1 the real thing); `perSecond` is the main hole's r_s / c, before it grew, that pass in a
 * second of the world's light (holeTime in units.ts, halved), 0 with no hole; `time` is the scene's clock.
 * The pair never turns faster than it would at `closest` times the gap where its 2 Omega is the ringing's
 * frequency at the peak (orbitFloor), so the chirp runs on into the ringing; `inspiral` is how many times faster than nature the
 * pair's waves close the gap (0: the gap is `distance`). The gap as it now stands is `pair.gap`, which
 * whatever places the pair reads. `phase` is the angle the second hole starts at (Orbit Phase, radians), and
 * `merger` the Merger Clock: above 0 the two are one, that many seconds after they met; 0 leaves the merger
 * to the pair. The seconds since it, whichever clock gives them, are `pair.since`. The spin the two leave is
 * mergeSpins', and their mass, and so the main hole's growth, leaveMass', once the holes' own spins are known.
 * `spin1` and `spin2` are the holes' own spins, a / M, whose horizons say where the two are one (horizonGap),
 * and `along1` and `along2` each one's along the orbit's angular momentum, which the floor is worked out from.
 */
export function stepPair (
  pair: Pair, size: number, distance: number, speed: number, waves: number, perSecond: number, dt: number, time: number,
  closest: number, inspiral: number, phase = 0, merger = 0, spin1 = 0, spin2 = 0, along1 = 0, along2 = 0
) {
  if (size <= 0 || perSecond <= 0) {
    pair.gap = distance
    pair.asked = -1
    pair.companion = 0
    pair.left = 0
    pair.growth = 1
    pair.remnant = 1
    pair.mainX = 0
    pair.mainY = 0
    pair.wave = 0
    pair.omega = 0
    pair.mergedAt = -1
    pair.since = -1
    pair.merged = 0
    carryNone(pair.carried)
    pair.closing = 0
    pair.mainVX = pair.mainVY = pair.companionVX = pair.companionVY = 0
    return
  }

  // The angle: Orbit Phase at the pair's first step, moved by what the knob moved since the last, as the gap
  // is by Distance's; once the two are one, the angle they met at moves with it
  if (pair.asked < 0) {
    pair.phase = phase
  } else {
    const moved = phase - pair.askedPhase
    pair.phase += moved
    if (pair.since >= 0) pair.mergedPhase += moved
  }
  pair.askedPhase = phase
  // The Merger Clock holds them one: their gap is spent, whatever Distance and the waves would leave
  const held = merger > 0

  // Seconds of the pair's time in a second of the scene's, in Schwarzschild radii of the main hole over
  // the speed of light; its sign is the way the pair turns
  const clock = speed * perSecond
  // Kepler's third law for the two masses, in Schwarzschild radii of the main hole and the speed of light:
  // omega = kepler / a^1.5, the orbit a held at the Orbit Floor
  const touching = 1 + size
  const kepler = clock * Math.sqrt((1 + size) / 2)
  const floor = orbitFloor(size, closest, along1, along2)
  pair.floor = floor
  // Where the horizons meet and the two are one, and the top speed the gap closes at, which keeps either hole
  // below light (closingTop): light runs |clock| r_s a second
  const meet = horizonGap(size, spin1, spin2)
  const top = closingTop(kepler, Math.abs(clock), size, floor, meet)
  pair.meet = meet
  pair.top = top
  // The gap: Distance itself, or with Inspiral the pair's own, Distance at its first step, moved by what the
  // knob moved since the last, and closed by the waves over every step whichever way the pair turns. The
  // closing's time falls evenly, so a step of any length closes it as many short ones would; and the phase the
  // step turns is the integral of omega over it, the same at any frame rate (closedPhase)
  let turned = 0
  let rate = 0
  if (held) {
    pair.gap = 0
    pair.stepFrom = 0
    pair.closing = 0
  } else if (inspiral > 0) {
    pair.gap = pair.asked >= 0 ? Math.max(pair.gap + distance - pair.asked, 0) : distance
    const span = pair.gap * SHADOW_RADII
    const closing = PETERS * inspiral * size * (1 + size) * Math.abs(clock)
    if (span > meet && dt < closingSpan(span, meet, closing, top)) {
      const end = span - closedGap(span, closing, top, dt)
      pair.gap = end / SHADOW_RADII
      rate = gapRates(end, closing, top, gapAt)[1] / SHADOW_RADII
    } else pair.gap = 0
    turned = closedPhase(kepler, span, closing, floor, dt, top)
    pair.stepFrom = span
    pair.closing = closing
  } else {
    pair.gap = distance
    pair.stepFrom = distance * SHADOW_RADII
    pair.closing = 0
  }
  pair.asked = distance
  distance = pair.gap

  // The shadows overlap from here on in, and the two are one where the horizons meet
  const meets = meet / SHADOW_RADII
  const merge = distance < touching ? Math.min((touching - Math.max(distance, 0)) / (touching - meets), 1) : 0
  const merged = merge * merge * (3 - 2 * merge)
  pair.companion = size
  pair.merged = merged
  pair.left = size * (1 - merged)
  // One hole stands where their centre is
  if (merge >= 1) distance = 0

  const orbit = Math.max(distance * SHADOW_RADII, floor)
  pair.omega = kepler / (orbit * Math.sqrt(orbit))
  // A gap Inspiral leaves alone turns at its omega through the step; a pair the Merger Clock holds one turns
  // no more
  const before = pair.phase
  if (!held) pair.phase += inspiral > 0 ? turned : pair.omega * dt
  if (merge >= 1) {
    if (pair.since < 0) {
      // With Inspiral the waves spent the gap's fourth power at a moment within the step: the merger is then,
      // at the phase turned by then, the same at any frame rate. The Merger Clock's met where the pair stood
      const from = pair.stepFrom
      const ending = !held && inspiral > 0 && pair.closing > 0 ? (from > meet ? Math.min(dt, closingSpan(from, meet, pair.closing, top)) : 0) : dt
      pair.mergedAt = ending < dt ? time - (dt - ending) : time
      pair.mergedPhase = held ? before : ending < dt ? before + closedPhase(kepler, from, pair.closing, floor, ending, top) : pair.phase
      pair.mergedTurn = pair.omega < 0 ? -1 : 1
    }
    // The clock that runs from the merger: the Merger Clock's seconds while it runs, which the pair's own
    // clock carries on from once it stops
    if (held) pair.mergedAt = time - merger
    pair.since = held ? merger : time - pair.mergedAt
    // Once they are one nothing is left to turn: the line they met on stands
    pair.phase = pair.mergedPhase
  } else {
    pair.mergedAt = -1
    pair.since = -1
  }

  const cos = Math.cos(pair.phase)
  const sin = Math.sin(pair.phase)
  const mainOffset = -distance * size / (1 + size)
  const companionOffset = distance / (1 + size)
  pair.mainX = cos * mainOffset
  pair.mainY = sin * mainOffset
  pair.companionX = cos * companionOffset
  pair.companionY = sin * companionOffset
  // Each hole's own velocity by the clock: the gap's rate along the line and the turn across it
  const moving = merge < 1 && !held
  const along = moving ? rate : 0
  const across = moving ? distance * pair.omega : 0
  const vx = along * cos - across * sin
  const vy = along * sin + across * cos
  pair.mainVX = -vx * size / (1 + size)
  pair.mainVY = -vy * size / (1 + size)
  pair.companionVX = vx / (1 + size)
  pair.companionVY = vy / (1 + size)

  // The wave grows with either mass and as the two close in, and is at its most as they touch: the
  // ringing of the hole they leave starts from there
  const symmetry = 4 * size / ((1 + size) * (1 + size))
  pair.symmetry = symmetry
  pair.wave = waves * WAVE_SHARE * size / Math.max(distance, touching)
}

/**
 * The mass the pair leaves and the main hole's growth toward it: the two weigh 1 + `pair.companion` of the main
 * hole's mass apart and (1 + its size) (1 - E_rad / M) once they are one, E_rad what their waves carry away by the fit
 * SEOBNRv5HM's merger-ringdown takes (Jimenez-Forteza et al. 2017, finalMass), for the heavier's mass over
 * the lighter's `ratio` and the two spins along the orbit's axis, the heavier's `chi1` and the lighter's `chi2`,
 * as the ringing reads them (scene.ts), and from the frame they are one, where numerical relativity holds it,
 * what NRSur7dq4Remnant's mass adds to that (`pair.massOff`, kickPair), so the hole drawn, its pull and its
 * ringing have one mass. The main hole grows toward it as the two overlap (`pair.merged`): from 1 to that,
 * while the second hole's own mass goes from whole to none (`pair.left`). The waves' kick is kickPair's.
 */
export function leaveMass (pair: Pair, ratio: number, chi1: number, chi2: number) {
  pair.remnant = finalMass(ratio, chi1, chi2) + pair.massOff
  pair.growth = 1 + pair.merged * ((1 + pair.companion) * pair.remnant - 1)
}

// The kick's fit, Lousto, Zlochower, Dotti and Volonteri's (2012, PRD 85 084015, eq. 12), in km/s: the masses'
// part (Gonzalez et al. 2007, A and B), the part of the spins along the orbit in its plane (H, at XI from the
// masses'), and the superkick along the orbit's axis from the spins in its plane, with the terms in the spins
// along the axis their hangup kicks add (V11 to VC, their eq. 7). Its largest, 4 915 km/s, is two holes of
// spin 1 at 51 degrees to the orbit, their parts in its plane opposed (their Table VII)
const KICK_A = 1.2e4
const KICK_B = -0.93
const KICK_H = 6.9e3
const KICK_XI = 145 * Math.PI / 180
const KICK_V11 = 3677.76
const KICK_VA = 2481.21
const KICK_VB = 1792.45
const KICK_VC = 1506.52
// Where the fit's first part points, from the line from the lighter hole to the heavier as the two meet toward
// the orbit's axis cross that line: where the momentum of its wave kicks a pair without spin, 110 degrees behind
// the line at q = 1.5, 120 at 4 and 124 from 7 on (scripts/remnant/kick_way.py, `check`)
const KICK_WAY = -120 * Math.PI / 180

// The kick the masses' part of the fit gives, in km/s, for the lighter's mass over the heavier's `q`
function massesKick (q: number) {
  const eta = q / ((1 + q) * (1 + q))
  return KICK_A * eta * eta * (1 - q) / (1 + q) * (1 + KICK_B * eta)
}

// The hole the surrogate leaves, in the frame the two meet in (leftAsMet), by the pair's name and by its other
const left = new Float64Array(REMNANT_FITS)
const leftOther = new Float64Array(REMNANT_FITS)
// The wave's kick in the orbit's plane, along the line and across it (waveKick), at the pair's q and at
// REMNANT_TRAINED; and the surrogate's hole for the pair with the same spins along the orbit at both
const waved = new Float64Array(2)
const wavedTrained = new Float64Array(2)
const aligned = new Float64Array(REMNANT_FITS)
const alignedTrained = new Float64Array(REMNANT_FITS)
// The closed form's spin (hofmannSpin): its size, then its axis
const closed = new Float64Array(4)

/**
 * The kick the waves give the hole a pair leaves, as a velocity in c along the scene's x, y and z, into
 * `pair.kickX` to `kickZ`, for a second hole of `size` times the main one's mass, the holes' own spins (a/M)
 * `main` and `second` along the scene's axes, the orbit's angular momentum along the unit `axis`, and the unit
 * `line` from the lighter hole to the heavier as they meet, at the peak of their wave.
 *
 * With the surrogate's table it says too what the model's mass and spin of that hole add to the closed forms
 * the scene reads every frame (`pair.massOff`, `pair.spinOff`: leaveMass, mergeSpins), by the same share and the
 * same two names; nothing without it.
 *
 * Where numerical relativity holds it, to the heavier at 4 times the lighter, it is NRSur7dq4Remnant's vector
 * (`remnant`, remnant_fit.ts; null where the fit below stands alone: the scene says which a merger is kicked
 * by). The model reads the spins and gives the kick in the coorbital frame 100 M before the peak. Over those
 * 100 M the line turns 6.4 to 12.9 rad, both spins turn about the axis and the axis tilts: the state as the two
 * meet, the spins along `line`, the axis and the axis across the line, is carried back by the dynamics of
 * NRSur7dq4, the model that frame is defined by (leftAsMet, last_stretch.ts), and the kick brought back along
 * the same axes. Past 4 its share falls smoothly to none at 6, as far as it extrapolates (remnantShare), and
 * what stands past its reach takes the rest. There the wave's model holds the pair with the same spins along the
 * orbit, so the share stands for what the spins in the plane add alone: the surrogate's kick for the pair less
 * its kick for that aligned pair, laid on the wave's kick with what it stood off the wave's by at
 * REMNANT_TRAINED, where it is trained, so the kick passes that q without a step. Near equal masses it is read by
 * both names of the pair, either hole the heavier (mirrorShare), so no move of a knob makes the kick jump.
 *
 * Past its reach the kick in the orbit's plane is the momentum the pair's wave carries off (Ruiz et al. 2008):
 * NRHybSur3dq8's wave for the pair with the same spins along the orbit, laid on the line as the two meet
 * (waveKick, remnant_fit.ts: q 4 to 8). Along the axis it is the superkick of Lousto, Zlochower, Dotti and
 * Volonteri's fit (2012, eq. 12), which goes as the part of the spins in the plane along the line. Without the
 * table the whole kick is that fit's, its first part KICK_WAY from the line and its second the axis across the
 * first. The fit holds for any mass ratio, the kick going as the square of the symmetric mass ratio, so a light
 * hole falling in kicks the big one by nothing.
 *
 * Three simplifications, each with its three facts, under the operator's standing word (09.12.2026).
 *
 * The superkick's phase, by the yes of 10.12.2026. What it leaves out: the phase phi_1 of the superkick against
 * the line the holes fall along, which the paper fits family by family (58 to 342 degrees, its Table IV) and
 * takes as random, here 0; and what spins in the plane do to the kick in the plane, which is read for the spins'
 * parts along the orbit alone. Where it stops holding: from q = 4 on, wholly from 6, every merger with spin in
 * the orbit's plane, whose kick along the axis can be any share of its largest either way (its size over all
 * phases is the fit's); the kick there is at most a third of two equal holes', falling as the square of the
 * symmetric mass ratio. What nature's would cost: runs of numerical relativity no surrogate yet holds past q = 6
 * with spins in the plane.
 *
 * Past the wave's reach, taken 11.12.2026: past q = WAVE_REACH the kick in the plane is the wave's there, falling
 * as the masses' part of the fit does (massesKick). What it leaves out: how the kick's way and the spins' part of
 * it change past q = 8. Where it stops holding: q over 8, where the kick in the plane is 127 km/s at most and
 * falls as the square of the symmetric mass ratio; at q = 10 it stands 0.5 km/s from the wave's model
 * extrapolating without spin and 7.7 at most with spins to 0.8, and without spin the kick's way stands within 0.2
 * degrees from q = 7 to 10 (scripts/remnant/kick_way.py, `check`). What nature's would cost: for holes without
 * spin BHPTNRSur1dq1e4's wave (q to 10 000), a download of 915 MB and a second grid; with both spins no model
 * holds a wave past q = 8.
 *
 * Without the table, taken 11.12.2026: a merger before the table has come is kicked by the fit, its first part at
 * one angle for every pair. What it leaves out: the wave's kick in the plane and the surrogate's whole. Where it
 * stops holding: every such merger; past q = 4, where the wave is read, the fit's kick in the plane is within a
 * twentieth and 11 degrees of it without spin and with the heavier spinning against the orbit, and with the
 * heavier spinning along it 2 to 7 times the wave's (100 km/s against 13 at spins of 0.8, q = 4) up to 47
 * degrees off. What nature's would cost: the table, 671 KB, in the page's first script, which carries the scene
 * and Settings only, or a merger that waits for it.
 */
export function kickPair (
  pair: Pair, size: number, mainX: number, mainY: number, mainZ: number, secondX: number, secondY: number, secondZ: number,
  axisX: number, axisY: number, axisZ: number, lineX: number, lineY: number, lineZ: number, remnant: Remnant | null = null
) {
  // The fit's q is the lighter's mass over the heavier's, its hole 2 the heavier
  const mainHeavier = size <= 1
  const q = mainHeavier ? size : 1 / size
  const heavyX = mainHeavier ? mainX : secondX
  const heavyY = mainHeavier ? mainY : secondY
  const heavyZ = mainHeavier ? mainZ : secondZ
  const lightX = mainHeavier ? secondX : mainX
  const lightY = mainHeavier ? secondY : mainY
  const lightZ = mainHeavier ? secondZ : mainZ
  const eta = q / ((1 + q) * (1 + q))
  const heavyAlong = heavyX * axisX + heavyY * axisY + heavyZ * axisZ
  const lightAlong = lightX * axisX + lightY * axisY + lightZ * axisZ
  // S~ along the axis, and the in-plane part of alpha2 - q alpha1 along the line: |alpha2perp - q alpha1perp|
  // cos(phi_Delta)
  const spun = 2 * (heavyAlong + q * q * lightAlong) / ((1 + q) * (1 + q))
  const differX = heavyX - q * lightX
  const differY = heavyY - q * lightY
  const differZ = heavyZ - q * lightZ
  const differAlong = differX * axisX + differY * axisY + differZ * axisZ
  const differOnLine = (differX - differAlong * axisX) * lineX + (differY - differAlong * axisY) * lineY + (differZ - differAlong * axisZ) * lineZ
  const superkick = 16 * eta * eta / (1 + q) * (KICK_V11 + spun * (KICK_VA + spun * (KICK_VB + spun * KICK_VC))) * differOnLine
  // e2 = axis x e1
  const acrossX = axisY * lineZ - axisZ * lineY
  const acrossY = axisZ * lineX - axisX * lineZ
  const acrossZ = axisX * lineY - axisY * lineX
  // The kick in the orbit's plane, along the line and across it: the wave's with the table, which past its last
  // node falls as the masses' part does; the fit's two parts without it, the first KICK_WAY from the line
  const masses = massesKick(q)
  let first = 0
  let second = 0
  if (remnant) {
    waveKick(remnant, 1 / q, heavyAlong, lightAlong, waved)
    const past = q * WAVE_REACH < 1 ? masses / massesKick(1 / WAVE_REACH) : 1
    first = past * waved[0]
    second = past * waved[1]
  } else {
    const inPlane = KICK_H * eta * eta / (1 + q) * (heavyAlong - q * lightAlong)
    const one = (masses + inPlane * Math.cos(KICK_XI)) / LIGHT_KM_S
    const other = inPlane * Math.sin(KICK_XI) / LIGHT_KM_S
    first = one * Math.cos(KICK_WAY) - other * Math.sin(KICK_WAY)
    second = one * Math.sin(KICK_WAY) + other * Math.cos(KICK_WAY)
  }
  const along = superkick / LIGHT_KM_S
  let kickX = first * lineX + second * acrossX + along * axisX
  let kickY = first * lineY + second * acrossY + along * axisY
  let kickZ = first * lineZ + second * acrossZ + along * axisZ
  // The surrogate's share: its q is the heavier's mass over the lighter's, without bound as the lighter goes to
  // nothing, where its share is long none
  const share = remnant && q > 0 ? remnantShare(1 / q) : 0
  pair.massOff = 0
  pair.spinOffX = 0
  pair.spinOffY = 0
  pair.spinOffZ = 0
  if (remnant && share > 0) {
    // The spins in the frame the two meet in: its x the line, its y the axis across it, its z the axis. The
    // surrogate carries them back over the last 100 M and brings its spin and its kick back along these axes
    // (leftAsMet)
    const heavyOn = heavyX * lineX + heavyY * lineY + heavyZ * lineZ
    const heavyAcross = heavyX * acrossX + heavyY * acrossY + heavyZ * acrossZ
    const lightOn = lightX * lineX + lightY * lineY + lightZ * lineZ
    const lightAcross = lightX * acrossX + lightY * acrossY + lightZ * acrossZ
    leftAsMet(remnant, 1 / q, heavyOn, heavyAcross, heavyAlong, lightOn, lightAcross, lightAlong, left, 0)
    // Near equal masses the pair is read by both its names, either hole the heavier (mirrorShare). With the
    // lighter named the heavier the line runs the other way, so that frame is this one turned half round about
    // the axis, and its spin's and its kick's parts in the plane come back with their signs turned
    const mirrored = mirrorShare(1 / q)
    if (mirrored > 0) {
      leftAsMet(remnant, q, -lightOn, -lightAcross, lightAlong, -heavyOn, -heavyAcross, heavyAlong, leftOther, 0)
      left[REMNANT_MASS] += mirrored * (leftOther[REMNANT_MASS] - left[REMNANT_MASS])
      for (let vector = REMNANT_SPIN; vector < REMNANT_FITS; vector += 3) {
        left[vector] += mirrored * (-leftOther[vector] - left[vector])
        left[vector + 1] += mirrored * (-leftOther[vector + 1] - left[vector + 1])
        left[vector + 2] += mirrored * (leftOther[vector + 2] - left[vector + 2])
      }
    }
    let onLine = left[REMNANT_KICK]
    let onAcross = left[REMNANT_KICK + 1]
    let onAxis = left[REMNANT_KICK + 2]
    // Past the q it is trained to the surrogate extrapolates, and the wave's model holds the kick of the pair with
    // the same spins along the orbit: there the surrogate stands for what the spins in the plane add alone, its
    // kick for the pair less its kick for that aligned pair, laid on the wave's, with what it stood off the
    // wave's by at REMNANT_TRAINED, so the kick passes that q without a step
    if (q * REMNANT_TRAINED < 1) {
      leftAsMet(remnant, 1 / q, 0, 0, heavyAlong, 0, 0, lightAlong, aligned, 0)
      leftAsMet(remnant, REMNANT_TRAINED, 0, 0, heavyAlong, 0, 0, lightAlong, alignedTrained, 0)
      waveKick(remnant, REMNANT_TRAINED, heavyAlong, lightAlong, wavedTrained)
      onLine += first - aligned[REMNANT_KICK] + alignedTrained[REMNANT_KICK] - wavedTrained[0]
      onAcross += second - aligned[REMNANT_KICK + 1] + alignedTrained[REMNANT_KICK + 1] - wavedTrained[1]
      onAxis += alignedTrained[REMNANT_KICK + 2] - aligned[REMNANT_KICK + 2]
    }
    kickX += share * (onLine * lineX + onAcross * acrossX + onAxis * axisX - kickX)
    kickY += share * (onLine * lineY + onAcross * acrossY + onAxis * axisY - kickY)
    kickZ += share * (onLine * lineZ + onAcross * acrossZ + onAxis * axisZ - kickZ)
    // Its mass and its spin against the closed forms', which the scene reads every frame and adds these to
    // (leaveMass; mergeSpins, whose orbit's part at Merger Spin 1 this stands against)
    pair.massOff = share * (left[REMNANT_MASS] - finalMass(mainHeavier ? 1 / size : size, heavyAlong, lightAlong))
    hofmannSpin(size, 1, mainX, mainY, mainZ, secondX, secondY, secondZ, axisX, axisY, axisZ, closed)
    const spunOn = left[REMNANT_SPIN]
    const spunAcross = left[REMNANT_SPIN + 1]
    const spunAxis = left[REMNANT_SPIN + 2]
    pair.spinOffX = share * (spunOn * lineX + spunAcross * acrossX + spunAxis * axisX - closed[0] * closed[1])
    pair.spinOffY = share * (spunOn * lineY + spunAcross * acrossY + spunAxis * axisY - closed[0] * closed[2])
    pair.spinOffZ = share * (spunOn * lineZ + spunAcross * acrossZ + spunAxis * axisZ - closed[0] * closed[3])
  }
  pair.kickX = kickX
  pair.kickY = kickY
  pair.kickZ = kickZ
}

// A test body's last stable circular orbit round a hole of spin a (a / M, negative against the orbit), in M
// (Bardeen, Press and Teukolsky 1972), and its energy and angular momentum there, per unit of its mass
function iscoRadius (a: number) {
  const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a))
  const z2 = Math.sqrt(3 * a * a + z1 * z1)
  return 3 + z2 - Math.sign(a) * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2))
}

// The cosine of a spin's effective angle to the orbit, from the cosine of its angle
function slanted (cos: number) {
  const angle = Math.acos(Math.min(Math.max(cos, -1), 1))
  return Math.cos(angle + SPIN_SLANT * Math.sin(angle))
}

/**
 * The spin of the hole a pair leaves by the closed form (Hofmann, Barausse and Rezzolla 2016), into `out`: its
 * size (a/M), then the unit axis it points along in the scene's x, y and z. From the holes' own spins (a/M,
 * `main` and `second`, along the scene's x, y and z) and the way the orbit's angular momentum points
 * (`normal`, a unit vector), for a second hole of `size` times the main one's mass. The hole keeps both
 * spins, each by the square of its share of the mass, and the orbit leaves |l| times the symmetric mass ratio
 * along its own axis, `orbitShare` (Merger Spin) times what nature leaves. Its size is theirs with the spins
 * read at their effective angles, held to Thorne's 0.998; it points the way the two add up.
 */
export function hofmannSpin (
  size: number, orbitShare: number, mainX: number, mainY: number, mainZ: number,
  secondX: number, secondY: number, secondZ: number, normalX: number, normalY: number, normalZ: number, out: Float64Array
) {
  const mass = 1 + size
  const weight = 1 / (mass * mass)
  const nu = size * weight
  const main = Math.hypot(mainX, mainY, mainZ)
  const second = Math.hypot(secondX, secondY, secondZ)
  // Each spin along the orbit's axis at its effective angle; a hole without spin has none to read
  const mainAlong = main > 0 ? main * slanted((mainX * normalX + mainY * normalY + mainZ * normalZ) / main) : 0
  const secondAlong = second > 0 ? second * slanted((secondX * normalX + secondY * normalY + secondZ * normalZ) / second) : 0
  const total = (mainAlong + secondAlong * size * size) * weight
  const effective = Math.min(Math.max(total + SPIN_XI * nu * (mainAlong + secondAlong), -1), 1)
  const radius = iscoRadius(effective)
  const energy = Math.sqrt(1 - 2 / (3 * radius))
  const momentum = 2 / (3 * Math.sqrt(3)) * (1 + 2 * Math.sqrt(3 * radius - 2))
  const left = Math.abs(
    momentum - 2 * total * (energy - 1) +
    nu * (SPIN_K00 + effective * (SPIN_K01 + effective * SPIN_K02)) +
    nu * nu * (SPIN_K10 + effective * (SPIN_K11 + effective * SPIN_K12))
  )
  const orbit = orbitShare * nu * left
  // The holes' spins as they add, each by the square of its share of the mass, and the orbit's along its axis
  const keptX = (mainX + secondX * size * size) * weight
  const keptY = (mainY + secondY * size * size) * weight
  const keptZ = (mainZ + secondZ * size * size) * weight
  const kept = keptX * keptX + keptY * keptY + keptZ * keptZ
  out[0] = Math.min(Math.sqrt(Math.max(kept + 2 * orbit * total + orbit * orbit, 0)), THORNE_SPIN)
  const x = keptX + orbit * normalX
  const y = keptY + orbit * normalY
  const z = keptZ + orbit * normalZ
  const length = Math.hypot(x, y, z)
  out[1] = length > 0 ? x / length : normalX
  out[2] = length > 0 ? y / length : normalY
  out[3] = length > 0 ? z / length : normalZ
}

/**
 * The spin of the hole a pair leaves, into `pair.spin` and its axis: the closed form's (hofmannSpin, its
 * numbers this one's), and from the frame the two are one, where numerical relativity holds it, what
 * NRSur7dq4Remnant's spin adds to that (`pair.spinOff`, kickPair), a vector that stands against the orbit's
 * part at Merger Spin 1 and so is multiplied by `orbitShare` with it: at 1 the hole's spin is the surrogate's,
 * at 0 the holes' own two as they add. Held to Thorne's 0.998. Sets with it the tone of the mode that carries
 * the most of its ringing: m = 2 about its spin where it spins the way the pair turned, -2 where it spins
 * against it. It rings in every mode of l = 2 to 5 about its spin (merger_ring.ts), the more in the others the
 * more its spin leans from the pair's axis.
 */
export function mergeSpins (
  pair: Pair, size: number, orbitShare: number, mainX: number, mainY: number, mainZ: number,
  secondX: number, secondY: number, secondZ: number, normalX: number, normalY: number, normalZ: number
) {
  hofmannSpin(size, orbitShare, mainX, mainY, mainZ, secondX, secondY, secondZ, normalX, normalY, normalZ, closed)
  let spin = closed[0]
  let x = closed[1]
  let y = closed[2]
  let z = closed[3]
  if (pair.spinOffX !== 0 || pair.spinOffY !== 0 || pair.spinOffZ !== 0) {
    x = spin * x + orbitShare * pair.spinOffX
    y = spin * y + orbitShare * pair.spinOffY
    z = spin * z + orbitShare * pair.spinOffZ
    const length = Math.hypot(x, y, z)
    spin = Math.min(length, THORNE_SPIN)
    x = length > 0 ? x / length : normalX
    y = length > 0 ? y / length : normalY
    z = length > 0 ? z / length : normalZ
  }
  pair.spin = spin
  pair.spinX = x
  pair.spinY = y
  pair.spinZ = z
  kerrTone(spin, 2, x * normalX + y * normalY + z * normalZ < 0 ? -2 : 2, tone)
  pair.ringPitch = tone.pitch / STILL.pitch
  pair.ringLength = STILL.fade / tone.fade
}

// Precession to the second post-Newtonian order (Kidder 1995, PRD 52 821, eq. 2.4), averaged over an orbit with
// the quadrupole a black hole's own spin raises (Racine 2008, PRD 78 044021): each hole's spin S_i turns at its own
// rate, dS_i / dt = Omega_i x S_i, Omega_1 = ((2 + 1.5 m2 / m1) L + 0.5 S2 - 1.5 (S2 . m) m - 1.5 (m2 / m1) (S1 . m) m)
// / r^3, the second's with the holes swapped, in units of the main hole's mass: the spins turn each other by the
// middle two terms and each turns about the orbit's axis by its own quadrupole in the last. The orbit's angular
// momentum L takes what they give, dL / dt = -dS1 / dt - dS2 / dt, so J = L + S1 + S2 keeps its way but for the
// waves, which take L down along itself; |S1|, |S2| and |L| keep but for the waves, and the effective spin (S1 / m1
// + S2 / m2) . m keeps (Racine's law; without the quadrupole's terms it drifts 2e-3 in 2e5 M of Size 0.5 at r = 12 M).
// S1 is the main hole's chi, S2 the second's (m2 / m1)^2 of its chi, L = lean sqrt(h) along the plane's normal m,
// lean signed the way the pair turns, r^3 = 8 h^3, h = max(a, F) the gap in r_s held at the Orbit Floor, a(t) by
// the closing's law (closingSpan); a second of the pair's time is 2 Orbit Speed r_s / c of the main hole's M / c, so the rates
// in radians a second are P / h^3 times the bracket, P = 2 speed perSecond Precession / 8 (PRECESSION.rate).
//
// What turns is three unit quaternions (CARRIED), each from where the knobs or the clock lay its vector: the plane's,
// the main hole's spin's and the second's. The plane is carried with no turn of its own about its normal (the frame
// of least rotation, Boyle, Owen and Pfeiffer 2011): it turns at m x dm / dt, so the pair's phase is Kepler's in the
// plane so carried. No closed form holds once the spins turn at two rates: the three are stepped by Runge and
// Kutta's fourth order, above the floor in the root of the gap s = sqrt(a), where dt = -(8 s^7 / C + 2 s / w) ds and
// the rates are smooth however fast the gap closes, below it in time; in pieces each turning PRECESSION_PIECE radians at most
// by the bound PRECESSION_BOUND lays, their error that turn's fifth power
//
// A piece above the floor or below it turns a vector PRECESSION_PIECE radians at most: over a minute of Size 0.5
// from Distance 8 at Inspiral 300, both holes spinning, the scene's frames left the plane and the spins within
// 1e-6 of Runge and Kutta's in a million steps (scripts/laws/world.mjs)
const PRECESSION_PIECE = 0.02
// And no more than PRECESSION_LOG of the log of the root of the gap weighed by the share of the closing's time its top
// speed takes (toppedLog): where the top paces the gap the turn's rate by the root takes a term in s^-5, which
// Runge and Kutta follow only over pieces short beside the root: one step against 10 000 over the second of Size 0.5
// from Distance 3 at Inspiral 30, through its merger, stood 4.7e-9 off with no such bound and at 0.01 (the law holds
// it to 1e-9), 8.1e-11 at 0.002, where it stood at 4.9e-11 before E42 (12.12.2026). The bound adds no more pieces
// than the log of the root's range over 0.002: 300 at most over the closest pair's last 5.7 r_s
const PRECESSION_LOG = 0.002

/**
 * The log of the root of the gap `s` weighed by the share of the closing's time its top speed `top` takes, (2 s / w)
 * / (8 s^7 / C + 2 s / w): ln s - ln(1 + 4 w s^6 / C) / 6, which climbs with s and stands still where the share is
 * none.
 */
export function toppedLog (closing: number, top: number, s: number) {
  const s3 = s * s * s
  return Math.log(s) - Math.log1p(4 * top / closing * s3 * s3) / 6
}

// The law precession is carried by: P, the rate's scale (0 while nothing turns); L's lean; the second's mass over
// the main one's; C, the rate the gap's fourth power falls at by Peters' law (0 without Inspiral); when the two
// merge, t_c, from the law's moment 0 (Infinity: never); the gap while C is 0; the Orbit Floor F; the vectors the
// turns carry, as they stand where the turns are none: the plane's normal m, S1 and S2; and the closing's top
// speed w and the gap the two merge at (closingTop, horizonGap). A pair's clock holds it in its first numbers
// (PAIR_CLOCK in pair_clock.ts), precessPair lays its own
export const PRECESSION = {
  rate: 0, lean: 1, ratio: 2, closing: 3, merger: 4, gap: 5, floor: 6, normal: 7, first: 10, second: 13, top: 16, meet: 17, length: 18
} as const

// The slots of a carried turn: three unit quaternions w, x, y, z of the scene's x, y and z, the plane's, the main
// hole's spin's and the second's
export const CARRIED = { plane: 0, first: 4, second: 8, length: 12 } as const

/** Sets a carried turn to none: the plane where its tilt sets it, the spins where the knobs do. */
export function carryNone (turn: Float64Array, at = 0) {
  for (let k = 0; k < CARRIED.length; k++) turn[at + k] = k % 4 === 0 ? 1 : 0
}

/**
 * The direction `x`, `y`, `z` carried by the quaternion at `at` of `turn` (one of CARRIED's three), into `out` at
 * `offset`.
 */
export function carry (turn: ArrayLike<number>, at: number, x: number, y: number, z: number, out: Float64Array | number[], offset: number) {
  const w = turn[at]
  const qx = turn[at + 1]
  const qy = turn[at + 2]
  const qz = turn[at + 3]
  // v + 2 q x (q x v + w v)
  const cx = qy * z - qz * y + w * x
  const cy = qz * x - qx * z + w * y
  const cz = qx * y - qy * x + w * z
  out[offset] = x + 2 * (qy * cz - qz * cy)
  out[offset + 1] = y + 2 * (qz * cx - qx * cz)
  out[offset + 2] = z + 2 * (qx * cy - qy * cx)
}

const alongScratch = new Float64Array(6)

/**
 * A hole's spin (a / M) along the orbit's angular momentum as precession has carried both by `turn` (CARRIED): the
 * spin `x`, `y`, `z` as the knobs lay it by its quaternion at `at`, the plane's normal as Orbit Tilt lays it by the
 * plane's, and `sense` the way the pair turns, 1 or -1. Allocates nothing.
 */
export function spinAlong (turn: ArrayLike<number>, at: number, sense: number, normalX: number, normalY: number, normalZ: number, x: number, y: number, z: number) {
  carry(turn, CARRIED.plane, normalX, normalY, normalZ, alongScratch, 0)
  carry(turn, at, x, y, z, alongScratch, 3)
  return sense * (alongScratch[0] * alongScratch[3] + alongScratch[1] * alongScratch[4] + alongScratch[2] * alongScratch[5])
}

// The vectors a turn carries and how fast each turns, scratch: m, S1, S2, then Omega_1, Omega_2 and the plane's turn
const held = new Float64Array(18)
const HM = 0
const H1 = 3
const H2 = 6
const W1 = 9
const W2 = 12
const WP = 15

/**
 * The vectors a law (`law` from `lawAt`, PRECESSION) carries by the turn at `at` of `turn`, at the gap `h`: m, S1 and
 * S2, and how fast each turns, Omega_1, Omega_2 and the plane's m x dm / dt, radians a unit of the law's time, into
 * `out` (18: the three vectors, then the three turns).
 */
export function precessionAt (law: ArrayLike<number>, lawAt: number, turn: ArrayLike<number>, at: number, h: number, out: Float64Array) {
  const P = PRECESSION
  carry(turn, at + CARRIED.plane, law[lawAt + P.normal], law[lawAt + P.normal + 1], law[lawAt + P.normal + 2], out, HM)
  carry(turn, at + CARRIED.first, law[lawAt + P.first], law[lawAt + P.first + 1], law[lawAt + P.first + 2], out, H1)
  carry(turn, at + CARRIED.second, law[lawAt + P.second], law[lawAt + P.second + 1], law[lawAt + P.second + 2], out, H2)
  const q = law[lawAt + P.ratio]
  const g = law[lawAt + P.rate] / (h * h * h)
  const L = law[lawAt + P.lean] * Math.sqrt(h)
  const c1 = (2 + 1.5 * q) * L
  const c2 = (2 + 1.5 / q) * L
  const along1 = out[HM] * out[H1] + out[HM + 1] * out[H1 + 1] + out[HM + 2] * out[H1 + 2]
  const along2 = out[HM] * out[H2] + out[HM + 1] * out[H2 + 1] + out[HM + 2] * out[H2 + 2]
  const k1 = c1 - 1.5 * along2 - 1.5 * q * along1
  const k2 = c2 - 1.5 * along1 - 1.5 / q * along2
  for (let c = 0; c < 3; c++) {
    out[W1 + c] = g * (k1 * out[HM + c] + 0.5 * out[H2 + c])
    out[W2 + c] = g * (k2 * out[HM + c] + 0.5 * out[H1 + c])
  }
  // dm / dt = -(Omega_1 x S1 + Omega_2 x S2) / L, and the plane's turn m x dm / dt
  const dx = -(out[W1 + 1] * out[H1 + 2] - out[W1 + 2] * out[H1 + 1] + out[W2 + 1] * out[H2 + 2] - out[W2 + 2] * out[H2 + 1]) / L
  const dy = -(out[W1 + 2] * out[H1] - out[W1] * out[H1 + 2] + out[W2 + 2] * out[H2] - out[W2] * out[H2 + 2]) / L
  const dz = -(out[W1] * out[H1 + 1] - out[W1 + 1] * out[H1] + out[W2] * out[H2 + 1] - out[W2 + 1] * out[H2]) / L
  out[WP] = out[HM + 1] * dz - out[HM + 2] * dy
  out[WP + 1] = out[HM + 2] * dx - out[HM] * dz
  out[WP + 2] = out[HM] * dy - out[HM + 1] * dx
  return out
}

// The rate of each quaternion, 0.5 w q for a turn w in the scene's frame, times `scale`, into `out` from `to`
function quaternionRate (turn: ArrayLike<number>, at: number, x: number, y: number, z: number, scale: number, out: Float64Array, to: number) {
  const w = turn[at]
  const qx = turn[at + 1]
  const qy = turn[at + 2]
  const qz = turn[at + 3]
  const s = 0.5 * scale
  out[to] = s * (-x * qx - y * qy - z * qz)
  out[to + 1] = s * (x * w + y * qz - z * qy)
  out[to + 2] = s * (y * w + z * qx - x * qz)
  out[to + 3] = s * (z * w + x * qy - y * qx)
}

// The rates of a carried turn at the gap `h`, times `scale` (the law's time a unit of the variable it is stepped in)
function turnRates (law: ArrayLike<number>, lawAt: number, turn: ArrayLike<number>, at: number, h: number, scale: number, out: Float64Array) {
  precessionAt(law, lawAt, turn, at, h, held)
  quaternionRate(turn, at + CARRIED.plane, held[WP], held[WP + 1], held[WP + 2], scale, out, CARRIED.plane)
  quaternionRate(turn, at + CARRIED.first, held[W1], held[W1 + 1], held[W1 + 2], scale, out, CARRIED.first)
  quaternionRate(turn, at + CARRIED.second, held[W2], held[W2 + 1], held[W2 + 2], scale, out, CARRIED.second)
}

/**
 * How fast a law's vectors may turn at most, P / h^3 (A sqrt(h) + B + D / sqrt(h)): A, B and D into `out`. Each of
 * Omega_1, Omega_2 and m x dm / dt is under it: what the pieces and the clock's checkpoints are counted by.
 */
export function precessionBound (law: ArrayLike<number>, lawAt: number, out: Float64Array) {
  const P = PRECESSION
  const q = law[lawAt + P.ratio]
  const lean = Math.abs(law[lawAt + P.lean])
  const one = Math.hypot(law[lawAt + P.first], law[lawAt + P.first + 1], law[lawAt + P.first + 2])
  const two = Math.hypot(law[lawAt + P.second], law[lawAt + P.second + 1], law[lawAt + P.second + 2])
  const c1 = 2 + 1.5 * q
  const c2 = 2 + 1.5 / q
  const spin1 = 2 * two + 1.5 * q * one
  const spin2 = 2 * one + 1.5 / q * two
  out[0] = Math.max(c1, c2) * lean
  out[1] = Math.max(spin1, spin2) + c1 * one + c2 * two
  out[2] = lean > 0 ? (spin1 * one + spin2 * two) / lean : 0
  return out
}
const bound = new Float64Array(3)

/**
 * The bound on the turn above the floor to the root of the gap `s` (precessionBound's rate over dt = -(8 s^7 / C + 2 s
 * / w) ds), |P| (8 / C (A s^3 / 3 + B s^2 / 2 + D s) - 2 / w (A / (3 s^3) + B / (4 s^4) + D / (5 s^5))), which climbs
 * with s: what PRECESSION_PIECE counts pieces by above the floor, and what the pair's clock lays its checkpoints along
 * there. `bounds` is precessionBound's.
 */
export function precessionReach (law: ArrayLike<number>, lawAt: number, bounds: ArrayLike<number>, s: number) {
  const s2 = s * s
  const near = 2 / law[lawAt + PRECESSION.top] * (bounds[0] / 3 + (bounds[1] / 4 + bounds[2] / (5 * s)) / s) / (s2 * s)
  return Math.abs(law[lawAt + PRECESSION.rate]) * (8 / law[lawAt + PRECESSION.closing] * (bounds[0] * s2 * s / 3 + bounds[1] * s2 / 2 + bounds[2] * s) - near)
}

/** precessionReach's rate by the root of the gap `s`: the bound on the turn's rate times |dt / ds|. */
export function precessionSlope (law: ArrayLike<number>, lawAt: number, bounds: ArrayLike<number>, s: number) {
  return precessionPace(law, lawAt, bounds, s * s) * (8 * s * s * s * s * s * s * s / law[lawAt + PRECESSION.closing] + 2 * s / law[lawAt + PRECESSION.top])
}

/** The bound on how fast the vectors turn at the gap `h`, radians a unit of the law's time. */
export function precessionPace (law: ArrayLike<number>, lawAt: number, bounds: ArrayLike<number>, h: number) {
  const root = Math.sqrt(h)
  return Math.abs(law[lawAt + PRECESSION.rate]) / (h * h * h) * (bounds[0] * root + bounds[1] + bounds[2] / root)
}

// Runge and Kutta's stages, and the state between them
const k1 = new Float64Array(CARRIED.length)
const k2 = new Float64Array(CARRIED.length)
const k3 = new Float64Array(CARRIED.length)
const k4 = new Float64Array(CARRIED.length)
const mid = new Float64Array(CARRIED.length)

// Each quaternion of a carried turn made a unit again
function normalize (turn: Float64Array, at: number) {
  for (let q = 0; q < CARRIED.length; q += 4) {
    const n = Math.hypot(turn[at + q], turn[at + q + 1], turn[at + q + 2], turn[at + q + 3])
    for (let c = 0; c < 4; c++) turn[at + q + c] /= n
  }
}

// The gap and the law's time a unit of the variable a piece is stepped in: above the floor the root of the gap `x`
// (h = x^2, dt / dx = -(8 x^7 / C + 2 x / w)), below it the moment (h `still`)
function gapOf (above: boolean, x: number, still: number) {
  return above ? x * x : still
}
function paceOf (above: boolean, x: number, closing: number, top: number) {
  if (!above) return 1
  const x2 = x * x
  return -(8 * x2 * x2 * x2 * x / closing + 2 * x / top)
}

/**
 * Steps the carried turn at `at` of `turn` by a law (`law` from `lawAt`) in `pieces` pieces of Runge and Kutta's
 * fourth order, from `x0` to `x1`: the root of the gap above the floor (`above`), else the moment at the gap `still`.
 */
export function precessionSteps (
  turn: Float64Array, at: number, law: ArrayLike<number>, lawAt: number, above: boolean, still: number, x0: number, x1: number, pieces: number
) {
  const closing = law[lawAt + PRECESSION.closing]
  const top = law[lawAt + PRECESSION.top]
  const width = (x1 - x0) / pieces
  const n = CARRIED.length
  for (let piece = 0; piece < pieces; piece++) {
    const x = x0 + piece * width
    const half = x + width / 2
    const end = piece === pieces - 1 ? x1 : x + width
    turnRates(law, lawAt, turn, at, gapOf(above, x, still), paceOf(above, x, closing, top), k1)
    for (let c = 0; c < n; c++) mid[c] = turn[at + c] + width / 2 * k1[c]
    turnRates(law, lawAt, mid, 0, gapOf(above, half, still), paceOf(above, half, closing, top), k2)
    for (let c = 0; c < n; c++) mid[c] = turn[at + c] + width / 2 * k2[c]
    turnRates(law, lawAt, mid, 0, gapOf(above, half, still), paceOf(above, half, closing, top), k3)
    for (let c = 0; c < n; c++) mid[c] = turn[at + c] + width * k3[c]
    turnRates(law, lawAt, mid, 0, gapOf(above, end, still), paceOf(above, end, closing, top), k4)
    for (let c = 0; c < n; c++) turn[at + c] += width / 6 * (k1[c] + 2 * k2[c] + 2 * k3[c] + k4[c])
    normalize(turn, at)
  }
}

/**
 * Carries the turn at `at` of `turn` (CARRIED) on by precession over the moments `from` to `to` of a law (`law` from
 * `lawAt`, PRECESSION), either way: above the floor in the root of the gap, below it in time, nothing past the
 * merger. In `pieces` pieces each side of the floor where they are given (the same pieces over a span lay its turn
 * smoothly at any moment of it), else as many as PRECESSION_PIECE asks.
 */
export function precessionTurn (turn: Float64Array, at: number, law: ArrayLike<number>, lawAt: number, from: number, to: number, pieces = 0) {
  const P = PRECESSION
  const merger = law[lawAt + P.merger]
  from = Math.min(from, merger)
  to = Math.min(to, merger)
  if (law[lawAt + P.rate] === 0 || to === from) return
  precessionBound(law, lawAt, bound)
  const rate = law[lawAt + P.closing]
  const floor = law[lawAt + P.floor]
  const top = law[lawAt + P.top]
  const meet = law[lawAt + P.meet]
  const floorAt = closingFloor(rate, top, meet, floor, merger)
  const still = rate > 0 ? floor : Math.max(law[lawAt + P.gap], floor)
  const root = (t: number) => Math.sqrt(gapBefore(meet, rate, top, merger - t))
  // Above the floor and below it, in the order the moments pass through them
  const forward = to > from
  for (let side = 0; side < 2; side++) {
    const above = forward ? side === 0 : side === 1
    const a = above ? Math.min(from, floorAt) : Math.max(from, floorAt)
    const b = above ? Math.min(to, floorAt) : Math.max(to, floorAt)
    if (a === b) continue
    if (above) {
      const s0 = root(a)
      const s1 = root(b)
      const n = pieces > 0 ? pieces : Math.max(1, Math.ceil(Math.max(
        Math.abs(precessionReach(law, lawAt, bound, s1) - precessionReach(law, lawAt, bound, s0)) / PRECESSION_PIECE,
        Math.abs(toppedLog(rate, top, s1) - toppedLog(rate, top, s0)) / PRECESSION_LOG
      )))
      precessionSteps(turn, at, law, lawAt, true, still, s0, s1, n)
    } else {
      const n = pieces > 0 ? pieces : Math.max(1, Math.ceil(precessionPace(law, lawAt, bound, still) * Math.abs(b - a) / PRECESSION_PIECE))
      precessionSteps(turn, at, law, lawAt, false, still, a, b, n)
    }
  }
}

// precessPair's law
const stepLaw = new Float64Array(PRECESSION.length)

/**
 * Carries the pair's plane and the holes' spins on by precession over a step (precessionTurn's law), from the plane
 * and spins as the knobs lay them, at the Orbit Floor stepPair held the step at: `normal` the way the plane faces as Orbit Tilt sets it, `main` and `second` the
 * holes' spins (a/M) along the scene's x, y and z, the other numbers stepPair's, `share` the Precession knob, times
 * nature's rate. The gap goes as stepPair closed it over the step (`stepFrom` and `closing`), so the turn after a
 * second is the same at any frame rate. Once the two are one (the gap's fourth power spent) there is no orbit left to
 * turn, and what turned stands where the merger left it.
 */
export function precessPair (
  pair: Pair, size: number, speed: number, perSecond: number, dt: number, share: number,
  normalX: number, normalY: number, normalZ: number, mainX: number, mainY: number, mainZ: number,
  secondX: number, secondY: number, secondZ: number
) {
  // A pair one at the step's start has no orbit to turn; one that becomes one within it turns until then
  if (pair.companion <= 0 || perSecond <= 0 || !(pair.stepFrom > 0)) return
  // In the main hole's G M / c^2 the orbit is twice the gap in its r_s, and L = m1 m2 / M sqrt(M r) the way the
  // pair turns: lean sqrt(a), a in r_s. Radians per second: stepPair's rate of the pair's time takes a
  // Schwarzschild radius over c, twice that unit, and r^3 = 8 a^3
  const P = PRECESSION
  const from = pair.stepFrom
  const closing = pair.closing
  const secondShare = size * size
  stepLaw[P.rate] = 2 * speed * perSecond * share / 8
  stepLaw[P.lean] = (pair.omega < 0 ? -1 : 1) * size * Math.sqrt(2 / (1 + size))
  stepLaw[P.ratio] = size
  stepLaw[P.closing] = closing
  stepLaw[P.merger] = closing > 0 ? (from > pair.meet ? closingSpan(from, pair.meet, closing, pair.top) : 0) : Infinity
  stepLaw[P.top] = pair.top
  stepLaw[P.meet] = pair.meet
  stepLaw[P.gap] = from
  stepLaw[P.floor] = pair.floor
  stepLaw[P.normal] = normalX
  stepLaw[P.normal + 1] = normalY
  stepLaw[P.normal + 2] = normalZ
  stepLaw[P.first] = mainX
  stepLaw[P.first + 1] = mainY
  stepLaw[P.first + 2] = mainZ
  stepLaw[P.second] = secondX * secondShare
  stepLaw[P.second + 1] = secondY * secondShare
  stepLaw[P.second + 2] = secondZ * secondShare
  precessionTurn(pair.carried, 0, stepLaw, 0, 0, dt)
}

// The law the hole a merger leaves is read by, its kick, its mass and its spin (kickLaw in createScene): none
// while the two are apart, the closed forms alone, or the surrogate where numerical relativity holds one
export const KICK_NONE = 0
export const KICK_FIT = 1
export const KICK_SURROGATE = 2

// The two holes as a frame steps them (stepTwoHoles), which advance (scene.ts) hands on by name
export interface TwoHoles {
  shadowShare: number
  pairTime: number
  ownTilt: number
  ownAxis: number
  secondAxis: number
  secondSpin: number
  pairRatio: number
  pairTurn: number
  chi1: number
  chi2: number
  mainSceneX: number
  mainSceneY: number
  mainSceneZ: number
  companionSceneX: number
  companionSceneY: number
  companionSceneZ: number
  shadowRadius: number
}

// The scene's parts the two holes are stepped in: its clock and the law their merger is read by, the pair, its
// plane, the holes' spins, and what the kick was last worked out from (kickFrom) and is asked of now
export interface HolesParts {
  own: { time: number, kickLaw: number }
  pair: Pair
  pairPlane: Float64Array
  spins: Float64Array
  kickAsked: Float64Array
  kickFrom: Float64Array
  held: { kickHeld: boolean }
}

/**
 * Lays the pair's time into `out`: Black Hole Size's share of the short side, and the time the pair keeps,
 * by the world's light. Allocates nothing.
 */
export function layPairTime (world: World, state: SimulationSettings, shortSide: number, out: TwoHoles) {
  // A second black hole turns with the main one around the place the black hole stands; the main one
  // grows as it takes the companion in. The pair's time is the main hole's r_s / c before it grew, by the
  // world's light, Orbit Speed times
  const shadowShare = state.blackHoleSize / 100
  const pairTime = holeTime(world, shadowShare * shortSide) / 2
  out.shadowShare = shadowShare
  out.pairTime = pairTime
  return out
}

/**
 * Steps the two holes a frame of `dt` seconds, their plane laid (pairPlane) and their time (layPairTime) in
 * `out`: their spins, the pair's step and precession, the kick, the spin and mass they leave and where they
 * stand, into `out`. Allocates nothing.
 */
export function stepTwoHoles (
  parts: HolesParts, remnant: Remnant | null, state: SimulationSettings, dt: number, shortSide: number, out: TwoHoles
) {
  const { own, kickAsked, kickFrom, held, pair, pairPlane, spins } = parts
  const { shadowShare, pairTime } = out
  // The holes' own spins along the scene's x, y and z (its y runs down, its z away from the camera), as
  // Spin Tilt and Spin Axis, and the second hole's own, set them straight on
  const ownTilt = state.spinTilt * DEGREE
  const ownAxis = state.spinAxis * DEGREE
  const secondTilt = state.companionSpinTilt * DEGREE
  const secondAxis = state.companionSpinAxis * DEGREE
  const secondSpin = state.companionSize > 0 && pairTime > 0 ? state.companionOwnSpin : 0
  spins[0] = -state.blackHoleSpin * Math.sin(ownTilt) * Math.sin(ownAxis)
  spins[1] = -state.blackHoleSpin * Math.sin(ownTilt) * Math.cos(ownAxis)
  spins[2] = -state.blackHoleSpin * Math.cos(ownTilt)
  spins[3] = -secondSpin * Math.sin(secondTilt) * Math.sin(secondAxis)
  spins[4] = -secondSpin * Math.sin(secondTilt) * Math.cos(secondAxis)
  spins[5] = -secondSpin * Math.cos(secondTilt)
  // The pair steps at its Orbit Floor, worked out from each spin along the orbit as precession has carried the
  // two to the step's start (orbitFloor), the way the pair turns the way Orbit Speed runs
  const floorSense = state.companionSpeed > 0 ? 1 : -1
  stepPair(
    pair, state.companionSize, state.companionDistance, state.companionSpeed, state.companionWaves, pairTime, dt, own.time,
    state.companionClosest, state.companionInspiral, state.companionPhase * DEGREE, state.merger, state.blackHoleSpin, state.companionOwnSpin,
    spinAlong(pair.carried, CARRIED.first, floorSense, pairPlane[6], pairPlane[7], pairPlane[8], spins[0], spins[1], spins[2]),
    spinAlong(pair.carried, CARRIED.second, floorSense, pairPlane[6], pairPlane[7], pairPlane[8], spins[3], spins[4], spins[5])
  )
  // Precession: each spin turns at its own rate about the orbit's angular momentum and the other spin, the orbit
  // takes what they give, and the waves take it down along itself (precessPair). The plane and each spin are
  // carried from where the knobs lay them by a turn of their own, the plane's with no turn about its normal, so
  // the pair's angle is counted along its own directions as they are carried
  if (pair.companion > 0 && state.companionPrecession > 0 && (state.blackHoleSpin > 0 || secondSpin > 0)) {
    precessPair(
      pair, state.companionSize, state.companionSpeed, pairTime, dt, state.companionPrecession,
      pairPlane[6], pairPlane[7], pairPlane[8], spins[0], spins[1], spins[2], spins[3], spins[4], spins[5]
    )
  }
  const carried = pair.carried
  if (carried[CARRIED.plane] !== 1 || carried[CARRIED.first] !== 1 || carried[CARRIED.second] !== 1) {
    for (let column = 0; column < 9; column += 3) {
      carry(carried, CARRIED.plane, pairPlane[column], pairPlane[column + 1], pairPlane[column + 2], pairPlane, column)
    }
    carry(carried, CARRIED.first, spins[0], spins[1], spins[2], spins, 0)
    carry(carried, CARRIED.second, spins[3], spins[4], spins[5], spins, 3)
  }
  // The pair as the model reads it: the heavier hole's mass over the lighter's, and each one's spin along the
  // orbit's axis; the main hole is the heavier while the second is no larger
  let pairRatio = 1
  let pairTurn = 1
  let chi1 = 0
  let chi2 = 0
  if (pair.companion > 0) {
    const mainHeavier = state.companionSize <= 1
    pairRatio = mainHeavier ? 1 / state.companionSize : state.companionSize
    pairTurn = pair.since >= 0 ? pair.mergedTurn : pair.omega > 0 ? 1 : -1
    const mainAlong = pairTurn * (spins[0] * pairPlane[6] + spins[1] * pairPlane[7] + spins[2] * pairPlane[8])
    const secondAlong = pairTurn * (spins[3] * pairPlane[6] + spins[4] * pairPlane[7] + spins[5] * pairPlane[8])
    chi1 = mainHeavier ? mainAlong : secondAlong
    chi2 = mainHeavier ? secondAlong : mainAlong
  }
  // Once they are one, the waves have kicked the hole they leave, and where numerical relativity holds it its
  // mass and its spin are the surrogate's (kickPair): its frame turned with the line they met on, from the
  // lighter hole to the heavier, and the orbit's axis the way they turned. Worked out when those, the masses
  // or the spins move, and kept meanwhile, by the law the merger was first read by. Before the spin and the
  // mass below, which take what it adds to the closed forms the frame it is worked out
  if (pair.companion > 0 && pair.since >= 0) {
    if (own.kickLaw === KICK_NONE) own.kickLaw = remnant ? KICK_SURROGATE : KICK_FIT
    const sense = state.companionSize <= 1 ? -1 : 1
    const cos = Math.cos(pair.mergedPhase)
    const sin = Math.sin(pair.mergedPhase)
    kickAsked[0] = state.companionSize
    for (let part = 0; part < 6; part++) kickAsked[1 + part] = spins[part]
    for (let part = 0; part < 3; part++) {
      kickAsked[7 + part] = pairTurn * pairPlane[6 + part]
      kickAsked[10 + part] = sense * (cos * pairPlane[part] + sin * pairPlane[3 + part])
    }
    let moved = !held.kickHeld
    for (let part = 0; part < kickAsked.length; part++) {
      if (kickAsked[part] !== kickFrom[part]) moved = true
      kickFrom[part] = kickAsked[part]
    }
    if (moved) {
      kickPair(
        pair, kickAsked[0], kickAsked[1], kickAsked[2], kickAsked[3], kickAsked[4], kickAsked[5], kickAsked[6],
        kickAsked[7], kickAsked[8], kickAsked[9], kickAsked[10], kickAsked[11], kickAsked[12],
        own.kickLaw === KICK_SURROGATE ? remnant : null
      )
      held.kickHeld = true
    }
  } else {
    pair.kickX = 0
    pair.kickY = 0
    pair.kickZ = 0
    pair.massOff = 0
    pair.spinOffX = 0
    pair.spinOffY = 0
    pair.spinOffZ = 0
    held.kickHeld = false
    own.kickLaw = KICK_NONE
  }
  // The spin the two leave as they become one, from their own spins as precession has turned them and the
  // orbit's angular momentum: a pair turning the way its plane's angles run (clockwise to the eye at no tilt)
  // turns about the way the plane faces, its third direction, and once they are one about the way they turned as
  // they met. The mass they leave comes of the pair as the
  // model reads it (leaveMass), and the main hole grows toward that mass as their shadows overlap, so the hole
  // drawn, its lens, its pull and its ringing weigh what the two leave, the pair less what its waves carried.
  // Both are the closed forms' until the two are one, and from that frame what the surrogate adds to them.
  // A simplification, with its three facts, taken on 11.12.2026 under the operator's standing word
  // (09.12.2026): what it leaves out is the line they will meet on, which the surrogate's mass and spin move
  // with (4e-4 of the pair's mass and 0.005 of the spin, the medians; 0.8% and 5 degrees of lean for two equal
  // holes of spin 0.8 the same way in the plane) about as far as the closed forms stand from them. Where it stops holding: spins in the plane, while the shadows overlap; at
  // the frame they meet the hole's mass steps by 1.4e-4 of the pair's (the median; 2.3e-3 at most), its spin by
  // 0.025 (0.07) and 2.3 degrees (5.7; 10 for those two). What nature's would cost: nature has no such hole until they meet; the
  // surrogate read each frame of the overlap as if they met then is 1 ms a frame, 2 near equal masses, and
  // wobbles with the line
  if (pair.companion > 0) {
    mergeSpins(
      pair, state.companionSize, state.companionSpin, spins[0], spins[1], spins[2], spins[3], spins[4], spins[5],
      pairTurn * pairPlane[6], pairTurn * pairPlane[7], pairTurn * pairPlane[8]
    )
    leaveMass(pair, pairRatio, chi1, chi2)
  }
  // Where the two stand from their centre, in the scene's x, y and z, in radii of the main hole before it grew
  const mainSceneX = pair.mainX * pairPlane[0] + pair.mainY * pairPlane[3]
  const mainSceneY = pair.mainX * pairPlane[1] + pair.mainY * pairPlane[4]
  const mainSceneZ = pair.mainX * pairPlane[2] + pair.mainY * pairPlane[5]
  const companionSceneX = pair.companionX * pairPlane[0] + pair.companionY * pairPlane[3]
  const companionSceneY = pair.companionX * pairPlane[1] + pair.companionY * pairPlane[4]
  const companionSceneZ = pair.companionX * pairPlane[2] + pair.companionY * pairPlane[5]
  const shadowRadius = shadowShare * shortSide * pair.growth
  out.ownTilt = ownTilt
  out.ownAxis = ownAxis
  out.secondAxis = secondAxis
  out.secondSpin = secondSpin
  out.pairRatio = pairRatio
  out.pairTurn = pairTurn
  out.chi1 = chi1
  out.chi2 = chi2
  out.mainSceneX = mainSceneX
  out.mainSceneY = mainSceneY
  out.mainSceneZ = mainSceneZ
  out.companionSceneX = companionSceneX
  out.companionSceneY = companionSceneY
  out.companionSceneZ = companionSceneZ
  out.shadowRadius = shadowRadius
  return out
}

// What a frame lays of the pair's lengths and the kick (Flown of scene.ts holds it): CSS pixels to a radius of
// the main hole before it grew, how far the kick has carried the hole the two leave, CSS pixels along the scene's
// x, y and z, the second hole's radius by the mass it still holds, 0 with none and once the two are one, and the
// radius of the hole that stands at the second one's place, its own whole one apart and the one the two leave once
// they are one, 0 with no second hole, CSS pixels
export interface KickLaid {
  pairUnit: number
  kickedX: number
  kickedY: number
  kickedZ: number
  companionRadius: number
  placeRadius: number
}

/**
 * Lays the pair's unit and the kick's carry into `laid`, round a main hole whose shadow is `horizon` CSS pixels
 * as it stands: `sinceMerger` the seconds since the two became one (0 before), `orbitSpeed` Orbit Speed and
 * `pairTime` the Schwarzschild radii of the main hole light runs a second by the pair's clock.
 */
export function layKick (laid: KickLaid, pair: Pair, horizon: number, sinceMerger: number, orbitSpeed: number, pairTime: number) {
  // The pair's lengths are in radii of the main hole before it grew; alone, the hole is its centre
  const pairUnit = horizon / pair.growth
  // How far the kick has carried the hole they leave, and the pair's centre with it, since the merger, CSS
  // pixels at the pivot's distance along the scene's x, y and z: its velocity in c by the pair's clock, light
  // running `pairTime` Schwarzschild radii of the main hole a second, Orbit Speed times. The hole, the second
  // one it took in, its lens, the field's and the stars' pull, the sheet's well, the flows and the waves'
  // source all stand from that centre
  const kicked = sinceMerger > 0 ? sinceMerger * Math.abs(orbitSpeed) * pairTime / SHADOW_RADII * pairUnit : 0
  const kickedX = pair.kickX * kicked
  const kickedY = pair.kickY * kicked
  const kickedZ = pair.kickZ * kicked
  const companionRadius = pair.left * pairUnit
  const placeRadius = pair.companion > 0
    ? (pair.companion + ((1 + pair.companion) * pair.remnant - pair.companion) * pair.merged) * pairUnit
    : 0
  laid.pairUnit = pairUnit
  laid.kickedX = kickedX
  laid.kickedY = kickedY
  laid.kickedZ = kickedZ
  laid.companionRadius = companionRadius
  laid.placeRadius = placeRadius
}

// What a frame lays of the holes' spins as the camera sees them (Camera of scene.ts holds it): the spin along
// the scene's right, up and toward the camera, and as the camera sees it; its size across the line of sight,
// its size a/M, tilt and axis; the second hole's the same way; and the axis the grid on the horizon is drawn
// about, a unit vector the camera sees, with its turn on the screen
export interface SpinsSeen {
  sceneRight: number
  sceneUp: number
  sceneToward: number
  spinRight: number
  spinUp: number
  spinToward: number
  across: number
  spin: number
  spinTilt: number
  spinAxis: number
  secondRight: number
  secondUp: number
  secondToward: number
  seenRight: number
  seenUp: number
  seenToward: number
  companionSpin: number
  companionSpinTilt: number
  companionSpinAxis: number
  axisRight: number
  axisUp: number
  axisToward: number
  horizonAxis: number
}

/**
 * Lays the holes' spins as the camera sees them into `seen`: `spins` the holes' own (a/M along the scene's x, y
 * and z, the main one's then the second one's), `pose` the camera's (cameraPose), `horizon` and `companionRadius`
 * the two holes' radii (0 with none), and `ownTilt`, `ownAxis` and `secondAxis` Spin Tilt and Spin Axis in
 * radians, which stand while a hole does not spin.
 */
export function seeSpins (
  seen: SpinsSeen, pair: Pair, spins: Float64Array, pose: ArrayLike<number>, horizon: number, companionRadius: number,
  ownTilt: number, ownAxis: number, secondAxis: number
) {
  // Spin: the hole's own and, as two black holes merge, that of the hole they leave, which keeps the two
  // holes' own spins by the squares of their shares of the mass and gains what the orbit leaves along its
  // axis (mergeSpins). They add as vectors in the share the merger has come
  const keep = 1 - pair.merged
  // The spin the two leave (mergeSpins) along its axis; the scene's y runs down and its z away from the camera
  const mergedSpin = pair.spin * pair.merged
  const sceneRight = spins[0] * keep + mergedSpin * pair.spinX
  const sceneUp = -(spins[1] * keep + mergedSpin * pair.spinY)
  const sceneToward = -(spins[2] * keep + mergedSpin * pair.spinZ)
  // Spin Tilt and Spin Axis are seen by the camera at rest. The axis stands in the scene and the camera
  // circles it, so the shadow, the lens and the ring see it turned by the camera (the scene's y runs down
  // and its z away from the camera); the particles and the orbiting stars feel it as it stands
  const spinRight = pose[0] * sceneRight - pose[1] * sceneUp - pose[2] * sceneToward
  const spinUp = -(pose[3] * sceneRight - pose[4] * sceneUp - pose[5] * sceneToward)
  const spinToward = -(pose[6] * sceneRight - pose[7] * sceneUp - pose[8] * sceneToward)
  const across = Math.sqrt(spinRight * spinRight + spinUp * spinUp)
  // The most a black hole spins, a/M, is the top of the Spin slider
  const spin = horizon > 0 ? Math.min(Math.sqrt(across * across + spinToward * spinToward), THORNE_SPIN) : 0
  const spinTilt = Math.atan2(across, spinToward)
  const spinAxis = across > 0 ? Math.atan2(-spinRight, spinUp) : ownAxis
  // The second hole's own spin, fading as it merges, seen the same way
  const secondRight = spins[3] * keep
  const secondUp = -spins[4] * keep
  const secondToward = -spins[5] * keep
  const seenRight = pose[0] * secondRight - pose[1] * secondUp - pose[2] * secondToward
  const seenUp = -(pose[3] * secondRight - pose[4] * secondUp - pose[5] * secondToward)
  const seenToward = -(pose[6] * secondRight - pose[7] * secondUp - pose[8] * secondToward)
  const secondAcross = Math.sqrt(seenRight * seenRight + seenUp * seenUp)
  const companionSpin = companionRadius > 0 ? Math.min(Math.sqrt(secondAcross * secondAcross + seenToward * seenToward), THORNE_SPIN) : 0
  const companionSpinTilt = Math.atan2(secondAcross, seenToward)
  const companionSpinAxis = secondAcross > 0 ? Math.atan2(-seenRight, seenUp) : secondAxis
  // The grid on the horizon is drawn about the spin's axis, and about Spin Tilt and Spin Axis while the hole
  // does not spin, seen as the spin is. Its longitudes are counted from a meridian that stands in the
  // scene (the one toward the scene's right, or its up while the axis lies along the right), so the
  // camera's own meridian, the one the ray tracer starts from, is that far round
  let axisRight = spinRight
  let axisUp = spinUp
  let axisToward = spinToward
  if (across === 0 && spinToward === 0) {
    const ownRight = -Math.sin(ownTilt) * Math.sin(ownAxis)
    const ownUp = Math.sin(ownTilt) * Math.cos(ownAxis)
    const ownToward = Math.cos(ownTilt)
    axisRight = pose[0] * ownRight - pose[1] * ownUp - pose[2] * ownToward
    axisUp = -(pose[3] * ownRight - pose[4] * ownUp - pose[5] * ownToward)
    axisToward = -(pose[6] * ownRight - pose[7] * ownUp - pose[8] * ownToward)
  }
  const axisLength = Math.sqrt(axisRight * axisRight + axisUp * axisUp + axisToward * axisToward)
  axisRight /= axisLength
  axisUp /= axisLength
  axisToward /= axisLength
  // The camera's meridian runs toward it from the axis; looking straight down the axis the ray tracer takes it
  // opposite the way the axis points on the screen
  const horizonAxis = axisRight !== 0 || axisUp !== 0 ? Math.atan2(-axisRight, axisUp) : ownAxis
  seen.sceneRight = sceneRight
  seen.sceneUp = sceneUp
  seen.sceneToward = sceneToward
  seen.spinRight = spinRight
  seen.spinUp = spinUp
  seen.spinToward = spinToward
  seen.across = across
  seen.spin = spin
  seen.spinTilt = spinTilt
  seen.spinAxis = spinAxis
  seen.secondRight = secondRight
  seen.secondUp = secondUp
  seen.secondToward = secondToward
  seen.seenRight = seenRight
  seen.seenUp = seenUp
  seen.seenToward = seenToward
  seen.companionSpin = companionSpin
  seen.companionSpinTilt = companionSpinTilt
  seen.companionSpinAxis = companionSpinAxis
  seen.axisRight = axisRight
  seen.axisUp = axisUp
  seen.axisToward = axisToward
  seen.horizonAxis = horizonAxis
}

// Where the two black holes stood when the field was last stepped, in scene units, so matter born round a hole
// moves with it, and how many holes it had (a cut where that changes, E57)
export interface HoleMotion {
  stepped: boolean
  holes: number
  x: number
  y: number
  z: number
  companionX: number
  companionY: number
  companionZ: number
}

// What the holes' motion reads and writes of the step's settings (StepSettings of particle_simulation.ts): where
// each stands, the main hole's radius, the light's pace and the focal length, and each hole's speed
export interface HolesMoving {
  focal: number
  light: number
  holeRadius: number
  holeWorldX: number
  holeWorldY: number
  holeWorldZ: number
  companionWorldX: number
  companionWorldY: number
  companionWorldZ: number
  holeVelX: number
  holeVelY: number
  holeVelZ: number
  companionVelX: number
  companionVelY: number
  companionVelZ: number
}

// How fast each hole moves, per 60 Hz frame, from where it stood at the last step: the mean over the step,
// which carries what moves with the hole (a newborn, the pair's turn of the field) the hole's own way at
// any frame rate, a knob's glide (a film's key) with it. A step that moves a hole at or past light is no
// motion (E57): no hole of a pair moves so on its own clock (E42, E50), so a hole that did was put there, by a
// knob's jump (Orbit Phase, Distance, either Size, the hole's place), or by the merger, where each place becomes
// their centre's. So is a step where a hole appears, goes or two become one, and a restart (E53). Such a step is
// a cut: both holes move at no speed in it, so the field meets one change, a still pair's, and the step after it
// makes each body's momentum of the still field (s_pairStood); their speeds run from where it left them. Read
// as motion, a jump of Orbit Phase by 0.1 rad threw bodies within a horizon's tenth at 1.4e4 c by their own
// clock, of Distance by 0.5 at 3.8e6 c, and of Black Hole Size from 8 to 9 at 3.0e4 c, on the step's model
export function stepHoleMotion (
  settings: HolesMoving, holeMotion: HoleMotion, pivot: number, frameScale: number, companionRadius: number,
  sinceMerger: number
) {
  const worldPerPixel = pivot / settings.focal
  const nowX = settings.holeWorldX
  const nowY = settings.holeWorldY
  const nowZ = settings.holeWorldZ
  const secondX = settings.companionWorldX
  const secondY = settings.companionWorldY
  const secondZ = settings.companionWorldZ
  const paired = companionRadius > 0
  const holes = (settings.holeRadius > 0 ? 1 : 0) + (paired && sinceMerger < 0 ? 1 : 0)
  const lightMoves = settings.light * worldPerPixel * frameScale
  const mainMoved = Math.hypot(nowX - holeMotion.x, nowY - holeMotion.y, nowZ - holeMotion.z)
  const secondMoved = paired ? Math.hypot(secondX - holeMotion.companionX, secondY - holeMotion.companionY, secondZ - holeMotion.companionZ) : 0
  const moving = holeMotion.stepped && frameScale > 0 && holes === holeMotion.holes && mainMoved < lightMoves && secondMoved < lightMoves
  const perFrame = 1 / Math.max(frameScale, 1e-6)
  settings.holeVelX = moving ? (nowX - holeMotion.x) * perFrame : 0
  settings.holeVelY = moving ? (nowY - holeMotion.y) * perFrame : 0
  settings.holeVelZ = moving ? (nowZ - holeMotion.z) * perFrame : 0
  settings.companionVelX = moving && paired ? (secondX - holeMotion.companionX) * perFrame : 0
  settings.companionVelY = moving && paired ? (secondY - holeMotion.companionY) * perFrame : 0
  settings.companionVelZ = moving && paired ? (secondZ - holeMotion.companionZ) * perFrame : 0
  if (frameScale > 0) {
    holeMotion.stepped = true
    holeMotion.holes = holes
    holeMotion.x = nowX
    holeMotion.y = nowY
    holeMotion.z = nowZ
    holeMotion.companionX = secondX
    holeMotion.companionY = secondY
    holeMotion.companionZ = secondZ
  }
}

/**
 * The plane `tiltDegrees` from the plane across the line of flight, its side `nodeDegrees` round the screen
 * (0 the top, 90 the left) tipped away from the camera: its two directions are the scene's x and y carried
 * there by the shortest turn, then the way it faces, row by row into `out`. At no tilt it is the scene's
 * own axes, and at 180 the same plane faced the other way.
 */
export function tiltPlane (tiltDegrees: number, nodeDegrees: number, out: Float64Array) {
  const tilt = tiltDegrees * DEGREE
  const tiltSin = Math.sin(tilt)
  const tiltFold = 1 - Math.cos(tilt)
  const leanX = Math.sin(nodeDegrees * DEGREE)
  const leanY = Math.cos(nodeDegrees * DEGREE)
  out[0] = 1 - tiltFold * leanX * leanX
  out[1] = -tiltFold * leanX * leanY
  out[2] = -tiltSin * leanX
  out[3] = -tiltFold * leanX * leanY
  out[4] = 1 - tiltFold * leanY * leanY
  out[5] = -tiltSin * leanY
  out[6] = tiltSin * leanX
  out[7] = tiltSin * leanY
  out[8] = 1 - tiltFold
}
