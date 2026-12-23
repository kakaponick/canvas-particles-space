// What the film mode does (film_mode.tsx): opens a film from a file, a drop, a paste, the library or the
// scene, plays it on the stage, and saves it as a file or an mp4. The engine (film_live.ts) and the
// renderer behind it load when the first film is opened, so a visitor who never opens one downloads neither.
import { useFilmStore, type FilmEntry } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { holdSettingsPersistence } from '../store/settings_persistence'
import { uprightAt } from './camera_hand'
import { SIMULATION_SETTING_KEYS } from './simulation_presets'
import type { Patch } from './agent_values'
import { LIBRARY, addressName, baseName, libraryAudio, libraryFilmOf, libraryText, resolveLibraryFilm } from './film_library'
import type { GivenFile, LivePlayer, LoadedFilm } from './film_live'
import { askDeviceTilt, watchDeviceTilt } from './device_tilt'
import { FILM_PARAM } from './film_page'

const engine = () => import('./film_live')
const PROGRESS_MS = 250
// The address that opens a film of the library straight away, at a second when it names one:
// ?film=kerr_around&t=12. A film's folder names it, a part its path in films/ (fourth_dimension_pop/clips/01_down)
const TIME_PARAM = 't'
// The settings a film takes from the Settings panel: all of the scene's, but the cursor a film has none of
const TWEAK_KEYS = SIMULATION_SETTING_KEYS.filter(key => key !== 'blackHoleFollowing')
// How often the panel is shown the film's own values as its tracks move them, in ms, while it is open
const MIRROR_MS = 250
// After the viewer lets go of the camera it waits this long, in ms, then eases back to the film's own at
// this rate (the share of the way left it goes in a second, as 1 - e^-rate)
const LOOK_BACK_AFTER_MS = 1000
const LOOK_BACK_RATE = 5
// A turn this small, in degrees, is the film's own camera again
const LOOK_SETTLED = 0.05
// How far a viewer can zoom in, as a share of the film's own camera Zoom (and of the size a globe on the frame
// is drawn at); the slider's range bounds the camera too (film_render.ts). Out, a viewer goes no wider than
// the frame at Zoom 1 (zoomFilm)
const ZOOM_MOST = 8
// The step of the seek keys and buttons, in seconds, and of J and L
const SEEK_STEP = 5
const SEEK_LONG_STEP = 10
// A film at least this long, in seconds, is taken up where it was left; not within RESUME_EDGE seconds of
// its start or its end, and the place is written down at most every POSITION_MS
const RESUME_LONGER = 120
const RESUME_EDGE = 5
const POSITION_MS = 5000

const FILM_FILE = /\.(json|m?js)$/i
// A sound given beside a film, played under it: what the browser's <audio> plays
const SOUND_FILE = /\.(m4a|mp3|wav|ogg|opus|aac|flac|webm)$/i
const PICTURE_FILE = /\.(png|jpe?g|webp|gif|avif)$/i

// Files opened beside a film, by name, for the files it names; they last as long as the page
const given = new Map<string, GivenFile>()
let loaded: LoadedFilm | null = null
let player: LivePlayer | null = null
// A drag along the timeline under way (scrubFilm), and whether the film played when it began
let scrubbing: { playing: boolean } | null = null
let stage: HTMLElement | null = null
// The second the next player starts at: the address's ?t=, once
let startSecond = 0
// Bumped by every new film, and by every new player or stage, so work begun for an older one drops its result
let loads = 0
let players = 0

const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error)

// The address bar names a film of the library while it is open, so the address can be shared
function nameInAddress (name: string | null) {
  const url = new URL(window.location.href)
  if (name) url.searchParams.set(FILM_PARAM, name)
  else url.searchParams.delete(FILM_PARAM)
  url.searchParams.delete(TIME_PARAM)
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, '', url)
}

// Writes down where a long film is, for the next time it opens: forgotten once it has played to its end
let positionAt = -Infinity
function keepPosition (now: boolean) {
  const { entry, facts, time, ended, setPosition } = useFilmStore.getState()
  if (!entry || !facts || facts.duration < RESUME_LONGER || !player) return
  const at = performance.now()
  if (!now && at - positionAt < POSITION_MS) return
  positionAt = at
  setPosition(entry.name, ended || time < RESUME_EDGE || time > facts.duration - RESUME_EDGE ? null : Math.floor(time))
}

