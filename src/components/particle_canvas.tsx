import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useParticleStore } from '../store/particle_store'
import { frameSeconds } from '../lib/particle_simulation'
import { DEGREE, EARTH_KM, REFERENCE_FPS } from '../lib/units'
import { getRenderingContext } from '../lib/particle_renderer'
import { NEEDS_WEBGL2 } from '../lib/gl_program'
import { createScene, type Scene, type SceneInput, type ZoomSeen } from '../lib/scene'
import { watchDeviceTilt } from '../lib/device_tilt'
import { sceneHooks, type SceneStood } from '../lib/scene_hooks'
import { readStill, type SceneStill } from '../lib/scene_still'
import { createOpening, openingControl } from '../lib/opening'
import { TITLE_DRAWN_KEYS, titleStyleOf } from '../lib/title_life'
import { renderTitleSprite, waitForTitleFont } from '../lib/title_draw'
import type { TitleSprite } from '../lib/title_sprite'
import { createSpeedDial, dialTurns, turnSpeedDial } from '../lib/base_speed'
import { createScroller, tickSeconds, wheelTurn } from '../lib/scroll_motion'
import { createFramePacer, pacedFrameMs } from '../lib/frame_pacing'
import { randomSeed } from '../lib/random'
import {
  cameraKeyChange, describeCamera, describeSlide, framesHole, holeKeyOf, homeChange, slideChange, slideOf, viewAngles, viewOf, descends, CAMERA_KEYS, DESCENT_KEYS,
  groundStep, GROUND_KEY_PIXELS, TURN_DEGREES, HOLE_KEY_STEPS, CAMERA_KEY_SHORTCUTS, VIEW_NAMES, type CameraKey, type Slide
} from '../lib/camera_keys'
import {
  FINE_TURN_GRAIN, fitLook, fitMove, fitTurn, fitZoom, lookHolding, lookTurn, pairLook, panFor, pictureAt, uprightAt, wrapDegrees, zoomToward, type Across, type Pan
} from '../lib/camera_hand'
import { isDescending } from '../lib/descent_camera'
import { SIMULATION_SETTING_KEYS } from '../lib/simulation_presets'
import { SIMULATION_SETTING_SPECS } from '../lib/simulation_specs'
import { axisLaid, cameraTurn, orbitShift, secondOnScreen, type AxisSeen, type HoleOnScreen } from '../lib/camera_pose'
import {
  alongRail, axisKeys, createHandles, firstOnScreen, handleAt, layHandles, leanBy, planetAtCentre, AXIS_AT_CAMERA, HANDLE_SLOP, HANDLE_SLOP_TOUCH, type AxisKeys, type Handle
} from '../lib/hole_handles'
import { createStartSeen, offRim } from '../lib/start_sight'
import { NOTHING_FLIES, NOTHING_PLACED, capital, fliesRound, fullNameOf, placeMoves, placedOf, steadOf, whyNoHole } from '../lib/stead_words'
import KeysHelp from './keys_help'
import { markUsed, sayOverScene, sayValues, sayWords, sceneHand, sceneSeen, useScenePointerStore, type SaidValue, type ViewSide } from '../store/scene_pointer_store'
import { useHistory, byHand, holdStep, lastStep, recordAs, sealStep, undo, viewAgain, viewBack } from '../store/setting_history'
import {
  cancelLook, dragLookBy, leaveDescent, lookBy, lookInDescent, pinchDescent, playDescent, pressLook, scrollLook, stepDescent, stepLook, stopDescent, toggleDescent,
  wheelDescent
} from '../store/descent_hand'
import { HAND_NAMES, formatPace } from '../lib/hand_names'
import { hushMenu } from '../lib/drag_cancel'
import { easeMs, easeShare, moveSize, placeBetween, turnSize } from '../lib/camera_ease'
import { wheelPace } from '../lib/value_scroll'
import { HAND, HAND_PACE, useWorkspace } from '../store/workspace_store'
import { useFilmStore } from '../store/film_store'
import { afterFilm } from '../lib/film_first'
import { opensOnFilm } from '../lib/film_page'
import { cameraHome } from '../store/preset_store'
import { actsNow } from '../store/setting_inert'
import type { GroundUnderHand } from '../lib/earth'
import { createEarthLoad } from '../lib/earth_load'
import { steadDepth, steadRim } from '../lib/hole_stead'
import { bodyInStead, globeAlone, wearsMap } from '../lib/star_system'
import { readPlanetMap } from '../lib/planet_map'
import { readMagnetosphereTable, showsTwistedStar } from '../lib/magnetosphere_load'
import { readRemnantTable } from '../lib/remnant_load'
import { readSmaaTables } from '../lib/smaa_load'
import { readMergerPhases } from '../lib/merger_load'
import { drawnInLook, shapeLookKey } from '../lib/shape_spec'
import { setShapeProblem } from '../store/shape_problem_store'
import { createPastPace, followPast } from '../lib/past_pace'
import { usePastStore } from '../store/past_store'
import SceneLoading, { type ProgramsCount } from './controls/scene_loading'
import { holdPreparing, startSceneLoad } from '../store/scene_loads_store'
import { withSystemHeld } from '../store/system_hold'
import { createLoopRunner, loopSeen, readLoops, withoutLoops } from '../lib/knob_loops'
import { useOpeningChoice } from '../store/opening_store'
import { createTitleRunner } from '../store/title_run_store'
import { settingName } from '../lib/setting_names'

// The camera's settings each move of the hand writes, which it takes from the loops that lead them (takeFromLoops), and the
// grain they are left on, degrees or radii, too fine to be seen as a step
const TURNED_KEYS = ['cameraYaw', 'cameraPitch', 'cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn', 'cameraSpin'] as const
const SLID_KEYS = ['cameraMoveRight', 'cameraMoveUp'] as const
const START_KEYS = ['spawnX', 'spawnY', 'spawnRadius'] as const
const ZOOMED_KEYS = ['cameraZoom', 'cameraX', 'cameraY', 'cameraMoveIn', 'cameraRoll'] as const
const LOOP_GRAIN = 1e4

// What the hand on the scene writes into the store: where it puts the camera is a step of the view's own
// history, apart from the settings' (setting_history.ts, byHand)
const writeByHand = (patch: Parameters<typeof useParticleStore.setState>[0]) => byHand(() => useParticleStore.setState(patch))

// How long the words wait for their face; one that is not ready by then is swapped in later
const TITLE_FONT_TIMEOUT_MS = 700

// What a shape that is no words was made in: no look of the title changes it
const ANY_LOOK = '*'
// The shapes the page remembers the look of past those the scene keeps, before it forgets the rest
const SHAPES_REMEMBERED = 48
// A shape that could not be made is asked again after this, ms: a picture's network may come back
const SHAPE_RETRY_MS = 30_000
// A shape the page's own settings write names its picture by its address
const NO_URLS: Record<string, string> = {}

// rAF timestamps jitter; a frame this close to its slot still counts as on time
const FRAME_SLOT_TOLERANCE_MS = 1
const FPS_SAMPLE_MS = 500
// A past the page carries is told over the scene once it has lasted this long, ms (scene_waits.tsx): the
// defaults' first field, or a field a slider grows, is through in a moment not worth a word
const PAST_TOLD_AFTER_MS = 500
// How often the line is told how far the past has come once it shows, ms: React draws it again each time
const PAST_TOLD_EVERY_MS = 250
// A frame of the past places newborn on the main thread (scene.settle) for about this long, ms, half a 60 Hz
// frame: its work is sized from what the last slice took a unit of it, growing at most twice a frame, within
// PLACE_WORK_LEAST and PLACE_WORK_MOST of the law's evaluations (field_feedback.ts). Frame time sets them
const PLACE_SLICE_MS = 8
const PLACE_WORK_LEAST = 2_000
const PLACE_WORK_MOST = 10_000_000

// Device pixels drawn per frame are capped, so HiDPI and 4K screens stay within the GPU's means
const PIXEL_BUDGET = 4_500_000
const MAX_PIXEL_RATIO = 2

// A touch this close to where the black hole is drawn picks it up, CSS pixels, or within this many of its
// shadow's radii when that is larger: a fingertip covers more than the hole's edge
const MIN_TOUCH_GRAB_RADIUS = 48
const TOUCH_GRAB_SHADOWS = 2.2
// An anchored black hole is picked up by a mouse or pen press this close to where it is drawn, or within this
// many of its shadow's radii when that is larger
const MIN_MOUSE_GRAB_RADIUS = 24
const MOUSE_GRAB_SHADOWS = 1.5
// A press becomes a drag once the pointer moves this far, CSS pixels; less is still a click or a tap. A
// finger wanders further than a mouse
const MOUSE_DRAG_THRESHOLD = 4
const TOUCH_DRAG_THRESHOLD = 10
// Two clicks or taps this close in time, ms, and place, CSS pixels, are a double
const DOUBLE_MS = 400
const DOUBLE_SLOP = 24
// The mouse's travel over the scene, CSS pixels, by which the visitor has found that the hole follows it
const MOVE_FOUND = 120
// The wheel zooms the camera by e^(-pixels / this) for the wheel's pixels: a quarter more a notch. A trackpad's
// pinch, which the browser sends as the wheel with Ctrl, sends fewer pixels to a spread of the fingers
const WHEEL_ZOOM_PIXELS = 450
const PINCH_ZOOM_PIXELS = 300
// Alt with the wheel sizes the hole by e^(-pixels / this), and the square brackets by so many percent of the
// frame's short side, with Shift the fine step; the hand never sizes it below this, which would lose it
const WHEEL_SIZE_PIXELS = 600
const SIZE_KEY = 0.5
const FINE_SIZE_KEY = 0.1
const SMALLEST_HAND_SIZE = 0.5
// A menu the system asks for this soon after the right button lifted is that button's own, ms
const RIGHT_UP_MS = 500
// W A S D move the hole this share of the frame's short side on the screen, with Shift the fine share
const HOLE_KEY_SHARE = 0.02
const FINE_HOLE_KEY_SHARE = 0.004
// Page Down and Page Up change the speed as this many pixels of the wheel down and up do
const SPEED_KEY_PIXELS = 100
// A drag across the scene circles the camera around the black hole by this many degrees a pixel, times
// the viewer's own pace (workspace_store.ts)
const ORBIT_DEGREES_PER_PIXEL = 0.3
// A press within this many CSS pixels of an anchored hole's shadow edge sizes it, on a shadow drawn at least
// this large: a smaller one is all edge, and is picked up
const EDGE_SLOP = 5
const EDGE_LEAST_RADIUS = 12
// A carried hole holds on to the frame's middle lines within this many CSS pixels of them
const SNAP_SLOP = 8
// A finger resting this long without passing its slop opens the scene's menu, ms: the system's own long press
const LONG_PRESS_MS = 500
// Two fingers twist this far, degrees, before they roll the camera, so a pinch's own wobble rolls nothing;
// the roll is written on a tenth of a degree, the hand's grain
const TWIST_STARTS = 8
const ROLL_GRAIN = 10
// A double click or tap zooms by this toward the point it was on
const DOUBLE_ZOOM = 2
// F frames the hole at the zoom where its shadow's radius is this share of the frame's short side: five
// shadow radii from its middle to the short side's edge, room for the photon ring, the disc's inner edge and
// the light bent most round it, which the eye reads the hole by
const FRAME_SHADOW_SHARE = 0.1
// The wheel backs the camera off until the hole's shadow is this small, CSS pixels of its radius: farther
// off the picture stops changing but for emptying
const FARTHEST_SHADOW_PX = 2
// A turn let go glides on, its pace falling e times in this many seconds, so a flick of 600 degrees a second
// has settled within half a second; only from this pace, degrees a second, of a pointer that moved within
// GLIDE_FRESH_MS of its lift (one held still first stays put); it ends once the way left is under
// GLIDE_LEFT_LEAST degrees, half the hand's grain of a turn
const GLIDE_SECONDS = 0.08
const GLIDE_FROM = 30
const GLIDE_FRESH_MS = 60
const GLIDE_LEFT_LEAST = 0.05
// A drag's pace is smoothed over its moves by this share of the newest, so one uneven move does not throw a glide
const PACE_SMOOTHING = 0.5
// A limit said stands this long before the numbers a move says come back, ms: the line's own time for it;
// the camera's farthest, which says the way back too, twice as long
const LIMIT_STANDS_MS = 1200
const WAY_BACK_STANDS_MS = 2400
// A long drag of the mouse takes the pointer's lock once the pointer is this near the window's edge, CSS pixels:
// the last pixel a pointer held by the screen's edge can stand on
const LOCK_EDGE = 1
// The handles a finger's tap on the hole shows stay this long after it last touched them, ms
const TOUCH_HANDLES_MS = 5000
// The hand writes the second hole's Distance finer than its slider's step, a hundredth of a radius, so the hole
// stays under the pointer (camera_hand.ts, the camera's grains); Orbit Phase on its slider's own tenth of a degree
const DISTANCE_GRAIN = 100
// What the steps of the drags that move two settings at once are called (writeDrag)
const AXIS_STEP = 'the spin\'s axis'
const PLANET_AXIS_STEP = 'the planet\'s axis'
const SECOND_STEP = 'the second hole\'s place'
const START_STEP = 'the start of the particles'
// The knob of a start outside the frame stands this far inside its edge, CSS pixels, as the arrow to a hole does
const START_INSET = 28
// The start's disc stands over the scene this long after its rows last moved it, ms
const START_PEEK_MS = 1200
// A key moves the start by this share of Field Depth, some 10 px of a 1080p frame, and by a fifth of it with Shift; it
// widens or narrows it by this share of itself
const START_KEY_SHARE = 0.01
const START_KEY_WIDER = 1.1
const START_KEY_WIDER_FINE = 1.02
// A fine pointer is a mouse's: its words name keys, a coarse one's the buttons over the scene
const coarsePointer = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
// A value on its slider's step, inside its range
const onStep = (value: number, spec: { min: number, max: number, step: number }) =>
  Math.min(Math.max(Number((Math.round(value / spec.step) * spec.step).toFixed(6)), spec.min), spec.max)
// A browser gives the pointer's lock again only so long after its user took it back with Escape, ms (Chrome: 1 250)
const RELOCK_MS = 1300
// Under Mouse Look a press lifted this soon is a click, which frees the mouse; a longer one is a hold, ms
const LOOK_CLICK_MS = 400
// A turn of the wheel this long after the last is a gesture of its own, ms, which says a limit once again
const WHEEL_PAUSE_MS = 300
// A move held at its slider's end differs from the one asked for by more than the hand's grain (half of
// 0.01 radius); the reach pushed past an end, by more than rounding
const MOVE_END_SLACK = 0.006
const REACH_SLACK = 1e-3
// The camera's settings the view's ease moves, at rest
const NO_EASE = Object.fromEntries(CAMERA_KEYS.map(key => [key, 0])) as Record<CameraKey, number>
// The settings the title's words are drawn from: when one changes, they are drawn again
const TITLE_KEYS = ['titleText', ...TITLE_DRAWN_KEYS] as const
// How long after the scene is up the small programs an effect builds on first use start compiling
// (scene.prepare): past the opening's first seconds, so they do not take the driver's threads while it plays
const PREPARE_DELAY_MS = 8000
// How often the page asks prepare again until it says every program it starts is started
const PREPARE_AGAIN_MS = 1000
// How long the page waits, after its context went, for the browser to give it back before it asks whether the
// browser still gives the site WebGL at all: Chrome tries a restore about a second after the loss, and for a
// site it has blocked gives none back and tells the lost context nothing
const RESTORE_WAIT_MS = 3000
// How often the page asks whether a part its settings turn on still waits for the driver (scene.compiling),
// for the line that says so (scene_waits.tsx): a timer's, not a frame's
const COMPILING_ASKED_MS = 500
// How long a scene that stands still waits before it draws its picture again with a program the driver was compiling
const STILL_AGAIN_MS = 100
// What that line names each load by
const LOAD_NAMES = {
  planet: 'the planet\'s map',
  earth: 'the Earth\'s maps',
  magnetosphere: 'the neutron star\'s magnetic field',
  merger: 'the black hole merger'
} as const
// A shape's words as that line quotes them are cut to this many letters
const SHAPE_WORDS_MOST = 24

// What that line names a shape by: its words, or what it is drawn from
function shapeName (written: string) {
  if (!drawnInLook(written)) return written.trim().startsWith('image:') ? 'the shape\'s picture' : 'the shape'
  const words = written.trim().replace(/^text:/, '').replace(/\s+/g, ' ').trim()
  return `the shape “${words.length > SHAPE_WORDS_MOST ? `${words.slice(0, SHAPE_WORDS_MOST).trimEnd()}…` : words}”`
}
// The scene's programs as the page first renders, before the driver is asked how far it is
const NOTHING_BUILT: ProgramsCount = { done: 0, total: 0 }
// What the canvas is, for a screen reader and for an agent that reads the page instead of seeing it
const SCENE_LABEL = 'Particles flying through space around a black hole that bends their light. To script the scene, open the page with ?agent and call space.help().'

function getRenderScale (width: number, height: number) {
  const budgetScale = Math.sqrt(PIXEL_BUDGET / Math.max(width * height, 1))
  return Math.max(0.5, Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO, budgetScale))
}

