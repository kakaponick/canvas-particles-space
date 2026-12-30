import { Children, createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SwitchMark } from '@/components/ui/switch'
import { categoryPanelId, settingsCategory, type SettingsCategory } from '../../lib/settings_categories'
import type { SettingsCategoryId } from '../../lib/simulation_specs'
import { giveRowsBack, its, useChanges, useFilmTitle } from '../../hooks/use_changes'
import { flipCategory, turnedOn } from '../../store/category_turn'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { categoryOf, defaultOf, resetRows, rowsTaken, shiftBetween, shiftOf, takenFromFilm, type Shift } from '../../store/setting_changes'
import { sayOverScene } from '../../store/scene_pointer_store'
import { recordAs } from '../../store/setting_history'
import { useInert, useTurnInert } from '../../store/setting_inert'
import { usePending } from '../../store/setting_pending'
import { useWorkspace } from '../../store/workspace_store'
import { bringsBack } from '../../store/undo_words'
import { hostOf, waitsFor } from '../deck/hosts'
import { TURNS_EACH, useAllStand, useTurnsOf } from '../deck/turns'
import { resetMarks, useRowBack } from './row_back'
import { RowGrip, RowReset, RowWas, WaitsFor, type RowPart } from './row_parts'

// A group's heading is one level under the heading it stands beneath: h3 under its card's h2 (deck/card.tsx),
// h4 under Fine Tuning's h3
const GroupHeadingContext = createContext<'h3' | 'h4'>('h3')

// Where a group stands, as its category and the names above it: what its fold is kept by
const GroupPathContext = createContext('')

interface SettingsSwitchProps {
  on: boolean
  onToggle: () => void
  // What the switch controls, for screen readers; its knob's side is its state
  label: string
  describedBy?: string
}

// The switch of a row or of a category's head: a track whose knob stands at its right while on. Its state is
// its form, filled and at the right or hollow and at the left, and it carries no hue
export function SettingsSwitch ({ on, onToggle, label, describedBy }: SettingsSwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      aria-describedby={describedBy}
      onClick={onToggle}
      // As tall as the row it sits in, so a finger gets the row's height
      className="group/switch flex h-full w-8 shrink-0 items-center justify-end"
    >
      <SwitchMark on={on} />
    </button>
  )
}

interface SettingsRowProps extends RowPart {
  label: string
  // Name for the row's menu when the visible label alone does not say what the row sets
  spokenLabel?: string
  // What the row does: in its context menu (hint_menu.tsx), and read with its control
  help?: string
  // Gets the id of the help text, for the control's aria-describedby
  children: (describedBy: string | undefined) => ReactNode
  className?: string
  // The setting the row sets, the way it stands from its default and the way back to it; a row that only
  // shows something (the scene's motion) has none
  settingKey?: string
  shift?: Shift | null
  resetTo?: string
  // The default is written before the value where the two have room
  wasFits?: boolean
  onReset?: () => void
  // The value as the row writes it, for Copy in its menu, and what takes a pasted text as its value: true
  // where the text was one
  valueText?: string
  onPaste?: (text: string) => boolean
  // What Copy puts on the clipboard where the value is written otherwise in the row than away from the page
  onCopy?: () => string
  // What Copy is called where the value's own words would not say it
  copyLabel?: string
}

// A press anywhere on a row's line is a press on its switch or its list, as a colour's row and a slider's whole axis take
// theirs. A row that holds a button beside its switch keeps that button's own; the focus goes where the press went
function pressControl (event: ReactMouseEvent<HTMLDivElement>) {
  if ((event.target as Element).closest('button, input, textarea, a[href]')) return
  const line = event.currentTarget
  const control = line.querySelector<HTMLElement>('[role="switch"]') ?? line.querySelector<HTMLElement>('[aria-haspopup="menu"]')
  if (!control) return
  control.focus({ preventScroll: true })
  // `detail` says a pointer pressed it: a list opened by a key picks its first line (pop_menu.tsx)
  control.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }))
}

