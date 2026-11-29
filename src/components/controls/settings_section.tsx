import { useId, useRef, useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import ToggleButton from './toggle_button'

const STORAGE_KEY = 'settings-open-sections-v1'

function readOpenSections (): Record<string, boolean> {
  try {
    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as unknown
    return stored && typeof stored === 'object' ? stored as Record<string, boolean> : {}
  } catch {
    return {}
  }
}

// The panel unmounts when it closes, so which sections are open lives outside it
const openSections = typeof window === 'undefined' ? {} : readOpenSections()

function rememberSection (id: string, open: boolean) {
  openSections[id] = open
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(openSections))
  } catch {
    // Storage blocked: the sections stay as they are until the page reloads
  }
}

interface SettingsSwitchProps {
  on: boolean
  onToggle: () => void
  // What the switch controls, for screen readers; the visible ON/OFF is its state
  label: string
  describedBy?: string
}

// Small ON/OFF switch sized for a settings row or a section header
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
      className="h-7 w-12 px-0 font-mono text-xs"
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
  // Extra room above a row that starts a sub-group, such as the black hole's placement
  className?: string
}

// One line: a label on the left, its control or value on the right, on the same quiet field as a slider,
// so a section reads as one even column of rows
export function SettingsRow ({ label, help, children, className }: SettingsRowProps) {
  const helpId = useId()
  return (
    <div className={className} data-hint={help} data-hint-label={help ? label : undefined}>
      <div className="flex h-7 items-center justify-between gap-2 bg-text-light/[0.06] pl-3">
        <span className="min-w-0 truncate font-mono text-xs text-text-light/90">{label}</span>
        <div className="flex shrink-0 items-center gap-2">{children(help ? helpId : undefined)}</div>
      </div>
      {help && <p id={helpId} className="sr-only">{help}</p>}
    </div>
  )
}

interface SettingsGroupProps {
  // Named only when its rows do not name it: a group led by its own switch or amount ("Planet", "Lattice")
  // goes without, so no name is shown twice
  label?: string
  children: ReactNode
}

// A run of rows inside a section that belong together, set off from the rows before it by a gap and, where
// its rows do not say it, a name
export function SettingsGroup ({ label, children }: SettingsGroupProps) {
  const labelId = useId()
  return (
    <div role="group" aria-labelledby={label ? labelId : undefined} className="mt-3 flex flex-col gap-1 first:mt-0">
      {label && <p id={labelId} className="pl-3 font-mono text-[11px] leading-5 text-neon-cyan/70">{label}</p>}
      {children}
    </div>
  )
}

// How far down the panel the sticky bars stop: the panel's own header ends 49 px below its top, and a
// sticky element counts from the panel's 12 px padding; then each open section's bar, 40 px tall
const SECTION_BAR_TOP = 'top-[37px]'
const FINE_BAR_TOP = 'top-[77px]'

// An open section's surface and its bar's, opaque so the rows scroll out of sight beneath the bar: the
// panel's near-black lit with 5% and 10% of the cyan
const SECTION_SURFACE = 'bg-[rgb(10,22,27)]'
const SECTION_BAR_SURFACE = 'bg-[rgb(9,35,39)]'

// A group closed while its bar was stuck takes the rows above the bar with it, which would leave the closed
// bar far above the view; the panel is scrolled so the bar stays where it was stuck, under the click
function keepInView (group: HTMLElement | null, bar: HTMLElement | null) {
  if (!group || !bar) return
  const stuckAt = bar.getBoundingClientRect().top
  if (stuckAt - group.getBoundingClientRect().top < 1) return
  let scroller = group.parentElement
  while (scroller && getComputedStyle(scroller).overflowY !== 'auto') scroller = scroller.parentElement
  if (!scroller) return
  const panel = scroller
  // After the click's render, which hides the rows
  requestAnimationFrame(() => { panel.scrollTop += group.getBoundingClientRect().top - stuckAt })
}

interface SettingsFineProps {
  // The section it closes, which names it among the remembered sections
  id: string
  children: ReactNode
}

