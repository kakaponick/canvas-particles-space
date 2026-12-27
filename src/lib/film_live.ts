// Plays a film on the page as it runs: the film mode's engine (film_mode.tsx), loaded when a film is first
// opened. It draws with the players the renderer draws an mp4 with (film_render.ts, reel_render.ts), so every frame shown is the frame the render makes; it only paces them by the clock. A
// frame the machine has no time for is stepped and not shown, and when even that falls behind, the film
// slows down rather than jumping.
import { fail, type Patch } from './agent_values'
import { MAX_SIDE, MIN_SIDE, filmPictures, planFilm, type FilmPlan } from './film'
import { writeFilm } from './film_script'
import { plainFilm } from './film_events'
import { isReel, planReel } from './reel'
import { PROGRAMS_POLL_MS, createFilmPlayer, renderFilm, type FilmCopy, type FilmQuality } from './film_render'
import { beginFilmWait } from './film_wait'
import { createReelPlayer, renderReel, type ReelCopy } from './reel_render'
import { baseName, libraryPicture, libraryText } from './film_library'
import { useParticleStore } from '../store/particle_store'
import { DEFAULT_PRESET } from '../store/preset_store'
import { FILM_SETTING_KEYS } from './simulation_presets'
import type { PlanNote } from './plan_notes'
import type { Scene } from './scene'

export type FilmKind = 'film' | 'reel'

// A file the user gave beside a film: its text when it is a film or a reel's clip, its address when it is
// a picture. Found by the name a film refers to it by
export interface GivenFile {
  text?: string
  url?: string
}
export type GivenFiles = ReadonlyMap<string, GivenFile>

// A film read, checked and ready to play or render: always as its JSON, a script already written
export interface LoadedFilm {
  kind: FilmKind
  source: Patch
  // A film of the scene as the planner read it, which the film mode's timeline shows; never played, so its
  // settings stay the film's first (a player plans its own, which it writes its tracks into). Null for a
  // reel, and for a film given another frame (fitFrame), which this plan is not of
  plan: FilmPlan | null
  duration: number
  fps: number
  frames: number
  // The video's own frame in its pixels, and video pixels per film pixel
  width: number
  height: number
  scale: number
  // Where each picture of the film is read from, by the "src" it was written with
  images: Record<string, string>
  // What the planner changed in the film, and what a script adjusted
  notes: PlanNote[]
  // The address of the sound it plays under it from its first second, or null
  audio: string | null
  // A reel's clips as the timeline marks them: each one's name and the second it starts at; none for a film
  chapters: FilmChapter[]
  // A film made to loop, or a reel that is one looping film shown whole: the film mode opens it with its loop on
  loops: boolean
}

export interface FilmChapter {
  name: string
  start: number
}

// Files the film names that were not given and are not in the library
export class MissingFiles extends Error {
  constructor (readonly names: string[]) {
    super(`The film needs ${names.join(', ')}: open ${names.length > 1 ? 'them' : 'it'} together with the film`)
  }
}

const isObject = (value: unknown): value is Patch => typeof value === 'object' && value !== null && !Array.isArray(value)
// A reel's clip that names a file, as reel.ts reads it
const FILE_NAME = /^[\w ./\\:~-]+\.(json|js)$/i
const OWN_ADDRESS = ['data:', 'blob:', 'http://', 'https://']

// What kind of film a text is and the film itself: JSON is taken as it is, and a script is written
function readText (name: string, text: string): { kind: FilmKind, source: Patch, notes: PlanNote[] } {
  const trimmed = text.trim()
  if (trimmed === '') fail(`${name} is empty`)
  const asJson = /\.json$/i.test(name) || (!/\.m?js$/i.test(name) && trimmed.startsWith('{'))
  if (!asJson) return readScript(text)
  let parsed: unknown
  try {
    parsed = JSON.parse(trimmed)
  } catch (error) {
    if (/\.json$/i.test(name)) fail(`${name} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`)
    // Pasted text that only looked like JSON is a script
    return readScript(text)
  }
  if (!isObject(parsed)) fail(`${name} is not a film: a film is a JSON object`)
  const kind: FilmKind = isReel(parsed) ? 'reel' : 'film'
  return { kind, source: parsed, notes: [] }
}

function readScript (text: string): { kind: FilmKind, source: Patch, notes: PlanNote[] } {
  const written = writeFilm(text)
  return { kind: 'film', source: written.film, notes: written.notes }
}

// A reel's clips that name files get those files, a .json as its object and a .js as its script, as the
// film server gives them: one given beside the reel first, then the library's
async function resolveClips (reel: Patch, files: GivenFiles, missing: string[]) {
  if (!Array.isArray(reel.clips)) return reel
  const clips = await Promise.all(reel.clips.map(async (clip: unknown) => {
    if (!isObject(clip)) return clip
    const resolved = { ...clip }
    const named = clip.film
    if (typeof named !== 'string' || !FILE_NAME.test(named.trim())) return resolved
    const text = files.get(baseName(named))?.text ?? await libraryText(named)
    if (text === null) {
      missing.push(baseName(named))
    } else if (/\.json$/i.test(named.trim())) {
      try {
        resolved.film = JSON.parse(text)
      } catch (error) {
        fail(`${baseName(named)} is not valid JSON: ${error instanceof Error ? error.message : String(error)}`)
      }
    } else {
      resolved.film = text
    }
    return resolved
  }))
  return { ...reel, clips }
}

// The addresses of a film's pictures: a file given beside it, then the library's
async function resolvePictures (sources: string[], files: GivenFiles, missing: string[]) {
  const images: Record<string, string> = {}
  for (const src of new Set(sources)) {
    if (OWN_ADDRESS.some(start => src.toLowerCase().startsWith(start))) continue
    const url = files.get(baseName(src))?.url ?? await libraryPicture(src)
    if (url) images[src] = url
    else missing.push(baseName(src))
  }
  return images
}

// Reads a film from its text, finds the files it names, and checks it with the planner the renderer uses,
// so a film that loads here renders. Throws the planner's problems, or MissingFiles
export async function loadFilm (name: string, text: string, files: GivenFiles, audio: string | null = null): Promise<LoadedFilm> {
  const read = readText(name, text)
  const missing: string[] = []
  const written = read.kind === 'reel' ? await resolveClips(read.source, files, missing) : read.source
  if (missing.length > 0) throw new MissingFiles([...new Set(missing)])

  const plan = read.kind === 'film' ? planFilm(written) : planReel(written)
  // The mode's timeline moves keys by their seconds, so a key hung on an event stands there at the second it was found at
  const source = 'events' in plan && plan.events.length > 0 ? plainFilm(written, plan.events) : written
  const sources = 'clips' in plan ? plan.clips.flatMap(clip => filmPictures(clip.plan)) : filmPictures(plan)
  const images = await resolvePictures(sources, files, missing)
  if (missing.length > 0) throw new MissingFiles([...new Set(missing)])
  return {
    kind: read.kind,
    source,
    plan: 'clips' in plan ? null : plan,
    duration: plan.duration,
    fps: plan.fps,
    frames: plan.frames,
    width: Math.round(plan.width * plan.scale),
    height: Math.round(plan.height * plan.scale),
    scale: plan.scale,
    images,
    notes: [...read.notes, ...plan.notes],
    audio,
    chapters: 'clips' in plan && plan.clips.length > 1 ? plan.clips.map(clip => ({ name: clip.name, start: clip.start / plan.fps })) : [],
    loops: 'clips' in plan ? plan.loops : plan.loop > 0
  }
}

