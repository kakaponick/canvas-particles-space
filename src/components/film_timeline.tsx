import { memo, useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from 'react'
import { MoveHorizontal, Plus, Redo2, SlidersHorizontal, Undo2, ZoomIn, ZoomOut, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn, isTextEntry } from '@/lib/utils'
import { SAVING_HOLDS, sayOverFilm, useFilmStore } from '../store/film_store'
import { written } from '../store/setting_history'
import { useTimelineStore } from '../store/timeline_store'
import { REDO_KEYS, UNDO_KEYS, keysOrTouch, withKeys } from '../store/undo_words'
import { trackValue } from '../lib/film_track'
import { clock } from '../lib/film_ui'
import { endScrub, filmSource, flushEdits, handNow, pauseFilm, redoStep, scrubFilm, seekFilm, undoStep } from '../lib/film_session'
import {
  COPY_KEYS, MADE, addKeyOf, addLaneOf, copyPicked, copyPicks, countOfKeys, dropKeys, focusPicked, holdKeys, nudgeKeys, pasteCopied, playHere, playheadAt, reach, refuseMade, releaseKeys, removeKeysOf, removeLaneOf
} from '../lib/film_lane_edits'
import { SLIDER_SEEK_KEYS, seekWith } from '../lib/film_seek'
import { sayWay } from '../lib/key_ways'
import { isAmong, placesOn, type TimelinePick } from '../lib/film_steps'
import { keepBlocked, keepWords } from '../lib/film_keep'
import {
  ARRIVALS, carriersIn, closestZoom, freeLanes, inTenths, laneName, moveBy, playheadScroll, readClip, readTimeline, rulerMarks, rulerMost, rulerSides, secondBy, secondText, valueWords, waitsIn, zoomScroll,
  type TimeView, type Timeline, type TimelineLane, type TimelineSpan
} from '../lib/film_timeline'
import { watchCancel } from '../lib/drag_cancel'
import { createScroller, wheelTurn } from '../lib/scroll_motion'
import { rankByWords, type Sought } from '../lib/word_match'
import { categoryOf } from '../store/setting_changes'
import { readGate } from '../lib/simulation_specs'
import { askPalette, nameOfSetting, settingIndex, standOf, waitsFor } from './deck/hosts'
import { FindField, FoundIn, type FindLine } from './controls/find_list'
import { placeOf, soughtSetting } from './controls/found_settings'
import { PopMenu, type MenuItem } from './controls/pop_menu'
import { DOCK, DOCK_HEADER, DOCK_LANE, DOCK_LANES, DOCK_LEAST, DOCK_LINE, DOCK_ROW, DOCK_ROWS, DOCK_SPAN, DOCK_WORDS } from './film_dock'
import { DockKeep } from './film_keep_button'
import { DockPaste } from './film_paste_button'
import { DockTool, KeyEditor, KeysEditor, type Hint } from './film_key_editor'
import { Spinner } from './controls/pending'
import { useAway } from '../hooks/use_away'
import { useFilmWait } from '../hooks/use_film_wait'
import { useLate } from '../hooks/use_late'

// The film mode's timeline: a dock under the transport (film_player.tsx mounts it) that shows the film as the
// planner understood it, a lane to each thing that moves, with its keys at their seconds, and changes it: keys are
// dragged to another second, several together, given another value or way of arriving (film_key_editor.tsx), added,
// copied or taken out, and a setting the film does not move yet gets a lane. What the hand did to the picture is kept
// from here too (film_keep_button.tsx). Every change is written into the film's JSON and the film is read again
// (film_lane_edits.ts), so the dock holds no film of its own.
//
// Its ruler is the film's one axis of time while it stands: it seeks as the player's bar does, which leaves meanwhile.
// The time of the lanes is one wide stretch inside what scrolls (DOCK_LANES), as many times the width in sight as the
// zoom says, and every mark stands on it at its share of the film, so a zoom and a scroll draw no lane again.
//
// Nothing here renders per frame: the playhead and each lane's value are leaves on the film's reported time,
// which comes a few times a second.

// A pointer moves a key once it has gone this far, in pixels: under it a press picks the key
const DRAG_SLOP = 3
// A lane of more keys than this is drawn as one stretch: a script's drive() writes sixty keys a second, an
// hour of it 216 000, and a button to each would be the page's whole work for seconds
const MOST_KEYS = 200
// How much closer a press of + or its button comes, and a pixel of the wheel, a notch of which is some 100 of them
const ZOOM_STEP = 1.5
const ZOOM_PER_WHEEL_PIXEL = 0.004
const ZOOM_WHEEL = sayWay(['Ctrl', '(wheel)'])
const NAMES = 'grid-cols-[var(--names)_minmax(0,1fr)]'
// A lane's name stands while its time scrolls away under it
const NAME = 'sticky left-0 z-[3] bg-inherit'
// A lane's time keeps clear of the dock's edges, so a key at the film's first or last second shows whole
const TIME = 'relative mx-3'
// The names and the edges, and the time beside them, as many times the width left as the zoom says
const WHOLE = 'relative w-[calc(var(--names)+1.5rem+(100%-var(--names)-1.5rem)*var(--zoom))]'
// A stretch of the film drawn as a plate, and its words, which stay in sight along it
const PLATE = 'absolute inset-y-1 overflow-clip bg-popover leading-4 text-muted-foreground'
const PLATE_WORDS = 'sticky left-[calc(var(--names)+0.75rem)] inline-block max-w-[min(100%,100cqw-var(--names)-2rem)] truncate px-1 align-top'
const FOCUSED = 'focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring'

const shareOf = (time: number, duration: number) => `${Math.min(Math.max(time / duration, 0), 1) * 100}%`

// The second under a pointer along a lane's time, of the stretch in sight: a drag past its edge holds on to the edge
function secondAt (event: { clientX: number }, cell: Element, duration: number) {
  const box = cell.getBoundingClientRect()
  const lanes = cell.closest('[data-lanes]')
  const names = cell.previousElementSibling?.getBoundingClientRect().right ?? box.left
  const from = Math.max(box.left, names)
  const to = Math.min(box.right, lanes ? lanes.getBoundingClientRect().left + lanes.clientWidth : box.right)
  return Math.min(Math.max((Math.min(Math.max(event.clientX, from), to) - box.left) / Math.max(box.width, 1), 0), 1) * duration
}

// The line at the film's second, over every lane. A leaf on the reported time
function Playhead ({ duration }: { duration: number }) {
  const time = useFilmStore(state => state.seekTo ?? state.time)
  const playing = useFilmStore(state => state.playing)
  return (
    <span
      aria-hidden="true"
      className={cn('timeline-now pointer-events-none absolute inset-y-0 z-[2] w-px bg-now', playing && 'transition-[left] duration-200 ease-linear motion-reduce:transition-none')}
      style={{ left: shareOf(time, duration) }}
    />
  )
}

// What a lane's value is at the film's second, never so wide that the lane's name goes: the hand's, in ink, where it was
// moved in the deck, which stands for the whole film. A leaf on the reported time
function LaneValue ({ lane }: { lane: TimelineLane }) {
  const time = useFilmStore(state => state.seekTo ?? state.time)
  const taken = useFilmStore(state => state.changed)
  const hand = taken.includes(lane.id) ? written(lane.id, handNow()?.settings[lane.id]) : ''
  const own = valueWords(lane, trackValue(lane.track, time))
  // A number shows whole, and a count of bodies; an option's name or the title's words give their room to the lane's
  const most = lane.kind === 'words' || lane.kind === 'choice' ?'max-w-14' : 'max-w-[5.75rem]'
  return (
    <span title={hand ? `${hand} for the whole film, as you set it. Its keyframes alone would make it ${own} at this second` : own} className={cn('min-w-0 truncate text-right font-mono text-data font-medium tabular-nums', hand ? 'text-foreground' : 'text-muted-foreground', most)}>
      {hand || valueWords(lane, trackValue(lane.track, time), true)}
    </span>
  )
}

// ---- The time in sight

// The fingers that are down pinch the time: their lifting is no tap that seeks (useScrub)
let pinched = false

interface TimeAxis {
  zoomBy: (factor: number) => boolean
  fit: () => void
}

/**
 * The lanes' time zoomed about the playhead, by the wheel with Ctrl, a pinch, the keys and the ruler's buttons, and kept
 * on it as the film plays or is sought. While a key is in the hand nothing under it moves
 */
function useTimeAxis (lanes: RefObject<HTMLDivElement>, timeline: Timeline | undefined): TimeAxis {
  const film = useRef(timeline?.plan)
  film.current = timeline?.plan
  const pressed = useRef(false)

  const axis = useMemo(() => {
    const share = () => playheadAt() / Math.max(film.current?.duration ?? 1, 1e-6)
    // The browser scrolls by whole pixels, and a zoom of many small steps would add up what each leaves out: where it
    // stands as the last step left it, the step's own number is read
    let left = { at: 0, stands: 0 }
    const scrollTo = (element: HTMLElement, at: number) => {
      element.scrollLeft = at
      left = { at, stands: element.scrollLeft }
    }
    const viewNow = (): TimeView | null => {
      const element = lanes.current
      const ruler = element?.querySelector('[data-ruler]')
      const { zoom } = useTimelineStore.getState()
      if (!element || !ruler) return null
      return { width: ruler.getBoundingClientRect().width / zoom, zoom, scroll: element.scrollLeft === left.stands ? left.at : element.scrollLeft }
    }
    const zoomTo = (asked: number) => {
      const element = lanes.current
      const view = viewNow()
      if (!element || !view || !film.current || useTimelineStore.getState().held) return false
      const zoom = Math.min(Math.max(asked, 1), closestZoom(film.current, view.width))
      if (zoom === view.zoom) return false
      const scroll = zoomScroll(view, zoom, share())
      // The time takes its width before it is scrolled; the store tells the ruler, whose marks are drawn again
      element.style.setProperty('--zoom', String(zoom))
      scrollTo(element, scroll)
      useTimelineStore.getState().setZoom(zoom)
      return true
    }
    const reveal = (playing: boolean) => {
      const element = lanes.current
      const view = viewNow()
      if (!element || !view || view.zoom === 1 || pressed.current || useTimelineStore.getState().held) return
      const scroll = playheadScroll(view, share(), playing)
      if (scroll !== null) scrollTo(element, scroll)
    }
    return {
      reveal,
      zoomBy: (factor: number) => zoomTo(useTimelineStore.getState().zoom * factor),
      fit: () => { zoomTo(1) }
    }
  }, [lanes])

  const shown = timeline !== undefined
  useLayoutEffect(() => {
    const element = lanes.current
    if (!shown || !element) return
    axis.reveal(false)
    const offTime = useFilmStore.subscribe((state, before) => {
      if (state.time !== before.time || state.seekTo !== before.seekTo) axis.reveal(state.playing && state.seekTo === null)
    })
    // A key the arrows took out of sight comes into it once the film has it there
    const offHeld = useTimelineStore.subscribe((state, before) => {
      if (before.held && !state.held) requestAnimationFrame(() => {
        const key = document.activeElement
        if (key?.matches('[data-key]') && element.contains(key)) key.scrollIntoView({ block: 'nearest', inline: 'nearest' })
      })
    })
    const turn = createScroller((_x, y) => axis.zoomBy(Math.exp(-y * ZOOM_PER_WHEEL_PIXEL)))
    const onWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      // Never the page's own zoom, at the closest too
      event.preventDefault()
      turn.turn(0, wheelTurn(event).y, event.timeStamp)
    }
    // Two fingers apart come closer by the ratio of their spread, and carry the time along with them
    const fingers = new Map<number, number>()
    const spread = () => {
      const [a, b] = [...fingers.values()]
      return { wide: Math.max(Math.abs(a - b), 24), middle: (a + b) / 2 }
    }
    const down = (event: PointerEvent) => {
      // The bar along the foot is no press on the lanes
      pressed.current = event.target !== element
      if (event.pointerType !== 'touch') return
      fingers.set(event.pointerId, event.clientX)
      pinched = fingers.size > 1
      if (pinched) endScrub(null)
    }
    const move = (event: PointerEvent) => {
      if (!fingers.has(event.pointerId)) return
      if (fingers.size !== 2) {
        fingers.set(event.pointerId, event.clientX)
        return
      }
      event.stopPropagation()
      const was = spread()
      fingers.set(event.pointerId, event.clientX)
      const now = spread()
      axis.zoomBy(now.wide / was.wide)
      element.scrollLeft -= now.middle - was.middle
    }
    const up = (event: PointerEvent) => {
      pressed.current = false
      fingers.delete(event.pointerId)
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    element.addEventListener('pointerdown', down, true)
    element.addEventListener('pointermove', move, true)
    window.addEventListener('pointerup', up, true)
    window.addEventListener('pointercancel', up, true)
    return () => {
      offTime()
      offHeld()
      turn.stop()
      element.removeEventListener('wheel', onWheel)
      element.removeEventListener('pointerdown', down, true)
      element.removeEventListener('pointermove', move, true)
      window.removeEventListener('pointerup', up, true)
      window.removeEventListener('pointercancel', up, true)
    }
  }, [axis, lanes, shown])
  return axis
}

// The dock as tall as its lanes, but for a lane under the pointer: where another height would carry that lane away from
// it, the dock keeps the one it had until the pointer leaves the lanes. A film still being read keeps the height of the
// one before it
function useStillHeight (dock: RefObject<HTMLElement>, timeline: Timeline | undefined, loading: boolean) {
  const over = useRef<string | null>(null)
  const stood = useRef<{ height: number, top: number | null }>({ height: 0, top: null })
  const topOf = useCallback((lane: string | null) => lane === null ? null : dock.current?.querySelector(`[data-lane="${CSS.escape(lane)}"]`)?.getBoundingClientRect().top ?? null, [dock])
  // How it stands just before the film's new lanes are drawn
  useEffect(() => {
    const note = () => { if (dock.current) stood.current = { height: dock.current.getBoundingClientRect().height, top: topOf(over.current) } }
    const offTimeline = useTimelineStore.subscribe((state, before) => { if (state.revision !== before.revision) note() })
    const offFilm = useFilmStore.subscribe((state, before) => { if (state.status !== before.status && before.status === 'ready') note() })
    return () => { offTimeline(); offFilm() }
  }, [dock, topOf])
  useLayoutEffect(() => {
    const element = dock.current
    if (!element) return
    const { height, top } = stood.current
    element.style.height = ''
    const now = topOf(over.current)
    if (height > 0 && (loading || (top !== null && now !== null && Math.abs(now - top) > 1))) element.style.height = `${height}px`
  }, [dock, topOf, timeline, loading])
  return {
    onPointerMove: (event: ReactPointerEvent) => { over.current = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-lane]')?.dataset.lane ?? null : null },
    onPointerLeave: () => {
      over.current = null
      if (dock.current && !loading) dock.current.style.height = ''
    }
  }
}

// Dragging along the ruler or an empty stretch of a lane moves the film to that second. A finger's does once it goes
// along or lifts: one that goes up or down scrolls the lanes, and the film stays where it is. The focus goes to the
// ruler, whose keys go on from there
function useScrub (duration: number) {
  const press = useRef<{ x: number, dragging: boolean } | null>(null)
  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      if (useFilmStore.getState().saving) {
        sayOverFilm(SAVING_HOLDS)
        return
      }
      press.current = { x: event.clientX, dragging: event.pointerType !== 'touch' }
      event.currentTarget.setPointerCapture(event.pointerId)
      if (press.current.dragging) scrubFilm(secondAt(event, event.currentTarget, duration))
    },
    onMouseDown: (event: ReactMouseEvent<HTMLElement>) => {
      // A key takes its own press and its focus
      if (event.button !== 0 || (event.target instanceof Element && event.target.closest('[data-key]'))) return
      event.preventDefault()
      event.currentTarget.closest('[data-lanes]')?.querySelector<HTMLElement>('[data-ruler]')?.focus({ preventScroll: true })
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      const now = press.current
      if (!now) return
      if (!now.dragging && Math.abs(event.clientX - now.x) < DRAG_SLOP) return
      now.dragging = true
      scrubFilm(secondAt(event, event.currentTarget, duration))
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      const now = press.current
      press.current = null
      if (!now || pinched) return
      const second = secondAt(event, event.currentTarget, duration)
      if (!now.dragging) scrubFilm(second)
      endScrub(second)
    },
    // A finger held still until a menu came was asking for it: its lift seeks nothing
    onContextMenu: (event: ReactMouseEvent<HTMLElement>) => {
      if (event.defaultPrevented && !press.current?.dragging) press.current = null
    },
    onPointerCancel: () => {
      if (press.current?.dragging) endScrub(null)
      press.current = null
    }
  }
}
// A lane's time and a row of stretches: along it a finger scrubs, up and down it scrolls the lanes
const SCRUBBED = 'cursor-pointer touch-pan-y select-none'

