// The scene apart from the page: the particle field, the black hole, what plays on its clocks (the
// supernova, the ringdown, the title) and the renderer, advanced
// one frame at a time. The page calls `advance` from its animation loop with the time that really passed;
// a film (film_render.ts) calls it in a plain loop with a fixed step. Everything a frame depends on arrives
// in SceneInput, so the scene reads no store and no window, and with the same seed and the same inputs it
// draws the same frames.
import {
  createParticleField, copyStepSettings, createPaletteSampler, createStepSettings, setParticleCount, settleFalls, settleSteps, SETTLE_SCALE, type SpawnSettings
} from './particle_simulation'
import { fallCarries } from './newborn_fall'
import { STREAM_NONE, STREAM_PLACED, STREAM_REDRAWN, streamKind } from './newborn_swirl'
import { ORBIT_CARRIED, ORBIT_NONE, ORBIT_PENDING, ORBIT_PLACED, ORBIT_WHOLE, orbitKind, orbitSpan, orbitSpent, sheetKind, sheetSpan } from './orbit_age'
import { POSE_SLOTS, cameraPose } from './camera_pose'
import { rayImageTable, surfaceDepth, surfaceEdge } from './ray_image'
import { lightTimeTable } from './light_time'
import { bodyMass, captureCircle, massCamera, massEinstein, massWell, planetRadius, starRadius, starRim, stepMass } from './hole_stead'
import { createStarLean, equatorSpeed, poleScale, resonantField, starClimb, starFrame } from './star_surface'
import { blackBodyLight } from './black_body'
import { climbSeen, grownPerPixel, heatScale, restWell } from './shift_light'
import { PAIR_FALLS, PAIR_FLOORS, PAIR_LIGHT, PAIR_PLACES, PAIR_ROW, PAIR_SIZES, PAIR_SPEEDS, PAIR_SPIN, pairMetric } from './pair_metric'
import {
  copyFrameSettings, createParticleRenderer, dropRendererPrograms, rendererProgramsDone, startRendererPrograms, trailRate, type CompositeCopy,
  type CompositeSettings, type FrameCopy, type FrameInput, type TitleCopy, type TitleSettings, type ParticleRenderer, type RendererCopy, type RendererPrograms } from './particle_renderer'
import { PLACE_WORK } from './field_feedback'
import { copyState, putState, type StateCopy } from './state_copy'
import { createBlastFrame, FADED, SWEPT_FASTEST, sampleBlast } from './blast'
import { RINGDOWN_PHYSICAL_DECAY, RINGDOWN_PHYSICAL_FREQUENCY, getRingdownTiming, type RingdownTiming } from './ringdown'
import { CAMERA_WAVE_FLOATS, cameraWave } from './camera_wave'
import { RING_TERM_FLOATS, RING_TONES, createRing, ringForms, ringLongest, ringOval, ringQuadrupole, ringShape, shapeForm, strikeRing } from './ring_modes'
import { createMergerFits, fitMerger, peakStrain, type MergerPhases } from './merger_fits'
import { MERGER_ROWS, MERGER_SAMPLES, MERGER_SHEET_ROW, buildMergerRing, createMergerRing, mergerEnd, mergerShape, mergerShapeAlong, planeRows } from './merger_ring'
import { createTitleLife, layTitle, sampleTitle } from './title_life'
import type { SimulationSettings } from './simulation_presets'
import { stepSpring, type Spring2D } from './black_hole_motion'
import type { TitleSprite } from './title_sprite'
export type { TitleSprite } from './title_sprite'
import { clearRingEnergy, createRingEnergy, feedRing, stepRingEnergy } from './ring_energy'
import { laySheet, orbitOnSheet, placeSheet, spaceScale, tiltedPose, TIME_WELL, waveSheet } from './space_grid'
import { createPhotonSettings } from './photon_program'
import { createPhotonTrace, followFlash } from './photons'
import { copyMedium, mediumKerr } from './light_front'
import { createBeamSettings } from './beams'
import { createMarksView, createMarksWork, createSheetMarks, layMarks, marksFieldShown } from './sheet_marks'
import { updateStarLean, type Magnetosphere } from './magnetosphere'
import type { Remnant } from './remnant_fit'
import { createFieldRingSettings } from './field_ring'
import { LATTICE_LINES_PER_SIDE, createLatticeSettings, latticeAnchor } from './space_lattice'
import { FLOW_KEYS, FLOW_METRES_OFF, createFlowSettings, layPath, leanPlane, resetFlow, shareFlow, stepFlow, turnFlow } from './flows'
import { heldFlight } from './base_speed'
import { clearOrbiters, copyOrbitTuning, createOrbitTuning, createOrbiters, createStarBodies, kickOrbiters, stepOrbiters } from './orbiters'
import { STAR_TABLE, starTable } from './tidal_debris'
import { CARRIED, carry, carryNone, closingSpan, createPair, kickPair, leaveMass, mergeSpins, precessPair, spinAlong, stepPair } from './companion'
import { CLOCK_VECTORS, PAIR_CLOCK, clockOn } from './pair_clock'
import { cameraAt, comovingCamera, comovingSeen, comovingShadow, createRingRatio, einsteinRadius, growthHorizon, pastHorizon, shadowSeen } from './lens_trace'
import { CRITICAL_IMPACT, GROWN_MOST, LAST_ORBIT, PAIR_FLOOR, PHOTON_SPHERE, REFERENCE_FPS, SHADOW_RADII, THORNE_SPIN, createWorld, grownHorizon, growthOf, holeTime, holeWell, horizonTurnRate, layHole, layLight, lightAcross, noReturn, shellPace, spunGrowth, turnaroundLift, turnaroundRadius } from './units'
import { echoLine, echoOutward } from './blast_echo'
import { grownRest, lastOrbit } from './kerr_orbit'
import { discHeatPeak, discSpin } from './disc_heat'
import { discAxisOfSpin } from './disc_kerr'
import { createShadowShape, updateShadowShape } from './kerr_shadow'
import { createStreams, seedStreams } from './random'
import { createSceneColor, readSceneColor } from './scene_color'
import { WEB_STARS, fillWebStars } from './cosmic_clock'
import { createGrade } from './grade'
import { layFilm } from './film_look'
import { turnPlanet } from './planet_turn'
import type { ShapeTable } from './shape_spec'
import { createShapeStep, layShape } from './step_shape'
import { createShapeLibrary, hasShape, keepShape, shapeFor } from './shape_library'
import { measureScene, type SceneMeasure } from './scene_measure'
import { JET_KINDS, createJetSpinPair, jetLayer, jetSlice, jetSpinPair, type JetField } from './jet_table'
export type { SceneMeasure } from './scene_measure'

// The black body at Disc Temperature, which the heat scale of a disc's gas is worked out in
const heatScratch = createSceneColor()
// A ringdown wobble smaller than this share of the radius no longer shows, so the oval is switched off
const MIN_HOLE_OVAL = 1e-4
// The strain of (2,2) at the peak of two equal holes without spin, which the oval a pair draws out is measured
// against (Merger Oval)
const EQUAL_PEAK = peakStrain(1, 0, 0)
// The gravitational wave is switched off this many wobble decay times after its front left the screen
const GRAVITY_WAVE_FADES = 6
// The photon ring and its glow are drawn out to this many shadow radii from the hole. That holds a glow
// reaching up to RING_GLOW_HELD radii and a line whose light ends within RING_LINE_HELD of its widths off
// the shadow's edge (its offset and RING_FADES bells of its softness, where a bell has faded out); a glow
// set wider, as many reaches away, or a line set further off or softer gets the room it needs
const RING_REACH = 1.6
const RING_GLOW_HELD = 0.2
const RING_LINE_HELD = 2.5
const RING_FADES = 3
// The tint of a fast flight is at its fullest no nearer than this to the speed it begins at
const MIN_TINT_SPAN = 1e-6
const DEGREE = Math.PI / 180
// The screen's numbers are light's to the power 1 / 2.2: what a colour worked out as light is brought to
const SCREEN_ROOT = 1 / 2.2
// The most a black hole spins, a/M: the top of the Spin slider
const SPIN_MAX = THORNE_SPIN
// 1 / the camera's distance in Schwarzschild radii with no lens to place it: far enough to be at infinity
const FAR_CAMERA = 1e-3
// The most a shadow's tan the comoving camera sees is drawn at (comovingShadow: Infinity where it would be a hemisphere
// or more, a camera nearer the hole than Size's): 10 000 focal lengths, off any picture
const FAR_SHADOW = 1e4
// Nothing of a black hole is drawn nearer the camera than this, in scene units
const NEAR_DEPTH = 1
// A background star's light falls as exp(-d * d / spread), d in CSS pixels: at a Star Size of 1.55 the
// spread is the 0.6 the shader held before the size was a setting
const STAR_SIZE = 1.55
const STAR_SPREAD = 0.6
const FULL_TURN = Math.PI * 2
// A flow measured in metres is drawn with one radius no shorter and no longer than these shares of the short
// side: past them it is a speck or wholly off the frame, and the shader's single floats lose it
const MIN_METRE_UNIT = 1e-6
const MAX_METRE_UNIT = 1e6
// A step in which Frame Size moves by this many powers of ten or more is a cut, not a pace (a film starting on
// the page, looping or seeking): Scale Flight flies nothing for it. A dive crosses a power of ten in some tenths
// of a second, a few steps
const METRES_CUT = 1
// Camera Float's sway: a sine and its overtone, Float Tremor's share of it, at most 1 in size, slow enough to
// read as a hand. Its shape is the knobs' (G9): Hand Float's degrees, the roll's, Float Aside's and Float Up's
// shares of them for the look, and Float Tremor. The rest decorrelate and shape nothing: the overtone's pace,
// 2.3 times the sine's, off any whole multiple so the two never fall into step; each axis's pace, 0.6, 0.45 and
// 0.7 times Float Pace's (their mean a slow hand's, Float Pace's unit), and phase, 1, 2 and 0.5 (the overtone's
// twice it), so no two axes move together and the sway does not repeat within a film
const SWAY_OVERTONE = 2.3
const sway = (seconds: number, rate: number, phase: number, tremor: number) => (Math.sin(rate * seconds + phase) + tremor * Math.sin(SWAY_OVERTONE * rate * seconds + 2 * phase)) / (1 + tremor)

// The longitude of the camera's meridian on a horizon whose axis the camera sees along (right, up, toward), a
// unit vector, counted from a meridian that stands in the scene: the one toward the scene's right, or its up
// while the axis lies along the right. axisTurn is the axis's turn on the screen, from up toward the left
function meridianLongitude (pose: ArrayLike<number>, axisRight: number, axisUp: number, axisToward: number, axisTurn: number): number {
  // The scene's right, and its up, as the camera sees them
  let refRight = pose[0]
  let refUp = -pose[3]
  let refToward = -pose[6]
  let along = refRight * axisRight + refUp * axisUp + refToward * axisToward
  if (Math.abs(along) > 0.999) {
    refRight = -pose[1]
    refUp = pose[4]
    refToward = pose[7]
    along = refRight * axisRight + refUp * axisUp + refToward * axisToward
  }
  // The camera's meridian runs toward it from the axis: the line to the camera, (0, 0, 1), less its part
  // along the axis. Looking straight down the axis the ray tracer takes it opposite the way the axis
  // points on the screen, and so does this
  let meridianRight = -axisToward * axisRight
  let meridianUp = -axisToward * axisUp
  let meridianToward = 1 - axisToward * axisToward
  if (meridianToward < 1e-9) {
    meridianRight = Math.sin(axisTurn)
    meridianUp = -Math.cos(axisTurn)
    meridianToward = 0
  }
  // Its longitude: along the reference's part across the axis, and along the axis times that
  const firstRight = refRight - along * axisRight
  const firstUp = refUp - along * axisUp
  const firstToward = refToward - along * axisToward
  return Math.atan2(
    meridianRight * (axisUp * firstToward - axisToward * firstUp) + meridianUp * (axisToward * firstRight - axisRight * firstToward) + meridianToward * (axisRight * firstUp - axisUp * firstRight),
    meridianRight * firstRight + meridianUp * firstUp + meridianToward * firstToward
  )
}

// The centre of something `half` wide, moved as little as needed for it to lie between `inset` and
// `size - inset`; centred when there is not enough room
/**
 * The plane `tiltDegrees` from the plane across the line of flight, its side `nodeDegrees` round the screen
 * (0 the top, 90 the left) tipped away from the camera: its two directions are the scene's x and y carried
 * there by the shortest turn, then the way it faces, row by row into `out`. At no tilt it is the scene's
 * own axes, and at 180 the same plane faced the other way.
 */
function tiltPlane (tiltDegrees: number, nodeDegrees: number, out: Float64Array) {
  const tilt = tiltDegrees * DEGREE
  const tiltSin = Math.sin(tilt)
  const tiltFold = 1 - Math.cos(tilt)
  const leanX = Math.sin(nodeDegrees * DEGREE)
  const leanY = Math.cos(nodeDegrees * DEGREE)
  out[0] = 1 - tiltFold * leanX * leanX
  out[1] = -tiltFold * leanX * leanY
  out[2] = -tiltSin * leanX
  out[3] = -tiltFold * leanX * leanY
  out[4] = 1 - tiltFold * leanY * leanY
  out[5] = -tiltSin * leanY
  out[6] = tiltSin * leanX
  out[7] = tiltSin * leanY
  out[8] = 1 - tiltFold
}

// What one frame is drawn from. The page fills it from its stores, a film from its own values
export interface SceneInput {
  settings: SimulationSettings
  reducedMotion: boolean
  // The viewer's tilt of a phone (device_tilt.ts), each way -1..1; zero in a render and wherever none is fed
  tilt: ViewerTilt
}

// The particles the settings ask the field to hold: none while it is off
function fieldAsked (settings: SimulationSettings) {
  return settings.fieldEnabled ? settings.numParticles : 0
}

// Where the viewer's eye has moved to beside the screen, as a phone's tilt says: x to the right, y up, -1..1
// at the fullest tilt. A film's globe turns by its own
export interface ViewerTilt {
  x: number
  y: number
}

// Where the black hole heads, in CSS pixels, while it follows a pointer or is carried by one
export interface ScenePointer {
  x: number
  y: number
  // A finger or the mouse is carrying the black hole: it heads for the pointer, not its anchor
  holding: boolean
}

// A copy of a scene at one step (save below): its renderer's, which alone can put it back; the objects it
// carries, its numbers among them, and the title it showed; what the card holds; the bytes it takes, mostly on the card
export interface SceneCopy {
  renderer: ParticleRenderer
  numbers: StateCopy
  title: TitleSprite | null
  gpu: RendererCopy | null
  bytes: number
}

export interface Scene {
  // The frame as it was drawn last; read by input handling and readouts
  readonly frame: FrameInput
  readonly hole: Spring2D
  readonly pointer: ScenePointer
  // Size of the view in CSS pixels and device pixels per CSS pixel
  width: number
  height: number
  pixelRatio: number
  // Seconds the scene has run
  time: number
  // Readouts of the last frame: flight speed, ringdown wobble
  readonly speed: number
  readonly ringdown: number
  // How far from its place in the scene the black hole shows on the screen, CSS pixels: the camera
  // looking beside it. The page lays a pointer over the hole with it
  readonly holeShiftX: number
  readonly holeShiftY: number
  // Whether the renderer is up: false while the WebGL context is lost, and while the driver still compiles
  // the programs, which it does on threads of its own while the page goes on (startRendererPrograms). The
  // renderer is made the first time this is asked after they are done; with `wait` it is made now, waiting
  // for what is left, and from then on its every frame is whole, waiting for the program of any part it
  // shows (drawWhole). A film's render waits, and so does advance(); drawIdle() does not
  ready: (wait?: boolean) => boolean
  // True while the programs compile, until ready() makes the renderer
  starting: () => boolean
  // True when the programs did not build: the page can show nothing
  failed: () => boolean
  // Lets the driver compile, while the scene runs, the programs made only when an effect first turns on, in
  // two stages (the renderer's prepare): true once every one is started, and true with no renderer to ask.
  // The page asks once the scene is up, and again until it is told true
  prepare: () => boolean
  // Returns whether the size changed
  resize: (width: number, height: number, pixelRatio: number, force?: boolean) => boolean
  // Takes the title's words as a sprite (title_sprite.ts), drawn by the page or a film (title_draw.ts) for this
  // view's width and pixel ratio: the scene reads no document and waits for no face. They are the title from
  // the next frame on, and until some come there is none. The page hands them over at a frame; a film draws
  // them before its first frame and changes them at a key of its track
  useTitle: (sprite: TitleSprite) => void
  // Takes a planet's map (planet_map.ts), read by the page or a film before a planet is shown: the scene reads
  // no network. Until one comes the planet is the ocean's blue
  setPlanetMap: (map: TexImageSource) => void
  // Takes the table of a neutron star's twisted magnetosphere (magnetosphere.ts), read by the page or a film
  // before a twisted star is shown: the scene reads no network, and its first script carries none of it.
  // Until it comes a twisted star's loops are not drawn; an untwisted star's need none
  setMagnetosphere: (table: Magnetosphere) => void
  // Takes the surrogate of the hole two leave (remnant_fit.ts), read by the page once a second hole is shown, or
  // by a film with one before its first frame: the scene reads no network, and its first script carries none of
  // it. Two that become one before it comes leave the closed forms' hole, kicked by the fit alone (kickPair in
  // companion.ts), and keep it while they are one: the table moves no hole already left
  setRemnant: (table: Remnant) => void
  // Takes what reads a merger's phases from the tables of SEOBNRv5HM's own run (merger_attach.ts), read by the
  // page once a second hole is shown, or by a film with one before its first frame: the scene reads no network,
  // and its first script carries none of it. A merger before it comes rings with the phases of none
  // (fitMerger), and its ringing is built again the frame it comes
  setMergerPhases: (phases: MergerPhases) => void
  // Takes the jets' tables of a kind (jet_table.ts), every spin of the library, fetched by the page or a film
  // once Magnetic Field names that kind: the scene reads no network. Until they come the field of that kind
  // holds nothing. It keeps each kind's last for its life
  setJetField: (field: JetField) => void
  // Takes the places of a shape of the field as it is written (shape_table.ts), made by the page or a film
  // before the shape shows; null for a text that is no shape, which is the field. A shape the scene has no
  // places for yet keeps the last one its slot showed. The scene keeps the last SHAPE_LIBRARY (shape_library.ts) it was given;
  // one `kept` (a film's, made before its first frame and never again) it keeps for its life
  setShape: (written: string, table: ShapeTable | null, kept?: boolean) => void
  // Whether the scene has the places of a shape as it is written
  hasShape: (written: string) => boolean
  // Starts again with a fresh particle field
  restart: (input: SceneInput) => void
  // Puts the black hole at its resting place
  placeHole: (input: SceneInput) => void
  // Makes every later random draw repeat for this seed
  reseed: (seed: number) => void
  // Advances by `dt` seconds of the scene's time, and draws. With `present` false the step goes into the
  // scene's trails only and nothing is shown: a film's extra step between two frames. Newborn the frame
  // finds are carried through the whole of their past first (settleSteps in particle_simulation.ts)
  advance: (dt: number, input: SceneInput, present?: boolean) => void
  // The steps of the newborn's past still to run before the field may move on: those of a past begun, or,
  // while newborn wait to go up (the field made, grown or sent again to a restored context, by `settings`
  // when given), at least 1, and while they are placed on the main thread one more for each still to place. 0
  // once every particle is through its past, and with no renderer
  past: (settings?: SceneInput['settings']) => number
  // How many parts the last frame left out while the driver compiled their programs (the renderer's
  // compiling): 0 once the page's frame shows every part its settings turn on, and with no renderer
  compiling: () => number
  // The steps of the past under way in all, for how much of it is left; 0 while none is
  pastSpan: () => number
  // A frame with no time in it that only carries the newborn on through their past, as much of it as the
  // card does in about a frame, and shows nothing: the page calls it while past() is above 0, so it stays
  // live through a past of minutes. The steps and their numbers are those advance() would take at once, so
  // the field the past ends in is the same. Newborn placed on the main thread before their past are placed
  // for `work` of it at most (PLACE_WORK where none is given, field_feedback.ts), which placeSpent() then
  // tells how much of was spent, so a caller with a clock sizes the next. Returns past()
  settle: (input: SceneInput, work?: number) => number
  placeSpent: () => number
  // Shows the background while nothing animates
  drawIdle: () => void
  // A copy of the scene as its last step left it, to come back to (a film's seek, film_live.ts): what it
  // carries on the main thread and what the graphics card keeps between frames; null while there is no
  // renderer. `into`, an older copy of this scene, lends its memory. load puts a copy back, the next step going
  // on from it as it went on then, and returns false when it does not fit (another renderer, after a lost
  // context, or another size); drop lets a copy's memory on the card go
  save: (into?: SceneCopy | null) => SceneCopy | null
  load: (copy: SceneCopy) => boolean
  drop: (copy: SceneCopy) => void
  // Moves the 3D camera's memory of the step before by a turn no step made, `yaw` and `pitch` degrees: a
  // viewer's turn of a film that differs from the one a copy put back was taken under (film_render.ts,
  // load). The next step's strokes then start where its particles were seen through the camera as it now
  // turns, and its bank leans into none of the difference, as for a camera turned so since the first frame.
  // A flat camera has no turn, and none is moved
  turnBefore: (yaw: number, pitch: number) => void
  // The scene's state in numbers, as its last step left it (scene_measure.ts): the world's lengths and its
  // speed of light, the pair, each orbiting star, and the field, whose distances from the main hole are
  // counted in bins from `from` to `to` Schwarzschild radii (1 to 10 000 unless given); with `light`, a patch
  // of device pixels (x, y, width, height from the top left), the trails' mean light there. Asked for on
  // demand and never by a frame: it makes its answer anew and reads the field's records back from the card,
  // and the trails' light when asked, which waits for the card
  measure: (from?: number, to?: number, light?: readonly [number, number, number, number]) => SceneMeasure
  // The brightest light the trails hold as the last step left them, in linear light (the renderer's
  // brightest), which a paused film's tail is told by: read back from the card on demand, never by a frame.
  // Null with no renderer, and until the pass's program is built, which the first ask starts
  brightest: () => number | null
  loseContext: () => void
  restoreContext: (input: SceneInput) => void
  dispose: () => void
}

// The law the hole a merger leaves is read by, its kick, its mass and its spin (kickLaw in createScene): none
// while the two are apart, the closed forms alone, or the surrogate where numerical relativity holds one
const KICK_NONE = 0
const KICK_FIT = 1
const KICK_SURROGATE = 2

// The subsystems of the scene that draw random numbers on the main thread, each a generator of its own seeded
// from the scene's seed and this name (createStreams): the field's births, their colours from the palette, the
// stars' orbits and the stars' colours. A name changed redraws its subsystem for every seed
const SCENE_STREAMS = ['field', 'fieldColours', 'stars', 'starColours'] as const

// How far a blast's fronts run before its matter's push is spent, CSS pixels: Front Reach times the way from
// the hole's resting place to the farthest corner of a frame `width` by `height`
const blastReach = (state: SimulationSettings, width: number, height: number) => {
  const x = state.blackHoleX * width
  const y = state.blackHoleY * height
  return Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) * state.lightReach
}
// The seconds the world's light takes to run it, which times the blast's fronts (sampleBlast): from the
// frame's size alone, so the flight a field is made at has it before a frame is laid. A frame of no size yet,
// before its first resize, is taken as a square
const blastCrossing = (state: SimulationSettings, width: number, height: number) => width > 0 && height > 0
  ? blastReach(state, width, height) / lightAcross(Math.min(width, height))
  : blastReach(state, 1, 1) / lightAcross(1)
// The point the camera circles, the hole's depth: Black Hole Depth of the field, no nearer than 3D Nearest
const pivotOf = (state: SimulationSettings) => Math.max(state.farZ * state.blackHoleDepth / 100, state.farZ * state.threeDNearest)
// The world's light in the field's own measure, scene units a 60 Hz frame at the hole's depth, in a frame
// `width` by `height` whose focal length is half its long side: what a speed in c, the flight's, is in the
// numbers the step keeps (s_light times s_holeDepth / s_focal). None in a frame of no size yet
const lightAtDepth = (state: SimulationSettings, width: number, height: number) => width > 0 && height > 0
  ? lightAcross(Math.min(width, height)) / REFERENCE_FPS * pivotOf(state) / (Math.max(width, height) / 2)
  : 0
// The flight a field made anew is made at, scene units a 60 Hz frame: Base Speed, in c, the way Direction
// says, with a blast's boost and no pace of the frame through the powers of ten, which the step after a field
// is made anew does not fly either (advance)
const restingFlight = (blast: ReturnType<typeof createBlastFrame>, state: SimulationSettings, width: number, height: number) =>
  heldFlight(state.baseSpeed * state.flightDirection) * sampleBlast(state, blastCrossing(state, width, height), blast).speedBoost *
  lightAtDepth(state, width, height)