// The film as the film mode plays it in a box of this shape: a film with fitScreen takes the box's shape, its
// long side the film's own and the short one cut to the box's sides (a multiple of 4, as an encoder's), so a
// phone held upright plays it upright; any other film is itself. The box's sides are in any one unit
export function fitFrame (film: LoadedFilm, boxWidth: number, boxHeight: number): LoadedFilm {
  if (film.kind !== 'film' || film.source.fitScreen !== true || !(boxWidth > 0 && boxHeight > 0)) return film
  const long = Math.max(film.width, film.height) / film.scale
  const short = Math.max(MIN_SIDE, Math.min(MAX_SIDE, Math.round(long * Math.min(boxWidth, boxHeight) / Math.max(boxWidth, boxHeight) / 4) * 4))
  const [width, height] = boxWidth >= boxHeight ? [long, short] : [short, long]
  if (width === film.width / film.scale && height === film.height / film.scale) return film
  const source: Patch = { ...film.source, width, height }
  delete source.size
  return { ...film, source, plan: null, width: Math.round(width * film.scale), height: Math.round(height * film.scale) }
}

// The keys of a film whose change a player takes without being made anew (createFilmPlayer's retrack)
const TRACK_KEYS = ['tracks', 'speed', 'fade']
// Whether two films differ in nothing but their tracks: every other key is the same text
const sameBut = (before: Patch, after: Patch) => {
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (!TRACK_KEYS.includes(key) && before[key] !== after[key] && JSON.stringify(before[key]) !== JSON.stringify(after[key])) return false
  }
  return true
}

// What the live player needs of a film's own player. A particle film steps every frame before the one it
// shows, from its first; a reel reaches any later frame by itself
// (its clip steps to it) and an earlier one only from a new player
interface FramePlayer {
  canvas: HTMLCanvasElement
  stepsEvery: boolean
  draw: (index: number, show: boolean) => unknown
  dispose: () => void
  // The viewer's turn and zoom of the camera or a globe, whether the frame now has one to turn and one to
  // zoom, and whether the viewer's turn stays (a globe) rather than easing back
  setLook: (yaw: number, pitch: number, zoom: number) => void
  looks: () => boolean
  zooms: () => boolean
  holds: () => boolean
  // The viewer's tilt of a phone, -1..1 each way (device_tilt.ts)
  setTilt: (x: number, y: number) => void
  // The least size of a subtitle's letters in the canvas's pixels, from the next frame on
  setSubtitleFloor: (pixels: number) => void
  // Settings the viewer took over; what of them a frame can be drawn with now, and how many programs the rest wait for
  // (createFilmPlayer's prepares); and the film's own values for the Settings panel, null with no scene
  prepares: (values: Record<string, unknown>) => { now: Record<string, unknown>, left: number }
  setOverrides: (values: Record<string, unknown>) => void
  filmValues: (keys: readonly string[]) => Record<string, unknown> | null
  // The star system as the frame on screen has it; null with no scene
  system: () => Scene['system'] | null
  // A film's tracks as the timeline changed them (createFilmPlayer's retrack): the last frame left as it was,
  // or null where a new player is needed; a reel has no timeline to change
  retrack: ((next: LoadedFilm) => number | null) | null
  // A looping film at its last frame draws its first next, which follows it (createFilmPlayer's wrap)
  wraps: () => boolean
  // Copies of itself the player keeps for seeks
  keeper: Keeper
}

// How a player is copied and put back (film_render.ts, reel_render.ts). A copy is of the player as the last frame
// drawn left it; save takes one (null where none can be taken now), lending the memory of `into`; load puts one
// back, the next frame drawn being the one after it (false: it no longer fits, and is let go); drop lets one's
// memory go; step moves on to the frame after the last drawn without showing it (false where it cannot); round
// is the copy a looping film's new round began from, once, after the frame that began it
interface Keeper {
  save: (into: unknown) => unknown
  load: (copy: unknown) => boolean
  drop: (copy: unknown) => void
  bytes: (copy: unknown) => number
  step: (index: number) => boolean
  round: () => unknown
  // Asks the card to tell when it is done with all it was handed until now: true once it is
  mark: () => () => boolean
  // How many frames back from frame `index` light still shows in it, which a frame drawn again from that far
  // back holds whole: light as bright as `brightest`, or the most the trails can hold
  tail: (index: number, brightest?: number) => number
  // The brightest light the trails hold as the last frame drawn left them, read back from the card on demand;
  // null where it cannot be read (yet: the first ask starts the pass's program)
  brightest: () => number | null
}

// A film as it is watched where the viewer has Settle Field First off: its field starts as it is born, whatever its file says
const unsettledPlan = (plan: FilmPlan): FilmPlan => ({ ...plan, settle: false })

// `first`: the frame the player is made for, so a reel opens the clip that frame is in first; `stepped` hears
// each frame a reel moves on to unshown while it draws a later one; `opened`: the viewer's settings, whose programs are
// waited for with the film's; `awaited`: whether anyone still waits for the player (createFilmPlayer); `unsettled`:
// LiveOptions'
async function makePlayer (film: LoadedFilm, pixel: number, first: number, stepped: (frame: number) => void, opened: Record<string, unknown>, awaited: () => boolean, unsettled: boolean): Promise<FramePlayer> {
  const watched = (plan: FilmPlan) => unsettled ? unsettledPlan(plan) : plan
  if (film.kind === 'film') {
    // A fresh plan each time: a player writes the tracks into its plan as it plays
    const player = await createFilmPlayer(watched(planFilm(film.source)), pixel, film.images, Infinity, false, opened, awaited)
    const keeper: Keeper = {
      save: into => player.save(into as FilmCopy | null),
      load: copy => player.load(copy as FilmCopy),
      drop: copy => player.drop(copy as FilmCopy),
      bytes: copy => (copy as FilmCopy).at.bytes,
      step: index => {
        player.drawFrame(index, false)
        return true
      },
      round: player.round,
      mark: player.mark,
      tail: player.fadeFrames,
      brightest: player.brightest
    }
    return { canvas: player.canvas, stepsEvery: true, draw: (index, show) => player.drawFrame(index, show), dispose: player.dispose, setLook: player.setLook, looks: player.looks, zooms: player.zooms, holds: player.holds, setTilt: player.setTilt, setSubtitleFloor: player.setSubtitleFloor, prepares: player.prepares, setOverrides: player.setOverrides, retrack: next => player.retrack(watched(next.plan ?? planFilm(next.source))), filmValues: player.filmValues, system: player.system, wraps: player.wraps, keeper }
  }
  const plan = planReel(film.source)
  for (const clip of plan.clips) clip.plan = watched(clip.plan)
  const player = await createReelPlayer(plan, pixel, { images: film.images, measure: false, stepped, opened, awaited }, Math.min(first, plan.frames - 1))
  return {
    canvas: player.canvas,
    stepsEvery: false,
   
    draw: (index, show) => show ? player.drawFrame(index) : undefined,
    dispose: player.dispose,
    setLook: player.setLook,
    looks: player.looks,
    zooms: player.zooms,
    holds: player.holds,
    setTilt: player.setTilt,
    setSubtitleFloor: player.setSubtitleFloor,
    prepares: player.prepares,
    setOverrides: player.setOverrides,
    retrack: null,
    filmValues: player.filmValues,
    system: player.system,
    // A reel goes round only when it is one looping film shown whole, as that film does
    wraps: player.wraps,
    keeper: {
      save: into => player.save(into as ReelCopy | null),
      load: copy => player.load(copy as ReelCopy),
      drop: copy => player.drop(copy as ReelCopy),
      bytes: copy => (copy as ReelCopy).copy.at.bytes,
      step: player.step,
      round: player.round,
      mark: player.mark,
      tail: player.fadeFrames,
      brightest: player.brightest
    }
  }
}