// One line: a name on the left, its control on the right, on the grid every row shares, so a category reads
// as one even column of rows
export function SettingsRow ({
  label, spokenLabel = label, help, children, className, settingKey, shift = null, resetTo = '', wasFits = true, onReset, valueText, onPaste, onCopy, copyLabel, part, idle
}: SettingsRowProps) {
  const helpId = useId()
  const inert = useInert(settingKey)
  const pending = usePending(settingKey)
  const rowRef = useRef<HTMLDivElement>(null)
  const back = useRowBack(settingKey)
  const reset = useRef(onReset)
  reset.current = back?.onReset ?? onReset
  const paste = useRef(onPaste)
  paste.current = onPaste
  const copy = useRef(onCopy)
  copy.current = onCopy

  // Reset, Copy and Paste from the context menu
  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const handleReset = () => reset.current?.()
    const handlePaste = (event: Event) => {
      const detail = (event as CustomEvent<{ text: string, taken?: boolean }>).detail
      if (paste.current?.(detail.text)) detail.taken = true
    }
    const handleCopy = (event: Event) => {
      if (copy.current) (event as CustomEvent<{ text: string }>).detail.text = copy.current()
    }
    row.addEventListener('hint-reset', handleReset)
    row.addEventListener('hint-copy', handleCopy)
    row.addEventListener('hint-paste', handlePaste)
    return () => {
      row.removeEventListener('hint-reset', handleReset)
      row.removeEventListener('hint-copy', handleCopy)
      row.removeEventListener('hint-paste', handlePaste)
    }
  }, [])

  return (
    <div
      ref={rowRef}
      className={cn('row min-w-0', className)}
      data-setting-key={settingKey}
      data-changed={shift ?? undefined}
      data-hint={help}
      data-hint-label={help ? spokenLabel : undefined}
      {...resetMarks(back, help && onReset ? resetTo : undefined)}
      data-hint-value={help ? valueText : undefined}
      data-hint-copy={copyLabel}
      data-hint-paste={help && onPaste ? '' : undefined}
      data-inert={inert}
      data-part={part}
      data-idle={idle}
      data-pending={pending}
    >
      <RowGrip settingKey={settingKey} name={spokenLabel} menu={help !== undefined} />
      {/* ui-rules: the button inside is the control, named and reached by the keys; the line only widens a pointer's target */}
      <div
        title={idle === undefined ? undefined : `Changes nothing now: ${idle}`}
        onClick={pressControl}
        className="row-line group/switch flex h-[1.625rem] min-w-0 items-center justify-between gap-3 border-b border-border px-0.5 transition-colors duration-100 max-md:[@media(pointer:coarse)]:h-11"
      >
        <span data-row-name="" className="min-w-0 truncate text-label text-foreground">{label}</span>
        <div className="flex shrink-0 items-center gap-2 self-stretch">
          {/* Off its default the row writes where it came from, as a slider does */}
          <RowWas shown={shift !== null && wasFits} value={resetTo} now={valueText} back={back} />
          {children(help ? helpId : undefined)}
        </div>
      </div>
      <RowReset shown={shift !== null && onReset !== undefined} name={spokenLabel} to={resetTo} onReset={() => onReset?.()} back={back} />
      {/* Read with the control it describes, and out of the page's reading order, where it would be read twice.
          A setting that changes nothing as the scene stands says so there, as its dim name says it to the eye */}
      {help && (
        <p id={helpId} hidden>
          {help}
          {inert !== undefined && <WaitsFor entry={inert} />}
          {idle !== undefined && `. It changes nothing now: ${idle}`}
          {shift !== null && resetTo !== '' && `. Default ${resetTo}`}
          {pending !== undefined && '. The scene is still preparing this'}
        </p>
      )}
    </div>
  )
}

interface SettingsBlockProps {
  // What the palette finds the block by, as it finds a row by its name and its hint
  label: string
  hint: string
  // The one setting the block is (the particles' palette): off its default, its group's head says so
  rowKey: string
  children: ReactNode
}

// A setting that is a block of rows of its own, the particles' colours, whose rows mean nothing apart from
// it: it stands in its group as one setting, found and shown as a row is (deck/hosts.ts)
export function SettingsBlock ({ label, hint, rowKey, children }: SettingsBlockProps) {
  const shift = useParticleStore(state => shiftOf(rowKey, state))
  return (
    <div data-setting-key={rowKey} data-block-name={label} data-block-hint={hint} data-changed={shift ?? undefined}>
      {children}
    </div>
  )
}

// The fold of a group, kept by where the group stands (workspace_store.ts)
function useFold (path: string) {
  const folded = useWorkspace(state => state.folded.includes(path))
  const toggle = () => useWorkspace.getState().toggleFold(path)
  return { folded, toggle }
}