// The scene's own objects, made once with it: what it carries from one step to the next and what each frame
// writes into, which createScene keeps by name and the stages of advance are handed whole
function createSceneParts (seed: number, input: SceneInput) {
  // What the scene is handed, and keeps for a renderer made later (a restored context's too): the title's
  // words, a planet's map. A neutron star's twisted magnetosphere, the main thread's: handed to Sheet Marks each
  // frame, never kept in a copy of the scene (save), so a seek to a frame from before it came does not lose it.
  // The surrogate of the hole two leave (remnant_fit.ts) and the merger's phases (merger_attach.ts), the main
  // thread's, and no part of a copy either
  const handed = {
    titleSprite: null as TitleSprite | null,
    planetMap: null as TexImageSource | null,
    magnetosphere: null as Magnetosphere | null,
    remnant: null as Remnant | null,
    mergerPhases: null as MergerPhases | null
  }
  // The jets' tables, the last of each kind it was handed (setJetField)
  const jetHeld: (JetField | null)[] = JET_KINDS.map(() => null)
  // The numbers the scene carries from one step to the next on the main thread, each a field of this one
  // object, which a copy of the scene takes whole (carried, save): a number one step leaves for a later one is a
  // field here, or a film's seek brings it back as it was last, not as it was at the copy's frame
  const own = {
    // Seconds the scene has run; the flight's speed and the ringdown's wobble its last frame read; how far from
    // its place in the scene the black hole shows on the screen, CSS pixels (the Scene's time, speed, ringdown,
    // holeShiftX and holeShiftY are these). The flight is the one the first field was made at, 0, until the
    // first step works it out
    time: 0,
    speed: 0,
    ringdown: 0,
    holeShiftX: 0,
    holeShiftY: 0,
    // The jets' field's time, in the hole's own r_g / c: the simulation's snapshots run on as the hole's own
    // clock does, a light crossing of its gravitational radius a unit, and the two spins' tables it is read
    // between
    fieldTime: 0,
    // The main hole's distance from the scene's camera, in its Schwarzschild radii, as the last frame laid it (0
    // with no hole seen), and the second hole's in its own (companionU in advance), for measure()
    lensCamera: 0,
    lensSecondCamera: 0,
    // The saved resting place of the black hole, in CSS pixels
    anchorX: 0,
    anchorY: 0,
    // Where the sheet's fixed point stood from the hole (grid.anchorX/Y) when Light Front's flash went off, and
    // the place it went off at: a flash stays where it went off on the sheet while the hole moves on. Taken
    // again while Front Run is 0, while the flash is off and when its place changes; kept here, in the step
    // every frame takes, so a film's frames that are stepped and not drawn move it too
    flashAnchorX: 0,
    flashAnchorY: 0,
    flashPlaceX: NaN,
    flashPlaceY: NaN,
    // Seconds the shake's clock is ahead of the scene's, and its undertone's ahead of that
    shakeLead: 0,
    // The Blast Clock the field's last step was handed (NaN before one), which times its matter front's sweep
    blastClock: NaN,
    undertoneLead: 0,
    // How far the neutron star has turned, in radians: its turns a second, run up on the scene's clock
    neutronTurned: 0,
    // How far a planet has turned about its axis, in degrees: Spin run up on the scene's clock
    planetTurned: 0,
    // Radians the horizon has turned, Omega_H times the hole's own time (holeTime, Horizon Pace times), and the
    // second hole's
    horizonTurned: 0,
    companionTurned: 0,
    // How many times the ringing of the hole a pair leaves was built (merged below), which the sheet's rows of
    // its wave were laid for (sheetLaid)
    mergerBuilt: 0,
    // The law the merger's hole is read by (kickAsked below)
    kickLaw: KICK_NONE,
    // Whether the ring's feed was on: the frame it goes off, its light is cleared
    ringWasFed: true,
    // A tearing's own number, so each torn star takes another share of the field
    tearings: 0,
    // The Star Index the stars' table of mass was last written for (starIndexTable), NaN before it was
    starIndexMade: NaN,
    // The age the cosmic web's stars were last worked out for (fillWebStars, into the composite's webStars), none yet
    webStarsAge: NaN,
    // Frame Size at the last step, which Scale Flight reads the frame's pace from (NaN before the first)
    metresWas: NaN
  }
  const jetPair = createJetSpinPair()
  // The shapes' places by what was written, and what each slot (Shape A, Shape B) last showed
  const shapes = createShapeLibrary()

  const pointer: ScenePointer = { x: 0, y: 0, holding: false }
  const hole: Spring2D = { x: 0, y: 0, vx: 0, vy: 0 }

  // Where the flash's photons are traced from (photons.ts), moved on with every frame
  const photonTrace = createPhotonTrace()
  // The flash's distance from the main hole Light Front's field is solved for round a spin (fieldTrace below)
  const fieldTrace = createPhotonTrace()
  // What of the frame Sheet Marks are laid from (sheet_marks.ts), filled each frame they are on, and what they
  // are worked out with, which no step leaves for the next
  const marksView = createMarksView()
  const marksWork = createMarksWork()
  // The neutron star's meridian and its magnetic north pole this frame (starFrame)
  const starTurn = new Float64Array(6)

  // What the Blast Clock and the title's two knobs give this frame
  const blast = createBlastFrame()
  const titleLife = createTitleLife()
  const ringTiming: RingdownTiming = { frequency: 1, decay: 1 }
  // The ringing of the hole a pair leaves: a real hole's, at the speed of light the pair itself turns by, in
  // the tone of the mode that carries the most of it (m = 2 about its spin, or -2 where it spins against the
  // pair's turn)
  const mergerRing: RingdownTiming = { frequency: 1, decay: 1 }
  // A struck hole's ringing, its five tones about its spin (ring_modes.ts), and its shape now for a strike of
  // unit squash
  const struck = createRing()
  const ringNow = new Float64Array(6)
  // The ringing of the hole a pair leaves (merger_ring.ts), from the pair's numbers at the peak
  // (merger_fits.ts): built once the two are one, and again when what it was built from (`mergerFrom`, the
  // frame's in `mergerAsked`) moves, `own.mergerBuilt` times so far (the ring and what it was built from stay outside the copy of the scene: built from the same numbers it is the same ring). Its oval in the scene before that, a share of
  // its radius, drawn out along the line between the two as they close; the horizon's shape on the picture as
  // harmonics of the angle, the struck hole's and the pair's (`holeShape`)
  const mergerFits = createMergerFits()
  const merged = createMergerRing()
  const mergerAsked = new Float64Array(15)
  const mergerFrom = new Float64Array(15)
  // The kick of the hole they leave, and what the surrogate adds to its mass and its spin (kickPair), is worked
  // out once they are one and again only when what it is worked out from moves (`kickFrom`, the frame's in `kickAsked`: the second hole's mass, both spins, the
  // orbit's axis and the line they met on), or a copy of the scene is put back (`kickHeld` false): the
  // surrogate's last 100 M and its sums over its runs are some 1.2 ms, 3.2 past q = 4. `own.kickLaw` is the law this merger's hole is
  // read by, taken the frame the two become one and kept while they are: KICK_FIT where the surrogate's table had not
  // come, KICK_SURROGATE where it had, so a table that comes in mid flight moves no hole; KICK_NONE while they
  // are two. It goes with a copy of the scene
  const kickAsked = new Float64Array(13)
  const kickFrom = new Float64Array(13)
  // Whether the kick worked out holds for what it was asked from (false once a copy of the scene is put back),
  // and the work the last settle spent working out the classes' kinds (laySheetAndPast), beside the renderer's
  // placing: neither is part of a copy
  const held = { kickHeld: false, kindSpent: 0 }
  const pairOval = new Float64Array(6)
  const holeShape = new Float64Array(11)
  // The struck hole's part of it, and its mass quadrupole in the scene and then in the camera's right, down and
  // ahead (ringQuadrupole), which the composite bends light by (ringBend)
  const struckShape = new Float64Array(11)
  const struckQuad = new Float64Array(6)
  // What the merger's table was laid for: the ring's build and the sheet's directions
  const sheetLaid = new Float64Array(7)
  // A shape read along two directions (shapeForm)
  const ringRead = new Float64Array(3)
  // The camera's comoving line back to where it saw the blast's own light (echoLine, F41)
  const echoLined = new Float64Array(3)

  // The scene's random numbers, a generator for each of SCENE_STREAMS: how many numbers one draws moves no
  // other's, so with one seed a change of Orbit Count leaves the field's births as they were
  const streams = createStreams(seed, SCENE_STREAMS)
  const ringEnergy = createRingEnergy()
  // CSS pixels of space the 3D sky's clouds have been read further along so far
  const nebulaSpace = [0, 0, 0]
  // The particles as they are born; once sent to the graphics card they are stepped there
  const field = createParticleField()
  const orbiters = createOrbiters(streams.stars, streams.starColours)
  const orbitTuning = createOrbitTuning(input.settings)
  // Star Index's table of mass, a star's before any pass has taken part of it (starTable in tidal_debris.ts)
  const starIndexTable = new Float64Array(STAR_TABLE)
  // The bodies' list the stars read (StarBody of orbiters.ts), the main hole first, filled in place each frame
  const starBodies = createStarBodies()
  const pair = createPair()
  const shadowShape = createShadowShape()
  // The Einstein ring of the main hole from where the camera stands (createRingRatio)
  const einsteinRatioAt = createRingRatio()
  // The outline of the second hole's shadow, for its own spin, and its Einstein ring from where it stands
  const companionShape = createShadowShape()
  const companionRatioAt = createRingRatio()
  // How far a neutron star's field leans from the normal at its surface, which its heat goes by
  // (star_surface.ts), filled from its magnetosphere when it is twisted (updateStarLean)
  const starLean = createStarLean()
  // The field is made by the first frame, which has the frame's size and so the flight's speed in the field's
  // measure (advance); until then it holds none and flies at nothing
  const spawn: SpawnSettings = {
    random: streams.field,
    palette: createPaletteSampler(input.settings.colorPalette),
    paletteDraws: streams.fieldColours,
    farZ: input.settings.farZ,
    speedVariance: input.settings.speedVariance,
    speedTail: input.settings.speedVarianceTail,
    glowLeast: input.settings.particleGlowLeast,
    radius: input.settings.spawnRadius,
    speed: 0
  }

  const settings = createStepSettings(input.settings, ringEnergy)
  // The world a frame stands in (units.ts): the main hole's measures in CSS pixels and the one speed of light,
  // laid once a frame by advance and read by name by every law that keeps time
  const world = createWorld()
  // The camera: the radians it has turned on its own, the pose the field was last stepped with, and whether
  // the field has been stepped since the scene started
  const view = {
    spin: 0, yaw: 0, pitch: 0, roll: 0, lookYaw: 0, lookPitch: 0, moveRight: 0, moveUp: 0, moveIn: 0, stepped: false,
    // Camera Bank: the circle's angle last frame (degrees, -1e9 before the first) and how fast it swings, smoothed
    circle: -1e9, swing: 0
  }
  // The camera's pose, which sees the scene (cameraPose), and the one the sheet is seen through with 3D off,
  // the camera at rest turned about the hole by Sheet Tilt (tiltedPose)
  const pose = new Float64Array(POSE_SLOTS)
  const sheetPose = new Float64Array(POSE_SLOTS)
  // The equator: the plane through the main black hole that matter told where to go lies in. Three
  // directions of the scene, row by row: two that span the plane, then the one it faces
  const equator = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1])
  // The plane a pair of black holes circles in, the same way: the two directions their own motion is
  // counted along, then the one it faces, which their orbit turns about
  const pairPlane = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1])
  // Where the two black holes stood when the field was last stepped, in scene units, so matter born round a
  // hole moves with it, and how many holes it had (a cut where that changes, E57)
  const holeMotion = { stepped: false, holes: 0, x: 0, y: 0, z: 0, companionX: 0, companionY: 0, companionZ: 0 }
  // The pair's row where the camera stands (pair_metric.ts), the camera's place and the metric there, for the
  // camera's climb round two holes (F34)
  const climbPair = new Float64Array(PAIR_ROW)
  const climbPlace = new Float64Array(3)
  const climbMetric = new Float64Array(10)
  // A flow's own plane before its tilt: the equator leaned toward the pair's orbit, then toward the camera
  const flowLeaned = new Float64Array(9)
  const flowBase = new Float64Array(9)
  // The plane a hole alone rings in, the same way (Lone Ring Tilt and Lone Ring Toward)
  const lonePlane = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1])
  // The holes' own spins, a/M along the scene's x, y and z: the main one's, then the second one's
  const spins = new Float64Array(6)
  // A direction worked out on the way: the orbit laid on the sheet
  const turned = new Float64Array(3)
  // The traced disc's axis in its spin's frame (discAxisOfSpin)
  const discAxis = new Float64Array(3)
  // Each flow's axis in its spin's frame (discAxisOfSpin), and each flow's last stable orbit kept with the spin and
  // the cosine of its tilt it was found for (lastOrbit), three numbers a flow
  const flowAxis = new Float64Array(3)
  const flowOrbits = new Float64Array(3 * FLOW_KEYS.length).fill(NaN)
  // The pair's clock that the echo's light keeps (pair_clock.ts), in the scene's frame
  const sceneClock = new Float64Array(PAIR_CLOCK.length)
  // A point of the scene as the camera sees it: CSS pixels and its distance in front of the camera
  const seen = { x: 0, y: 0, depth: 1 }

  const background: [number, number, number] = [0, 0, 0]
  // The frame at rest: what advance works out, before its first frame, and none of the settings it copies
  const frameRest: Omit<FrameInput, FrameCopy> = {
    background,
    updateScene: true,
    present: true,
    fadeRate: 0,
    field,
    fieldCount: 0,
    fieldBorn: 0,
    fieldSettle: 0,
    fieldPaced: false,
    fieldPlaced: 0,
    fieldRedrawn: false,
    fieldOrbitPlaced: false,
    fieldSheetPlaced: false,
    fieldWork: Infinity,
    fieldPending: false,
    fieldSeed: seed,
    fieldTick: 0,
    palette: spawn.palette,
    spawnRadius: spawn.radius,
    speedVariance: spawn.speedVariance,
    ringTurned: 0,
    ringKeep: 1,
    ringClear: false,
    orbitCount: 0,
    orbitRow: orbiters.row,
    orbitRowNew: true,
    orbitDimmed: 0,
    orbitFramed: false,
    orbitX: 0,
    orbitY: 0,
    orbitUnit: 1,
    orbitTurn: new Float32Array(9),
    orbitFocal: 0,
    orbitSpin: new Float32Array(4),
    orbitDepth: 1,
    doppler: 0,
    tintAhead: createSceneColor(),
    tintEdge: createSceneColor(),
    tintBehind: createSceneColor(),
    shiftToward: createSceneColor(),
    shiftAway: createSceneColor(),
    heatScale: 1,
    vanishX: 0,
    vanishY: 0,
    flightX: 0,
    flightY: 0,
    flightZ: 1,
    flightFocal: 1,
    cutZoom: 1,
    ringTexels: ringEnergy.texels,
    ringFed: true,
    title: {
      alpha: 0, x: 0, y: 0, reveal: 1, dissolve: 0, pull: 0, swirl: 0, reach: 0, capture: 0, scale: 1, grain: 1, burn: 0, fall: 0
    } satisfies Omit<TitleSettings, TitleCopy> as TitleSettings,
    composite: {
      time: 0,
      holeX: 0,
      holeY: 0,
      horizon: 0,
      holeProjected: 0,
      einstein: 0,
      traceU: 0,
      traceScale: 1,
      traceGrowth: 0,
      traceHorizon: 0,
      discShare: 0,
      discHide: 1,
      discDoppler: 1,
      discTint: 1,
      discHeat: 0,
      discHeatScale: 1,
      discReach: 1,
      discTurn: new Float32Array(9),
      discLast: LAST_ORBIT,
      discPeak: discHeatPeak(LAST_ORBIT),
      discSpin: 0,
      discGrowth: 0,
      stretchMain: 0,
      stretchCompanion: 0,
      stretchStar: 0,
      stretchPlanet: 0,
      spin: 0,
      spinTilt: 0,
      spinAxis: 0,
      shadowShape,
      horizonGrid: 0,
      horizonGridU: FAR_CAMERA,
      horizonGrowth: 0,
      horizonGridScale: 1,
      horizonTilt: 0,
      horizonAxis: 0,
      horizonTurn: 0,
      horizonRate: 0,
      companionGridScale: 1,
      companionGridTurn: 0,
      companionGridU: FAR_CAMERA,
      companionGridRate: 0,
      companionGridSpin: 0,
      companionGridTilt: 0,
      companionGridAxis: 0,
      ring: 0,
      ringDoppler: 0,
      ringSide: 0,
      cameraClimb: 0,
      ringPhase: 0,
      ringBase: 1,
      ringFeed: 0,
      ringReach: RING_REACH,
      neutronDepth: 0,
      neutronEdge: 0,
      neutronGrowth: 0,
      neutronReach: 0,
      neutronRim: 0,
      neutronCarry: 0,
      neutronSine: 0,
      neutronRadius: 0,
      neutronSpin: new Float64Array([0, 1, 0]),
      neutronMagnet: new Float64Array([0, 1, 0]),
      neutronKelvin: 0,
      neutronChi: 1,
      neutronLean: starLean,
      neutronScale: 1,
      neutronSpotInside: 1,
      neutronSpotOutside: 0,
      neutronSpotHeat: 0,
      neutronSpeed: 0,
      neutronDoppler: 0,
      neutronDarkening: 0,
      planet: 0,
      planetSurface: 1,
      planetTurn: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
      planetSun: new Float64Array([0, 0, 1]),
      planetFacing: 0.5,
      planetHazeColor: createSceneColor(),
      ringColor: createSceneColor(),
      ringApproaching: createSceneColor(),
      ringReceding: createSceneColor(),
      centerX: 0,
      centerY: 0,
      starGlow: 0,
      starRadius: 0,
      sourcePower: 0,
      glareRadius: 1,
      exposure: 1,
      lightRadius: 0,
      lightWidth: 1,
      lightPowerNow: 0,
      lightSpeed: 1,
      echoPowerNow: 0,
      waveRadius: 0,
      waveStrength: 0,
      waveWidth: 1,
      remnantGlow: 0,
      remnantRedshift: 0,
      remnantRadius: 1,
      holeOval: new Float32Array(11),
      ringBend: new Float32Array(11),
      cameraWave: new Float32Array(CAMERA_WAVE_FLOATS),
      ringSheet: new Float32Array(RING_TONES * RING_TERM_FLOATS),
      mergerTable: new Float32Array(MERGER_ROWS * MERGER_SAMPLES * 4),
      mergerVersion: 0,
      mergerOn: 0,
      mergerStart: 0,
      mergerStep: 1,
      gravityWaveAmplitude: 0,
      gravityWaveTime: -1,
      gravityWaveRadius: 1,
      gravityWaveHandover: 0,
      gravityWaveSpeed: 1,
      pairFront: -1,
      pairFrontSoft: 1,
      pairLensMain: 0,
      pairLensCompanion: 0,
      pairNearer: 0,
      companionSpin: 0,
      companionSpinAxis: 0,
      companionSpinTilt: 0,
      companionTraceU: 0,
      companionTraceScale: 1,
      companionTraceShare: 0,
      companionShape,
      companionRingDoppler: 0,
      companionRingSide: 0,
      companionRingFeed: 0,
      companionRingBase: 1,
      turn: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
      skyVanishX: 0,
      skyVanishY: 0,
      companionX: 0,
      companionY: 0,
      companionRadius: 0,
      companionEinstein: 0,
      companionProjected: 0,
      pairWave: 0,
      pairSource: 1,
      pairPitch: 0,
      backgroundStars: 0,
      nebula: 0,
      web: 0,
      webCell: 1,
      webHole: 0,
      webColor: createSceneColor(),
      webStars: new Float64Array(WEB_STARS),
      plasma: 0,
      plasmaRadius: 0,
      plasmaDepth: 1,
      plasmaColor: createSceneColor(),
      plasmaHot: createSceneColor(),
      nebulaColor: createSceneColor(),
      nebulaColorDeep: createSceneColor(),
      nebulaColorCore: createSceneColor(),
      nebulaSpaceX: 0,
      nebulaSpaceY: 0,
      nebulaSpaceZ: 0,
      starWarm: createSceneColor(),
      starCool: createSceneColor(),
      starSpread: STAR_SPREAD,
      echo: 0,
      echoCamera: 0,
      echoDepth: 0,
      echoTraced: 0,
      echoUnit: 1,
      echoCarry: 0,
      echoLift: 0,
      echoTurn: 0,
      echoDeep: 0,
      echoPair: 0,
      echoMainFar: 1,
      echoMainSize: 1,
      echoSecondFar: 1,
      echoSecondSize: 0,
      echoMoving: 0,
      echoTurnX: 0,
      echoTurnY: 0,
      echoTurnZ: 0,
      echoSince: 0,
      echoFirstSpinX: 0,
      echoFirstSpinY: 0,
      echoFirstSpinZ: 0,
      echoSecondSpinX: 0,
      echoSecondSpinY: 0,
      echoSecondSpinZ: 0,
      echoClock: new Float64Array(PAIR_CLOCK.length),
      echoFrontFade: 0,
      echoGlowFade: 0,
      echoShockReach: 1,
      dustShockNow: 0,
      dustDrift: 0,
      dustDriftX: 0,
      dustDriftY: 0,
      gridCell: 1,
      gridPull: 0,
      gridColor: createSceneColor(),
      whiteHole: 0,
      whiteColor: createSceneColor(),
      gridSide: 1,
      colorFlash: createSceneColor(),
      colorLight: createSceneColor(),
      colorDust: createSceneColor(),
      colorTitle: createSceneColor(),
      colorEmber: createSceneColor(),
      cameraZoom: 1,
      zoomX: 0,
      zoomY: 0,
      shakeX: 0,
      shakeY: 0,
      letterbox: 0
    } satisfies Omit<CompositeSettings, CompositeCopy> as CompositeSettings,
    grid: settings.sheet,
    lattice: createLatticeSettings(),
    flows: FLOW_KEYS.map(() => createFlowSettings()),
    flowSeed: 0,
    bloom: { strength: 0, threshold: 0, knee: 0, reach: 0, tail: 0, color: createSceneColor() },
    grade: createGrade(),
    photons: createPhotonSettings(),
    beams: createBeamSettings(),
    fieldRing: createFieldRingSettings(),
    marks: createSheetMarks(),
    step: settings,
    shape: createShapeStep()
  }
  const frame = frameRest as FrameInput
  // The settings the frame takes unchanged, from the first frame on (copyFrameSettings, as advance does)
  copyFrameSettings(frame, input.settings)

  // The merger's table (merger_ring.ts): the sheet's rows along its two directions (`sheet`), laid whole and
  // again only when its directions or the ring moved, the table's version moved with them: the sheet's
  // directions stand while the merged hole rings
  const sheetAsked = new Float64Array(7)
  // What each stage of advance hands on (StageRecords)
  const made: StageRecords = {
    clocks: {
      frameScale: 0,
      viewportWidth: 0,
      viewportHeight: 0,
      animationTime: 0,
      shortSide: 0,
      explosionReach: 0,
      dt: 0,
      from: input,
      present: true,
      pixelRatio: 0,
      state: input.settings,
      reducedMotion: false
    },
    twoHoles: {
      shadowShare: 0,
      pairTime: 0,
      ownTilt: 0,
      ownAxis: 0,
      secondAxis: 0,
      secondSpin: 0,
      pairRatio: 0,
      pairTurn: 0,
      chi1: 0,
      chi2: 0,
      mainSceneX: 0,
      mainSceneY: 0,
      mainSceneZ: 0,
      companionSceneX: 0,
      companionSceneY: 0,
      companionSceneZ: 0,
      shadowRadius: 0
    },
    ringings: {
      sinceRing: 0,
      sinceMerger: 0,
      mergerUnit: 0,
      ringing: 0,
      mergerMost: 0
    },
    flown: {
      flightU: 0,
      speed: 0,
      centerX: 0,
      centerY: 0,
      holeGrowth: 0,
      horizon: 0,
      planetAt: 0,
      starSeen: 0,
      starAt: 0,
      massShare: 0,
      captureRadius: 0,
      pairUnit: 0,
      kickedX: 0,
      kickedY: 0,
      kickedZ: 0,
      companionRadius: 0
    },
    camera: {
      yaw: 0,
      pitch: 0,
      roll: 0,
      lookYaw: 0,
      lookPitch: 0,
      moveRight: 0,
      moveUp: 0,
      moveIn: 0,
      pivot: 0,
      sheetSeen: pose,
      sceneRight: 0,
      sceneUp: 0,
      sceneToward: 0,
      spinRight: 0,
      spinUp: 0,
      spinToward: 0,
      across: 0,
      spin: 0,
      spinTilt: 0,
      spinAxis: 0,
      secondRight: 0,
      secondUp: 0,
      secondToward: 0,
      seenRight: 0,
      seenUp: 0,
      seenToward: 0,
      companionSpin: 0,
      companionSpinTilt: 0,
      companionSpinAxis: 0,
      axisRight: 0,
      axisUp: 0,
      axisToward: 0,
      horizonAxis: 0,
      cameraLongitude: 0
    },
    pulls: {
      lighter: 0,
      aloneGrowth: 0,
      spaceRate: 0,
      lensGrowth: 0,
      lensHorizon: 0,
      skyOnly: false,
      mainTaken: 0,
      secondTaken: 0,
      starPush: 0,
      spinShare: 0,
      secondLength: 0,
      secondShare: 0
    },
    swirls: {
      ringFed: false,
      gravity: 0,
      spinLength: 0
    },
    sights: {
      composite: frame.composite,
      seenTurn: frame.composite.turn,
      holeX: 0,
      holeY: 0,
      holeScale: 0,
      companionScale: 0,
      centreX: 0,
      centreY: 0,
      centreScale: 0,
      holeAway: 0,
      companionAway: 0,
      holeSeen: false,
      slantX: 0,
      slantY: 0,
      cameraU: 0,
      seenU: 0,
      einsteinRatio: 0,
      shadowSeenPx: 0,
      lensU: 0,
      bodyRatio: 0,
      companionHere: false,
      companionSlant: 0,
      companionU: 0,
      companionShadowPx: 0,
      companionRingPx: 0
    },
    fronts: {
      ringPower: 0
    },
    laidSheet: {
      grid: frame.grid,
      wellWidth: 0,
      wellStar: 0,
      marked: false
    },
    zoomed: {
      cameraZoom: 0,
      zoomX: 0,
      zoomY: 0
    },
    faces: {
      frontScale: 0
    },
    sheetLight: {
      ring: frame.fieldRing
    }
  }
  return {
    handed, held, jetHeld, own, jetPair, shapes, pointer, hole, photonTrace, fieldTrace,
    marksView, marksWork, starTurn, blast, titleLife, ringTiming, mergerRing, struck, ringNow, mergerFits, merged,
    mergerAsked, mergerFrom, kickAsked, kickFrom, pairOval, holeShape, struckShape, struckQuad, sheetLaid, ringRead,
    echoLined, streams, ringEnergy, nebulaSpace, field, orbiters, orbitTuning, starIndexTable, starBodies, pair,
    shadowShape, einsteinRatioAt, companionShape, companionRatioAt, starLean, spawn, settings, world, view, pose,
    sheetPose, equator, pairPlane, holeMotion, climbPair, climbPlace, climbMetric, flowLeaned, flowBase, lonePlane,
    spins, turned, discAxis, flowAxis, flowOrbits, sceneClock, seen, background, frameRest, frame, sheetAsked, made
  }
}

type SceneParts = ReturnType<typeof createSceneParts>

// A stage's record as the stage hands it on: a stage that reads it cannot be called before the one that writes it
declare const made: unique symbol
type Made<T, Stage extends string> = Readonly<T> & { readonly [made]: Stage }

// What each stage of advance hands on, made once with the scene and written whole by its stage every frame
interface Clocks {
  frameScale: number
  viewportWidth: number
  viewportHeight: number
  animationTime: number
  shortSide: number
  explosionReach: number
  dt: number
  from: SceneInput
  present: boolean
  pixelRatio: number
  state: SimulationSettings
  reducedMotion: boolean
}
interface TwoHoles {
  shadowShare: number
  pairTime: number
  ownTilt: number
  ownAxis: number
  secondAxis: number
  secondSpin: number
  pairRatio: number
  pairTurn: number
  chi1: number
  chi2: number
  mainSceneX: number
  mainSceneY: number
  mainSceneZ: number
  companionSceneX: number
  companionSceneY: number
  companionSceneZ: number
  shadowRadius: number
}
interface Ringings {
  sinceRing: number
  sinceMerger: number
  mergerUnit: number
  ringing: number
  mergerMost: number
}
interface Flown {
  flightU: number
  speed: number
  centerX: number
  centerY: number
  holeGrowth: number
  horizon: number
  planetAt: number
  starSeen: number
  starAt: number
  massShare: number
  captureRadius: number
  pairUnit: number
  kickedX: number
  kickedY: number
  kickedZ: number
  companionRadius: number
}
interface Camera {
  yaw: number
  pitch: number
  roll: number
  lookYaw: number
  lookPitch: number
  moveRight: number
  moveUp: number
  moveIn: number
  pivot: number
  sheetSeen: Float64Array
  sceneRight: number
  sceneUp: number
  sceneToward: number
  spinRight: number
  spinUp: number
  spinToward: number
  across: number
  spin: number
  spinTilt: number
  spinAxis: number
  secondRight: number
  secondUp: number
  secondToward: number
  seenRight: number
  seenUp: number
  seenToward: number
  companionSpin: number
  companionSpinTilt: number
  companionSpinAxis: number
  axisRight: number
  axisUp: number
  axisToward: number
  horizonAxis: number
  cameraLongitude: number
}
interface Pulls {
  lighter: number
  aloneGrowth: number
  spaceRate: number
  lensGrowth: number
  lensHorizon: number
  skyOnly: boolean
  mainTaken: number
  secondTaken: number
  starPush: number
  spinShare: number
  secondLength: number
  secondShare: number
}
interface Swirls {
  ringFed: boolean
  gravity: number
  spinLength: number
}
interface Sights {
  composite: CompositeSettings
  seenTurn: Float32Array
  holeX: number
  holeY: number
  holeScale: number
  companionScale: number
  centreX: number
  centreY: number
  centreScale: number
  holeAway: number
  companionAway: number
  holeSeen: boolean
  slantX: number
  slantY: number
  cameraU: number
  seenU: number
  einsteinRatio: number
  shadowSeenPx: number
  lensU: number
  bodyRatio: number
  companionHere: boolean
  companionSlant: number
  companionU: number
  companionShadowPx: number
  companionRingPx: number
}
interface Fronts {
  ringPower: number
}
interface LaidSheet {
  grid: FrameInput['grid']
  wellWidth: number
  wellStar: number
  marked: boolean
}
interface Zoomed {
  cameraZoom: number
  zoomX: number
  zoomY: number
}
interface Faces {
  frontScale: number
}
interface SheetLight {
  ring: FrameInput['fieldRing']
}
interface StageRecords {
  clocks: Clocks
  twoHoles: TwoHoles
  ringings: Ringings
  flown: Flown
  camera: Camera
  pulls: Pulls
  swirls: Swirls
  sights: Sights
  fronts: Fronts
  laidSheet: LaidSheet
  zoomed: Zoomed
  faces: Faces
  sheetLight: SheetLight
}

// The merger's table's rows along the sheet's two directions, laid again only when they or the ring moved (sheetAsked)
function layMergerRows (p: SceneParts, sheet: ArrayLike<number>) {
  const { sheetAsked, own, sheetLaid, merged, frame } = p
  for (let part = 0; part < 6; part++) sheetAsked[part] = sheet[part]
  sheetAsked[6] = own.mergerBuilt
  let moved = false
  for (let part = 0; part < 7; part++) if (sheetAsked[part] !== sheetLaid[part]) moved = true
  if (!moved) return
  sheetLaid.set(sheetAsked)
  planeRows(merged, sheet[0], sheet[1], sheet[2], sheet[3], sheet[4], sheet[5], frame.composite.mergerTable, MERGER_SHEET_ROW)
  frame.composite.mergerVersion++
}

function readBackground (p: SceneParts, state: SimulationSettings) {
  const { background } = p
  background[0] = state.backgroundR
  background[1] = state.backgroundG
  background[2] = state.backgroundB
  return background
}

// Where the black hole rests: its saved position
function locateHole (own: SceneParts['own'], state: SimulationSettings, width: number, height: number) {
  own.anchorX = state.blackHoleX * width
  own.anchorY = state.blackHoleY * height
}

function syncSpawn (p: SceneParts, state: SimulationSettings) {
  const { spawn, own } = p
  if (state.colorPalette !== spawn.palette.source) spawn.palette = createPaletteSampler(state.colorPalette)
  spawn.farZ = state.farZ
  spawn.speedVariance = state.speedVariance
  spawn.speedTail = state.speedVarianceTail
  spawn.glowLeast = state.particleGlowLeast
  spawn.radius = state.spawnRadius
  // The newborn are made at the flight the card's rebirth makes them at, the one the scene last worked out
  spawn.speed = own.speed
}


// Where the 3D camera sees a point of the scene (its pose, around the pivot at this depth), into `seen`
function look (p: SceneParts, x: number, y: number, z: number, pivot: number, focal: number) {
  const { pose, settings, seen } = p
  const away = z - pivot
  const depth = pose[6] * x + pose[7] * y + pose[8] * away + pose[11]
  const scale = focal / Math.max(depth, NEAR_DEPTH)
  seen.x = (pose[0] * x + pose[1] * y + pose[2] * away + pose[9]) * scale + settings.vanishX
  seen.y = (pose[3] * x + pose[4] * y + pose[5] * away + pose[10]) * scale + settings.vanishY
  seen.depth = depth
}

// The steps of the past a class of matter asks (orbitKind, sheetKind), its span carried or the falls
function classPast (kind: number, span: number) {
  const carried = kind === ORBIT_CARRIED ? Math.ceil(span / SETTLE_SCALE) : 0
  return kind === ORBIT_WHOLE || !Number.isFinite(carried) ? settleFalls() : carried
}

