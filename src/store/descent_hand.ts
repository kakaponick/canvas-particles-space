// The hand on a camera that goes down into the hole (Descent): the wheel, the drag and the keys of the scene
// (particle_canvas.tsx) and the descent's panel (descent_panel.tsx) all move it from here. Down goes evenly along what the
// picture shows (descentDepth) to the deepest place that shows anything, and as the dark grows over the frame the camera
// tips up after the sky (lookKeeping), so no way down by hand ends in a black frame
import {
  darkEnds, descentDepth, descentEnd, descentLeast, distanceAt, isDescending, lookKeeping, skyMiddle
} from '../lib/descent_camera'
import { CAMERA_KEYS, homeChange } from '../lib/camera_keys'
import { SIMULATION_SETTING_SPECS } from '../lib/simulation_specs'
import { DEGREE } from '../lib/units'
import { useParticleStore, type ParticleState } from './particle_store'
import { cameraHome } from './preset_store'
import { byHand, holdStep, recordAs, sealStep } from './setting_history'
import { markUsed, useScenePointerStore } from './scene_pointer_store'

// Where a descent begins, Schwarzschild radii: the dark is 35 degrees across, all of it in the frame with the sky round it
export const DESCENT_FROM = 8
// The wheel's pixels to an e-fold of what is left of the way: about 25 notches from the start to the horizon
const WHEEL_DEPTH_PIXELS = 280
const PINCH_DEPTH_PIXELS = 190
// A spread of the fingers by e goes down by this many e-folds; a key and a press of the panel's buttons by this many
const SPREAD_DEPTH = 1.6
const KEY_DEPTH = 0.4
const FINE_KEY_DEPTH = 0.05
const KEY_LOOK = 5
const FINE_KEY_LOOK = 1
// The seconds the way left and the look left fall e times in as they go to where the hand sent them
const DEPTH_SECONDS = 0.12
const LOOK_SECONDS = 0.25
// Going by itself: e-folds a second, the seconds it gathers way in, and the e-folds before the end it slows over
const PLAY_PACE = 0.4
const PLAY_GATHERS = 1
const PLAY_SLOWS = 0.8
// The longest tick a frame counts, s: after a stall it does not leap
const TICK_MOST = 0.05
// A motion is over this near its end: e-folds, and degrees
const DEPTH_THERE = 1e-3
const LOOK_THERE = 0.05
// Turned about the vertical, the picture near straight up or down spins about its middle: a drag there turns it no more
// than this share's own way
const STEEP = 0.35
// A limit is said again after this long, ms
const SAID_FOR = 2400

type Look = 'free' | 'edge' | 'sky'
const LEFT_KEYS = [...CAMERA_KEYS, 'cameraSpin', 'cameraLookYaw', 'cameraLookPitch', 'nebula'] as const
type Left = Record<typeof LEFT_KEYS[number], number>

let frame = 0
let release: (() => void) | null = null
let tickAt = 0
let depth = 0
let goal = 0
// 1 going down by itself, -1 up, 0 where a hand sent it
let plays = 0
let playedFor = 0
let look: Look = 'free'
// The look and the turn the hand left, which the way back up returns to
let wantedLook = 0
let wantedTurn = 0
// What the hand wrote last: anything else in its place is another hand's, and the motion ends
const wrote = { cameraFall: NaN, cameraFallLook: NaN, cameraFallTurn: NaN }
const aim = { look: 0, turn: 0 }
let dragLook = 0
let dragTurn = 0
let left: Left | null = null
let lit = false
let saidAt = -Infinity

const settings = useParticleStore.getState
const write = (patch: Partial<ParticleState>) => byHand(() => useParticleStore.setState(patch))
const wrap = (degrees: number) => ((degrees + 180) % 360 + 360) % 360 - 180
const grain = (value: number, digits: number) => Number(value.toFixed(digits))
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
const tellPlays = (now: number) => {
  plays = now
  if (useScenePointerStore.getState().descentPlays !== now) useScenePointerStore.setState({ descentPlays: now })
}
function say (said: string, saidValue: string) {
  const now = performance.now()
  if (now - saidAt < SAID_FOR) return
  saidAt = now
  useScenePointerStore.setState(state => ({ said, saidValue, saidFor: SAID_FOR, spoken: true, told: state.told + 1 }))
}