// The player goes; `keep` writes down where its film was first
function stopPlayer (keep = true) {
  if (keep) keepPosition(true)
  settleLook()
  players++
  stopTilt?.()
  stopTilt = null
  player?.dispose()
  player = null
  scrubbing = null
  stage?.replaceChildren()
}

// The viewer's tilt of a phone, handed to the player as it comes: the film's sky slides by its Tilt Parallax
// and its globes turn by their parallax. View only, as the turn is; reduced motion keeps the picture still
let stopTilt: (() => void) | null = null
function followTilt () {
  stopTilt?.()
  stopTilt = null
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  stopTilt = watchDeviceTilt(tilt => player?.setTilt(tilt.x, tilt.y))
}

// The least size a subtitle's letters stand at on the screen, in CSS pixels. The film's own share of its frame
// is right for the frame at its size, and a film shown small (a wide one on a phone held upright, 9 px there)
// would make them unreadable; a render, a preview and Save MP4 keep the film's own size
const SUBTITLE_LEAST_PX = 14
// That size in the player's canvas pixels, as the stage shows the canvas (object-contain)
function subtitleFloor (canvas: HTMLCanvasElement, host: HTMLElement) {
  const shown = Math.min(host.clientWidth / canvas.width, host.clientHeight / canvas.height)
  return shown > 0 ? SUBTITLE_LEAST_PX / shown : 0
}

// The stage took another size: the subtitles' least size follows it at once, and a film with fitScreen is
// made anew for it
function stageResized () {
  if (player && stage) player.setSubtitleFloor(subtitleFloor(player.canvas, stage))
  refit()
}

// The frame a film with fitScreen was last made for, in film pixels, and the video pixels it was drawn at:
// the stage that turns or resizes into another of either makes the player anew (refit)
let fitted = { width: 0, height: 0, pixel: 0 }
let refitTimer = 0
const REFIT_WAIT_MS = 250
let watchStage: ResizeObserver | null = null

// A film with fitScreen whose stage took another shape or size is made anew for it, at the second it had
// reached and playing as it was; the stage settles first, since a phone turning resizes it several times
function refit () {
  window.clearTimeout(refitTimer)
  if (!loaded || !stage || loaded.source.fitScreen !== true || !player) return
  refitTimer = window.setTimeout(async () => {
    const host = stage
    const film = loaded
    if (!host || !film || !player) return
    const { fitFrame, livePixel } = await engine()
    const ratio = window.devicePixelRatio || 1
    const shaped = fitFrame(film, host.clientWidth, host.clientHeight)
    const pixel = livePixel(shaped, host.clientWidth * ratio, host.clientHeight * ratio)
    if (shaped.width === fitted.width && shaped.height === fitted.height && Math.abs(pixel - fitted.pixel) < fitted.pixel * 0.15) return
    const { time, playing } = useFilmStore.getState()
    startSecond = time
    void startPlayer(playing)
  }, REFIT_WAIT_MS)
}

