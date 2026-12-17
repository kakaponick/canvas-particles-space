import { createContext, useContext, useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryPanelId, settingsCategory } from '../../lib/settings_categories'
import type { SettingsCategoryId, SimulationSwitchKey } from '../../lib/simulation_specs'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { changesOf, defaultOf, resetRows, shiftBetween, shiftOf, type Shift } from '../../store/setting_changes'
import { useWorkspace } from '../../store/workspace_store'
import { SearchLabel } from './search_label'
import { hostOf, noteSwitch } from '../deck/hosts'
import { SettingsScopeContext, useRowSearch, type SettingsScope } from './settings_scope'
import { RowGrip, RowReset } from './row_parts'

// A scope one level further in: a group's name added to its category's, for the search
function useInnerScope (name: string, owned = false): SettingsScope {
  const outer = useContext(SettingsScopeContext)
  return useMemo(() => ({ text: `${outer?.text ?? ''} ${name}`, owned: owned || (outer?.owned ?? false) }), [outer, name, owned])
}

// A group's heading is one level under the heading it stands beneath: h4 under a category's h3, h5 under
// Fine Tuning's h4
const GroupHeadingContext = createContext<'h4' | 'h5'>('h4')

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
      <span
        className={cn(
          'relative block h-4 w-7 rounded-full border transition-colors duration-150 motion-reduce:transition-none forced-colors:border-[ButtonText]',
          on ? 'border-ink bg-ink forced-colors:bg-[Highlight]' : 'border-ink-3 bg-transparent group-hover/switch:border-ink-2'
        )}
      >
        <span
          className={cn(
            'absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full transition-[left] duration-150 motion-reduce:transition-none forced-colors:bg-[ButtonText]',
            on ? 'left-[0.875rem] bg-carbon' : 'left-0.5 bg-ink-3 group-hover/switch:bg-ink-2'
          )}
        />
      </span>
    </button>
  )
}

interface SettingsRowProps {
  label: string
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
  onReset?: () => void
}

// One line: a name on the left, its control on the right, on the grid every row shares, so a category reads
// as one even column of rows
export function SettingsRow ({ label, help, children, className, settingKey, shift = null, resetTo = '', onReset }: SettingsRowProps) {
  const helpId = useId()
  const search = useRowSearch(label, help)
  const rowRef = useRef<HTMLDivElement>(null)
  const reset = useRef(onReset)
  reset.current = onReset

  // Reset from the context menu
  useEffect(() => {
    const row = rowRef.current
    if (!row) return
    const handleReset = () => reset.current?.()
    row.addEventListener('hint-reset', handleReset)
    return () => row.removeEventListener('hint-reset', handleReset)
  }, [])

  return (
    <div
      ref={rowRef}
      className={cn('row min-w-0', className)}
      data-setting-key={settingKey}
      data-changed={shift ?? undefined}
      data-hint={help}
      data-hint-label={help ? label : undefined}
      data-hint-reset={help && onReset ? resetTo : undefined}
      {...search}
    >
      <RowGrip settingKey={settingKey} name={label} />
      <div className="flex h-[1.625rem] min-w-0 items-center justify-between gap-3 border-b border-rule px-0.5 max-md:h-11">
        <span className="min-w-0 truncate text-label text-ink/90"><SearchLabel text={label} hint={help} /></span>
        <div className="flex shrink-0 items-center gap-2 self-stretch">{children(help ? helpId : undefined)}</div>
      </div>
      <RowReset shown={shift !== null && onReset !== undefined} name={label} to={resetTo} onReset={() => onReset?.()} />
      {help && <p id={helpId} className="sr-only">{help}</p>}
    </div>
  )
}

interface SettingsSearchableProps {
  // What the search finds the block by
  label: string
  hint?: string
  // The row the block is, for a block that is one setting (the particles' palette): off its default, the
  // Changed view lists it
  rowKey?: string
  children: ReactNode
}