// Half the frame along its own way up, which Roll lays over, degrees
function halfHeight () {
  const { innerWidth, innerHeight } = window
  const { cameraRoll, cameraZoom } = settings()
  const along = Math.abs(Math.cos(cameraRoll * DEGREE)) * innerHeight + Math.abs(Math.sin(cameraRoll * DEGREE)) * innerWidth
  return Math.atan(Math.min(along / Math.max(innerWidth, innerHeight, 1), 1) / cameraZoom) / DEGREE
}
// A way on the screen, right and down, as the picture has it before Roll turns it
function unrolled (right: number, down: number) {
  const roll = settings().cameraRoll * DEGREE
  return [right * Math.cos(roll) - down * Math.sin(roll), right * Math.sin(roll) + down * Math.cos(roll)] as const
}

// Where the camera should look from where it is, into `aim`: where the hand left it, tipped up as far as keeps the sky in
function aimLook (state: ParticleState) {
  aim.look = wantedLook
  aim.turn = wantedTurn
  if (look === 'sky') {
    skyMiddle(state, aim)
    return
  }
  const ends = darkEnds(state)
  if (ends !== ends) skyMiddle(state, aim)
  else aim.look = look === 'edge' ? ends : Math.max(wantedLook, lookKeeping(ends, halfHeight()))
}

/** Ends the descent's motion where it stands */
export function stopDescent () {
  if (frame) cancelAnimationFrame(frame)
  frame = 0
  release?.()
  release = null
  if (plays !== 0) tellPlays(0)
}

function writePlace (distance: number, share: number) {
  const state = settings()
  const { max } = SIMULATION_SETTING_SPECS.cameraFall
  wrote.cameraFall = Math.min(grain(distance, 5), max)
  aimLook({ ...state, cameraFall: wrote.cameraFall })
  const up = aim.look - state.cameraFallLook
  const round = wrap(aim.turn - state.cameraFallTurn)
  const there = Math.abs(up) < LOOK_THERE && Math.abs(round) < LOOK_THERE
  wrote.cameraFallLook = grain(there ? aim.look : state.cameraFallLook + up * share, 2)
  wrote.cameraFallTurn = grain(wrap(there ? aim.turn : state.cameraFallTurn + round * share), 2)
  if (wrote.cameraFall !== state.cameraFall || wrote.cameraFallLook !== state.cameraFallLook || wrote.cameraFallTurn !== state.cameraFallTurn) write({ ...wrote })
  return there || share >= 1
}

const moved = (state: ParticleState) =>
  state.cameraFall !== wrote.cameraFall || state.cameraFallLook !== wrote.cameraFallLook || state.cameraFallTurn !== wrote.cameraFallTurn

function tick (now: number) {
  frame = 0
  const state = settings()
  if (!isDescending(state) || moved(state)) {
    stopDescent()
    return
  }
  const seconds = Math.min(Math.max(now - tickAt, 0) / 1000, TICK_MOST)
  tickAt = now
  const end = descentEnd(state)
  const way = goal - depth
  if (plays !== 0) {
    playedFor += seconds
    const pace = PLAY_PACE * Math.min(playedFor / PLAY_GATHERS, 1) * Math.min(Math.abs(way) / PLAY_SLOWS + 0.05, 1)
    depth += Math.sign(way) * Math.min(pace * seconds, Math.abs(way))
  } else depth += way * -Math.expm1(-seconds / DEPTH_SECONDS)
  if (Math.abs(goal - depth) < DEPTH_THERE) depth = goal
  const looks = writePlace(distanceAt(depth, end), -Math.expm1(-seconds / LOOK_SECONDS))
  if (depth === goal && looks) {
    if (plays > 0) sayEnd(state)
    stopDescent()
  } else frame = requestAnimationFrame(tick)
}

function sayEnd (state: ParticleState) {
  if (state.cameraFallFree <= 0.5) say('Nothing can hover deeper', 'Free fall goes inside')
  else if (state.blackHoleSpin > 0) say('The second horizon', 'The view ends here')
  else say('The middle of the hole', '')
}

