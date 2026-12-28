import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { ChevronDown, ClipboardPaste, Copy, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn, isTextEntry } from '@/lib/utils'
import { useAway } from '../hooks/use_away'
import { SAVING_HOLDS, sayOverFilm, useFilmStore } from '../store/film_store'
import { useTimelineStore } from '../store/timeline_store'
import { keysOrTouch, takesBack, withKeys } from '../store/undo_words'
import { EASES, trackValue } from '../lib/film_track'
import { flushEdits, gatherEdit, pauseFilm, seekFilm } from '../lib/film_session'
import { isAmong, type Ended, type TimelinePick } from '../lib/film_steps'
import { addKeyOf, changeArrivalOf, changeKeyOf, copyPicked, countOfKeys, moveKeyOf, playheadAt, refuseMade, removeKeysOf, MADE } from '../lib/film_lane_edits'
import {
  ARRIVALS, keySecond, secondBy, secondText, typedSecond, typedValueOf, valueInFilm, valueWords, type Timeline, type TimelineLane
} from '../lib/film_timeline'
import { systemInFilm } from '../lib/film_written'
import { sayWay } from '../lib/key_ways'
import { entryText } from '../lib/setting_entry'
import { pastedSystem } from '../lib/star_system'
import { systemCount } from '../lib/system_words'
import { PopMenu } from './controls/pop_menu'
import { SettingsSwitch } from './controls/settings_section'
import { revealSetting } from './deck/hosts'

// The picked key in the timeline's header: its second, its value in the control its kind takes and in its setting's
// unit, how the value arrives, and its removal. What a field takes is said in the header's line (`onHint`), where a
// problem is said too, so nothing in the header moves

/** What the header's line says of the field in hand; `wrong` once what was typed is no value of it */
export interface Hint {
  words: string
  wrong: boolean
}
type OnHint = (hint: Hint | null) => void

// Under a finger as tall as the transport's buttons
const TALL = 'h-6 [@media(pointer:coarse)]:h-11'
const BOX = 'shrink-0 rounded-none border border-rule-strong bg-transparent text-ink'
const FIELD = cn(TALL, BOX, 'min-w-0 px-1.5 font-mono text-data font-medium tabular-nums placeholder:font-normal placeholder:text-ink-3 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-1 focus-visible:outline-ink ' +
  'aria-disabled:border-rule aria-disabled:text-ink-2 aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:outline-danger')
const CHOICE = 'h-6 w-auto max-w-[13rem] justify-between gap-1 rounded-none border border-rule-strong px-1.5 text-ink max-md:h-6 max-md:w-auto [@media(pointer:coarse)]:h-11'
// The labels leave a dock too narrow for them: a value says its unit, and each control its name
const LABEL = 'shrink-0 text-ink-2 [@container(max-width:34rem)]:hidden'

interface EntryFieldProps {
  // Its name for a screen reader
  label: string
  // What it says at rest, and what is typed over while the focus is in it
  shown: string
  typed: string
  // What can be typed
  hint: string
  // Takes what was typed: false where it is no value. `ended` hears how the change went
  take: (words: string, ended: Ended) => boolean
  // What the arrows up and down make of the words in it
  step?: (words: string, way: 1 | -1, long: boolean) => string
  // Words of several lines, which may be empty
  lines?: boolean
  placeholder?: string
  // Why it can only be read
  blocked?: string
  onHint: OnHint
  className?: string
}