// A block the search shows or passes over as a whole, such as the preset list or the particle colours,
// whose own rows mean nothing apart from it
export function SettingsSearchable ({ label, hint, rowKey, children }: SettingsSearchableProps) {
  const shift = useParticleStore(state => (rowKey ? shiftOf(rowKey, state) : null))
  const search = useRowSearch(label, hint)
  const scope = useInnerScope(label, true)
  return (
    <div data-changed={shift ?? undefined} {...search}>
      <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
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
  const scope = useInnerScope(label ?? '')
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
      className="mt-4 border-t border-rule-strong first:mt-0 [[data-settings-group]_&]:mt-2 [[data-settings-group]_&]:border-t-0"
    >
      {label && (
        <Heading data-group-head="" className="flex h-7 items-stretch">
          <button
            type="button"
            id={labelId}
            aria-expanded={folds ? !folded : undefined}
            aria-controls={folds ? rowsId : undefined}
            onClick={folds ? toggle : undefined}
            className="group/fold grid min-w-0 flex-1 grid-cols-[1rem_minmax(0,1fr)_1.25rem] items-center text-left
              [[data-settings-group]_[data-settings-group]_&]:text-ink-2"
          >
            <span aria-hidden="true" className="flex justify-center"><span data-group-pip="" className="h-[0.3125rem] w-[0.3125rem]" /></span>
            <span data-group-name="" className="truncate px-0.5 text-label font-semibold"><SearchLabel text={label} heading /></span>
            {folds && (
              <span aria-hidden="true" className="flex justify-center text-ink-3 transition-colors duration-100 group-hover/fold:text-ink">
                {folded ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </span>
            )}
          </button>
        </Heading>
      )}
      <div id={rowsId} data-group-rows="" className={label ? undefined : 'pt-1.5'}>
        <GroupPathContext.Provider value={path}>
          <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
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
  const scope = useInnerScope('Fine Tuning')
  const outer = useContext(GroupPathContext)
  const path = `${outer}/fine`
  const { folded, toggle } = useFold(path)

  return (
    <div role="group" aria-labelledby={headerId} data-settings-fine="" data-folded={folded ? '' : undefined} data-fold-path={path} className="mt-6 [column-span:all]">
      <h4 data-group-head="" className="flex h-7 items-stretch">
        <button
          type="button"
          id={headerId}
          aria-expanded={!folded}
          aria-controls={rowsId}
          onClick={toggle}
          className="group/fold grid min-w-0 flex-1 grid-cols-[1rem_auto_minmax(0,1fr)_1.25rem] items-center text-left"
        >
          <span aria-hidden="true" className="flex justify-center"><span data-group-pip="" className="h-[0.3125rem] w-[0.3125rem]" /></span>
          <span className="px-0.5 text-label font-semibold text-ink">Fine Tuning</span>
          <span aria-hidden="true" className="ml-2 h-0 border-t border-dashed border-rule-strong" />
          <span aria-hidden="true" className="flex justify-center text-ink-3 transition-colors duration-100 group-hover/fold:text-ink">
            {folded ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </span>
        </button>
      </h4>
      <div id={rowsId} data-group-rows="" className="pane-columns">
        <GroupHeadingContext.Provider value="h5">
          <GroupPathContext.Provider value={path}>
            <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
          </GroupPathContext.Provider>
        </GroupHeadingContext.Provider>
      </div>
    </div>
  )
}

interface ResetAllProps {
  count: number
  // What is reset, for the button's name: "Black Hole", "every category"
  what: string
  onReset: () => void
}

// Back to the defaults for every moved setting of a category, or of them all: it takes a second press, as
// nothing takes it back, and keeps its place and its width while there is nothing to reset, armed or not, so
// what stands beside it never moves
export function ResetAll ({ count, what, onReset }: ResetAllProps) {
  const [armed, setArmed] = useState(false)
  if (count === 0) return <span aria-hidden="true" className="h-6 w-[4.5rem] shrink-0" />
  const settings = `${count} ${count === 1 ? 'setting' : 'settings'}`
  return (
    <button
      type="button"
      data-escape-cancels={armed ? '' : undefined}
      aria-label={armed ? `Reset ${settings} of ${what} now` : `Reset ${settings} of ${what} to the defaults`}
      title={armed ? 'Press again to reset' : `Back to the defaults: ${settings}`}
      onClick={(event) => {
        if (!armed) {
          setArmed(true)
          return
        }
        setArmed(false)
        // The button goes with what it reset; the focus stays in the panel
        event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus()
        onReset()
      }}
      onBlur={() => setArmed(false)}
      onMouseLeave={() => setArmed(false)}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !armed) return
        // Escape takes back the first press, not the panel
        event.preventDefault()
        event.stopPropagation()
        setArmed(false)
      }}
      className={cn(
        'relative h-6 w-[4.5rem] shrink-0 rounded-sm border text-micro font-medium tabular-nums transition-colors duration-100',
        // A finger's target reaches past the button's drawn edge
        '[@media(pointer:coarse)]:before:absolute [@media(pointer:coarse)]:before:-inset-2.5 [@media(pointer:coarse)]:before:content-[""]',
        armed ? 'border-danger bg-danger/10 text-danger' : 'border-rule-strong text-ink-2 hover:border-ink-2 hover:text-ink'
      )}
    >
      {armed ? 'Confirm' : `Reset ${count}`}
    </button>
  )
}