// Makes the player for the loaded film on the stage, paused on its first frame unless it may start (and
// `play` lets it)
async function startPlayer (play = true) {
  stopPlayer(false)
  const host = stage
  if (!loaded || !host) return
  const mine = players
  const { createLivePlayer, livePixel, fitFrame } = await engine()
  if (mine !== players) return
  // A film with fitScreen takes the stage's shape, and is drawn for the stage alone: a stage that grows (full
  // screen) makes it anew
  const film = fitFrame(loaded, host.clientWidth, host.clientHeight)
  const fits = loaded.kind === 'film' && loaded.source.fitScreen === true
  // A long film starts where it was left, unless the address names a second
  const { entry, positions } = useFilmStore.getState()
  const kept = entry && film.duration >= RESUME_LONGER && startSecond === 0 ? positions[entry.name] ?? 0 : 0
  if (kept > 0) startSecond = kept
  useFilmStore.setState({ waiting: true, playing: false, ended: false, time: 0, seekTo: null, seekDone: 0, sound: 'none', looks: false, zooms: false, holds: false })
  const ratio = window.devicePixelRatio || 1
  // Drawn for the larger of the stage and the screen, so the film stays sharp when it goes full screen; never
  // above the film's own size (livePixel)
  const width = (fits ? host.clientWidth : Math.max(host.clientWidth, window.screen.width)) * ratio
  const height = (fits ? host.clientHeight : Math.max(host.clientHeight, window.screen.height)) * ratio
  fitted = { width: film.width, height: film.height, pixel: livePixel(film, width, height) }
  const { muted, volume, rate, loop } = useFilmStore.getState()
  try {
    const made = await createLivePlayer(
      film,
      livePixel(film, width, height),
      state => {
        if (mine !== players) return
        useFilmStore.setState(state)
        keepPosition(state.ended)
      },
      problem => { if (mine === players) useFilmStore.setState({ problem, playing: false }) },
      { audio: film.audio, muted, volume, rate, loop }
    )
    if (mine !== players) {
      made.dispose()
      return
    }
    player = made
    made.setOverrides(overrides)
    made.setSubtitleFloor(subtitleFloor(made.canvas, host))
    followTilt()
    made.canvas.className = 'h-full w-full object-contain'
    made.canvas.setAttribute('role', 'img')
    made.canvas.setAttribute('aria-label', `The film ${useFilmStore.getState().entry?.name ?? ''}`)
    host.replaceChildren(made.canvas)
    useFilmStore.setState({ waiting: false, resumedAt: kept > 0 ? kept : null })
    if (startSecond > 0) made.seek(startSecond)
    startSecond = 0
    // Motion waits for Play when reduced motion is asked for
    if (play && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) made.play()
  } catch (error) {
    if (mine === players) useFilmStore.setState({ status: 'failed', problem: messageOf(error), waiting: false })
  }
}

// Reads the film, checks it and plays it. The film stays in the mode until another one is opened
export async function openFilm (entry: FilmEntry) {
  const mine = ++loads
  stopPlayer()
  loaded = null
  // The settings taken over belong to the film they were changed in
  overrides = {}
  useFilmStore.setState({ open: true, opening: null, entry, status: 'loading', facts: null, problem: '', needs: [], playing: false, ended: false, time: 0, seekTo: null, seekDone: 0, saveProblem: '', resumedAt: null, changed: [] })
  nameInAddress(entry.origin === 'library' ? addressName(entry.name) : null)
  try {
    const { loadFilm, MissingFiles } = await engine()
    try {
      // A library film's sound is named in its meta.json; another's came beside it
      const audio = entry.origin === 'library' ? await libraryAudio(entry.name) : entry.audio ?? null
      if (mine !== loads) return
      const film = await loadFilm(entry.name, entry.text, given, audio)
      if (mine !== loads) return
      loaded = film
      // A film made to loop starts with the loop on, and so does a reel that is one looping film shown whole
      useFilmStore.getState().holdLoop(film.loops)
      useFilmStore.setState({
        status: 'ready',
        facts: {
          kind: film.kind,
          duration: film.duration,
          fps: film.fps,
          width: film.width,
          height: film.height,
          notes: film.notes,
          audio: film.audio !== null,
          chapters: film.chapters
        }
      })
      useFilmStore.getState().remember(entry)
      void startPlayer()
    } catch (error) {
      if (mine !== loads) return
      useFilmStore.setState({ status: 'failed', problem: messageOf(error), needs: error instanceof MissingFiles ? error.names : [] })
    }
  } catch {
    if (mine === loads) useFilmStore.setState({ status: 'failed', problem: 'The film player could not be loaded' })
  }
}

// The film as the timeline reads it (film_timeline.tsx): its kind and the JSON it was read as, which for a
// script is the JSON it comes to, with the plan it was read as; null with no film
export const filmSource = () => loaded ? { kind: loaded.kind, source: loaded.source, plan: loaded.plan } : null