// A field that is typed over, as the number of a setting's row is: picked whole as the focus comes, set by Enter or by
// leaving it, put back by Escape. One left empty, or as it stood, changes nothing. Its element stays the same whatever
// it shows, so a Tab on from it, or a change that comes meanwhile, never loses the focus
function EntryField ({ label, shown, typed, hint, take, step, lines = false, placeholder, blocked, onHint, className }: EntryFieldProps) {
  const [focused, setFocused] = useState(false)
  const [draft, setDraft] = useState<string | null>(null)
  // What was typed and handed on, shown until the film has it
  const [sent, setSent] = useState<string | null>(null)
  const [wrong, setWrong] = useState(false)
  const input = useRef<HTMLInputElement & HTMLTextAreaElement>(null)
  const hintId = useId()
  const typing = draft !== null && draft !== typed
  const resting = draft === null

  useEffect(() => {
    if (!focused) return
    onHint({ words: hint, wrong })
    return () => onHint(null)
  }, [focused, hint, wrong, onHint])
  useLayoutEffect(() => { if (focused && resting && !blocked) input.current?.select() }, [focused, resting, typed, sent, blocked])

  const putBack = () => {
    setDraft(null)
    setWrong(false)
  }
  const enter = (leaving: boolean) => {
    if (draft === null || !typing || (!lines && draft.trim() === '')) return putBack()
    setSent(draft)
    const taken = take(draft, (outcome) => {
      setSent(null)
      // Refused by the film: what was typed stays to be put right, while the focus is still on it
      if (outcome !== false || document.activeElement !== input.current) return
      setDraft(draft)
      setWrong(true)
    })
    if (taken) return putBack()
    setSent(null)
    if (leaving) putBack()
    else setWrong(true)
  }
  const onKeyDown = (event: ReactKeyboardEvent) => {
    // A key that composes a letter (an IME) is the composition's
    if (blocked || event.nativeEvent.isComposing) return
    if (event.key === 'Enter' && !(lines && event.shiftKey)) {
      event.preventDefault()
      enter(false)
    } else if (event.key === 'Escape' && typing) {
      event.preventDefault()
      event.stopPropagation()
      putBack()
    } else if (step && (event.key === 'ArrowUp' || event.key === 'ArrowDown')) {
      event.preventDefault()
      setWrong(false)
      setDraft(step(draft ?? typed, event.key === 'ArrowUp' ? 1 : -1, event.shiftKey))
    }
  }
  const Field = lines ? 'textarea' : 'input'
  return (
    <>
      <Field
        ref={input}
        {...(lines ? { rows: 1 } : { type: 'text' })}
        data-film-entry=""
        data-typing={typing ? '' : undefined}
        aria-label={label}
        aria-describedby={hintId}
        aria-invalid={wrong || undefined}
        aria-disabled={blocked ? true : undefined}
        readOnly={blocked !== undefined}
        title={blocked}
        autoComplete="off"
        spellCheck={false}
        placeholder={placeholder}
        value={draft ?? sent ?? (focused ? typed : shown)}
        onChange={(event) => { setDraft(event.target.value); setWrong(false) }}
        // The press that brings the focus picks the words whole: the caret it would leave goes with it
        onMouseDown={(event) => {
          if (focused) return
          event.preventDefault()
          event.currentTarget.focus({ preventScroll: true })
        }}
        onFocus={() => setFocused(true)}
        onBlur={() => { setFocused(false); enter(true) }}
        onKeyDown={onKeyDown}
        className={cn(FIELD, lines && 'resize-none leading-[1.375rem] [@media(pointer:coarse)]:leading-[2.625rem]', className)}
      />
      <span id={hintId} hidden>{blocked ?? hint}</span>
    </>
  )
}

interface ValueProps {
  lane: TimelineLane
  value: number
  // The second it is the value at, as the header writes it, and the film brought to stand there
  at: string
  goThere: () => void
  // Handed the value as a film's JSON writes it
  change: (value: unknown, ended?: Ended) => void
  onHint: OnHint
}

// The longest number with its unit, and less of it in a phone's dock
const VALUE_WIDTH = 'w-[6.75rem] [@container(max-width:28rem)]:w-[5rem]'

function NumberValue ({ lane, value, change, onHint }: ValueProps) {
  const { spec } = lane
  return (
    <EntryField
      label={`${lane.name}, value`}
      shown={valueWords(lane, value)}
      typed={entryText(spec, value)}
      hint={`Type ${spec.format(spec.min)} to ${spec.format(spec.max)}. Default ${spec.format(spec.default)}`}
      take={(words, ended) => {
        const read = typedValueOf(lane, words)
        if (!read) return false
        if (read.past) sayOverFilm(`${lane.name} set to ${valueWords(lane, read.value)}`, 'the end of its range')
        change(read.value, ended)
        return true
      }}
      step={(words, way, long) => {
        const from = typedValueOf(lane, words)?.value ?? value
        return entryText(spec, Math.min(Math.max(from + way * spec.step * (long ? 10 : 1), spec.min), spec.max))
      }}
      onHint={onHint}
      className={VALUE_WIDTH}
    />
  )
}

