// The numbers the field's step is handed (field_step.ts), each read in the shader by a name.
// The step's own numbers are one list, STEP_KEYS: it gives the order they go up in (fillStepNumbers), how
// many vec4s they fill and the name each is read by, s_<name>, and the compiler holds it against
// StepSettings. A slider the step reads is a key of STEP_COPIES, which makes it a number of StepSettings and of
// the shader under the store's key; a number worked out from several is a name of STEP_WORKED, with its field in
// StepSettings and its resting value in createStepSettings (particle_simulation.ts).
// An effect's own numbers, sent only while it is on, go up packed into a uniform of their own, and that is
// a list too (packed): the part that reads the uniform names its numbers once, and from that one list come
// each number's place among the floats sent, its name in the shader and the uniform's declaration. So no
// component is told by a comment alone, and the order sent cannot part from the order read.
import type { StepSettings } from './particle_simulation'
import { SHADOW_RADII, spaceHorizon } from './units'

// A uniform of numbers packed four to a vec4, as its one list of names gives it
export interface Packed<Key extends string> {
  // Each number's place among the floats that go up
  slot: Readonly<Record<Key, number>>
  // How many floats go up: whole vec4s, the last padded with zeros
  floats: number
  // Each number by its name in the shader, <prefix>_<name>: a component of its vec4
  defines: string
  // The uniform's declaration and those names, for a shader that declares the uniform itself
  glsl: string
}

/**
 * The uniform `uniform`, a vec4 or an array of them, whose numbers are `keys` in the order they go up, each
 * read in the shader as `prefix`_<key>.
 */
export function packed<Key extends string> (uniform: string, prefix: string, keys: readonly Key[]): Packed<Key> {
  const slot = {} as Record<Key, number>
  keys.forEach((key, at) => { slot[key] = at })
  const vectors = Math.ceil(keys.length / 4)
  const component = (at: number) => `${uniform}${vectors > 1 ? `[${at >> 2}]` : ''}.${'xyzw'[at & 3]}`
  const defines = keys.map((key, at) => `#define ${prefix}_${key} ${component(at)}`).join('\n')
  return { slot, floats: vectors * 4, defines, glsl: `  uniform vec4 ${uniform}${vectors > 1 ? `[${vectors}]` : ''};\n${defines}\n` }
}

// The settings the step takes unchanged, by the store's keys: each is a number of StepSettings and of the shader's
// (s_<key>, STEP_KEYS of step_numbers.ts) under its key, and copyStepSettings hands them all over in one loop, so
// a slider the step reads is a key here and its reading in the shader. A number worked out from several keeps a
// name of its own in StepSettings
export const STEP_COPIES = [
  'frameDrag', 'ringFeedCapture', 'ringFeedReach', 'ringFeedSkim', 'particleSize', 'particleSizeMin',
  'threeDEndFade', 'gravityFarClock', 'orbitalStrength', 'orbitalSwirlSpeed', 'gravityFalloff',
  'frameDragFalloff', 'expansionRedshift', 'jetLength', 'gravityInertia', 'farZ', 'depthFade',
  'pulseSpeedMultiplier', 'pulseIntensity', 'baseBrightness', 'minOpacity', 'maxOpacity', 'gravityRedshift',
  'particleLightSpread', 'particleSizeSpread', 'gridRideOrbit', 'gridRideReach', 'revealFeather',
  'gravityRelativity', 'fieldOrbit', 'fieldOrbitRadius', 'fieldOrbitSpread', 'fieldOrbitThick',
  'fieldOrbitScatter', 'fieldOrbitSecond', 'fieldViscosity', 'fieldCollisions', 'fieldPressure',
  'fieldOrbitHeat', 'particleDoppler', 'particleBeam', 'particleDopplerTint', 'discKelvin'
] as const
export type StepCopy = typeof STEP_COPIES[number]
// The state they are copied from: the scene's settings, whose defaults are the specs' (simulation_specs.ts)
export type StepCopied = Readonly<Record<StepCopy, number>>