interface SettingsGroupProps {
  // Every group after a category's first rows is named; a search finds the group's rows by the name too
  label?: string
  // The group's first row already says its name (Planet, Lattice, Flow A): in the category the group shows
  // its rule alone, so no name stands twice, and among the results, where its rows stand without the ones
  // round them, its name as well
  quiet?: boolean
  children: ReactNode
}

// A run of rows inside a category that belong together, set off by a rule and its name: type and a line,
// no box. A named group folds from its head, and the fold is the user's to keep; a mark in the head says
// that a row inside stands off its default, folded or not (index.css). A group inside a group is set apart
// by its name alone. A search and the Changed view pass over a group they leave empty, and open a folded one
export function SettingsGroup ({ label, quiet = false, children }: SettingsGroupProps) {
  const labelId = useId()
  const rowsId = useId()
  const Heading = useContext(GroupHeadingContext)
  const outer = useContext(GroupPathContext)
  const path = `${outer}/${label ?? ''}`
  const { folded, toggle } = useFold(path)
  const folds = Boolean(label) && !quiet

  return (
    <div
      role="group"
      aria-labelledby={label ? labelId : undefined}
      data-settings-group=""
      data-group-quiet={quiet || !label ? '' : undefined}
      data-folded={folds && folded ? '' : undefined}
      data-fold-path={path}
      // Its rule is drawn on the first line of its box and takes no room, so the rows of two columns stand on
      // one grid; at the top of a column it lies under the category's own line, which covers that line
      className="relative mt-4 before:absolute before:inset-x-0 before:top-0 before:h-px before:bg-input before:content-[''] first:mt-0
        [[data-settings-group]_&]:mt-2 [[data-settings-group]_&]:before:hidden"
    >
      {label && (
        <Heading data-group-head="" className="flex h-7 items-stretch [@media(pointer:coarse)]:h-11">
          <button
            type="button"
            id={labelId}
            aria-expanded={folds ? !folded : undefined}
            aria-controls={folds ? rowsId : undefined}
            onClick={folds ? toggle : undefined}
            className="group/fold grid min-w-0 flex-1 grid-cols-[1.5rem_minmax(0,1fr)_1.5rem] items-center text-left
              [[data-settings-group]_[data-settings-group]_&]:text-muted-foreground"
          >
            <span aria-hidden="true" className="flex justify-center"><span data-group-pip="" className="h-[0.3125rem] w-[0.3125rem]" /></span>
            <span data-group-name="" className="truncate px-0.5 font-heading text-label font-medium">{label}</span>
            {folds && (
              <span aria-hidden="true" className="flex justify-center text-subtle-foreground transition-colors duration-100 group-hover/fold:text-foreground">
                {folded ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </span>
            )}
          </button>
        </Heading>
      )}
      <div id={rowsId} data-group-rows="" className={label ? undefined : 'pt-1.5'}>
        <GroupPathContext.Provider value={path}>
          {children}
        </GroupPathContext.Provider>
      </div>
    </div>
  )
}

interface SettingsFineProps {
  children: ReactNode
}

// The settings of a category that are rarely moved: the numbers that shape an effect rather than set it.
// They stand in the open under their own dashed rule, after the settings that set the effect, across every
// column of the pane; the user may fold them away, and the fold is kept. Its groups' headings are a level
// under it, and a search finds its rows by its name too
export function SettingsFine ({ children }: SettingsFineProps) {
  const headerId = useId()
  const rowsId = useId()
  const outer = useContext(GroupPathContext)
  const path = `${outer}/fine`
  const { folded, toggle } = useFold(path)

  return (
    <div role="group" aria-labelledby={headerId} data-settings-fine="" data-folded={folded ? '' : undefined} data-fold-path={path} className="mt-6 [column-span:all]">
      <h3 data-group-head="" className="flex h-7 items-stretch [@media(pointer:coarse)]:h-11">
        <button
          type="button"
          id={headerId}
          aria-expanded={!folded}
          aria-controls={rowsId}
          onClick={toggle}
          className="group/fold grid min-w-0 flex-1 grid-cols-[1.5rem_auto_minmax(0,1fr)_1.5rem] items-center text-left"
        >
          <span aria-hidden="true" className="flex justify-center"><span data-group-pip="" className="h-[0.3125rem] w-[0.3125rem]" /></span>
          <span className="px-0.5 font-heading text-label font-medium text-foreground">Fine Tuning</span>
          <span aria-hidden="true" className="ml-2 h-0 border-t border-dashed border-input" />
          <span aria-hidden="true" className="flex justify-center text-subtle-foreground transition-colors duration-100 group-hover/fold:text-foreground">
            {folded ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>
      </h3>
      <div id={rowsId} data-group-rows="" className="pane-columns">
        <GroupHeadingContext.Provider value="h4">
          <GroupPathContext.Provider value={path}>
            {children}
          </GroupPathContext.Provider>
        </GroupHeadingContext.Provider>
      </div>
    </div>
  )
}

interface ResetAllProps {
  count: number
  // Whose settings they are, for the button's name: "Black Hole", "the camera"; none for a list of many categories'
  of?: string
  // What they go back to in place of the defaults, by its name: a preset, or the film the deck stands for
  to?: string
  // Says on its face that it goes to the defaults, where what stands over it names something else
  spelt?: boolean
  onReset: () => void
}

// Back to the defaults for every moved setting of a category, or of a list of them, at one press: the step is
// taken back like any other (Ctrl+Z), and the line over the scene or the film says so. It keeps its place and its width
// while there is nothing to reset, so what stands beside it never moves
export function ResetAll ({ count, of, to, spelt = false, onReset }: ResetAllProps) {
  const width = spelt ? 'w-[7.75rem]' : 'w-[4.5rem]'
  if (count === 0) return <span aria-hidden="true" className={cn('h-6 shrink-0', width)} />
  const one = count === 1
  const settings = `${count} ${one ? 'setting' : 'settings'}`
  const where = to ?? (one ? 'its default' : 'their defaults')
  const whose = of ? `${settings} of ${of}` : settings
  const wayBack = bringsBack(count)
  return (
    <button
      type="button"
      aria-label={`Reset ${whose} to ${where}`}
      title={`Back to ${where}: ${settings}. ${wayBack}`}
      onClick={(event) => {
        // The button goes with what it reset; the focus stays in the panel
        event.currentTarget.closest<HTMLElement>('[data-card]')?.focus()
        onReset()
        sayOverScene(of && !spelt && !to ? `Reset ${whose}` : `Reset ${whose} to ${where}`, wayBack)
      }}
      className={cn(
        // A finger's target reaches past the button's drawn edge, at its right no farther than the room left to the card's
        'relative h-6 shrink-0 border border-border bg-input-fill text-micro font-medium tabular-nums transition-colors duration-100 hover:bg-input hover:text-foreground',
        '[@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-2.5 [@media(pointer:coarse)]:before:-right-[0.4375rem] [@media(pointer:coarse)]:before:content-[""]',
        width
      )}
    >
      {spelt ? `Reset ${count} to default` : `Reset ${count}`}
    </button>
  )
}

// The switch a category is turned on and off by, in its head: a switch of the scene's own carries its mark
// while it stands off its default and is reset from its menu; one that turns the category's strength (its
// row, below, carries the mark and the reset) is the switch alone
function HeadTurn ({ category }: { category: SettingsCategory }) {
  const { turn, title } = category
  const on = useParticleStore(state => turnedOn(category, state) ?? false)
  const field = typeof turn === 'string' ? turn : null
  const initial = field ? defaultOf(field) as boolean : false
  const shift = field ? shiftBetween(on, initial) : null
  const back = useRowBack(field ?? undefined)
  const inert = useInert(field ?? undefined)
  const ref = useRef<HTMLSpanElement>(null)

  // Reset from the context menu
  useEffect(() => {
    const element = ref.current
    if (!element || !field) return
    const handleReset = back?.onReset ?? (() => useParticleStore.setState({ [field]: initial } as Partial<ParticleState>))
    element.addEventListener('hint-reset', handleReset)
    return () => element.removeEventListener('hint-reset', handleReset)
  }, [field, initial, back])

  const marks = field
    ? { 'data-changed': shift ?? undefined, 'data-head-switch': '', 'data-setting-key': field, 'data-inert': inert, 'data-hint': `Turns ${title} on and off`, 'data-hint-label': title, ...resetMarks(back, initial ? 'on' : 'off') }
    : { 'data-head-turn': '', title: on ? `Turn off ${title}` : `Turn on ${title}` }
  return (
    <span ref={ref} {...marks} className="flex h-7 shrink-0 items-center gap-1.5">
      {/* As wide in the line as its mark, and 24 px to a press */}
      {field && <RowGrip settingKey={field} name={title} still className="z-[1] -ml-[0.6875rem] -mr-[0.375rem] w-6 self-stretch pl-[0.3125rem]" />}
      <SettingsSwitch on={on} onToggle={() => flipCategory(category)} label={title} />
    </span>
  )
}

// The first line of a card: what the category is; the state of one that has no switch, while it draws nothing; or what a
// switch that stands on waits for before it draws. The settings' names are read off their rows once those stand
function HeadNote ({ id, category }: { id: string, category: SettingsCategory }) {
  const { help, on, off } = category
  const offNote = useParticleStore(state => (on && off && !on(state) ? off : null))
  const turned = useParticleStore(state => turnedOn(category, state) ?? false)
  const inert = useTurnInert(category)
  const [waits, setWaits] = useState('')
  const allStand = useAllStand()
  useLayoutEffect(() => setWaits(inert === undefined || !allStand ? '' : waitsFor(inert)), [inert, allStand])
  const note = offNote ?? (turned && waits !== '' ? `Draws nothing now: waits for ${waits}` : null)
  return (
    <p id={id} data-settings-note="" title={note ?? help} className={cn('settings-note min-w-0 flex-1 text-micro', note ? 'text-foreground' : 'text-muted-foreground')}>
      {note ?? help}
    </p>
  )
}

interface SettingsSectionProps {
  // A category of SETTINGS_CATEGORIES (settings_categories.ts), which holds its name, icon, hint, whether its
  // effect draws now and what its switch turns
  id: SettingsCategoryId
  // A readout kept in the category's head, such as the frame rate
  action?: ReactNode
  // A category that holds no row of a setting (the presets): its head keeps no room for a reset
  plain?: boolean
  children: ReactNode
}

// One category of settings: its rows, built once with the page into an element of its own (deck/hosts.ts)
// that a card takes in while it shows the category, so opening one builds nothing while the scene runs. Over
// the rows stands one line that is always there, saying what the category is, with the way back to the
// defaults for what was moved in it and its switch, which says whether it draws; a category with no switch
// says its state in the line's words while it draws nothing (paused, neutral). So no row moves as the effect
// turns on and off. Its name, and where it stands, are its card's (deck/card.tsx)
function SettingsSection ({ children, ...props }: SettingsSectionProps) {
  const turns = useTurnsOf(props.id)
  if (turns === 0) return null
  const rows = Children.toArray(children)
  return <Section {...props}>{rows.slice(0, Math.ceil(rows.length * turns / TURNS_EACH))}</Section>
}

function Section ({ id, action, plain = false, children }: SettingsSectionProps) {
  const category = settingsCategory(id)
  const { title } = category
  // The rows of the card off their defaults, where the camera stands apart (setting_changes.ts): what its
  // Reset puts back; over a film the rows taken over from it, which its Reset gives back
  const changed = useChanges(changes => changes.byCategory[id] ?? 0)
  const film = useFilmTitle()
  const reset = () => {
    const taken = takenFromFilm(useFilmStore.getState())
    if (taken === null) recordAs(`the reset of ${title}`, () => resetRows({ category: id }))
    else giveRowsBack(rowsTaken(taken).split(',').filter(key => categoryOf(key) === id))
  }
  const stateId = useId()

  return createPortal(
    <section id={categoryPanelId(id)} aria-label={title} aria-describedby={stateId} data-settings-category={id} className="[outline:none]">
      {/* Its rule lies on the first line of the columns under it, over the rule of a group that opens one */}
      <div data-settings-head="" className="sticky top-[var(--card-head-top)] z-[5] -mb-px flex h-[var(--settings-head)] items-center gap-2 border-b border-input bg-card pl-[1.625rem] pr-1.5">
        {/* One line, always: what the category is, or the state of one that has no switch */}
        <HeadNote id={stateId} category={category} />
        {action}
        {!plain && <ResetAll count={changed} of={title} to={film === null ? undefined : `${its(film)} own`} onReset={reset} />}
        {category.turn && <HeadTurn category={category} />}
      </div>
      <GroupPathContext.Provider value={id}>
        <div className="pane-columns pb-2">
          {children}
        </div>
      </GroupPathContext.Provider>
    </section>,
    hostOf(id)
  )
}

export default SettingsSection