// A swatch and its hex that open the browser's picker, as a colour's row does; the film takes the colour once the hand
// has settled on one, or as the field is left
function ColorValue ({ lane, value, change }: ValueProps) {
  const [looked, setLooked] = useState<string | null>(null)
  const color = looked ?? valueWords(lane, value)
  return (
    <label className={cn(TALL, BOX, 'relative flex cursor-pointer items-center gap-2 px-1.5 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-1 focus-within:outline-ink')}>
      <span aria-hidden="true" className="h-3.5 w-3.5 shrink-0 border border-rule-strong forced-colors:[forced-color-adjust:none]" style={{ backgroundColor: color }} />
      <span aria-hidden="true" className="font-mono text-data font-medium tabular-nums">{color.toUpperCase()}</span>
      <input
        type="color"
        value={color}
        aria-label={`${lane.name}, value`}
        onChange={(event) => {
          const next = event.target.value
          setLooked(next)
          gatherEdit(`color ${lane.id}`, () => change(next, () => setLooked(now => now === next ? null : now)))
        }}
        onBlur={flushEdits}
        className="pointer-events-none absolute h-0 w-0 opacity-0"
      />
    </label>
  )
}

// A star system says how many bodies it has and opens them in their card, over the film at the keyframe's second, where
// Keep writes what the hand made of them. Its list goes by the clipboard too, to and from the Bodies row of that card and
// from one keyframe to another
function SystemValue ({ lane, value, at, goThere, change }: ValueProps) {
  const written = lane.track.words?.[value] ?? ''
  const count = systemCount(written)
  const edit = (from: HTMLElement) => {
    if (useFilmStore.getState().saving) return sayOverFilm(SAVING_HOLDS)
    goThere()
    useTimelineStore.getState().setProblem('')
    // Along the right edge, so the middle of the picture, where the bodies are seen, stays free
    revealSetting(lane.id, window.innerWidth, from)
    sayOverFilm('Change the bodies in Star System', `Keep then writes them into the keyframe at ${at}`)
  }
  const copy = () => {
    navigator.clipboard.writeText(JSON.stringify(valueInFilm(lane, value))).then(
      () => sayOverFilm(`Copied the star system, ${count}`, 'Paste it over the one in another keyframe, or over the one in the Star System card, from the menu of its Bodies row'),
      () => sayOverFilm('Not copied: the browser blocks the clipboard', keysOrTouch(`${sayWay(['Ctrl', 'C'])} copies the keyframe with its star system`, 'Allow it for this page, then press Copy again'))
    )
  }
  const take = (text: string) => {
    const { system, why } = pastedSystem(text)
    if (system === undefined) return useTimelineStore.getState().setProblem(why)
    change(systemInFilm(system), (taken) => {
      if (taken) sayOverFilm(`Pasted ${systemCount(system)} into the keyframe at ${at}`, takesBack())
      else if (taken === null) sayOverFilm('Nothing changed: the keyframe has the star system you pasted already')
    })
  }
  const paste = () => { navigator.clipboard.readText().then(take, () => sayOverFilm('Not pasted: the browser blocks the clipboard', keysOrTouch(`Press ${sayWay(['Ctrl', 'V'])} to paste the star system`, 'Allow it for this page, then press Paste again'))) }

  // Ctrl+V with the keyframe picked. Keyframes are the timeline's own to paste (film_timeline.tsx), and a text that is no
  // list the film mode's, which says what it is
  const taking = useRef(take)
  taking.current = take
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData('text/plain') ?? ''
      if (isTextEntry(event.target) || !text.trim().startsWith('[')) return
      event.preventDefault()
      event.stopImmediatePropagation()
      taking.current(text)
    }
    window.addEventListener('paste', onPaste, true)
    return () => window.removeEventListener('paste', onPaste, true)
  }, [])

  return (
    <>
      <Button
        variant="outline"
        aria-label={`${lane.name}, value: ${valueWords(lane, value)}. Edit it at ${at}`}
        title={`${valueWords(lane, value)}\nOpens Star System at ${at}. Keep then writes your change into the keyframe`}
        onClick={event => edit(event.currentTarget)}
        className="h-6 min-w-0 shrink gap-1.5 rounded-sm border-rule-strong bg-transparent px-1.5 text-label font-medium text-ink hover:border-ink-2 hover:bg-ink/10 hover:text-ink [@media(pointer:coarse)]:h-11"
      >
        <SlidersHorizontal aria-hidden="true" />
        <span className="truncate">{written === '' ? 'Add bodies' : `Edit ${count}`}</span>
      </Button>
      <DockTool label={`Copy ${lane.name}'s bodies at ${at}`} title="Copy the star system" off={false} onClick={copy}>
        <Copy aria-hidden="true" />
      </DockTool>
      <DockTool label={`Paste a star system in place of the one at ${at}`} title="Paste a star system in place of this one" off={false} onClick={paste}>
        <ClipboardPaste aria-hidden="true" />
      </DockTool>
    </>
  )
}

