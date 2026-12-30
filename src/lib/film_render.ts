// Plays a film (film.ts) off the page: a scene of its own on a canvas of the film's size, advanced by a
// fixed step with no clock, so a slow machine draws the same frames as a fast one, only later. The frames
// go to an mp4 (WebCodecs through mediabunny, loaded only when a film is rendered, or the encoder the
// film server's browser brings) or onto one contact sheet an agent can look at before it renders.
import { SIMULATION_SETTING_SPECS } from './simulation_specs'
import { useParticleStore } from '../store/particle_store'
import { REFERENCE_FPS } from './units'
import { TRAIL_DARK, TRAIL_MOST, getRenderingContext, trailRate, type FilmPrograms } from './particle_renderer'
import { filmPrograms, layableNow, programsLacking, programsWith } from './film_programs'
import { beginFilmWait } from './film_wait'
import { createScene, type Scene, type SceneCopy, type SceneInput } from './scene'
import { copyState, putState, type StateCopy } from './state_copy'
import { packScene, unpackScene, type PackedScene } from './copy_file'
import { cardName, createKeeper, readCopy, type CopyTold } from './render_copy'
import { layState, tellState, type BytesOut, type StateTree } from './state_file'
import type { TitleSprite } from './title_sprite'
import { makeTitleSprite } from './title_draw'
import { TITLE_DRAWN_KEYS, titleStyleOf } from './title_life'
import { tracksPart, type FilmTrack } from './film_track'
import type { StreamTargetChunk } from 'mediabunny'
import { applyTracks, filmFade, filmSpeed, loopTime, planFilm, type FilmPlan } from './film'
import { keyFramesApart } from './film_parts'
import { createFilmSteps, filmInput, loopFrames } from './film_play'
import { createCrowd, crowdNotes, drawCaptions, loadCaptionFonts } from './film_captions'
import { drawGraphics, drawnLive, loadGraphicImages, type FilmImages } from './film_graphics'
import { type EarthHeld, readEarth } from './earth_load'
import { readPlanetMap } from './planet_map'
import { readMagnetosphereTable } from './magnetosphere_load'
import type { Magnetosphere } from './magnetosphere'
import { readRemnantTable } from './remnant_load'
import type { Remnant } from './remnant_fit'
import { readMergerPhases } from './merger_load'
import type { MergerPhases } from './merger_fits'
import { makeShapeTable } from './shape_table'
import { filmShapes } from './film'
import { SHAPE_KEYS, type ShapeTable } from './shape_spec'
import { clamp, fail } from './agent_values'
import { createFramePacker, packable, type FramePacker } from './frame_pack'
import { createPastPace, followPast, pastWords, type PastPace } from './past_pace'
import { note, type PlanNote } from './plan_notes'
import { fieldOf, glErrors, tilesTold, watchFilm, watchTiles, type TileNumbers } from './film_watch'
import type { FilmPart } from './picture_numbers'
import { hasFace, wearsMap } from './star_system'

// A film waits for its faces: a title in a fallback face would be a different video
const FONT_WAIT_MS = 8000
// Frames drawn between two breaths of the page, so it stays responsive and a cancel is heard
export const FRAMES_PER_BREATH = 24
// Bits per pixel per frame: the field is fine detail in motion, which costs more than ordinary video
const QUALITY_BITS = { medium: 0.12, high: 0.25, max: 0.45 } as const
// The quantizer the card's encoder in the browser is driven by, for each quality: lower is finer. Told a
// bitrate, that encoder holds one picture whatever the budget (38.5 dB against the still at 1080p and at
// 4K alike, 15 of the 124 Mbit/s a 4K film at high is given). At 20 a 4K film at 60 fps comes to about
// 105 Mbit/s and 45.6 dB, at 24 to 65 and 44.5, at 16 to 165 and 46.3; 1080p to 45, 28 and 71 Mbit/s
const QUALITY_QUANTIZER = { medium: 24, high: 20, max: 16 } as const
export type FilmQuality = keyof typeof QUALITY_BITS
// The fastest film the bits are counted for; see where the bitrate is set
const BITRATE_FPS = 60
const AUDIO_BITRATE = 160_000
// The shortest packet an audio encoder makes, in samples; the file's index is given room for that many
const SHORTEST_AUDIO_PACKET = 960
// H.264 levels from 4.2 up: the level, the most macroblocks a frame may hold, the most a second, and the
// most bits a second in the High profile
const AVC_LEVELS = [
  [42, 8704, 522_240, 62_500_000], [50, 22_080, 589_824, 168_750_000], [51, 36_864, 983_040, 300_000_000],
  [52, 36_864, 2_073_600, 300_000_000], [60, 139_264, 4_177_920, 300_000_000], [61, 139_264, 8_355_840, 600_000_000],
  [62, 139_264, 16_711_680, 1_000_000_000]
] as const
// Longest side of a contact sheet, the most an agent's image reader keeps
const SHEET_SIDE = 1536
export const DEFAULT_SHEET_FRAMES = 9
export const MAX_SHEET_FRAMES = 24

export interface FilmProgress {
  phase: 'idle' | 'preparing' | 'rendering' | 'finishing' | 'done' | 'failed' | 'cancelled'
  frame: number
  frames: number
  // The newborn's past the film's field is carried through before its first frame (scene.settle), which can
  // take minutes in a corner of the knobs: its steps still to run and in all, 0 while none runs, and the line
  // that says how much is left and how long that takes at the pace so far (past_pace.ts), '' while none runs
  past: number
  pastSteps: number
  pastWords: string
}

export const progress: FilmProgress = { phase: 'idle', frame: 0, frames: 0, past: 0, pastSteps: 0, pastWords: '' }
// How far that past has come, for the film mode's stage, which says so while it waits (film_player.tsx)
export const filmPast: PastPace = createPastPace()
let busy = false
let cancelRequested = false

export const filmProgress = (): FilmProgress => ({ ...progress })

export function cancelFilm () {
  if (busy) cancelRequested = true
  return { cancelling: busy }
}

export const breathe = () => new Promise<void>(resolve => setTimeout(resolve, 0))

const settingsNumber = (value: unknown) => typeof value === 'number' ? value : 0

// The camera's Zoom the viewer's zoom keeps within: the slider's own range
const ZOOM_RANGE = SIMULATION_SETTING_SPECS.cameraZoom

// What of a plan a player is made for: a film that differs in one of these is another film
const FRAME_KEYS = ['duration', 'fps', 'frames', 'width', 'height', 'scale', 'seed', 'warmup', 'settle', 'loop'] as const
// The settings whose tracks something is made from before the first frame (the title's sprites, a planet's
// map): a change to one of these tracks needs a new player
const PREPARED_KEYS = new Set<string>([...TITLE_DRAWN_KEYS, 'starSystem', 'earthPlace'])

// Milliseconds between two asks whether a new second scene's programs are compiled, in the film mode
const LOOP_POLL_MS = 50
// and whether a film's scene's programs are, before its first frame, or those a setting the viewer moves opens
export const PROGRAMS_POLL_MS = 100
// How soon a film's scene is first asked for them, each next ask twice as long after the last, up to PROGRAMS_POLL_MS: a
// browser that holds them compiled has them in milliseconds, and every still stood out a whole PROGRAMS_POLL_MS for them
const PROGRAMS_FIRST_POLL_MS = 4
// Fades a stretch drawn again from a copy begins earlier than the light it must outlast (fadeFrames): its first
// step's strokes, drawn where the copy's zoom jumps to the viewer's, are as old as the stretch and go too. They
// are one frame's light, which the trails at the copy hold too, with what came before it, so the brightest of
// the copy bounds them as it bounds the rest; a jump past Cut at Zoom draws none, and the viewer's turn none
// (scene.turnBefore)
const TAIL_MARGIN = 2
// Milliseconds after the film mode's wrap the next round's second scene is made, clear of the seam: making it
// holds the main thread about 28 ms once a round (a context and its field; RTX 3070), within a 30 fps
// film's frame
const LOOP_NEXT_MS = 500

// Asks the card to tell when it is done with all it was handed until now: true once it is, or once the context is gone. The
// browser moves the answer on between two tasks, never within one
function cardMark (gl: WebGL2RenderingContext) {
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  gl.flush()
  let done = fence === null
  return () => {
    if (!done && (gl.isContextLost() || gl.getSyncParameter(fence as WebGLSync, gl.SYNC_STATUS) === gl.SIGNALED)) {
      done = true
      gl.deleteSync(fence)
    }
    return done
  }
}

