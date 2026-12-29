import { Suspense, lazy, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import * as Dialog from '@radix-ui/react-dialog'
import {
  ArrowLeft, ChartGantt, Check, ChevronsLeft, ChevronsRight, Clapperboard, FolderOpen, Gauge, Keyboard, LoaderCircle, LocateFixed, Maximize, Minimize, Pause, Play, Repeat, RotateCcw,
  RotateCw, Search, SkipForward, Volume1, Volume2, VolumeX, X, type LucideIcon
} from 'lucide-react'
import { Button, type ButtonProps } from '@/components/ui/button'
import { MENU, MENU_ITEM } from '@/components/ui/looks'
import { Slider } from '@/components/ui/slider'
import { cn, isTextEntry } from '@/lib/utils'
import { FILM_RATES, SAVING_HOLDS, sayOverFilm, useFilmStore, type SaveEnd } from '../store/film_store'
import { useTimelineStore } from '../store/timeline_store'
import { FILMS_CARD, cardInSight, isListCard, useWorkspace } from '../store/workspace_store'
import { loadFilmTimeline } from '../lib/mode_chunks'
import { LIBRARY_SEARCH_ID, clock, pickFiles, saveEndWords, saveWords, stopWords } from '../lib/film_ui'
import { libraryFilmOf } from '../lib/film_library'
import { useSaveStop } from '../hooks/use_save_stop'
import SaveStopButtons from './film_save_stop'
import { Spinner } from './controls/pending'
import { ShortcutGroups, type ShortcutGroup } from './controls/shortcut_list'
import NotLoaded from './controls/not_loaded'
import { useLate } from '../hooks/use_late'
import { WAIT_READ_MS, useFilmWait } from '../hooks/use_film_wait'
import { useClearPlace, type ClearRegion } from '../hooks/use_clear_place'
import { useOutsidePress } from '../hooks/use_menu'
import { useNarrow } from '../hooks/use_narrow'
import { timelineUnfit, useSheetYields, useTimelineFits, useTimelineShown } from '../hooks/use_timeline_shown'
import { setFilmStage } from '../lib/film_page'
import {
  FILM_SEEK_LONG_STEP, FILM_SEEK_STEP, attachStage, filmUpright, releaseLook, turnFilm, zoomFilm, libraryNeighbour, openLibraryFilm, openNeighbour, endScrub, retryFilm, saveVideo, scrubFilm, seekFilm, seekFilmBy, setFilmRate, setFilmVolume,
  filmSource, titleInHand, toggleLoop, toggleMuted, togglePlaying
} from '../lib/film_session'
import { SLIDER_SEEK_KEYS, seekWith, type SeekKey } from '../lib/film_seek'
import { DOCK, DOCK_HEADER, DOCK_LANE, DOCK_LANES, DOCK_LEAST, DOCK_LINE, DOCK_ROW, DOCK_ROWS, DOCK_SPAN, dockRows } from './film_dock'
import { keepHere } from '../lib/film_keep'
import { useFilmHistory } from '../hooks/use_film_history'
import { TransportKeep } from './film_keep_button'
import { filmPast } from '../lib/film_render'
import { pastWords } from '../lib/past_pace'
import { createScroller, wheelTurn } from '../lib/scroll_motion'

// The film's player, where the scene stands (its library is a card of the deck, films_card.tsx): the stage, its transport, what
// stands over the picture (the first Play, the end, a seek under way, the answer to a key), full screen and
// the keys. What each control does is film_session.ts

// How long the pointer may rest in full screen before the transport and the cursor step aside, in ms
const IDLE_MS = 2500
// What of the transport keeps it in view past that: a control reached by the keyboard or with its menu open, and one
// a pointer that hovers rests on (a finger's hover stays where it lifted). The empty parts of its box hold nothing
const HELD_BY_KEYS = ':focus-visible, [aria-expanded="true"]'
const UNDER_POINTER = 'button:hover, [role="menu"]:hover, .seek-bar:hover, [data-orientation]:hover'
// How long a screen reader's last word on a wait ("ready") stays before the status is emptied, in ms, as the scene's
// own (scene_waits.tsx)
const READY_SPOKEN_MS = 5000
// How long the sign of an action stays over the picture, in ms: the length of its fade (index.css)
const FLASH_MS = 600
// A seek shorter than this shows no badge, so a step of a few frames does not blink one, in ms
const SEEK_BADGE_DELAY_MS = 300
// The step of the loudness keys
const VOLUME_STEP = 0.05
// How far a finger moves sideways on the timeline before it seeks, so a scroll that lands on it does not
const TOUCH_SLOP = 8
// Two taps of a finger this close in time are a double tap, in ms; a single tap waits this long to be sure
const DOUBLE_TAP_MS = 280
// Looking around a film, as the page's camera turns (particle_canvas.tsx, camera_keys.ts): a drag
// turns it once it has gone this many pixels, by this many degrees a pixel; a key by these degrees
const LOOK_DRAG_SLOP = 4
const LOOK_DEGREES_PER_PIXEL = 0.3
const LOOK_KEY_DEGREES = 5
const LOOK_FINE_KEY_DEGREES = 1
// The keys that turn the camera, as the page's arrows do: right and up are positive
const LOOK_KEYS: Record<string, [number, number]> = { a: [-1, 0], d: [1, 0], w: [0, 1], s: [0, -1] }
// A globe's zoom: the factor a key press gives, and how far a wheel's pixel of scroll goes (as e^-pixels)
const ZOOM_KEY_STEP = 1.15
const ZOOM_PER_WHEEL_PIXEL = 0.0015
// The seconds the end of a film counts down before the next film of the library starts
const UP_NEXT_S = 5
// How long the word that a long film was taken up where it was left stays, in ms
const RESUME_NOTICE_MS = 8000
// How long the stage says that a video was saved, or stopped, in ms; one that failed stays until it is closed
const SAVE_END_MS = 8000
// A menu of the transport keeps this far from the window's edges, in px, and is never shorter than the least
const MENU_MARGIN = 8
const MENU_LEAST_HEIGHT = 160
// The height the bar takes at the top of the window, with a margin, in px
const TOOLBAR_CLEAR = 68

const TRANSPORT_ON = 'bg-muted text-foreground'
// The transport folds by its own width, never the window's: the cards beside it take of it, and large text does. Short of
// room it has none for Keep beside all else: the film's length, the pace and the loop give it theirs while it stands, the
// film paused then and turned by hand
const YIELDS = '[@container(max-width:40rem)]:group-has-[[data-film-keep]]/transport:hidden'
// The chapter's name leaves first, then the skips and the next film, whose keys and double taps stay
const NAME_YIELDS = '[@container(max-width:40rem)]:hidden'
const SKIPS_YIELD = '[@container(max-width:34rem)]:hidden'
// Between two stacks of a small window: what the keys and the menus do too
const LAST_YIELDS = '[@container(max-width:22rem)]:hidden'
// Under 48rem the pace and the loop leave the row to the timeline standing under it and to the way back from a
// turned view too
const PACE_YIELDS = cn(YIELDS, LAST_YIELDS, '[@container(max-width:47.99rem)]:group-data-[tight]/transport:hidden')

// A time as a screen reader says it: "1 minute 16 seconds"
function spokenSeconds (seconds: number) {
  const whole = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  const said = `${rest} ${rest === 1 ? 'second' : 'seconds'}`
  return minutes > 0 ? `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} ${said}` : said
}
// The share of the track a second stands at, in percent
const shareOf = (second: number, duration: number) => duration > 0 ? Math.max(0, Math.min(100, second / duration * 100)) : 0
const rateLabel = (rate: number) => rate === 1 ? 'Normal' : `${rate}×`

// The sign of an action over the picture, for a key or a click on the picture: the transport's own buttons
// show their change themselves
type FlashKind = 'play' | 'pause' | 'back' | 'forward' | 'volume' | 'muted' | 'rate' | 'jump'
interface Flash { kind: FlashKind, text: string, count: number }
let showFlash: ((flash: Flash) => void) | null = null
let flashes = 0
function flash (kind: FlashKind, text = '') {
  showFlash?.({ kind, text, count: ++flashes })
}

// A jump names where it went and needs no sign
const FLASH_ICONS: Record<FlashKind, LucideIcon | null> = { play: Play, pause: Pause, back: ChevronsLeft, forward: ChevronsRight, volume: Volume2, muted: VolumeX, rate: Gauge, jump: null }

function CenterFlash () {
  const [shown, setShown] = useState<Flash | null>(null)
  useEffect(() => {
    showFlash = setShown
    return () => { showFlash = null }
  }, [])
  useEffect(() => {
    if (!shown) return
    const timer = window.setTimeout(() => setShown(null), FLASH_MS)
    return () => window.clearTimeout(timer)
  }, [shown])
  if (!shown) return null
  const Icon = FLASH_ICONS[shown.kind]
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
      <div key={shown.count} className="film-flash flex h-16 min-w-16 items-center justify-center gap-2 bg-background/75 px-4 text-foreground">
        {Icon && <Icon className="h-7 w-7" />}
        {shown.text && <span className="font-mono text-data tabular-nums">{shown.text}</span>}
      </div>
    </div>
  )
}

// The page's own keys that seek
const PAGE_SEEK_KEYS: Record<string, SeekKey> = {
  ArrowLeft: { by: -FILM_SEEK_STEP },
  ArrowRight: { by: FILM_SEEK_STEP },
  j: { by: -FILM_SEEK_LONG_STEP },
  l: { by: FILM_SEEK_LONG_STEP },
  ',': { frames: -1 },
  '.': { frames: 1 },
  Home: { to: 'start' },
  End: { to: 'end' }
}

function seekByKey (key: SeekKey, duration: number) {
  seekWith(key, duration)
  if ('by' in key) flash(key.by < 0 ? 'back' : 'forward', `${Math.abs(key.by)} s`)
  else if ('to' in key) flash('jump', clock(key.to === 'start' ? 0 : duration))
}

