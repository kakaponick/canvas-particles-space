// A second black hole. The two circle their common centre of mass, which is where the scene's black hole
// used to be, at the rate Kepler gives for their masses and distance, so the pair turns faster as it
// closes in. Their mass is their size. As their shadows overlap the main one takes the companion's mass
// and grows by it; at distance 0 they are one black hole.
//
// The gap between them is the pair's own: it starts at Distance and moves by every change of that knob, and
// while the knob stands still the waves the pair sends out close it, by Peters' law for a circular orbit,
// da / dt = -(64 / 5) G^3 m1 m2 (m1 + m2) / (c^5 a^3), Inspiral times over. With Inspiral 0 it is Distance.
//
// On the way in the pair sends out gravitational waves: a two-armed spiral that turns with it and
// strengthens as it tightens, the pattern a binary radiates in the plane of its orbit. The wave is
// strongest as the two become one, and from then on it is the ringing of the hole they leave: a spinning
// one, which rings higher and longer than a hole that formed alone, as an oval that keeps turning the way
// the two circled.
import { LIGHT_SPEED, SHADOW_RADII } from './orbiters'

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
// The spin two black holes without spin leave behind, as a share of the most a hole can have, from their
// symmetric mass ratio m1 m2 / (m1 + m2)^2 (Buonanno, Kidder and Lehner 2008, as fitted by Barausse and
// Rezzolla 2009): 0.69 for two equal ones
const SPIN_FIT = [3.4641, -3.871, 4.028] as const
// The most spin the hole they leave is given, whatever multiple of that fit is asked for
const MERGED_SPIN_MAX = 0.95
// The strongest tone of a spinning hole, its l = m = 2 mode (Berti, Cardoso and Will 2006): pitch
// f1 + f2 (1 - spin)^f3 in c^3 / GM, and the wobbles it rings for, q1 + q2 (1 - spin)^q3
const TONE_FIT = [1.5251, -1.1568, 0.1292] as const
const QUALITY_FIT = [0.7, 1.4187, -0.499] as const
// The same two for no spin, which is what the scene's ringdown is measured against
const TONE_STILL = TONE_FIT[0] + TONE_FIT[1]
const QUALITY_STILL = QUALITY_FIT[0] + QUALITY_FIT[1]

// Everything here is in radii of the main black hole before it grows, and relative to the pair's centre,
// along the two directions of the plane the pair circles in (pairPlane in scene.ts sets it in the scene)
export interface Pair {
  // Angle of the companion as seen from the main hole, radians in the pair's plane
  phase: number
  // The gap between the centres as it stands now, which the pair's waves close (Inspiral), and the Distance
  // it was last asked for: below 0 before the first step of a pair
  gap: number
  asked: number
  // Second of the scene the two became one; negative while they are apart
  mergedAt: number
  // The companion's radius; 0 while there is none
  companion: number
  // How much the main hole has grown by taking the companion in: 1 apart, 1 + its size when merged
  growth: number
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
  // The ringing of the hole they leave against that of a hole of its size without spin: how many times
  // higher its pitch is, and how many times longer it rings
  ringPitch: number
  ringLength: number
  // The spin of the hole they leave, a/M, about the axis of their orbit
  spin: number
  // Radians the orbit's plane and the holes' spins have turned about their total angular momentum
  // (precessPair), and that axis, in the scene's x, y and z
  precessed: number
  precessX: number
  precessY: number
  precessZ: number
}

export function createPair (): Pair {
  return {
    phase: 0, gap: 0, asked: -1, mergedAt: -1, companion: 0, growth: 1, mainX: 0, mainY: 0, companionX: 0, companionY: 0, omega: 0, wave: 0,
    merged: 0, symmetry: 0, mergedPhase: 0, mergedTurn: 1, ringPitch: 1, ringLength: 1, spin: 0,
    precessed: 0, precessX: 0, precessY: 0, precessZ: 1
  }
}

/**
 * Advances the pair by `dt` seconds. `size` is the companion's radius and `distance` the gap asked for
 * between the centres (the Distance knob), both in main hole radii; `speed` is the rate of the pair's time;
 * `shadowShare` is the main hole's radius as a share of the screen's short side; `time` is the scene's
 * clock. The pair never turns faster than it would `closest` of the way in from touching, so the last
 * moment before the merger does not spin without bound; `spinShare` multiplies the spin the merger leaves;
 * `inspiral` is how many times faster than nature the pair's waves close the gap (0: the gap is `distance`).
 * The gap as it now stands is `pair.gap`, which whatever places the pair reads.
 */