// The page's side of the scene (scene.ts): the animation loop and its clock, the frame rate cap, the
// particle budget, pointer and touch input, and what the loop publishes to the stores
function ParticleCanvas () {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const statusRef = useRef<HTMLParagraphElement>(null)
  const keysHelpId = useId()
  // Why the scene cannot be shown, in words for the viewer: the browser's where it gave no context
  // (webgl2Context), what helps where the scene's programs did not build
  const [unsupported, setUnsupported] = useState<string | null>(null)
  // How far the driver is with the scene's programs until the renderer is made, null from then on
  const [building, setBuilding] = useState<ProgramsCount | null>(NOTHING_BUILT)
  // The film mode stands in front of the scene: it is then no stop for the Tab key
  const covered = useFilmStore(state => state.open)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const initialState = useParticleStore.getState()
    // What the scene draws a frame from: the store as it is, read again for every frame, with the opening's
    // values over it while the opening plays
    const input: SceneInput = {
      settings: initialState,
      reducedMotion: motionQuery.matches,
      // The viewer's tilt of a phone, for Tilt Parallax; the scene holds the sky still with reduced motion
      tilt: { x: 0, y: 0 },
      filmed: false
    }
    // The opening (opening.ts): the film films/opening over the page's own settings. With reduced motion
    // there is none, and the scene is there as it stands
    const opening = createOpening(useOpeningChoice.getState)
    // The sliders a loop leads round (knob_loops.ts), laid over the page's own settings; the store holds where each starts
    const loopShares: Record<string, number> = {}
    const leadLoops = createLoopRunner<typeof initialState>(loopShares)
    // The title played by the hand (title_run_store.ts), laid over them the same way
    const leadTitle = createTitleRunner<typeof initialState>()
    // Nor in development or on a page that plays a film inside its scene (?live=): the operator's screen
    // (scripts/screen.mjs) reloads the page on every save, and the opening would play each time. ?opening in
    // the address brings it back, and so do window.space.opening.replay() and Play in the Intro card, whose switch says
    // whether it plays at a load at all
    const address = new URLSearchParams(window.location.search)
    if (motionQuery.matches || !useOpeningChoice.getState().plays || ((import.meta.env.DEV || address.has('live')) && !address.has('opening'))) opening.skip()
    // Whether the field settles as it is shown (Settle Field First off), and whether it is to be made anew for that switch
    // moved, which the next frame of the loop does
    input.unsettled = !useParticleStore.getState().settleField
    let fieldRenewed = false
    // Whether the scene came up before its field's step was compiled: the field is born once it is (settleField)
    let fieldOwed = false
    // The scene is handed over once it is up (awaitPrograms): the controls over the scene come with the
    // picture they move and never before it, a skip asked while it is still being built as well
    let skipAsked = opening.ready
    const stopTilt = watchDeviceTilt(tilt => {
      input.tilt.x = tilt.x
      input.tilt.y = tilt.y
    })

    const canvasGl = getRenderingContext(canvas)
    if (typeof canvasGl === 'string') {
      stopTilt()
      setUnsupported(canvasGl)
      return
    }
    // (a page that opens on a film starts its scene's programs after it: afterFilm)
    const scene: Scene = createScene(canvasGl, randomSeed(), input, opensOnFilm(), true)
    const { hole, pointer } = scene

    let disposed = false
    let resizeFrameId = 0

    // The viewer's hand on the scene, which nothing else renders: one gesture at a time, from the press of its
    // first pointer on the scene to its lift (docs/ux_scene.md). It is the canvas's alone:
    // the canvas captures the pointer it was pressed with, so a gesture never starts or ends on the UI over it,
    // and a press on the UI never reaches the scene
    //   hole   the press picked up the black hole, which a drag carries
    //   size   a mouse or pen pressed on an anchored hole's edge: a drag sizes the hole so its edge follows
    //   orbit  the left button or a finger, away from the hole: a drag circles the camera round the hole
    //   slide  the right or the middle button, or the left with Shift away from the hole: a drag slides the
    //          view, the camera moving across its own axes. Not dragged, the right button opens the scene's menu
    //          and the middle one puts the camera back
    //   pinch  two fingers: their spread zooms the camera about the point between them, which they carry, and
    //          their twist rolls it
    //   axis   the press took the tip of the spin's axis, a handle on the hole: a drag lays Spin Axis and Spin Tilt
    //   depth  the press took the knob of the hole's depth: a drag along its rail lays Depth
    //   start  the press took the middle of the disc the flight begins in, while it is placed: a drag lays Spawn X and Spawn Y
    //   spread the press took that disc's rim: a drag lays Spawn Radius
    //   second the press picked up the second hole, which a drag carries in the pair's plane (Distance, Orbit Phase)
    //   spent  the gesture is over (Escape, a menu, or a pinch's first finger lifted) and waits for its pointers to lift
    let gesture: 'none' | 'hole' | 'size' | 'orbit' | 'slide' | 'pinch' | 'axis' | 'depth' | 'start' | 'spread' | 'second' | 'gaze' | 'spent' = 'none'
    // The pointer that pressed, how it pressed (its type and, of a mouse or pen, its button: 0 the left, 1 the
    // middle, 2 the right), where, and whether it has moved past the slop
    let gestureId = -1
    let gestureType = 'mouse'
    let gestureButton = 0
    let pressX = 0
    let pressY = 0
    let dragged = false
    // What the gesture has said once and says no more: a limit it met. Until `quietUntil`
    // (performance.now()) a limit said stands, and the numbers a move would say wait
    let limitSaid = ''
    let quietUntil = 0
    // Where on the black hole it was grabbed, on the screen, so it does not jump to the pointer
    let grabOffsetX = 0
    let grabOffsetY = 0
    // Where the hole headed before it was picked up, and whether a hand held it: Escape puts it back there
    let holeFromX = 0
    let holeFromY = 0
    let holeFromHeld = false
    // A carried hole holds on to the frame's middle lines across and down: whether it does now
    let snappedX = false
    let snappedY = false
    // The pointer's lock a long drag of the mouse takes at the window's edge (askLock): asked for this gesture,
    // asked and not yet answered, held by the canvas, being given back by the page itself, and where the pointer
    // would stand had it gone on past the edge, which the moves it reports while locked add up to
    let lockAsked = false
    let lockPending = false
    let locked = false
    let lockGiving = false
    let lockX = 0
    let lockY = 0
    // The handles on the hole (hole_handles.ts): whether they are on show, which a frame then tells the marks,
    // whether a finger's tap showed them and the timer that puts them away, the handle a resting mouse was last
    // on; the spin's axis and the depth at a press on one, the side of the hole the axis's tip was on, and how
    // far along its rail the press was
    let handlesShown = false
    let touchHandles = false
    let touchHandlesId = 0
    let hotHandle: Handle = ''
    let tiltFrom = 0
    let axisFrom = 0
    let axisNear = true
    let depthFrom = 0
    let railFrom = 0
    // The disc the flight begins in (start_sight.ts): whether the hand places it, whether its rows moved it a moment ago
    // and the timer that ends that, whether it is on show, its knob; where it stood at a press on it, how wide, and how
    // far from its middle the press on its rim was, scene units
    let placing = useScenePointerStore.getState().placing
    let peekId = 0
    let startShown = false
    let knobX = 0
    let knobY = 0
    let startFromX = 0
    let startFromY = 0
    let spreadFrom = 0
    let spreadAt = 1
    const startSeen = createStartSeen()
    const startPlace = { x: 0, y: 0 }
    // The second hole: whether a frame tells the marks where it is, its Distance and Orbit Phase at the press
    // that picked it up, and the frame that holds it under a resting pointer while the pair turns
    let secondShown = false
    let distanceFrom = 0
    let phaseFrom = 0
    let holdSecondId = 0
    // The step a drag of two settings has made so far (writeDrag)
    let dragStep: ReturnType<typeof lastStep> = null
    // The hole's size at a press on its edge, and how far from its middle the press was
    let sizeFrom = 0
    let edgeX = 0
    let edgeY = 0
    let edgeFrom = 1
    // The camera at the press, for a drag and for Escape: its angles, Auto Orbit, its pan, its move across
    // its own axes
    let orbitFromYaw = 0
    let orbitFromPitch = 0
    let spinFrom = 0
    let panFromX = 0
    let panFromY = 0
    let slideFromRight = 0
    let slideFromUp = 0
    let slideFromIn = 0
    let rollFrom = 0
    // A turn of the camera round the hole (beginTurn): the angle Auto Orbit has added to Orbit Angle, degrees,
    // the hole's place from the point the camera circles, radii (orbitShift of camera_pose.ts), and the pace
    // and the way of a drag, the viewer's own (workspace_store.ts)
    let turnSpin = 0
    let turnAtX = 0
    let turnAtY = 0
    let orbitRate = ORBIT_DEGREES_PER_PIXEL
    let orbitFlip = 1
    // The way round a drag across turns the camera: the other way while it stands upside down (uprightAt)
    let orbitAcross = 1
    // The angles a drag asks for, before they are brought round, and how fast they go, degrees a second,
    // smoothed, and when the pointer last moved: a turn let go while it moves glides on
    let askedYaw = 0
    let askedPitch = 0
    let yawPace = 0
    let pitchPace = 0
    let movedAt = 0
    // The pixels a radius of a slide's move is drawn in (readSlideUnit)
    let slideUnit = 1
    // The second finger of a pinch, where each finger is now, the spread, zoom and twist it began at, and
    // the twist from which it rolls the camera (NaN until it passes TWIST_STARTS)
    let pinchId = -1
    let firstX = 0
    let firstY = 0
    let secondX = 0
    let secondY = 0
    let pinchFrom = 1
    // The descent's distance as two fingers came down on it; 0 where they zoom the scene's own camera
    let pinchFall = 0
    let zoomFrom = 1
    let twistFrom = 0
    let rollingFrom = NaN
    // A finger resting on the scene opens its menu after LONG_PRESS_MS: the timer
    let longPressId = 0
    // The last click or tap that did not drag, for a double: when, where, and the step its click made, which
    // the double takes back
    let tapTime = -Infinity
    let tapX = 0
    let tapY = 0
    let tapStep: ReturnType<typeof lastStep> = null
    // When the right button last lifted, or a finger's long press opened the menu, for the menu the system asks
    // for after it
    let rightUpAt = -Infinity
    // The mouse's travel over the scene, until the visitor has found that the hole follows it
    let travelled = 0
    let travelX = NaN
    let travelY = NaN
    // Where a mouse rests on the scene with no gesture, for the cursor when Shift goes down or up
    let hovering = false
    let hoverX = 0
    let hoverY = 0
    // Mouse Look (takeMouse): whether it has the mouse, or has asked for it and not been answered; when the browser last took
    // the mouse back and the timer that asks again; the two angles finer than they are written, and as they were last
    // written; and what closes its step of the view's history
    let looking = false
    let lookAsked = false
    let lookTakenAt = -Infinity
    let lookAgainId = 0
    const lookAt = { cameraYaw: 0, cameraPitch: 0 }
    const lookWrote = { cameraYaw: NaN, cameraPitch: NaN, cameraSpin: 0 }
    let lookRelease: (() => void) | null = null
    // A button held under Mouse Look: when it was pressed, whether the wheel has turned the pace since, and the pace finer than it is written
    let lookPress: { at: number, paced: boolean, pace: number } | null = null
    // The reach the wheel heads for, the frame its tween runs in, when it last ran and the reach it last wrote:
    // a zoom or a move in that stands elsewhere was moved by another hand, and the tween ends. The reach is
    // the zoom above 1; below 1 the camera backs off along its line of sight, the distance of its
    // move in at 0 over its distance now (reachOf), from the move in it had before (`reachIn`)
    let zoomGoal = 1
    let zoomTweenId = 0
    let zoomTweenAt = 0
    let zoomWrote = NaN
    let inWrote = NaN
    let reachIn = 0
    // Whether the reach backs the camera off below 1 (with a hole to give the radius), the reach last written,
    // and when the wheel last turned
    let reaching = false
    let reachWrote = 1
    let wheelAt = -Infinity
    // The hole's size the wheel turns, kept finer than the slider's step so a slow turn still moves it
    let handSize = NaN
    // Where the wheel's slide has the camera across its own axes, finer than the settings' grain
    const slid = { right: NaN, up: NaN }
    // The loops as a turn of the camera or a slide began, which Escape brings back with the view
    let loopsFrom = ''
    let canvasCursor = ''
    // The view's ease (startEase): what it eases (the camera's settings to `easeTo`, a turn round the hole), the
    // frame it runs in, when it began and how long it lasts, what it writes with, how far the hole is at Move In 0, and the step it holds open
    let easeKind: 'none' | 'set' | 'turn' = 'none'
    let easeId = 0
    let easeAt = 0
    let easeLasts = 0
    let easeWrite: (place: Record<CameraKey, number>) => void = writeByHand
    let easeFar = 0
    // A view of the history was asked for and `easeTo` is where it stands, reached or not (easeView)
    let viewAsked = false
    let easeWrote = false
    let easeRelease: (() => void) | null = null
    let easeYawFrom = 0
    let easeYawBy = 0
    let easePitchFrom = 0
    let easePitchTo = 0
    // The glide of a turn let go while it moved: the frame it runs in, when it last ran, the step it holds
    let glideId = 0
    let glideAt = 0
    let glideRelease: (() => void) | null = null
    // Where the last frame drew the hole, and where its spring heads to put it under the pointer: scratch.
    // `holeTold` is what the frame tells whoever draws over the scene (sceneSeen)
    const holeSeen: HoleOnScreen = { x: 0, y: 0, radius: 0 }
    const holeTold: HoleOnScreen = { x: 0, y: 0, radius: 0 }
    // The second hole and the handles the same way: for the pointer, and what a frame tells the marks
    const secondSeen: HoleOnScreen = { x: 0, y: 0, radius: 0 }
    const secondTold: HoleOnScreen = { x: 0, y: 0, radius: 0 }
    const handles = createHandles()
    const handlesTold = createHandles()
    const axisScratch: AxisSeen = { x: 0, y: 0, toward: 0 }
    const axisToldScratch: AxisSeen = { x: 0, y: 0, toward: 0 }
    const axisSet = { spinTilt: 0, spinAxis: 0 }
    const placed = { distance: 0, phase: 0, gap: 0 }
    const heading = { x: 0, y: 0 }
    // Where the last frame laid its zoom: scratch. The point of the picture a zoom holds and where on the
    // screen it holds it; the look being laid, a pair's part of it, and what the hand writes of it
    // How the ground goes under the hand where the camera flies round the Earth or circles a globe (scene.seeGround)
    const ground: GroundUnderHand = { degrees: 0, radius: 1 }
    const groundAt = (x: number, y: number) => scene.seeGround(x, y, ground)
    const overGlobe = () => globeAlone(useParticleStore.getState())
    const overGround = () => fliesRound(useParticleStore.getState()) || overGlobe()
    // Degrees a pixel, no faster than a turn round the hole
    const groundDegrees = () => Math.min(Math.max(ground.degrees, -ORBIT_DEGREES_PER_PIXEL), ORBIT_DEGREES_PER_PIXEL)
    const zoomSeen: ZoomSeen = { zoom: 1, x: 0, y: 0, centreX: 0, centreY: 0, radius: 0, width: 0, height: 0 }
    const anchor: Across = { x: 0, y: 0 }
    const anchorAt: Across = { x: NaN, y: NaN }
    const look: Across = { x: 0, y: 0 }
    const pairPart: Across = { x: 0, y: 0 }
    const pan: Pan = { cameraX: 0, cameraY: 0 }
    const zoomed = { cameraZoom: 1, cameraX: 0, cameraY: 0, cameraMoveIn: 0, cameraRoll: 0 }
    const moved = { cameraMoveRight: 0, cameraMoveUp: 0 }
    const turn = { cameraYaw: 0, cameraPitch: 0 }
    const turned = { cameraYaw: 0, cameraPitch: 0, cameraMoveRight: 0, cameraMoveUp: 0, cameraMoveIn: 0, cameraSpin: 0 }
    const shift = { right: 0, up: 0, in: 0 }
    const turnScratch = new Float64Array(9)
    const sideAngles = { yaw: 0, pitch: 0 }
    const easeFrom: Record<CameraKey, number> = { ...NO_EASE }
    const easeTo: Record<CameraKey, number> = { ...NO_EASE }
    const eased: Record<CameraKey, number> = { ...NO_EASE }
    const speedDial = createSpeedDial()

    // Loop timing
    let frameId = 0
    let planetMapAsked = false
    const earth = createEarthLoad(painter => { if (!disposed) scene.setEarth(painter) }, () => startSceneLoad(LOAD_NAMES.earth))
    let magnetosphereAsked = false
    let remnantAsked = false
    // How the picture is put on the screen, as the scene was last told: Render Scale and Antialiasing
    let scaleShown = 1
    let smoothShown = false
    let idleTimer = 0
    let mergerPhasesAsked = false
    // The shapes whose places are being made, and the title's look (shapeLookKey) each one made was drawn in:
    // words are drawn anew when the look changes, a path or a picture (ANY_LOOK) never
    const shapesAsked = new Map<string, Promise<void>>()
    const shapesMade = new Map<string, string>()
    let shapeLook = ''
    let lastFrameTime = -1
    let nextFrameSlot = 0
    const framePacer = createFramePacer()
    let fpsFrames = 0
    let fpsWindowStart = 0
    // The newborn's past the loop carries: how far it has come, the time the loop first found one, -1 while
    // none, and when the line was last told
    const pastPace = createPastPace()
    let pastSince = -1
    let pastTold = 0
    // The work the next frame of the past may spend placing newborn on the main thread (PLACE_SLICE_MS)
    let placeWork = PLACE_WORK_LEAST * 10
    // The settings the title's words were last drawn from
    const titleDrawn: unknown[] = []
    // The title's words drawn since the last frame, which the next frame hands to the scene, and the count of
    // the drawings asked for, so only the latest is kept
    let titleMade: TitleSprite | null = null
    let titleAsked = 0
    // A still asked for and not yet drawn: whom it answers, and the answer all who asked wait for
    let stillAsked: ((still: SceneStill) => void) | null = null
    let stillComing: Promise<SceneStill> | null = null

    // A moment asked for and not yet laid (takeMoment), and whether the scene stands still in one laid, to be paused once its
    // picture is drawn whole
    let momentAsked: SceneStood | null = null
    let momentHeld = false

    // The frame's input, the opening moved on by `dt` seconds; the star system's time stands while a hand sets one
    // of its orbits (system_hold.ts), once the settings are the viewer's own
    function readInput (dt = 0) {
      const state = useParticleStore.getState()
      const settings = opening.step(state, dt, fieldOwed)
      input.settings = settings === state ? leadTitle(leadLoops(withSystemHeld(state) as typeof state, dt), dt) : settings
      // A film played in the page's own scene (film_in_scene.ts) moves the hole by its keys
      input.filmed = useFilmStore.getState().inScene
      input.cameraPace = input.filmed ? sceneHooks.cameraPace ?? undefined : undefined
      // Camera Trails is the device's: a film played in the page's scene draws its trails as every film
      input.steadyTrails = !state.cameraTrails && !input.filmed
      return input
    }

    // The field is born into the page's own scene, before the opening is laid over it: the stream that has
    // flowed past the page's hole all along, where the opening's first second has no hole yet. A frame with
    // no time in it under the page's own settings sends the newborn up and begins their past (settleSteps in
    // particle_simulation.ts), and draws nothing; the loop carries it on in its numbers (scene.settle) and
    // reads the opening once it is done
    function settleField () {
      input.settings = useParticleStore.getState()
      settleSlice()
    }

    // A frame of the past (scene.settle), its placing on the main thread sized to PLACE_SLICE_MS by what the
    // last one took: so no frame waits on it much longer, however much a newborn's placing costs. `gap` is how
    // long the frame before took (ms, 0 at the past's first), by which the card's slices are held to a frame or
    // two. Returns what is left of the past
    function settleSlice (gap = 0) {
      const began = performance.now()
      const left = scene.settle(input, placeWork, gap)
      const spent = scene.placeSpent()
      if (spent > 0) {
        const took = Math.max(performance.now() - began, 0.1)
        placeWork = Math.min(Math.max(spent * PLACE_SLICE_MS / took, PLACE_WORK_LEAST), placeWork * 2, PLACE_WORK_MOST)
      }
      return left
    }

    // A shape's places are made the first time it is written, and its words again when the title's look
    // changes (shape_table.ts, a chunk of its own, a few tens of milliseconds), and handed to the scene, which
    // reads no window; it shows the last table meanwhile. One that cannot be drawn is the field, the panel's
    // row says why, and it is asked again after SHAPE_RETRY_MS. Gives the making, when there is any
    function askShape (written: string, urls = NO_URLS): Promise<void> | undefined {
      if (written.length === 0) return undefined
      const asking = shapesAsked.get(written)
      if (asking) return asking
      const made = shapesMade.get(written)
      if ((made === ANY_LOOK || made === shapeLook) && scene.hasShape(written)) return undefined
      const look = readTitleStyle()
      const madeIn = drawnInLook(written) ? shapeLook : ANY_LOOK
      const remember = () => {
        shapesMade.set(written, madeIn)
        if (shapesMade.size > SHAPES_REMEMBERED) {
          for (const kept of shapesMade.keys()) if (!scene.hasShape(kept)) shapesMade.delete(kept)
        }
      }
      const loaded = startSceneLoad(shapeName(written))
      const making = import('../lib/shape_table')
        .then(({ makeShapeTable }) => makeShapeTable(written, look, urls, TITLE_FONT_TIMEOUT_MS))
        .then(table => {
          if (disposed) return
          scene.setShape(written, table)
          remember()
          setShapeProblem(written, null)
        }, (error: unknown) => {
          if (disposed) return
          scene.setShape(written, null)
          remember()
          const problem = error instanceof Error ? error.message : String(error)
          // The panel's line gives the cause alone; the console has the whole of it
          setShapeProblem(written, `Not drawn: ${problem.replace(/^(?:image|path|points): /, '').split('. ')[0]}`)
          console.warn(`The shape ${JSON.stringify(written.slice(0, 60))} cannot be drawn: ${problem}`)
          window.setTimeout(() => {
            if (shapesMade.get(written) === madeIn) shapesMade.delete(written)
          }, SHAPE_RETRY_MS)
        })
        .finally(() => {
          shapesAsked.delete(written)
          loaded()
        })
      shapesAsked.set(written, making)
      return making
    }
    // A film played in the scene makes its shapes before its first frame (film_in_scene.ts)
    const makeShapes = (written: readonly string[], urls: Record<string, string>) =>
      Promise.all(written.map(one => askShape(one, urls))).then(() => undefined)
    sceneHooks.makeShapes = makeShapes

    const readTitleStyle = () => titleStyleOf(input.settings)

    // Draws the title's words anew (title_draw.ts) for the view as it is, once their face has the glyphs. The
    // scene reads no document and waits for no face: it takes the words at the next frame (renderFrame), so
    // they change at a frame and never at the moment a face happens to load. Only the latest request draws,
    // so fast typing never shows an older text
    function rebuildTitle () {
      const style = readTitleStyle()
      const asked = ++titleAsked
      void waitForTitleFont(style, TITLE_FONT_TIMEOUT_MS).then(() => {
        if (disposed || asked !== titleAsked) return
        titleMade = renderTitleSprite(style, scene.width, scene.pixelRatio)
      })
    }

    // Whether a setting the title's words are drawn from has changed since they were drawn
    function titleChanged () {
      const settings = input.settings as unknown as Record<string, unknown>
      let changed = false
      for (let index = 0; index < TITLE_KEYS.length; index++) {
        const value = settings[TITLE_KEYS[index]]
        if (value === titleDrawn[index]) continue
        titleDrawn[index] = value
        changed = true
      }
      return changed
    }

    // Replays the opening from its first second with a fresh particle field
    function replayOpening () {
      opening.restart()
      scene.restart(readInput())
      if (scene.ready()) settleField()
      useParticleStore.getState().setOpeningOver(false)
    }

    // Starts the scene again at a moment (scene_moment.ts), under the settings the store holds: a view pasted, a paste taken back
    function takeMoment ({ moment, paused }: SceneStood) {
      momentAsked = null
      const film = useFilmStore.getState()
      if (film.open || film.inScene) return
      if (!opening.over) skipOpening()
      // Read once first, so the loops the settings brought are the runner's, each at its start
      readInput()
      for (const key of Object.keys(loopShares)) {
        const share = moment.loops?.[key]
        if (typeof share === 'number' && share >= 0 && share < 1) loopShares[key] = share
      }
      const from = readInput()
      scene.reseed(moment.seed)
      scene.time = 0
      scene.restart(from)
      if (!scene.layMoment(moment, from)) sayOverScene('The scene starts anew', 'the moment in the text is not one of its own')
      momentHeld = paused
      settleField()
    }

    // Hands the scene back to the page's own settings at once; asked while the scene is still being built,
    // once it is up
    function skipOpening () {
      opening.skip()
      if (!sceneUp) {
        skipAsked = true
        return
      }
      const state = useParticleStore.getState()
      if (!state.openingOver) state.setOpeningOver(true)
    }

    function applyViewportSize (force = false) {
      resizeFrameId = 0
      const width = window.innerWidth
      const height = window.innerHeight
      // Render Scale is the viewer's own wish, so it goes past PIXEL_BUDGET, which holds the screen's
      const screenRatio = getRenderScale(width, height)
      scaleShown = useParticleStore.getState().renderScale
      if (!scene.resize(width, height, screenRatio * scaleShown, force, screenRatio)) return
      // The title's words are drawn for the view's width and its pixels
      rebuildTitle()
      // Resizing clears the canvas; while the loop is idle, show the background right away
      drawStill()
    }

    function scheduleViewportSize () {
      if (!resizeFrameId) resizeFrameId = requestAnimationFrame(() => applyViewportSize())
    }

    // Tells the scene how the picture is put on the screen, when Render Scale or Antialiasing has changed
    function syncScreen () {
      const { renderScale, antialiasing } = useParticleStore.getState()
      if (renderScale !== scaleShown) scheduleViewportSize()
      if (antialiasing === smoothShown) return
      smoothShown = antialiasing
      scene.setSmooth(antialiasing)
      if (antialiasing) {
        readSmaaTables().then(tables => {
          if (disposed) return
          scene.setSmaaTables(tables)
          drawStill()
        }, () => undefined)
      }
      drawStill()
    }

    // Draws the picture of a scene that stands still again, until the driver has what it is drawn with
    function drawStill () {
      window.clearTimeout(idleTimer)
      if (frameId || disposed) return
      scene.drawIdle()
      if (scene.ready() && scene.compiling() > 0) idleTimer = window.setTimeout(drawStill, STILL_AGAIN_MS)
    }

    function shouldAnimate () {
      return scene.ready() && !useParticleStore.getState().isPaused && !document.hidden
    }

    function syncLoop () {
      const animate = shouldAnimate()
      if (animate && !frameId) {
        lastFrameTime = -1
        nextFrameSlot = 0
        fpsFrames = 0
        fpsWindowStart = performance.now()
        frameId = requestAnimationFrame(renderFrame)
      } else if (!animate && frameId) {
        cancelAnimationFrame(frameId)
        frameId = 0
        // Paused by the hand before its picture came: played on, it runs
        if (useParticleStore.getState().isPaused) momentHeld = false
        useParticleStore.getState().setMeasuredFps(0)
        // A past the loop no longer carries is not told: the line comes back with the loop
        tellPast(0, performance.now())
      }
    }

    // Tells the line over the scene how much of the newborn's past is left, `left` of its steps at `now` (0: it
    // is through, or the loop stopped), a few times a second once it has lasted PAST_TOLD_AFTER_MS
    function tellPast (left: number, now: number) {
      if (left <= 0) {
        pastSince = -1
        followPast(pastPace, 0, 0, now)
        if (usePastStore.getState().left > 0) usePastStore.setState({ left: 0, seconds: null })
        return
      }
      followPast(pastPace, left, scene.pastSpan(), now)
      if (pastSince < 0) pastSince = now
      if (pastPace.left <= 0 || now - pastSince < PAST_TOLD_AFTER_MS || now - pastTold < PAST_TOLD_EVERY_MS) return
      pastTold = now
      usePastStore.setState({ left: pastPace.left, seconds: pastPace.seconds })
    }

    function reportFps (now: number) {
      fpsFrames++
      const elapsed = now - fpsWindowStart
      if (elapsed < FPS_SAMPLE_MS) return

      const fps = Math.round(fpsFrames * 1000 / elapsed)
      fpsFrames = 0
      fpsWindowStart = now
      const state = useParticleStore.getState()
      if (state.measuredFps !== fps) state.setMeasuredFps(fps)
    }

    function renderFrame (now: number) {
      frameId = requestAnimationFrame(renderFrame)
      if (!scene.ready()) return
      if (momentAsked) takeMoment(momentAsked)
      if (fieldRenewed) {
        fieldRenewed = false
        scene.renewField()
      }

      const state = useParticleStore.getState()
      // A planet's map is read the first time one is shown, and handed to the scene, which reads no network
      if (!planetMapAsked && wearsMap(state.starSystem, state.blackHoleSize > 0)) {
        planetMapAsked = true
        // A map that cannot be read leaves the planet the ocean's blue: asking every frame would flood the network
        const loaded = startSceneLoad(LOAD_NAMES.planet)
        readPlanetMap().then(map => { if (!disposed) scene.setPlanetMap(map) }, () => undefined).finally(loaded)
      }
      earth.follow(state, now)
      // So is a twisted star's magnetosphere, whose loops are not drawn till it comes (magnetosphere_load.ts)
      if (showsTwistedStar(state) && !magnetosphereAsked) {
        magnetosphereAsked = true
        const loaded = startSceneLoad(LOAD_NAMES.magnetosphere)
        readMagnetosphereTable().then(table => { if (!disposed) scene.setMagnetosphere(table) }, () => { magnetosphereAsked = false }).finally(loaded)
      }
      // So is the surrogate of the hole two leave, the first frame a second hole is there to merge
      // (remnant_load.ts): two that become one before it comes are kicked by the fit alone, and keep that kick
      if (state.companionSize > 0 && !remnantAsked) {
        remnantAsked = true
        const loaded = startSceneLoad(LOAD_NAMES.merger)
        readRemnantTable().then(table => { if (!disposed) scene.setRemnant(table) }, () => { remnantAsked = false }).finally(loaded)
      }
      // And the merger's phases (merger_load.ts): a merger before they come rings with the phases of none, and
      // its ringing is built again the frame they come
      if (state.companionSize > 0 && !mergerPhasesAsked) {
        mergerPhasesAsked = true
        const loaded = startSceneLoad(LOAD_NAMES.merger)
        readMergerPhases().then(phases => { if (!disposed) scene.setMergerPhases(phases) }, () => { mergerPhasesAsked = false }).finally(loaded)
      }
      askShape(state.shapeA)
      askShape(state.shapeB)

      // The newborn go through their past before the field moves on, in frames with no time in them that show
      // nothing (scene.settle), each a slice the card does in about a frame: so the page stays live through a
      // past of minutes, at every frame rate cap, and the field it ends in is the one a single call makes. The
      // scene and the opening wait; settings changed meanwhile reach the field once it moves on, and the
      // field turned off ends the wait at once. A line over the scene says how much of it is left
      if (fieldOwed && !scene.fieldComing(state)) {
        fieldOwed = false
        settleField()
        lastFrameTime = now
        return
      }
      if (scene.past(state) > 0) {
        input.settings = opening.step(state, 0)
        tellPast(settleSlice(lastFrameTime < 0 ? 0 : now - lastFrameTime), now)
        lastFrameTime = now
        reportFps(now)
        return
      }
      if (pastSince >= 0) tellPast(0, now)

      // Optional frame rate cap; 0 follows the display refresh rate
      if (state.frameRateCap > 0) {
        if (now < nextFrameSlot - FRAME_SLOT_TOLERANCE_MS) return
        nextFrameSlot = Math.max(nextFrameSlot + 1000 / state.frameRateCap, now)
      }

      const elapsedMs = lastFrameTime < 0 ? 1000 / REFERENCE_FPS : now - lastFrameTime
      lastFrameTime = now
      reportFps(now)

      const motionMs = pacedFrameMs(framePacer, elapsedMs)
      const dt = momentHeld ? 0 : frameSeconds(motionMs)

      sceneHooks.before?.()
      // Under Mouse Look there is no cursor to follow: the hole goes to the middle of the view, and keeps to it as the camera turns
      if (looking && state.blackHoleFollowing) headHole(scene.width / 2, scene.height / 2)
      const from = readInput(dt)
      // The title's words follow the settings the frame is drawn from, the opening's while it plays
      if (titleChanged()) {
        rebuildTitle()
        shapeLook = shapeLookKey(readTitleStyle())
      }
      if (titleMade) {
        scene.useTitle(titleMade)
        titleMade = null
      }
      scene.advance(dt, from)
      sceneHooks.after?.(scene)
      if (stillAsked && scene.compiling() === 0) giveStill()
      if (momentHeld && scene.compiling() === 0) {
        momentHeld = false
        useParticleStore.setState({ isPaused: true })
      }
      // What the frame drew of the main hole, for whoever draws over the scene: numbers alone
      const tellHole = sceneSeen.hole
      if (tellHole) {
        seeHole(holeTold)
        // The camera going down into the hole draws none of it the scene's own way
        if (isDescending(state)) holeTold.radius = 0
        tellHole(holeTold.x, holeTold.y, holeTold.radius)
        // and, while they are on show, of its handles and of the second hole
        if (handlesShown) {
          if (!isDescending(state)) seeHandled(holeTold)
          if (holeTold.radius <= 0 || (state.blackHoleFollowing && !touchHandles) ||
            !layHandles(handlesTold, holeTold, scene.width, scene.height, scene.frame.composite.holeTurn, state, actsNow(axisKeys(state).lean), actsNow('blackHoleDepth'), axisToldScratch)) tellHandles(false, '')
          else sceneSeen.handles?.(handlesTold)
        }
        if (secondShown) {
          secondOnScreen(secondTold, scene.frame.composite)
          sceneSeen.second?.(secondTold.x, secondTold.y, secondTold.radius)
        }
      }
      if (placing || peekId !== 0) showStart()

      // The scene is the viewer's once the opening says so: the hints show
      if (opening.ready && !state.openingOver) state.setOpeningOver(true)
    }

    // The scene is the viewer's once it is drawn and the opening hands it over: before that a gesture would
    // change what nothing shows yet
    const sceneIsLive = () => sceneUp && !canvasGl.isContextLost() && useParticleStore.getState().openingOver

    // A still for a preset (sceneHand.takeStill): the loop reads it off the canvas in the task that drew it, the
    // first frame after the ask that leaves nothing out; two asked before it are one
    const giveStill = () => {
      stillAsked?.({ address: readStill(canvas), settings: useParticleStore.getState() })
      stillAsked = null
      stillComing = null
    }
    const takeStill = () => {
      // With no loop, a field whose past is still to run would take the whole of it in the one frame drawn here
      if (!sceneIsLive() || (!frameId && scene.past(useParticleStore.getState()) > 0)) return Promise.resolve(null)
      stillComing ??= new Promise(resolve => { stillAsked = resolve })
      const coming = stillComing
      if (!frameId) {
        // No frame to wait for: one with no time in it, under the settings as they stand
        scene.advance(0, readInput())
        giveStill()
      }
      return coming
    }
    // While the camera goes down into the hole the hand is the descent's (descent_hand.ts): nothing of the scene it would
    // take hold of is drawn
    const descending = () => isDescending(useParticleStore.getState())

    const setCanvasCursor = (cursor: string) => {
      if (cursor === canvasCursor) return
      canvasCursor = cursor
      canvas.style.cursor = cursor
    }

    // What the words over the scene are told, on a change alone: `second` while the hole the pointer is on, or
    // the hand carries, is the second one, whose place a frame then tells the marks
    const tellPointer = (overHole: boolean, carrying: boolean, overEdge = false, second = false) => {
      if (second && !secondShown) {
        secondOnScreen(secondTold, scene.frame.composite)
        sceneSeen.second?.(secondTold.x, secondTold.y, secondTold.radius)
      }
      secondShown = second
      const told = useScenePointerStore.getState()
      if (told.overHole !== overHole || told.carrying !== carrying || told.overEdge !== overEdge || told.second !== second) {
        useScenePointerStore.setState({ overHole, carrying, overEdge, second })
      }
    }
    // Whether the handles on the hole are on show, the one the pointer is on or drags, and whether it drags it,
    // told on a change alone; the marks are told where they stand before they show
    const tellHandles = (shown: boolean, handle: Handle, handling = false) => {
      if (shown && !handlesShown) sceneSeen.handles?.(handles)
      handlesShown = shown
      const told = useScenePointerStore.getState()
      if (told.handles !== shown || told.handle !== handle || told.handling !== handling) useScenePointerStore.setState({ handles: shown, handle, handling })
    }
    // Whether a carried hole holds on to the frame's middle lines, across and down, told on a change alone
    const tellSnap = (x: boolean, y: boolean) => {
      snappedX = x
      snappedY = y
      const told = useScenePointerStore.getState()
      if (told.snapX !== x || told.snapY !== y) useScenePointerStore.setState({ snapX: x, snapY: y })
    }
    // The viewer switched the hole between following and anchored on the scene itself: the indicator says so
    const tellSwitched = () => useScenePointerStore.setState(state => ({ switched: state.switched + 1 }))
    // What became of the scene, said for a moment where the hints stand
    const say = (said: string, saidValue = '', ms = LIMIT_STANDS_MS) => sayWords(said, saidValue, ms, false)
    // The settings the hand moves, said as it moves them; a limit said a moment ago stands meanwhile
    const sayMoved = (...values: SaidValue[]) => {
      if (performance.now() >= quietUntil) sayValues(values, LIMIT_STANDS_MS)
    }
    // A setting as it is said: its row's name and the number as its slider writes it
    const saidOf = ({ label, format }: { label: string, format: (value: number) => string }, value: number): SaidValue => [label, format(value)]
    // A limit the gesture met, said once a gesture and left standing for a moment over the numbers
    const sayLimit = (said: string, saidValue = '', ms = LIMIT_STANDS_MS) => {
      if (limitSaid === said) return
      limitSaid = said
      quietUntil = performance.now() + ms
      say(said, saidValue, ms)
    }
    const sayZoom = (zoom: number) => sayMoved(saidOf(SIMULATION_SETTING_SPECS.cameraZoom, zoom))
    const sayTurn = (yaw: number, pitch: number) => overGround() ? sayMoved(...groundTurn(yaw, pitch)) : sayMoved(saidOf(SIMULATION_SETTING_SPECS.cameraYaw, yaw), saidOf(SIMULATION_SETTING_SPECS.cameraPitch, pitch))
    // Over the Earth a slider's own digits stand still through a long lens: a turn is said finer there, and a move in kilometres of the ground
    const groundTurn = (yaw: number, pitch: number): SaidValue[] => [['Orbit Angle', `${yaw.toFixed(2)}°`], ['Elevation', `${pitch.toFixed(2)}°`]]
    const groundMove = (right: number, up: number): SaidValue[] => [['Move Right', `${Math.round(right * EARTH_KM)} km`], ['Move Up', `${Math.round(up * EARTH_KM)} km`]]
    const inWords = (values: SaidValue[]) => values.map(value => value.join(' ')).join(', ')
    const saySlide = (right: number, up: number) => fliesRound(useParticleStore.getState()) ? sayMoved(...groundMove(right, up)) : sayMoved(saidOf(SIMULATION_SETTING_SPECS.cameraMoveRight, right), saidOf(SIMULATION_SETTING_SPECS.cameraMoveUp, up))

    // Where the last frame drew what stands at the main hole, into `out` (scene.seeHole): a body of the list in
    // its stead is drawn wider than the shadow under it, and its rim is what the hand sees and takes
    const seeHole = (out: HoleOnScreen) => {
      scene.seeHole(out)
      const body = bodyInStead(useParticleStore.getState().starSystem, 'main')
      if (body) out.radius *= steadRim(steadDepth(body.radius))
    }
    // The same for its handles: with no hole, a mapped planet that stands at the centre has its axis's
    const seeHandled = (out: HoleOnScreen) => {
      seeHole(out)
      if (out.radius <= 0 && planetAtCentre(useParticleStore.getState())) firstOnScreen(out, scene.frame.system, scene.frame.step, scene.frame.composite)
    }
    // Whether (x, y) is on the black hole where the last frame drew it, at every pose of the camera
    // (scene.seeHole): within so many of its shadow's radii, or so many CSS pixels where that is more
    const onHoleAt = (x: number, y: number, shadows: number, least: number) => {
      seeHole(holeSeen)
      return holeSeen.radius > 0 && Math.hypot(x - holeSeen.x, y - holeSeen.y) <= Math.max(holeSeen.radius * shadows, least)
    }

    // Whether a finger at (x, y) is on what has the handles, a planet at the centre with no hole among them
    const onHandledAt = (x: number, y: number) => {
      seeHandled(holeSeen)
      return holeSeen.radius > 0 && Math.hypot(x - holeSeen.x, y - holeSeen.y) <= Math.max(holeSeen.radius, MIN_TOUCH_GRAB_RADIUS)
    }

    // Whether a press of this kind at (x, y) picks up the black hole. A finger picks it up following or
    // anchored, as it has no hover to follow; a mouse or pen picks up an anchored hole alone, as a following
    // one is already under it
    const picksUpHole = (x: number, y: number, pointerType: string) => {
      if (pointerType === 'touch') return onHoleAt(x, y, TOUCH_GRAB_SHADOWS, MIN_TOUCH_GRAB_RADIUS)
      return !useParticleStore.getState().blackHoleFollowing && onHoleAt(x, y, MOUSE_GRAB_SHADOWS, MIN_MOUSE_GRAB_RADIUS)
    }

    // Whether a press of this kind at (x, y) picks up the second hole, where the last frame drew it: as the
    // main one, a finger either way and a mouse or pen while the main hole is anchored, since the pair's
    // centre follows the pointer with a following one. Where both holes are within reach, the one whose
    // middle is nearer. Leaves secondSeen filled
    const picksUpSecond = (x: number, y: number, pointerType: string) => {
      secondOnScreen(secondSeen, scene.frame.composite)
      if (secondSeen.radius <= 0) return false
      const touch = pointerType === 'touch'
      if (!touch && useParticleStore.getState().blackHoleFollowing) return false
      const off = Math.hypot(x - secondSeen.x, y - secondSeen.y)
      if (off > Math.max(secondSeen.radius * (touch ? TOUCH_GRAB_SHADOWS : MOUSE_GRAB_SHADOWS), touch ? MIN_TOUCH_GRAB_RADIUS : MIN_MOUSE_GRAB_RADIUS)) return false
      seeHole(holeSeen)
      return holeSeen.radius <= 0 || off <= Math.hypot(x - holeSeen.x, y - holeSeen.y)
    }

    // The handles of the hole as the last frame drew it, laid for the pointer; false while no hole is seen or neither
    // handle moves anything.
    // Leaves holeSeen filled
    const seeHandles = () => {
      seeHandled(holeSeen)
      if (holeSeen.radius <= 0) return false
      const state = useParticleStore.getState()
      return layHandles(handles, holeSeen, scene.width, scene.height, scene.frame.composite.holeTurn, state, actsNow(axisKeys(state).lean), actsNow('blackHoleDepth'), axisScratch)
    }
    // The handle a press of this kind at (x, y) takes: one on show alone, so a hand never takes what it does
    // not see
    const handleOn = (x: number, y: number, pointerType: string): Handle => {
      if (!handlesShown || !seeHandles()) return ''
      return handleAt(handles, x, y, pointerType === 'touch' ? HANDLE_SLOP_TOUCH : HANDLE_SLOP)
    }
    // The settings of the start as the scene shows them: a loop that leads one moves the disc
    const startNow = () => useParticleStore.getState().loops === '' ? useParticleStore.getState() : input.settings
    // Lays the start's disc and its knob where the last frame's camera shows them: false while there is none to show
    const seeStart = () => {
      const state = startNow()
      if (!state.fieldEnabled || isDescending(state) || !sceneIsLive()) return false
      scene.seeStart(startSeen, state)
      knobX = Math.min(Math.max(startSeen.x, START_INSET), Math.max(scene.width - START_INSET, START_INSET))
      knobY = Math.min(Math.max(startSeen.y, START_INSET), Math.max(scene.height - START_INSET, START_INSET))
      return startSeen.seen
    }
    // The disc on show or not, told on a change alone; the marks are told where it stands before it shows
    const showStart = () => {
      const on = (placing || peekId !== 0) && seeStart()
      if (on) sceneSeen.start?.(startSeen, knobX, knobY, knobX !== startSeen.x || knobY !== startSeen.y)
      if (on === startShown) return
      startShown = on
      useScenePointerStore.setState({ start: on })
    }
    // Whether the hand places the start: its disc is then the one thing on the scene a press takes, beside the camera
    const isPlacing = () => placing && startShown && !useWorkspace.getState().hidden
    // The part of the disc a press of this kind at (x, y) takes: its middle, else its rim
    const startOn = (x: number, y: number, pointerType: string): Handle => {
      if (!isPlacing() || !seeStart()) return ''
      const slop = pointerType === 'touch' ? HANDLE_SLOP_TOUCH : HANDLE_SLOP
      if (Math.hypot(x - knobX, y - knobY) <= slop) return 'start'
      return offRim(startSeen, x, y) <= slop ? 'spread' : ''
    }
    const endPlacing = () => useScenePointerStore.setState({ placing: false })

    // The cursor on a handle at (x, y): grab on the axis's tip and the start's middle, a resize cursor along the depth's
    // rail and across the start's rim
    const handleCursor = (handle: Handle, held: boolean, x: number, y: number) =>
      handle === 'axis' || handle === 'start' ? (held ? 'grabbing' : 'grab') : handle === 'spread' ? acrossCursor(x - startSeen.rimX, y - startSeen.rimY) :
        handles.wayX > 0 ? 'nesw-resize' : 'nwse-resize'
    // What stands at the hole's place, as the lines said over the scene name it (stead_words.ts), and a setting of the
    // Black Hole card, which goes by its row's name alone where no hole stands
    const nameNow = () => placedOf(useParticleStore.getState())
    const fullNameNow = () => fullNameOf(useParticleStore.getState())
    const nameSetting = ({ label, spokenName }: { label: string, spokenName?: string }) =>
      steadOf(useParticleStore.getState()) === 'hole' ? spokenName ?? label : label
    // A handle's settings said as its sliders write them: as the pointer comes on it, and as a drag moves it
    const sayHandle = (handle: Handle, moving: boolean) => {
      const state = useParticleStore.getState()
      const { spawnX, spawnY, spawnRadius, blackHoleDepth } = SIMULATION_SETTING_SPECS
      const { way, lean } = axisKeys(state)
      const values = handle === 'start'
        ? [saidOf(spawnX, state.spawnX), saidOf(spawnY, state.spawnY)]
        : handle === 'spread'
          ? [saidOf(spawnRadius, state.spawnRadius)]
          : handle === 'axis'
            ? [saidOf(SIMULATION_SETTING_SPECS[way], state[way]), saidOf(SIMULATION_SETTING_SPECS[lean], state[lean])]
            : [[nameSetting(blackHoleDepth), blackHoleDepth.format(state.blackHoleDepth)] as const]
      if (moving) sayMoved(...values)
      else sayValues(values, LIMIT_STANDS_MS)
    }
    // A finger's tap on the hole shows its handles, as a finger has no hover; they go when it taps or drags
    // elsewhere, and TOUCH_HANDLES_MS after it last touched them
    const hideTouchHandles = () => {
      if (touchHandlesId) window.clearTimeout(touchHandlesId)
      touchHandlesId = 0
      if (!touchHandles) return
      touchHandles = false
      tellHandles(false, '')
    }
    const showTouchHandles = () => {
      if (touchHandlesId) window.clearTimeout(touchHandlesId)
      touchHandlesId = window.setTimeout(hideTouchHandles, TOUCH_HANDLES_MS)
      if (useWorkspace.getState().hidden || !seeHandles()) return
      touchHandles = true
      tellHandles(true, '')
    }

    // Whether (x, y) is on an anchored hole's shadow edge, where a mouse or pen press sizes it; a following
    // hole stands under the pointer and shows it no edge. Leaves holeSeen filled
    const onEdgeAt = (x: number, y: number) => {
      seeHole(holeSeen)
      if (useParticleStore.getState().blackHoleFollowing || holeSeen.radius < EDGE_LEAST_RADIUS) return false
      return Math.abs(Math.hypot(x - holeSeen.x, y - holeSeen.y) - holeSeen.radius) <= EDGE_SLOP
    }
    // The resize cursor across an edge that lies (across, down) from its middle, to the nearest eighth; and the hole's
    // edge's at (x, y)
    const acrossCursor = (across: number, down: number) => {
      const angle = ((Math.atan2(down, across) / DEGREE) % 180 + 180) % 180
      return angle < 22.5 || angle >= 157.5 ? 'ew-resize' : angle < 67.5 ? 'nwse-resize' : angle < 112.5 ? 'ns-resize' : 'nesw-resize'
    }
    const edgeCursor = (x: number, y: number) => acrossCursor(x - holeSeen.x, y - holeSeen.y)

    // Heads the hole for (x, y) on the screen, through the camera of the last frame (scene.headHoleFor): its
    // place in the scene stays inside the frame
    const headHole = (x: number, y: number) => {
      scene.headHoleFor(x, y, heading)
      pointer.x = Math.min(Math.max(heading.x, 0), scene.width)
      pointer.y = Math.min(Math.max(heading.y, 0), scene.height)
    }

    // The cursor and the words of a mouse resting on the scene, which say what a press would do: a handle's own
    // on a handle of an anchored hole, which show while the mouse is near it; a resize cursor on an anchored
    // hole's edge, grab over a hole it can pick up, the main one or the second; move elsewhere where a drag
    // slides the view (Shift held), and the arrow where it turns the camera, so the cursor says which of the
    // two a press would start
    const showHover = (x: number, y: number, shiftHeld: boolean) => {
      hovering = true
      hoverX = x
      hoverY = y
      if (descending()) {
        setCanvasCursor('grab')
        tellHandles(false, '')
        tellPointer(false, false)
        return
      }
      const live = sceneIsLive()
      // While the start is placed its disc alone answers: the hole under it is not offered
      if (live && isPlacing()) {
        const part = startOn(x, y, 'mouse')
        setCanvasCursor(part !== '' ? handleCursor(part, false, x, y) : shiftHeld ? 'move' : '')
        touchHandles = false
        tellHandles(false, part)
        tellPointer(false, false)
        if (part !== '' && part !== hotHandle) sayHandle(part, false)
        hotHandle = part
        return
      }
      // With the deck put away nothing is drawn over the picture, and no handle is there to take
      const near = live && !useParticleStore.getState().blackHoleFollowing && !useWorkspace.getState().hidden && seeHandles() &&
        Math.hypot(x - holeSeen.x, y - holeSeen.y) <= handles.reach
      const handle = near ? handleAt(handles, x, y, HANDLE_SLOP) : ''
      const overSecond = live && handle === '' && picksUpSecond(x, y, 'mouse')
      const overEdge = live && handle === '' && !overSecond && onEdgeAt(x, y)
      const overHole = live && handle === '' && !overSecond && !overEdge && picksUpHole(x, y, 'mouse')
      const slides = live && shiftHeld
      setCanvasCursor(handle !== '' ? handleCursor(handle, false, x, y) : overEdge ? edgeCursor(x, y) : overHole || overSecond ? 'grab' : slides ? 'move' : '')
      touchHandles = false
      tellHandles(near, handle)
      tellPointer(overHole, false, overEdge, overSecond)
      // A handle names what it moves as the mouse comes on it
      if (handle !== '' && handle !== hotHandle) sayHandle(handle, false)
      hotHandle = handle
    }

    // A mouse moving over the scene: a following hole heads for it
    const followMouse = (x: number, y: number) => {
      if (!useParticleStore.getState().blackHoleFollowing) return
      headHole(x, y)
      if (travelX === travelX) travelled += Math.hypot(x - travelX, y - travelY)
      travelX = x
      travelY = y
      if (travelled > MOVE_FOUND) markUsed('move')
    }

    // Whether a setting the hand last wrote now stands elsewhere: another hand moved it (its slider, a preset,
    // a film), and the hand's motion gives way
    const movedElsewhere = (written: Record<string, number>) => {
      const state = useParticleStore.getState() as unknown as Record<string, unknown>
      for (const key in written) {
        if (state[key] !== written[key]) return true
      }
      return false
    }

    // Mouse Look, a game's camera: the browser gives the canvas the mouse, no cursor shown, and its moves turn Orbit Angle and
    // Elevation and move nothing else, till Escape, the switch, a pause or the focus going elsewhere frees it. It is asked
    // for by the switch turned on and by a click on the scene, which is what the browser gives it for
    const takeMouse = () => {
      if (looking || lookAsked || !sceneIsLive()) return
      if (useParticleStore.getState().isPaused) {
        sayOverScene('The scene is paused', 'Mouse Look needs Scene Motion on')
        return
      }
      dropRetake()
      lookAsked = true
      requestLock(lookRefused)
    }
    const dropRetake = () => {
      window.clearTimeout(lookAgainId)
      lookAgainId = 0
    }
    // Refused right after Escape, it is asked for once more when the browser gives it again
    const lookRefused = () => {
      if (!lookAsked) return
      lookAsked = false
      const wait = lookTakenAt + RELOCK_MS - performance.now()
      if (wait > 0) {
        lookAgainId = window.setTimeout(takeMouse, wait)
        say('Taking the mouse\u2026', '', wait)
      } else sayOverScene('Mouse Look did not start', 'Click the scene to try again')
    }
    const beginLook = () => {
      lookAsked = false
      looking = true
      stopMotion(true)
      sealStep()
      lookRelease = holdStep()
      limitSaid = ''
      hovering = false
      hotHandle = ''
      setCanvasCursor('')
      tellPointer(false, false)
      tellHandles(false, '')
      useScenePointerStore.setState({ looking: true })
      canvas.focus({ preventScroll: true })
      // The ring of the keyboard's focus would frame the whole view
      canvas.style.outline = 'none'
      if (statusRef.current) statusRef.current.textContent = 'The mouse turns the camera; a click or Escape frees it'
    }
    const endLook = () => {
      looking = false
      lookPress = null
      lookRelease?.()
      lookRelease = null
      canvas.style.outline = ''
      useScenePointerStore.setState({ looking: false })
    }
    // The mouse given back, or no longer asked for; false where Mouse Look did not have it
    const freeMouse = () => {
      dropRetake()
      lookAsked = false
      if (!looking) return false
      endLook()
      document.exitPointerLock()
      return true
    }
    // The wheel with the left button held turns Mouse Look Pace, so it is tried as it is set
    const turnLookPace = (pixels: number) => {
      if (!lookPress || pixels === 0) return
      lookPress.paced = true
      lookPress.pace = wheelPace(lookPress.pace, pixels, HAND_PACE.min, HAND_PACE.max, HAND.mouse)
      const mouse = Math.round(lookPress.pace * 100) / 100
      useWorkspace.getState().setHand({ mouse })
      sayMoved([HAND_NAMES.mouse, formatPace(mouse)])
      markUsed('lookPace')
    }
    // A move of the mouse, at once and at Mouse Look Pace. A view's ease has the camera to itself
    const lookMoved = (event: PointerEvent) => {
      if (easeId) return
      const { hand } = useWorkspace.getState()
      const x = event.movementX * hand.mouse
      const y = event.movementY * hand.mouse * (hand.invertOrbit ? -1 : 1)
      if (descending()) {
        lookBy(x, y)
        return
      }
      takeFromLoops(TURNED_KEYS)
      const state = useParticleStore.getState()
      if (state.cameraSpin !== 0) sayLimit('Auto Orbit off', 'Backspace brings it back')
      if (movedElsewhere(lookWrote)) {
        lookAt.cameraYaw = state.cameraYaw
        lookAt.cameraPitch = state.cameraPitch
      }
      // Over the Earth as much slower as the lens is longer, as a game's scope is
      const slower = overGround() ? 1 / useParticleStore.getState().cameraZoom : 1
      lookTurn(lookAt, x * slower, y * slower)
      fitLook(lookAt, lookWrote)
      if (movedElsewhere(lookWrote)) writeByHand(lookWrote)
      markUsed('orbit')
    }

    // The view's ease and a glide end where they stand: a press, a wheel or a key on the scene, another motion
    // of the hand's. `tween` ends what the wheel moves too, which the wheel itself carries on
    const stopMotion = (tween: boolean) => {
      if (easeId) cancelAnimationFrame(easeId)
      easeId = 0
      easeKind = 'none'
      easeRelease?.()
      easeRelease = null
      if (glideId) cancelAnimationFrame(glideId)
      glideId = 0
      glideRelease?.()
      glideRelease = null
      if (!tween) return
      if (zoomTweenId) cancelAnimationFrame(zoomTweenId)
      zoomTweenId = 0
      speedScroll.stop()
      sizeScroll.stop()
      slideScroll.stop()
      stopDescent()
    }

    // The hand takes these settings of the camera from the loops that lead them: they stand where the last frame drew them,
    // and go round no more, as Auto Orbit stops under a hand (said once; Backspace brings them back). Asked ahead of
    // whatever reads the camera to move it, and never by a press that moves nothing
    const takeFromLoops = (keys: readonly string[]) => {
      const { loops } = useParticleStore.getState()
      if (loops === '') return
      const taken = readLoops(loops).filter(loop => keys.includes(loop.key))
      if (taken.length === 0) return
      const patch: Record<string, number | string> = { loops: withoutLoops(loops, keys) }
      for (const { key } of taken) if (key in loopSeen) patch[key] = Math.round(loopSeen[key] * LOOP_GRAIN) / LOOP_GRAIN
      writeByHand(patch)
      sayLimit(taken.length === 1 ? `${settingName(taken[0].key)} loop off` : `${taken.length} loops off`, 'Backspace brings it back')
    }

    // A turn of the camera begins: where it stands, and the hole's place from the point it circles, in
    // radii, so the camera circles the hole wherever the hole stands (orbitShift of camera_pose.ts). That
    // point is the hole's depth on the line of flight, which the hole leaves when it follows the pointer, is
    // anchored aside or the view was slid: a turn about it alone would swing the hole across the screen.
    // What Auto Orbit has turned on top of Orbit Angle no setting holds, and the scene says (scene.spun)
    const beginTurn = (moves = true) => {
      loopsFrom = useParticleStore.getState().loops
      if (moves) takeFromLoops(TURNED_KEYS)
      const state = useParticleStore.getState()
      orbitFromYaw = state.cameraYaw
      orbitFromPitch = state.cameraPitch
      spinFrom = state.cameraSpin
      slideFromRight = state.cameraMoveRight
      slideFromUp = state.cameraMoveUp
      slideFromIn = state.cameraMoveIn
      askedYaw = orbitFromYaw
      askedPitch = orbitFromPitch
      yawPace = 0
      pitchPace = 0
      turnSpin = wrapDegrees(scene.spun)
      turnAtX = 0
      turnAtY = 0
      scene.seeZoom(zoomSeen)
      if (zoomSeen.radius > 0 && !overGlobe()) {
        turnAtX = (hole.x - scene.frame.vanishX) / zoomSeen.radius
        turnAtY = (hole.y - scene.frame.vanishY) / zoomSeen.radius
      }
    }

    // The camera turned to Orbit Angle `yaw` and Elevation `pitch`, degrees, on the hand's grain, and moved
    // across its own axes so the hole stays where it was on the screen and as far off (beginTurn): one write,
    // with Auto Orbit at 0, so the camera's own turning never fights the hand (said once; Backspace brings
    // it back with the turn). An end of a move is said once a gesture
    const turnTo = (yaw: number, pitch: number) => {
      const state = useParticleStore.getState()
      fitTurn(yaw, pitch, turn, overGround() ? FINE_TURN_GRAIN : undefined)
      orbitShift(
        (orbitFromYaw + turnSpin) * DEGREE, orbitFromPitch * DEGREE, (turn.cameraYaw + turnSpin) * DEGREE, turn.cameraPitch * DEGREE,
        turnAtX, turnAtY, 0, shift, turnScratch
      )
      turned.cameraYaw = turn.cameraYaw
      turned.cameraPitch = turn.cameraPitch
      turned.cameraMoveRight = fitMove(slideFromRight + shift.right)
      turned.cameraMoveUp = fitMove(slideFromUp + shift.up)
      turned.cameraMoveIn = fitMove(slideFromIn + shift.in)
      turned.cameraSpin = 0
      if (turned.cameraYaw !== state.cameraYaw || turned.cameraPitch !== state.cameraPitch || turned.cameraMoveRight !== state.cameraMoveRight ||
        turned.cameraMoveUp !== state.cameraMoveUp || turned.cameraMoveIn !== state.cameraMoveIn || state.cameraSpin !== 0) writeByHand(turned)
      const reach = SIMULATION_SETTING_SPECS.cameraMoveRight.max - MOVE_END_SLACK
      if (state.cameraSpin !== 0) sayLimit('Auto Orbit off', 'Backspace brings it back')
      else if (Math.abs(turned.cameraMoveRight) > reach || Math.abs(turned.cameraMoveUp) > reach || Math.abs(turned.cameraMoveIn) > reach) sayLimit('The camera moves no farther')
      sayTurn(turned.cameraYaw, turned.cameraPitch)
      // An ease was marked by what asked for it: a side's view, a step of the buttons
      if (easeKind === 'none') markUsed('orbit')
    }

    // A drag's turn: the pointer's way from the press at the viewer's pace (degrees a pixel) and way up, and
    // the pace it turns at, for a glide
    const dragTurn = (x: number, y: number, at: number) => {
      const yaw = orbitFromYaw + (x - pressX) * orbitRate * orbitAcross
      const pitch = orbitFromPitch + (y - pressY) * orbitRate * orbitFlip
      const seconds = (at - movedAt) / 1000
      if (seconds > 0) {
        yawPace += ((yaw - askedYaw) / seconds - yawPace) * PACE_SMOOTHING
        pitchPace += ((pitch - askedPitch) / seconds - pitchPace) * PACE_SMOOTHING
      }
      movedAt = at
      askedYaw = yaw
      askedPitch = pitch
      turnTo(yaw, pitch)
    }

    // A frame of the glide: the pace falls e times in GLIDE_SECONDS, the way it covers meanwhile its integral
    const glide = (now: number) => {
      glideId = 0
      if (movedElsewhere(turned)) return stopMotion(false)
      const seconds = tickSeconds(now, glideAt)
      glideAt = now
      const fade = Math.exp(-seconds / GLIDE_SECONDS)
      askedYaw += yawPace * GLIDE_SECONDS * (1 - fade)
      askedPitch += pitchPace * GLIDE_SECONDS * (1 - fade)
      yawPace *= fade
      pitchPace *= fade
      turnTo(askedYaw, askedPitch)
      if (Math.hypot(yawPace, pitchPace) * GLIDE_SECONDS < GLIDE_LEFT_LEAST * Math.abs(orbitRate) / ORBIT_DEGREES_PER_PIXEL) return stopMotion(false)
      glideId = requestAnimationFrame(glide)
    }

    // A turn let go while it moved glides on, where the viewer has the glide on and motion is not reduced: in
    // the drag's own step (holdStep), which a press, a wheel or a key ends where it stands
    const startGlide = (at: number) => {
      if (!useWorkspace.getState().hand.glide || input.reducedMotion || at - movedAt > GLIDE_FRESH_MS) return
      // Of a view that turns slower under the hand, by as much
      if (Math.hypot(yawPace, pitchPace) < GLIDE_FROM * Math.abs(orbitRate) / ORBIT_DEGREES_PER_PIXEL) return
      glideRelease = holdStep()
      glideAt = performance.now()
      glideId = requestAnimationFrame(glide)
    }

    // The store is written only when the setting moves by a whole step
    const changeBaseSpeed = (pixels: number) => {
      if (!actsNow('baseSpeed')) {
        say(NOTHING_FLIES)
        return false
      }
      const state = useParticleStore.getState()
      const baseSpeed = turnSpeedDial(speedDial, state.baseSpeed, pixels, state.scrollSpeedStep)
      if (baseSpeed !== state.baseSpeed) state.setBaseSpeed(baseSpeed)
      sayValues([saidOf(SIMULATION_SETTING_SPECS.baseSpeed, baseSpeed)], LIMIT_STANDS_MS)
      return dialTurns(speedDial)
    }
    const speedScroll = createScroller((_x, y) => sceneIsLive() && changeBaseSpeed(-y))

    // The part of the camera's look that Pan in Pair adds, as `seen` drew it: the hand's pan leaves it alone
    const readPair = (seen: ZoomSeen) => {
      const state = useParticleStore.getState()
      if (state.companionSize > 0 && state.cameraPair !== 0) pairLook(seen, state, pairPart)
      else {
        pairPart.x = 0
        pairPart.y = 0
      }
    }

    // The point of the picture under (x, y), which a zoom then holds there
    const holdPoint = (x: number, y: number) => {
      scene.seeZoom(zoomSeen)
      pictureAt(zoomSeen, x, y, anchor)
      anchorAt.x = x
      anchorAt.y = y
      readPair(zoomSeen)
    }

    // The camera's distance from the point it circles with Move In at 0, in the radii Move In counts in
    // (layCamera of camera_pose.ts: a radius is the shadow's, at the pivot's depth, over the focal length);
    // 0 where no hole gives the radius
    const farRadii = () => {
      scene.seeZoom(zoomSeen)
      return zoomSeen.radius > 0 && !overGlobe() ? Math.max(zoomSeen.width, zoomSeen.height) / 2 / zoomSeen.radius : 0
    }
    // The move in at a reach below 1: the camera as many times farther off than at the move in it had before
    const inAtReach = (reach: number) => {
      const far = farRadii()
      return fitMove(far - (far - reachIn) / reach)
    }
    // The reach the camera stands at, and the move in a reach below 1 backs off from (reachIn): zoomed in, the
    // zoom; at the whole picture, the move in's own distance over 0's, where it is behind 0, and 1 from any
    // move in ahead of it
    const reachNow = () => {
      const state = useParticleStore.getState()
      const far = state.cameraZoom <= 1 ? farRadii() : 0
      reachIn = Math.max(state.cameraMoveIn, 0)
      if (far <= 0 || state.cameraMoveIn >= 0) return state.cameraZoom
      return far / (far - state.cameraMoveIn)
    }
    // The least reach: the camera backed off to Move In's end; the whole picture where no hole gives a radius
    const reachFloor = () => {
      const far = farRadii()
      const { min } = SIMULATION_SETTING_SPECS.cameraMoveIn
      return far > reachIn ? (far - reachIn) / (far - min) : SIMULATION_SETTING_SPECS.cameraZoom.min
    }

    // The camera's reach set to `reach` (the zoom, and below 1 the camera backed off along Move In),
    // with the point held (holdPoint) kept where it is on the screen: the zoom goes where the pointer is, not
    // to the hole; and its roll, where two fingers twist it
    const zoomCamera = (reach: number, roll = NaN) => {
      const state = useParticleStore.getState()
      zoomed.cameraZoom = fitZoom(reach)
      zoomed.cameraX = state.cameraX
      zoomed.cameraY = state.cameraY
      zoomed.cameraMoveIn = !reaching ? state.cameraMoveIn : reach < 1 ? inAtReach(reach) : reachIn
      zoomed.cameraRoll = roll === roll ? roll : state.cameraRoll
      scene.seeZoom(zoomSeen)
      lookHolding(zoomSeen, anchor.x, anchor.y, anchorAt.x, anchorAt.y, zoomed.cameraZoom, look)
      if (panFor(look, zoomSeen, pairPart, pan)) {
        zoomed.cameraX = pan.cameraX
        zoomed.cameraY = pan.cameraY
      }
      if (zoomed.cameraZoom !== state.cameraZoom || zoomed.cameraX !== state.cameraX || zoomed.cameraY !== state.cameraY ||
        zoomed.cameraMoveIn !== state.cameraMoveIn || zoomed.cameraRoll !== state.cameraRoll) writeByHand(zoomed)
      zoomWrote = zoomed.cameraZoom
      inWrote = zoomed.cameraMoveIn
    }

    // The reach as it now stands said: the zoom, or the camera's move in where it has backed off
    const sayReach = () => {
      if (reachWrote >= 1 || !reaching) sayZoom(zoomWrote)
      else sayMoved(saidOf(SIMULATION_SETTING_SPECS.cameraMoveIn, inWrote))
    }

    // A step of the wheel's zoom toward its goal: frame by frame and never past Cut at Zoom's jump, so the
    // trails streak through it and are not cut. It ends at its goal, or when another hand has moved the zoom
    // or the move in (its slider, a preset, Home)
    const tweenZoom = (now: number) => {
      zoomTweenId = 0
      const state = useParticleStore.getState()
      if (state.cameraZoom !== zoomWrote || state.cameraMoveIn !== inWrote) return
      const next = zoomToward(reachWrote, zoomGoal, tickSeconds(now, zoomTweenAt))
      zoomTweenAt = Math.max(now, zoomTweenAt)
      reachWrote = next
      zoomCamera(next)
      sayReach()
      if (next !== zoomGoal) zoomTweenId = requestAnimationFrame(tweenZoom)
    }

    // The camera's reach aimed `factor` times closer, toward the point (x, y) on the screen, eased by the
    // wheel's tween (at once under reduced motion): the wheel, a double click or tap, the plus and the minus
    // over the scene. Out past the whole picture the camera backs off along Move In to its end. An end pushed
    // against is said once. `at` is when it was asked, the wheel's event's time
    const aimZoom = (factor: number, x: number, y: number, at = performance.now()) => {
      // As it is asked, not as it goes: a double click has a mark of its own (zoomInAt)
      markUsed('zoom')
      takeFromLoops(ZOOMED_KEYS)
      const tweening = zoomTweenId !== 0
      // The point held stays the same while the wheel turns in one place
      if (!tweening || x !== anchorAt.x || y !== anchorAt.y) holdPoint(x, y)
      if (!tweening) {
        reachWrote = reachNow()
        zoomGoal = reachWrote
        reaching = farRadii() > 0
      }
      // The hand backs the camera off to where the hole's shadow is FARTHEST_SHADOW_PX across its radius,
      // past which the frame only empties; Move In's own end, which its slider reaches, lies farther
      // (the shadow is drawn in proportion to the reach; a camera a slider already put farther stays there)
      seeHole(holeSeen)
      const shown = holeSeen.radius > 0 ? Math.min(reachWrote * FARTHEST_SHADOW_PX / holeSeen.radius, reachWrote) : 0
      const floor = reaching ? Math.max(reachFloor(), shown) : SIMULATION_SETTING_SPECS.cameraZoom.min
      const { max } = SIMULATION_SETTING_SPECS.cameraZoom
      const wanted = zoomGoal * factor
      zoomGoal = Math.min(Math.max(wanted, floor), max)
      if (wanted < floor * (1 - REACH_SLACK)) {
        if (reaching) sayFarthest()
        else sayLimit('Whole picture')
      } else if (wanted > max * (1 + REACH_SLACK)) sayLimit('Closest zoom')
      if (input.reducedMotion) {
        reachWrote = zoomGoal
        zoomCamera(zoomGoal)
        sayReach()
      } else if (!tweening) {
        const state = useParticleStore.getState()
        zoomWrote = state.cameraZoom
        inWrote = state.cameraMoveIn
        zoomTweenAt = at
        zoomTweenId = requestAnimationFrame(tweenZoom)
      }
    }

    // The camera backed off to Move In's end, where the hole is a point and the frame all but empty: said
    // with the way back, and long enough to read. Home and Backspace are the focused scene's keys, so the scene
    // takes the focus where no control holds it; a finger is told the button over the scene
    const sayFarthest = () => {
      sayLimit('As far back as the camera goes', coarsePointer ? 'Reset view brings it back' : 'Home resets the view, Backspace goes back', WAY_BACK_STANDS_MS)
      if (!coarsePointer && (document.activeElement === document.body || document.activeElement === null)) canvas.focus({ preventScroll: true })
    }

    // The wheel zooms the camera toward the point under the pointer, by e^(-pixels / perE)
    const wheelZoom = (pixels: number, x: number, y: number, perE: number, at: number) => aimZoom(Math.exp(-pixels / perE), x, y, at)

    // The hole's size set by the hand: a tenth of its slider's step fine, so its rim grows by less than a pixel at a
    // time, and never to nothing, which would take the hole from under the pointer
    const sizeHole = (size: number) => {
      if (!steadOf(useParticleStore.getState())) {
        say('No hole to size', whyNoHole(useParticleStore.getState()))
        return false
      }
      const { max, step, format } = SIMULATION_SETTING_SPECS.blackHoleSize
      const grain = step / 10
      handSize = Math.min(Math.max(size, SMALLEST_HAND_SIZE), max)
      const stepped = Number((Math.round(handSize / grain) * grain).toFixed(6))
      if (stepped !== useParticleStore.getState().blackHoleSize) writeByHand({ blackHoleSize: stepped })
      sayMoved([nameSetting(SIMULATION_SETTING_SPECS.blackHoleSize), format(stepped)])
      return handSize > SMALLEST_HAND_SIZE && handSize < max
    }
    const sizeScroll = createScroller((_x, y) => {
      if (!sceneIsLive() || descending()) return false
      const size = useParticleStore.getState().blackHoleSize
      // The finer size the wheel keeps holds while the slider has not moved it elsewhere
      const from = Math.abs(handSize - size) < SIMULATION_SETTING_SPECS.blackHoleSize.step ? handSize : size
      return sizeHole(from * Math.exp(-y / WHEEL_SIZE_PIXELS))
    })

    // The hole goes back to the middle of the screen and is anchored there: C, the scene's menu
    const centreHole = () => {
      const state = useParticleStore.getState()
      if (!placeMoves(state)) return say(NOTHING_PLACED)
      const wasFollowing = state.blackHoleFollowing
      state.anchorBlackHoleAt(0.5, 0.5)
      markUsed('centre')
      if (wasFollowing) tellSwitched()
    }

    // A click, or Enter on the focused scene: an anchored hole follows again from where the pointer is (`x`,
    // `y`; the keyboard has none, and the hole follows from where it stands), a following one is anchored
    // where it stands, its place saved with the settings
    const switchHole = (x?: number, y?: number) => {
      const state = useParticleStore.getState()
      if (!placeMoves(state)) return say(NOTHING_PLACED)
      const wasFollowing = state.blackHoleFollowing
      state.toggleBlackHoleFollowing()
      if (wasFollowing) {
        pointer.x = hole.x
        pointer.y = hole.y
        if (scene.width > 0 && scene.height > 0) state.setBlackHolePosition(hole.x / scene.width, hole.y / scene.height)
      } else if (x !== undefined && y !== undefined) {
        headHole(x, y)
      } else {
        pointer.x = hole.x
        pointer.y = hole.y
      }
      markUsed('click')
      tellSwitched()
    }

    // The hole anchored at a point of the screen: the scene's menu puts it where it was opened
    const putHole = (x: number, y: number) => {
      headHole(x, y)
      const state = useParticleStore.getState()
      const wasFollowing = state.blackHoleFollowing
      if (scene.width > 0 && scene.height > 0) state.anchorBlackHoleAt(pointer.x / scene.width, pointer.y / scene.height)
      if (wasFollowing) tellSwitched()
      markUsed('drag')
    }

    // A frame of the view's ease, `part` of the way there
    const easeStep = (part: number) => {
      if (easeKind === 'turn') turnTo(easeYawFrom + easeYawBy * part, easePitchFrom + (easePitchTo - easePitchFrom) * part)
      else if (easeKind === 'set') {
        placeBetween(easeFrom, easeTo, easeFar, part, DESCENT_KEYS, eased)
        if (movedElsewhere(eased)) easeWrite(eased)
      }
    }

    const easeFrame = (now: number) => {
      easeId = 0
      const written = easeKind === 'turn' ? turned : eased
      if (easeWrote && movedElsewhere(written)) return stopMotion(false)
      const part = easeShare((now - easeAt) / easeLasts)
      easeStep(part)
      easeWrote = true
      if (part < 1) easeId = requestAnimationFrame(easeFrame)
      else stopMotion(false)
    }

    // An ease of the view begins, from the hand's own rAF: a step of its own, held open till it ends (holdStep),
    // as long as its way asks for (camera_ease.ts); at once under reduced motion. `write`: what lays a view of the history, which is no new step
    const startEase = (kind: 'set' | 'turn', write: typeof easeWrite = writeByHand) => {
      stopMotion(true)
      viewAsked = write !== writeByHand
      easeWrite = write
      easeFar = kind === 'set' ? farRadii() : 0
      easeLasts = easeMs(kind === 'set' ? moveSize(easeFrom, easeTo, easeFar) : turnSize(easeYawBy, easePitchTo - easePitchFrom), useWorkspace.getState().hand.move)
      sealStep()
      limitSaid = ''
      quietUntil = 0
      easeKind = kind
      easeWrote = false
      if (input.reducedMotion) {
        easeStep(1)
        easeKind = 'none'
        return
      }
      easeRelease = holdStep()
      easeAt = performance.now()
      easeId = requestAnimationFrame(easeFrame)
    }

    // The camera back where Home puts it, the camera of the preset in use (cameraHome), eased there: Home, the
    // middle button's click, the scene's menu, the button over the scene
    const resetView = () => {
      // Out of a descent first, with the sky lit for it, unless the preset itself is one
      if (descending() && !((cameraHome().cameraFall ?? 0) > 0)) leaveDescent()
      takeFromLoops(CAMERA_KEYS)
      const state = useParticleStore.getState()
      const change = homeChange(state, cameraHome())
      say('View reset')
      markUsed('reset')
      if (Object.keys(change).length === 0) {
        stopMotion(true)
        return
      }
      for (const key of CAMERA_KEYS) {
        easeFrom[key] = state[key]
        easeTo[key] = change[key] ?? state[key]
      }
      startEase('set')
    }

    // The camera to a view of the hand's history (viewBack, viewAgain): Backspace, the button over the scene. Asked again before it is
    // there, it goes on from where it is, and what the view before was still on its way to is reached too
    const easeView = (to: Partial<Record<CameraKey, number>>, write: typeof easeWrite, atOnce: boolean) => {
      const state = useParticleStore.getState()
      const under = viewAsked && !movedElsewhere(eased)
      for (const key of CAMERA_KEYS) {
        easeFrom[key] = state[key]
        easeTo[key] = to[key] ?? (under ? easeTo[key] : state[key])
      }
      startEase('set', write)
      if (!atOnce || easeKind === 'none') return
      easeStep(1)
      stopMotion(false)
    }

    // The camera turned by so many degrees round the hole and above it: eased for a step of the arrows over
    // the scene; at once for a move of a drag on the gizmo, which follows the pointer as a drag on the scene does
    const turnBy = (yawDegrees: number, pitchDegrees: number, ease = true) => {
      takeFromLoops(TURNED_KEYS)
      const state = useParticleStore.getState()
      if (!ease) {
        stopMotion(true)
        beginTurn()
        turnTo(state.cameraYaw + yawDegrees, state.cameraPitch + pitchDegrees)
        return
      }
      markUsed('orbit')
      beginTurn()
      easeYawFrom = state.cameraYaw
      easeYawBy = yawDegrees
      easePitchFrom = state.cameraPitch
      easePitchTo = state.cameraPitch + pitchDegrees
      startEase('turn')
    }

    // The camera's reach by a factor about the middle of the view, eased: the plus and the minus over the scene
    const zoomBy = (factor: number) => {
      stopMotion(false)
      aimZoom(factor, scene.width / 2, scene.height / 2)
    }

    // The camera looks from one side of the hole, eased round it the short way: 1 3 7, the gizmo over the scene
    const lookFromSide = (side: ViewSide) => {
      viewAngles(side, sideAngles)
      takeFromLoops(TURNED_KEYS)
      const state = useParticleStore.getState()
      markUsed(side === 'back' || side === 'left' || side === 'bottom' ? 'opposite' : 'views')
      beginTurn()
      easeYawFrom = state.cameraYaw
      // Auto Orbit's turn on top of Orbit Angle is taken off, so the camera stands on that side
      easeYawBy = wrapDegrees(sideAngles.yaw - turnSpin - state.cameraYaw)
      easePitchFrom = state.cameraPitch
      easePitchTo = state.cameraPitch + wrapDegrees(sideAngles.pitch - state.cameraPitch)
      startEase('turn')
      sayLimit(VIEW_NAMES[side])
    }

    // The hole brought to the middle of the view at a zoom that shows what is round it (FRAME_SHADOW_SHARE),
    // eased: F, a double click or tap on the hole, the button over the scene. The camera moves across its own
    // axes till it sees the hole in the middle, its pan back at none: a radius of the move shifts the hole by
    // the focal length over the hole's depth in radii, M d's own plus the camera's distance less its move in
    // (beginTurn, layCamera of camera_pose.ts), which is also the radius its shadow is drawn in once it stands
    // on the line of sight, before the zoom
    const frameHole = () => {
      seeHole(holeSeen)
      markUsed('frame')
      if (holeSeen.radius <= 0) {
        say('No hole to frame', whyNoHole(useParticleStore.getState()))
        return
      }
      takeFromLoops(CAMERA_KEYS)
      scene.seeZoom(zoomSeen)
      const state = useParticleStore.getState()
      const middleX = scene.width / 2
      const middleY = scene.height / 2
      const shortSide = Math.min(scene.width, scene.height)
      reaching = false
      // Where the camera sees the hole before the zoom: the zoom's fixed point, and the hole as far from it
      // over the zoom
      const seenX = zoomSeen.x + (holeSeen.x - zoomSeen.x) / zoomSeen.zoom
      const seenY = zoomSeen.y + (holeSeen.y - zoomSeen.y) / zoomSeen.zoom
      beginTurn()
      cameraTurn((state.cameraYaw + turnSpin) * DEGREE, state.cameraPitch * DEGREE, turnScratch)
      const depth = turnScratch[6] * turnAtX + turnScratch[7] * turnAtY + farRadii() - state.cameraMoveIn
      if (!(depth > 0)) {
        say('No hole to frame', whyNoHole(useParticleStore.getState()))
        return
      }
      const perRadius = Math.max(zoomSeen.width, zoomSeen.height) / 2 / depth
      for (const key of CAMERA_KEYS) {
        easeFrom[key] = state[key]
        easeTo[key] = state[key]
      }
      // A shadow larger than the share already: the camera backs off along its move in instead, its shadow
      // the smaller as the hole is farther
      const share = FRAME_SHADOW_SHARE * shortSide / perRadius
      easeTo.cameraZoom = fitZoom(share)
      if (share < 1) easeTo.cameraMoveIn = fitMove(state.cameraMoveIn - depth * (1 / share - 1))
      easeTo.cameraX = 0
      easeTo.cameraY = 0
      easeTo.cameraMoveRight = fitMove(state.cameraMoveRight + (seenX - middleX) / perRadius)
      easeTo.cameraMoveUp = fitMove(state.cameraMoveUp + (middleY - seenY) / perRadius)
      startEase('set')
      sayLimit(`${capital(nameNow())} framed`, SIMULATION_SETTING_SPECS.cameraZoom.format(easeTo.cameraZoom))
    }

    // A double click or tap zooms toward the point it was on, or frames the hole where it was on the hole;
    // on a hole already as large as framing would show it, it zooms in on the hole, since it never zooms out
    const zoomInAt = (x: number, y: number, onHole: boolean) => {
      limitSaid = ''
      seeHole(holeSeen)
      const framed = holeSeen.radius >= FRAME_SHADOW_SHARE * Math.min(scene.width, scene.height) * 0.98
      if (onHole && !framed) {
        frameHole()
        return
      }
      if (onHole) aimZoom(DOUBLE_ZOOM, holeSeen.x, holeSeen.y)
      else aimZoom(DOUBLE_ZOOM, x, y)
      markUsed('point')
    }

    // The scene's menu, opened at a point of the screen (scene_menu.tsx)
    const openMenu = (x: number, y: number, byKey: boolean, byTouch = false) => {
      useScenePointerStore.setState({ menu: { x, y, onHole: !descending() && onHoleAt(x, y, MOUSE_GRAB_SHADOWS, MIN_MOUSE_GRAB_RADIUS), byKey, byTouch } })
      markUsed('menu')
    }

    // The hole, carried, is let go where it is: anchored there by a mouse or pen, its place saved with the
    // settings; a finger leaves it following or anchored as it was
    const dropHole = () => {
      pointer.holding = false
      if (scene.width <= 0 || scene.height <= 0) return
      const state = useParticleStore.getState()
      if (gestureType === 'touch') state.setBlackHolePosition(pointer.x / scene.width, pointer.y / scene.height)
      else state.anchorBlackHoleAt(pointer.x / scene.width, pointer.y / scene.height)
    }

    // The hole carried to under the pointer, as far from it as it was grabbed: with Shift along the one line,
    // across or down, it has gone further along since the press; within SNAP_SLOP of the frame's middle lines
    // it holds on to them, which Alt lets it pass
    const carryHole = (x: number, y: number, alongOne: boolean, free: boolean) => {
      let toX = x + grabOffsetX
      let toY = y + grabOffsetY
      if (alongOne && Math.abs(x - pressX) >= Math.abs(y - pressY)) toY = pressY + grabOffsetY
      else if (alongOne) toX = pressX + grabOffsetX
      const middleX = scene.width / 2
      const middleY = scene.height / 2
      const holdX = !free && Math.abs(toX - middleX) <= SNAP_SLOP
      const holdY = !free && Math.abs(toY - middleY) <= SNAP_SLOP
      if (holdX) toX = middleX
      if (holdY) toY = middleY
      if (holdX !== snappedX || holdY !== snappedY) tellSnap(holdX, holdY)
      headHole(toX, toY)
      markUsed(alongOne ? 'dragLine' : free ? 'dragFree' : 'drag')
    }

    // The hole sized by a drag of its edge, so the edge follows the pointer: its size times the pointer's
    // distance from its middle over the press's
    const sizeByEdge = (x: number, y: number) => {
      const size = sizeFrom * Math.max(Math.hypot(x - edgeX, y - edgeY), 1) / edgeFrom
      if (size < SMALLEST_HAND_SIZE) sayLimit(`Dragging makes the ${nameNow()} no smaller`)
      else if (size > SIMULATION_SETTING_SPECS.blackHoleSize.max) sayLimit(`The ${nameNow()} gets no larger`)
      sizeHole(size)
      markUsed('size')
    }

    // A drag that moves two settings of the setup at once is one named step of its history: each move takes
    // back the step the drag has made so far and writes the whole way from the press as one (recordAs). The
    // history joins what a press writes only while each write moves the same settings (kindOf of
    // setting_history.ts), and a move of such a drag changes now one of the two, now both
    const writeDrag = (label: string, patch: Parameters<typeof useParticleStore.setState>[0]) => {
      if (dragStep && lastStep() === dragStep) undo()
      const before = lastStep()
      recordAs(label, () => useParticleStore.setState(patch))
      const made = lastStep()
      dragStep = made !== before ? made : null
    }
    // Such a drag taken back (Escape) leaves no step and nothing to put again, as any drag taken back does: its
    // step is undone, and one of its settings (`key`) written a step off and back, which the history joins,
    // drops as no move at all and takes what stood ahead with (note of setting_history.ts). A drag that wrote
    // nothing has nothing to take back
    const unwriteDrag = (patch: Parameters<typeof useParticleStore.setState>[0], key: AxisKeys['lean'] | 'companionDistance' | 'spawnX') => {
      const step = dragStep
      dragStep = null
      if (!step) return
      if (lastStep() !== step) {
        // Another hand has written since: the settings go back as a step of their own
        useParticleStore.setState(patch)
        return
      }
      undo()
      const value = useParticleStore.getState()[key]
      const { max, step: grain } = SIMULATION_SETTING_SPECS[key]
      useParticleStore.setState({ [key]: value + grain <= max ? value + grain : value - grain })
      useParticleStore.setState({ [key]: value })
    }

    // The spin's axis laid by a drag of its tip, which stays under the pointer as far from it as it was taken:
    // the tip's way from the hole's middle is the axis as the camera sees it, across and down the screen, its
    // length the axis's own share across the line of sight (axisLaid of camera_pose.ts), on the side of the
    // hole, toward the camera or away, it was on at the press; within AXIS_AT_CAMERA of the middle the axis
    // lies along the line to the camera. On the sliders' steps. A planet's own axis is laid the same way (axisKeys)
    const dragAxis = (x: number, y: number) => {
      if (!seeHandles()) return
      const state = useParticleStore.getState()
      let across = (x + grabOffsetX - holeSeen.x) / handles.arm
      let down = (y + grabOffsetY - holeSeen.y) / handles.arm
      const length = Math.hypot(across, down)
      if (length * handles.arm < AXIS_AT_CAMERA) {
        across = 0
        down = 0
      } else if (length * handles.arm > handles.arm + EDGE_SLOP) sayLimit('Side-on to the camera')
      const { way, lean } = axisKeys(state)
      axisLaid(axisSet, across, down, axisNear, scene.frame.composite.holeTurn, state[way])
      const leans = onStep(leanBy(lean, axisSet.spinTilt), SIMULATION_SETTING_SPECS[lean])
      const goes = onStep(axisSet.spinAxis, SIMULATION_SETTING_SPECS[way])
      if (leans !== state[lean] || goes !== state[way]) writeDrag(lean === 'spinTilt' ? AXIS_STEP : PLANET_AXIS_STEP, { [lean]: leans, [way]: goes })
      sayHandle('axis', true)
      markUsed('handle')
    }

    // The hole's depth laid by a drag of its knob along the rail, the rail's length the field's: Depth from
    // where it stood at the press, by the pointer's way along the rail. The hole sits no nearer than Nearest
    // Pivot (pivotOf of camera_pose.ts), which is said where the knob passes it
    const dragDepth = (x: number, y: number) => {
      if (!seeHandles()) return
      const state = useParticleStore.getState()
      const spec = SIMULATION_SETTING_SPECS.blackHoleDepth
      const wanted = depthFrom + alongRail(handles, x, y) - railFrom
      const blackHoleDepth = onStep(wanted, spec)
      if (wanted < spec.min - spec.step) sayLimit('The field\'s near end')
      else if (wanted > spec.max + spec.step) sayLimit('The field\'s far end')
      else if (blackHoleDepth < state.threeDNearest * 100) sayLimit(`Nearest Pivot lets the ${nameNow()} no nearer`, SIMULATION_SETTING_SPECS.threeDNearest.format(state.threeDNearest))
      if (blackHoleDepth !== state.blackHoleDepth) useParticleStore.setState({ blackHoleDepth })
      sayHandle('depth', true)
      markUsed('depth')
    }

    // The start's middle laid under the pointer, as far from it as it was taken, on the plane the flight begins in
    // (scene.placeStartFor), in whole units: with Shift along the one line, across or up, it has gone further along since
    // the press; within SNAP_SLOP of the line of flight it holds on to it, which Alt lets it pass
    const dragStart = (x: number, y: number, alongOne: boolean, free: boolean) => {
      const state = useParticleStore.getState()
      if (!scene.placeStartFor(x + grabOffsetX, y + grabOffsetY, state.farZ, startPlace)) {
        sayLimit('The start is edge on', 'Turn the camera to face it')
        return
      }
      let { x: right, y: up } = startPlace
      if (alongOne && Math.abs(right - startFromX) >= Math.abs(up - startFromY)) up = startFromY
      else if (alongOne) right = startFromX
      // SNAP_SLOP pixels where the pointer is, on that plane
      const { x: atX, y: atY } = startPlace
      const snap = !free && scene.placeStartFor(x + grabOffsetX + SNAP_SLOP, y + grabOffsetY, state.farZ, startPlace) ? Math.hypot(startPlace.x - atX, startPlace.y - atY) : 0
      if (Math.abs(right) <= snap) right = 0
      if (Math.abs(up) <= snap) up = 0
      const { min, max } = SIMULATION_SETTING_SPECS.spawnX
      if (Math.max(Math.abs(right), Math.abs(up)) > max) sayLimit('The start goes no farther')
      const spawnX = Math.round(Math.min(Math.max(right, min), max))
      const spawnY = Math.round(Math.min(Math.max(up, min), max))
      if (spawnX !== state.spawnX || spawnY !== state.spawnY) writeDrag(START_STEP, { spawnX, spawnY })
      showStart()
      sayHandle('start', true)
      markUsed('start')
    }

    // The start widened by a drag of its rim, so the rim follows the pointer: its radius and what the pointer's distance
    // from its middle has grown by since the press, both on the plane it stands in
    const spreadStart = (x: number, y: number) => {
      const state = useParticleStore.getState()
      if (!scene.placeStartFor(x, y, state.farZ, startPlace)) return
      const { min, max } = SIMULATION_SETTING_SPECS.spawnRadius
      const wanted = spreadFrom + Math.hypot(startPlace.x - state.spawnX, startPlace.y - state.spawnY) - spreadAt
      if (wanted < min) sayLimit('All from one line')
      else if (wanted > max) sayLimit('The start gets no wider')
      const spawnRadius = Math.round(Math.min(Math.max(wanted, min), max))
      if (spawnRadius !== state.spawnRadius) useParticleStore.setState({ spawnRadius })
      showStart()
      sayHandle('spread', true)
      markUsed('start')
    }

    // The start's own keys, while it is placed: W A S D move it as they move the hole, the brackets size it as they size
    // the hole, Escape ends it. False for another key
    const startKey = (event: KeyboardEvent) => {
      const { spawnX: aside, spawnRadius: wide } = SIMULATION_SETTING_SPECS
      if (event.key === 'Escape') {
        endPlacing()
        return 'The start is placed'
      }
      const key = holeKeyOf(event.code, event.key)
      const larger = key === 'larger'
      if (!key || !(larger || key === 'smaller' || key in HOLE_KEY_STEPS)) return ''
      takeFromLoops(START_KEYS)
      const state = useParticleStore.getState()
      if (larger || key === 'smaller') {
        const by = event.shiftKey ? START_KEY_WIDER_FINE : START_KEY_WIDER
        const spawnRadius = Math.round(Math.min(Math.max(larger ? Math.max(state.spawnRadius * by, state.spawnRadius + 1) : Math.min(state.spawnRadius / by, state.spawnRadius - 1), wide.min), wide.max))
        useParticleStore.setState({ spawnRadius })
        sayHandle('spread', true)
      } else {
        const step = Math.max(state.farZ * START_KEY_SHARE * (event.shiftKey ? 0.2 : 1), 1)
        const [stepX, stepY] = HOLE_KEY_STEPS[key as keyof typeof HOLE_KEY_STEPS]
        const laid = (value: number) => Math.round(Math.min(Math.max(value, aside.min), aside.max))
        useParticleStore.setState({ spawnX: laid(state.spawnX + stepX * step), spawnY: laid(state.spawnY - stepY * step) })
        sayHandle('start', true)
      }
      showStart()
      markUsed('start')
      const { spawnX, spawnY, spawnRadius } = useParticleStore.getState()
      return `The start is ${aside.format(spawnX)} right, ${aside.format(spawnY)} up, ${wide.format(spawnRadius)} in radius`
    }

    // The second hole carried to under the pointer, as far from it as it was grabbed, in the plane the pair
    // turns in and about the centre the two keep (scene.placeSecondFor): Distance and Orbit Phase, the two
    // settings that place it. The hand never brings it nearer than where the shadows touch, a gap of the two
    // radii: nearer, the two begin to merge, and the hole would go from under the pointer
    const carrySecond = () => {
      if (!scene.placeSecondFor(firstX + grabOffsetX, firstY + grabOffsetY, placed)) return
      const state = useParticleStore.getState()
      const { companionDistance: distance, companionPhase: phase } = SIMULATION_SETTING_SPECS
      const touching = 1 + state.companionSize
      let asked = placed.distance
      if (placed.gap < touching) {
        asked += touching - placed.gap
        sayLimit('The shadows touch here', 'The Distance slider brings them closer')
      } else if (asked > distance.max) sayLimit('The holes go no farther apart')
      // Up to the grain, so a hole held at the touching gap is never under it
      const companionDistance = Math.min(Math.max(Math.ceil(asked * DISTANCE_GRAIN - 1e-6) / DISTANCE_GRAIN, distance.min), distance.max)
      const wrapped = wrapDegrees(placed.phase)
      const companionPhase = Number((Math.round(wrapped / phase.step) * phase.step).toFixed(6))
      if (companionDistance !== state.companionDistance || companionPhase !== state.companionPhase) writeDrag(SECOND_STEP, { companionDistance, companionPhase })
      sayMoved(saidOf(distance, companionDistance), saidOf(phase, companionPhase))
      markUsed('second')
    }
    // The pair turns on while a hand holds the second hole: a frame of the hand's own lays it under the
    // pointer again, as a glide's turns the camera
    const holdSecond = () => {
      holdSecondId = 0
      if (gesture !== 'second' || !dragged) return
      carrySecond()
      holdSecondId = requestAnimationFrame(holdSecond)
    }

    // The browser asked for the pointer's lock on the canvas: its answer comes to handleLockChange, a refusal to `refused` too
    const requestLock = (refused: () => void) => {
      if (typeof canvas.requestPointerLock !== 'function') return refused()
      try {
        const asked: unknown = canvas.requestPointerLock()
        if (asked instanceof Promise) asked.catch(refused)
      } catch {
        refused()
      }
    }

    // A long drag of the mouse goes on past the window's edge: there the canvas asks for the pointer's lock,
    // once a gesture, and while it holds it the pointer's moves add up from where it stood (handlePointerMove).
    // Not before the edge: every lock shows the browser's own notice. The browser gives it within a few seconds
    // of the press, or after the page has itself given one back; refused, the drag goes on as far as the
    // pointer does
    const askLock = () => {
      lockAsked = true
      lockPending = true
      requestLock(() => { lockPending = false })
    }
    // The lock given back by the page: at the gesture's end, however it ends
    const giveLock = () => {
      lockPending = false
      if (document.pointerLockElement === canvas) {
        lockGiving = true
        document.exitPointerLock()
      }
      locked = false
    }
    // Whether a drag of this gesture goes on under the lock: the camera turned or slid, a hole carried. A
    // handle and the rim stay under a pointer the viewer sees
    const drags = () => gesture === 'orbit' || gesture === 'gaze' || gesture === 'slide' || gesture === 'hole' || gesture === 'second'

    // The CSS pixels a slide carries the picture by for each radius the camera moves across its own axes: as
    // many as the hole's shadow is drawn in, so the hole stays under the pointer; over the Earth, as the ground there goes
    const readSlideUnit = (x: number, y: number) => {
      if (groundAt(x, y)) return ground.radius
      seeHole(holeSeen)
      if (holeSeen.radius > 0) return holeSeen.radius
      scene.seeZoom(zoomSeen)
      return Math.max(zoomSeen.radius * zoomSeen.zoom, 1)
    }

    // A slide of the view begins: where the camera stands, for the drag and for Escape
    const startSlide = (moves = true) => {
      loopsFrom = useParticleStore.getState().loops
      if (moves) takeFromLoops(SLID_KEYS)
      const state = useParticleStore.getState()
      slideFromRight = state.cameraMoveRight
      slideFromUp = state.cameraMoveUp
      slideUnit = readSlideUnit(pressX, pressY)
    }

    // The camera moved across its own axes to `right`, `up`, radii, as far as its sliders go, which is said
    const moveBy = (right: number, up: number) => {
      const state = useParticleStore.getState()
      moved.cameraMoveRight = fitMove(right)
      moved.cameraMoveUp = fitMove(up)
      if (Math.abs(moved.cameraMoveRight - right) > MOVE_END_SLACK || Math.abs(moved.cameraMoveUp - up) > MOVE_END_SLACK) sayLimit('The camera moves no farther')
      if (moved.cameraMoveRight !== state.cameraMoveRight || moved.cameraMoveUp !== state.cameraMoveUp) writeByHand(moved)
      saySlide(moved.cameraMoveRight, moved.cameraMoveUp)
    }

    const slideCamera = (x: number, y: number) => {
      // The picture goes with the pointer, so the camera goes the other way across, and up as the pointer goes
      // down
      moveBy(slideFromRight - (x - pressX) / slideUnit, slideFromUp + (y - pressY) / slideUnit)
      markUsed('pan')
    }

    // The wheel's slide of the view (a trackpad's two fingers, a wheel turned sideways), by (dx, dy) CSS pixels
    // of the picture, from where the camera stands now, as far as either way goes on
    const slideScroll = createScroller((dx, dy) => {
      if (!sceneIsLive() || descending()) return false
      takeFromLoops(SLID_KEYS)
      const state = useParticleStore.getState()
      const unit = readSlideUnit(scene.width / 2, scene.height / 2)
      slid.right = (fitMove(slid.right) === state.cameraMoveRight ? slid.right : state.cameraMoveRight) - dx / unit
      slid.up = (fitMove(slid.up) === state.cameraMoveUp ? slid.up : state.cameraMoveUp) + dy / unit
      moveBy(slid.right, slid.up)
      markUsed('pan')
      const endsRight = Math.abs(moved.cameraMoveRight - slid.right) > MOVE_END_SLACK
      const endsUp = Math.abs(moved.cameraMoveUp - slid.up) > MOVE_END_SLACK
      if (endsRight) slid.right = moved.cameraMoveRight
      if (endsUp) slid.up = moved.cameraMoveUp
      return !((endsRight || dx === 0) && (endsUp || dy === 0))
    })

    // The gesture ends as it stands (`keep`), or is taken back (Escape, a pointer the browser took away): a
    // carried hole heads back for where it was, a hole sized goes back to its size, a camera turned or slid
    // goes back, Auto Orbit with it, a pinch's zoom and roll go back
    const endGesture = (keep: boolean) => {
      if (gesture === 'hole' && dragged) {
        if (keep) dropHole()
        else {
          pointer.x = holeFromX
          pointer.y = holeFromY
          pointer.holding = holeFromHeld
        }
      } else if (gesture === 'size' && dragged && !keep) {
        handSize = NaN
        writeByHand({ blackHoleSize: sizeFrom })
      } else if (gesture === 'orbit' && dragged && !keep) {
        writeByHand({
          cameraYaw: orbitFromYaw, cameraPitch: orbitFromPitch, cameraMoveRight: slideFromRight, cameraMoveUp: slideFromUp, cameraMoveIn: slideFromIn, cameraSpin: spinFrom, loops: loopsFrom
        })
      } else if (gesture === 'slide' && dragged && !keep) {
        writeByHand({ cameraMoveRight: slideFromRight, cameraMoveUp: slideFromUp, loops: loopsFrom })
      } else if (gesture === 'gaze' && dragged && !keep) {
        cancelLook()
      } else if (gesture === 'pinch' && pinchFall > 0 && !keep) {
        stopDescent()
        writeByHand({ cameraFall: pinchFall })
      } else if (gesture === 'pinch' && !keep) {
        writeByHand({ cameraZoom: zoomFrom, cameraX: panFromX, cameraY: panFromY, cameraRoll: rollFrom })
      } else if (gesture === 'axis' && dragged && !keep) {
        const { way, lean } = axisKeys(useParticleStore.getState())
        unwriteDrag({ [lean]: tiltFrom, [way]: axisFrom }, lean)
      } else if (gesture === 'depth' && dragged && !keep) {
        useParticleStore.setState({ blackHoleDepth: depthFrom })
      } else if (gesture === 'start' && dragged && !keep) {
        unwriteDrag({ spawnX: startFromX, spawnY: startFromY }, 'spawnX')
      } else if (gesture === 'spread' && dragged && !keep) {
        useParticleStore.setState({ spawnRadius: spreadFrom })
      } else if ((gesture === 'start' || gesture === 'spread') && dragged) {
        // The picture shows a slow flight's new start only as it comes: the word says what is there and what is not yet
        quietUntil = 0
        say('New particles start here', 'Refill starts them all here', WAY_BACK_STANDS_MS)
      } else if (gesture === 'second' && dragged && !keep) {
        // The knobs as they stood: the pair is where its turn since the press would have brought it untouched
        unwriteDrag({ companionDistance: distanceFrom, companionPhase: phaseFrom }, 'companionDistance')
      }
      cancelLongPress()
      if (holdSecondId) cancelAnimationFrame(holdSecondId)
      holdSecondId = 0
      dragStep = null
      giveLock()
      if (snappedX || snappedY) tellSnap(false, false)
      delete canvas.dataset.gesture
      tellPointer(false, false)
      // A finger's handles stay for its next touch; a mouse's are laid again where it now rests (showHover)
      if (touchHandles) {
        tellHandles(true, '')
        showTouchHandles()
      } else tellHandles(false, '')
      hotHandle = ''
    }

    const releaseCapture = (pointerId: number) => {
      if (pointerId >= 0 && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId)
    }

    const cancelLongPress = () => {
      if (longPressId) window.clearTimeout(longPressId)
      longPressId = 0
    }
    // A finger rested LONG_PRESS_MS without passing its slop: the scene's menu opens where it rests, as iOS
    // sends no contextmenu for it
    const longPress = () => {
      longPressId = 0
      if (gesture === 'none' || gesture === 'spent' || gesture === 'pinch' || dragged || gestureType !== 'touch') return
      endGesture(true)
      gesture = 'spent'
      rightUpAt = performance.now()
      openMenu(pressX, pressY, false, true)
    }

    // The twist of the line between two fingers, degrees, the screen's way round
    const twistOf = () => Math.atan2(secondY - firstY, secondX - firstX) / DEGREE

    // Two fingers on the scene: the first one's gesture ends as it stands; their spread zooms the camera about
    // the point between them, and that point goes where they carry it
    const startPinch = (event: PointerEvent) => {
      endGesture(true)
      hideTouchHandles()
      gesture = 'pinch'
      pinchId = event.pointerId
      secondX = event.clientX
      secondY = event.clientY
      canvas.setPointerCapture(event.pointerId)
      takeFromLoops(ZOOMED_KEYS)
      pinchFrom = Math.max(Math.hypot(secondX - firstX, secondY - firstY), 1)
      const state = useParticleStore.getState()
      pinchFall = descending() ? state.cameraFall : 0
      zoomFrom = state.cameraZoom
      panFromX = state.cameraX
      panFromY = state.cameraY
      rollFrom = state.cameraRoll
      twistFrom = twistOf()
      rollingFrom = NaN
      reaching = false
      holdPoint((firstX + secondX) / 2, (firstY + secondY) / 2)
      canvas.dataset.gesture = 'pinch'
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (looking && event.pointerType === 'mouse' && (event.button === 0 || event.button === 2)) lookPress = { at: event.timeStamp, paced: false, pace: useWorkspace.getState().hand.mouse }
      if (!sceneIsLive() || looking) return
      dropRetake()
      const touch = event.pointerType === 'touch'
      stopMotion(true)
      // A press on the scene with its menu open closes the menu and does nothing else; the right button's goes
      // on, to open the menu where it now is
      if (useScenePointerStore.getState().menu) {
        useScenePointerStore.setState({ menu: null })
        if (gesture === 'none' && event.isPrimary && (touch || event.button !== 2)) {
          canvas.setPointerCapture(event.pointerId)
          gesture = 'spent'
          gestureId = event.pointerId
          gestureType = event.pointerType
          gestureButton = 0
          return
        }
      }
      if (gesture !== 'none') {
        // A second finger while the first one's gesture runs pinches; any other pointer waits for the lift
        if (touch && gestureType === 'touch' && pinchId < 0 && (gesture !== 'spent')) startPinch(event)
        return
      }
      // The buttons past the right one are the browser's: back and forward
      if (!event.isPrimary || event.button > 2) return
      // The middle button's press would start the browser's own scroll
      if (event.button === 1) event.preventDefault()
      canvas.setPointerCapture(event.pointerId)
      const x = event.clientX
      const y = event.clientY
      gestureId = event.pointerId
      gestureType = event.pointerType
      gestureButton = touch ? 0 : Math.max(event.button, 0)
      pressX = x
      pressY = y
      firstX = x
      firstY = y
      dragged = false
      pinchId = -1
      limitSaid = ''
      quietUntil = 0
      hovering = false
      movedAt = event.timeStamp
      const state = useParticleStore.getState()
      const hand = useWorkspace.getState().hand
      // The ground goes with the pointer over the Earth
      orbitRate = (groundAt(event.clientX, event.clientY) ? groundDegrees() : ORBIT_DEGREES_PER_PIXEL) * hand.orbit
      orbitFlip = hand.invertOrbit ? -1 : 1
      orbitAcross = uprightAt(state.cameraPitch)
      orbitFromYaw = state.cameraYaw
      orbitFromPitch = state.cameraPitch
      lockAsked = false
      dragStep = null
      const falls = descending()
      const places = !falls && gestureButton === 0 && isPlacing()
      const handle = gestureButton !== 0 || falls ? '' : places ? startOn(x, y, event.pointerType) : handleOn(x, y, event.pointerType)
      if (falls) {
        gesture = 'gaze'
        pressLook()
      } else if (gestureButton !== 0) {
        gesture = 'slide'
        startSlide(false)
      } else if (handle === 'start' || handle === 'spread') {
        gesture = handle
        grabOffsetX = knobX - x
        grabOffsetY = knobY - y
        startFromX = state.spawnX
        startFromY = state.spawnY
        spreadFrom = state.spawnRadius
        spreadAt = scene.placeStartFor(x, y, state.farZ, startPlace) ? Math.max(Math.hypot(startPlace.x - startFromX, startPlace.y - startFromY), 1) : spreadFrom
      } else if (handle !== '') {
        // The handle goes on from where it stands, as far from the pointer as it was taken
        gesture = handle
        grabOffsetX = (handle === 'axis' ? handles.tipX : handles.knobX) - x
        grabOffsetY = (handle === 'axis' ? handles.tipY : handles.knobY) - y
        const { way, lean } = axisKeys(state)
        tiltFrom = state[lean]
        axisFrom = state[way]
        axisNear = !handles.far
        depthFrom = state.blackHoleDepth
        railFrom = alongRail(handles, x, y)
      } else if (!places && picksUpSecond(x, y, event.pointerType)) {
        gesture = 'second'
        grabOffsetX = secondSeen.x - x
        grabOffsetY = secondSeen.y - y
        distanceFrom = state.companionDistance
        phaseFrom = state.companionPhase
      } else if (!places && !touch && onEdgeAt(x, y)) {
        gesture = 'size'
        sizeFrom = state.blackHoleSize
        edgeX = holeSeen.x
        edgeY = holeSeen.y
        edgeFrom = Math.max(Math.hypot(x - edgeX, y - edgeY), 1)
      } else if (!places && picksUpHole(x, y, event.pointerType)) {
        gesture = 'hole'
        grabOffsetX = holeSeen.x - x
        grabOffsetY = holeSeen.y - y
        holeFromX = pointer.x
        holeFromY = pointer.y
        holeFromHeld = pointer.holding
      } else if (!touch && event.shiftKey) {
        gesture = 'slide'
        startSlide(false)
      } else {
        gesture = 'orbit'
        beginTurn(false)
      }
      if (touch) longPressId = window.setTimeout(longPress, LONG_PRESS_MS)
    }

    // The gesture's pointer moved past its slop: the drag begins
    const startDrag = () => {
      dragged = true
      cancelLongPress()
      canvas.dataset.gesture = gesture
      // A finger that drags anything but a handle puts its handles away; a hand that carries a hole shows none
      if (gesture !== 'axis' && gesture !== 'depth') {
        if (gesture === 'start' || gesture === 'spread') {
          takeFromLoops(START_KEYS)
          const { spawnX, spawnY, spawnRadius } = useParticleStore.getState()
          startFromX = spawnX
          startFromY = spawnY
          spreadFrom = spawnRadius
        }
        hideTouchHandles()
        tellHandles(false, '')
      }
      // What a loop leads is the hand's from here, and the gesture goes on from where it stands now
      if (useParticleStore.getState().loops !== '') {
        if (gesture === 'orbit') beginTurn()
        else if (gesture === 'slide') startSlide()
      }
      if (gesture === 'hole') {
        pointer.holding = true
        tellPointer(false, true)
        setCanvasCursor('grabbing')
      } else if (gesture === 'second') {
        tellPointer(false, true, false, true)
        setCanvasCursor('grabbing')
        holdSecondId = requestAnimationFrame(holdSecond)
      } else if (gesture === 'axis' || gesture === 'depth') {
        tellPointer(false, false)
        tellHandles(true, gesture, true)
        setCanvasCursor(handleCursor(gesture, true, pressX, pressY))
      } else if (gesture === 'start' || gesture === 'spread') {
        tellPointer(false, false)
        tellHandles(false, gesture, true)
        setCanvasCursor(handleCursor(gesture, true, pressX, pressY))
      } else if (gesture === 'orbit' || gesture === 'slide' || gesture === 'gaze') {
        setCanvasCursor('grabbing')
      }
    }

    const handlePointerMove = (event: PointerEvent) => {
      if (looking) {
        if (event.pointerType === 'mouse') lookMoved(event)
        return
      }
      let x = event.clientX
      let y = event.clientY
      // Under the lock the pointer stands still and reports its moves alone, which carry it on from the edge
      if (locked && event.pointerId === gestureId) {
        lockX += event.movementX
        lockY += event.movementY
        x = lockX
        y = lockY
      }
      // A mouse whose button lifted where no lift reached the scene (outside the window, the lock gone) ends
      // the wait for it
      if (gesture === 'spent' && event.pointerType === 'mouse' && event.buttons === 0 && gestureType !== 'touch') {
        gesture = 'none'
        gestureId = -1
      }
      if (gesture === 'pinch') {
        if (event.pointerId === gestureId) {
          firstX = x
          firstY = y
        } else if (event.pointerId === pinchId) {
          secondX = x
          secondY = y
        } else return
        if (pinchFall > 0) {
          pinchDescent(pinchFall, Math.max(Math.hypot(secondX - firstX, secondY - firstY), 1) / pinchFrom)
          return
        }
        anchorAt.x = (firstX + secondX) / 2
        anchorAt.y = (firstY + secondY) / 2
        // The fingers' twist rolls the camera with them, once it has passed TWIST_STARTS
        const twist = wrapDegrees(twistOf() - twistFrom)
        if (rollingFrom !== rollingFrom && Math.abs(twist) > TWIST_STARTS) rollingFrom = twist
        const roll = rollingFrom === rollingFrom ? Math.round(wrapDegrees(rollFrom - (twist - rollingFrom)) * ROLL_GRAIN) / ROLL_GRAIN : NaN
        zoomCamera(zoomFrom * Math.max(Math.hypot(secondX - firstX, secondY - firstY), 1) / pinchFrom, roll)
        markUsed('zoom')
        markUsed('pan')
        return
      }
      if (gesture === 'none') {
        if (event.pointerType !== 'mouse' || !sceneIsLive()) return
        followMouse(x, y)
        showHover(x, y, event.shiftKey)
        return
      }
      if (event.pointerId !== gestureId || gesture === 'spent') return
      firstX = x
      firstY = y
      if (!dragged && Math.hypot(x - pressX, y - pressY) > (gestureType === 'touch' ? TOUCH_DRAG_THRESHOLD : MOUSE_DRAG_THRESHOLD)) startDrag()
      if (!dragged) return
      if (gesture === 'hole') carryHole(x, y, event.shiftKey, event.altKey)
      else if (gesture === 'size') sizeByEdge(x, y)
      else if (gesture === 'orbit') dragTurn(x, y, event.timeStamp)
      else if (gesture === 'gaze') dragLookBy(x - pressX, y - pressY)
      else if (gesture === 'slide') slideCamera(x, y)
      else if (gesture === 'axis') dragAxis(x, y)
      else if (gesture === 'depth') dragDepth(x, y)
      else if (gesture === 'start') dragStart(x, y, event.shiftKey, event.altKey)
      else if (gesture === 'spread') spreadStart(x, y)
      else if (gesture === 'second') carrySecond()
      if (!lockAsked && gestureType === 'mouse' && drags() &&
        (x <= 0 || y <= 0 || x >= window.innerWidth - LOCK_EDGE || y >= window.innerHeight - LOCK_EDGE)) askLock()
    }

    // The browser answered the lock: given, the pointer's moves add up from where it stood; given after the
    // drag was over, it goes straight back. Taken away while the drag runs and the page still has the focus,
    // it was Escape, which the browser keeps to itself under a lock: the gesture is taken back as Escape takes
    // it, and the pointer is the canvas's again till its button lifts
    const handleLockChange = () => {
      lockPending = false
      if (looking && document.pointerLockElement !== canvas) {
        lookTakenAt = performance.now()
        endLook()
        return
      }
      if (document.pointerLockElement === canvas) {
        if (lookAsked) {
          beginLook()
          return
        }
        if (!dragged || !drags()) {
          giveLock()
          return
        }
        locked = true
        lockX = firstX
        lockY = firstY
        return
      }
      const taken = locked && !lockGiving
      locked = false
      lockGiving = false
      if (!taken || gesture === 'none' || gesture === 'spent') return
      const pointerId = gestureId
      if (document.hasFocus()) cancelByKey()
      try {
        canvas.setPointerCapture(pointerId)
      } catch {
        // The pointer has gone: its next move with no button down ends the wait (handlePointerMove)
      }
    }
    // Refused, the drag goes on as far as the pointer does; the capture the browser may have let go is taken again
    const handleLockError = () => {
      lockPending = false
      lookRefused()
      if (gesture === 'none' || canvas.hasPointerCapture(gestureId)) return
      try {
        canvas.setPointerCapture(gestureId)
      } catch {
        // The pointer has gone
      }
    }

    // A click or a tap that did not drag: a double one zooms toward the point, or frames the hole where it is
    // on the hole, and moves no hole: the switch its first click made is taken back. A single click sets a
    // following hole down where it is, and picks up an anchored one when it is on it (`onHole`); beside an
    // anchored hole it moves nothing, so a stray click never sends the hole across the scene. A single tap
    // does nothing, as a finger has no hover for the hole to follow
    const tapped = (x: number, y: number, now: number, onHole: boolean) => {
      const double = now - tapTime < DOUBLE_MS && Math.hypot(x - tapX, y - tapY) < DOUBLE_SLOP
      tapTime = double ? -Infinity : now
      tapX = x
      tapY = y
      if (double) {
        if (tapStep && lastStep() === tapStep) undo()
        tapStep = null
        const touch = gestureType === 'touch'
        zoomInAt(x, y, onHoleAt(x, y, touch ? TOUCH_GRAB_SHADOWS : MOUSE_GRAB_SHADOWS, touch ? MIN_TOUCH_GRAB_RADIUS : MIN_MOUSE_GRAB_RADIUS))
      } else if (gestureType !== 'touch' && (onHole || useParticleStore.getState().blackHoleFollowing)) {
        const before = lastStep()
        switchHole(x, y)
        const made = lastStep()
        tapStep = made !== before ? made : null
      } else {
        tapStep = null
        // A finger's tap on the hole shows its handles, and one elsewhere puts them away
        if (gestureType === 'touch' && (onHole || onHandledAt(x, y))) showTouchHandles()
        else if (gestureType === 'touch') hideTouchHandles()
      }
    }

    const handlePointerUp = (event: PointerEvent) => {
      // Mouse Look is left as it is entered, by a click
      if (lookPress && event.pointerType === 'mouse') {
        const clicked = !lookPress.paced && event.timeStamp - lookPress.at < LOOK_CLICK_MS
        lookPress = null
        if (!clicked) return
        // The browser asks for a menu after the right button's lift: this one only frees
        if (event.button === 2) rightUpAt = event.timeStamp
        freeMouse()
        markUsed('lookFree')
        return
      }
      if (gesture === 'pinch') {
        // The pinch is over with its first finger lifted; the other ends nothing when it lifts
        if (event.pointerId !== gestureId && event.pointerId !== pinchId) return
        endGesture(true)
        gesture = 'spent'
        if (event.pointerId === gestureId) gestureId = pinchId
        pinchId = -1
        return
      }
      if (event.pointerId !== gestureId) return
      cancelLongPress()
      const was = gesture
      const wasDragged = dragged
      if (was !== 'spent') endGesture(true)
      gesture = 'none'
      gestureId = -1
      if (was === 'orbit' && wasDragged) startGlide(event.timeStamp)
      if (was !== 'spent' && !wasDragged) {
        // Not dragged, the right button asks for the scene's menu and the middle one puts the camera back
        if (gestureButton === 2) {
          rightUpAt = event.timeStamp
          openMenu(event.clientX, event.clientY, false)
        } else if (gestureButton === 1) resetView()
        // A press on the start that did not drag moves nothing; one beside it says the start is placed
        else if (was === 'start' || was === 'spread') tapStep = null
        else if (isPlacing()) {
          tapStep = null
          endPlacing()
        }
        // With Mouse Look on a click gives the camera the mouse, wherever it falls
        else if (gestureType === 'mouse' && useWorkspace.getState().hand.mouseLook) takeMouse()
        // A press on a handle that did not drag moves nothing, and is no click on the hole under it
        else if (was === 'axis' || was === 'depth' || was === 'gaze') tapStep = null
        else tapped(event.clientX, event.clientY, event.timeStamp, was === 'hole')
      } else if (gestureButton === 2) rightUpAt = event.timeStamp
      if (event.pointerType === 'mouse') showHover(event.clientX, event.clientY, event.shiftKey)
      else setCanvasCursor('')
    }

    // The browser took the pointer away (a scroll or a zoom of its own, a lost capture): the gesture is taken
    // back, as Escape takes it
    const handlePointerCancel = (event: PointerEvent) => {
      if (event.pointerId !== gestureId && event.pointerId !== pinchId) return
      if (gesture !== 'spent') endGesture(false)
      cancelLongPress()
      releaseCapture(gestureId)
      releaseCapture(pinchId)
      gesture = 'none'
      gestureId = -1
      pinchId = -1
      setCanvasCursor('')
    }

    // A capture lost without a lift or a cancel (the canvas hidden, a dialog over it) ends the gesture the same way
    const handleLostCapture = (event: PointerEvent) => {
      if (gesture === 'none' || gesture === 'spent' || event.pointerId !== gestureId) return
      // The pointer's lock takes the capture's place: its pointer's events come to the canvas as before
      if (locked || lockPending || document.pointerLockElement === canvas) return
      handlePointerCancel(event)
    }

    // The mouse left the scene with no gesture running: nothing is under it to grab
    const handlePointerLeave = (event: PointerEvent) => {
      if (gesture !== 'none' || event.pointerType !== 'mouse') return
      dropRetake()
      hovering = false
      setCanvasCursor('')
      tellPointer(false, false)
      tellHandles(false, '')
      hotHandle = ''
    }

    // The browser's own menu never opens over the scene. The right button's press and lift open the scene's
    // (handlePointerUp), since some systems ask for a menu at the press, before a drag can be told from a
    // click; what comes here with no right button behind it is the keyboard's ask (Shift+F10, the Menu key),
    // answered at the hole, or a finger's long press, answered where it rests unless the long press's own
    // timer has opened it
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault()
      if (!sceneIsLive() || looking) return
      if ((gesture !== 'none' && gestureButton === 2) || event.timeStamp - rightUpAt < RIGHT_UP_MS) return
      if (gesture !== 'none' && gestureType === 'touch') {
        if (dragged || gesture === 'spent' || gesture === 'pinch') return
        endGesture(true)
        gesture = 'spent'
        openMenu(event.clientX, event.clientY, false, true)
        return
      }
      seeHole(holeSeen)
      if (holeSeen.radius > 0 && !descending()) openMenu(holeSeen.x, holeSeen.y, true)
      else openMenu(scene.width / 2, scene.height / 2, true)
    }

    // The middle button's press starts no scroll of the browser's, where it still tells the mouse's own event
    const handleMouseDown = (event: MouseEvent) => {
      if (event.button === 1) event.preventDefault()
      // The right button pressed while another holds a gesture takes it back, as Escape does, and opens no menu
      if (event.button === 2 && gestureButton !== 2 && gestureType === 'mouse' && cancelByKey()) {
        event.preventDefault()
        hushMenu()
      }
    }

    // Escape takes back the gesture under way: the hole goes back to where it was, the camera turns back. The
    // pointers still down end nothing when they lift
    const cancelByKey = () => {
      if (gesture === 'none' || gesture === 'spent') return false
      endGesture(false)
      gesture = 'spent'
      setCanvasCursor('')
      // A pointer that was locked is the canvas's again, so its lift still comes here
      try {
        if (pinchId < 0 && !canvas.hasPointerCapture(gestureId)) canvas.setPointerCapture(gestureId)
      } catch {
        // The pointer has gone: its next move with no button down ends the wait (handlePointerMove)
      }
      return true
    }
    const handleWindowKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && (freeMouse() || cancelByKey())) {
        event.preventDefault()
        event.stopPropagation()
      }
      // Shift pressed over the scene with no gesture: the cursor says a drag slides the view
      if (event.key === 'Shift' && gesture === 'none' && hovering) showHover(hoverX, hoverY, true)
    }
    const handleWindowKeyUp = (event: KeyboardEvent) => {
      if (event.key === 'Shift' && gesture === 'none' && hovering) showHover(hoverX, hoverY, false)
    }

    // A drag on the scene selects none of the text of the panels it passes over
    const handleSelectStart = (event: Event) => {
      if (gesture !== 'none') event.preventDefault()
    }

    // Leaving the window mid-gesture ends it as it stands: a carried hole is dropped where it is
    const handleWindowBlur = () => {
      hovering = false
      freeMouse()
      if (gesture === 'none') {
        giveLock()
        return
      }
      if (gesture !== 'spent') endGesture(true)
      cancelLongPress()
      releaseCapture(gestureId)
      releaseCapture(pinchId)
      gesture = 'none'
      gestureId = -1
      pinchId = -1
      setCanvasCursor('')
    }

    // The keys of a descent, which do what a drag, the wheel and its panel do: false for one that does nothing there
    const descentKey = (event: KeyboardEvent) => {
      const fine = event.shiftKey
      const arrows: Record<string, readonly [number, number]> = { ArrowUp: [1, 0], ArrowDown: [-1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] }
      const arrow = arrows[event.key]
      const looks: Record<string, 'hole' | 'edge' | 'sky'> = { Digit1: 'hole', Numpad1: 'hole', Digit3: 'edge', Numpad3: 'edge', Digit7: 'sky', Numpad7: 'sky' }
      const look = looks[event.code]
      if (arrow) stepLook(arrow[0], arrow[1], fine)
      else if (event.key === '+' || event.key === '=') stepDescent(1, fine)
      else if (event.key === '-' || event.key === '_') stepDescent(-1, fine)
      else if (event.key === ' ') {
        if (!event.repeat) playDescent()
      } else if (look) lookInDescent(look)
      else return false
      return true
    }

    // The camera and the hole from the keyboard, while the scene has the focus (camera_keys.ts): the arrows
    // circle the camera, plus and minus zoom, I J K L slide the view, F frames the
    // hole, 1 3 7 look from a side, Home resets; W A S D move the hole on the screen, the square brackets size
    // it, Enter or Space switches it between following and anchored, C sends it to the middle, Page Up and Page
    // Down change the speed. A key ends the view's ease or glide where it stands. A screen reader is told where
    // the camera or the hole now is
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || !sceneIsLive() || event.key === 'Shift') return
      // A descent's own keys carry on from where its last is going (descentKey)
      if (!descending()) stopMotion(true)
      const status = statusRef.current
      if (isPlacing()) {
        const placed = startKey(event)
        if (placed !== '') {
          event.preventDefault()
          event.stopPropagation()
          if (status) status.textContent = placed
          return
        }
      }
      // Back to the view before the hand's last look round, and with Shift forward again
      if (event.key === 'Backspace') {
        event.preventDefault()
        const went = event.shiftKey ? viewAgain() : viewBack()
        if (status) status.textContent = went ? (event.shiftKey ? 'Next view' : 'Previous view') : 'No other view'
        return
      }
      if (descends(event.code)) {
        event.preventDefault()
        if (event.repeat) return
        toggleDescent()
        if (status) status.textContent = descending() ? 'The camera goes down into the hole' : 'The descent is over'
        return
      }
      if (descending() && event.key !== 'Home') {
        if (descentKey(event)) {
          event.preventDefault()
          const { cameraFall, cameraFallLook } = SIMULATION_SETTING_SPECS
          const state = useParticleStore.getState()
          if (status) status.textContent = `${cameraFall.spokenName} ${cameraFall.format(state.cameraFall)}, ${cameraFallLook.spokenName} ${cameraFallLook.format(state.cameraFallLook)}`
        }
        return
      }
      if (framesHole(event.code)) {
        event.preventDefault()
        if (event.repeat) return
        frameHole()
        if (status) status.textContent = steadOf(useParticleStore.getState()) ? `The ${fullNameNow()} framed in the middle of the view` : 'No hole to frame'
        return
      }
      const side = viewOf(event.code, event.shiftKey)
      if (side) {
        event.preventDefault()
        if (event.repeat) return
        lookFromSide(side)
        if (status) status.textContent = VIEW_NAMES[side]
        return
      }
      if (event.key === 'Home') {
        event.preventDefault()
        if (event.repeat) return
        resetView()
        if (status) status.textContent = describeCamera('Home', useParticleStore.getState())
        return
      }
      const slide = slideOf(event.code)
      if (slide) {
        event.preventDefault()
        if (groundAt(scene.width / 2, scene.height / 2)) {
          takeFromLoops(SLID_KEYS)
          const state = useParticleStore.getState()
          const { across, up } = groundStep(slide, event.shiftKey)
          moveBy(state.cameraMoveRight + across / ground.radius, state.cameraMoveUp + up / ground.radius)
          markUsed('pan')
          if (status) status.textContent = overGlobe() ? describeSlide(useParticleStore.getState()) : inWords(groundMove(moved.cameraMoveRight, moved.cameraMoveUp))
          return
        }
        const change = slideChange(slide, event.shiftKey, useParticleStore.getState())
        if (Object.keys(change).length > 0) writeByHand(change)
        markUsed('pan')
        if (status) status.textContent = describeSlide(useParticleStore.getState())
        return
      }
      const holeKey = holeKeyOf(event.code, event.key)
      if (holeKey) {
        event.preventDefault()
        if (event.repeat && (holeKey === 'switch' || holeKey === 'centre')) return
        let said = ''
        if (holeKey === 'switch') {
          switchHole()
          said = !placeMoves(useParticleStore.getState()) ? NOTHING_PLACED : `The ${fullNameNow()} ${useParticleStore.getState().blackHoleFollowing ? 'follows the pointer' : 'is anchored'}`
        } else if (holeKey === 'centre') {
          centreHole()
          said = placeMoves(useParticleStore.getState()) ? `The ${fullNameNow()} is anchored in the middle` : NOTHING_PLACED
        } else if (holeKey === 'faster' || holeKey === 'slower') {
          changeBaseSpeed((holeKey === 'faster' ? 1 : -1) * SPEED_KEY_PIXELS)
          if (actsNow('baseSpeed')) markUsed('scroll')
          said = !actsNow('baseSpeed') ? NOTHING_FLIES : `${SIMULATION_SETTING_SPECS.baseSpeed.label} ${SIMULATION_SETTING_SPECS.baseSpeed.format(useParticleStore.getState().baseSpeed)}`
        } else if (holeKey === 'larger' || holeKey === 'smaller') {
          sizeHole(useParticleStore.getState().blackHoleSize + (holeKey === 'larger' ? 1 : -1) * (event.shiftKey ? FINE_SIZE_KEY : SIZE_KEY))
          if (steadOf(useParticleStore.getState())) markUsed('size')
          said = !steadOf(useParticleStore.getState()) ? `No hole to size: ${whyNoHole(useParticleStore.getState())}` : `${capital(fullNameNow())} size ${SIMULATION_SETTING_SPECS.blackHoleSize.format(useParticleStore.getState().blackHoleSize)}`
        } else {
          const step = Math.min(scene.width, scene.height) * (event.shiftKey ? FINE_HOLE_KEY_SHARE : HOLE_KEY_SHARE)
          seeHole(holeSeen)
          if (holeSeen.radius <= 0) return
          const [stepX, stepY] = HOLE_KEY_STEPS[holeKey]
          headHole(holeSeen.x + stepX * step, holeSeen.y + stepY * step)
          // A hole moved by a key rests where the key left it
          const state = useParticleStore.getState()
          const wasFollowing = state.blackHoleFollowing
          if (scene.width > 0 && scene.height > 0) state.anchorBlackHoleAt(pointer.x / scene.width, pointer.y / scene.height)
          if (wasFollowing) tellSwitched()
          markUsed('drag')
          said = `${capital(fullNameNow())} moved to ${Math.round(100 * pointer.x / Math.max(scene.width, 1))}% across, ${Math.round(100 * pointer.y / Math.max(scene.height, 1))}% down`
        }
        if (status) status.textContent = said
        return
      }
      if (!cameraKeyChange(event.key, event.shiftKey, useParticleStore.getState(), cameraHome())) return
      event.preventDefault()
      takeFromLoops(event.key.startsWith('Arrow') ? TURNED_KEYS : ZOOMED_KEYS)
      // Read again: the camera stands where a loop had it
      const before = useParticleStore.getState()
      const change = cameraKeyChange(event.key, event.shiftKey, before, cameraHome())
      if (!change) return
      // An arrow's turn of the camera goes the hand's own way (turnBy), so it circles the hole where the hole
      // stands, as a drag does
      if (event.key.startsWith('Arrow') && groundAt(scene.width / 2, scene.height / 2)) {
        const { across, up } = groundStep(event.key.slice(5).toLowerCase() as Slide, event.shiftKey)
        // The camera looks the way the arrow points where it turns its head, and goes over the Earth's top where it circles it
        const degrees = groundDegrees()
        turnBy(across * Math.abs(degrees) * uprightAt(before.cameraPitch), up * degrees, false)
        markUsed('orbit')
        if (status) status.textContent = inWords(groundTurn(turned.cameraYaw, turned.cameraPitch))
        return
      }
      if (event.key.startsWith('Arrow')) {
        turnBy((change.cameraYaw ?? before.cameraYaw) - before.cameraYaw, (change.cameraPitch ?? before.cameraPitch) - before.cameraPitch, false)
      } else if (Object.keys(change).length > 0) writeByHand(change)
      markUsed(event.key.startsWith('Arrow') ? 'orbit' : 'zoom')
      if (status) status.textContent = describeCamera(event.key, useParticleStore.getState())
    }

    // The wheel over the scene zooms the camera toward the pointer, as a trackpad's pinch does (which the
    // browser sends as the wheel with Ctrl), at the viewer's pace and way round (workspace_store.ts); a wheel
    // turned sideways slides the view across, and with the viewer's trackpad on the wheel without Ctrl is two
    // fingers sliding the view both ways. With Shift it changes the speed, with Alt the hole's size. The page
    // behind never scrolls or zooms by it. Over the deck the wheel is the deck's: it never reaches the canvas
    const handleWheel = (event: WheelEvent) => {
      if (!sceneIsLive()) return
      event.preventDefault()
      if (lookPress && (event.buttons & 1) !== 0) {
        const turn = wheelTurn(event)
        turnLookPace(turn.y || turn.x)
        return
      }
      stopMotion(false)
      // A turn of the wheel after a pause is a gesture of its own, which says a limit once again
      if (gesture === 'none' && event.timeStamp - wheelAt > WHEEL_PAUSE_MS) {
        limitSaid = ''
        quietUntil = 0
      }
      wheelAt = event.timeStamp
      const at = event.timeStamp
      const hand = useWorkspace.getState().hand
      const { x, y } = wheelTurn(event)
      // With Shift some browsers turn the wheel sideways
      const pixels = event.shiftKey && y === 0 ? x : y
      const across = event.shiftKey ? 0 : x
      if (descending()) {
        if (hand.trackpad && !event.ctrlKey) scrollLook(-across, -pixels, at)
        else if (pixels !== 0) wheelDescent(pixels * hand.zoom * (hand.invertZoom ? -1 : 1), event.ctrlKey, at)
        return
      }
      if (event.shiftKey) {
        if (pixels === 0) return
        speedScroll.turn(0, pixels, at)
        markUsed('scroll')
      } else if (event.altKey) {
        if (pixels === 0) return
        sizeScroll.turn(0, pixels, at)
        markUsed('sizeWheel')
      } else if (hand.trackpad && !event.ctrlKey) {
        // Two fingers carry the picture as they carry a page
        if (across !== 0 || pixels !== 0) slideScroll.turn(-across, -pixels, at)
      } else {
        if (across !== 0 && !event.ctrlKey) slideScroll.turn(-across, 0, at)
        if (pixels !== 0) wheelZoom(pixels * hand.zoom * (hand.invertZoom ? -1 : 1), looking ? scene.width / 2 : event.clientX, looking ? scene.height / 2 : event.clientY, event.ctrlKey ? PINCH_ZOOM_PIXELS : WHEEL_ZOOM_PIXELS, at)
      }
    }

    // What the scene's menu and the buttons over the scene ask of the hand (scene_pointer_store.ts)
    sceneHand.switchHole = () => switchHole()
    sceneHand.centreHole = centreHole
    sceneHand.putHole = putHole
    sceneHand.resetView = resetView
    sceneHand.easeView = easeView
    // A step of the buttons is three of an arrow's, over the Earth too
    sceneHand.turnBy = (yaw, pitch, eased = true) => {
      if (!eased || !groundAt(scene.width / 2, scene.height / 2)) return turnBy(yaw, pitch, eased)
      const pixels = GROUND_KEY_PIXELS / TURN_DEGREES
      turnBy(yaw * pixels * Math.abs(groundDegrees()), pitch * pixels * groundDegrees())
    }
    sceneHand.zoomBy = zoomBy
    sceneHand.lookFrom = lookFromSide
    sceneHand.frameHole = frameHole
    sceneHand.takeStill = takeStill
    sceneHand.fillField = () => {
      fieldRenewed = true
      sayOverScene('The whole field starts here')
    }

    const handleMotionChange = () => {
      input.reducedMotion = motionQuery.matches
    }

    // The programs an effect builds on first use, started a while after the scene is up (awaitPrograms) and
    // asked after until every one is started
    let prepareId = 0
    const prepare = () => {
      prepareId = scene.prepare() ? 0 : window.setTimeout(prepare, PREPARE_AGAIN_MS)
    }

    // A context lost and not given back in RESTORE_WAIT_MS is asked after through a context of a canvas of its
    // own: refused, the page says the browser's words, since a blocked site's restore never comes; given, it goes
    // at once, and the restore is waited for
    let restoreWaitId = 0
    const handleContextLost = (event: Event) => {
      event.preventDefault()
      // When it went, for the words: the opening's minutes of a cold compile are where a card's watchdog strikes
      const when = sceneUp ? 'while it drew' : 'while its shaders compiled'
      sceneUp = false
      handleWindowBlur()
      scene.loseContext()
      syncLoop()
      window.clearTimeout(restoreWaitId)
      restoreWaitId = window.setTimeout(() => {
        if (!canvasGl.isContextLost()) return
        const asked = getRenderingContext(document.createElement('canvas'))
        if (typeof asked === 'string') setUnsupported(`The browser took back the scene's WebGL context ${when}. ${asked}`)
        else asked.getExtension('WEBGL_lose_context')?.loseContext()
      }, RESTORE_WAIT_MS)
    }

    // The restored context compiles the scene's programs again, which the page waits for as on its first load
    // (awaitPrograms), its line counting them, and prepares the rest after
    const handleContextRestored = () => {
      window.clearTimeout(restoreWaitId)
      scene.restoreContext(readInput())
      syncLoop()
      window.clearTimeout(prepareId)
      prepareId = 0
      if (buildFrameId) cancelAnimationFrame(buildFrameId)
      toldDone = -1
      toldTotal = -1
      awaitPrograms()
    }

    applyViewportSize(true)
    scene.placeHole(readInput())
    titleChanged()
    rebuildTitle()
    shapeLook = shapeLookKey(readTitleStyle())
    openingControl.replay = replayOpening
    openingControl.skip = skipOpening
    openingControl.time = () => opening.over ? null : +opening.time.toFixed(2)
    // The scene's state in numbers for the agent API, asked between frames: renderFrame never calls it
    sceneHooks.measure = scene.measure
    sceneHooks.system = scene.system
    const pastHook = () => scene.past(useParticleStore.getState())
    sceneHooks.past = pastHook
    sceneHooks.compiling = scene.compiling
    // The agent API's steps at a fixed frame rate (scene_hooks.ts): the page paused, so its loop steps nothing
    // between, and the scene stepped here, the last step drawn
    const stepHook = (count: number, dt: number, seed?: number) => {
      if (!scene.ready()) return 0
      if (!useParticleStore.getState().isPaused) useParticleStore.setState({ isPaused: true })
      if (seed !== undefined) {
        scene.reseed(seed)
        scene.time = 0
        scene.restart(readInput())
      }
      for (let step = 0; step < count; step++) scene.advance(dt, readInput(dt), step === count - 1)
      return count
    }
    sceneHooks.step = stepHook
    const momentHook = (): SceneStood | null => {
      const { isPaused } = useParticleStore.getState()
      if (!sceneIsLive()) return null
      // One asked for and not yet laid is where the scene stands
      if (momentAsked) return momentAsked
      const loops = Object.fromEntries(Object.entries(loopShares).map(([key, share]) => [key, Number(share.toFixed(6))]))
      return { moment: { ...scene.tellMoment(), ...(Object.keys(loops).length > 0 ? { loops } : {}) }, paused: isPaused || momentHeld }
    }
    sceneHooks.moment = momentHook
    // Laid by a frame of the loop, which a pause would keep from coming
    const layMomentHook = (stood: SceneStood) => {
      momentAsked = stood
      useParticleStore.setState({ isPaused: false })
    }
    sceneHooks.layMoment = layMomentHook

    // A face that missed the timeout is swapped in once every pending font has loaded
    document.fonts?.ready.then(() => {
      if (disposed) return
      rebuildTitle()
      // and a shape's words drawn before it, drawn again as they are next shown
      for (const [written, madeIn] of shapesMade) if (madeIn !== ANY_LOOK) shapesMade.delete(written)
    })
    const unsubscribeStore = useParticleStore.subscribe(syncLoop)
    const unsubscribeSettle = useParticleStore.subscribe((state, before) => {
      if (state.settleField === before.settleField) return
      input.unsettled = !state.settleField
      fieldRenewed = true
    })
    // The start placed by its button, and shown for a moment as its rows alone move it: a preset or a link moves more
    const unsubscribePlacing = useScenePointerStore.subscribe((state, before) => {
      if (state.placing === before.placing) return
      placing = state.placing
      showStart()
      if (!placing) {
        hotHandle = ''
        tellHandles(false, '')
        setCanvasCursor('')
      }
    })
    const unsubscribeStart = useParticleStore.subscribe((state, before) => {
      if (state.spawnX === before.spawnX && state.spawnY === before.spawnY && state.spawnRadius === before.spawnRadius) return
      const now = state as unknown as Record<string, unknown>
      const was = before as unknown as Record<string, unknown>
      for (const key of SIMULATION_SETTING_KEYS) if (now[key] !== was[key] && !(START_KEYS as readonly string[]).includes(key)) return
      window.clearTimeout(peekId)
      peekId = window.setTimeout(() => {
        peekId = 0
        showStart()
      }, START_PEEK_MS)
      showStart()
    })
    const unsubscribeLook = useParticleStore.subscribe((state) => { if (looking && (state.isPaused || !state.openingOver)) freeMouse() })
    const unsubscribeHand = useWorkspace.subscribe(({ hand }, { hand: was }) => {
      if (hand.mouseLook === was.mouseLook) return
      if (hand.mouseLook) takeMouse()
      else freeMouse()
    })
    syncScreen()
    const unsubscribeScreen = useParticleStore.subscribe(syncScreen)

    window.addEventListener('blur', handleWindowBlur)
    window.addEventListener('keydown', handleWindowKeyDown, true)
    window.addEventListener('keyup', handleWindowKeyUp, true)
    document.addEventListener('selectstart', handleSelectStart)
    window.addEventListener('resize', scheduleViewportSize)
    // Every gesture on the scene is the canvas's own (handlePointerDown): a press on the UI over it never
    // reaches it, and one on it is captured till it lifts
    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerup', handlePointerUp)
    canvas.addEventListener('pointercancel', handlePointerCancel)
    canvas.addEventListener('lostpointercapture', handleLostCapture)
    document.addEventListener('pointerlockchange', handleLockChange)
    document.addEventListener('pointerlockerror', handleLockError)
    canvas.addEventListener('pointerleave', handlePointerLeave)
    canvas.addEventListener('wheel', handleWheel, { passive: false })
    canvas.addEventListener('contextmenu', handleContextMenu)
    canvas.addEventListener('mousedown', handleMouseDown)
    canvas.addEventListener('keydown', handleKeyDown)
    canvas.addEventListener('blur', freeMouse)
    canvas.addEventListener('webglcontextlost', handleContextLost)
    canvas.addEventListener('webglcontextrestored', handleContextRestored)
    document.addEventListener('visibilitychange', syncLoop)
    motionQuery.addEventListener('change', handleMotionChange)

    // The scene's programs compile on the driver's threads (scene.ready) while the page stays live; the loop
    // starts once they are done. Then the programs an effect builds on first use compile in idle time, so
    // turning it on does not hold a frame
    // Meanwhile the page's line counts the programs the driver has finished (scene_loading.tsx), told only
    // when the count moves
    let buildFrameId = 0
    // The scene's programs are built and the loop may draw (sceneIsLive)
    let sceneUp = false
    let toldDone = -1
    let toldTotal = -1
    function awaitPrograms () {
      buildFrameId = 0
      if (!scene.ready()) {
        if (scene.starting()) {
          const count = scene.programsCount()
          if (count && (count.done !== toldDone || count.total !== toldTotal)) {
            toldDone = count.done
            toldTotal = count.total
            setBuilding(count)
          }
          buildFrameId = requestAnimationFrame(awaitPrograms)
        } else if (scene.failed()) setUnsupported(NEEDS_WEBGL2)
        return
      }
      // At once: the ring over a scene that is up waits for no other render of the page's
      flushSync(() => setBuilding(null))
      sceneUp = true
      if (skipAsked) {
        skipAsked = false
        useParticleStore.getState().setOpeningOver(true)
      }
      fieldOwed = scene.fieldComing(useParticleStore.getState())
      if (!fieldOwed) settleField()
      drawStill()
      syncLoop()
      prepareId = window.setTimeout(prepare, PREPARE_DELAY_MS)
    }
    const callOffFilm = afterFilm(() => {
      input.settings = useParticleStore.getState()
      scene.begin(input)
      awaitPrograms()
    })

    // A part a setting turned on that the driver still compiles is left out of the frame till it is done: the
    // line at the top left says it comes
    // (while the scene's own programs compile, the line of scene_loading.tsx counts them instead)
    const compilingId = window.setInterval(() => {
      // A paused scene, which no frame draws, takes its field in here
      if (fieldOwed && !frameId && scene.ready() && !scene.fieldComing(useParticleStore.getState())) {
        fieldOwed = false
        settleField()
        drawStill()
      }
      // The opening asks for parts of its own (the blast's echo), which the viewer did not turn on: it plays with no line over it
      const ofOpening = !opening.over && useHistory.getState().last === null
      const parts = scene.starting() ? 0 : fieldOwed ? 1 : ofOpening ? 0 : scene.compiling()
      holdPreparing(parts)
    }, COMPILING_ASKED_MS)

    return () => {
      disposed = true
      earth.dispose()
      if (sceneHooks.makeShapes === makeShapes) sceneHooks.makeShapes = null
      if (sceneHooks.measure === scene.measure) sceneHooks.measure = null
      if (sceneHooks.system === scene.system) sceneHooks.system = null
      if (sceneHooks.past === pastHook) sceneHooks.past = null
      if (sceneHooks.compiling === scene.compiling) sceneHooks.compiling = null
      if (sceneHooks.step === stepHook) sceneHooks.step = null
      if (sceneHooks.moment === momentHook) sceneHooks.moment = null
      if (sceneHooks.layMoment === layMomentHook) sceneHooks.layMoment = null
      tellPast(0, performance.now())
      stopTilt()
      unsubscribeStore()
      unsubscribeSettle()
      unsubscribePlacing()
      unsubscribeStart()
      window.clearTimeout(peekId)
      unsubscribeLook()
      unsubscribeHand()
      unsubscribeScreen()
      window.clearTimeout(idleTimer)
      if (openingControl.replay === replayOpening) {
        openingControl.replay = null
        openingControl.skip = null
        openingControl.time = null
      }
      window.removeEventListener('blur', handleWindowBlur)
      window.removeEventListener('keydown', handleWindowKeyDown, true)
      window.removeEventListener('keyup', handleWindowKeyUp, true)
      document.removeEventListener('selectstart', handleSelectStart)
      window.removeEventListener('resize', scheduleViewportSize)
      canvas.removeEventListener('pointerdown', handlePointerDown)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerup', handlePointerUp)
      canvas.removeEventListener('pointercancel', handlePointerCancel)
      canvas.removeEventListener('lostpointercapture', handleLostCapture)
      document.removeEventListener('pointerlockchange', handleLockChange)
      document.removeEventListener('pointerlockerror', handleLockError)
      canvas.removeEventListener('pointerleave', handlePointerLeave)
      canvas.removeEventListener('wheel', handleWheel)
      canvas.removeEventListener('contextmenu', handleContextMenu)
      canvas.removeEventListener('mousedown', handleMouseDown)
      canvas.removeEventListener('keydown', handleKeyDown)
      canvas.removeEventListener('blur', freeMouse)
      stopMotion(true)
      cancelLongPress()
      hideTouchHandles()
      if (holdSecondId) cancelAnimationFrame(holdSecondId)
      freeMouse()
      giveLock()
      if (sceneHand.resetView === resetView) {
        delete sceneHand.switchHole
        delete sceneHand.centreHole
        delete sceneHand.putHole
        delete sceneHand.resetView
        delete sceneHand.turnBy
        delete sceneHand.zoomBy
        delete sceneHand.lookFrom
        delete sceneHand.frameHole
        delete sceneHand.takeStill
        delete sceneHand.fillField
      }
      canvas.removeEventListener('webglcontextlost', handleContextLost)
      canvas.removeEventListener('webglcontextrestored', handleContextRestored)
      document.removeEventListener('visibilitychange', syncLoop)
      motionQuery.removeEventListener('change', handleMotionChange)
      if (frameId) cancelAnimationFrame(frameId)
      if (resizeFrameId) cancelAnimationFrame(resizeFrameId)
      if (buildFrameId) cancelAnimationFrame(buildFrameId)
      window.clearTimeout(prepareId)
      window.clearTimeout(restoreWaitId)
      window.clearInterval(compilingId)
      callOffFilm()
      holdPreparing(0)
      scene.dispose()
    }
  }, [])

  return (
    <>
      {/* Gone while the scene cannot be shown: in an installed app of the page on Android (16.12.2026) Chrome
          showed the canvas whose context it refused white, a sad face in its corner, and the alert's light words
          vanished on it */}
      <canvas
        ref={canvasRef}
        className={`fixed top-0 left-0 w-full h-full touch-none select-none
          focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-ring${unsupported !== null ? ' hidden' : ''}`}
        // It takes keys of its own, so it is an application to a screen reader, which then passes them on
        role="application"
        aria-label={SCENE_LABEL}
        aria-describedby={keysHelpId}
        aria-keyshortcuts={CAMERA_KEY_SHORTCUTS}
        tabIndex={covered ? -1 : 0}
      />
      <KeysHelp id={keysHelpId} />
      <p ref={statusRef} role="status" className="sr-only" />
      <SceneLoading count={unsupported !== null ? null : building} />
      {unsupported !== null && (
        <div role="alert" className="fixed inset-0 flex items-center justify-center p-8 text-center text-label text-foreground">
          The scene needs WebGL 2. {unsupported}
        </div>
      )}
    </>
  )
}

export default ParticleCanvas