// ---- The ruler

interface RulerToolProps {
  label: string
  // Its act, and while it has none why, on a line of its own: what the keyboard and a finger read of it too (deck/tips.tsx)
  title: string
  off: boolean
  onClick: () => void
  icon: LucideIcon
}

const RulerTool = ({ label, title, off, onClick, icon: Icon }: RulerToolProps) => (
  <button type="button" data-dock-mark="" aria-label={label} title={title} aria-disabled={off || undefined} onClick={onClick} className={cn('flex h-full w-6 shrink-0 items-center justify-center text-muted-foreground hover:bg-hover hover:text-foreground aria-disabled:text-subtle-foreground aria-disabled:hover:bg-transparent [@media(pointer:coarse)]:w-11', FOCUSED)}>
    <Icon aria-hidden="true" className="h-3.5 w-3.5" />
  </button>
)

// What the second under the pointer takes after it, in px: its gap and the longest of its words
const READOUT_ROOM = 80

// The ruler as the film's slider: a press or a drag seeks, the seek bar's keys move it, and the second under a resting
// pointer is said on it. A leaf on the reported time: its marks are handed in
function SeekRuler ({ duration, children }: { duration: number, children: ReactNode }) {
  const time = useFilmStore(state => state.seekTo ?? state.time)
  const blocked = useFilmStore(state => state.waiting || state.saving !== null)
  const scrub = useScrub(duration)
  // The second under a resting pointer, said after it, clear of the hand, or before it where the lanes' edge is near
  const [hover, setHover] = useState<{ second: number, before: boolean } | null>(null)
  const onKeyDown = (event: ReactKeyboardEvent) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const key = SLIDER_SEEK_KEYS[event.key]
    if (event.key === ' ' && !event.repeat) playHere()
    else if (key && !blocked) seekWith(key, duration)
    else if (!key && event.key !== ' ') return
    event.preventDefault()
  }
  return (
    <div
      {...scrub}
      onPointerMove={(event) => {
        scrub.onPointerMove(event)
        if (event.pointerType !== 'mouse') return
        const lanes = event.currentTarget.closest('[data-lanes]')
        const edge = lanes ? lanes.getBoundingClientRect().left + lanes.clientWidth : window.innerWidth
        setHover({ second: secondAt(event, event.currentTarget, duration), before: event.clientX + READOUT_ROOM > edge })
      }}
      onPointerLeave={() => setHover(null)}
      onKeyDown={onKeyDown}
      role="slider"
      tabIndex={0}
      data-ruler=""
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration * 10) / 10}
      aria-valuenow={Math.round(time * 10) / 10}
      aria-valuetext={`${clock(time, true)} of ${clock(duration)}`}
      aria-disabled={blocked || undefined}
      className={cn(TIME, 'cursor-pointer touch-none select-none', FOCUSED)}
    >
      {children}
      {hover !== null && (
        <span aria-hidden="true" data-ruler-readout="" className={cn('pointer-events-none absolute inset-y-0 z-[1] flex items-center whitespace-nowrap border border-input bg-popover px-1 font-mono text-data tabular-nums text-foreground', hover.before ? '-translate-x-[calc(100%+0.5rem)]' : 'translate-x-4')} style={{ left: shareOf(hover.second, duration) }}>
          {clock(hover.second, true)}
        </span>
      )}
    </div>
  )
}