// A lane's value in the control its kind takes
function KeyValue (props: ValueProps) {
  const { lane, value, change, onHint } = props
  if (!lane.editable) {
    return <EntryField label={`${lane.name}, value`} shown={valueWords(lane, value)} typed={valueWords(lane, value)} hint="" take={() => false} blocked={MADE} onHint={onHint} className={VALUE_WIDTH} />
  }
  if (lane.kind === 'switch') return <span className={TALL}><SettingsSwitch on={value === 1} label={`${lane.name}, value`} onToggle={() => change(value !== 1)} /></span>
  if (lane.kind === 'color') return <ColorValue {...props} />
  if (lane.kind === 'system') return <SystemValue {...props} />
  if (lane.kind === 'choice') {
    return (
      <PopMenu
        label={`${lane.name}, value: ${valueWords(lane, value)}`}
        items={(lane.options ?? []).map((option, place) => ({ label: option, checked: place === value, onSelect: () => change(option) }))}
        className={CHOICE}
      >
        <Chosen>{valueWords(lane, value)}</Chosen>
      </PopMenu>
    )
  }
  if (lane.kind === 'words') {
    const words = String(valueInFilm(lane, value))
    return (
      <EntryField
        label={`${lane.name}, value`}
        shown={words}
        typed={words}
        hint="Enter sets the text, Shift+Enter starts a new line, Escape brings the old text back"
        take={(text, ended) => { change(text, ended); return true }}
        lines
        placeholder="nothing"
        onHint={onHint}
        className="w-48 shrink"
      />
    )
  }
  return <NumberValue {...props} />
}

const Chosen = ({ children }: { children: ReactNode }) => (
  <>
    <span className="min-w-0 truncate font-mono text-data font-medium">{children}</span>
    <ChevronDown aria-hidden="true" className="h-3 w-3 shrink-0 text-ink-3" />
  </>
)

// As wide as the longest of the arrivals, so Delete beside it never moves
const ARRIVAL_WIDTH = 'w-[8.75rem] min-w-0 shrink max-md:w-[8.75rem]'

const COPY_KEYS = sayWay(['Ctrl', 'C'])

// The picked keys copied by their button. The page holds them for its own Paste where the browser keeps its clipboard
function copyPicks () {
  const text = copyPicked()
  if (text !== null) navigator.clipboard.writeText(text).catch(() => sayOverFilm('Copied for this page alone: the browser blocks the clipboard', 'Paste, beside Redo, puts the keyframes at the playhead'))
}

interface KeyEditorProps {
  lane: TimelineLane
  index: number
  timeline: Timeline
  onHint: OnHint
}