export function stepPair (
  pair: Pair, size: number, distance: number, speed: number, waves: number, shadowShare: number, dt: number, time: number,
  closest: number, spinShare: number, inspiral: number
) {
  if (size <= 0 || shadowShare <= 0) {
    pair.gap = distance
    pair.asked = -1
    pair.companion = 0
    pair.growth = 1
    pair.mainX = 0
    pair.mainY = 0
    pair.wave = 0
    pair.omega = 0
    pair.mergedAt = -1
    pair.merged = 0
    pair.precessed = 0
    return
  }

  // Seconds of the pair's time in a second of the scene's, in Schwarzschild radii of the main hole over
  // the speed of light; its sign is the way the pair turns
  const clock = speed * LIGHT_SPEED * SHADOW_RADII / shadowShare
  // The gap: Distance itself, or with Inspiral the pair's own, moved by what the knob moved since the last
  // step and, in a step the knob stood still, closed by the waves whichever way the pair turns. The fourth
  // power falls evenly, so a step of any length closes it as many short ones would
  if (inspiral > 0 && pair.asked >= 0) {
    if (distance !== pair.asked) {
      pair.gap = Math.max(pair.gap + distance - pair.asked, 0)
    } else {
      const span = pair.gap * SHADOW_RADII
      const fourth = span * span * span * span - PETERS * inspiral * size * (1 + size) * Math.abs(clock) * dt
      pair.gap = fourth > 0 ? Math.sqrt(Math.sqrt(fourth)) / SHADOW_RADII : 0
    }
  } else {
    pair.gap = distance
  }
  pair.asked = distance
  distance = pair.gap

  // The shadows overlap from here on in
  const touching = 1 + size
  const merge = distance < touching ? 1 - Math.max(distance, 0) / touching : 0
  const merged = merge * merge * (3 - 2 * merge)
  pair.growth = 1 + size * merged
  pair.companion = size
  pair.merged = merged

  // Kepler's third law for the two masses, in Schwarzschild radii of the main hole and the speed of light
  const orbit = Math.max(distance, touching * closest) * SHADOW_RADII
  pair.omega = clock * Math.sqrt((1 + size) / (2 * orbit * orbit * orbit))
  pair.phase += pair.omega * dt
  if (merge >= 1) {
    if (pair.mergedAt < 0) {
      pair.mergedAt = time
      pair.mergedPhase = pair.phase
      pair.mergedTurn = pair.omega < 0 ? -1 : 1
    }
  } else {
    pair.mergedAt = -1
  }

  const cos = Math.cos(pair.phase)
  const sin = Math.sin(pair.phase)
  const mainOffset = -distance * size / (1 + size)
  const companionOffset = distance / (1 + size)
  pair.mainX = cos * mainOffset
  pair.mainY = sin * mainOffset
  pair.companionX = cos * companionOffset
  pair.companionY = sin * companionOffset

  // The wave grows with either mass and as the two close in, and is at its most as they touch: the
  // ringing of the hole they leave starts from there
  const symmetry = 4 * size / ((1 + size) * (1 + size))
  pair.symmetry = symmetry
  pair.wave = waves * WAVE_SHARE * size / Math.max(distance, touching)

  const share = symmetry / 4
  const spin = Math.min(share * (SPIN_FIT[0] + share * (SPIN_FIT[1] + share * SPIN_FIT[2])) * spinShare, MERGED_SPIN_MAX)
  pair.spin = spin
  const tone = TONE_FIT[0] + TONE_FIT[1] * Math.pow(1 - spin, TONE_FIT[2])
  const quality = QUALITY_FIT[0] + QUALITY_FIT[1] * Math.pow(1 - spin, QUALITY_FIT[2])
  pair.ringPitch = tone / TONE_STILL
  // It fades by e in 2 quality / tone
  pair.ringLength = quality * TONE_STILL / (tone * QUALITY_STILL)
}

/**
 * Turns the pair's plane and the holes' spins about their total angular momentum, as spinning holes on an
 * orbit precess at the lowest order of relativity (Apostolatos et al. 1994, simple precession): the
 * orbit's angular momentum L and the spins S1, S2 circle J = L + S1 + S2 at (2 + 1.5 m2 / m1) |J| / r^3,
 * in units of the main hole's mass, which J itself does not change. `normal` is the way the pair's plane
 * faces, `main` and `second` the holes' spins (a/M) along the scene's x, y and z; `distance` is the gap as
 * it stands (`pair.gap`), the other numbers are stepPair's. Sets the axis and adds this step's turn to `pair.precessed`, `share` times the real one.
 */
export function precessPair (
  pair: Pair, size: number, distance: number, speed: number, shadowShare: number, dt: number, closest: number, share: number,
  normalX: number, normalY: number, normalZ: number, mainX: number, mainY: number, mainZ: number,
  secondX: number, secondY: number, secondZ: number
) {
  if (pair.companion <= 0 || shadowShare <= 0) return
  // The orbit in the main hole's G M / c^2, as stepPair holds it, and its angular momentum, m1 m2 / M
  // sqrt(M r), the way the pair turns
  const mass = 1 + size
  const orbit = 2 * Math.max(distance, (1 + size) * closest) * SHADOW_RADII
  const turn = pair.omega < 0 ? -1 : 1
  const momentum = turn * size / mass * Math.sqrt(mass * orbit)
  const secondShare = size * size
  const x = normalX * momentum + mainX + secondX * secondShare
  const y = normalY * momentum + mainY + secondY * secondShare
  const z = normalZ * momentum + mainZ + secondZ * secondShare
  const total = Math.sqrt(x * x + y * y + z * z)
  if (!(total > 0)) return
  pair.precessX = x / total
  pair.precessY = y / total
  pair.precessZ = z / total
  // Radians per G M / c^3, then per second: stepPair's rate of the pair's time takes a Schwarzschild radius
  // over c, twice that unit
  const rate = (2 + 1.5 * size) * total / (orbit * orbit * orbit)
  pair.precessed = (pair.precessed + rate * 2 * speed * LIGHT_SPEED * SHADOW_RADII / shadowShare * dt * share) % (2 * Math.PI)
}

/**
 * Turns the direction `x`, `y`, `z` by `pair.precessed` about the pair's axis of precession (Rodrigues),
 * into `out` at `offset`.
 */
export function precessed (pair: Pair, x: number, y: number, z: number, out: Float64Array, offset: number) {
  const angle = pair.precessed
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const kx = pair.precessX
  const ky = pair.precessY
  const kz = pair.precessZ
  const along = (kx * x + ky * y + kz * z) * (1 - cos)
  out[offset] = x * cos + (ky * z - kz * y) * sin + kx * along
  out[offset + 1] = y * cos + (kz * x - kx * z) * sin + ky * along
  out[offset + 2] = z * cos + (kx * y - ky * x) * sin + kz * along
}
