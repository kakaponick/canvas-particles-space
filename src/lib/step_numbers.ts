// The numbers the field's step is handed (field_step.ts), each read in the shader by a name.
// - STEP_KEYS, the step's own (FIELD_COPIES, then STEP_WORKED), and the lists after it give the order they go up in
//   (fillStepNumbers), the vec4s they fill and each name, s_<name>; the compiler holds them against StepSettings.
// - An effect's own numbers, sent only while it is on, go up packed into a uniform of their own, by one list too
//   (packed): it gives each number's place among the floats, its shader name and the uniform's declaration, so the
//   order sent cannot part from the order read.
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

export function packed<Key extends string> (uniform: string, prefix: string, keys: readonly Key[]): Packed<Key> {
  const slot = {} as Record<Key, number>
  keys.forEach((key, at) => { slot[key] = at })
  const vectors = Math.ceil(keys.length / 4)
  const component = (at: number) => `${uniform}${vectors > 1 ? `[${at >> 2}]` : ''}.${'xyzw'[at & 3]}`
  const defines = keys.map((key, at) => `#define ${prefix}_${key} ${component(at)}`).join('\n')
  return { slot, floats: vectors * 4, defines, glsl: `  uniform vec4 ${uniform}${vectors > 1 ? `[${vectors}]` : ''};\n${defines}\n` }
}

// The settings the step takes unchanged, by the store's keys: each is a number of StepSettings and the shader's
// s_<key>, handed over by copyStepSettings in one loop, so a slider the step reads is a key here plus its reading in
// the shader. A number worked out from several takes its own name in StepSettings (STEP_WORKED)
const FIELD_COPIES = [
  'frameDrag', 'ringFeedCapture', 'ringFeedReach', 'ringFeedSkim', 'particleSize', 'particleSizeMin',
  'threeDEndFade', 'gravityFarClock', 'orbitalStrength', 'orbitalSwirlSpeed', 'gravityFalloff',
  'frameDragFalloff', 'expansionRedshift', 'orbitReach', 'gravityInertia', 'farZ', 'depthFade',
  'pulseSpeedMultiplier', 'pulseIntensity', 'baseBrightness', 'minOpacity', 'maxOpacity', 'gravityRedshift',
  'particleLightSpread', 'particleSizeSpread', 'gridRideOrbit', 'gridRideReach', 'revealFeather',
  'gravityRelativity', 'fieldOrbit', 'fieldOrbitRadius', 'fieldOrbitSpread', 'fieldOrbitThick',
  'fieldOrbitScatter', 'fieldOrbitSecond', 'fieldViscosity', 'fieldCollisions', 'fieldPressure',
  'fieldOrbitHeat', 'particleDoppler', 'particleBeam', 'particleDopplerTint', 'discKelvin',
  'particleGlowLeast', 'speedVarianceTail'
] as const
// Where the flight begins, off the line of flight; after every other number, as FRAME_KEYS says why
const START_COPIES = ['spawnX', 'spawnY'] as const
export const STEP_COPIES = [...FIELD_COPIES, ...START_COPIES] as const
export type StepCopy = typeof STEP_COPIES[number]
// The state they are copied from: the scene's settings, whose defaults are the specs' (simulation_specs.ts)
export type StepCopied = Readonly<Record<StepCopy, number>>