export function createScene (gl: WebGL2RenderingContext, seed: number, input: SceneInput): Scene {
  // The programs compile while the page goes on; the renderer is made from them once they are done (ready)
  let programs: RendererPrograms | null = startRendererPrograms(gl)
  let renderer: ParticleRenderer | null = null
  let failed = false
  // Whether ready(true) was asked (advance's own wait for the renderer is not that ask): every renderer the
  // scene makes then draws its frames whole (drawWhole)
  let whole = false

  // The scene's own objects (createSceneParts), each by its name
  const parts = createSceneParts(seed, input)
  const {
    handed, held, jetHeld, own, shapes, pointer, hole, photonTrace, fieldTrace,
    marksView, blast, titleLife, ringTiming, mergerRing, sheetLaid, streams, ringEnergy, nebulaSpace, field,
    orbiters, orbitTuning, pair, shadowShape, companionShape, starLean, spawn, settings, world, view, pose, equator,
    pairPlane, holeMotion, flowLeaned, flowBase, lonePlane, spins, turned, seen, background, frame
  } = parts

  function placeHole (from: SceneInput) {
    locateHole(own, from.settings, scene.width, scene.height)
    hole.x = own.anchorX
    hole.y = own.anchorY
    hole.vx = 0
    hole.vy = 0
    pointer.x = own.anchorX
    pointer.y = own.anchorY
  }

  function useTitle (sprite: TitleSprite) {
    handed.titleSprite = sprite
    renderer?.setTitle(sprite)
  }

  function setPlanetMap (map: TexImageSource) {
    if (map === handed.planetMap) return
    handed.planetMap = map
    renderer?.setPlanetMap(map)
  }

  // The magnetosphere's table is the main thread's: Sheet Marks lay the loops from it, handed it each frame
  function setMagnetosphere (table: Magnetosphere) {
    handed.magnetosphere = table
    marksView.magnetosphere = table
  }

  function setJetField (field: JetField) {
    jetHeld[field.kind] = field
  }

  // The surrogate of the hole two leave is the main thread's: the next two to become one leave its hole
  // (`own.kickLaw`)
  function setRemnant (table: Remnant) {
    handed.remnant = table
  }

  // The merger's phases are the main thread's: the ringing is built from them the next frame (`mergerAsked`)
  function setMergerPhases (phases: MergerPhases) {
    handed.mergerPhases = phases
  }

  function setShape (written: string, table: ShapeTable | null, kept = false) {
    keepShape(shapes, written, table, kept)
  }

  function restart (from: SceneInput) {
    own.flashPlaceX = NaN
    photonTrace.x = NaN
    photonTrace.lastX = NaN
    fieldTrace.x = NaN
    fieldTrace.lastX = NaN
    own.shakeLead = 0
    own.undertoneLead = 0
    view.spin = 0
    own.metresWas = NaN
    field.count = 0
    settings.gasMatter = 0
    // The frame holds no field either, so a past under way goes with it (settle)
    frame.fieldCount = 0
    frame.fieldBorn = 0
    frame.fieldTick = 0
    frame.ringClear = true
    clearOrbiters(orbiters)
    clearRingEnergy(ringEnergy)
    // A pair starts again from its Distance and its Orbit Phase: the gap its waves closed and the angle it
    // turned are its own state
    pair.asked = -1
    pair.mergedAt = -1
    pair.since = -1
    // and the holes' jump there is a cut, no motion: their speeds start from the step after it (E53: read as motion,
    // the first frame moved them at -0.87 of the speed the next gave, and the field's clock had no root by a horizon)
    holeMotion.stepped = false
    carryNone(pair.carried)
    for (let slot = 0; slot < frame.flows.length; slot++) resetFlow(frame.flows[slot])
    // The field is made anew at the flight its settings give, which its first step flies on at
    own.speed = restingFlight(blast, from.settings, scene.width, scene.height)
    syncSpawn(parts, from.settings)
    setParticleCount(field, from.settings.fieldEnabled ? from.settings.numParticles : 0, spawn)
    placeHole(from)
    readBackground(parts, from.settings)
    renderer?.clearScene()
  }

  // World coordinates do not depend on the view, so a resize only reallocates GPU buffers. The title's words
  // were drawn for the view as it was: whoever resizes the scene hands it words drawn for the new one (useTitle)
  function resize (width: number, height: number, pixelRatio: number, force = false) {
    if (!force && width === scene.width && height === scene.height && pixelRatio === scene.pixelRatio) return false

    // Keep the anchored black hole at the same relative spot
    if (scene.width > 0 && scene.height > 0) {
      const scaleX = width / scene.width
      const scaleY = height / scene.height
      pointer.x *= scaleX
      pointer.y *= scaleY
      hole.x *= scaleX
      hole.y *= scaleY
    }

    scene.width = width
    scene.height = height
    scene.pixelRatio = pixelRatio
    renderer?.resize(width, height, pixelRatio)
    return true
  }

  // Whether a wait for the driver made Ray Image's table, so the next makes the light time's
  let rayImageMade = false

  // Makes the renderer from the started programs once the driver is done with them, or at once with `wait`
  function build (wait: boolean) {
    if (renderer) return true
    // A lost context reports every program done and none linked: the restored context builds its own
    if (!programs || gl.isContextLost()) return false
    if (!wait && !rendererProgramsDone(gl, programs)) {
      // While the driver compiles, nothing is drawn: Ray Image's table, some 28 ms of sums, and the light time's,
      // some 85, are worked out in that wait (once a page, one a wait), not in the task that makes the renderer and
      // draws the first frame
      if (!rayImageMade) rayImageTable()
      else lightTimeTable()
      rayImageMade = true
      return false
    }
    renderer = createParticleRenderer(gl, programs)
    programs = null
    if (!renderer) {
      failed = true
      return false
    }
    if (whole) renderer.drawWhole()
    if (handed.titleSprite) renderer.setTitle(handed.titleSprite)
    if (handed.planetMap) renderer.setPlanetMap(handed.planetMap)
    if (scene.width > 0 && scene.height > 0) renderer.resize(scene.width, scene.height, scene.pixelRatio)
    return true
  }

  function drawIdle () {
    if (!build(false) || !renderer) return
    // Nothing is stepped and the ring's light keeps what it has: only the picture is put together again. The
    // field's count comes back after, since a past under way goes on from this frame's numbers (settle)
    const count = frame.fieldCount
    frame.fieldCount = 0
    frame.ringKeep = 1
    frame.orbitCount = 0
    // and the trails keep their light
    frame.fadeRate = 0
    frame.present = true
    renderer.render(frame)
    frame.fieldCount = count
  }

  function past (settings?: SimulationSettings) {
    if (!renderer) return 0
    const asked = settings ? fieldAsked(settings) : field.count
    if (asked === 0) return 0
    const left = renderer.fieldPast()
    if (left > 0) return left
    return newbornWait(asked) ? Math.max(frame.fieldSettle, 1) : 0
  }

  // Whether newborn wait to go up: `asked` particles are more than the field holds, or it holds some not yet sent
  // (a field made anew, or sent again to a restored context)
  function newbornWait (asked: number) {
    return asked > field.count || frame.fieldBorn < field.count
  }

  // A past begun goes on with the numbers the frame that began it gathered, which no frame has moved since:
  // so it ends in the field one call would have made, however many frames it takes. Newborn not yet up are
  // made, sent and begun by a frame with no time in it, under `from`: with none under way, and in the same
  // call where a past went with the field it was of (made anew, turned off)
  function settle (from: SceneInput, work = PLACE_WORK) {
    if (!renderer) return 0
    held.kindSpent = 0
    frame.fieldPaced = true
    frame.fieldWork = work
    const under = renderer.fieldPast() > 0
    if (under) renderer.settle(frame)
    if (!under || (renderer.fieldPast() === 0 && newbornWait(fieldAsked(from.settings)))) advance(0, from, false)
    frame.fieldPaced = false
    frame.fieldWork = Infinity
    return past(from.settings)
  }

  function advance (dt: number, from: SceneInput, present = true) {
    if (!build(true) || !renderer) return
    const clocks = layClocks(parts, scene, dt, from, present)
    const twoHoles = stepTheHoles(parts, clocks)
    const ringings = ringTheHoles(parts, clocks, twoHoles)
    const flown = flyAndPlace(parts, clocks, twoHoles, ringings)
    const camera = poseCamera(parts, clocks, twoHoles, flown)
    const pulls = layPulls(parts, clocks, flown, camera)
    const swirls = laySwirl(parts, clocks, flown, camera, pulls)
    const sights = seeHoles(parts, clocks, twoHoles, ringings, flown, camera, pulls)
    const fronts = layFronts(parts, clocks, twoHoles, ringings, flown, camera, sights)
    const laidSheet = laySheetAndPast(parts, clocks, flown, camera, sights)
    stepStars(parts, clocks, twoHoles, flown, pulls, swirls, sights)
    stepFlows(parts, clocks, twoHoles, flown, camera, pulls, swirls, sights)
    const zoomed = layLook(parts, clocks, twoHoles, flown, swirls, sights)
    layLens(parts, clocks, flown, camera, pulls, swirls, sights, fronts, zoomed)
    const faces = layFaces(parts, clocks, flown, camera, sights)
    layEcho(parts, clocks, twoHoles, flown, camera, pulls, sights, faces)
    layWaves(parts, clocks, twoHoles, ringings, flown, sights, zoomed, faces)
    const sheetLight = laySheetLight(parts, clocks, flown, sights, laidSheet)
    layMarksAndLattice(parts, clocks, twoHoles, flown, camera, swirls, sights, laidSheet, sheetLight)
    renderer.render(frame)
  }

  // Everything the scene carries from one step to the next on the main thread, these objects whole, `own`'s
  // numbers first. What it is handed (the title's words, the shapes' places, the planet's map, the palette's
  // colours) is kept by reference, and so are the particles' records as they were born, which only a newborn's
  // step reads: the field's count and capacity are copied with the arrays they were of
  const carried = [
    own, hole, pointer, blast, titleLife, ringTiming, mergerRing, streams, ringEnergy, orbiters, orbitTuning, pair, shadowShape,
    companionShape, starLean, spawn, settings, world, view, pose, equator, pairPlane, holeMotion, flowLeaned, flowBase, lonePlane, spins, turned,
    seen, background, frame, nebulaSpace, photonTrace, fieldTrace, marksView, shapes.shown, sheetLaid
  ]

  function save (into: SceneCopy | null = null): SceneCopy | null {
    if (!renderer) return null
    const records = Object.values(field).filter(value => ArrayBuffer.isView(value))
    const byReference = new Set<unknown>([...records, spawn.palette, frame.palette, shapes.shown[0], shapes.shown[1], handed.magnetosphere, ...shapes.tables.values(), ...jetHeld])
    const numbers = copyState(carried, byReference)
    const copy: SceneCopy = into && into.renderer === renderer ? into : { renderer, numbers, title: null, gpu: null, bytes: 0 }
    if (into && copy !== into) drop(into)
    copy.numbers = numbers
    copy.title = handed.titleSprite
    copy.gpu = renderer.save(copy.gpu)
    copy.bytes = copy.gpu.bytes + numbers.bytes
    return copy
  }

  function load (copy: SceneCopy) {
    if (!renderer || copy.renderer !== renderer || !copy.gpu || !renderer.load(copy.gpu)) return false
    putState(copy.numbers)
    // The hole the pair put back left is read by its own law, worked out anew
    held.kickHeld = false
    if (copy.title && copy.title !== handed.titleSprite) {
      handed.titleSprite = copy.title
      renderer.setTitle(copy.title)
    }
    return true
  }

  function drop (copy: SceneCopy) {
    if (copy.gpu && copy.renderer === renderer) renderer?.drop(copy.gpu)
    copy.gpu = null
    copy.bytes = 0
  }

  function measure (from?: number, to?: number, light?: readonly [number, number, number, number]) {
    const measured = measureScene(
      own.time, world, settings, pair, orbiters, frame.fieldTick, renderer ? renderer.readField() : new Float32Array(0), from, to,
      {
        camera: own.lensCamera,
        shadow: frame.composite.horizon,
        einstein: einsteinRadius(frame.composite),
        secondCamera: own.lensSecondCamera,
        secondShadow: frame.composite.companionRadius,
        secondEinstein: frame.composite.companionRadius > 0 ? frame.composite.companionEinstein / frame.composite.companionRadius : 0
      }
    )
    measured.field.past = past()
    if (light && renderer) measured.light = renderer.readLight(light[0], light[1], light[2], light[3])
    return measured
  }

  const scene: Scene = {
    frame,
    hole,
    pointer,
    width: 0,
    height: 0,
    pixelRatio: 1,
    get time () { return own.time },
    set time (time: number) { own.time = time },
    get speed () { return own.speed },
    get ringdown () { return own.ringdown },
    get holeShiftX () { return own.holeShiftX },
    get holeShiftY () { return own.holeShiftY },
    ready: (wait = false) => {
      // Asked by a film's render or a lab, not by advance(), which makes the renderer the same way on the page
      if (wait && !whole) {
        whole = true
        renderer?.drawWhole()
      }
      return build(wait)
    },
    starting: () => programs !== null,
    failed: () => failed,
    prepare: () => renderer?.prepare() ?? true,
    resize,
    useTitle,
    setPlanetMap,
    setMagnetosphere,
    setRemnant,
    setMergerPhases,
    setJetField,
    setShape,
    hasShape: (written) => hasShape(shapes, written),
    restart,
    placeHole,
    reseed: (next) => {
      seedStreams(streams, next)
      frame.fieldSeed = next
    },
    advance,
    past,
    compiling: () => renderer?.compiling() ?? 0,
    pastSpan: () => renderer ? renderer.fieldPastSpan() : 0,
    settle,
    placeSpent: () => held.kindSpent + (renderer ? renderer.fieldPlaceSpent() : 0),
    drawIdle,
    save,
    load,
    drop,
    turnBefore: (yaw, pitch) => {
      // The circle is far below every angle while the camera is flat, and before the first 3D step
      if (view.circle <= -1e8) return
      view.circle += yaw
      view.yaw += yaw * DEGREE
      view.pitch += pitch * DEGREE
    },
    measure,
    brightest: () => renderer ? renderer.brightest() : null,
    loseContext: () => {
      renderer = null
      // Programs still compiling went with the context: the restored one builds its own
      programs = null
    },
    restoreContext: (from) => {
      programs = null
      renderer = createParticleRenderer(gl)
      failed = renderer === null
      if (renderer && handed.titleSprite) renderer.setTitle(handed.titleSprite)
      if (renderer && handed.planetMap) renderer.setPlanetMap(handed.planetMap)
      // The field's particles were on the card that was lost: they go up again as they were born, at the
      // flight the scene flies now, which the step carries them through their past at
      for (let i = 0; i < field.count; i++) field.vz[i] = -own.speed * field.speedMultiplier[i]
      frame.fieldBorn = 0
      readBackground(parts, from.settings)
      resize(scene.width, scene.height, scene.pixelRatio, true)
    },
    dispose: () => {
      renderer?.dispose()
      renderer = null
      if (programs) dropRendererPrograms(gl, programs)
      programs = null
    }
  }
  return scene
}

// The clocks and the world's light: the frame's time and size, the hole's resting place, how far a blast's fronts
// run
function layClocks (
  p: SceneParts, scene: Scene, dt: number, from: SceneInput, present: boolean
): Made<Clocks, 'clocks'> {
  const { own, world } = p
  const pixelRatio = scene.pixelRatio
  // One time, in seconds; the field's step and the laws written a 60 Hz frame at a time read it as frames
  const frameScale = dt * REFERENCE_FPS
  const { settings: state, reducedMotion } = from
  const viewportWidth = scene.width
  const viewportHeight = scene.height

  own.time += dt
  const animationTime = own.time

  // The world's light first: everything that keeps time reads it (units.ts)
  const shortSide = Math.min(viewportWidth, viewportHeight)
  layLight(world, shortSide)
  // The black hole's resting place, where a blast goes off, and how far its fronts run: every front is
  // measured to the corner farthest from the blast, and a little past it
  locateHole(own, state, viewportWidth, viewportHeight)
  const explosionReach = blastReach(state, viewportWidth, viewportHeight)
  const record = p.made.clocks
  record.frameScale = frameScale
  record.viewportWidth = viewportWidth
  record.viewportHeight = viewportHeight
  record.animationTime = animationTime
  record.shortSide = shortSide
  record.explosionReach = explosionReach
  record.dt = dt
  record.from = from
  record.present = present
  record.pixelRatio = pixelRatio
  record.state = state
  record.reducedMotion = reducedMotion
  return record as Made<Clocks, 'clocks'>
}

// The two holes: the pair's plane, their spins, its step and precession, the kick, the spin and mass they leave,
// where they stand, the ringing's timing
function stepTheHoles (p: SceneParts, clocks: Made<Clocks, 'clocks'>): Made<TwoHoles, 'twoHoles'> {
  const { own, ringTiming, kickAsked, kickFrom, held, pair, world, pairPlane, spins } = p
  const { remnant } = p.handed
  const { shortSide, dt, state } = clocks
  // A second black hole turns with the main one around the place the black hole stands; the main one
  // grows as it takes the companion in. The pair's time is the main hole's r_s / c before it grew, by the
  // world's light, Orbit Speed times
  const shadowShare = state.blackHoleSize / 100
  const pairTime = holeTime(world, shadowShare * shortSide) / 2
  // The pair circles in a plane of its own, the same in both modes: Orbit Tilt turns it from the plane
  // across the line of flight about a line of the screen, so that the side Tilt Toward points to (0 up,
  // 90 left) goes away from the camera. At no tilt the pair keeps its places, and at 180 it circles the
  // same plane the other way
  tiltPlane(state.companionTilt, state.companionNode, pairPlane)
  // The holes' own spins along the scene's x, y and z (its y runs down, its z away from the camera), as
  // Spin Tilt and Spin Axis, and the second hole's own, set them straight on
  const ownTilt = state.spinTilt * DEGREE
  const ownAxis = state.spinAxis * DEGREE
  const secondTilt = state.companionSpinTilt * DEGREE
  const secondAxis = state.companionSpinAxis * DEGREE
  const secondSpin = state.companionSize > 0 && pairTime > 0 ? state.companionOwnSpin : 0
  spins[0] = -state.blackHoleSpin * Math.sin(ownTilt) * Math.sin(ownAxis)
  spins[1] = -state.blackHoleSpin * Math.sin(ownTilt) * Math.cos(ownAxis)
  spins[2] = -state.blackHoleSpin * Math.cos(ownTilt)
  spins[3] = -secondSpin * Math.sin(secondTilt) * Math.sin(secondAxis)
  spins[4] = -secondSpin * Math.sin(secondTilt) * Math.cos(secondAxis)
  spins[5] = -secondSpin * Math.cos(secondTilt)
  // The pair steps at its Orbit Floor, worked out from each spin along the orbit as precession has carried the
  // two to the step's start (orbitFloor), the way the pair turns the way Orbit Speed runs
  const floorSense = state.companionSpeed > 0 ? 1 : -1
  stepPair(
    pair, state.companionSize, state.companionDistance, state.companionSpeed, state.companionWaves, pairTime, dt, own.time,
    state.companionClosest, state.companionInspiral, state.companionPhase * DEGREE, state.merger, state.blackHoleSpin, state.companionOwnSpin,
    spinAlong(pair.carried, CARRIED.first, floorSense, pairPlane[6], pairPlane[7], pairPlane[8], spins[0], spins[1], spins[2]),
    spinAlong(pair.carried, CARRIED.second, floorSense, pairPlane[6], pairPlane[7], pairPlane[8], spins[3], spins[4], spins[5])
  )
  // Precession: each spin turns at its own rate about the orbit's angular momentum and the other spin, the orbit
  // takes what they give, and the waves take it down along itself (precessPair). The plane and each spin are
  // carried from where the knobs lay them by a turn of their own, the plane's with no turn about its normal, so
  // the pair's angle is counted along its own directions as they are carried
  if (pair.companion > 0 && state.companionPrecession > 0 && (state.blackHoleSpin > 0 || secondSpin > 0)) {
    precessPair(
      pair, state.companionSize, state.companionSpeed, pairTime, dt, state.companionPrecession,
      pairPlane[6], pairPlane[7], pairPlane[8], spins[0], spins[1], spins[2], spins[3], spins[4], spins[5]
    )
  }
  const carried = pair.carried
  if (carried[CARRIED.plane] !== 1 || carried[CARRIED.first] !== 1 || carried[CARRIED.second] !== 1) {
    for (let column = 0; column < 9; column += 3) {
      carry(carried, CARRIED.plane, pairPlane[column], pairPlane[column + 1], pairPlane[column + 2], pairPlane, column)
    }
    carry(carried, CARRIED.first, spins[0], spins[1], spins[2], spins, 0)
    carry(carried, CARRIED.second, spins[3], spins[4], spins[5], spins, 3)
  }
  // The pair as the model reads it: the heavier hole's mass over the lighter's, and each one's spin along the
  // orbit's axis; the main hole is the heavier while the second is no larger
  let pairRatio = 1
  let pairTurn = 1
  let chi1 = 0
  let chi2 = 0
  if (pair.companion > 0) {
    const mainHeavier = state.companionSize <= 1
    pairRatio = mainHeavier ? 1 / state.companionSize : state.companionSize
    pairTurn = pair.since >= 0 ? pair.mergedTurn : pair.omega > 0 ? 1 : -1
    const mainAlong = pairTurn * (spins[0] * pairPlane[6] + spins[1] * pairPlane[7] + spins[2] * pairPlane[8])
    const secondAlong = pairTurn * (spins[3] * pairPlane[6] + spins[4] * pairPlane[7] + spins[5] * pairPlane[8])
    chi1 = mainHeavier ? mainAlong : secondAlong
    chi2 = mainHeavier ? secondAlong : mainAlong
  }
  // Once they are one, the waves have kicked the hole they leave, and where numerical relativity holds it its
  // mass and its spin are the surrogate's (kickPair): its frame turned with the line they met on, from the
  // lighter hole to the heavier, and the orbit's axis the way they turned. Worked out when those, the masses
  // or the spins move, and kept meanwhile, by the law the merger was first read by. Before the spin and the
  // mass below, which take what it adds to the closed forms the frame it is worked out
  if (pair.companion > 0 && pair.since >= 0) {
    if (own.kickLaw === KICK_NONE) own.kickLaw = remnant ? KICK_SURROGATE : KICK_FIT
    const sense = state.companionSize <= 1 ? -1 : 1
    const cos = Math.cos(pair.mergedPhase)
    const sin = Math.sin(pair.mergedPhase)
    kickAsked[0] = state.companionSize
    for (let part = 0; part < 6; part++) kickAsked[1 + part] = spins[part]
    for (let part = 0; part < 3; part++) {
      kickAsked[7 + part] = pairTurn * pairPlane[6 + part]
      kickAsked[10 + part] = sense * (cos * pairPlane[part] + sin * pairPlane[3 + part])
    }
    let moved = !held.kickHeld
    for (let part = 0; part < kickAsked.length; part++) {
      if (kickAsked[part] !== kickFrom[part]) moved = true
      kickFrom[part] = kickAsked[part]
    }
    if (moved) {
      kickPair(
        pair, kickAsked[0], kickAsked[1], kickAsked[2], kickAsked[3], kickAsked[4], kickAsked[5], kickAsked[6],
        kickAsked[7], kickAsked[8], kickAsked[9], kickAsked[10], kickAsked[11], kickAsked[12],
        own.kickLaw === KICK_SURROGATE ? remnant : null
      )
      held.kickHeld = true
    }
  } else {
    pair.kickX = 0
    pair.kickY = 0
    pair.kickZ = 0
    pair.massOff = 0
    pair.spinOffX = 0
    pair.spinOffY = 0
    pair.spinOffZ = 0
    held.kickHeld = false
    own.kickLaw = KICK_NONE
  }
  // The spin the two leave as they become one, from their own spins as precession has turned them and the
  // orbit's angular momentum: a pair turning the way its plane's angles run (clockwise to the eye at no tilt)
  // turns about the way the plane faces, its third direction, and once they are one about the way they turned as
  // they met. The mass they leave comes of the pair as the
  // model reads it (leaveMass), and the main hole grows toward that mass as their shadows overlap, so the hole
  // drawn, its lens, its pull and its ringing weigh what the two leave, the pair less what its waves carried.
  // Both are the closed forms' until the two are one, and from that frame what the surrogate adds to them.
  // A simplification, with its three facts, taken on 11.12.2026 under the operator's standing word
  // (09.12.2026): what it leaves out is the line they will meet on, which the surrogate's mass and spin move
  // with (4e-4 of the pair's mass and 0.005 of the spin, the medians; 0.8% and 5 degrees of lean for two equal
  // holes of spin 0.8 the same way in the plane) about as far as the closed forms stand from them. Where it stops holding: spins in the plane, while the shadows overlap; at
  // the frame they meet the hole's mass steps by 1.4e-4 of the pair's (the median; 2.3e-3 at most), its spin by
  // 0.025 (0.07) and 2.3 degrees (5.7; 10 for those two). What nature's would cost: nature has no such hole until they meet; the
  // surrogate read each frame of the overlap as if they met then is 1 ms a frame, 2 near equal masses, and
  // wobbles with the line
  if (pair.companion > 0) {
    mergeSpins(
      pair, state.companionSize, state.companionSpin, spins[0], spins[1], spins[2], spins[3], spins[4], spins[5],
      pairTurn * pairPlane[6], pairTurn * pairPlane[7], pairTurn * pairPlane[8]
    )
    leaveMass(pair, pairRatio, chi1, chi2)
  }
  // Where the two stand from their centre, in the scene's x, y and z, in radii of the main hole before it grew
  const mainSceneX = pair.mainX * pairPlane[0] + pair.mainY * pairPlane[3]
  const mainSceneY = pair.mainX * pairPlane[1] + pair.mainY * pairPlane[4]
  const mainSceneZ = pair.mainX * pairPlane[2] + pair.mainY * pairPlane[5]
  const companionSceneX = pair.companionX * pairPlane[0] + pair.companionY * pairPlane[3]
  const companionSceneY = pair.companionX * pairPlane[1] + pair.companionY * pairPlane[4]
  const companionSceneZ = pair.companionX * pairPlane[2] + pair.companionY * pairPlane[5]
  const shadowRadius = shadowShare * shortSide * pair.growth
  // The horizon rings as a real black hole of its size would, by the world's light, scaled by Wobble Pitch
  // and Wobble Length
  getRingdownTiming(state.ringdownPitch, state.ringdownLength, shadowRadius, world.light, ringTiming)
  const record = p.made.twoHoles
  record.shadowShare = shadowShare
  record.pairTime = pairTime
  record.ownTilt = ownTilt
  record.ownAxis = ownAxis
  record.secondAxis = secondAxis
  record.secondSpin = secondSpin
  record.pairRatio = pairRatio
  record.pairTurn = pairTurn
  record.chi1 = chi1
  record.chi2 = chi2
  record.mainSceneX = mainSceneX
  record.mainSceneY = mainSceneY
  record.mainSceneZ = mainSceneZ
  record.companionSceneX = companionSceneX
  record.companionSceneY = companionSceneY
  record.companionSceneZ = companionSceneZ
  record.shadowRadius = shadowRadius
  return record as Made<TwoHoles, 'twoHoles'>
}

// The blast's and the title's clocks, and the ringing of the hole a pair leaves
function ringTheHoles (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>
): Made<Ringings, 'ringings'> {
  const {
    own, blast, titleLife, mergerRing, mergerFits, merged, mergerAsked, mergerFrom, pairOval, ringRead, pair, world,
    pairPlane
  } = p
  const { mergerPhases } = p.handed
  const { viewportWidth, viewportHeight, shortSide, state } = clocks
  const { shadowShare, pairRatio, pairTurn, chi1, chi2, shadowRadius } = twoHoles
  sampleBlast(state, blastCrossing(state, viewportWidth, viewportHeight), blast)
  sampleTitle(state, titleLife)
  // A hole that was struck rings by the Ringdown Clock: its tones follow its spin, so the struck hole's
  // ringing is worked out once the spin is known, with the plane it rings in
  const sinceRing = state.ringing
  // Two black holes becoming one are another matter. As their shadows overlap the main one is drawn out
  // along the line between them, the most as they become one: Merger Oval times a hole struck alone, as far
  // as the pair's wave at its peak is strong against two equal holes' without spin (peakStrain). What they
  // leave rings as SEOBNRv5HM's merger-ringdown (merger_ring.ts): each of its seven modes about the orbit's
  // axis from the numbers numerical relativity fixes at the peak (merger_fits.ts), carried about the spin it
  // leaves and ending in its own tones, as a real hole of its size and spin does, at the speed of light the
  // pair's own orbit is counted in, so the last turns of the pair, the merger and the ringing are one
  // motion. It starts drawn out along the line the two met on, as the pair drew it, the higher modes on it
  // It rings by the clock that runs from the merger (stepPair): the Merger Clock while it runs, the pair's
  // own from the moment its waves spent the gap otherwise
  const sinceMerger = pair.since
  const pairRate = Math.max(Math.abs(state.companionSpeed), 0.01)
  const reach = Math.max(shadowRadius, 4)
  mergerRing.frequency = RINGDOWN_PHYSICAL_FREQUENCY * pair.ringPitch * pairRate * world.light / reach
  mergerRing.decay = RINGDOWN_PHYSICAL_DECAY * pair.ringLength * reach / (pairRate * world.light)
  // Seconds of the scene an M of the pair takes, M the two holes' whole mass, the unit the model's fits are
  // in: a hole of it would have a shadow 2 SHADOW_RADII M across, the one drawn after the merger being
  // `pair.remnant` of that, at the world's light, Orbit Speed its multiple
  const mergerUnit = 1 / (holeTime(world, Math.max(shadowShare * shortSide * (1 + pair.companion), 4)) * pairRate)
  // The oval in the scene, and how far it is drawn out along the line the two stand on, which the ring's
  // light flickers with: as they close, the line between them; once they are one, the line they met on,
  // and the merger's own shape, Merger Oval times its share of the radius (`mergerMost`)
  let ringing = 0
  let mergerMost = 0
  pairOval.fill(0)
  if (pair.companion > 0) {
    const ratio = pairRatio
    const mainHeavier = state.companionSize <= 1
    const axisX = pairTurn * pairPlane[6]
    const axisY = pairTurn * pairPlane[7]
    const axisZ = pairTurn * pairPlane[8]
    const most = state.ringdownAmplitude * state.companionOval * peakStrain(ratio, chi1, chi2) / EQUAL_PEAK
    const along = sinceMerger >= 0 ? pair.mergedPhase : pair.phase
    const cos = Math.cos(along)
    const sin = Math.sin(along)
    // The line in the scene, from the main hole to the second, and the direction across it in the pair's plane
    const lineX = cos * pairPlane[0] + sin * pairPlane[3]
    const lineY = cos * pairPlane[1] + sin * pairPlane[4]
    const lineZ = cos * pairPlane[2] + sin * pairPlane[5]
    const acrossX = cos * pairPlane[3] - sin * pairPlane[0]
    const acrossY = cos * pairPlane[4] - sin * pairPlane[1]
    const acrossZ = cos * pairPlane[5] - sin * pairPlane[2]
    if (sinceMerger >= 0) {
      // The hole they leave, built once they are one and again only when what it is built from moves: the
      // pair, the mass and the spin it leaves, the orbit's axis, the line from the lighter hole to the heavier,
      // and whether the merger's phases have come
      const sense = mainHeavier ? -1 : 1
      mergerAsked[0] = ratio
      mergerAsked[1] = chi1
      mergerAsked[2] = chi2
      mergerAsked[3] = pair.spin
      mergerAsked[4] = pair.spinX
      mergerAsked[5] = pair.spinY
      mergerAsked[6] = pair.spinZ
      mergerAsked[7] = axisX
      mergerAsked[8] = axisY
      mergerAsked[9] = axisZ
      mergerAsked[10] = sense * lineX
      mergerAsked[11] = sense * lineY
      mergerAsked[12] = sense * lineZ
      mergerAsked[13] = pair.remnant
      mergerAsked[14] = mergerPhases ? 1 : 0
      let moved = own.mergerBuilt === 0
      for (let part = 0; part < mergerAsked.length; part++) {
        if (mergerAsked[part] !== mergerFrom[part]) moved = true
        mergerFrom[part] = mergerAsked[part]
      }
      if (moved) {
        fitMerger(ratio, chi1, chi2, mergerFits, mergerPhases)
        buildMergerRing(
          merged, mergerFits, pair.remnant, pair.spin, pair.spinX, pair.spinY, pair.spinZ, axisX, axisY, axisZ,
          sense * lineX, sense * lineY, sense * lineZ
        )
        own.mergerBuilt++
      }
      mergerMost = most
      const since = sinceMerger / mergerUnit
      ringing = 0.5 * most * (mergerShapeAlong(merged, since, lineX, lineY, lineZ) - mergerShapeAlong(merged, since, acrossX, acrossY, acrossZ))
    } else {
      // Drawn out along the line: uu - ww times its share of the radius
      const drawnOut = most * pair.merged
      pairOval[0] = drawnOut * (lineX * lineX - acrossX * acrossX)
      pairOval[1] = drawnOut * (lineX * lineY - acrossX * acrossY)
      pairOval[2] = drawnOut * (lineX * lineZ - acrossX * acrossZ)
      pairOval[3] = drawnOut * (lineY * lineY - acrossY * acrossY)
      pairOval[4] = drawnOut * (lineY * lineZ - acrossY * acrossZ)
      pairOval[5] = drawnOut * (lineZ * lineZ - acrossZ * acrossZ)
      shapeForm(pairOval, lineX, lineY, lineZ, acrossX, acrossY, acrossZ, ringRead, 0)
      ringing = 0.5 * (ringRead[0] - ringRead[2])
    }
  }
  const record = p.made.ringings
  record.sinceRing = sinceRing
  record.sinceMerger = sinceMerger
  record.mergerUnit = mergerUnit
  record.ringing = ringing
  record.mergerMost = mergerMost
  return record as Made<Ringings, 'ringings'>
}

// The flight through the matter, the field's count, and the hole on its spring with its measures in the world
// (layHole)
function flyAndPlace (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>
): Made<Flown, 'flown'> {
  const { own, pointer, hole, blast, field, pair, spawn, world, frame } = p
  const { viewportWidth, viewportHeight, dt, state } = clocks
  const { pairTime, shadowRadius } = twoHoles
  const { sinceMerger } = ringings
  // The flight: Base Speed the way Direction says, and with Scale Flight the frame's own pace through the
  // powers of ten, in while it shrinks and back while it grows; within Base Speed's range either way. A step
  // with no time in it, or one the frame jumps in, flies nothing, and the next is measured from where it
  // left. It is the motion of the camera's and the holes' frame through the matter: a change of it pushes
  // every particle and star that keeps its speed at once (flightKick in step_laws.ts, kickOrbiters), and
  // the newborn are made at it. It is a speed in c, u by a particle's own clock, and the step keeps it in
  // the field's own measure (lightAtDepth). Scale Flight's pace is the mean over the step, so the flight
  // over a film's second is the metres its track moved, at any frame rate
  const metresMoved = Number.isFinite(own.metresWas) ? state.frameMetres - own.metresWas : 0
  own.metresWas = state.frameMetres
  const metresPace = dt > 0 && Math.abs(metresMoved) < METRES_CUT ? metresMoved / dt : 0
  const flight = state.baseSpeed * state.flightDirection - state.scaleFlight * metresPace
  const flightU = heldFlight(flight) * blast.speedBoost
  const speed = flightU * lightAtDepth(state, viewportWidth, viewportHeight)
  own.speed = speed

  syncSpawn(p, state)
  // With the field off none of its particles is kept; turned on again it is made anew at every depth
  const fieldCount = fieldAsked(state)
  if (fieldCount !== field.count) {
    // The newborn go to the graphics card with the next step
    if (fieldCount > field.count) frame.fieldBorn = Math.min(frame.fieldBorn, field.count)
    setParticleCount(field, fieldCount, spawn)
  }
  frame.fieldCount = field.count
  frame.palette = spawn.palette
  frame.spawnRadius = spawn.radius
  frame.speedVariance = spawn.speedVariance

  // The black hole: pulled toward its target on a spring.
  // An anchored hole rests at its saved position, which a slider or a preset may have just moved
  const centerX = viewportWidth / 2
  const centerY = viewportHeight / 2
  if (!state.blackHoleFollowing && !pointer.holding) {
    pointer.x = own.anchorX
    pointer.y = own.anchorY
  }
  // The visible size and the radius of no return are set apart; both grow as the horizon forms.
  // The ringdown does not resize the horizon: it squashes it into an oval (composite.holeOval)
  const holeGrowth = state.blackHoleFormed
  const horizon = shadowRadius * holeGrowth
  layHole(world, horizon)
  // A planet in the hole's stead (its surface in shadow radii, 0 = none) takes what reaches its surface
  const planetAt = planetRadius(state.planet, state.planetSurface)
  // So does a neutron star's: Star Surface is where its rim is seen, in shadow radii, a star from 1 up (the
  // sheet's rule), and a star that is drawn is as wide as the shadow at least. Its surface itself lies
  // nearer, at the radius whose grazing light is seen there (hole_stead.ts)
  const starSeen = starRim(state.neutronSurface, state.neutronStar)
  const starAt = starRadius(starSeen)
  // The mass of what stands in the hole's stead, as a share of the hole's: a planet has its own, Planet
  // Mass, and a neutron star the hole's. Black Hole Size stays the unit of every length; the mass alone
  // scales the pull, the lens and the well
  const massShare = bodyMass(planetAt, state.planetMass)
  const captureReach = captureCircle(state.horizonScale, planetAt, starSeen)
  const captureRadius = horizon * captureReach
  stepSpring(hole, pointer.x, pointer.y, dt, state.followFrequency, state.followDamping)
  // The pair's lengths are in radii of the main hole before it grew; alone, the hole is its centre
  const pairUnit = horizon / pair.growth
  // How far the kick has carried the hole they leave, and the pair's centre with it, since the merger, CSS
  // pixels at the pivot's distance along the scene's x, y and z: its velocity in c by the pair's clock, light
  // running `pairTime` Schwarzschild radii of the main hole a second, Orbit Speed times. The hole, the second
  // one it took in, its lens, the field's and the stars' pull, the sheet's well, the flows and the waves'
  // source all stand from that centre
  const kicked = sinceMerger > 0 ? sinceMerger * Math.abs(state.companionSpeed) * pairTime / SHADOW_RADII * pairUnit : 0
  const kickedX = pair.kickX * kicked
  const kickedY = pair.kickY * kicked
  const kickedZ = pair.kickZ * kicked
  const companionRadius = pair.companion * pairUnit
  const record = p.made.flown
  record.flightU = flightU
  record.speed = speed
  record.centerX = centerX
  record.centerY = centerY
  record.holeGrowth = holeGrowth
  record.horizon = horizon
  record.planetAt = planetAt
  record.starSeen = starSeen
  record.starAt = starAt
  record.massShare = massShare
  record.captureRadius = captureRadius
  record.pairUnit = pairUnit
  record.kickedX = kickedX
  record.kickedY = kickedY
  record.kickedZ = kickedZ
  record.companionRadius = companionRadius
  return record as Made<Flown, 'flown'>
}