// The keys, as the shortcuts sheet lists them: one list, which the sheet draws and the page keeps
const SHORTCUTS: ShortcutGroup[] = [
  {
    group: 'Playback',
    keys: [
      { keys: ['Space', 'K'], does: 'Play or pause' },
      { keys: ['←', '→'], does: `Back or forward ${FILM_SEEK_STEP} s` },
      { keys: ['J', 'L'], does: `Back or forward ${FILM_SEEK_LONG_STEP} s` },
      { keys: [',', '.'], does: 'One frame back or forward' },
      { keys: ['0', '…', '9'], does: 'Jump to 0% … 90% of the film' },
      { keys: ['Home', 'End'], does: 'Start or end' },
      { keys: ['Shift', '←', '→'], does: 'Previous or next chapter of a reel' },
      { keys: ['<', '>'], does: 'Slower or faster' }
    ]
  },
  {
    group: 'Sound',
    keys: [
      { keys: ['M'], does: 'Mute or unmute' },
      { keys: ['↑', '↓'], does: 'Louder or quieter' }
    ]
  },
  {
    group: 'The film\'s camera, while it plays',
    keys: [
      { keys: ['W', 'A', 'S', 'D'], does: 'Turn the camera or a globe; or drag the film' },
      { keys: ['Shift'], does: 'With W A S D: a finer turn' },
      { keys: ['+', '-'], does: 'Zoom in or out; or pinch, or the wheel' },
      { keys: ['R'], does: 'Back to the film\'s own view' }
    ]
  },
  {
    group: 'Changing the film',
    keys: [
      { keys: ['T'], does: 'The timeline: see and change the film\'s keyframes' },
      { keys: ['I'], does: 'Keep the turned picture and the settings you moved, at this second' },
      { keys: ['Ctrl', 'Z'], does: 'Take back the last change of the film' },
      { keys: ['Ctrl', 'Shift', 'Z'], does: 'Put back the change you took back' }
    ]
  },
  {
    group: 'Keyframes on the timeline, picked or reached by Tab',
    keys: [
      { keys: ['←', '→'], does: 'Move the picked ones a frame; with Shift, ten frames' },
      { keys: ['Ctrl', '←', '→'], does: 'Go along the lane without moving them' },
      { keys: ['↑', '↓'], does: 'Go to the lane above or below' },
      { keys: ['Enter'], does: 'Pick this one alone and move the film to it' },
      // Space does it too, but a Mac keeps Cmd with it to itself
      { keys: ['Ctrl', 'Enter'], does: 'Pick this one too, or let it go' },
      { keys: ['Ctrl', '(click)'], does: 'Pick the one under the pointer too, or let it go' },
      { keys: ['Ctrl', 'C'], does: 'Copy the picked ones' },
      { keys: ['Ctrl', 'V'], does: 'Put the copied ones at the playhead' },
      { keys: ['Delete'], does: 'Take the picked ones out of the film' },
      { keys: ['Esc'], does: 'Let them go, or put back what you are dragging' },
      { keys: ['(click)'], does: 'On an empty place of a lane: let them go' },
      { keys: ['(right-click)'], does: 'While dragging: put it back' },
      { keys: ['+', '-'], does: 'Zoom the timeline' },
      { keys: ['Ctrl', '(wheel)'], does: 'Zoom the timeline, with the pointer over it' }
    ]
  },
  {
    group: 'Films',
    keys: [
      { keys: ['F'], does: 'Full screen; or double-click the film' },
      { keys: ['Shift', 'N'], does: 'Next film of the library' },
      { keys: ['Shift', 'P'], does: 'Previous film of the library' },
      { keys: ['/'], does: 'Find a film, a setting or a command' },
      { keys: ['Q'], does: 'Back to the scene' },
      { keys: ['?'], does: 'This list' }
    ]
  }
]

// Space and K play and pause, as in a video player, unless the focus is on a control that takes the key itself
function takesKeys (target: EventTarget | null) {
  return isTextEntry(target) ||
    (target instanceof Element && target.closest('button, a[href], summary, [role="slider"], [role="radio"], [role="switch"], [role="menu"]') !== null)
}

// The arrows, J, L, the comma, the full stop and the digits seek unless the focus is on a control that moves
// with them itself; a button does not, so they seek with the focus on Play
function takesSeekKeys (target: EventTarget | null) {
  return isTextEntry(target) ||
    (target instanceof Element && target.closest('[role="slider"], [role="radio"], [role="radiogroup"], [role="switch"], [role="menu"], select') !== null)
}

// A press back within this many seconds of a chapter's start goes to the chapter before, as a player's does
const CHAPTER_BACK_GRACE = 3

// The chapter of a reel before or after the one playing: its start is sought and its name flashed
function goChapter (step: 1 | -1) {
  const { facts, time } = useFilmStore.getState()
  const chapters = facts?.chapters ?? []
  if (chapters.length === 0) return
  let at = 0
  chapters.forEach((chapter, index) => { if (time >= chapter.start) at = index })
  const target = step > 0 ? at + 1 : Math.max(0, time - chapters[at].start > CHAPTER_BACK_GRACE ? at : at - 1)
  const chapter = chapters[target]
  if (!chapter) return
  seekFilm(chapter.start)
  flash('jump', chapter.name)
}

function nextRate (rate: number, step: 1 | -1) {
  const index = FILM_RATES.findIndex(choice => choice >= rate)
  return FILM_RATES[Math.max(0, Math.min(FILM_RATES.length - 1, (index < 0 ? FILM_RATES.length - 1 : index) + step))]
}

// The page's keys while a film is on show. A seek key held down repeats; a seek asked for while one runs takes
// its place. The keys that need no film (full screen, the list, the library) work while one loads
function usePlayerKeys (toggleFullscreen: () => void, openShortcuts: () => void, sheetOpen: RefObject<boolean>) {
  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || isTextEntry(event.target)) return
      // The keys' sheet stands over the film: the film waits until it is closed
      if (sheetOpen.current) return
      const key = event.key
      const take = () => event.preventDefault()
      if (key === '?') {
        take()
        openShortcuts()
        return
      }
      if (key.toLowerCase() === 'q' && !event.repeat) {
        take()
        useFilmStore.getState().setOpen(false)
        return
      }
      if (event.shiftKey && (key === 'N' || key === 'P')) {
        take()
        void openNeighbour(key === 'N' ? 1 : -1)
        return
      }
      if (key.toLowerCase() === 'f' && !event.repeat) {
        take()
        toggleFullscreen()
        return
      }
      if (key.toLowerCase() === 't' && !event.repeat) {
        take()
        const unfit = timelineUnfit(isFilmAlone())
        if (unfit) sayOverFilm(...unfit)
        else useTimelineStore.getState().setOpen(!useTimelineStore.getState().open)
        return
      }
      const state = useFilmStore.getState()
      if (state.saving) {
        // The film stands until its video is made: a key that would play, seek or change it says so
        const plays = key === ' ' || key.toLowerCase() === 'k'
        const moves = /^[0-9i]$/i.test(key) || (key.length === 1 ? key.toLowerCase() : key) in PAGE_SEEK_KEYS
        if (plays ? takesKeys(event.target) : !moves || takesSeekKeys(event.target)) return
        take()
        if (!event.repeat) sayOverFilm(SAVING_HOLDS)
        return
      }
      if (state.status !== 'ready' || state.waiting) return
      const duration = state.facts?.duration ?? 0
      if (key.toLowerCase() === 'i' && !event.repeat) {
        take()
        void keepHere()
        return
      }
      if (key.toLowerCase() === 'm' && !event.repeat) {
        if (state.sound === 'none') return
        take()
        const muting = state.sound === 'on'
        toggleMuted()
        flash(muting ? 'muted' : 'volume', muting ? '' : `${Math.round(state.volume * 100)}%`)
        return
      }
      if (key === '<' || key === '>') {
        take()
        const rate = nextRate(state.rate, key === '>' ? 1 : -1)
        setFilmRate(rate)
        flash('rate', `${rate}×`)
        return
      }
      if (/^[0-9]$/.test(key)) {
        if (takesSeekKeys(event.target)) return
        take()
        seekFilm(duration * Number(key) / 10)
        flash('jump', clock(duration * Number(key) / 10))
        return
      }
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        if (state.sound === 'none' || takesSeekKeys(event.target)) return
        take()
        // Louder from a muted sound turns it on where it was; quieter leaves it muted
        if (key === 'ArrowDown' && state.sound !== 'on') {
          flash('muted')
          return
        }
        const level = Math.round(Math.max(0, Math.min(1, state.volume + (key === 'ArrowUp' ? VOLUME_STEP : -VOLUME_STEP))) * 100) / 100
        setFilmVolume(level)
        flash(level === 0 ? 'muted' : 'volume', `${Math.round(level * 100)}%`)
        return
      }
      // The camera zooms, the film playing or paused
      if ((key === '+' || key === '=' || key === '-' || key === '_') && state.zooms && state.saving === null) {
        take()
        zoomFilm(key === '-' || key === '_' ? 1 / ZOOM_KEY_STEP : ZOOM_KEY_STEP)
        releaseLook()
        return
      }
      // The camera of a film turns, and goes back to the film's a moment after the last key while it plays;
      // a paused frame keeps the turn and is drawn again through it (createLivePlayer)
      const turn = LOOK_KEYS[key.toLowerCase()]
      if (((turn && state.looks) || (key.toLowerCase() === 'r' && (state.looks || state.zooms))) && state.saving === null) {
        take()
        if (turn) {
          const degrees = event.shiftKey ? LOOK_FINE_KEY_DEGREES : LOOK_KEY_DEGREES
          turnFilm(turn[0] * degrees * filmUpright(), turn[1] * degrees)
          releaseLook()
        } else {
          releaseLook(true)
        }
        return
      }
      if (event.shiftKey && (key === 'ArrowLeft' || key === 'ArrowRight') && (state.facts?.chapters.length ?? 0) > 0) {
        if (takesSeekKeys(event.target)) return
        take()
        goChapter(key === 'ArrowRight' ? 1 : -1)
        return
      }
      const seek = PAGE_SEEK_KEYS[key.length === 1 ? key.toLowerCase() : key]
      if (seek) {
        if (takesSeekKeys(event.target)) return
        take()
        seekByKey(seek, duration)
        return
      }
      if (event.repeat || (key !== ' ' && key.toLowerCase() !== 'k')) return
      if (takesKeys(event.target)) return
      take()
      togglePlaying()
      flash(state.playing ? 'pause' : 'play')
    }
    window.addEventListener('keydown', keyDown)
    return () => window.removeEventListener('keydown', keyDown)
  }, [toggleFullscreen, openShortcuts, sheetOpen])
}

// The film's name in the tab's title, and the system's media keys and controls (a keyboard's play key, the
// lock screen, a headset) on the player, for as long as a film is on show
function useMediaSession () {
  const playing = useFilmStore(state => state.playing)
  const title = useFilmStore(titleInHand)

  useEffect(() => {
    const before = document.title
    if (title) document.title = `${title} · Films`
    return () => { document.title = before }
  }, [title])

  useEffect(() => {
    if (!title || !('mediaSession' in navigator)) return
    const session = navigator.mediaSession
    session.metadata = new MediaMetadata({ title, artist: 'Films' })
    const handlers: [MediaSessionAction, MediaSessionActionHandler][] = [
      ['play', () => { if (!useFilmStore.getState().playing) togglePlaying() }],
      ['pause', () => { if (useFilmStore.getState().playing) togglePlaying() }],
      ['seekbackward', details => seekFilmBy(-(details.seekOffset ?? FILM_SEEK_STEP))],
      ['seekforward', details => seekFilmBy(details.seekOffset ?? FILM_SEEK_STEP)],
      ['seekto', details => { if (details.seekTime !== undefined) seekFilm(details.seekTime) }],
      ['previoustrack', () => { void openNeighbour(-1) }],
      ['nexttrack', () => { void openNeighbour(1) }]
    ]
    for (const [action, handler] of handlers) {
      try {
        session.setActionHandler(action, handler)
      } catch {
        // An action this browser does not know
      }
    }
    return () => {
      session.metadata = null
      for (const [action] of handlers) {
        try {
          session.setActionHandler(action, null)
        } catch {
          // As above
        }
      }
    }
  }, [title])

  useEffect(() => {
    if ('mediaSession' in navigator) navigator.mediaSession.playbackState = playing ? 'playing' : 'paused'
  }, [playing])
}

