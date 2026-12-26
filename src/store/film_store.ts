import { create } from 'zustand'
import { RECENT_LONGEST, recentMerged, recentOf, recentPictured, recentWith, type FilmSource, type RecentFilm } from '../lib/film_recent'
import type { PlanNote } from '../lib/plan_notes'

// The page's film mode: whether it is open, the film in it and how it plays, a video being saved, and the
// films opened before. The quality, the sound's mute and loudness, the loop, the films opened before and
// where each long film was left outlast a reload; the rest, the pace included, lives with the page
const STORAGE_KEY = 'films-v1'
// How long what was done to the film stays said over its picture, in ms: two short lines read
const SAID_MS = 4000
// The long films whose place is kept, newest first: the rest are forgotten
const POSITIONS_KEPT = 30

export type FilmQualityChoice = 'medium' | 'high' | 'max'
export const FILM_QUALITIES: readonly FilmQualityChoice[] = ['medium', 'high', 'max']
// What the library's shelves are in order of: when each film was made, its title, how long it runs
export type LibraryOrder = 'newest' | 'title' | 'length'
export const LIBRARY_ORDERS: readonly LibraryOrder[] = ['newest', 'title', 'length']
// The paces the player offers, film seconds a clock second
export const FILM_RATES = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2] as const

// A film as it was given: the name it came under and its text, JSON or a script
export interface FilmEntry {
  name: string
  text: string
  // Where it came from: the library's films are not kept among the recent ones
  origin: 'library' | 'file' | 'paste' | 'scene'
  // The address of a sound given with it (a file dropped beside it); a library film finds its own
  audio?: string
  // Where it came from before it was changed here, or opened again from Recent; without it, as `origin` says
  from?: FilmSource
}

/** Where a film came from first, whatever was done to it here since */
export const sourceOf = ({ from, origin, name }: FilmEntry): FilmSource => from ?? { origin, name }

// The film's sound: none, playing, muted, or held muted by the browser until the person turns it on
export type FilmSound = 'none' | 'on' | 'muted' | 'blocked'

// What the planner says of a loaded film
export interface FilmFacts {
  kind: 'film' | 'reel'
  duration: number
  fps: number
  width: number
  height: number
  notes: PlanNote[]
  // It plays a sound under it
  audio: boolean
  // A reel's clips: each one's name and the second it starts at
  chapters: { name: string, start: number }[]
}

// What became of a film handed to Recent: the films that had to leave for it and are nowhere else, by name, and why it
// is not kept itself: its text is over the longest kept, the browser's storage took no more, or it was only opened while
// the films changed here fill the room
export interface Remembered {
  left: string[]
  refused: '' | 'length' | 'storage' | 'changed'
}

// How the panel's library was left, for the way back to it: what is typed in the search, whether Scratch is unfolded and
// whether all of Recent is, how far the rows are scrolled (null before the first time) with the film in hand then, whose
// row is not brought into view again, and the film Scratch was last unfolded for by itself, so it does not undo its
// user's folding
export interface LibraryView {
  query: string
  scratch: boolean
  recent: boolean
  scroll: number | null
  film: string | null
  shownFor: string | null
}

export interface FilmSaving {
  // What the save does now: makes ready (the engine, the sound, the tables, the field's past, which can take
  // minutes), draws and encodes the frames, or finishes the file
  phase: 'preparing' | 'rendering' | 'finishing'
  frame: number
  frames: number
  // When its frames began, on the page's clock (performance.now), for the time it has left; the save's
  // start while it makes ready
  startedAt: number
  // While it makes ready, how much of the field's past is left and how long that takes (past_pace.ts); ''
  // while none runs
  pastWords: string
}

// How the last save of a video ended: the file it made, a stop asked for, or the engine's words for what failed
export type SaveEnd = { how: 'saved', name: string } | { how: 'stopped' } | { how: 'failed', why: string }

// Why nothing opens another film, or plays this one, while its video is made: said by whatever is dim for it and by
// whatever refuses a press, a key, a drop or a paste
export const SAVING_HOLDS = 'A video is being saved: wait, or cancel it'