// The camera's pose, and the holes' spins as it sees them
function poseCamera (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'flown'>
): Made<Camera, 'camera'> {
  const { own, pair, view, pose, sheetPose, spins } = p
  const { shortSide, dt, state, reducedMotion } = clocks
  const { ownTilt, ownAxis, secondAxis, shadowRadius } = twoHoles
  const { centerX, centerY, horizon, companionRadius } = flown
  // The field is stepped in space and seen by a camera that circles the point at the black hole's depth on
  // the line of flight. With 3D off the camera stands at rest there: its pose has no turn and no move, so it
  // looks down the line of flight, and every knob of the camera waits for 3D. That is the only thing 3D
  // switches. The camera's turn and elevation, in radians, then where it stands and looks beyond its
  // circle: its roll and the turn of its head, in radians, and its move right, up and in, in scene units.
  // Things have their places in the scene; the pose is how they are seen
  let yaw = 0
  let pitch = 0
  let roll = 0
  let lookYaw = 0
  let lookPitch = 0
  let moveRight = 0
  let moveUp = 0
  let moveIn = 0
  // The point the camera circles
  const pivot = pivotOf(state)
  if (state.threeD) {
    view.spin = (view.spin + state.cameraSpin * DEGREE * dt) % FULL_TURN
    yaw = state.cameraYaw * DEGREE + view.spin
    pitch = state.cameraPitch * DEGREE
    // Camera Bank: the camera leans into a swing round the hole, by degrees for each degree a second it
    // swings, the swing smoothed over Bank Lag seconds and counted up to Bank Limit degrees a second, so a
    // whip leans no further than a fast turn; a turn of more than Cut at Turn in one frame is a cut and
    // leans nothing. The smoothing is a lag's own, 1 - e^(-dt / lag) of the way a step, so a swing held
    // steady leans the same after a second at any frame rate; the first step, with no circle before it,
    // swings at Auto Orbit's own pace, and a turn is read the short way round, so Auto Orbit's spin coming
    // round past a whole turn is no cut
    const circle = state.cameraYaw + view.spin / DEGREE
    if (dt > 0) {
      const turn = view.circle > -1e8 ? ((circle - view.circle) % 360 + 540) % 360 - 180 : state.cameraSpin * dt
      const swing = Math.abs(turn * DEGREE) > state.cameraCutTurn ? 0 : Math.max(-state.cameraBankMax, Math.min(turn / dt, state.cameraBankMax))
      view.swing += (swing - view.swing) * -Math.expm1(-dt / Math.max(state.cameraBankLag, 1e-3))
    }
    view.circle = circle
    // Camera Float: a hand on the camera, a slow sway of its roll and head of about this many degrees that
    // does not repeat within a film, on the scene's own clock, Float Pace times as fast as a slow hand's;
    // still under reduced motion
    const hand = reducedMotion ? 0 : state.cameraFloat
    const pace = state.cameraFloatRate
    const tremor = state.cameraFloatTremor
    roll = (state.cameraRoll + state.cameraBank * view.swing + hand * sway(own.time, 0.6 * pace, 1, tremor)) * DEGREE
    lookYaw = (state.cameraLookYaw + state.cameraFloatAside * hand * sway(own.time, 0.45 * pace, 2, tremor)) * DEGREE
    lookPitch = (state.cameraLookPitch + state.cameraFloatUp * hand * sway(own.time, 0.7 * pace, 0.5, tremor)) * DEGREE
    // The moves are in radii of the hole at its full size, or of the lattice's stand-in without one
    const moveUnit = (shadowRadius > 0 ? shadowRadius : state.gridLatticeUnit * shortSide) * pivot / Math.max(centerX, centerY)
    moveRight = state.cameraMoveRight * moveUnit
    moveUp = state.cameraMoveUp * moveUnit
    moveIn = state.cameraMoveIn * moveUnit
  } else {
    view.spin = 0
    view.circle = -1e9
    view.swing = 0
  }
  cameraPose(yaw, pitch, roll, lookYaw, lookPitch, moveRight, moveUp, moveIn, pivot, pose)
  // The sheet is seen through the camera's pose in 3D, and with 3D off through the camera at rest turned
  // about the hole by Sheet Tilt (tiltedPose, laid with the sheet below)
  const sheetSeen = state.threeD ? pose : sheetPose

  // Spin: the hole's own and, as two black holes merge, that of the hole they leave, which keeps the two
  // holes' own spins by the squares of their shares of the mass and gains what the orbit leaves along its
  // axis (mergeSpins). They add as vectors in the share the merger has come
  const keep = 1 - pair.merged
  // The spin the two leave (mergeSpins) along its axis; the scene's y runs down and its z away from the camera
  const mergedSpin = pair.spin * pair.merged
  const sceneRight = spins[0] * keep + mergedSpin * pair.spinX
  const sceneUp = -(spins[1] * keep + mergedSpin * pair.spinY)
  const sceneToward = -(spins[2] * keep + mergedSpin * pair.spinZ)
  // Spin Tilt and Spin Axis are seen by the camera at rest. The axis stands in the scene and the camera
  // circles it, so the shadow, the lens and the ring see it turned by the camera (the scene's y runs down
  // and its z away from the camera); the particles and the orbiting stars feel it as it stands
  const spinRight = pose[0] * sceneRight - pose[1] * sceneUp - pose[2] * sceneToward
  const spinUp = -(pose[3] * sceneRight - pose[4] * sceneUp - pose[5] * sceneToward)
  const spinToward = -(pose[6] * sceneRight - pose[7] * sceneUp - pose[8] * sceneToward)
  const across = Math.sqrt(spinRight * spinRight + spinUp * spinUp)
  const spin = horizon > 0 ? Math.min(Math.sqrt(across * across + spinToward * spinToward), SPIN_MAX) : 0
  const spinTilt = Math.atan2(across, spinToward)
  const spinAxis = across > 0 ? Math.atan2(-spinRight, spinUp) : ownAxis
  // The second hole's own spin, fading as it merges, seen the same way
  const secondRight = spins[3] * keep
  const secondUp = -spins[4] * keep
  const secondToward = -spins[5] * keep
  const seenRight = pose[0] * secondRight - pose[1] * secondUp - pose[2] * secondToward
  const seenUp = -(pose[3] * secondRight - pose[4] * secondUp - pose[5] * secondToward)
  const seenToward = -(pose[6] * secondRight - pose[7] * secondUp - pose[8] * secondToward)
  const secondAcross = Math.sqrt(seenRight * seenRight + seenUp * seenUp)
  const companionSpin = companionRadius > 0 ? Math.min(Math.sqrt(secondAcross * secondAcross + seenToward * seenToward), SPIN_MAX) : 0
  const companionSpinTilt = Math.atan2(secondAcross, seenToward)
  const companionSpinAxis = secondAcross > 0 ? Math.atan2(-seenRight, seenUp) : secondAxis
  // The grid on the horizon is drawn about the spin's axis, and about Spin Tilt and Spin Axis while the hole
  // does not spin, seen as the spin is. Its longitudes are counted from a meridian that stands in the
  // scene (the one toward the scene's right, or its up while the axis lies along the right), so the
  // camera's own meridian, the one the ray tracer starts from, is that far round
  let axisRight = spinRight
  let axisUp = spinUp
  let axisToward = spinToward
  if (across === 0 && spinToward === 0) {
    const ownRight = -Math.sin(ownTilt) * Math.sin(ownAxis)
    const ownUp = Math.sin(ownTilt) * Math.cos(ownAxis)
    const ownToward = Math.cos(ownTilt)
    axisRight = pose[0] * ownRight - pose[1] * ownUp - pose[2] * ownToward
    axisUp = -(pose[3] * ownRight - pose[4] * ownUp - pose[5] * ownToward)
    axisToward = -(pose[6] * ownRight - pose[7] * ownUp - pose[8] * ownToward)
  }
  const axisLength = Math.sqrt(axisRight * axisRight + axisUp * axisUp + axisToward * axisToward)
  axisRight /= axisLength
  axisUp /= axisLength
  axisToward /= axisLength
  // The camera's meridian runs toward it from the axis; looking straight down the axis the ray tracer takes it
  // opposite the way the axis points on the screen
  const horizonAxis = axisRight !== 0 || axisUp !== 0 ? Math.atan2(-axisRight, axisUp) : ownAxis
  const cameraLongitude = meridianLongitude(pose, axisRight, axisUp, axisToward, horizonAxis)
  const record = p.made.camera
  record.yaw = yaw
  record.pitch = pitch
  record.roll = roll
  record.lookYaw = lookYaw
  record.lookPitch = lookPitch
  record.moveRight = moveRight
  record.moveUp = moveUp
  record.moveIn = moveIn
  record.pivot = pivot
  record.sheetSeen = sheetSeen
  record.sceneRight = sceneRight
  record.sceneUp = sceneUp
  record.sceneToward = sceneToward
  record.spinRight = spinRight
  record.spinUp = spinUp
  record.spinToward = spinToward
  record.across = across
  record.spin = spin
  record.spinTilt = spinTilt
  record.spinAxis = spinAxis
  record.secondRight = secondRight
  record.secondUp = secondUp
  record.secondToward = secondToward
  record.seenRight = seenRight
  record.seenUp = seenUp
  record.seenToward = seenToward
  record.companionSpin = companionSpin
  record.companionSpinTilt = companionSpinTilt
  record.companionSpinAxis = companionSpinAxis
  record.axisRight = axisRight
  record.axisUp = axisUp
  record.axisToward = axisToward
  record.horizonAxis = horizonAxis
  record.cameraLongitude = cameraLongitude
  return record as Made<Camera, 'camera'>
}

// The step's numbers: its copies, and what the holes pull with, take and turn
function layPulls (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>
): Made<Pulls, 'pulls'> {
  const { hole, settings, world, frame } = p
  const { frameScale, viewportWidth, viewportHeight, animationTime, state } = clocks
  const { speed, centerX, centerY, horizon, planetAt, starAt, massShare, companionRadius } = flown
  const {
    sceneRight, sceneUp, sceneToward, spinToward, across, spin, secondRight, secondUp, secondToward, companionSpin
  } = camera
  // The settings the step takes unchanged, by their own keys (STEP_COPIES in particle_simulation.ts); the rest of
  // its numbers are worked out below
  copyStepSettings(settings, state)
  // and those the frame, its title and its composite take unchanged (FRAME_COPIES, TITLE_COPIES and
  // COMPOSITE_COPIES in particle_renderer.ts), whose numbers worked out from several follow below
  copyFrameSettings(frame, state)
  settings.frameScale = frameScale
  settings.time = animationTime
  settings.speed = speed
  settings.width = viewportWidth
  settings.height = viewportHeight
  settings.focal = Math.max(centerX, centerY)
  // Field at Hole moves the point the field is born around from the screen centre toward the black hole (a
  // pair's centre), wherever that stands
  settings.vanishX = centerX + (hole.x - centerX) * state.fieldAtHole
  settings.vanishY = centerY + (hole.y - centerY) * state.fieldAtHole
  frame.vanishX = settings.vanishX
  frame.vanishY = settings.vanishY
  settings.companionRadius = companionRadius
  // What a hole takes: its surface of no return (noReturn in units.ts), here in shadow radii: Event Horizon of
  // its horizon's radius, which its spin draws in, never nearer than the sphere its light is lost at while there
  // is one (leastCapture), so what stands in front of the hole is seen against the shadow down to there, fading
  // out; or a planet's
  // surface or a neutron star's, the sphere of its own radius, where that lies farther out. In a growing space a
  // lone hole that does not spin has its own horizon, farther out (growthOf, its H r_s / c, by the mass the step
  // pulls with, stepMass), whose well its clocks, light and carry take in the step (holeWell); a lone spinning hole
  // Kerr and de Sitter's, whose well its clocks and light take (spunGrowth in units.ts, grownLapse in step_kerr.ts:
  // E38); each hole of a pair its own, Kottler's or Kerr and de Sitter's by its own growth, H r_s / c of its own mass,
  // and within the pair's static frame its metric's lapse takes the growth's term (pairGrown of step_pair_boost.ts, E38)
  const crossing = world.light > 0 ? world.rs / world.light : 0
  const alone = companionRadius === 0
  const lone = spin === 0 && alone
  // In a growing space round a lone still hole the scene's camera moves with the growth (F41 of
  // docs/physics_plan.md, McVittie's comoving observer; comovingCamera of lens_trace.ts): Black Hole Size is the
  // shadow that camera sees from the pivot's distance, and the hole's r_s, worked out from it, is "lighter" of the
  // one a static camera there would see that shadow round, the camera as many metres off (H D / c stays). So the
  // step pulls with that mass and takes its growth, the lens sees from that camera, and a 3D camera that moves
  // nearer the hole meets the same hole. A neutron star in the hole's stead takes the same camera: it has the
  // hole's mass, Size the shadow a hole of it would cast, and Star Surface its rim in that hole's shadow radii, so
  // it lies as deep in its well whatever the growth (F41's last part). A planet, whose own mass is Planet Mass of
  // the hole's, keeps the static camera.
  // In a shrinking space the camera moves in with it (F41's remainder, 14.12.2026): within the growth's horizon it sees
  // the shadow smaller than a static camera would, so Size's shadow asks a heavier hole (lighter above 1); past that
  // horizon, the past region, no light that passed the hole reaches it and it sees the sky alone (skyOnly): no shadow,
  // no lens, the field's images straight (no hole in front of the camera).
  // A simplification, taken on the operator's standing word of 09.12.2026 (CLAUDE.md, "Working here": a decision is
  // taken as recommended), 14.12.2026, F41's remainder. What it leaves out: past that horizon the hole's bend of the
  // light that comes in to the camera from places farther out, and the loss of all light from places nearer the hole
  // than the camera, which moves in and never reaches it; the stepped past and McVittie's light time there (the static
  // straight line's). Where it stops holding: the camera past the growth's horizon of a shrinking space, below
  // Expansion -1.33 round the default hole (not measured: no tests, 13.12.2026). What nature's law would cost: the
  // comoving camera's rays from the past's infinity traced for each image of the field and the lines, with their
  // light time by McVittie's clock, the lens's sweep of rays that never pass the hole
  const comovingAt = lone && state.expansion !== 0 && horizon > 0 && planetAt <= 0 && crossing > 0
  const pivotU = comovingAt ? cameraAt(horizon / CRITICAL_IMPACT, settings.focal) : 0
  const comoving = comovingAt ? comovingCamera(pivotU, state.expansion * stepMass(massShare) * crossing) : null
  const skyOnly = comoving !== null && pastHorizon(comoving.u, comoving.g)
  const lighter = comoving && comoving.g !== 0 && !skyOnly ? comoving.u / pivotU : 1
  const massCrossing = stepMass(massShare) * lighter * crossing
  const aloneGrowth = alone ? growthOf(state.expansion, massCrossing) : 0
  const mainGrowth = lone ? aloneGrowth : 0
  // Past GROWN_MOST the hole keeps its last well, and the space it stands in grows at the H that well is held at,
  // GROWN_MOST c / r_s (E59): Kottler's metric, McVittie's at a steady H, has one H, and the hole's comoving frame,
  // which reaches the whole field (E61), is built of the held one, so the carry, the hand-over into the hole's
  // static frame, Hubble's drag, the growth's push and a newborn's carry take it too.
  // In a growing space the camera that moves with the growth keeps the hole's growth under Nariai's (F41: 0.329 at
  // Expansion 128 round a hole of Size 102), so there GROWN_MOST holds only precision, as its comment in units.ts
  // says: its well's room past it, Expansion times Size 119.8 to 120.0 of a static camera's r_s, which the
  // comoving camera's r_s does not reach at the ends of Expansion and Size.
  // In a shrinking space the comoving camera stands within the growth's horizon, u^2 (1 - u) above g^2, so its growth
  // stays under sqrt(4 / 27), 0.3849, and GROWN_MOST holds only precision there too (F41's remainder, 14.12.2026).
  // Where it stands past that horizon (skyOnly) E59's hold stays, nothing else standing there: Size is the shadow's
  // own radius, SHADOW_RADII r_s, and past Expansion times Size -119.8 (Expansion -14.4 at the default Size, -1.17 at Size 102) the field grows
  // at the held H. What it leaves out: the field's growth past the held H, to 14.4 times as fast at -215. Where it
  // stops holding: Expansion times Size below -119.8. Nature's law: past Nariai's no hole stands still in the
  // growth, and the step would need Kantowski and Sachs's space, a law of its own (GROWN_MOST says so). Taken by
  // E59 on the operator's standing word (CLAUDE.md, "Working here": a decision is taken as recommended),
  // 13.12.2026; lifted for a growing space by F41 on the same word, 13.12.2026
  const spaceRate = aloneGrowth > 0 && Math.abs(state.expansion) * massCrossing > GROWN_MOST ?
    Math.sign(state.expansion) * GROWN_MOST / massCrossing : state.expansion
  // The lens's growth and the horizon it sees its sky at (comovingSweep): the hole's own, H r_s / c, while the
  // camera moves with the growth, below 0 while space shrinks; none where it sees the sky alone
  const lensGrowth = comoving && comoving.g !== 0 && !skyOnly ? Math.sign(state.expansion) * mainGrowth : 0
  const lensHorizon = lensGrowth !== 0 ? growthHorizon(lensGrowth) : 0
  settings.lensMass = lighter
  settings.lensGrowth = lensGrowth !== 0 && lensHorizon > 0 ? lensGrowth : 0
  // What it takes, in the r_s Size gives: the sphere of the comoving camera's lighter hole, or a surface, a neutron
  // star's as many of that hole's r_s out as Star Surface puts it (a planet keeps lighter 1)
  const mainOwnGrowth = alone ? aloneGrowth : growthOf(state.expansion, massCrossing)
  const secondGrowth = alone || horizon <= 0 ? 0 : growthOf(state.expansion, crossing * companionRadius / horizon)
  const mainTaken = lighter * noReturn(state.horizonScale, spin, Math.max(planetAt, starAt) * SHADOW_RADII, mainOwnGrowth)
  const secondTaken = noReturn(state.horizonScale, companionSpin, 0, secondGrowth)
  settings.holeLift = turnaroundLift(mainGrowth)
  settings.holeTurn = settings.holeLift > 0 ? PHOTON_SPHERE + settings.holeLift : 0
  settings.holeStretch = settings.holeLift > 0 ? settings.holeTurn / settings.holeLift : 1
  // McVittie's comoving frame's numbers round it (E61, particle_simulation.ts says which)
  settings.holeWay = settings.holeLift > 0 ? Math.sign(state.expansion) : 0
  settings.holeFlow = settings.holeLift > 0 ? settings.holeWay / Math.sqrt(2 * settings.holeTurn) : 0
  settings.holeRoot = Math.sqrt(settings.holeLift)
  settings.holeTop = 2 * Math.sqrt(settings.holeLift * settings.holeTurn)
  // A lone spinning hole's well, Kerr and de Sitter's (E38): the growth's push, the turnaround radius on its axis and
  // the axis's Delta_r / (r^2 + a^2) there (spunGrowth in units.ts; Kerr's, none, where no place on the axis is at rest)
  const spun = spin > 0 && aloneGrowth > 0 ? spunGrowth(spin, aloneGrowth) : null
  settings.spinReach = spun ? spun[2] : 0
  settings.spinTop = spun && spun[2] > 0 ? spun[3] : 1
  settings.spinGrowth = settings.spinReach > 0 ? aloneGrowth * aloneGrowth : 0
  // and the sphere its grown horizon takes at, where the terms of its static frame hold r (grownPlace, E38)
  settings.spinCapture = settings.spinReach > 0 && spun ? spun[5] : 0
  // A pair's static frame in a growing space (E38, step_space_carry.ts): the turnaround radius of its whole mass about its
  // centre, in that mass's r_s, the shadows' sum being the measure of the masses' (bodyShadow), and each hole's own well
  const pairGrowth = alone || horizon <= 0 ? 0 : growthOf(state.expansion, massCrossing + crossing * companionRadius / horizon)
  settings.pairTurn = pairGrowth > 0 ? turnaroundRadius(pairGrowth) : 0
  settings.pairMainLift = pairGrowth > 0 ? turnaroundLift(mainOwnGrowth) : 0
  settings.pairSecondLift = pairGrowth > 0 ? turnaroundLift(secondGrowth) : 0
  // and a spinning hole's Kerr and de Sitter's push, the sphere its grown horizon takes at and the top of its well on the
  // axis, by its own growth, which its pieces take within that frame (grownFor in step_kerr_grown.ts); spunGrowth keeps
  // one answer, so each is read out before the next
  const mainSpun = pairGrowth > 0 && spin > 0 ? spunGrowth(spin, mainOwnGrowth) : null
  settings.pairMainPush = mainSpun && mainSpun[2] > 0 ? mainOwnGrowth * mainOwnGrowth : 0
  settings.pairMainCapture = mainSpun && settings.pairMainPush > 0 ? mainSpun[5] : 0
  settings.pairMainTop = mainSpun && settings.pairMainPush > 0 ? mainSpun[3] : 1
  const secondSpun = pairGrowth > 0 && companionSpin > 0 ? spunGrowth(companionSpin, secondGrowth) : null
  settings.pairSecondPush = secondSpun && secondSpun[2] > 0 ? secondGrowth * secondGrowth : 0
  settings.pairSecondCapture = secondSpun && settings.pairSecondPush > 0 ? secondSpun[5] : 0
  settings.pairSecondTop = secondSpun && settings.pairSecondPush > 0 ? secondSpun[3] : 1
  // The orbiting stars' push, (H r_s / c)^2 in their unit of the main hole's Schwarzschild radius
  const starPush = mainGrowth > 0 ? (mainGrowth / (stepMass(massShare) * lighter)) ** 2 : 0
  settings.companionCapture = companionRadius * secondTaken / SHADOW_RADII
  settings.holeRadius = horizon
  settings.captureRadius = horizon * mainTaken / SHADOW_RADII
  // Matter moves round the spin the shadow is drawn for by Kerr's law: the same vector, held to the fastest
  // spin there is, about the axis as it stands in the scene; Frame Drag multiplies its turn of space
  const spinShare = spin > 0 ? spin / Math.sqrt(across * across + spinToward * spinToward) : 0
  settings.spinRight = sceneRight * spinShare
  settings.spinUp = sceneUp * spinShare
  settings.spinToward = sceneToward * spinShare
  // The second hole moves matter round its own spin by the same law
  const secondLength = Math.hypot(secondRight, secondUp, secondToward)
  const secondShare = companionSpin > 0 ? companionSpin / secondLength : 0
  settings.companionSpinRight = secondRight * secondShare
  settings.companionSpinUp = secondUp * secondShare
  settings.companionSpinToward = secondToward * secondShare
  const record = p.made.pulls
  record.lighter = lighter
  record.aloneGrowth = aloneGrowth
  record.spaceRate = spaceRate
  record.lensGrowth = lensGrowth
  record.lensHorizon = lensHorizon
  record.skyOnly = skyOnly
  record.mainTaken = mainTaken
  record.secondTaken = secondTaken
  record.starPush = starPush
  record.spinShare = spinShare
  record.secondLength = secondLength
  record.secondShare = secondShare
  return record as Made<Pulls, 'pulls'>
}

// The step's numbers: the ring's feed, gravity, the swirl, the jets, the last orbits, the equator, the blast's
// sphere and sweep
function laySwirl (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>,
  pulls: Made<Pulls, 'pulls'>
): Made<Swirls, 'swirls'> {
  const { jetHeld, own, jetPair, hole, blast, ringEnergy, spawn, settings, world, equator, frame } = p
  const { frameScale, explosionReach, state } = clocks
  const { horizon, massShare } = flown
  const { pivot, sceneRight, sceneUp, sceneToward, spin, secondRight, secondUp, secondToward, companionSpin } = camera
  const { lighter, spaceRate, secondLength } = pulls
  // With the feed off the simulation stops collecting light, and old light does not return later
  const ringFed = state.ringEnabled && state.ringFeedEnabled
  if (own.ringWasFed && !ringFed) {
    clearRingEnergy(ringEnergy)
    frame.ringClear = true
  }
  own.ringWasFed = ringFed
  settings.ringEnergy = ringFed ? ringEnergy : null
  settings.companionFed = ringFed && state.companionRingFeed > 0 ? 1 : 0
  frame.ringFed = ringFed
  settings.gravityReach = horizon * state.gravityReach
  // The field's gravity is nature's for a hole this size, the stars' and the pair's: G M = c^2 r_s / 2 with c
  // the world's speed of light, so the pull at the shadow's edge is c^2 / (2 SHADOW_RADII R), and Gravity is
  // its multiple alone. The step is handed both, Gravity and the light in CSS pixels per 60 Hz frame, and works
  // the pull out from them (edgePull in step_laws.ts); its clocks keep the world's light at any Gravity. A
  // larger hole pulls less at its edge, as a heavier one does. With no hole nothing pulls
  const gravity = state.gravityStrength
  settings.gravityStrength = horizon > 0 ? gravity : 0
  settings.light = world.light / REFERENCE_FPS
  // What stands at the main hole pulls and slows clocks by its own mass (a planet's), the comoving camera's
  // lighter hole in a growing space (F41)
  settings.holeMass = stepMass(massShare) * lighter
  // In space the orbital force turns about the line of flight, toward the camera, and the more the hole
  // spins the more about the spin's axis as it stands in the scene, by Swirl Follows Spin, along the
  // spin raised to Follow Curve
  const spinLength = Math.hypot(sceneRight, sceneUp, sceneToward)
  // Expansion: the share of every distance space grows by a second, here per 60 Hz frame, round a lone still hole
  // past GROWN_MOST the H its well is held at (spaceRate)
  settings.expansion = spaceRate / REFERENCE_FPS
  const swirlShare = spinLength > 0 ? state.orbitalSpinFollow * Math.pow(Math.min(spinLength, 1), state.orbitalSpinFollowCurve) : 0
  const toSpin = spinLength > 0 ? swirlShare / spinLength : 0
  const swirlX = sceneRight * toSpin
  const swirlY = -sceneUp * toSpin
  const swirlZ = -(1 - swirlShare) - sceneToward * toSpin
  const swirlLength = Math.hypot(swirlX, swirlY, swirlZ)
  const swirlHeld = swirlLength > 1e-6
  settings.swirlX = swirlHeld ? swirlX / swirlLength : 0
  settings.swirlY = swirlHeld ? swirlY / swirlLength : 0
  settings.swirlZ = swirlHeld ? swirlZ / swirlLength : -1
  // The jets' field round the hole (jetHolds in step_jet.ts) stands about the swirl's axis, the disc's own,
  // the way the disc turns, and is read from the table of the kind Magnetic Field names at the spin along
  // that axis, against the disc's turn below 0. Its time runs as the hole's own clock: light crosses r_g
  // in light / r_g of a 60 Hz frame, light the world's (lightIn in step_laws.ts). No pull, no field
  const jetSpin = Math.min(spinLength, SPIN_MAX)
  const spinAlongSwirl = spinLength > 0 ? (sceneRight * settings.swirlX - sceneUp * settings.swirlY - sceneToward * settings.swirlZ) / spinLength : 0
  const jet = settings.jet
  const jetKind = Math.round(state.magnet)
  const jetLight = settings.light
  const gravitational = 0.5 * horizon * settings.holeMass / SHADOW_RADII
  if (jetLight > 0 && gravitational > 0) own.fieldTime += frameScale * jetLight / gravitational
  // A spin the kind's tables do not cover (jetSpinPair: one whose table is missing) holds nothing
  const jetField = jetKind > 0 && jetKind < JET_KINDS.length ? jetHeld[jetKind] : null
  if (jetField) jetSpinPair(jetField, jetSpin * spinAlongSwirl * (state.orbitalStrength < 0 ? -1 : 1), jetPair)
  jet.on = gravity > 0 && horizon > 0 && jetField !== null && jetPair.covered ? 1 : 0
  settings.jetField = jet.on > 0 ? jetField : null
  if (jetField && jet.on > 0) {
    const slice = jetSlice(jetField, own.fieldTime)
    jet.low = jetLayer(jetField, jetPair.low, slice)
    jet.high = jetLayer(jetField, jetPair.high, slice)
    jet.mix = jetPair.mix
    jet.inner = jetField.inner
    jet.outer = jetField.outer
    jet.most = 1 + 1 / state.jetLoading
    jet.shape = state.jetShape
  }
  // The last stable orbit of a disc round each hole (lastOrbit in kerr_orbit.ts), the inner edge of its heat:
  // of an orbit about the swirl's axis going the way Orbital Force turns, whose tilt from the spin's axis is
  // the spin's share along the swirl, as a cosine
  const orbitSense = state.orbitalStrength < 0 ? -1 : 1
  settings.lastOrbit = lastOrbit(spin, spinAlongSwirl * orbitSense)
  const secondAlongSwirl = secondLength > 0 ? (secondRight * settings.swirlX - secondUp * settings.swirlY - secondToward * settings.swirlZ) / secondLength : 0
  settings.companionLastOrbit = lastOrbit(companionSpin, secondAlongSwirl * orbitSense)
  // Matter on the sheet moves in the equator of each spin's part along the sheet's normal, the swirl's axis
  // (stepSheet in step_sheet.ts), so its last stable orbit is that spin's in its equator, going with it where
  // the part along the swirl turns the way Orbital Force does
  settings.sheetLastOrbit = lastOrbit(spin * spinAlongSwirl * orbitSense, 1)
  settings.companionSheetLastOrbit = lastOrbit(companionSpin * secondAlongSwirl * orbitSense, 1)
  // The hottest ring's flux of each, which a disc's heat is measured from (discHeatPeak in disc_heat.ts)
  settings.heatPeak = discHeatPeak(settings.lastOrbit)
  settings.companionHeatPeak = discHeatPeak(settings.companionLastOrbit)
  settings.sheetHeatPeak = discHeatPeak(settings.sheetLastOrbit)
  settings.companionSheetHeatPeak = discHeatPeak(settings.companionSheetLastOrbit)
  // The equator faces the way the swirl turns about: down the line of flight while the hole stands still,
  // the spin's axis as far as the swirl follows it. Its two directions are the scene's x and y carried
  // there by the shortest turn, so a plane that does not tilt keeps its places
  const faceX = -settings.swirlX
  const faceY = -settings.swirlY
  const faceZ = -settings.swirlZ
  if (faceZ > -0.999999) {
    const fold = 1 / (1 + faceZ)
    equator[0] = 1 - faceX * faceX * fold
    equator[1] = -faceX * faceY * fold
    equator[2] = -faceX
    equator[3] = -faceX * faceY * fold
    equator[4] = 1 - faceY * faceY * fold
    equator[5] = -faceY
  } else {
    // Facing straight back up the flight there is no shortest turn: it turns over about the scene's x
    equator[0] = 1
    equator[1] = 0
    equator[2] = 0
    equator[3] = 0
    equator[4] = -1
    equator[5] = 0
  }
  equator[6] = faceX
  equator[7] = faceY
  equator[8] = faceZ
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
  settings.opacityScale = 1
  const record = p.made.swirls
  record.ringFed = ringFed
  record.gravity = gravity
  record.spinLength = spinLength
  return record as Made<Swirls, 'swirls'>
}

