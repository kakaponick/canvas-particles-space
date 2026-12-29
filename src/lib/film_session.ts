// What is done with films (films_card.tsx, film_player.tsx): opens a film from a file, a drop, a paste, the library or the
// scene, plays it on the stage, and saves it as a file or an mp4. The engine (film_live.ts) and the
// renderer behind it load when the first film is opened, so a visitor who never opens one downloads neither.
import { SAVING_HOLDS, sayOverFilm, sourceOf, useFilmStore, type FilmEntry, type Remembered, type SaveEnd } from '../store/film_store'
import { useParticleStore } from '../store/particle_store'
import { rowsTaken } from '../store/setting_changes'
import { sayOverScene } from '../store/scene_pointer_store'
import { holdSettingsPersistence } from '../store/settings_persistence'
import { useTimelineStore } from '../store/timeline_store'
import { bringsBack, takesBack } from '../store/undo_words'
import { NARROW } from '../hooks/use_narrow'
import { uprightAt } from './camera_hand'
import { namesTold, settingName } from './setting_names'
import { FILM_SETTING_KEYS } from './simulation_presets'
import { readStill } from './scene_still'
import { FILM_NAME_LONGEST, cleanFilmName, editedName, filmNameOf, filmNameProblem, nameAsItComes } from './film_recent'
import { freeName, hasName } from './preset_names'
import { LIBRARY, addressName, baseName, libraryFilmOf, libraryText, resolveLibraryFilm } from './film_library'
import type { GivenFile, LivePlayer, LiveState, LoadedFilm } from './film_live'
import { askDeviceTilt, watchDeviceTilt } from './device_tilt'
import { FILM_PARAM } from './film_page'
import { changeRead, filmEdits, namesOver, placeAmong, stepRead, type Ended, type FilmStep, type Made, type Make, type Standing, type TimelinePick, type Turn, type Written } from './film_steps'
import { filmWait, filmWaitWords } from './film_wait'
import { bakedSource, filmJson, keptText } from './film_written'
import { sceneHooks } from './scene_hooks'

const engine = () => import('./film_live')
const PROGRESS_MS = 250
// The address that opens a film of the library straight away, at a second when it names one:
// ?film=kerr_around&t=12. A film's folder names it, a part its path in films/ (fourth_dimension_pop/clips/01_down)
const TIME_PARAM = 't'
// How often the deck is shown the film's own values as its tracks move them, in ms, while it shows any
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
// A film changed here is written down in Recent this long after its last change, and then in an idle moment, so a
// key dragged or an arrow held writes once; leaving the film or the page writes at once
const KEEP_FILM_MS = 600
const KEEP_FILM_IDLE_MS = 1500
// Its picture in Recent is taken this long after a film begins to play, past the black many open on, and after a change
// once the frame changed has been drawn
const PICTURE_FIRST_MS = 1500
const PICTURE_CHANGED_MS = 400
// What was not taken of the files given, and what Recent lost, is said for this long, in ms: a name or two and what to do
const LEFT_OUT_MS = 6000
// The hand has paused: moves of one setting in the deck, of a key, or colours looked for, closer than this are one
// step of the film's history, as a drag is
const RUN_MS = 800

const FILM_FILE = /\.(json|m?js)$/i
// A sound given beside a film, played under it: what the browser's <audio> plays
const SOUND_FILE = /\.(m4a|mp3|wav|ogg|opus|aac|flac|webm)$/i
const PICTURE_FILE = /\.(png|jpe?g|webp|gif|avif|f32)$/i

// Files opened beside a film, by name, for the files it names; they last as long as the page
const given = new Map<string, GivenFile>()
let loaded: LoadedFilm | null = null
let player: LivePlayer | null = null
sceneHooks.filmSystem = () => player?.system() ?? null
// A drag along the timeline under way (scrubFilm), and whether the film played when it began
let scrubbing: { playing: boolean } | null = null
let stage: HTMLElement | null = null
// The second the next player starts at: the address's ?t=, once
let startSecond = 0
// Bumped by every film asked for, so of two still on their way the last one opens, while the film in hand stays what it
// is until one has come; by every film that takes its place; and by every new player or stage. Work begun for an older
// one drops its result
let asks = 0
let loads = 0
let players = 0
// The player the store hears: a new one made behind the picture of the one it takes the place of is heard once it
// stands there (startPlayer)
let heard: object | null = null
// Ends the wait of a player still made behind another's picture, which a newer one made needless
let endWait: (() => void) | null = null

function dropPlayers () {
  players++
  endWait?.()
  endWait = null
}

const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error)

/** A film of the library by its meta.json's title, by its path in films/ */
export const libraryTitle = (path: string) => libraryFilmOf(path)?.title ?? filmNameOf(path)

/** What a film is called: a library film by its title, another by its own name, its file's with no kind; `kept` is the name its changed copy stands under, which goes before both */
export const titleOf = (entry: FilmEntry, kept: string | null = null) =>
  kept === null && entry.origin === 'library' ? libraryTitle(entry.name) : filmNameOf(kept ?? entry.name)

/** What the film in hand is called, everywhere it is named; '' with none */
export const titleInHand = ({ entry, kept }: { entry: FilmEntry | null, kept: string | null }) => entry ? titleOf(entry, kept) : ''

const nameCanvas = () => player?.canvas.setAttribute('aria-label', `The film ${titleInHand(useFilmStore.getState())}`)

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

