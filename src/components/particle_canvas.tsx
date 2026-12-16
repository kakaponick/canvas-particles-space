import { useEffect, useId, useRef, useState } from 'react'
import { useParticleStore } from '../store/particle_store'
import { frameSeconds } from '../lib/particle_simulation'
import { REFERENCE_FPS } from '../lib/units'
import { getRenderingContext } from '../lib/particle_renderer'
import { NEEDS_WEBGL2 } from '../lib/gl_program'
import { createScene, type Scene, type SceneInput } from '../lib/scene'
import { watchDeviceTilt } from '../lib/device_tilt'
import { sceneHooks } from '../lib/scene_hooks'
import { createOpening, openingControl } from '../lib/opening'
import { TITLE_DRAWN_KEYS, titleStyleOf } from '../lib/title_life'
import { renderTitleSprite, waitForTitleFont } from '../lib/title_draw'
import type { TitleSprite } from '../lib/title_sprite'
import { createSpeedDial, turnSpeedDial, wheelPixels, SWIPE_GAIN } from '../lib/base_speed'
import { createFramePacer, pacedFrameMs } from '../lib/frame_pacing'
import { randomSeed } from '../lib/random'
import { cameraKeyChange, describeCamera, holeKeyOf, HOLE_KEY_STEPS, CAMERA_KEYS_HELP, CAMERA_KEY_SHORTCUTS } from '../lib/camera_keys'
import { SIMULATION_SETTING_SPECS } from '../lib/simulation_specs'
import type { HoleOnScreen } from '../lib/camera_pose'
import { useScenePointerStore, type InteractionsUsed } from '../store/scene_pointer_store'
import { useFilmStore } from '../store/film_store'
import { DEFAULT_PRESET } from '../store/preset_store'
import { readPlanetMap } from '../lib/planet_map'
import { readMagnetosphereTable, showsTwistedStar } from '../lib/magnetosphere_load'
import { readRemnantTable } from '../lib/remnant_load'
import { readMergerPhases } from '../lib/merger_load'
import { readJetField } from '../lib/jet_load'
import { drawnInLook, shapeLookKey } from '../lib/shape_spec'
import { setShapeProblem } from '../store/shape_problem_store'
import { createPastPace, followPast } from '../lib/past_pace'
import { usePastStore } from '../store/past_store'
import SceneLoading, { type ProgramsCount } from './controls/scene_loading'
import { holdSceneLoad, startSceneLoad } from '../store/scene_loads_store'