// Where the holes stand and are seen, the lens's cameras, and how fast the holes move
function seeHoles (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>,
  pulls: Made<Pulls, 'pulls'>
): Made<Sights, 'sights'> {
  const {
    own, hole, shadowShape, einsteinRatioAt, companionShape, companionRatioAt, settings, view, pose, holeMotion,
    seen, frame
  } = p
  const { frameScale, state } = clocks
  const { mainSceneX, mainSceneY, mainSceneZ, companionSceneX, companionSceneY, companionSceneZ } = twoHoles
  const { sinceMerger } = ringings
  const { horizon, massShare, pairUnit, kickedX, kickedY, kickedZ, companionRadius } = flown
  const {
    yaw, pitch, roll, lookYaw, lookPitch, moveRight, moveUp, moveIn, pivot, spin, spinTilt, companionSpin,
    companionSpinTilt
  } = camera
  const { lighter, lensGrowth, skyOnly } = pulls
  const composite = frame.composite
  // What the composite pass sees through the camera's turn (the sky, the waves, the ringing oval) and
  // where a swallowed star's light lands: the pose's own turn, none with 3D off
  const seenTurn = composite.turn
  for (let slot = 0; slot < 9; slot++) seenTurn[slot] = pose[slot]
  // The particles' tint is measured from the line of flight: the scene's depth seen through that turn
  frame.flightX = seenTurn[2]
  frame.flightY = seenTurn[5]
  frame.flightZ = seenTurn[8]
  frame.flightFocal = settings.focal
  composite.pairLensMain = 0
  composite.pairLensCompanion = 0
  composite.pairNearer = 0
  // Where each black hole, and the centre they turn about, stand: on the screen, how much larger than at
  // the pivot's distance each looks (0 hides one behind the camera), and how far in front of the camera,
  // in units of the scene
  let holeX: number
  let holeY: number
  let holeScale: number
  let companionScale: number
  let centreX: number
  let centreY: number
  let centreScale: number
  let holeAway: number
  let companionAway: number
  {
    // The camera never circles a point nearer than a share of Field Depth (pivot, above), so a black hole
    // at depth 0 still has room around it
    const focal = settings.focal
    const worldPerPixel = pivot / focal
    // The pair's centre is a place of the scene: where the camera at rest shows the black hole, as far
    // away as the pivot. A camera that turns sees it move across the screen as it sees everything else.
    // The two turn around it in the plane of their orbit, which the camera sees at an angle
    const pairX = (hole.x - settings.vanishX + kickedX) * worldPerPixel
    const pairY = (hole.y - settings.vanishY + kickedY) * worldPerPixel
    const pairZ = pivot + kickedZ * worldPerPixel
    const unit = pairUnit * worldPerPixel
    settings.holeWorldX = pairX + mainSceneX * unit
    settings.holeWorldY = pairY + mainSceneY * unit
    settings.holeWorldZ = pairZ + mainSceneZ * unit
    settings.companionWorldX = pairX + companionSceneX * unit
    settings.companionWorldY = pairY + companionSceneY * unit
    settings.companionWorldZ = pairZ + companionSceneZ * unit
    look(p, settings.companionWorldX, settings.companionWorldY, settings.companionWorldZ, pivot, focal)
    settings.companionX = seen.x
    settings.companionY = seen.y
    companionAway = seen.depth
    companionScale = companionAway > NEAR_DEPTH ? pivot / companionAway : 0
    look(p, settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, pivot, focal)
    holeX = seen.x
    holeY = seen.y
    // A hole the camera has flown past is not drawn
    holeAway = seen.depth
    const holeBehind = holeAway <= NEAR_DEPTH
    holeScale = holeBehind ? 0 : pivot / holeAway
    look(p, pairX, pairY, pairZ, pivot, focal)
    centreX = seen.x
    centreY = seen.y
    centreScale = seen.depth > NEAR_DEPTH ? pivot / seen.depth : 0
    settings.holeX = holeX
    settings.holeY = holeY
    settings.holeDepth = pivot
    settings.cameraYaw = yaw
    settings.cameraPitch = pitch
    settings.cameraRoll = roll
    settings.cameraLookYaw = lookYaw
    settings.cameraLookPitch = lookPitch
    settings.cameraMoveRight = moveRight
    settings.cameraMoveUp = moveUp
    settings.cameraMoveIn = moveIn
    // Strokes start where the particles were seen in the frame before, unless the camera jumped: turned
    // by more than Cut at Turn, or moved by more than Cut at Move would show at the pivot
    let turned = yaw - view.yaw
    turned -= FULL_TURN * Math.round(turned / FULL_TURN)
    const cutTurn = state.cameraCutTurn
    const moved = Math.hypot(moveRight - view.moveRight, moveUp - view.moveUp, moveIn - view.moveIn) / worldPerPixel
    const cut = !view.stepped || Math.abs(turned) > cutTurn || Math.abs(pitch - view.pitch) > cutTurn ||
      Math.abs(roll - view.roll) > cutTurn || Math.abs(lookYaw - view.lookYaw) > cutTurn ||
      Math.abs(lookPitch - view.lookPitch) > cutTurn || moved > state.cameraCutShift
    settings.cameraYawFrom = cut ? yaw : view.yaw
    settings.cameraPitchFrom = cut ? pitch : view.pitch
    settings.cameraRollFrom = cut ? roll : view.roll
    settings.cameraLookYawFrom = cut ? lookYaw : view.lookYaw
    settings.cameraLookPitchFrom = cut ? lookPitch : view.lookPitch
    settings.cameraMoveRightFrom = cut ? moveRight : view.moveRight
    settings.cameraMoveUpFrom = cut ? moveUp : view.moveUp
    settings.cameraMoveInFrom = cut ? moveIn : view.moveIn
    // The orbiting stars circle the main hole: the renderer turns what they draw with the camera's
    // columns (where it sends the scene's x, then y, then z) and sets them and the flows at the hole's
    // distance (below 0: the hole is behind the camera and they are not drawn)
    const orbitTurn = frame.orbitTurn
    orbitTurn[0] = pose[0]
    orbitTurn[1] = pose[3]
    orbitTurn[2] = pose[6]
    orbitTurn[3] = pose[1]
    orbitTurn[4] = pose[4]
    orbitTurn[5] = pose[7]
    orbitTurn[6] = pose[2]
    orbitTurn[7] = pose[5]
    orbitTurn[8] = pose[8]
    frame.orbitFocal = focal
    frame.orbitDepth = holeBehind ? -1 : focal / holeScale
  }
  // Where the camera stands, which the lens, the shadow's outline and the horizon's grid see the hole from:
  // the scene's own (D2 of docs/physics_plan.md, 09.12.2026). The frame draws the field's r_s
  // horizon / CRITICAL_IMPACT pixels long at the pivot's depth and holeScale of that where the hole stands,
  // so the hole is that many focal lengths of r_s away along the camera's axis, and farther by the slant of
  // its direction off the axis. A hole still growing, or grown by a merger, is a lighter or heavier one seen
  // from the same place, and a 3D camera that moves nearer sees it from nearer
  // (none past the growth's horizon of a shrinking space, where the comoving camera sees the sky alone: skyOnly)
  const holeSeen = horizon > 0 && holeScale > 0 && !skyOnly
  const slantX = (holeX - settings.vanishX) / settings.focal
  const slantY = (holeY - settings.vanishY) / settings.focal
  own.lensCamera = 0
  const cameraU = holeSeen ? cameraAt(horizon * holeScale / CRITICAL_IMPACT / Math.sqrt(1 + slantX * slantX + slantY * slantY), settings.focal) : FAR_CAMERA
  // The Einstein ring a camera there sees, in the shadow's radii, and the shadow itself: where a static camera
  // there sees the photon sphere's rays, F tan(asin(CRITICAL_IMPACT u sqrt(1 - u))) on the plane square to the
  // hole's direction, smaller than the projection of CRITICAL_IMPACT r_s by 1.4% at the default hole
  // In a growing space round a lone still hole the camera moves with the growth (F41): it stands as many metres off
  // from the lighter hole whose r_s it works out from Size's shadow (lighter, above), so as many more of its r_s,
  // and sees the shadow and the ring its rays draw (comovingShadow, comovingRing), the shadow Size draws from the
  // pivot's distance
  const seenU = cameraU * lighter
  const einsteinRatio = holeSeen ? einsteinRatioAt(seenU, lensGrowth) : 0
  if (holeSeen) own.lensCamera = 1 / seenU
  const shadowSeenPx = holeSeen ? settings.focal * (lensGrowth !== 0 ? Math.min(comovingShadow(seenU, lensGrowth), FAR_SHADOW) : shadowSeen(cameraU)) : 0
  // A planet lighter than the hole bends light as its own mass does: the camera stands as many times farther
  // from it in its own Schwarzschild radii, and its Einstein ring is the one those rays draw, narrower by
  // the root of the share from far away, as a point mass's is. With no mass there is no lens
  const lensU = massCamera(seenU, massShare)
  const bodyRatio = massEinstein(einsteinRatio, massShare, cameraU)
  updateShadowShape(shadowShape, spin, spinTilt, cameraU)
  // The second hole is seen from where it stands, as the main one is: the frame draws its r_s
  // companionRadius / CRITICAL_IMPACT pixels long at the pivot's depth and companionScale of that where it
  // stands, a hole of its own mass at its own distance, the slant of its direction off the camera's axis
  // making it farther than its depth (B1, 10.12.2026). Its outline and its Einstein ring are the rays' from
  // there, as the main hole's are. A ring is no point mass's near a hole: from 28.9 r_s a hole a quarter as
  // heavy beside the default one has a ring 0.468 of the first, not the far field's 0.5. Its shadow is where a
  // static camera there sees it and its ring the ray's, F tan(angle), each on the plane square to its
  // direction, where the composite measures them (seenFromCompanion), so one off the camera's axis is drawn
  // as a perspective camera draws a sphere there (D6, 10.12.2026)
  const companionHere = companionRadius > 0 && companionScale > 0
  const companionSlantX = (settings.companionX - settings.vanishX) / settings.focal
  const companionSlantY = (settings.companionY - settings.vanishY) / settings.focal
  const companionSlant = Math.sqrt(1 + companionSlantX * companionSlantX + companionSlantY * companionSlantY)
  const companionU = companionHere ? cameraAt(companionRadius * companionScale / CRITICAL_IMPACT / companionSlant, settings.focal) : FAR_CAMERA
  const companionShadowPx = companionHere ? settings.focal * shadowSeen(companionU) : 0
  const companionRingPx = companionHere ? companionShadowPx * companionRatioAt(companionU) : 0
  own.lensSecondCamera = companionHere ? 1 / companionU : 0
  updateShadowShape(companionShape, companionSpin, companionSpinTilt, companionU)
  // The pull near the horizon, matter born in orbit and the light of a particle's own motion
  // (field_step.ts). Matter in orbit is made anew past its band three times over, past the flight's reach
  // and past a second hole's orbit round the main one, all in the main hole's radii
  settings.orbitSense = state.orbitalStrength < 0 ? -1 : 1
  // The field has matter in orbit from the first frame a share of it is born there
  if (state.fieldOrbit > 0) settings.gasMatter = 1
  settings.burst = 0
  // How fast each hole moves, per 60 Hz frame, from where it stood at the last step: the mean over the step,
  // which carries what moves with the hole (a newborn, the pair's turn of the field) the hole's own way at
  // any frame rate, a knob's glide (a film's key) with it. A step that moves a hole at or past light is no
  // motion (E57): no hole of a pair moves so on its own clock (E42, E50), so a hole that did was put there, by a
  // knob's jump (Orbit Phase, Distance, either Size, the hole's place), or by the merger, where each place becomes
  // their centre's. So is a step where a hole appears, goes or two become one, and a restart (E53). Such a step is
  // a cut: both holes move at no speed in it, so the field meets one change, a still pair's, and the step after it
  // makes each body's momentum of the still field (s_pairStood); their speeds run from where it left them. Read
  // as motion, a jump of Orbit Phase by 0.1 rad threw bodies within a horizon's tenth at 1.4e4 c by their own
  // clock, of Distance by 0.5 at 3.8e6 c, and of Black Hole Size from 8 to 9 at 3.0e4 c, on the step's model
  {
    const worldPerPixel = pivot / settings.focal
    const nowX = settings.holeWorldX
    const nowY = settings.holeWorldY
    const nowZ = settings.holeWorldZ
    const secondX = settings.companionWorldX
    const secondY = settings.companionWorldY
    const secondZ = settings.companionWorldZ
    const paired = companionRadius > 0
    const holes = (settings.holeRadius > 0 ? 1 : 0) + (paired && sinceMerger < 0 ? 1 : 0)
    const lightMoves = settings.light * worldPerPixel * frameScale
    const mainMoved = Math.hypot(nowX - holeMotion.x, nowY - holeMotion.y, nowZ - holeMotion.z)
    const secondMoved = paired ? Math.hypot(secondX - holeMotion.companionX, secondY - holeMotion.companionY, secondZ - holeMotion.companionZ) : 0
    const moving = holeMotion.stepped && frameScale > 0 && holes === holeMotion.holes && mainMoved < lightMoves && secondMoved < lightMoves
    const perFrame = 1 / Math.max(frameScale, 1e-6)
    settings.holeVelX = moving ? (nowX - holeMotion.x) * perFrame : 0
    settings.holeVelY = moving ? (nowY - holeMotion.y) * perFrame : 0
    settings.holeVelZ = moving ? (nowZ - holeMotion.z) * perFrame : 0
    settings.companionVelX = moving && paired ? (secondX - holeMotion.companionX) * perFrame : 0
    settings.companionVelY = moving && paired ? (secondY - holeMotion.companionY) * perFrame : 0
    settings.companionVelZ = moving && paired ? (secondZ - holeMotion.companionZ) * perFrame : 0
    if (frameScale > 0) {
      holeMotion.stepped = true
      holeMotion.holes = holes
      holeMotion.x = nowX
      holeMotion.y = nowY
      holeMotion.z = nowZ
      holeMotion.companionX = secondX
      holeMotion.companionY = secondY
      holeMotion.companionZ = secondZ
    }
  }
  const record = p.made.sights
  record.composite = composite
  record.seenTurn = seenTurn
  record.holeX = holeX
  record.holeY = holeY
  record.holeScale = holeScale
  record.companionScale = companionScale
  record.centreX = centreX
  record.centreY = centreY
  record.centreScale = centreScale
  record.holeAway = holeAway
  record.companionAway = companionAway
  record.holeSeen = holeSeen
  record.slantX = slantX
  record.slantY = slantY
  record.cameraU = cameraU
  record.seenU = seenU
  record.einsteinRatio = einsteinRatio
  record.shadowSeenPx = shadowSeenPx
  record.lensU = lensU
  record.bodyRatio = bodyRatio
  record.companionHere = companionHere
  record.companionSlant = companionSlant
  record.companionU = companionU
  record.companionShadowPx = companionShadowPx
  record.companionRingPx = companionRingPx
  return record as Made<Sights, 'sights'>
}

// The camera's climb, what stands in front of the holes, and the struck hole's ringing and the horizon's shape
function layFronts (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>,
  sights: Made<Sights, 'sights'>
): Made<Fronts, 'fronts'> {
  const {
    own, ringTiming, struck, ringNow, merged, pairOval, holeShape, struckShape, ringRead, pair, settings, pose,
    pairPlane, climbPair, climbPlace, climbMetric, lonePlane
  } = p
  const { state } = clocks
  const { ownTilt, ownAxis } = twoHoles
  const { sinceRing, sinceMerger, mergerUnit, ringing, mergerMost } = ringings
  const { horizon, massShare, companionRadius } = flown
  const { pivot, sceneRight, sceneUp, sceneToward, spin, spinAxis } = camera
  const {
    composite, seenTurn, holeScale, companionScale, holeAway, companionAway, einsteinRatio, bodyRatio,
    companionShadowPx, companionRingPx, holeSeen
  } = sights
  // The camera's own climb: it stands at rest in the holes' wells, where its clock runs slower than a far one's,
  // so all it sees comes in bluer by the root of -g_00 there, 1.018 times 28.9 r_s from the default hole at
  // Redshift 1 (restWell, climbSeen), to the power of Redshift as a particle's climb is; the step, the lines and
  // the composite take it. It stands at c - A^T b in the scene (cameraPose), by its true distance from each hole,
  // the step's r_s of each, and round a spin by its angle from the axis as the step has it. Round two holes it is
  // the pair's metric's (F34 of docs/physics_plan.md, 13.12.2026, where F29's product of the two wells stood):
  // -g_00 where the camera stands (pairMetric of pair_metric.ts), the product of the holes' own with the terms the
  // two share, Einstein, Infeld and Hoffmann's interaction and the gauge's, and where the holes move or spin the
  // terms of their motion and Kerr's, at their speeds this frame (above) and the accelerations of their circle
  // about their centre of mass, as the step's pairAt carries them. The camera stands at rest in the coordinates,
  // so its clock runs sqrt(-g_00) of theirs, exactly, and a body at rest beside it, whose light the step climbs out
  // of the same metric (pairLapse of step_light.ts), is seen unshifted
  let cameraClimb = 0
  if (settings.holeRadius > 0 && settings.gravityRedshift > 0 && settings.holeWorldX === settings.holeWorldX) {
    const perPixel = pivot / settings.focal / SHADOW_RADII
    const atX = -(pose[0] * pose[9] + pose[3] * pose[10] + pose[6] * pose[11])
    const atY = -(pose[1] * pose[9] + pose[4] * pose[10] + pose[7] * pose[11])
    const atZ = pivot - (pose[2] * pose[9] + pose[5] * pose[10] + pose[8] * pose[11])
    const turns = settings.gravityStrength > 0 && settings.light > 0
    const pairLight = settings.light * pivot / settings.focal
    if (settings.companionRadius > 0 && pairLight > 0) {
      const firstRs = settings.holeRadius * settings.holeMass * perPixel
      const secondRs = settings.companionRadius * perPixel
      const dx = settings.companionWorldX - settings.holeWorldX
      const dy = settings.companionWorldY - settings.holeWorldY
      const dz = settings.companionWorldZ - settings.holeWorldZ
      const vx = settings.companionVelX - settings.holeVelX
      const vy = settings.companionVelY - settings.holeVelY
      const vz = settings.companionVelZ - settings.holeVelZ
      // The circle's rate squared, |d x v|^2 / d^4, and each hole's acceleration toward the centre at its share
      const tx = dy * vz - dz * vy
      const ty = dz * vx - dx * vz
      const tz = dx * vy - dy * vx
      const gapSq = dx * dx + dy * dy + dz * dz
      const rateSq = gapSq > 0 ? (tx * tx + ty * ty + tz * tz) / (gapSq * gapSq) : 0
      const firstShare = firstRs / Math.max(firstRs + secondRs, 1e-12)
      const secondShare = 1 - firstShare
      climbPair[PAIR_PLACES] = settings.holeWorldX
      climbPair[PAIR_PLACES + 1] = settings.holeWorldY
      climbPair[PAIR_PLACES + 2] = settings.holeWorldZ
      climbPair[PAIR_PLACES + 3] = settings.companionWorldX
      climbPair[PAIR_PLACES + 4] = settings.companionWorldY
      climbPair[PAIR_PLACES + 5] = settings.companionWorldZ
      climbPair[PAIR_SPEEDS] = settings.holeVelX
      climbPair[PAIR_SPEEDS + 1] = settings.holeVelY
      climbPair[PAIR_SPEEDS + 2] = settings.holeVelZ
      climbPair[PAIR_SPEEDS + 3] = settings.companionVelX
      climbPair[PAIR_SPEEDS + 4] = settings.companionVelY
      climbPair[PAIR_SPEEDS + 5] = settings.companionVelZ
      climbPair[PAIR_FALLS] = secondShare * rateSq * dx
      climbPair[PAIR_FALLS + 1] = secondShare * rateSq * dy
      climbPair[PAIR_FALLS + 2] = secondShare * rateSq * dz
      climbPair[PAIR_FALLS + 3] = -firstShare * rateSq * dx
      climbPair[PAIR_FALLS + 4] = -firstShare * rateSq * dy
      climbPair[PAIR_FALLS + 5] = -firstShare * rateSq * dz
      climbPair[PAIR_SIZES] = firstRs
      climbPair[PAIR_SIZES + 1] = secondRs
      // (no camera stands within a floor: there it would be inside a horizon)
      climbPair[PAIR_FLOORS] = PAIR_FLOOR * firstRs
      climbPair[PAIR_FLOORS + 1] = PAIR_FLOOR * secondRs
      climbPair[PAIR_LIGHT] = pairLight
      climbPair[PAIR_SPIN] = turns ? settings.spinRight : 0
      climbPair[PAIR_SPIN + 1] = turns ? -settings.spinUp : 0
      climbPair[PAIR_SPIN + 2] = turns ? -settings.spinToward : 0
      climbPair[PAIR_SPIN + 3] = turns ? settings.companionSpinRight : 0
      climbPair[PAIR_SPIN + 4] = turns ? -settings.companionSpinUp : 0
      climbPair[PAIR_SPIN + 5] = turns ? -settings.companionSpinToward : 0
      climbPlace[0] = atX
      climbPlace[1] = atY
      climbPlace[2] = atZ
      pairMetric(climbPair, climbPlace, climbMetric)
      cameraClimb = climbSeen(-climbMetric[0], settings.gravityRedshift)
    } else {
      for (let k = 0; k < 2; k++) {
        const rs = (k === 0 ? settings.holeRadius * settings.holeMass : settings.companionRadius) * perPixel
        if (rs <= 0) continue
        const fromX = atX - (k === 0 ? settings.holeWorldX : settings.companionWorldX)
        const fromY = atY - (k === 0 ? settings.holeWorldY : settings.companionWorldY)
        const fromZ = atZ - (k === 0 ? settings.holeWorldZ : settings.companionWorldZ)
        const dist = Math.sqrt(fromX * fromX + fromY * fromY + fromZ * fromZ)
        const axisX = k === 0 ? settings.spinRight : settings.companionSpinRight
        const axisY = -(k === 0 ? settings.spinUp : settings.companionSpinUp)
        const axisZ = -(k === 0 ? settings.spinToward : settings.companionSpinToward)
        const spin = turns ? Math.sqrt(axisX * axisX + axisY * axisY + axisZ * axisZ) : 0
        const up = spin > 0 && dist > 0 ? (fromX * axisX + fromY * axisY + fromZ * axisZ) / (spin * dist) : 0
        // The camera that moves with the growth (F41) keeps no clock at rest: its own runs shellPace of the step's far
        // clock (McVittie's comoving observer, F / sqrt(F + (H D / c)^2 / g_0) within the turnaround radius, the
        // free fall's count past it), which every particle's climb is counted against (wellOf of step_laws.ts), so all
        // it sees comes in 1 / pace bluer, whichever way it comes; its well for climbSeen is pace^2. The light's
        // stretch over its way (E9, stretched of step_light.ts, by McVittie's clock while this camera stands) carries
        // the Doppler of the camera's carry against the static frame, so no term of its direction joins it
        const comovingClimb = k === 0 && settings.lensGrowth !== 0 && settings.holeLift > 0
        const pace = comovingClimb ? shellPace(dist / rs, settings.holeLift) : 0
        const well = comovingClimb ? pace * pace : k === 0 && spin > 0 && settings.spinGrowth > 0 ?
          grownRest(dist / rs, up, spin, settings.spinGrowth, settings.spinReach, settings.spinTop) : restWell(dist / rs, up, spin, k === 0 ? settings.holeLift : 0)
        cameraClimb += climbSeen(well, settings.gravityRedshift)
      }
    }
  }
  settings.cameraClimb = cameraClimb
  // Two holes at different depths: the nearer one's lens bends the light of the farther, by the share
  // of the way from the camera to the farther that lies behind the nearer (a thin lens's share of what
  // it does to the sky) times Lens Through, and the nearer one's shadow covers the farther one's ring,
  // wholly once they are Hide Depth times their two radii apart in depth
  if (companionRadius > 0 && holeAway > NEAR_DEPTH && companionAway > NEAR_DEPTH) {
    const behind = companionAway - holeAway
    const through = state.companionLensDepth
    composite.pairLensCompanion = behind > 0 ? Math.min(behind / companionAway * through, 1) : 0
    composite.pairLensMain = behind < 0 ? Math.min(-behind / holeAway * through, 1) : 0
    const apart = (horizon + companionRadius) * pivot / settings.focal * state.companionHideDepth
    composite.pairNearer = apart > 0 ? Math.min(Math.max(-behind / apart, -1), 1) : 0
  }
  // What stands nearer the camera than the nearer black hole is in front of the holes: its light comes
  // straight to the camera, neither bent by the lens nor covered by a shadow, and the renderer draws it
  // into layers of its own. Something between two holes is behind the nearer alone. A hole not there or
  // behind the camera has no front
  let frontAway = 0
  if (horizon > 0 && holeAway > NEAR_DEPTH) {
    const nearest = companionRadius > 0 && companionAway > NEAR_DEPTH ? Math.min(holeAway, companionAway) : holeAway
    frontAway = nearest * settings.focal / pivot
  }
  settings.frontAway = frontAway
  // Behind that plane the share seen through the lens grows over Front Depth, in radii of the hole, but
  // what is seen within a shadow is the lens's whole
  settings.frontDepth = frontAway > 0 ? state.threeDFrontDepth * horizon : 0
  settings.holeSeen = frontAway > 0 && holeSeen ? horizon * holeScale : 0
  const secondBefore = frontAway > 0 && companionRadius > 0 && companionAway > NEAR_DEPTH
  settings.companionSeen = secondBefore ? companionRadius * companionScale : 0
  settings.holeFront = frontAway > 0 ? holeAway * settings.focal / pivot : 0
  settings.companionFront = secondBefore ? companionAway * settings.focal / pivot : 0
  // What stands between the two is the nearer hole's alone to bend, as far over the picture as its lens
  // moves things: Front Reach of its Einstein rings, or Bare Reach of its shadow's radii while there is no
  // lens, whichever is wider, and it lets go by Front Let Go times that. The step takes the reach in the
  // nearer hole's shadow's radii, so it is counted by that hole's own ring
  const lensOn = state.lensingEnabled && einsteinRatio > 0
  const bareReach = Math.max(state.threeDFrontReachBare, 0.01)
  const nearerRing = secondBefore && companionAway < holeAway && companionShadowPx > 0 ? companionRingPx / companionShadowPx : bodyRatio
  settings.frontReach = lensOn ? Math.max(state.threeDFrontReach * nearerRing, bareReach) : bareReach
  settings.frontLetGo = state.threeDFrontLetGo
  // Front Curve bends the thin lens's share across Front Depth; a spinning hole's outline is what hides
  // the band behind it
  settings.frontPower = state.threeDFrontCurve
  // Ray Image: matter at any distance from a hole is drawn where the hole's rays show it. It is light bent
  // by the hole, so it comes and goes with the lens, and grows in with it (Lens Formed)
  // A planet lighter than the hole moves the image by its share of the mass, which is the weak field's law
  // beside it, where a planet's matter is seen. The share is one number for both holes, so beside a second
  // hole, whose image is its own mass's, it stays whole
  const imageShare = companionRadius > 0 ? 1 : massShare
  settings.rayImage = frontAway > 0 && lensOn ? state.threeDImage * state.lensingFormed * imageShare : 0
  settings.spinShape = frontAway > 0 && spin > 0 ? 1 : 0
  settings.spinTurn = spinAxis
  // The plane the ringing oval lies in: the pair's while there is one. A hole alone has no orbit, and its
  // ringing keeps the plane across the line of flight, the one a blast at the hole is seen in
  const inPlane = pair.companion > 0
  if (!inPlane) tiltPlane(state.loneTilt, state.loneNode, lonePlane)
  const ringPlane = inPlane ? pairPlane : lonePlane
  // A struck hole rings in its five tones about its spin as it now stands (ring_modes.ts): the strike pushes
  // the horizon toward an oval in this plane, long along its first direction, and each tone takes its part.
  // Without spin the oval swings along the plane's first direction and across, as a bell does
  const struckAxis = Math.hypot(sceneRight, sceneUp, sceneToward)
  strikeRing(
    struck, spin,
    struckAxis > 0 ? sceneRight / struckAxis : -Math.sin(ownTilt) * Math.sin(ownAxis),
    struckAxis > 0 ? -sceneUp / struckAxis : -Math.sin(ownTilt) * Math.cos(ownAxis),
    struckAxis > 0 ? -sceneToward / struckAxis : -Math.cos(ownTilt),
    ringPlane[0], ringPlane[1], ringPlane[2], ringPlane[3], ringPlane[4], ringPlane[5],
    2 * Math.PI * ringTiming.frequency, 1 / ringTiming.decay
  )
  ringShape(struck, sinceRing, ringNow)
  // The ring's light flickers with the oval's swing along the strike's own, and with the merger's
  shapeForm(ringNow, ringPlane[0], ringPlane[1], ringPlane[2], ringPlane[3], ringPlane[4], ringPlane[5], ringRead, 0)
  const ringdown = state.ringdownAmplitude * 0.5 * (ringRead[0] - ringRead[2]) + ringing
  const ringPower = state.ringFormed * Math.max(1 + state.ringFlicker * ringdown, 0)
  own.ringdown = ringdown
  // The horizon's shape on the picture as harmonics of its angle (holeShape: the mean, then h_1 to h_5): Wobble
  // Size times the struck hole's shape, its l = 2 and l = 4 parts about its spin (ringOval), the pair's oval as
  // they close, and once they are one the merger's modes, Merger Oval times their share of the radius
  holeShape.fill(0)
  if (mergerMost !== 0) {
    mergerShape(merged, sinceMerger / mergerUnit, seenTurn[0], seenTurn[1], seenTurn[2], seenTurn[3], seenTurn[4], seenTurn[5], mergerMost, holeShape, 0)
  }
  struckShape.fill(0)
  ringOval(struck, sinceRing, seenTurn[0], seenTurn[1], seenTurn[2], seenTurn[3], seenTurn[4], seenTurn[5], state.ringdownAmplitude, struckShape, 0)
  for (let part = 0; part < holeShape.length; part++) holeShape[part] += struckShape[part]
  // xx n.x^2 + xy n.x n.y + yy n.y^2 = (xx + yy) / 2 + Re((xx - yy - i xy) / 2 (n.x + i n.y)^2)
  shapeForm(pairOval, seenTurn[0], seenTurn[1], seenTurn[2], seenTurn[3], seenTurn[4], seenTurn[5], ringRead, 0)
  holeShape[0] += 0.5 * (ringRead[0] + ringRead[2])
  holeShape[3] += 0.5 * (ringRead[0] - ringRead[2])
  holeShape[4] -= 0.5 * ringRead[1]
  const record = p.made.fronts
  record.ringPower = ringPower
  return record as Made<Fronts, 'fronts'>
}

