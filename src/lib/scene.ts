// The scene apart from the page: the particle field, the black hole, what plays on its clocks (the
// supernova, the ringdown, the title) and the renderer, advanced
// one frame at a time. The page calls `advance` from its animation loop with the time that really passed;
// a film (film_render.ts) calls it in a plain loop with a fixed step. Everything a frame depends on arrives
// in SceneInput, so the scene reads no store and no window, and with the same seed and the same inputs it
// draws the same frames.
import {
  createParticleField, copyStepSettings, createPaletteSampler, createStepSettings, setParticleCount, type SpawnSettings, type StepSettings, countField,
  fieldAsked, syncSpawn, layHolePulls, layHoleSwirl, type HolePulls, type HoleSwirls, layFieldOrbit
} from './particle_simulation'
import { layNewbornPast } from './orbit_age'
import {
  NEAR_DEPTH, POSE_SLOTS, focalOf, pivotOf, meridianLongitude, layCamera, layHolesSeen, spinsAtHoles, createCarried,
  type HoleCarried, type HoleStood, type SpinsAtHoles, layZoom, type Zoomed, cutZoomOf, holeOnScreen,
  holeHeadingFor, type CameraOwn, type HoleOnScreen
} from './camera_pose'
import { LEAST_MARGIN } from './step_bounds'
import { rayImageTable } from './ray_image'
import { lightTimeComing, lightTimeTable } from './light_time'
import { createHoleLens, createRingSought, layHoleLens } from './hole_lens'
import { massCamera, massEinstein, layStead } from './hole_stead'
import { starFrame, turnNeutron } from './star_surface'
import { heatScale, layFlightTint } from './shift_light'
import { PAIR_ROW, layCameraClimb } from './pair_metric'
import {
  copyFrameSettings, createParticleRenderer, dropRendererPrograms, filmProgramsTotal, rendererProgramsCount, rendererProgramsDone, rendererProgramsTotal, startRendererPrograms,
  markSent, noVariants, programsTaken, startVariantsAhead, trailRate, variantsDone, variantsTotal, type CompositeCopy,
  type CompositeSettings, type FrameCopy, type FrameInput, type TitleCopy, type TitleSettings, type FilmPrograms, type ParticleRenderer, type RendererCopy,
  type RendererPrograms, type SecondDrawn, type VariantBuilds
} from './particle_renderer'
import { matchState, secondScale } from './second_view'
import { PLACE_WORK } from './field_feedback'
import { layMoment, tellMoment, type SceneMoment } from './scene_moment'
import { copyState, putState, type StateCopy } from './state_copy'
import type { StateNames } from './state_file'
import { blastCrossing, blastReach, createBlastFrame, sampleBlast, layBlastSweep, layBlastSeen, layBlastWaves } from './blast'
import { getRingdownTiming, type RingdownTiming } from './ringdown'
import { createStartSeen, layStart, startPlaceFor, type StartSeen, type StartSettings } from './start_sight'
import { cameraVelocity, layCameraMotion, layMotionLens, motionPlace, type CameraRates } from './camera_motion'
import { CAMERA_WAVE_FLOATS, layCameraWave } from './camera_wave'
import { RING_TERM_FLOATS, RING_TONES, createRing, layRinging, layHoleRing } from './ring_modes'
import { createMergerFits, type MergerPhases } from './merger_fits'
import { MERGER_ROWS, MERGER_SAMPLES, createMergerRing, ringMerger, type Ringings, layGravityWaves } from './merger_ring'
import { createTitleLife, layTitle, sampleTitle } from './title_life'
import { layWhiteHole } from './composite_show'
import type { SimulationSettings } from './simulation_presets'
import { locateHole, stepSpring, type Spring2D, aimHole, standHole } from './black_hole_motion'
import type { TitleSprite } from './title_sprite'
import { clearRingEnergy, createRingEnergy, stepRingEnergy, ringKeep, RING_REACH, layRing } from './ring_energy'
import { laySheetBeforeStep, sheetDrawn, type SheetLaid, layGridSky, waveRidden } from './space_grid'
import { createPhotonSettings } from './photon_program'
import { createPhotonTrace, laySheetFlash } from './photons'
import { createBeamSettings, layBeams } from './beams'
import { createMarksView, createMarksWork, createSheetMarks, layMarks, layMarksView } from './sheet_marks'
import type { Magnetosphere } from './magnetosphere'
import type { Remnant } from './remnant_fit'
import type { SmaaTables } from './screen_pass'
import { createFieldRingSettings, layFieldRing } from './field_ring'
import { createLatticeSettings, layLattice } from './space_lattice'
import { FLOW_KEYS, createFlowSettings, resetFlow, layFlows } from './flows'
import { lightAtDepth, restingFlight, stepFlight } from './base_speed'
import {
  clearOrbiters, copyOrbitTuning, createOrbitTuning, createOrbiters, createStarBodies, stepTheStars, type OrbitTuning, type Orbiters, type StarBody
} from './orbiters'
import { STAR_TABLE } from './tidal_debris'
import { carryNone, createPair, tiltPlane, KICK_NONE, layPairTime, stepTwoHoles, type Pair, type TwoHoles, layKick, seeSpins, stepHoleMotion } from './companion'
import { PAIR_CLOCK } from './pair_clock'
import { createPairRaysLaid, layPairRays } from './pair_rays'
import { createBeside, layPairBends, pairStood, secondCarriedTo } from './pair_sight'
import { clearStarSystem, createStarDraw, createStarSystem, createSystemHoles, moveStarSystem, type StarSystem, type SystemHoles } from './system_motion'
import { createSystemFrame, layStarSystem, measureBeams, type NeutronSky, type SystemFrame } from './system_light'
import type { PlanetSky } from './planet_turn'
import { FAR_CAMERA, createRingRatio, einsteinRadius, layLensFronts, layLensSeen, layHorizonGrids, layLensTrace, layStretch } from './lens_trace'
import { DEGREE, LAST_ORBIT, LIGHT_KM_S, SHADOW_RADII, createWorld, stepFrameClock, type FrameClock, layHorizon } from './units'
import { layDustEcho } from './blast_echo'
import { createBlastDust, layBlastDust } from './blast_dust'
import { createSupernovaLaid, laySupernova } from './supernova'
import { layDonors } from './donor'
import { SYSTEM_MOST, globeAlone, readStarSystem } from './star_system'
import { laySun } from './sun'
import { carryCamera, createEarthFrame, layEarth, layGlobeUnderHand, layUnderHand, rideRow, standEarth, type GroundUnderHand } from './earth'
import type { EarthPainter } from './earth_painter'
import { discHeatPeak } from './disc_heat'
import { createShadowShape, updateShadowShape, type ShadowShape } from './kerr_shadow'
import { createStreams, seedStreams } from './random'
import { createSceneColor, readSceneColor } from './scene_color'
import { WEB_STARS } from './cosmic_clock'
import { createGrade } from './grade'
import { createPhoto, layFilm, layPhoto } from './film_look'
import type { ShapeTable } from './shape_spec'
import { createShapeStep, layShape } from './step_shape'
import { settingsPrograms } from './scene_programs'
import { STEP_NONE, stepGatesOf } from './step_gates'
import { layStepSystem } from './step_system_rows'
import { createShapeLibrary, hasShape, keepShape, shapeFor } from './shape_library'
import { measureScene, type SceneMeasure } from './scene_measure'
import { layTracedDisc } from './disc_trace'
import { STAR_SPREAD, laySky } from './composite_sky'
import { layBall, sortByCentre } from './centre'
import { createGalaxyFrame, layGalaxy } from './galaxy'
import { createMeetingFrame, layMeeting } from './galaxies_meet'
import { createClusterFrame, layCluster } from './star_cluster'
import { createFallLaid, layFall } from './falling_camera'
export type { TitleSprite } from './title_sprite'
export type { SceneMeasure } from './scene_measure'

// The black body at Disc Temperature, which the heat scale of a disc's gas is worked out in
const heatScratch = createSceneColor()

// What one frame is drawn from. The page fills it from its stores, a film from its own values
export interface SceneInput {
  settings: SimulationSettings
  reducedMotion: boolean
  // The viewer's tilt of a phone (device_tilt.ts), each way -1..1; zero in a render and wherever none is fed
  tilt: ViewerTilt
  // The settings are a film's, whose keys say where the hole is: it stands at Position X and Y in every frame. The page's
  // goes there on its spring, and so does one a hand carries over a film played in the page's scene
  filmed: boolean
  // How fast a film's keys move its camera, by which it is seen in motion (Speed Seen). Left out, Auto Orbit alone
  // and a flight round the Earth move it: a hand that turns the page's camera is a way of looking
  cameraPace?: Readonly<CameraRates>
  // Whether the camera's own motion is kept out of the particles' trails (the page's own scene with Camera Trails off); a
  // film never says so
  steadyTrails?: boolean
  // Whether newborn go up with no past, the field settling in the frames shown: Settle Field First off, or a film's
  // "settle": false
  unsettled?: boolean
  // Whether the frame moves the matter and leaves its picture out (FrameInput.matterAlone): one a render's walk takes to the
  // frame a part of the film begins at (film_walk.ts)
  matterAlone?: boolean
  // A second camera on the same matter and the window it is seen in (second_view.ts): a film's "inset"; none on the page
  second?: SecondInput | null
}

// What the second view of a frame is drawn from: the input of its own camera, the window's middle and sides, shares of the
// picture, whether its trails are being laid (`drawn`), which begins before it is seen, and whether it is seen (`shown`)
export interface SecondInput extends SceneInput {
  x: number
  y: number
  width: number
  height: number
  drawn: boolean
  shown: boolean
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
  // The second view's parts its numbers are of; null while there was none
  second: SceneParts | null
  bytes: number
}