// The step's numbers the shader reads, in the order they are handed over: the settings it takes unchanged, then
// the numbers worked out from several, then what is worked out from them once a step. They go up four to a vec4
// (u_step): a card keeps a whole vec4 for each element of an array of floats, so as floats they took four times the
// room, and four times the bytes sent every step
const STEP_WORKED = [
  'frameScale', 'time', 'speed', 'width', 'height', 'focal', 'vanishX', 'vanishY', 'holeX', 'holeY', 'holeRadius',
  'holeMass', 'captureRadius', 'spinRight', 'spinUp', 'spinToward', 'lastOrbit', 'companionX', 'companionY',
  'companionRadius', 'companionCapture', 'companionSpinRight', 'companionSpinUp', 'companionSpinToward',
  'companionLastOrbit', 'companionFed', 'gravityReach', 'holeDepth', 'expansion', 'holeLift', 'holeTurn',
  'holeStretch', 'gravityStrength', 'light', 'swirlX', 'swirlY', 'swirlZ', 'revealRadius', 'revealX', 'revealY',
  'opacityScale', 'holeWorldX', 'holeWorldY', 'holeWorldZ', 'companionWorldX', 'companionWorldY', 'companionWorldZ',
  'frontAway', 'frontDepth', 'frontReach', 'holeSeen', 'companionSeen', 'holeFront', 'companionFront', 'frontLetGo',
  'frontPower', 'rayImage', 'spinShape', 'spinTurn', 'orbitSense', 'holeVelX', 'holeVelY', 'holeVelZ',
  'companionVelX', 'companionVelY', 'companionVelZ', 'cameraClimb', 'burst', 'burstX', 'burstY', 'burstZ', 'burstVX',
  'burstVY', 'burstVZ', 'burstRadius', 'burstIndex', 'burstLost', 'burstBodyVX', 'burstBodyVY', 'burstBodyVZ',
  'burstKickX', 'burstKickY', 'burstKickZ', 'burstSeed', 'sheetLastOrbit', 'companionSheetLastOrbit', 'heatPeak',
  'companionHeatPeak', 'sheetHeatPeak', 'companionSheetHeatPeak'
] as const satisfies readonly (keyof StepSettings)[]
const STEP_KEYS = [...STEP_COPIES, ...STEP_WORKED] as const
const DERIVED_KEYS = [
  'hasHole', 'ringFed', 'revealing', 'inertial', 'spawnRadius', 'speedVariance', 'flightBefore', 'newbornFrom', 'newbornFlight', 'pairStood'
] as const
// McVittie's comoving frame round a lone still hole (E61), worked out once a frame: after the rest, so every number
// before them keeps its place and a step's text of before them reads the same slots (step_pair.mjs same)
const FRAME_KEYS = ['holeFlow', 'holeRoot', 'holeTop', 'holeWay'] as const satisfies readonly (keyof StepSettings)[]
// and three more worked out here (E63): the turnaround radius's inverse in the scene's units, R_t / r_s being
// s_holeTurn, the lift's half inverse, and where a shrinking space's horizon stands from the hole (spaceHorizon), so the
// loop reads them and carries no value of its own through its pieces
const FRAME_DERIVED_KEYS = ['holeScale', 'holeHalf', 'holeHorizon'] as const
// A blast's matter front sweeping the field (blastSweep in step_blast.ts, E10), after the rest for the same reason
const BLAST_KEYS = ['blastPush', 'blastSpeed', 'blastFront'] as const satisfies readonly (keyof StepSettings)[]
// The camera that moves with the growth (F41), after them all, by which the field's images are seen
const LENS_KEYS = ['lensMass', 'lensGrowth'] as const satisfies readonly (keyof StepSettings)[]
// A lone spinning hole's well in a growing space, Kerr and de Sitter's (E38), after them all for the same reason
const SPUN_KEYS = ['spinGrowth', 'spinReach', 'spinTop'] as const satisfies readonly (keyof StepSettings)[]
const STEP = packed('u_step', 's', [...STEP_KEYS, ...DERIVED_KEYS, ...FRAME_KEYS, ...FRAME_DERIVED_KEYS, ...BLAST_KEYS, ...LENS_KEYS, ...SPUN_KEYS])
// The vec4s they fill, the last one padded with zeros
export const STEP_VECTOR_COUNT = STEP.floats / 4
// Each number's place among the floats u_step takes, by its name: what a law reads of the numbers a step was
// handed
export const STEP_SLOTS = STEP.slot
// u_step as a shader that reads the step's numbers declares it, and each number by its name
export const STEP_NUMBERS_GLSL = STEP.glsl

const finite = (value: number) => (Number.isFinite(value) ? value : 0)