// A scene of the film's seed on a canvas of its own: the film's, or a looping film's second. Where the browser
// gives no WebGL 2 context, why, in words for the viewer (webgl2Context)
function makeFilmScene (plan: FilmPlan, input: SceneInput) {
  const glCanvas = document.createElement('canvas')
  const gl = getRenderingContext(glCanvas)
  if (typeof gl === 'string') return gl
  const scene = createScene(gl, plan.seed, input)
  // A compile the driver has begun cannot be stopped, and a program thrown away under it is waited for by the process
  // every tab is drawn by (ANGLE, Program::onDestroy: resolveLink). So the scene goes once the driver is done with what
  // it was handed, at once where it is
  const dispose = () => {
    if (scene.waiting() > 0) {
      setTimeout(dispose, PROGRAMS_POLL_MS)
      return
    }
    scene.dispose()
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return {
    glCanvas,
    gl,
    scene,
    // The browser took the context back (the card was reset, or its watchdog stopped a task that held it):
    // nothing drawn on it shows, and a film scene is never restored, so the film stops with words that say so
    lost: () => gl.isContextLost(),
    errors: () => glErrors(gl),
    mark: () => cardMark(gl),
    dispose
  }
}
type FilmScene = Exclude<ReturnType<typeof makeFilmScene>, string>
// A looping film's second scene, none where the browser gives no context (the film then plays without the
// dissolve, as where its programs do not build)
const makeSecondScene = (plan: FilmPlan, input: SceneInput) => {
  const made = makeFilmScene(plan, input)
  return typeof made === 'string' ? null : made
}
// What a film's lost context is told by (FilmScene's lost)
const CONTEXT_LOST = 'The browser took back the film\'s WebGL context: the graphics card was reset, or its watchdog stopped a task that held it.'

// Waits, the page live meanwhile, until the driver has compiled every program the film's frames take (its renderer's,
// then `programs`, those the film's settings and tracks open: film_programs.ts), `tell` hearing how many it has of how
// many, and then has its every frame drawn whole (scene.ready(true)), which then waits for none. Asked at once, that
// wait held the GPU process through the step's compile of minutes (575 s cold on the RTX 3070 since F43), past Chrome's watchdog, which lost the
// context: from 13.12.2026 every preview ended "its shaders did not build", and the next "WebGL 2 is not
// available". False when the programs did not build; a context lost meanwhile fails, since a lost context
// reads every program unfinished and none waiting, and the wait went on for ever. `goesOn` throws once no one waits for
// the film any more: what was not handed to the driver by then never is, so the next film's programs come behind fewer
async function sceneBuilt (made: FilmScene, programs: FilmPrograms, goesOn: () => void, tell?: (done: number, total: number) => void) {
  const { scene: target } = made
  let pause = PROGRAMS_FIRST_POLL_MS
  const wait = () => new Promise(resolve => {
    setTimeout(resolve, pause)
    pause = Math.min(pause * 2, PROGRAMS_POLL_MS)
  })
  // The programs still to come; the ask starts those the scene has not yet (scene.programs)
  const left = () => {
    const { done, total } = target.programs()
    tell?.(done, total)
    return total - done
  }
  const holds = () => {
    if (made.lost()) fail(`${CONTEXT_LOST} It went while the film's shaders compiled.`)
    goesOn()
  }
  // Asked before the renderer is made: one made for a film left would begin the programs of its effects
  const ready = () => {
    holds()
    return target.ready()
  }
  target.expect(programs)
  while (!ready()) {
    if (target.failed() || !target.starting()) return false
    left()
    await wait()
  }
  while (left() > 0) {
    holds()
    await wait()
  }
  holds()
  return target.ready(true)
}

// The film's own scene and the canvas its finished frames land on, captions included. `through` is the last
// frame the caller will draw: a looping film makes its second scene only when that reaches the frames the
// second scene's work starts in, so a preview of its earlier frames pays nothing for it. `opened`: settings the
// viewer has taken over already (setOverrides), whose programs are waited for with the film's own. `awaited`: whether
// the film is still waited for; once it is not, the player being made throws at its next wait and lets its scene go.
// `goesOn`: the player is to go on from a render's copy (its goOn), so its field is not born and nothing warms up
export async function createFilmPlayer (plan: FilmPlan, pixel: number, imageUrls?: Record<string, string>, through = Infinity, measure = true, opened: Readonly<Record<string, unknown>> = {}, awaited: () => boolean = () => true, goesOn = false) {
  const stillAsked = () => {
    checkCancelled()
    if (disposed || !awaited()) fail('The film was left while it was prepared')
  }
  if (!measure) plan.graphics = drawnLive(plan.graphics)
  applyTracks(plan, 0)
  // The film as it was planned, for its programs to be told from: the plan's own settings are written as it plays
  let planned: FilmPlan = { ...plan, settings: { ...plan.settings } }
  const input = filmInput(plan)
  const filmSteps = createFilmSteps(plan, input, time => track(time))
  const made = makeFilmScene(plan, input)
  if (typeof made === 'string') fail(`WebGL 2 is not available, so a film cannot be drawn. ${made}`)
  let { glCanvas, scene, lost, errors, mark: markCard } = made
  let disposeScene = made.dispose

  // A looping film (plan.loop): its first frame is the step after a lead-in of `lead` frames stepped as the
  // film's last frames are, after a warm-up at the film's own last seconds. A second scene of the same seed
  // plays that warm-up again while the film runs (from frame `warmFrom`, spread over the frames before the
  // blend) and that lead-in over the film's last `lead` frames, which it is laid over by a share rising to 1:
  // its next step is the state the first frame was drawn from, so the last frame runs into the first. In the
  // film mode the second scene then becomes the film's (`wrap`) and a new one is made for the next round. A
  // scene is never restarted to serve again: restart() leaves the pair, the camera's ease, the horizon's
  // turn, the clouds' drift and the renderer's own textures as they were, so a recycled scene would not draw
  // a fresh one's bytes
  const loops = plan.loop > 0
  const { lead, warmSteps, blendFrom, warmFrom } = loopFrames(plan)
  const twoScenes = loops && through >= warmFrom
  let second: FilmScene | null = null
  // Where the second scene is: started, warm-up steps taken, lead-in frames stepped
  let secondStarted = false
  let secondWarmed = 0
  let secondLed = 0
  let disposed = false
  const dropSecond = () => {
    second?.dispose()
    second = null
  }
  // Whoever paints the scene's Earth, one for each place the film shows it over
  const earths: EarthHeld[] = []
  const dispose = () => {
    disposed = true
    disposeScene()
    dropSecond()
    for (const earth of earths) earth.drop()
    earths.length = 0
  }
  // A render waits for the programs here, so the first frame is drawn like every other
  // The programs the driver has made of those a frame of the film takes: its own, then the ones the viewer's settings
  // opened after them (prepares)
  let programs = filmPrograms(planned, opened)
  const waited = beginFilmWait(performance.now())
  const scenes = twoScenes ? 2 : 1
  try {
    if (!await sceneBuilt(made, programs, stillAsked, (done, total) => waited.tell(done, scenes * total))) fail('The scene could not start: its shaders did not build')
    // Made once the first has its programs, which the driver then hands the second as they are: made together, each was
    // compiled twice at once
    if (twoScenes) second = makeSecondScene(plan, input)
    if (twoScenes && !(second && await sceneBuilt(second, programs, stillAsked, (done, total) => waited.tell(total + done, scenes * total)))) {
      dropSecond()
      plan.notes.push(note('loop', 'loop', 'loop: the second scene could not be made, so the film\'s end does not dissolve into its start'))
    }
  } catch (error) {
    dispose()
    throw error
  } finally {
    waited.end()
  }
  scene.resize(plan.width, plan.height, pixel, true)
  second?.scene.resize(plan.width, plan.height, pixel, true)
  // What crowds the film's words on the frames drawn, gathered as they are drawn; a film played in the film
  // mode (measure false) has no one to tell, and reads no frame back for it
  const crowd = measure ? createCrowd() : null

  const canvas = document.createElement('canvas')
  canvas.width = glCanvas.width
  canvas.height = glCanvas.height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) {
    dispose()
    fail('A 2D canvas is not available')
  }

  // The title's words are drawn now (title_draw.ts), since the scene only takes them and at their second there
  // is no waiting for a face: those the film starts with, and those each key of titleText brings, in the look
  // the film has at that key's second, each for the film's frame
  const titleTrack = plan.tracks.find(track => track.key === 'titleText' && track.words) ?? null
  let startTitle: TitleSprite | null = null
  let keyTitles: TitleSprite[] = []
  const drawTitle = () => makeTitleSprite(titleStyleOf(plan.settings), scene.width, scene.pixelRatio, FONT_WAIT_MS)
  // The key of titleText whose words each scene shows; -1 the film's first words
  const titleShown = new WeakMap<Scene, number>()
  // A film's pictures are read now too, so no frame waits for one
  let images: FilmImages | null = null
  // What every scene of the film is handed before it draws, its second and the film mode's later rounds' too:
  // the planet's map and the places of each shape of the field
  let planetMap: ImageBitmap | null = null
  let magnetosphere: Magnetosphere | null = null
  let remnant: Remnant | null = null
  let mergerPhases: MergerPhases | null = null
  const shapeTables = new Map<string, ShapeTable>()
  const handOver = (target: Scene) => {
    if (planetMap) target.setPlanetMap(planetMap)
    for (const earth of earths) target.setEarth(earth)
    if (magnetosphere) target.setMagnetosphere(magnetosphere)
    if (remnant) target.setRemnant(remnant)
    if (mergerPhases) target.setMergerPhases(mergerPhases)
    for (const [written, table] of shapeTables) target.setShape(written, table, true)
  }
  try {
    // The film's first words, for its first frame, a looping film's later rounds and a seek back before the
    // first key
    const [first] = await Promise.all([drawTitle(), loadCaptionFonts(plan)])
    startTitle = first
    scene.useTitle(first)
    second?.scene.useTitle(first)
    if (plan.graphics.length > 0) images = await loadGraphicImages(plan, imageUrls)
    // A planet's map too, for a film that ever shows one (planet_map.ts)
    const lists = [plan.settings.starSystem, ...plan.tracks.filter(track => track.key === 'starSystem').flatMap(track => track.words ?? [])]
    const valuesOf = (key: 'blackHoleSize' | 'earthPlace') => [plan.settings[key], ...plan.tracks.filter(track => track.key === key && track.target === 'settings').flatMap(track => [...track.values])]
    if (lists.some(list => wearsMap(list, valuesOf('blackHoleSize').some(size => size > 0)))) planetMap = await readPlanetMap()
    // The Earth's maps too, whole, those of every place the film shows it over (earth_load.ts)
    if (lists.some(list => hasFace(list, 'earth'))) {
      for (const place of new Set(valuesOf('earthPlace').map(Math.round))) earths.push(await readEarth(place, measure))
    }
    // A twisted star's magnetosphere too, for a film whose star is ever twisted (magnetosphere_load.ts)
    const starred = lists.some(list => hasFace(list, 'neutron'))
    const twisted = plan.settings.neutronTwist > 0 || plan.tracks.some(track => track.key === 'neutronTwist' && track.target === 'settings' && track.values.some(value => value > 0))
    if (starred && twisted) magnetosphere = await readMagnetosphereTable()
    // The surrogate of the hole two leave too, for a film that ever has a second hole (remnant_load.ts), so its
    // merger is kicked alike at every render
    const paired = plan.settings.companionSize > 0 ||
      plan.tracks.some(track => track.key === 'companionSize' && track.target === 'settings' && track.values.some(value => value > 0))
    if (paired) remnant = await readRemnantTable()
    // And the merger's phases (merger_load.ts), so every render of it rings with the model's from its first frame
    if (paired) mergerPhases = await readMergerPhases()
    // Every shape the film writes, its words in the film's title look, so no frame waits for one
    // (shape_table.ts); made in turn and kept in the order written, so every render hands them over alike
    for (const [written, where] of filmShapes(plan)) {
      try {
        shapeTables.set(written, await makeShapeTable(written, titleStyleOf(plan.settings), imageUrls, FONT_WAIT_MS))
      } catch (error) {
        throw new Error(`${where}: the shape ${JSON.stringify(written.slice(0, 60))} cannot be drawn: ${error instanceof Error ? error.message : String(error)}`)
      }
    }
    handOver(scene)
    if (second) handOver(second.scene)
    if (titleTrack) {
      const made: TitleSprite[] = []
      for (let key = 0; key < titleTrack.times.length; key++) {
        applyTracks(plan, titleTrack.times[key])
        made.push(await drawTitle())
      }
      keyTitles = made
      applyTracks(plan, 0)
    }
  } catch (error) {
    dispose()
    throw error
  }
  // Puts the words the film has at `time` into `target`, when they are not the ones it shows
  const showTitle = (target: Scene, time: number) => {
    if (!titleTrack) return
    const at = loopTime(plan, time)
    const { times } = titleTrack
    // The last key whose second has come
    let low = 0
    let high = times.length
    while (low < high) {
      const middle = (low + high) >> 1
      if (times[middle] <= at) low = middle + 1
      else high = middle
    }
    const key = low - 1
    if ((titleShown.get(target) ?? -1) === key) return
    titleShown.set(target, key)
    const words = key < 0 ? startTitle : keyTitles[key]
    if (words) target.useTitle(words)
  }

  let drawn = -1

  // The viewer's own turn of a film's camera, in degrees over the film's Orbit and Elevation, as the film
  // mode's player lets one look around (setLook). The pose only sees the scene, so the particles go on as
  // they would; a render never sets it, and with it at 0 every frame is the render's. A globe turns by the
  // same degrees, its surface following the drag. The viewer's zoom multiplies the film's camera Zoom after
  // its tracks, within the slider's range and never wider than Zoom 1 (or the film's own, where it is wider
  // itself), since the composite reads the scene beyond the frame's edge mirrored; it grows a globe that
  // stands on the frame, which the camera does not carry
  const look = { yaw: 0, pitch: 0, zoom: 1 }
  const viewer = { tilt: input.tilt, look }
  const lookAdded = { yaw: 0, pitch: 0, zoom: 1 }
  // The turn a copy put back was taken under (load), and the film's own Elevation at its frame: before the next
  // step the scene's camera is told how far the viewer's turn now lies from it (scene.turnBefore), so the frames
  // after a copy are those of a camera turned as the viewer now turns it since the first frame
  const copyTurn = { yaw: 0, pitch: 0, due: false }
  // The least size of a subtitle's letters in the canvas's pixels (setSubtitleFloor); none in a render
  let subtitleFloor = 0
  // Settings the viewer has taken over from the film (setOverrides): their values win over the film's and
  // its tracks at every step. `kept` holds the film's own values under them, put back before the tracks
  // move, so a setting given back to the film is the film's again
  let overrides: Record<string, unknown> = {}
  let overridden = 0
  const kept: Record<string, unknown> = {}
  let keptAny = false
  const own = plan.settings as unknown as Record<string, unknown>
  const track = (time: number) => {
    // Untouched, the scene is left to the tracks alone, so a render's arithmetic is the same as ever
    // A looping film's seconds go round: one before 0 is read that long before the end
    const at = loopTime(plan, time)
    if (look.yaw === 0 && look.pitch === 0 && look.zoom === 1 && lookAdded.yaw === 0 && lookAdded.pitch === 0 && lookAdded.zoom === 1 && !keptAny && overridden === 0) {
      applyTracks(plan, at)
      return
    }
    const settings = plan.settings
    // A track that does not move the camera leaves the turn added last time: it is taken off first, and the
    // film's own values come back from under the viewer's
    settings.cameraYaw -= lookAdded.yaw
    settings.cameraPitch -= lookAdded.pitch
    settings.cameraZoom /= lookAdded.zoom
    for (const key in kept) {
      own[key] = kept[key]
      delete kept[key]
    }
    keptAny = false
    applyTracks(plan, at)
    for (const key in overrides) {
      kept[key] = own[key]
      own[key] = overrides[key]
      keptAny = true
    }
    lookAdded.yaw = look.yaw
    lookAdded.pitch = look.pitch
    settings.cameraYaw += lookAdded.yaw
    settings.cameraPitch += lookAdded.pitch
    const zoom = Math.max(ZOOM_RANGE.min, Math.min(1, settings.cameraZoom), Math.min(ZOOM_RANGE.max, settings.cameraZoom * look.zoom))
    lookAdded.zoom = zoom / settings.cameraZoom
    settings.cameraZoom = zoom
  }

  // The second scene's share of frame `index`'s work: its warm-up spread over the frames before the blend, and
  // in the blend the lead-in frame laid over this one. Returns whether it drew a frame
  const secondWork = (index: number, show: boolean) => {
    const held = second
    if (!held || index < warmFrom) return false
    if (!secondStarted) {
      filmSteps.start(held.scene)
      secondStarted = true
    }
    // The steps due by this frame: a second scene made late (the film mode's next round) catches up
    const due = index >= blendFrom ? warmSteps : Math.ceil(warmSteps * (index - warmFrom + 1) / (blendFrom - warmFrom))
    while (secondWarmed < due) filmSteps.warmStep(held.scene, secondWarmed++)
    const leads = index >= blendFrom && secondLed === index - blendFrom
    if (leads) {
      showTitle(held.scene, (index - plan.frames) / plan.fps)
      filmSteps.frame(held.scene, index - plan.frames, show)
      secondLed++
    }
    return leads
  }

  // The film mode's next round of a looping film: the second scene, one step from the first frame, becomes the
  // film's, and a new one is made for the round after, its programs compiled while the film plays on
  const wraps = () => loops && second !== null && secondLed === lead
  const wrap = () => {
    if (!second || !wraps()) return false
    // The old scene goes, and the next one is made, a few frames apart and not in the first frame's own: each
    // costs the main thread milliseconds (a context lost, a context and its field made)
    setTimeout(disposeScene, LOOP_POLL_MS)
    glCanvas = second.glCanvas
    scene = second.scene
    lost = second.lost
    markCard = second.mark
    errors = second.errors
    disposeScene = second.dispose
    second = null
    secondStarted = false
    secondWarmed = 0
    secondLed = 0
    // The round's start, before its first frame, is where a seek in it goes back to: the copies of the round
    // before were of the scene just let go
    drawn = -1
    roundStart = save()
    void nextSecond()
    return true
  }
  const nextSecond = async () => {
    await new Promise(resolve => setTimeout(resolve, LOOP_NEXT_MS))
    if (disposed) return
    await makeSecond()
  }
  // A new second scene, its programs waited for while the film plays on (sceneBuilt) and handed what the first
  // was; none while a second is there by then, or the player is gone
  const makeSecond = async () => {
    const next = makeSecondScene(plan, input)
    if (!next) return
    let has: FilmPrograms
    let built: boolean
    // Again where a setting of the viewer's opened more programs meanwhile (prepares)
    do {
      has = programs
      built = await sceneBuilt(next, has, stillAsked).catch(() => false)
    } while (built && !disposed && programsLacking(programs, has))
    if (disposed || !built || second) {
      next.dispose()
      return
    }
    next.scene.resize(plan.width, plan.height, pixel, true)
    if (startTitle) next.scene.useTitle(startTitle)
    handOver(next.scene)
    second = next
  }

  // Draws frame `index`, the film at index / fps seconds. Frames come in order, and a looping film's first
  // follows its last once the second scene is there to carry on from (wrap); `show` false only moves the
  // scene on, for a contact sheet that skips to its next frame, and with `alone` its matter only (SceneInput.matterAlone)
  const drawFrame = (index: number, show = true, alone = false) => {
    if (index !== drawn + 1 && !(index === 0 && drawn === plan.frames - 1 && wrap())) fail(`Frames are drawn in order: ${drawn + 1} is next, not ${index}`)
    if (lost()) fail(`${CONTEXT_LOST} It went before the film's second ${(index / plan.fps).toFixed(1)}.`)
    drawn = index
    const time = index / plan.fps
    const blended = secondWork(index, show)
    track(time)
    if (copyTurn.due) {
      copyTurn.due = false
      scene.turnBefore(look.yaw - copyTurn.yaw, look.pitch - copyTurn.pitch)
    }
    showTitle(scene, time)
    input.matterAlone = alone
    filmSteps.frame(scene, index, show)
    if (!show) return
    ctx.drawImage(glCanvas, 0, 0)
    if (blended && second) {
      // The lead-in laid over the film's last frames by a share that rises from 0 toward 1, which the first
      // frame reaches: a dissolve, as a reel mixes two clips
      const share = (index - blendFrom + 1) / (lead + 1)
      ctx.globalAlpha = share * share * (3 - 2 * share)
      ctx.drawImage(second.glCanvas, 0, 0)
      ctx.globalAlpha = 1
    }
    // The fade darkens the picture and leaves the captions, so words can stand on black
    const dark = plan.fade ? filmFade(plan, time) : 0
    if (dark > 0) {
      ctx.globalAlpha = dark
      ctx.fillStyle = '#000000'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      ctx.globalAlpha = 1
    }
    if (crowd) crowd.strokes.length = 0
    if (images) drawGraphics(ctx, plan, time, scene.frame.composite, canvas.width / plan.width, images, scene.frame.grid, crowd, viewer, scene.frame.marks)
    if (plan.captions.length > 0) drawCaptions(ctx, plan, time, scene.frame.composite, canvas.width / plan.width, scene.frame.grid, crowd, scene.frame.marks, true, subtitleFloor)
  }

  // The newborn go through their past before the first step, a slice the card does in about a frame at a time
  // (scene.settle), so the page that plays or renders the film stays live through a past of minutes, and the
  // progress says how much of it is left. The steps and their numbers are those one call takes, however many
  // slices they come in, so the first frame is the same bytes on every render
  const carryPast = async () => {
    for (let left = scene.settle(input); left > 0; left = scene.settle(input)) {
      try {
        stillAsked()
      } catch (error) {
        dispose()
        throw error
      }
      followPast(filmPast, left, scene.pastSpan(), performance.now())
      progress.past = left
      progress.pastSteps = filmPast.span
      progress.pastWords = filmPast.left > 0 ? pastWords(filmPast.left, filmPast.seconds) : ''
      await breathe()
    }
    followPast(filmPast, 0, 0, performance.now())
    progress.past = 0
    progress.pastSteps = 0
    progress.pastWords = ''
  }

  filmSteps.start(scene)
  if (!goesOn) {
    await carryPast()
    for (let step = 0; step < warmSteps; step++) filmSteps.warmStep(scene, step)
    for (let index = -lead; index < 0; index++) filmSteps.frame(scene, index, false)
  }

  // The turn and the zoom take effect at the next step.
  // A globe, and a mapped planet in the scene, hold the viewer's turn instead of easing back (holds), as a ball in the hand does
  const setLook = (yaw: number, pitch: number, zoom = 1) => {
    look.yaw = yaw
    look.pitch = pitch
    look.zoom = zoom
  }
  const hasGlobe = plan.graphics.some(graphic => graphic.kind === 'globe')
  const looks = () => true
  const zooms = () => true
  const holds = () => hasGlobe || hasFace(plan.settings.starSystem, 'planet')
  // The viewer's tilt of a phone, -1..1 each way: the sky slides by Tilt Parallax and a globe turns by its
  // parallax from the next frame on. View only, as the turn is: a render and a save never set it
  const setTilt = (x: number, y: number) => {
    input.tilt.x = x
    input.tilt.y = y
  }
  // The least size of a subtitle's letters in the canvas's pixels, from the next frame on: the film mode's, for
  // a film shown small on the screen; a render and a save set none
  const setSubtitleFloor = (pixels: number) => {
    subtitleFloor = pixels
  }
  // What of `values`, the settings the viewer takes over, the film can be drawn with now, and how many programs the rest
  // still wait for, handed to the driver by the call: a frame drawn whole takes a program there and then, so one with a
  // setting whose programs are not made would hold the page for the driver. Asked again until none is left
  const prepares = (values: Record<string, unknown>): { now: Record<string, unknown>, left: number } => {
    const wanted = filmPrograms(planned, values)
    if (disposed || !programsLacking(wanted, programs)) return { now: values, left: 0 }
    const both = programsWith(programs, wanted)
    scene.expect(both)
    second?.scene.expect(both)
    const left = scene.waiting() + (second?.scene.waiting() ?? 0)
    if (left > 0) return { now: layableNow(planned, values, overrides, programs), left }
    programs = both
    return { now: values, left: 0 }
  }
  // The settings the viewer has taken over, by key, from the next step on; an empty object gives them back
  const setOverrides = (values: Record<string, unknown>) => {
    overrides = values
    overridden = Object.keys(values).length
    // A shape of the field the viewer writes is made now, as the film's own were before its first frame, and
    // what is on the screen is what is saved; one that cannot be drawn is the field until the save says why
    for (const key of SHAPE_KEYS) {
      const written = values[key]
      if (typeof written !== 'string' || written === '' || shapeTables.has(written) || shapesMaking.has(written)) continue
      shapesMaking.add(written)
      makeShapeTable(written, titleStyleOf(plan.settings), imageUrls, FONT_WAIT_MS).then(table => {
        shapeTables.set(written, table)
        if (disposed) return
        scene.setShape(written, table, true)
        second?.scene.setShape(written, table, true)
      }, (error: unknown) => {
        if (disposed) return
        scene.setShape(written, null)
        second?.scene.setShape(written, null)
        console.warn(`The shape ${JSON.stringify(written.slice(0, 60))} cannot be drawn: ${error instanceof Error ? error.message : String(error)}`)
      }).finally(() => shapesMaking.delete(written))
    }
  }
  const shapesMaking = new Set<string>()

  // A copy of the player as the last frame drawn left it, for the film mode to seek back to (film_live.ts):
  // the scene's copy (save in scene.ts), the frame and the title's words it shows, and the film's settings as
  // its tracks have written them, with what the viewer's settings and turn hold under them. A looping
  // film's second scene is not copied: a copy is taken only before it starts its work, and a copy put back
  // while it has started makes it anew, as it was before its work began. Null when there is nothing to copy
  let roundStart: FilmCopy | null = null
  const save = (into: FilmCopy | null = null): FilmCopy | null => {
    if (disposed || secondStarted) return null
    const at = scene.save(into?.at ?? null)
    if (!at) return null
    const copy = into ?? { scene, at, drawn, title: -1, keptAny, numbers: copyState([]) }
    copy.scene = scene
    copy.at = at
    copy.drawn = drawn
    copy.title = titleShown.get(scene) ?? -1
    copy.keptAny = keptAny
    copy.numbers = copyState([plan.settings, kept, lookAdded])
    return copy
  }
  // Puts a copy back, the next frame drawn being the one after the copy's; false when it was of another scene
  // (a looping film's round before) or no longer fits it
  const load = (copy: FilmCopy) => {
    if (disposed || copy.scene !== scene || !scene.load(copy.at)) return false
    putState(copy.numbers)
    drawn = copy.drawn
    titleShown.set(scene, copy.title)
    keptAny = copy.keptAny
    copyTurn.yaw = lookAdded.yaw
    copyTurn.pitch = lookAdded.pitch
    copyTurn.due = true
    if (secondStarted) freshSecond()
    return true
  }
  const drop = (copy: FilmCopy) => {
    if (copy.scene === scene) scene.drop(copy.at)
  }
  // The player as the last frame drawn left it, told for a file (render_copy.ts), its bytes laid into `out`, without the
  // trails and the lines unless `light`; null where it cannot be copied. One copy on the card serves them all
  let telling: FilmCopy | null = null
  const tell = (out: BytesOut, light = true): CopyTold | null => {
    telling = save(telling)
    if (!telling) return null
    const { packed, come } = packScene(made.gl, scene, telling.at, out, light)
    // What crowds the film's words is kept in Maps of plain things
    const words = crowd && Object.entries(crowd).map(([key, value]) => [key, value instanceof Map ? [...value] : []])
    return { told: { scene: packed, drawn, title: telling.title, keptAny, numbers: tellState(telling.numbers, out), words } satisfies ToldFilm, come }
  }
  // Goes on from what another player of this film told, this one just made to (goesOn): false where it does not fit
  const goOn = (told: ToldFilm, bytes: Uint8Array) => {
    if (told.scene.second) scene.openSecond(input)
    const copy = save()
    if (!copy) return false
    unpackScene(made.gl, scene, copy.at, told.scene, bytes)
    copy.at.title = told.title < 0 ? startTitle : keyTitles[told.title]
    copy.drawn = told.drawn
    copy.title = told.title
    copy.keptAny = told.keptAny
    copy.numbers = layState(told.numbers, bytes, copy.numbers)
    const fits = load(copy)
    drop(copy)
    for (const [key, entries] of told.words ?? []) {
      const into = crowd?.[key as keyof typeof crowd]
      if (into instanceof Map) for (const [name, value] of entries as [never, never][]) into.set(name, value)
    }
    return fits
  }
  // A looping film's second scene as it is before its work begins, made in place of one that has begun it: its
  // programs compile while the film plays on, as the next round's do (nextSecond), and it catches up on its work
  // once it is there (secondWork)
  const freshSecond = () => {
    dropSecond()
    secondStarted = false
    secondWarmed = 0
    secondLed = 0
    void makeSecond()
  }
  // How many frames back from frame `index` light as bright as `brightest` still shows in it: the trails keep
  // e^(-rate) of their light over each 60th of a second (trailRate in particle_renderer.ts), so it is dark
  // after so many 60 Hz fades, all of them at Trail Fade 0, which never fades, and a frame holds a 60 Hz fade
  // for each 60th of a second of the scene it moves (the film's speed bends that). TAIL_MARGIN fades more
  // cover the first step of a stretch drawn again from that far back. Without `brightest`, the most light the
  // trails can hold: only the frames from there on make the trails of `index`, whatever they held; with the
  // brightest they held at a frame (brightest below), what they held there is dark at `index` once `index`
  // stands that far after it
  const fadeFrames = (index: number, brightest = TRAIL_MOST) => {
    const rate = trailRate(clamp(Number(plan.settings.trailIntensity) || 0, 0, 1))
    let owed = TAIL_MARGIN + (rate > 0 ? Math.log(Math.max(brightest, TRAIL_DARK) / TRAIL_DARK) / rate : Infinity)
    let frames = 0
    for (let at = index; at > 0 && owed > 0; at--) {
      owed -= REFERENCE_FPS / plan.fps * filmSpeed(plan, loopTime(plan, at / plan.fps))
      frames++
    }
    return frames
  }
  // The brightest light the trails hold as the last frame drawn left them (the scene's brightest), read back
  // from the card; null while its pass is not built
  const brightest = () => disposed ? null : scene.brightest()

  // Whether the card is done with all this player has handed it until now, asked again until it is (cardMark)
  const mark = () => markCard()

  // The copy a looping film's new round started from, once, after the frame that began it
  const round = () => {
    const copy = roundStart
    roundStart = null
    return copy
  }

  // The film's own value of each of `keys` at the frame last drawn: its tracks', without the viewer's
  // settings or turn, for a panel that shows them
  // The film's tracks as the film mode's timeline changed them (film_live.ts, retrack): the plan this player
  // plays takes them, and the scene, its warm-up and everything made before the first frame stay. That holds
  // only where nothing made then came from what changed: words (a title's, a shape's) and the settings a title
  // is drawn from have their sprites, a planet's track its map, a looping film its second scene and a journey
  // its sections, and a change from the film's first second on is in the warm-up and the first copy. Returns
  // the last frame the change leaves as it was, or null where the film needs a new player
  const retrack = (next: FilmPlan): number | null => {
    if (loops || plan.powers || next.powers || JSON.stringify(plan.inset) !== JSON.stringify(next.inset) || FRAME_KEYS.some(key => plan[key] !== next[key])) return null
    if (plan.tracks.length !== next.tracks.length || (plan.speed === null) !== (next.speed === null) || (plan.fade === null) !== (next.fade === null)) return null
    let from = Infinity
    const part = (before: FilmTrack, after: FilmTrack) => {
      if (before.key !== after.key || before.target !== after.target) return false
      const at = tracksPart(before, after)
      if (at !== Infinity && (before.words || PREPARED_KEYS.has(before.key))) return false
      from = Math.min(from, at)
      return true
    }
    for (let index = 0; index < plan.tracks.length; index++) if (!part(plan.tracks[index], next.tracks[index])) return null
    if (plan.speed && next.speed && !part(plan.speed, next.speed)) return null
    if (plan.fade && next.fade && !part(plan.fade, next.fade)) return null
    if (from <= 0) return null
    // Tracks that open a program not made yet are a new player's, which waits for it behind this one's picture
    if (programsLacking(filmPrograms(next, overrides), programs)) return null
    planned = { ...next, settings: { ...next.settings } }
    // A track left as it was stays the one the player's own parts hold (the title's)
    plan.tracks = plan.tracks.map((before, index) => tracksPart(before, next.tracks[index]) === Infinity ? before : next.tracks[index])
    plan.speed = next.speed
    plan.fade = next.fade
    plan.timeline = next.timeline
    plan.notes = next.notes
    return from === Infinity ? plan.frames : Math.floor(from * plan.fps + 1e-6)
  }

  const filmValues = (keys: readonly string[]) => {
    const values: Record<string, unknown> = {}
    for (const key of keys) values[key] = key in kept ? kept[key] : own[key]
    if (!('cameraYaw' in kept)) values.cameraYaw = settingsNumber(values.cameraYaw) - lookAdded.yaw
    if (!('cameraPitch' in kept)) values.cameraPitch = settingsNumber(values.cameraPitch) - lookAdded.pitch
    if (!('cameraZoom' in kept)) values.cameraZoom = settingsNumber(values.cameraZoom) / lookAdded.zoom
    return values
  }

  // The star system as the last frame drawn has it (scene.system), which the panel's editor asks for
  const system = () => scene.system
  // What the last frame drawn left, for a preview to tell: the scene's particles, and the calls its contexts refused
  const field = () => fieldOf(scene.measure())
  const refused = () => [...errors(), ...(second?.errors() ?? [])]

  return { canvas, drawFrame, dispose, field, refused, crowded: (shift = 0) => crowd ? crowdNotes(crowd, shift) : [], setLook, looks, zooms, holds, setTilt, setSubtitleFloor, prepares, setOverrides, retrack, filmValues, system, wraps, save, load, drop, tell, goOn, round, mark, fadeFrames, brightest }
}

