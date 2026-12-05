import { Fragment, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useParticleStore } from '../../store/particle_store'
import { useSettingsNav } from '../../store/settings_nav_store'
import {
  SETTINGS_CATEGORIES, SETTINGS_CATEGORY_RUNS, categoryPanelId, categoryTabId, type SettingsCategory
} from '../../lib/settings_categories'
import { CATEGORY_PICKER_ID, pickerTriggerId } from './settings_picker_ids'

// Below this width the panel is a sheet along the bottom of the screen (control_panel.tsx), with no room
// for a rail: a category's name opens the list of them instead. Tailwind's md, where the panel with its
// rail open and the scene toolbar no longer fit side by side, and where the intro debugger moves over (index.css)
const NARROW = '(max-width: 767px)'

function useNarrow () {
  const [narrow, setNarrow] = useState(() => window.matchMedia(NARROW).matches)
  useEffect(() => {
    const query = window.matchMedia(NARROW)
    const update = () => setNarrow(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return narrow
}

// Whether a category's effect draws now: true, false, or null for a category that is always there. Each
// tab follows its own category, so a slider moved elsewhere re-renders no tab, and one that turns an effect
// on or off re-renders that tab alone
const useDrawing = (category: SettingsCategory) => useParticleStore(state => (category.on ? category.on(state) : null))

// The name a screen reader says for a category, with its state where it has one
const spokenName = (category: SettingsCategory, drawing: boolean | null) => drawing === false ? `${category.title}, off` : category.title

interface TabProps {
  category: SettingsCategory
  // Shows the category's name beside the tab, for a pointer resting on it or the keyboard's focus
  onPoint: (tab: HTMLElement | null, label: string) => void
}

// One category's tab: its icon and, while the rail is open, its name; filled solid while chosen, as a panel's
// button is while its panel is open, with a dot while its effect draws, dim while it is off
function RailTab ({ category, onPoint }: TabProps) {
  const { id, title, icon: Icon, help } = category
  const current = useSettingsNav(state => state.category === id)
  const searching = useSettingsNav(state => state.query.trim() !== '')
  const found = useSettingsNav(state => state.foundIn.includes(id))
  const show = useSettingsNav(state => state.show)
  const drawing = useDrawing(category)
  const open = useSettingsNav(state => state.railOpen)
  const chosen = current && !searching
  const dim = searching ? !found : drawing === false
  const label = spokenName(category, drawing)

  return (
    <button
      type="button"
      role="tab"
      id={categoryTabId(id)}
      aria-controls={categoryPanelId(id)}
      aria-selected={chosen}
      aria-label={label}
      data-hint={help}
      data-hint-label={help ? title : undefined}
      data-category={id}
      // One stop for the whole rail: the chosen category's tab, and the arrows move between them
      tabIndex={current ? 0 : -1}
      onClick={() => show(id)}
      onPointerEnter={(event) => { if (event.pointerType === 'mouse') onPoint(event.currentTarget, label) }}
      onPointerLeave={() => onPoint(null, '')}
      onFocus={(event) => { if (event.currentTarget.matches(':focus-visible')) onPoint(event.currentTarget, label) }}
      onBlur={() => onPoint(null, '')}
      className={cn(
        // 32 px tall, so the whole rail stands in a 900 px window without scrolling
        'relative flex h-8 shrink-0 items-center transition-colors duration-150 focus-visible:outline',
        open ? 'w-full gap-2.5 px-2.5 text-left font-mono text-xs' : 'w-9 justify-center',
        chosen
          // On the cyan fill the focus ring is the panel's dark, drawn inside the edge
          ? 'bg-neon-cyan text-bg-dark focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-bg-dark forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]'
          : cn(
            'focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan hover:bg-neon-cyan/10 hover:text-neon-cyan',
            // A tab steps back to a colour that still reads at 4.5:1 while its effect is off, and while
            // searching when nothing was found there; while searching, being off does not dim it, so a
            // category the search found reads as found. It still opens on a click
            dim ? 'text-text-light/60' : 'text-text-light/90'
          )
      )}
    >
      <Icon aria-hidden="true" className={cn('h-4 w-4 shrink-0', !chosen && (dim ? 'text-neon-cyan/55' : 'text-neon-cyan'))} strokeWidth={1.75} />
      {open && <span className="min-w-0 truncate">{title}</span>}
      {drawing && (
        <span
          aria-hidden="true"
          className={cn(
            'h-1.5 w-1.5 shrink-0',
            open ? 'ml-auto' : 'absolute right-1 top-1',
            chosen ? 'bg-bg-dark forced-colors:bg-[HighlightText]' : 'bg-neon-cyan forced-colors:bg-[CanvasText]'
          )}
        />
      )}
    </button>
  )
}

// The categories of the Settings panel, one tab each, in runs set apart by a rule, each named beside its icon.
// Only one category shows at a time, so the panel never grows into a list to get lost in, and the tab of the
// one on show says where you are. A click on the rail's right edge folds it to its icons, for a narrower
// panel, and opens it again; folded, a tab's name shows beside it under the pointer or the keyboard's focus.
// The arrows move between tabs and show each at once, Home and End go to the ends. On a screen too short for
// every tab the rail scrolls, and fades at an end that has more beyond it
function SettingsRail () {
  const narrow = useNarrow()
  const open = useSettingsNav(state => state.railOpen)
  const category = useSettingsNav(state => state.category)
  const searching = useSettingsNav(state => state.query.trim() !== '')
  const listRef = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<{ label: string, top: number } | null>(null)
  const [more, setMore] = useState({ before: false, after: false })
  // The tab whose name shows beside the rail, so the name follows it when the rail scrolls
  const pointed = useRef<{ tab: HTMLElement, label: string } | null>(null)

  const measure = () => {
    const list = listRef.current
    if (!list) return
    const before = list.scrollTop > 1
    const after = list.scrollTop + list.clientHeight < list.scrollHeight - 1
    setMore(state => state.before === before && state.after === after ? state : { before, after })
  }

  // The chosen tab scrolls into the rail's view, as it may lie beyond its end on a short screen
  const revealChosen = () => {
    const list = listRef.current
    list?.querySelector<HTMLElement>(`[data-category="${useSettingsNav.getState().category}"]`)?.scrollIntoView({ block: 'nearest' })
  }

  // A screen made shorter may leave the chosen tab beyond the rail's end
  useLayoutEffect(() => {
    const list = listRef.current
    if (!list) return
    measure()
    const observer = new ResizeObserver(() => {
      revealChosen()
      measure()
    })
    observer.observe(list)
    return () => observer.disconnect()
  }, [])

  useEffect(revealChosen, [category, searching])

  // The name beside the pointed tab, where the tab is now; gone once the tab leaves the rail's view
  const placeTip = () => {
    const list = listRef.current
    const current = pointed.current
    if (!list || !current || narrow || useSettingsNav.getState().railOpen) {
      setTip(null)
      return
    }
    const top = current.tab.offsetTop - list.scrollTop + current.tab.offsetHeight / 2
    setTip(top < 0 || top > list.clientHeight ? null : { label: current.label, top })
  }

  const point = (tab: HTMLElement | null, label: string) => {
    pointed.current = tab ? { tab, label } : null
    placeTip()
  }

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    const keys: Record<string, number> = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1, Home: -Infinity, End: Infinity }
    const step = keys[event.key]
    if (step === undefined) return
    event.preventDefault()
    const index = SETTINGS_CATEGORIES.findIndex(entry => entry.id === category)
    const next = step === Infinity
      ? SETTINGS_CATEGORIES.length - 1
      : step === -Infinity ? 0 : (index + step + SETTINGS_CATEGORIES.length) % SETTINGS_CATEGORIES.length
    const id = SETTINGS_CATEGORIES[next].id
    useSettingsNav.getState().show(id)
    listRef.current?.querySelector<HTMLElement>(`[data-category="${id}"]`)?.focus()
  }

  // Opening the rail shows every name, so the one beside a tab goes
  useEffect(() => { if (open) setTip(null) }, [open])

  return (
    <div className="relative shrink-0 border-r border-neon-cyan/20 bg-bg-dark max-md:hidden">
      <div
        ref={listRef}
        id={RAIL_ID}
        role="tablist"
        aria-label="Settings categories"
        aria-orientation="vertical"
        onKeyDown={handleKeyDown}
        onScroll={() => {
          placeTip()
          measure()
        }}
        className={cn(
          // The end padding keeps every tab clear of the edge that folds the rail (RailEdge); folded, the start
          // padding matches it, so the icons stand in the rail's middle
          'settings-rail flex h-full flex-col gap-0.5 overflow-y-auto py-1 pr-3',
          open ? 'pl-1' : 'pl-3',
          more.before && more.after ? 'settings-rail-more-both' : more.before ? 'settings-rail-more-before' : more.after ? 'settings-rail-more-after' : ''
        )}
      >
        {SETTINGS_CATEGORY_RUNS.map((run, index) => (
          <Fragment key={run[0].id}>
            {index > 0 && <span aria-hidden="true" className={cn('my-1 h-0 shrink-0 border-t border-neon-cyan/25', open ? 'mx-2.5' : 'mx-auto w-5')} />}
            {run.map(entry => <RailTab key={entry.id} category={entry} onPoint={point} />)}
          </Fragment>
        ))}
      </div>
      <RailEdge />
      {/* The pointed tab's name beside the folded rail, over the pane: the icons stay small and their names
          stay one glance away. The tabs carry the same name for screen readers */}
      {tip && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-full z-20 ml-1 -translate-y-1/2 whitespace-nowrap border border-neon-cyan/40 bg-bg-dark px-2 py-1 font-mono text-xs text-text-light shadow-flyout"
          style={{ top: tip.top }}
        >
          {tip.label}
        </span>
      )}
    </div>
  )
}