function Ruler ({ timeline, axis }: { timeline: Timeline, axis: TimeAxis }) {
  const { plan } = timeline
  const { duration } = plan
  const zoom = useTimelineStore(state => state.zoom)
  // As many seconds as the width in sight has room for: a narrow screen's lanes hold two or three. What is marked is the
  // stretch in sight and the next, so a scroll draws marks once a stretch
  const [width, setWidth] = useState(0)
  const [stretch, setStretch] = useState(0)
  const row = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const bar = row.current?.querySelector('[data-ruler]')
    const element = bar?.closest('[data-lanes]')
    if (!element || !bar) return
    const measure = () => {
      const wide = Math.round(bar.getBoundingClientRect().width / useTimelineStore.getState().zoom * 10) / 10
      setWidth(wide)
      setStretch(wide > 0 ? Math.floor(element.scrollLeft / wide) : 0)
    }
    measure()
    const watch = new ResizeObserver(measure)
    watch.observe(bar)
    element.addEventListener('scroll', measure, { passive: true })
    return () => {
      watch.disconnect()
      element.removeEventListener('scroll', measure)
    }
  }, [])
  const marks = useMemo(() => {
    if (width <= 0) return null
    const span = duration / zoom
    const from = Math.max(0, (stretch - 0.25) * span)
    const to = Math.min(duration, (stretch + 2.25) * span)
    const seconds = rulerMarks(duration, rulerMost(width, duration, span) * (to - from) / span, from, to)
    const sides = rulerSides(seconds, duration, width * zoom)
    return seconds.map((second, index) => (
      <span
        key={second}
        data-ruler-second=""
        className={cn('absolute top-0 flex h-full items-center whitespace-nowrap border-input font-mono text-data tabular-nums text-subtle-foreground', sides[index] === 'before' ? '-translate-x-full border-r pr-1' : 'border-l pl-1')}
        style={{ left: shareOf(second, duration) }}
      >
        {sides[index] && clock(second, inTenths(seconds))}
      </span>
    ))
  }, [duration, width, zoom, stretch])
  const whole = zoom <= 1
  const closest = width > 0 && zoom >= closestZoom(plan, width) * 0.999
  return (
    <div ref={row} className={cn('sticky top-0 z-[4] grid border-b border-input bg-card', NAMES, DOCK_LANE)}>
      <div className={cn(NAME, 'flex min-w-0 items-center pl-2')}>
        <span className="min-w-0 flex-1 truncate text-subtle-foreground">
          <span className="font-mono text-data tabular-nums">{timeline.lanes.length}</span> {timeline.lanes.length === 1 ? 'lane' : 'lanes'}
        </span>
        <RulerTool label="Show the whole film" title={whole ? 'Show the whole film\nIt is all in sight already' : 'Show the whole film'} off={whole} onClick={axis.fit} icon={MoveHorizontal} />
        <RulerTool label="Zoom the timeline out" title={whole ? 'Zoom out\nThe whole film is in sight already' : withKeys('Zoom out', `−, or ${ZOOM_WHEEL}`)} off={whole} onClick={() => { axis.zoomBy(1 / ZOOM_STEP) }} icon={ZoomOut} />
        <RulerTool label="Zoom the timeline in" title={closest ? 'Zoom in\nThe timeline is zoomed in all the way already' : withKeys('Zoom in at the playhead', `+, or ${ZOOM_WHEEL}`)} off={closest} onClick={() => { axis.zoomBy(ZOOM_STEP) }} icon={ZoomIn} />
      </div>
      <SeekRuler duration={duration}>{marks}</SeekRuler>
    </div>
  )
}

