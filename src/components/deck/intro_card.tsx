import { useEffect, useId, useRef, useState } from 'react'
import { Play, SkipForward } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { openingControl, type OpeningChoice } from '../../lib/opening'
import { TITLE_TEXT_MAX_LENGTH } from '../../lib/title_life'
import { useFilmStore } from '../../store/film_store'
import { OPENING_FIRST, OPENING_PACE, chooseOpening, playOpening, useOpeningChoice } from '../../store/opening_store'
import { useParticleStore } from '../../store/particle_store'
import { useWorkspace } from '../../store/workspace_store'
import { SettingsRow, SettingsSwitch } from '../controls/settings_section'
import SliderControl from '../controls/slider_control'

// The Intro card (the deck's menu, the scene's menu, the palette): what plays as the page opens (opening.ts). Whether it plays at a
// load stands first, with the press that plays it now; then its parts, each with its switch, its words and its pace; then the
// categories that hold how a star, a ringing and a title look, which the intro draws with. A chunk of its own

const HEAD = 'px-[1.625rem] pb-1 pt-3 font-heading text-label font-medium text-foreground'

const PARTS: readonly { part: 'star' | 'hole' | 'rings' | 'words', label: string, help: string }[] = [
  { part: 'star', label: 'Star Explodes', help: 'A star flares up and its blast makes the field' },
  { part: 'hole', label: 'Hole Forms', help: 'OFF: the hole is there from the start' },
  { part: 'rings', label: 'Hole Rings', help: 'The newborn hole wobbles and sends waves' },
  { part: 'words', label: 'Words', help: 'A title the blast lights and the hole takes' }
]
const LOOKS = [['supernova', 'Supernova'], ['ringdown', 'Ringdown'], ['title', 'Title']] as const

const paceWords = (pace: number) => `${pace.toFixed(2)}\u00d7`

function PartRow ({ part, label, help }: { part: 'plays' | 'star' | 'hole' | 'rings' | 'words', label: string, help: string }) {
  const on = useOpeningChoice(state => state[part])
  return (
    <SettingsRow label={label} help={help}>
      {describedBy => <SettingsSwitch on={on} onToggle={() => chooseOpening({ [part]: !on })} label={label} describedBy={describedBy} />}
    </SettingsRow>
  )
}

// The words are set as the focus leaves them, or by Enter; Shift+Enter starts a new line and Escape puts them back
function Words () {
  const id = useId()
  const text = useOpeningChoice(state => state.text)
  const [draft, setDraft] = useState(text)
  useEffect(() => setDraft(text), [text])
  const commit = () => {
    if (draft.trim() === '') setDraft(text)
    else if (draft !== text) chooseOpening({ text: draft, words: true })
  }
  return (
    <div className="px-[1.625rem] pb-1 pt-1.5">
      <label htmlFor={id} className="text-micro text-muted-foreground">What the words say</label>
      <textarea
        id={id}
        name="intro-words"
        autoComplete="off"
        spellCheck={false}
        rows={2}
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
        className="mt-1 block w-full resize-none border border-border bg-input-fill px-2 py-1.5 font-mono text-data leading-4 text-foreground focus-visible:border-ring [@media(pointer:coarse)]:text-base"
      />
    </div>
  )
}

// Playing now, or how it plays at a load; the press beside it plays it, or ends it. The second is read ten times a second, since
// the opening tells no one as it goes
const LOOK_MS = 100
function Player () {
  const film = useFilmStore(state => state.open || state.inScene)
  const plays = useOpeningChoice(state => state.plays)
  const over = useParticleStore(state => state.openingOver)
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
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const said = film
    ? 'A film is on show. Close it to play the intro.'
    : playing
      ? over ? 'The afterglow is fading' : 'Playing'
      : !plays ? 'The page opens on the scene at once' : still ? 'Your system asks for less motion: only Play plays it' : 'Plays each time the page loads'
  return (
    <div className="flex h-[var(--settings-head)] items-center gap-2 border-b border-input pl-[1.625rem] pr-3">
      <p role="status" className="line-clamp-2 min-w-0 flex-1 text-micro leading-4 text-muted-foreground">{said}</p>
      <span ref={clock} aria-hidden="true" className="shrink-0 whitespace-nowrap text-right font-mono text-data tabular-nums text-foreground" />
      <Button
        size="sm"
        className="w-[4.25rem]"
        variant={playing ? 'outline' : 'default'}
        aria-disabled={film || undefined}
        title={playing ? 'Straight to the scene' : 'Play the intro now, from its first second'}
        onClick={() => {
          if (film) return
          if (playing) openingControl.skip?.()
          else playOpening()
        }}
      >
        {playing ? <SkipForward aria-hidden="true" /> : <Play aria-hidden="true" />}
        {playing ? 'Skip' : 'Play'}
      </Button>
    </div>
  )
}

function Pace () {
  const pace = useOpeningChoice(state => state.pace)
  return (
    <SliderControl
      id="intro-pace"
      label="Speed"
      ariaLabel="Intro speed"
      value={pace}
      min={OPENING_PACE.min}
      max={OPENING_PACE.max}
      step={0.05}
      curve="log"
      formatValue={paceWords}
      resetValue={OPENING_FIRST.pace}
      onChange={value => chooseOpening({ pace: value })}
    />
  )
}

// What Reset puts back: the switches and the pace. The words are what the viewer typed, and stay
const RESETS = (Object.keys(OPENING_FIRST) as (keyof OpeningChoice)[]).filter(key => key !== 'text')
const isFirst = (choice: OpeningChoice) => RESETS.every(key => choice[key] === OPENING_FIRST[key])
const reset = () => chooseOpening({ ...OPENING_FIRST, text: useOpeningChoice.getState().text })

function IntroCard () {
  const first = useOpeningChoice(isFirst)
  return (
    <div data-intro-card="">
      <Player />
      <div className="pt-1.5"><PartRow part="plays" label="Play on Load" help="OFF: the page opens on the scene at once" /></div>
      <Pace />
      <section aria-label="What it shows">
        <h3 className={HEAD}>What it shows</h3>
        {PARTS.map(entry => <PartRow key={entry.part} {...entry} />)}
        <Words />
      </section>
      <section aria-label="How it looks" className="pb-3">
        <h3 className={HEAD}>How it looks</h3>
        <div className="flex gap-1.5 px-[1.625rem]">
          {LOOKS.map(([id, name]) => (
            <Button key={id} variant="outline" size="sm" className="min-w-0 flex-1" title={`The intro is drawn with the settings of ${name}`} onClick={event => useWorkspace.getState().show(id, undefined, event.currentTarget)}>
              {name}
            </Button>
          ))}
        </div>
        <div className="mt-3 flex items-center gap-2 px-[1.625rem]">
          <p className="min-w-0 flex-1 text-micro leading-4 text-muted-foreground">Kept in this browser.</p>
          <Button variant="ghost" size="sm" aria-disabled={first || undefined} title={first ? 'The switches and the speed are as the page comes with them' : 'The switches and the speed as the page comes with them; your words stay'} onClick={() => { if (!first) reset() }}>Reset</Button>
        </div>
      </section>
    </div>
  )
}

export default IntroCard