/** A film player as a file of a render's copy tells it (createFilmPlayer's tell): FilmCopy, and what crowds the words */
export interface ToldFilm {
  scene: PackedScene
  drawn: number
  title: number
  keptAny: boolean
  numbers: StateTree
  words: (string | unknown[])[][] | null
}

// A film player as one frame left it (createFilmPlayer's save): the scene it was of and that scene's copy, the
// frame drawn, the title's words it shows, and the film's numbers
export interface FilmCopy {
  scene: Scene
  at: SceneCopy
  drawn: number
  // The key of titleText whose words the scene shows; -1 the film's first words
  title: number
  keptAny: boolean
  numbers: StateCopy
}

// One film at a time, with the page's own scene paused so the machine draws only the film
export async function exclusively<T> (frames: number, work: () => Promise<T>): Promise<T> {
  if (busy) fail('A film is already being drawn; wait for it or call film.cancel()')
  busy = true
  cancelRequested = false
  progress.phase = 'preparing'
  progress.frame = 0
  progress.frames = frames
  progress.past = 0
  progress.pastSteps = 0
  progress.pastWords = ''
  const wasPaused = useParticleStore.getState().isPaused
  useParticleStore.setState({ isPaused: true })
  try {
    const result = await work()
    progress.phase = 'done'
    return result
  } catch (error) {
    progress.phase = cancelRequested ? 'cancelled' : 'failed'
    throw error
  } finally {
    busy = false
    // A player made after it, the film mode's included, asks the same question as it waits for its shaders
    cancelRequested = false
    useParticleStore.setState({ isPaused: wasPaused })
  }
}