// A row of stretches of the film: its shots, its captions, what is said
const Spans = memo(function Spans ({ name, spans, duration }: { name: string, spans: TimelineSpan[], duration: number }) {
  const scrub = useScrub(duration)
  if (spans.length === 0) return null
  return (
    <div className={cn('grid border-b border-border bg-card', NAMES, DOCK_SPAN)}>
      <span className={cn(NAME, 'truncate px-2 leading-6 text-subtle-foreground')}>{name}</span>
      <div {...scrub} className={cn(TIME, SCRUBBED)}>
        {spans.map((span, index) => (
          <span
            key={index}
            title={`${span.label} · ${clock(span.from)} to ${clock(span.to)}`}
            className={cn(PLATE, 'border-l border-ring')}
            style={{ left: shareOf(span.from, duration), width: `${Math.max((span.to - span.from) / duration, 0) * 100}%` }}
          >
            <span className={PLATE_WORDS}>{span.label}</span>
          </span>
        ))}
      </div>
    </div>
  )
})

// ---- A lane

interface LaneProps {
  lane: TimelineLane
  timeline: Timeline
  // What it waits for to change anything in this film, the entry of its gate; empty where it acts
  waits: string
}

const placesIn = (places: string) => new Set(places === '' ? [] : places.split(',').map(Number))

// What the focus goes along in a lane, in the order it stands: its name, its button for a key, its keys
const STOPS = '[aria-haspopup="menu"], [data-add-key], [data-key]'
const stopOf = (element: Element) => element.getAttribute('data-key') ?? (element.hasAttribute('data-add-key') ? 'add' : 'name')

// The same place of the lane above or below: its name, its button, or its key nearest in time
function acrossLanes (from: HTMLElement, way: 1 | -1) {
  const rows = [...from.closest('[data-lanes]')?.querySelectorAll<HTMLElement>('[data-lane]') ?? []]
  const row = rows[rows.findIndex(entry => entry.contains(from)) + way]
  if (!row) return null
  const stop = stopOf(from)
  if (stop === 'name') return row.querySelector<HTMLElement>('[aria-haspopup="menu"]')
  const add = row.querySelector<HTMLElement>('[data-add-key]')
  if (stop === 'add') return add
  const place = (element: Element) => element.getBoundingClientRect().left
  const at = place(from)
  return [...row.querySelectorAll<HTMLElement>('[data-key]')].reduce<HTMLElement | null>((nearest, key) => !nearest || Math.abs(place(key) - at) < Math.abs(place(nearest) - at) ? key : nearest, null) ?? add
}

