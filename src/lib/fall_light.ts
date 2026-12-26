// Light reaching the camera that goes down into the hole (falling_camera.ts), and the exposure that holds it.
//
// - Each ray's light comes bluer by its doublings, a body's of heat T as one of g T (shift_light.ts): warm starlight is
//   200 times as bright to the eye 0.035 r_s over the horizon, 100 000 times a pixel from it, so no one exposure holds
//   a descent.
// - The cosmic microwave background, a 2.725 K black body from all the sky, is seen at 2.725 g K: over some 1 000 K,
//   the sky under a degree across, it outshines all the stars' light on dust, red, then white. It lies behind the sky
//   and crosses the dust as microwaves: no dust takes any of it.
// - The exposure lets through as much less as the seen sky is brighter than the same sky unshifted, as an adapted eye
//   does. Brightness is the mean over the sky out to the dark's edge of light^(1 / SCREEN_GAMMA), as eye and screen
//   count it: a mean of the light itself is the thin rim's beside the dark alone and leaves the rest of a falling
//   camera's sky black. Hovering, all rays shift alike and any mean is the same; falling, the overhead sky stays darker
//   than the rim, as it is.
import { BLACK_BODY_NITS, blackBodyLight, lightLuma } from './black_body'
import { createSceneColor } from './scene_color'
import { SCREEN_GAMMA } from './shift_light'
import { gasSeen } from './gas_light'
import { GAUSS_16_AT, GAUSS_16_WEIGHT } from './quadrature'
import { SPUN_RAY, fallSpunAim } from './falling_spin'
import { SUN_KELVIN } from './units'

// cd/m^2 the screen's full white stands for in a sky: a nebula lit through by its own star (NEBULA_GAIN of
// composite_sky.ts), so the heart of Orion's, 17 magnitudes a square arcsecond. The background grows so fast with its
// heat that ten times this moves the heat it comes out at by a tenth
const FULL_NITS = 0.017

/** The background's light over a black body's of this scene (blackBodyLight) */
export const BACKGROUND_GAIN = BLACK_BODY_NITS / FULL_NITS

/** The most doublings light is shifted or lit by: far past what a screen tells, and within a card's floats */
export const MOST_DOUBLINGS = 50

/** The sky's lights, each its heat (kelvin) and strength, and what shifts and lights them */
export interface FallLight {
  // dust: starlight the nebula's dust scatters; warm, cool: the stars' two tints; restShare: what has no heat of its
  // own (the web, the plasma, the grid), taken as sunlight
  dust: number
  dustShare: number
  warm: number
  cool: number
  starShare: number
  restShare: number
  // The cosmic background's heat, 0 for none
  background: number
  redshift: number
  beam: number
  // The light of the nebula's gas, the hydrogen's and the oxygen's, and what its two colours take of it (gasTaken)
  hydrogenShare: number
  oxygenShare: number
  gas: ArrayLike<number>
}

const seen = createSceneColor()
const luma = (kelvin: number) => {
  blackBodyLight(kelvin, seen)
  return lightLuma(seen)
}

/**
 * The sky light's brightness to the eye, in doublings over the unshifted (at the screen's full white), seen `doublings`
 * bluer, background included
 */
export function skyLevel (doublings: number, light: FallLight) {
  weigh(light)
  return levelWeighed(doublings, light)
}

// Each light's share of all, over its own unshifted brightness; once a frame
let dustGain = 0
let warmGain = 0
let coolGain = 0
let restGain = 0
let hydrogenGain = 0
let oxygenGain = 0
const gasLuma = (light: FallLight, kind: number, doublings: number) => lightLuma(gasSeen(light.gas, kind, doublings, seen))
function weigh (light: FallLight) {
  const all = light.dustShare + light.hydrogenShare + light.oxygenShare + light.starShare + light.restShare
  hydrogenGain = light.hydrogenShare > 0 ? light.hydrogenShare / all / Math.max(gasLuma(light, 0, 0), 1e-6) : 0
  oxygenGain = light.oxygenShare > 0 ? light.oxygenShare / all / Math.max(gasLuma(light, 1, 0), 1e-6) : 0
  dustGain = light.dustShare > 0 ? light.dustShare / all / luma(light.dust) : 0
  warmGain = light.starShare > 0 ? 0.5 * light.starShare / all / luma(light.warm) : 0
  coolGain = light.starShare > 0 ? 0.5 * light.starShare / all / luma(light.cool) : 0
  // A sky with no light on is measured as sunlight
  restGain = (all > 0 ? light.restShare / all : 1) / luma(SUN_KELVIN)
}
function levelWeighed (doublings: number, light: FallLight) {
  const g = 2 ** doublings
  let bright = 0
  if (dustGain > 0) bright += dustGain * luma(light.dust * g)
  if (warmGain > 0) bright += warmGain * luma(light.warm * g) + coolGain * luma(light.cool * g)
  if (restGain > 0) bright += restGain * luma(SUN_KELVIN * g)
  // A line has no heat: its photons gain as g^4 what they do of a body at g T
  if (hydrogenGain > 0) bright += hydrogenGain * gasLuma(light, 0, doublings) * g ** 4
  if (oxygenGain > 0) bright += oxygenGain * gasLuma(light, 1, doublings) * g ** 4
  if (light.background > 0) bright += BACKGROUND_GAIN * luma(light.background * g)
  return Math.log2(bright) + (light.beam - 4) * doublings
}