interface FilmState {
  open: boolean
  // A film plays in the page's own scene (film_in_scene.ts, ?live=): its words are on the page, and the
  // page's own words over the scene (the hints, the hole's anchor) step aside for them
  inScene: boolean
  entry: FilmEntry | null
  status: 'empty' | 'loading' | 'ready' | 'failed'
  // The film being fetched or read before it is opened (a library film's text, a dropped file, the scene as a
  // film), by the name it is opened under: the row, the button and the stage say it comes. null otherwise
  opening: string | null
  // A film of the library whose text did not come, by its path, and how many times it was tried: said over the stage
  // with the way to try again, until any film opens
  unopened: { path: string, tries: number } | null
  facts: FilmFacts | null
  // Why the film could not be read or drawn; one problem a line
  problem: string
  // Files the film names that have to be opened beside it
  needs: string[]
  // How many times the film failed for a reason of the page's or the network's, which another try may mend; 0 where the
  // film's own text is at fault
  tries: number
  // The name in Recent the film in hand stands under once its settings were moved, while `entry` is still the film it was
  // changed from; null while it stands there as itself, or not at all
  kept: string | null
  playing: boolean
  ended: boolean
  // A new player is being made: before the first frame, or to start again
  waiting: boolean
  // The second on screen, or the one a seek goes to: written a few times a second while it changes
  time: number
  // The second a seek goes to while the frames before it are stepped, and how much of that is done (0 to 1)
  seekTo: number | null
  seekDone: number
  sound: FilmSound
  // The frame on screen has a camera or a globe the viewer can turn, a camera to zoom, a globe that holds
  // the viewer's turn, and the viewer has it turned or zoomed now
  looks: boolean
  zooms: boolean
  holds: boolean
  turned: boolean
  // The Settings panel stands in for the films panel and changes the film (film_session.ts), and the settings
  // the viewer has taken over from the film so far
  tweaking: boolean
  changed: string[]
  // What Keep would write at the second on screen (film_keep.ts): the camera's settings the hand has turned, then
  // the ones moved in Simulation
  keeps: string[]
  // What was last done to the film, said over its picture for a moment with the way back beside it (sayOverFilm),
  // counted by `told`, until `saidUntil` on the page's clock (performance.now)
  said: string
  saidNote: string
  saidUntil: number
  told: number
  library: LibraryView
  // The person's mute and loudness (0 to 1), kept across films and reloads
  muted: boolean
  volume: number
  // Film seconds a clock second, for every film until the page reloads
  rate: number
  // A film that ends starts again
  loop: boolean
  quality: FilmQualityChoice
  order: LibraryOrder
  saving: FilmSaving | null
  // How the last save ended, until the next one or another film
  saveEnd: SaveEnd | null
  // Counts the times the films were asked to close over a save, which asks first (use_save_stop.ts)
  closeAsks: number
  recent: RecentFilm[]
  // Where each long film was left, in seconds, by its name
  positions: Record<string, number>
  // The second a long film was taken up at as it opened, while the stage says so
  resumedAt: number | null
  // Closing over a video being made asks first: it would end the minutes it took. closeFilms does not ask
  setOpen: (open: boolean) => void
  closeFilms: () => void
  setTweaking: (tweaking: boolean) => void
  setQuality: (quality: FilmQualityChoice) => void
  setOrder: (order: LibraryOrder) => void
  setMuted: (muted: boolean) => void
  setVolume: (volume: number) => void
  setRate: (rate: number) => void
  setLoop: (loop: boolean) => void
  // A film made to loop ("loop" in its file) plays with the loop on; another with the person's own
  holdLoop: (on: boolean) => void
  leaveLibrary: (view: Partial<LibraryView>) => void
  // Puts a film of `length` seconds first in Recent, `changed` when what it holds was made here
  remember: (entry: FilmEntry, length: number, changed?: boolean) => Remembered
  // Gives a film of Recent another name, in its place, with where it was left; or its picture, where there is room for it
  rename: (name: string, to: string) => void
  picture: (name: string, still: string) => void
  forget: (name: string) => void
  setPosition: (name: string, second: number | null) => void
}

// What outlasts a reload, as the browser holds it
type Kept = Pick<FilmState, 'quality' | 'order' | 'recent' | 'muted' | 'volume' | 'loop' | 'positions'>

function readKept (text: string | null): Kept {
  let stored: Record<string, unknown> = {}
  try {
    stored = (JSON.parse(text ?? '{}') ?? {}) as Record<string, unknown>
  } catch {
    // A text that is none holds nothing
  }
  const positions: Record<string, number> = {}
  if (typeof stored.positions === 'object' && stored.positions !== null) {
    for (const [name, second] of Object.entries(stored.positions)) if (typeof second === 'number' && second > 0) positions[name] = second
  }
  return {
    quality: FILM_QUALITIES.find(choice => choice === stored.quality) ?? 'high',
    order: LIBRARY_ORDERS.find(choice => choice === stored.order) ?? 'newest',
    recent: recentOf(stored.recent),
    muted: stored.muted === true,
    volume: typeof stored.volume === 'number' && stored.volume >= 0 && stored.volume <= 1 ? stored.volume : 1,
    loop: stored.loop === true,
    positions
  }
}

// The browser's text as this page last read or wrote it, with what it holds: while it stands there nobody else has
// written, and it is read again by nothing
let lastSeen: { text: string | null, kept: Kept } = { text: null, kept: readKept(null) }
// What the storage would not take, blocked or full: it lasts until the page reloads, and the next write tries it again
let refused: Partial<Kept> = {}

// What is kept as it stands now: the browser's, which another tab may have written since, with what this page could not
// write over it
function standing (): Kept {
  try {
    const text = window.localStorage.getItem(STORAGE_KEY)
    if (text !== lastSeen.text) lastSeen = { text, kept: readKept(text) }
  } catch {
    // No storage: what this page holds is all there is
  }
  const { kept } = lastSeen
  return { ...kept, ...refused, recent: recentMerged(kept.recent, refused.recent ?? []) }
}