// The player goes; `keep` writes down where its film was first, and the frame it was left on, which at a film's end is
// often black
function stopPlayer (keep = true) {
  window.clearTimeout(pictureTimer)
  if (keep) {
    keepPosition(true)
    if (!useFilmStore.getState().ended) takePicture()
  }
  dropCarried()
  settleLook()
  dropPlayers()
  heard = null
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
// `play` lets it). `behind` makes it behind the picture of the one that stands there, for a film that was changed:
// that one stays, playing or paused as it was, until the new one has drawn its second, and then gives its place
async function startPlayer (play = true, behind = false) {
  const old = behind ? player : null
  if (old) dropPlayers()
  else stopPlayer(false)
  const host = stage
  if (!loaded || !host) return
  const mine = players
  const own = {}
  if (!old) heard = own
  const { createLivePlayer, livePixel, fitFrame } = await engine()
  if (mine !== players) return
  // A film with fitScreen takes the stage's shape, and is drawn for the stage alone: a stage that grows (full
  // screen) makes it anew
  const film = fitFrame(loaded, host.clientWidth, host.clientHeight)
  const fits = loaded.kind === 'film' && loaded.source.fitScreen === true
  // A long film starts where it was left, unless the address names a second
  const { entry, positions } = useFilmStore.getState()
  const kept = !old && entry && film.duration >= RESUME_LONGER && startSecond === 0 ? positions[entry.name] ?? 0 : 0
  if (kept > 0) startSecond = kept
  if (!old) useFilmStore.setState({ waiting: true, playing: false, ended: false, time: 0, seekTo: null, seekDone: 0, sound: 'none', looks: false, zooms: false, holds: false })
  const ratio = window.devicePixelRatio || 1
  // Drawn for the larger of the stage and the screen, so the film stays sharp when it goes full screen; never
  // above the film's own size (livePixel)
  const width = (fits ? host.clientWidth : Math.max(host.clientWidth, window.screen.width)) * ratio
  const height = (fits ? host.clientHeight : Math.max(host.clientHeight, window.screen.height)) * ratio
  fitted = { width: film.width, height: film.height, pixel: livePixel(film, width, height) }
  const { muted, volume, rate, loop } = useFilmStore.getState()
  // What the player last told, while it is not the one the store hears
  const told: { last: LiveState | null } = { last: null }
  try {
    const made = await createLivePlayer(
      film,
      livePixel(film, width, height),
      state => {
        if (heard === own) {
          useFilmStore.setState(state)
          keepPosition(state.ended)
          return
        }
        told.last = state
        if (mine === players && state.seekTo === null) endWait?.()
      },
      problem => {
        if (heard !== own && mine !== players) return
        useFilmStore.setState({ problem, playing: false })
        endWait?.()
      },
      // Waited for until another is asked for, and then for as long as it stands: a loop's second scene is made for it still
      { audio: film.audio, muted, volume, rate, loop, opened: overrides, awaited: () => mine === players || heard === own, unsettled: !useParticleStore.getState().settleField }
    )
    if (mine !== players) {
      made.dispose()
      return
    }
    if (old) {
      made.setOverrides(overrides)
      made.setLook(look.yaw, look.pitch, look.zoom)
      // It goes to the second on the stage, and after it where that moved meanwhile; a film that plays on is met
      // where it has come to
      const frameOf = (second: number) => Math.min(film.frames - 1, Math.round(second * film.fps))
      for (let at = 0; at !== frameOf(useFilmStore.getState().time);) {
        const { time } = useFilmStore.getState()
        const came = new Promise<void>((resolve) => { endWait = resolve })
        made.seek(time)
        await came
        if (mine !== players) {
          made.dispose()
          return
        }
        endWait = null
        at = frameOf(time)
        if (useFilmStore.getState().playing) break
      }
      const state = useFilmStore.getState()
      old.dispose()
      play = state.playing
      heard = own
      dropCarried()
      made.setLook(look.yaw, look.pitch, look.zoom)
      made.setMuted(state.muted)
      made.setVolume(state.volume)
      made.setRate(state.rate)
      made.setLoop(state.loop)
      if (told.last) useFilmStore.setState(told.last)
    }
    player = made
    made.setOverrides(overrides)
    made.setSubtitleFloor(subtitleFloor(made.canvas, host))
    followTilt()
    made.canvas.className = 'h-full w-full object-contain'
    made.canvas.setAttribute('role', 'img')
    nameCanvas()
    host.replaceChildren(made.canvas)
    useFilmStore.setState({ waiting: false, resumedAt: kept > 0 ? kept : null })
    failedOf = ''
    if (!old) pictureSoon(PICTURE_FIRST_MS)
    if (startSecond > 0) made.seek(startSecond)
    startSecond = 0
    // Motion waits for Play when reduced motion is asked for; a film that played on meanwhile had its Play
    if (play && (old || !window.matchMedia('(prefers-reduced-motion: reduce)').matches)) made.play()
    // One that waits tells what it is all the same: that its camera turns and zooms, which the hand asks first
    else made.pause()
  } catch (error) {
    if (mine !== players) return
    // The player that stands goes on, and the problem is said over its picture
    if (old) useFilmStore.setState({ problem: messageOf(error) })
    else {
      failed(messageOf(error), () => {
        useFilmStore.setState({ status: 'ready', problem: '' })
        void startPlayer(play)
      })
    }
  }
}

// Settle Field First moved while a film is open: the film is made anew as it says, behind the picture that stands, or from
// the start of its wait where none stands yet. A video being made holds the film, which takes the switch at its next opening
useParticleStore.subscribe((state, before) => {
  if (state.settleField === before.settleField) return
  const { saving, playing, waiting } = useFilmStore.getState()
  if (saving) return
  if (player) void startPlayer(playing, true)
  else if (waiting) void startPlayer()
})

// What failed for a reason of the page's, the network's or the graphics card's can be tried again; a film's own mistake
// comes out the same. Failed twice, the page itself may be the one of an older build
let retry: (() => void) | null = null
let failedOf = ''
function failed (problem: string, again: (() => void) | null = null, needs: string[] = []) {
  const { entry, tries } = useFilmStore.getState()
  const name = entry?.name ?? ''
  useFilmStore.setState({ status: 'failed', problem, needs, waiting: false, tries: again === null ? 0 : failedOf === name ? tries + 1 : 1 })
  retry = again
  failedOf = again === null ? '' : name
}

/** Tries again what failed on the stage, from where it failed */
export const retryFilm = () => retry?.()

// A chunk of the page that did not come, as each browser says it
const isOfThePage = (error: unknown) => /dynamically imported|module script|failed to fetch|load failed/i.test(messageOf(error))

// ---- The film as it is kept in Recent once it was changed here

// The film as it was opened, its JSON in one line; the name it is kept under once it is changed; and whether it came
// from Recent, changed there already
let openedAs = ''
let ownName: string | null = null
let cameChanged = false
// It was changed and not yet written down
let unkept = false
let keepTimer = 0
let toldRefused = ''

const recentNames = () => useFilmStore.getState().recent.map(film => film.name)

// A name no film of Recent has: "scene.json", then "scene 2.json"
const freshName = (base: string) => `${freeName(recentNames().map(filmNameOf), base, FILM_NAME_LONGEST)}.json`

// The name a changed film is kept, saved and edited under until its user gives it one: its own where it was made here,
// else a new one beside the film it was changed from, one to each opening, so no film is written over by another
function ownNameOf (entry: FilmEntry) {
  ownName ??= entry.origin === 'scene' || cameChanged ? entry.name : freshName(editedName(titleOf(entry)))
  return ownName
}

const NOT_KEPT: Record<Exclude<Remembered['refused'], ''>, string> = {
  length: 'the film is too long',
  storage: 'this browser\'s storage is full',
  changed: 'your changed films fill it'
}

// Says of a film handed to Recent what was lost by it: once for a film that cannot be kept
function tellRemembered ({ left, refused }: Remembered) {
  if (refused) {
    if (refused === toldRefused) return
    toldRefused = refused
    sayOverFilm(`This film is not kept in Recent: ${NOT_KEPT[refused]}`, 'Film file, under Save MP4, saves the film to your disk', LEFT_OUT_MS)
  } else if (left.length > 0) {
    sayOverFilm(`${namesTold(left.map(filmNameOf))} ${left.length === 1 ? 'has' : 'have'} left Recent`, 'Recent had no more room', LEFT_OUT_MS)
  }
}

// The picture a film has in Recent: the frame on show, copied before anything else is drawn there and read off the main
// thread
let pictureTimer = 0
function takePicture () {
  const own = player
  // Its changed copy's, or its own where nothing of it is changed
  const nameNow = () => [ownName, useFilmStore.getState().entry?.name].find(name => name && recentNames().includes(name)) ?? ''
  const name = nameNow()
  if (!own || name === '') return
  void readStill(own.canvas).then((still) => {
    // It may have been given another name meanwhile; and once its player is gone, the film in hand is another
    if (still) useFilmStore.getState().picture(player === own ? nameNow() : name, still)
  })
}
function pictureSoon (after: number) {
  window.clearTimeout(pictureTimer)
  pictureTimer = window.setTimeout(takePicture, after)
}

// A film takes another name wherever it stands: in Recent, in the mode, and as what its changed copy is kept under
function giveName ({ from, to }: { from: string, to: string }) {
  const { entry, kept, rename } = useFilmStore.getState()
  rename(from, to)
  if (ownName === from) ownName = to
  if (kept === from) useFilmStore.setState({ kept: to })
  // The film in hand is still the one it was opened as where only its settings were moved
  if (entry && entry.name === from && entry.origin !== 'library') useFilmStore.setState({ entry: { ...entry, name: to, from: sourceOf(entry) } })
  nameCanvas()
}

/**
 * Gives a film of Recent, or the one in hand, the name its user typed, which is its file's and its video's too: a step
 * like any made on the film in hand. Refused, with the reason, where another film has taken it meanwhile
 * (filmNameProblem, asked as it is typed)
 */
export function renameFilm (name: string, typed: string) {
  // After a change being read, which holds the name the film had
  void inTurn(() => {
    const problem = filmNameProblem(typed, recentNames().filter(other => other !== name).map(filmNameOf))
    if (problem) {
      sayOverFilm(`Not renamed: ${problem}`)
      return
    }
    const to = `${cleanFilmName(typed)}${/\.m?js$/i.exec(name)?.[0] ?? '.json'}`
    if (to === name) return
    const renamed = { from: name, to }
    useTimelineStore.getState().taken({ ...standing() ?? NO_FILM, label: `the rename of ${filmNameOf(name)}`, renamed })
    giveName(renamed)
    sayOverFilm(`Renamed to ${filmNameOf(to)}`, `${takesBack()}${onceSaved()}`)
  })
}

// A step back waits for a save to end (stepping)
const onceSaved = () => useFilmStore.getState().saving ? ' once the video is saved' : ''

// The film in hand as it stands, its JSON and the settings moved over it in the deck
const standing = (): Standing | null => loaded ? { source: loaded.source, overrides } : null
// With none in hand a film of Recent can be named, a step over nothing
const NO_FILM: Standing = { source: {}, overrides: {} }
// The film that comes of the change being read, while one is
let reading: Standing | null = null

// Writes the film in hand down in Recent as it is now, or as it is to be (`stands`), with the settings moved in
// the deck in it. One brought back to what it was when it was opened leaves nothing there
function keepFilm (stands = standing()) {
  window.clearTimeout(keepTimer)
  const { entry, remember, forget, recent } = useFilmStore.getState()
  if (!unkept || !loaded || !entry || !stands) return
  unkept = false
  const name = ownNameOf(entry)
  const text = keptText({ kind: loaded.kind, source: loaded.source, text: entry.text, opened: openedAs, own: cameChanged || entry.origin === 'scene' }, stands)
  if (text === null) {
    if (recent.some(film => film.name === name)) forget(name)
    useFilmStore.setState({ kept: null })
    nameCanvas()
    return
  }
  const told = remember({ ...entry, name, origin: 'file', text, from: sourceOf(entry) }, loaded.duration, true)
  tellRemembered(told)
  useFilmStore.setState({ kept: told.refused === '' && name !== entry.name ? name : null })
  nameCanvas()
  const mine = loads
  void showing.finally(() => { if (mine === loads) pictureSoon(PICTURE_CHANGED_MS) })
}

// The page may go with no other word: a reload, a closed tab, a phone's tab put away. The film is written down with all
// that was asked of it, what is not read yet too, since no read ends any more
function leavePage () {
  const film = loaded
  if (!film) return
  const asked = edits.asked(() => reading ?? { source: film.source, overrides })
  if (asked.source !== film.source) unkept = true
  keepFilm(asked)
}

function keepFilmSoon () {
  unkept = true
  window.clearTimeout(keepTimer)
  keepTimer = window.setTimeout(() => {
    // Safari has no idle callback
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(() => keepFilm(), { timeout: KEEP_FILM_IDLE_MS })
    else keepFilm()
  }, KEEP_FILM_MS)
}
window.addEventListener('pagehide', leavePage)
document.addEventListener('visibilitychange', () => { if (document.hidden) leavePage() })

const factsOf = (film: LoadedFilm) => ({
  kind: film.kind,
  duration: film.duration,
  fps: film.fps,
  width: film.width,
  height: film.height,
  notes: film.notes,
  audio: film.audio !== null,
  chapters: film.chapters
})

// While a video is made its film stays in the mode: every way another would open, or this one play, comes through here
// and is refused with the reason. A film whose text was already on its way is let go
function savingHolds () {
  if (!useFilmStore.getState().saving) return false
  sayOverFilm(SAVING_HOLDS)
  if (useFilmStore.getState().opening !== null) useFilmStore.setState({ opening: null })
  return true
}

// ---- What is done to the film by hand, one act after another

// Every change of the film's JSON, the steps back and on, a save's start and another film's coming take their turns in
// one line: each finds the film as the one before it left it, so none asked for in the middle of another is lost. No
// change is made from outside this file but through it
const edits = filmEdits({
  film: () => loaded?.kind === 'film' && loaded.plan ? { source: loaded.source, plan: loaded.plan } : null,
  write: (made, label, done) => { void changeFilm(made, label).then(done, () => done(false)) },
  refuse: words => useTimelineStore.getState().setProblem(words),
  later: (act) => {
    const timer = window.setTimeout(act, RUN_MS)
    return () => window.clearTimeout(timer)
  }
})

/** Changes the film, as the step `label` names, once the changes before it are read; `ended` hears whether it was taken */
export function editFilm (label: string, make: Make, ended?: Ended) {
  useTimelineStore.getState().setProblem('')
  if (useFilmStore.getState().saving) {
    useTimelineStore.getState().setProblem(SAVING_HOLDS)
    ended?.(false)
    return
  }
  edits.edit(label, make, ended)
}

/** One move of a run, whose last alone changes the film; the run under way done now; and let go */
export const gatherEdit = edits.gather
export const flushEdits = edits.flush
export const dropEdits = edits.drop

// Does `act` after what was asked for before it, and holds back what is asked for meanwhile
const inTurn = <T>(act: () => T | Promise<T>) => new Promise<T>((resolve, reject) => edits.turn((done) => {
  try {
    const after = act()
    if (after instanceof Promise) {
      void after.then(resolve, reject).finally(done)
      return
    }
    resolve(after)
  } catch (error) {
    reject(error)
  }
  done()
}))

const stepping = (go: () => Promise<void>) => () => {
  if (useFilmStore.getState().saving) sayOverFilm(SAVING_HOLDS)
  else void inTurn(go)
}

/** The last step made on the film taken back, and put again, wherever it was made: a change of its keys or a setting moved in the deck. What it was is said over the picture */
export const undoStep = stepping(() => goOver('takeBack', 'Undid', 'Nothing to undo'))
export const redoStep = stepping(() => goOver('putAgain', 'Redid', 'Nothing to redo'))

// Reads the film, checks it and plays it, or with `play` false leaves it on its first frame. The film stays in the
// mode until another one is opened. The film in hand goes in its turn, with the changes asked of it read and written
// down; `asked` as a function is asked for once it is
export async function openFilm (asked: FilmEntry | (() => FilmEntry), play = true) {
  if (savingHolds()) return
  const mine = ++asks
  let read: Promise<void> | null = null
  await inTurn(() => { if (mine === asks && !savingHolds()) read = takeIn(asked, play) })
  // Its reading holds no turn: another film asked for meanwhile comes in its place
  await read
}

async function takeIn (coming: FilmEntry | (() => FilmEntry), play: boolean) {
  const mine = ++loads
  edits.leave()
  keepFilm()
  const asked = typeof coming === 'function' ? coming() : coming
  stopPlayer()
  loaded = null
  // The settings taken over and the steps made belong to the film they were made in
  overrides = {}
  settingStep = null
  useTimelineStore.getState().forget()
  ownName = null
  toldRefused = ''
  // A film of Recent is known by its name and its text; another that comes under that name takes a name of its own where
  // the one there is nowhere else
  const { recent } = useFilmStore.getState()
  const entry = asked.origin === 'library' ? asked : { ...asked, name: nameAsItComes(recent, asked) }
  cameChanged = entry.origin !== 'library' && recent.some(film => film.changed === true && film.name === entry.name && film.text === entry.text)
  useFilmStore.setState({ open: true, opening: null, unopened: null, entry, status: 'loading', facts: null, problem: '', needs: [], kept: null, playing: false, ended: false, time: 0, seekTo: null, seekDone: 0, saveEnd: null, resumedAt: null, changed: [], keeps: [] })
  nameInAddress(entry.origin === 'library' ? addressName(entry.name) : null)
  const again = () => { void openFilm(entry, play) }
  try {
    const { loadFilm, MissingFiles } = await engine()
    try {
      // The films of the library are silent; another's sound came beside it
      const film = await loadFilm(entry.name, entry.text, given, entry.audio ?? null)
      if (mine !== loads) return
      loaded = film
      openedAs = JSON.stringify(film.source)
      // A film made to loop starts with the loop on, and so does a reel that is one looping film shown whole
      useFilmStore.getState().holdLoop(film.loops)
      useFilmStore.setState({ status: 'ready', facts: factsOf(film) })
      tellRemembered(useFilmStore.getState().remember(entry, film.duration, cameChanged))
      void startPlayer(play)
    } catch (error) {
      if (mine !== loads) return
      failed(messageOf(error), isOfThePage(error) ? again : null, error instanceof MissingFiles ? error.names : [])
    }
  } catch {
    if (mine === loads) failed('The film player could not be loaded: check your connection', again)
  }
}

// The film as the timeline reads it (film_timeline.tsx): its kind and the JSON it was read as, which for a
// script is the JSON it comes to, with the plan it was read as; null with no film
export const filmSource = () => loaded ? { kind: loaded.kind, source: loaded.source, plan: loaded.plan } : null

// What was just written into the film, laid over the player on the stage until the one that plays it from the film
// takes its place, so the picture stands still meanwhile
let carriedSettings: Record<string, unknown> = {}
const carriedLook = { yaw: 0, pitch: 0, zoom: 1 }
function dropCarried () {
  carriedSettings = {}
  carriedLook.yaw = 0
  carriedLook.pitch = 0
  carriedLook.zoom = 1
}

// A difference no eye sees is none: a turn written into the film whole leaves nothing over it
const settled = (value: number, rest: number) => Math.abs(value - rest) < 1e-6 ? rest : value

// The picture of the last change, while a new player is still made for it
let showing: Promise<void> = Promise.resolve()

// Reads the film again from its changed JSON, as any film is read: it plays on from the second it was at, in the
// player it has where that player can take the new tracks. It keeps its place in the mode under the name it is kept by
// (ownNameOf), as JSON, so saving and copying it give the changed film. Where the planner refuses the change the film
// stays as it was, and the planner's words are the answer; else `shown` ends once the picture is of the changed film.
// `to` is the film to come, as it would be were it read at once; `ended`, asked as the read ends, the settings to be
// taken over from then on; `written` what of the hand's the change holds. It is read in its turn (inTurn), so no other
// film comes in its place meanwhile
async function readAgain (to: Standing, ended: () => Record<string, unknown>, written?: Written): Promise<string | { shown: Promise<void> }> {
  const { entry } = useFilmStore.getState()
  const audio = loaded?.audio ?? null
  if (!entry || loaded?.kind !== 'film') return 'Only a film of the scene is changed here'
  const name = ownNameOf(entry)
  const text = filmJson(to.source)
  let film: LoadedFilm
  let live: Awaited<ReturnType<typeof engine>>
  reading = to
  try {
    live = await engine()
    film = await live.loadFilm(name, text, given, audio)
  } catch (error) {
    // A page put away meanwhile has written it down as if it were taken (leavePage)
    keepFilmSoon()
    return messageOf(error)
  } finally {
    reading = null
  }
  overrides = ended()
  loaded = film
  nameInAddress(null)
  useFilmStore.setState({ entry: { ...entry, name, text, origin: entry.origin === 'library' ? 'file' : entry.origin, from: sourceOf(entry) }, kept: null, problem: '', facts: factsOf(film) })
  keepFilmSoon()
  if (written) {
    look.yaw = settled(look.yaw - written.look.yaw, 0)
    look.pitch = settled(look.pitch - written.look.pitch, 0)
    look.zoom = settled(look.zoom / written.look.zoom, 1)
  }
  // The player takes the new tracks where it can, keeping its scene and the copies they leave alone; where it
  // cannot (the film's first second, its words, its frame, a lane more) a new player is made behind its picture
  const host = stage
  if (player && host && player.retrack(live.fitFrame(film, host.clientWidth, host.clientHeight))) {
    dropPlayers()
    dropCarried()
    showLook()
    showOverrides()
    return { shown: Promise.resolve() }
  }
  if (written) {
    carriedSettings = { ...carriedSettings, ...written.settings }
    carriedLook.yaw += written.look.yaw
    carriedLook.pitch += written.look.pitch
    carriedLook.zoom *= written.look.zoom
  }
  showLook()
  showOverrides()
  showing = startPlayer(useFilmStore.getState().playing, true)
  return { shown: showing }
}

// A change made to the film in its turn, a step that can be taken back, `label` its name as a noun. False where the
// planner refuses it, whose words the timeline's header says, or the picture where the timeline is closed
async function changeFilm (made: Made, label: string): Promise<boolean> {
  const stands = standing()
  if (!stands) return false
  const timeline = useTimelineStore.getState()
  timeline.setPending(1)
  const read = await readAgain(changeRead(stands, made, label).stands, () => {
    // The step holds the settings as they stand now: one moved meanwhile is a step of its own, under this one
    const { step, stands: next } = changeRead({ ...stands, overrides }, made, label)
    timeline.taken(step)
    return next.overrides
  }, made.written)
  if (typeof read === 'object') {
    timeline.refresh(made.picks)
    void read.shown.finally(() => timeline.setPending(-1))
    return true
  }
  timeline.setPending(-1)
  timeline.setProblem(read)
  if (!timelineShows()) sayOverFilm(read)
  return false
}

// A step back or on. It ends once the film is read, its picture still being made
async function goOver (way: 'takeBack' | 'putAgain', did: string, nothing: string) {
  const timeline = useTimelineStore.getState()
  const before = standing() ?? NO_FILM
  const step = timeline[way](before)
  if (!step) {
    sayOverFilm(nothing)
    return
  }
  settingStep = null
  const names = namesOver(step, way)
  if (names) {
    // Another tab may have given the name to a film of its own meanwhile
    const taken = hasName(recentNames().filter(name => name !== names.from).map(filmNameOf), filmNameOf(names.to))
    if (!taken) giveName(names)
    sayOverFilm(taken ? 'The film keeps its name: another film in Recent has taken the old one' : `${did} ${step.label}`)
    return
  }
  if (step.turn) {
    if (way === 'takeBack') bringTurn(step.turn)
    else dropTurn()
    return
  }
  sayOverFilm(`${did} ${step.label}`)
  if (JSON.stringify(step.source) === JSON.stringify(loaded?.source)) {
    overrides = step.overrides
    showOverrides()
    showInDeck()
    keepFilmSoon()
    return
  }
  timeline.setPending(1)
  // The keys picked stay so where they still stand
  const picks = timeline.picks.map(pick => ({ ...pick, times: laneTimes(pick.lane) }))
  const { history, ahead } = useTimelineStore.getState()
  const read = await readAgain(step, () => {
    // A setting moved meanwhile stands over the film gone to, and is a step from there
    const over = stepRead({ history, ahead }, useTimelineStore.getState(), before, step, overrides)
    useTimelineStore.setState(over.steps)
    if (settingStep) settingStep.step = over.steps.history[over.steps.history.length - 1]
    return over.stands.overrides
  })
  if (typeof read === 'string') {
    timeline.setProblem(read)
    timeline.refresh()
  } else {
    timeline.refresh(picks.flatMap(({ lane, index, times }): TimelinePick[] => {
      const place = times ? placeAmong(times, laneTimes(lane), index) : null
      return place === null ? [] : [{ lane, index: place }]
    }))
  }
  void (typeof read === 'object' ? read.shown : Promise.resolve()).finally(() => {
    timeline.setPending(-1)
    showInDeck()
  })
}

// The seconds of a lane's keys in the film as it stands
function laneTimes (lane: string) {
  const plan = loaded?.plan
  return (lane === 'speed' || lane === 'fade' ? plan?.[lane] : plan?.tracks.find(track => track.target === 'settings' && track.key === lane))?.times
}

// The deck after a step back, while it shows the film's settings: the ones taken over again, and the film's own of the
// rest
function showInDeck () {
  if (mirrorTimer === 0) return
  writeSettings(overrides)
  mirror()
}

// A film of the library by its folder's name or its path in films/; it is kept under its path
// While its text is fetched the stage stands and says the film comes (opening); a film opened meanwhile wins. A text
// that does not come (no network, a site built anew under the open tab) leaves the film in hand as it is, and the stage
// says which film did not load with the way to try again (unopened)
export async function openLibraryFilm (name: string) {
  if (savingHolds()) return
  const path = resolveLibraryFilm(name)
  const { entry, kept } = useFilmStore.getState()
  if (path !== null && entry?.name === path && kept === null && resumeFilm(startSecond > 0 ? startSecond : undefined)) return
  const mine = ++asks
  const { unopened } = useFilmStore.getState()
  const tries = unopened !== null && unopened.path === path ? unopened.tries : 0
  if (path) useFilmStore.setState({ open: true, opening: path, unopened: tries > 0 ? unopened : null })
  let text: string | null = null
  try {
    if (path) text = await libraryText(path)
  } catch {
    if (mine === asks && path) useFilmStore.setState({ opening: null, unopened: { path, tries: tries + 1 } })
    return
  }
  if (mine !== asks) return
  if (path === null || text === null) {
    useFilmStore.setState({ open: true, opening: null })
    failed(`The library has no film called ${name}`)
    return
  }
  await openFilm({ name: path, text, origin: 'library' })
}

/**
 * The film in hand back on show where the scene stands, as it was left: at its second, with the settings moved in it and
 * its steps. `second` starts it elsewhere. One on show already is left as it stands: asked for with no second while no
 * other film is on its way, that is the answer too, and the word of a film that did not load goes. False with no film in
 * hand to show, and where it has to be opened anew
 */
export function resumeFilm (second?: number) {
  const { open, opening, entry, status, time, ended } = useFilmStore.getState()
  if (!entry || status !== 'ready' || !loaded) return false
  if (open) {
    if (second !== undefined || opening !== null) return false
    // Asked for by name, it is what the stage is to show: the word of another that did not load goes
    useFilmStore.setState({ unopened: null })
    return true
  }
  startSecond = second ?? (ended ? 0 : time)
  useFilmStore.setState({ open: true, unopened: null })
  nameInAddress(entry.origin === 'library' ? addressName(entry.name) : null)
  return true
}

// Files from the picker or a drop: films, the films a reel names, the pictures a film draws and a sound to
// play under it. The film to play is a reel when one came, else the first film; with no film among them they
// complete the one waiting, and a sound alone goes under the film in the mode. What none of this takes is named, with
// what would take it, and the film in hand stays as it is
export async function openFiles (files: File[]) {
  if (savingHolds()) return
  // A film among them is read before it opens: the stage says it comes meanwhile
  const first = files.find(file => FILM_FILE.test(file.name))
  // and an open under way gives way to it; files with no film leave it be
  const mine = first ? ++asks : asks
  if (first) useFilmStore.setState({ open: true, opening: first.name, unopened: null })
  const films: FilmEntry[] = []
  const pictures: string[] = []
  const ignored: string[] = []
  const tellUnused = (names: string[], next: string) => {
    if (names.length > 0) sayOverScene(`Not used: ${namesTold(names)}`, next, LEFT_OUT_MS)
  }
  let audio: string | undefined
  for (const file of files) {
    if (FILM_FILE.test(file.name)) {
      const text = await file.text()
      given.set(baseName(file.name), { text })
      films.push({ name: file.name, text, origin: 'file' })
    } else if (PICTURE_FILE.test(file.name) || file.type.startsWith('image/')) {
      given.set(baseName(file.name), { url: URL.createObjectURL(file) })
      pictures.push(file.name)
    } else if (!audio && (SOUND_FILE.test(file.name) || file.type.startsWith('audio/'))) {
      audio = URL.createObjectURL(file)
    } else {
      ignored.push(file.name)
    }
  }
  if (first) {
    if (mine !== asks) return
    useFilmStore.setState({ opening: null })
  }
  if (films.length > 0) {
    const reel = films.find(film => /"clips"\s*:/.test(film.text))
    await openFilm({ ...(reel ?? films[0]), audio })
    const others = reel ? [] : films.slice(1).map(film => film.name)
    tellUnused([...others, ...ignored], others.length > 0 ? 'One film opens at a time' : 'A film takes pictures and one sound')
    return
  }
  const state = useFilmStore.getState()
  if (audio && loaded) {
    const sound = audio
    await inTurn(() => giveSound(sound))
  } else if (state.entry && audio) {
    await openFilm({ ...state.entry, origin: state.entry.origin === 'library' ? 'file' : state.entry.origin, from: sourceOf(state.entry), audio })
  } else if (state.entry && state.needs.length > 0) {
    await openFilm(state.entry)
  } else {
    const them = files.length === 1 ? 'it' : 'them'
    tellUnused(files.map(file => file.name), ignored.length === files.length ? 'A film is a .json or .js file' : `Open ${them} together with the .json or .js film that uses ${them}`)
    return
  }
  tellUnused([...(state.needs.length > 0 ? [] : pictures), ...ignored], 'A film takes pictures and one sound')
}

// A sound goes under the film in hand as it stands: the settings moved in it and its steps stay, and it plays on from
// its second with the sound. Recent keeps the film without it, as it keeps every film: a sound lasts as long as the page
function giveSound (audio: string) {
  const { entry, time, ended } = useFilmStore.getState()
  if (!loaded || !entry) return
  loaded = { ...loaded, audio }
  // With a sound it is the library's no more, and is called as a changed film is
  const heardAs: FilmEntry = entry.origin === 'library'
    ? { ...entry, name: ownNameOf(entry), origin: 'file', from: sourceOf(entry), audio }
    : { ...entry, audio }
  nameInAddress(null)
  useFilmStore.setState({ entry: heardAs, facts: factsOf(loaded), saveEnd: null })
  unkept = true
  keepFilm()
  startSecond = ended ? 0 : time
  void startPlayer()
}

// The keys only a film's JSON holds, and the words that give a script its length. A saved setup, which holds settings
// too, is told by its own key
const FILM_KEYS = ['duration', 'clips', 'tracks', 'captions', 'graphics', 'shots', 'preset', 'settings']
const FILM_KEY_WRITTEN = new RegExp(`"(${FILM_KEYS.join('|')})"\\s*:`)
const SCRIPT_CALL = /(^|[^\w.$])(film|shot|wait|to|drive|title|slow|breathe|blast|ringdown)\(/m

// Whether a text was meant as a film: one with a slip in it is still one, and the planner says where the slip is
function readsAsFilm (text: string) {
  if (!text.trim().startsWith('{')) return SCRIPT_CALL.test(text)
  try {
    const read = JSON.parse(text) as Record<string, unknown>
    return !('setup' in read) && FILM_KEYS.some(key => key in read)
  } catch {
    return FILM_KEY_WRITTEN.test(text) || SCRIPT_CALL.test(text)
  }
}

// What was pasted onto the page: a film's files, or its text, JSON or a script. Anything else (a link just copied, a
// picture) leaves the film in hand as it is
export function openPasted (files: File[], text: string) {
  if (savingHolds()) return
  const plays = files.some(file => FILM_FILE.test(file.name) || SOUND_FILE.test(file.name))
  if (plays || (files.length > 0 && useFilmStore.getState().needs.length > 0)) void openFiles(files)
  else if (readsAsFilm(text)) void openFilm({ name: text.trim().startsWith('{') ? 'pasted.json' : 'pasted.js', text, origin: 'paste' })
  // They are named as what a drop does not take is
  else if (files.length > 0) void openFiles(files)
  else sayOverScene('The clipboard holds no film', 'Copy a film\'s text, then paste it here')
}

// The name the scene is opened under as a film
export const SCENE_FILM = 'scene.json'

// The scene on the page as a film, to play, edit or render. The film engine is a chunk of its own: while it
// comes the button and the stage say the film comes (opening). Nothing moves in it yet, so it waits on its first
// frame with its timeline open, which says how it is made to; a narrow screen has no room for both the timeline and
// a picture to turn, and Keep stands in the transport there
export async function openFromScene () {
  if (savingHolds()) return
  const mine = ++asks
  useFilmStore.setState({ opening: SCENE_FILM, unopened: null })
  try {
    const { filmFromScene } = await engine()
    if (mine !== asks) return
    if (!window.matchMedia(NARROW).matches) useTimelineStore.getState().setOpen(true)
    // Under a film on show the scene is the viewer's own settings, put aside for it
    const text = JSON.stringify(filmFromScene(pageSettings ?? settingsState()), null, 2) + '\n'
    // Its name is free beside the film in hand once that one is written down
    void openFilm(() => ({ name: freshName(filmNameOf(SCENE_FILM)), text, origin: 'scene' }), false)
  } catch {
    if (mine !== asks) return
    useFilmStore.setState({ open: true, opening: null })
    failed('The film player could not be loaded: check your connection', () => { void openFromScene() })
  }
}

/** The film of the library the address names, by its path in films/; null for none */
export function namedInAddress () {
  const name = new URL(window.location.href).searchParams.get(FILM_PARAM)
  return name ? resolveLibraryFilm(name) ?? null : null
}

// The film named in the address, when the page opens with one
export function openFromAddress () {
  const file = namedInAddress()
  if (!file) return
  const params = new URL(window.location.href).searchParams
  startSecond = Math.max(0, Number(params.get(TIME_PARAM)) || 0)
  void openLibraryFilm(file)
}

/** Goes to a scene of a reel of the library, by the second it starts at: in the film in hand, else in the reel opened anew there */
export function openLibraryScene (path: string, second: number) {
  const { entry, status } = useFilmStore.getState()
  if (entry?.name === path && status === 'ready' && player) {
    seekFilm(second)
    return
  }
  if (savingHolds() || (entry?.name === path && resumeFilm(second))) return
  startSecond = second
  void openLibraryFilm(path)
}

// The stage the film plays on: given as a film comes on show, taken back as the scene comes back, by its own element
// (the stage is on the page only while a film is). Taken back, the film rests and the address forgets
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
  if (!player || savingHolds()) return
  if (useFilmStore.getState().playing) {
    player.pause()
    return
  }
  player.play()
  // A turn the viewer kept while the film was paused eases back as it plays on
  releaseLook()
}

// The film's settings in the deck. While a film is on show the page's own settings are put aside (and not written
// down), the deck shows the film's values as its tracks move them, and a setting the viewer moves there is taken over:
// it wins over the film and its tracks at every step, a seek included, until the viewer gives it back. The scene coming
// back has the page's settings as they were, and the ones taken over stay with the film in hand, with the steps back,
// for when it is on show again
let pageSettings: Record<string, unknown> | null = null
let overrides: Record<string, unknown> = {}
// The deck is being shown the film's values: those writes are not the viewer's
let mirroring = false
// Runs while the deck shows any of them
let mirrorTimer = 0
let offSettings: (() => void) | null = null
// The step of the film's history the settings moved now join: one setting under one press, or in moves that follow
// each other closely
let settingStep: { step: FilmStep, keys: string, at: number } | null = null
let pressed = false

function noteSettings (moved: readonly string[]) {
  if (!loaded) return
  const { history, taken } = useTimelineStore.getState()
  const keys = moved.join()
  const now = performance.now()
  if (settingStep && settingStep.keys === keys && history[history.length - 1] === settingStep.step && (pressed || now - settingStep.at < RUN_MS)) {
    settingStep.at = now
    return
  }
  const step: FilmStep = { label: `the change of ${moved.length === 1 ? settingName(moved[0]) : `${moved.length} settings`}`, source: loaded.source, overrides }
  settingStep = { step, keys, at: now }
  taken(step)
}

// A press begins a step of its own
const press = () => {
  settingStep = null
  pressed = true
}
const lift = () => { pressed = false }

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
  player?.setOverrides(Object.keys(carriedSettings).length > 0 ? { ...carriedSettings, ...overrides } : overrides)
  useFilmStore.setState({ changed: Object.keys(overrides) })
  showKeeps()
}