export function checkCancelled () {
  if (cancelRequested) fail('The film was cancelled')
}

async function decodeAudio (url: string, duration: number) {
  const response = await fetch(url)
  if (!response.ok) fail(`The audio could not be read: ${response.status} ${response.statusText}`)
  const context = new AudioContext()
  try {
    const decoded = await context.decodeAudioData(await response.arrayBuffer())
    // No longer than the film
    const length = Math.min(decoded.length, Math.round(duration * decoded.sampleRate))
    return { decoded, length }
  } catch {
    return fail('The audio could not be decoded; give an mp3, wav, m4a or ogg file')
  } finally {
    void context.close()
  }
}

// A piece of an audio buffer as a buffer of its own
function sliceAudio (source: AudioBuffer, from: number, to: number) {
  const slice = new AudioBuffer({ length: to - from, numberOfChannels: source.numberOfChannels, sampleRate: source.sampleRate })
  for (let channel = 0; channel < source.numberOfChannels; channel++) {
    slice.copyToChannel(source.getChannelData(channel).subarray(from, to), channel)
  }
  return slice
}

export interface RenderOptions {
  quality?: FilmQuality
  // Address of an audio file laid under the picture from its first second
  audio?: string
  // Where the file is sent as it is written: a POST for each piece, with the place it belongs at in
  // `at`. The film server gives its own address
  upload?: string
  // Saves the file through the browser's download, under this name; the film is then held in the page
  download?: string
  // Where each picture of the film's graphics is read from, by the "src" it was written with; a "src" not
  // named here is its own address. The film server gives the addresses of files on its machine
  images?: Record<string, string>
  // From the film server on a machine that encodes outside the browser: the path the mp4 is written at.
  // The frames then go to that encoder (`encodeLocally`) and nothing is uploaded
  local?: string
  // From the film server too, for a render by that encoder: where the render leaves copies of itself as it draws, how many
  // milliseconds apart at the least, or at which frames (createKeeper of render_copy.ts), and the address of the copy it
  // goes on from
  keeps?: string
  keepsEvery?: number
  keepsAt?: number[]
  // Whether the copies hold the trails and the lines; without them they are small, and what goes on from one shows the trails
  // some seconds later (LAID_AGAIN of particle_renderer.ts): `from` lies that far past the copy
  keepsTrails?: boolean
  goesOn?: string
  // The part of the film the file holds, for the same encoder: from frame `from`, the first drawn unless said, up to `to`, the
  // film's end unless said. The frames between a copy and `from` are drawn and not shown, which lays the trails again
  from?: number
  to?: number
}

