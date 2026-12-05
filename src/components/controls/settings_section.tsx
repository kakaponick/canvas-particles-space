import { createContext, useContext, useId, useMemo, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { categoryPanelId, categoryTabId, settingsCategory } from '../../lib/settings_categories'
import { useSettingsNav } from '../../store/settings_nav_store'
import { useParticleStore } from '../../store/particle_store'
import ToggleButton from './toggle_button'
import { SearchLabel } from './search_label'
import { CATEGORY_PICKER_ID, pickerTriggerId } from './settings_picker_ids'
import { SettingsScopeContext, useRowSearch, type SettingsScope } from './settings_scope'

// A scope one level further in: a group's name added to its category's, for the search
function useInnerScope (name: string, owned = false): SettingsScope {
  const outer = useContext(SettingsScopeContext)
  return useMemo(() => ({ text: `${outer?.text ?? ''} ${name}`, owned: owned || (outer?.owned ?? false) }), [outer, name, owned])
}

const useSearching = () => useSettingsNav(state => state.query.trim() !== '')

// A group's heading is one level under the heading it stands beneath: h4 under a category's h3, h5 under
// Fine Tuning's h4
const GroupHeadingContext = createContext<'h4' | 'h5'>('h4')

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
        <span className="min-w-0 truncate font-mono text-xs text-text-light/90"><SearchLabel text={label} hint={help} /></span>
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

// A run of rows inside a category that belong together, drawn as a frame round them with its name set into
// the frame's top edge, so a category reads at a glance as so many groups. The frame, its border included,
// reaches into the pane's gutter, so the rows keep their width and the panel its own; a group inside a framed
// group is not framed again, only set apart by its name or a gap (index.css). A group whose first row says its name is
// framed without the name, which shows among the search's results; a search passes over a group it leaves
// empty (index.css)
export function SettingsGroup ({ label, quiet = false, children }: SettingsGroupProps) {
  const labelId = useId()
  const scope = useInnerScope(label ?? '')
  const Heading = useContext(GroupHeadingContext)
  return (
    <div
      role="group"
      aria-labelledby={label ? labelId : undefined}
      data-settings-group=""
      data-group-quiet={quiet ? '' : undefined}
      data-group-named={label && !quiet ? '' : undefined}
      data-group-frame=""
      // A border, not a fill or a shadow, so forced colours keep the frame; the pull outwards is the padding
      // and the border's pixel, so the border lies outside the rows
      className="relative -mx-[calc(0.375rem+1px)] mt-6 flex flex-col gap-1 border border-neon-cyan/25 p-1.5 first:mt-2 data-[group-named]:pt-3 data-[group-quiet]:mt-4"
    >
      {label && (
        <div data-group-heading="" className="absolute -top-2.5 left-3 bg-bg-dark px-1.5">
          <Heading id={labelId} data-group-name="" className="font-mono text-[0.6875rem] font-medium uppercase leading-5 tracking-[1px] text-neon-cyan/90"><SearchLabel text={label} heading /></Heading>
        </div>
      )}
      <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
    </div>
  )
}

// A category's surface and the bars over it, opaque so the rows scroll out of sight beneath them
const PANE_SURFACE = 'bg-bg-dark'
const BAR_SURFACE = 'bg-bg-pane-bar'

interface SettingsFineProps {
  children: ReactNode
}

// The settings of a category that are rarely moved: the numbers that shape an effect rather than set it.
// They stand in the open under their own divider, after the settings that set the effect, so nothing of a
// category is a click away or forgotten behind a closed group. The divider stays stuck under the category's
// bar while its rows scroll, so a group of Fine Tuning that shares a name with one above it (Camera, Neutron
// Star) still says which it is; its groups' headings are a level under it. A search finds its rows by the
// name too
export function SettingsFine ({ children }: SettingsFineProps) {
  const headerId = useId()
  const scope = useInnerScope('Fine Tuning')

  return (
    <div role="group" aria-labelledby={headerId} data-settings-group="" className="mt-6 flex flex-col gap-1">
      {/* Stuck under the category's bar, 40 px tall and 44 px on a narrow screen; opaque, so rows pass under it */}
      <div className="sticky top-10 z-[4] -mx-3 flex min-h-8 items-center gap-2 bg-bg-dark pl-6 pr-3 max-md:top-11">
        <h4 id={headerId} className="shrink-0 font-mono text-[0.6875rem] leading-5 tracking-[1px] text-text-light/70">FINE TUNING</h4>
        <span aria-hidden="true" className="h-0 flex-1 border-t border-dashed border-text-light/30" />
      </div>
      {/* The first group stands close under the divider it belongs to, its name clear of it */}
      <div className="flex flex-col gap-1 [&>[data-settings-group]:first-child]:mt-4">
        <GroupHeadingContext.Provider value="h5">
          <SettingsScopeContext.Provider value={scope}>{children}</SettingsScopeContext.Provider>
        </GroupHeadingContext.Provider>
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
  // What the pane says while the category draws nothing, in the words its state calls for
  const offNote = useParticleStore(state => (on && off && !on(state) ? (typeof off === 'function' ? off(state) : off) : null))
  const scope = useInnerScope(title)
  const baseId = useId()
  const titleId = `${baseId}-title`
  const helpId = `${baseId}-help`
  const offId = `${baseId}-off`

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
          <span className={searching ? undefined : 'max-md:hidden'}><SearchLabel text={title} heading /></span>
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