/** Where a frame laid its zoom, CSS pixels: what layZoom (camera_pose.ts) was handed and what it laid */
export interface ZoomSeen {
  // The zoom as drawn: the Zoom setting times a blast's punch
  zoom: number
  // The zoom's fixed point
  x: number
  y: number
  // What the zoom holds still while the camera looks nowhere: the hole, a pair's centre, or round the Earth the picture's middle
  centreX: number
  centreY: number
  // The shadow's radius before the zoom, the length Pan X and Pan Y count in
  radius: number
  width: number
  height: number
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
  // Device pixels of the canvas a CSS pixel: under pixelRatio where the picture is drawn finer than the canvas
  screenRatio: number
  // Seconds the scene has run
  time: number
  // Readouts of the last frame: flight speed, ringdown wobble
  readonly speed: number
  readonly ringdown: number
  // The degrees Auto Orbit has turned the camera on top of Orbit Angle, which the scene carries and no setting holds
  readonly spun: number
  // Where the last frame drew the main hole on the screen and its shadow's radius there, CSS pixels, into
  // `out` (holeOnScreen of camera_pose.ts): the place a pointer grabs it, at every pose of the camera. Radius 0
  // while no hole is seen. Asked by the page's pointer between frames, never by a frame
  seeHole: (out: HoleOnScreen) => void
  // Where the last frame laid its zoom, CSS pixels, into `out`: what a wheel or a drag of the picture reads to
  // hold a point of it under the pointer (camera_hand.ts). Asked by the page's pointer between frames
  seeZoom: (out: ZoomSeen) => void
  // How the ground goes under a hand at (`x`, `y`) on the screen, CSS pixels, into `out` (layUnderHand of earth.ts); false where the camera
  // neither flies round the Earth nor circles a globe that stands at the centre with no hole
  seeGround: (x: number, y: number, out: GroundUnderHand) => boolean
  // The place the hole's spring heads for (pointer) to be drawn at (`x`, `y`) on the screen, CSS pixels, into
  // `out`, through the camera of the last frame (holeHeadingFor of camera_pose.ts): a hand carrying the hole
  // keeps it under the pointer, moving it in its own plane, however the camera has turned
  headHoleFor: (x: number, y: number, out: { x: number, y: number }) => void
  // The Distance, main hole radii, and the Orbit Phase, degrees, that put the second hole at (`x`, `y`) on the
  // screen, CSS pixels, and the gap that leaves between the two, into `out`, through the camera and the pair of
  // the last frame (secondCarriedTo of pair_sight.ts): a hand carrying it keeps it under the pointer in the
  // pair's own plane. False while there is no such place: no second hole apart from the main one, or the plane
  // edge on to the pointer
  placeSecondFor: (x: number, y: number, out: { distance: number, phase: number, gap: number }) => boolean
  // Where the camera of the last frame shows the disc the flight of `start` begins in, CSS pixels, into `out` (layStart
  // of start_sight.ts), and the Spawn X and Spawn Y the screen's (`x`, `y`) shows on that disc's plane (startPlaceFor),
  // false where it shows none: the mark of the start and the hand that drags it
  seeStart: (out: StartSeen, start: StartSettings) => void
  placeStartFor: (x: number, y: number, farZ: number, out: { x: number, y: number }) => boolean
  // Whether the renderer is up: false while the WebGL context is lost, and while the driver still compiles
  // the programs, which it does on threads of its own while the page goes on (startRendererPrograms). The
  // renderer is made the first time this is asked after they are done; with `wait` it is made now, waiting
  // for what is left, and from then on its every frame is whole, waiting for the program of any part it
  // shows (drawWhole). A film's render waits, and so does advance(); drawIdle() does not
  ready: (wait?: boolean) => boolean
  // Hands a scene made to start later (createScene's `later`) its programs, those of the settings of `from`; nothing for
  // one that has started
  begin: (from: SceneInput) => void
  // True while the programs compile, until ready() makes the renderer
  starting: () => boolean
  // While they compile, how many the driver has finished and of how many, for the line the page shows
  // meanwhile (scene_loading.tsx); null once the renderer is made, or with no context
  programsCount: () => { done: number, total: number } | null
  // True when the programs did not build: the page can show nothing
  failed: () => boolean
  // Lets the driver compile, while the scene runs, the small programs made only when an effect first turns on
  // (the renderer's prepare; the large ones start with the first frame that wants them): true once every one is
  // started, and true with no renderer to ask. The page asks once the scene is up, and again until it is told true
  prepare: () => boolean
  // The view in CSS pixels, and how many device pixels the picture is drawn at for each, `screenRatio` those of the
  // canvas: a picture finer than it is brought down to it, light averaged (screen_pass.ts). Returns whether any changed
  resize: (width: number, height: number, pixelRatio: number, force?: boolean, screenRatio?: number) => boolean
  // Whether the picture is smoothed as it is put on the canvas (Antialiasing): SMAA, once its tables come, read by the
  // page (smaa_load.ts). A film leaves it off: its frames are its own at any viewer's
  setSmooth: (smooth: boolean) => void
  setSmaaTables: (tables: SmaaTables) => void
  // Takes the title's words as a sprite (title_sprite.ts), drawn by the page or a film (title_draw.ts) for this
  // view's width and pixel ratio: the scene reads no document and waits for no face. They are the title from
  // the next frame on, and until some come there is none. The page hands them over at a frame; a film draws
  // them before its first frame and changes them at a key of its track
  useTitle: (sprite: TitleSprite) => void
  // Takes a planet's map (planet_map.ts), read by the page or a film before a planet is shown: the scene reads
  // no network. Until one comes the planet is the ocean's blue
  setPlanetMap: (map: TexImageSource) => void
  // Takes who paints the Earth (earth_painter.ts), once it has the maps of the place shown: until then there is no Earth
  setEarth: (painter: EarthPainter) => void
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
  // Takes the places of a shape of the field as it is written (shape_table.ts), made by the page or a film
  // before the shape shows; null for a text that is no shape, which is the field. A shape the scene has no
  // places for yet keeps the last one its slot showed. The scene keeps the last SHAPE_LIBRARY (shape_library.ts) it was given;
  // one `kept` (a film's, made before its first frame and never again) it keeps for its life
  setShape: (written: string, table: ShapeTable | null, kept?: boolean) => void
  // Whether the scene has the places of a shape as it is written
  hasShape: (written: string) => boolean
  // Starts again with a fresh particle field
  restart: (input: SceneInput) => void
  // The moment the scene stands at as plain JSON (scene_moment.ts), and such a moment laid into the scene just started again
  // (`restart`) under the settings it was told with, before its next step: false, with nothing laid, where it is none of
  // this scene's. The page's alone: a film's copies are save's
  tellMoment: () => SceneMoment
  layMoment: (moment: SceneMoment, input: SceneInput) => boolean
  // Makes the field alone anew: its newborn come with the next frame, or by settle
  renewField: () => void
  // Puts the black hole at its resting place
  placeHole: (input: SceneInput) => void
  // Makes every later random draw repeat for this seed
  reseed: (seed: number) => void
  // Advances by `dt` seconds of the scene's time, and draws. With `present` false the step goes into the
  // scene's trails only and nothing is shown: a film's extra step between two frames. Newborn the frame
  // finds are carried through the whole of their past first (settleSteps in particle_simulation.ts). `filmSeconds`: the
  // seconds of the film the step holds, where its speed makes them other than the scene's; the camera leans by them
  advance: (dt: number, input: SceneInput, present?: boolean, filmSeconds?: number) => void
  // The steps of the newborn's past still to run before the field may move on: those of a past begun, or,
  // while newborn wait to go up (the field made, grown or sent again to a restored context, by `settings`
  // when given), at least 1, and while they are placed on the main thread one more for each still to place. 0
  // once every particle is through its past, and with no renderer
  past: (settings?: SceneInput['settings']) => number
  // Whether the field these settings ask for waits for its step's program, the scene drawn without it meanwhile
  fieldComing: (settings: SceneInput['settings']) => boolean
  // How many parts the last frame left out while the driver compiled their programs (the renderer's
  // compiling): 0 once the page's frame shows every part its settings turn on. Before the renderer is made, the
  // programs it waits for that the driver still compiles, so a page that draws nothing yet never reads 0 (bench.mjs
  // page counted the frames of a page still compiling so, 15.12.2026); 0 with no context
  compiling: () => number
  // How many programs a frame drawn whole may take that the driver still compiles: the renderer's own while it is
  // not made, then those an effect builds on first use, every one started by the call (the renderer's waiting).
  // A film's render asks until it is 0 before it asks ready(true), so no frame waits for the driver; 0 with no
  // context
  waiting: () => number
  // The programs a film's frames take beside every scene's own (film_programs.ts), which waiting then starts and counts,
  // and no other
  expect: (programs: FilmPrograms) => void
  // How many programs the driver has made of all a film waits for, the renderer's own and the film's (expect). The
  // composite's variants of the second are started with the first, the rest once the renderer is made. Asked as
  // `waiting` is, which it calls
  programs: () => { done: number, total: number }
  // The steps of the past under way in all, for how much of it is left; 0 while none is
  pastSpan: () => number
  // A frame with no time in it that only carries the newborn on through their past, as much of it as the
  // card does in about a frame, and shows nothing: the page calls it while past() is above 0, so it stays
  // live through a past of minutes. The steps and their numbers are those advance() would take at once, so
  // the field the past ends in is the same. Newborn placed on the main thread before their past are placed
  // for `work` of it at most (PLACE_WORK where none is given, field_feedback.ts), which placeSpent() then
  // tells how much of was spent, so a caller with a clock sizes the next; `gap` is how long its last such frame
  // took by that clock (ms, 0 with none), by which a slice that held the card for frames sizes the next
  // (paceReady in field_feedback.ts). Returns past()
  settle: (input: SceneInput, work?: number, gap?: number) => number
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
  // What a copy keeps by reference and a file of it goes by the name of (copy_file.ts); and the second view opened, as the
  // first frame that asks for one opens it, for a copy that holds its numbers
  readonly names: StateNames
  openSecond: (input: SceneInput) => void
  // Moves the camera's memory of the step before by a turn no step made, `yaw` and `pitch` degrees: a
  // viewer's turn of a film that differs from the one a copy put back was taken under (film_render.ts,
  // load). The next step's strokes then start where its particles were seen through the camera as it now
  // turns, and its bank leans into none of the difference, as for a camera turned so since the first frame.
  // Before the first step there is no turn, and none is moved
  turnBefore: (yaw: number, pitch: number) => void
  // The scene's state in numbers, as its last step left it (scene_measure.ts): the world's lengths and its
  // speed of light, the pair, each orbiting star, and the field, whose distances from the main hole are
  // counted in bins from `from` to `to` Schwarzschild radii (1 to 10 000 unless given); with `light`, a patch
  // of device pixels (x, y, width, height from the top left), the trails' mean light there. Asked for on
  // demand and never by a frame: it makes its answer anew and reads the field's records back from the card,
  // and the trails' light when asked, which waits for the card
  measure: (from?: number, to?: number, light?: readonly [number, number, number, number]) => SceneMeasure
  // The star system as its last step left it (system_motion.ts): the list it was laid from, as written, and what took
  // each body of it, by its place there. It costs nothing to read, so the panel asks it now and then; no frame does
  readonly system: Readonly<Pick<StarSystem, 'written' | 'taken'>>
  // The brightest light the trails hold as the last step left them, in linear light (the renderer's
  // brightest), which a paused film's tail is told by: read back from the card on demand, never by a frame.
  // Null with no renderer, and until the pass's program is built, which the first ask starts
  brightest: () => number | null
  loseContext: () => void
  restoreContext: (input: SceneInput) => void
  dispose: () => void
}

// The subsystems of the scene that draw random numbers on the main thread, each a generator of its own seeded
// from the scene's seed and this name (createStreams): the field's births, their colours from the palette, the
// stars' orbits and the stars' colours. A name changed redraws its subsystem for every seed
const SCENE_STREAMS = ['field', 'fieldColours', 'stars', 'starColours'] as const

// The scene's own objects, made once with it: what it carries from one step to the next and what each frame
// writes into, which createScene keeps by name and the stages of advance are handed whole
function createSceneParts (seed: number, input: SceneInput) {
  // What the scene is handed, and keeps for a renderer made later (a restored context's too): the title's
  // words, a planet's map. A neutron star's twisted magnetosphere, the main thread's: handed to Sheet Marks each
  // frame, never kept in a copy of the scene (save), so a seek to a frame from before it came does not lose it.
  // The surrogate of the hole two leave (remnant_fit.ts) and the merger's phases (merger_attach.ts), the main
  // thread's, and no part of a copy either
  const handed = {
    // Whether the picture is smoothed on its way to the canvas, and what that takes
    smooth: false,
    smaaTables: null as SmaaTables | null,
    titleSprite: null as TitleSprite | null,
    planetMap: null as TexImageSource | null,
    // Who paints the Earth: the page's one, or a film's, one for each place it shows
    earths: [] as EarthPainter[],
    magnetosphere: null as Magnetosphere | null,
    remnant: null as Remnant | null,
    mergerPhases: null as MergerPhases | null
  }
  // The numbers the scene carries from one step to the next on the main thread, each a field of this one
  // object, which a copy of the scene takes whole (carried, save): a number one step leaves for a later one is a
  // field here, or a film's seek brings it back as it was last, not as it was at the copy's frame; one that runs up with time
  // is entered in scene_moment.ts too, or a copied view starts it from nought
  const own = {
    // Seconds the scene has run; the flight's speed and the ringdown's wobble its last frame read (the Scene's
    // time, speed and ringdown are these). The flight is the one the first field was made at, 0, until the
    // first step works it out
    time: 0,
    speed: 0,
    ringdown: 0,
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
    // How far the blast's matter front had run at the field's last step, seconds of light (NaN before one), where its
    // sweep of the next starts (layBlastSweep)
    matterRun: NaN,
    undertoneLead: 0,
    // How far the neutron star has turned, in radians: its turns a second, run up on the scene's clock
    neutronTurned: 0,
    // What the neighbour stars' gas has run (DonorsOwn in donor.ts)
    donorFlown: 0,
    donorSaw: 0,
    donorRun: new Float64Array(SYSTEM_MOST).fill(-1),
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
  // How far the nebula's two shells have turned past the camera, a quaternion each (nebulaDrifted in composite_sky.ts)
  const nebulaTurn = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1)
  // The particles as they are born; once sent to the graphics card they are stepped there
  const field = createParticleField()
  const orbiters = createOrbiters(streams.stars, streams.starColours)
  const orbitTuning = createOrbitTuning(input.settings)
  // Star Index's table of mass, a star's before any pass has taken part of it (starTable in tidal_debris.ts)
  const starIndexTable = new Float64Array(STAR_TABLE)
  // The bodies' list the stars read (StarBody of orbiters.ts), the main hole first, filled in place each frame
  const starBodies = createStarBodies()
  // The bodies of a star system (Star System), what stands at their centre, the law they move by, and how the orbiting
  // stars read them (system_motion.ts)
  const system = createStarSystem()
  const systemHoles = createSystemHoles()
  const systemTuning = createOrbitTuning(input.settings)
  const starDraw = createStarDraw(system)
  const pair = createPair()
  const shadowShape = createShadowShape()
  // The Einstein ring of the main hole from where the camera stands (createRingRatio)
  const einsteinRatioAt = createRingRatio()
  const ringSought = createRingSought()
  // The outline of the second hole's shadow, for its own spin, and its Einstein ring from where it stands
  const companionShape = createShadowShape()
  const companionRatioAt = createRingRatio()
  // How far a neutron star's field leans from the normal at its surface, which its heat goes by
  // (star_surface.ts), filled from its magnetosphere when it is twisted (updateStarLean)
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
    x: input.settings.spawnX,
    y: -input.settings.spawnY,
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
    circle: -1e9, swing: 0,
    // Auto Orbit as the camera is seen in motion by it, degrees a second times Speed Seen (layMotion)
    pace: 0
  }
  // The camera's pose, which sees the scene (cameraPose)
  const pose = new Float64Array(POSE_SLOTS)
  // The equator: the plane through the main black hole that matter told where to go lies in. Three
  // directions of the scene, row by row: two that span the plane, then the one it faces
  const equator = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1])
  // The plane a pair of black holes circles in, the same way: the two directions their own motion is
  // counted along, then the one it faces, which their orbit turns about
  const pairPlane = new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1])
  // Where the two black holes stood when the field was last stepped, in scene units, so matter born round a
  // hole moves with it, and how many holes it had (a cut where that changes, E57)
  const holeMotion = {
    stepped: false, holes: 0, x: 0, y: 0, z: 0, companionX: 0, companionY: 0, companionZ: 0, seenX: NaN, seenY: NaN, seenAway: 0, companionSeenX: NaN,
    companionSeenY: NaN, companionSeenAway: 0
  }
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

  // Where each hole of the pair stood some seconds before the frame, and each hole as the other's rays show it, its
  // shadow's outline with it (pair_sight.ts)
  const holesStood: HoleStood = (back, second, out) => pairStood(pair, pairPlane, back, second, out)
  const mainBeside = createBeside(shadowShape)
  const secondBeside = createBeside(companionShape)

  const background: [number, number, number] = [0, 0, 0]
  // The frame at rest: what advance works out, before its first frame, and none of the settings it copies
  const frameRest: Omit<FrameInput, FrameCopy> = {
    background,
    updateScene: true,
    present: true,
    matterAlone: false,
    fadeRate: 0,
    steadyTrails: false,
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
    fieldGap: 0,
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
    orbitSpin: new Float32Array(8),
    orbitBeside: new Float32Array(11),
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
    galaxy: createGalaxyFrame(),
    cluster: createClusterFrame(),
    meeting: createMeetingFrame(),
    system: createSystemFrame(),
    composite: {
      time: 0,
      holeX: 0,
      holeY: 0,
      horizon: 0,
      holeProjected: 0,
      einstein: 0,
      einsteinMass: 0,
      traceU: 0,
      traceScale: 1,
      traceGrowth: 0,
      traceHorizon: 0,
      holeLens: createHoleLens(),
      discShare: 0,
      discHide: 1,
      discSurface: 0,
      discDoppler: 1,
      discTint: 1,
      discHeat: 0,
      discHeatScale: 1,
      discReach: 1,
      holeTurn: new Float64Array(9),
      discTurn: new Float32Array(9),
      discSeen: new Float32Array(12),
      discCarried: new Float32Array(4),
      discBeside: new Float32Array(4),
      discLast: LAST_ORBIT,
      discPeak: discHeatPeak(LAST_ORBIT),
      discSpin: 0,
      discGrowth: 0,
      stretchMain: 0,
      stretchCompanion: 0,
      spin: 0,
      spinTilt: 0,
      spinAxis: 0,
      shadowShape,
      kerrRays: 0,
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
      ...createFallLaid(),
      cameraClimb: 0,
      ringPhase: 0,
      ringBase: 1,
      ringFeed: 0,
      ringReach: RING_REACH,
      worldRim: 1,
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
      waveLeft: 0,
      waveSince: 0,
      wavePower: 1,
      waveStood: 0,
      waveStrength: 0,
      waveWidth: 1,
      remnantGlow: 0,
      remnantRedshift: 0,
      remnantRadius: 1,
      holeOval: new Float32Array(11),
      ringBend: new Float32Array(11),
      cameraWave: new Float32Array(CAMERA_WAVE_FLOATS),
      cameraMotion: new Float32Array(4),
      motionLens: new Float32Array(4),
      motionEye: new Float32Array(3),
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
      ...createPairRaysLaid(),
      pairBehind: 0,
      pairNearer: 0,
      holeShownX: 0,
      holeShownY: 0,
      companionShownX: 0,
      companionShownY: 0,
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
      nebulaShare: 0,
      nebulaHydrogen: createSceneColor(),
      nebulaOxygen: createSceneColor(),
      nebulaStarlight: createSceneColor(),
      nebulaTurn,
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
      echoMainX: 0,
      echoMainY: 0,
      echoSecondX: 0,
      echoSecondY: 0,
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
    photo: createPhoto(),
    grade: createGrade(),
    photons: createPhotonSettings(),
    beams: createBeamSettings(),
    fieldRing: createFieldRingSettings(),
    marks: createSheetMarks(),
    step: settings,
    supernova: createSupernovaLaid(),
    earth: createEarthFrame(),
    dust: createBlastDust(),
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
    neutronSky: { turned: 0, magnetosphere: null, axisRight: 0, axisUp: 1, axisToward: 0, spin: 0, companionSpin: 0 },
    planetSky: { turned: 0, swingX: 0, swingY: 0, earth: null },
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
      worldAt: 0,
      secondAt: 0,
      massShare: 0,
      stepShare: 0,
      captureRadius: 0,
      pairUnit: 0,
      kickedX: 0,
      kickedY: 0,
      kickedZ: 0,
      companionRadius: 0,
      placeRadius: 0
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
      own: { yaw: 0, pitch: 0, roll: 0, lookYaw: 0, lookPitch: 0, moveRight: 0, moveUp: 0, moveIn: 0, pivot: 0, moveUnit: 0 },
      velocity: new Float64Array(3),
      flight: new Float64Array(3),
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
      cut: false,
      mainCarried: createCarried(),
      secondCarried: createCarried(),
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
    axes: {
      holeTurn: frame.composite.holeTurn,
      roll: 0,
      spin: 0,
      companionSpin: 0,
      spinTilt: 0,
      spinAxis: 0,
      companionSpinTilt: 0,
      companionSpinAxis: 0,
      axisRight: 0,
      axisUp: 0,
      axisToward: 1,
      horizonAxis: 0,
      cameraLongitude: 0,
      secondGridTilt: 0,
      secondGridAxis: 0,
      secondGridLongitude: 0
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
      zoomY: 0,
      centreX: 0,
      centreY: 0,
      radius: 0
    },
    faces: {
      frontScale: 0
    },
    sheetLight: {
      ring: frame.fieldRing
    }
  }
  return {
    handed, held, own, shapes, pointer, hole, photonTrace, fieldTrace,
    marksView, marksWork, starTurn, blast, titleLife, ringTiming, mergerRing, struck, ringNow, mergerFits, merged,
    mergerAsked, mergerFrom, kickAsked, kickFrom, pairOval, holeShape, struckShape, struckQuad, sheetLaid, ringRead,
    echoLined, streams, ringEnergy, nebulaTurn, field, orbiters, orbitTuning, starIndexTable, starBodies, system, systemHoles, systemTuning,
    starDraw, carryEarth: (laid: Parameters<typeof carryCamera>[1], later = 0) => carryCamera(frame.earth, laid, later), pair, shadowShape, einsteinRatioAt, ringSought, companionShape, companionRatioAt, spawn, settings, world, view, pose,
    equator, pairPlane, holeMotion, climbPair, climbPlace, climbMetric, flowLeaned, flowBase, lonePlane,
    spins, turned, discAxis, flowAxis, flowOrbits, sceneClock, holesStood, mainBeside, secondBeside, seen, background, frameRest, frame, sheetAsked, made
  }
}