// The opening's light front reaches the title about 0.85 s in; a face that is not ready by then is swapped in later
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
// Ctrl with the wheel, or a trackpad's pinch, zooms the camera by e^(-pixels / this) for the wheel's pixels
const WHEEL_ZOOM_PIXELS = 300
// W A S D move the hole this share of the frame's short side on the screen, with Shift the fine share
const HOLE_KEY_SHARE = 0.02
const FINE_HOLE_KEY_SHARE = 0.004
// Page Down and Page Up change the speed as this many pixels of the wheel down and up do
const SPEED_KEY_PIXELS = 100
// In 3D a drag across the scene circles the camera around the black hole by this many degrees a pixel
const ORBIT_DEGREES_PER_PIXEL = 0.3
const MAX_CAMERA_PITCH = 89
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
// What that line names each wait by
const LOAD_NAMES = {
  planet: 'the planet\'s map',
  magnetosphere: 'the magnetosphere',
  merger: 'the merger\'s tables',
  jets: 'the jets',
  shape: 'a shape',
  programs: 'an effect\'s shaders'
} as const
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
      tilt: { x: 0, y: 0 }
    }
    // The opening (opening.ts): the film films/opening over the page's own settings. With reduced motion
    // there is none, and the scene is there as it stands
    const opening = createOpening()
    // Nor in development or on a page that plays a film inside its scene (?live=): the operator's screen
    // (scripts/screen.mjs) reloads the page on every save, and the opening would play each time. ?opening in
    // the address brings it back, and so does window.space.opening.replay()
    const address = new URLSearchParams(window.location.search)
    if (motionQuery.matches || ((import.meta.env.DEV || address.has('live')) && !address.has('opening'))) opening.skip()
    if (opening.ready) initialState.setOpeningOver(true)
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
    const scene: Scene = createScene(canvasGl, randomSeed(), input)
    const { hole, pointer } = scene

    let disposed = false
    let resizeFrameId = 0

    // The viewer's hand on the scene, which nothing else renders: one gesture at a time, from the press of its
    // first pointer on the scene to its lift (docs/ux.md, "A gesture on the scene"). It is the canvas's alone:
    // the canvas captures the pointer it was pressed with, so a gesture never starts or ends on the UI over it,
    // and a press on the UI never reaches the scene
    //   hole   the press picked up the black hole, which a drag carries
    //   orbit  in 3D, away from the hole: a drag circles the camera round it
    //   swipe  a finger away from the hole with 3D off: a swipe up or down changes the speed
    //   tap    a mouse or pen away from the hole with 3D off: a click switches the hole, a drag does nothing
    //   pinch  two fingers: their spread zooms the camera
    //   spent  the gesture is over (Escape, or a pinch's first finger lifted) and waits for its pointers to lift
    let gesture: 'none' | 'hole' | 'orbit' | 'swipe' | 'tap' | 'pinch' | 'spent' = 'none'
    // The pointer that pressed, how it pressed (its type), where, and whether it has moved past the slop
    let gestureId = -1
    let gestureType = 'mouse'
    let pressX = 0
    let pressY = 0
    let dragged = false
    // Where on the black hole it was grabbed, on the screen, so it does not jump to the pointer
    let grabOffsetX = 0
    let grabOffsetY = 0
    // Where the hole headed before it was picked up, and whether a hand held it: Escape puts it back there
    let holeFromX = 0
    let holeFromY = 0
    let holeFromHeld = false
    // The camera's angles at the press, for an orbit and for Escape
    let orbitFromYaw = 0
    let orbitFromPitch = 0
    let swipeY = 0
    // The second finger of a pinch, where each finger is now, and the spread and zoom it began at
    let pinchId = -1
    let firstX = 0
    let firstY = 0
    let secondX = 0
    let secondY = 0
    let pinchFrom = 1
    let zoomFrom = 1
    // The last click or tap that did not drag, for a double: when, and where
    let tapTime = -Infinity
    let tapX = 0
    let tapY = 0
    // The mouse's travel over the scene, until the visitor has found that the hole follows it
    let travelled = 0
    let travelX = NaN
    let travelY = NaN
    // The zoom the wheel turns, kept finer than the slider's step so a slow pinch still moves it
    let wheelZoom = 1
    let canvasCursor = ''
    // Where the last frame drew the hole, and where its spring heads to put it under the pointer: scratch
    const holeSeen: HoleOnScreen = { x: 0, y: 0, radius: 0 }
    const heading = { x: 0, y: 0 }
    const speedDial = createSpeedDial()

    // Loop timing
    let frameId = 0
    let planetMapAsked = false
    let magnetosphereAsked = false
    let remnantAsked = false
    let mergerPhasesAsked = false
    // The kinds of the jets' field whose tables have been asked for, those that could not be read, and the
    // kind Magnetic Field named at the last frame
    const jetsAsked = new Set<number>()
    const jetsFailed = new Set<number>()
    let jetKindNamed = 0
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

    // The frame's input, the opening moved on by `dt` seconds
    function readInput (dt = 0) {
      input.settings = opening.step(useParticleStore.getState(), dt)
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
      const loaded = startSceneLoad(LOAD_NAMES.shape)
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
          setShapeProblem(written, `Not drawn: ${problem.replace(/^(?:image|path): /, '').split('. ')[0]}`)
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

    // Hands the scene back to the page's own settings at once
    function skipOpening () {
      opening.skip()
      const state = useParticleStore.getState()
      if (!state.openingOver) state.setOpeningOver(true)
    }

    function applyViewportSize (force = false) {
      resizeFrameId = 0
      const width = window.innerWidth
      const height = window.innerHeight
      if (!scene.resize(width, height, getRenderScale(width, height), force)) return
      // The title's words are drawn for the view's width and its pixels
      rebuildTitle()
      // Resizing clears the canvas; while the loop is idle, show the background right away
      if (!frameId) scene.drawIdle()
    }

    function scheduleViewportSize () {
      if (!resizeFrameId) resizeFrameId = requestAnimationFrame(() => applyViewportSize())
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

      const state = useParticleStore.getState()
      // A planet's map is read the first time one is shown, and handed to the scene, which reads no network
      if (state.planet > 0 && !planetMapAsked) {
        planetMapAsked = true
        // A map that cannot be read leaves the planet the ocean's blue: asking every frame would flood the network
        const loaded = startSceneLoad(LOAD_NAMES.planet)
        readPlanetMap().then(map => { if (!disposed) scene.setPlanetMap(map) }, () => undefined).finally(loaded)
      }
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
      // The jets' tables of the kind Magnetic Field names are read the first time it names it (jet_load.ts).
      // Tables that could not be read are asked for again when Magnetic Field next comes to their kind:
      // asking every frame would flood the network
      const jetKind = Math.round(state.magnet)
      if (jetKind !== jetKindNamed) {
        jetKindNamed = jetKind
        for (const kind of jetsFailed) jetsAsked.delete(kind)
        jetsFailed.clear()
      }
      if (jetKind > 0 && !jetsAsked.has(jetKind)) {
        jetsAsked.add(jetKind)
        const loaded = startSceneLoad(LOAD_NAMES.jets)
        readJetField(jetKind).then(field => { if (!disposed) scene.setJetField(field) }, () => { jetsFailed.add(jetKind) }).finally(loaded)
      }
      askShape(state.shapeA)
      askShape(state.shapeB)

      // The newborn go through their past before the field moves on, in frames with no time in them that show
      // nothing (scene.settle), each a slice the card does in about a frame: so the page stays live through a
      // past of minutes, at every frame rate cap, and the field it ends in is the one a single call makes. The
      // scene and the opening wait; settings changed meanwhile reach the field once it moves on, and the
      // field turned off ends the wait at once. A line over the scene says how much of it is left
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
      const dt = frameSeconds(motionMs)

      sceneHooks.before?.()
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

      // The scene is the viewer's once the opening says so: the hints show
      if (opening.ready && !state.openingOver) state.setOpeningOver(true)
    }

    // The scene is the viewer's once it is drawn and the opening hands it over: before that a gesture would
    // change what nothing shows yet
    const sceneIsLive = () => sceneUp && !canvasGl.isContextLost() && useParticleStore.getState().openingOver

    const setCanvasCursor = (cursor: string) => {
      if (cursor === canvasCursor) return
      canvasCursor = cursor
      canvas.style.cursor = cursor
    }

    // What the words over the scene are told, on a change alone
    const tellPointer = (overHole: boolean, carrying: boolean) => {
      const told = useScenePointerStore.getState()
      if (told.overHole !== overHole || told.carrying !== carrying) useScenePointerStore.setState({ overHole, carrying })
    }
    const markUsed = (kind: keyof InteractionsUsed) => {
      if (!useScenePointerStore.getState().used[kind]) useScenePointerStore.setState(state => ({ used: { ...state.used, [kind]: true } }))
    }
    // The viewer switched the hole between following and anchored on the scene itself: the indicator says so
    const tellSwitched = () => useScenePointerStore.setState(state => ({ switched: state.switched + 1 }))

    // Whether a press of this kind at (x, y) picks up the black hole where the last frame drew it, at every
    // pose of the camera (scene.seeHole). A finger picks it up following or anchored, as it has no hover to
    // follow; a mouse or pen picks up an anchored hole alone, as a following one is already under it
    const picksUpHole = (x: number, y: number, pointerType: string) => {
      const touch = pointerType === 'touch'
      if (!touch && useParticleStore.getState().blackHoleFollowing) return false
      scene.seeHole(holeSeen)
      if (holeSeen.radius <= 0) return false
      const reach = touch
        ? Math.max(holeSeen.radius * TOUCH_GRAB_SHADOWS, MIN_TOUCH_GRAB_RADIUS)
        : Math.max(holeSeen.radius * MOUSE_GRAB_SHADOWS, MIN_MOUSE_GRAB_RADIUS)
      return Math.hypot(x - holeSeen.x, y - holeSeen.y) <= reach
    }

    // Heads the hole for (x, y) on the screen, through the camera of the last frame (scene.headHoleFor): its
    // place in the scene stays inside the frame
    const headHole = (x: number, y: number) => {
      scene.headHoleFor(x, y, heading)
      pointer.x = Math.min(Math.max(heading.x, 0), scene.width)
      pointer.y = Math.min(Math.max(heading.y, 0), scene.height)
    }

    // The cursor and the words of a mouse resting on the scene: grab over a hole it can pick up, move in 3D,
    // where a drag circles the camera, and the arrow elsewhere
    const showHover = (x: number, y: number) => {
      const overHole = sceneIsLive() && picksUpHole(x, y, 'mouse')
      setCanvasCursor(overHole ? 'grab' : sceneIsLive() && useParticleStore.getState().threeD ? 'move' : '')
      tellPointer(overHole, false)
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

    // Turns the camera by how far the pointer has moved since the press: sideways around the black hole,
    // up and down above and below it. The store is written only when an angle moves by a whole degree
    const turnCamera = (x: number, y: number) => {
      const state = useParticleStore.getState()
      const yaw = Math.round(orbitFromYaw + (x - pressX) * ORBIT_DEGREES_PER_PIXEL)
      const wrapped = ((yaw + 180) % 360 + 360) % 360 - 180
      const pitch = Math.round(Math.min(Math.max(orbitFromPitch + (y - pressY) * ORBIT_DEGREES_PER_PIXEL, -MAX_CAMERA_PITCH), MAX_CAMERA_PITCH))
      // One write for both angles: each write wakes every subscriber of the store
      if (wrapped !== state.cameraYaw || pitch !== state.cameraPitch) useParticleStore.setState({ cameraYaw: wrapped, cameraPitch: pitch })
    }

    // The store is written only when the setting moves by a whole step
    const changeBaseSpeed = (pixels: number) => {
      const state = useParticleStore.getState()
      const baseSpeed = turnSpeedDial(speedDial, state.baseSpeed, pixels, state.scrollSpeedStep)
      if (baseSpeed !== state.baseSpeed) state.setBaseSpeed(baseSpeed)
    }

    // The camera's zoom set to `zoom`, held in its slider's range and written on its step
    const zoomCamera = (zoom: number) => {
      const { min, max, step } = SIMULATION_SETTING_SPECS.cameraZoom
      wheelZoom = Math.min(Math.max(zoom, min), max)
      const stepped = Number((min + Math.round((wheelZoom - min) / step) * step).toFixed(6))
      if (stepped !== useParticleStore.getState().cameraZoom) useParticleStore.setState({ cameraZoom: stepped })
      markUsed('zoom')
    }

    // The hole goes back to the middle of the screen and is anchored there: a double click or tap, or C
    const centreHole = () => {
      const state = useParticleStore.getState()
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

    // The hole, carried, is let go where it is: anchored there by a mouse or pen, its place saved with the
    // settings; a finger leaves it following or anchored as it was
    const dropHole = () => {
      pointer.holding = false
      if (scene.width <= 0 || scene.height <= 0) return
      const state = useParticleStore.getState()
      if (gestureType === 'touch') state.setBlackHolePosition(pointer.x / scene.width, pointer.y / scene.height)
      else state.anchorBlackHoleAt(pointer.x / scene.width, pointer.y / scene.height)
    }

    // The gesture ends as it stands (`keep`), or is taken back (Escape, a pointer the browser took away): a
    // carried hole heads back for where it was, a turned camera turns back, a pinch's zoom goes back
    const endGesture = (keep: boolean) => {
      if (gesture === 'hole' && dragged) {
        if (keep) dropHole()
        else {
          pointer.x = holeFromX
          pointer.y = holeFromY
          pointer.holding = holeFromHeld
        }
      } else if (gesture === 'orbit' && dragged && !keep) {
        useParticleStore.setState({ cameraYaw: orbitFromYaw, cameraPitch: orbitFromPitch })
      } else if (gesture === 'pinch' && !keep) {
        zoomCamera(zoomFrom)
      }
      delete canvas.dataset.gesture
      tellPointer(false, false)
    }

    const releaseCapture = (pointerId: number) => {
      if (pointerId >= 0 && canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId)
    }

    // Two fingers on the scene: the first one's gesture ends as it stands, and their spread zooms the camera
    const startPinch = (event: PointerEvent) => {
      endGesture(true)
      gesture = 'pinch'
      pinchId = event.pointerId
      secondX = event.clientX
      secondY = event.clientY
      canvas.setPointerCapture(event.pointerId)
      pinchFrom = Math.max(Math.hypot(secondX - firstX, secondY - firstY), 1)
      zoomFrom = useParticleStore.getState().cameraZoom
      wheelZoom = zoomFrom
      canvas.dataset.gesture = 'pinch'
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (!sceneIsLive()) return
      const touch = event.pointerType === 'touch'
      if (gesture !== 'none') {
        // A second finger while the first one's gesture runs pinches; any other pointer waits for the lift
        if (touch && gestureType === 'touch' && pinchId < 0 && (gesture !== 'spent')) startPinch(event)
        return
      }
      if (!event.isPrimary || (event.pointerType === 'mouse' && event.button !== 0)) return
      canvas.setPointerCapture(event.pointerId)
      const x = event.clientX
      const y = event.clientY
      gestureId = event.pointerId
      gestureType = event.pointerType
      pressX = x
      pressY = y
      firstX = x
      firstY = y
      dragged = false
      pinchId = -1
      const state = useParticleStore.getState()
      orbitFromYaw = state.cameraYaw
      orbitFromPitch = state.cameraPitch
      if (picksUpHole(x, y, event.pointerType)) {
        gesture = 'hole'
        grabOffsetX = holeSeen.x - x
        grabOffsetY = holeSeen.y - y
        holeFromX = pointer.x
        holeFromY = pointer.y
        holeFromHeld = pointer.holding
      } else if (state.threeD) gesture = 'orbit'
      else gesture = touch ? 'swipe' : 'tap'
      swipeY = y
    }

    // The gesture's pointer moved past its slop: the drag begins
    const startDrag = () => {
      dragged = true
      canvas.dataset.gesture = gesture
      if (gesture === 'hole') {
        pointer.holding = true
        tellPointer(false, true)
        setCanvasCursor('grabbing')
      } else if (gesture === 'orbit') {
        setCanvasCursor('grabbing')
      }
    }

    const handlePointerMove = (event: PointerEvent) => {
      const x = event.clientX
      const y = event.clientY
      if (gesture === 'pinch') {
        if (event.pointerId === gestureId) {
          firstX = x
          firstY = y
        } else if (event.pointerId === pinchId) {
          secondX = x
          secondY = y
        } else return
        zoomCamera(zoomFrom * Math.max(Math.hypot(secondX - firstX, secondY - firstY), 1) / pinchFrom)
        return
      }
      if (gesture === 'none') {
        if (event.pointerType !== 'mouse' || !sceneIsLive()) return
        followMouse(x, y)
        showHover(x, y)
        return
      }
      if (event.pointerId !== gestureId || gesture === 'spent') return
      firstX = x
      firstY = y
      if (!dragged && Math.hypot(x - pressX, y - pressY) > (gestureType === 'touch' ? TOUCH_DRAG_THRESHOLD : MOUSE_DRAG_THRESHOLD)) startDrag()
      if (gesture === 'tap') {
        followMouse(x, y)
        return
      }
      if (!dragged) return
      if (gesture === 'hole') {
        headHole(x + grabOffsetX, y + grabOffsetY)
        markUsed('drag')
      } else if (gesture === 'orbit') {
        turnCamera(x, y)
        markUsed('orbit')
      } else if (gesture === 'swipe') {
        changeBaseSpeed((swipeY - y) * SWIPE_GAIN)
        swipeY = y
        markUsed('scroll')
      }
    }

    // A click or a tap that did not drag: a double one sends the hole to the middle, a single click switches it
    // between following and anchored; a single tap does nothing, as a finger has no hover for the hole to follow
    const tapped = (x: number, y: number, now: number) => {
      const double = now - tapTime < DOUBLE_MS && Math.hypot(x - tapX, y - tapY) < DOUBLE_SLOP
      tapTime = double ? -Infinity : now
      tapX = x
      tapY = y
      if (double) centreHole()
      else if (gestureType !== 'touch') switchHole(x, y)
    }

    const handlePointerUp = (event: PointerEvent) => {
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
      const was = gesture
      const wasDragged = dragged
      if (was !== 'spent') endGesture(true)
      gesture = 'none'
      gestureId = -1
      if (was !== 'spent' && !wasDragged) tapped(event.clientX, event.clientY, event.timeStamp)
      if (event.pointerType === 'mouse') showHover(event.clientX, event.clientY)
      else setCanvasCursor('')
    }

    // The browser took the pointer away (a scroll or a zoom of its own, a lost capture): the gesture is taken
    // back, as Escape takes it
    const handlePointerCancel = (event: PointerEvent) => {
      if (event.pointerId !== gestureId && event.pointerId !== pinchId) return
      if (gesture !== 'spent') endGesture(false)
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
      handlePointerCancel(event)
    }

    // The mouse left the scene with no gesture running: nothing is under it to grab
    const handlePointerLeave = (event: PointerEvent) => {
      if (gesture !== 'none' || event.pointerType !== 'mouse') return
      setCanvasCursor('')
      tellPointer(false, false)
    }

    // Escape takes back the gesture under way: the hole goes back to where it was, the camera turns back. The
    // pointers still down end nothing when they lift
    const cancelByKey = () => {
      if (gesture === 'none' || gesture === 'spent') return false
      endGesture(false)
      gesture = 'spent'
      setCanvasCursor('')
      return true
    }
    const handleWindowKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && cancelByKey()) {
        event.preventDefault()
        event.stopPropagation()
      }
    }

    // A drag on the scene selects none of the text of the panels it passes over
    const handleSelectStart = (event: Event) => {
      if (gesture !== 'none') event.preventDefault()
    }

    // Leaving the window mid-gesture ends it as it stands: a carried hole is dropped where it is
    const handleWindowBlur = () => {
      if (gesture === 'none') return
      if (gesture !== 'spent') endGesture(true)
      releaseCapture(gestureId)
      releaseCapture(pinchId)
      gesture = 'none'
      gestureId = -1
      pinchId = -1
      setCanvasCursor('')
    }

    // The camera and the hole from the keyboard, while the scene has the focus (camera_keys.ts): the arrows
    // circle the 3D camera or pan the camera at rest, plus and minus zoom, Home resets; W A S D move the hole
    // on the screen, Enter or Space switches it between following and anchored, C sends it to the middle, Page
    // Up and Page Down change the speed. A screen reader is told where the camera or the hole now is
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey || !sceneIsLive()) return
      const holeKey = holeKeyOf(event.code, event.key)
      if (holeKey) {
        event.preventDefault()
        if (event.repeat && (holeKey === 'switch' || holeKey === 'centre')) return
        let said = ''
        if (holeKey === 'switch') {
          switchHole()
          said = useParticleStore.getState().blackHoleFollowing ? 'The black hole follows the cursor' : 'The black hole is anchored'
        } else if (holeKey === 'centre') {
          centreHole()
          said = 'The black hole is anchored in the middle'
        } else if (holeKey === 'faster' || holeKey === 'slower') {
          changeBaseSpeed((holeKey === 'faster' ? 1 : -1) * SPEED_KEY_PIXELS)
          said = `${SIMULATION_SETTING_SPECS.baseSpeed.label} ${SIMULATION_SETTING_SPECS.baseSpeed.format(useParticleStore.getState().baseSpeed)}`
        } else {
          const step = Math.min(scene.width, scene.height) * (event.shiftKey ? FINE_HOLE_KEY_SHARE : HOLE_KEY_SHARE)
          scene.seeHole(holeSeen)
          if (holeSeen.radius <= 0) return
          const [stepX, stepY] = HOLE_KEY_STEPS[holeKey]
          headHole(holeSeen.x + stepX * step, holeSeen.y + stepY * step)
          // A hole moved by a key rests where the key left it
          const state = useParticleStore.getState()
          const wasFollowing = state.blackHoleFollowing
          if (scene.width > 0 && scene.height > 0) state.anchorBlackHoleAt(pointer.x / scene.width, pointer.y / scene.height)
          if (wasFollowing) tellSwitched()
          markUsed('drag')
          said = `Black hole moved to ${Math.round(100 * pointer.x / Math.max(scene.width, 1))}% across, ${Math.round(100 * pointer.y / Math.max(scene.height, 1))}% down`
        }
        if (statusRef.current) statusRef.current.textContent = said
        return
      }
      const change = cameraKeyChange(event.key, event.shiftKey, useParticleStore.getState(), DEFAULT_PRESET.settings)
      if (!change) return
      event.preventDefault()
      if (Object.keys(change).length > 0) useParticleStore.setState(change)
      if (event.key.startsWith('Arrow') && useParticleStore.getState().threeD) markUsed('orbit')
      if (event.key !== 'Home' && !event.key.startsWith('Arrow')) markUsed('zoom')
      if (statusRef.current) statusRef.current.textContent = describeCamera(event.key, useParticleStore.getState())
    }

    // The wheel over the scene changes the speed; with Ctrl, or as a trackpad's pinch (which the browser sends
    // as the wheel with Ctrl), it zooms the camera smoothly instead of the page. Over the panels the wheel is
    // theirs: it never reaches the canvas
    const handleWheel = (event: WheelEvent) => {
      if (!sceneIsLive()) return
      const pixels = wheelPixels(event.deltaY, event.deltaMode, window.innerHeight)
      if (event.ctrlKey) {
        event.preventDefault()
        const zoom = useParticleStore.getState().cameraZoom
        // The finer zoom the wheel keeps holds while the slider has not moved it elsewhere
        const from = Math.abs(wheelZoom - zoom) < SIMULATION_SETTING_SPECS.cameraZoom.step ? wheelZoom : zoom
        zoomCamera(from * Math.exp(-pixels / WHEEL_ZOOM_PIXELS))
        return
      }
      changeBaseSpeed(pixels)
      markUsed('scroll')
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

    // A face that missed the timeout is swapped in once every pending font has loaded
    document.fonts?.ready.then(() => {
      if (disposed) return
      rebuildTitle()
      // and a shape's words drawn before it, drawn again as they are next shown
      for (const [written, madeIn] of shapesMade) if (madeIn !== ANY_LOOK) shapesMade.delete(written)
    })
    const unsubscribeStore = useParticleStore.subscribe(syncLoop)

    window.addEventListener('blur', handleWindowBlur)
    window.addEventListener('keydown', handleWindowKeyDown, true)
    document.addEventListener('selectstart', handleSelectStart)
    window.addEventListener('resize', scheduleViewportSize)
    // Every gesture on the scene is the canvas's own (handlePointerDown): a press on the UI over it never
    // reaches it, and one on it is captured till it lifts
    canvas.addEventListener('pointerdown', handlePointerDown)
    canvas.addEventListener('pointermove', handlePointerMove)
    canvas.addEventListener('pointerup', handlePointerUp)
    canvas.addEventListener('pointercancel', handlePointerCancel)
    canvas.addEventListener('lostpointercapture', handleLostCapture)
    canvas.addEventListener('pointerleave', handlePointerLeave)
    canvas.addEventListener('wheel', handleWheel, { passive: false })
    canvas.addEventListener('keydown', handleKeyDown)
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
      setBuilding(null)
      sceneUp = true
      settleField()
      if (!frameId) scene.drawIdle()
      syncLoop()
      prepareId = window.setTimeout(prepare, PREPARE_DELAY_MS)
    }
    awaitPrograms()

    // A part a setting turned on that the driver still compiles is left out of the frame till it is done: the
    // line at the top left says it comes
    // (while the scene's own programs compile, the line of scene_loading.tsx counts them instead)
    const compilingId = window.setInterval(() => holdSceneLoad(LOAD_NAMES.programs, !scene.starting() && scene.compiling() > 0), COMPILING_ASKED_MS)

    return () => {
      disposed = true
      if (sceneHooks.makeShapes === makeShapes) sceneHooks.makeShapes = null
      if (sceneHooks.measure === scene.measure) sceneHooks.measure = null
      if (sceneHooks.past === pastHook) sceneHooks.past = null
      if (sceneHooks.compiling === scene.compiling) sceneHooks.compiling = null
      if (sceneHooks.step === stepHook) sceneHooks.step = null
      tellPast(0, performance.now())
      stopTilt()
      unsubscribeStore()
      if (openingControl.replay === replayOpening) {
        openingControl.replay = null
        openingControl.skip = null
        openingControl.time = null
      }
      window.removeEventListener('blur', handleWindowBlur)
      window.removeEventListener('keydown', handleWindowKeyDown, true)
      document.removeEventListener('selectstart', handleSelectStart)
      window.removeEventListener('resize', scheduleViewportSize)
      canvas.removeEventListener('pointerdown', handlePointerDown)
      canvas.removeEventListener('pointermove', handlePointerMove)
      canvas.removeEventListener('pointerup', handlePointerUp)
      canvas.removeEventListener('pointercancel', handlePointerCancel)
      canvas.removeEventListener('lostpointercapture', handleLostCapture)
      canvas.removeEventListener('pointerleave', handlePointerLeave)
      canvas.removeEventListener('wheel', handleWheel)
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
      holdSceneLoad(LOAD_NAMES.programs, false)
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
          focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-3px] focus-visible:outline-neon-cyan${unsupported !== null ? ' hidden' : ''}`}
        // It takes keys of its own, so it is an application to a screen reader, which then passes them on
        role="application"
        aria-label={SCENE_LABEL}
        aria-describedby={keysHelpId}
        aria-keyshortcuts={CAMERA_KEY_SHORTCUTS}
        tabIndex={covered ? -1 : 0}
      />
      <p id={keysHelpId} className="sr-only">{CAMERA_KEYS_HELP}</p>
      <p ref={statusRef} role="status" className="sr-only" />
      <SceneLoading count={unsupported !== null ? null : building} />
      {unsupported !== null && (
        <div role="alert" className="fixed inset-0 flex items-center justify-center p-8 text-center font-mono text-sm text-text-light">
          This experience needs WebGL 2. {unsupported}
        </div>
      )}
    </>
  )
}

export default ParticleCanvas