// Video pixels per film pixel for a film shown in a box of this many device pixels: its own scale, or less
// when the box is smaller than the video, which draws the same frame on fewer pixels
export function livePixel (film: LoadedFilm, width: number, height: number) {
  const fit = Math.min(width / film.width, height / film.height)
  return film.scale * Math.min(1, Math.max(0.1, fit))
}

// The film's sound as the panel shows it: none, playing, muted by the person, or held muted by the browser
// until the person touches the page (a film opened from the address starts before they have)
export type LiveSound = 'none' | 'on' | 'muted' | 'blocked'

export interface LiveState {
  // The second of the film on screen, or the one a seek is going to
  time: number
  playing: boolean
  // The film has reached its last frame; Play starts it again
  ended: boolean
  // The second a seek is going to, while the frames before it are stepped; null when none is
  seekTo: number | null
  // How much of that seek's stepping is done, 0 to 1
  seekDone: number
  sound: LiveSound
  // The frame on screen has a camera or a globe the viewer can turn, a camera to zoom, and a globe that
  // holds the viewer's turn
  looks: boolean
  zooms: boolean
  holds: boolean
}

export interface LiveOptions {
  // The address of the sound played under the film from its first second
  audio?: string | null
  muted?: boolean
  // The sound's loudness, 0 to 1
  volume?: number
  // Film seconds a second of the clock plays: 1 is the film's own pace
  rate?: number
  // From its last frame the film starts again
  loop?: boolean
  // Keeps copies of the film to seek from (Keeper); false steps every seek from the film's start, as a check
  keep?: boolean
  // Settings the viewer has taken over already, which setOverrides then lays: the film waits for their programs with
  // its own, before its first frame
  opened?: Record<string, unknown>
  // Whether the film is still waited for: left while it is made, it throws and lets its scene go (createFilmPlayer)
  awaited?: () => boolean
  // The film is watched with its field starting as it is born, whatever its file says of its past (Settle Field First off)
  unsettled?: boolean
}

// Seconds between two reports of the time while the film plays, so the panel re-renders a few times a second
const REPORT_MS = 100
// The main thread's share of one tick spent stepping toward a seek's frame, in milliseconds: the page stays
// responsive (the pointer, the transport) while a long seek runs. A step's own cost sets how many fit
const SEEK_SLICE_MS = 12
// The most steps one tick of a seek issues, so the graphics card's queue never runs far ahead of the slice
const SEEK_MOST_STEPS = 240
// How far the picture may stray from the sound before it is set by it, in seconds: under the 45 ms a sound
// ahead of its picture starts to show at
const SOUND_DRIFT_S = 0.04
// A copy of the film is kept every KEEP_SECONDS of it at first, so a seek steps no more than that from the
// nearest; once the copies take more than KEEP_BYTES, almost all of it on the graphics card, every other one
// goes and the spacing doubles, so they cover the whole film at any length
const KEEP_SECONDS = 0.5
const KEEP_BYTES = 512 * 1024 * 1024
// Milliseconds of the main thread a tick spends taking the copies further than the film has been played,
// while it is paused and while it plays, beside its frame
const FILL_PAUSED_MS = 12
const FILL_PLAYING_MS = 3
// Milliseconds a playing film's copies rest once a single step of them still held the card when the next frame was due,
// twice as long each time again, and the longest rest
const FILL_REST_MS = 250
const FILL_REST_MOST_MS = 8000
// Milliseconds a paused frame stands before the copy its turns are drawn from is taken: a drag along the
// timeline passes frames quicker than that and takes none
const TAIL_SETTLE_MS = 250
// The most copies of the frames last played or sought through (`played` in createLivePlayer) held at once,
// each the size of a kept copy on the graphics card
const PLAYED_MOST = 4

// A copy of a frame the film mode played or sought through (`played` in createLivePlayer): the frame it was
// taken at, whether the scene stood where the film alone puts it, and whether the viewer's settings changed since
interface PlayedCopy {
  copy: unknown
  at: number
  pure: boolean
  stale: boolean
}