// A change made in the timeline: the film is read again from its changed JSON, as any film is, and plays on
// from the second it was at, in the player it has where that player can take the new tracks. It keeps its place in the mode under its name with "-edited", as JSON, so saving
// and copying it give the changed film. A change the planner refuses leaves the film as it was and returns
// the planner's words; null when the change was taken
export async function editFilm (source: Patch): Promise<string | null> {
  const { entry, time, playing } = useFilmStore.getState()
  const before = loaded
  if (!entry || !before || before.kind !== 'film') return 'Only a film of the scene is changed here'
  const name = /-edited\.json$/i.test(entry.name) ? entry.name : editedName(entry.name, 'json')
  const text = JSON.stringify(source, null, 2) + '\n'
  const mine = ++loads
  try {
    const { loadFilm, fitFrame } = await engine()
    const film = await loadFilm(name, text, given, before.audio)
    if (mine !== loads) return null
    loaded = film
    nameInAddress(null)
    useFilmStore.setState({
      entry: { ...entry, name, text, origin: entry.origin === 'library' ? 'file' : entry.origin },
      problem: '',
      facts: { kind: film.kind, duration: film.duration, fps: film.fps, width: film.width, height: film.height, notes: film.notes, audio: film.audio !== null, chapters: film.chapters }
    })
    // The player takes the new tracks where it can, keeping its scene and the copies they leave alone; where it
    // cannot (the film's first second, its words, its frame) a new player is made, which starts at the second
    // the old one stood at
    const host = stage
    if (player && host && player.retrack(fitFrame(film, host.clientWidth, host.clientHeight))) return null
    startSecond = Math.min(time, film.duration)
    void startPlayer(playing)
    return null
  } catch (error) {
    return messageOf(error)
  }
}

// A film of the library by its folder's name or its path in films/; it is kept under its path
// While its text is fetched the mode is open and says the film comes (opening); a film opened meanwhile wins
export async function openLibraryFilm (name: string) {
  const path = resolveLibraryFilm(name)
  const mine = ++loads
  if (path) useFilmStore.setState({ open: true, opening: path })
  const text = path ? await libraryText(path) : null
  if (mine !== loads) return
  if (path === null || text === null) {
    useFilmStore.setState({ open: true, opening: null, status: 'failed', problem: `The library has no film called ${name}` })
    return
  }
  await openFilm({ name: path, text, origin: 'library' })
}

// Files from the picker or a drop: films, the films a reel names, the pictures a film draws and a sound to
// play under it. The film to play is a reel when one came, else the first film; with no film among them they
// complete the one waiting, and a sound alone goes under the film in the mode
export async function openFiles (files: File[]) {
  // A film among them is read before it opens: the mode says it comes meanwhile
  const first = files.find(file => FILM_FILE.test(file.name))
  // and an open under way gives way to it; files with no film leave it be
  const mine = first ? ++loads : loads
  if (first) useFilmStore.setState({ open: true, opening: first.name })
  const films: FilmEntry[] = []
  const ignored: string[] = []
  let audio: string | undefined
  for (const file of files) {
    if (FILM_FILE.test(file.name)) {
      const text = await file.text()
      given.set(baseName(file.name), { text })
      films.push({ name: file.name, text, origin: 'file' })
    } else if (PICTURE_FILE.test(file.name) || file.type.startsWith('image/')) {
      given.set(baseName(file.name), { url: URL.createObjectURL(file) })
    } else if (!audio && (SOUND_FILE.test(file.name) || file.type.startsWith('audio/'))) {
      audio = URL.createObjectURL(file)
    } else {
      ignored.push(file.name)
    }
  }
  if (first) {
    if (mine !== loads) return
    useFilmStore.setState({ opening: null })
  }
  if (films.length > 0) {
    const reel = films.find(film => /"clips"\s*:/.test(film.text))
    await openFilm({ ...(reel ?? films[0]), audio })
    return
  }
  const state = useFilmStore.getState()
  if (state.entry && audio) {
    await openFilm({ ...state.entry, origin: state.entry.origin === 'library' ? 'file' : state.entry.origin, audio })
  } else if (state.entry && state.needs.length > 0) {
    await openFilm(state.entry)
  } else if (ignored.length > 0) {
    useFilmStore.setState({ open: true, status: state.status === 'ready' ? 'ready' : 'failed', problem: `${ignored.join(', ')}: not a film. A film is a .json or .js file` })
  }
}

// Text pasted onto the page: a film's JSON or its script
export function openPasted (text: string) {
  const json = text.trim().startsWith('{')
  void openFilm({ name: json ? 'pasted.json' : 'pasted.js', text, origin: 'paste' })
}

