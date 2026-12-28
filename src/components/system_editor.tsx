import { memo, useCallback, useEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react'
import { ChevronDown, ChevronRight, Plus } from 'lucide-react'
import { cn, rgbToHex } from '../lib/utils'
import { blackBodyLight } from '../lib/black_body'
import { useOpenBody } from '../store/system_open'
import { sceneHooks } from '../lib/scene_hooks'
import { entryText, typedValue } from '../lib/setting_entry'
import { bodyFieldLife, bodyLife, lifeOf } from '../lib/life_size'
import { inUnit, unitNote } from '../lib/simulation_specs'
import {
  NAME_MOST, SYSTEM_FIELDS, SYSTEM_KEYS, SYSTEM_MOST, bodyInStead, readStarSystem, sameOrbits, writeStarSystem, type SystemBody, type SystemKey, type SystemNumber, type SystemNumberKey, type SystemStead
} from '../lib/star_system'
import { TAKEN_BODY } from '../lib/system_motion'
import { faceName, fieldName, fieldText, standsWords } from '../lib/system_words'
import { fullNameOf, steadOf } from '../lib/stead_words'
import { SUN_KELVIN } from '../lib/sun'
import { useFilmStore } from '../store/film_store'
import { useParticleStore, type ParticleState } from '../store/particle_store'
import { sayOverScene } from '../store/scene_pointer_store'
import { sealStep } from '../store/setting_history'
import {
  above, add, duplicate, homeOf, inStead, isFull, kindOf, pulledBy, rename, roundable, setField, takeAway, toCentre, toStead, treeOf, widestPhase, type Added, type BodyKind, type Centre
} from '../store/system_edits'
import { holdSystem, letSystemGo, restartSystem } from '../store/system_hold'
import { bringsBack } from '../store/undo_words'
import ColorPickerInput from './controls/color_picker_input'
import { PopMenu } from './controls/pop_menu'
import { SettingsGroup, SettingsRow } from './controls/settings_section'
import SliderControl from './controls/slider_control'
import ToggleButton from './controls/toggle_button'

// The star system's list, edited with no JSON in sight (Star System). Its rules:
//
// - A tree of the bodies, each under what it goes round, the nearest first, by a disc in its color or its heat's: one Tab
//   stop, worked by the arrows, a letter and Delete. A body that fell into another says so there.
// - Its buttons add a body where its orbit lasts, or say what will pull it off (system_edits.ts). One with nothing to do
//   stays in reach, dim, and a press says why.
// - The fields of the body opened stand under the tree and never inside it, so opening another moves no row and the
//   fields stay where the hand found them. They are built once, and made from SYSTEM_FIELDS (star_system.ts), the table
//   the agents read. What a body is by itself carries no mark of a change and no reset (OWN).
// - An edit is one write of the list's one text and one step of the history, told by the body and the field
//   (system_words.ts). A change of an orbit lays every body anew from its phase, so while a hand sets one they wait at
//   their starts and leap once, not at every value it goes through (system_hold.ts).

const BLANK = Object.fromEntries(SYSTEM_KEYS.map(key => [key, SYSTEM_FIELDS[key].default])) as unknown as SystemBody

// ---- What stands at the centre ----

// Something with a mass, which bodies go round: the hole, or what stands in its place
const holdsHole = (state: ParticleState) => state.blackHoleSize > 0
// Its mass, in the main hole's
const centreMass = (state: ParticleState) => 1 + state.companionSize
// How near an orbit round it lasts: round two holes, past three of their gaps
const centreClear = (state: ParticleState) => state.companionSize > 0 ? 3 * state.companionDistance : 0
// Its name after "the"; empty where nothing holds them, and the list's first body is the center
const centreName = (state: ParticleState) => !holdsHole(state)
  ? ''
  : state.companionSize > 0 ? 'two black holes' : steadOf(state) === 'body' ? fullNameOf(state) : 'black hole'
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1)

// ---- The writes ----

// A pointer is down on the editor: what it writes is one drag
let pressed = false
// The field the last write moved: one after it on another is a step of its own, however soon it comes
let lastEdit = ''

function write (bodies: readonly SystemBody[], edit: string) {
  const { starSystem } = useParticleStore.getState()
  const next = writeStarSystem(bodies)
  if (next === starSystem) return
  if (edit !== lastEdit) sealStep()
  lastEdit = edit
  useParticleStore.setState({ starSystem: next })
}
// A body come or gone is a step of its own always
let changes = 0
const change = (bodies: readonly SystemBody[]) => write(bodies, `change ${changes++}`)