// The lowest H.264 level a stream of this frame, rate and bitrate fits in
function avcLevel (width: number, height: number, fps: number, bitrate: number) {
  const blocks = Math.ceil(width / 16) * Math.ceil(height / 16)
  const fits = AVC_LEVELS.find(([, frame, second, bits]) => blocks <= frame && blocks * fps <= second && bitrate <= bits)
  return (fits ?? AVC_LEVELS[AVC_LEVELS.length - 1])[0]
}

// The browser's software encoder names level 5.2 at most, whatever the frame rate. A stream above its
// named level gets the true one written into the decoder's description, so a player is told what it is
// given: in avcC and in the parameter set inside it the level is one whole byte. A level is only raised
function raiseAvcLevel (config: VideoDecoderConfig, level: number): VideoDecoderConfig {
  const source = config.description
  if (!source) return config
  const bytes = ArrayBuffer.isView(source) ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength) : new Uint8Array(source)
  // avcC: version, profile, compatibility, level, size of a NAL length, count of parameter sets, the
  // first one's length (two bytes), then the set: NAL header, profile, constraints, level
  const known = bytes.length > 11 && bytes[0] === 1 && (bytes[5] & 31) >= 1 && (bytes[8] & 31) === 7 && bytes[11] === bytes[3]
  if (!known || bytes[3] >= level) return config
  const raised = bytes.slice()
  raised[3] = level
  raised[11] = level
  const named = level.toString(16).padStart(2, '0')
  return { ...config, codec: config.codec.replace(/^(avc[13]\.[0-9a-f]{4})[0-9a-f]{2}$/i, (_, start: string) => start + named), description: raised }
}