/** The picked key's controls. On a lane of one key with the playhead at another second, the value set is the one the lane arrives at there, so the lane moves */
export function KeyEditor ({ lane, index, timeline, onHint }: KeyEditorProps) {
  const { plan } = timeline
  const { times, values, eases } = lane.track
  // The key in the hand says the second it is held at
  const held = useTimelineStore(state => state.held && isAmong(state.held.picks, { lane: lane.id, index }) ? secondBy(times[index], state.held.by) : null)
  const away = useAway(lane, plan)
  const second = away ?? held ?? times[index]
  const value = away === null ? values[index] : trackValue(lane.track, away)
  const words = secondText(second, plan.fps)
  // As wide as the film's last second, so no field beside it moves
  const wide = { width: `calc(${secondText(plan.duration, plan.fps).length}ch + 1rem)` }
  // The first key is where the lane starts, and a switch, a choice or words change at once: nothing arrives there
  const arrives = away === null && index > 0 && (lane.kind === 'number' || lane.kind === 'color')

  const takeSecond = (text: string, ended: Ended) => {
    const asked = typedSecond(text)
    if (asked === null) return false
    const stands = keySecond(lane, index, asked, plan)
    if (Math.abs(stands - asked) > 1 / plan.fps) {
      const last = asked > plan.duration && Math.abs(stands - plan.duration) < 0.5 / plan.fps
      sayOverFilm(`${lane.name}'s keyframe set to ${secondText(stands, plan.fps)}`, `not ${secondText(asked, plan.fps)}: ${last ? 'the film ends there' : 'it stays between the keyframes beside it'}`)
    }
    moveKeyOf(lane, index, asked, ended)
    return true
  }
  // Where the film stands there already it is left alone: a seek would let a turn of the camera go
  const goThere = () => {
    pauseFilm()
    if (Math.abs(playheadAt() - second) > 0.5 / plan.fps) seekFilm(second)
  }

  return (
    <div
      role="group"
      aria-label={away === null ? `${lane.name}, keyframe at ${words}` : `${lane.name}, a new keyframe at ${words}`}
      onFocusCapture={away === null ? undefined : pauseFilm}
      className="flex h-full min-w-0 flex-1 items-center gap-2"
    >
      <span title={lane.name} className="min-w-0 max-w-[12rem] truncate text-ink [@container(max-width:34rem)]:hidden">{lane.name}</span>
      <span className="flex h-full shrink-0 items-center gap-1.5">
        <span className={LABEL}>At</span>
        {away === null
          ? (
            <span style={wide} className="flex">
              <EntryField
                label={`${lane.name}, second of the keyframe`}
                shown={words}
                typed={words}
                hint={`Type minutes and seconds, ${words}, or seconds alone. The keyframe stays between the ones beside it`}
                take={takeSecond}
                step={(text, way, long) => secondText(keySecond(lane, index, (typedSecond(text) ?? second) + way * (long ? 10 : 1) / plan.fps, plan), plan.fps)}
                blocked={lane.editable ? undefined : MADE}
                onHint={onHint}
                className="w-full"
              />
            </span>
          )
          : <span style={wide} className="px-1.5 font-mono text-data font-medium tabular-nums text-ink">{words}</span>}
      </span>
      <span className="flex h-full min-w-0 items-center gap-1.5">
        <span className={LABEL}>Value</span>
        <KeyValue
          lane={lane}
          value={value}
          at={words}
          goThere={goThere}
          change={(next, ended) => { if (away === null) changeKeyOf(lane, index, next, ended); else addKeyOf(lane, playheadAt(), next, ended) }}
          onHint={onHint}
        />
      </span>
      {arrives && (
        <span className="flex h-full min-w-0 items-center gap-1.5">
          <span className={LABEL}>Arrives</span>
          {lane.editable
            ? (
              <PopMenu
                label={`${lane.name} arrives at this keyframe ${ARRIVALS[eases[index]]}`}
                items={EASES.map(ease => ({ label: ARRIVALS[ease], checked: ease === eases[index], onSelect: () => changeArrivalOf(lane, index, ease) }))}
                className={cn(CHOICE, ARRIVAL_WIDTH)}
              >
                <Chosen>{ARRIVALS[eases[index]]}</Chosen>
              </PopMenu>
            )
            : <EntryField label={`${lane.name}, how it arrives`} shown={ARRIVALS[eases[index]]} typed={ARRIVALS[eases[index]]} hint="" take={() => false} blocked={MADE} onHint={onHint} className={ARRIVAL_WIDTH} />}
        </span>
      )}
      {/* A star system has a Copy of its own beside its value */}
      {away === null && lane.kind !== 'system' && (
        <DockTool label={`Copy ${lane.name}'s keyframe at ${words}`} title={lane.editable ? withKeys('Copy the keyframe', COPY_KEYS) : `Copy the keyframe\n${MADE}`} off={!lane.editable} onClick={copyPicks}>
          <Copy aria-hidden="true" />
        </DockTool>
      )}
      {away === null && (
        <DockTool
          label={`Delete ${lane.name}'s keyframe at ${words}`}
          title={lane.editable ? withKeys('Delete the keyframe', 'Delete') : `Delete the keyframe\n${MADE}`}
          off={!lane.editable}
          onClick={() => { if (lane.editable) removeKeysOf([{ lane: lane.id, index }]); else refuseMade() }}
        >
          <Trash2 aria-hidden="true" />
        </DockTool>
      )}
    </div>
  )
}