function moveField (index: number, key: SystemKey, value: string | number) {
  const bodies = readStarSystem(useParticleStore.getState().starSystem)
  if (!bodies[index]) return
  const next = setField(bodies, index, key, value)
  if (!sameOrbits(bodies, next)) holdSystem(pressed)
  write(next, `${index} ${key}`)
}

// A stead holds one body: the one that takes it sends the one there back to its orbit
function choose (index: number, key: 'face' | 'stead', value: string) {
  const bodies = readStarSystem(useParticleStore.getState().starSystem)
  if (!bodies[index]) return
  change(key === 'stead' ? toStead(bodies, index, value as SystemStead) : setField(bodies, index, key, value))
}

// ---- The list ----

// The color a star of a heat shows: a black body's, at the brightest the screen has it
function heatColor (kelvin: number) {
  const light = blackBodyLight(kelvin, { source: '', r: 0, g: 0, b: 0 })
  const most = Math.max(light.r, light.g, light.b)
  const channel = (value: number) => {
    const share = value / most
    return Math.round(255 * (share <= 0.0031308 ? 12.92 * share : 1.055 * share ** (1 / 2.4) - 0.055))
  }
  return rgbToHex(channel(light.r), channel(light.g), channel(light.b))
}

const DISC: Record<BodyKind, string> = { star: 'h-3 w-3', planet: 'h-[0.5625rem] w-[0.5625rem]', moon: 'h-1.5 w-1.5' }
// How often the editor asks the scene what became of the bodies while its card shows, ms
const ASKED_MS = 500

// What took each body, by its place in the list, as the scene last had it, or the film's at its second while the card
// stands for one: 0 for one that flies. Asked for now and then, since no frame tells React anything; one text, so an
// answer like the last draws nothing
function useTaken (written: string, shown: boolean, film: boolean) {
  const [taken, setTaken] = useState('')
  useEffect(() => {
    if (!shown || written === '') return
    const ask = () => {
      const system = film ? sceneHooks.filmSystem?.() : sceneHooks.system
      setTaken(system && system.written === written ? system.taken.join() : '')
    }
    ask()
    const timer = window.setInterval(ask, ASKED_MS)
    return () => window.clearInterval(timer)
  }, [written, shown, film])
  return taken === '' ? [] : taken.split(',').map(Number)
}

// How far a body stands in under what it goes round, and the deepest it is drawn at, rem
const INDENT = 0.875
const DEEPEST = 8

interface BodyRowProps {
  index: number
  name: string
  kind: BodyKind
  depth: number
  level: number
  color: string
  // What it goes round, after "round"; empty for what stands at the centre
  round: string
  // Where one in a hole's place stands, in a line; empty for the others
  stands: string
  closest: string
  passes: boolean
  // What it fell into, by name; empty while it flies
  into: string
  // The card stands for a film, where nothing puts a fallen body back but an earlier second
  film: boolean
  opened: boolean
  // The tree's one Tab stop
  stop: boolean
  onOpen: (index: number) => void
}

// A body of the list: a disc in its color, or in its heat's, as large as its kind is, its name under what it goes
// round, and how near it comes to that. One that fell into another is a hollow disc and says into what
const BodyRow = memo(function BodyRow ({ index, name, kind, depth, level, color, round, stands, closest, passes, into, film, opened, stop, onOpen }: BodyRowProps) {
  // A name that says the kind itself ("Star 1") is not told it again
  const called = name.toLowerCase().startsWith(kind) || name.toLowerCase().includes(faceName('neutron')) ? name : `${name}, a ${kind},`
  const says = into !== ''
    ? `${called} fell into ${into}${film ? ' before this second of the film' : ': Restart puts it back'}`
    : stands !== '' ? `${called} stands ${stands}` : round === '' ? `${called} is at the center` : `${called} ${passes ? 'passes' : 'goes round'} ${round}, ${closest} at its closest`
  const Fold = opened ? ChevronDown : ChevronRight
  return (
    <li role="none">
      <button
        type="button"
        role="treeitem"
        aria-level={level}
        aria-selected={opened}
        aria-label={says}
        aria-keyshortcuts="Delete"
        title={`${says}\n${opened ? 'Closes its settings' : 'Opens its settings below'}`}
        tabIndex={stop ? 0 : -1}
        data-body={index}
        onClick={() => onOpen(index)}
        className={cn(
          'row w-full scroll-mt-[var(--settings-head)] text-left transition-colors duration-100 focus-visible:-outline-offset-2',
          opened
            ? 'bg-ink text-carbon focus-visible:outline-carbon forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]'
            : 'text-ink hover:bg-ink/[0.05]'
        )}
      >
        <span aria-hidden="true" />
        <span className={cn('flex min-w-0 items-center gap-2 border-b px-0.5', opened ? 'border-ink' : 'border-rule')} style={{ paddingLeft: `${0.125 + Math.min(depth, DEEPEST) * INDENT}rem` }}>
          {/* The disc keeps its own color under forced colors: it is the value, not decoration */}
          <span aria-hidden="true" className="flex w-3 shrink-0 justify-center">
            {/* On the row in inverse video it lies on a dark plate, or a white star would be a hollow circle there */}
            <span className={cn('rounded-full border forced-colors:[forced-color-adjust:none]', DISC[kind], opened ? 'border-carbon ring-[3px] ring-carbon' : 'border-ink/40')} style={{ backgroundColor: into === '' ? color : 'transparent' }} />
          </span>
          <span className={cn('min-w-[3rem] flex-1 truncate text-label', opened ? 'font-medium' : into !== '' && 'text-ink-3')}>{name}</span>
          {into === ''
            ? <span className={cn('shrink-0 font-mono text-data tabular-nums', opened ? 'text-carbon' : 'text-ink-2')}>{stands !== '' ? stands : round === '' ? 'center' : `${passes ? 'passes at' : 'at'} ${closest}`}</span>
            : <span className={cn('min-w-0 truncate text-micro', opened ? 'text-carbon' : 'text-ink-3')}>{`fell into ${into}`}</span>}
        </span>
        <span aria-hidden="true" className={cn('flex items-center justify-center', opened ? 'text-carbon' : 'text-ink-3')}><Fold className="h-3.5 w-3.5" /></span>
      </button>
    </li>
  )
})