// The stage in full screen, and the way in and out of it
function useFullscreen (stage: RefObject<HTMLDivElement>) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const change = () => setOn(stage.current !== null && document.fullscreenElement === stage.current)
    document.addEventListener('fullscreenchange', change)
    return () => document.removeEventListener('fullscreenchange', change)
  }, [stage])
  const toggle = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
    else void stage.current?.requestFullscreen().catch(() => {})
  }, [stage])
  return [on, toggle] as const
}

// How far the player's own controls reach up from the window's foot, the transport and the timeline under it, where the
// deck's floating cards end (--dock-foot, deck/card.tsx): none lies over Play, the time, Keep or the lanes. Whatever of
// them takes another height, the frame over them does too
function usePlayerFoot (transport: RefObject<HTMLElement>, frame: RefObject<HTMLElement>, stands: boolean) {
  useLayoutEffect(() => {
    const [controls, picture] = [transport.current, frame.current]
    if (!stands || !controls || !picture) return
    const root = document.documentElement.style
    const place = () => root.setProperty('--dock-foot', `${Math.round(window.innerHeight - controls.getBoundingClientRect().top)}px`)
    place()
    // At the next frame: the cards take another height by it, and their own are watched too
    let asked = 0
    const watch = new ResizeObserver(() => {
      cancelAnimationFrame(asked)
      asked = requestAnimationFrame(place)
    })
    watch.observe(controls)
    watch.observe(picture)
    return () => {
      cancelAnimationFrame(asked)
      watch.disconnect()
      root.removeProperty('--dock-foot')
    }
  }, [transport, frame, stands])
}

const canFullscreen = typeof document !== 'undefined' && document.fullscreenEnabled
// The film has the screen, not the page with its panel and its cards
const isFilmAlone = () => document.fullscreenElement !== null && document.fullscreenElement !== document.documentElement

// The time shown and the film's length, in its own leaf: it changes as the film plays. A press shows the time
// left instead; tenths only while the film stands, where a frame step must read
function TimeReadout () {
  const time = useFilmStore(state => state.time)
  const duration = useFilmStore(state => state.facts?.duration ?? 0)
  // Tenths while the film stands somewhere a frame step reads them; not at its end
  const tenths = useFilmStore(state => !state.playing && !state.ended)
  const [left, setLeft] = useState(false)
  const shown = left ? `−${clock(Math.max(0, duration - time), tenths)}` : clock(time, tenths)
  return (
    <button
      type="button"
      aria-label={`${left ? 'Time left' : 'Time played'}: ${shown} of ${clock(duration)}. Press for ${left ? 'time played' : 'time left'}`}
      title={left ? 'Show time played' : 'Show time left'}
      onClick={() => setLeft(!left)}
      className="h-6 shrink-0 px-1 font-mono text-data tabular-nums text-foreground [@media(pointer:coarse)]:h-11"
    >
      {shown}<span className={cn('text-subtle-foreground', YIELDS)}> / {clock(duration)}</span>
    </button>
  )
}

function chapterAt (chapters: { name: string, start: number }[], second: number) {
  let name = ''
  for (const chapter of chapters) {
    if (second < chapter.start) break
    name = chapter.name
  }
  return name
}

const NO_CHAPTERS: { name: string, start: number }[] = []

// Where the film is and where it can go: a click on the track seeks there and a drag along it scrubs, the film
// following the pointer and held still until it is let go (scrubFilm); a finger only after a sideways slop or
// a tap, and the keys of a slider while it has the focus. A reel's clips cut the track into chapters, named
// under the pointer. A seek steps the frames from the nearest copy of the film before it (film_live.ts): one
// that has more of them to step shows on the line under the track how much is done, and the frame stays until
// the new one is there
function Timeline () {
  const time = useFilmStore(state => state.time)
  const duration = useFilmStore(state => state.facts?.duration ?? 0)
  const chapters = useFilmStore(state => state.facts?.chapters ?? NO_CHAPTERS)
  const seekTo = useFilmStore(state => state.seekTo)
  const seekDone = useFilmStore(state => state.seekDone)
  // Nothing to seek while a film loads, its player is made or its video is saved: the track stays, idle
  const waiting = useFilmStore(state => state.waiting || state.status !== 'ready' || state.saving !== null)
  const track = useRef<HTMLDivElement>(null)
  // The second under a pointer that drags, and under one that only hovers
  const [scrub, setScrub] = useState<number | null>(null)
  const [hover, setHover] = useState<number | null>(null)
  // A finger that landed and has not yet shown which way it goes
  const touch = useRef<{ id: number, x: number, y: number } | null>(null)

  const secondAt = (clientX: number) => {
    const box = track.current?.getBoundingClientRect()
    if (!box || box.width === 0) return 0
    return Math.max(0, Math.min(1, (clientX - box.left) / box.width)) * duration
  }
  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId)
    const second = secondAt(event.clientX)
    setScrub(second)
    scrubFilm(second)
  }
  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (waiting || event.button !== 0) return
    if (event.pointerType === 'touch') {
      touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      return
    }
    event.preventDefault()
    event.currentTarget.focus()
    startDrag(event)
  }
  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const landed = touch.current
    if (landed && landed.id === event.pointerId && scrub === null) {
      const dx = Math.abs(event.clientX - landed.x)
      const dy = Math.abs(event.clientY - landed.y)
      if (dy > TOUCH_SLOP && dy >= dx) touch.current = null
      else if (dx > TOUCH_SLOP) {
        touch.current = null
        startDrag(event)
      }
      return
    }
    if (scrub !== null) {
      const second = secondAt(event.clientX)
      setScrub(second)
      scrubFilm(second)
    } else if (event.pointerType === 'mouse' && !waiting) setHover(secondAt(event.clientX))
  }
  const onPointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    const landed = touch.current
    touch.current = null
    if (scrub !== null) {
      endScrub(secondAt(event.clientX))
      setScrub(null)
    } else if (landed && landed.id === event.pointerId) {
      // A tap seeks where it fell
      seekFilm(secondAt(event.clientX))
    }
  }
  const onPointerCancel = () => {
    touch.current = null
    if (scrub !== null) endScrub(null)
    setScrub(null)
  }
  const onKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.altKey || event.metaKey || waiting) return
    // Space and K play and pause here too, as on the page
    if (!event.repeat && (event.key === ' ' || event.key.toLowerCase() === 'k')) {
      event.preventDefault()
      togglePlaying()
      return
    }
    const key = SLIDER_SEEK_KEYS[event.key]
    if (!key) return
    event.preventDefault()
    seekByKey(key, duration)
  }

  const shown = scrub ?? time
  const share = shareOf(shown, duration)
  const label = scrub ?? hover
  const labelChapter = label !== null ? chapterAt(chapters, label) : ''
  const nowChapter = chapterAt(chapters, shown)
  return (
    <div
      ref={track}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration * 10) / 10}
      aria-valuenow={Math.round(shown * 10) / 10}
      aria-valuetext={`${spokenSeconds(shown)} of ${spokenSeconds(duration)}${nowChapter ? `, chapter: ${nowChapter}` : ''}${seekTo !== null ? ', seeking' : ''}`}
      aria-disabled={waiting || undefined}
      aria-keyshortcuts="ArrowLeft ArrowRight PageUp PageDown Home End , ."
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      // A finger is first held by what it landed on; that losing it to the bar ends nothing
      onLostPointerCapture={event => { if (event.target === event.currentTarget) setScrub(null) }}
      onPointerLeave={() => setHover(null)}
      onKeyDown={onKeyDown}
      style={{ '--seek-line': '14px' } as CSSProperties}
      className={cn('seek-bar relative h-7 min-w-0 touch-pan-y select-none outline-none [@media(pointer:coarse)]:h-9', waiting ? 'cursor-default' : 'cursor-pointer')}
    >
      <span aria-hidden="true" className="seek-track absolute inset-x-0 rounded-full bg-muted" />
      {hover !== null && scrub === null && (
        // Where a press would seek to, up to the pointer
        <span aria-hidden="true" className="seek-fill absolute inset-x-0 rounded-full bg-muted" style={{ clipPath: `inset(0 ${100 - shareOf(hover, duration)}% 0 0)` }} />
      )}
      <span aria-hidden="true" className="seek-fill absolute inset-x-0 rounded-full bg-now" style={{ clipPath: `inset(0 ${100 - share}% 0 0)` }} />
      {chapters.filter(chapter => chapter.start > 0.01 && chapter.start < duration - 0.01).map(chapter => (
        <span key={chapter.start} aria-hidden="true" className="seek-cut absolute z-[1] w-[3px] -translate-x-1/2 bg-card" style={{ left: `${shareOf(chapter.start, duration)}%` }} />
      ))}
      {seekTo !== null && (
        // How much of the frames before the sought one are stepped
        <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-0.5 bg-muted">
          <span className="seek-done absolute inset-y-0 left-0 bg-foreground/70" style={{ width: `${Math.round(seekDone * 100)}%` }} />
        </span>
      )}
      {!waiting && (
        <span aria-hidden="true" className="seek-thumb absolute z-[2] h-3 w-3 -translate-x-1/2 rounded-full bg-now ring-2 ring-card" style={{ left: `${share}%` }} />
      )}
      {label !== null && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute bottom-full z-[3] mb-1 -translate-x-1/2 whitespace-nowrap border border-input bg-card px-1.5 py-0.5 font-mono text-data tabular-nums text-foreground"
          style={{ left: `clamp(3rem, ${shareOf(label, duration)}%, calc(100% - 3rem))` }}
        >
          {labelChapter && <span className="text-foreground">{labelChapter} · </span>}
          {clock(label, true)}
        </span>
      )}
      <span role="status" className="sr-only">{seekTo !== null ? `Seeking to ${spokenSeconds(seekTo)}` : ''}</span>
    </div>
  )
}

interface TransportButtonProps extends Pick<ButtonProps, 'variant' | 'aria-expanded' | 'aria-controls'> {
  // The one that plays and pauses, which the focus goes to from a button over the picture that goes (GoingButton)
  'data-film-play'?: ''
  label: string
  // The key, as aria-keyshortcuts writes it, and as the tooltip shows it
  keys?: string
  shown?: string
  onClick: () => void
  // Why it does nothing now; empty where it works
  blocked?: string
  on?: boolean
  pressed?: boolean
  className?: string
  children: ReactNode
}