// A film comes on show: the page's settings are kept aside, and a change the viewer makes in the deck is taken over
export function startFilmSettings () {
  const state = settingsState()
  pageSettings = Object.fromEntries(FILM_SETTING_KEYS.map(key => [key, state[key]]))
  holdSettingsPersistence(true)
  window.addEventListener('pointerdown', press, true)
  window.addEventListener('pointerup', lift, true)
  window.addEventListener('pointercancel', lift, true)
  window.addEventListener('blur', lift)
  offSettings = useParticleStore.subscribe((next, before) => {
    if (mirroring) return
    const now = next as unknown as Record<string, unknown>
    const was = before as unknown as Record<string, unknown>
    // A new object, never the one the player was handed: it tells a change by comparing the two
    // (setOverrides in film_live.ts), and one written into in place would look the same to it
    const taken = { ...overrides }
    const moved: string[] = []
    for (const key of FILM_SETTING_KEYS) {
      if (now[key] === was[key]) continue
      taken[key] = now[key]
      moved.push(key)
    }
    if (moved.length === 0) return
    noteSettings(moved)
    overrides = taken
    holdForHand()
    showOverrides()
    keepFilmSoon()
  })
}

// The scene comes back: the page's own settings are as they were and are written down again
export function stopFilmSettings () {
  offSettings?.()
  offSettings = null
  window.removeEventListener('pointerdown', press, true)
  window.removeEventListener('pointerup', lift, true)
  window.removeEventListener('pointercancel', lift, true)
  window.removeEventListener('blur', lift)
  pressed = false
  settingStep = null
  mirrorFilmSettings(false)
  edits.flush()
  keepFilm()
  if (pageSettings) writeSettings(pageSettings)
  pageSettings = null
  holdSettingsPersistence(false)
}