interface ToolProps {
  // What a press does, its name whole; the button shows a word or two of it
  does: string
  // Why it does nothing now
  why?: string
  onPress: () => void
  children: ReactNode
}

// A button of the list. One with nothing to do now stays in its place and in reach, dim, and a press says why
function Tool ({ does, why, onPress, children }: ToolProps) {
  return (
    <ToggleButton
      aria-label={why === undefined ? does : `${does}. Not now: ${why}`}
      aria-disabled={why !== undefined || undefined}
      title={why === undefined ? does : capital(why)}
      onClick={() => { if (why === undefined) onPress(); else sayOverScene(capital(why)) }}
      className="h-7 min-w-0 flex-1 px-1.5 aria-disabled:border-rule aria-disabled:text-ink-3 aria-disabled:hover:border-rule aria-disabled:hover:bg-transparent aria-disabled:hover:text-ink-3 max-md:h-11"
    >
      {children}
    </ToggleButton>
  )
}

// ---- The fields of the body opened ----

const useField = <Key extends SystemKey>(index: number, key: Key): SystemBody[Key] =>
  useParticleStore(state => (readStarSystem(state.starSystem)[index] ?? BLANK)[key])

// The runs the fields read in, by the field each begins at: what the body is, its orbit, its look. A field the table
// gains stands in the run it follows
const OPENS: Partial<Record<SystemKey, string>> = { round: 'Orbit', heat: 'Look' }
const RUNS: { label: string, keys: SystemKey[] }[] = []
for (const key of SYSTEM_KEYS) {
  if (RUNS.length === 0 || OPENS[key]) RUNS.push({ label: OPENS[key] ?? '', keys: [] })
  RUNS[RUNS.length - 1].keys.push(key)
}
const ORBIT = new Set(RUNS.find(run => run.label === OPENS.round)?.keys)
// What a body is by itself, with no value of rest to go back to: a row of these marks no change and has no reset, or
// every body ever made would read as changed all over. A field the table gains has both till it is entered here
const OWN: ReadonlySet<SystemKey> = new Set<SystemKey>(['name', 'mass', 'radius', 'round', 'closest', 'heat', 'color'])

