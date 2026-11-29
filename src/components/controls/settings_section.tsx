import { useContext, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { ChevronDown, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryPanelId, categoryTabId, settingsCategory } from '../../lib/settings_categories'
import { useSettingsNav } from '../../store/settings_nav_store'
import { useParticleStore } from '../../store/particle_store'
import ToggleButton from './toggle_button'
import { SearchLabel } from './search_label'
import { CATEGORY_PICKER_ID, pickerTriggerId } from './settings_picker_ids'
import { SettingsScopeContext, useRowSearch, type SettingsScope } from './settings_scope'

const STORAGE_KEY = 'settings-open-sections-v1'

function readOpenSections (): Record<string, boolean> {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as unknown
    return stored && typeof stored === 'object' ? stored as Record<string, boolean> : {}
  } catch {
    return {}
  }
}

// The panel unmounts when it closes, so which Fine Tuning groups are open lives outside it
const openSections = typeof window === 'undefined' ? {} : readOpenSections()

function rememberSection (id: string, open: boolean) {
  openSections[id] = open
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(openSections))
  } catch {
    // Storage blocked: the groups stay as they are until the page reloads
  }
}

// A scope one level further in: a group's name added to its category's, for the search
function useInnerScope (name: string, owned = false): SettingsScope {
  const outer = useContext(SettingsScopeContext)
  return useMemo(() => ({ text: `${outer?.text ?? ''} ${name}`, owned: owned || (outer?.owned ?? false) }), [outer, name, owned])
}

const useSearching = () => useSettingsNav(state => state.query.trim() !== '')

interface SettingsSwitchProps {
  on: boolean
  onToggle: () => void
  // What the switch controls, for screen readers; the visible ON/OFF is its state
  label: string
  describedBy?: string
}

// Small ON/OFF switch sized for a settings row or a category's bar
export function SettingsSwitch ({ on, onToggle, label, describedBy }: SettingsSwitchProps) {
  return (
    <ToggleButton
      role="switch"
      aria-checked={on}
      aria-pressed={undefined}
      active={on}
      onClick={onToggle}
      aria-label={label}
      aria-describedby={describedBy}
      // As tall as the row it sits in, so it fills the row's end instead of floating against its edge
      className="h-7 w-12 px-0 font-mono text-xs max-md:h-11"
    >
      {on ? 'ON' : 'OFF'}
    </ToggleButton>
  )
}

interface SettingsRowProps {
  label: string
  // What the row does: in its context menu (hint_menu.tsx), and read with its control
  help?: string
  // Gets the id of the help text, for the control's aria-describedby
  children: (describedBy: string | undefined) => ReactNode
  className?: string
}

// One line: a label on the left, its control or value on the right, on the same quiet field as a slider,
// so a category reads as one even column of rows
export function SettingsRow ({ label, help, children, className }: SettingsRowProps) {
  const helpId = useId()
  const search = useRowSearch(label, help)
  return (
    <div className={className} data-hint={help} data-hint-label={help ? label : undefined} {...search}>
      <div className="flex h-7 items-center justify-between gap-2 bg-text-light/[0.06] pl-3 max-md:h-11">
        <span className="min-w-0 truncate font-mono text-xs text-text-light/90"><SearchLabel text={label} /></span>
        <div className="flex shrink-0 items-center gap-2">{children(help ? helpId : undefined)}</div>
      </div>
      {help && <p id={helpId} className="sr-only">{help}</p>}
    </div>
  )
}

interface SettingsSearchableProps {
  // What the search finds the block by
  label: string
  hint?: string
  children: ReactNode
}

// A block the search shows or passes over as a whole, such as the preset list or the particle colours,
// whose own rows mean nothing apart from it
export function SettingsSearchable ({ label, hint, children }: SettingsSearchableProps) {
  const search = useRowSearch(label, hint)
  const scope = useInnerScope(label, true)
  return (
    <div {...search}>
      <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
    </div>
  )
}

interface SettingsGroupProps {
  // Every group after a category's first rows is named; a search finds the group's rows by the name too
  label?: string
  // The group's first row already says its name (Planet, Lattice, Flow A): in the category the group shows
  // its rule alone, so no name stands twice, and among the search's results, where its rows stand without
  // the ones round them, its name as well
  quiet?: boolean
  children: ReactNode
}