// Shows the deck the film's own values of the settings not taken over, where they differ from what it shows
function mirror () {
  const values = player?.filmValues(FILM_SETTING_KEYS)
  if (!values) return
  const state = settingsState()
  const differ: Record<string, unknown> = {}
  for (const key of FILM_SETTING_KEYS) {
    if (key in overrides || key in carriedSettings || values[key] === undefined || values[key] === state[key]) continue
    differ[key] = values[key]
  }
  writeSettings(differ)
}

// While the deck shows settings (film_mode.tsx) it follows the film's values a few times a second, over the settings
// taken over; with none in sight nothing is written, since every row drawn anew holds up the film
export function mirrorFilmSettings (on: boolean) {
  window.clearInterval(mirrorTimer)
  mirrorTimer = 0
  if (!on) return
  writeSettings(overrides)
  mirror()
  mirrorTimer = window.setInterval(mirror, MIRROR_MS)
}

// The rows settings stand in, as the deck counts what was changed: a colour of three settings is one
const rowsOf = (keys: readonly string[]) => rowsTaken(keys.join()).split(',').filter(row => row !== '')

/** Every setting taken over goes back to the film, one step that Ctrl+Z takes back. In its turn: a step back being read ends first */
export function resetFilmSettings () {
  void inTurn(resetSettings)
}