// Why a field of a body changes nothing now, in the words its row says it in; undefined while it acts
function idleOf (state: ParticleState, index: number, key: SystemKey) {
  const body = readStarSystem(state.starSystem)[index]
  if (!body) return undefined
  if (body.face === 'planet' && (key === 'heat' || key === 'color')) return 'a mapped planet wears its map and gives no light of its own'
  if (body.face === 'neutron' && (key === 'heat' || key === 'color')) return 'a neutron star glows by its Pole Heat, in the Neutron Star card'
  if (body.stead !== 'orbit') {
    const [size, hole] = body.stead === 'main' ? [state.blackHoleSize, 'black hole'] : [state.blackHoleSize > 0 ? state.companionSize : 0, 'second black hole']
    if (!(size > 0)) {
      if (key === 'stead') return `there is no ${hole}, so it goes on its orbit. Raise ${body.stead === 'main' ? 'Black Hole Size' : 'the second hole\'s Size'} for it to stand there`
    } else if (key === 'mass' || ORBIT.has(key)) return `it stands in place of the ${hole}, whose mass and place it has. Choose its orbit in Stands to use this`
  }
  if (key === 'color' && body.face === 'sun') return 'a near star takes its color from Temperature'
  if (key === 'color' && body.heat > 0) return 'a star takes its color from Temperature. Color is used at 0 K only'
  if (ORBIT.has(key) && index === 0 && !holdsHole(state)) {
    return 'there is no black hole, so the others go round this body. Raise Black Hole Size for it to have an orbit'
  }
  if (key === 'node' && body.tilt === 0) return 'its orbit is not tilted: raise Tilt first'
  return undefined
}
const useIdle = (index: number, key: SystemKey) => useParticleStore(state => idleOf(state, index, key))

// How each number of a body is written and read back, as a setting of its unit is
const WRITTEN = Object.fromEntries(SYSTEM_KEYS.filter(key => SYSTEM_FIELDS[key].kind === 'number').map((key) => {
  const field = SYSTEM_FIELDS[key] as SystemNumber
  const entry = { ...field, format: inUnit(field.unit, field.digits) }
  return [key, { field, format: entry.format, read: (text: string) => typedValue(entry, text), text: (value: number) => entryText(entry, value) }]
})) as Record<SystemNumberKey, { field: SystemNumber, format: (value: number) => string, read: (text: string) => number | null, text: (value: number) => string }>

const NumberRow = memo(function NumberRow ({ index, part }: { index: number, part: SystemNumberKey }) {
  const { field, format, read, text } = WRITTEN[part]
  const value = useField(index, part)
  const name = useField(index, 'name')
  const idle = useIdle(index, part)
  // A body that passes once comes from no farther round than its passage reaches
  const widest = useParticleStore(state => part === 'phase' ? widestPhase((readStarSystem(state.starSystem)[index] ?? BLANK).eccentricity) : Infinity)
  const onChange = useCallback((next: number) => moveField(index, part, next), [index, part])
  const life = useParticleStore(state => bodyFieldLife(readStarSystem(state.starSystem)[index] ?? BLANK, part, field.unit, lifeOf(state)))
  return (
    <SliderControl
      id={`body-${part}`}
      label={field.label}
      ariaLabel={fieldName(name, part)}
      value={value}
      min={Math.max(field.min, -widest)}
      max={Math.min(field.max, widest)}
      step={field.step}
      curve={field.curve}
      formatValue={format}
      readValue={read}
      entryText={text}
      description={field.hint}
      unitNote={unitNote(field.unit)}
      resetValue={OWN.has(part) ? undefined : field.default}
      life={life}
      part={part}
      idle={idle}
      onChange={onChange}
    />
  )
})

const ColorRow = memo(function ColorRow ({ index, part }: { index: number, part: 'color' }) {
  const { label, hint } = SYSTEM_FIELDS[part]
  const value = useField(index, part)
  const name = useField(index, 'name')
  const idle = useIdle(index, part)
  const onChange = useCallback((next: string) => moveField(index, part, next.toLowerCase()), [index, part])
  return <ColorPickerInput label={label} ariaLabel={fieldName(name, part)} description={hint} value={value} part={part} idle={idle} onChange={onChange} />
})

// What the body goes round: the centre or another body, and none that goes round it already. With no hole the centre is
// a body too, and another can take its place there
const RoundRow = memo(function RoundRow ({ index, part }: { index: number, part: 'round' }) {
  const { label, hint } = SYSTEM_FIELDS[part]
  const bodies = useParticleStore(state => readStarSystem(state.starSystem))
  const centre = useParticleStore(centreName)
  const idle = useIdle(index, part)
  const body = bodies[index] ?? BLANK
  const held = centre !== ''
  // With no hole a body is sent round the first one by its name, so it stays with it when a hole comes
  const first = !held && index > 0 ? bodies[0].name : ''
  const chosen = body.round === '' ? first : body.round
  const send = (round: string) => moveField(index, part, round)
  const items = !bodies[index]
    ? []
    : [
      ...(first === '' ? [{ label: capital(`the ${held ? centre : 'center'}`), checked: chosen === '', onSelect: () => send('') }] : []),
      ...roundable(bodies, index).map((place) => {
        const { name } = bodies[place]
        return { label: name === first ? `${name}, at the center` : name, checked: chosen === name, onSelect: () => send(name) }
      }),
      ...(first === '' ? [] : [{ label: 'Nothing: make it the center', checked: false, rule: true, onSelect: () => change(toCentre(bodies, index)) }])
    ]
  const value = chosen === '' ? `the ${held ? centre : 'center'}` : chosen
  return (
    <SettingsRow
      label={label}
      spokenLabel={fieldName(body.name, part)}
      help={hint}
      part={part}
      idle={idle}
    >
      {() => (
        <PopMenu
          label={`${fieldName(body.name, part)}: ${value}`}
          items={items}
          className="h-full w-auto max-w-[10rem] justify-end gap-1 rounded-none px-1 text-ink max-md:h-full max-md:w-auto"
        >
          <span data-row-value="" className="row-value truncate font-mono text-data font-medium">{value}</span>
          <ChevronDown aria-hidden="true" className="h-3 w-3 shrink-0 text-ink-3" />
        </PopMenu>
      )}
    </SettingsRow>
  )
})