// The name the scene is opened under as a film
export const SCENE_FILM = 'scene.json'

// The scene on the page as a film, to play, edit or render. The film engine is a chunk of its own: while it
// comes the button and the stage say the film comes (opening)
export async function openFromScene () {
  const mine = ++loads
  useFilmStore.setState({ opening: SCENE_FILM })
  try {
    const { filmFromScene } = await engine()
    if (mine !== loads) return
    void openFilm({ name: SCENE_FILM, text: JSON.stringify(filmFromScene(), null, 2) + '\n', origin: 'scene' })
  } catch {
    if (mine === loads) useFilmStore.setState({ opening: null, status: 'failed', problem: 'The film player could not be loaded' })
  }
}

// The film named in the address, when the page opens with one
export function openFromAddress () {
  const params = new URL(window.location.href).searchParams
  const name = params.get(FILM_PARAM)
  if (!name) return
  const file = resolveLibraryFilm(name)
  if (!file) return
  startSecond = Math.max(0, Number(params.get(TIME_PARAM)) || 0)
  void openLibraryFilm(file)
}

// The stage the film plays on: given when the mode opens, taken back when it closes, by its own element
// (the stage is on the page only while the mode is open). Taken back, the film rests and the address forgets
// it; the film stays loaded for next time. Only the element says so: an effect's cleanup would run twice in
// development (React's StrictMode) and leave a stage that is still there without a film
export function attachStage (host: HTMLElement | null) {
  stopPlayer()
  watchStage?.disconnect()
  watchStage = null
  window.clearTimeout(refitTimer)
  if (!host) {
    stage = null
    nameInAddress(null)
    return
  }
  stage = host
  watchStage = new ResizeObserver(stageResized)
  watchStage.observe(host)
  if (loaded) void startPlayer()
}

// Mutes or unmutes the film's sound, and remembers it; a sound the browser held muted is turned on
export function toggleMuted () {
  const { muted, sound, setMuted } = useFilmStore.getState()
  const next = sound === 'blocked' ? false : !muted
  setMuted(next)
  player?.setMuted(next)
}

// The sound's loudness, 0 to 1, remembered; a loudness above nothing turns a muted sound on, as a player does
export function setFilmVolume (volume: number) {
  const level = Math.max(0, Math.min(1, volume))
  const { muted, sound, setVolume } = useFilmStore.getState()
  setVolume(level)
  player?.setVolume(level)
  if (level > 0 && (muted || sound === 'blocked')) toggleMuted()
}

// Film seconds a clock second, for this film and the next until the page reloads
export function setFilmRate (rate: number) {
  useFilmStore.getState().setRate(rate)
  player?.setRate(rate)
}

// Whether a film that ends starts again, remembered
export function toggleLoop () {
  const loop = !useFilmStore.getState().loop
  useFilmStore.getState().setLoop(loop)
  player?.setLoop(loop)
}

export function togglePlaying () {
  // A click or a tap is the only time Safari may ask for the phone's tilt
  askDeviceTilt()
  if (!player) return
  if (useFilmStore.getState().playing) {
    player.pause()
    return
  }
  player.play()
  // A turn the viewer kept while the film was paused eases back as it plays on
  releaseLook()
}

// The film's settings in the Settings panel. While the mode is open the page's own settings are put aside
// (and not written down), the panel shows the film's values as its tracks move them, and a setting the
// viewer moves there is taken over: it wins over the film and its tracks at every step, a seek included,
// until the viewer gives it back. Leaving the mode puts the page's settings back as they were
let pageSettings: Record<string, unknown> | null = null
let overrides: Record<string, unknown> = {}
// The panel is being shown the film's values: those writes are not the viewer's
let mirroring = false
let mirrorTimer = 0
let offSettings: (() => void) | null = null

const settingsState = () => useParticleStore.getState() as unknown as Record<string, unknown>

function writeSettings (values: Record<string, unknown>) {
  if (Object.keys(values).length === 0) return
  mirroring = true
  try {
    useParticleStore.setState(values)
  } finally {
    mirroring = false
  }
}

function showOverrides () {
  player?.setOverrides(overrides)
  useFilmStore.setState({ changed: Object.keys(overrides) })
}