// Plays `film` on its own canvas, drawn at `pixel` video pixels a film pixel, paused on its first frame.
// `report` hears the time and the state; `problem` hears a frame that could not be drawn, and the film
// pauses there. A seek goes to any frame: a scene only goes forward, so the player keeps copies of the film
// along it (Keeper), and a seek puts back the nearest before its frame and steps the frames after it unshown;
// every frame shown is still the render's. The copies are taken as the film plays and seeks, and further on,
// in the time a tick leaves, from the newest one. A film with a sound plays it in an <audio> element, which
// the browser fetches a piece at a time and decodes off the main thread; while it plays it is the clock, and
// the picture follows it. A picture that falls behind holds the sound until it is back, as a video waits for
// its data
export async function createLivePlayer (film: LoadedFilm, pixel: number, report: (state: LiveState) => void, problem: (message: string) => void, options: LiveOptions = {}) {
  let disposed = false
  const awaited = () => !disposed && (options.awaited?.() ?? true)
  let player = await makePlayer(film, pixel, 0, frame => stepped(frame), options.opened ?? {}, awaited, options.unsettled ?? false)
  // The copies of the film, by the frame drawn when each was taken; -1 is the film before its first frame
  let keeper = options.keep === false ? null : player.keeper
  const kept = new Map<number, { copy: unknown, bytes: number }>()
  let keptBytes = 0
  let spacing = Math.max(1, Math.round(film.fps * KEEP_SECONDS))
  // Whether the scene stands where the film alone puts it, the viewer's settings in it from its first frame:
  // only such a frame is kept. A step under the viewer's turn or tilt, or settings taken over since the
  // frames before, leave it so until a copy is put back
  let pure = true
  // The viewer's settings changed since the frames before were stepped: a seek goes from a copy, the film's
  // with them from its first frame, even forward. The viewer's turn makes the scene not pure but not stale:
  // it is the view of the frames that follow, never the film's
  let stale = false
  // The frame on screen put aside while the copies are taken further, and whether it is still that frame
  let aside: unknown = null
  let asideFresh = false
  // The copies taken further share the card with the film, and a step is a millisecond or more of it that the main
  // thread's clock does not see (docs/film_rules/player.md, "Every film seeks"). So the card is asked when it is done
  // with a fill's steps (`filling`), no other starts before, and how soon it was sizes the next: `fillSteps` steps, no
  // more than `fillMost` while the film plays, none before `fillFrom`, after a rest of `fillRest`
  let filling: (() => boolean) | null = null
  let fillSteps = 1
  let fillMost = SEEK_MOST_STEPS
  let fillFrom = 0
  let fillRest = 0
  let fillWaits = 0
  let fillAfter = -1
  // Where the copies taken further stopped, between two kept, and a frame they cannot be taken past (a reel's
  // next clip) until a copy beyond it is kept
  let cursor: unknown = null
  let cursorAt = -2
  let blockedAt = -2
  // The frames last played or sought through, copied whatever the viewer did to them (a turn, a tilt, settings
  // taken over), oldest first: a paused frame's tail begins at one of them (makeTail), since a frame played
  // under the viewer's settings or turn has no copy of the film behind it, and the film's own copies may stand
  // far behind. Each says whether it was the film's own and whether the viewer's settings changed since it was
  // taken. They are never sought to, and a seek that goes from a copy lets them go
  const played: PlayedCopy[] = []
  // The frame the next of them is taken at, or after
  let playedNext = -Infinity
  let spare: unknown = null
  // Steps that are not the way the frame on screen came (the copies taken further, a paused frame drawn again
  // from its tail) leave `played` as it is
  let quiet = false
  const baseSpacing = spacing
  const keepStart = () => {
    pure = true
    stale = false
    const copy = keeper?.save(null) ?? null
    if (!keeper || copy === null) return
    const bytes = keeper.bytes(copy)
    kept.set(-1, { copy, bytes })
    keptBytes += bytes
  }
  keepStart()
  // The pass that reads the trails' brightest light starts compiling, so a paused frame's tail finds it built
  keeper?.brightest()
  const canvas = document.createElement('canvas')
  canvas.width = player.canvas.width
  canvas.height = player.canvas.height
  const ctx = canvas.getContext('2d', { alpha: false })
  if (!ctx) {
    player.dispose()
    fail('A 2D canvas is not available')
  }

  const last = film.frames - 1
  // The newest frame the player has drawn or stepped, and the one on the canvas
  let drawn = -1
  let shown = -1
  let playing = false
  let held = false
  // Work in flight (frames, a new player), so the clock never starts more beside it
  let busy = false
  // The clock: frame `anchorFrame` was on screen at `anchorAt`
  let anchorAt = 0
  let anchorFrame = 0
  let reportedAt = -Infinity
  let raf = 0
  // The pace, film seconds a clock second, and whether the end starts the film again
  let rate = options.rate ?? 1
  let loop = options.loop ?? false
  // Frames one tick may catch up by before the film slows instead: more at a faster pace
  const maxLag = () => Math.max(2, Math.ceil(film.fps * rate / 15))
  // The frame a seek goes to, and the frame its stepping started after; steps a tick of it may take
  let wanted: number | null = null
  let seekFrom = 0
  let seekSteps = 4
  // The frame on screen was stepped by tracks the film no longer has (retrack): a seek to it draws it again
  let redraw = false

  // The sound: muted by the person, held muted by the browser, held while the picture catches up, or broken
  const sound = options.audio ? document.createElement('audio') : null
  let muted = options.muted ?? false
  let blocked = false
  let stalled = false
  let broken = false
  if (sound && options.audio) {
    sound.preload = 'auto'
    sound.muted = muted
    sound.volume = options.volume ?? 1
    sound.playbackRate = rate
    sound.src = options.audio
    sound.addEventListener('error', () => {
      broken = true
      send(true)
    })
  }
  const soundState = (): LiveSound => !sound || broken ? 'none' : blocked ? 'blocked' : muted ? 'muted' : 'on'

  const send = (force: boolean) => {
    const now = performance.now()
    if (!force && now - reportedAt < REPORT_MS) return
    reportedAt = now
    const done = wanted !== null && wanted > seekFrom ? (drawn - seekFrom) / (wanted - seekFrom) : 0
    report({
      // The last frame stands for the film's end, so a film played through reads its whole length
      time: wanted !== null ? wanted / film.fps : shown >= last ? film.duration : Math.max(0, shown) / film.fps,
      playing,
      ended: wanted === null && shown >= last && !playing,
      seekTo: wanted !== null ? wanted / film.fps : null,
      seekDone: Math.max(0, Math.min(1, done)),
      sound: soundState(),
      looks: player.looks(),
      zooms: player.zooms(),
      holds: player.holds()
    })
  }
  const anchor = () => {
    anchorAt = performance.now()
    anchorFrame = Math.max(0, shown)
  }

  // Starts the sound at the frame on screen, while the film plays and nothing holds it. A browser that lets
  // no sound play before the person has touched the page plays it muted, as the clock, until they turn it on
  const startSound = () => {
    stalled = false
    if (!sound || broken || !playing || held || wanted !== null) return
    const second = Math.max(0, shown) / film.fps
    // Past the sound's end the film runs on its own clock
    if (Number.isFinite(sound.duration) && second >= sound.duration) return
    // A seek of the element costs a fetch and a decode: only when it is not already there
    if (Math.abs(sound.currentTime - second) > SOUND_DRIFT_S / 2) sound.currentTime = second
    sound.play().catch((error: unknown) => {
      if (disposed || !sound || sound.muted || !(error instanceof DOMException) || error.name !== 'NotAllowedError') return
      blocked = true
      sound.muted = true
      send(true)
      sound.play().catch(() => {})
    })
  }
  const stopSound = () => {
    stalled = false
    sound?.pause()
  }
  // While the sound plays it sets the clock: a picture more than SOUND_DRIFT_S from it is put where the sound
  // is. A sound still fetching its next piece stands still, and so does the picture with it
  const followSound = (now: number) => {
    if (!sound || broken || sound.paused || sound.ended || sound.seeking) return
    const frame = sound.currentTime * film.fps
    if (Math.abs(frame - (anchorFrame + (now - anchorAt) / 1000 * film.fps * rate)) > SOUND_DRIFT_S * film.fps) {
      anchorAt = now
      anchorFrame = frame
    }
  }

  // The viewer turns nothing the film does not: no camera turned, no phone tilted
  const viewerPlain = () => look.yaw === 0 && look.pitch === 0 && look.zoom === 1 && tilt.x === 0 && tilt.y === 0
  const forget = (frame: number) => {
    const held = kept.get(frame)
    if (!held) return
    keeper?.drop(held.copy)
    keptBytes -= held.bytes
    kept.delete(frame)
  }
  const dropCursor = () => {
    if (cursor !== null) keeper?.drop(cursor)
    cursor = null
    cursorAt = -2
  }
  // Every copy but the film's start goes, and the copies are taken further from there again
  const forgetAfterStart = () => {
    for (const frame of [...kept.keys()]) if (frame >= 0) forget(frame)
    dropCursor()
    dropTail()
    blockedAt = -2
  }
  // A copy of the played let go: one is held back for the next to be taken into, so a long seek that takes
  // them and lets them go makes no new ones on the graphics card each time
  const letGo = (copy: unknown) => {
    if (spare === null) spare = copy
    else keeper?.drop(copy)
  }
  // The oldest `count` of the played go
  const dropPlayed = (count = played.length) => {
    for (const entry of played.splice(0, count)) letGo(entry.copy)
    if (played.length === 0) playedNext = -Infinity
  }
  // The copies were of a player or a scene that is gone: nothing of them is let go, the context having gone with it
  const forgetGone = () => {
    kept.clear()
    keptBytes = 0
    played.length = 0
    playedNext = -Infinity
    spare = null
    cursor = null
    cursorAt = -2
    blockedAt = -2
    aside = null
    asideFresh = false
    filling = null
    tail = null
    tailFor = -2
    tailWay = null
    tailWayFor = -2
  }
  const newestKept = (before = Infinity) => {
    let newest = -Infinity
    for (const frame of kept.keys()) if (frame < before && frame > newest) newest = frame
    return newest
  }

  // After frame `frame` was drawn: a copy of it when it falls on the spacing and the scene stands where the film
  // puts it. Past KEEP_BYTES the spacing doubles and the copies off it go
  const keep = (frame: number) => {
    if (!viewerPlain()) pure = false
    if (!quiet) notePlayed(frame)
    if (!keeper || !pure || kept.has(frame) || (frame + 1) % spacing !== 0) return
    const copy = keeper.save(null)
    if (copy === null) return
    const bytes = keeper.bytes(copy)
    kept.set(frame, { copy, bytes })
    keptBytes += bytes
    tailFailed = -2
    while (keptBytes > KEEP_BYTES && spacing < film.frames) {
      spacing *= 2
      for (const at of [...kept.keys()]) if (at >= 0 && (at + 1) % spacing !== 0) forget(at)
    }
  }
  // After frame `frame` was drawn or stepped on the way to the frame on screen: a copy of it among the played
  // once the newest is the copies' first spacing behind, or a half of the frame's tail where that is longer, so
  // PLAYED_MOST of them reach a whole tail back from any frame after them. The newest at or before where this
  // frame's tail begins stays, and the ones before it go
  const notePlayed = (frame: number) => {
    if (!keeper) return
    // Copies at or after this frame were of a way the film no longer goes (it starts a new round)
    let newest = played.length
    while (newest > 0 && played[newest - 1].at >= frame) newest--
    if (newest < played.length) {
      for (const entry of played.splice(newest)) letGo(entry.copy)
      playedNext = newest > 0 ? played[newest - 1].at + baseSpacing : -Infinity
    }
    if (frame < playedNext) return
    const copy = keeper.save(spare)
    if (copy === null) return
    spare = null
    played.push({ copy, at: frame, pure, stale })
    tailFailed = -2
    const back = keeper.tail(frame)
    playedNext = frame + Math.max(baseSpacing, Math.ceil(back / (PLAYED_MOST - 2)))
    let first = 0
    for (let index = 0; index < played.length; index++) if (played[index].at <= frame - back) first = index
    dropPlayed(Math.max(first, played.length - PLAYED_MOST))
  }
  // A reel moved on to frame `frame` unshown while it drew a later one (frameOf in reel_render.ts): it is kept
  // there on the spacing, as a film's seek keeps the frames it steps, so the frames behind a seek's have copies
  // to go back to, which a paused turn draws from (makeTail)
  const stepped = (frame: number) => {
    drawn = frame
    keep(frame)
  }
  // A looping film's new round began on a scene of its own: its start is the one copy of it there is
  const newRound = () => {
    const copy = keeper?.round() ?? null
    if (!keeper || copy === null) return
    forgetGone()
    const bytes = keeper.bytes(copy)
    kept.set(-1, { copy, bytes })
    keptBytes = bytes
  }

  // Puts back the copy nearest before frame `target` when going on from it is shorter than going on from the
  // frame drawn, or the frame drawn is stale; a copy that no longer fits goes, and the one before it is tried
  const jump = (target: number) => {
    if (!keeper) return
    for (;;) {
      const newest = newestKept(target)
      const fromCursor = cursor !== null && cursorAt < target && cursorAt > newest
      const at = fromCursor ? cursorAt : newest
      if (at === -Infinity || (!stale && target > drawn && at <= drawn)) return
      const held = fromCursor ? cursor : kept.get(at)?.copy
      if (keeper.load(held)) {
        drawn = at
        pure = true
        stale = false
        asideFresh = false
        dropPlayed()
        seekFrom = at
        // The frames from a copy to the one sought go in this tick when they fit the most a tick issues
        seekSteps = Math.max(seekSteps, Math.min(SEEK_MOST_STEPS, target - at))
        return
      }
      if (fromCursor) dropCursor()
      else forget(at)
    }
  }

  // Takes the copies further in `budget` milliseconds: from where they stopped, or the newest, the frames after
  // it are stepped unshown and kept on the spacing. The frame on screen is put aside first and put back after,
  // so the film goes on from it as if nothing had happened
  const fill = (budget: number) => {
    if (!keeper || budget <= 0 || !viewerPlain()) return
    const started = performance.now()
    const newest = newestKept()
    const fromCursor = cursor !== null && cursorAt > newest
    const from = fromCursor ? cursorAt : newest
    if (from === -Infinity || from >= last - 1 || from === blockedAt) return
    if (!putAside()) return
    if (!keeper.load(fromCursor ? cursor : kept.get(from)?.copy)) {
      if (fromCursor) dropCursor()
      else forget(from)
      return
    }
    const wasPure = pure
    pure = true
    quiet = true
    let at = from
    for (let steps = 0; at < last - 1 && steps < fillSteps && performance.now() - started < budget; steps++) {
      if (!keeper.step(at + 1)) {
        blockedAt = at
        break
      }
      at++
      keep(at)
    }
    quiet = false
    if (at > from) {
      if (kept.has(at)) {
        dropCursor()
      } else {
        cursor = keeper.save(cursor)
        cursorAt = cursor === null ? -2 : at
      }
    }
    pure = wasPure
    takeBack(at)
    filling = keeper.mark()
  }
  // A paused film's fill, once the card is done with the last: twice the steps where it was by the first ask, half
  // where it still was not by the third
  const fillPaused = () => {
    if (filling && !filling()) {
      fillWaits++
      return
    }
    if (filling) fillSteps = fillWaits === 0 ? Math.min(fillSteps * 2, SEEK_MOST_STEPS) : fillWaits > 1 ? Math.max(Math.floor(fillSteps / 2), 1) : fillSteps
    filling = null
    fillWaits = 0
    fill(FILL_PAUSED_MS)
  }
  // A playing film's, once a frame of it: right after it is drawn, or in the tick after where the frame took the budget
  const fillPlaying = (budget: number) => {
    if (budget <= 0 || filling || fillAfter === drawn || performance.now() < fillFrom) return
    fillAfter = drawn
    fillSteps = Math.min(fillSteps, fillMost)
    fill(budget)
  }
  // As a playing film's next frame is due: a card done with the fill by now takes a step more in the next one, and one
  // that is not yet takes fewer from here on, or rests
  const weighFill = (now: number) => {
    if (!filling) return
    if (filling()) {
      if (fillWaits === 0) {
        fillSteps = Math.min(fillSteps + 1, fillMost)
        fillRest = 0
      }
      fillWaits = 0
      filling = null
      return
    }
    if (fillWaits++ > 0) return
    if (fillSteps > 1) fillMost = fillSteps = Math.max(Math.floor(fillSteps / 2), 1)
    else fillRest = Math.min(Math.max(fillRest * 2, FILL_REST_MS), FILL_REST_MOST_MS)
    fillFrom = now + fillRest
  }

  // The frame on screen put aside, unless it is there already; false where the player cannot copy it now
  const putAside = () => {
    if (!keeper) return false
    if (asideFresh) return true
    const put = keeper.save(aside)
    if (put === null) return false
    aside = put
    asideFresh = true
    return true
  }
  // The frame on screen put back after work that moved the player to frame `at`. One that cannot be put back
  // leaves the player there, and a seek brings it to the frame on screen again
  const takeBack = (at: number) => {
    if (keeper?.load(aside)) return
    drawn = at
    pure = true
    stale = false
    asideFresh = false
    dropPlayed()
    if (wanted === null) {
      wanted = Math.max(0, shown)
      seekFrom = -1
    }
  }

  // The paused frame seen through the viewer's turn and zoom. Particles move the same whatever the camera, but
  // their trails are laid on the screen as the camera saw them, frame after frame, so a turn is drawn again
  // from the last frames the trails still hold light from (the keeper's tail): the copy taken where they begin
  // is put back and the frames from there to the one on screen are stepped through the viewer's camera
  // The tail's copy, where it was taken and the frame it serves, and whether it was taken with the film's own camera
  let tail: unknown = null
  let tailAt = -2
  let tailFor = -2
  let tailPure = false
  // The tail was taken before the viewer's settings changed: the frame drawn from it goes on with them from
  // the tail on, not from the first frame, as a frame stepped on after the change does (stale)
  let tailStale = false
  // The frame whose tail no copy could give, until another copy is kept: the paused tick takes the copies
  // further rather than ask again
  let tailFailed = -2
  // A tail on its way: stepped from a copy far before it, it goes on in the next ticks from where this one
  // stopped (its copy, the frame it stands at, the frame it serves, the frame the tail is to begin at, and
  // whether every step had the film's camera)
  let tailWay: unknown = null
  let tailWayAt = -2
  let tailWayFor = -2
  let tailWayTo = -2
  let tailWayPure = false
  let tailWayStale = false
  // The viewer turned or zoomed since the paused frame was drawn
  let lookMoved = false
  // When the frame on screen came there: its tail is copied once it has stood TAIL_SETTLE_MS
  let shownAt = 0
  const tailFits = (target: number) => tail !== null && tailFor === target
  // The copy the tail of frame `target` begins from, its light beginning at frame `at`: the newest at or before
  // `at`, or with none the newest before `target`, which gives a shorter tail. The frames played come first,
  // being the way the frame on screen came; the film's own copies are its way too only while the frame on
  // screen is the film's (pure), so a frame that is not takes a shorter tail of the played before them
  const tailSource = (at: number, target: number): PlayedCopy | null => {
    const playedBefore = (before: number) => {
      for (let index = played.length - 1; index >= 0; index--) if (played[index].at < before) return played[index]
      return null
    }
    const keptBefore = (before: number) => {
      const frame = newestKept(before)
      const held = kept.get(frame)
      return held ? { copy: held.copy, at: frame, pure: true, stale: false } : null
    }
    const whole = playedBefore(at + 1)
    if (whole) return whole
    const shorter = playedBefore(target)
    if (!pure && shorter) return shorter
    return keptBefore(at + 1) ?? shorter ?? keptBefore(target)
  }
  // Copies the tail of frame `target` from the nearest copy before it, the frame on screen put aside and back.
  // The tail begins where the light the trails hold is dark at the target (keeper.tail): the brightest light of
  // the frame on screen, doubled for how the trails' brightest wanders from frame to frame, says where, and the
  // brightest light of the trails where it begins, read as its copy is taken, says whether it is so; where it is
  // not, or the brightest cannot be read, the tail begins where the most light the trails can hold is dark
  // (surely). With no copy where the tail begins or before it, the newest before the frame gives a shorter
  // tail, which holds less of the trails' light but turns with the camera; with none before the frame there is
  // no tail, and the frame is not asked for again until another copy is kept. The steps from the copy take at
  // most FILL_PAUSED_MS of a tick, and a tail they do not reach goes on at the next (tailWay): true once it is
  // there
  const makeTail = (target: number) => {
    if (!keeper) return false
    if (tailFits(target)) return true
    if (tailFailed === target) return false
    const surely = Math.max(-1, target - keeper.tail(target))
    const going = tailWayFor === target
    // Read while the frame on screen is the scene's, before a copy is put back
    const seen = going ? null : keeper.brightest()
    if (!putAside()) return false
    let at = surely
    let from = -Infinity
    let plain = viewerPlain()
    let behind = false
    // Puts back the copy a tail beginning at `start` is stepped from (tailSource), taken no later than
    // `latest`: false with none, and nothing is put back
    const copies = keeper
    const begin = (start: number, latest = Infinity) => {
      for (;;) {
        const source = tailSource(start, target)
        if (!source || source.at > latest) return false
        if (copies.load(source.copy)) {
          at = start
          from = source.at
          // A copy stepped on with the film's own camera is still what it was
          plain = viewerPlain() && source.pure
          behind = source.stale
          return true
        }
        const index = played.indexOf(source)
        if (index < 0) {
          forget(source.at)
        } else {
          played.splice(index, 1)
          copies.drop(source.copy)
        }
      }
    }
    if (going && keeper.load(tailWay)) {
      from = tailWayAt
      at = tailWayTo
      plain = plain && tailWayPure
      behind = tailWayStale
    } else {
      dropTailWay()
      begin(seen === null ? surely : Math.max(surely, target - keeper.tail(target, 2 * seen)))
    }
    const started = performance.now()
    let reached = from
    let blocked = false
    for (;;) {
      while (reached !== -Infinity && reached < at && performance.now() - started < FILL_PAUSED_MS) {
        if (!keeper.step(reached + 1)) {
          blocked = true
          break
        }
        reached++
      }
      if (reached === -Infinity || reached < at || at <= surely) break
      // At the tail's start, the brightest light the trails hold must be dark at the target; a start where it
      // is not goes back to where the most they can hold is, from a copy no later than this start, and with
      // none this start gives a shorter tail
      const light = keeper.brightest()
      if (light !== null && target - reached >= keeper.tail(target, light)) break
      if (!begin(surely, reached)) break
      reached = from
    }
    if (reached !== -Infinity && reached < at && !blocked) {
      tailWay = keeper.save(tailWay)
      tailWayAt = reached
      tailWayTo = at
      tailWayFor = tailWay === null ? -2 : target
      tailWayPure = plain
      tailWayStale = behind
      takeBack(reached)
      if (tailWayFor !== target) tailFailed = target
      return false
    }
    if (reached !== -Infinity) {
      tail = keeper.save(tail)
      tailAt = reached
      tailFor = tail === null ? -2 : target
      tailPure = plain
      tailStale = behind
    }
    dropTailWay()
    if (from !== -Infinity) takeBack(reached)
    if (!tailFits(target)) tailFailed = target
    return tailFits(target)
  }
  // A tail on its way to a frame that will not want it now
  const dropTailWay = () => {
    if (tailWay !== null) keeper?.drop(tailWay)
    tailWay = null
    tailWayFor = -2
  }
  const dropTail = () => {
    if (tail !== null) keeper?.drop(tail)
    tail = null
    tailFor = -2
    dropTailWay()
  }
  // Draws the paused frame again from its tail, through the viewer's camera and with the viewer's settings as
  // they are now
  const review = () => {
    lookMoved = false
    const target = Math.max(0, shown)
    run(async () => {
      if (!keeper) return
      if (!makeTail(target)) {
        // A tail still on its way: drawn once it is there
        if (tailWayFor === target) lookMoved = true
        return
      }
      if (!keeper.load(tail)) {
        dropTail()
        return
      }
      drawn = tailAt
      pure = tailPure
      stale = tailStale
      // The frames from the tail on are the way the frame on screen came already: the played stay as they are
      quiet = true
      try {
        await drawUpTo(target)
      } finally {
        quiet = false
      }
    })
  }

  // Brings the player on to frame `target` and shows it
  const drawUpTo = async (target: number) => {
    asideFresh = false
    if (player.stepsEvery) {
      for (let index = drawn + 1; index <= target; index++) {
        await player.draw(index, index === target)
        drawn = index
        keep(index)
      }
    } else {
      await player.draw(target, true)
      drawn = target
      keep(target)
    }
    newRound()
    if (disposed) return
    ctx.drawImage(player.canvas, 0, 0)
    if (shown !== drawn) shownAt = performance.now()
    shown = drawn
  }

  const run = (work: () => Promise<unknown>) => {
    busy = true
    work()
      .catch((error: unknown) => {
        if (disposed) return
        playing = false
        wanted = null
        stopSound()
        problem(error instanceof Error ? error.message : String(error))
      })
      .finally(() => {
        busy = false
        if (!disposed) send(true)
      })
  }

  // A new player, made for frame `first`: the way back, since a scene only goes forward
  // The viewer's turn of the camera, kept for a player made anew
  const look = { yaw: 0, pitch: 0, zoom: 1 }
  const tilt = { x: 0, y: 0 }
  let subtitleFloor = 0
  let overrides: Record<string, unknown> = {}
  // Settings the viewer took over that the film is not drawn with yet: the driver still makes the programs one of them
  // opens, and the film goes on without it, the picture never held (prepares). Asked again PROGRAMS_POLL_MS apart
  let asked: Record<string, unknown> | null = null
  let askedAt = 0
  // The wait the stage tells of meanwhile, and the most programs it was seen to wait for
  let waited: ReturnType<typeof beginFilmWait> | null = null
  let waitedFor = 0
  // A player is being made in place of one that is gone: there is none to ask until it is
  let renewing = false
  const endWait = () => {
    asked = null
    waited?.end()
    waited = null
    waitedFor = 0
  }
  const askOverrides = (values: Record<string, unknown>) => {
    asked = values
    askedAt = performance.now()
    if (renewing) return
    const { now, left } = player.prepares(values)
    layOverrides(now)
    if (left === 0) {
      endWait()
      return
    }
    waited ??= beginFilmWait(askedAt)
    waitedFor = Math.max(waitedFor, left)
    waited.tell(waitedFor - left, waitedFor, Object.keys(values).filter(key => values[key] !== now[key]))
  }
  // Settings the viewer took over laid on the film, from the next frame on; a seek finds the film with them.
  // Paused, the frame on screen is drawn again with them from its tail, the frames before it stepped on with
  // them, which is the frame the film goes on from when it plays: the panel's change shows at once, as a turn
  // does. With no copy to begin a tail from it shows from the next frame
  const layOverrides = (values: Record<string, unknown>) => {
    const changed = JSON.stringify(values) !== JSON.stringify(overrides)
    overrides = values
    player.setOverrides(values)
    if (!changed) return
    const ready = !playing && shown >= 0 && tailFits(shown)
    // The tail is held aside while the copies go, then put back
    const saved = { tail, tailAt, tailFor }
    if (ready) tail = null
    // The copies after the film's start were of the film without these settings, and the frame on screen
    // goes on with them from here, not from the first frame
    forgetAfterStart()
    pure = false
    stale = true
    // The frames played were of the film without them
    for (const entry of played) {
      entry.pure = false
      entry.stale = true
    }
    if (!playing && shown >= 0) lookMoved = true
    if (!ready) return
    tail = saved.tail
    tailAt = saved.tailAt
    tailFor = saved.tailFor
    tailPure = false
    tailStale = true
  }
  const renew = async (first: number) => {
    player.dispose()
    forgetGone()
    renewing = true
    try {
      player = await makePlayer(film, pixel, first, frame => stepped(frame), overrides, () => !disposed, options.unsettled ?? false)
    } finally {
      renewing = false
    }
    keeper = options.keep === false ? null : player.keeper
    keeper?.brightest()
    player.setLook(look.yaw, look.pitch, look.zoom)
    player.setTilt(tilt.x, tilt.y)
    player.setSubtitleFloor(subtitleFloor)
    player.setOverrides(overrides)
    if (disposed) player.dispose()
    drawn = -1
    // A reel's player made for a later clip starts there: its start is kept as the film's, which a seek to a
    // frame of that clip or after goes on from as it would from the film's own
    if (!disposed) keepStart()
  }

  // The seek has shown its frame: the clock and the sound go on from there
  const arrive = (target: number) => {
    if (wanted === target) wanted = null
    // A paused seek through a turned camera stepped too few frames to hold its trails: the frame is drawn
    // again from its tail
    if (!playing && !viewerPlain()) lookMoved = true
    anchor()
    startSound()
    send(true)
  }

  // One tick of a seek: a slice of the steps toward its frame, or the frame itself
  const seekTick = () => {
    const target = wanted
    if (target === null) return
    if (target === shown && target === drawn && !redraw) return arrive(target)
    redraw = false
    if (!player.stepsEvery) {
      run(async () => {
        jump(target)
        if (target <= drawn) await renew(target)
        if (disposed) return
        await drawUpTo(target)
        arrive(target)
      })
      return
    }
    jump(target)
    if (target <= drawn) {
      // Behind the scene with no copy to go back to: from its start again. The canvas keeps the frame it shows
      // until the new one is there
      run(async () => {
        await renew(0)
        seekFrom = -1
      })
      return
    }
    run(async () => {
      const started = performance.now()
      const until = Math.min(target, drawn + seekSteps)
      asideFresh = false
      for (let index = drawn + 1; index <= until; index++) {
        await player.draw(index, index === target)
        drawn = index
        keep(index)
      }
      if (disposed) return
      // As many steps next tick as fit the slice at this tick's pace
      const spent = Math.max(0.5, performance.now() - started)
      seekSteps = Math.max(1, Math.min(SEEK_MOST_STEPS, Math.round(seekSteps * Math.min(2, SEEK_SLICE_MS / spent))))
      if (drawn === target) {
        ctx.drawImage(player.canvas, 0, 0)
        if (shown !== drawn) shownAt = performance.now()
        shown = drawn
        arrive(target)
      } else {
        send(false)
      }
    })
  }

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick)
    if (busy || held) return
    if (asked && now - askedAt >= PROGRAMS_POLL_MS) askOverrides(asked)
    if (wanted !== null) {
      seekTick()
      return
    }
    if (!playing) {
      // A turn of the paused frame first, then its tail made ready once it has stood a moment (so a drag along
      // the timeline makes none), then the copies further
      if (lookMoved && shown >= 0) review()
      else if (keeper && shown >= 0 && !tailFits(shown) && now - shownAt > TAIL_SETTLE_MS) makeTail(shown)
      else fillPaused()
      return
    }
    // A looping film goes on from its last frame into its first, which follows it, on the clock it plays by
    const wrapping = loop && shown >= last && drawn >= last && player.wraps()
    if (shown >= last && !wrapping) {
      // Looped, the end goes on from the first frame, as a seek does
      if (loop) {
        seekFrame(0)
        return
      }
      playing = false
      stopSound()
      send(true)
      return
    }
    followSound(now)
    let ahead = Math.floor(anchorFrame + (now - anchorAt) / 1000 * film.fps * rate)
    if (wrapping) {
      // The first frame is due where a frame after the last would be; the sound starts again with it
      if (ahead <= last) return
      anchorFrame -= film.frames
      ahead -= film.frames
      drawn = -1
      stopSound()
    }
    const due = Math.min(last, ahead)
    if (due <= drawn) {
      fillPlaying(FILL_PLAYING_MS)
      return
    }
    weighFill(now)
    const target = Math.min(due, drawn + maxLag())
    if (target < due) {
      // Behind by more than a tick can catch up: the film slows down here instead of jumping ahead, and the
      // sound waits for it
      anchorAt = now
      anchorFrame = target
      if (sound && !sound.paused) {
        sound.pause()
        stalled = true
      }
    } else if (stalled) {
      // Caught up: the sound goes on from the picture
      startSound()
    }
    run(async () => {
      await drawUpTo(target)
      if (wrapping) startSound()
      send(false)
      // What the frame left of the tick's share takes the copies further
      if (!disposed && wanted === null) fillPlaying(FILL_PLAYING_MS - (performance.now() - now))
    })
  }

  // Goes to frame `frame`; a seek asked for while another runs takes its place
  const seekFrame = (frame: number) => {
    const target = Math.max(0, Math.min(last, Math.round(frame)))
    if (wanted === null && target === shown) return
    // A seek that keeps going the same way keeps its start, so its share done stays true
    if (wanted === null || target <= drawn) seekFrom = target > drawn ? drawn : -1
    wanted = target
    stopSound()
    send(true)
  }

  await drawUpTo(0)
  raf = requestAnimationFrame(tick)

  return {
    canvas,
    play () {
      playing = true
      fillSteps = 1
      fillMost = SEEK_MOST_STEPS
      fillFrom = 0
      fillRest = 0
      // The frames that follow are stepped through the viewer's camera as it is
      lookMoved = false
      // From the end, Play starts the film again
      if (wanted === null && shown >= last) {
        seekFrame(0)
      } else {
        anchor()
        startSound()
      }
      send(true)
    },
    pause () {
      playing = false
      stopSound()
      send(true)
    },
    // Goes to the film's second `second`, playing on from there if it was playing
    seek (second: number) {
      seekFrame(second * film.fps)
    },
    // Moves by `frames` frames from the frame shown or sought
    step (frames: number) {
      seekFrame((wanted ?? Math.max(0, shown)) + frames)
    },
    // Mutes or unmutes the sound; turning it on from a click is what lets a held sound be heard
    setMuted (on: boolean) {
      muted = on
      if (!on) blocked = false
      if (sound) sound.muted = on
      send(true)
    },
    // The viewer's turn of a film's camera or its globes, in degrees over the film's own, and the zoom of
    // its globes: the frames that follow show them
    setLook (yaw: number, pitch: number, zoom = 1) {
      const moved = yaw !== look.yaw || pitch !== look.pitch || zoom !== look.zoom
      look.yaw = yaw
      look.pitch = pitch
      look.zoom = zoom
      player.setLook(yaw, pitch, zoom)
      // Paused, the frame on screen is drawn again through the new camera, at most once a tick
      if (moved && !playing) lookMoved = true
    },
    // The viewer's tilt of a phone: the frames that follow slide the sky and turn a globe by it
    setTilt (x: number, y: number) {
      tilt.x = x
      tilt.y = y
      player.setTilt(x, y)
    },
    // The least size of a subtitle's letters in the canvas's pixels: the frames that follow draw them no smaller
    setSubtitleFloor (pixels: number) {
      subtitleFloor = pixels
      player.setSubtitleFloor(pixels)
    },
    // Settings the viewer took over from the film (layOverrides): at once, but one that opens a program the driver has
    // not made, which the film goes on without until it is there
    setOverrides (values: Record<string, unknown>) {
      askOverrides(values)
    },
    filmValues (keys: readonly string[]) {
      return player.filmValues(keys)
    },
    system () {
      return player.system()
    },
    // The film with tracks the timeline changed. Where its player takes them (createFilmPlayer's retrack) the
    // scene, its warm-up and the copies up to the last frame the new tracks leave alone stay, and a frame on
    // screen after that one is drawn again from the newest copy at or before it; false where the film needs a
    // new player
    retrack (next: LoadedFilm) {
      // Between two steps of a seek or under a player being made the tracks stay: the film takes a new player
      if (busy || disposed || !sameBut(film.source, next.source)) return false
      const upTo = player.retrack?.(next) ?? null
      if (upTo === null) return false
      film = next
      for (const frame of [...kept.keys()]) if (frame > upTo) forget(frame)
      if (cursorAt > upTo) dropCursor()
      // The frames played and the paused frame's tail were stepped by the tracks as they stood
      dropPlayed()
      dropTail()
      blockedAt = -2
      asideFresh = false
      if (drawn > upTo) {
        // So was what stands in the player: it goes on from a copy, by the new tracks
        pure = false
        stale = true
        redraw = true
        wanted = Math.max(0, wanted ?? shown)
        seekFrom = -1
        stopSound()
      }
      send(true)
      return true
    },
    // What the copies hold, for a check of them: the frames kept, the spacing in frames, the bytes, the frame
    // the copies have been taken to, and the paused frame's tail (the frame it begins at and the one it serves)
    copies () {
      return {
        frames: [...kept.keys()].sort((a, b) => a - b), spacing, bytes: keptBytes, through: Math.max(newestKept(), cursor !== null ? cursorAt : -Infinity), played: played.map(entry => entry.at),
        tail: tail !== null && tailFor >= 0 ? { at: tailAt, for: tailFor } : null
      }
    },
    // The loudness of the sound, 0 to 1
    setVolume (volume: number) {
      if (sound) sound.volume = Math.max(0, Math.min(1, volume))
    },
    // Film seconds a clock second; the clock goes on from the frame on screen at the new pace
    setRate (next: number) {
      anchor()
      rate = next
      if (sound) sound.playbackRate = next
    },
    setLoop (on: boolean) {
      loop = on
    },
    // Stops the clock without letting the film go, while a render takes the machine
    hold (on: boolean) {
      held = on
      if (on) {
        stopSound()
      } else {
        anchor()
        startSound()
      }
    },
    dispose () {
      disposed = true
      endWait()
      cancelAnimationFrame(raf)
      player.dispose()
      if (sound) {
        // Lets the browser drop the fetch and the decoder at once
        sound.pause()
        sound.removeAttribute('src')
        sound.load()
      }
    }
  }
}


export type LivePlayer = Awaited<ReturnType<typeof createLivePlayer>>

// Draws the whole film into an mp4 the browser saves under `name`
export async function renderLoaded (film: LoadedFilm, quality: FilmQuality, name: string) {
  // The sound goes into the mp4 as it does through the film server
  const options = { quality, download: name, images: film.images, audio: film.audio ?? undefined }
  if (film.kind === 'film') return (await renderFilm(film.source, options)).summary
  return (await renderReel(film.source, options)).summary
}

// A film of the scene as it stands on the page: its settings where they differ from the defaults, the black
// hole resting where it is, and no opening. A start to edit, play or render
export function filmFromScene (seconds = 20) {
  const state = useParticleStore.getState() as unknown as Patch
  const defaults = DEFAULT_PRESET.settings as unknown as Patch
  const settings: Patch = {}
  // A film has no cursor: the hole rests where it is drawn
  for (const key of FILM_SETTING_KEYS) {
    if (JSON.stringify(state[key]) !== JSON.stringify(defaults[key])) settings[key] = state[key]
  }
  return { duration: seconds, fps: 60, size: '1080p', seed: 1, settings }
}
