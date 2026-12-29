// A supernova at the black hole's place, from one number: the Blast Clock (`blast`), seconds since the star exploded.
// - Light front: at the world's c, Light Crossing times as slow (1 the real thing), lighting dust as it passes.
// - Matter front: at Matter Speed of light's, or, while an exploding star is drawn (Exploding Star), where that star's own
//   forward shock is (matterRun), bending what lies under it and, with Births Field on, leaving the particle field behind it;
//   its push is spent at the blast's reach (Front Reach). It sweeps the field it overtakes out from the blast at Matter Push
//   of its own speed and holds what it swept as it slows (blastSweep in step_blast.ts), as a young remnant's swept shell does.
// - The core's light reddens away.
// - No time kept here: one clock, settings and frame size give one frame, so a film tracks the clock, Settings scrubs
//   it and a seek needs nothing kept.
import type { SimulationSettings } from './simulation_presets'
import { createSupernovaRun, supernovaRun, type SupernovaRun } from './supernova'
import { LIGHT_SPEED, REFERENCE_FPS, lightAcross } from './units'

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
  // How it came there, which says where it stood a while ago (matterAgo): where it left from, the clock's seconds since, the
  // power of them it has grown by, and where it stood till it left
  matterLeft: number
  matterSince: number
  matterPower: number
  matterStood: number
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
    matterLeft: 0,
    matterSince: 0,
    matterPower: 1,
    matterStood: 0,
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

// Seconds: a front that left no longer ago stands where it left (matterAgo)
export const LEAST_SINCE = 1e-4
// The run of an exploding star's shell, as matterRun last read it
const shell: SupernovaRun = createSupernovaRun()

/**
 * How far the front of the blast's matter has run by `clock` seconds of the Blast Clock, in seconds of the world's light at
 * the blast's distance: Matter Speed of the light front's run; while an exploding star is drawn its forward shock as it is
 * drawn (supernovaRun of supernova.ts), whose speed is the view's, so Matter Speed is not asked. Allocates nothing.
 */
export function matterRun (state: SimulationSettings, clock: number) {
  if (clock <= 0) return 0
  if (state.supernova > 0) return supernovaRun(state, clock, shell).reach / LIGHT_SPEED
  return clock * state.matterSpeed / state.lightCrossTime
}

/**
 * Where the matter front stood `late` seconds of the clock before this frame's, a share of the reach: what light that left a
 * place so much later than the blast's own shows of it there. The composite's twin of the same name is composite_show.ts's.
 */
export function matterAgo (blast: Readonly<Pick<BlastFrame, 'matterFront' | 'matterLeft' | 'matterSince' | 'matterPower' | 'matterStood'>>, late: number) {
  const gone = 1 - late / Math.max(blast.matterSince, LEAST_SINCE)
  return gone > 0 ? blast.matterLeft + (blast.matterFront - blast.matterLeft) * Math.pow(gone, blast.matterPower) : blast.matterStood
}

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
  const starred = exploded && state.supernova > 0
  frame.matterFront = matterRun(state, since) / crossing
  frame.matterLeft = starred ? shell.from / LIGHT_SPEED / crossing : 0
  frame.matterSince = starred ? shell.since : Math.max(since, 0)
  frame.matterPower = starred ? state.supernovaGrowth : 1
  frame.matterStood = starred ? shell.face / LIGHT_SPEED / crossing : 0
  frame.waveStrength = exploded ? Math.max(1 - frame.matterFront, 0) : 0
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
// and the matter front's sweep. `own` keeps how far the front had run at the step before. Allocates nothing
export function layBlastSweep (
  settings: BlastSwept, own: { matterRun: number }, blast: BlastFrame, hole: { x: number, y: number }, spawn: { radius: number },
  state: SimulationSettings, explosionReach: number, pivot: number, frameScale: number
) {
  // Births Field: the sphere round the blast grows on past the screen's edge until it holds the whole field
  {
    const front = state.blastBirth >= 0.5 ? blast.matterFront : Infinity
    const revealRadius = explosionReach * front
    const worldPerPixel = pivot / settings.focal
    // (from the middle of the birth disc, Spawn X and Spawn Y off the line of flight)
    const blastAside = Math.hypot((hole.x - settings.vanishX) * worldPerPixel - state.spawnX, (hole.y - settings.vanishY) * worldPerPixel + state.spawnY)
    const farthest = Math.hypot(blastAside + spawn.radius, Math.max(pivot, state.farZ - pivot))
    settings.revealRadius = revealRadius * worldPerPixel >= farthest ? Infinity : revealRadius
  }
  settings.revealX = hole.x
  settings.revealY = hole.y
  // Sweep (blastSweep in step_blast.ts): the front in scene units at the hole's depth, and its speed in light's over this step,
  // from where the last step left it, so two steps' sweeps meet whatever moves it: the clock at any pace, a shell that slows,
  // its size on a film's track. A step with none before starts it a step of the clock back; a clock run back sweeps
  // nothing, nor does a front past its reach
  {
    const seconds = frameScale / REFERENCE_FPS
    const now = matterRun(state, state.blast)
    const before = Number.isFinite(own.matterRun) ? own.matterRun : matterRun(state, state.blast - seconds)
    settings.blastSpeed = seconds > 0 && blast.matterFront < 1 ? Math.max(now - before, 0) / seconds : 0
    settings.blastPush = Math.min(state.matterPush * settings.blastSpeed, SWEPT_FASTEST)
    settings.blastFront = explosionReach * blast.matterFront * pivot / settings.focal
    if (frameScale > 0) own.matterRun = now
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
  waveLeft: number
  waveSince: number
  wavePower: number
  waveStood: number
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
  composite.waveLeft = blast.matterLeft * explosionReach * frontScale
  composite.waveSince = blast.matterSince
  composite.wavePower = blast.matterPower
  composite.waveStood = blast.matterStood * explosionReach * frontScale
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