// The switch a category is turned on and off by, in its head, with its mark while it stands off its default
function HeadSwitch ({ field, title }: { field: SimulationSwitchKey, title: string }) {
  const on = useParticleStore(state => state[field])
  const initial = defaultOf(field) as boolean
  const shift = shiftBetween(on, initial)
  const ref = useRef<HTMLSpanElement>(null)

  // Reset from the context menu
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const handleReset = () => useParticleStore.setState({ [field]: initial } as Partial<ParticleState>)
    element.addEventListener('hint-reset', handleReset)
    return () => element.removeEventListener('hint-reset', handleReset)
  }, [field, initial])

  return (
    <span
      ref={ref}
      data-changed={shift ?? undefined}
      data-head-switch=""
      data-setting-key={field}
      data-hint={`Turns ${title} on and off`}
      data-hint-label={title}
      data-hint-reset={initial ? 'on' : 'off'}
      className="flex h-7 shrink-0 items-center gap-1.5"
    >
      <span aria-hidden="true" className="row-pip" />
      <SettingsSwitch on={on} onToggle={() => useParticleStore.setState({ [field]: !on } as Partial<ParticleState>)} label={title} />
    </span>
  )
}

interface SettingsSectionProps {
  // A category of SETTINGS_CATEGORIES (settings_categories.ts), which holds its name, icon, hint and whether
  // its effect draws now
  id: SettingsCategoryId
  // The switch that turns the category's effect on and off, shown in its head
  switchField?: SimulationSwitchKey
  // A readout kept in the category's head, such as the frame rate
  action?: ReactNode
  children: ReactNode
}

// One category of settings: its rows, built once with the page into an element of its own (deck/hosts.ts)
// that a card takes in while it shows the category, so opening one builds nothing while the scene runs. Over
// the rows stands one line that is always there, saying what the category is or, while its effect is off, how
// to bring it back, with the way back to the defaults for what was moved in it and its switch; so no row
// moves as the effect turns on and off. Its name, and where it stands, are its card's (deck/card.tsx)
function SettingsSection ({ id, switchField, action, children }: SettingsSectionProps) {
  const { title, help, on, off } = settingsCategory(id)
  // What the line says while the category draws nothing, in the words its state calls for
  const offNote = useParticleStore(state => (on && off && !on(state) ? (typeof off === 'function' ? off(state) : off) : null))
  const changed = useParticleStore(state => changesOf(state).byCategory[id] ?? 0)
  const scope = useInnerScope(title)
  const stateId = useId()
  noteSwitch(id, switchField)

  return createPortal(
    <section id={categoryPanelId(id)} aria-label={title} aria-describedby={stateId} data-settings-category={id} className="[outline:none]">
      <div className="sticky top-0 z-[5] flex h-7 items-center gap-2 border-b border-rule bg-surface pl-3 pr-1.5">
        {/* One line, always: what the category is, or how to bring its effect back */}
        <p id={stateId} data-settings-note="" className={cn('min-w-0 flex-1 truncate text-micro', offNote ? 'text-ink' : 'text-ink-3')}>
          {offNote ?? help}
        </p>
        {action}
        <ResetAll count={changed} what={title} onReset={() => resetRows({ category: id })} />
        {switchField && <HeadSwitch field={switchField} title={title} />}
      </div>
      <GroupPathContext.Provider value={id}>
        <div className="pane-columns pb-2 pt-1">
          <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
        </div>
      </GroupPathContext.Provider>
    </section>,
    hostOf(id)
  )
}

export default SettingsSection