/**
 * Writes a step's numbers into `out`, which holds STEP_VECTOR_COUNT vec4s, for the shader. A black hole that
 * is not there arrives as NaN coordinates, and an opening that reveals nothing as an infinite radius: both
 * are said as flags.
 */
export function fillStepNumbers (out: Float32Array, settings: StepSettings, spawnRadius: number, speedVariance: number) {
  for (let i = 0; i < STEP_KEYS.length; i++) out[i] = finite(settings[STEP_KEYS[i]])
  for (const key of FRAME_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of BLAST_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of LENS_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of SPUN_KEYS) out[STEP.slot[key]] = finite(settings[key])
  const placed = settings.holeWorldX === settings.holeWorldX && settings.holeWorldY === settings.holeWorldY && settings.holeWorldZ === settings.holeWorldZ
  const at = STEP.slot
  out[at.hasHole] = settings.holeRadius > 0 && placed ? 1 : 0
  out[at.ringFed] = settings.ringEnergy ? 1 : 0
  out[at.revealing] = settings.revealRadius < Infinity ? 1 : 0
  // Whether the field keeps any of the speed the holes give it (Inertia above 0)
  out[at.inertial] = settings.gravityInertia > 0 && settings.frameScale > 0 ? 1 : 0
  out[at.spawnRadius] = spawnRadius
  out[at.speedVariance] = speedVariance
  // The flight the field last flew at, and the records made since with the flight they were made at: the
  // step's own, so nothing is pushed (flightStepNumbers says otherwise for the frame's own step)
  out[at.flightBefore] = out[at.speed]
  out[at.newbornFrom] = 0
  out[at.newbornFlight] = out[at.speed]
  out[at.pairStood] = 0
  // The main hole's shadow is s_holeRadius s_holeMass of its depth's pixels across (stepSpace's heavy)
  const shadow = settings.holeRadius * settings.holeMass * settings.holeDepth / settings.focal
  out[at.holeScale] = settings.holeLift > 0 ? finite(SHADOW_RADII / (shadow * settings.holeTurn)) : 0
  out[at.holeHalf] = settings.holeLift > 0 ? 0.5 / settings.holeLift : 0
  out[at.holeHorizon] = finite(spaceHorizon(settings.holeLift) * shadow / SHADOW_RADII)
}

/**
 * Makes the numbers fillStepNumbers wrote into `out` push the field by the change of the flight since its
 * last step, the acceleration of the frame the camera and the holes share (stepSpace, flightKick): the
 * records below `newbornFrom` last flew at `before`, and those from it on were made since that step, at
 * `newbornFlight`. Each is pushed from its own flight to the step's. With `stood` the field's last step stood
 * a pair still (a past, settleStepNumbers, or a frame whose holes moved at no speed), and a body the pair now
 * moves keeps its momentum as it sets off, as a newborn does (pairWhirled, E53).
 */
export function flightStepNumbers (out: Float32Array, before: number, newbornFrom: number, newbornFlight: number, stood = false) {
  const at = STEP.slot
  out[at.flightBefore] = finite(before)
  out[at.newbornFrom] = newbornFrom
  out[at.newbornFlight] = finite(newbornFlight)
  out[at.pairStood] = stood ? 1 : 0
}

/**
 * Makes the numbers fillStepNumbers wrote into `out` those of a step `scale` 60 Hz frames long that carries
 * the field's newborn through the time before their first frame (settle in field_feedback.ts): the frame's
 * own numbers but its length, and no star torn in it, a tearing being the frame's and not their past's. Their
 * past is flown at the frame's flight, which pushes nothing (fillStepNumbers). A pair stands still in it, where
 * the frame placed it (docs/scene/companion.md, "The field of two holes"): its holes move at no speed there,
 * or each step of the past would carry them through the frame's arc again (pairAt of step_pair.ts).
 */
export function settleStepNumbers (out: Float32Array, settings: StepSettings, scale: number) {
  const at = STEP.slot
  out[at.frameScale] = scale
  out[at.inertial] = settings.gravityInertia > 0 && scale > 0 ? 1 : 0
  out[at.burst] = 0
  // nor does a blast's front sweep it: the front stands where the frame has it, not where it stood in their past
  out[at.blastPush] = 0
  if (settings.companionRadius > 0) {
    out[at.holeVelX] = out[at.holeVelY] = out[at.holeVelZ] = 0
    out[at.companionVelX] = out[at.companionVelY] = out[at.companionVelZ] = 0
  }
}