// Sends the file to the film server as it is written, a piece at a time with the place the piece belongs
// at, so a film of any size passes through the page without being held in it
function createUploadSink (url: string) {
  let size = 0
  const writable = new WritableStream<StreamTargetChunk>({
    async write (piece) {
      const sent = await fetch(`${url}?at=${piece.position}`, { method: 'POST', body: piece.data })
      if (!sent.ok) throw new Error(`The file could not be sent: ${sent.status} ${sent.statusText}`)
      size = Math.max(size, piece.position + piece.data.byteLength)
    }
  })
  return { writable, size: () => size }
}

// What a renderer hands the encoder: the canvas its frames land on and a way to draw each of them
export interface EncodeJob {
  canvas: HTMLCanvasElement
  fps: number
  frames: number
  duration: number
  // Draws frame `index` onto the canvas. Frames come in order, the first `first`, 0 unless it is said
  draw: (index: number) => unknown
  first?: number
  // Hears that a frame is drawn and on its way to the encoder; the file is then written in fragments, each whole by itself
  drawn?: (index: number) => Promise<void>
}

// The frame rates the card's encoder may be told a film has, when it refuses the film's own
const TOLD_RATES = [60, 30]

// The frame rate to tell the browser's hardware encoder so that it takes the film, or null when it takes
// the frame at none. The browser offers the card's encoder by frame size and frame rate together: here
// 1080p up to 60 a second and 4K up to 30, and anything past that goes to its software encoder, a third
// as fast. A film is not encoded in real time, so the rate told is only what the encoder divides the
// bitrate by; the frames carry their own times. Told 30, the card encodes 4K at 60 fps, or at 240
async function hardwareRate (width: number, height: number, fps: number, bitrate: number) {
  for (const rate of [fps, ...TOLD_RATES.filter(option => option < fps)]) {
    const support = await VideoEncoder.isConfigSupported({
      codec: 'avc1.640034', width, height, bitrate: Math.round(bitrate * rate / fps), framerate: rate,
      hardwareAcceleration: 'prefer-hardware', avc: { format: 'avc' }
    }).catch(() => null)
    if (support?.supported) return rate
  }
  return null
}

// The quality asked for, refused before anything is drawn
export function readQuality (options: RenderOptions): FilmQuality {
  const quality = options.quality ?? 'high'
  if (!(quality in QUALITY_BITS)) fail(`quality takes one of: ${Object.keys(QUALITY_BITS).join(', ')}`)
  return quality
}

// Encodes the frames a renderer draws into an mp4. The file goes to `upload` piece by piece, or is put
// together in the page for `download` and kept as `blob` for a caller there. Called inside `exclusively`.
// A render is held by the video encoder. The browser runs it on the graphics card for a frame and a rate
// the card's encoder is offered at (`hardwareRate`): about 205 frames a second at 1080p and 88 at 4K on an
// RTX 3070, the main thread busy a third of that time. Its software encoder, which takes what is left,
// makes 35 at 4K. Measured and of no use: encoding from the WebGL canvas without the 2D copy, `realtime`,
// other H.264 profiles, a constant bitrate. Two hardware encoders side by side reach about 300 frames a
// second at 1080p at the price of a second of frames held in video memory; that is not built. What is
// faster at 1080p is an encoder outside the browser, where the film server has one: `encodeLocally`
export async function encodeVideo (job: EncodeJob, options: RenderOptions, started: number) {
  const quality = readQuality(options)
  const media = await import('mediabunny')
  const { canvas } = job
  // The bits are counted for 60 frames a second at most. The browser's software H.264 encoder, which
  // takes what the card's is not offered for, gives every frame what a 60 fps frame gets whatever the
  // rate, so the file grows with the rate by itself, and it refuses a budget above about 300 Mbit/s;
  // ffmpeg spreads the same budget over the faster frames
  const bitrate = Math.round(canvas.width * canvas.height * Math.min(job.fps, BITRATE_FPS) * QUALITY_BITS[quality])

  // The film server's browser on a machine with an encoder of its own takes the frames there
  if (options.local && window.spaceEncoder && packable(canvas.width, canvas.height)) {
    const packer = createFramePacker(canvas)
    if (packer) return encodeLocally(job, options.local, options.audio, bitrate, QUALITY_QUANTIZER[quality], window.spaceEncoder, packer, started)
  }

  if ((job.first ?? 0) > 0) fail('A part of a film, or a render that goes on, is encoded outside the browser alone')

  // Either way the index of the file is at its start, so it plays before it is all there. A file
  // sent in pieces keeps room for the index and fills it in at the end; one held in the page is
  // laid out once everything is known
  const sink = options.upload && !options.download ? createUploadSink(options.upload) : null
  const format = new media.Mp4OutputFormat({ fastStart: sink ? 'reserve' : 'in-memory' })
  const codec = await media.getFirstEncodableVideoCodec(format.getSupportedVideoCodecs(), {
    width: canvas.width, height: canvas.height, bitrate
  })
  if (!codec) fail(`This browser cannot encode ${canvas.width}x${canvas.height} video`)

  const target = sink ? new media.StreamTarget(sink.writable, { chunked: true }) : new media.BufferTarget()
  const output = new media.Output({ format, target })
  // What the software encoder makes of the budget above 60 fps is what the level has to hold
  const level = codec === 'avc'
    ? avcLevel(canvas.width, canvas.height, job.fps, bitrate * Math.max(job.fps, BITRATE_FPS) / BITRATE_FPS)
    : 0
  const told = codec === 'avc' ? await hardwareRate(canvas.width, canvas.height, job.fps, bitrate) : null
  // The card's encoder is told the rate it takes and driven by a quantizer. Where the browser cannot
  // drive it so, it is given the bitrate, counted for the rate it was told: it gives a frame the
  // bitrate's share of that rate
  const video = new media.CanvasSource(canvas, {
    codec,
    keyFrameInterval: keyFramesApart(job.fps) / job.fps,
    ...(told !== null
      ? {
        quality: new media.Quality({ quantizer: QUALITY_QUANTIZER[quality], bitrate: Math.round(bitrate * told / job.fps) }),
        hardwareAcceleration: 'prefer-hardware' as const,
        onEncoderConfig: (config: VideoEncoderConfig) => { config.framerate = told }
      }
      : { bitrate }),
    onEncodedPacket: (_packet, meta) => {
      if (level > 0 && meta?.decoderConfig) meta.decoderConfig = raiseAvcLevel(meta.decoderConfig, level)
    }
  })
  output.addVideoTrack(video, { frameRate: job.fps, maximumPacketCount: job.frames })

  let audio: { decoded: AudioBuffer, length: number } | null = null
  let audioSource: InstanceType<typeof media.AudioBufferSource> | null = null
  let audioCodec: string | null = null
  if (options.audio) {
    audio = await decodeAudio(options.audio, job.duration)
    const found = await media.getFirstEncodableAudioCodec(format.getSupportedAudioCodecs(), {
      numberOfChannels: audio.decoded.numberOfChannels, sampleRate: audio.decoded.sampleRate, bitrate: AUDIO_BITRATE
    })
    if (!found) fail('This browser cannot encode the audio track')
    audioCodec = found
    audioSource = new media.AudioBufferSource({ codec: found, bitrate: AUDIO_BITRATE })
    output.addAudioTrack(audioSource, { maximumPacketCount: Math.ceil(audio.length / SHORTEST_AUDIO_PACKET * 1.4) + 64 })
  }

  await output.start()
  progress.phase = 'rendering'
  let audioSent = 0
  try {
    for (let index = 0; index < job.frames; index++) {
      checkCancelled()
      await job.draw(index)
      await video.add(index / job.fps, 1 / job.fps)
      // Sound goes in beside the picture, a second at a time, so neither track runs far ahead
      if (audio && audioSource) {
        const until = Math.min(audio.length, Math.round((index + 1) / job.fps * audio.decoded.sampleRate))
        if (until - audioSent >= audio.decoded.sampleRate || (index === job.frames - 1 && until > audioSent)) {
          await audioSource.add(sliceAudio(audio.decoded, audioSent, until))
          audioSent = until
        }
      }
      progress.frame = index + 1
      if (index % FRAMES_PER_BREATH === 0) await breathe()
    }
    progress.phase = 'finishing'
    await output.finalize()
  } catch (error) {
    await output.cancel().catch(() => undefined)
    throw error
  }

  let blob: Blob | null = null
  if (target instanceof media.BufferTarget) {
    if (!target.buffer) fail('The encoder returned no file')
    const held = new Blob([target.buffer], { type: 'video/mp4' })
    blob = held
    if (options.upload) {
      const sent = await fetch(options.upload, { method: 'POST', body: held })
      if (!sent.ok) fail(`The file could not be sent: ${sent.status} ${sent.statusText}`)
    }
    if (options.download) {
      const link = document.createElement('a')
      link.href = URL.createObjectURL(held)
      link.download = options.download
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
    }
  }
  const bytes = blob ? blob.size : sink ? sink.size() : 0
  return {
    blob,
    facts: {
      frames: job.frames,
      duration: job.frames / job.fps,
      fps: job.fps,
      width: canvas.width,
      height: canvas.height,
      codec,
      audio: audioCodec,
      encoder: told !== null ? 'browser, on the card' : 'browser, in software',
      megabytes: Number((bytes / 1e6).toFixed(2)),
      megabitsPerSecond: Number((bytes * 8 / 1e6 / (job.frames / job.fps)).toFixed(1)),
      renderSeconds: Number(((performance.now() - started) / 1000).toFixed(1))
    }
  }
}

