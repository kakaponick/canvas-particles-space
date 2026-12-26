// A supernova at the black hole's place, from one number: the Blast Clock (`blast`), seconds since the star exploded.
// - Light front: at the world's c, Light Crossing times as slow (1 the real thing), lighting dust as it passes.
// - Matter front: at Matter Speed of light's, bending what lies under it and, with Births Field on, leaving the
//   particle field behind it; its push is spent at the blast's reach (Front Reach). It sweeps the field it overtakes
//   out from the blast at Matter Push of its own speed (blastSweep in step_blast.ts), as a young remnant's swept shell
//   does.
// - The core's light reddens away.
// - No time kept here: one clock, settings and frame size give one frame, so a film tracks the clock, Settings scrubs
//   it and a seek needs nothing kept.
import type { SimulationSettings } from './simulation_presets'
import { REFERENCE_FPS, lightAcross } from './units'

// Fronts are shares of the blast's reach (blastReach)
export interface BlastFrame {
  starGlow: number
  // Share of the viewport's short side
  starRadius: number
  // The explosion's luminosity at the camera, in multiples of a full-white pixel
  sourcePower: number
  // Drops while the explosion is blinding, so nothing whites out
  exposure: number
  lightFront: number
  lightPower: number
  echoPower: number
  matterFront: number
  // Matter front's speed in light's, by the far camera's clock at one Blast Clock second a second; 0 unless it is out
  // and short of its reach
  frontSpeed: number
  // Refraction at the matter front, 0..1
  waveStrength: number
  // Brightness of the dust where the matter front strikes it
  dustShock: number
  // Share of the field already born behind the matter front; 1 shows everything
  reveal: number
  speedBoost: number
  remnantGlow: number
  // 0 = white-hot core, 1 = fully reddened as its light climbs out of the deepening well
  remnantRedshift: number
  // The blast's punch of zoom, as a share
  kick: number
  // Camera jolt now, CSS pixels
  shake: number
}

export function createBlastFrame (): BlastFrame {
  return {
    starGlow: 0,
    starRadius: 0,
    sourcePower: 0,
    exposure: 1,
    lightFront: 0,
    lightPower: 0,
    echoPower: 0,
    matterFront: 0,
    frontSpeed: 0,
    waveStrength: 0,
    dustShock: 0,
    reveal: 1,
    speedBoost: 1,
    remnantGlow: 0,
    remnantRedshift: 0,
    kick: 0,
    shake: 0
  }
}

// In multiples of a full-white pixel: fainter is under one 8-bit step and counts as none, so a faded blast costs the
// composite nothing
export const FADED = 0.002
// A swept particle's top speed, in light's: matter is slower than light; Matter Speed's top too (simulation_specs.ts).
// A front faster than light (Light Crossing below Matter Speed) is no matter's
export const SWEPT_FASTEST = 0.99

const progress = (t: number, start: number, duration: number) => Math.min(Math.max((t - start) / Math.max(duration, 0.0001), 0), 1)
const lit = (value: number) => value < FADED ? 0 : value

// `crossing`: blastCrossing's seconds
export function sampleBlast (state: SimulationSettings, crossing: number, frame: BlastFrame) {
  const since = state.blast
  const exploded = since > 0

  // A film cuts Star to 0 where the clock starts
  const charge = Math.min(Math.max(state.star, 0), 1)
  frame.starGlow = charge > 0 ? state.starPeakGlow * Math.pow(charge, state.starChargeEase) : 0
  frame.starRadius = state.starRadiusStart + state.starRadiusGrowth * charge

  frame.sourcePower = exploded ? lit(progress(since, 0, state.glareRise) * state.glarePeak * Math.exp(-since / state.glareDecay)) : 0
  frame.exposure = 1 / (1 + state.exposureDip * frame.sourcePower)

  frame.lightFront = exploded ? since / (state.lightCrossTime * crossing) : 0
  frame.lightPower = exploded ? lit(state.lightPower * Math.exp(-since / state.lightPowerDecay)) : 0
  frame.echoPower = exploded ? lit(state.echoPower * Math.exp(-since / state.echoPowerDecay)) : 0
  frame.matterFront = frame.lightFront * state.matterSpeed
  frame.waveStrength = exploded ? Math.max(1 - frame.matterFront, 0) : 0
  frame.frontSpeed = exploded && frame.matterFront < 1 ? state.matterSpeed / state.lightCrossTime : 0
  frame.dustShock = state.dustShock * frame.waveStrength
  frame.reveal = state.blastBirth >= 0.5 ? Math.min(frame.matterFront, 1) : 1
  frame.speedBoost = exploded ? 1 + state.burstPeak * Math.pow(Math.max(1 - frame.matterFront, 0), state.burstCurve) : 1

  frame.remnantGlow = exploded ? lit(progress(since, 0, state.remnantAt) * Math.exp(-Math.max(since - state.remnantAt, 0) / state.remnantDecay)) : 0
  frame.remnantRedshift = progress(since, state.remnantAt, state.redshiftDuration)

  frame.kick = exploded ? lit(state.cameraKick * Math.exp(-since / state.cameraKickDecay)) : 0
  frame.shake = exploded ? lit(state.shakeAmount * Math.exp(-since / state.shakeDecay)) : 0
  return frame
}

// The part of StepSettings (particle_simulation.ts) layBlastSweep writes and reads
export interface BlastSwept {
  focal: number
  vanishX: number
  vanishY: number
  revealRadius: number
  revealX: number
  revealY: number
  blastSpeed: number
  blastPush: number
  blastFront: number
}