type SceneParts = ReturnType<typeof createSceneParts>

// What a copy of the scene does with each of its parts, so a new one is not built until it is said:
// - copied: a step reads what an earlier one left in it, or another part names it
// - anew: every step that reads it writes it first, or works it out again where what it was made from is not what is asked;
//   scripts/laws/resume.mjs plays a scene on in one just made, where these are as they were at the start
// - handed: whoever made the scene hands it, and hands it to the next
const PARTS_KEPT = {
  own: 'copied', hole: 'copied', pointer: 'copied', blast: 'copied', titleLife: 'copied', ringTiming: 'copied', mergerRing: 'copied',
  streams: 'copied', ringEnergy: 'copied', nebulaTurn: 'copied', field: 'copied', orbiters: 'copied', orbitTuning: 'copied',
  starIndexTable: 'copied', system: 'copied', pair: 'copied', shadowShape: 'copied', companionShape: 'copied', spawn: 'copied',
  settings: 'copied', world: 'copied', view: 'copied', pose: 'copied', equator: 'copied', pairPlane: 'copied', holeMotion: 'copied',
  flowLeaned: 'copied', flowBase: 'copied', lonePlane: 'copied', spins: 'copied', turned: 'copied', seen: 'copied',
  background: 'copied', frame: 'copied', photonTrace: 'copied', fieldTrace: 'copied', marksView: 'copied', sheetLaid: 'copied',
  marksWork: 'anew', starTurn: 'anew', struck: 'anew', ringNow: 'anew', mergerFits: 'anew', merged: 'anew', mergerAsked: 'anew',
  mergerFrom: 'anew', kickAsked: 'anew', kickFrom: 'anew', held: 'anew', pairOval: 'anew', holeShape: 'anew', struckShape: 'anew',
  struckQuad: 'anew', ringRead: 'anew', echoLined: 'anew', starBodies: 'anew', systemHoles: 'anew', systemTuning: 'anew',
  starDraw: 'anew', carryEarth: 'anew', einsteinRatioAt: 'anew', ringSought: 'anew', companionRatioAt: 'anew', climbPair: 'anew', climbPlace: 'anew',
  climbMetric: 'anew', discAxis: 'anew', flowAxis: 'anew', flowOrbits: 'anew', sceneClock: 'anew', holesStood: 'anew',
  mainBeside: 'anew', secondBeside: 'anew', frameRest: 'anew', sheetAsked: 'anew', made: 'anew',
  handed: 'handed',
  // What each slot last showed goes with the copy, the places themselves by their name (names)
  shapes: 'handed'
} satisfies Record<keyof SceneParts, 'copied' | 'anew' | 'handed'>

// A stage's record as the stage hands it on: a stage that reads it cannot be called before the one that writes it
declare const made: unique symbol
type Made<T, Stage extends string> = Readonly<T> & { readonly [made]: Stage }

// What each stage of advance hands on, made once with the scene and written whole by its stage every frame
interface Clocks extends FrameClock {
  explosionReach: number
  from: SceneInput
  present: boolean
  pixelRatio: number
  state: SimulationSettings
  reducedMotion: boolean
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
  worldAt: number
  secondAt: number
  massShare: number
  stepShare: number
  captureRadius: number
  pairUnit: number
  kickedX: number
  kickedY: number
  kickedZ: number
  companionRadius: number
  placeRadius: number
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
  // Its turns and moves before a flight carries it (layCamera), its velocity over light's speed and its flight's (layMotion)
  own: CameraOwn
  velocity: Float64Array
  flight: Float64Array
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
type Pulls = HolePulls
type Swirls = HoleSwirls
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
  cut: boolean
  mainCarried: HoleCarried
  secondCarried: HoleCarried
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
interface Axes extends SpinsAtHoles {
  roll: number
  spin: number
  companionSpin: number
}
interface Fronts {
  ringPower: number
}
type LaidSheet = SheetLaid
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
  axes: Axes
  fronts: Fronts
  laidSheet: LaidSheet
  zoomed: Zoomed
  faces: Faces
  sheetLight: SheetLight
  // What the list's neutron stars are laid by (layStarSystem)
  neutronSky: NeutronSky
  planetSky: PlanetSky
}

// What of the scene's parts one view holds for itself and carries from a step to the next, and the rest it holds; every other
// part is the matter's, which its views share
const VIEW_CARRIED = [
  'own', 'shadowShape', 'companionShape', 'settings', 'view', 'pose', 'holeMotion', 'flowLeaned', 'flowBase', 'lonePlane', 'turned', 'seen', 'background', 'frame',
  'nebulaTurn', 'photonTrace', 'fieldTrace', 'marksView'
] as const satisfies readonly (keyof SceneParts)[]
const VIEW_LAID = [
  'carryEarth', 'einsteinRatioAt', 'companionRatioAt', 'climbPair', 'climbPlace', 'climbMetric', 'discAxis', 'flowAxis', 'flowOrbits', 'sceneClock', 'mainBeside',
  'secondBeside', 'marksWork', 'starTurn', 'struck', 'ringNow', 'holeShape', 'struckShape', 'struckQuad', 'ringRead', 'echoLined', 'sheetAsked'
] as const satisfies readonly (keyof SceneParts)[]
// The numbers of `own` the matter's stages work out, and the frame's (FrameInput), which a second view takes as they stand
const OWN_OF_MATTER = ['time', 'speed', 'ringdown', 'anchorX', 'anchorY', 'mergerBuilt', 'kickLaw'] as const
const FRAME_OF_MATTER = [
  'vanishX', 'vanishY', 'fieldCount', 'fieldBorn', 'fieldSeed', 'fieldTick', 'palette', 'spawnRadius', 'speedVariance', 'ringTurned', 'ringKeep', 'ringClear',
  'ringFed', 'updateScene', 'matterAlone', 'orbitCount', 'orbitRow', 'orbitRowNew', 'orbitDimmed', 'orbitFramed', 'orbitUnit'
] as const satisfies readonly (keyof FrameInput)[]

// A second view of the scene of `p`: the parts a view holds made anew, starting as the first's stand, over the matter's own.
// `shared`: what a copy keeps by reference (byReference)
function createSecondParts (p: SceneParts, seed: number, input: SceneInput, shared: ReadonlySet<unknown>): SceneParts {
  const made = createSceneParts(seed, input)
  const q = { ...p, ...Object.fromEntries([...VIEW_CARRIED, ...VIEW_LAID].map(key => [key, made[key]])) } as SceneParts
  // What the matter's stages hand on is one for both
  const { twoHoles, ringings, flown, pulls, swirls } = p.made
  q.made = { ...made.made, twoHoles, ringings, flown, pulls, swirls }
  q.frame.composite.mergerTable = p.frame.composite.mergerTable
  for (const key of VIEW_CARRIED) matchState(q[key], p[key], shared)
  return q
}

function readBackground (p: SceneParts, state: SimulationSettings) {
  const { background } = p
  background[0] = state.backgroundR
  background[1] = state.backgroundG
  background[2] = state.backgroundB
  return background
}