// What a body is one of, by the names the list gives them (SystemChoice)
const ChoiceRow = memo(function ChoiceRow ({ index, part }: { index: number, part: 'face' | 'stead' }) {
  const { label, hint, options } = SYSTEM_FIELDS[part]
  const value = useField(index, part)
  const name = useField(index, 'name')
  const idle = useIdle(index, part)
  const names = options as Readonly<Record<string, string>>
  const items = Object.keys(names).map(key => ({ label: capital(names[key]), checked: key === value, onSelect: () => choose(index, part, key) }))
  return (
    <SettingsRow label={label} spokenLabel={fieldName(name, part)} help={hint} part={part} idle={idle}>
      {() => (
        <PopMenu
          label={`${fieldName(name, part)}: ${names[value]}`}
          items={items}
          className="h-full w-auto max-w-[10rem] justify-end gap-1 rounded-none px-1 text-ink max-md:h-full max-md:w-auto"
        >
          <span data-row-value="" className="row-value truncate font-mono text-data font-medium">{names[value]}</span>
          <ChevronDown aria-hidden="true" className="h-3 w-3 shrink-0 text-ink-3" />
        </PopMenu>
      )}
    </SettingsRow>
  )
})

// The body's name, set on Enter or as the focus leaves; Escape puts it back. Another body's name is refused in the
// place of the row's own, where a slider says what it takes
const NameRow = memo(function NameRow ({ index, part }: { index: number, part: 'name' }) {
  const { label, hint } = SYSTEM_FIELDS[part]
  const name = useField(index, part)
  const [draft, setDraft] = useState(name)
  const wanted = draft.trim()
  const taken = useParticleStore(state => readStarSystem(state.starSystem).some((body, place) => place !== index && body.name === wanted))
  // Another body opened, a step taken back
  useEffect(() => setDraft(name), [name, index])
  const commit = () => {
    if (wanted === '' || taken) return false
    const bodies = readStarSystem(useParticleStore.getState().starSystem)
    if (bodies[index]) change(rename(bodies, index, wanted))
    setDraft(wanted)
    return true
  }
  return (
    <div className="row min-w-0" data-part={part} data-hint={hint} data-hint-label={fieldName(name, part)}>
      <span aria-hidden="true" />
      <label
        className="flex h-[1.625rem] min-w-0 items-center gap-3 border-b border-rule px-0.5 transition-colors duration-100 hover:bg-ink/[0.05] max-md:h-11
          focus-within:bg-ink/[0.07] focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink"
      >
        {taken
          ? <span role="alert" className="shrink-0 text-micro text-danger">Name taken: type another</span>
          : <span data-row-name="" className="shrink-0 text-label text-ink/90">{label}</span>}
        <input
          type="text"
          value={draft}
          maxLength={NAME_MOST}
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="done"
          aria-label={fieldName(name, part)}
          aria-invalid={taken || undefined}
          onChange={event => setDraft(event.target.value)}
          onBlur={() => { if (!commit()) setDraft(name) }}
          onKeyDown={(event) => {
            // A key that composes a letter (an IME) is the composition's
            if (event.nativeEvent.isComposing) return
            if (event.key === 'Enter') {
              event.preventDefault()
              commit()
            } else if (event.key === 'Escape') {
              // The first puts the name back, the next leaves the field for the card, where one more closes it
              if (draft !== name) setDraft(name)
              else event.currentTarget.closest<HTMLElement>('[data-card]')?.focus()
            }
          }}
          className={cn('min-w-0 flex-1 bg-transparent text-right text-label font-medium [outline:none]', taken ? 'text-danger' : 'text-ink')}
        />
      </label>
      <span aria-hidden="true" />
    </div>
  )
})