// A run of rows inside a category that belong together: a heading in the cyan of the category's name with
// a rule to the edge, and twice the gap of the rows above it. A search passes over a group it leaves empty
// (index.css)
export function SettingsGroup ({ label, quiet = false, children }: SettingsGroupProps) {
  const labelId = useId()
  const scope = useInnerScope(label ?? '')
  return (
    <div role="group" aria-labelledby={label ? labelId : undefined} data-settings-group="" data-group-quiet={quiet ? '' : undefined} className="mt-5 flex flex-col gap-1 first:mt-0">
      {label && (
        <div data-group-heading="" className="flex min-h-5 items-center gap-2 pb-0.5 pl-3">
          <h4 id={labelId} data-group-name="" className="shrink-0 font-mono text-[0.6875rem] font-medium uppercase leading-5 tracking-[1px] text-neon-cyan/90">{label}</h4>
          {/* A border, not a fill, so forced colours keep it */}
          <span aria-hidden="true" className="h-0 flex-1 border-t border-neon-cyan/25" />
        </div>
      )}
      <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
    </div>
  )
}

// A category's surface and the bars over it, opaque so the rows scroll out of sight beneath them
const PANE_SURFACE = 'bg-bg-dark'
const BAR_SURFACE = 'bg-bg-pane-bar'

// A Fine Tuning group closed while its bar was stuck takes the rows above the bar with it, which would leave
// the closed bar far above the view; the panel is scrolled so the bar stays where it was stuck, under the click
function keepInView (group: HTMLElement | null, bar: HTMLElement | null) {
  if (!group || !bar) return
  const stuckAt = bar.getBoundingClientRect().top
  if (stuckAt - group.getBoundingClientRect().top < 1) return
  let scroller = group.parentElement
  while (scroller && getComputedStyle(scroller).overflowY !== 'auto') scroller = scroller.parentElement
  if (!scroller) return
  const pane = scroller
  // After the click's render, which hides the rows
  requestAnimationFrame(() => { pane.scrollTop += group.getBoundingClientRect().top - stuckAt })
}

interface SettingsFineProps {
  // The category it belongs to, which names it among the remembered groups
  id: string
  children: ReactNode
}

// The settings of a category that are rarely moved, one click further in: the numbers that shape an effect
// rather than set it. Closed, the category reads as it does without them; open, its bar stays under the
// category's while its rows scroll, so a long run of them still says where it belongs. A search looks through
// it whether it is open or not, and shows what it finds there under its name. Like a category, it is built
// with the page and only hidden while closed
export function SettingsFine ({ id, children }: SettingsFineProps) {
  const key = `${id}-fine`
  const [open, setOpen] = useState(openSections[key] ?? false)
  const searching = useSearching()
  const scope = useInnerScope('Fine Tuning')
  const groupRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const baseId = useId()
  const headerId = `${baseId}-header`
  const panelId = `${baseId}-panel`
  const shown = open || searching

  const toggle = () => {
    if (open) keepInView(groupRef.current, barRef.current)
    rememberSection(key, !open)
    setOpen(!open)
  }

  return (
    <div ref={groupRef} data-settings-group="" className="mt-5">
      {searching
        // Among the results on a narrow screen the room goes to the rows; the label is still read
        ? <p id={headerId} className="pl-3 font-mono text-[0.6875rem] leading-5 tracking-[0.5px] text-text-light/70 max-md:sr-only">FINE TUNING</p>
        : (
          // Stuck under the category's bar while open, 40 px tall and 44 px for a finger on a narrow screen
          <div ref={barRef} className={cn('-mx-3 px-3', open && ['sticky top-10 z-[4] border-b border-neon-cyan/15 max-md:top-11', PANE_SURFACE])}>
            <button
              id={headerId}
              type="button"
              aria-expanded={open}
              aria-controls={panelId}
              onClick={toggle}
              className="group/fine flex h-8 w-full items-center gap-1 max-md:h-11 text-left font-mono text-[0.6875rem] tracking-[0.5px] text-text-light/70 transition-colors duration-150
                hover:text-text-light focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan"
            >
              {/* In the rows' 12 px gutter, so the words start on the rows' edge */}
              <ChevronRight aria-hidden="true" className={cn('-ml-1 h-3 w-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-90')} />
              <span className="shrink-0">FINE TUNING</span>
              {/* A dashed rule to the edge: a divider that opens, not one more row */}
              <span aria-hidden="true" className="ml-2 h-0 flex-1 border-t border-dashed border-neon-cyan/25 transition-colors duration-150 group-hover/fine:border-neon-cyan/50" />
            </button>
          </div>
        )}
      <div
        id={panelId}
        role="group"
        hidden={!shown}
        aria-labelledby={headerId}
        className={cn(shown ? 'flex' : 'hidden', 'flex-col gap-1 pt-1')}
      >
        <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
      </div>
    </div>
  )
}