// The sheet laid before the step, the shape the field gathers into, and the newborn's past
function laySheetAndPast (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>,
  sights: Made<Sights, 'sights'>
): Made<LaidSheet, 'laidSheet'> {
  const { hole, held, pair, spawn, settings, sheetPose, equator, pairPlane, turned, frame } = p
  const { viewportWidth, viewportHeight, animationTime, shortSide, dt, state } = clocks
  const { horizon, planetAt, massShare, kickedX, kickedY, kickedZ, companionRadius } = flown
  const { pivot, sheetSeen } = camera
  const { holeScale } = sights
  // The space sheet is a piece of the main hole's equator. It is laid out here, before the particles are
  // stepped, because Particles on Sheet draws them on it. It is seen through a pose of the scene's camera:
  // in 3D the camera's own, as the particles are; with 3D off the camera at rest turned about the hole by
  // Sheet Tilt, so the sheet is seen at a slant under a field seen straight on. Its well's bottom is on the
  // hole
  const grid = frame.grid
  const onSheet = state.gridRide > 0 && horizon > 0
  // A planet lighter than the hole dents the sheet as a hole that many times smaller would, which is the well
  // of its mass, in slowed time and in curved space alike: Well Width times its share, the well's depth at
  // its own throat kept. Held above nothing, where the sheet lies flat
  const wellWidth = massWell(state.gridWellWidth, massShare)
  // The main well's bottom: a star's surface, or a planet's, which has no throat under it, in the throat's radii
  const wellStar = planetAt > 0 ? Math.max(state.neutronSurface, planetAt / wellWidth, 1) : state.neutronSurface
  // The flash's photons ride the sheet too, drawn or not
  // and so do Sheet Marks
  const marked = state.lightPath > 0 || state.lightPathStraight > 0 || state.spinAxisLine > 0 || state.dragRings > 0 || marksFieldShown(state)
  if (state.gridSheet > 0 || onSheet || state.gridFrontPhotons > 0 || state.gridBeams > 0 || marked) {
    const worldPerPixel = pivot / settings.focal
    // Well Shape: the wells drawn from slowed time toward curved space, whose well is cut at the sheet's edge
    grid.shape = state.gridWellShape
    grid.wellWidth = wellWidth
    const wellRim = state.gridSpan * Math.max(viewportWidth, viewportHeight) / Math.max(horizon * holeScale * wellWidth, 0.000001)
    // Wave Turn: the second hole along its orbit laid flat onto the equator
    const orbitShare = companionRadius > 0 ? state.gridWaveOrbit : 0
    let orbitX = 0
    let orbitY = 0
    if (orbitShare > 0) {
      orbitOnSheet(pairPlane, pair.phase, equator[6], equator[7], equator[8], turned)
      orbitX = turned[0] * equator[0] + turned[1] * equator[1] + turned[2] * equator[2]
      orbitY = turned[0] * equator[3] + turned[1] * equator[4] + turned[2] * equator[5]
    }
    tiltedPose(state.gridTilt, pivot, settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, sheetPose)
    // Well Width draws the main well as a hole that many times larger would dent it. Well Depth is a multiple
    // of nature's depth: the well of time TIME_WELL of the hole's own radii deep at the shadow's edge, whatever
    // Well Width is, the well of space that larger hole's Flamm surface (spaceScale). Round a spin the well is
    // Kerr's equator for the spin's part along the sheet's normal, the one matter on the sheet moves by
    // (sheetSpin in step_sheet.ts)
    const sheetSpin = settings.spinRight * equator[6] - settings.spinUp * equator[7] - settings.spinToward * equator[8]
    laySheet(
      grid, sheetSeen, pivot, settings.focal, settings.vanishX, settings.vanishY, worldPerPixel, NEAR_DEPTH, equator,
      settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ, horizon * wellWidth, state.gridDepth * TIME_WELL / wellWidth,
      settings.companionWorldX, settings.companionWorldY, settings.companionWorldZ, companionRadius,
      (hole.x - settings.vanishX + kickedX) * worldPerPixel, (hole.y - settings.vanishY + kickedY) * worldPerPixel,
      pivot + kickedZ * worldPerPixel, pairPlane[6], pairPlane[7], pairPlane[8], orbitX, orbitY, orbitShare, state.gridLift, state.gridWell2Bottom, wellStar, sheetSpin, wellRim
    )
    placeSheet(grid, equator, state.gridCell / 100 * shortSide, viewportWidth, viewportHeight, state.gridSpan, state.gridFade)
    grid.waveLift = state.gridWaveLift
  }
  // Particles on Sheet: that share of the field lives on the sheet (stepSheet in field_step.ts), and the
  // flows within Ride Depth of the equator are laid on it, as it lies now. Seen through the sheet of the
  // frame before, as a stroke of the 3D camera is, every slow particle would be drawn as a long line while
  // the camera moves
  settings.ride = onSheet ? state.gridRide : 0
  settings.rideDepth = state.gridRideDepth * horizon
  grid.rideSoft = state.gridRideSoft
  grid.rideFar = state.gridRideFar
  grid.rideWave = state.gridRideWave
  grid.rideCut = state.gridRideCut
  // A shape the field gathers into (stepShape of step_shape.ts), laid by its own module, the step told the share
  // of the field it holds
  layShape(frame.shape, state, shapeFor(p.shapes, 0, state.shapeA), shapeFor(p.shapes, 1, state.shapeB), viewportWidth, viewportHeight, animationTime, dt)
  settings.shapeHeld = frame.shape.held
  // How long the step carries newborn through their past before they are first stepped or shown, under the
  // numbers gathered above: the renderer does it whenever newborn go up, a frame with no time in it too. Where
  // every newborn falls from rest toward one hole, the main thread carries them through it by the fall itself
  // as they go up (newborn_fall.ts), and under Orbital Force with no flight it places them in the stream's
  // state (newborn_swirl.ts): the card runs none of it. Where no meridian plane holds there (a spin's axis or
  // the swirl's off the line of flight) the card runs the stream's state in passes, whose steps the far end's
  // births give as the newborn go up (fieldRedrawn)
  const pastSteps = settleSteps(settings, spawn)
  const fell = fallCarries(settings, spawn, pastSteps)
  const stream = fell ? STREAM_NONE : streamKind(settings, spawn)
  const placed = fell || stream === STREAM_PLACED
  // Matter in orbit and on the sheet each ask a past of their own (orbit_age.ts), worked out only as newborn go
  // up: placed at their age on the main thread, carried by the card over their own span, or the field's whole
  // past, the falls. The field's past is the longest its classes ask. A frame of the past (settle) works them
  // out for its budget of work, one class at a time, and the newborn wait until both are (fieldPending)
  const newborn = frame.fieldBorn < frame.fieldCount
  const spentBefore = orbitSpent()
  const orbit = newborn ? orbitKind(settings, frame.fieldWork) : ORBIT_NONE
  const sheet = newborn && orbit !== ORBIT_PENDING ? sheetKind(settings, Math.max(frame.fieldWork - (orbitSpent() - spentBefore), 0)) : ORBIT_NONE
  held.kindSpent += orbitSpent() - spentBefore
  frame.fieldPending = orbit === ORBIT_PENDING || sheet === ORBIT_PENDING
  frame.fieldSettle = Math.max(placed ? 0 : pastSteps, classPast(orbit, orbitSpan()), classPast(sheet, sheetSpan()))
  frame.fieldPlaced = placed ? Math.max(pastSteps, 1) : 0
  frame.fieldRedrawn = stream === STREAM_REDRAWN
  frame.fieldOrbitPlaced = orbit === ORBIT_PLACED
  frame.fieldSheetPlaced = sheet === ORBIT_PLACED
  const record = p.made.laidSheet
  record.grid = grid
  record.wellWidth = wellWidth
  record.wellStar = wellStar
  record.marked = marked
  return record as Made<LaidSheet, 'laidSheet'>
}

// The orbiting stars and a torn star's debris
function stepStars (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'flown'>,
  pulls: Made<Pulls, 'pulls'>, swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>
): void {
  const {
    own, ringEnergy, orbiters, orbitTuning, starIndexTable, starBodies, pair, spawn, settings, world, view, equator,
    frame
  } = p
  const { frameScale, dt, present, state, reducedMotion } = clocks
  const {
    mainSceneX, mainSceneY, mainSceneZ, companionSceneX, companionSceneY, companionSceneZ, shadowRadius
  } = twoHoles
  const { speed, holeGrowth, massShare } = flown
  const { lighter, mainTaken, secondTaken, starPush } = pulls
  const { ringFed } = swirls
  const { seenTurn, holeX, holeY } = sights
  // A frozen frame keeps the scene texture; only the composite (lens, flash, title) is redrawn
  frame.updateScene = frameScale > 0
  frame.present = present
  // The orbiting stars move by the field's law of gravity, its knobs and all (bodyPull in orbiters.ts), and a
  // flow's Gravity Pace reads it, frozen frame or not
  orbitTuning.gravity = settings.gravityStrength
  copyOrbitTuning(orbitTuning, state)
  if (frame.updateScene) {
    // The renderer steps the field on the graphics card (field_step.ts) with the numbers gathered above;
    // what it leaves in the photon ring lands where the ring's pattern has turned to, and fades with it
    frame.fieldTick++
    frame.ringTurned = ringEnergy.phase
    frame.ringKeep = Math.exp(-dt / Math.max(state.ringAfterglow, 0.01))
    view.yaw = settings.cameraYaw
    view.pitch = settings.cameraPitch
    view.roll = settings.cameraRoll
    view.lookYaw = settings.cameraLookYaw
    view.lookPitch = settings.cameraLookPitch
    view.moveRight = settings.cameraMoveRight
    view.moveUp = settings.cameraMoveUp
    view.moveIn = settings.cameraMoveIn
    view.stepped = true
    // The orbiting stars circle the hole at its full size and light up as it forms. The renderer keeps
    // the stretches they fly and draws the traces from them, around the hole as it is this frame
    // A star is torn where its size and mass say (tidal_debris.ts): Tidal Radius times its r_t round each hole,
    // the star's radius and mass a power of ten of the main hole's Schwarzschild radius and mass, carried
    // into the stars' unit, the hole as it has grown; Debris Spread times nature's spread of its debris's
    // energy. Its table of mass is solved anew when Star Index changes
    orbitTuning.starRadius = Math.pow(10, state.orbitStarRadius) / pair.growth
    orbitTuning.starMass = Math.pow(10, state.orbitStarMass) / pair.growth
    orbitTuning.starTable = starIndexTable
    if (state.orbitStarIndex !== own.starIndexMade && state.orbitTidal > 0 && state.orbitCount > 0) {
      own.starIndexMade = state.orbitStarIndex
      starTable(state.orbitStarIndex, starIndexTable)
    }
    // They move by Kerr's law round the spin the field feels, about its axis as it stands in the scene (x
    // right, y down, z away), and are born near the equator. They are taken at the surface of no return
    // the field is taken at (noReturn in units.ts), pulled by the mass of what stands there (a planet's
    // own; round a lone hole in a growing space the comoving camera's lighter hole the step pulls with, F41, so
    // their well, lift and push are that hole's), as much of it as has formed, as the field is, and move by Far
    // Clock of a far camera's clock. The
    // second hole pulls them by the same law from where it stands off the main one, round its own spin, in
    // their unit, the Schwarzschild radius of the main hole as it has grown, at its full size as they are;
    // its mass is what the main one has not taken of it yet, so the two weigh together what the pair weighs
    // less what its waves have carried away, all the way into one (leaveMass). It takes them at its own
    // surface of no return, which no planet in the main hole's stead moves. Each is a row of the bodies' list
    // (StarBody), the main one at the stars' origin, its Schwarzschild radius its mass
    const starUnit = SHADOW_RADII / pair.growth
    const first = starBodies[0]
    first.mass = massShare * lighter * holeGrowth
    first.x = 0
    first.y = 0
    first.z = 0
    first.radius = first.mass
    first.taken = mainTaken * holeGrowth
    first.spinX = settings.spinRight
    first.spinY = -settings.spinUp
    first.spinZ = -settings.spinToward
    const second = starBodies[1]
    second.mass = pair.companion * (1 - pair.merged) / pair.growth
    second.x = (companionSceneX - mainSceneX) * starUnit
    second.y = (companionSceneY - mainSceneY) * starUnit
    second.z = (companionSceneZ - mainSceneZ) * starUnit
    second.radius = pair.companion / pair.growth
    second.taken = secondTaken * second.radius
    second.spinX = settings.companionSpinRight
    second.spinY = -settings.companionSpinUp
    second.spinZ = -settings.companionSpinToward
    // A change of the flight pushes them as it pushes the field, in the world's speed of light, scene units
    // per 60 Hz frame at the hole's depth; they keep time by it, Orbit Speed times
    kickOrbiters(orbiters, speed, settings.light * settings.holeDepth / settings.focal)
    frame.orbitCount = stepOrbiters(
      orbiters, state.orbitCount, state.orbitSize, state.orbitEccentricity, state.orbitSpeed, dt,
      shadowRadius, starBodies, equator, world.light,
      holeGrowth * state.orbitBrightness, state.orbitTrail, spawn.palette, settings.ringEnergy, orbitTuning, seenTurn,
      state.gravityFarClock, settings.holeLift, starPush
    )
    // A star torn this frame, whole or in part: Debris Share of the field times the share of the star the pass
    // took becomes its debris, from its outer layers, on its orbit (field_step.ts), placed by its own table of
    // mass, sent to the step when it is not the last sent: Star Index's, or what an earlier pass left of it
    if (orbiters.torn && state.orbitTidalShare > 0) {
      const torn = orbiters.tornAt
      let sameTable = true
      for (let j = 0; j < STAR_TABLE; j++) sameTable = sameTable && settings.starTable[j] === Math.fround(orbiters.tornTable[j])
      if (!sameTable) {
        settings.starTable.set(orbiters.tornTable)
        settings.starTableMade++
      }
      settings.burst = state.orbitTidalShare * torn[12]
      settings.burstLost = torn[12]
      settings.burstX = torn[0]
      settings.burstY = torn[1]
      settings.burstZ = torn[2]
      settings.burstVX = torn[3]
      settings.burstVY = torn[4]
      settings.burstVZ = torn[5]
      settings.burstRadius = torn[13]
      settings.burstIndex = torn[14]
      settings.burstBodyVX = torn[6]
      settings.burstBodyVY = torn[7]
      settings.burstBodyVZ = torn[8]
      settings.burstKickX = torn[9]
      settings.burstKickY = torn[10]
      settings.burstKickZ = torn[11]
      settings.burstSeed = ++own.tearings % 65536
      settings.gasMatter = 1
    }
    frame.orbitRowNew = orbiters.rowNew
    frame.orbitDimmed = orbiters.dimmed
    frame.orbitFramed = orbiters.dimmed <= orbiters.framedTill
    // The main hole's spin as the stars move round it (stepOrbiters' own: with gravity on and a mass to pull them),
    // its axis turned round where their time runs backwards, as their motion's is: Kerr's ray of each image takes it
    // (starKerr of line_shaders.ts, F40)
    const starSpin = massShare * holeGrowth > 0 && orbitTuning.gravity > 0
      ? Math.sqrt(settings.spinRight * settings.spinRight + settings.spinUp * settings.spinUp + settings.spinToward * settings.spinToward)
      : 0
    const starAxis = starSpin > 0 ? (state.orbitSpeed * dt < 0 ? -1 : 1) / starSpin : 0
    frame.orbitSpin[0] = settings.spinRight * starAxis
    frame.orbitSpin[1] = -settings.spinUp * starAxis
    frame.orbitSpin[2] = -settings.spinToward * starAxis
    frame.orbitSpin[3] = starSpin
    frame.orbitX = holeX
    frame.orbitY = holeY
    frame.orbitUnit = shadowRadius / SHADOW_RADII
    if (ringFed) stepRingEnergy(ringEnergy, dt, state.ringAfterglow, reducedMotion ? 0 : state.ringFlowSpeed)
  }
}

// The flows
function stepFlows (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'flown'>,
  camera: Made<Camera, 'camera'>, pulls: Made<Pulls, 'pulls'>, swirls: Made<Swirls, 'swirls'>,
  sights: Made<Sights, 'sights'>
): void {
  const {
    hole, ringEnergy, orbitTuning, settings, equator, pairPlane, flowLeaned, flowBase, flowAxis, flowOrbits, frame
  } = p
  const { shortSide, dt, state } = clocks
  const { shadowRadius } = twoHoles
  const { horizon, massShare, kickedX, kickedY, kickedZ, companionRadius } = flown
  const { pivot, spin, spinTilt, spinAxis, companionSpin, companionSpinTilt, companionSpinAxis } = camera
  const { lighter, aloneGrowth } = pulls
  const { ringFed } = swirls
  const { seenTurn, holeX, holeY, holeScale, companionScale, centreX, centreY, centreScale } = sights
  // The flows turn round the main hole in its equator, each tipped out of it by its own Tilt and seen
  // through the camera's turn (none straight on), at the size the hole has now; without a hole they keep
  // the lattice's stand-in for its radius. Around moves a flow to the centre a pair turns about and on to
  // the second hole, whose radii it then takes, its plane leaning toward the pair's orbit by Pair Plane as
  // it goes; Face Camera leans it toward the camera's own plane. Their clocks run with the scene
  const flowUnit = shadowRadius > 0 ? horizon : state.gridLatticeUnit * shortSide
  // A flow measured in metres (its Metres above the lowest) takes its radius from Frame Size instead, so it
  // keeps its true size whatever the hole does: CSS pixels in one radius, held where float arithmetic holds
  const pixelsPerMetre = shortSide * Math.pow(10, -state.frameMetres)
  frame.flowSeed = Math.round(state.flowSeed)
  for (let slot = 0; slot < FLOW_KEYS.length; slot++) {
    const keys = FLOW_KEYS[slot]
    const flow = frame.flows[slot]
    // Gravity Pace: the flow turns and falls as the field's matter does round the body it turns round, on the
    // path layPath (flows.ts) lays by the law of gravity the stars and the step move by and the far camera's
    // clock at Far Clock's share, in the main hole's Schwarzschild radii (its shadow over SHADOW_RADII) and the
    // time light takes to cross one at the scene's speed of light (CSS pixels a 60 Hz frame); the shader takes
    // Gravity Pace's share of its place from that path and the rest from the flow's own powers, and a life
    // runs the same share of the path's seconds
    let life = state[keys.life]
    const inMetres = state[keys.metres] > FLOW_METRES_OFF
    const ownUnit = inMetres ? Math.min(Math.max(pixelsPerMetre * Math.pow(10, state[keys.metres]), shortSide * MIN_METRE_UNIT), shortSide * MAX_METRE_UNIT) : flowUnit
    const pace = state.flowGravity
    const around = companionRadius > 0 ? state[keys.pair] : -1
    const paceUnit = around > 0 ? ownUnit + (companionRadius - ownUnit) * around : ownUnit
    const towardPair = around <= -1 ? 0 : Math.min(around + 1, 1)
    leanPlane(flowLeaned, equator, pairPlane[6], pairPlane[7], pairPlane[8], state.flowPairPlane * towardPair)
    leanPlane(flowBase, flowLeaned, seenTurn[6], seenTurn[7], seenTurn[8], state[keys.face])
    turnFlow(flow, flowBase, equator, seenTurn, state[keys.tilt] * DEGREE, state[keys.node] * DEGREE)
    // Its light is shifted round the hole it turns about, the main one or the second (the second's radius
    // reached as Around reaches it)
    flow.hole = shadowRadius > 0 ? flowUnit + (around > 0 ? (companionRadius - flowUnit) * around : 0) : 0
    // Round a spinning hole its gas is the traced disc's (flowLight), and Gravity Pace's path runs on its circles
    // (layPath): on Kerr's circle in the equator whose last stable orbit is that of its tilt round the spin of the
    // hole it turns about (the second's once Around is past halfway to it, as its radius mostly is), the axis it
    // turns about anticlockwise against the way its plane faces for a positive Swirl, as the traced disc's
    // (discTurn), its heat Page and Thorne's from that edge. Each flow keeps its own answer, so the three flows'
    // tilts and the disc's do not outrun lastOrbit's two
    const toSecond = around > 0.5
    const orbitSpin = flow.hole > 0 ? toSecond ? companionSpin : spin : 0
    const orbit = flow.orbit
    if (orbitSpin > 0) {
      const sense = state[keys.swirl] < 0 ? -1 : 1
      for (let i = 0; i < 3; i++) flowAxis[i] = -sense * flow.turn[6 + i]
      discAxisOfSpin(flowAxis, toSecond ? companionSpinTilt : spinTilt, toSecond ? companionSpinAxis : spinAxis, flowAxis)
      const kept = 3 * slot
      if (flowOrbits[kept] !== orbitSpin || flowOrbits[kept + 1] !== flowAxis[2]) {
        flowOrbits[kept] = orbitSpin
        flowOrbits[kept + 1] = flowAxis[2]
        flowOrbits[kept + 2] = lastOrbit(orbitSpin, flowAxis[2])
      }
      const last = flowOrbits[kept + 2]
      orbit[0] = discSpin(last)
      orbit[1] = last
      orbit[2] = discHeatPeak(last)
    } else {
      orbit[0] = 0
      orbit[1] = LAST_ORBIT
      orbit[2] = 0
    }
    // A flow measured in metres keeps its own Swirl and Life: the hole's pull is in CSS pixels, and its radius in
    // them follows Frame Size, so a Kepler pace would change with the zoom
    if (pace > 0 && state[keys.brightness] > 0 && !inMetres && settings.gravityStrength > 0 && settings.light > 0 && horizon > 0 && paceUnit > 0 && (massShare > 0 || around > 0)) {
      // Round the main body it is that body's mass, a planet's own; round the second hole its own, a hole's
      // mass its size. Round a lone hole in a growing space it is the comoving camera's lighter hole the step pulls
      // with (F41), whose growth, H r_s / c, is the path's (E38: layPath takes its grown well)
      const paceMass = around > 0 ? massShare + (companionRadius / horizon - massShare) * around : massShare * lighter
      const schwarzschild = horizon / SHADOW_RADII
      const laid = layPath(
        flow, state[keys.from], state[keys.to], state[keys.spread], paceUnit / schwarzschild, paceMass, schwarzschild / settings.light / REFERENCE_FPS,
        orbitTuning, state.gravityFarClock, state[keys.swirl], state.flowViscosity, state[keys.thick], state[keys.flare], orbit[0],
        around <= -1 ? aloneGrowth : 0
      )
      flow.pace[0] = laid ? pace : 0
      // A ring turns its own life on its circles; a fall's life is the path's at Gravity Pace's share
      if (laid && flow.pace[2] === 0) flow.pace[1] = Math.max(life, 0.01)
      else if (laid) life += (flow.pace[1] - life) * pace
    } else {
      flow.pace[0] = 0
    }
    stepFlow(
      flow, frame.updateScene ? dt : 0, ownUnit > 0 ? state[keys.brightness] : 0, state[keys.count], state[keys.from], state[keys.to],
      state[keys.spread], state[keys.swirl], life, state[keys.trail], state[keys.size], state[keys.thick],
      state[keys.fall], state[keys.falloff], state[keys.flare], state[keys.bell], state[keys.arms], state[keys.armWidth], state.flowArmTurn, state[keys.armPitch]
    )
    shareFlow(
      flow, state.flowLiftPower, state.flowPhaseSpread, state.flowLiftRenew, state.flowFadeIn, state.flowFadeOut,
      state.flowDimmest, state.flowTrailFade, state.flowNearFade, state.flowNearGone
    )
    readSceneColor(flow.color, state[keys.color])
    let seenScale = holeScale
    flow.unit = ownUnit
    if (around <= -1) {
      flow.x = holeX
      flow.y = holeY
    } else if (around <= 0) {
      const share = around + 1
      flow.x = holeX + (centreX - holeX) * share
      flow.y = holeY + (centreY - holeY) * share
      seenScale = holeScale + (centreScale - holeScale) * share
    } else {
      flow.x = centreX + (settings.companionX - centreX) * around
      flow.y = centreY + (settings.companionY - centreY) * around
      seenScale = centreScale + (companionScale - centreScale) * around
      if (!inMetres) flow.unit = ownUnit + (companionRadius - ownUnit) * around
    }
    flow.depth = seenScale > 0 ? settings.focal / seenScale : -1
    // Particles on Sheet lays the flow from its place in the scene: where its centre stands from the main
    // hole in the equator, CSS pixels at the hole's distance
    if (settings.ride > 0) {
      const worldPerPixel = pivot / settings.focal
      const pairX = (hole.x - settings.vanishX + kickedX) * worldPerPixel
      const pairY = (hole.y - settings.vanishY + kickedY) * worldPerPixel
      const pairZ = pivot + kickedZ * worldPerPixel
      const toward = around <= -1 ? 0 : around <= 0 ? around + 1 : around
      const fromX = around <= 0 ? settings.holeWorldX : pairX
      const fromY = around <= 0 ? settings.holeWorldY : pairY
      const fromZ = around <= 0 ? settings.holeWorldZ : pairZ
      const toX = around <= 0 ? pairX : settings.companionWorldX
      const toY = around <= 0 ? pairY : settings.companionWorldY
      const toZ = around <= 0 ? pairZ : settings.companionWorldZ
      const offX = (fromX + (toX - fromX) * toward - settings.holeWorldX) / worldPerPixel
      const offY = (fromY + (toY - fromY) * toward - settings.holeWorldY) / worldPerPixel
      const offZ = (fromZ + (toZ - fromZ) * toward - settings.holeWorldZ) / worldPerPixel
      flow.plane[3] = equator[0] * offX + equator[1] * offY + equator[2] * offZ
      flow.plane[7] = equator[3] * offX + equator[4] * offY + equator[5] * offZ
      flow.plane[11] = equator[6] * offX + equator[7] * offY + equator[8] * offZ
    }
    // Matter that ends inside the main hole's surface of no return, the one the field is taken at, lights its
    // ring, by Ring Feed as much as the field's would: a particle a life, each leaving what a captured
    // particle leaves, unevenly by Ring Flicker
    if (ringFed && frame.updateScene && around <= -1 && flow.brightness > 0 && state[keys.to] * ownUnit < settings.captureRadius) {
      feedRing(
        ringEnergy, flow.count / Math.max(life, 0.01) * dt * state.ringFeedCapture * Math.min(flow.brightness, 1) * state.flowRingFeed,
        state.flowRingFlicker
      )
    }
  }
}

// The particles' tint, the camera's zoom and where it looks, and the title laid there (layTitle of title_life.ts)
function layLook (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'flown'>,
  swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>
): Made<Zoomed, 'zoomed'> {
  const { own, blast, titleLife, pair, settings, frame } = p
  const { titleSprite } = p.handed
  const { viewportWidth, viewportHeight, shortSide, state, reducedMotion } = clocks
  const { shadowRadius } = twoHoles
  const { flightU, centerX, centerY, horizon, captureRadius } = flown
  const { gravity } = swirls
  const { holeX, holeY, holeScale, centreX, centreY } = sights
  // A fast flight tints the particles: from Flight Tint From, growing evenly to its fullest at Flight Tint Full,
  // both in c as the flight is
  const tintSpan = Math.max(state.flightTintFull - state.flightTintFrom, MIN_TINT_SPAN)
  // Halved under the page's reduced motion, which is the reader's, not the picture's: a film's render runs
  // without it, so no knob of a film reaches it (G9)
  frame.doppler = Math.min(Math.max((flightU - state.flightTintFrom) / tintSpan, 0), 1) * (reducedMotion ? 0.5 : 1)
  readSceneColor(frame.tintAhead, state.flightTintAhead)
  readSceneColor(frame.tintEdge, state.flightTintEdge)
  readSceneColor(frame.tintBehind, state.flightTintBehind)
  // A particle's light shifted by its own motion turns toward the photon ring's two colours
  readSceneColor(frame.shiftToward, state.ringColorApproaching)
  readSceneColor(frame.shiftAway, state.ringColorReceding)
  frame.heatScale = heatScale(state.discKelvin, heatScratch)
  readBackground(p, state)
  // The trails fade every frame by its share of a 60 Hz frame's fade, and the particles' light is laid by
  // its share of a 60 Hz frame's (the renderer works both out from the frame's length)
  frame.fadeRate = trailRate(state.trailIntensity)

  // The blast punches the zoom in for an instant, round the black hole as the Zoom setting's own is
  const cameraZoom = (1 + blast.kick) * state.cameraZoom
  let zoomX = centreX
  let zoomY = centreY
  const zoomed = 1 - 1 / cameraZoom
  // The camera looks beside the black hole: the point that far from it (in a pair, a share of the way to either
  // hole, and radii to the right and up) stands where the hole would. It is the zoom's fixed point that
  // moves, and it stays inside the frame, so the camera never looks past the picture the scene draws:
  // the farther in the zoom, the farther it can look, and at no zoom there is nowhere to look
  own.holeShiftX = 0
  own.holeShiftY = 0
  if (zoomed > 1e-6) {
    // In a pair the zoom holds their common centre still: towards the second hole above 0, the main one below
    const inPair = pair.companion > 0 ? state.cameraPair : 0
    const lookX = (inPair > 0 ? settings.companionX - centreX : centreX - holeX) * inPair + state.cameraX * shadowRadius
    const lookY = (inPair > 0 ? settings.companionY - centreY : centreY - holeY) * inPair - state.cameraY * shadowRadius
    if (lookX !== 0 || lookY !== 0) {
      const stillX = zoomX
      const stillY = zoomY
      zoomX = Math.min(Math.max(zoomX + lookX / zoomed, 0), viewportWidth)
      zoomY = Math.min(Math.max(zoomY + lookY / zoomed, 0), viewportHeight)
      own.holeShiftX = (stillX - zoomX) * (cameraZoom - 1)
      own.holeShiftY = (stillY - zoomY) * (cameraZoom - 1)
    }
  }
  // The title, laid round the point the zoom leaves where it is, by its own module (title_life.ts)
  layTitle(
    frame.title, titleLife, titleSprite, state, viewportWidth, viewportHeight, shortSide, centerX, centerY, cameraZoom, zoomX, zoomY,
    horizon, gravity, settings.orbitalStrength, settings.gravityReach, captureRadius, holeScale
  )
  const record = p.made.zoomed
  record.cameraZoom = cameraZoom
  record.zoomX = zoomX
  record.zoomY = zoomY
  return record as Made<Zoomed, 'zoomed'>
}

