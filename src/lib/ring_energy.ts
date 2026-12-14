// Light of the photon ring fed by the simulation: matter that falls into the black hole or skims past
// it leaves energy at its direction around the ring. The energy fades over time and the whole pattern
// turns with the flow; the composite shader reads it as a one-row texture.
import { readSceneColor, type SceneColor } from './scene_color'
import type { SimulationSettings } from './simulation_presets'

export const RING_BINS = 256
const BIN_MASK = RING_BINS - 1
const FULL_TURN = Math.PI * 2

export interface RingEnergy {
  bins: Float32Array
  // The energy compressed into 0..255 for the shader
  texels: Uint8Array
  // Radians the stored pattern has turned
  phase: number
  // How many times the ring was fed all the way round, which is what makes each feeding uneven its own way
  fed: number
}

export function createRingEnergy (): RingEnergy {
  return { bins: new Float32Array(RING_BINS), texels: new Uint8Array(RING_BINS), phase: 0, fed: 0 }
}

export function clearRingEnergy (ring: RingEnergy) {
  ring.bins.fill(0)
  ring.texels.fill(0)
  ring.phase = 0
  ring.fed = 0
}

// Adds energy in the direction (x, y) from the black hole, spread over three neighbouring bins: a half and a
// quarter each side, the tent that keeps a deposit from showing the bins' edges, held by precision (the ring's
// RING_BINS directions, G9), not a look
export function depositRingEnergy (ring: RingEnergy, x: number, y: number, amount: number) {
  const turns = (Math.atan2(y, x) - ring.phase) / FULL_TURN
  const index = Math.floor((turns - Math.floor(turns)) * RING_BINS) & BIN_MASK
  ring.bins[index] += amount * 0.5
  ring.bins[(index + 1) & BIN_MASK] += amount * 0.25
  ring.bins[(index - 1) & BIN_MASK] += amount * 0.25
}

// Adds energy all the way round the ring, as matter that falls in from every side leaves it: a flow
// (flows.ts) has no particle to follow in, so what it brings is shared out, 1 less to 1 more `flicker`
// times its even share to each direction (Ring Flicker, a half by default), so the ring flickers as it does
// under the field
export function feedRing (ring: RingEnergy, amount: number, flicker: number) {
  const spread = Math.min(Math.max(flicker, 0), 1)
  const share = amount / RING_BINS
  const least = share * (1 - spread)
  const span = share * 2 * spread
  const { bins } = ring
  let noise = Math.imul(++ring.fed, 0x9e3779b1)
  for (let i = 0; i < RING_BINS; i++) {
    noise = Math.imul(noise ^ (noise >>> 15), 0x2c1b3c6d)
    noise = Math.imul(noise ^ (noise >>> 12), 0x297a2d39)
    noise ^= noise >>> 15
    bins[i] += least + span * (noise >>> 0) / 4294967296
  }
}

// Fades the energy by `afterglow` seconds per e-fold and turns the pattern at `flowSpeed` radians a second
export function stepRingEnergy (ring: RingEnergy, dt: number, afterglow: number, flowSpeed: number) {
  ring.phase = (ring.phase + flowSpeed * dt) % FULL_TURN
  const keep = Math.exp(-dt / Math.max(afterglow, 0.01))
  const { bins, texels } = ring
  for (let i = 0; i < RING_BINS; i++) {
    const energy = bins[i] * keep
    bins[i] = energy
    // Saturates softly, so a burst of infall cannot clip the ring
    texels[i] = 255 * energy / (1 + energy)
  }
}

// The share of the ring's light a frame of `dt` seconds keeps, `afterglow` seconds per e-fold: what the step leaves
// in the ring fades with it
export function ringKeep (dt: number, afterglow: number) {
  return Math.exp(-dt / Math.max(afterglow, 0.01))
}

// The photon ring and its glow are drawn out to this many shadow radii from the hole. That holds a glow
// reaching up to RING_GLOW_HELD radii and a line whose light ends within RING_LINE_HELD of its widths off
// the shadow's edge (its offset and RING_FADES bells of its softness, where a bell has faded out); a glow
// set wider, as many reaches away, or a line set further off or softer gets the room it needs
export const RING_REACH = 1.6
const RING_GLOW_HELD = 0.2
const RING_LINE_HELD = 2.5
const RING_FADES = 3

// The composite's numbers of the two holes' photon rings a frame lays (layRing): the fields of them it writes
// and reads
export interface RingLaid {
  horizon: number
  discShare: number
  ring: number
  ringDoppler: number
  ringSide: number
  cameraClimb: number
  companionRingDoppler: number
  companionRingSide: number
  ringPhase: number
  ringBase: number
  companionRingBase: number
  ringFeed: number
  companionRingFeed: number
  ringReach: number
  ringColor: SceneColor
  ringApproaching: SceneColor
}