// Sends the camera to `to` e-folds of what is left of the way, by itself (`by` its way) or at the hand's pace
function send (to: number, by = 0) {
  const state = settings()
  const end = descentEnd(state)
  if (!frame) {
    depth = descentDepth(state.cameraFall, end)
    if (moved(state)) {
      // Another hand has been here: its look is the one to keep
      look = 'free'
      wantedLook = state.cameraFallLook
      wantedTurn = state.cameraFallTurn
    }
  }
  const least = descentDepth(descentLeast(end), end)
  const most = descentDepth(SIMULATION_SETTING_SPECS.cameraFall.max, end)
  goal = Math.min(Math.max(to, least), most)
  if (to < least - DEPTH_THERE && by === 0) sayEnd(state)
  if (plays !== by) tellPlays(by)
  playedFor = 0
  if (reduced() && by === 0) {
    depth = goal
    writePlace(distanceAt(depth, end), 1)
    stopDescent()
    return
  }
  if (frame) return
  wrote.cameraFall = state.cameraFall
  wrote.cameraFallLook = state.cameraFallLook
  wrote.cameraFallTurn = state.cameraFallTurn
  sealIfNew()
  release = holdStep()
  tickAt = performance.now()
  frame = requestAnimationFrame(tick)
}
// A motion after a pause is a step of the history of its own; one the wheel carries on is the same
let movedAt = -Infinity
function sealIfNew () {
  const now = performance.now()
  if (now - movedAt > 600) sealStep()
  movedAt = now
}

// Where a hand's next step goes from: where its last is going, but where the camera is while it goes by itself
const goalNow = () => frame ? (plays === 0 ? goal : depth) : descentDepth(settings().cameraFall, descentEnd(settings()))

/** The wheel over the scene: up goes down to the hole */
export function wheelDescent (pixels: number, pinch: boolean) {
  send(goalNow() + pixels / (pinch ? PINCH_DEPTH_PIXELS : WHEEL_DEPTH_PIXELS))
  markUsed('descend')
}

/** A key or a button: a step down (1) or up (-1) */
export function stepDescent (way: number, fine: boolean) {
  send(goalNow() - way * (fine ? FINE_KEY_DEPTH : KEY_DEPTH))
  markUsed('descend')
}

/** Two fingers spread `spread` times wider than the pinch began, at the distance `from` */
export function pinchDescent (from: number, spread: number) {
  const end = descentEnd(settings())
  send(descentDepth(from, end) - SPREAD_DEPTH * Math.log(spread))
  markUsed('descend')
}

/** The gauge's hand: straight to a depth (descentDepth) */
export const sendDescent = (to: number) => send(to)

/** Goes down by itself to the end of the view, or back up from there; stops where it is while it goes */
export function playDescent () {
  if (plays !== 0) {
    stopDescent()
    return
  }
  const state = settings()
  const end = descentEnd(state)
  const least = descentDepth(descentLeast(end), end)
  const down = descentDepth(state.cameraFall, end) > least + 0.05
  if (frame) stopDescent()
  send(down ? least : descentDepth(DESCENT_FROM, end), down ? 1 : -1)
  markUsed('descend')
}

/** Hovering, or free fall; hovering from inside begins again above where nothing hovers */
export function setFreeFall (free: boolean) {
  const state = settings()
  if (state.cameraFallFree > 0.5 === free) return
  stopDescent()
  const least = descentLeast(descentEnd(state, free))
  sealIfNew()
  write({ cameraFallFree: free ? 1 : 0, cameraFall: Math.max(state.cameraFall, least) })
  send(goalNow())
}

/** Looks at the hole, at the edge of its dark or at the sky, and keeps to it on the way */
export function lookInDescent (at: 'hole' | 'edge' | 'sky') {
  const state = settings()
  // The hand's own look from here, whatever stood
  wrote.cameraFall = state.cameraFall
  wrote.cameraFallLook = state.cameraFallLook
  wrote.cameraFallTurn = state.cameraFallTurn
  look = at === 'hole' ? 'free' : at
  wantedLook = 0
  wantedTurn = state.cameraFallTurn
  if (!frame) send(goalNow())
}