function resetSettings () {
  const keys = Object.keys(overrides)
  const count = rowsOf(keys).length
  giveBack(keys)
  if (count > 0 && loaded) sayOverFilm(`Reset ${count} ${count === 1 ? 'setting' : 'settings'} to the film's own`, `${bringsBack(count)}${onceSaved()}`)
}

/**
 * What the film itself has for a setting, for a row taken over from it (hooks/use_changes.ts); undefined where a track or a
 * journey through the powers of ten moves it, and in a reel, whose clips have values of their own
 */
export function filmOwn (key: string) {
  const plan = loaded?.plan
  return !plan || plan.powers !== null || laneTimes(key) !== undefined ? undefined : player?.filmValues([key])?.[key]
}

/** The settings named, of those taken over, go back to the film: one step that Ctrl+Z takes back (hooks/use_changes.ts), in its turn too */
export function giveBackToFilm (keys: readonly string[]) {
  void inTurn(() => giveBack(keys))
}

function giveBack (keys: readonly string[]) {
  const given = keys.filter(key => key in overrides)
  if (given.length === 0) return
  const rows = rowsOf(given)
  if (loaded) useTimelineStore.getState().taken({ label: `the reset of ${rows.length === 1 ? settingName(rows[0]) : `${rows.length} settings`}`, source: loaded.source, overrides })
  settingStep = null
  overrides = Object.fromEntries(Object.entries(overrides).filter(([key]) => !given.includes(key)))
  showOverrides()
  mirror()
  keepFilmSoon()
}