// The step's numbers in the order they are handed over: the settings taken unchanged, the numbers worked out from
// several (here; each has its field in StepSettings and its resting value in createStepSettings,
// particle_simulation.ts), then what is worked out from them once a step. Four to a vec4 (u_step): a card keeps a whole
// vec4 for each element of an array of floats, which as floats is four times the room and the bytes sent every step
const STEP_WORKED = [
  'frameScale', 'time', 'speed', 'width', 'height', 'focal', 'vanishX', 'vanishY', 'gravityReach', 'holeDepth', 'expansion',
  'holeLift', 'holeTurn', 'holeStretch', 'gravityStrength', 'light', 'swirlX', 'swirlY', 'swirlZ', 'revealRadius', 'revealX',
  'revealY', 'opacityScale', 'frontAway', 'frontDepth', 'frontReach', 'frontLetGo', 'frontPower', 'rayImage',
  'orbitSense', 'cameraClimb', 'burst', 'burstX', 'burstY', 'burstZ', 'burstVX', 'burstVY', 'burstVZ', 'burstRadius',
  'burstIndex', 'burstLost', 'burstBodyVX', 'burstBodyVY', 'burstBodyVZ', 'burstKickX', 'burstKickY', 'burstKickZ', 'burstSeed', 'clipMargin'
] as const satisfies readonly (keyof StepSettings)[]
const STEP_KEYS = [...FIELD_COPIES, ...STEP_WORKED] as const
const DERIVED_KEYS = [
  'hasHole', 'ringFed', 'revealing', 'inertial', 'spawnRadius', 'speedVariance', 'flightBefore', 'newbornFrom', 'newbornFlight', 'pairStood'
] as const
// McVittie's comoving frame round a lone still hole, worked out once a frame. After the rest: every number before them
// keeps its place, so a step's text from before them reads the same slots (step_pair.mjs same)
const FRAME_KEYS = ['holeFlow', 'holeRoot', 'holeTop', 'holeWay'] as const satisfies readonly (keyof StepSettings)[]
// Worked out so the loop reads them and carries no value of its own through its pieces: 1 / R_t in the scene's units
// (R_t / r_s is s_holeTurn), the lift's half inverse, a shrinking space's horizon from the hole (spaceHorizon)
const FRAME_DERIVED_KEYS = ['holeScale', 'holeHalf', 'holeHorizon'] as const
// A blast's matter front sweeping the field (blastSweep in step_blast.ts); after the rest for the same reason
const BLAST_KEYS = ['blastPush', 'blastSpeed', 'blastFront'] as const satisfies readonly (keyof StepSettings)[]
// The camera that moves with the growth, by which the field's images are seen; after them all
const LENS_KEYS = ['lensMass', 'lensGrowth'] as const satisfies readonly (keyof StepSettings)[]
// A lone spinning hole's well in a growing space, Kerr-de Sitter's; after them all for the same reason
const SPUN_KEYS = ['spinGrowth', 'spinReach', 'spinTop', 'spinCapture'] as const satisfies readonly (keyof StepSettings)[]
// A pair's static frame in a growing space; after them all for the same reason
const PAIR_GROWN_KEYS = ['pairTurn', 'pairMainLift', 'pairSecondLift', 'pairMainPush', 'pairMainCapture', 'pairMainTop', 'pairSecondPush',
  'pairSecondCapture', 'pairSecondTop'] as const satisfies readonly (keyof StepSettings)[]
// How far the camera stands from the pivot, by which an image's light time is counted; after them all for the same reason
const AWAY_KEYS = ['pivotAway'] as const satisfies readonly (keyof StepSettings)[]
const STEP = packed('u_step', 's', [...STEP_KEYS, ...DERIVED_KEYS, ...FRAME_KEYS, ...FRAME_DERIVED_KEYS, ...BLAST_KEYS, ...LENS_KEYS, ...SPUN_KEYS, ...PAIR_GROWN_KEYS, ...START_COPIES, ...AWAY_KEYS])