// The mode opens: the page's settings are kept aside, and a change the viewer makes in the panel while it
// stands for the film is taken over
export function startFilmSettings () {
  const state = settingsState()
  pageSettings = Object.fromEntries(TWEAK_KEYS.map(key => [key, state[key]]))
  holdSettingsPersistence(true)
  offSettings = useParticleStore.subscribe((next, before) => {
    if (mirroring || !useFilmStore.getState().tweaking) return
    const now = next as unknown as Record<string, unknown>
    const was = before as unknown as Record<string, unknown>
    // A new object, never the one the player was handed: it tells a change by comparing the two
    // (setOverrides in film_live.ts), and one written into in place would look the same to it
    const taken = { ...overrides }
    let moved = false
    for (const key of TWEAK_KEYS) {
      if (now[key] === was[key]) continue
      taken[key] = now[key]
      moved = true
    }
    if (!moved) return
    overrides = taken
    showOverrides()
  })
}

// The mode closes: the page's own settings come back as they were and are written down again
export function stopFilmSettings () {
  offSettings?.()
  offSettings = null
  mirrorFilmSettings(false)
  overrides = {}
  useFilmStore.setState({ changed: [] })
  if (pageSettings) writeSettings(pageSettings)
  pageSettings = null
  holdSettingsPersistence(false)
}

// Shows the panel the film's own values of the settings not taken over, where they differ from what it shows
function mirror () {
  const values = player?.filmValues(TWEAK_KEYS)
  if (!values) return
  const state = settingsState()
  const differ: Record<string, unknown> = {}
  for (const key of TWEAK_KEYS) {
    if (key in overrides || values[key] === undefined || values[key] === state[key]) continue
    differ[key] = values[key]
  }
  writeSettings(differ)
}

// While the Settings panel stands for the film it follows the film's values a few times a second
export function mirrorFilmSettings (on: boolean) {
  window.clearInterval(mirrorTimer)
  if (!on) return
  mirror()
  mirrorTimer = window.setInterval(mirror, MIRROR_MS)
}

// Every setting taken over goes back to the film
export function resetFilmSettings () {
  overrides = {}
  showOverrides()
  mirror()
}

// The film with the viewer's settings written into it, for a video or a file of what is on the screen: each
// becomes the film's own starting value and its track, if it had one, goes. Null with nothing changed, or
// for a fractal film, which has no simulation
function bakedSource (film: LoadedFilm): Patch | null {
  if (Object.keys(overrides).length === 0 || film.kind === 'fractal') return null
  const copy = JSON.parse(JSON.stringify(film.source)) as Patch
  const bake = (part: Patch) => {
    part.settings = { ...(part.settings as Patch | undefined ?? {}), ...overrides }
    const tracks = part.tracks as Patch | undefined
    if (tracks) for (const key of Object.keys(overrides)) delete tracks[key]
  }
  if (film.kind === 'film') bake(copy)
  else for (const clip of (copy.clips as Patch[] | undefined) ?? []) if (typeof clip.film === 'object' && clip.film !== null) bake(clip.film as Patch)
  return copy
}

// The name a changed film is saved under, beside the film it was changed from
const editedName = (name: string, extension: string) => `${baseName(name).replace(/\.(json|m?js)$/i, '')}-edited.${extension}`

// The viewer's own turn of a film's camera, in degrees over the film's Orbit and Elevation: view only, as
// film_render.ts says, and never in a saved video
const look = { yaw: 0, pitch: 0, zoom: 1 }
let lookTimer = 0
let lookFrame = 0

function showLook () {
  player?.setLook(look.yaw, look.pitch, look.zoom)
  const turned = look.yaw !== 0 || look.pitch !== 0 || look.zoom !== 1
  if (useFilmStore.getState().turned !== turned) useFilmStore.setState({ turned })
}

// The camera is the film's own again at once, with nothing waiting to ease it back
function settleLook () {
  window.clearTimeout(lookTimer)
  cancelAnimationFrame(lookFrame)
  look.yaw = 0
  look.pitch = 0
  look.zoom = 1
  showLook()
}

/** -1 while the film's camera under the viewer's turn stands upside down, else 1 (uprightAt): what a turn aside goes by */
export const filmUpright = () => uprightAt((Number(overrides.cameraPitch ?? player?.filmValues(['cameraPitch'])?.cameraPitch) || 0) + look.pitch)