const RAIL_ID = 'settings-rail'

// The rail's right edge, a button along its whole height: a click folds the rail to its icons or opens it
// again. A small tab with an arrow sits on the edge at its middle, in the pane's gutter, and says which way
// the rail goes; under the pointer or the keyboard's focus the edge lights up its whole length and the tab
// fills. It is a toggle, pressed while the rail shows the names
function RailEdge () {
  const open = useSettingsNav(state => state.railOpen)
  const toggle = useSettingsNav(state => state.toggleRail)
  const Arrow = open ? ChevronLeft : ChevronRight

  return (
    <button
      type="button"
      aria-label="Category names"
      aria-pressed={open}
      aria-controls={RAIL_ID}
      onClick={toggle}
      // 24 px wide, half over the rail's edge and half in the pane's gutter, where no row reaches
      className="group/edge absolute inset-y-0 -right-3 z-10 w-6 cursor-pointer [outline:none]"
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-0 -translate-x-1/2 border-l-2 border-neon-cyan opacity-0 transition-opacity duration-150 group-hover/edge:opacity-100 group-focus-visible/edge:opacity-100" />
      <span
        aria-hidden="true"
        className="absolute left-1/2 top-1/2 flex h-6 w-3 -translate-x-1/2 -translate-y-1/2 items-center justify-center border border-neon-cyan/70 bg-bg-dark text-neon-cyan transition-colors duration-150
          group-hover/edge:bg-neon-cyan group-hover/edge:text-bg-dark group-focus-visible/edge:bg-neon-cyan group-focus-visible/edge:text-bg-dark
          forced-colors:group-focus-visible/edge:outline forced-colors:group-focus-visible/edge:outline-2"
      >
        <Arrow className="h-3 w-3" strokeWidth={2.5} />
      </span>
    </button>
  )
}

