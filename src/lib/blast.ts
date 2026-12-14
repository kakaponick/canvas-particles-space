// A supernova at the black hole's place, read off one number: the Blast Clock (`blast`), seconds since the
// star exploded. Its light races outward at the world's speed of light, Light Cross Time times as slow (1 the
// real thing), lighting dust as it passes, while the ejected matter follows at Matter Speed of it, bending what
// lies under its front and, when Births Field is on, leaving the particle field behind it, its push spent at
// the blast's reach (Front Reach); the core's light reddens away. Nothing here keeps time of its own: the same
// clock, the same settings and the same frame's size give the same frame, so a film moves the clock along a
// track, the Settings panel scrubs it, and a seek needs nothing kept.
// The matter front takes along the field it overtakes, out from the blast at Matter Push of its own speed (the
// field's step, blastSweep in step_blast.ts): the matter it sweeps up moves on with it, as the swept shell of a
// young remnant does.
import type { SimulationSettings } from './simulation_presets'
import { REFERENCE_FPS, lightAcross } from './units'

// Every front is a share of the blast's reach: Front Reach times the distance from the explosion to the farthest
// screen corner
export interface BlastFrame {
  starGlow: number
  // Star radius as a share of the viewport's short side
  starRadius: number
  // Luminosity of the explosion as seen by the camera, in multiples of a full-white pixel
  sourcePower: number
  // Camera exposure: drops while the explosion is blinding, so nothing whites out
  exposure: number
  lightFront: number
  lightPower: number
  echoPower: number
  matterFront: number
  // The matter front's speed, in light's by the far camera's clock while the Blast Clock runs a second a second,
  // while it is out and short of its reach (0 otherwise)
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
  // How far the camera is jolted right now, CSS pixels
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

// A light fainter than this, in multiples of a full-white pixel, is under one step of the picture's 8 bits:
// it counts as none, so a blast that has faded costs the composite pass nothing
export const FADED = 0.002
// The most a swept particle is given, in light's speed: matter is slower than light, and Matter Speed's top is this
// (simulation_specs.ts); a front faster than light (Light Crossing below Matter Speed) is no matter's
export const SWEPT_FASTEST = 0.99

const progress = (t: number, start: number, duration: number) => Math.min(Math.max((t - start) / Math.max(duration, 0.0001), 0), 1)
const lit = (value: number) => value < FADED ? 0 : value

// `crossing` is the seconds the world's light takes to run the blast's reach (blastCrossing, below)
export function sampleBlast (state: SimulationSettings, crossing: number, frame: BlastFrame) {
  const since = state.blast
  const exploded = since > 0

  // The progenitor brightens as far as Star says; a film cuts it to 0 where the clock starts
  const charge = Math.min(Math.max(state.star, 0), 1)
  frame.starGlow = charge > 0 ? state.starPeakGlow * Math.pow(charge, state.starChargeEase) : 0
  frame.starRadius = state.starRadiusStart + state.starRadiusGrowth * charge

  // Light curve of the point source: a near-instant rise and a fast decline
  frame.sourcePower = exploded ? lit(progress(since, 0, state.glareRise) * state.glarePeak * Math.exp(-since / state.glareDecay)) : 0
  frame.exposure = 1 / (1 + state.exposureDip * frame.sourcePower)

  // Light and matter fronts: light at the world's c, Light Cross Time times as slow, matter at Matter Speed of it
  frame.lightFront = exploded ? since / (state.lightCrossTime * crossing) : 0
  frame.lightPower = exploded ? lit(state.lightPower * Math.exp(-since / state.lightPowerDecay)) : 0
  frame.echoPower = exploded ? lit(state.echoPower * Math.exp(-since / state.echoPowerDecay)) : 0
  frame.matterFront = frame.lightFront * state.matterSpeed
  frame.waveStrength = exploded ? Math.max(1 - frame.matterFront, 0) : 0
  // Its push is spent at its reach, as the rest of it is: none past it
  frame.frontSpeed = exploded && frame.matterFront < 1 ? state.matterSpeed / state.lightCrossTime : 0
  // The matter front lights the dust it strikes, less and less as it spreads
  frame.dustShock = state.dustShock * frame.waveStrength
  // The field is born behind the matter front only where the blast is told to bear it
  frame.reveal = state.blastBirth >= 0.5 ? Math.min(frame.matterFront, 1) : 1
  frame.speedBoost = exploded ? 1 + state.burstPeak * Math.pow(Math.max(1 - frame.matterFront, 0), state.burstCurve) : 1

  // The core: white-hot after the blast, then its light reddens and fades as it collapses
  frame.remnantGlow = exploded ? lit(progress(since, 0, state.remnantAt) * Math.exp(-Math.max(since - state.remnantAt, 0) / state.remnantDecay)) : 0
  frame.remnantRedshift = progress(since, state.remnantAt, state.redshiftDuration)

  // The blast punches the zoom in for an instant and jolts the camera
  frame.kick = exploded ? lit(state.cameraKick * Math.exp(-since / state.cameraKickDecay)) : 0
  frame.shake = exploded ? lit(state.shakeAmount * Math.exp(-since / state.shakeDecay)) : 0
  return frame
}

// What layBlastSweep writes of the step's numbers (StepSettings of particle_simulation.ts), and reads of them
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

// The blast's sphere a field it bears is revealed in and the sweep of its matter front, laid for the step each
// frame (advance's stage laySwirl in scene.ts): `own` keeps the Blast Clock the step before ran at. Allocates nothing
export function layBlastSweep (
  settings: BlastSwept, own: { blastClock: number }, blast: BlastFrame, hole: { x: number, y: number }, spawn: { radius: number },
  state: SimulationSettings, explosionReach: number, pivot: number, frameScale: number
) {
  // A blast that bears the field (Births Field) shows a sphere round the blast's place, which goes on
  // growing after its matter front has left the screen, until it holds the whole field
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
  // and its matter front takes along the field it overtakes (blastSweep in step_blast.ts), a sphere round the same
  // place, in scene units at the hole's depth, at Matter Push of the speed it moves at through this step: its own
  // by the Blast Clock's seconds, times the seconds of that clock the step's own second took (a film's slow motion
  // slows it; a step with none before takes a second a second, and a clock run back sweeps nothing)
  {
    const before = own.blastClock
    const pace = frameScale > 0 && Number.isFinite(before) ? Math.max((state.blast - before) * REFERENCE_FPS / frameScale, 0) : 1
    settings.blastSpeed = blast.frontSpeed * pace
    settings.blastPush = Math.min(state.matterPush * settings.blastSpeed, SWEPT_FASTEST)
    settings.blastFront = explosionReach * blast.matterFront * pivot / settings.focal
    if (frameScale > 0) own.blastClock = state.blast
  }
}

// What the blast as the camera sees it hands the composite (CompositeSettings of particle_renderer.ts holds it)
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
 * Lays the blast as the camera sees it, a stage of advance (scene.ts) calls it: at the black hole seen at
 * `centreX`, `centreY` (CSS pixels), its fronts as much larger as it stands nearer (`frontScale`), `blast` this
 * frame's (sampleBlast), `explosionReach` its fronts' reach and `light` the world's speed of light.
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

// What the composite is handed of the blast's dust and waves (CompositeSettings of particle_renderer.ts holds it)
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

/**
 * Lays the blast's dust drift, its wave's front and the remnant's glow on the composite: `explosionReach` the
 * front's reach in CSS pixels, `frontScale` the front's scale on the picture, `shortSide` CSS pixels.
 */
export function layBlastWaves (
  composite: BlastWavesLaid, blast: BlastFrame, state: SimulationSettings, reducedMotion: boolean,
  explosionReach: number, frontScale: number, shortSide: number
) {
  composite.dustDrift = reducedMotion ? 0 : state.dustDrift
  // The dust is read from where it was, so its picture moves the other way: the way the angle points,
  // on a screen whose y runs down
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

// How far a blast's fronts run before its matter's push is spent, CSS pixels: Front Reach times the way from
// the hole's resting place to the farthest corner of a frame `width` by `height`
export const blastReach = (state: SimulationSettings, width: number, height: number) => {
  const x = state.blackHoleX * width
  const y = state.blackHoleY * height
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) * state.lightReach
}
// The seconds the world's light takes to run it, which times the blast's fronts (sampleBlast): from the
// frame's size alone, so the flight a field is made at has it before a frame is laid. A frame of no size yet,
// before its first resize, is taken as a square
export const blastCrossing = (state: SimulationSettings, width: number, height: number) => width > 0 && height > 0
  ? blastReach(state, width, height) / lightAcross(Math.min(width, height))
  : blastReach(state, 1, 1) / lightAcross(1)