// The composite's numbers: the holes, the lens, the traced disc, the horizons' grids, the rings
function layLens (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>,
  pulls: Made<Pulls, 'pulls'>, swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>,
  fronts: Made<Fronts, 'fronts'>, zoomed: Made<Zoomed, 'zoomed'>
): void {
  const { own, ringEnergy, pair, shadowShape, settings, world, pose, discAxis, frame } = p
  const { animationTime, dt, pixelRatio, state, reducedMotion } = clocks
  const { horizon, planetAt, starAt, massShare, companionRadius } = flown
  const {
    roll, spin, spinTilt, spinAxis, seenRight, seenUp, seenToward, companionSpin, companionSpinTilt,
    companionSpinAxis, axisRight, axisUp, axisToward, horizonAxis, cameraLongitude
  } = camera
  const { lighter, lensHorizon } = pulls
  const { ringFed } = swirls
  const {
    composite, holeX, holeY, holeScale, companionScale, holeSeen, slantX, slantY, cameraU, seenU, shadowSeenPx,
    lensU, bodyRatio, companionHere, companionSlant, companionU, companionShadowPx, companionRingPx
  } = sights
  const { ringPower } = fronts
  const { cameraZoom } = zoomed
  composite.time = animationTime
  composite.holeX = holeX
  composite.holeY = holeY
  // The shadow where the camera sees it (shadowSeenPx above), on the plane square to the hole's direction
  composite.horizon = shadowSeenPx
  composite.holeProjected = holeSeen ? horizon * holeScale * lighter : 0
  // Both holes' rings, the rays' from where each stands (einsteinRatio and companionRingPx above), grown in by
  // Lens Formed
  const lensShare = state.lensingEnabled ? state.lensingFormed : 0
  // and the main one's by its own mass where a planet lighter than the hole stands there
  composite.einstein = lensShare * shadowSeenPx * bodyRatio
  // The lens follows the rays from the scene's camera (cameraU above), through its focal length: a direction
  // theta from the hole lies F tan(theta) from it on the plane square to the hole's direction
  if (composite.einstein > 0) {
    // The rays are a planet's own mass's (lensU), through the same camera
    composite.traceU = lensU
    composite.traceScale = settings.focal
    // and its sky the growth's horizon, while the camera moves with the growth (comovingSweep, F41)
    composite.traceGrowth = settings.lensGrowth
    composite.traceHorizon = settings.lensGrowth !== 0 ? lensHorizon : 0
  } else {
    composite.traceU = 0
    composite.traceGrowth = 0
    composite.traceHorizon = 0
  }
  // The traced disc takes the flows that lie in the main hole's equator: round the main hole, with no Tilt
  // of their own, not turned to face the camera and not laid on the sheet. It is seen along the lens's paths of light, so it
  // needs that lens and a hole in front of the camera; without them every flow is drawn as strokes. Its
  // map reaches the farthest edge of the flows it takes, and it turns the way the brightest of them does
  // Its radii and its map are the hole's, so round a planet lighter than the hole the flows stay strokes
  const traceShare = composite.traceU > 0 && composite.horizon > 0 && massShare >= 1 ? state.flowTrace : 0
  let discReach = 0
  let discBrightest = 0
  let discSense = 1
  for (let slot = 0; slot < FLOW_KEYS.length; slot++) {
    const keys = FLOW_KEYS[slot]
    const flow = frame.flows[slot]
    const around = companionRadius > 0 ? state[keys.pair] : -1
    const traced = traceShare > 0 && flow.brightness > 0 && flow.count > 0 && around <= -1 && state[keys.tilt] === 0 && state[keys.face] === 0 && !(settings.ride > 0)
    flow.traced = traced ? traceShare : 0
    if (!traced) continue
    const from = state[keys.from]
    discReach = Math.max(discReach, Math.max(from, state[keys.to]) * (1 + 0.5 * state[keys.spread] / from))
    if (flow.brightness > discBrightest) {
      discBrightest = flow.brightness
      discSense = state[keys.swirl] < 0 ? -1 : 1
      // The equator as the camera sees it is the turn of a flow that does not tilt; the axis the matter
      // turns about anticlockwise is against the way the equator faces for a positive Swirl
      const turn = flow.turn
      const discTurn = composite.discTurn
      for (let i = 0; i < 6; i++) discTurn[i] = turn[i]
      for (let i = 6; i < 9; i++) discTurn[i] = -discSense * turn[i]
    }
  }
  composite.discShare = discReach > 0 ? traceShare : 0
  // A stroke's width of room past the farthest edge
  composite.discReach = discReach * 1.02
  composite.discHide = state.flowTraceHide
  composite.discDoppler = state.flowTraceDoppler
  composite.discTint = state.flowTraceTint
  composite.discHeat = state.flowTraceHeat
  composite.discHeatScale = heatScale(state.discKelvin, heatScratch)
  // The disc's gas: its inner edge is the last stable orbit of the disc's tilt round the spin, its axis in the
  // spin's frame (discAxisOfSpin), whose z is the cosine of that tilt; its heat Page and Thorne's at the
  // equator's spin with that edge (disc_heat.ts)
  if (composite.discShare > 0) {
    const turn = composite.discTurn
    discAxis[0] = turn[6]
    discAxis[1] = turn[7]
    discAxis[2] = turn[8]
    discAxisOfSpin(discAxis, spinTilt, spinAxis, discAxis)
    composite.discLast = spin > 0 ? lastOrbit(spin, discAxis[2]) : LAST_ORBIT
    composite.discPeak = discHeatPeak(composite.discLast)
    composite.discSpin = discSpin(composite.discLast)
  }
  // Growing space stretches its light as the stars' (E9): grownPerPixel's doublings a CSS pixel of the way, here a
  // Schwarzschild radius of the lens's hole, the camera's distance from the hole in CSS pixels (as far as the hole
  // stands on its slant, focal lengths over its scale, the field's measure) over that distance in those radii
  const grown = grownPerPixel(settings.expansion, settings.expansionRedshift, settings.light)
  const holeLine = holeScale > 0 ? settings.focal * Math.sqrt(1 + slantX * slantX + slantY * slantY) / holeScale : 0
  composite.discGrowth = composite.discShare > 0 && composite.traceU > 0 ? grown * composite.traceU * holeLine : 0
  // And the rings, the Horizon Grids, a white hole, a neutron star's surface and a planet, which the composite draws
  // at the holes: the straight line from each hole to the camera, the main one's as above and the second's on its
  // own slant, times grownPerPixel's doublings a CSS pixel; and for the face of a star or a planet in the main
  // hole's stead its radius over that line, both in the hole's Schwarzschild radii (seenU, the neutron star's
  // camera, the comoving camera's lighter hole's while the camera moves with the growth; cameraU else, as a
  // planet's always), by which each place of its face stands nearer or farther than its middle
  composite.stretchMain = grown !== 0 && holeSeen ? grown * holeLine : 0
  composite.stretchCompanion = grown !== 0 && companionHere ? grown * settings.focal * companionSlant / companionScale : 0
  composite.stretchStar = composite.stretchMain !== 0 ? starAt * SHADOW_RADII * seenU : 0
  composite.stretchPlanet = composite.stretchMain !== 0 ? planetAt * SHADOW_RADII * seenU : 0
  // Spin bends the outline of the shadow and the photon ring, and the light itself round the hole
  composite.spin = spin
  composite.spinTilt = spinTilt
  composite.spinAxis = spinAxis
  composite.shadowShape = shadowShape
  // The grid on the horizon: the same camera and scale as the lens, with the lens off too. The horizon's
  // generators turn at Omega_H = a / (2 r+) per M (radii in M), the hole's time running by the world's light
  // (holeTime), Horizon Pace times: 1 the real thing
  composite.horizonGrid = horizon > 0 ? state.gridHorizon : 0
  // The white hole's surface is the shadow itself, so it needs one (its share is 0 without)
  composite.whiteHole = horizon > 0 ? state.whiteHole : 0
  if (composite.whiteHole > 0) readSceneColor(composite.whiteColor, state.whiteHoleColor)
  const horizonRate = horizonTurnRate(spin)
  const horizonPace = reducedMotion ? 0 : state.gridHorizonPace
  own.horizonTurned = (own.horizonTurned + horizonRate * holeTime(world, horizon) * horizonPace * dt) % (2 * Math.PI)
  // While the camera moves with the growth (F41) the grid is seen from it, as the lens is, each pixel's path the
  // static camera's of the direction comovingStill gives
  composite.horizonGrowth = composite.horizonGrid > 0 ? settings.lensGrowth : 0
  if (composite.horizonGrid > 0) {
    composite.horizonGridU = settings.lensGrowth !== 0 ? seenU : cameraU
    composite.horizonGridScale = settings.focal
    composite.horizonTilt = Math.atan2(Math.sqrt(axisRight * axisRight + axisUp * axisUp), axisToward)
    composite.horizonAxis = horizonAxis
    composite.horizonTurn = cameraLongitude - own.horizonTurned
    composite.horizonRate = horizonRate
  }
  composite.companionX = settings.companionX
  composite.companionY = settings.companionY
  composite.companionRadius = companionShadowPx
  composite.companionProjected = companionHere ? companionRadius * companionScale : 0
  // The second hole's horizon grid: seen from where it stands (companionU above), about its own spin's
  // axis, or the main grid's while it does not spin, its horizon turning at its own rate by its own time
  const companionRate = horizonTurnRate(companionSpin)
  own.companionTurned = (own.companionTurned + companionRate * holeTime(world, companionRadius) * horizonPace * dt) % FULL_TURN
  if (composite.horizonGrid > 0 && composite.companionRadius > 0) {
    composite.companionGridScale = settings.focal
    composite.companionGridU = companionU
    composite.companionGridRate = companionRate
    composite.companionGridSpin = companionSpin
    if (companionSpin > 0) {
      const length = Math.sqrt(seenRight * seenRight + seenUp * seenUp + seenToward * seenToward)
      composite.companionGridTilt = companionSpinTilt
      composite.companionGridAxis = companionSpinAxis
      composite.companionGridTurn = meridianLongitude(pose, seenRight / length, seenUp / length, seenToward / length, companionSpinAxis) - own.companionTurned
    } else {
      composite.companionGridTilt = composite.horizonTilt
      composite.companionGridAxis = horizonAxis
      composite.companionGridTurn = cameraLongitude
    }
  }
  composite.companionEinstein = lensShare * companionRingPx
  composite.companionSpin = companionSpin
  composite.companionSpinAxis = companionSpinAxis
  composite.companionSpinTilt = companionSpinTilt
  // Its lens is traced as the main one's (G2): the rays from the scene's camera, which stands 1 / companionU of its
  // r_s away, through the frame's focal length, Lens Formed's share of the bend shown
  composite.companionTraceU = composite.companionEinstein > 0 ? companionU : 0
  composite.companionTraceScale = settings.focal
  composite.companionTraceShare = lensShare
  composite.pairPitch = pair.omega / world.light
  composite.ring = !state.ringEnabled ? 0 : state.ringBrightness * ringPower
  // A rolling 3D camera turns the bright side with the rest of the picture
  composite.ringDoppler = state.ringDoppler
  composite.ringSide = roll === 0 ? state.ringSide : state.ringSide + roll
  composite.cameraClimb = settings.cameraClimb
  // Follow Spin takes the bright side from the spin as the camera sees it, the circle, the head, the roll
  // and a merger's spin included: the limb coming toward the camera lies a half turn from the axis on the
  // screen, and the contrast grows as the sine of the axis's angle to the line of sight, Doppler Contrast
  // side-on. Between 0 and 1 the two sides are blended as arrows of their contrast
  const follow = spin > 0 ? state.ringSpinFollow : 0
  if (follow > 0) {
    const seenSide = Math.PI + spinAxis
    const seenDoppler = state.ringDoppler * Math.sin(spinTilt)
    const x = (1 - follow) * composite.ringDoppler * Math.cos(composite.ringSide) + follow * seenDoppler * Math.cos(seenSide)
    const y = (1 - follow) * composite.ringDoppler * Math.sin(composite.ringSide) + follow * seenDoppler * Math.sin(seenSide)
    composite.ringDoppler = Math.hypot(x, y)
    if (composite.ringDoppler > 0) composite.ringSide = Math.atan2(y, x)
  }
  // The second hole's ring takes the main ring's sides, Ring Sides times as strong, and with Follow Spin
  // the side its own spin turns toward the camera, the same way. Its contrast stops at the main ring's top,
  // 1: past it the tint would run beyond the ring's two colours, and past 2 the dim side below black
  let secondDoppler = Math.min(state.ringDoppler * state.companionRingSides, 1)
  let secondSide = roll === 0 ? state.ringSide : state.ringSide + roll
  const secondFollow = companionSpin > 0 && secondDoppler > 0 ? state.ringSpinFollow : 0
  if (secondFollow > 0) {
    const seenSide = Math.PI + companionSpinAxis
    const seenDoppler = secondDoppler * Math.sin(companionSpinTilt)
    const x = (1 - secondFollow) * secondDoppler * Math.cos(secondSide) + secondFollow * seenDoppler * Math.cos(seenSide)
    const y = (1 - secondFollow) * secondDoppler * Math.sin(secondSide) + secondFollow * seenDoppler * Math.sin(seenSide)
    secondDoppler = Math.hypot(x, y)
    if (secondDoppler > 0) secondSide = Math.atan2(y, x)
  }
  composite.companionRingDoppler = secondDoppler
  composite.companionRingSide = secondSide
  composite.ringPhase = ringEnergy.phase
  // The ring is the second and later images of what shines round the hole. The traced disc draws its own
  // (discLight follows each ray through DISC_CROSSINGS crossings, the later ones at the shadow's edge), so
  // the line's light with nothing falling in gives way to the disc's share, and what is left is the
  // captures' glow, a look. The second hole's ring, which the disc does not cross round, keeps it
  const ringBase = ringFed ? state.ringBase : 1
  composite.ringBase = ringBase * (1 - composite.discShare)
  composite.companionRingBase = ringBase
  composite.ringFeed = ringFed ? state.ringFeed : 0
  composite.companionRingFeed = ringFed ? state.ringFeed * state.companionRingFeed : 0
  // The line's width in shadow radii, at the camera's zoom
  const ringLine = state.ringWidth + state.ringWidthMin / Math.max(composite.horizon * cameraZoom * pixelRatio, 1)
  composite.ringReach = RING_REACH + RING_FADES * Math.max(Math.max(state.ringGlowCore, state.ringGlowSkirt) - RING_GLOW_HELD, 0) +
    Math.max(state.ringOffset + RING_FADES * state.ringSoftness - RING_LINE_HELD, 0) * ringLine
  readSceneColor(composite.ringColor, state.ringColor)
  readSceneColor(composite.ringApproaching, state.ringColorApproaching)
}

// The composite's numbers: a neutron star's or a planet's face in the hole's stead, the blast's light
function layFaces (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>,
  sights: Made<Sights, 'sights'>
): Made<Faces, 'faces'> {
  const { own, starTurn, blast, starLean, settings, world, pose } = p
  const { magnetosphere } = p.handed
  const { shortSide, explosionReach, dt, from, state, reducedMotion } = clocks
  const { planetAt, starSeen } = flown
  const { spin, axisRight, axisUp, axisToward } = camera
  const { composite, seenTurn, centreX, centreY, centreScale, seenU } = sights
  // The neutron star in the hole's stead, as its surface stands and its turn has run up
  own.neutronTurned = (own.neutronTurned + dt * state.neutronTurn * 2 * Math.PI) % (2 * Math.PI)
  if (state.neutronStar > 0) {
    // Its face as its own gravity bends it (Surface Bend of nature's): how deep in its well the surface
    // lies, and how far round the star the rim's ray reaches it, which is all of it seen
    const depth = surfaceDepth(starSeen)
    const bend = state.neutronBend * depth
    if (bend !== composite.neutronDepth) {
      composite.neutronDepth = bend
      composite.neutronEdge = bend > 0 ? surfaceEdge(bend) : 0
    }
    // and the camera it is seen from, where the lens's stands (seenU, the lens's camera in the star's own r_s):
    // the rim's ray, its impact parameter starSeen shadows', reaches a static camera there at the sine b sqrt(1 -
    // r_s / D) / D, so the rim is drawn at tan of that angle, as the shadow is (shadowSeen), and the face as that
    // camera sees it, less of it the nearer it is.
    // While the camera moves with the growth (F41) it sees the rim's path, Schwarzschild's of that b', where
    // comovingSeen carries the static camera's sine (the shadow's own law, comovingShadow), Infinity's stand-in
    // FAR_SHADOW where that is a hemisphere or more or past the camera's cone; the composite reads each pixel's
    // path back by the camera's g D / s (neutronCarry) and over the static sine of the rim's (neutronSine)
    const rimImpact = starSeen * CRITICAL_IMPACT
    const rimSine = Math.min(rimImpact * seenU * Math.sqrt(1 - seenU), 0.999)
    composite.neutronReach = rimImpact * seenU
    composite.neutronSine = rimSine
    if (settings.lensGrowth !== 0) {
      const rimSeen = comovingSeen(rimSine, Math.sqrt(1 - rimSine * rimSine), seenU, settings.lensGrowth)
      composite.neutronRim = rimSeen && rimSeen.cosine > 0 ? Math.min(rimSeen.sine / rimSeen.cosine, FAR_SHADOW) : FAR_SHADOW
      composite.neutronCarry = settings.lensGrowth / (seenU * Math.sqrt(1 - seenU))
    } else {
      composite.neutronRim = rimSine / Math.sqrt(1 - rimSine * rimSine)
      composite.neutronCarry = 0
    }
    composite.neutronRadius = settings.focal * composite.neutronRim
    // Its own frame as the camera sees it (star_surface.ts): the spin's axis, the one the Horizon Grid and
    // Sheet Marks stand about, and the magnetic north pole Magnetic Tilt from the axis toward a meridian that
    // stood toward the scene's right, turned about the axis as far as the star has turned
    composite.neutronSpin[0] = axisRight
    composite.neutronSpin[1] = axisUp
    composite.neutronSpin[2] = axisToward
    starFrame(axisRight, axisUp, axisToward, pose[0], -pose[3], -pose[6], own.neutronTurned, state.neutronTilt * DEGREE, starTurn)
    composite.neutronMagnet[0] = starTurn[3]
    composite.neutronMagnet[1] = starTurn[4]
    composite.neutronMagnet[2] = starTurn[5]
    // Its surface's heat: the pole's own, seen from afar redder by the climb out of the well as far as Surface
    // Bend draws its gravity on its light; the crust's conduction across the field, which sets the poles'
    // contrast; how far the field leans from the normal, at the surface's true depth, the dipole's in the
    // star's gravity and, with Field Twist, its magnetosphere's twisted field's once its table is handed
    // over; the hot spot round the magnetic north pole, whole to half its size
    // In a growing space, while the camera moves with the growth (F41), the surface stands at rest in Kottler's
    // well, its clock sqrt(holeWell) of the step's far clock, which the camera's own climb is counted against
    // (cameraClimb), and its light leaves at the angle the composite works out with (H R / c)^2 there
    // (neutronGrowth); a surface past the growth's horizon, where nothing stands at rest, has no clock (holeWell 0).
    // A simplification, taken by the coordinator's decision of 14.12.2026 closing F41, on the operator's standing word
    // of 09.12.2026 (CLAUDE.md, "Working here": a decision is taken as recommended). What it leaves out: a star whose
    // surface lies past the growth's horizon is no body nature has, since nothing stands at rest there; the frame draws
    // that face dark (holeWell 0) and its light leaving at sine 0 (w at or below 0 where the composite bends it), the step
    // still takes matter at that surface. Where it stops holding: Star Surface past the growth's horizon of the lighter
    // hole, past 29 r_s while space grows (the comoving camera keeps g at 0.0337 or under), nearer while it shrinks (g
    // up to 0.3849, its horizon down to 1.5 r_s). What nature's law would cost: a star carried with the flow there, its
    // surface moving, its own Doppler and clock, no static solution to stand in: a model of its own
    const poleKelvin = state.neutronHeat
    const surfaceGrown = settings.lensGrowth !== 0 && bend > 0
    composite.neutronKelvin = poleKelvin * (surfaceGrown ? Math.sqrt(holeWell(1 / bend, settings.holeLift)) : starClimb(bend))
    composite.neutronGrowth = surfaceGrown ? (settings.lensGrowth / bend) ** 2 : 0
    composite.neutronScale = poleScale(poleKelvin)
    composite.neutronChi = state.neutronCaps ** -4
    updateStarLean(starLean, magnetosphere, depth, state.neutronTwist)
    const spot = state.neutronSpotSize * DEGREE
    composite.neutronSpotInside = Math.cos(0.5 * spot)
    composite.neutronSpotOutside = Math.cos(spot)
    composite.neutronSpotHeat = state.neutronSpot > 0 && poleKelvin > 0 ? (state.neutronSpot / poleKelvin) ** 4 : 0
    // Its face: the equator's speed the spin gives a star that deep, the turn's Doppler shift as a multiple of
    // nature's, the limb's darkening
    composite.neutronSpeed = state.neutronDoppler > 0 ? equatorSpeed(spin, depth) : 0
    composite.neutronDoppler = state.neutronDoppler
    composite.neutronDarkening = state.neutronShade
  }
  // The planet in the hole's stead, as it stands in the scene, its turn run up on the scene's clock, seen
  // through this frame's pose and swung round by the viewer's tilt
  own.planetTurned = (own.planetTurned + dt * state.planetSpin) % 360
  composite.planet = planetAt > 0 ? state.planet : 0
  if (planetAt > 0) {
    composite.planetSurface = planetAt
    const swingScale = reducedMotion ? 0 : state.planetParallax
    composite.planetFacing = turnPlanet(seenTurn, state.planetLatitude, state.planetLongitude - own.planetTurned, state.planetRoll,
      state.planetSunX, state.planetSunY, from.tilt.x * swingScale, from.tilt.y * swingScale, composite.planetTurn, composite.planetSun)
    readSceneColor(composite.planetHazeColor, state.planetHazeColor)
  }
  readSceneColor(composite.ringReceding, state.ringColorReceding)
  // The blast as the camera sees it: at the black hole, its fronts as much larger as it stands nearer
  const frontScale = centreScale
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
  composite.lightSpeed = world.light / state.lightCrossTime * frontScale
  composite.echoPowerNow = blast.echoPower
  const record = p.made.faces
  record.frontScale = frontScale
  return record as Made<Faces, 'faces'>
}

// The composite's numbers: the blast's echo on the dust
function layEcho (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'flown'>,
  camera: Made<Camera, 'camera'>, pulls: Made<Pulls, 'pulls'>, sights: Made<Sights, 'sights'>,
  faces: Made<Faces, 'faces'>
): void {
  const { blast, echoLined, pair, settings, world, pose, pairPlane, spins, sceneClock } = p
  const { viewportWidth, viewportHeight, shortSide, explosionReach, state } = clocks
  const { pairTime, secondSpin } = twoHoles
  const { horizon, massShare, companionRadius } = flown
  const { spinRight, spinUp, spinToward, spin, seenRight, seenUp, seenToward, companionSpin } = camera
  const { spinShare, secondShare, skyOnly } = pulls
  const {
    composite, holeX, holeY, holeScale, centreX, centreY, centreScale, holeSeen, cameraU, companionHere, companionU
  } = sights
  const { frontScale } = faces
  // The light echo on the sheet of dust (blast_echo.ts). Round one hole the blast stands at it, and its rays
  // are the hole's: the camera stands where the lens's does (cameraU), in r_s of the mass that bends the light
  // (a planet lighter than the hole bends it by its own, traceU), or with no hole as far as the frame's focal
  // length times the slant of the blast's direction, in CSS pixels of the blast's depth, the sheet Dust Depth
  // radii toward it (the lattice's stand-in for a radius with no hole). Round a pair (F13) it stands at their
  // centre, between the two, and the rays are the pair's field's: each hole where its lens sees it, the main
  // one 1 / cameraU of its r_s away with the mass that bends its light, the second 1 / companionU of its own,
  // which are its size's share of the main one's, all in the main hole's r_s and those at the blast's depth.
  // The light a grain gets is the blast's as far out as the grain stands, which the front and the echo fade
  // by as they spread (their Fade, in seconds of the front's run), and the matter's flare by the share of
  // its reach the front has spent there, however late the grain's light comes to the camera; so the variant
  // is drawn while a grain on the frame may still be seen lit: while the light the nearest grain got is
  // above what 8 bits show, and the front's seen run is short of the farthest grain's, at the frame's
  // corner, twice its distance (its two legs less the camera's) and what the holes' bend may add, plus what
  // the echo holds after the front has passed; or while the matter's flare on the nearest grain shows and its
  // band may still stand on a grain of the frame. Once none may, the dust gives the frame no echo and no
  // flare, which the flat front would draw in the blast's plane, seen at once
  composite.echo = 0
  composite.echoPair = 0
  composite.echoMoving = 0
  composite.echoCarry = 0
  composite.echoLift = 0
  composite.echoTurn = 0
  composite.echoDeep = 0
  let grownEcho = false
  let dustDark = false
  // A pair whose two had merged when the star exploded, or that the Merger Clock holds one, is one hole to the
  // blast's light; one that merges while the light runs keeps its clock (F27)
  const echoPair = companionRadius > 0 && companionHere && holeSeen && state.merger <= 0 && (pair.since < 0 || state.blast > pair.since)
  // A camera past the growth's horizon of a shrinking space (skyOnly, F41) stands in the past region, where all, light
  // too, moves in: neither the blast's light nor its dust's gets there, so the dust gives it no echo and no flare
  if (state.blast > 0 && skyOnly) dustDark = true
  else if (state.blast > 0 && (companionRadius === 0 || echoPair) && centreScale > 0) {
    let around = 0
    if (echoPair) {
      const mass = composite.traceU > 0 ? composite.traceU / cameraU : massShare
      const secondSize = companionRadius / horizon
      composite.echoPair = 1
      composite.echoMainFar = 1 / cameraU
      composite.echoMainSize = mass
      composite.echoSecondFar = secondSize / companionU
      composite.echoSecondSize = secondSize
      // The blast stands between the two, no farther than the farther
      composite.echoCamera = 1 / Math.max(composite.echoMainFar, composite.echoSecondFar)
      composite.echoDepth = state.dustDepth * SHADOW_RADII
      composite.echoTraced = composite.traceU > 0 ? composite.lensingFormed : 0
      composite.echoUnit = horizon * centreScale / SHADOW_RADII
      around = mass + secondSize
      // A pair that moves or spins (F16, blast_echo_moving.ts) while its light is bent: the pair's turn, its
      // axis times its rate, radians per r_s / c of the world's light, as the camera sees it turned (the sky
      // camera's frame, x right, y down, z ahead, the scene's own through this frame's pose), none once the
      // two are one; the blast's light's pace; how long ago the star exploded, in r_s / c; and each hole's
      // spin as the lens sees it
      const lightTime = horizon / (SHADOW_RADII * world.light)
      const turning = pair.since >= 0 ? 0 : pair.omega * lightTime
      composite.echoTurnX = turning * (pose[0] * pairPlane[6] + pose[1] * pairPlane[7] + pose[2] * pairPlane[8])
      composite.echoTurnY = turning * (pose[3] * pairPlane[6] + pose[4] * pairPlane[7] + pose[5] * pairPlane[8])
      composite.echoTurnZ = turning * (pose[6] * pairPlane[6] + pose[7] * pairPlane[7] + pose[8] * pairPlane[8])
      composite.echoSince = state.blast / lightTime
      composite.echoFirstSpinX = spinRight * spinShare
      composite.echoFirstSpinY = -spinUp * spinShare
      composite.echoFirstSpinZ = -spinToward * spinShare
      composite.echoSecondSpinX = seenRight * secondShare
      composite.echoSecondSpinY = -seenUp * secondShare
      composite.echoSecondSpinZ = -seenToward * secondShare
      // The pair's clock (F27, pair_clock.ts), in the main hole's r_s as it stands (the lens's, the merger's
      // growth in it) and r_s / c of the world's light: Kepler's rate, Peters' closing and the Orbit Floor as
      // stepPair keeps them, the merger then (Infinity where the gap never closes, before now once they are one),
      // the spins' precession as precessPair keeps it, the plane as precession has carried it and the line in
      // it, the spins as it has turned them, each as the lens sees it and as precession weighs it, and the hole
      // the two leave, its mass and spin as the closed forms hold them, Merger Spin and, once it is one, the kick
      // it flies at by the pair's clock; all as they stand now, or as the merger left them; turned into the
      // camera's frame as the turn is
      const C = PAIR_CLOCK
      const unit = 1 / pair.growth
      const size = state.companionSize
      const merged = pair.since >= 0
      const closing = pair.closing * lightTime * unit ** 4
      const precessing = !merged && state.companionPrecession > 0 && (state.blackHoleSpin > 0 || secondSpin > 0)
      const pairSense = pair.omega < 0 ? -1 : 1
      sceneClock[C.kepler] = state.companionSpeed * pairTime * lightTime * Math.sqrt((1 + size) / 2) * unit ** 1.5
      sceneClock[C.closing] = closing
      sceneClock[C.floor] = pair.floor * unit
      sceneClock[C.gap] = pair.gap * SHADOW_RADII * unit
      sceneClock[C.top] = pair.top * lightTime * unit
      sceneClock[C.meet] = pair.meet * unit
      sceneClock[C.merger] = merged ? -pair.since / lightTime : closing > 0 ? closingSpan(sceneClock[C.gap], sceneClock[C.meet], closing, sceneClock[C.top]) : Infinity
      sceneClock[C.precess] = precessing ? 2 * state.companionSpeed * pairTime * state.companionPrecession * lightTime * unit ** 3 / 8 : 0
      sceneClock[C.lean] = precessing ? pairSense * size * Math.sqrt(2 / (1 + size) / unit) : 0
      sceneClock[C.ratio] = size
      sceneClock[C.share] = state.companionSpin
      for (let c = 0; c < 3; c++) {
        sceneClock[C.own + c] = precessing ? spins[c] : 0
        sceneClock[C.own + 3 + c] = precessing ? size * size * spins[3 + c] : 0
        sceneClock[C.base + c] = pairPlane[6 + c]
        sceneClock[C.line + c] = Math.cos(pair.phase) * pairPlane[c] + Math.sin(pair.phase) * pairPlane[3 + c]
        sceneClock[C.spins + c] = spins[c] * (spinShare > 0 ? spinShare : 1)
        sceneClock[C.spins + 3 + c] = spins[3 + c] * (secondShare > 0 ? secondShare : 1)
        sceneClock[C.mergedAt + c] = 0
        sceneClock[C.kick + c] = merged ? Math.abs(state.companionSpeed) * (c === 0 ? pair.kickX : c === 1 ? pair.kickY : pair.kickZ) : 0
      }
      sceneClock[C.mergedSize] = merged || closing > 0 ? mass * (1 + size) * pair.remnant * unit : 0
      // The spin the two leave, as mergeSpins has it from the spins as precession has turned them: the clock
      // works it out again from the spins as it carries them to the merger
      sceneClock[C.mergedSpin] = sceneClock[C.mergedSize] > 0 ? pair.spin * pair.spinX : 0
      sceneClock[C.mergedSpin + 1] = sceneClock[C.mergedSize] > 0 ? pair.spin * pair.spinY : 0
      sceneClock[C.mergedSpin + 2] = sceneClock[C.mergedSize] > 0 ? pair.spin * pair.spinZ : 0
      composite.echoMainSize = mass * unit
      composite.echoClock.set(sceneClock)
      for (const vector of CLOCK_VECTORS) {
        for (let row = 0; row < 3; row++) {
          composite.echoClock[vector + row] = pose[3 * row] * sceneClock[vector] + pose[3 * row + 1] * sceneClock[vector + 1] + pose[3 * row + 2] * sceneClock[vector + 2]
        }
      }
      composite.echoMoving = composite.echoTraced > 0 && (turning !== 0 || spin > 0 || companionSpin > 0 || clockOn(composite.echoClock, 0)) ? 1 : 0
    } else if (holeSeen) {
      const mass = composite.traceU > 0 ? composite.traceU / cameraU : 1
      composite.echoCamera = cameraU * mass
      composite.echoDepth = state.dustDepth * SHADOW_RADII / mass
      composite.echoTraced = composite.traceU > 0 ? composite.lensingFormed : 0
      composite.echoUnit = horizon * holeScale / SHADOW_RADII * mass
      around = 1
      // While the camera moves with the growth (F41) its rays to the dust are its own, their light's times McVittie's,
      // and it saw the blast's own light where its comoving line stood then (echoGrain, echoLine of blast_echo.ts):
      // nearer the hole while space grows, farther while it shrinks (traceGrowth below 0)
      grownEcho = composite.echoTraced > 0 && composite.traceGrowth !== 0
    } else {
      const slant = Math.hypot(1, (centreX - settings.vanishX) / settings.focal, (centreY - settings.vanishY) / settings.focal)
      composite.echoCamera = 1 / (settings.focal * slant)
      composite.echoDepth = state.dustDepth * state.gridLatticeUnit * shortSide * centreScale
      composite.echoTraced = 0
      composite.echoUnit = 1
    }
    const speed = Math.max(composite.lightSpeed, 1e-9)
    composite.echoFrontFade = 1 / (speed * state.lightPowerDecay)
    composite.echoGlowFade = 1 / (speed * state.echoPowerDecay)
    composite.echoShockReach = explosionReach * frontScale
    const nearest = Math.abs(composite.echoDepth) * composite.echoUnit
    const struckNear = composite.dustShock * Math.max(1 - nearest / Math.max(composite.echoShockReach, 1e-9), 0) >= FADED
    const lights = composite.lightPower * Math.exp(-nearest * composite.echoFrontFade) >= FADED ||
      composite.echoPower * Math.exp(-nearest * composite.echoGlowFade) >= FADED || struckNear
    const blastX = echoPair ? centreX : holeX
    const blastY = echoPair ? centreY : holeY
    const sx = Math.max(blastX, viewportWidth - blastX)
    const sy = Math.max(blastY, viewportHeight - blastY)
    const corner = Math.hypot(sx, sy) / settings.focal
    const far = 1 / Math.max(composite.echoCamera, 1e-12)
    const reach = Math.hypot(composite.echoDepth, Math.max(far - composite.echoDepth, 0) * corner)
    // Each hole's light-time grows by some 2 r_s ln of the distances, and a ray round a hole by its photon
    // sphere's turn
    const bend = around * (2 * Math.log(1 + far * reach) + 10)
    // The farthest grain's delay, 2 reach + bend. While the camera moves with the growth (F41) by McVittie's clock
    // that bound over e, e = sqrt(1 - (g b')^2) of the frame corner's ray, with the radial light's time to the
    // camera, at most far + ln(far), times 1 / e - 1: the ray's leg out takes off its growth's share at least
    // the radial light's, its term g / (u (e s u + g S)) the larger, and the leg in behind the hole is held by the
    // second bend; plus the carry, then the step's far clock's run along the camera's line over it, the clock the
    // front is drawn by (echoLine); no end where that line meets the hole's horizon first. While space shrinks the
    // line goes back out, its end the growth's horizon (1 / traceHorizon), which the blast's light never passes, the
    // carry is below 0, and a grain past the camera adds how much the radial light slows toward that horizon
    // (echoOutward), the term no growing space has
    let delayMost = 2 * reach + bend
    if (grownEcho) {
      const g = composite.traceGrowth
      const u = composite.echoCamera
      const lift = settings.holeLift
      const deep = grownHorizon(Math.abs(g))
      const edge = g < 0 && composite.traceHorizon > 0 ? 1 / composite.traceHorizon : Infinity
      composite.echoLift = lift
      composite.echoTurn = settings.holeTurn
      composite.echoDeep = deep
      echoLine(far, g, lift, deep, composite.lightRadius / Math.max(composite.echoUnit, 1e-12), true, echoLined, edge)
      composite.echoCarry = echoLined[2]
      const s = Math.sqrt(1 - u)
      const aside = s * corner / Math.hypot(1, corner)
      const along = g * far + s / Math.hypot(1, corner)
      const cornerB = aside / Math.hypot(aside, along) / (u * s)
      const e = Math.sqrt(Math.max(1 - (g * cornerB) ** 2, 1e-6))
      const outward = echoOutward(far, reach, g, edge)
      const most = (2 * reach + 2 * bend + (far + Math.log(far)) * (1 - e) + outward) / e + composite.echoCarry
      echoLine(far, g, lift, deep, most, false, echoLined, edge)
      delayMost = echoLined[1] < most * (1 - 1e-9) ? Infinity : echoLined[0]
    }
    const holds = state.echoFloor > 0 ? Infinity : 7 * Math.max(state.echoHoldThin, state.echoHoldThick) * state.echoDecay * speed
    // The matter front lights a grain r from the blast once it has run r, and is seen there while its radius
    // is r + (Matter Speed)(tau - r): for a grain within the flare's reach and the frame corner's, (1 - s) r +
    // s tau of that corner's at most. Its flare stands from Flare Place of the front's widths outside its
    // middle to as many inside it as Flare Sharpness keeps above what 8 bits show, every width at Sharpness 0
    let struck = false
    if (struckNear) {
      const s = state.matterSpeed
      const seen = (1 - s) * Math.min(reach * composite.echoUnit, composite.echoShockReach) + (s > 0 ? s * delayMost * composite.echoUnit : 0)
      const band = state.dustShockSharpness > 0
        ? state.waveWidth * shortSide * (Math.sqrt(Math.log(state.dustShock / FADED) / state.dustShockSharpness) - state.dustShockOffset)
        : Infinity
      struck = blast.matterFront * composite.echoShockReach <= seen + band
    }
    if ((lights && composite.lightRadius <= delayMost * composite.echoUnit + holds + 3 * composite.lightWidth) || struck) composite.echo = 1
    else dustDark = true
  }
  if (dustDark) composite.echoPowerNow = 0
  composite.dustShockNow = dustDark ? 0 : blast.dustShock
}