interface SettingsSectionProps {
  // A category of SETTINGS_CATEGORIES (settings_categories.ts), which holds its name, icon, hint and whether
  // its effect draws now
  id: string
  // A control or readout kept in the category's bar, such as its ON/OFF switch
  action?: ReactNode
  children: ReactNode
}

// One category of settings, shown while its tab in the rail is chosen, and with every other category that
// holds a row the search finds. Its bar, with its name and its switch, stays at the top of the pane while its
// rows scroll; on a narrow screen its name opens the list of categories (settings_rail.tsx), which stands in
// for the rail there. A category whose effect is off says so and how to bring it back, and its settings stay
// editable. It is built with the page and only hidden while not on show, so choosing it builds nothing
// while the scene runs
function SettingsSection ({ id, action, children }: SettingsSectionProps) {
  const { title, help, icon: Icon, on, off } = settingsCategory(id)
  const chosen = useSettingsNav(state => state.category === id)
  const picking = useSettingsNav(state => state.picking)
  const searching = useSearching()
  const drawing = useParticleStore(state => (on ? on(state) : true))
  const scope = useInnerScope(title)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const helpId = `${baseId}-help`
  const offId = `${baseId}-off`
  const offNote = !drawing && off ? off : null

  return (
    <section
      id={categoryPanelId(id)}
      // A tab's panel while one category is on show; among the search's results, a region named by its title
      role={searching ? 'region' : 'tabpanel'}
      aria-labelledby={searching ? titleId : categoryTabId(id)}
      aria-describedby={offNote ? offId : undefined}
      hidden={!chosen && !searching}
      data-settings-category={id}
      className={cn('[outline:none]', PANE_SURFACE)}
    >
      {/* On a narrow screen 44 px for the finger that opens the list of categories; among the search's
          results, where it only names what is under it, 32 px, so more rows show */}
      <div className={cn('sticky top-0 z-[5] flex h-10 items-center gap-2 border-b border-neon-cyan/25 px-3', searching ? 'max-md:h-8' : 'max-md:h-11', BAR_SURFACE)}>
        <h3
          id={titleId}
          className="glow-category min-w-0 flex-1 truncate font-orbitron text-xs tracking-[0.5px] text-neon-cyan"
          data-hint={help}
          data-hint-label={help ? title : undefined}
          aria-describedby={help ? helpId : undefined}
        >
          <span className={searching ? undefined : 'max-md:hidden'}>{title}</span>
          {!searching && (
            <button
              type="button"
              id={pickerTriggerId(id)}
              aria-expanded={picking}
              aria-controls={CATEGORY_PICKER_ID}
              onClick={() => useSettingsNav.getState().setPicking(!picking)}
              className="-ml-1 flex h-11 max-w-full items-center gap-2 px-1 text-left focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan md:hidden"
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span className="truncate">{title}</span>
              <ChevronDown aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}
        </h3>
        {/* Among the search's results, where the note under the bar gives way to the rows, a category with no
            switch of its own still says that it draws nothing now: a word, not a control */}
        {searching && !action && offNote && <span className="shrink-0 font-mono text-[0.6875rem] leading-5 tracking-[0.5px] text-text-light/70">OFF</span>}
        {action}
      </div>
      {help && <p id={helpId} className="sr-only">{help}</p>}
      <div className="flex flex-col gap-1 px-3 pb-4 pt-3">
        {offNote && <p id={offId} data-settings-note="" className="pl-3 font-mono text-[0.6875rem] leading-5 text-text-light/80">{offNote}</p>}
        <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
      </div>
    </section>
  )
}

export default SettingsSection