// The viewer's own turn of a film's camera, in degrees over the film's Orbit and Elevation: view only, as
// film_render.ts says, and never in a saved video
const look = { yaw: 0, pitch: 0, zoom: 1 }
let lookTimer = 0
let lookFrame = 0

function showLook () {
  player?.setLook(look.yaw + carriedLook.yaw, look.pitch + carriedLook.pitch, look.zoom * carriedLook.zoom)
  const turned = look.yaw !== 0 || look.pitch !== 0 || look.zoom !== 1
  if (useFilmStore.getState().turned !== turned) useFilmStore.setState({ turned })
  showKeeps()
}

// The camera's settings the hand has turned from the film's: none in a reel, whose clips have their own cameras, and
// none while a globe stands on the frame, which the hand turns in the camera's place
function turnedKeys () {
  const plan = loaded?.plan
  if (!plan) return []
  const { time } = useFilmStore.getState()
  if (plan.graphics.some(graphic => graphic.kind === 'globe' && graphic.from <= time && time <= graphic.to)) return []
  return [...(look.yaw !== 0 ? ['cameraYaw'] : []), ...(look.pitch !== 0 ? ['cameraPitch'] : []), ...(look.zoom !== 1 ? ['cameraZoom'] : [])]
}

function showKeeps () {
  const keeps = loaded?.kind === 'film' ? [...new Set([...turnedKeys(), ...Object.keys(overrides)])] : []
  if (keeps.join() !== useFilmStore.getState().keeps.join()) useFilmStore.setState({ keeps })
}