// Turns the camera by these degrees: right and up are positive. Whatever was easing it back stops
export function turnFilm (yaw: number, pitch: number) {
  window.clearTimeout(lookTimer)
  cancelAnimationFrame(lookFrame)
  look.yaw += yaw
  look.pitch += pitch
  showLook()
}

// Zooms the film's camera (and a globe on the frame) by this factor: in to ZOOM_MOST times the film's own, out
// no wider than the frame at Zoom 1, or than the film's own frame where the film is wider itself. The
// composite reads the scene beyond the frame's edge mirrored (`scene` in composite_shader.ts), so a wider frame
// shows the picture folded at its sides. The floor is the film's Zoom as it stands now, so the wheel never
// turns where nothing moves; film_render.ts holds the camera at it as the film's Zoom moves on
export function zoomFilm (factor: number) {
  const was = look.zoom
  window.clearTimeout(lookTimer)
  cancelAnimationFrame(lookFrame)
  const own = Number(overrides.cameraZoom ?? player?.filmValues(['cameraZoom'])?.cameraZoom) || 1
  look.zoom = Math.max(Math.min(1, 1 / own), Math.min(ZOOM_MOST, look.zoom * factor))
  showLook()
  return look.zoom !== was
}

// The viewer has let go: after a moment the camera's turn eases back to the film's, the short way round;
// with reduced motion asked for, or `now`, it is back at once. The zoom stays, since a viewer zooms in to look
// at something, and so does a globe's turn, as a globe in the hand does, until `now` (R, or the transport's
// button) puts them back. A paused film keeps the turn while the viewer looks at its frame, and lets it go
// when it plays on (togglePlaying)
export function releaseLook (now = false) {
  window.clearTimeout(lookTimer)
  cancelAnimationFrame(lookFrame)
  if (look.yaw === 0 && look.pitch === 0 && look.zoom === 1) return
  if (now) {
    settleLook()
    return
  }
  if (!useFilmStore.getState().playing) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    settleLook()
    return
  }
  if (useFilmStore.getState().holds || (look.yaw === 0 && look.pitch === 0)) return
  // A whole turn is the same camera: the way back is never longer than half of one
  look.yaw -= 360 * Math.round(look.yaw / 360)
  look.pitch -= 360 * Math.round(look.pitch / 360)
  lookTimer = window.setTimeout(() => {
    let last = performance.now()
    const ease = (at: number) => {
      const keep = Math.exp(-LOOK_BACK_RATE * Math.max(0, at - last) / 1000)
      last = at
      look.yaw *= keep
      look.pitch *= keep
      if (Math.abs(look.yaw) < LOOK_SETTLED && Math.abs(look.pitch) < LOOK_SETTLED) {
        look.yaw = 0
        look.pitch = 0
        showLook()
        return
      }
      showLook()
      lookFrame = requestAnimationFrame(ease)
    }
    lookFrame = requestAnimationFrame(ease)
  }, LOOK_BACK_AFTER_MS)
}

// Goes to the film's second `second`; it plays on from there if it was playing
export function seekFilm (second: number) {
  player?.seek(Math.max(0, second))
}

// A drag along the timeline: the film follows the pointer, held still while it does, as a video player's
// does, and plays on from where it is let go if it was playing. Each seek takes the place of the one before
// it that is still on its way (createLivePlayer), so a fast drag asks for no more work than the frames shown
export function scrubFilm (second: number) {
  if (!player) return
  if (!scrubbing) {
    scrubbing = { playing: useFilmStore.getState().playing }
    if (scrubbing.playing) player.pause()
  }
  seekFilm(second)
}

// The drag ends at `second`, or where it last went when it was cancelled (null)
export function endScrub (second: number | null) {
  const held = scrubbing
  scrubbing = null
  if (!player || !held) return
  if (second !== null) seekFilm(second)
  if (!held.playing) return
  player.play()
  releaseLook()
}

// Moves by `seconds` from the second shown or sought: the seek buttons and keys
export function seekFilmBy (seconds: number) {
  if (!player) return
  seekFilm(useFilmStore.getState().time + seconds)
}

// Moves by whole frames: a frame back or on, while the film is paused
export function stepFilm (frames: number) {
  player?.step(frames)
}