// The holes as a list, the main one first, each a row of vec4s of the bodies' table. The table goes up in u_step after
// the step's numbers: every program that reads those reads it, in the one upload.
// - In the shader: b_<name>(k), the vectors bodyAt, bodyVel, bodySpin, and the main body's also as s_<key>.
// - A BODY_TABLE row gives each body's settings key, or the number a body with no such setting holds: the second's
//   shadow is its mass's measure, so its mass share is 1; the main ring is fed whenever the field's light is
//   (s_ringFed).
export const BODIES = 2
type BodyFrom = keyof StepSettings | number
const BODY_TABLE: ReadonlyArray<readonly [string, BodyFrom, BodyFrom]> = [
  // Where it is seen on the screen, CSS pixels, its shadow's radius there and where the matter front stands at it
  ['x', 'holeX', 'companionX'], ['y', 'holeY', 'companionY'], ['seen', 'holeSeen', 'companionSeen'], ['front', 'holeFront', 'companionFront'],
  // Its place in the scene, and its shadow's radius in CSS pixels at the main hole's depth
  ['worldX', 'holeWorldX', 'companionWorldX'], ['worldY', 'holeWorldY', 'companionWorldY'], ['worldZ', 'holeWorldZ', 'companionWorldZ'], ['size', 'holeRadius', 'companionRadius'],
  // Its speed, and the share of its shadow's mass what stands there pulls with (a planet lighter than the hole)
  ['velX', 'holeVelX', 'companionVelX'], ['velY', 'holeVelY', 'companionVelY'], ['velZ', 'holeVelZ', 'companionVelZ'], ['mass', 'holeMass', 1],
  // Its spin's vector, the scene's y up and z toward the camera, and the radius it takes a body at, CSS pixels
  ['spinRight', 'spinRight', 'companionSpinRight'], ['spinUp', 'spinUp', 'companionSpinUp'], ['spinToward', 'spinToward', 'companionSpinToward'], ['capture', 'captureRadius', 'companionCapture'],
  // Its disc's last stable orbit and the radius its heat peaks at, in space and on the sheet (discHeat)
  ['lastOrbit', 'lastOrbit', 'companionLastOrbit'], ['heatPeak', 'heatPeak', 'companionHeatPeak'], ['sheetLastOrbit', 'sheetLastOrbit', 'companionSheetLastOrbit'], ['sheetHeatPeak', 'sheetHeatPeak', 'companionSheetHeatPeak'],
  // Whether what falls into it lights its ring
  ['fed', 1, 'companionFed'],
  // Its shadow's outline on the picture while it spins (shadowToward of behind_glsl.ts): the row of the outlines' texture
  // it lies in, 0 for a round one, and its axis's turn
  ['shape', 'spinShape', 'companionSpinShape'], ['turn', 'spinTurn', 'companionSpinTurn'], ['bentRoom', 'bentRoom', 'companionBentRoom'],
  // How the rays of the other hole of a pair show the space about it (besideMoved of behind_glsl.ts)
  ['bentMiddle', 'bentMiddle', 'companionBentMiddle'], ['bentLevel', 'bentLevel', 'companionBentLevel'], ['bentSlope', 'bentSlope', 'companionBentSlope'], ['bentCurve', 'bentCurve', 'companionBentCurve'],
  // How far it is drawn from where the frame before drew it, on the picture and in depth, CSS pixels
  ['wentX', 'holeWentX', 'companionWentX'], ['wentY', 'holeWentY', 'companionWentY'], ['wentZ', 'holeWentZ', 'companionWentZ']
]
const BODY_ROWS = Math.ceil(BODY_TABLE.length / 4)
const BODY_AT = STEP.floats / 4
const bodySlot = (k: number, at: number) => (BODY_AT + k * BODY_ROWS) * 4 + at
const bodyNamed = (name: string) => BODY_TABLE.findIndex(([named]) => named === name)
// (a lone hole's variant reads the second's every number as 0, which takes what asks for a second hole out of its text:
// step_gates.ts)
const BODY_GLSL = `  const int BODIES = ${BODIES};
#if STEP_PAIR
  #define b_row(k, r) u_step[${BODY_AT} + (k) * ${BODY_ROWS} + (r)]
#else
  #define b_row(k, r) ((k) == 0 ? u_step[${BODY_AT} + (r)] : vec4(0.0))
#endif
${BODY_TABLE.map(([name], at) => `  #define b_${name}(k) b_row(k, ${at >> 2}).${'xyzw'[at & 3]}`).join('\n')}
  #define bodyAt(k) b_row(k, ${bodyNamed('worldX') >> 2}).xyz
  #define bodyVel(k) b_row(k, ${bodyNamed('velX') >> 2}).xyz
  #define bodySpin(k) (b_row(k, ${bodyNamed('spinRight') >> 2}).xyz * vec3(1.0, -1.0, -1.0))
  #define bodyBent(k) b_row(k, ${bodyNamed('bentMiddle') >> 2})
  #define went(k) b_row(k, ${bodyNamed('wentX') >> 2}).xyz