function TransportButton ({ label, keys, shown, onClick, blocked = '', on, pressed, variant = 'ghost', className, children, ...rest }: TransportButtonProps) {
  return (
    <Button
      {...rest}
      variant={variant}
      size="icon-lg"
      aria-label={label}
      aria-keyshortcuts={keys}
      aria-pressed={pressed}
      title={blocked || (shown ? `${label} (${shown})` : label)}
      aria-disabled={blocked !== '' || undefined}
      onClick={blocked ? () => sayOverFilm(blocked) : onClick}
      className={cn(variant === 'ghost' && 'text-foreground', on && TRANSPORT_ON, className)}
    >
      {children}
    </Button>
  )
}

// A step back or forward: the turning arrow with its seconds inside, as players draw it. The number is a
// part of the drawing, 8 px in a 20 px icon, and no size of the type
function SkipIcon ({ forward, seconds }: { forward: boolean, seconds: number }) {
  const Icon = forward ? RotateCw : RotateCcw
  return (
    <span aria-hidden="true" className="relative flex h-5 w-5 items-center justify-center">
      {/* Over the size a button gives its icons */}
      <Icon className="absolute inset-0 !size-5" strokeWidth={1.75} />
      <span className="relative pt-px text-[8px] font-bold leading-none">{seconds}</span>
    </span>
  )
}

// The sound's switch and loudness, in their own leaf, for a film that has a sound. A sound the browser held
// muted, since the person had not touched the page yet, asks to be turned on with a solid fill. The loudness
// slider is for a pointer that hovers: a phone's loudness is its buttons
function SoundControl () {
  const sound = useFilmStore(state => state.sound)
  const volume = useFilmStore(state => state.volume)
  if (sound === 'none') return null
  const silent = sound !== 'on' || volume === 0
  const label = sound === 'blocked' ? 'Turn the sound on' : sound === 'on' ? 'Mute' : 'Unmute'
  const Icon = silent ? VolumeX : volume < 0.5 ? Volume1 : Volume2
  const level = silent ? 0 : Math.round(volume * 100)
  return (
    <div className="flex shrink-0 items-center">
      <TransportButton
        label={label}
        keys="M"
        shown="M"
        pressed={sound !== 'on'}
        onClick={toggleMuted}
        variant={sound === 'blocked' ? 'default' : 'ghost'}
      >
        <Icon aria-hidden="true" />
      </TransportButton>
      <Slider
        value={[level]}
        min={0}
        max={100}
        step={1}
        onValueChange={([value]) => setFilmVolume(value / 100)}
        thumbLabel="Volume"
        thumbValueText={`${level}%`}
        thumbKeyShortcuts="ArrowUp ArrowDown"
        trackHeight="h-1"
        thumbSize="h-3 w-3"
        className="ml-1 mr-2 h-6 w-16 [@media(pointer:coarse)]:hidden"
      />
    </div>
  )
}

interface MenuChoice {
  key: string
  label: string
  // Quiet words at the row's end: a chapter's time
  aside?: string
  checked: boolean
  choose: () => void
}

interface TransportMenuProps {
  // What the button says to a screen reader, and its tooltip
  label: string
  title: string
  keys?: string
  heading: string
  choices: MenuChoice[]
  // The button's own face, and whether it stands lit
  face: ReactNode
  lit: boolean
  className?: string
  menuClassName?: string
}