// The sky's level for a photon of `energy` far away per 1 at the camera
const levelOf = (energy: number, light: FallLight) =>
  levelWeighed(Math.min(-light.redshift * Math.log2(Math.max(energy, 1e-6)), MOST_DOUBLINGS), light)

// Half-planes round straight up the dark's edge is found in, over half a turn: north and south of the hole's turn are alike
const HALF_PLANES = 8
// Stretches a half-plane's sky is summed in: over one, a nebula's gas line passes between the sum's points
const STRETCHES = 3
const EDGE_HALVINGS = 14
const ray = new Float64Array(SPUN_RAY)

/** Where the falling camera stands, of what falling_camera.ts lays (FallView) */
export interface FallStands {
  fallFrame: ArrayLike<number>
  fallEdge: number
  fallSpun: ArrayLike<number>
}

/** The seen sky's level in doublings: its mean out to the dark's edge as the screen counts brightness */
export function meanLevel (stands: FallStands, falls: boolean, light: FallLight) {
  const { fallFrame, fallEdge, fallSpun } = stands
  if (fallEdge < 0) return 0
  const spins = fallSpun[4] > 0
  weigh(light)
  if (!falls) return levelOf(spins ? Math.sqrt(1 - 2 * fallSpun[7] / fallSpun[8]) : fallFrame[0], light)
  // sum is of screen numbers over 2^most (the largest met), so no Beaming overflows a double
  let most = -Infinity
  let sum = 0
  let sky = 0
  const planes = spins ? HALF_PLANES : 1
  // A photon's energy far away is linear in the view: rest + byUp * up + byEast * east
  let rest = fallFrame[0]
  let byUp = fallFrame[1]
  let byEast = 0
  if (spins) {
    fallSpunAim(1, 0, 0, fallSpun, ray)
    const above = ray[1]
    fallSpunAim(-1, 0, 0, fallSpun, ray)
    rest = 0.5 * (above + ray[1])
    byUp = above - rest
    fallSpunAim(0, 0, 1, fallSpun, ray)
    byEast = ray[1] - rest
  }
  for (let plane = 0; plane < planes; plane++) {
    const round = Math.PI * (plane + 0.5) / planes
    const east = Math.cos(round)
    const north = Math.sin(round)
    let edge = fallEdge
    if (spins) {
      edge = 0
      for (let half = 0.5 * Math.PI, i = 0; i < EDGE_HALVINGS; i++, half *= 0.5) {
        const sine = Math.sin(edge + half)
        if (fallSpunAim(Math.cos(edge + half), sine * north, sine * east, fallSpun, ray)) edge += half
      }
    }
    // Integrated in the cube root of what is left to the edge, beside which the light is brightest
    const low = Math.cos(edge)
    for (let point = 0; point < 16 * STRETCHES; point++) {
      const k = point % 16
      const at = ((point - k) / 16 + 0.5 * (1 + (k < 8 ? GAUSS_16_AT[k] : -GAUSS_16_AT[k - 8]))) / STRETCHES
      const cosine = low + (1 - low) * at * at * at
      const energy = rest + byUp * cosine + byEast * east * Math.sqrt(Math.max(1 - cosine * cosine, 0))
      const share = (1 - low) * at * at * GAUSS_16_WEIGHT[k % 8]
      const level = levelOf(energy, light) / SCREEN_GAMMA
      if (level > most) {
        sum *= 2 ** (most - level)
        most = level
      }
      sum += share * 2 ** (level - most)
      sky += share
    }
  }
  return sky > 0 ? SCREEN_GAMMA * (most + Math.log2(sum / sky)) : 0
}