// Frames handed to the encoder and not yet taken by it: each holds a buffer of a whole frame
const FRAMES_AHEAD = 4

// The same film through the encoder the film server's browser brings (mcp/local_encoder.cjs: ffmpeg on the
// graphics card's own H.264 encoder). It is held by how fast a frame is read back and passed on: about
// 285 frames a second at 1080p and 77 at 4K on an RTX 3070. A frame is packed and read back by `packer` a few frames behind the drawing, and written into
// ffmpeg's input as it arrives; the sound is ffmpeg's to read and lay under the picture
async function encodeLocally (
  job: EncodeJob, path: string, audio: string | undefined, bitrate: number, quantizer: number,
  outside: NonNullable<Window['spaceEncoder']>, packer: FramePacker, started: number
) {
  const { canvas } = job
  const encoder = outside.open({
    path, width: canvas.width, height: canvas.height, fps: job.fps, bitrate, quantizer, keyFrames: keyFramesApart(job.fps),
    fragments: job.drawn !== undefined, duration: job.frames / job.fps, audio, audioBitrate: AUDIO_BITRATE
  })
  // A buffer is the encoder's from the write until it has taken the frame
  const free: Uint8Array[] = []
  const taking = new Set<Promise<void>>()
  let made = 0
  let broken: unknown = null
  const send = async (slot: number) => {
    while (free.length === 0 && made >= FRAMES_AHEAD && !broken) await Promise.race(taking)
    if (broken) throw broken
    let bytes = free.pop()
    if (!bytes) {
      bytes = new Uint8Array(packer.bytes)
      made++
    }
    const frame = bytes
    await packer.finish(slot, frame)
    const taken: Promise<void> = encoder.write(frame)
      .catch((error: unknown) => { broken ??= error })
      .then(() => {
        free.push(frame)
        taking.delete(taken)
      })
    taking.add(taken)
  }

  progress.phase = 'rendering'
  const first = job.first ?? 0
  let bytes = 0
  try {
    for (let index = 0; index < job.frames; index++) {
      checkCancelled()
      await job.draw(first + index)
      // The slot's earlier frame is collected before the slot reads this one
      const slot = index % packer.slots
      if (index >= packer.slots) await send(slot)
      packer.start(slot)
      await job.drawn?.(first + index)
      progress.frame = first + index + 1
      if (index % FRAMES_PER_BREATH === 0) await breathe()
    }
    progress.phase = 'finishing'
    for (let index = Math.max(job.frames - packer.slots, 0); index < job.frames; index++) await send(index % packer.slots)
    await Promise.all(taking)
    if (broken) throw broken
    bytes = await encoder.close()
  } catch (error) {
    encoder.cancel()
    throw error
  } finally {
    packer.dispose()
  }

  return {
    blob: null,
    facts: {
      frames: job.frames,
      duration: job.frames / job.fps,
      fps: job.fps,
      width: canvas.width,
      height: canvas.height,
      codec: 'avc',
      audio: audio ? 'aac' : null,
      encoder: `ffmpeg, on ${outside.place}`,
      megabytes: Number((bytes / 1e6).toFixed(2)),
      megabitsPerSecond: Number((bytes * 8 / 1e6 / (job.frames / job.fps)).toFixed(1)),
      renderSeconds: Number(((performance.now() - started) / 1000).toFixed(1))
    }
  }
}

// A film's shots as frames, what its picture is told by; a stretch no shot names has no line of its own
const partsOf = (plan: FilmPlan): FilmPart[] => plan.shots.map(shot => ({ name: shot.name, from: Math.round(shot.from * plan.fps), to: Math.round(shot.to * plan.fps) }))

// What a render of a film or a reel is drawn by
export interface Drawn {
  canvas: HTMLCanvasElement
  // Draws a frame, or only moves on to it, with `alone` its matter only
  drawFrame: (index: number, show?: boolean, alone?: boolean) => unknown
  refused: () => string[]
  tell: (out: BytesOut, light?: boolean) => CopyTold | null
  goOn: (told: never, bytes: Uint8Array) => boolean | Promise<boolean>
  dispose: () => void
}

// The bytes of a frame in a word, by which two parts of a film tell that they meet: the one before draws the next one's first
// frame too. Read off a copy, since a canvas that is read is moved off the card
async function frameWord (source: HTMLCanvasElement) {
  const { width, height } = source
  const ctx = new OffscreenCanvas(width, height).getContext('2d', { willReadFrequently: true })
  if (!ctx) fail('A 2D canvas is not available')
  ctx.drawImage(source, 0, 0)
  const sum = await crypto.subtle.digest('SHA-1', ctx.getImageData(0, 0, width, height).data)
  return Array.from(new Uint8Array(sum), byte => byte.toString(16).padStart(2, '0')).join('')
}

/**
 * Encodes the frames of a film or a reel, whole or the part `options` ask for, leaving copies of itself where they say and
 * going on from the copy they name. `make` makes its player, told whether it is to go on from a copy.
 */
export async function drawVideo<Player extends Drawn> (
  plan: { fps: number, frames: number, notes: PlanNote[] }, parts: readonly FilmPart[], options: RenderOptions, make: (goesOn: boolean, first: number) => Promise<Player>
) {
  const started = performance.now()
  const to = clamp(Math.round(options.to ?? plan.frames), 1, plan.frames)
  let copy = options.goesOn ? await readCopy(options.goesOn) : null
  const card = copy ? cardName() : ''
  if (copy && copy.head.card !== card) fail(`The copy the render was to go on from was made on ${copy.head.card}, and ${card} rounds its numbers otherwise`)
  const begins = copy?.head.frame ?? 0
  const from = clamp(Math.round(options.from ?? begins), begins, to - 1)
  const player = await make(copy !== null, begins)
  try {
    // A reel's canvas has its size from here
    if (copy && !await player.goOn(copy.head.player as never, copy.bytes)) fail('The copy the render was to go on from does not fit its film')
    const watch = watchFilm(player.canvas, player.drawFrame, player.refused, plan.fps, parts)
    // A walk's copy (film_walk.ts) has told nothing of its frames
    if (copy?.head.watch) watch.goOn(copy.head.watch as StateTree, copy.bytes)
    // A part that goes on from its own copy drew its first frame before it
    let firstFrame = copy?.head.first ?? ''
    copy = null
    for (let index = begins; index < from; index++) {
      checkCancelled()
      await player.drawFrame(index, false)
      if (index % FRAMES_PER_BREATH === 0) await breathe()
    }
    const keeper = options.keeps && options.local
      ? createKeeper({ url: options.keeps, apart: keyFramesApart(plan.fps), every: options.keepsEvery, at: options.keepsAt }, out => {
        const told = player.tell(out, options.keepsTrails ?? true)
        return told && { ...told, watch: watch.tell(out), first: firstFrame }
      })
      : null
    const frames = to - from
    const part = from > 0 || to < plan.frames
    const draw = async (index: number) => {
      await watch.draw(index)
      if (part && index === from && !firstFrame) firstFrame = await frameWord(player.canvas)
    }
    const job = { canvas: player.canvas, fps: plan.fps, frames, duration: frames / plan.fps, draw: part ? draw : watch.draw, first: from, drawn: keeper?.drawn }
    const { blob, facts } = await encodeVideo(job, part ? { ...options, audio: undefined } : options, started)
    let nextFrame = ''
    if (part && to < plan.frames) {
      await player.drawFrame(to)
      nextFrame = await frameWord(player.canvas)
    }
    await keeper?.rest()
    const kept = keeper?.kept
    if (kept?.wrong) plan.notes.push(note('render', 'render', `the render left no more copies of itself to go on from: ${kept.wrong}`))
    return {
      blob, player,
      summary: {
        ...facts, ...(part ? { fromFrame: from, toFrame: to, firstFrame, ...(nextFrame ? { nextFrame } : {}), card: cardName() } : {}),
        ...(kept && kept.copies > 0 ? { copies: kept.copies, copyMegabytes: kept.megabytes, copyHeldMs: kept.held } : {}),
        picture: watch.told()
      }
    }
  } finally {
    player.dispose()
  }
}