// Writes one change down over what stands, so nothing this page read before another tab wrote ever goes back; false
// where the storage does not take it
function store (change: Partial<Kept>) {
  const kept = { ...standing(), ...change }
  try {
    const text = JSON.stringify(kept)
    window.localStorage.setItem(STORAGE_KEY, text)
    lastSeen = { text, kept }
    refused = {}
    return true
  } catch {
    const stored = lastSeen.kept.recent
    refused = { ...refused, ...change, recent: kept.recent.filter(film => !stored.some(entry => entry.name === film.name && entry.text === film.text)) }
    return false
  }
}

const stored = typeof window === 'undefined' ? readKept(null) : standing()
// The loop the person chose, which is what is kept: a looping film holds the loop on while it is open (holdLoop)
let chosenLoop = stored.loop

export const useFilmStore = create<FilmState>((set, get) => ({
  open: false,
  inScene: false,
  entry: null,
  status: 'empty',
  opening: null,
  unopened: null,
  facts: null,
  problem: '',
  needs: [],
  tries: 0,
  kept: null,
  playing: false,
  ended: false,
  waiting: false,
  time: 0,
  seekTo: null,
  seekDone: 0,
  sound: 'none',
  looks: false,
  zooms: false,
  holds: false,
  turned: false,
  tweaking: false,
  changed: [],
  keeps: [],
  said: '',
  saidNote: '',
  saidUntil: 0,
  told: 0,
  library: { query: '', scratch: false, recent: false, scroll: null, film: null, shownFor: null },
  rate: 1,
  resumedAt: null,
  ...stored,
  saving: null,
  saveEnd: null,
  closeAsks: 0,
  setOpen: (open) => {
    const { saving, closeAsks, closeFilms } = get()
    if (open) set({ open })
    // A video whose frames are all made is no longer stopped by closing: its file comes a moment later
    else if (saving && saving.phase !== 'finishing') set({ closeAsks: closeAsks + 1 })
    else closeFilms()
  },
  // Leaving the mode leaves its Settings too
  closeFilms: () => set({ open: false, tweaking: false }),
  setTweaking: (tweaking) => set({ tweaking }),
  setOrder: (order) => {
    set({ order })
    store({ order })
  },
  setQuality: (quality) => {
    set({ quality })
    store({ quality })
  },
  setMuted: (muted) => {
    set({ muted })
    store({ muted })
  },
  setVolume: (loudness) => {
    const volume = Math.max(0, Math.min(1, loudness))
    set({ volume })
    store({ volume })
  },
  setRate: (rate) => set({ rate }),
  setLoop: (loop) => {
    chosenLoop = loop
    set({ loop })
    store({ loop })
  },
  holdLoop: (on) => set({ loop: on || chosenLoop }),
  leaveLibrary: (view) => set(({ library }) => ({ library: { ...library, ...view } })),
  remember: (entry, length, changed = false) => {
    if (entry.origin === 'library') return { left: [], refused: '' }
    if (entry.text.length > RECENT_LONGEST) return { left: [], refused: 'length' }
    const { recent, left, refused: full } = recentWith(standing().recent, { name: entry.name, text: entry.text, from: sourceOf(entry), length, ...(changed ? { changed } : {}) })
    set({ recent })
    if (full) return { left, refused: 'changed' }
    return { left, refused: store({ recent }) ? '' : 'storage' }
  },
  rename: (name, to) => {
    const kept = standing()
    const recent = kept.recent.map(film => film.name === name ? { ...film, name: to } : film)
    const positions = Object.fromEntries(Object.entries(kept.positions).map(([film, second]) => [film === name ? to : film, second]))
    set({ recent, positions })
    store({ recent, positions })
  },
  picture: (name, still) => {
    const recent = recentPictured(standing().recent, name, still)
    set({ recent })
    store({ recent })
  },
  forget: (name) => {
    const recent = standing().recent.filter(film => film.name !== name)
    set({ recent })
    store({ recent })
  },
  // The newest first, so the oldest go once there are more than POSITIONS_KEPT
  setPosition: (name, second) => {
    const before = standing().positions
    if ((before[name] ?? null) === second) return
    const rest = Object.entries(before).filter(([kept]) => kept !== name)
    const positions = Object.fromEntries(second === null ? rest : [[name, second], ...rest].slice(0, POSITIONS_KEPT))
    set({ positions })
    store({ positions })
  }
}))

// Another tab of this browser wrote its films: its Recent is this one's too. What is chosen here, the loudness and the
// rest, stays as it is while the page stands
if (typeof window !== 'undefined') {
  window.addEventListener('storage', ({ key }) => {
    if (key !== null && key !== STORAGE_KEY) return
    const { recent, positions } = standing()
    useFilmStore.setState({ recent, positions })
  })
}

/**
 * Says over the film's picture what was just done to the film, as sayOverScene does over the scene, which is not on
 * the page while films are open: what was done, then the way back or what to do next, for `ms` where it is more than
 * most. A screen reader hears it too
 */
export const sayOverFilm = (said: string, saidNote = '', ms = SAID_MS) =>
  useFilmStore.setState(state => ({ said, saidNote, saidUntil: performance.now() + ms, told: state.told + 1 }))