// One thing the film moves: its name, which opens its menu, its value now, a button for a key at the playhead, and its
// keys. One Tab stop, which the arrows go along
const Lane = memo(function Lane ({ lane, timeline, waits }: LaneProps) {
  const { plan } = timeline
  const { duration } = plan
  const scrub = useScrub(duration)
  // Where the last press on its time came down, by which its click is told from a drag along it
  const pressedAt = useRef(0)
  const row = useRef<HTMLDivElement>(null)
  const pickedPlaces = useTimelineStore(state => placesOn(state.picks, lane.id))
  // The keys of this lane that are being moved, and by how much
  const heldPlaces = useTimelineStore(state => state.held ? placesOn(state.held.picks, lane.id) : '')
  const by = useTimelineStore(state => state.held && placesOn(state.held.picks, lane.id) !== '' ? state.held.by : 0)
  const picked = useMemo(() => placesIn(pickedPlaces), [pickedPlaces])
  const held = useMemo(() => placesIn(heldPlaces), [heldPlaces])
  const press = useRef<{ index: number, x: number, adds: boolean, picks: readonly TimelinePick[] | null, made: boolean } | null>(null)
  // The click that a press on a key ends in is the press's own; one that comes alone, a screen reader's, picks the key
  const pressedKey = useRef(false)
  const { times, values, eases } = lane.track
  // The keys that only carry an angle past the half turn are not drawn: the hand made none of them
  const carriers = useMemo(() => carriersIn(lane), [lane])
  const shownKeys = keyframesOf(lane)
  const drawn = times.length <= MOST_KEYS
  // Where a key stands, one in the hand where it is held
  const shownAt = (index: number) => held.has(index) ? secondBy(times[index], by) : times[index]

  // Where Tab comes into the lane: where the focus last stood in it, else on its first picked key, else its first
  const [stood, setStood] = useState('')
  const isKey = (stop: string) => drawn && stop !== '' && times[Number(stop)] !== undefined && !carriers.has(Number(stop))
  const stop = stood === 'name' || stood === 'add' || isKey(stood)
    ? stood
    : drawn ? String([...picked][0] ?? times.findIndex((_, index) => !carriers.has(index))) : 'name'

  const pickOf = (index: number): TimelinePick => ({ lane: lane.id, index })
  const goTo = (index: number) => {
    useTimelineStore.getState().pick([pickOf(index)])
    seekFilm(times[index])
  }
  const toggle = (index: number) => {
    const { picks, pick } = useTimelineStore.getState()
    const me = pickOf(index)
    pick(isAmong(picks, me) ? picks.filter(entry => entry.lane !== me.lane || entry.index !== me.index) : [...picks, me])
  }
  // The keys that go with this one: the picked it is among, less those of lanes the film makes by itself, else it alone
  const together = (index: number, adds = false) => {
    const { picks, pick } = useTimelineStore.getState()
    const me = pickOf(index)
    const among = isAmong(picks, me)
    const all = among ? picks : adds ? [...picks, me] : [me]
    if (!among) pick(all)
    return all.filter(entry => timeline.lanes.find(other => other.id === entry.lane)?.editable)
  }

  const keyDown = (event: ReactPointerEvent<HTMLButtonElement>, index: number) => {
    if (event.button !== 0) return
    event.stopPropagation()
    flushEdits()
    event.currentTarget.setPointerCapture(event.pointerId)
    // Its keys are heard while it is dragged: Escape puts it back
    event.currentTarget.focus({ preventScroll: true })
    pressedKey.current = true
    press.current = { index, x: event.clientX, adds: event.ctrlKey || event.metaKey || event.shiftKey, picks: null, made: false }
  }
  const keyMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const now = press.current
    const cell = event.currentTarget.parentElement
    if (!now || !cell || now.made) return
    if (!now.picks) {
      if (Math.abs(event.clientX - now.x) < DRAG_SLOP) return
      if (!lane.editable) {
        now.made = true
        refuseMade()
        return
      }
      now.picks = together(now.index, now.adds)
      watchCancel(() => {
        press.current = null
        dropKeys()
      })
    }
    holdKeys(now.picks, moveBy(timeline.lanes, now.picks, pickOf(now.index), secondAt(event, cell, duration), plan))
  }
  const keyUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const now = press.current
    press.current = null
    if (!now) return
    event.stopPropagation()
    if (now.picks) releaseKeys()
    else if (now.made) return
    else if (now.adds) toggle(now.index)
    else goTo(now.index)
  }
  // The arrows move the picked keys by a frame, ten with Shift; Delete takes them out; Enter picks this one alone and goes
  // to its second; Ctrl with Space or Enter picks it beside the others; Escape puts back what is being moved. The rest
  // is the lane's, the dock's and the player's, Space too, which a button would keep to itself
  const keyKey = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.altKey) return
    const way = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    const removes = event.key === 'Delete' || event.key === 'Backspace'
    if (event.ctrlKey || event.metaKey) {
      if (event.key !== ' ' && event.key !== 'Enter') return
      toggle(index)
    } else if (event.key === 'Escape' && useTimelineStore.getState().held) {
      event.stopPropagation()
      press.current = null
      dropKeys()
    } else if (event.key === 'Enter') goTo(index)
    else if (event.key === ' ') {
      if (!event.repeat) playHere()
    } else if (way !== 0 || removes) {
      const { held: hand } = useTimelineStore.getState()
      const picks = together(index)
      if (picks.length === 0) refuseMade()
      else if (removes) removeKeysOf(picks)
      else {
        const asked = times[index] + (hand && isAmong(hand.picks, pickOf(index)) ? hand.by : 0) + way * (event.shiftKey ? 10 : 1) / plan.fps
        nudgeKeys(picks, moveBy(timeline.lanes, picks, pickOf(index), asked, plan))
      }
    } else return
    event.preventDefault()
  }
  const addAt = (second: number) => {
    if (lane.editable) addKeyOf(lane, second, undefined, () => requestAnimationFrame(focusPicked))
    else refuseMade()
  }
  const laneItems: MenuItem[] = [
    {
      label: shownKeys === 1 ? 'Pick its keyframe' : `Pick its ${shownKeys} keyframes`,
      onSelect: () => useTimelineStore.getState().pick(times.flatMap((_, index) => carriers.has(index) ? [] : [pickOf(index)]))
    },
    { label: 'Remove lane', rule: true, blocked: lane.editable ? undefined : MADE, onSelect: () => { if (lane.editable) removeLaneOf(lane); else refuseMade() } }
  ]
  // A right click on a keyframe picks it, a set that holds it stays, and on a lane's time it offers one there; the
  // lane's own items follow either
  const itemsAt = (event: MouseEvent) => {
    const on = event.target instanceof Element ? event.target : null
    const key = on?.closest<HTMLElement>('[data-key]')
    const cell = on?.closest('[data-lane-time]')
    if (!key && !cell) return
    const rest = laneItems.map((item, index) => index === 0 ? { ...item, rule: true } : item)
    if (!key) {
      const second = secondAt(event, cell!, duration)
      return [{ label: 'Add keyframe here', blocked: lane.editable ? undefined : MADE, onSelect: () => addAt(second) }, ...rest]
    }
    const own = together(Number(key.dataset.key))
    const what = own.length > 1 ? countOfKeys(own.length) : 'keyframe'
    const blocked = own.length > 0 ? undefined : MADE
    return [
      { label: `Copy ${what}`, keys: COPY_KEYS, blocked, onSelect: () => { if (own.length > 0) copyPicks(); else refuseMade() } },
      { label: `Delete ${what}`, keys: 'Delete', blocked, onSelect: () => { if (own.length > 0) removeKeysOf(own); else refuseMade() } },
      ...rest
    ]
  }
  // Along the lane, and to the ones above and below
  const rowKey = (event: ReactKeyboardEvent<HTMLElement>) => {
    const from = event.target
    // What a menu hears is its own
    if (!(from instanceof HTMLElement) || !event.currentTarget.contains(from) || event.defaultPrevented || event.altKey || !from.matches(STOPS)) return
    const across = event.key === 'ArrowUp' ? -1 : event.key === 'ArrowDown' ? 1 : 0
    const along = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (across !== 0 && !event.ctrlKey && !event.metaKey) reach(acrossLanes(from, across))
    else if (along !== 0) {
      const stops = [...event.currentTarget.querySelectorAll<HTMLElement>(STOPS)]
      reach(stops[stops.indexOf(from) + along])
    } else return
    event.preventDefault()
  }

  return (
    <div
      ref={row}
      role="group"
      aria-label={lane.name}
      data-lane={lane.id}
      onKeyDown={rowKey}
      onFocus={(event) => { if (event.currentTarget.contains(event.target) && event.target.matches(STOPS)) setStood(stopOf(event.target)) }}
      className={cn('grid border-b border-border', NAMES, DOCK_LANE, picked.size > 0 ? 'bg-popover' : 'bg-card')}
    >
      <div className={cn(NAME, 'flex min-w-0 items-center gap-2 pr-1.5')}>
        <PopMenu
          label={`${lane.name}${waits ? `, which waits for ${waitsFor(waits)}` : ''}: its lane's menu`}
          around={row}
          itemsAt={itemsAt}
          arrowsPass
          roving={stop !== 'name'}
          items={laneItems}
          className={cn('h-full w-auto min-w-12 flex-1 justify-start pl-2 pr-0 text-label hover:bg-hover max-md:[@media(pointer:coarse)]:h-full max-md:[@media(pointer:coarse)]:w-auto', FOCUSED, waits ? 'text-subtle-foreground' : 'text-foreground')}
        >
          <span className="truncate">{lane.name}</span>
        </PopMenu>
        <LaneValue lane={lane} />
        {/* The box is drawn 20 px; what takes the press is the row's height, and a finger's */}
        <button
          type="button"
          data-add-key=""
          data-dock-mark=""
          tabIndex={stop === 'add' ? 0 : -1}
          aria-disabled={!lane.editable || undefined}
          onClick={() => { if (lane.editable) addKeyOf(lane, playheadAt()); else refuseMade() }}
          aria-label={`Add a keyframe to ${lane.name} at the playhead`}
          title={lane.editable ? 'Add a keyframe at the playhead' : `Add a keyframe\n${MADE}`}
          className={cn('group/add flex h-full w-6 shrink-0 items-center justify-center text-muted-foreground hover:text-foreground aria-disabled:text-subtle-foreground [@media(pointer:coarse)]:-mr-1.5 [@media(pointer:coarse)]:w-11', FOCUSED)}
        >
          <span aria-hidden="true" className="flex h-5 w-5 items-center justify-center border border-input group-hover/add:border-foreground group-aria-disabled/add:border-border">
            <Plus className="h-3 w-3" />
          </span>
        </button>
      </div>
      <div
        {...scrub}
        data-lane-time=""
        onPointerDownCapture={(event) => { pressedAt.current = event.clientX }}
        // A click on its empty time lets the picked keys go, as Escape does
        onClick={(event) => {
          const { picks, pick } = useTimelineStore.getState()
          if (picks.length === 0 || event.ctrlKey || event.metaKey || event.shiftKey) return
          if ((event.target as Element).closest('[data-key]') || Math.abs(event.clientX - pressedAt.current) >= DRAG_SLOP) return
          pick([])
        }}
        onDoubleClick={(event) => {
          if (event.target instanceof Element && event.target.closest('[data-key]')) return
          addAt(secondAt(event, event.currentTarget, duration))
        }}
        className={cn(TIME, SCRUBBED)}
      >
        {/* From its first key to its last the lane moves; a repeating one goes on to the film's end */}
        <span aria-hidden="true" className="timeline-span absolute top-1/2 h-px bg-input" style={{ left: shareOf(shownAt(0), duration), right: lane.track.every !== undefined ? 0 : `calc(100% - ${shareOf(shownAt(times.length - 1), duration)})` }} />
        {!drawn && (
          <span
            className={cn(PLATE, 'border-x border-ring [@media(pointer:coarse)]:inset-y-3', picked.size > 0 && 'bg-muted text-foreground')}
            style={{ left: shareOf(times[0], duration), width: `${Math.max((times[times.length - 1] - times[0]) / duration, 0) * 100}%` }}
            title={`${times.length} keyframes from ${clock(times[0], true)} to ${clock(times[times.length - 1], true)}: too many to show one by one`}
          >
            <span className={PLATE_WORDS}>{times.length} keyframes</span>
          </span>
        )}
        {drawn && times.map((_, index) => {
          if (carriers.has(index)) return null
          const place = index - [...carriers].filter(at => at < index).length
          const shown = shownAt(index)
          const isPicked = picked.has(index)
          return (
            <button
              key={index}
              type="button"
              data-key={index}
              tabIndex={stop === String(index) ? 0 : -1}
              onPointerDown={event => keyDown(event, index)}
              onPointerMove={keyMove}
              onPointerUp={keyUp}
              onPointerCancel={() => { if (press.current?.picks) dropKeys(); press.current = null }}
              onClick={() => { if (!pressedKey.current) goTo(index); pressedKey.current = false }}
              // Nor is the lift after its menu a press of the key, which would pick it alone and seek
              onContextMenu={() => { if (!press.current?.picks) press.current = null }}
              onKeyDown={event => keyKey(event, index)}
              // Space plays the film as the key goes down: its coming up is no press of the button
              onKeyUp={(event) => { if (event.key === ' ') event.preventDefault() }}
              // A run of the arrows ends as the key is left
              onBlur={flushEdits}
              aria-label={`${lane.name}, keyframe ${place + 1} of ${shownKeys}: ${valueWords(lane, values[index])} at ${secondText(shown, plan.fps)}`}
              aria-pressed={isPicked}
              title={`${valueWords(lane, values[index])} · ${secondText(shown, plan.fps)}${index > 0 && !lane.track.toggle && !lane.track.words ? ` · arrives ${ARRIVALS[eases[index]]}` : ''}`}
              // The mark is 12 px; what takes the press is an upright square of the lane's height about it, a finger's too
              className={cn(
                'timeline-key absolute top-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border outline-none before:absolute before:left-1/2 before:top-1/2 before:size-6 before:-translate-x-1/2 before:-translate-y-1/2 before:-rotate-45 [@media(pointer:coarse)]:before:size-11',
                'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
                isPicked ? 'z-[1] border-foreground bg-primary' : 'border-muted-foreground bg-card hover:bg-input',
                lane.editable ? 'cursor-ew-resize' : 'cursor-pointer'
              )}
              style={{ left: shareOf(shown, duration) }}
            />
          )
        })}
      </div>
    </div>
  )
})

