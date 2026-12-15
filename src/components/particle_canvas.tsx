import { useEffect, useId, useRef, useState } from 'react'
import { useParticleStore } from '../store/particle_store'
import { frameSeconds } from '../lib/particle_simulation'
import { REFERENCE_FPS } from '../lib/units'
import { getRenderingContext } from '../lib/particle_renderer'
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
import { cameraKeyChange, describeCamera, CAMERA_KEYS_HELP, CAMERA_KEY_SHORTCUTS } from '../lib/camera_keys'
import { useFractalStore } from '../store/fractal_store'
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
// A past the page carries is told over the scene once it has lasted this long, ms (field_past.tsx): the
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

// A touch this close to the black hole drags it
const MIN_TOUCH_GRAB_RADIUS = 48
// An anchored black hole is grabbed by a mouse press this close to it, or within its shadow when that
// is larger
const MIN_MOUSE_GRAB_RADIUS = 24
const MOUSE_GRAB_SHADOWS = 1.5
// A press on the black hole becomes a drag once the mouse moves this far; less is still a click
const MOUSE_DRAG_THRESHOLD = 4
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
// How often the page asks whether a part its settings turn on still waits for the driver (scene.compiling),
// for the line that says so (scene_loads.tsx): a timer's, not a frame's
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
  const [unsupported, setUnsupported] = useState(false)
  // How far the driver is with the scene's programs until the renderer is made, null from then on
  const [building, setBuilding] = useState<ProgramsCount | null>(NOTHING_BUILT)
  // The Mandelbrot and film modes stand in front of the scene: it is then no stop for the Tab key
  const fractalOpen = useFractalStore(state => state.open)
  const filmOpen = useFilmStore(state => state.open)
  const covered = fractalOpen || filmOpen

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

    const gl = getRenderingContext(canvas)
    const created = gl ? createScene(gl, randomSeed(), input) : null
    if (!created) {
      setUnsupported(true)
      return
    }
    const scene: Scene = created
    const { hole, pointer } = scene

    let disposed = false
    let resizeFrameId = 0

    // Interaction state lives here, not in the store: nothing else renders it
    let draggingTouch = -1
    // A mouse press landed on the anchored black hole; it turns into a drag once the mouse moves
    let mouseGrabbed = false
    let mouseDragging = false
    let pressX = 0
    let pressY = 0
    // Where on the black hole it was grabbed, so it does not jump to the cursor
    let grabOffsetX = 0
    let grabOffsetY = 0
    // The click that ends a drag is the drop, not a switch between following and anchored
    let swallowClick = false
    let canvasCursor = ''
    let swipingTouch = -1
    let swipeY = 0
    // In 3D a press away from an anchored black hole turns the camera once the pointer moves: where it
    // was pressed and the camera's angles then
    let orbitPressed = false
    let orbiting = false
    let orbitFromX = 0
    let orbitFromY = 0
    let orbitFromYaw = 0
    let orbitFromPitch = 0
    const speedDial = createSpeedDial()
    let lastPointerType = 'mouse'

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

    const handlePointerDown = (event: PointerEvent) => {
      lastPointerType = event.pointerType
    }

    const setCanvasCursor = (cursor: string) => {
      if (cursor === canvasCursor) return
      canvasCursor = cursor
      canvas.style.cursor = cursor
    }

    // An anchored black hole can be picked up; a following one already moves with the cursor, and one
    // that has no size yet (or at all) is not there to grab
    const isOverAnchoredHole = (x: number, y: number) => {
      if (useParticleStore.getState().blackHoleFollowing || scene.frame.composite.horizon <= 0) return false
      const grabRadius = Math.max(scene.frame.composite.horizon * MOUSE_GRAB_SHADOWS, MIN_MOUSE_GRAB_RADIUS)
      return Math.hypot(x - hole.x - scene.holeShiftX, y - hole.y - scene.holeShiftY) <= grabRadius
    }

    const showHoverCursor = (x: number, y: number) => {
      setCanvasCursor(mouseDragging || orbiting ? 'grabbing' : isOverAnchoredHole(x, y) || useParticleStore.getState().threeD ? 'grab' : '')
    }

    const startOrbit = (x: number, y: number) => {
      const state = useParticleStore.getState()
      orbitPressed = true
      orbitFromX = x
      orbitFromY = y
      orbitFromYaw = state.cameraYaw
      orbitFromPitch = state.cameraPitch
    }

    // Turns the camera by how far the pointer has moved since the press: sideways around the black hole,
    // up and down above and below it. The store is written only when an angle moves by a whole degree
    const turnCamera = (x: number, y: number) => {
      const state = useParticleStore.getState()
      const yaw = Math.round(orbitFromYaw + (x - orbitFromX) * ORBIT_DEGREES_PER_PIXEL)
      const wrapped = ((yaw + 180) % 360 + 360) % 360 - 180
      const pitch = Math.round(Math.min(Math.max(orbitFromPitch + (y - orbitFromY) * ORBIT_DEGREES_PER_PIXEL, -MAX_CAMERA_PITCH), MAX_CAMERA_PITCH))
      // One write for both angles: each write wakes every subscriber of the store
      if (wrapped !== state.cameraYaw || pitch !== state.cameraPitch) useParticleStore.setState({ cameraYaw: wrapped, cameraPitch: pitch })
    }

    const endOrbit = () => {
      orbitPressed = false
      if (!orbiting) return false
      orbiting = false
      delete canvas.dataset.orbiting
      return true
    }

    const handleMouseDown = (event: MouseEvent) => {
      swallowClick = false
      if (event.button !== 0 || lastPointerType !== 'mouse') return
      if (!isOverAnchoredHole(event.clientX, event.clientY)) {
        if (!useParticleStore.getState().threeD) return
        startOrbit(event.clientX, event.clientY)
        event.preventDefault()
        return
      }
      mouseGrabbed = true
      pressX = event.clientX
      pressY = event.clientY
      grabOffsetX = hole.x - event.clientX
      grabOffsetY = hole.y - event.clientY
      // Keeps the drag from selecting text on the panels it passes over
      event.preventDefault()
    }

    // Carries the black hole with the cursor; it stays on screen
    const carryHole = (event: MouseEvent) => {
      pointer.x = Math.min(Math.max(event.clientX + grabOffsetX, 0), scene.width)
      pointer.y = Math.min(Math.max(event.clientY + grabOffsetY, 0), scene.height)
    }

    const handleMouseMove = (event: MouseEvent) => {
      if (mouseGrabbed && !mouseDragging && Math.hypot(event.clientX - pressX, event.clientY - pressY) > MOUSE_DRAG_THRESHOLD) {
        mouseDragging = true
        pointer.holding = true
        setCanvasCursor('grabbing')
      }
      if (mouseDragging) {
        carryHole(event)
        return
      }
      if (orbitPressed && !orbiting && Math.hypot(event.clientX - orbitFromX, event.clientY - orbitFromY) > MOUSE_DRAG_THRESHOLD) {
        orbiting = true
        canvas.dataset.orbiting = 'true'
        setCanvasCursor('grabbing')
      }
      // While the camera turns, a following black hole stays where it was
      if (orbiting) {
        turnCamera(event.clientX, event.clientY)
        return
      }
      if (lastPointerType !== 'mouse') return
      if (useParticleStore.getState().blackHoleFollowing) {
        pointer.x = event.clientX - scene.holeShiftX
        pointer.y = event.clientY - scene.holeShiftY
      }
      if (event.target === canvas) showHoverCursor(event.clientX, event.clientY)
      else setCanvasCursor('')
    }

    // The black hole stays where it was dropped, anchored, and the place is saved with the settings
    const dropHole = () => {
      mouseGrabbed = false
      if (!mouseDragging) return
      mouseDragging = false
      pointer.holding = false
      swallowClick = true
      if (scene.width > 0 && scene.height > 0) {
        useParticleStore.getState().anchorBlackHoleAt(pointer.x / scene.width, pointer.y / scene.height)
      }
    }

    const handleMouseUp = (event: MouseEvent) => {
      if (event.button !== 0) return
      // The click that ends a turn of the camera does not switch the black hole between following and anchored
      if (endOrbit()) swallowClick = true
      const dropped = mouseDragging
      dropHole()
      // A dropped black hole is still catching up with the cursor that holds it
      if (dropped) setCanvasCursor(event.target === canvas ? 'grab' : '')
      else showHoverCursor(event.clientX, event.clientY)
    }

    // Leaving the window mid-drag drops the black hole where it is
    const handleWindowBlur = () => {
      dropHole()
      endOrbit()
      setCanvasCursor('')
    }

    // Double-click returns the black hole to the middle of the screen and anchors it there
    const handleDoubleClick = () => {
      useParticleStore.getState().anchorBlackHoleAt(0.5, 0.5)
      setCanvasCursor('')
    }

    // Click anchors the black hole where it is, or sets it following again from the click point
    const handleClick = (event: MouseEvent) => {
      if (swallowClick) {
        swallowClick = false
        return
      }
      // The second click of a double-click is the reset, not another switch
      if (lastPointerType !== 'mouse' || event.detail > 1) return
      const state = useParticleStore.getState()
      const wasFollowing = state.blackHoleFollowing
      state.toggleBlackHoleFollowing()
      if (wasFollowing) {
        pointer.x = hole.x
        pointer.y = hole.y
        // The place it was anchored at is saved with the settings
        if (scene.width > 0 && scene.height > 0) state.setBlackHolePosition(hole.x / scene.width, hole.y / scene.height)
      } else {
        pointer.x = event.clientX - scene.holeShiftX
        pointer.y = event.clientY - scene.holeShiftY
      }
      showHoverCursor(event.clientX, event.clientY)
    }

    // The store is written only when the setting moves by a whole step
    const changeBaseSpeed = (pixels: number) => {
      const state = useParticleStore.getState()
      const baseSpeed = turnSpeedDial(speedDial, state.baseSpeed, pixels, state.scrollSpeedStep)
      if (baseSpeed !== state.baseSpeed) state.setBaseSpeed(baseSpeed)
    }

    // The camera from the keyboard, while the scene has the focus: the arrows circle the 3D camera or pan
    // the camera at rest, plus and minus zoom, Home resets (camera_keys.ts). A screen reader is told where the camera now is
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      const change = cameraKeyChange(event.key, event.shiftKey, useParticleStore.getState(), DEFAULT_PRESET.settings)
      if (!change) return
      event.preventDefault()
      if (Object.keys(change).length > 0) useParticleStore.setState(change)
      if (statusRef.current) statusRef.current.textContent = describeCamera(event.key, useParticleStore.getState())
    }

    const handleWheel = (event: WheelEvent) => {
      // Ctrl with the wheel, or a trackpad pinch, zooms the page
      if (event.ctrlKey) return
      changeBaseSpeed(wheelPixels(event.deltaY, event.deltaMode, window.innerHeight))
    }

    // On touch screens the black hole is dragged; a swipe anywhere else changes the speed, or in 3D turns
    // the camera
    const handleTouchStart = (event: TouchEvent) => {
      const touch = event.changedTouches[0]
      if (!touch || draggingTouch !== -1) return
      const grabRadius = Math.max(scene.frame.composite.horizon * 2.2, MIN_TOUCH_GRAB_RADIUS)
      if (Math.hypot(touch.clientX - hole.x - scene.holeShiftX, touch.clientY - hole.y - scene.holeShiftY) > grabRadius) {
        if (swipingTouch === -1) {
          swipingTouch = touch.identifier
          swipeY = touch.clientY
          startOrbit(touch.clientX, touch.clientY)
        }
        return
      }
      draggingTouch = touch.identifier
      pointer.holding = true
      pointer.x = touch.clientX - scene.holeShiftX
      pointer.y = touch.clientY - scene.holeShiftY
      event.preventDefault()
    }

    const handleTouchMove = (event: TouchEvent) => {
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier === swipingTouch) {
          if (useParticleStore.getState().threeD) {
            orbiting = true
            canvas.dataset.orbiting = 'true'
            turnCamera(touch.clientX, touch.clientY)
            event.preventDefault()
          } else {
            changeBaseSpeed((swipeY - touch.clientY) * SWIPE_GAIN)
          }
          swipeY = touch.clientY
        }
        if (touch.identifier !== draggingTouch) continue
        pointer.x = touch.clientX - scene.holeShiftX
        pointer.y = touch.clientY - scene.holeShiftY
        event.preventDefault()
      }
    }

    const handleTouchEnd = (event: TouchEvent) => {
      for (const touch of Array.from(event.changedTouches)) {
        if (touch.identifier === draggingTouch) {
          draggingTouch = -1
          pointer.holding = mouseDragging
          // Where the finger left the black hole is saved with the settings
          if (scene.width > 0 && scene.height > 0) {
            useParticleStore.getState().setBlackHolePosition(pointer.x / scene.width, pointer.y / scene.height)
          }
        }
        if (touch.identifier === swipingTouch) {
          swipingTouch = -1
          endOrbit()
        }
      }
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

    const handleContextLost = (event: Event) => {
      event.preventDefault()
      scene.loseContext()
      syncLoop()
    }

    // The restored context compiles the scene's programs again, which the page waits for as on its first load
    // (awaitPrograms), its line counting them, and prepares the rest after
    const handleContextRestored = () => {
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

    window.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('mousemove', handleMouseMove)
    window.addEventListener('mouseup', handleMouseUp)
    window.addEventListener('blur', handleWindowBlur)
    window.addEventListener('resize', scheduleViewportSize)
    canvas.addEventListener('mousedown', handleMouseDown)
    canvas.addEventListener('click', handleClick)
    canvas.addEventListener('dblclick', handleDoubleClick)
    canvas.addEventListener('wheel', handleWheel, { passive: true })
    canvas.addEventListener('keydown', handleKeyDown)
    canvas.addEventListener('touchstart', handleTouchStart, { passive: false })
    canvas.addEventListener('touchmove', handleTouchMove, { passive: false })
    canvas.addEventListener('touchend', handleTouchEnd)
    canvas.addEventListener('touchcancel', handleTouchEnd)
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
        } else if (scene.failed()) setUnsupported(true)
        return
      }
      setBuilding(null)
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
      window.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('mousemove', handleMouseMove)
      window.removeEventListener('mouseup', handleMouseUp)
      window.removeEventListener('blur', handleWindowBlur)
      window.removeEventListener('resize', scheduleViewportSize)
      canvas.removeEventListener('mousedown', handleMouseDown)
      canvas.removeEventListener('click', handleClick)
      canvas.removeEventListener('dblclick', handleDoubleClick)
      canvas.removeEventListener('wheel', handleWheel)
      canvas.removeEventListener('touchstart', handleTouchStart)
      canvas.removeEventListener('touchmove', handleTouchMove)
      canvas.removeEventListener('touchend', handleTouchEnd)
      canvas.removeEventListener('touchcancel', handleTouchEnd)
      canvas.removeEventListener('webglcontextlost', handleContextLost)
      canvas.removeEventListener('webglcontextrestored', handleContextRestored)
      document.removeEventListener('visibilitychange', syncLoop)
      motionQuery.removeEventListener('change', handleMotionChange)
      if (frameId) cancelAnimationFrame(frameId)
      if (resizeFrameId) cancelAnimationFrame(resizeFrameId)
      if (buildFrameId) cancelAnimationFrame(buildFrameId)
      window.clearTimeout(prepareId)
      window.clearInterval(compilingId)
      holdSceneLoad(LOAD_NAMES.programs, false)
      scene.dispose()
    }
  }, [])

  return (
    <>
      <canvas
        ref={canvasRef}
        className="fixed top-0 left-0 w-full h-full touch-pinch-zoom
          focus-visible:outline focus-visible:outline-1 focus-visible:outline-offset-[-3px] focus-visible:outline-neon-cyan"
        // It takes keys of its own, so it is an application to a screen reader, which then passes them on
        role="application"
        aria-label={SCENE_LABEL}
        aria-describedby={keysHelpId}
        aria-keyshortcuts={CAMERA_KEY_SHORTCUTS}
        tabIndex={covered ? -1 : 0}
      />
      <p id={keysHelpId} className="sr-only">{CAMERA_KEYS_HELP}</p>
      <p ref={statusRef} role="status" className="sr-only" />
      <SceneLoading count={unsupported ? null : building} />
      {unsupported && (
        <div role="alert" className="fixed inset-0 flex items-center justify-center p-8 text-center font-mono text-sm text-text-light">
          This experience needs WebGL 2. Turn on hardware acceleration in your browser settings, or open the page in an up-to-date browser.
        </div>
      )}
    </>
  )
}

export default ParticleCanvas