// The settings of a section that are rarely moved, one click further in: the numbers that shape an effect
// rather than set it. Closed, the section reads as it does without them; open, its bar stays under the
// section's while its rows scroll, so a long run of them still says where it belongs. Like a section, it is
// built with the page and only hidden while closed
export function SettingsFine ({ id, children }: SettingsFineProps) {
  const key = `${id}-fine`
  const [open, setOpen] = useState(openSections[key] ?? false)
  const groupRef = useRef<HTMLDivElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const baseId = useId()
  const headerId = `${baseId}-header`
  const panelId = `${baseId}-panel`

  const toggle = () => {
    if (open) keepInView(groupRef.current, barRef.current)
    rememberSection(key, !open)
    setOpen(!open)
  }

  return (
    <div ref={groupRef} className="mt-3">
      <div ref={barRef} className={cn('-mx-3 px-3', open && ['sticky z-[4] border-b border-neon-cyan/15', FINE_BAR_TOP, SECTION_SURFACE])}>
        <button
          id={headerId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={toggle}
          className="group/fine flex h-8 w-full items-center gap-1 text-left font-mono text-[11px] tracking-[0.5px] text-text-light/70 transition-colors duration-150
            hover:text-text-light focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan"
        >
          {/* In the same gutter as the section's chevron, so the words start on the rows' edge */}
          <ChevronRight aria-hidden="true" className={cn('-ml-1 h-3 w-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-90')} />
          <span className="shrink-0">FINE TUNING</span>
          {/* A dashed rule to the edge: a divider that opens, not one more row */}
          <span aria-hidden="true" className="ml-2 h-0 flex-1 border-t border-dashed border-neon-cyan/25 transition-colors duration-150 group-hover/fine:border-neon-cyan/50" />
        </button>
      </div>
      <div
        id={panelId}
        role="group"
        hidden={!open}
        aria-labelledby={headerId}
        className={cn(open ? 'flex' : 'hidden', 'flex-col gap-1 pt-1')}
      >
        {children}
      </div>
    </div>
  )
}

interface SettingsSectionProps {
  id: string
  title: string
  // What the whole section is for: in its header's context menu, and read with the header
  help?: string
  // A control or readout kept in the header, reachable while the section is closed
  action?: ReactNode
  // A readout shown in the header only while the section is closed, such as the active preset's name
  collapsedAction?: ReactNode
  defaultOpen?: boolean
  // The section's feature is switched off; its settings stay editable
  dimmed?: boolean
  children: ReactNode
}

// A collapsible group of settings; the panel stays short and every group is one click away. Closed, it is a
// line of the list; open, it lifts out of the list onto a lit surface from edge to edge, and its bar stays
// at the top of the panel while its rows scroll beneath, so a long section never loses its name
function SettingsSection ({ id, title, help, action, collapsedAction, defaultOpen = false, dimmed = false, children }: SettingsSectionProps) {
  const [open, setOpen] = useState(openSections[id] ?? defaultOpen)
  const sectionRef = useRef<HTMLElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const baseId = useId()
  const headerId = `${baseId}-header`
  const panelId = `${baseId}-panel`
  const helpId = `${baseId}-help`
  const offId = `${baseId}-off`

  const toggle = () => {
    if (open) keepInView(sectionRef.current, barRef.current)
    rememberSection(id, !open)
    setOpen(!open)
  }

  return (
    // Edge to edge over the panel's padding, so an open section's surface and bar span the whole panel
    <section ref={sectionRef} className={cn('-mx-3 border-b px-3', open ? ['border-neon-cyan/30', SECTION_SURFACE] : 'border-neon-cyan/15')}>
      <div
        ref={barRef}
        className={cn(
          '-mx-3 flex h-10 items-center gap-2 px-3',
          open ? ['sticky z-[5] border-b border-neon-cyan/25', SECTION_BAR_TOP, SECTION_BAR_SURFACE] : 'transition-colors duration-150 hover:bg-neon-cyan/[0.05]'
        )}
      >
        <h3 className="min-w-0 flex-1">
          <button
            id={headerId}
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            aria-describedby={help ? helpId : undefined}
            data-hint={help}
            data-hint-label={help ? title : undefined}
            onClick={toggle}
            // Open, the title takes the panel title's glow, smaller: the section the rows below belong to
            style={open ? { textShadow: '0 0 8px rgba(0, 255, 255, 0.55)' } : undefined}
            className="flex h-10 w-full items-center gap-1 text-left font-orbitron text-xs tracking-[0.5px] text-neon-cyan transition-colors duration-150
              hover:text-text-light focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan"
          >
            {/* The chevron sits in the 12px gutter, so the title starts on the same edge as its rows' labels */}
            <ChevronRight aria-hidden="true" className={cn('-ml-1 h-3 w-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none', open && 'rotate-90')} />
            <span className="truncate">{title}</span>
          </button>
        </h3>
        {collapsedAction && !open && collapsedAction}
        {action}
      </div>
      {help && <p id={helpId} className="sr-only">{help}</p>}
      {/* Built with the page and only hidden while closed, so opening a section builds nothing while the scene runs */}
      <div
        id={panelId}
        role="group"
        hidden={!open}
        aria-labelledby={headerId}
        aria-describedby={dimmed ? offId : undefined}
        // The display comes from the open state: a bare `flex` would override the hidden attribute
        className={cn(open ? 'flex' : 'hidden', 'flex-col gap-1 pb-4 pt-3')}
      >
        {/* A switched-off feature says so in words; its settings stay editable for when it comes back */}
        {dimmed && <p id={offId} className="pl-3 font-mono text-[11px] leading-5 text-text-light/80">OFF · changes apply once it's back on</p>}
        {/* A flex gap, not space-y, so a row that starts a sub-group can add its own top margin */}
        {children}
      </div>
    </section>
  )
}

export default SettingsSection