// What layRing reads of how the camera sees the holes' spins
export interface RingCamera {
  roll: number
  spin: number
  spinTilt: number
  spinAxis: number
  companionSpin: number
  companionSpinTilt: number
  companionSpinAxis: number
}

// The two holes' photon rings, their sides, their feed and their reach, laid on the composite
export function layRing (
  composite: RingLaid, state: SimulationSettings, ringEnergy: RingEnergy, camera: RingCamera, cameraClimb: number,
  ringPower: number, ringFed: boolean, pixelRatio: number, cameraZoom: number
): void {
  const { roll, spin, spinTilt, spinAxis, companionSpin, companionSpinTilt, companionSpinAxis } = camera
  composite.ring = !state.ringEnabled ? 0 : state.ringBrightness * ringPower
  // A rolling 3D camera turns the bright side with the rest of the picture
  composite.ringDoppler = state.ringDoppler
  composite.ringSide = roll === 0 ? state.ringSide : state.ringSide + roll
  composite.cameraClimb = cameraClimb
  // Follow Spin takes the bright side from the spin as the camera sees it, the circle, the head, the roll
  // and a merger's spin included: the limb coming toward the camera lies a half turn from the axis on the
  // screen, and the contrast grows as the sine of the axis's angle to the line of sight, Doppler Contrast
  // side-on. Between 0 and 1 the two sides are blended as arrows of their contrast
  const follow = spin > 0 ? state.ringSpinFollow : 0
  if (follow > 0) {
    const seenSide = Math.PI + spinAxis
    const seenDoppler = state.ringDoppler * Math.sin(spinTilt)
    const x = (1 - follow) * composite.ringDoppler * Math.cos(composite.ringSide) + follow * seenDoppler * Math.cos(seenSide)
    const y = (1 - follow) * composite.ringDoppler * Math.sin(composite.ringSide) + follow * seenDoppler * Math.sin(seenSide)
    composite.ringDoppler = Math.hypot(x, y)
    if (composite.ringDoppler > 0) composite.ringSide = Math.atan2(y, x)
  }
  // The second hole's ring takes the main ring's sides, Ring Sides times as strong, and with Follow Spin
  // the side its own spin turns toward the camera, the same way. Its contrast stops at the main ring's top,
  // 1: past it the tint would run beyond the ring's two colours, and past 2 the dim side below black
  let secondDoppler = Math.min(state.ringDoppler * state.companionRingSides, 1)
  let secondSide = roll === 0 ? state.ringSide : state.ringSide + roll
  const secondFollow = companionSpin > 0 && secondDoppler > 0 ? state.ringSpinFollow : 0
  if (secondFollow > 0) {
    const seenSide = Math.PI + companionSpinAxis
    const seenDoppler = secondDoppler * Math.sin(companionSpinTilt)
    const x = (1 - secondFollow) * secondDoppler * Math.cos(secondSide) + secondFollow * seenDoppler * Math.cos(seenSide)
    const y = (1 - secondFollow) * secondDoppler * Math.sin(secondSide) + secondFollow * seenDoppler * Math.sin(seenSide)
    secondDoppler = Math.hypot(x, y)
    if (secondDoppler > 0) secondSide = Math.atan2(y, x)
  }
  composite.companionRingDoppler = secondDoppler
  composite.companionRingSide = secondSide
  composite.ringPhase = ringEnergy.phase
  // The ring is the second and later images of what shines round the hole. The traced disc draws its own
  // (discLight follows each ray through DISC_CROSSINGS crossings, the later ones at the shadow's edge), so
  // the line's light with nothing falling in gives way to the disc's share, and what is left is the
  // captures' glow, a look. The second hole's ring, which the disc does not cross round, keeps it
  const ringBase = ringFed ? state.ringBase : 1
  composite.ringBase = ringBase * (1 - composite.discShare)
  composite.companionRingBase = ringBase
  composite.ringFeed = ringFed ? state.ringFeed : 0
  composite.companionRingFeed = ringFed ? state.ringFeed * state.companionRingFeed : 0
  // The line's width in shadow radii, at the camera's zoom
  const ringLine = state.ringWidth + state.ringWidthMin / Math.max(composite.horizon * cameraZoom * pixelRatio, 1)
  composite.ringReach = RING_REACH + RING_FADES * Math.max(Math.max(state.ringGlowCore, state.ringGlowSkirt) - RING_GLOW_HELD, 0) +
    Math.max(state.ringOffset + RING_FADES * state.ringSoftness - RING_LINE_HELD, 0) * ringLine
  readSceneColor(composite.ringColor, state.ringColor)
  readSceneColor(composite.ringApproaching, state.ringColorApproaching)
}