/** A drag on the scene looks round: the sky goes with the pointer */
export function pressLook () {
  stopDescent()
  const state = settings()
  dragLook = state.cameraFallLook
  dragTurn = state.cameraFallTurn
}
export function turnLook (up: number, right: number) {
  const { min, max } = SIMULATION_SETTING_SPECS.cameraFallLook
  look = 'free'
  wantedLook = grain(Math.min(Math.max(up, min), max), 2)
  wantedTurn = grain(wrap(right), 2)
  const state = settings()
  wrote.cameraFall = state.cameraFall
  wrote.cameraFallLook = wantedLook
  wrote.cameraFallTurn = wantedTurn
  if (wantedLook !== state.cameraFallLook || wantedTurn !== state.cameraFallTurn) write({ cameraFallLook: wantedLook, cameraFallTurn: wantedTurn })
  markUsed('gaze')
}
export function dragLookBy (across: number, along: number) {
  const [right, down] = unrolled(across, along)
  // Degrees a pixel at the middle of the frame, where the picture's focal length is half its long side
  const degrees = 2 / Math.max(window.innerWidth, window.innerHeight, 1) / settings().cameraZoom / DEGREE
  turnLook(dragLook + down * degrees, dragTurn - right * degrees / Math.max(Math.sin(dragLook * DEGREE), STEEP))
}
export const cancelLook = () => turnLook(dragLook, dragTurn)
export function stepLook (up: number, right: number, fine: boolean) {
  stopDescent()
  const by = fine ? FINE_KEY_LOOK : KEY_LOOK
  const state = settings()
  const [across, down] = unrolled(right * by, -up * by)
  turnLook(state.cameraFallLook - down, state.cameraFallTurn + across)
}

/** Whether there is a hole to go down to: none, a star and a planet in its stead have no way in */
export const hasHole = (state: Pick<ParticleState, 'blackHoleSize' | 'neutronStar' | 'planet'>) => state.blackHoleSize > 0 && state.neutronStar <= 0 && state.planet <= 0

const barren = (state: ParticleState) => state.nebula <= 0 && state.cosmicWeb <= 0 && state.plasma <= 0 && state.gridSky <= 0

/** Begins the descent from the side the camera stands on, looking at the hole, and lights a sky for it where only stars are */
export function enterDescent () {
  const state = settings()
  if (isDescending(state)) return
  if (!hasHole(state)) {
    say('No black hole to go down to', '')
    return
  }
  const before = {} as Left
  for (const key of LEFT_KEYS) before[key] = state[key]
  lit = barren(state)
  look = 'free'
  wantedLook = 0
  wantedTurn = 0
  recordAs('the way down into the hole', () => useParticleStore.setState({
    cameraFall: DESCENT_FROM, cameraFallFree: 0, cameraFallLook: 0, cameraFallTurn: 0,
    cameraZoom: 1, cameraX: 0, cameraY: 0, cameraRoll: 0, cameraLookYaw: 0, cameraLookPitch: 0, cameraSpin: 0,
    ...(lit ? { nebula: 1 } : {})
  }))
  wrote.cameraFall = DESCENT_FROM
  wrote.cameraFallLook = 0
  wrote.cameraFallTurn = 0
  left = before
}

/** Ends the descent: the view it began from again, or the preset's where it began from none */
export function leaveDescent () {
  const state = settings()
  stopDescent()
  const back: Partial<ParticleState> = left ? { ...left } : { ...homeChange(state, cameraHome()) }
  // A sky lit for the descent goes with it, unless a hand has changed it since
  if (lit && state.nebula === 1) back.nebula = 0
  else delete back.nebula
  recordAs('the way out of the hole', () => useParticleStore.setState({ ...back, cameraFall: 0 }))
}
export const toggleDescent = () => isDescending(settings()) ? leaveDescent() : enterDescent()

/** A sky with nothing but stars in it, which squeezed into a ring are specks on black, gets the Nebula */
export function lightSky () {
  if (!barren(settings())) return
  lit = true
  recordAs('the Nebula lit', () => useParticleStore.setState({ nebula: 1 }))
}

// A camera deeper than this falls into a sky that is a line, Schwarzschild radii
const FALLS_FROM = 0.3
/** Out of where nothing hovers and the frame is black: into free fall, or up to where a camera has a view */
export function rescueDescent (falls: boolean) {
  lightSky()
  if (falls) setFreeFall(true)
  const state = settings()
  const end = descentEnd(state)
  send(descentDepth(falls ? Math.max(state.cameraFall, FALLS_FROM, descentLeast(end)) : descentLeast(end), end))
  lookInDescent(falls ? 'edge' : 'sky')
}

// A descent left any other way (Home, a preset, a step back) has no view to go back to
useParticleStore.subscribe((state, previous) => {
  if (state.cameraFall !== previous.cameraFall && !isDescending(state)) {
    left = null
    lit = false
  }
})