// ---- The header

// What a lane can be made for, as the field's list writes it: its name, where it lives, and what it waits for to
// change anything in this film
interface Free {
  id: string
  name: string
  place: string
  hint: string
  waits: string
}

// What each lane waits for in the film with the hand's settings over it, the entry of its gate; empty where it acts
function waitingIn (timeline: Timeline) {
  const entryOf = waitsIn(timeline, handNow()?.settings ?? {})
  return (id: string) => entryOf(id) ?? ''
}

// The things a lane can be made for, with what each is found by: the film's own pace and dark first, then the
// settings by their rows' names, groups and hints, as the palette finds them; a category's own switch, which has no
// row of its own, by its category
function soughtLanes (timeline: Timeline): Sought<Free>[] {
  const rows = new Map(settingIndex().map(row => [row.key, row]))
  const waitsOf = waitingIn(timeline)
  return freeLanes(timeline).map((id): Sought<Free> => {
    const row = rows.get(id)
    const waits = waitsOf(id)
    if (row) return soughtSetting({ id, name: row.name, place: placeOf(row), hint: row.hint, waits }, row, waits ? 0.75 : 0)
    const category = categoryOf(id)
    const name = laneName(id)
    if (!category) return { item: { id, name, place: 'The film', hint: '', waits }, names: [name], around: 'film pace dark slow motion time scale speed', lean: -3.5 }
    const place = placeOf({ category, group: '', name })
    return { item: { id, name, place, hint: '', waits }, names: [name], around: place }
  })
}