// With `later` the scene hands the driver nothing until it is told to (begin). With `fieldJoins` it is ready without the
// field's step, the last of its programs a driver compiles for the first time: the field comes once that one is there
// (fieldComing)
export function createScene (gl: WebGL2RenderingContext, seed: number, input: SceneInput, later = false, fieldJoins = false): Scene {
  // The programs compile while the page goes on; the renderer is made from them once they are done (ready)
  // The field's step is started with the laws the scene's first settings run (step_gates.ts): another variant is
  // built when a frame's settings turn more on
  let firstGates = STEP_NONE
  let programs: RendererPrograms | null = null
  // How many of them there are, and what a film's frames take beside them (expect)
  let ownPrograms = 0
  let begun = false
  let expected: FilmPrograms | null = null
  // The variants of the composite and of the step a frame of the first settings takes, and a film's (expect), started
  // before the renderer is made, which takes them over: begun by the first frame, one came as long again after it
  const ahead: VariantBuilds = noVariants()
  const clearAhead = () => {
    ahead.composite.clear()
    ahead.step.clear()
    ahead.past.clear()
  }
  function handOver (from: SceneInput) {
    begun = true
    firstGates = fieldJoins ? STEP_NONE : stepGatesOf(from.settings)
    programs = startRendererPrograms(gl, firstGates)
    ownPrograms = rendererProgramsTotal(programs)
    startVariantsAhead(gl, ahead, settingsPrograms(from.settings, from.unsettled), firstGates)
    markSent(gl, programs)
  }
  if (!later) handOver(input)
  let renderer: ParticleRenderer | null = null
  let failed = false
  // Whether ready(true) was asked (advance's own wait for the renderer is not that ask): every renderer the
  // scene makes then draws its frames whole (drawWhole)
  let whole = false

  // The scene's own objects (createSceneParts), each by its name
  const parts = createSceneParts(seed, input)
  const {
    handed, held, own, shapes, pointer, hole, marksView, streams, field, orbiters, system, systemHoles, pair, spawn, settings,
    world, view, pose, pairPlane, frame
  } = parts
  // A point the camera sees for the page's pointer, asked between frames (headHoleFor), and where the last frame
  // drew the hole
  const pointerSeen = { x: 0, y: 0, depth: 1 }
  const holeDrawn: HoleOnScreen = { x: 0, y: 0, radius: 0 }

  const placeHole = (from: SceneInput) => restHole(parts, scene.width, scene.height, from)

  // The second view's parts, once a frame has asked for one, and what the renderer is handed of it
  let second: SceneParts | null = null
  const beside: SecondDrawn = { frame, ratio: 1, x: 0, y: 0, width: 0, height: 0 }

  function useTitle (sprite: TitleSprite) {
    handed.titleSprite = sprite
    renderer?.setTitle(sprite)
  }

  function setEarth (painter: EarthPainter) {
    handed.earths = [...handed.earths.filter(held => held !== painter && !held.lost), painter]
    renderer?.setEarth(painter)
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

  const renewField = () => forgetField(parts)

  function restart (from: SceneInput) {
    startParts(parts, scene.width, scene.height, from)
    second = null
    renderer?.clearScene()
  }

  // World coordinates do not depend on the view, so a resize only reallocates GPU buffers. The title's words
  // were drawn for the view as it was: whoever resizes the scene hands it words drawn for the new one (useTitle)
  function resize (width: number, height: number, pixelRatio: number, force = false, screenRatio = pixelRatio) {
    if (!force && width === scene.width && height === scene.height && pixelRatio === scene.pixelRatio && screenRatio === scene.screenRatio) return false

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
    scene.screenRatio = screenRatio
    renderer?.resize(width, height, pixelRatio, screenRatio)
    return true
  }
  function setSmooth (smooth: boolean) {
    handed.smooth = smooth
    renderer?.setSmooth(smooth)
  }
  function setSmaaTables (tables: SmaaTables) {
    handed.smaaTables = tables
    renderer?.setSmaaTables(tables)
  }

  // Whether a wait for the driver made Ray Image's table, so the next makes the light time's
  let rayImageMade = false

  // Makes the renderer from the started programs once the driver is done with them, or at once with `wait`
  function build (wait: boolean) {
    if (renderer) return true
    // A lost context reports every program done and none linked: the restored context builds its own
    if (!programs || gl.isContextLost()) return false
    if (!wait && !rendererProgramsDone(gl, programs)) {
      // While the driver compiles, nothing is drawn: the tables of the hole's light are worked out in that wait (once a
      // page, one a wait), not in the task that makes the renderer, where no worker makes them (tables_aside.ts)
      if (lightTimeComing()) return false
      if (!rayImageMade) rayImageTable()
      else lightTimeTable()
      rayImageMade = true
      return false
    }
    if (!wait && lightTimeComing()) return false
    renderer = createParticleRenderer(gl, programs, ahead)
    programs = null
    clearAhead()
    if (!renderer) {
      failed = true
      return false
    }
    if (whole) renderer.drawWhole()
    if (expected) renderer.expect(expected)
    if (handed.titleSprite) renderer.setTitle(handed.titleSprite)
    if (handed.planetMap) renderer.setPlanetMap(handed.planetMap)
    for (const painter of handed.earths) renderer.setEarth(painter)
    if (handed.smaaTables) renderer.setSmaaTables(handed.smaaTables)
    renderer.setSmooth(handed.smooth)
    if (scene.width > 0 && scene.height > 0) renderer.resize(scene.width, scene.height, scene.pixelRatio, scene.screenRatio)
    return true
  }

  // The programs the driver still compiles while the renderer is not made, its own and a film's variants started ahead
  // (expect); 0 with none started or no context
  function unbuilt () {
    if (!programs || gl.isContextLost()) return 0
    if (!programsTaken(gl, programs)) return ownPrograms + variantsTotal(ahead)
    const count = rendererProgramsCount(gl, programs)
    return count.total - count.done + variantsTotal(ahead) - variantsDone(gl, ahead)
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
    // A field turned on in a scene that began with none comes once its step is compiled: the scene goes on till then
    if (settings && !renderer.fieldStands(stepGatesOf(settings))) return 0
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
  function settle (from: SceneInput, work = PLACE_WORK, gap = 0) {
    if (!renderer) return 0
    held.kindSpent = 0
    frame.fieldPaced = true
    frame.fieldWork = work
    frame.fieldGap = gap
    const under = renderer.fieldPast() > 0
    if (under) renderer.settle(frame)
    if (!under || (renderer.fieldPast() === 0 && newbornWait(fieldAsked(from.settings)))) advance(0, from, false)
    frame.fieldPaced = false
    frame.fieldWork = Infinity
    frame.fieldGap = 0
    return past(from.settings)
  }

  function advance (dt: number, from: SceneInput, present = true, filmSeconds = dt) {
    if (!build(true) || !renderer) return
    if (from.second) second ??= createSecondParts(parts, seed, from.second, byReference())
    const clocks = layClocks(parts, scene, dt, from, present)
    const twoHoles = stepTheHoles(parts, clocks)
    const ringings = ringTheHoles(parts, clocks, twoHoles)
    const flown = flyAndPlace(parts, clocks, twoHoles, ringings)
    const camera = poseCamera(parts, clocks, twoHoles, flown, filmSeconds)
    const pulls = layPulls(parts, clocks, flown, camera)
    const swirls = laySwirl(parts, clocks, flown, camera, pulls)
    const moved = moveSystem(parts, clocks, twoHoles, ringings, flown, pulls)
    const sights = seeHoles(parts, clocks, twoHoles, ringings, moved, camera, pulls)
    const fronts = layFronts(parts, clocks, twoHoles, ringings, moved, camera, sights)
    const laidSheet = laySheet(parts, clocks, moved, camera, sights)
    layShapeAndPast(parts, clocks)
    stepStars(parts, clocks, twoHoles, moved, pulls, swirls, sights)
    stepFlows(parts, clocks, twoHoles, moved, camera, pulls, swirls, sights)
    const zoomed = layLook(parts, clocks, twoHoles, moved, swirls, sights)
    layLens(parts, clocks, moved, camera, pulls, swirls, sights, fronts, zoomed)
    layMotion(parts, clocks, camera, sights, zoomed)
    const faces = layFaces(parts, clocks, moved, camera, sights)
    layEcho(parts, clocks, twoHoles, moved, camera, pulls, sights, faces)
    layWaves(parts, clocks, twoHoles, ringings, moved, sights, zoomed, faces)
    layFall(sights.composite, clocks.state, camera, twoHoles.shadowRadius)
    const sheetLight = laySheetLight(parts, clocks, moved, sights, laidSheet)
    layMarksAndLattice(parts, clocks, twoHoles, moved, camera, swirls, sights, laidSheet, sheetLight)
    renderer.render(frame, from.second && second ? layBeside(second, from.second, filmSeconds, twoHoles, ringings, flown, moved, pulls, swirls) : null)
  }

  // The frame of the second view, whose camera moves whether it is drawn or not; null while it is not
  function layBeside (q: SceneParts, from: SecondInput, filmSeconds: number, ...matter: MatterLaid) {
    beside.ratio = scene.screenRatio * secondScale(from)
    laySecond(parts, q, from, beside.ratio, filmSeconds, ...matter)
    beside.frame = q.frame
    beside.x = from.x
    beside.y = from.y
    beside.width = from.width
    beside.height = from.height
    return from.drawn ? beside : null
  }

  // Everything the scene carries from one step to the next on the main thread, these objects whole (PARTS_KEPT). What it
  // is handed (the title's words, the shapes' places, the planet's map, the palette's colours) is kept by reference, and
  // so are the particles' records as they were born, which only a newborn's step reads: the field's count and capacity
  // are copied with the arrays they were of
  const carried: object[] = [shapes.shown]
  for (const key of Object.keys(PARTS_KEPT) as (keyof SceneParts)[]) if (PARTS_KEPT[key] === 'copied') carried.push(parts[key])
  // What of them is no number of the scene's, handed over as it is
  const byReference = () => new Set<unknown>([
    ...Object.values(field).filter(value => ArrayBuffer.isView(value)), spawn.palette, frame.palette, shapes.shown[0], shapes.shown[1], handed.magnetosphere,
    ...shapes.tables.values()
  ])

  function save (into: SceneCopy | null = null): SceneCopy | null {
    if (!renderer) return null
    const held = second
    const numbers = copyState(held ? [...carried, ...VIEW_CARRIED.map(key => held[key])] : carried, byReference())
    const copy: SceneCopy = into && into.renderer === renderer ? into : { renderer, numbers, title: null, gpu: null, second: null, bytes: 0 }
    if (into && copy !== into) drop(into)
    copy.numbers = numbers
    copy.second = held
    copy.title = handed.titleSprite
    copy.gpu = renderer.save(copy.gpu)
    copy.bytes = copy.gpu.bytes + numbers.bytes
    return copy
  }

  function load (copy: SceneCopy) {
    if (!renderer || copy.renderer !== renderer || !copy.gpu || !renderer.load(copy.gpu)) return false
    putState(copy.numbers)
    second = copy.second
    renderer.layAgain(frame, second?.frame ?? null)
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

  // What a copy keeps by reference, by a name a file can hold (state_file.ts). The palette is the settings' own, which no
  // film's track moves
  const names: StateNames = {
    nameOf: (value) => {
      if (value === spawn.palette || value === frame.palette) return 'palette'
      if (value === handed.magnetosphere) return 'magnetosphere'
      for (const [written, table] of shapes.tables) if (table !== null && table === value) return `shape ${written}`
      return null
    },
    named: (name) => {
      if (name === 'palette') return spawn.palette
      if (name === 'magnetosphere') return handed.magnetosphere ?? undefined
      return shapes.tables.get(name.slice('shape '.length)) ?? undefined
    }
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
      },
      measureBeams(frame.system), { flown: system, holes: systemHoles }, parts.made.clocks.state ?? null
    )
    measured.field.past = past()
    if (parts.made.clocks.state) {
      const seen = createStartSeen()
      layStart(seen, parts.made.clocks.state, frame.composite, settings, pose)
      if (seen.whole) measured.field.start = { x: seen.x, y: seen.y, radius: seen.a }
    }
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
    screenRatio: 1,
    get time () { return own.time },
    set time (time: number) { own.time = time },
    get speed () { return own.speed },
    get ringdown () { return own.ringdown },
    get spun () { return view.spin / DEGREE },
    seeHole: (out) => holeOnScreen(out, frame.composite),
    seeZoom: (out) => {
      const { clocks, zoomed } = parts.made
      // Before the first frame nothing is zoomed
      out.zoom = Math.max(zoomed.cameraZoom, 1)
      out.x = zoomed.zoomX
      out.y = zoomed.zoomY
      out.centreX = zoomed.centreX
      out.centreY = zoomed.centreY
      out.radius = zoomed.radius
      out.width = clocks.viewportWidth
      out.height = clocks.viewportHeight
    },
    seeGround: (x, y, out) => {
      const { earth, system, step, vanishX, vanishY } = frame
      const { state } = parts.made.clocks
      const globe = state !== null && !earth.flies && system.shown > 0 && globeAlone(state)
      if (!earth.flies && !globe) return false
      const { zoomX, zoomY, cameraZoom } = parts.made.zoomed
      const zoom = Math.max(cameraZoom, 1)
      const across = (zoomX + (x - zoomX) / zoom - vanishX) / step.focal
      const up = (vanishY - zoomY - (y - zoomY) / zoom) / step.focal
      if (earth.flies) layUnderHand(earth, across, up, step.focal * zoom, out)
      else {
        const [right, down, ahead, radius] = system.images[0].place[0]
        // (the list's lengths are Schwarzschild radii, the moves' the shadow's)
        layGlobeUnderHand(right, -down, ahead, radius, SHADOW_RADII, across, up, step.focal, zoom, out)
      }
      return true
    },
    headHoleFor: (x, y, out) => {
      holeOnScreen(holeDrawn, frame.composite)
      holeHeadingFor(out, x, y, hole, holeDrawn, settings, pose, parts.made.clocks.state?.fieldAtHole ?? 0, pointerSeen)
    },
    seeStart: (out, start) => layStart(out, start, frame.composite, settings, pose),
    placeStartFor: (x, y, farZ, out) => startPlaceFor(out, x, y, farZ, frame.composite, settings, pose),
    placeSecondFor: (x, y, out) => {
      const { state } = parts.made.clocks
      return state !== null && pair.since < 0 && frame.composite.companionRadius > 0 && secondCarriedTo(
        out, x, y, frame.composite, settings, pose, pairPlane, parts.made.twoHoles, parts.made.flown.pairUnit, pair, parts.mainBeside,
        parts.secondBeside, parts.world.light, 1 - sheetDrawn(state), state.lensingEnabled ? state.lensingFormed : 0
      )
    },
    ready: (wait = false) => {
      // Asked by a film's render or a lab, not by advance(), which makes the renderer the same way on the page
      if (wait && !whole) {
        whole = true
        renderer?.drawWhole()
      }
      return build(wait)
    },
    begin: (from) => {
      if (!begun && !gl.isContextLost()) handOver(from)
    },
    starting: () => programs !== null,
    programsCount: () => programs && !gl.isContextLost() ? rendererProgramsCount(gl, programs) : null,
    failed: () => failed,
    prepare: () => renderer?.prepare() ?? true,
    resize,
    setSmooth,
    setSmaaTables,
    useTitle,
    setPlanetMap,
    setEarth,
    setMagnetosphere,
    setRemnant,
    setMergerPhases,
    setShape,
    hasShape: (written) => hasShape(shapes, written),
    restart,
    tellMoment: () => tellMoment(parts, scene.width, scene.height),
    layMoment: (moment, { settings: { starSystem, blackHoleFollowing } }) => layMoment(parts, moment, starSystem, blackHoleFollowing, scene.width, scene.height),
    renewField,
    placeHole,
    reseed: (next) => {
      seedStreams(streams, next)
      frame.fieldSeed = next
    },
    advance,
    past,
    fieldComing: (from) => renderer !== null && fieldAsked(from) > 0 && renderer.fieldComing(stepGatesOf(from)),
    compiling: () => renderer ? renderer.compiling() : unbuilt(),
    waiting: () => renderer ? renderer.waiting() : unbuilt(),
    expect: (asked) => {
      expected = asked
      if (renderer) renderer.expect(asked)
      else if (programs && !gl.isContextLost()) startVariantsAhead(gl, ahead, asked, firstGates)
    },
    programs: () => {
      const total = ownPrograms + (expected ? filmProgramsTotal(expected, firstGates) : 0)
      if (renderer) return { done: total - renderer.waiting(), total }
      return { done: programs && !gl.isContextLost() && programsTaken(gl, programs) ? rendererProgramsCount(gl, programs).done + variantsDone(gl, ahead) : 0, total }
    },
    pastSpan: () => renderer ? renderer.fieldPastSpan() : 0,
    settle,
    placeSpent: () => held.kindSpent + (renderer ? renderer.fieldPlaceSpent() : 0),
    drawIdle,
    save,
    load,
    drop,
    names,
    openSecond: (from) => {
      if (!from.second || !renderer) return
      second ??= createSecondParts(parts, seed, from.second, byReference())
      renderer.openSecond(scene.screenRatio * secondScale(from.second))
    },
    turnBefore: (yaw, pitch) => {
      // The circle is far below every angle before the first step
      if (view.circle <= -1e8) return
      view.circle += yaw
      view.yaw += yaw * DEGREE
      view.pitch += pitch * DEGREE
    },
    measure,
    system,
    brightest: () => renderer ? renderer.brightest() : null,
    loseContext: () => {
      renderer = null
      // Programs still compiling went with the context: the restored one builds its own
      programs = null
      clearAhead()
    },
    restoreContext: (from) => {
      // The programs go to the driver again and the renderer is made once it is done (ready), as on the first
      // load: made here at once, it waited for their compile of minutes on the page's main thread and the GPU
      // process's, every tab of the browser held meanwhile. It is then handed what the scene was handed (build)
      renderer = null
      failed = false
      if (begun) handOver(from)
      // The field's particles were on the card that was lost: they go up again as they were born, at the
      // flight the scene flies now, which the step carries them through their past at
      for (let i = 0; i < field.count; i++) field.vz[i] = -own.speed * field.speedMultiplier[i]
      frame.fieldBorn = 0
      readBackground(parts, from.settings)
      resize(scene.width, scene.height, scene.pixelRatio, true, scene.screenRatio)
    },
    dispose: () => {
      renderer?.dispose()
      renderer = null
      if (programs) dropRendererPrograms(gl, programs, ahead)
      clearAhead()
      programs = null
    }
  }
  return scene
}

// Puts the black hole at its resting place, at rest
function restHole ({ own, hole, pointer }: SceneParts, width: number, height: number, from: SceneInput) {
  locateHole(own, from.settings, width, height)
  hole.x = own.anchorX
  hole.y = own.anchorY
  hole.vx = 0
  hole.vy = 0
  pointer.x = own.anchorX
  pointer.y = own.anchorY
}

// The field goes, to be made anew by the next frame, or by settle
function forgetField ({ field, settings, frame }: SceneParts) {
  field.count = 0
  settings.gasMatter = 0
  // The frame holds no field either, so a past under way goes with it (settle)
  frame.fieldCount = 0
  frame.fieldBorn = 0
  frame.fieldTick = 0
}

// Starts the scene again: the bodies, the clocks and the camera from their own beginnings, the field to be made anew
function startParts (p: SceneParts, width: number, height: number, from: SceneInput) {
  const {
    own, photonTrace, fieldTrace, view, frame, orbiters, system, ringEnergy, pair, holeMotion, blast, spawn, field
  } = p
  own.flashPlaceX = NaN
  photonTrace.x = NaN
  photonTrace.lastX = NaN
  fieldTrace.x = NaN
  fieldTrace.lastX = NaN
  own.shakeLead = 0
  own.undertoneLead = 0
  view.spin = 0
  own.metresWas = NaN
  forgetField(p)
  frame.ringClear = true
  clearOrbiters(orbiters)
  clearStarSystem(system)
  clearRingEnergy(ringEnergy)
  // The Earth's camera starts its flight over
  frame.earth.aimed.fill(NaN)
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
  own.speed = restingFlight(blast, from.settings, width, height)
  syncSpawn(spawn, from.settings, own.speed)
  setParticleCount(field, from.settings.fieldEnabled ? from.settings.numParticles : 0, spawn)
  restHole(p, width, height, from)
  readBackground(p, from.settings)
}

// What a motion alone is asked for beside the holes and a star system: the orbiting stars, which cost the most of it, and
// where the camera sees the system's bodies
export interface MotionAsked { stars: boolean, seen: boolean }

/**
 * What the main thread moves, with nothing drawn and no card asked: the pair, the orbiting stars and a star system's
 * bodies, stepped as a film steps its scene (createFilmSteps), and what is told of them, read between the steps.
 */
export interface SceneMotion extends Pick<Scene, 'reseed' | 'time' | 'restart' | 'advance'> {
  readonly pair: Pair
  // Where the two holes stand from their centre, in radii of the main hole before it grew
  readonly holes: Readonly<TwoHoles>
  readonly orbiters: Orbiters
  readonly orbitTuning: Readonly<OrbitTuning>
  readonly starBodies: readonly StarBody[]
  readonly system: StarSystem
  // What stands at the system's centre, and its bodies as the camera sees them (layStarSystem)
  readonly systemHoles: Readonly<SystemHoles>
  readonly bodies: Readonly<SystemFrame>
  readonly step: Readonly<StepSettings>
  // The outlines of the two shadows, and how their spins' axes lie on the picture
  readonly outlines: { main: ShadowShape, second: ShadowShape, turns: { spinAxis: number, companionSpinAxis: number } }
}

/**
 * The scene's motion alone, on a view of `width` by `height` CSS pixels. It takes the very stages of advance that move
 * the bodies and the camera, in their order, and leaves out the rest, which no later step of those reads
 * (scripts/laws/film_events.mjs holds it to a whole scene). It carries no field: a film hands it settings with the field off.
 */
export function createSceneMotion (seed: number, input: SceneInput, width: number, height: number, asked: MotionAsked): SceneMotion {
  const parts = createSceneParts(seed, input)
  const { own, streams, frame, pair, hole, orbiters, orbitTuning, starBodies, system, systemHoles, settings, shadowShape, companionShape, pose } = parts
  const view = { width, height, pixelRatio: 1 }

  function advance (dt: number, from: SceneInput, present = true, filmSeconds = dt) {
    const clocks = layClocks(parts, view, dt, from, present)
    const twoHoles = stepTheHoles(parts, clocks)
    const ringings = ringTheHoles(parts, clocks, twoHoles)
    const flown = flyAndPlace(parts, clocks, twoHoles, ringings)
    const camera = poseCamera(parts, clocks, twoHoles, flown, filmSeconds)
    const pulls = layPulls(parts, clocks, flown, camera)
    const swirls = laySwirl(parts, clocks, flown, camera, pulls)
    const moved = moveSystem(parts, clocks, twoHoles, ringings, flown, pulls)
    const sights = seeHoles(parts, clocks, twoHoles, ringings, moved, camera, pulls)
    // (what each hole hides and how its rays go, which the bodies' light asks)
    if (asked.seen) layFronts(parts, clocks, twoHoles, ringings, moved, camera, sights)
    stepStars(parts, clocks, twoHoles, moved, pulls, swirls, sights, asked.stars)
    if (asked.seen) layStarSystem(frame.system, system, systemHoles, clocks.state, settings, hole, moved, pose, null)
  }

  return {
    get time () { return own.time },
    set time (time: number) { own.time = time },
    reseed: (next) => {
      seedStreams(streams, next)
      frame.fieldSeed = next
    },
    restart: (from) => startParts(parts, width, height, from),
    advance,
    pair,
    holes: parts.made.twoHoles,
    orbiters,
    orbitTuning,
    starBodies,
    system,
    systemHoles,
    bodies: frame.system,
    step: settings,
    outlines: { main: shadowShape, second: companionShape, turns: parts.made.axes }
  }
}

// What the stages of a frame that move the matter hand on, and no camera has a part in
type MatterLaid = [
  twoHoles: Made<TwoHoles, 'twoHoles'>, ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'flown'>, moved: Made<Flown, 'moved'>, pulls: Made<Pulls, 'pulls'>,
  swirls: Made<Swirls, 'swirls'>
]

/**
 * The frame of the second view `q` of the scene `p`, whose own is laid: the stages of advance that hang on the camera, by the
 * camera of `from`, over what the matter's stages have left. `ratio`: the device pixels a CSS pixel its picture is drawn at
 */
function laySecond (
  p: SceneParts, q: SceneParts, from: SecondInput, ratio: number, filmSeconds: number, ...[twoHoles, ringings, flown, moved, pulls, swirls]: MatterLaid
) {
  const { frame, settings } = q
  const record = Object.assign(q.made.clocks, p.made.clocks)
  record.from = from
  record.state = from.settings
  record.present = p.made.clocks.present && from.shown
  record.pixelRatio = ratio
  const clocks = record as Made<Clocks, 'clocks'>
  for (const key of OWN_OF_MATTER) q.own[key] = p.own[key]
  // The step's numbers as the matter's stages laid them, those of a camera to be laid over them
  matchState(settings, p.settings, new Set([p.ringEnergy]))
  copyFrameSettings(frame, from.settings)
  Object.assign(frame, Object.fromEntries(FRAME_OF_MATTER.map(key => [key, p.frame[key]])))
  frame.present = record.present
  // Round the Earth the two fly together, each with its own turns
  matchState(frame.earth, p.frame.earth, new Set())
  const camera = poseCamera(q, clocks, twoHoles, flown, filmSeconds)
  rideEarth(q, clocks)
  const sights = seeHoles(q, clocks, twoHoles, ringings, moved, camera, pulls)
  settings.burst = p.settings.burst
  const fronts = layFronts(q, clocks, twoHoles, ringings, moved, camera, sights)
  const laidSheet = laySheet(q, clocks, moved, camera, sights)
  frame.orbitSpin.set(p.frame.orbitSpin)
  frame.orbitX = sights.holeX
  frame.orbitY = sights.holeY
  if (frame.updateScene) {
    keepPose(q.view, settings)
    layStarsBeside(frame.orbitBeside, sights.mainCarried, sights.secondCarried, moved.horizon * moved.massShare, moved.companionRadius)
  }
  stepFlows(q, clocks, twoHoles, moved, camera, pulls, swirls, sights, false)
  const zoomed = layLook(q, clocks, twoHoles, moved, swirls, sights)
  layLens(q, clocks, moved, camera, pulls, swirls, sights, fronts, zoomed)
  layMotion(q, clocks, camera, sights, zoomed)
  const faces = layFaces(q, clocks, moved, camera, sights)
  layEcho(q, clocks, twoHoles, moved, camera, pulls, sights, faces)
  layWaves(q, clocks, twoHoles, ringings, moved, sights, zoomed, faces)
  layFall(sights.composite, clocks.state, camera, twoHoles.shadowRadius)
  const sheetLight = laySheetLight(q, clocks, moved, sights, laidSheet)
  layMarksAndLattice(q, clocks, twoHoles, moved, camera, swirls, sights, laidSheet, sheetLight)
  // The merger's table is the matter's; the words and the bars are the first view's
  frame.composite.mergerVersion = p.frame.composite.mergerVersion
  frame.title.alpha = 0
  frame.composite.letterbox = 0
}

// The clocks and the world's light: the frame's time and size, the hole's resting place, how far a blast's fronts
// run
function layClocks (
  p: SceneParts, scene: Pick<Scene, 'width' | 'height' | 'pixelRatio'>, dt: number, from: SceneInput, present: boolean
): Made<Clocks, 'clocks'> {
  const { own, world } = p
  const pixelRatio = scene.pixelRatio
  const { settings: state, reducedMotion } = from
  const viewportWidth = scene.width
  const viewportHeight = scene.height
  const record = p.made.clocks
  // The frame's time and the world's light (units.ts)
  stepFrameClock(own, world, dt, viewportWidth, viewportHeight, record)
  // The black hole's resting place, where a blast goes off, and how far its fronts run: every front is
  // measured to the corner farthest from the blast, and a little past it
  locateHole(own, state, viewportWidth, viewportHeight)
  record.explosionReach = blastReach(state, viewportWidth, viewportHeight)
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
  const { ringTiming, world, pairPlane } = p
  const { remnant } = p.handed
  const { shortSide, viewportWidth, viewportHeight, dt, state } = clocks
  const { earth } = p.frame
  const record = p.made.twoHoles
  // The real Earth's row (earth.ts), and the world's light, which every clock keeps time by
  standEarth(earth, state, world, dt, viewportWidth, viewportHeight, pivotOf(state))
  // The pair's time (companion.ts). A flight round the Earth gives the scene's lengths their size
  layPairTime(world, earth.flies || earth.central ? earth.shadow / shortSide : state.blackHoleSize / 100, shortSide, record)
  // The pair circles in a plane of its own: Orbit Tilt turns it from the plane across the line of flight
  // about a line of the screen, so that the side Tilt Toward points to (0 up, 90 left) goes away from the
  // camera. At no tilt the pair keeps its places, and at 180 it circles the same plane the other way
  tiltPlane(state.companionTilt, state.companionNode, pairPlane)
  // Their spins, the pair's step and precession, the kick, the spin and mass they leave, where they stand
  // (companion.ts)
  stepTwoHoles(p, remnant, state, dt, shortSide, record)
  // The horizon rings as a real black hole of its size would, by the world's light, scaled by Wobble Pitch
  // and Wobble Length
  getRingdownTiming(state.ringdownPitch, state.ringdownLength, record.shadowRadius, world.light, ringTiming)
  return record as Made<TwoHoles, 'twoHoles'>
}

// The blast's and the title's clocks, and the ringing of the hole a pair leaves
function ringTheHoles (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>
): Made<Ringings, 'ringings'> {
  const { blast, titleLife } = p
  const { mergerPhases } = p.handed
  const { viewportWidth, viewportHeight, shortSide, state } = clocks
  sampleBlast(state, blastCrossing(state, viewportWidth, viewportHeight), blast)
  sampleTitle(state, titleLife)
  // The struck hole's clock and the ringing of the hole a pair leaves (merger_ring.ts)
  const record = ringMerger(p, mergerPhases, state, shortSide, twoHoles, p.made.ringings)
  return record as Made<Ringings, 'ringings'>
}

// The flight through the matter, the field's count, and the hole, on its spring or at a film's key, with its measures in
// the world
function flyAndPlace (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>
): Made<Flown, 'flown'> {
  const { own, pointer, hole, blast, field, pair, spawn, world, frame } = p
  const { viewportWidth, viewportHeight, dt, state } = clocks
  const { pairTime, shadowRadius } = twoHoles
  const { sinceMerger } = ringings
  const record = p.made.flown
  // The flight through the matter, in c and in the field's own measure (base_speed.ts)
  stepFlight(record, own, state, dt, blast.speedBoost, lightAtDepth(state, viewportWidth, viewportHeight))

  syncSpawn(p.spawn, state, p.own.speed)
  // With the field off none of its particles is kept; turned on again it is made anew at every depth
  countField(frame, field, spawn, fieldAsked(state))

  aimHole(record, pointer, own, state.blackHoleFollowing, viewportWidth, viewportHeight)
  const { earth } = frame
  layHorizon(record, world, earth.central ? 1 : earth.flies && !(state.blackHoleSize > 0) ? 0 : state.blackHoleFormed, shadowRadius)
  layStead(record, state, record.horizon, earth)
  // The place of an Earth flown round is told from the frame's middle (layKick, below)
  if (earth.flies) standHole(hole, record.centerX, record.centerY)
  else if (clocks.from.filmed && !pointer.holding) standHole(hole, own.anchorX, own.anchorY)
  else stepSpring(hole, pointer.x, pointer.y, dt, state.followFrequency, state.followDamping)
  layKick(record, pair, record.horizon, sinceMerger, state.companionSpeed, pairTime)
  // Its middle stands as far below the camera's sight as the lens looks over it (earth.ts)
  if (earth.flies) {
    const focal = focalOf(state, viewportWidth, viewportHeight)
    record.kickedX += focal * earth.head[2]
    record.kickedY += focal * earth.head[5]
    record.kickedZ += focal * (earth.head[8] - 1)
  }
  return record as Made<Flown, 'flown'>
}

// The camera's pose, and the holes' spins as it sees them
function poseCamera (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'flown'>,
  filmSeconds: number
): Made<Camera, 'camera'> {
  const { own, pair, view, pose, spins } = p
  const { shortSide, viewportWidth, viewportHeight, dt, state, reducedMotion } = clocks
  const { ownTilt, ownAxis, secondAxis, shadowRadius } = twoHoles
  const { horizon, companionRadius } = flown
  const { earth } = p.frame
  const record = p.made.camera
  // A flight round the Earth that starts anew is a cut
  if (earth.cut) view.stepped = false
  // The camera round the point it circles (pivotOf), and its pose
  layCamera(record, view, pose, state, dt, filmSeconds, reducedMotion, own.time, pivotOf(state), earth.flies ? earth.radius : shadowRadius, shortSide, focalOf(state, viewportWidth, viewportHeight), earth.flies ? p.carryEarth : null, record.own)
  // The holes' spins as it sees them, and the meridian of the camera's own on the horizon (meridianLongitude)
  seeSpins(record, pair, spins, pose, horizon, companionRadius, ownTilt, ownAxis, secondAxis)
  record.cameraLongitude = meridianLongitude(pose, record.axisRight, record.axisUp, record.axisToward, record.horizonAxis)
  return record as Made<Camera, 'camera'>
}

// The step's numbers: its copies, and what the holes pull with, take and turn
function layPulls (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>
): Made<Pulls, 'pulls'> {
  const { hole, settings, world, frame } = p
  const { state } = clocks
  // The settings the step takes unchanged, by their own keys (STEP_COPIES in particle_simulation.ts); the rest of
  // its numbers are worked out below
  copyStepSettings(settings, state)
  // Matter round the Earth is lit by the sun and is no disc's gas, hot by its fall
  if (frame.earth.central) settings.fieldOrbitHeat = 0
  // and the laws the step runs with them, the variant of its text it takes
  settings.gates = stepGatesOf(state)
  // and those the frame, its title and its composite take unchanged (FRAME_COPIES, TITLE_COPIES and
  // COMPOSITE_COPIES in particle_renderer.ts), whose numbers worked out from several follow below
  copyFrameSettings(frame, state)
  // What the holes pull with, take and turn (layHolePulls in particle_simulation.ts)
  const record = p.made.pulls
  layHolePulls(hole, settings, world, frame, clocks, flown, camera, record)
  return record as Made<Pulls, 'pulls'>
}

// The step's numbers: the ring's feed, gravity, the swirl, the last orbits, the equator, the blast's
// sphere and sweep
function laySwirl (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'flown'>, camera: Made<Camera, 'camera'>,
  pulls: Made<Pulls, 'pulls'>
): Made<Swirls, 'swirls'> {
  const { own, hole, blast, ringEnergy, spawn, settings, world, equator, frame } = p
  const { frameScale, explosionReach, state } = clocks
  const { pivot } = camera
  // The ring's feed, gravity, the swirl, the last orbits, the equator (layHoleSwirl in
  // particle_simulation.ts), then the blast's sphere and sweep (layBlastSweep in blast.ts)
  const record = p.made.swirls
  layHoleSwirl(settings, world, frame, own, ringEnergy, equator, clocks, flown, camera, pulls, record, frame.earth.central ? frame.earth.north : null)
  layBlastSweep(settings, own, blast, hole, spawn, state, explosionReach, pivot, frameScale)
  settings.opacityScale = 1
  return record as Made<Swirls, 'swirls'>
}

// The bodies of a star system through the frame, and the holes' centre carried by their pull: from here on it stands where
// both a merger's kick and they have it (moveStarSystem of system_motion.ts)
function moveSystem (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'flown'>, pulls: Made<Pulls, 'pulls'>
): Made<Flown, 'moved'> {
  const { pair, settings, world, system, systemHoles, systemTuning } = p
  const { earth } = p.frame
  const { state } = clocks
  // They move by the field's law of gravity, its knobs and all, with no hole too
  systemTuning.gravity = state.gravityStrength
  copyOrbitTuning(systemTuning, state)
  const record = p.made.flown
  p.system.unit = moveStarSystem(
    system, systemHoles, record, flown.massShare, clocks, twoHoles, pair, pulls, settings, earth.flies && !(earth.clock > 0) ? 0 : world.light, ringings.sinceMerger, systemTuning,
    earth.central || state.blackHoleSize > 0, earth.central
  )
  // An Earth at the centre casts no shadow of a hole and bends no light (its mass turns a ray by 3 billionths of a radian, a hundred
  // thousandth of a pixel): what is drawn of a hole from here on is drawn by a shadow of no size
  if (earth.central) record.horizon = 0
  rideEarth(p, clocks)
  return record as unknown as Made<Flown, 'moved'>
}

// The camera of a view that flies round the Earth goes with its row, wherever its orbit and the pull of the others have it
function rideEarth (p: SceneParts, clocks: Made<Clocks, 'clocks'>) {
  const { earth } = p.frame
  if (!earth.flies) return
  const { state } = clocks
  const { kickedX, kickedY, kickedZ } = p.made.flown
  const { place, unit } = p.system
  const focal = focalOf(state, clocks.viewportWidth, clocks.viewportHeight)
  const at = 3 * earth.row
  const stands = earth.central ? 0 : unit
  rideRow(
    p.made.camera, p.pose, kickedX - focal * earth.head[2] + stands * place[at], kickedY - focal * earth.head[5] + stands * place[at + 1],
    kickedZ - focal * (earth.head[8] - 1) + stands * place[at + 2], focal
  )
}

// Where the holes stand and are seen, the lens's cameras, and how fast the holes move
function seeHoles (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'moved'>, camera: Made<Camera, 'camera'>,
  pulls: Made<Pulls, 'pulls'>
): Made<Sights, 'sights'> {
  const {
    own, hole, shadowShape, einsteinRatioAt, companionShape, companionRatioAt, settings, view, pose, holeMotion,
    seen, frame
  } = p
  const { frameScale, state } = clocks
  const { sinceMerger } = ringings
  const { horizon, massShare, companionRadius } = flown
  const { pivot, spin, companionSpin } = camera
  const { lighter, lensGrowth, skyOnly } = pulls
  const record = p.made.sights
  const composite = frame.composite
  record.composite = composite
  record.seenTurn = composite.turn
  // Where each hole and their centre stand and are seen, and the camera's pose the step and the frame take
  // (while the sheet is drawn, over its wells: a diagram of where the holes stand)
  layHolesSeen(record, settings, frame, pose, hole, view, seen, state, twoHoles, flown, camera, p.holesStood, p.world.light, 1 - sheetDrawn(state), state.lensingEnabled ? state.lensingFormed : 0, frame.earth.flies)
  // The holes' spins as the line to each sees them
  const axes = p.made.axes
  axes.roll = camera.roll
  axes.spin = spin
  axes.companionSpin = companionSpin
  spinsAtHoles(
    axes, camera, pose, record.holeX - settings.vanishX, record.holeY - settings.vanishY, settings.companionX - settings.vanishX,
    settings.companionY - settings.vanishY, settings.focal, record.mainCarried.turned, record.secondCarried.turned
  )
  // Where the lens's camera stands from each hole, and the shadow and the Einstein ring it sees from there
  layLensSeen(record, settings, own, composite, record, einsteinRatioAt, companionRatioAt, horizon, companionRadius, lighter, lensGrowth, skyOnly)
  // The Earth, lighter than the hole of its size, bends light as its own mass does: the camera stands as many times farther
  // from it in its own Schwarzschild radii, and its Einstein ring is the one those rays draw, narrower by
  // the root of the share from far away, as a point mass's is. With no mass there is no lens
  record.lensU = massCamera(record.seenU, massShare)
  record.bodyRatio = massEinstein(record.einsteinRatio, massShare, record.cameraU)
  updateShadowShape(shadowShape, spin, axes.spinTilt, record.cameraU)
  updateShadowShape(companionShape, companionSpin, axes.companionSpinTilt, record.companionU)
  layFieldOrbit(settings, state)
  stepHoleMotion(settings, holeMotion, pivot, frameScale, companionRadius, sinceMerger, record)
  // The bodies of a star system for the step, which counts matter beside the holes' centre (step_system.ts)
  layStepSystem(settings, p.system, p.systemTuning, pivot, frameScale, flown.pairUnit, twoHoles, state.systemSpeed, state.gravityReach)
  return record as Made<Sights, 'sights'>
}

// Whether lines go round the main body: the orbiting stars' traces, or a flow's
function linesRound (state: SimulationSettings) {
  if (state.orbitCount > 0) return true
  for (let slot = 0; slot < FLOW_KEYS.length; slot++) if (state[FLOW_KEYS[slot].brightness] > 0) return true
  return false
}

// The camera's climb, what stands in front of the holes, and the struck hole's ringing and the horizon's shape
function layFronts (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'moved'>, camera: Made<Camera, 'camera'>,
  sights: Made<Sights, 'sights'>
): Made<Fronts, 'fronts'> {
  const {
    own, ringTiming, struck, ringNow, merged, pairOval, holeShape, struckShape, ringRead, pair, settings, pose,
    pairPlane, climbPair, climbPlace, climbMetric, lonePlane
  } = p
  const { state } = clocks
  const { ownTilt, ownAxis } = twoHoles
  const { horizon, massShare, companionRadius } = flown
  const { pivot, sceneRight, sceneUp, sceneToward, spin, companionSpin } = camera
  const { composite, seenTurn } = sights
  const { axes } = p.made
  // The camera's own climb out of the holes' wells (pair_metric.ts)
  layCameraClimb(settings, pose, pivot, climbPair, climbPlace, climbMetric)
  // What stands in front of the holes (lens_trace.ts), and how each hole's rays show the other (pair_sight.ts)
  layLensFronts(settings, composite, state, sights, horizon, companionRadius, massShare, pivot, spin, axes.spinAxis, companionSpin, axes.companionSpinAxis)
  p.mainBeside.turn = axes.spinAxis
  p.secondBeside.turn = axes.companionSpinAxis
  layPairBends(
    composite, settings, p.mainBeside, p.secondBeside, sights.holeSeen ? sights.holeAway : 0, sights.companionHere ? sights.companionAway : 0,
    horizon, companionRadius, massShare, pivot, state.lensingEnabled ? state.lensingFormed : 0
  )
  // The plane the ringing oval lies in: the pair's while there is one. A hole alone has no orbit, and its
  // ringing keeps the plane across the line of flight, the one a blast at the hole is seen in
  const inPlane = pair.companion > 0
  if (!inPlane) tiltPlane(state.loneTilt, state.loneNode, lonePlane)
  const ringPlane = inPlane ? pairPlane : lonePlane
  // The struck hole's ringing and the horizon's shape (ring_modes.ts)
  const ringPower = layRinging(
    struck, ringTiming, ringPlane, ringNow, ringRead, holeShape, struckShape, pairOval, merged, seenTurn, own, state,
    ringings, spin, sceneRight, sceneUp, sceneToward, ownTilt, ownAxis
  )
  const record = p.made.fronts
  record.ringPower = ringPower
  return record as Made<Fronts, 'fronts'>
}

// The sheet laid before the step
function laySheet (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'moved'>, camera: Made<Camera, 'camera'>,
  sights: Made<Sights, 'sights'>
): Made<LaidSheet, 'laidSheet'> {
  const { hole, pair, settings, pose, equator, pairPlane, turned, frame } = p
  // The space sheet laid before the step, and the share of the field that rides it (laySheetBeforeStep in
  // space_grid.ts)
  const record = p.made.laidSheet
  laySheetBeforeStep(frame, settings, hole, pair, pose, equator, pairPlane, turned, clocks, flown, camera, sights, NEAR_DEPTH, record)
  return record as Made<LaidSheet, 'laidSheet'>
}

// The shape the field gathers into, and the newborn's past
function layShapeAndPast (p: SceneParts, clocks: Made<Clocks, 'clocks'>): void {
  const { held, spawn, settings, frame } = p
  const { viewportWidth, viewportHeight, animationTime, dt, state } = clocks
  // A shape the field gathers into (stepShape of step_shape.ts), laid by its own module, the step told the share
  // of the field it holds
  layShape(frame.shape, state, shapeFor(p.shapes, 0, state.shapeA), shapeFor(p.shapes, 1, state.shapeB), viewportWidth, viewportHeight, animationTime, dt)
  settings.shapeHeld = frame.shape.held
  // How long the step carries newborn through their past (layNewbornPast in orbit_age.ts)
  layNewbornPast(settings, spawn, frame, held, clocks.from.unsettled)
}

// The pose the field is stepped with, where the next step's strokes start from
function keepPose (view: SceneParts['view'], settings: StepSettings) {
  view.yaw = settings.cameraYaw
  view.pitch = settings.cameraPitch
  view.roll = settings.cameraRoll
  view.lookYaw = settings.cameraLookYaw
  view.lookPitch = settings.cameraLookPitch
  view.moveRight = settings.cameraMoveRight
  view.moveUp = settings.cameraMoveUp
  view.moveIn = settings.cameraMoveIn
  view.stepped = true
}

// A pair's holes for the stars beside them (orbitBeside of particle_renderer.ts), `main` and `second` as their light left
// them, `mainSize` and `secondSize` their sizes by mass, 0 for no second
function layStarsBeside (out: Float32Array, main: HoleCarried, second: HoleCarried, mainSize: number, secondSize: number) {
  let gapSq = 0
  for (let i = 0; i < 3; i++) {
    out[i] = main.off[i]
    out[4 + i] = second.off[i]
    out[8 + i] = second.stands[i] - second.off[i] - main.stands[i] + main.off[i]
    gapSq += out[8 + i] * out[8 + i]
  }
  const reach = mainSize > 0 && secondSize > 0 ? Math.sqrt(gapSq) / (mainSize + secondSize) : 0
  out[3] = reach * mainSize
  out[7] = reach * secondSize
}

// The orbiting stars and a torn star's debris
function stepStars (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'moved'>,
  pulls: Made<Pulls, 'pulls'>, swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>, stars = true
): void {
  const {
    own, ringEnergy, orbiters, orbitTuning, starIndexTable, starBodies, system, starDraw, pair, spawn, settings, world, view, equator,
    frame
  } = p
  const { frameScale, dt, present, state, reducedMotion } = clocks
  const {
    mainSceneX, mainSceneY, mainSceneZ, companionSceneX, companionSceneY, companionSceneZ, shadowRadius
  } = twoHoles
  const { speed, holeGrowth, massShare, horizon, companionRadius } = flown
  const { lighter, mainTaken, secondTaken, starPush } = pulls
  const { ringFed } = swirls
  const { seenTurn, holeX, holeY } = sights
  // A frozen frame keeps the scene texture; only the composite (lens, flash, title) is redrawn
  frame.updateScene = frameScale > 0
  frame.present = present
  frame.matterAlone = clocks.from.matterAlone === true
  // The orbiting stars move by the field's law of gravity, its knobs and all (bodyPull in orbiters.ts), and a
  // flow's Gravity Pace reads it, frozen frame or not
  orbitTuning.gravity = settings.gravityStrength
  copyOrbitTuning(orbitTuning, state)
  if (frame.updateScene) {
    // The renderer steps the field on the graphics card (field_step.ts) with the numbers gathered above;
    // what it leaves in the photon ring lands where the ring's pattern has turned to, and fades with it
    frame.fieldTick++
    frame.ringTurned = ringEnergy.phase
    frame.ringKeep = ringKeep(dt, state.ringAfterglow)
    keepPose(view, settings)
    // The orbiting stars and a torn star's debris, by their own module (orbiters.ts), a star system's bodies pulling them
    starDraw.grown = pair.growth
    starDraw.pace = state.orbitSpeed !== 0 ? state.systemSpeed / state.orbitSpeed : 0
    starDraw.shown = state.systemSpeed
    if (stars) {
      stepTheStars(
        frame, own, orbiters, orbitTuning, starIndexTable, starBodies, pair, settings, state, world, spawn.palette, equator, seenTurn, dt, speed,
        mainSceneX, mainSceneY, mainSceneZ, companionSceneX, companionSceneY, companionSceneZ, shadowRadius, mainTaken, secondTaken, holeGrowth,
        massShare, lighter, starPush, holeX, holeY, system.count > 0 ? starDraw : null
      )
    }
    layStarsBeside(frame.orbitBeside, sights.mainCarried, sights.secondCarried, horizon * massShare, companionRadius)
    if (ringFed) stepRingEnergy(ringEnergy, dt, state.ringAfterglow, reducedMotion ? 0 : state.ringFlowSpeed)
  }
}

// The flows. `feeds`: whether what they leave in the ring joins its light, once a frame
function stepFlows (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'moved'>,
  camera: Made<Camera, 'camera'>, pulls: Made<Pulls, 'pulls'>, swirls: Made<Swirls, 'swirls'>,
  sights: Made<Sights, 'sights'>, feeds = true
): void {
  const {
    hole, ringEnergy, orbitTuning, settings, equator, pairPlane, flowLeaned, flowBase, flowAxis, flowOrbits, frame
  } = p
  const { shortSide, dt, state } = clocks
  const { shadowRadius } = twoHoles
  const { horizon, massShare, kickedX, kickedY, kickedZ, companionRadius, placeRadius } = flown
  const { pivot, spin, spinTilt, spinAxis, companionSpin, companionSpinTilt, companionSpinAxis } = camera
  const { lighter, aloneGrowth } = pulls
  const { ringFed } = swirls
  const { seenTurn, holeX, holeY, holeScale, companionScale, centreX, centreY, centreScale } = sights
  // The flows, by their own module (flows.ts)
  layFlows(
    frame, settings, state, hole, ringEnergy, orbitTuning, equator, pairPlane, flowLeaned, flowBase, flowAxis, flowOrbits, shortSide, dt,
    shadowRadius, horizon, massShare, kickedX, kickedY, kickedZ, companionRadius, placeRadius, pivot, spin, spinTilt, spinAxis, companionSpin,
    companionSpinTilt, companionSpinAxis, lighter, aloneGrowth, ringFed && feeds, seenTurn, holeX, holeY, holeScale, companionScale, centreX, centreY,
    centreScale, sights.mainCarried, sights.secondCarried
  )
}

// The particles' tint, the camera's zoom and where it looks, and the title laid there (layTitle of title_life.ts)
function layLook (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'moved'>,
  swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>
): Made<Zoomed, 'zoomed'> {
  const { blast, titleLife, pair, settings, frame } = p
  const { titleSprite } = p.handed
  const { viewportWidth, viewportHeight, shortSide, state, reducedMotion } = clocks
  const { shadowRadius } = twoHoles
  const { flightU, centerX, centerY, horizon, captureRadius } = flown
  const { gravity } = swirls
  const { holeX, holeY, holeScale, centreX, centreY } = sights
  // The particles' tint, by the one shift of light (shift_light.ts)
  layFlightTint(frame, state, flightU, reducedMotion)
  frame.heatScale = heatScale(state.discKelvin, heatScratch)
  readBackground(p, state)
  // The trails fade every frame by its share of a 60 Hz frame's fade, and the particles' light is laid by
  // its share of a 60 Hz frame's (the renderer works both out from the frame's length)
  frame.fadeRate = trailRate(state.trailIntensity)
  frame.steadyTrails = clocks.from.steadyTrails === true

  // The camera's zoom and where it looks, by the camera's own module (camera_pose.ts)
  // Round the Earth it holds the picture's middle, as a lens does (earth_pass.ts); the Earth's own stands far below the frame
  const record = p.made.zoomed
  const lensed = frame.earth.flies
  layZoom(
    record, state, blast.kick, pair.companion, settings.companionX, settings.companionY,
    // Over a globe with no hole a pan is counted as the camera's moves are (layCamera), or a zoom could go toward its middle alone
    shadowRadius > 0 || !globeAlone(state) ? shadowRadius : state.gridLatticeUnit * shortSide,
    lensed ? viewportWidth / 2 : centreX, lensed ? viewportHeight / 2 : centreY, holeX, holeY,
    viewportWidth, viewportHeight
  )
  // The title, laid round the point the zoom leaves where it is, by its own module (title_life.ts)
  layTitle(
    frame.title, titleLife, titleSprite, state, viewportWidth, viewportHeight, shortSide, centerX, centerY, record.cameraZoom, record.zoomX,
    record.zoomY, horizon, gravity, settings.orbitalStrength, settings.gravityReach, captureRadius, holeScale
  )
  return record as Made<Zoomed, 'zoomed'>
}

// The composite's numbers: the holes, the lens, the traced disc, the horizons' grids, the rings
function layLens (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'moved'>, camera: Made<Camera, 'camera'>,
  pulls: Made<Pulls, 'pulls'>, swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>,
  fronts: Made<Fronts, 'fronts'>, zoomed: Made<Zoomed, 'zoomed'>
): void {
  const { own, ringEnergy, pair, shadowShape, settings, world, discAxis, frame } = p
  const { animationTime, dt, pixelRatio, state, reducedMotion } = clocks
  const { horizon, starAt, secondAt, massShare, companionRadius, placeRadius } = flown
  const { spin } = camera
  const { lighter, lensHorizon } = pulls
  const { ringFed } = swirls
  const { composite } = sights
  const { ringPower } = fronts
  const { cameraZoom } = zoomed
  const lensShare = layLensTrace(composite, state, settings, sights, animationTime, horizon, lighter, lensHorizon)
  layHoleLens(composite.holeLens, composite, state, sights, settings.focal, massShare, companionRadius > 0, p.ringSought)
  // The light followed round a pair (pair_rays.ts), at the places and by the clock the holes are drawn by
  layPairRays(
    composite, settings, p.pose, camera.pivot, pair, p.pairPlane, p.mainBeside, p.secondBeside, p.spins, world.light * camera.pivot / settings.focal,
    1 - sheetDrawn(state), companionRadius > 0 ? lensShare : 0, composite.traceU, sights.companionU
  )
  layTracedDisc(
    composite, frame.flows, state, settings, massShare, placeRadius, spin, p.made.axes.spinTilt, p.made.axes.spinAxis, discAxis, heatScratch,
    sights.holeX - settings.vanishX, sights.holeY - settings.vanishY
  )
  composite.discSurface = starAt * SHADOW_RADII
  // (the shadow, the rings and the grids by the spins as the line to each hole sees them)
  const { axes } = p.made
  layStretch(composite, state, settings, sights, shadowShape, horizon, spin, axes.spinTilt, axes.spinAxis)
  // A white hole's surface in the shadow, the show's (composite_show.ts)
  layWhiteHole(composite, state, horizon)
  layHorizonGrids(composite, own, state, settings, camera, axes, sights, world, dt, reducedMotion, horizon, companionRadius, lensShare, pair.omega)
  layRing(composite, state, ringEnergy, axes, settings.cameraClimb, ringPower, ringFed, pixelRatio, cameraZoom, starAt > 0, secondAt > 0)
}

// Seconds the page takes to come to the pace Auto Orbit is set to: its layers are drawn by a lens the motion widens, and one
// that jumps leaves the trails behind
const PACE_LAG = 0.4

// The motion the camera is seen by (camera_motion.ts), the lens the layers are drawn through for it, and where a mark or a
// caption finds the holes
function layMotion (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, camera: Made<Camera, 'camera'>, sights: Made<Sights, 'sights'>, zoomed: Made<Zoomed, 'zoomed'>
): void {
  const { view, pose, settings, world, frame } = p
  const { state, from, dt, viewportWidth, viewportHeight } = clocks
  const { composite } = sights
  const { cameraMotion, motionLens, motionEye } = composite
  const share = state.cameraOwnSpeed
  const orbit = share * state.cameraSpin
  if (from.filmed || dt > 0) view.pace += (orbit - view.pace) * (from.filmed ? 1 : -Math.expm1(-dt / PACE_LAG))
  if (Math.abs(orbit - view.pace) < 0.01) view.pace = orbit
  const { velocity, flight, own } = camera
  const earth = frame.earth.flies
  const rates = share > 0 ? from.cameraPace : undefined
  velocity.fill(0)
  if (view.pace !== 0 || rates) {
    const move = share * own.moveUnit
    cameraVelocity(
      own, (view.pace + (rates ? share * rates.cameraYaw : 0)) * DEGREE, rates ? share * rates.cameraPitch * DEGREE : 0, rates ? move * rates.cameraMoveRight : 0,
      rates ? move * rates.cameraMoveUp : 0, rates ? move * rates.cameraMoveIn : 0, earth ? p.carryEarth : null, false, velocity
    )
    // Round the Earth all speeds are its true ones: a scene unit is so many kilometres
    const light = earth ? LIGHT_KM_S / frame.earth.unit : world.light * own.pivot / settings.focal
    for (let k = 0; k < 3; k++) velocity[k] /= light
  }
  if (share > 0 && earth) {
    cameraVelocity(own, 0, 0, 0, 0, 0, p.carryEarth, true, flight)
    // and its row's own, whose light is slower than life's by as much
    const { system } = p
    const goes = share * frame.earth.slower * state.systemSpeed
    const at = 3 * frame.earth.row
    for (let k = 0; k < 3; k++) velocity[k] += share * flight[k] * frame.earth.unit / LIGHT_KM_S + goes * (system.centreMoving[k] + (frame.earth.central ? 0 : system.moving[at + k]))
  }
  layCameraMotion(cameraMotion, velocity, pose, sights.holeX - settings.vanishX, sights.holeY - settings.vanishY, settings.focal, sights.holeScale > 0 ? composite.traceU : 0)
  // The picture's middle is the sky's (placeSky of particle_renderer.ts), its lens the field's, round the Earth a long one
  motionEye[0] = viewportWidth / 2 + (settings.vanishX - viewportWidth / 2) * state.skyCenter
  motionEye[1] = viewportHeight / 2 + (settings.vanishY - viewportHeight / 2) * state.skyCenter
  motionEye[2] = settings.focal
  layMotionLens(
    motionLens, cameraMotion, viewportWidth, viewportHeight, motionEye[0], motionEye[1], motionEye[2], zoomed.cameraZoom, zoomed.zoomX, zoomed.zoomY
  )
  settings.clipMargin = LEAST_MARGIN + motionLens[3]
  frame.grid.motion.set(cameraMotion)
  frame.grid.motionEye.set(motionEye)
  if (!(cameraMotion[3] > 0)) return
  motionPlace(cameraMotion, composite.holeShownX, composite.holeShownY, motionEye[0], motionEye[1], motionEye[2], placed)
  composite.holeShownX = placed[0]
  composite.holeShownY = placed[1]
  motionPlace(cameraMotion, composite.companionShownX, composite.companionShownY, motionEye[0], motionEye[1], motionEye[2], placed)
  composite.companionShownX = placed[0]
  composite.companionShownY = placed[1]
}
const placed = new Float64Array(3)

// The bodies' numbers, and the blast's light
function layFaces (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'moved'>, camera: Made<Camera, 'camera'>,
  sights: Made<Sights, 'sights'>
): Made<Faces, 'faces'> {
  const { own, hole, starTurn, blast, settings, world, pose } = p
  const { magnetosphere } = p.handed
  const { shortSide, explosionReach, dt, from, state, reducedMotion } = clocks
  const { worldAt } = flown
  const { spin, axisRight, axisUp, axisToward } = camera
  const { composite, centreX, centreY, centreScale } = sights
  // How a neutron star in the hole's stead is turned (star_surface.ts), which its field's lines are drawn by
  turnNeutron(own, state, dt)
  starFrame(axisRight, axisUp, axisToward, pose[0], -pose[3], -pose[6], own.neutronTurned + state.neutronPhase * DEGREE, state.neutronTilt * DEGREE, starTurn)
  own.planetTurned = (own.planetTurned + dt * state.planetSpin) % 360
  composite.worldRim = worldAt > 0 ? worldAt : 1
  readSceneColor(composite.ringReceding, state.ringColorReceding)
  // The blast as the camera sees it: at the black hole, its fronts as much larger as it stands nearer (blast.ts)
  const frontScale = centreScale
  layBlastSeen(composite, blast, state, centreX, centreY, frontScale, shortSide, explosionReach, world.light)
  // Its dust as clouds in space (blast_dust.ts), which take the echo's light from the sheet's share of it
  layBlastDust(p.frame.dust, state, blast.echoPower, blast.lightFront * explosionReach, blast.matterFront * explosionReach, world.light / state.lightCrossTime, shortSide)
  // and whose star left behind the composite draws, as bright as it lights them
  composite.dustCore *= state.dustVolume
  if (p.frame.dust.on > 0) {
    composite.echoPowerNow *= 1 - state.dustVolume
    composite.echoPower *= 1 - state.dustVolume
  }
  // The exploding star itself, which stands in the glow's and the ember's stead (supernova.ts)
  laySupernova(p.frame.supernova, state, composite, blast, frontScale, shortSide)
  // The look of the list's near stars (sun.ts)
  laySun(p.frame.system.sun, state, dt)
  // An opaque ball at the centre (centre.ts); the real Earth's is laid with the list, below
  if (p.frame.earth.row < 0) layBall(settings, p.frame.supernova.frame, p.frame.dust.on > 0, centreX, centreY, centreScale, shortSide)
  // The bodies of a star system (system_light.ts), those behind the traced disc's plane under it
  const sky = p.made.neutronSky
  sky.turned = own.neutronTurned
  sky.magnetosphere = magnetosphere
  sky.axisRight = axisRight
  sky.axisUp = axisUp
  sky.axisToward = axisToward
  sky.spin = spin
  sky.companionSpin = camera.companionSpin
  const planets = p.made.planetSky
  planets.turned = own.planetTurned
  planets.earth = p.frame.earth
  planets.swingX = reducedMotion ? 0 : from.tilt.x * state.planetParallax
  planets.swingY = reducedMotion ? 0 : from.tilt.y * state.planetParallax
  layStarSystem(p.frame.system, p.system, p.systemHoles, state, settings, hole, flown, pose, composite.discShare > 0 ? composite.discTurn : null, sights, sky, planets, composite.cameraMotion)
  // The Earth as its painter sees it, and as it hides and shades the field's matter (earth.ts)
  layEarth(p.frame.earth, settings.ball, state, pose)
  // With no hole what is laid before the centre and behind it (centre.ts)
  if (state.fieldEnabled || linesRound(state)) sortByCentre(settings)
  // and those of them that feed what they go round, with their gas (donor.ts)
  layDonors(p.frame.system.donors, own, state, p.frame.system, p.system, p.systemHoles, readStarSystem(state.starSystem), dt)
  const record = p.made.faces
  record.frontScale = frontScale
  return record as Made<Faces, 'faces'>
}

// The composite's numbers: the blast's echo on the dust
function layEcho (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'moved'>,
  camera: Made<Camera, 'camera'>, pulls: Made<Pulls, 'pulls'>, sights: Made<Sights, 'sights'>,
  faces: Made<Faces, 'faces'>
): void {
  layDustEcho(p, clocks, twoHoles, flown, camera, pulls, sights, faces)
}

// The composite's numbers: the horizon's oval and bend, the waves, the sky, the shake, the bloom, the grade
function layWaves (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>,
  ringings: Made<Ringings, 'ringings'>, flown: Made<Flown, 'moved'>, sights: Made<Sights, 'sights'>,
  zoomed: Made<Zoomed, 'zoomed'>, faces: Made<Faces, 'faces'>
): void {
  const {
    own, blast, mergerRing, struck, merged, holeShape, struckShape, struckQuad, pair, settings, world,
    equator, frame, sheetAsked, sheetLaid
  } = p
  const { viewportWidth, viewportHeight, animationTime, shortSide, explosionReach, dt, state, reducedMotion } = clocks
  const { shadowRadius } = twoHoles
  const { sinceRing, sinceMerger, mergerUnit } = ringings
  const { horizon, pairUnit } = flown
  const { composite, seenTurn, centreX, centreY, centreScale } = sights
  const { cameraZoom, zoomX, zoomY } = zoomed
  const { frontScale } = faces
  // The blast's dust drift, its wave's front and the remnant's glow (blast.ts)
  layBlastWaves(composite, blast, state, reducedMotion, explosionReach, frontScale, shortSide)
  // The ringing horizon's oval and the struck hole's bend (ring_modes.ts), and the camera in its field (camera_wave.ts)
  const oval = layHoleRing(composite, struck, horizon, sinceRing, state.ringdownAmplitude, holeShape, struckShape, struckQuad, seenTurn)
  layCameraWave(struck, oval, sinceRing, shadowRadius, own.lensCamera, world.light, state.ringdownAmplitude, seenTurn, composite.cameraWave)
  // The gravitational waves of a struck hole, of the pair and of the hole two leave (merger_ring.ts)
  layGravityWaves(
    composite, struck, merged, mergerRing, pair, sheetAsked, sheetLaid, own.mergerBuilt, equator, world.light, state.ringdownAmplitude,
    state.companionHandover, sinceRing, sinceMerger, mergerUnit, pairUnit, shadowRadius, centreX, centreY, centreScale,
    viewportWidth, viewportHeight
  )
  // The sky: the stars, the nebula, the cosmic web and the plasma (composite_sky.ts)
  laySky(composite, own, state, settings.vanishX, settings.vanishY, shortSide, settings.focal, dt)
  // The galaxy, a body of the scene at the holes' place (galaxy.ts)
  layGalaxy(frame.galaxy, state, settings, p.pose, pivotOf(state), flown, shortSide, dt)
  // and a star cluster there (star_cluster.ts)
  layCluster(frame.cluster, state, settings, p.pose, pivotOf(state), flown, shortSide, dt)
  // and two galaxies that meet (galaxies_meet.ts)
  layMeeting(frame.meeting, state, settings, p.pose, pivotOf(state), shortSide, dt)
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
  frame.cutZoom = cutZoomOf(state.cameraCutZoom)
  // The film look: the shake, the letterbox, the bloom and the grade, laid by its own module (film_look.ts)
  layFilm(composite, frame.bloom, frame.grade, own, state, shake, animationTime, dt, viewportHeight)
  layPhoto(frame.photo, state, frame.fieldSeed)
}

// The sheet as it is drawn: the flash, its photons, the beams, the field's ring
function laySheetLight (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, flown: Made<Flown, 'moved'>, sights: Made<Sights, 'sights'>,
  laidSheet: Made<LaidSheet, 'laidSheet'>
): Made<SheetLight, 'sheetLight'> {
  const { own, photonTrace, fieldTrace, frame } = p
  const { shortSide, state } = clocks
  const { planetAt, worldAt, massShare } = flown
  const { composite } = sights
  const { grid, wellWidth, wellStar } = laidSheet
  // The lensed grid (space_grid.ts)
  layGridSky(composite, state, massShare, shortSide)
  // The flash on the sheet, the sheet's drawing, the medium, Light Front's field and the photons (photons.ts)
  laySheetFlash(grid, own, state, Math.max(planetAt, worldAt), wellWidth, wellStar, fieldTrace, photonTrace, frame.photons)
  // The sheet's waves, which the grid program draws and the particles and photons on the sheet ride, from the sky's
  // Sheet Beams (beams.ts): two beams along the dented surface, one near the well and one far, at one pace
  layBeams(frame.beams, grid, state)
  // The dashed circle where Light Front's field for light ends (field_ring.ts), white at Field Line
  const ring = frame.fieldRing
  layFieldRing(ring, state, grid.throat)
  const record = p.made.sheetLight
  record.ring = ring
  return record as Made<SheetLight, 'sheetLight'>
}

// Sheet Marks, the sheet's waves, and the lattice
function layMarksAndLattice (
  p: SceneParts, clocks: Made<Clocks, 'clocks'>, twoHoles: Made<TwoHoles, 'twoHoles'>, flown: Made<Flown, 'moved'>,
  camera: Made<Camera, 'camera'>, swirls: Made<Swirls, 'swirls'>, sights: Made<Sights, 'sights'>,
  laidSheet: Made<LaidSheet, 'laidSheet'>, sheetLight: Made<SheetLight, 'sheetLight'>
): void {
  const { own, marksView, marksWork, starTurn, settings, world, pose, frame } = p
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
  // a star's magnetic field's lines
  if (marked) {
    layMarksView(
      marksView, state, settings, own, starTurn, magnetosphere, horizon, world.light, wellWidth, planetAt, starSeen, dt,
      spin, spinLength, sceneRight, sceneUp, sceneToward, ownTilt, ownAxis
    )
  }
  layMarks(frame.marks, state, grid, marksView, marksWork)
  waveRidden(grid, composite, state, settings.ride, ring.brightness, marked)

  // The lattice (space_lattice.ts)
  layLattice(frame.lattice, state, settings, pose, pivot, shadowRadius, shortSide, horizon, companionRadius)
}