export const FILM_SEEK_STEP = SEEK_STEP
export const FILM_SEEK_LONG_STEP = SEEK_LONG_STEP

// The film of the library before or after the one in the mode, in the library's order: a part counts as
// the film it belongs to. Null for a film from outside the library, and at either end
export function libraryNeighbour (step: 1 | -1) {
  const entry = useFilmStore.getState().entry
  if (entry?.origin !== 'library') return null
  const key = entry.name.toLowerCase()
  const index = LIBRARY.findIndex(film => film.path === key || film === libraryFilmOf(key))
  return index < 0 ? null : LIBRARY[index + step] ?? null
}

export async function openNeighbour (step: 1 | -1) {
  const film = libraryNeighbour(step)
  if (film) await openLibraryFilm(film.path)
}

// The address that opens the film in the mode at the second on screen, for a film of the library; null for
// another, which has no address
export function filmLink () {
  const { entry, time } = useFilmStore.getState()
  if (entry?.origin !== 'library') return null
  const url = new URL(window.location.href)
  url.search = ''
  url.hash = ''
  url.searchParams.set(FILM_PARAM, addressName(entry.name))
  const second = Math.floor(time)
  if (second > 0) url.searchParams.set(TIME_PARAM, String(second))
  return url.href
}

export async function copyFilmLink () {
  const link = filmLink()
  if (!link) return false
  try {
    await navigator.clipboard.writeText(link)
    return true
  } catch {
    return false
  }
}

// The film's text as it is on the screen: with the viewer's settings written in, as JSON, or as it came
function filmText () {
  const entry = useFilmStore.getState().entry
  if (!entry) return null
  const baked = loaded ? bakedSource(loaded) : null
  if (baked) return { name: editedName(entry.name, 'json'), text: JSON.stringify(baked, null, 2) + '\n', json: true }
  return { name: baseName(entry.name), text: entry.text, json: /\.json$/i.test(entry.name) }
}

export function saveFilmFile () {
  const file = filmText()
  if (!file) return
  const type = file.json ? 'application/json' : 'text/javascript'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([file.text], { type }))
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

export async function copyFilmText () {
  const file = filmText()
  if (!file) return false
  try {
    await navigator.clipboard.writeText(file.text)
    return true
  } catch {
    return false
  }
}

// Draws the film into an mp4 on this device and saves it; the stage holds still meanwhile
export async function saveVideo () {
  const { entry, quality } = useFilmStore.getState()
  const film = loaded
  if (!entry || !film) return
  let startedAt = performance.now()
  useFilmStore.setState({ saving: { phase: 'preparing', frame: 0, frames: film.frames, startedAt, pastWords: '' }, saveProblem: '' })
  player?.hold(true)
  const [{ renderLoaded }, { filmProgress }] = await Promise.all([engine(), import('./film_render')])
  // The time left is guessed from the frames' own pace: their clock starts with the first of them
  let drawing = false
  const timer = window.setInterval(() => {
    const progress = filmProgress()
    const phase = progress.phase === 'rendering' || progress.phase === 'finishing' ? progress.phase : 'preparing'
    if (phase !== 'preparing' && !drawing) {
      drawing = true
      startedAt = performance.now()
    }
    const frames = progress.frames > 0 ? progress.frames : film.frames
    useFilmStore.setState({ saving: { phase, frame: progress.frame, frames, startedAt, pastWords: phase === 'preparing' ? progress.pastWords : '' } })
  }, PROGRESS_MS)
  try {
    // What is on the screen is what is saved: the viewer's settings go into the video
    const baked = bakedSource(film)
    const name = baked ? editedName(entry.name, 'mp4') : `${baseName(entry.name).replace(/\.(json|m?js)$/i, '')}.mp4`
    await renderLoaded(baked ? { ...film, source: baked } : film, quality, name)
  } catch (error) {
    const message = messageOf(error)
    if (!/cancelled/i.test(message)) useFilmStore.setState({ saveProblem: message.split('\n')[0] })
  } finally {
    window.clearInterval(timer)
    useFilmStore.setState({ saving: null })
    player?.hold(false)
  }
}

export async function cancelVideo () {
  const { cancelFilm } = await import('./film_render')
  cancelFilm()
}