const waitWords = (name: string, waits: string) =>
  `${name} changes nothing in this film until ${readGate(waits).map(part => `${nameOfSetting(part.key)} is ${standOf(part)}`).join(' or ')}`

const laneLine = (free: Free): FindLine => ({
  key: free.id,
  name: free.name,
  title: [free.hint, free.waits && waitWords(free.name, free.waits)].filter(Boolean).join('. ') || undefined,
  kind: 'lane',
  facts: () => (
    <>
      {free.waits && <span className="min-w-0 max-w-[11rem] shrink truncate text-micro text-subtle-foreground">waits for {waitsFor(free.waits)}</span>}
      <FoundIn>{free.place}</FoundIn>
    </>
  )
})

// A lane for a setting the film does not move yet, found by its name as the palette finds it (find_list.tsx), with its
// first key at the playhead. The film stands still from the moment the field is entered, so that second is the one meant.
// Its list opens up, over the player: under it the dock may be two lanes tall
function AddLane ({ timeline }: { timeline: Timeline }) {
  const find = useCallback((query: string) => rankByWords(query, soughtLanes(timeline)), [timeline])
  return (
    <FindField
      label="Add a lane: find a setting for the film to change"
      placeholder="Add a setting's lane"
      find={find}
      line={laneLine}
      onTake={({ id, name }) => addLaneOf(id, name)}
      takenMovesFocus
      onFocus={pauseFilm}
      nothing="No setting matches. Try a setting's name or what it does: zoom, glow, spin, speed."
      marks={LANE_MARKS}
      // On a narrow screen the list takes the dock's width, not the field's place in it
      className="h-6 w-44 min-w-0 border border-input max-md:static max-md:flex-1 [@media(pointer:coarse)]:h-11 [&_input]:text-ellipsis"
      fieldClassName="px-1.5"
      listClassName="bottom-full top-auto z-10 mb-1 max-h-[min(21rem,40vh)] max-w-full md:max-w-[min(36rem,60vw)] w-[36rem]"
    />
  )
}
const LANE_MARKS = { 'data-lane-field': '' }

// A lane's keys that the hand made, the ones drawn: those that only carry an angle past the half turn are none
const keyframesOf = (lane: TimelineLane) => lane.track.times.length - carriersIn(lane).size

// What the picked lane waits for, and whether it is a new keyframe's value. A film that plays passes a second a frame,
// and what is said of one waits until it stands
function laneWords (lane: TimelineLane, waits: string, away: number | null, fps: number) {
  if (!lane.editable) return MADE
  if (waits) return waitWords(lane.name, waits)
  if (lane.track.times.length !== 1) return ''
  if (away !== null) return `New keyframe at ${secondText(away, fps)}: set its value`
  return `${lane.name} has one keyframe, so it stands still: go to another second and set its value there`
}

// The one line under the header's controls, always in its place, so nothing under it moves as it speaks: what was
// wrong with a change, that one is being applied, what the field in hand takes, or else what the film has of the hand's
// and what Keep would write, why there is nothing, and what the picked lane waits for. Keep is described by it. A change or
// a setting the driver has to make programs for waits here too, with how far that has come, in the place of the plate
// over the picture (FilmWaitLine of film_player.tsx), which speaks it to a screen reader
function DockLine ({ id, hint, lane, waits: lacks, timeline }: { id: string, hint: Hint | null, lane: TimelineLane | undefined, waits: string, timeline: Timeline }) {
  const keeps = useFilmStore(state => state.keeps)
  const playing = useFilmStore(state => state.playing)
  const saving = useFilmStore(state => state.saving !== null)
  // The values and the second it writes are read as they change
  useFilmStore(state => state.changed)
  useFilmStore(state => state.keeps.length > 0 && !state.playing ? state.seekTo ?? state.time : null)
  const away = useAway(lane, timeline.plan)
  const problem = useTimelineStore(state => state.problem)
  // A change the planner takes a while over says so
  const pending = useTimelineStore(state => state.pending > 0)
  const reading = useLate(pending)
  // A film's first picture and a save say their wait themselves
  const pictured = useFilmStore(state => state.status === 'ready' && !state.waiting)
  const wait = useFilmWait()
  const waits = useLate(wait !== null && pictured && !saving)
  const blocked = keepBlocked({ keeps, playing, saving })
  const rest = !blocked
    ? keepWords(timeline.lanes, keyframesOf)
    : (keeps.length === 0 && !saving && lane && laneWords(lane, lacks, playing ? null : away, timeline.plan.fps)) || blocked
  const wrong = problem !== '' || hint?.wrong === true
  const working = (reading || waits) && !wrong
  const work = waits && wait ? `${pending ? 'Applying your change' : `Preparing ${wait.what}`}… ${wait.words}` : 'Applying your change…'
  const words = problem || (hint?.wrong ? hint.words : working ? work : hint?.words ?? rest)
  return (
    <p id={id} role="status" title={words} className={cn(DOCK_LINE, wrong ? 'text-destructive' : 'text-muted-foreground')}>
      {working && <Spinner className="h-3 w-3" />}
      {/* A field says to a screen reader itself what it takes */}
      <span aria-hidden={(working && waits) || (hint !== null && words === hint.words && !hint.wrong) ? true : undefined} className={cn(DOCK_WORDS, working && 'tabular-nums')}>{words}</span>
    </p>
  )
}

// The last step made on the film taken back, and put again: the pointer's twins of the keys, each naming its step. Under
// 48rem alone, where the bar has room for neither
function DockHistory () {
  const last = useTimelineStore(state => state.history[state.history.length - 1]?.label ?? '')
  const next = useTimelineStore(state => state.ahead[state.ahead.length - 1]?.label ?? '')
  return (
    <>
      <DockTool className="md:hidden" data-film-undo="" label={last ? `Undo ${last}` : 'Undo'} aria-keyshortcuts="Control+Z" title={withKeys(last ? `Undo ${last}` : 'Nothing to undo', UNDO_KEYS)} off={!last} onClick={() => { if (last) undoStep() }}>
        <Undo2 aria-hidden="true" />
      </DockTool>
      <DockTool className="md:hidden" data-film-redo="" label={next ? `Redo ${next}` : 'Redo'} aria-keyshortcuts="Control+Shift+Z" title={withKeys(next ? `Redo ${next}` : 'Nothing to redo', REDO_KEYS)} off={!next} onClick={() => { if (next) redoStep() }}>
        <Redo2 aria-hidden="true" />
      </DockTool>
    </>
  )
}