// Draws the film into an mp4. Returns what was made: the file as `blob` when it was held in the page
export async function renderFilm (source: unknown, options: RenderOptions = {}) {
  const plan = planFilm(source)
  readQuality(options)

  return exclusively(plan.frames, async () => {
    const { blob, player, summary } = await drawVideo(plan, partsOf(plan), options, goesOn =>
      createFilmPlayer(plan, plan.scale, options.images, Infinity, true, {}, undefined, goesOn))
    return { blob, summary: { ...summary, seed: plan.seed, notes: plan.notes, crowded: player.crowded() } }
  })
}

// The frames of a film nearest the seconds asked for, each once, in order
export function framesAt (seconds: number[], fps: number, frames: number) {
  if (seconds.some(time => !Number.isFinite(time))) fail('at takes seconds of the film, e.g. [1, 4.5, 9]')
  return [...new Set(seconds.map(time => clamp(Math.round(time * fps), 0, frames - 1)))].sort((a, b) => a - b)
}

// The layout that shows the most of every frame within the sheet, preferring one with no empty places.
// `fullWidth` is the width of the film's own frame, which a tile never exceeds; `across` holds the count of columns
export function sheetLayout (count: number, aspect: number, fullWidth: number, across?: number) {
  let columns = 1
  let fit = 0
  let best = -1
  for (let candidate = across ?? 1; candidate <= (across ?? count); candidate++) {
    const rowCount = Math.ceil(count / candidate)
    const width = Math.min(SHEET_SIDE / candidate, SHEET_SIDE / rowCount * aspect)
    const score = width * (1 - 0.1 * (candidate * rowCount - count))
    if (score > best) {
      best = score
      columns = candidate
      fit = width
    }
  }
  return { columns, rows: Math.ceil(count / columns), tileWidth: Math.floor(Math.min(fullWidth, fit)) }
}

// A still is one frame as the render makes it, at the film's own size and with no label: a picture to use
// (a poster, a thumbnail), where a sheet is a picture to look at. It draws the first second of `at`
export function stillSecond (options: PreviewOptions) {
  if (!options.still) return null
  const second = Array.isArray(options.at) ? Number(options.at[0]) : NaN
  if (!Number.isFinite(second)) fail('A still takes the second it draws, as "at": [second]')
  return [second]
}

// The size a still is written at: the film's own frame, or that frame shrunk to `stillWidth`, which is how a
// poster is judged at the size a feed shows it (168 px wide on a phone)
export function stillSize (options: PreviewOptions, width: number, height: number) {
  if (options.stillWidth === undefined) return { width, height }
  const shrunk = clamp(Math.round(Number(options.stillWidth)), 16, width)
  if (!Number.isFinite(shrunk)) fail('stillWidth takes a width in pixels')
  return { width: shrunk, height: Math.max(1, Math.round(height * shrunk / width)) }
}

// A picture halved until it is under twice `width` wide, each pixel the mean of four, so what is left to shrink misses
// none: a browser takes a few pixels of a picture ten times the size, whatever smoothing it is asked for (Chrome 159),
// and thin strokes come out as dots
function halved (tile: HTMLCanvasElement, width: number) {
  let from = tile
  while (from.width >= 2 * width) {
    const half = document.createElement('canvas')
    half.width = Math.max(1, Math.round(from.width / 2))
    half.height = Math.max(1, Math.round(from.height / 2))
    const ctx = half.getContext('2d', { alpha: false })
    if (!ctx) fail('A 2D canvas is not available')
    ctx.drawImage(from, 0, 0, half.width, half.height)
    from = half
  }
  return from
}

// One picture of frames side by side, each with its label in the corner unless it is a still, read back as
// a JPEG. A tile is drawn at the sheet's tile size, so a still can be shrunk on the way
export function createSheet (tileWidth: number, tileHeight: number, columns: number, rows: number, still = false) {
  const sheet = document.createElement('canvas')
  sheet.width = tileWidth * columns
  sheet.height = tileHeight * rows
  const ctx = sheet.getContext('2d', { alpha: false })
  if (!ctx) fail('A 2D canvas is not available')
  ctx.imageSmoothingQuality = 'high'
  const labelSize = Math.max(11, Math.round(tileHeight * 0.055))
  ctx.font = `600 ${labelSize}px system-ui, sans-serif`
  ctx.textBaseline = 'top'
  return {
    place (slot: number, tile: HTMLCanvasElement, label: string) {
      const x = (slot % columns) * tileWidth
      const y = Math.floor(slot / columns) * tileHeight
      ctx.drawImage(halved(tile, tileWidth), x, y, tileWidth, tileHeight)
      if (still) return
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
      ctx.fillRect(x, y, ctx.measureText(label).width + labelSize * 0.8, labelSize * 1.5)
      ctx.fillStyle = '#ffffff'
      ctx.fillText(label, x + labelSize * 0.4, y + labelSize * 0.3)
    },
    finish (exact = false) {
      // A still is shown to people: 0.9, the top of the 85-90 % YouTube's guides give for a photograph. One that is measured is `exact`
      const mimeType = exact ? 'image/png' : 'image/jpeg'
      const told = sheet.toDataURL(mimeType, still ? 0.9 : 0.86)
      // Base64 without the data URL's head
      return { image: told.slice(told.indexOf(',') + 1), mimeType, width: sheet.width, height: sheet.height }
    }
  }
}

export interface PreviewOptions {
  // Seconds of the film to show; evenly spread over it when left out
  at?: number[]
  // How many frames to spread over the film when `at` is left out
  frames?: number
  // One frame, the first second of `at`, at the film's own size and with no label (`stillSecond`)
  still?: boolean
  // A still shrunk to this many pixels wide (`stillSize`)
  stillWidth?: number
  // A still as a PNG, each pixel as it was drawn: for one that is measured
  exact?: boolean
  // Where each picture of the film's graphics is read from, as in a render
  images?: Record<string, string>
}

// Draws frames of the film side by side on one picture, each with its second in the corner. Every frame
// is the one the render will make: the film is played from its start up to the last frame asked for.
// A film cut into shots is shown as its storyboard, a frame from the middle of each with the shot's name.
// A still is one frame with nothing on it (`stillSecond`)
export async function previewFilm (source: unknown, options: PreviewOptions = {}) {
  const plan = planFilm(source)
  const count = clamp(Math.round(options.frames ?? DEFAULT_SHEET_FRAMES), 1, MAX_SHEET_FRAMES)
  const still = stillSecond(options)
  const at = still ?? (Array.isArray(options.at) && options.at.length > 0 ? options.at : null)
  const board = at === null && options.frames === undefined && plan.shots.length > 1
  const wanted = at
    ? at.slice(0, MAX_SHEET_FRAMES).map(Number)
    : board
      ? plan.shots.slice(0, MAX_SHEET_FRAMES).map(shot => (shot.from + shot.to) / 2)
      : Array.from({ length: count }, (_, index) => (index + 0.5) / count * plan.duration)
  const indices = framesAt(wanted, plan.fps, plan.frames)
  const { columns, rows, tileWidth } = still
    ? { columns: 1, rows: 1, tileWidth: plan.width * plan.scale }
    : sheetLayout(indices.length, plan.width / plan.height, plan.width * plan.scale)
  const last = indices[indices.length - 1]

  return exclusively(last + 1, async () => {
    // Made for the frames drawn: a looping film's second scene only when they reach its work
    const player = await createFilmPlayer(plan, tileWidth / plan.width, options.images, last)
    try {
      const tile = player.canvas
      const size = still ? stillSize(options, tile.width, tile.height) : tile
      const sheet = createSheet(size.width, size.height, columns, rows, still !== null)
      const tellTile = watchTiles(tile, player.refused)
      const tiles: TileNumbers[] = []

      progress.phase = 'rendering'
      let slot = 0
      for (let index = 0; index <= last; index++) {
        checkCancelled()
        const shown = index === indices[slot]
        player.drawFrame(index, shown)
        if (shown) {
          const second = index / plan.fps
          const shot = board ? plan.shots.find(entry => second >= entry.from && second <= entry.to) : undefined
          sheet.place(slot++, tile, `${second.toFixed(1)}s${shot ? '  ' + shot.name : ''}`)
          tiles.push(tellTile(index, second, player.field()).tile)
        }
        progress.frame = index + 1
        if (index % FRAMES_PER_BREATH === 0) await breathe()
      }

      return {
        ...sheet.finish(still !== null && options.exact === true),
        times: indices.map(index => Number((index / plan.fps).toFixed(2))),
        columns,
        film: { duration: plan.duration, fps: plan.fps, frames: plan.frames, width: plan.width * plan.scale, height: plan.height * plan.scale },
        timeline: plan.timeline,
        notes: plan.notes,
        // Words crowded on the frames drawn: by each other, or by a shape's stroke
        crowded: player.crowded(),
        // Each frame in numbers, and in the line an agent reads
        tiles,
        picture: tilesTold(tiles)
      }
    } finally {
      player.dispose()
    }
  })
}