// The composite's numbers: the horizon's oval and bend, the waves, the sky, the shake, the bloom, the grade
function layWaves (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'flown'>, sights: Made<Sights, 'sights'>,
  zoomed: Made<Zoomed, 'zoomed'>, faces: Made<Faces, 'faces'>
): void {
  const {
    own, blast, mergerRing, struck, merged, holeShape, struckShape, struckQuad, nebulaSpace, pair, settings, world,
    equator, frame
  } = p
  const { viewportWidth, viewportHeight, animationTime, shortSide, explosionReach, dt, state, reducedMotion } = clocks
  const { shadowRadius } = twoHoles
  const { sinceRing, sinceMerger, mergerUnit } = ringings
  const { horizon, pairUnit } = flown
  const { composite, seenTurn, centreX, centreY, centreScale } = sights
  const { cameraZoom, zoomX, zoomY } = zoomed
  const { frontScale } = faces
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
  // The ringing horizon's shape, its harmonics worked out on the picture
  let shaped = 0
  for (let part = 0; part < holeShape.length; part++) shaped += Math.abs(holeShape[part])
  const oval = horizon > 0 && shaped > MIN_HOLE_OVAL
  for (let part = 0; part < holeShape.length; part++) composite.holeOval[part] = oval ? holeShape[part] : 0
  // The struck hole's quadrupole in the camera's right, down and ahead, Wobble Size times its own, M^3 (xx,
  // yy, zz, then xy, xz, yz), and its part of the oval (the mean, h_2 and h_4), which the composite lets go
  // where the quadrupole's bend takes over (ringBend in ring_modes.ts); all nought while it does not ring
  const bent = composite.ringBend
  bent.fill(0)
  if (oval && struck.rings && sinceRing > 0 && state.ringdownAmplitude !== 0) {
    ringQuadrupole(struck, sinceRing, struckQuad)
    const q = struckQuad
    for (let row = 0; row < 3; row++) {
      for (let col = row; col < 3; col++) {
        const ax = seenTurn[3 * row]
        const ay = seenTurn[3 * row + 1]
        const az = seenTurn[3 * row + 2]
        const bx = seenTurn[3 * col]
        const by = seenTurn[3 * col + 1]
        const bz = seenTurn[3 * col + 2]
        const value = state.ringdownAmplitude * (
          ax * (q[0] * bx + q[1] * by + q[2] * bz) + ay * (q[1] * bx + q[3] * by + q[4] * bz) + az * (q[2] * bx + q[4] * by + q[5] * bz))
        bent[row === col ? row : row + col + 2] = value
      }
    }
    bent[6] = struckShape[0]
    bent[7] = struckShape[3]
    bent[8] = struckShape[4]
    bent[9] = struckShape[7]
    bent[10] = struckShape[8]
  }
  // The camera stands in the struck hole's own field once its wave gets there (camera_wave.ts): M in seconds of
  // the world's light, as the tones are, and the camera's distance in M, where the lens sees the hole from
  const massTime = Math.max(shadowRadius, 4) / (2 * SHADOW_RADII * world.light)
  if (!(oval && struck.rings && sinceRing > 0 && own.lensCamera > 0 && world.light > 0 &&
    cameraWave(struck, sinceRing, massTime, 2 * own.lensCamera, state.ringdownAmplitude, seenTurn, composite.cameraWave))) {
    composite.cameraWave.fill(0)
  }
  // The gravitational wave is that wobble carried outward at the world's speed of light: every point shows
  // the wobble the horizon had when the wave left it. It is off once its last ripples are past the far
  // corner and its longest tone has faded
  const farthest = Math.hypot(Math.max(centreX, viewportWidth - centreX), Math.max(centreY, viewportHeight - centreY)) / Math.max(centreScale, 0.01)
  const waveLife = farthest / world.light + ringLongest(struck) * GRAVITY_WAVE_FADES
  const ringWave = sinceRing > 0 && sinceRing <= waveLife
  // Two that became one send the ringing of the hole they leave, from where they met and at the same speed
  // of light, once a struck hole's wave is gone. It starts as strong as the pair's spiral had grown, which
  // flies on ahead of it until its last arm is past the far corner
  const pairWave = pair.wave * pairUnit
  const mergerWave = !ringWave && pairWave > 0 && sinceMerger >= 0 && sinceMerger <= farthest / world.light + mergerEnd(merged) * mergerUnit
  // Each tone of a struck hole whose wave is out, as the sheet's wave reads it along the equator, its shape times
  // its own ratio of strain to shape (ring_modes.ts): h D / 2 = Q S r_s / 4 for Wobble Size S; the wave of the
  // hole two leave from its table, laid on the main thread once a merger
  if (ringWave) ringForms(struck, equator[0], equator[1], equator[2], equator[3], equator[4], equator[5], composite.ringSheet, 0)
  if (mergerWave) layMergerRows(p, equator)
  composite.mergerOn = mergerWave ? 1 : 0
  composite.mergerStart = merged.start * mergerUnit
  composite.mergerStep = merged.step * mergerUnit
  // A wave's reach on the sheet is its h D / 2 times a shadow radius (waveSheet in space_grid.ts), and its source's
  // size the farther body's orbit, or the horizon of the hole that rings
  composite.pairWave = sinceMerger >= 0 && sinceMerger * world.light > farthest + shadowRadius ? 0 : pairWave * shadowRadius
  composite.pairSource = Math.max(Math.hypot(pair.mainX, pair.mainY), Math.hypot(pair.companionX, pair.companionY)) * pairUnit
  composite.pairFront = mergerWave ? sinceMerger : -1
  composite.pairFrontSoft = state.companionHandover / mergerRing.frequency
  composite.gravityWaveAmplitude = !(ringWave || mergerWave)
    ? 0
    : (mergerWave ? pairWave : state.ringdownAmplitude * shadowRadius / SHADOW_RADII / 4) * shadowRadius
  composite.gravityWaveTime = mergerWave ? sinceMerger : sinceRing
  composite.gravityWaveRadius = shadowRadius / SHADOW_RADII
  // The merger's wave takes over from the pair's over a quarter of a wobble either side of the merger
  composite.gravityWaveHandover = mergerWave ? 0.25 / mergerRing.frequency : 0
  composite.gravityWaveSpeed = world.light
  // Sky Light dims the whole sky together: the stars, the nebula, the cosmic web and the plasma
  composite.backgroundStars = state.skyLight * state.starsBrightness
  // The field's vanishing point, which Sky Center moves the sky's centre toward
  composite.skyVanishX = settings.vanishX
  composite.skyVanishY = settings.vanishY
  composite.nebula = state.skyLight * state.nebula
  // The cosmic web is part of the sky too
  composite.web = state.skyLight * state.cosmicWeb
  composite.webCell = state.cosmicWebCell / 100 * shortSide
  composite.webHole = state.cosmicWebHole / 100 * shortSide
  readSceneColor(composite.webColor, state.cosmicWebColor)
  // The web's galaxies by the stars they held when their light left, while the plasma's wall stands round them
  // and tells how far back each is seen; worked out again only when the age it is seen at moves
  if (composite.web > 0 && state.skyLight * state.plasma > 0 && state.cosmicWebAge !== own.webStarsAge) {
    fillWebStars(composite.webStars, state.cosmicWebAge)
    own.webStarsAge = state.cosmicWebAge
  }
  // The primordial plasma beyond the cosmic web, round the same centre
  composite.plasma = state.skyLight * state.plasma
  composite.plasmaRadius = state.plasmaRadius / 100 * shortSide
  composite.plasmaDepth = state.plasmaDepth / 100 * shortSide
  readSceneColor(composite.plasmaColor, state.plasmaColor)
  readSceneColor(composite.plasmaHot, state.plasmaHotColor)
  readSceneColor(composite.nebulaColor, state.nebulaColor)
  readSceneColor(composite.nebulaColorDeep, state.nebulaColorDeep)
  readSceneColor(composite.nebulaColorCore, state.nebulaColorCore)
  // The sky's clouds are read further along through space by the drift, CSS pixels a second, along the
  // scene's own right and down or, by Drift Follows Camera, along the camera's, kept as the way they have
  // come so the camera's turn moves them on from where they are
  const driftX = -state.nebulaDrift * Math.cos(state.nebulaDriftAngle * DEGREE)
  const driftY = state.nebulaDrift * Math.sin(state.nebulaDriftAngle * DEGREE)
  const driftFollow = state.nebulaDriftFollow
  const driftTurn = composite.turn
  nebulaSpace[0] += (driftX * (1 - driftFollow + driftFollow * driftTurn[0]) + driftY * driftFollow * driftTurn[3]) * dt
  nebulaSpace[1] += (driftX * driftFollow * driftTurn[1] + driftY * (1 - driftFollow + driftFollow * driftTurn[4])) * dt
  nebulaSpace[2] += (driftX * driftFollow * driftTurn[2] + driftY * driftFollow * driftTurn[5]) * dt
  composite.nebulaSpaceX = nebulaSpace[0]
  composite.nebulaSpaceY = nebulaSpace[1]
  composite.nebulaSpaceZ = nebulaSpace[2]
  const starSize = state.starsSize / STAR_SIZE
  composite.starSpread = STAR_SPREAD * starSize * starSize
  readSceneColor(composite.starWarm, state.starsColorWarm)
  readSceneColor(composite.starCool, state.starsColorCool)
  readSceneColor(composite.colorFlash, state.colorFlash)
  readSceneColor(composite.colorLight, state.colorLight)
  readSceneColor(composite.colorDust, state.colorDust)
  readSceneColor(composite.colorTitle, state.colorTitle)
  readSceneColor(composite.colorEmber, state.colorEmber)
  // The blast's jolt of the camera
  const shake = blast.shake
  composite.cameraZoom = cameraZoom
  composite.zoomX = zoomX
  composite.zoomY = zoomY
  // A camera that jumps further than this in a frame has cut, and the trails start afresh
  frame.cutZoom = 1 + state.cameraCutZoom
  // The film look: the shake, the letterbox, the bloom and the grade, laid by its own module (film_look.ts)
  layFilm(composite, frame.bloom, frame.grade, own, state, shake, animationTime, dt, viewportHeight)
}

// The sheet as it is drawn: the flash, its photons, the beams, the field's ring
function laySheetLight (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, sights: Made<Sights, 'sights'>,
  laidSheet: Made<LaidSheet, 'laidSheet'>
): Made<SheetLight, 'sheetLight'> {
  const { own, photonTrace, fieldTrace, frame } = p
  const { shortSide, state } = clocks
  const { planetAt, massShare } = flown
  const { composite } = sights
  const { grid, wellWidth, wellStar } = laidSheet
  // The space grid: the flat one is read through the lens in the composite pass, the sheet is laid
  // over the frame with its well under the black hole
  const gridCell = state.gridCell / 100 * shortSide
  // Grid Zoom shrinks the lensed grid by powers of ten; with the decades only its part after the point,
  // which they draw seamlessly, so the cell never grows back on a track's way between two keys
  const gridZoom = state.gridSkyDecades > 0 ? state.gridSkyZoom - Math.floor(state.gridSkyZoom) : state.gridSkyZoom
  composite.gridPull = state.gridSkyPull * massShare
  readSceneColor(composite.gridColor, state.gridColor)
  composite.gridCell = gridCell * Math.pow(10, -gridZoom)
  composite.gridSide = shortSide
  // The flash on the sheet, which Light Front's band and the photons both run from: its place from the
  // main hole in the plane's units, against the plane's second direction as sheetPoint takes it. It is read
  // from the hole while Front Run is 0 and then held on the sheet: the anchor (where the sheet's fixed point
  // stood from the hole, grid.anchorX/Y) is taken again while the run is 0, while neither draws and when the
  // place changes, and every place fixed on the sheet moves against the hole as its fixed point does
  const flashing = (state.gridSheet > 0 && state.gridFront > 0) || state.gridFrontPhotons > 0
  let flashX = 0
  let flashY = 0
  if (flashing) {
    if (state.gridFrontRun <= 0 || state.gridFrontX !== own.flashPlaceX || state.gridFrontY !== own.flashPlaceY) {
      own.flashAnchorX = grid.anchorX
      own.flashAnchorY = grid.anchorY
      own.flashPlaceX = state.gridFrontX
      own.flashPlaceY = state.gridFrontY
    }
    flashX = state.gridFrontX * grid.throat + grid.anchorX - own.flashAnchorX
    flashY = -state.gridFrontY * grid.throat + grid.anchorY - own.flashAnchorY
  } else {
    own.flashPlaceX = NaN
  }
  // The sheet was laid out before the particles were stepped (above); here is what only its drawing reads
  grid.brightness = state.gridSheet
  // A star's (or a planet's) surface shapes the surface itself, which the photons, the beams and Sheet Marks ride with the
  // lines off too
  grid.star = wellStar
  // The medium all the light on the sheet runs in, one for Light Front, the photons and Light Path
  // (light_front.ts, LightMedium): its field, the floor a star's surface sets, and the spin whose equator the
  // sheet is, signed the way matter on the sheet goes round
  const medium = grid.medium
  medium.strength = state.gridFrontStrength
  medium.zone = state.gridFrontField
  medium.even = state.gridFrontFieldEven
  medium.star = wellStar >= 1 ? wellStar : 0
  medium.spin = grid.spin * grid.spinSense
  if (state.gridSheet > 0) {
    grid.lineWidth = state.gridLine
    grid.lineScale = state.gridLineNear
    grid.clearFrom = state.gridClearing
    grid.clearTo = state.gridClearingEdge
    grid.rings = state.gridRings
    grid.spokes = state.gridSpokes
    grid.ringSpacing = state.gridRingSpacing
    grid.lensed = state.gridLensed
    grid.throatGlow = state.gridThroatGlow
    grid.body = planetAt > 0 ? Math.max(planetAt / wellWidth, 1) : 0
    grid.throatCurve = state.gridThroatCurve
    grid.light = state.gridLight
    grid.lightReach = state.gridLightReach
    readSceneColor(grid.lightColor, state.gridLightColor)
    grid.front = state.gridFront
    if (state.gridFront > 0) {
      grid.frontX = flashX
      grid.frontY = flashY
      grid.frontRun = state.gridFrontRun
      const width = state.gridFrontWidth
      const lead = state.gridFrontLead
      grid.frontLead = width * lead
      grid.frontTail = width * (1 - lead)
      grid.frontGhost = state.gridFrontGhost
      grid.frontPulses = Math.round(state.gridFrontPulses)
      grid.frontPulseGap = state.gridFrontPulseGap
      readSceneColor(grid.frontColor, state.gridFrontColor)
      readSceneColor(grid.frontGhostColor, state.gridFrontGhostColor)
    }
  }
  // The flash's distance from the main hole Light Front's field is solved for (layFlash in
  // particle_renderer.ts). Round a spin at the real strength the field is laid from Kerr's rays (solveKerrField,
  // sheet_light.ts), 75 to 103 ms a solve, and is held as the photons' trace is (followFlash): while the
  // flash's distance keeps moving it stays as last solved, read about the flash where it now is, and is solved
  // again the first frame the distance stands still. The medium's march, 3 to 6 ms, follows every frame.
  // This is a cut for frame time, taken on 10.12.2026 by the operator's standing word (a decision is taken as
  // recommended). What it leaves out: while a hole is dragged after the flash, or the flash moves, the light's
  // delay round the hole is the one of the distance last solved, so the front's bend behind the hole lags the
  // motion. Where it stops holding: any frame whose flash distance moved since the last, round a spin along
  // the sheet's normal at Light Strength 1 with no Light Field, worst near the hole, where the delay changes
  // fastest with the distance. What nature's law would cost: a solve each such frame, some 90 ms of the main
  // thread a frame
  const flashDistance = Math.hypot(flashX, flashY) / Math.max(grid.throat, 1e-6)
  const kerrField = mediumKerr(medium)
  followFlash(fieldTrace, flashDistance, 0, kerrField && state.gridSheet > 0 && state.gridFront > 0 && grid.throat > 0 ? state.gridFrontRun : 0)
  grid.frontSolve = kerrField && !Number.isNaN(fieldTrace.x) ? fieldTrace.x : flashDistance
  // The flash's photons (photons.ts), at the flash's place and run, riding the sheet as its lit lines do
  const photons = frame.photons
  photons.brightness = state.gridFrontPhotons
  // A frame with no photons, or a sheet with no throat, starts their trace afresh
  followFlash(photonTrace, flashX / Math.max(grid.throat, 1e-6), flashY / Math.max(grid.throat, 1e-6),
    state.gridFrontPhotons > 0 && grid.throat > 0 ? state.gridFrontRun : 0, medium)
  if (state.gridFrontPhotons > 0) {
    photons.count = state.gridPhotonCount
    photons.x = photonTrace.lastX
    photons.y = photonTrace.lastY
    photons.traceX = photonTrace.x
    photons.traceY = photonTrace.y
    photons.spin = medium.spin
    copyMedium(photons.medium, photonTrace.medium)
    photons.run = state.gridFrontRun
    photons.trail = state.gridPhotonTrail
    photons.width = state.gridPhotonWidth
    photons.fade = state.gridPhotonFade
    readSceneColor(photons.color, state.gridPhotonColor)
  }
  // The sheet's waves, which the grid program draws and the particles and photons on the sheet ride, from the sky's
  // Sheet Beams (beams.ts): two beams along the dented surface, one near the well and one far, at one pace
  const beams = frame.beams
  beams.brightness = grid.throat > 0 ? state.gridBeams : 0
  if (beams.brightness > 0) {
    beams.count = 2
    beams.x = 0
    beams.y = 0
    beams.traceX = 0
    beams.traceY = 0
    beams.run = state.gridBeamRun
    beams.trail = state.gridBeamTrail
    beams.width = state.gridBeamWidth
    beams.fade = state.gridBeamFade
    const depth = grid.depth / grid.throat
    const rim = grid.span / Math.max(grid.throat, 0.000001)
    const scale = spaceScale(grid.wellWidth)
    if (beams.start !== state.gridBeamX || beams.near !== state.gridBeamNear || beams.far !== state.gridBeamFar || beams.depth !== depth || beams.star !== grid.star ||
      beams.shape !== grid.shape || beams.rim !== rim || beams.scale !== scale || beams.spin !== grid.spin) {
      beams.start = state.gridBeamX
      beams.near = state.gridBeamNear
      beams.far = state.gridBeamFar
      beams.depth = depth
      beams.star = grid.star
      beams.shape = grid.shape
      beams.rim = rim
      beams.scale = scale
      beams.spin = grid.spin
      beams.version++
    }
    readSceneColor(beams.color, state.gridBeamColor)
  }
  // The dashed circle where Light Front's field for light ends (field_ring.ts), white at Field Line
  const ring = frame.fieldRing
  ring.brightness = grid.throat > 0 && state.gridFrontField > 0 ? state.gridFrontFieldLine : 0
  if (ring.brightness > 0) {
    ring.count = state.gridFrontFieldDashes
    ring.x = 0
    ring.y = 0
    ring.traceX = 0
    ring.traceY = 0
    const dash = state.gridFrontFieldDash * 2 * Math.PI * state.gridFrontField / state.gridFrontFieldDashes
    ring.run = dash
    ring.trail = dash
    ring.width = state.gridFrontFieldWidth
    ring.fade = 1
    if (ring.radius !== state.gridFrontField) {
      ring.radius = state.gridFrontField
      ring.version++
    }
    readSceneColor(ring.color, state.gridFrontFieldColor)
  }
  const record = p.made.sheetLight
  record.ring = ring
  return record as Made<SheetLight, 'sheetLight'>
}

// Sheet Marks, the sheet's waves, and the lattice
function layMarksAndLattice (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'flown'>,
  camera: Made<Camera, 'camera'>, swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>,
  laidSheet: Made<LaidSheet, 'laidSheet'>, sheetLight: Made<SheetLight, 'sheetLight'>
): void {
  const { own, jetPair, marksView, marksWork, starTurn, settings, world, pose, frame } = p
  const { magnetosphere } = p.handed
  const { shortSide, dt, state } = clocks
  const { ownTilt, ownAxis, shadowRadius } = twoHoles
  const { horizon, planetAt, starSeen, companionRadius } = flown
  const { pivot, sceneRight, sceneUp, sceneToward, spin } = camera
  const { spinLength } = swirls
  const { composite } = sights
  const { grid, wellWidth, marked } = laidSheet
  const { ring } = sheetLight
  // Sheet Marks (sheet_marks.ts): the traced path of light and its twin, the spin's axis, the drag's rings,
  // the magnetic field's lines
  if (marked) {
    marksView.shadow = horizon
    marksView.light = world.light
    marksView.wellWidth = wellWidth
    // The drag: the spin's axis times Frame Drag, and the spin the rings turn at Kerr's rate for, while the
    // hole pulls (Frame Drag's gate)
    const dragAxis = spin > 0 && settings.gravityStrength > 0 ? state.frameDrag / spinLength : 0
    marksView.dragX = sceneRight * dragAxis
    marksView.dragY = -sceneUp * dragAxis
    marksView.dragZ = -sceneToward * dragAxis
    marksView.spin = spin
    // The axis the spin turns about, or Spin Tilt and Spin Axis while there is none
    marksView.spinning = spinLength > 0
    if (spinLength > 0) {
      marksView.axisX = sceneRight / spinLength
      marksView.axisY = -sceneUp / spinLength
      marksView.axisZ = -sceneToward / spinLength
    } else {
      marksView.axisX = -Math.sin(ownTilt) * Math.sin(ownAxis)
      marksView.axisY = -Math.sin(ownTilt) * Math.cos(ownAxis)
      marksView.axisZ = -Math.cos(ownTilt)
    }
    // The body a line behind it hides in: the shadow, a neutron star's surface or a planet's
    marksView.body = Math.max(state.neutronStar > 0 ? Math.max(state.neutronSurface, 1) : 1, planetAt)
    marksView.dt = dt
    // The jets' field's lines, read off the table the step reads, at its snapshot and its spins: about
    // the swirl's axis, the way the disc turns, in the hole's gravitational radii
    marksView.fieldX = settings.swirlX * settings.orbitSense
    marksView.fieldY = settings.swirlY * settings.orbitSense
    marksView.fieldZ = settings.swirlZ * settings.orbitSense
    marksView.jet = settings.jetField
    marksView.jetLow = jetPair.low
    marksView.jetHigh = jetPair.high
    marksView.jetMix = jetPair.mix
    marksView.jetSlice = settings.jetField ? jetSlice(settings.jetField, own.fieldTime) : 0
    marksView.gravitational = 0.5 * settings.holeMass / SHADOW_RADII
    marksView.jetShape = state.jetShape
    // A neutron star's dipole: its magnetic north pole and the meridian that has turned with it, in the
    // scene's coordinates, made as the composite's face makes them (starFrame) from the same axis and a
    // meridian that stood toward the scene's right, so its loops stand on the caps the face draws; how deep
    // the star is; the field at its pole over the field that resonates with its light, and that light's
    // colour as the screen shows it, a black body at its pole's heat at its brightest channel's full
    if (state.neutronStar > 0) {
      let toward = Math.cos(ownTilt)
      let right = -Math.sin(ownTilt) * Math.sin(ownAxis)
      let up = Math.sin(ownTilt) * Math.cos(ownAxis)
      if (spinLength > 0) {
        right = sceneRight / spinLength
        up = sceneUp / spinLength
        toward = sceneToward / spinLength
      }
      starFrame(right, up, toward, 1, 0, 0, own.neutronTurned, state.neutronTilt * DEGREE, starTurn)
      marksView.meridianX = starTurn[0]
      marksView.meridianY = -starTurn[1]
      marksView.meridianZ = -starTurn[2]
      marksView.magnetX = starTurn[3]
      marksView.magnetY = -starTurn[4]
      marksView.magnetZ = -starTurn[5]
      marksView.starDepth = surfaceDepth(starSeen)
      marksView.magnetosphere = magnetosphere
      const poleKelvin = state.neutronHeat
      marksView.resonance = resonantField(state.neutronField, poleKelvin)
      const loop = blackBodyLight(poleKelvin, marksView.loopColor)
      const brightest = Math.max(loop.r, loop.g, loop.b, 1e-30)
      loop.r = (loop.r / brightest) ** SCREEN_ROOT
      loop.g = (loop.g / brightest) ** SCREEN_ROOT
      loop.b = (loop.b / brightest) ** SCREEN_ROOT
    }
  }
  layMarks(frame.marks, state, grid, marksView, marksWork)
  if (state.gridSheet > 0 || (settings.ride > 0 && state.gridRideWave > 0) || state.gridFrontPhotons > 0 || state.gridBeams > 0 || ring.brightness > 0 || marked) waveSheet(grid, composite)

  // The lattice stands in the scene around the black hole and is seen by the camera. Its cells are counted
  // in the hole's full radius, so it is there before the hole forms; the pull grows with the hole
  const lattice = frame.lattice
  lattice.brightness = state.gridLattice
  if (state.gridLattice > 0) {
    const worldPerPixel = pivot / settings.focal
    lattice.turn.set(pose)
    lattice.holeX = settings.holeWorldX
    lattice.holeY = settings.holeWorldY
    lattice.holeZ = settings.holeWorldZ
    lattice.companionX = settings.companionWorldX
    lattice.companionY = settings.companionWorldY
    lattice.companionZ = settings.companionWorldZ
    // With no black hole the cells are measured from a shadow that is a share of the short side
    const unit = (shadowRadius > 0 ? shadowRadius : state.gridLatticeUnit * shortSide) * worldPerPixel
    lattice.cell = state.gridLatticeCell * unit
    // No farther than its lines go
    lattice.reach = state.gridLatticeReach * lattice.cell
    lattice.fadeFrom = (1 - state.gridLatticeFade) * lattice.reach
    lattice.warp = state.gridLatticeWarp
    lattice.edge = horizon * worldPerPixel
    lattice.companionEdge = companionRadius * worldPerPixel
    lattice.anchorX = latticeAnchor(lattice.holeX, lattice.cell)
    lattice.anchorY = latticeAnchor(lattice.holeY, lattice.cell)
    lattice.anchorZ = latticeAnchor(lattice.holeZ - pivot, lattice.cell)
    // Line n across lies n less its anchor cells from the hole, and one past the reach is not lit
    const reachCells = state.gridLatticeReach
    lattice.lines = Math.min(LATTICE_LINES_PER_SIDE, Math.floor(reachCells + Math.max(lattice.anchorX, lattice.anchorY, lattice.anchorZ)))
    lattice.pivot = pivot
    lattice.focal = settings.focal
    lattice.vanishX = settings.vanishX
    lattice.vanishY = settings.vanishY
    // The lines fade out as they come nearer the camera than a share of the distance to that point
    lattice.near = pivot * state.gridLatticeNear
    lattice.gone = lattice.near * state.gridLatticeNearEdge
    lattice.farthest = state.gridLatticeFar
    lattice.lineWidth = state.gridLatticeLine
    lattice.gain = state.gridLatticeGain
  }
}