// A film nothing moves in: what to do next, in the order it is done
function NothingMoves () {
  return (
    // Over the playhead's line, which would run through its words, and in sight however far the time is scrolled
    <div className="sticky left-0 z-[3] flex w-[100cqw] flex-wrap items-center gap-x-3 gap-y-2 bg-card px-2 py-3 text-muted-foreground">
      <p>Nothing moves in this film yet. Go to the second a move should end at, drag the picture to turn it or change a setting, then press Keep.</p>
      <Button variant="outline" size="sm" onClick={askPalette}>
        <SlidersHorizontal aria-hidden="true" />
        Change a setting
      </Button>
    </div>
  )
}

// A finger holds no key to pick several by, and what this says stands whole on a phone, where no tip shows the rest
const HOW = keysOrTouch(`Pick a keyframe to change it, several with ${sayWay(['Ctrl'])}. Double-click a lane for a new keyframe`, 'Tap a keyframe to change it, a lane\'s name to pick all')

// Keys go by the page's own clipboard, so the last thing copied is what is pasted: keys over the timeline, a film onto the
// page. Heard on the way down for the paste, since the film mode opens what is pasted
function useKeyClipboard () {
  useEffect(() => {
    const copy = (event: ClipboardEvent) => {
      if (!event.clipboardData || isTextEntry(event.target) || document.getSelection()?.type === 'Range') return
      const text = copyPicked()
      if (text === null) return
      event.clipboardData.setData('text/plain', text)
      event.preventDefault()
    }
    const paste = (event: ClipboardEvent) => {
      const clip = isTextEntry(event.target) ? null : readClip(event.clipboardData?.getData('text/plain') ?? '')
      if (!clip) return
      event.preventDefault()
      event.stopImmediatePropagation()
      pasteCopied(clip)
    }
    window.addEventListener('copy', copy)
    window.addEventListener('paste', paste, true)
    return () => {
      window.removeEventListener('copy', copy)
      window.removeEventListener('paste', paste, true)
    }
  }, [])
}

function FilmTimeline () {
  const status = useFilmStore(state => state.status)
  const revision = useTimelineStore(state => state.revision)
  const picks = useTimelineStore(state => state.picks)
  const taken = useFilmStore(state => state.changed)
  const [hint, setHint] = useState<Hint | null>(null)
  const lineId = useId()
  const dock = useRef<HTMLElement>(null)
  const lanes = useRef<HTMLDivElement>(null)

  // The film is read again when another is opened and after every change taken, both told by the revision, which comes
  // with the keys then picked: the name a first change gives the film comes before it
  const read = useMemo(() => {
    const film = status === 'ready' ? filmSource() : null
    if (!film) return { note: 'No film is open' }
    if (film.kind !== 'film') return { note: 'A reel is its clips: open a clip to see its timeline' }
    try {
      return film.plan ? { timeline: readTimeline(film.source, film.plan) } : { note: 'No film is open' }
    } catch (error) {
      return { note: error instanceof Error ? error.message : String(error) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, revision])

  const { timeline } = read
  const axis = useTimeAxis(lanes, timeline)
  const still = useStillHeight(dock, timeline, status === 'loading')
  useKeyClipboard()

  // Read again as a setting is moved in the deck, which may open a gate
  const waits = useMemo(() => {
    const waitsOf = timeline && taken ? waitingIn(timeline) : () => ''
    return new Map(timeline?.lanes.map(lane => [lane.id, waitsOf(lane.id)]))
  }, [timeline, taken])

  const only = picks.length === 1 ? picks[0] : null
  const lane = only ? timeline?.lanes.find(entry => entry.id === only.lane) : undefined
  const key = lane && only && only.index < lane.track.times.length ? only.index : null

  // Escape lets the picked keys go, the focus on the last; + and - zoom the time; K plays with the focus on any of the
  // dock's buttons. Every other key that nothing here took goes on to the player
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.ctrlKey || event.altKey || event.metaKey) return
    const typed = isTextEntry(event.target) || (event.target instanceof Element && event.target.closest('[role="menu"]') !== null)
    if (event.key === 'Escape' && picks.length > 0) {
      event.stopPropagation()
      if (event.target instanceof Element && event.target.closest('header')) focusPicked()
      useTimelineStore.getState().pick([])
    } else if (typed) return
    else if (event.key === '+' || event.key === '=') axis.zoomBy(ZOOM_STEP)
    else if (event.key === '-' || event.key === '_') axis.zoomBy(1 / ZOOM_STEP)
    else if (event.key.toLowerCase() === 'k' && !event.repeat) playHere()
    else return
    event.preventDefault()
  }

  return (
    <section ref={dock} aria-label="Timeline" onKeyDown={onKeyDown} className={DOCK}>
      <header className={DOCK_HEADER}>
        <div className={DOCK_ROWS}>
          <div className={cn(DOCK_ROW, '[@container(min-width:66rem)]:shrink-0')}>
            <h2 className="sr-only">Timeline</h2>
            {timeline && (
              <>
                <DockHistory />
                <DockPaste />
                <DockKeep describedBy={lineId} />
                <AddLane timeline={timeline} />
              </>
            )}
          </div>
          <div className={cn(DOCK_ROW, '[@container(min-width:66rem)]:flex-1')}>
            {timeline && (lane && key !== null
              ? <KeyEditor lane={lane} index={key} timeline={timeline} onHint={setHint} />
              : picks.length > 1
                ? <KeysEditor picks={picks} timeline={timeline} />
                : timeline.lanes.length > 0 && <span title={HOW} className="min-w-0 truncate text-subtle-foreground">{HOW}</span>)}
          </div>
        </div>
        {timeline
          ? <DockLine id={lineId} hint={hint} lane={key === null ? undefined : lane} waits={lane ? waits.get(lane.id) ?? '' : ''} timeline={timeline} />
          : <p title={read.note} className={cn(DOCK_LINE, 'text-muted-foreground')}><span className={DOCK_WORDS}>{status === 'loading' ? '' : read.note}</span></p>}
      </header>
      <div ref={lanes} data-lanes="" {...still} className={DOCK_LANES} style={{ '--zoom': useTimelineStore.getState().zoom } as CSSProperties}>
        {timeline && (
          <div className={cn(WHOLE, DOCK_LEAST)}>
            <Ruler timeline={timeline} axis={axis} />
            <Spans name="Shots" spans={timeline.shots} duration={timeline.plan.duration} />
            <Spans name="Captions" spans={timeline.captions} duration={timeline.plan.duration} />
            <Spans name="Speech" spans={timeline.speech} duration={timeline.plan.duration} />
            {timeline.lanes.map(entry => <Lane key={entry.id} lane={entry} timeline={timeline} waits={waits.get(entry.id) ?? ''} />)}
            {timeline.lanes.length === 0 && <NothingMoves />}
            {/* Over the lanes' time, under their names */}
            <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 grid', NAMES)}>
              <span />
              <div className={TIME}><Playhead duration={timeline.plan.duration} /></div>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}

export default FilmTimeline