// Lays for the step, each frame (advance's stage laySwirl in scene.ts), the reveal sphere of a field the blast bears
// and the matter front's sweep. `own` keeps the Blast Clock of the step before. Allocates nothing
export function layBlastSweep (
  settings: BlastSwept, own: { blastClock: number }, blast: BlastFrame, hole: { x: number, y: number }, spawn: { radius: number },
  state: SimulationSettings, explosionReach: number, pivot: number, frameScale: number
) {
  // Births Field: the sphere round the blast grows on past the screen's edge until it holds the whole field
  {
    const front = state.blastBirth >= 0.5 ? blast.matterFront : Infinity
    const revealRadius = explosionReach * front
    const worldPerPixel = pivot / settings.focal
    const blastAside = Math.hypot(hole.x - settings.vanishX, hole.y - settings.vanishY) * worldPerPixel
    const farthest = Math.hypot(blastAside + spawn.radius, Math.max(pivot, state.farZ - pivot))
    settings.revealRadius = revealRadius * worldPerPixel >= farthest ? Infinity : revealRadius
  }
  settings.revealX = hole.x
  settings.revealY = hole.y
  // Sweep (blastSweep in step_blast.ts): the front in scene units at the hole's depth; its speed at this step's pace,
  // Blast Clock seconds per second of the step: a film's slow motion slows it, a step with none before takes 1, a clock
  // run back sweeps nothing
  {
    const before = own.blastClock
    const pace = frameScale > 0 && Number.isFinite(before) ? Math.max((state.blast - before) * REFERENCE_FPS / frameScale, 0) : 1
    settings.blastSpeed = blast.frontSpeed * pace
    settings.blastPush = Math.min(state.matterPush * settings.blastSpeed, SWEPT_FASTEST)
    settings.blastFront = explosionReach * blast.matterFront * pivot / settings.focal
    if (frameScale > 0) own.blastClock = state.blast
  }
}

// The part of CompositeSettings (particle_renderer.ts) layBlastSeen lays
export interface BlastSeen {
  centerX: number
  centerY: number
  starGlow: number
  starRadius: number
  sourcePower: number
  glareRadius: number
  exposure: number
  lightRadius: number
  lightWidth: number
  lightPowerNow: number
  lightSpeed: number
  echoPowerNow: number
}

/**
 * Called by a stage of advance (scene.ts). `centreX`, `centreY`: where the black hole is seen, CSS pixels;
 * `frontScale`: how much larger the fronts are seen for a nearer hole; `blast`: this frame's (sampleBlast);
 * `explosionReach`: the fronts' reach; `light`: the world's speed of light
 */
export function layBlastSeen (
  composite: BlastSeen, blast: BlastFrame, state: SimulationSettings, centreX: number, centreY: number, frontScale: number,
  shortSide: number, explosionReach: number, light: number
) {
  composite.centerX = centreX
  composite.centerY = centreY
  composite.starGlow = blast.starGlow
  composite.starRadius = blast.starRadius * shortSide
  composite.sourcePower = blast.sourcePower
  composite.glareRadius = state.glareRadius * shortSide
  composite.exposure = blast.exposure
  composite.lightRadius = blast.lightFront * explosionReach * frontScale
  composite.lightWidth = state.lightWidth * shortSide
  composite.lightPowerNow = blast.lightPower
  composite.lightSpeed = light / state.lightCrossTime * frontScale
  composite.echoPowerNow = blast.echoPower
}

// The part of CompositeSettings (particle_renderer.ts) layBlastWaves lays
export interface BlastWavesLaid {
  dustDrift: number
  dustDriftX: number
  dustDriftY: number
  waveRadius: number
  waveStrength: number
  waveWidth: number
  remnantGlow: number
  remnantRedshift: number
  remnantRadius: number
}

/** `explosionReach`: the front's reach, CSS pixels; `frontScale`: its scale on the picture; `shortSide`: CSS pixels */
export function layBlastWaves (
  composite: BlastWavesLaid, blast: BlastFrame, state: SimulationSettings, reducedMotion: boolean,
  explosionReach: number, frontScale: number, shortSide: number
) {
  composite.dustDrift = reducedMotion ? 0 : state.dustDrift
  // Negated: the dust is sampled where it was, so its picture moves the way the angle points; the screen's y runs down
  const driftAngle = state.dustDriftAngle * Math.PI / 180
  composite.dustDriftX = -Math.cos(driftAngle)
  composite.dustDriftY = Math.sin(driftAngle)
  composite.waveRadius = blast.matterFront * explosionReach * frontScale
  composite.waveStrength = blast.waveStrength * state.waveRefraction
  composite.waveWidth = state.waveWidth * shortSide
  composite.remnantGlow = blast.remnantGlow
  composite.remnantRedshift = blast.remnantRedshift
  composite.remnantRadius = state.remnantRadius * shortSide
}

// The fronts' reach, CSS pixels, where the matter's push is spent: Front Reach times the way from the hole's resting
// place to the farthest corner of a `width` by `height` frame
export const blastReach = (state: SimulationSettings, width: number, height: number) => {
  const x = state.blackHoleX * width
  const y = state.blackHoleY * height
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) * state.lightReach
}
// Seconds the world's light takes to run the reach; times the fronts (sampleBlast). From the frame's size alone, so the
// flight a field is made at has it before a frame is laid. No size yet (before the first resize): taken as a square
export const blastCrossing = (state: SimulationSettings, width: number, height: number) => width > 0 && height > 0
  ? blastReach(state, width, height) / lightAcross(Math.min(width, height))
  : blastReach(state, 1, 1) / lightAcross(1)