// A button of the transport that opens a menu of choices above it, one of them checked: the pace, a reel's
// chapter. The arrows move through them, Escape and Tab close it, a press outside does too
function TransportMenu ({ label, title, keys, heading, choices, face, lit, className, menuClassName }: TransportMenuProps) {
  const [open, setOpen] = useState(false)
  const menuId = useId()
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    // The menu fits the room above its button and stays inside the window, on a phone too
    const list = menu.current
    const face = button.current
    if (list && face) {
      // Out of full screen the scene's toolbar stands over the stage's top
      const clear = document.fullscreenElement ? MENU_MARGIN : TOOLBAR_CLEAR
      list.style.maxHeight = `${Math.max(MENU_LEAST_HEIGHT, face.getBoundingClientRect().top - clear)}px`
      const box = list.getBoundingClientRect()
      const over = Math.max(0, box.right - (window.innerWidth - MENU_MARGIN)) - Math.max(0, MENU_MARGIN - box.left)
      if (over !== 0) list.style.translate = `${-over}px 0`
    }
    const checked = menu.current?.querySelector<HTMLElement>('[aria-checked="true"]')
    checked?.focus()
    checked?.scrollIntoView({ block: 'nearest' })
  }, [open])
  useOutsidePress(open, target => Boolean(menu.current?.contains(target) || button.current?.contains(target)), () => setOpen(false))

  const close = (refocus: boolean) => {
    setOpen(false)
    if (refocus) button.current?.focus()
  }
  const onMenuKey = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const items = [...(menu.current?.querySelectorAll<HTMLElement>('[role="menuitemradio"]') ?? [])]
    const at = items.indexOf(document.activeElement as HTMLElement)
    const go = (index: number) => items[(index + items.length) % items.length]?.focus()
    switch (event.key) {
    case 'ArrowDown': go(at + 1); break
    case 'ArrowUp': go(at - 1); break
    case 'Home': go(0); break
    case 'End': go(items.length - 1); break
    case 'Escape': close(true); break
    case 'Tab': close(false); return
    default: return
    }
    event.preventDefault()
    event.stopPropagation()
  }

  return (
    <div className={cn('relative shrink-0', className)}>
      <Button
        ref={button}
        variant="ghost"
        size="lg"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        aria-keyshortcuts={keys}
        title={title}
        onClick={() => setOpen(!open)}
        className={cn('min-w-9 max-w-full px-2 font-mono text-data tabular-nums text-foreground', (open || lit) && TRANSPORT_ON)}
      >
        {face}
      </Button>
      {open && (
        <div
          ref={menu}
          id={menuId}
          role="menu"
          aria-label={heading}
          onKeyDown={onMenuKey}
          className={cn('absolute bottom-full z-20 mb-2 flex flex-col overflow-y-auto', MENU, menuClassName)}
        >
          <p aria-hidden="true" className="px-2 pb-1 pt-0.5 text-micro font-medium text-muted-foreground">{heading}</p>
          {choices.map(choice => (
            <button
              key={choice.key}
              type="button"
              role="menuitemradio"
              aria-checked={choice.checked}
              tabIndex={-1}
              onClick={() => {
                choice.choose()
                close(true)
              }}
              className={cn(MENU_ITEM, 'shrink-0 pl-1.5 pr-4 font-mono text-data tabular-nums')}
            >
              {/* The check in its column, as every list of choices marks the one that holds (PopMenu) */}
              <span aria-hidden="true" className="flex w-4 shrink-0 justify-center">{choice.checked && <Check className="h-3.5 w-3.5" strokeWidth={2.25} />}</span>
              {choice.aside !== undefined && <span className="w-10 shrink-0 text-muted-foreground">{choice.aside}</span>}
              <span className="min-w-0 flex-1 truncate">{choice.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// The pace, film seconds a clock second
function SpeedMenu () {
  const rate = useFilmStore(state => state.rate)
  const choices = [...FILM_RATES].reverse().map(choice => ({
    key: String(choice),
    label: rateLabel(choice),
    checked: choice === rate,
    choose: () => setFilmRate(choice)
  }))
  return (
    <TransportMenu
      label={`Speed: ${rateLabel(rate)}`}
      title="Speed (< >)"
      keys="Shift+Period Shift+Comma"
      heading="Speed"
      choices={choices}
      face={`${rate}×`}
      lit={rate !== 1}
      className={PACE_YIELDS}
      menuClassName="right-0 w-32"
    />
  )
}

// A reel's chapter playing, named in the transport, and its chapters to go to: the way a viewer finds where
// they are in a long reel. Only the chapter's index changes it, not every tick of the time
function ChapterMenu () {
  const chapters = useFilmStore(state => state.facts?.chapters ?? NO_CHAPTERS)
  const playing = useFilmStore(state => {
    const list = state.facts?.chapters ?? NO_CHAPTERS
    let index = 0
    list.forEach((chapter, at) => { if (state.time >= chapter.start) index = at })
    return index
  })
  if (chapters.length === 0) return null
  const now = chapters[playing]
  const choices = chapters.map((chapter, index) => ({
    key: String(chapter.start),
    label: chapter.name,
    aside: clock(chapter.start),
    checked: index === playing,
    choose: () => seekFilm(chapter.start)
  }))
  return (
    <TransportMenu
      label={`Chapter ${playing + 1} of ${chapters.length}: ${now.name}`}
      title="Chapters (Shift+← Shift+→)"
      keys="Shift+ArrowLeft Shift+ArrowRight"
      heading="Chapters"
      choices={choices}
      face={<span className="truncate"><span className="text-muted-foreground">{playing + 1}/{chapters.length}</span><span className={NAME_YIELDS}> {now.name}</span></span>}
      lit={false}
      className="min-w-0"
      menuClassName="left-0 w-72"
    />
  )
}

function LoopButton () {
  const loop = useFilmStore(state => state.loop)
  return (
    <TransportButton label="Loop" pressed={loop} on={loop} onClick={toggleLoop} className={PACE_YIELDS}>
      <Repeat aria-hidden="true" />
    </TransportButton>
  )
}

// Opens and closes the timeline's dock under the transport, and shows it open. A leaf
const TIMELINE_ID = 'film-timeline'
function TimelineButton () {
  const open = useTimelineStore(state => state.open)
  return (
    <TransportButton
      label="Timeline"
      keys="T"
      shown="T"
      aria-expanded={open}
      aria-controls={open ? TIMELINE_ID : undefined}
      on={open}
      onClick={() => useTimelineStore.getState().setOpen(!open)}
    >
      <ChartGantt aria-hidden="true" />
    </TransportButton>
  )
}

// The timeline's dock (film_timeline.tsx), a chunk of its own fetched the first time it opens. It stands
// under the transport, so the picture gives it its height; on a narrow screen it takes the card's place instead, and
// is the one that yields where the window is short
const FilmTimelineChunk = lazy(loadFilmTimeline)
function TimelineDock () {
  return <div id={TIMELINE_ID} className="contents"><Suspense fallback={<TimelineLoading />}><FilmTimelineChunk /></Suspense></div>
}

// The dock's frame and name while its chunk comes, as tall as it will stand, and the ring once that takes a while
function TimelineLoading () {
  const late = useLate(true)
  const { lanes, spans } = dockRows(filmSource())
  return (
    <section aria-label="Timeline" className={DOCK}>
      <header className={DOCK_HEADER}>
        <div className={DOCK_ROWS}>
          <div className={DOCK_ROW}><h2 className="sr-only">Timeline</h2></div>
          <div className={DOCK_ROW} />
        </div>
        <p role="status" className={cn(DOCK_LINE, 'text-muted-foreground')}>{late && <><Spinner className="h-3 w-3" />Loading the timeline…</>}</p>
      </header>
      <div className={DOCK_LANES}>
        <div className={DOCK_LEAST}>
          <div className={DOCK_LANE} />
          {Array.from({ length: spans }, (_, row) => <div key={`span ${row}`} className={DOCK_SPAN} />)}
          {Array.from({ length: lanes }, (_, row) => <div key={row} className={DOCK_LANE} />)}
        </div>
      </div>
    </section>
  )
}

// Puts a globe the viewer turned or zoomed back as the film draws it: a finger's R
function ResetViewButton () {
  const shown = useFilmStore(state => state.zooms && state.turned)
  if (!shown) return null
  return (
    <TransportButton label="Back to the film's own view" keys="R" shown="R" onClick={() => releaseLook(true)}>
      <LocateFixed aria-hidden="true" />
    </TransportButton>
  )
}

// The next film of the library, for a film of the library that has one
function NextFilmButton () {
  useFilmStore(state => state.entry)
  const saving = useFilmStore(state => state.saving !== null)
  const next = libraryNeighbour(1)
  if (!next) return null
  return (
    <TransportButton label={`Next film: ${next.title}`} keys="Shift+N" shown="Shift+N" blocked={saving ? SAVING_HOLDS : ''} onClick={() => { void openNeighbour(1) }} className={SKIPS_YIELD}>
      <SkipForward aria-hidden="true" />
    </TransportButton>
  )
}

interface TransportProps {
  fullscreen: boolean
  hidden: boolean
  onFullscreen: () => void
  onShortcuts: () => void
  transportRef: RefObject<HTMLDivElement>
}

function Transport ({ fullscreen, hidden, onFullscreen, onShortcuts, transportRef }: TransportProps) {
  // A save holds the film: it shows as standing, and nothing moves it until the save ends
  const playing = useFilmStore(state => state.playing && state.saving === null)
  const ended = useFilmStore(state => state.ended)
  const blocked = useFilmStore(state => state.saving !== null
    ? SAVING_HOLDS
    : state.status === 'failed' ? 'The film did not load' : state.waiting || state.status !== 'ready' ? 'Waiting for the film to load' : '')
  const label = playing ? 'Pause' : ended ? 'Play again' : 'Play'
  const timelineFits = useTimelineFits(fullscreen)
  const timelineShown = useTimelineShown(fullscreen)
  // One axis of time: with the timeline open its ruler is the film's, which seeks as the bar does and shows a second over
  // its keyframes, so the bar leaves. A reel has no ruler
  const reel = useFilmStore(state => state.facts?.kind === 'reel')
  const rules = timelineShown && !reel
  const turned = useFilmStore(state => state.zooms && state.turned)
  return (
    <div
      ref={transportRef}
      className={cn(
        'z-10 flex shrink-0 flex-col px-3 pb-1.5 [container-type:inline-size] transition-opacity duration-300 motion-reduce:transition-none',
        fullscreen
          ? 'absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/70 to-transparent pt-10'
          : 'border-t border-input bg-card pt-1',
        hidden && 'pointer-events-none opacity-0'
      )}
    >
      {!rules && <Timeline />}
      <div data-tight={timelineShown || turned ? '' : undefined} className="group/transport flex h-10 items-center gap-1 [@media(pointer:coarse)]:h-12">
        <TransportButton data-film-play="" label={label} keys="Space" shown="Space" blocked={blocked} onClick={togglePlaying} variant="outline">
          {playing
            ? <Pause aria-hidden="true" />
            : ended ? <RotateCcw aria-hidden="true" /> : <Play aria-hidden="true" />}
        </TransportButton>
        <TransportButton label={`Back ${FILM_SEEK_STEP} seconds`} keys="ArrowLeft" shown="←" blocked={blocked} onClick={() => seekFilmBy(-FILM_SEEK_STEP)} className={SKIPS_YIELD}>
          <SkipIcon forward={false} seconds={FILM_SEEK_STEP} />
        </TransportButton>
        <TransportButton label={`Forward ${FILM_SEEK_STEP} seconds`} keys="ArrowRight" shown="→" blocked={blocked} onClick={() => seekFilmBy(FILM_SEEK_STEP)} className={SKIPS_YIELD}>
          <SkipIcon forward seconds={FILM_SEEK_STEP} />
        </TransportButton>
        <NextFilmButton />
        <SoundControl />
        <TimeReadout />
        <ChapterMenu />
        <span className="min-w-0 flex-1" />
        <TransportKeep fullscreen={fullscreen} />
        <ResetViewButton />
        <SpeedMenu />
        <LoopButton />
        {timelineFits && <TimelineButton />}
        <TransportButton label="Keyboard shortcuts" keys="Shift+Slash" shown="?" onClick={onShortcuts} className={cn('[@media(pointer:coarse)]:hidden', LAST_YIELDS)}>
          <Keyboard aria-hidden="true" />
        </TransportButton>
        {canFullscreen && (
          <TransportButton label={fullscreen ? 'Exit full screen' : 'Full screen'} keys="F" shown="F" onClick={onFullscreen}>
            {fullscreen ? <Minimize aria-hidden="true" /> : <Maximize aria-hidden="true" />}
          </TransportButton>
        )}
      </div>
    </div>
  )
}

// The newborn's past a film's field is carried through before its first frame (filmPast in film_render.ts),
// minutes in a corner of the knobs: read WAIT_READ_MS apart while the stage waits, in the words of the line the
// page shows over its own scene (scene_waits.tsx), and spoken at each quarter of it, not at every change
function useFilmPast (waiting: boolean) {
  const [told, setTold] = useState({ words: '', quarter: 0, spoken: '' })
  useEffect(() => {
    if (!waiting) return
    const timer = window.setInterval(() => {
      const { left, seconds } = filmPast
      const words = left > 0 ? pastWords(left, seconds) : ''
      const quarter = Math.ceil(left * 4)
      setTold(old => old.words === words && old.quarter === quarter
        ? old
        : { words, quarter, spoken: quarter === old.quarter ? old.spoken : words && pastWords(left, seconds, true) })
    }, WAIT_READ_MS)
    return () => {
      window.clearInterval(timer)
      setTold({ words: '', quarter: 0, spoken: '' })
    }
  }, [waiting])
  return told
}

// The wait for the driver over a picture that stands: a setting moved over the film, or a change made to it, shows once
// its programs are there, and the film goes on without it till then. The timeline under the picture says it in its own
// line (DockLine), so then nothing is drawn here. A screen reader hears that it is prepared and that the film is ready,
// that of a film's first picture too, never the count
function FilmWaitLine ({ fullscreen }: { fullscreen: boolean }) {
  const wait = useFilmWait()
  // A reel's timeline has no such line
  const inTimeline = useFilmStore(state => state.facts?.kind === 'film')
  const told = useTimelineShown(fullscreen) && inTimeline
  const pictured = useFilmStore(state => state.status === 'ready' && !state.waiting)
  const saving = useFilmStore(state => state.saving !== null)
  const late = useLate(wait !== null && !saving)
  const what = late && wait ? wait.what : ''
  const [spoken, setSpoken] = useState('')
  const waited = useRef(false)
  useEffect(() => {
    if (what) {
      waited.current = true
      // With no picture the stage says it itself (StageMessage)
      setSpoken(pictured ? `Preparing ${what}` : '')
      return
    }
    if (!waited.current || !pictured) return
    waited.current = false
    setSpoken('The film is ready')
    const timer = window.setTimeout(() => setSpoken(''), READY_SPOKEN_MS)
    return () => window.clearTimeout(timer)
  }, [what, pictured])
  return (
    <>
      {what && pictured && wait && !told && (
        <p aria-hidden="true" data-film-wait="" className="flex max-w-full items-center gap-2 bg-background/85 px-3 py-1.5 text-label tabular-nums text-foreground">
          <Spinner />
          <span className="min-w-0 break-words">Preparing {what}… {wait.words}</span>
        </p>
      )}
      <p role="status" className="sr-only">{spoken}</p>
    </>
  )
}

// The way from the stage to the library's search, whose card may be put away or behind full screen
function goToLibrary () {
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {})
  useWorkspace.getState().show(FILMS_CARD)
  let tries = 0
  const reach = () => {
    const search = document.getElementById(LIBRARY_SEARCH_ID)
    if (search && !isFilmAlone()) search.focus()
    else if (++tries < 60) requestAnimationFrame(reach)
  }
  requestAnimationFrame(reach)
}

// What the stage says while it has no picture: how to bring a film, why one could not play, or that it is
// coming, with how many of its programs the driver has made while it waits for them (film_wait.ts), and how much of its
// field's past is left while that runs
function StageMessage () {
  const status = useFilmStore(state => state.status)
  const problem = useFilmStore(state => state.problem)
  const needs = useFilmStore(state => state.needs)
  const tries = useFilmStore(state => state.tries)
  const waiting = useFilmStore(state => state.waiting)
  // A film on its way before it is read (opening) is prepared too, but over a film still playing, where the
  // badge at the top says it (OpeningBadge)
  const opening = useFilmStore(state => state.opening !== null)
  const preparing = status === 'loading' || (status === 'ready' && waiting) || (opening && status !== 'ready')
  const past = useFilmPast(preparing)
  const wait = useFilmWait()

  if (preparing) {
    return (
      <p className="flex items-center gap-2 text-label tabular-nums text-muted-foreground">
        <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin text-foreground motion-reduce:animate-none" />
        <span aria-hidden="true" data-film-wait="">{past.words || `Preparing the film…${wait ? ` ${wait.words}` : ''}`}</span>
        <span role="status" className="sr-only">{past.spoken || 'Preparing the film…'}</span>
      </p>
    )
  }
  if (status === 'failed') {
    return (
      <div role="alert" data-film-failed="" className="pointer-events-auto flex max-w-xl flex-col items-center gap-3 text-center">
        <p className="font-heading text-title font-medium text-foreground">{needs.length > 0 ? 'The film needs more files' : 'The film did not load'}</p>
        <pre className="max-h-[40vh] overflow-auto whitespace-pre-wrap text-left text-label leading-5 text-foreground">{problem}</pre>
        <div className="flex flex-wrap justify-center gap-2">
          {tries > 0 && (
            <Button variant="outline" onClick={() => { if (tries > 1) window.location.reload(); else retryFilm() }}>
              <RotateCcw aria-hidden="true" />
              {tries > 1 ? 'Reload the page' : 'Try again'}
            </Button>
          )}
          <Button variant="outline" onClick={pickFiles}>
            <FolderOpen aria-hidden="true" />
            {needs.length > 0 ? 'Open the missing files' : 'Open a film file'}
          </Button>
          <Button variant="outline" onClick={goToLibrary}>
            <Search aria-hidden="true" />
            Search the library
          </Button>
        </div>
      </div>
    )
  }
  if (status === 'empty') {
    return (
      <div className="pointer-events-auto flex flex-col items-center gap-3 border border-dashed border-input px-10 py-8 text-center">
        <Clapperboard aria-hidden="true" className="h-6 w-6 text-foreground" />
        <p className="font-heading text-title font-medium text-foreground">Choose a film</p>
        <p className="text-label text-muted-foreground">Pick one from the library, film the scene, or drop a film file here</p>
      </div>
    )
  }
  return null
}

// The film is being changed by hand: its timeline stands under it, a card of settings was just opened over it, or one
// that is kept has changed it. Then nothing lies over its picture, whose first and last frames are turned and judged as
// any other
function useEditing (fullscreen: boolean) {
  const open = useTimelineStore(state => state.open)
  const changed = useFilmStore(state => state.changed.length > 0)
  const peeks = useWorkspace(state => state.peek !== null || (state.list !== null && state.list.id !== FILMS_CARD))
  const kept = useWorkspace(state => state.open.some(id => !isListCard(id)))
  return (open || peeks || (kept && changed)) && !fullscreen
}

// For a button over the picture that goes as what it did takes hold: the focus it held goes to the transport's Play,
// which stays, and is not thrown back to the page's start
function useFocusLeft () {
  const button = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    const own = button.current
    return () => { if (own !== null && own === document.activeElement) document.querySelector<HTMLElement>('[data-film-play]')?.focus({ preventScroll: true }) }
  }, [])
  return button
}

const GoingButton = (props: ButtonProps) => <Button ref={useFocusLeft()} variant="outline" {...props} />

function StartButton () {
  const saving = useFilmStore(state => state.saving !== null)
  return (
    <button
      ref={useFocusLeft()}
      type="button"
      aria-label="Play"
      aria-disabled={saving || undefined}
      title={saving ? SAVING_HOLDS : undefined}
      onClick={togglePlaying}
      className="pointer-events-auto flex h-16 w-16 items-center justify-center border border-foreground bg-background/75 text-foreground transition-colors duration-150 hover:bg-primary hover:text-primary-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring
        aria-disabled:cursor-default aria-disabled:border-input aria-disabled:bg-background/75 aria-disabled:text-subtle-foreground"
    >
      <Play aria-hidden="true" className="ml-1 h-8 w-8" />
    </button>
  )
}

// The first Play, large in the middle, for a film that waits on its first frame: one opened with reduced
// motion asked for, or made of the scene, which do not start by themselves
function StartOverlay ({ editing }: { editing: boolean }) {
  const shown = useFilmStore(state => state.status === 'ready' && !state.waiting && !state.playing && !state.ended && state.time === 0 && state.seekTo === null && !state.turned)
  if (!shown || editing) return null
  return <div className="pointer-events-none absolute inset-0 flex items-center justify-center"><StartButton /></div>
}

// The end of a film that does not loop: watch it again, or go on to the next film of the library, which
// starts by itself after a few seconds unless the person touches anything. A film with settings moved in it waits
// for its person: the next one would take its place with nothing pressed
function EndOverlay ({ editing }: { editing: boolean }) {
  const shown = useFilmStore(state => state.status === 'ready' && state.ended && !state.playing && !state.loop) && !editing
  const changed = useFilmStore(state => state.changed.length > 0)
  useFilmStore(state => state.entry)
  const next = shown ? libraryNeighbour(1) : null
  const [left, setLeft] = useState(UP_NEXT_S)
  const [held, setHeld] = useState(false)
  const saving = useFilmStore(state => state.saving !== null)
  // The fill runs once it is laid out at its start, so it moves rather than appears full
  const [armed, setArmed] = useState(false)

  useEffect(() => {
    if (!next) return
    setLeft(UP_NEXT_S)
    setHeld(false)
    setArmed(false)
    const arm = requestAnimationFrame(() => requestAnimationFrame(() => setArmed(true)))
    const hold = () => setHeld(true)
    window.addEventListener('pointerdown', hold, true)
    window.addEventListener('keydown', hold, true)
    // The count holds while the tab is hidden, so the next film never starts with nobody there
    const timer = window.setInterval(() => { if (!document.hidden) setLeft(seconds => seconds - 1) }, 1000)
    return () => {
      cancelAnimationFrame(arm)
      window.clearInterval(timer)
      window.removeEventListener('pointerdown', hold, true)
      window.removeEventListener('keydown', hold, true)
    }
  }, [next])
  // The film stays while its video is made, and after it: the next one starts by a press then
  useEffect(() => { if (saving) setHeld(true) }, [saving, next])

  useEffect(() => {
    if (next && !held && !changed && !saving && left <= 0) void openNeighbour(1)
  }, [next, held, changed, saving, left])

  if (!shown) return null
  const counting = next !== null && !held && !changed && !saving
  const why = saving ? { 'aria-disabled': true, title: SAVING_HOLDS } : {}
  return (
    <div className="absolute inset-0 flex items-center justify-center bg-background/75">
      <div className="flex flex-wrap items-center justify-center gap-2 px-4">
        <GoingButton {...why} onClick={togglePlaying} size="lg" className="px-4">
          <RotateCcw aria-hidden="true" />
          Watch again
        </GoingButton>
        {next && (
          <GoingButton
            {...why}
            onClick={() => { void openNeighbour(1) }}
            variant="default"
            size="lg"
            className="relative max-w-[24rem] overflow-hidden px-4"
          >
            {counting && (
              <span
                aria-hidden="true"
                className="absolute inset-y-0 left-0 bg-black/20 transition-[width] ease-linear motion-reduce:hidden"
                style={{ width: armed ? '100%' : '0%', transitionDuration: `${UP_NEXT_S}s` }}
              />
            )}
            <SkipForward aria-hidden="true" className="relative" />
            <span className="relative truncate">Next: {next.title}</span>
            {counting && <span className="relative shrink-0 tabular-nums">· {Math.max(0, left)} s</span>}
          </GoingButton>
        )}
        <Button variant="outline" onClick={() => useFilmStore.getState().setOpen(false)} size="lg" className="px-4">
          <ArrowLeft aria-hidden="true" />
          Back to the scene
        </Button>
      </div>
      <span role="status" className="sr-only">{counting ? `The next film, ${next.title}, starts in ${UP_NEXT_S} seconds; press any key to stay` : ''}</span>
    </div>
  )
}

// A long film taken up where it was left: said for a few seconds, with the way back to its start
function ResumeNotice ({ className }: { className: string }) {
  const resumedAt = useFilmStore(state => state.resumedAt)
  useEffect(() => {
    if (resumedAt === null) return
    const timer = window.setTimeout(() => useFilmStore.setState({ resumedAt: null }), RESUME_NOTICE_MS)
    return () => window.clearTimeout(timer)
  }, [resumedAt])
  if (resumedAt === null) return null
  return (
    <div data-film-resumed="" className={cn('pointer-events-auto flex items-center gap-3 bg-background/85 py-1.5 pl-3 pr-1.5', className)}>
      <p role="status" className="text-label text-foreground">Resumed at {clock(resumedAt)}</p>
      <GoingButton
        onClick={() => {
          seekFilm(0)
          useFilmStore.setState({ resumedAt: null })
        }}
      >
        <RotateCcw aria-hidden="true" />
        Start over
      </GoingButton>
    </div>
  )
}

// What is playing, at the top of the stage in full screen while the controls show: the film and its chapter
function FullscreenTitle ({ hidden }: { hidden: boolean }) {
  const title = useFilmStore(titleInHand)
  const chapter = useFilmStore(state => chapterAt(state.facts?.chapters ?? NO_CHAPTERS, state.time))
  if (title === '') return null
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-x-0 top-0 z-[4] flex flex-col gap-0.5 bg-gradient-to-b from-black/85 to-transparent px-5 pb-10 pt-4 transition-opacity duration-300 motion-reduce:transition-none',
        hidden && 'opacity-0'
      )}
    >
      <p className="truncate text-label text-foreground">{title}</p>
      {chapter && <p className="truncate text-label text-foreground">{chapter}</p>}
    </div>
  )
}

// Where a column of plates stands over the picture's foot or top, clear of the cards the deck lays over it
// (use_clear_place.ts): in the middle, as far from the edge as its classes say. In full screen there are no cards
const onPicture = (frame: RefObject<HTMLElement>, edge: 'bottom' | 'top') => (column: HTMLElement): ClearRegion | null => {
  const box = frame.current?.getBoundingClientRect()
  if (!box || box.width === 0 || isFilmAlone()) return null
  column.style[edge] = ''
  const off = edge === 'bottom' ? window.innerHeight - box.bottom : box.top
  return { left: box.left, right: box.right, off: off + (parseFloat(getComputedStyle(column)[edge]) || 0), from: { left: box.left, off } }
}

interface PlatesProps {
  frame: RefObject<HTMLDivElement>
  edge: 'bottom' | 'top'
  fullscreen: boolean
  children: ReactNode
}

function Plates ({ frame, edge, fullscreen, children }: PlatesProps) {
  const column = useRef<HTMLDivElement>(null)
  const [refs] = useState(() => [column] as const)
  useClearPlace(refs, { region: onPicture(frame, edge), edge, watch: frame, key: `${fullscreen}` })
  const place = edge === 'top'
    // Under the film's title on a phone's width, beside it on a wider one
    ? fullscreen ? 'top-3 max-md:top-16' : 'top-3'
    // Over the transport in full screen, which lies on the picture's foot there
    : fullscreen ? 'bottom-28' : 'bottom-3'
  return (
    <div ref={column} data-film-plates={edge} className={cn('pointer-events-none absolute left-1/2 z-[5] flex w-max max-w-[calc(100%-1.5rem)] -translate-x-1/2 flex-col items-center gap-1', place)}>
      {children}
    </div>
  )
}

// What stands at the picture's top, one under another, the save first, so the button that stops it stays where it was
// pressed. The word on a film taken up again joins them on a phone's width alone: wider, it stands at the left
function PictureTop ({ frame, fullscreen }: { frame: RefObject<HTMLDivElement>, fullscreen: boolean }) {
  const narrow = useNarrow()
  return (
    <>
      <Plates frame={frame} edge="top" fullscreen={fullscreen}>
        <StageSave fullscreen={fullscreen} />
        <UnopenedNotice />
        {narrow && <ResumeNotice className="max-w-full" />}
        <SeekBadge />
        <OpeningBadge />
      </Plates>
      {!narrow && <ResumeNotice className={cn('absolute left-3 z-[5]', fullscreen ? 'top-16' : 'top-3')} />}
    </>
  )
}

// A save where the films' card is out of sight, in full screen, put away, rolled up or under the timeline: the stage says
// what the card does (SaveVideo), with the same buttons, and never beside it
function StageSave ({ fullscreen }: { fullscreen: boolean }) {
  const narrow = useNarrow()
  const yields = useSheetYields()
  const told = useWorkspace(state => cardInSight(state, FILMS_CARD) && (narrow ? state.sheet !== 'low' : !(state.open.includes(FILMS_CARD) && state.places[FILMS_CARD]?.rolled)))
  return fullscreen || yields || !told ? <StageSaveHere /> : null
}

function StageSaveHere () {
  const saving = useFilmStore(state => state.saving)
  const end = useFilmStore(state => state.saveEnd)
  const lineId = useId()
  const plate = useRef<HTMLDivElement>(null)
  const stop = useSaveStop(() => plate.current?.focus({ preventScroll: true }))
  // An end the card has told already, and one that was told here long enough or closed
  const before = useRef(end)
  const [told, setTold] = useState<SaveEnd | null>(null)
  const ended = saving === null && end !== before.current && end !== told ? end : null
  const failed = ended?.how === 'failed'
  useEffect(() => {
    if (ended === null || failed) return
    const timer = window.setTimeout(() => setTold(ended), SAVE_END_MS)
    return () => window.clearTimeout(timer)
  }, [ended, failed])
  return (
    <>
      {saving && (
        // As wide for all it says, so the button that stops the save stays where it was pressed
        <div ref={plate} tabIndex={-1} data-stage-save="" className="pointer-events-auto flex w-[38rem] max-w-full items-center gap-3 bg-background/85 py-1.5 pl-3 pr-1.5 max-sm:flex-wrap">
          <Spinner />
          <p id={lineId} className={cn('min-w-0 flex-1 text-foreground', stop.armed ? 'text-label' : 'font-mono text-data tabular-nums')}>
            {stop.armed ? stopWords(saving, stop.closing) : `Saving the video · ${saveWords(saving)}`}
          </p>
          <SaveStopButtons save={stop} describedBy={lineId} />
        </div>
      )}
      {ended && (
        <div data-stage-save="" className="pointer-events-auto flex max-w-full items-center gap-3 bg-background/85 py-1.5 pl-3 pr-1.5">
          <p aria-hidden="true" className={cn('min-w-0 break-words pr-1.5 text-label', failed ? 'text-destructive' : 'text-foreground')}>{saveEndWords(ended)}</p>
          {failed && (
            <div className="flex shrink-0 gap-1">
              <Button variant="outline" onClick={() => { void saveVideo() }}>Save MP4</Button>
              <CloseNotice onClose={() => setTold(ended)} />
            </div>
          )}
        </div>
      )}
      <span role="status" className="sr-only">{saving ? 'Saving the video' : ended && !failed ? saveEndWords(ended) : ''}</span>
      <span role="alert" className="sr-only">{ended && failed ? saveEndWords(ended) : ''}</span>
    </>
  )
}

function CloseNotice ({ onClose }: { onClose: () => void }) {
  return (
    <Button variant="outline" size="icon" aria-label="Close" title="Close" onClick={onClose}>
      <X aria-hidden="true" />
    </Button>
  )
}

// A film of the library whose text did not come: which one, and the way to try again
function UnopenedNotice () {
  const unopened = useFilmStore(state => state.unopened)
  const trying = useFilmStore(state => state.unopened !== null && state.opening === state.unopened.path)
  if (!unopened) return null
  return (
    <div data-film-unopened="" className="pointer-events-auto flex max-w-full items-center gap-1 bg-background/85 py-1.5 pl-3 pr-1.5">
      <NotLoaded
        what={libraryFilmOf(unopened.path)?.title ?? unopened.path}
        again={unopened.tries > 1}
        trying={trying}
        onTry={() => { void openLibraryFilm(unopened.path) }}
        wordsClass="break-words pr-3.5 text-label text-destructive"
      />
      <CloseNotice onClose={() => useFilmStore.setState({ unopened: null })} />
    </div>
  )
}

// A seek that takes a while, named at the top of the picture with how far it has come
function SeekBadge () {
  const seekTo = useFilmStore(state => state.seekTo)
  const seekDone = useFilmStore(state => state.seekDone)
  const [late, setLate] = useState(false)
  const seeking = seekTo !== null
  useEffect(() => {
    if (!seeking) {
      setLate(false)
      return
    }
    const timer = window.setTimeout(() => setLate(true), SEEK_BADGE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [seeking])
  if (seekTo === null || !late) return null
  return (
    <p aria-hidden="true" data-film-going="" className="flex items-center gap-2 bg-background/85 px-3 py-1.5 font-mono text-data tabular-nums text-foreground">
      <LoaderCircle className="h-3.5 w-3.5 animate-spin text-foreground motion-reduce:animate-none" />
      Going to {clock(seekTo)} · {Math.round(seekDone * 100)}%
    </p>
  )
}

// A film on its way while another plays (the store's opening: its text fetched, its file read, the engine
// fetched), named at the top of the picture once it has taken a moment, so the click is seen to be taken
function OpeningBadge () {
  const opening = useFilmStore(state => state.opening)
  // A film tried again turns in its own notice (UnopenedNotice)
  const playing = useFilmStore(state => state.status === 'ready' && !state.waiting && state.unopened === null)
  const shown = opening !== null && playing
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!shown) {
      setLate(false)
      return
    }
    const timer = window.setTimeout(() => setLate(true), SEEK_BADGE_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [shown])
  if (!shown || !late) return null
  return (
    <p className="flex max-w-full items-center gap-2 bg-background/85 px-3 py-1.5 text-label text-foreground">
      <LoaderCircle aria-hidden="true" className="h-3.5 w-3.5 animate-spin text-foreground motion-reduce:animate-none" />
      <span role="status">Opening {libraryFilmOf(opening)?.title ?? opening}…</span>
    </p>
  )
}

// A problem met while the film plays, over the picture's foot, so the frame it stopped on stays in view; it stands until
// it is closed or the film goes on without it
function PlayProblem () {
  const status = useFilmStore(state => state.status)
  const problem = useFilmStore(state => state.problem)
  if (status !== 'ready' || !problem) return null
  return (
    <div data-film-problem="" className="pointer-events-auto flex max-w-full items-start gap-3 bg-background/85 py-1.5 pl-3 pr-1.5">
      <p role="alert" className="min-w-0 whitespace-pre-wrap break-words py-1 text-label leading-5 text-foreground">{problem}</p>
      <CloseNotice onClose={() => useFilmStore.setState({ problem: '' })} />
    </div>
  )
}

// What was just done to the film, with the way back (sayOverFilm), for a moment over the picture's foot, as a step on
// the settings is said over the scene. What was refused for a save is taken back as the save ends (saveVideo)
function FilmSaid () {
  const said = useFilmStore(state => state.said)
  const note = useFilmStore(state => state.saidNote)
  const told = useFilmStore(state => state.told)
  const [standing, setStanding] = useState(false)
  const shown = standing && said !== ''
  useEffect(() => {
    // What was said before the films were closed is not said again as they open
    const left = useFilmStore.getState().saidUntil - performance.now()
    if (told === 0 || left <= 0) return
    setStanding(true)
    const timer = window.setTimeout(() => setStanding(false), left)
    return () => window.clearTimeout(timer)
  }, [told])
  return (
    <p
      role="status"
      data-film-said=""
      className={cn(
        'flex max-w-full flex-wrap justify-center gap-x-2 break-words border border-input bg-background/85 px-3 py-1 text-label leading-6 text-foreground transition-opacity motion-reduce:transition-none',
        shown ? 'opacity-100 duration-100' : 'opacity-0 duration-300'
      )}
    >
      {shown && <span>{said}</span>}
      {shown && note && <span className="text-muted-foreground">{note}</span>}
    </p>
  )
}

interface ShortcutsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  container: HTMLElement | null
  onClosed: () => void
}

// The keys, in a sheet over the stage: inside it, so it shows in full screen too
function ShortcutsDialog ({ open, onOpenChange, container, onClosed }: ShortcutsDialogProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal container={container}>
        <Dialog.Overlay className="absolute inset-0 z-50 bg-background/75" />
        <Dialog.Content
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            onClosed()
          }}
          className="raised absolute left-1/2 top-1/2 z-50 flex max-h-[calc(100%-2rem)] w-[min(30rem,calc(100%-2rem))] xl:w-[min(58rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-4 overflow-y-auto border border-input bg-popover p-5 outline-none"
        >
          <div className="flex flex-col gap-1">
            <Dialog.Title className="font-heading text-title font-medium text-foreground">Keyboard shortcuts</Dialog.Title>
            <Dialog.Description className="text-label text-muted-foreground">They work anywhere on the page while a film is on show.</Dialog.Description>
          </div>
          {/* Two columns where the stage has the width, so the whole list is seen at once */}
          <div className="flex flex-col gap-4 xl:block xl:columns-2 xl:gap-8 xl:[&>section:not(:last-child)]:mb-4"><ShortcutGroups groups={SHORTCUTS} /></div>
          <Dialog.Close asChild>
            <Button variant="outline" className="self-end px-4">Done</Button>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