/** Several picked keys: how many, on how many lanes, and what is done to them all together */
export function KeysEditor ({ picks, timeline }: { picks: readonly TimelinePick[], timeline: Timeline }) {
  const lanes = new Set(picks.map(pick => pick.lane))
  const own = picks.filter(pick => timeline.lanes.find(lane => lane.id === pick.lane)?.editable)
  const words = `${countOfKeys(picks.length)}${lanes.size > 1 ? ` on ${lanes.size} lanes` : ` of ${timeline.lanes.find(lane => lanes.has(lane.id))?.name ?? 'a lane'}`}`
  return (
    <div role="group" aria-label={`${words}, picked`} className="flex h-full min-w-0 flex-1 items-center gap-2">
      <span className="min-w-0 truncate text-ink">{words}</span>
      <DockTool label={`Copy ${countOfKeys(own.length)}`} title={own.length > 0 ? withKeys('Copy the keyframes', COPY_KEYS) : `Copy the keyframes\n${MADE}`} off={own.length === 0} onClick={copyPicks}>
        <Copy aria-hidden="true" />
      </DockTool>
      <DockTool label={`Delete ${countOfKeys(own.length)}`} title={own.length > 0 ? withKeys('Delete the keyframes', 'Delete') : `Delete the keyframes\n${MADE}`} off={own.length === 0} onClick={() => { if (own.length > 0) removeKeysOf(own); else refuseMade() }}>
        <Trash2 aria-hidden="true" />
      </DockTool>
      <span className="min-w-0 truncate text-ink-3 [@container(max-width:34rem)]:hidden">Drag one to move them together</span>
    </div>
  )
}

interface DockToolProps {
  label: string
  title: string
  // It has nothing to do now: it stays in its place, dim, its title saying why. The title names the act either way: it is
  // all the keyboard and a finger are shown of it (deck/tips.tsx)
  off: boolean
  onClick: () => void
  children: ReactNode
}

/** A button of the dock's header drawn as a mark */
export function DockTool ({ label, title, off, onClick, children, className, ...marks }: DockToolProps & { className?: string } & Record<`data-${string}`, string> & { 'aria-keyshortcuts'?: string }) {
  return (
    <Button
      variant="outline"
      size="icon"
      data-dock-mark=""
      aria-label={label}
      title={title}
      aria-disabled={off || undefined}
      onClick={onClick}
      {...marks}
      className={cn('h-6 w-6 shrink-0 rounded-sm border-rule-strong bg-transparent text-ink-2 hover:border-ink-2 hover:bg-ink/10 hover:text-ink aria-disabled:border-rule aria-disabled:text-ink-3 aria-disabled:hover:bg-transparent [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11', className)}
    >
      {children}
    </Button>
  )
}
