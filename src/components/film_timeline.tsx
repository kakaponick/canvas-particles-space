import { memo, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react'
import { Plus, Trash2, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useFilmStore } from '../store/film_store'
import { sayOverScene } from '../store/scene_pointer_store'
import { useTimelineStore } from '../store/timeline_store'
import { EASES, trackValue, type Ease } from '../lib/film_track'
import { clock } from '../lib/film_ui'
import { editFilm, endScrub, filmSource, scrubFilm, seekFilm } from '../lib/film_session'
import {
  addKey, addLane, changeKey, freeKeys, moveKey, onFrame, readTimeline, removeKey, rulerMarks, valueInFilm, valueWords,
  type Timeline, type TimelineLane, type TimelineSpan
} from '../lib/film_timeline'
import type { Patch } from '../lib/agent_values'
import { Spinner } from './controls/pending'
import { useLate } from '../hooks/use_late'

// The film mode's timeline: a dock under the transport (film_player.tsx mounts it) that shows the film as the
// planner understood it, a lane to each thing that moves, with its keys at their seconds, and changes it: a
// key is dragged to another second, given another value or way of arriving, added at the playhead or taken
// out, and a setting the film does not move yet gets a lane. Every change is written into the film's JSON and
// the film is read again (film_timeline.ts, editFilm), so the dock holds no film of its own.
//
// Nothing here renders per frame: the playhead and each lane's value are leaves on the film's reported time,
// which comes a few times a second.

// Another film was opened: its timeline starts with nothing picked and nothing to undo
useFilmStore.subscribe((state, before) => {
  if (state.status === 'loading' && before.status !== 'loading') useTimelineStore.getState().forget()
})

// A pointer moves a key once it has gone this far, in pixels: under it a press picks the key
const DRAG_SLOP = 3
// A lane of more keys than this is drawn as one stretch: a script's drive() writes sixty keys a second, an
// hour of it 216 000, and a button to each would be the page's whole work for seconds
const MOST_KEYS = 200
const NAMES = 'grid-cols-[minmax(0,13rem)_minmax(0,1fr)]'
// A lane's time keeps clear of the dock's edges, so a key at the film's first or last second shows whole
const TIME = 'relative mx-3'

const shareOf = (time: number, duration: number) => `${Math.min(Math.max(time / duration, 0), 1) * 100}%`

// Writes a change into the film; the planner's refusal is shown and the film stays as it was
async function apply (before: Patch, next: Patch, pick?: { lane: string, index: number } | null) {
  const store = useTimelineStore.getState()
  store.setPending(1)
  const problem = await editFilm(next).finally(() => store.setPending(-1))
  if (problem) {
    store.setProblem(problem)
    return
  }
  store.taken(before)
  if (pick !== undefined) store.pick(pick)
}

function undo () {
  const store = useTimelineStore.getState()
  const before = store.takeBack()
  if (!before) return
  store.setPending(1)
  void editFilm(before).finally(() => store.setPending(-1)).then((problem) => {
    store.setProblem(problem ?? '')
    store.refresh()
  })
}

// The second under a pointer along a lane's time
function secondAt (event: { clientX: number }, cell: Element, duration: number) {
  const box = cell.getBoundingClientRect()
  return Math.min(Math.max((event.clientX - box.left) / Math.max(box.width, 1), 0), 1) * duration
}

// The line at the film's second, over every lane. A leaf on the reported time
function Playhead ({ duration }: { duration: number }) {
  const time = useFilmStore(state => state.seekTo ?? state.time)
  const playing = useFilmStore(state => state.playing)
  return (
    <span
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-y-0 z-[2] w-px bg-now', playing && 'transition-[left] duration-200 ease-linear motion-reduce:transition-none')}
      style={{ left: shareOf(time, duration) }}
    />
  )
}

// What a lane's value is at the film's second. A leaf on the reported time
function LaneValue ({ lane }: { lane: TimelineLane }) {
  const time = useFilmStore(state => state.seekTo ?? state.time)
  return <span className="shrink-0 truncate text-right font-mono text-data font-medium tabular-nums leading-6 text-ink-2">{valueWords(lane, trackValue(lane.track, time), true)}</span>
}

// Dragging along the ruler or an empty stretch of a lane moves the film to that second
function useScrub (duration: number) {
  const dragging = useRef(false)
  return {
    onPointerDown: (event: ReactPointerEvent<HTMLElement>) => {
      if (event.button !== 0) return
      dragging.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
      scrubFilm(secondAt(event, event.currentTarget, duration))
    },
    onPointerMove: (event: ReactPointerEvent<HTMLElement>) => {
      if (dragging.current) scrubFilm(secondAt(event, event.currentTarget, duration))
    },
    onPointerUp: (event: ReactPointerEvent<HTMLElement>) => {
      if (!dragging.current) return
      dragging.current = false
      endScrub(secondAt(event, event.currentTarget, duration))
    },
    onPointerCancel: () => {
      if (!dragging.current) return
      dragging.current = false
      endScrub(null)
    }
  }
}

function Ruler ({ timeline }: { timeline: Timeline }) {
  const { duration } = timeline.plan
  const scrub = useScrub(duration)
  return (
    <div className={cn('sticky top-0 z-[3] grid h-6 border-b border-rule-strong bg-surface', NAMES)}>
      <span className="px-2 leading-6 text-ink-3">{timeline.lanes.length} {timeline.lanes.length === 1 ? 'lane' : 'lanes'} · {clock(duration)}</span>
      <div {...scrub} className={cn(TIME, 'cursor-pointer touch-none select-none')} aria-hidden="true">
        {rulerMarks(duration).map(second => (
          <span key={second} className="absolute top-0 h-full whitespace-nowrap border-l border-rule-strong pl-1 font-mono text-data tabular-nums leading-6 text-ink-3" style={{ left: shareOf(second, duration) }}>{clock(second)}</span>
        ))}
      </div>
    </div>
  )
}

// A row of stretches of the film: its shots, its captions, what is said
function Spans ({ name, spans, duration }: { name: string, spans: TimelineSpan[], duration: number }) {
  const scrub = useScrub(duration)
  if (spans.length === 0) return null
  return (
    <div className={cn('grid h-6 border-b border-rule', NAMES)}>
      <span className="truncate px-2 leading-6 text-ink-3">{name}</span>
      <div {...scrub} className={cn(TIME, 'cursor-pointer touch-none select-none overflow-hidden')}>
        {spans.map((span, index) => (
          <span
            key={index}
            title={`${span.label} · ${clock(span.from)} to ${clock(span.to)}`}
            className="absolute inset-y-1 truncate border-l border-ink-3 bg-ink/10 px-1 leading-4 text-ink-2"
            style={{ left: shareOf(span.from, duration), width: `${Math.max((span.to - span.from) / duration, 0) * 100}%` }}
          >
            {span.label}
          </span>
        ))}
      </div>
    </div>
  )
}

interface LaneProps {
  lane: TimelineLane
  timeline: Timeline
  source: Patch
  picked: number | null
}

// One thing the film moves: its name, its value now, a button for a key at the playhead, and its keys
const Lane = memo(function Lane ({ lane, timeline, source, picked }: LaneProps) {
  const { plan } = timeline
  const { duration } = plan
  const scrub = useScrub(duration)
  // The key a pointer is moving, and the second it is held at
  const [held, setHeld] = useState<{ index: number, time: number } | null>(null)
  const press = useRef<{ index: number, x: number, moved: boolean } | null>(null)
  const { times } = lane.track

  const keyDown = (event: ReactPointerEvent<HTMLButtonElement>, index: number) => {
    if (event.button !== 0) return
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    press.current = { index, x: event.clientX, moved: false }
  }
  const keyMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const now = press.current
    const cell = event.currentTarget.parentElement
    if (!now || !cell || !lane.editable) return
    if (!now.moved && Math.abs(event.clientX - now.x) < DRAG_SLOP) return
    now.moved = true
    setHeld({ index: now.index, time: onFrame(secondAt(event, cell, duration), plan) })
  }
  const keyUp = (event: ReactPointerEvent<HTMLButtonElement>) => {
    const now = press.current
    press.current = null
    if (!now) return
    event.stopPropagation()
    if (now.moved && held) {
      setHeld(null)
      void apply(source, moveKey(source, lane.id, now.index, held.time, plan), { lane: lane.id, index: now.index })
      return
    }
    useTimelineStore.getState().pick({ lane: lane.id, index: now.index })
    seekFilm(times[now.index])
  }
  // The arrows move a key by a frame, ten with Shift; Delete takes it out; Enter goes to its second
  const keyKey = (event: ReactKeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = (event.shiftKey ? 10 : 1) / plan.fps
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      useTimelineStore.getState().pick({ lane: lane.id, index })
      seekFilm(times[index])
    } else if (!lane.editable) {
      return
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      void apply(source, moveKey(source, lane.id, index, times[index] + (event.key === 'ArrowLeft' ? -step : step), plan), { lane: lane.id, index })
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      void apply(source, removeKey(source, lane.id, index), null)
    }
  }
  const add = () => {
    const time = useFilmStore.getState().time
    const made = addKey(source, lane, time, trackValue(lane.track, time), plan)
    if (made) void apply(source, made.next, { lane: lane.id, index: made.index })
    else useTimelineStore.getState().setProblem(`${lane.name} already has a keyframe at ${clock(time, true)}`)
  }

  return (
    <div className={cn('grid h-6 border-b border-rule', NAMES, picked !== null && 'bg-ink/5')}>
      <div className="flex min-w-0 items-center gap-2 px-2">
        <span className="min-w-0 flex-1 truncate" title={lane.id}>{lane.name}</span>
        <LaneValue lane={lane} />
        <button
          type="button"
          disabled={!lane.editable}
          onClick={add}
          aria-label={`Add a keyframe to ${lane.name} at the playhead`}
          title={lane.editable ? 'Add a keyframe at the playhead' : 'The film makes this lane by itself: it cannot be edited here'}
          className="flex h-5 w-5 shrink-0 items-center justify-center border border-rule-strong text-ink-2 outline-none hover:border-ink hover:text-ink focus-visible:border-ink disabled:opacity-30"
        >
          <Plus aria-hidden="true" className="h-3 w-3" />
        </button>
      </div>
      <div {...scrub} className={cn(TIME, 'cursor-pointer touch-none select-none')}>
        {/* From its first key to its last the lane moves; a repeating one goes on to the film's end */}
        <span aria-hidden="true" className="absolute top-1/2 h-px bg-ink/30" style={{ left: shareOf(times[0], duration), right: lane.track.every !== undefined ? 0 : `calc(100% - ${shareOf(times[times.length - 1], duration)})` }} />
        {times.length > MOST_KEYS && (
          <span
            className="absolute inset-y-1 truncate border-x border-ink-3 bg-ink/10 px-1 leading-4 text-ink-2"
            style={{ left: shareOf(times[0], duration), width: `${Math.max((times[times.length - 1] - times[0]) / duration, 0) * 100}%` }}
            title={`${times.length} keyframes from ${clock(times[0], true)} to ${clock(times[times.length - 1], true)}: too many to show one by one`}
          >
            {times.length} keyframes
          </span>
        )}
        {times.length <= MOST_KEYS && times.map((time, index) => {
          const shown = held?.index === index ? held.time : time
          const isPicked = picked === index
          return (
            <button
              key={index}
              type="button"
              onPointerDown={event => keyDown(event, index)}
              onPointerMove={keyMove}
              onPointerUp={keyUp}
              onPointerCancel={() => { press.current = null; setHeld(null) }}
              onKeyDown={event => keyKey(event, index)}
              aria-label={`${lane.name}, keyframe ${index + 1} of ${times.length}: ${valueWords(lane, lane.track.values[index])} at ${clock(shown, true)}`}
              aria-pressed={isPicked}
              title={`${valueWords(lane, lane.track.values[index])} · ${clock(shown, true)}${index > 0 ? ` · ${lane.track.eases[index]}` : ''}`}
              className={cn(
                'absolute top-1/2 z-[1] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border outline-none focus-visible:ring-2 focus-visible:ring-ink',
                isPicked ? 'border-ink bg-ink' : 'border-ink-2 bg-surface hover:bg-ink/40',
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

const FIELD = 'h-6 min-w-0 border border-rule-strong bg-transparent px-1 text-label text-ink outline-none focus-visible:border-ink'

// The picked key: its second, its value by the lane's kind, how the value arrives, and its removal
function KeyEditor ({ lane, index, timeline, source }: { lane: TimelineLane, index: number, timeline: Timeline, source: Patch }) {
  const { plan } = timeline
  const pick = { lane: lane.id, index }
  const value = lane.track.values[index]
  const change = (next: unknown) => { void apply(source, changeKey(source, lane.id, index, { value: next }), pick) }
  // A field is written on Enter and on leaving it
  const onEnter = (event: ReactKeyboardEvent<HTMLInputElement>) => { if (event.key === 'Enter') event.currentTarget.blur() }
  // What the fields are built anew by. A track of texts holds a key's place among them, which stays as its text changes
  const fresh = `${lane.id}:${index}:${lane.track.times[index]}:${lane.track.words?.[value] ?? value}`
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2" role="group" aria-label={`${lane.name}, keyframe ${index + 1}`}>
      <span className="truncate text-ink">{lane.name}</span>
      <label className="flex items-center gap-1 text-ink-3">
        at
        <input
          key={`t:${fresh}`}
          type="number"
          min={0}
          max={plan.duration}
          step={+(1 / plan.fps).toFixed(4)}
          defaultValue={+lane.track.times[index].toFixed(3)}
          aria-label="Second"
          onKeyDown={onEnter}
          onBlur={event => {
            const time = Number(event.currentTarget.value)
            if (Number.isFinite(time) && Math.abs(time - lane.track.times[index]) > 1e-4) void apply(source, moveKey(source, lane.id, index, time, plan), pick)
          }}
          className={cn(FIELD, 'w-20')}
        />
        s
      </label>
      {lane.kind === 'number' && (
        <input
          key={`v:${fresh}`}
          type="number"
          min={lane.min}
          max={lane.max}
          step={lane.step}
          defaultValue={+value.toFixed(6)}
          aria-label="Value"
          onKeyDown={onEnter}
          onBlur={event => {
            const next = Number(event.currentTarget.value)
            if (event.currentTarget.value !== '' && Number.isFinite(next) && next !== +value.toFixed(6)) change(next)
          }}
          className={cn(FIELD, 'w-24')}
        />
      )}
      {lane.kind === 'switch' && (
        <button type="button" role="switch" aria-checked={value === 1} aria-label="Value" onClick={() => change(value !== 1)} className={cn(FIELD, 'w-12', value === 1 && 'border-ink text-ink')}>
          {value === 1 ? 'ON' : 'OFF'}
        </button>
      )}
      {lane.kind === 'color' && (
        <input key={`v:${fresh}`} type="color" defaultValue={String(valueInFilm(lane, value))} aria-label="Value" onBlur={event => { if (event.currentTarget.value !== valueInFilm(lane, value)) change(event.currentTarget.value) }} className="h-6 w-10 border border-rule-strong bg-transparent" />
      )}
      {lane.kind === 'choice' && (
        <select value={value} aria-label="Value" onChange={event => change(lane.options?.[Number(event.currentTarget.value)])} className={cn(FIELD, 'max-w-[14rem]')}>
          {lane.options?.map((option, place) => <option key={option} value={place} className="bg-surface">{option}</option>)}
        </select>
      )}
      {lane.kind === 'words' && (
        <input
          key={`v:${fresh}`}
          type="text"
          defaultValue={String(valueInFilm(lane, value))}
          aria-label="Value"
          onKeyDown={onEnter}
          onBlur={event => { if (event.currentTarget.value !== valueInFilm(lane, value)) change(event.currentTarget.value) }}
          className={cn(FIELD, 'w-48')}
        />
      )}
      {/* A star system is made in Settings: a key says whose it is, hands it over and takes another */}
      {lane.kind === 'system' && (
        <>
          <span className="max-w-[16rem] truncate text-ink-2" title={valueWords(lane, value)}>{valueWords(lane, value)}</span>
          <Button
            variant="outline"
            title="Copies the system. To edit it, paste it in Star System (the menu of its Bodies row), then copy it there and paste it here"
            onClick={() => {
              navigator.clipboard.writeText(lane.track.words?.[value] ?? '').then(() => sayOverScene('System copied', 'To edit it, paste it from the menu of the Bodies row in Star System'), () => sayOverScene('Not copied: the browser blocks the clipboard'))
            }}
            className="h-6 rounded-sm px-2"
          >
            Copy
          </Button>
          <input
            key={`v:${fresh}`}
            type="text"
            placeholder="Paste a system"
            aria-label="Paste a system copied here or in Star System: it takes this one's place"
            onKeyDown={onEnter}
            onBlur={event => {
              // Taken or refused, the text leaves the field, or the next one pasted would be added to it
              const given = event.currentTarget.value.trim()
              event.currentTarget.value = ''
              if (given !== '') change(given)
            }}
            className={cn(FIELD, 'w-28')}
          />
        </>
      )}
      {/* The first key is where the lane starts: nothing arrives at it */}
      {index > 0 && lane.kind !== 'switch' && lane.kind !== 'choice' && lane.kind !== 'words' && lane.kind !== 'system' && (
        <select
          value={lane.track.eases[index]}
          aria-label="How the value arrives"
          onChange={event => { void apply(source, changeKey(source, lane.id, index, { ease: event.currentTarget.value as Ease }), pick) }}
          className={FIELD}
        >
          {EASES.map(ease => <option key={ease} value={ease} className="bg-surface">{ease}</option>)}
        </select>
      )}
      <Button variant="outline" size="icon" aria-label="Delete the keyframe" title="Delete the keyframe (Delete)" onClick={() => { void apply(source, removeKey(source, lane.id, index), null) }} className="h-6 w-6 rounded-sm">
        <Trash2 aria-hidden="true" className="h-3 w-3" />
      </Button>
    </div>
  )
}

// A lane for a setting the film does not move yet, picked by its key or its name
function AddLane ({ timeline, source }: { timeline: Timeline, source: Patch }) {
  // The settings to choose from are some seven hundred: they are listed once the field is entered, and not
  // again with every change of the film while it is not
  const [listing, setListing] = useState(false)
  const free = useMemo(() => listing ? freeKeys(timeline) : [], [listing, timeline])
  return (
    <>
      <input
        list="film-timeline-keys"
        placeholder="Add a lane: pick a setting"
        aria-label="Add a lane: pick a setting"
        onFocus={() => setListing(true)}
        onBlur={() => setListing(false)}
        onChange={(event) => {
          const key = event.currentTarget.value.trim()
          if (!free.some(entry => entry.key === key)) return
          event.currentTarget.value = ''
          void apply(source, addLane(source, key, useFilmStore.getState().time, timeline.plan), { lane: key, index: 0 })
        }}
        className={cn(FIELD, 'w-44')}
      />
      <datalist id="film-timeline-keys">
        {free.map(entry => <option key={entry.key} value={entry.key}>{entry.name}</option>)}
      </datalist>
    </>
  )
}

function FilmTimeline () {
  const status = useFilmStore(state => state.status)
  const name = useFilmStore(state => state.entry?.name ?? '')
  const revision = useTimelineStore(state => state.revision)
  const picked = useTimelineStore(state => state.picked)
  const problem = useTimelineStore(state => state.problem)
  const canUndo = useTimelineStore(state => state.history.length > 0)
  // A change the planner takes a while over says so in the header
  const reading = useLate(useTimelineStore(state => state.pending > 0))

  // The film is read again when another is opened and after every change taken
  const read = useMemo(() => {
    const film = status === 'ready' ? filmSource() : null
    if (!film) return { note: 'No film is open' }
    if (film.kind !== 'film') return { note: 'A reel is its clips: open a clip to see its timeline' }
    try {
      return film.plan ? { source: film.source, timeline: readTimeline(film.source, film.plan) } : { note: 'No film is open' }
    } catch (error) {
      return { note: error instanceof Error ? error.message : String(error) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, name, revision])

  const { source, timeline } = read
  const lane = timeline && picked ? timeline.lanes.find(entry => entry.id === picked.lane) : undefined
  const key = lane && picked && picked.index < lane.track.times.length ? picked.index : null

  return (
    <section
      aria-label="Timeline"
      // Ctrl+Z takes the last change back while the focus is in the dock, but for a field's own
      onKeyDown={(event) => {
        if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && !(event.target instanceof HTMLInputElement)) {
          event.preventDefault()
          undo()
        }
        // The film player's keys (space, the arrows) are the player's: here the arrows move a key
        event.stopPropagation()
      }}
      className="flex h-[min(38vh,320px)] shrink-0 flex-col border-t border-rule-strong bg-surface text-label text-ink"
    >
      <header className="flex min-h-9 flex-wrap items-center gap-2 border-b border-rule-strong px-2 py-1">
        <h2 className="text-title font-semibold text-ink">Timeline</h2>
        {timeline && source && (
          <>
            <Button variant="outline" size="icon" disabled={!canUndo} aria-label="Undo the last change" title="Undo (Ctrl+Z)" onClick={undo} className="h-6 w-6 rounded-sm">
              <Undo2 aria-hidden="true" className="h-3 w-3" />
            </Button>
            <AddLane timeline={timeline} source={source} />
            {lane && key !== null
              ? <KeyEditor lane={lane} index={key} timeline={timeline} source={source} />
              : <span className="truncate text-ink-3">Pick a keyframe to change it, or drag it to another second</span>}
          </>
        )}
        {reading && (
          <span className="flex items-center gap-1.5 text-ink-2">
            <Spinner className="h-3 w-3" />
            <span role="status">Applying your change…</span>
          </span>
        )}
        {problem && <p role="alert" className="basis-full truncate text-danger" title={problem}>{problem}</p>}
      </header>
      {!(timeline && source) && <p className="px-2 py-3 text-ink-3">{read.note}</p>}
      {timeline && source && (
        <div className="relative min-h-0 flex-1 overflow-y-auto">
          <div className="relative min-h-full">
            <Ruler timeline={timeline} />
            <Spans name="Shots" spans={timeline.shots} duration={timeline.plan.duration} />
            <Spans name="Captions" spans={timeline.captions} duration={timeline.plan.duration} />
            <Spans name="Speech" spans={timeline.speech} duration={timeline.plan.duration} />
            {timeline.lanes.map(entry => (
              <Lane key={entry.id} lane={entry} timeline={timeline} source={source} picked={picked?.lane === entry.id ? picked.index : null} />
            ))}
            {timeline.lanes.length === 0 && <p className="px-2 py-3 text-ink-3">Nothing moves in this film yet: add a lane for a setting</p>}
            {/* Over the lanes' time, beside their names */}
            <div aria-hidden="true" className={cn('pointer-events-none absolute inset-0 grid', NAMES)}>
              <span />
              <div className={TIME}><Playhead duration={timeline.plan.duration} /></div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default FilmTimeline