// What the body is in life, at the hole's mass, in two lines whose place is kept
const BodyLife = memo(function BodyLife ({ index }: { index: number }) {
  const text = useParticleStore((state) => {
    const body = readStarSystem(state.starSystem)[index]
    return body ? bodyLife(body, lifeOf(state), state.companionSize) : ''
  })
  return <p title={text} className="box-content line-clamp-2 min-h-8 px-[1.625rem] pb-1 pt-0.5 text-micro leading-4 text-ink-2">{text}</p>
})

function FieldRow ({ index, part }: { index: number, part: SystemKey }) {
  if (part === 'name') return <NameRow index={index} part={part} />
  if (part === 'round') return <RoundRow index={index} part={part} />
  if (part === 'color') return <ColorRow index={index} part={part} />
  if (part === 'face' || part === 'stead') return <ChoiceRow index={index} part={part} />
  return <NumberRow index={index} part={part} />
}

const Fields = memo(function Fields ({ index }: { index: number }) {
  return (
    <>
      {RUNS.map(({ label, keys }) => {
        const rows = keys.map(key => <FieldRow key={key} index={index} part={key} />)
        return label === '' ? <div key="body">{rows}<BodyLife index={index} /></div> : <SettingsGroup key={label} label={label}>{rows}</SettingsGroup>
      })}
    </>
  )
})

// ---- The editor ----

// The body opened: by its name, and by its place among so many for when a step taken back gives it another name
interface Opened {
  name: string
  index: number
  count: number
}
function placeOf (bodies: readonly SystemBody[], open: Opened | null) {
  if (!open) return -1
  const named = bodies.findIndex(body => body.name === open.name)
  return named >= 0 ? named : bodies.length === open.count ? open.index : -1
}

// How much of the fields has to show under the list for a body opened there to be seen to open, rem
const SHOWN = 5

