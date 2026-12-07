// The numbers the field's step is handed (field_step.ts): one list gives the order they go up in
// (fillStepNumbers), how many vec4s they fill and the name each is read by in the shader (STEP_DEFINES),
// and the compiler holds the list against StepSettings. A new numeric setting of the step is a name in
// STEP_KEYS, read as s_<name>, with its resting value in createStepSettings (particle_simulation.ts)
import type { StepSettings } from './particle_simulation'

// The step's numbers the shader reads, in the order they are handed over: the settings of the step by
// their own names, then what is worked out from them once a step. They go up four to a vec4 (u_step): a
// card keeps a whole vec4 for each element of an array of floats, so as floats they took four times the
// room, and four times the bytes sent every step
const STEP_KEYS = [
  'frameScale', 'time', 'speed', 'width', 'height', 'focal', 'vanishX', 'vanishY', 'holeX', 'holeY', 'holeRadius', 'captureRadius',
  'captureX', 'captureY', 'spinRight', 'spinUp', 'spinToward', 'companionX', 'companionY', 'companionRadius',
  'companionCapture', 'companionSpinRight', 'companionSpinUp', 'companionSpinToward', 'companionFed', 'ringCaptureEnergy', 'ringSkimReach', 'ringSkimEnergy', 'gravityReach', 'holeDepth', 'inertia', 'farClock', 'heat', 'expansion', 'farRedshift', 'magnet', 'magnetTurn', 'magnetShape', 'magnetReach', 'magnetLever', 'magnetHeight', 'jetLength',
  'gravityDepth', 'lineWidth', 'minLineWidth', 'gravityStrength', 'orbitalStrength', 'gravityFalloff', 'gravityBell', 'dragFalloff', 'dragSight', 'swirlX', 'swirlY', 'swirlZ', 'farZ', 'depthFade',
  'pulseSpeedMultiplier', 'pulseIntensity', 'baseBrightness', 'minOpacity', 'maxOpacity', 'speedGlow', 'speedKnee', 'revealRadius', 'revealX',
  'revealY', 'revealFeather', 'opacityScale', 'threeD', 'holeWorldX', 'holeWorldY', 'holeWorldZ', 'companionWorldX',
  'companionWorldY', 'companionWorldZ', 'endFade', 'frontAway', 'frontDepth', 'frontReach', 'holeSeen', 'companionSeen', 'holeFront', 'companionFront',
  'frontLetGo', 'frontPower', 'rayImage', 'rayReach', 'spinShape', 'spinTurn', 'redshift', 'lightSpread', 'sizeSpread', 'rideStretch', 'sheetOrbit',
  'relativity', 'orbitShare', 'orbitRadius', 'orbitSpread', 'orbitThick', 'orbitScatter', 'orbitSecond', 'orbitEscape', 'orbitSense', 'viscosity',
  'holeVelX', 'holeVelY', 'holeVelZ', 'companionVelX', 'companionVelY', 'companionVelZ', 'doppler', 'beam', 'shiftTint',
  'burst', 'burstX', 'burstY', 'burstZ', 'burstVX', 'burstVY', 'burstVZ', 'burstSpread', 'burstSeed'
] as const satisfies readonly (keyof StepSettings)[]
const DERIVED_KEYS = ['hasHole', 'ringFed', 'revealing', 'inertial', 'spawnRadius', 'speedVariance'] as const
const STEP_NAMES: readonly string[] = [...STEP_KEYS, ...DERIVED_KEYS]
// The vec4s they fill, the last one padded with zeros
export const STEP_VECTOR_COUNT = Math.ceil(STEP_NAMES.length / 4)

const finite = (value: number) => (Number.isFinite(value) ? value : 0)

/**
 * Writes a step's numbers into `out`, which holds STEP_VECTOR_COUNT vec4s, for the shader. A black hole that
 * is not there arrives as NaN coordinates, and an opening that reveals nothing as an infinite radius: both
 * are said as flags.
 */
export function fillStepNumbers (out: Float32Array, settings: StepSettings, spawnRadius: number, speedVariance: number) {
  for (let i = 0; i < STEP_KEYS.length; i++) out[i] = finite(settings[STEP_KEYS[i]])
  const flat = settings.holeX === settings.holeX && settings.holeY === settings.holeY
  const inSpace = settings.holeWorldX === settings.holeWorldX && settings.holeWorldY === settings.holeWorldY && settings.holeWorldZ === settings.holeWorldZ
  let slot = STEP_KEYS.length
  out[slot++] = settings.holeRadius > 0 && (settings.threeD > 0 ? inSpace : flat) ? 1 : 0
  out[slot++] = settings.ringEnergy ? 1 : 0
  out[slot++] = settings.revealRadius < Infinity ? 1 : 0
  // Whether the field keeps any of the speed the holes give it (Inertia above 0)
  out[slot++] = settings.inertia > 0 && settings.frameScale > 0 ? 1 : 0
  out[slot++] = spawnRadius
  out[slot++] = speedVariance
}

// Each number by its name in the shader: a component of its vec4
export const STEP_DEFINES = STEP_NAMES.map((name, slot) => `#define s_${name} u_step[${slot >> 2}].${'xyzw'[slot & 3]}`).join('\n')