function PickerItem ({ category, onPick }: { category: SettingsCategory, onPick: (id: string) => void }) {
  const { id, icon: Icon } = category
  const current = useSettingsNav(state => state.category === id)
  const drawing = useDrawing(category)

  return (
    <li>
      <button
        type="button"
        data-category={id}
        aria-current={current ? 'true' : undefined}
        aria-label={spokenName(category, drawing)}
        onClick={() => onPick(id)}
        className={cn(
          'relative flex h-11 w-full items-center gap-2 px-3 text-left font-mono text-xs transition-colors duration-150',
          'focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1',
          current
            ? 'bg-neon-cyan text-bg-dark focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-bg-dark forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]'
            : cn('bg-text-light/[0.06] focus-visible:outline-neon-cyan hover:bg-neon-cyan/10', drawing === false ? 'text-text-light/60' : 'text-text-light/90')
        )}
      >
        <Icon aria-hidden="true" className={cn('h-4 w-4 shrink-0', !current && (drawing === false ? 'text-neon-cyan/55' : 'text-neon-cyan'))} strokeWidth={1.75} />
        <span className="min-w-0 truncate">{category.title}</span>
        {drawing && <span aria-hidden="true" className={cn('absolute right-2 top-2 h-1.5 w-1.5', current ? 'bg-bg-dark forced-colors:bg-[HighlightText]' : 'bg-neon-cyan forced-colors:bg-[CanvasText]')} />}
      </button>
    </li>
  )
}

