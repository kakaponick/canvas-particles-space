import { useEffect, useRef, useState } from 'react'
import { Play, SkipForward } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { openingControl, openingShows, type OpeningChoice } from '../../lib/opening'
import { TITLE_TEXT_MAX_LENGTH } from '../../lib/title_life'
import { useFilmStore } from '../../store/film_store'
import { INTRO_NAMES, OPENING_FIRST, OPENING_PACE, chooseOpening, paceWords, playOpening, useOpeningChoice } from '../../store/opening_store'
import { recordHand } from '../../store/setting_history'
import { useWorkspace } from '../../store/workspace_store'
import { RowGrip, RowReset } from '../controls/row_parts'
import { ResetAll, SettingsRow, SettingsSwitch } from '../controls/settings_section'
import SliderControl from '../controls/slider_control'

// The Intro card (the main menu, the palette): what plays as the page opens (opening.ts). Its first line says what it is and
// puts it back on its defaults, as a category's does; then the press that plays it now; whether and how fast it plays at a
// load; its parts, each a switch; and the categories whose settings those parts are drawn with. A choice off its default is
// marked, says the default and goes back to it as any setting does, and Ctrl+Z takes it back. A chunk of its own

type Switch = 'plays' | 'star' | 'hole' | 'rings' | 'words'
const HELP: Record<Switch, string> = {
  plays: 'OFF: the page opens on the scene at once',
  star: 'A star flares up and its blast makes the field',
  hole: 'OFF: the hole is there from the start',
  rings: 'The newborn hole wobbles and sends waves',
  words: 'A title the blast lights and the hole takes'
}
const LOOKS = [['supernova', 'Supernova'], ['ringdown', 'Ringdown'], ['title', 'Title']] as const

const side = (on: boolean) => on ? 'on' : 'off'

function SwitchRow ({ part }: { part: Switch }) {
  const on = useOpeningChoice(state => state[part])
  const first = OPENING_FIRST[part]
  const label = INTRO_NAMES[part]
  return (
    <SettingsRow
      label={label}
      help={HELP[part]}
      shift={on === first ? null : on ? 'up' : 'down'}
      resetTo={side(first)}
      onReset={() => chooseOpening({ [part]: first })}
      valueText={side(on)}
    >
      {describedBy => <SettingsSwitch on={on} onToggle={() => chooseOpening({ [part]: !on })} label={label} describedBy={describedBy} />}
    </SettingsRow>
  )
}

// The words are set as the focus leaves them, or by Enter; Shift+Enter starts a new line and Escape puts them back. Words typed
// are words to show: they turn their switch on
function TextRow () {
  const text = useOpeningChoice(state => state.text)
  const [draft, setDraft] = useState(text)
  const rowRef = useRef<HTMLDivElement>(null)
  useEffect(() => setDraft(text), [text])
  const moved = text !== OPENING_FIRST.text
  const commit = () => {
    if (draft.trim() === '') setDraft(text)
    else if (draft !== text) chooseOpening({ text: draft, words: true })
  }
  const putBack = () => {
    setDraft(OPENING_FIRST.text)
    chooseOpening({ text: OPENING_FIRST.text })
  }
  useEffect(() => {
    const row = rowRef.current
    row?.addEventListener('hint-reset', putBack)
    return () => row?.removeEventListener('hint-reset', putBack)
  }, [])
  const label = INTRO_NAMES.text
  const words = OPENING_FIRST.text.replace(/\n/g, ' ')
  return (
    <div ref={rowRef} className="row min-w-0" data-changed={moved ? 'moved' : undefined} data-hint="What the words say; Shift+Enter: new line" data-hint-label={label} data-hint-reset={words}>
      <RowGrip name={label} />
      <label className="flex min-h-[1.625rem] min-w-0 items-start gap-3 border-b border-border px-0.5 py-[0.3125rem] transition-colors duration-100 focus-within:bg-muted/50 focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ring hover:bg-foreground/[0.05] max-md:[@media(pointer:coarse)]:min-h-11 max-md:[@media(pointer:coarse)]:py-3.5">
        <span data-row-name="" className="shrink-0 text-label text-foreground">{label}</span>
        <textarea // ui-rules: its label wraps it
          name="intro-words"
          autoComplete="off"
          spellCheck={false}
          rows={Math.min(Math.max(draft.split('\n').length, 1), 4)}
          maxLength={TITLE_TEXT_MAX_LENGTH}
          value={draft}
          onChange={event => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              commit()
            } else if (event.key === 'Escape' && draft !== text) {
              event.stopPropagation()
              setDraft(text)
            }
          }}
          className="min-w-0 flex-1 resize-none bg-transparent text-right font-mono text-data font-medium text-foreground [outline:none] [@media(pointer:coarse)]:text-base"
        />
      </label>
      <RowReset shown={moved} name={label} to={words} onReset={putBack} back={null} />
    </div>
  )
}