${BODY_TABLE.map(([name, main]) => (typeof main === 'string' ? `  #define s_${main} b_${name}(0)` : '')).filter(Boolean).join('\n')}
`

// The vec4s they fill, the step's numbers and the bodies' table, the last of each padded with zeros
export const STEP_VECTOR_COUNT = BODY_AT + BODIES * BODY_ROWS
// Each number's place among the floats u_step takes, by its name: what a law reads of the numbers a step was
// handed; a body's by its settings' key
export const STEP_SLOTS: Readonly<Record<string, number>> = {
  ...STEP.slot,
  ...Object.fromEntries(BODY_TABLE.flatMap(([, ...from], at) => from.flatMap((key, k) => (typeof key === 'string' ? [[key, bodySlot(k, at)]] : []))))
}
// u_step as a shader that reads the step's numbers declares it, each number by its name, and the bodies' table
export const STEP_NUMBERS_GLSL = `  uniform vec4 u_step[${STEP_VECTOR_COUNT}];\n${STEP.defines}\n${BODY_GLSL}`

// The numbers of the camera's picture among them: the size of the picture, how it draws a particle, and where and through
// which rays it shows the holes. The step's first program, which knows no camera, has no name for one of them
// (MATTER_NUMBERS_GLSL), so a law of the matter that reads one does not build.
// (Left it: focal, holeDepth and vanish, the scene's own measure, a CSS pixel at the hole's depth in its units and where
// its axis stands on the screen, by which a shape and a blast are laid)
const PICTURE_NUMBERS = [
  'width', 'height', 'clipMargin', 'opacityScale', 'particleSize', 'particleSizeMin', 'particleSizeSpread', 'particleLightSpread', 'threeDEndFade', 'depthFade',
  'pulseSpeedMultiplier', 'pulseIntensity', 'baseBrightness', 'minOpacity', 'maxOpacity', 'gravityRedshift', 'expansionRedshift', 'particleDoppler', 'particleBeam',
  'particleDopplerTint', 'discKelvin', 'fieldOrbitHeat', 'revealing', 'revealRadius', 'revealFeather', 'frontAway', 'pivotAway', 'frontDepth', 'frontReach', 'frontLetGo',
  'frontPower', 'rayImage', 'cameraClimb', 'lensMass', 'lensGrowth', 'ringFed', 'ringFeedCapture', 'ringFeedReach', 'ringFeedSkim'
]
const PICTURE_BODY = ['x', 'y', 'seen', 'front', 'heatPeak', 'sheetHeatPeak', 'fed', 'shape', 'turn', 'bentRoom', 'bentMiddle', 'bentLevel', 'bentSlope', 'bentCurve', 'wentX', 'wentY', 'wentZ']
const pictureNames = new Set([
  ...PICTURE_NUMBERS.map(name => `s_${name}`),
  ...BODY_TABLE.filter(([name]) => PICTURE_BODY.includes(name)).flatMap(([name, main]) => [`b_${name}(k)`, `s_${String(main)}`]),
  'bodyBent(k)', 'went(k)'
])
export const MATTER_NUMBERS_GLSL = STEP_NUMBERS_GLSL.split('\n').filter(line => !pictureNames.has(/^\s*#define (\w+(?:\(k\))?) /.exec(line)?.[1] ?? '')).join('\n')

const finite = (value: number) => (Number.isFinite(value) ? value : 0)

/**
 * `out` holds STEP_VECTOR_COUNT vec4s. An absent black hole arrives as NaN coordinates, an opening that reveals nothing
 * as an infinite radius: both go up as flags.
 */
export function fillStepNumbers (out: Float32Array, settings: StepSettings, spawnRadius: number, speedVariance: number) {
  for (let i = 0; i < STEP_KEYS.length; i++) out[i] = finite(settings[STEP_KEYS[i]])
  for (const key of FRAME_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of BLAST_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of LENS_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of SPUN_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of PAIR_GROWN_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (const key of START_COPIES) out[STEP.slot[key]] = finite(settings[key])
  for (const key of AWAY_KEYS) out[STEP.slot[key]] = finite(settings[key])
  for (let at = 0; at < BODY_TABLE.length; at++) {
    const [, ...from] = BODY_TABLE[at]
    for (let k = 0; k < BODIES; k++) {
      const key = from[k]
      out[bodySlot(k, at)] = typeof key === 'string' ? finite(settings[key] as number) : key
    }
  }
  const placed = settings.holeWorldX === settings.holeWorldX && settings.holeWorldY === settings.holeWorldY && settings.holeWorldZ === settings.holeWorldZ
  const at = STEP.slot
  out[at.hasHole] = settings.holeRadius > 0 && placed ? 1 : 0
  out[at.ringFed] = settings.ringEnergy ? 1 : 0
  out[at.revealing] = settings.revealRadius < Infinity ? 1 : 0
  out[at.inertial] = settings.gravityInertia > 0 && settings.frameScale > 0 ? 1 : 0
  out[at.spawnRadius] = spawnRadius
  out[at.speedVariance] = speedVariance
  // The step's own flight, so nothing is pushed; flightStepNumbers overwrites these for the frame's own step
  out[at.flightBefore] = out[at.speed]
  out[at.newbornFrom] = 0
  out[at.newbornFlight] = out[at.speed]
  out[at.pairStood] = 0
  // The main hole's shadow radius in the scene's units, stepSpace's heavy
  const shadow = settings.holeRadius * settings.holeMass * settings.holeDepth / settings.focal
  out[at.holeScale] = settings.holeLift > 0 ? finite(SHADOW_RADII / (shadow * settings.holeTurn)) : 0
  out[at.holeHalf] = settings.holeLift > 0 ? 0.5 / settings.holeLift : 0
  out[at.holeHorizon] = finite(spaceHorizon(settings.holeLift) * shadow / SHADOW_RADII)
}

/**
 * Call after fillStepNumbers: the step pushes each record from its own flight to the step's, the acceleration of the
 * frame the camera and the holes share (stepSpace, flightKick). Records below `newbornFrom` last flew at `before`;
 * those from it on were made since that step, at `newbornFlight`. `stood`: the field's last step stood a pair still (a
 * past, settleStepNumbers, or a frame whose holes moved at no speed), so a body the pair now moves keeps its momentum
 * as it sets off, as a newborn does (pairWhirled).
 */
export function flightStepNumbers (out: Float32Array, before: number, newbornFrom: number, newbornFlight: number, stood = false) {
  const at = STEP.slot
  out[at.flightBefore] = finite(before)
  out[at.newbornFrom] = newbornFrom
  out[at.newbornFlight] = finite(newbornFlight)
  out[at.pairStood] = stood ? 1 : 0
}

/**
 * Call after fillStepNumbers: turns the numbers into those of a step `scale` 60 Hz frames long that carries the field's
 * newborn through the time before their first frame (settle in field_feedback.ts). No star is torn in it (a tearing is
 * the frame's, not their past's), and their past is flown at the frame's flight, which pushes nothing. A pair stands
 * still where the frame placed it, its holes at no speed, or each step of the past would carry them through the frame's
 * arc again (pairAt of step_pair.ts; docs/scene/companion.md, "The field of two holes").
 */
export function settleStepNumbers (out: Float32Array, settings: StepSettings, scale: number) {
  const at = STEP.slot
  out[at.frameScale] = scale
  out[at.inertial] = settings.gravityInertia > 0 && scale > 0 ? 1 : 0
  out[at.burst] = 0
  // nor does a blast's front sweep it: the front stands where the frame has it, not where it stood in their past
  out[at.blastPush] = 0
  if (settings.companionRadius > 0) {
    for (let k = 0; k < BODIES; k++) {
      for (const name of ['velX', 'velY', 'velZ']) out[bodySlot(k, bodyNamed(name))] = 0
    }
  }
}