type TapZone = 'left' | 'center' | 'right'

// Where the film plays: in the scene's place, under the bar and between the stacks, with its transport at the foot. A
// click on the picture plays and pauses, a double click goes full screen; on a touch screen a tap plays and
// pauses and a double tap at either side seeks ten seconds, again with every further tap there, as a phone's
// player does. In full screen the transport and the cursor step aside while the pointer rests and the film
// plays
export function Stage () {
  const ready = useFilmStore(state => state.status === 'ready')
  const hasFilm = useFilmStore(state => state.entry !== null)
  const waiting = useFilmStore(state => state.waiting)
  const playing = useFilmStore(state => state.playing)
  const stage = useRef<HTMLDivElement>(null)
  const picture = useRef<HTMLDivElement>(null)
  const transport = useRef<HTMLDivElement>(null)
  const [fullscreen, toggleFullscreen] = useFullscreen(stage)
  const [shortcuts, setShortcuts] = useState(false)
  // Where the focus goes back to when the keys' sheet closes: where it was when it opened
  const returnFocus = useRef<HTMLElement | null>(null)
  const openShortcuts = useCallback(() => {
    returnFocus.current = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null
    setShortcuts(true)
  }, [])
  const shortcutsClosed = useCallback(() => {
    const back = returnFocus.current?.isConnected ? returnFocus.current : stage.current?.querySelector<HTMLElement>('[aria-label="Keyboard shortcuts"]')
    back?.focus()
  }, [])
  const shortcutsOpen = useRef(false)
  shortcutsOpen.current = shortcuts
  const host = useCallback((node: HTMLDivElement | null) => attachStage(node), [])
  usePlayerKeys(toggleFullscreen, openShortcuts, shortcutsOpen)
  useFilmHistory()
  useMediaSession()
  const editing = useEditing(fullscreen)
  const docked = useTimelineShown(fullscreen) && hasFilm
  const frame = useRef<HTMLDivElement>(null)
  usePlayerFoot(transport, frame, hasFilm && !fullscreen)
  // On a narrow screen the timeline and the deck's one card share the screen's foot: a card asked for puts the timeline
  // away, and the timeline opened puts the card aside, whose focus goes to the button that brings it back
  const yields = useSheetYields()
  useEffect(() => useWorkspace.subscribe((state, previous) => {
    if (!yields) return
    const asked = (state.peek !== null && state.peek !== previous.peek) || (state.list !== null && state.list !== previous.list) || state.open.length > previous.open.length
    if (asked) useTimelineStore.getState().setOpen(false)
  }), [yields])
  useLayoutEffect(() => {
    if (yields && (!document.activeElement || document.activeElement === document.body)) stage.current?.querySelector<HTMLElement>('button[aria-label="Timeline"]')?.focus({ preventScroll: true })
  }, [yields])

  // The bar's full screen button takes the stage while a film is on show
  // and the focus that the scene held, or nothing did, comes to it, so the player's keys work at once
  useLayoutEffect(() => {
    const own = stage.current
    setFilmStage(own)
    const held = document.activeElement
    if (!held || held === document.body || held instanceof HTMLCanvasElement) own?.focus({ preventScroll: true })
    return () => setFilmStage(null)
  }, [])

  // The pointer at rest in full screen
  const [idle, setIdle] = useState(false)
  const idleTimer = useRef(0)
  const wake = useCallback(() => {
    setIdle(false)
    window.clearTimeout(idleTimer.current)
    const rest = () => {
      const held = window.matchMedia('(hover: hover)').matches ? `${HELD_BY_KEYS}, ${UNDER_POINTER}` : HELD_BY_KEYS
      if (transport.current?.querySelector(held)) idleTimer.current = window.setTimeout(rest, IDLE_MS)
      else setIdle(true)
    }
    idleTimer.current = window.setTimeout(rest, IDLE_MS)
  }, [])
  useEffect(() => {
    if (!fullscreen) return
    wake()
    window.addEventListener('keydown', wake)
    return () => {
      window.removeEventListener('keydown', wake)
      window.clearTimeout(idleTimer.current)
    }
  }, [fullscreen, wake])
  const hideControls = fullscreen && idle && playing && !shortcuts

  // The kind of pointer that pressed last, and the taps of a finger: when the last landed, the single tap
  // waiting to see whether a second follows, and the side a run of seeking taps is on
  const pointerKind = useRef('mouse')
  // A finger that lands while the controls stand aside in full screen only brings them back
  const wokeControls = useRef(false)
  const taps = useRef<{ at: number, timer: number, run: TapZone | null }>({ at: 0, timer: 0, run: null })
  useEffect(() => () => window.clearTimeout(taps.current.timer), [])

  // A press on a film that turns into a drag looks around: where it is now, and whether it has moved
  // far enough to be a drag, after which its click neither plays nor pauses
  const drag = useRef<{ id: number, x: number, y: number, turning: boolean, across: number } | null>(null)
  const dragged = useRef(false)
  const [turning, setTurning] = useState(false)
  const looks = useFilmStore(state => state.looks && state.saving === null)
  const zooms = useFilmStore(state => state.zooms && state.saving === null)
  // The fingers on a film that zooms, and the distance between two of them while they pinch it
  const fingers = useRef(new Map<number, { x: number, y: number }>())
  const pinch = useRef<{ distance: number } | null>(null)
  const spread = () => {
    const [a, b] = [...fingers.current.values()]
    return Math.hypot(a.x - b.x, a.y - b.y)
  }

  const onPicturePress = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointerKind.current = event.pointerType
    wokeControls.current = event.pointerType === 'touch' && hideControls
    dragged.current = false
    // A second finger pinches the film: the drag the first began stops turning it
    if (event.pointerType === 'touch' && zooms && onTheFilm(event)) {
      fingers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
      if (fingers.current.size === 2) {
        pinch.current = { distance: Math.max(1, spread()) }
        drag.current = null
        dragged.current = true
        setTurning(false)
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // A finger already gone: the pinch still follows it while it moves over the film
        }
        return
      }
    }
    // Any button turns the camera, the right one too
    drag.current = looks && onTheFilm(event) && (event.button === 0 || event.button === 2)
      ? { id: event.pointerId, x: event.clientX, y: event.clientY, turning: false, across: 1 }
      : null
  }
  const onPictureMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const finger = fingers.current.get(event.pointerId)
    if (finger) {
      finger.x = event.clientX
      finger.y = event.clientY
    }
    // Two fingers apart zoom in by the ratio of their spread, together zoom out
    if (pinch.current && finger && fingers.current.size >= 2) {
      const distance = Math.max(1, spread())
      zoomFilm(distance / pinch.current.distance)
      pinch.current.distance = distance
      return
    }
    const press = drag.current
    if (!press || press.id !== event.pointerId) return
    const dx = event.clientX - press.x
    const dy = event.clientY - press.y
    if (!press.turning) {
      if (Math.hypot(dx, dy) <= LOOK_DRAG_SLOP) return
      press.turning = true
      press.across = filmUpright()
      dragged.current = true
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {
        // A pointer already gone: the drag still turns while it moves over the film
      }
      setTurning(true)
    }
    press.x = event.clientX
    press.y = event.clientY
    turnFilm(dx * LOOK_DEGREES_PER_PIXEL * press.across, dy * LOOK_DEGREES_PER_PIXEL)
  }
  const endDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    fingers.current.delete(event.pointerId)
    if (pinch.current && fingers.current.size < 2) {
      pinch.current = null
      releaseLook()
    }
    if (drag.current && drag.current.id !== event.pointerId) return
    if (drag.current?.turning) releaseLook()
    drag.current = null
    setTurning(false)
  }
  // The wheel zooms the film, as a pinch does
  useEffect(() => {
    const element = picture.current
    if (!element) return
    const zooms = () => {
      const state = useFilmStore.getState()
      return state.zooms && state.saving === null
    }
    const scroller = createScroller((_x, y) => {
      if (!zooms()) return false
      const went = zoomFilm(Math.exp(-y * ZOOM_PER_WHEEL_PIXEL))
      releaseLook()
      return went
    })
    const onWheel = (event: WheelEvent) => {
      if (!zooms()) return
      event.preventDefault()
      scroller.turn(0, wheelTurn(event).y, event.timeStamp)
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      element.removeEventListener('wheel', onWheel)
      scroller.stop()
    }
  }, [])
  const onTheFilm = (event: ReactMouseEvent<HTMLDivElement>) => {
    const target = event.target as Node
    return target === event.currentTarget || picture.current?.contains(target) === true
  }
  const playOrPause = () => {
    const state = useFilmStore.getState()
    if (state.status !== 'ready' || state.waiting) return
    togglePlaying()
    // A film whose video is being saved stands, and the press said why
    if (!state.saving) flash(state.playing ? 'pause' : 'play')
  }
  const onTap = (event: ReactMouseEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = box.width > 0 ? (event.clientX - box.left) / box.width : 0.5
    const zone: TapZone = x < 1 / 3 ? 'left' : x > 2 / 3 ? 'right' : 'center'
    const tap = taps.current
    const now = performance.now()
    const quick = now - tap.at < DOUBLE_TAP_MS
    tap.at = now
    window.clearTimeout(tap.timer)
    if (quick && (tap.run === null || tap.run === zone)) {
      if (zone === 'center') {
        tap.run = null
        if (canFullscreen) toggleFullscreen()
        return
      }
      const state = useFilmStore.getState()
      if (state.status !== 'ready' || state.waiting || state.saving) return
      tap.run = zone
      const by = zone === 'left' ? -FILM_SEEK_LONG_STEP : FILM_SEEK_LONG_STEP
      seekFilmBy(by)
      flash(by < 0 ? 'back' : 'forward', `${FILM_SEEK_LONG_STEP} s`)
      tap.timer = window.setTimeout(() => { tap.run = null }, DOUBLE_TAP_MS)
      return
    }
    tap.run = null
    tap.timer = window.setTimeout(playOrPause, DOUBLE_TAP_MS)
  }
  const onPicture = (event: ReactMouseEvent<HTMLDivElement>) => {
    // The click that ends a drag only ends it
    if (dragged.current) {
      dragged.current = false
      return
    }
    if (!onTheFilm(event)) return
    if (wokeControls.current) {
      wokeControls.current = false
      return
    }
    if (pointerKind.current === 'touch') onTap(event)
    else playOrPause()
  }
  const onPictureDouble = (event: ReactMouseEvent<HTMLDivElement>) => {
    // A finger's double tap is onTap's
    if (!onTheFilm(event) || pointerKind.current === 'touch') return
    if (canFullscreen) toggleFullscreen()
  }

  return (
    <div
      ref={stage}
      role="region"
      aria-label="The film"
      tabIndex={-1}
      data-film-stage=""
      onPointerMove={fullscreen ? wake : undefined}
      onPointerDown={fullscreen ? wake : undefined}
      className={cn(
        // Under the bar and between the stacks, and on a narrow screen over the card there (workspace.tsx)
        'fixed bottom-[var(--sheet-foot)] left-[var(--dock-left)] right-[var(--dock-right)] top-[var(--bar)] z-40 flex flex-col bg-black outline-none',
        hideControls && 'cursor-none'
      )}
    >
      <div
        ref={frame}
        onPointerDown={onPicturePress}
        onPointerMove={onPictureMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        // A finger is first held by what it landed on (the film's canvas): that losing it to this picture, as a
        // drag takes it, ends nothing; only this picture losing it does
        onLostPointerCapture={event => { if (event.target === event.currentTarget) endDrag(event) }}
        onClick={onPicture}
        onDoubleClick={onPictureDouble}
        // The right button turns a film's camera, so the browser's menu stays away from the film
        onContextMenu={looks ? (event) => event.preventDefault() : undefined}
        className={cn(
          'relative min-h-0 flex-1 select-none',
          !fullscreen && 'p-3',
          // The timeline leaves a picture of 12rem on a narrow screen, inside its margins
          docked && 'max-md:min-h-[13.5rem]',
          // A finger drags a film round and two pinch a film's camera
          looks || zooms ? 'touch-none' : 'touch-manipulation',
          turning ? 'cursor-grabbing' : looks && !hideControls && 'cursor-grab'
        )}
      >
        <div ref={picture} className="h-full w-full">
          <div ref={host} className={cn('h-full w-full', (!ready || waiting) && 'invisible')} />
        </div>
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6">
          <StageMessage />
        </div>
        {fullscreen && <FullscreenTitle hidden={hideControls} />}
        <StartOverlay editing={editing} />
        <EndOverlay editing={editing} />
        <PictureTop frame={frame} fullscreen={fullscreen} />
        <CenterFlash />
        <Plates frame={frame} edge="bottom" fullscreen={fullscreen}>
          <FilmWaitLine fullscreen={fullscreen} />
          <FilmSaid />
          <PlayProblem />
        </Plates>
      </div>
      {/* The transport stays while one film gives way to the next, so the stage keeps its height */}
      {hasFilm && <Transport fullscreen={fullscreen} hidden={hideControls} onFullscreen={toggleFullscreen} onShortcuts={openShortcuts} transportRef={transport} />}
      {docked && <TimelineDock />}
      <ShortcutsDialog open={shortcuts} onOpenChange={setShortcuts} container={stage.current} onClosed={shortcutsClosed} />
    </div>
  )
}