// The list of categories on a narrow screen, where the rail would take a sheet's width: opened from the
// category's name, it covers the pane with every category named beside its icon, in the rail's runs.
// Escape or the close button puts the focus back on the name that opened it
export function CategoryPicker () {
  const picking = useSettingsNav(state => state.picking)
  const ref = useRef<HTMLDivElement>(null)

  const close = () => {
    const { category, setPicking } = useSettingsNav.getState()
    setPicking(false)
    requestAnimationFrame(() => document.getElementById(pickerTriggerId(category))?.focus())
  }
  const pick = (id: string) => {
    useSettingsNav.getState().show(id)
    requestAnimationFrame(() => document.getElementById(pickerTriggerId(id))?.focus())
  }

  useEffect(() => {
    if (!picking) return
    const { category } = useSettingsNav.getState()
    ref.current?.querySelector<HTMLElement>(`[data-category="${category}"]`)?.focus()
  }, [picking])

  if (!picking) return null
  return (
    <div
      ref={ref}
      id={CATEGORY_PICKER_ID}
      role="dialog"
      aria-label="Settings categories"
      // Escape here closes the list and not the panel (control_panel.tsx)
      data-escape-cancels=""
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        event.preventDefault()
        close()
      }}
      className="absolute inset-0 z-30 flex flex-col overflow-y-auto overscroll-contain bg-bg-dark md:hidden"
    >
      <div className="sticky top-0 z-[1] flex h-11 shrink-0 items-center justify-between border-b border-neon-cyan/25 bg-bg-pane-bar pl-3">
        <p className="font-orbitron text-xs tracking-[0.5px] text-neon-cyan">Categories</p>
        <button
          type="button"
          aria-label="Close categories"
          onClick={close}
          className="flex h-11 w-11 items-center justify-center text-text-light/80 hover:text-neon-cyan focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-neon-cyan"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>
      <div className="flex flex-col gap-3 p-3">
        {SETTINGS_CATEGORY_RUNS.map(run => (
          <ul key={run[0].id} className="grid grid-cols-2 gap-1">
            {run.map(entry => <PickerItem key={entry.id} category={entry} onPick={pick} />)}
          </ul>
        ))}
      </div>
    </div>
  )
}

export default SettingsRail