function SystemEditor ({ shown }: { shown: boolean }) {
  const written = useParticleStore(state => state.starSystem)
  const bodies = readStarSystem(written)
  const centre = useParticleStore(centreName)
  const mass = useParticleStore(centreMass)
  const clear = useParticleStore(centreClear)
  const held = centre !== ''
  const middle: Centre = { hole: held, mass, clear }
  const film = useFilmStore(state => state.open)
  const neutronHeat = useParticleStore(state => state.neutronHeat)
  const central = held && bodyInStead(written, 'main') !== null
  const taken = useTaken(written, shown, film)
  const [open, setOpen] = useState<Opened | null>(null)
  const opened = placeOf(bodies, open)
  const [stop, setStop] = useState(-1)
  const rootRef = useRef<HTMLDivElement>(null)
  const fieldsRef = useRef<HTMLDivElement>(null)

  // The body opened is followed through a new name and a new place
  useEffect(() => {
    if (!open) return
    if (opened < 0) setOpen(null)
    else if (bodies[opened].name !== open.name || opened !== open.index || bodies.length !== open.count) setOpen({ name: bodies[opened].name, index: opened, count: bodies.length })
  }, [bodies, open, opened])

  // A press on the editor is one drag till it lifts, wherever it lifts
  useEffect(() => {
    const lift = () => {
      if (!pressed) return
      pressed = false
      letSystemGo()
    }
    window.addEventListener('pointerup', lift, true)
    window.addEventListener('pointercancel', lift, true)
    window.addEventListener('blur', lift)
    return () => {
      window.removeEventListener('pointerup', lift, true)
      window.removeEventListener('pointercancel', lift, true)
      window.removeEventListener('blur', lift)
    }
  }, [])

  const rowOf = useCallback((index: number) => rootRef.current?.querySelector<HTMLElement>(`[data-body="${index}"]`) ?? null, [])
  // The fields stand under the list: where the card's scroll hides them, it goes on till the body's own row is at the top,
  // or, where so long a list leaves them no room under it, till they are: they begin with the body's name
  const showFields = useCallback((index: number) => requestAnimationFrame(() => {
    const scroller = rootRef.current?.closest<HTMLElement>('[data-card-body]')
    const fields = fieldsRef.current
    if (!scroller || !fields) return
    const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
    const top = fields.getBoundingClientRect().top
    const view = scroller.getBoundingClientRect()
    if (top + SHOWN * rem <= view.bottom) return
    const row = rowOf(index)
    if (!row) return
    const between = top - row.getBoundingClientRect().top
    ;(between + SHOWN * rem > view.height - parseFloat(getComputedStyle(row).scrollMarginTop) ? fields : row).scrollIntoView({ block: 'start' })
  }), [rowOf])

  const list = useRef({ bodies, opened })
  list.current = { bodies, opened }
  const toggle = useCallback((index: number) => {
    const { bodies: now, opened: at } = list.current
    setStop(index)
    setOpen(at === index ? null : { name: now[index].name, index, count: now.length })
    if (at !== index) showFields(index)
  }, [showFields])

  // A body another card leads to is opened here
  const { name: asked, asked: times } = useOpenBody()
  const answered = useRef(0)
  useEffect(() => {
    if (times === answered.current || !shown) return
    answered.current = times
    const index = list.current.bodies.findIndex(body => body.name === asked)
    if (index < 0) return
    setStop(index)
    setOpen({ name: asked, index, count: list.current.bodies.length })
    showFields(index)
  }, [asked, times, shown, showFields])

  const take = ({ bodies: next, index }: Added) => {
    change(next)
    setOpen({ name: next[index].name, index, count: next.length })
    setStop(index)
    showFields(index)
  }
  const added = (result: Added) => {
    take(result)
    const { bodies: next, index } = result
    const { name } = next[index]
    const called = (place: number) => place >= 0 ? next[place].name : `the ${centre}`
    const up = above(next, index, held)
    // A new body is told what it goes round; one whose orbit will not last, what pulls it off
    const by = pulledBy(next, index, middle)
    if (by === null) sayOverScene(`${name} added`, up < 0 && !held ? 'at the center' : `round ${called(up)}`)
    else {
      // Beside one that goes round the same, the lighter of the two is thrown out; near two holes, the body
      const says = by !== up && (by < 0 || above(next, by, held) !== up)
        ? `${called(by)} may pull it away from ${called(up)}`
        : by >= 0 && next[by].mass < next[index].mass ? `${name} may throw ${called(by)} out of the system` : `${called(by)} may throw it out of the system`
      sayOverScene(`${name} added`, capital(says), 4000)
    }
  }
  const remove = (index: number, byKey: boolean) => {
    const { name } = bodies[index]
    change(takeAway(bodies, index, held))
    if (index === opened) setOpen(null)
    sayOverScene(`${name} removed`, bringsBack())
    if (!byKey) return
    // The row that takes its place takes the focus, or the one before it, or the first button
    const left = bodies.length - 1
    setStop(Math.min(index, left - 1))
    requestAnimationFrame(() => (left > 0 ? rowOf(Math.min(index, left - 1)) : rootRef.current?.querySelector<HTMLElement>('[data-system-tools] button'))?.focus({ preventScroll: true }))
  }

  const tree = treeOf(bodies, held)
  // The tree is one Tab stop: the row last in focus, else the body opened, else the first
  const stops = tree.some(row => row.index === stop) ? stop : opened >= 0 ? opened : tree[0]?.index ?? -1
  const nameOf = (index: number) => {
    const up = above(bodies, index, held)
    return up >= 0 ? bodies[up].name : held ? `the ${centre}` : ''
  }

  // What took a body: a hole (1 the main one, 2 the second), or a body it touched
  const intoOf = (index: number) => {
    const by = taken[index] ?? 0
    return by <= 0 ? '' : by >= TAKEN_BODY ? bodies[by - TAKEN_BODY]?.name ?? '' : by === 1 ? `the ${centre}` : 'the second black hole'
  }

  // The arrows go up and down the tree, left to what a body goes round and right to the first that goes round it; Home
  // and End to its ends, a letter to the next body that starts with it; Delete takes one away
  const handleKeys = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    const at = tree.findIndex(row => row.index === Number((event.target as Element).closest<HTMLElement>('[data-body]')?.dataset.body ?? -1))
    if (at < 0 || event.ctrlKey || event.metaKey || event.altKey) return
    const { index, depth } = tree[at]
    let next = -1
    if (event.key === 'ArrowDown') next = Math.min(at + 1, tree.length - 1)
    else if (event.key === 'ArrowUp') next = Math.max(at - 1, 0)
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = tree.length - 1
    else if (event.key === 'ArrowLeft') next = Math.max(tree.findIndex(row => row.index === above(bodies, index, held)), -1)
    else if (event.key === 'ArrowRight') next = (tree[at + 1]?.depth ?? 0) > depth ? at + 1 : at
    else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      event.stopPropagation()
      remove(index, true)
      return
    } else if (event.key.length === 1 && /\S/.test(event.key)) {
      const letter = event.key.toLowerCase()
      const order = [...tree.slice(at + 1), ...tree.slice(0, at)]
      const named = order.find(row => bodies[row.index].name.toLowerCase().startsWith(letter))
      if (!named) return
      next = tree.indexOf(named)
    } else return
    event.preventDefault()
    event.stopPropagation()
    if (next >= 0) rowOf(tree[next].index)?.focus()
  }

  const full = isFull(bodies) ? `the system is full at ${SYSTEM_MOST} bodies: remove one first` : undefined
  const addTool = (kind: BodyKind, word: string) => {
    const home = homeOf(bodies, kind, opened, held)
    const round = home === null ? 'a planet' : home >= 0 ? bodies[home].name : held ? `the ${centre}` : ''
    return (
      <Tool
        does={`Add a ${kind}${round === '' ? ' at the center' : ` round ${round}`}`}
        why={full ?? (home === null ? 'pick a planet in the list first, and the moon will go round it' : undefined)}
        onPress={() => added(add(bodies, kind, home ?? -1, middle))}
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        {word}
      </Tool>
    )
  }
  // A film's bodies stand where its second has them, the same each time it is played or saved: laid anew at another they
  // would show what the film does not
  const still = film
    ? 'in a film the second on screen says where each body is. Go to an earlier second to see them where they were'
    : bodies.length === 0 ? 'the list is empty: add a star or a planet first' : undefined
  const none = opened < 0 ? 'pick a body in the list first' : undefined
  const own = opened < 0 ? 'the opened body' : bodies[opened].name

  return (
    // A row of the editor is marked by its own field's default, never by the list's that holds it (index.css, --shift)
    <div ref={rootRef} className="[--shift:initial]" onPointerDownCapture={() => { pressed = true }}>
      {bodies.length === 0
        ? <p className="px-[1.625rem] py-2 text-micro leading-4 text-ink-3">None yet. Add a star or a planet, or turn Star System on above to start from a ready-made system.</p>
        : (
          <ul role="tree" aria-label={held ? `Bodies round the ${centre}` : 'Bodies'} onKeyDown={handleKeys} onFocus={event => setStop(Number((event.target as HTMLElement).dataset.body ?? -1))}>
            {/* What the first of them go round, where that is no body of the list */}
            {held && !central && (
              <li role="none" aria-hidden="true" className="row">
                <span />
                <span className="flex min-w-0 items-center gap-2 border-b border-rule px-0.5">
                  <span className="flex w-3 shrink-0 justify-center"><span className="h-3 w-3 rounded-full border border-ink-2 bg-carbon" /></span>
                  <span className="truncate text-label text-ink-2">{capital(centre)}</span>
                </span>
                <span />
              </li>
            )}
            {tree.map(({ index, depth }) => {
              const body = bodies[index]
              return (
                <BodyRow
                  key={index}
                  index={index}
                  name={body.name}
                  kind={kindOf(bodies, index, held)}
                  depth={depth}
                  level={held && !central ? Math.max(depth, 1) : depth + 1}
                  color={body.face === 'neutron' ? heatColor(neutronHeat) : body.heat > 0 ? heatColor(body.heat) : body.face === 'sun' ? heatColor(SUN_KELVIN) : body.color}
                  round={nameOf(index)}
                  stands={inStead(bodies, index, held) ? standsWords(body) : ''}
                  closest={fieldText('closest', body.closest)}
                  passes={body.eccentricity >= 1}
                  into={intoOf(index)}
                  film={film}
                  opened={index === opened}
                  stop={index === stops}
                  onOpen={toggle}
                />
              )
            })}
          </ul>
        )}

      <div data-system-tools="" className="row mt-2 gap-y-1">
        <span aria-hidden="true" />
        <div className="flex min-w-0 flex-col gap-1">
          <div role="group" aria-label="Add a body" className="flex min-w-0 gap-1">
            {addTool('star', 'Star')}
            {addTool('planet', 'Planet')}
            {addTool('moon', 'Moon')}
          </div>
          <div className="flex min-w-0 gap-1">
            <div role="group" aria-label={capital(own)} className="flex min-w-0 flex-[2] gap-1">
              <Tool does={`Duplicate ${own}, on an orbit beside it`} why={full ?? none} onPress={() => added(duplicate(bodies, opened, middle))}>Duplicate</Tool>
              <Tool does={`Remove ${own}`} why={none} onPress={() => remove(opened, false)}>Remove</Tool>
            </div>
            <Tool does="Restart: every body goes back to where it starts" why={still} onPress={restartSystem}>Restart</Tool>
          </div>
        </div>
        <span aria-hidden="true" />
      </div>

      {/* Built once and kept, so opening a body builds nothing while the scene runs */}
      <div ref={fieldsRef} role="group" aria-label={opened < 0 ? undefined : bodies[opened].name} hidden={opened < 0} data-body-fields="" className="mt-3 scroll-mt-[var(--settings-head)] border-t border-rule-strong">
        <Fields index={opened} />
      </div>
    </div>
  )
}

export default SystemEditor