// The press that plays it, or ends it while it plays. The second is read ten times a second, since the opening tells no one as
// it goes
const LOOK_MS = 100
function Player ({ idle }: { idle: string | undefined }) {
  const clock = useRef<HTMLSpanElement>(null)
  const [playing, setPlaying] = useState(() => (openingControl.time?.() ?? null) !== null)
  useEffect(() => {
    const look = () => {
      const time = openingControl.time?.() ?? null
      setPlaying(time !== null)
      if (clock.current) clock.current.textContent = time === null ? '' : `${time.toFixed(1)} s`
    }
    look()
    const timer = window.setInterval(look, LOOK_MS)
    return () => window.clearInterval(timer)
  }, [])
  return (
    <div className="px-[1.625rem] pb-1.5 pt-2">
      <Button
        className="w-full"
        variant={playing ? 'outline' : 'default'}
        aria-disabled={idle !== undefined || undefined}
        title={idle ?? (playing ? 'Straight to the scene' : 'From its first second')}
        onClick={() => {
          if (idle !== undefined) return
          if (playing) openingControl.skip?.()
          else playOpening()
        }}
      >
        {playing ? <SkipForward aria-hidden="true" /> : <Play aria-hidden="true" />}
        {playing ? 'Skip' : 'Play'}
        {/* Its room is there at every second, so the word beside it stands still */}
        <span ref={clock} aria-hidden="true" className={playing ? 'min-w-[6ch] text-right font-mono text-data tabular-nums' : 'hidden'} />
      </Button>
    </div>
  )
}

function Pace () {
  const pace = useOpeningChoice(state => state.pace)
  return (
    <SliderControl
      id="intro-pace"
      label={INTRO_NAMES.pace}
      ariaLabel="Intro speed"
      undoes
      value={pace}
      min={OPENING_PACE.min}
      max={OPENING_PACE.max}
      step={0.01}
      curve="log"
      formatValue={paceWords}
      resetValue={OPENING_FIRST.pace}
      description="Times its own pace"
      onChange={value => chooseOpening({ pace: value })}
    />
  )
}

const KEYS = Object.keys(OPENING_FIRST) as (keyof OpeningChoice)[]
const HEAD = 'flex h-7 items-center pl-[1.625rem] font-heading text-label font-medium text-foreground'
const GROUP = 'relative mt-3 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-input before:content-[\'\']'

function IntroCard () {
  const film = useFilmStore(state => state.open || state.inScene)
  const shows = useOpeningChoice(openingShows)
  const off = useOpeningChoice(state => KEYS.filter(key => state[key] !== OPENING_FIRST[key]).length)
  const idle = film ? 'A film is on show: close it to play the intro' : shows ? undefined : 'Nothing to play: all it shows is off'
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const note = idle ?? (still ? 'Your system asks for less motion: only Play plays it' : undefined)
  return (
    <div data-intro-card="" className="pb-3">
      <div className="flex h-[var(--settings-head)] items-center gap-2 border-b border-input pl-[1.625rem] pr-1.5">
        <p role="status" title={note} className={`settings-note min-w-0 flex-1 text-micro ${note ? 'text-foreground' : 'text-muted-foreground'}`}>{note ?? 'What plays as the page opens. Kept in this browser, in no preset'}</p>
        <ResetAll count={off} of="the intro" onReset={() => recordHand('the reset of the intro', () => chooseOpening(OPENING_FIRST))} />
      </div>
      <Player idle={idle} />
      <SwitchRow part="plays" />
      <Pace />
      <section aria-label="What it shows" className={GROUP}>
        <h3 className={HEAD}>What it shows</h3>
        <SwitchRow part="star" />
        <SwitchRow part="hole" />
        <SwitchRow part="rings" />
        <SwitchRow part="words" />
        <TextRow />
      </section>
      <section aria-label="Its look" className={GROUP}>
        <h3 className={HEAD}>Its look</h3>
        <div className="flex gap-1.5 px-[1.625rem]">
          {LOOKS.map(([id, name]) => (
            <Button key={id} variant="outline" size="sm" className="min-w-0 flex-1" title={`Open the ${name} card: the intro is drawn with its settings`} onClick={event => useWorkspace.getState().show(id, undefined, event.currentTarget)}>
              {name}
            </Button>
          ))}
        </div>
      </section>
    </div>
  )
}

export default IntroCard