// The timeline stands under the film, as useTimelineShown tells the components (hooks/use_timeline_shown.ts): in full
// screen the film has the screen
const timelineShows = () => useTimelineStore.getState().open && !document.fullscreenElement && loaded?.kind === 'film'

// With the timeline open the first turn, zoom or setting moved holds the film at its second, which is the one Keep
// writes: a film playing on would have carried the hand's pose to another
function holdForHand () {
  if (timelineShows() && useFilmStore.getState().playing) player?.pause()
}

/** What the hand has made of the film at the second on screen, for Keep (film_keep.ts); null where nothing can be kept */
export function handNow () {
  if (loaded?.kind !== 'film' || !loaded.plan) return null
  const { time, seekTo } = useFilmStore.getState()
  return { source: loaded.source, plan: loaded.plan, time: seekTo ?? time, settings: overrides, turned: turnedKeys(), look: { ...look } }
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

// A turn begun by hand takes the place of one that a seek let go: that one comes back no more
function beginTurn () {
  window.clearTimeout(lookTimer)
  cancelAnimationFrame(lookFrame)
  const { history } = useTimelineStore.getState()
  if (history[history.length - 1]?.turn) useTimelineStore.setState({ history: history.slice(0, -1) })
}

// Turns the camera by these degrees: right and up are positive. Whatever was easing it back stops
export function turnFilm (yaw: number, pitch: number) {
  beginTurn()
  look.yaw += yaw
  look.pitch += pitch
  if (turnedKeys().length > 0) holdForHand()
  showLook()
}

// Zooms the film's camera (and a globe on the frame) by this factor: in to ZOOM_MOST times the film's own, out
// no wider than the frame at Zoom 1, or than the film's own frame where the film is wider itself. The
// composite reads the scene beyond the frame's edge mirrored (`scene` in composite_shader.ts), so a wider frame
// shows the picture folded at its sides. The floor is the film's Zoom as it stands now, so the wheel never
// turns where nothing moves; film_render.ts holds the camera at it as the film's Zoom moves on
export function zoomFilm (factor: number) {
  const was = look.zoom
  beginTurn()
  const own = Number(overrides.cameraZoom ?? player?.filmValues(['cameraZoom'])?.cameraZoom) || 1
  look.zoom = Math.max(Math.min(1, 1 / own), Math.min(ZOOM_MOST, look.zoom * factor))
  if (look.zoom !== was && turnedKeys().length > 0) holdForHand()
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

// With the timeline open a turn belongs to the second it was made at: going to another lets it go, and says so. A step
// back brings it, at its second
function leaveTurn () {
  const stands = standing()
  if (!stands || !timelineShows() || turnedKeys().length === 0) return
  const { time, seekTo } = useFilmStore.getState()
  useTimelineStore.getState().letTurnGo({ ...stands, label: 'the loss of the camera\'s turn', turn: { ...look, time: seekTo ?? time } })
  dropTurn()
}
function dropTurn () {
  settleLook()
  sayOverFilm('The camera\'s turn was not kept', `${bringsBack()}, to press Keep`)
}
function bringTurn (turn: Turn) {
  pauseFilm()
  player?.seek(turn.time)
  settleLook()
  look.yaw = turn.yaw
  look.pitch = turn.pitch
  look.zoom = turn.zoom
  showLook()
  sayOverFilm('The camera\'s turn is back', 'Press Keep to write it into the film')
}

// Goes to the film's second `second`; it plays on from there if it was playing
export function seekFilm (second: number) {
  leaveTurn()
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
  leaveTurn()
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

/** The link on the clipboard, and the second it opens at; null where the browser kept its clipboard */
export async function copyFilmLink () {
  const link = filmLink()
  if (!link) return null
  try {
    await navigator.clipboard.writeText(link)
    return Number(new URL(link).searchParams.get(TIME_PARAM)) || 0
  } catch {
    return null
  }
}

// The film's text as it is on the screen, the changes asked for before it read: with the viewer's settings written in,
// as JSON, or as it came
const filmText = () => inTurn(() => {
  const entry = useFilmStore.getState().entry
  if (!entry) return null
  const stands = standing()
  const baked = loaded && stands ? bakedSource(loaded.kind, stands) : null
  if (baked) return { name: ownNameOf(entry), text: filmJson(baked), json: true }
  const json = /\.json$/i.test(entry.name)
  return { name: `${filmNameOf(entry.name)}${json ? '.json' : '.js'}`, text: entry.text, json }
})

export async function saveFilmFile () {
  const file = await filmText()
  if (!file) return
  const type = file.json ? 'application/json' : 'text/javascript'
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([file.text], { type }))
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000)
}

export async function copyFilmText () {
  const file = await filmText()
  if (!file) return false
  try {
    await navigator.clipboard.writeText(file.text)
    return true
  } catch {
    return false
  }
}

// The save under way was asked to stop: before its render has begun there is nothing yet for cancelFilm to end, and what
// the save waits for then is waited for no more
let stopAsked = false
let endSaveWait: (() => void) | null = null

// The browser's own question before a reload or a closed tab ends a video being made
const askBeforeLeaving = (event: BeforeUnloadEvent) => event.preventDefault()

// Draws the film into an mp4 on this device and saves it; the stage holds still meanwhile. How it ended is told in the
// store until the next save or film (saveEnd)
export async function saveVideo () {
  const { quality, saving } = useFilmStore.getState()
  if (!loaded || saving) return
  // The key still in the hand is a change made before the save, and none is taken once it is under way
  edits.flush()
  let startedAt = performance.now()
  let saveEnd: SaveEnd
  let render: typeof import('./film_render') | null = null
  // The time left is guessed from the frames' own pace: their clock starts with the first of them
  let drawing = false
  let filmFrames = loaded.frames
  // A player that comes meanwhile, of a film just opened or of a stage resized, is held as the one before it was
  let held: LivePlayer | null = null
  const holdStill = () => {
    if (player !== held) player?.hold(true)
    held = player
  }
  stopAsked = false
  const stopped = new Promise<void>((resolve) => { endSaveWait = resolve })
  useFilmStore.setState({ saving: { phase: 'preparing', frame: 0, frames: filmFrames, startedAt, pastWords: '' }, saveEnd: null })
  holdStill()
  window.addEventListener('beforeunload', askBeforeLeaving)
  // From the press on: a changed film's player may still wait for the driver, which is told as the film's own wait is
  const timer = window.setInterval(() => {
    holdStill()
    if (stopAsked) render?.cancelFilm()
    const progress = render?.filmProgress()
    const phase = progress?.phase === 'rendering' || progress?.phase === 'finishing' ? progress.phase : 'preparing'
    if (phase !== 'preparing' && !drawing) {
      drawing = true
      startedAt = performance.now()
    }
    const frames = progress && progress.frames > 0 ? progress.frames : filmFrames
    // Before the field's past the save waits for the driver, as the player does
    const wait = filmWait()
    const waits = wait && wait.keys.length === 0 ? filmWaitWords(wait, performance.now()) : ''
    const pastWords = phase !== 'preparing' ? '' : progress?.pastWords || (waits && `Preparing: ${waits}`)
    useFilmStore.setState({ saving: { phase, frame: progress?.frame ?? 0, frames, startedAt, pastWords } })
  }, PROGRESS_MS)
  try {
    // The changes asked for before it are read first, and the picture of the last one made; a stop ends that wait, and
    // the turn it holds
    await Promise.race([inTurn(() => Promise.race([showing, stopped])), stopped])
    if (stopAsked) throw new Error('The save was cancelled')
    holdStill()
    const film = loaded
    const { entry } = useFilmStore.getState()
    const stands = standing()
    if (!entry || !film || !stands) throw new Error('The film was closed')
    filmFrames = film.frames
    const [{ renderLoaded }, renders] = await Promise.all([engine(), import('./film_render')])
    if (stopAsked) throw new Error('The save was cancelled')
    render = renders
    // What is on the screen is what is saved: the viewer's settings go into the video
    const baked = bakedSource(film.kind, stands)
    const name = `${filmNameOf(baked ? ownNameOf(entry) : entry.name)}.mp4`
    await renderLoaded(baked ? { ...film, source: baked } : film, quality, name)
    saveEnd = { how: 'saved', name }
  } catch (error) {
    // Stopped here, or by an agent on the page (window.space.film.cancel)
    const why = messageOf(error)
    saveEnd = stopAsked || /cancelled/i.test(why) ? { how: 'stopped' } : { how: 'failed', why }
  }
  window.clearInterval(timer)
  window.removeEventListener('beforeunload', askBeforeLeaving)
  // What was refused for the save is free again, and its reason goes with it
  useFilmStore.setState(({ said }) => ({ saving: null, saveEnd, ...(said === SAVING_HOLDS ? { said: '', saidNote: '' } : {}) }))
  if (useTimelineStore.getState().problem === SAVING_HOLDS) useTimelineStore.getState().setProblem('')
  player?.hold(false)
}

export async function cancelVideo () {
  if (!useFilmStore.getState().saving) return
  stopAsked = true
  endSaveWait?.()
  const { cancelFilm } = await import('./film_render')
  cancelFilm()
}

/** Holds the film at the second on screen, for an edit made there */
export const pauseFilm = () => { if (useFilmStore.getState().playing) player?.pause() }
