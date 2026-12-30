import {
  memo, useEffect, useLayoutEffect, useRef, useState, type DragEvent as ReactDragEvent, type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent, type MouseEvent as ReactMouseEvent, type RefObject
} from 'react'
import { ArrowLeft, Bookmark, ChevronDown, Clapperboard, Ellipsis, ListRestart, Maximize, Menu, Minimize, Redo2, Undo2 } from 'lucide-react'
import { Kbd } from '@/components/ui/kbd'
import { SwitchMark } from '@/components/ui/switch'
import { cn } from '@/lib/utils'
import { useChangesFrom, useCountedFrom, useFilmInHand } from '../../hooks/use_changes'
import { EDGE, useOutsidePress } from '../../hooks/use_menu'
import { NARROW, useNarrow } from '../../hooks/use_narrow'
import { useSheetYields } from '../../hooks/use_timeline_shown'
import { useViewport } from '../../hooks/use_viewport'
import { SETTINGS_CATEGORIES, SETTINGS_CATEGORY_RUNS, type SettingsCategory } from '../../lib/settings_categories'
import { isLetter } from '../../lib/key_ways'
import { rankByWords, type Sought } from '../../lib/word_match'
import { flipCategory, turnedOn } from '../../store/category_turn'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import { sayOverScene } from '../../store/scene_pointer_store'
import { categoryOf, shiftOf, setupIn, type Changes } from '../../store/setting_changes'
import { turnInert, useTurnInert } from '../../store/setting_inert'
import { settingName } from '../../lib/setting_names'
import { compare, movedLast, recordBench, stepName, useHistory, written } from '../../store/setting_history'
import { BENCH_CARD, CHANGED_CARD, COLUMN_REM, FILMS_CARD, SETTING_DRAG_TYPE, cardInSight, toggleControls, useWorkspace, type CardId } from '../../store/workspace_store'
import { useTimelineStore } from '../../store/timeline_store'
import { REDO_KEYS, UNDO_KEYS, keysOrTouch, withKeys } from '../../store/undo_words'
import { FindField, FoundIn, type FindLine } from '../controls/find_list'
import { placeOf, soughtSetting } from '../controls/found_settings'
import { MeasuredFps } from '../controls/frame_rate_control'
import { PopMenu, type MenuItem } from '../controls/pop_menu'
import { usePresetInUse } from '../../hooks/use_preset_in_use'
import { CONTROLS_TITLE, INTRO_TITLE } from './cards'
import { COMMANDS, applyPresetSaid, presetChoices, stepBack, stepOn, toggleFullscreen, type Command } from './commands'
import { bringFilms, openFound, soughtFilms, type FoundFilm } from './found_films'
import { revealSetting, settingIndex, waitsFor, type Found } from './hosts'
import { buildAll, useAllStand } from './turns'

// The bar: the one line the deck is worked from, along the top of the scene, each of its parts one Tab stop. At
// its left what is on show, the scene by its preset's name, which opens the presets, or a film by its own, with the way
// back to the scene; the palette, which finds any setting, category, preset, film or command by what is typed and offers what was moved last; then the families of categories, a menu bar, each family a menu of its categories with what draws and what was
// moved; at its right a toolbar of what is no category: the last step taken back and put again, the list of
// what was changed, the Bench, the films, full screen, the deck's own menu, ruled apart by what they are for.
// What it counts is what its viewer changed from the scene it names. Nothing in it moves: a count has its width
// whatever it shows. What does not fit is folded by what the bar measures, never by a width written down: first
// the tools' names, then the families into one list

// The families the categories come in (SETTINGS_CATEGORY_RUNS), named for the bar, each with what it holds
const FAMILIES = ['View', 'Particles', 'Bodies', 'Events', 'Space', 'Sky', 'Image']
const FAMILY_HOLDS = [
  'Presets, playback and the camera',
  'The field of particles, its shape and its light',
  'The black hole, what can replace it and what circles it',
  'What unfolds in time: a supernova, the ringdown, a title',
  'Curved space drawn: its grids, the light on them and their marks',
  'What lies behind the scene: stars, nebula, the cosmic web, the plasma',
  'The picture as a whole: bloom, grade and the look of film'
]

// The system's own pair, kept as written: left to the browser, its backplate would stand black under the label
const FORCED = 'forced-colors:aria-expanded:bg-[Highlight] forced-colors:aria-expanded:text-[HighlightText] forced-colors:[&[aria-expanded=true]_*]:!text-[HighlightText] forced-colors:aria-expanded:[forced-color-adjust:none] forced-colors:aria-expanded:focus-visible:outline-[color:HighlightText]'
// The button of an open menu
const OPEN = cn('aria-expanded:bg-muted aria-expanded:text-foreground', FORCED)
// The button of a card that stands: a line under it too, as under a tab
const STANDS = cn('aria-expanded:bg-muted aria-expanded:text-foreground aria-expanded:shadow-[inset_0_-2px_0_0_theme(colors.foreground)]', FORCED)
const BAR_BUTTON = 'flex h-full shrink-0 items-center gap-1.5 px-2.5 text-label text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground focus-visible:-outline-offset-2'
// Its width in pixels, a finger's under 48rem and under a finger: in rem, text set large pushed the bar's last
// tools past the screen's edge
const TOOL_BUTTON = cn(BAR_BUTTON, 'w-[40px] justify-center px-0 max-md:w-[44px] [@media(pointer:coarse)]:w-[44px]')
// A tool with its name and its count beside its sign, as long as the bar has the room; else as wide as any tool
const nameTool = (named: boolean, more = '') => cn(named
  ? cn(BAR_BUTTON, 'max-md:w-[44px] max-md:justify-center max-md:px-0 [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:justify-center')
  : TOOL_BUTTON, 'relative', more)
// The tools of one purpose, a rule before them
const TOOLS = 'flex h-full items-stretch border-l border-input'
// A sign with nothing to do: far enough under a live one to be told from it without comparing, which the third ink, a step
// for words that must still read, is not
const QUIET = 'aria-disabled:cursor-default aria-disabled:text-muted-foreground/50 aria-disabled:hover:bg-transparent'

const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

// Shows a card under what opened it, hung from that edge of it, or puts it away if it is on show
function toggleCard (id: CardId, button: HTMLElement, edge: 'left' | 'right' = 'right') {
  const rect = button.getBoundingClientRect()
  useWorkspace.getState().toggle(id, edge === 'left' ? rect.left : rect.right - COLUMN_REM * remPx(), button)
}

function useCardShown (id: CardId) {
  // Drawn again as the window turns narrow, where one card is in sight, and as a film's timeline takes its place there
  useSheetYields()
  return useWorkspace(state => cardInSight(state, id))
}

// One Tab stop for a run of controls, which the arrows then move along, as a menu bar and a toolbar have it:
// the control last in focus keeps the stop, the first one until then. Each of the run carries data-roving
function useRoving (ref: RefObject<HTMLElement | null>) {
  const last = useRef<HTMLElement | null>(null)
  const items = () => [...(ref.current?.querySelectorAll<HTMLElement>('[data-roving]') ?? [])].filter(item => item.getClientRects().length > 0)
  const settle = () => {
    const run = items()
    const stop = last.current && run.includes(last.current) ? last.current : run[0]
    for (const item of run) item.tabIndex = item === stop ? 0 : -1
  }
  // After every drawing of the bar: a control that came or went changes who holds the stop
  useLayoutEffect(settle)
  return {
    onFocusCapture: (event: ReactFocusEvent) => {
      const item = (event.target as Element).closest<HTMLElement>('[data-roving]')
      if (!item || !ref.current?.contains(item)) return
      last.current = item
      settle()
    },
    // The arrows along the run, Home and End to its ends
    onKeyDown: (event: ReactKeyboardEvent) => {
      const way = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'Home' ? -Infinity : event.key === 'End' ? Infinity : 0
      const target = (event.target as Element).closest<HTMLElement>('[data-roving]')
      if (way === 0 || !target) return
      const run = items()
      const at = run.indexOf(target)
      if (at < 0) return
      event.preventDefault()
      run[way === Infinity ? run.length - 1 : way === -Infinity ? 0 : (at + way + run.length) % run.length].focus()
    }
  }
}

// ---- The families' menus

// What a category with no switch says of itself in a word while it draws nothing: the first word of its note
// (paused, neutral), as its card's first line says it
const offWord = (category: SettingsCategory, state: ReturnType<typeof useParticleStore.getState>) => {
  const { on, off } = category
  if (!on || !off || on(state)) return ''
  return off.split(' · ')[0].toLowerCase()
}

// The preset in use, said in the Presets row of a menu under 48rem, where the bar has no room for its name. A film's
// settings are of no preset
function PresetWord () {
  const { name, changed } = usePresetInUse()
  const ofFilm = useFilmStore(state => state.open)
  if (ofFilm) return <span className="min-w-0 flex-1" />
  return (
    <span className="flex min-w-0 flex-1">
      <span data-preset-word="" className="truncate text-micro text-muted-foreground md:hidden">{changed ? `${name} · changed` : name}</span>
    </span>
  )
}

// The row of a category in a family's menu: its name opens its card; where it has a switch, the switch
// stands beside the name as an item of the menu too, and a category that draws nothing and has none says so. A row with no
// switch is one button from end to end. A card that stands has no sign here: a press does the same with it, and it is in sight
function MenuRow ({ category, onOpen }: { category: SettingsCategory, onOpen: (id: string) => void }) {
  const { id, title, icon: Icon } = category
  const word = useParticleStore(state => offWord(category, state))
  const changed = useChangesFrom(changes => setupIn(changes, id))
  const shown = useCardShown(id)
  const turned = useParticleStore(state => turnedOn(category, state))
  // It stands on and draws nothing: what its switch waits for, by name
  const inert = useTurnInert(category)
  const waits = !useAllStand() || !turned || inert === undefined ? '' : `\nDraws nothing now: waits for ${waitsFor(inert)}`
  return (
    <li role="none" className={cn('flex h-7 items-stretch [@media(pointer:coarse)]:h-11', category.apart && '-mx-1 mt-1 box-content border-t border-border px-1 pt-1')}>
      <button
        type="button"
        role="menuitem"
        data-menu-item=""
        data-category={id}
        tabIndex={-1}
        title={turned === null ? category.help : `${category.help}${waits}`}
        aria-keyshortcuts={turned === null ? undefined : 'Space'}
        onClick={() => onOpen(id)}
        // The row is one stop of the arrows: Enter opens its card, Space is its switch's
        onKeyDown={(event) => {
          if (event.key !== ' ' || turned === null) return
          event.preventDefault()
          event.stopPropagation()
          flipCategory(category)
        }}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 pl-2 text-left text-label transition-colors duration-100 hover:bg-accent focus-visible:bg-accent focus-visible:-outline-offset-2',
          turned !== null && 'pr-1',
          turned === false || word || waits ? 'text-muted-foreground' : 'text-foreground'
        )}
      >
        <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span className={cn('truncate', id === 'presets' ? 'shrink-0' : 'min-w-0 flex-1')}>{title}</span>
        {id === 'presets' && <PresetWord />}
        <span aria-hidden="true" className="w-[2ch] shrink-0 text-right font-mono text-micro tabular-nums text-muted-foreground">{changed > 0 ? changed : ''}</span>
        <span className="sr-only">{`${turned === null && word ? `, ${word}` : ''}${turned === null ? '' : turned && !waits ? ', drawn' : ', not drawn'}${changed > 0 ? `, ${changed} changed` : ''}${shown ? ', open' : ''}`}</span>
        {/* No on and off (a paused scene, a neutral grade): the word, where a switch would stand, the count in its column */}
        {turned === null && <span aria-hidden="true" className="-ml-1 w-14 shrink-0 pr-2 text-right font-mono text-micro text-muted-foreground">{word}</span>}
      </button>
      {turned !== null && (
        <button
          type="button"
          role="menuitemcheckbox"
          tabIndex={-1}
          aria-checked={turned}
          aria-label={`Draw ${title}`}
          title={turned ? `Turn off ${title}` : `Turn on ${title}`}
          onClick={() => flipCategory(category)}
          // Its own ground under the pointer: the press reaches farther than the pill, and where it begins must show
          className="group/switch flex w-14 shrink-0 items-center justify-end pr-2 transition-colors duration-100 hover:bg-accent focus-visible:-outline-offset-2"
        >
          <SwitchMark on={turned} />
        </button>
      )}
    </li>
  )
}

// The arrows down and up a menu's items from the row the focus is in, Home and End, and a letter to the next item that
// starts with it; true where the key was the menu's. A letter is the menu's whether a row starts with it or not: the
// page's own keys (H puts the interface away) are not pressed from inside a menu
function moveInMenu (event: ReactKeyboardEvent, menu: Element | null) {
  const items = [...(menu?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? [])]
  if (items.length === 0) return false
  const row = (event.target as Element).closest('li')
  const at = items.findIndex(item => item === event.target || (row?.contains(item) ?? false))
  let next = -1
  if (event.key === 'ArrowDown') next = (at + 1) % items.length
  else if (event.key === 'ArrowUp') next = at <= 0 ? items.length - 1 : at - 1
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = items.length - 1
  else if (isLetter(event)) {
    event.preventDefault()
    const letter = event.key.toLowerCase()
    const order = [...items.slice(at + 1), ...items.slice(0, at + 1)]
    const named = order.find(item => item.getAttribute('role') === 'menuitem' && item.textContent?.trim().toLowerCase().startsWith(letter))
    if (!named) return true
    next = items.indexOf(named)
  }
  if (next < 0) return false
  event.preventDefault()
  items[next].focus()
  return true
}

interface FamilyTitleProps {
  index: number
  open: boolean
  onToggle: (event: ReactMouseEvent) => void
  // The pointer over the name: it came, it moved down, it left
  onEnter: () => void
  onDown: () => void
  onLeave: () => void
}

function FamilyTitle ({ index, open, onToggle, onEnter, onDown, onLeave }: FamilyTitleProps) {
  const run = SETTINGS_CATEGORY_RUNS[index]
  const ofRun = (changes: Changes) => run.reduce((sum, category) => sum + setupIn(changes, category.id), 0)
  const changed = useChangesFrom(ofRun)
  const { from, name, sets } = useCountedFrom()
  const own = ofRun(sets)
  return (
    <button
      type="button"
      role="menuitem"
      data-family={index}
      data-roving=""
      tabIndex={-1}
      aria-haspopup="menu"
      aria-expanded={open}
      // None while its menu is open: the browser's own tip would lie over the rows about to be picked
      title={open ? undefined : `${FAMILY_HOLDS[index]}${changed > 0 ? `\n${changed} ${from}` : ''}${own > 0 ? `\n${name} sets ${own}` : ''}`}
      onClick={onToggle}
      onPointerEnter={onEnter}
      onPointerMove={(event) => { if (event.movementY > 0) onDown() }}
      onPointerLeave={onLeave}
      className={cn(BAR_BUTTON, OPEN, 'relative px-[0.9375rem]')}
    >
      {FAMILIES[index]}
      {/* In the room every name has at its right, so the names stand evenly whatever is counted */}
      <span aria-hidden="true" className="absolute left-[calc(100%-0.8125rem)] font-mono text-micro tabular-nums text-subtle-foreground forced-colors:text-current">{changed > 0 ? changed : ''}</span>
      {changed > 0 && <span className="sr-only">{`, ${changed} ${from}`}</span>}
    </button>
  )
}

// With a menu open, how long the pointer is on another name before that one opens, ms. The straight way from a name to a
// switch at its menu's right crosses the next name: a move down begins the wait anew
const REST_MS = 120

// Whether the focus went from this part of the bar to another control; to nothing (a press on bare ground, the window left)
// is no word of that
const wentElsewhere = (event: ReactFocusEvent) => event.relatedTarget !== null && !event.currentTarget.contains(event.relatedTarget)

// The families side by side, a menu bar: one opens its menu under its name, and with one open the pointer
// moving along the bar opens the next. One Tab stop; the arrows move along the bar and down a menu, Home and
// End go to the ends, a letter to the item that starts with it, Escape closes the menu and Tab leaves it
function Families () {
  const [open, setOpen] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const roving = useRoving(ref)
  const resting = useRef(0)
  const unrest = () => window.clearTimeout(resting.current)
  useEffect(() => () => window.clearTimeout(resting.current), [])
  // The family the pointer's rest has just opened: the click on its way to that name leaves it open. Kept until that
  // click, or until the pointer leaves the name or goes into the menu
  const rested = useRef<number | null>(null)

  useOutsidePress(open !== null, target => ref.current?.contains(target) ?? false, () => setOpen(null))

  const title = (index: number) => ref.current?.querySelector<HTMLElement>(`[data-family="${index}"]`) ?? null
  const rows = (index: number) => [...(ref.current?.querySelectorAll<HTMLElement>(`[data-family-column="${index}"] [data-menu-item]`) ?? [])]
  const handleKey = (event: ReactKeyboardEvent) => {
    const target = event.target as HTMLElement
    const column = target.closest<HTMLElement>('[data-family-column]')
    const family = Number(column?.dataset.familyColumn ?? -1)
    if (family < 0) return
    const inMenu = target.closest('[role="menu"]') !== null
    const step = (to: number) => {
      event.preventDefault()
      const next = (to + FAMILIES.length) % FAMILIES.length
      if (open !== null) setOpen(next)
      title(next)?.focus()
      // From inside a menu the focus goes on into the next one, to its first row, once it stands; along the
      // bar it stays on the names
      if (open !== null && inMenu) requestAnimationFrame(() => rows(next)[0]?.focus())
    }
    unrest()
    // The keys have taken the menus over: the next click on a name is its own
    rested.current = null
    if (event.key === 'ArrowRight') step(family + 1)
    else if (event.key === 'ArrowLeft') step(family - 1)
    else if (event.key === 'Tab') setOpen(null)
    else if (event.key === 'Escape' && open !== null) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(null)
      title(family)?.focus()
    } else if (inMenu || (open === family && isLetter(event))) {
      moveInMenu(event, column?.querySelector('[role="menu"]') ?? null)
    } else if (event.key === 'Home' || event.key === 'End') {
      step(event.key === 'Home' ? 0 : FAMILIES.length - 1)
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      if (open !== family) setOpen(family)
      // The menu's rows stand once it has opened
      const last = event.key === 'ArrowUp'
      requestAnimationFrame(() => {
        const items = rows(family)
        items[last ? items.length - 1 : 0]?.focus()
      })
    }
  }

  const rest = (index: number) => {
    unrest()
    if (open === null || open === index) return
    resting.current = window.setTimeout(() => {
      // Closed meanwhile
      if (!ref.current?.querySelector('[role="menu"]')) return
      // The focus, where it stood in the menu that goes, follows to the family the pointer opened
      if (ref.current.contains(document.activeElement)) title(index)?.focus()
      rested.current = index
      setOpen(index)
    }, REST_MS)
  }

  return (
    <div
      ref={ref}
      role="menubar"
      aria-label="Categories of settings"
      onKeyDown={handleKey}
      onFocusCapture={roving.onFocusCapture}
      onBlur={(event) => { if (wentElsewhere(event)) setOpen(null) }}
      onPointerDown={unrest}
      className="flex h-full shrink-0 items-stretch"
    >
      {SETTINGS_CATEGORY_RUNS.map((run, index) => (
        <div key={index} role="none" data-family-column={index} className="relative flex h-full items-stretch">
          <FamilyTitle
            index={index}
            open={open === index}
            onToggle={(event) => {
              // A key's press (no count of clicks) toggles as ever
              const arriving = rested.current === index && event.detail > 0
              rested.current = null
              if (arriving && open === index) return
              const opening = open !== index
              // Opened by the keyboard, the focus goes to its first row
              const keyed = title(index)?.matches(':focus-visible') ?? false
              setOpen(opening ? index : null)
              if (opening && keyed) requestAnimationFrame(() => rows(index)[0]?.focus())
            }}
            onEnter={() => rest(index)}
            onDown={() => rest(index)}
            onLeave={() => { unrest(); rested.current = null }}
          />
          {open === index && (
            <ul role="menu" tabIndex={-1} aria-label={FAMILIES[index]} onPointerEnter={() => { unrest(); rested.current = null }} className="raised scroll-quiet absolute left-0 top-full z-[59] max-h-[calc(100dvh-var(--bar))] [scrollbar-gutter:auto] w-64 border border-t-0 border-input bg-popover p-1 py-1 outline-none">
              {run.map(category => (
                <MenuRow
                  key={category.id}
                  category={category}
                  onOpen={(id) => {
                    setOpen(null)
                    // Under its family's name, as its menu stood
                    useWorkspace.getState().show(id, title(index)?.getBoundingClientRect().left, title(index))
                  }}
                />
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  )
}

// Every family in one list under its button, for a bar too narrow to name them side by side: the same rows,
// each family a group under its name, with the arrows, Home, End and a letter as any menu has them
function AllFamilies ({ named }: { named: boolean }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const changed = useChangesFrom(changes => changes.total)
  const { from } = useCountedFrom()
  useOutsidePress(open, target => ref.current?.contains(target) ?? false, () => setOpen(false))
  // Opened, the focus goes to its first row; to its last by the arrow up
  const fromFoot = useRef(false)
  const enter = () => {
    const rows = [...(menuRef.current?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? [])]
    rows[fromFoot.current ? rows.length - 1 : 0]?.focus({ preventScroll: !fromFoot.current })
    fromFoot.current = false
  }
  useLayoutEffect(() => { if (open) enter() }, [open])
  // In two columns it is wider than the room right of its button in many a window: it moves left as far as it must to
  // stand whole. Under 48rem it lies across the screen and has no place of its own. Placed at every draw, not only when
  // the window changes: a narrowed window moves its button once the bar has folded anew, a draw later
  useViewport()
  useLayoutEffect(() => {
    const menu = menuRef.current
    if (!menu || !ref.current) return
    const room = window.innerWidth - EDGE - ref.current.getBoundingClientRect().left
    menu.style.left = getComputedStyle(menu).position === 'fixed' ? '' : `${Math.min(0, room - menu.offsetWidth)}px`
  })
  const handleKey = (event: ReactKeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    } else if (event.key === 'Tab') setOpen(false)
    else moveInMenu(event, menuRef.current)
  }
  return (
    <div ref={ref} onBlur={(event) => { if (wentElsewhere(event)) setOpen(false) }} className="relative flex h-full items-stretch">
      <button
        ref={buttonRef}
        type="button"
        data-all-families=""
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Categories of settings${changed > 0 ? `, ${changed} ${from}` : ''}`}
        title={open ? undefined : 'Categories of settings'}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
          event.preventDefault()
          fromFoot.current = event.key === 'ArrowUp'
          if (open) enter()
          else setOpen(true)
        }}
        className={nameTool(named, OPEN)}
      >
        <Menu aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        {named && <span className="max-md:hidden">Categories</span>}
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          // A press between its rows keeps the keys here
          tabIndex={-1}
          aria-label="Categories of settings"
          onKeyDown={handleKey}
          // Under its button, in two columns of families; across the whole of a narrow screen, in one
          className="raised scroll-quiet absolute left-0 top-full z-[59] max-h-[calc(100dvh-var(--bar))] w-72 border border-t-0 border-input bg-popover p-1 outline-none max-md:fixed max-md:inset-x-0 max-md:top-[var(--bar)] max-md:w-auto max-md:border-x-0 md:w-[36rem]" // ui-rules: the box itself is no stop, its rows show their focus
        >
          {/* The columns are on a box of its own: on the one that scrolls, what is too tall would go on sideways */}
          <div role="none" className="md:columns-2 md:gap-2">
            {SETTINGS_CATEGORY_RUNS.map((run, index) => (
              <div key={index} role="group" aria-label={FAMILIES[index]} className="break-inside-avoid">
                <p aria-hidden="true" className="flex h-6 items-end px-2 text-micro font-medium text-muted-foreground">{FAMILIES[index]}</p>
                <ul role="none">
                  {run.map(category => <MenuRow key={category.id} category={category} onOpen={(id) => { setOpen(false); useWorkspace.getState().show(id, undefined, buttonRef.current) }} />)}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ---- The palette

type Hit =
  | { kind: 'category', id: string, title: string }
  | ({ kind: 'setting' } & Found)
  | { kind: 'preset', id: string, name: string, description: string }
  | FoundFilm
  | { kind: 'command', command: Command }

// Everything the palette can find, with what tells two that answer alike apart: a category that
// draws before the rest, what draws nothing after what does, a setting already moved before the others
function sought (): Sought<Hit>[] {
  const state = useParticleStore.getState()
  // The categories that draw nothing as the scene stands
  const idle = new Set(SETTINGS_CATEGORIES.filter(category => (category.on && !category.on(state)) || turnInert(category) !== undefined).map(category => category.id as string))
  return [
    ...SETTINGS_CATEGORY_RUNS.flat().map(({ id, title, help }): Sought<Hit> => ({ item: { kind: 'category', id, title }, names: [title], far: help, lean: idle.has(id) ? 0.25 : -1 })),
    ...settingIndex().map(row => soughtSetting<Hit>({ kind: 'setting', ...row }, row, (idle.has(row.category) ? 0.75 : 0) - (shiftOf(row.key, state) ? 0.25 : 0))),
    ...presetChoices().map((preset): Sought<Hit> => ({ item: { kind: 'preset', ...preset }, names: [preset.name], around: 'preset', far: preset.description, lean: 0.3 })),
    ...soughtFilms(),
    ...COMMANDS.filter(command => !command.idle?.()).map((command): Sought<Hit> => ({ item: { kind: 'command', command }, names: [command.label], around: command.also, lean: 0.2 }))
  ]
}
const search = (query: string) => rankByWords(query, sought())

const hitName = (hit: Hit) => hit.kind === 'category' ? hit.title : hit.kind === 'command' ? hit.command.label : hit.name
const hitKey = (hit: Hit) => hit.kind === 'category' ? `c:${hit.id}` : hit.kind === 'setting' ? `s:${hit.category}:${hit.key}` : hit.kind === 'preset' ? `p:${hit.id}` : hit.kind === 'film' ? `f:${hit.path}:${hit.scene?.start ?? ''}` : `k:${hit.command.label}`

const SHIFT_SIGN = { up: '▴', down: '▾', moved: '▪' } as const

// What a result says at its right end: a setting its value, with the sign of the way it stands off its
// default, and where it lives; a category, a preset and a command what they are, a command its key
function HitFacts ({ hit }: { hit: Hit }) {
  if (hit.kind !== 'setting') {
    return (
      <span className={'shrink-0 truncate text-micro text-muted-foreground'}>
        {hit.kind === 'category' ? 'Category' : hit.kind === 'preset' ? 'Preset' : hit.kind === 'film' ? hit.scene ? `Scene · ${hit.scene.of}` : 'Film' : hit.command.keys ? keysOrTouch(`Command · ${hit.command.keys}`, 'Command') : 'Command'}
      </span>
    )
  }
  const state = useParticleStore.getState()
  const value = written(hit.key, (state as unknown as Record<string, unknown>)[hit.key])
  const shift = shiftOf(hit.key, state)
  return (
    <>
      {value !== '' && (
        <span data-changed={shift ?? undefined} className={cn('row-value shrink-0 font-mono text-data tabular-nums', shift && 'font-semibold')}>
          {shift && <span aria-hidden="true">{`${SHIFT_SIGN[shift]} `}</span>}
          {value}
          {shift && <span className="sr-only">, changed</span>}
        </span>
      )}
      {/* Wide enough for the longest of them; the list here has the room beside every name */}
      <FoundIn className="w-[13rem]">{placeOf(hit)}</FoundIn>
    </>
  )
}

// The palette: what is typed is looked for among the categories, every setting's name, group, category and
// hint, the presets, the films and the deck's own commands, a slip of the hand forgiven, and the list under it is taken
// with the arrows and Enter: a category opens its card, a setting is shown in its card with the focus on its
// control, so the arrows move it at once, a preset is applied, a film played where the scene stands, a command done. A slash from anywhere comes
// here
const paletteLine = (hit: Hit): FindLine => ({
  key: hitKey(hit),
  name: hitName(hit),
  kind: hit.kind,
  title: hit.kind === 'setting' ? hit.hint : hit.kind === 'preset' || hit.kind === 'film' ? hit.description : undefined,
  facts: () => <HitFacts hit={hit} />
})
// Before a word is typed: the settings the hand moved last, to come back to one without its name or its family. One
// that is its category's switch is found as the category
const MOST_OFFERED = 8
const MOVED_LAST = {
  title: 'Moved last',
  find: (): Hit[] => {
    const rows = settingIndex()
    const hits = movedLast(MOST_OFFERED).flatMap((key): Hit[] => {
      const row = rows.find(found => found.key === key)
      if (row) return [{ kind: 'setting', ...row }]
      const category = SETTINGS_CATEGORIES.find(entry => entry.id === categoryOf(key))
      return category ? [{ kind: 'category', id: category.id, title: category.title }] : []
    })
    return hits.filter((hit, at) => hits.findIndex(other => hitKey(other) === hitKey(hit)) === at)
  }
}
const PALETTE_MARKS = { 'data-palette': '' }

// The focus comes back to the field as the card closes, but on a narrow screen, where the field in focus covers the bar: there
// it goes to what held it before the field
function takeHit (hit: Hit, field: HTMLInputElement | null) {
  const opener = window.matchMedia(NARROW).matches ? null : field
  if (hit.kind === 'category') useWorkspace.getState().show(hit.id, undefined, opener)
  else if (hit.kind === 'setting') revealSetting(hit.key, undefined, opener)
  else if (hit.kind === 'preset') applyPresetSaid(hit.id, hit.name)
  else if (hit.kind === 'film') openFound(hit)
  else hit.command.run()
}

// What the palette finds is on its way or built once it has the focus
function bringToFind () {
  bringFilms()
  buildAll()
}

function Palette () {
  const view = useViewport()
  return (
    <FindField
      label="Find anything: a setting, a category, a preset, a film or a command"
      // A phone's field holds the short word whole, the narrowest one's the sign alone
      placeholder={view.width < 22 * view.rem ? '' : view.width < 30 * view.rem ? 'Find' : 'Find anything'}
      find={search}
      line={paletteLine}
      offers={MOVED_LAST}
      onTake={takeHit}
      onFocus={bringToFind}
      nothing="Nothing matches. Try a setting's name or what it does (glow, spin, trail), a preset, a film, or a command (undo, reset, link)."
      shortcut="/"
      marks={PALETTE_MARKS}
      // Short of room, it gives way before the scene's name does. Under 48rem the buttons beside it leave it none for
      // what is typed: it lies over the bar while it holds the focus, and gives the bar back after
      className="h-full w-60 min-w-40 shrink-[4] border-r border-input max-md:w-auto max-md:min-w-0 max-md:flex-1 max-md:focus-within:absolute max-md:focus-within:inset-0 max-md:focus-within:z-[1] max-md:focus-within:border-r-0 max-md:focus-within:bg-card"
      fieldClassName="pl-3 pr-2"
      listClassName="max-h-[min(26rem,calc(100dvh-var(--bar)-1rem))] max-w-[100vw] border-t-0"
    />
  )
}

// ---- What is not a category

// The step that would be taken back (stepBack), by its name, and the one that would be put again. While a film is on
// show they are the film's own, as Ctrl+Z is there (use_film_history.ts), and none of the page's is offered
function useSteps () {
  const page = useHistory(state => state.last)
  const pageNext = useHistory(state => state.next)
  const ofFilm = useFilmStore(state => state.open)
  const filmStep = useTimelineStore(state => state.history[state.history.length - 1]?.label ?? '')
  const filmNext = useTimelineStore(state => state.ahead[state.ahead.length - 1]?.label ?? '')
  return ofFilm
    ? { last: filmStep, next: filmNext }
    : { last: page ? stepName(page) : '', next: pageNext ? stepName(pageNext) : '' }
}

// The last step on the settings taken back, and put again (setting_history.ts): the pointer's twins of Ctrl+Z
// and Ctrl+Shift+Z. Each names the step it would act on; with none it stays in its place, dim, and a press says so
// where the keys say it
function History () {
  const { last, next } = useSteps()
  return (
    <>
      <button
        type="button"
        data-undo=""
        data-roving=""
        tabIndex={-1}
        aria-disabled={!last || undefined}
        aria-label={last ? `Undo ${last}` : 'Undo'}
        aria-keyshortcuts="Control+Z"
        title={withKeys(last ? `Undo ${last}` : 'Nothing to undo', UNDO_KEYS)}
        onClick={stepBack}
        className={cn(TOOL_BUTTON, QUIET, 'max-md:hidden')}
      >
        <Undo2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        data-redo=""
        data-roving=""
        tabIndex={-1}
        aria-disabled={!next || undefined}
        aria-label={next ? `Redo ${next}` : 'Redo'}
        aria-keyshortcuts="Control+Shift+Z"
        title={withKeys(next ? `Redo ${next}` : 'Nothing to redo', REDO_KEYS)}
        onClick={stepOn}
        className={cn(TOOL_BUTTON, QUIET, 'max-md:hidden')}
      >
        <Redo2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      </button>
    </>
  )
}

// A count of a tool: beside its name in a place of its own, a dim nought while there is nothing to count; beside a
// sign alone a small one on the sign's corner, there while it counts something
function Count ({ count, named, wide = false }: { count: number, named: boolean, wide?: boolean }) {
  return (
    <>
      {named && <span aria-hidden="true" className={cn('text-left font-mono text-micro tabular-nums max-md:hidden', wide ? 'w-[3ch]' : 'w-[2ch]', count === 0 && 'text-subtle-foreground forced-colors:text-current')}>{count}</span>}
      {count > 0 && (
        <span aria-hidden="true" className={cn('absolute right-0.5 top-1 min-w-4 rounded-full bg-primary px-1 text-center font-mono text-[0.625rem] font-semibold leading-4 text-primary-foreground', named && 'md:hidden')}>{count}</span>
      )}
    </>
  )
}

function ChangedButton ({ named }: { named: boolean }) {
  const count = useChangesFrom(changes => changes.total)
  const { from, name, sets } = useCountedFrom()
  const shown = useCardShown(CHANGED_CARD)
  return (
    <button
      type="button"
      data-roving=""
      data-changed-button=""
      tabIndex={-1}
      aria-expanded={shown}
      aria-label={`Changed: ${count} ${count === 1 ? 'setting' : 'settings'} ${from}`}
      title={name === null ? 'Changed: settings that are not at their default' : `Changed: settings you changed from ${name}${sets.total > 0 ? `\n${name} sets ${sets.total}` : ''}`}
      onClick={event => toggleCard(CHANGED_CARD, event.currentTarget)}
      className={nameTool(named, STANDS)}
    >
      <ListRestart aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      {named && <span className="max-md:hidden">Changed</span>}
      <Count count={count} named={named} wide />
    </button>
  )
}

const carriesSetting = (event: ReactDragEvent) => event.dataTransfer.types.includes(SETTING_DRAG_TYPE)

// The Bench's button: it shows and puts away the Bench, and takes a setting carried by its row's grip, so one
// can be put there while the Bench is away
function BenchButton ({ named }: { named: boolean }) {
  const count = useWorkspace(state => state.pinned.length)
  const carrying = useWorkspace(state => state.carrying !== null)
  const shown = useCardShown(BENCH_CARD)
  const [over, setOver] = useState(false)
  return (
    <button
      type="button"
      data-roving=""
      data-bench-button=""
      tabIndex={-1}
      aria-expanded={shown}
      aria-label={`Bench: ${count} ${count === 1 ? 'setting' : 'settings'} kept at hand`}
      title={carrying ? 'Drop to put it on the Bench' : 'Bench: the settings you keep at hand for this preset'}
      onClick={event => toggleCard(BENCH_CARD, event.currentTarget)}
      onDragOver={(event) => {
        if (!carriesSetting(event)) return
        event.preventDefault()
        event.dataTransfer.dropEffect = 'copy'
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(event) => {
        const key = event.dataTransfer.getData(SETTING_DRAG_TYPE)
        setOver(false)
        if (!key) return
        event.preventDefault()
        recordBench(`${settingName(key)} on the Bench`, () => useWorkspace.getState().pin(key))
      }}
      className={cn(nameTool(named, STANDS), carrying && 'outline-dashed outline-1 -outline-offset-2 outline-ring', over && 'bg-muted text-foreground')}
    >
      <Bookmark aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      {named && <span className="max-md:hidden">Bench</span>}
      <Count count={count} named={named} />
    </button>
  )
}

// The films' button: it shows and puts away their card, the library with the film on show
function FilmsButton ({ named }: { named: boolean }) {
  const shown = useCardShown(FILMS_CARD)
  return (
    <button
      type="button"
      data-films-toggle=""
      data-roving=""
      tabIndex={-1}
      aria-expanded={shown}
      aria-label="Films"
      title="Films: the library, and what is done to the film on show"
      onClick={event => toggleCard(FILMS_CARD, event.currentTarget)}
      className={nameTool(named, STANDS)}
    >
      <Clapperboard aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      {named && <span className="max-md:hidden">Films</span>}
    </button>
  )
}

function Fullscreen () {
  const [isFullscreen, setIsFullscreen] = useState(false)
  // The listener follows the result, Esc and the browser's own exit included
  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])
  return (
    <button type="button" data-roving="" tabIndex={-1} onClick={() => { void toggleFullscreen() }} aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'} title={isFullscreen ? 'Exit full screen' : 'Full screen'} className={TOOL_BUTTON}>
      {isFullscreen ? <Minimize aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} /> : <Maximize aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />}
    </button>
  )
}

// The measured frame rate while FPS Counter is on, in the room between the families and the tools, with no empty place
// kept for it: the tools stand still as it comes and goes, and where it leaves the bar too narrow the bar folds
function SceneFps () {
  const shown = useParticleStore(state => state.fpsCounter)
  return shown ? <MeasuredFps /> : null
}

// The scene on show, by the name of its preset, where a document's switcher stands: first in the bar, one width
// whatever the name, so another preset moves nothing. A mark follows the name once the setup was changed from it, as an
// unsaved document has. A press opens the presets, where another is taken and this one saved, and the next puts them
// away. Looking round changes no setup. While the preset is shown in place of the viewer's settings (compare of
// setting_history.ts) the same button says that, for as long as it shows, and a press is the way back: one button for
// both, so the focus stays on it through the press
function PresetInUse ({ tight }: { tight: boolean }) {
  const { name, changed } = usePresetInUse()
  const shown = useCardShown('presets')
  const comparing = useHistory(state => state.comparing)
  const held = comparing !== null
  return (
    <button
      type="button"
      data-preset-in-use={held ? undefined : ''}
      data-comparing={held ? '' : undefined}
      aria-expanded={held ? undefined : shown}
      aria-label={held ? `As saved: ${comparing}. Bring your settings back` : `Preset in use: ${name}${changed ? ', changed' : ''}. ${shown ? 'Close' : 'Open'} the presets`}
      title={held
        ? withKeys(`Showing ${comparing} as saved. Bring your settings back`, '\\')
        : `${name}${changed ? ', changed since it was applied' : ''}\n${shown ? 'Close the presets' : `Presets: take another scene${changed ? ' or save this one' : ''}`}`}
      onClick={(event) => { if (held) compare(); else toggleCard('presets', event.currentTarget, 'left') }}
      className={cn(BAR_BUTTON, STANDS, 'w-52 shrink border-r border-input pl-3 max-md:hidden', tight ? 'min-w-32' : 'min-w-40', held && 'text-foreground outline outline-1 -outline-offset-1 outline-ring focus-visible:outline-2')}
    >
      <span className={cn('truncate font-medium', !held && 'text-foreground')}>{held ? `As saved: ${comparing}` : name}</span>
      {held
        ? <Kbd aria-hidden="true" className="ml-auto shrink-0 [@media(pointer:coarse)]:hidden">\</Kbd>
        : (
          <>
            {changed && <span aria-hidden="true" data-shift="moved" className="row-pip shrink-0 [--shift:currentColor]" />}
            <ChevronDown aria-hidden="true" className={cn('ml-auto h-3.5 w-3.5 shrink-0', shown && 'rotate-180')} strokeWidth={1.75} />
          </>
        )}
    </button>
  )
}

// The film on show, in the slot the scene's name has, one width with it, so a film that comes or goes moves nothing: the
// way back to the scene, then the film's name, which shows and puts away the films as the preset's does the presets.
// Under 48rem, where the bar has no room for a name, the way back stands alone
function FilmOnShow ({ tight }: { tight: boolean }) {
  const title = useFilmInHand()
  const { name } = usePresetInUse()
  const shown = useCardShown(FILMS_CARD)
  return (
    <div data-film-on-show="" className={cn('flex w-52 shrink border-r border-input max-md:w-auto max-md:shrink-0', tight ? 'md:min-w-32' : 'md:min-w-40')}>
      <button
        type="button"
        data-back-to-scene=""
        aria-label={`Back to the scene: ${name}`}
        aria-keyshortcuts="Q"
        title={withKeys(`Back to the scene, ${name}`, 'Q')}
        onClick={() => useFilmStore.getState().setOpen(false)}
        className={cn(TOOL_BUTTON, 'border-r border-border text-foreground')}
      >
        <ArrowLeft aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      </button>
      <button
        type="button"
        aria-expanded={shown}
        aria-label={`Film on show: ${title}. ${shown ? 'Close' : 'Open'} the films`}
        title={`${title}\n${shown ? 'Close the films' : 'Films: take another, or save this one'}`}
        onClick={event => toggleCard(FILMS_CARD, event.currentTarget)}
        className={cn(BAR_BUTTON, STANDS, 'min-w-0 flex-1 shrink max-md:hidden')}
      >
        <span className="truncate font-medium text-foreground">{title}</span>
        <ChevronDown aria-hidden="true" className={cn('ml-auto h-3.5 w-3.5 shrink-0', shown && 'rotate-180')} strokeWidth={1.75} />
      </button>
    </div>
  )
}

// The deck's own menu: what is done to the deck as a whole and has no button of its own, each with its key.
// Under 48rem, where undo and redo leave the bar, they stand here
function DeckMenu () {
  const narrow = useNarrow()
  // Drawn again when what an item waits for changes
  useWorkspace(state => `${state.open.length},${state.pinned.length},${state.benchBefore.length},${state.peek !== null},${state.list !== null},${state.cardsBefore !== null}`)
  useHistory(state => state.comparing !== null)
  // The palette finds the comparison whatever stands, and it says why there is nothing to compare; the menu leaves it out
  const nothingToCompare = !usePresetInUse().changed
  const { last, next } = useSteps()
  const item = (label: string, more: Partial<MenuItem> = {}): MenuItem => {
    const command = COMMANDS.find(entry => entry.label === label)
    return { label, keys: command?.keys, disabled: command?.idle?.() ?? false, onSelect: () => command?.run(), ...more }
  }
  // The menu holds what can be done as the deck stands: an item with nothing to act on (no step to take
  // back, nothing changed from the preset, no card to close, an empty Bench) is left out, and a group with none left
  // takes its rule with it
  const groups: MenuItem[][] = [
    narrow
      ? [
        { label: `Undo ${last}`, keys: UNDO_KEYS, disabled: !last, onSelect: stepBack },
        { label: `Redo ${next}`, keys: REDO_KEYS, disabled: !next, onSelect: stepOn }
      ]
      : [],
    [
      item('Compare with the preset in use', nothingToCompare ? { disabled: true } : {}),
      item('Bring your settings back'),
      // From here the card takes the focus, and gives it back to this menu's button, which has it as an item is taken
      item(CONTROLS_TITLE, { onSelect: () => toggleControls(document.activeElement as HTMLElement | null) }),
      item(INTRO_TITLE),
      item('Hide the interface'),
      item('Show the Bench alone')
    ],
    [item('Close every card'), item('Put the cards back'), useWorkspace.getState().benchBefore.length > 0 ? item('Put the Bench back') : item('Empty the Bench')]
  ]
  const items = groups.map(group => group.filter(entry => !entry.disabled)).filter(group => group.length > 0)
    .flatMap((group, index) => group.map((entry, at): MenuItem => ({ ...entry, rule: index > 0 && at === 0 })))
  // Over a film with no card open nothing is left: the menu says that much
  const nothing: MenuItem = { label: 'Close every card', blocked: 'No card is open', onSelect: () => sayOverScene('No card is open') }
  return (
    <PopMenu label="Interface" items={items.length > 0 ? items : [nothing]} className={cn(TOOL_BUTTON, OPEN)} roving>
      <Ellipsis aria-hidden="true" className="h-4 w-4" />
    </PopMenu>
  )
}

// How much of itself the bar shows: everything; the tools without their names; the families in one list,
// which gives the tools' names their room back; that list and the tools without their names
type Fold = 0 | 1 | 2 | 3
const MOST_FOLDED = 3

// What the bar shows is what fits: it is drawn in full, and when its own content is wider than it, it folds a
// step and remembers how wide that content was, to unfold when it has that room again. The text's size, the
// window and a count that grows all go through the one measure
function useFold (ref: RefObject<HTMLElement | null>, holds: string) {
  const [fold, setFold] = useState<Fold>(0)
  // The width each fold was left for, written as the bar folds a step
  const needs = useRef<[number, number, number]>([0, 0, 0])
  // The text's size, and what it held, the bar was last measured with
  const measured = useRef('')
  const view = useViewport()
  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    // The text's size changed, or what the bar holds came or went: every width remembered is stale, and the bar is
    // measured in full again, each fold it then takes writing its width anew
    const now = `${view.rem} ${holds}`
    if (measured.current !== now) {
      measured.current = now
      if (fold !== 0) {
        setFold(0)
        return
      }
    }
    if (bar.scrollWidth > bar.clientWidth + 0.5) {
      if (fold !== MOST_FOLDED) {
        needs.current[fold] = bar.scrollWidth
        setFold((fold + 1) as Fold)
      }
    } else if (fold !== 0 && needs.current[fold - 1] > 0 && bar.clientWidth >= needs.current[fold - 1]) {
      setFold((fold - 1) as Fold)
    }
  }, [fold, view.width, view.rem, ref, holds])
  return fold
}

// The one line everything is opened from, over the scene and over a film alike
function Bar () {
  const ref = useRef<HTMLElement>(null)
  const tools = useRef<HTMLDivElement>(null)
  // It stands in the room between the families and the tools and cannot be cut short: the bar folds for it
  const fps = useParticleStore(state => state.fpsCounter)
  // Large text makes a wide window narrow: the families would fit side by side there, over the find field's room
  const narrow = useNarrow()
  const film = useFilmStore(state => state.open)
  const fold = useFold(ref, `${fps} ${narrow} ${film}`)
  const tight = fold === MOST_FOLDED
  const roving = useRoving(tools)
  const named = fold === 0 || fold === 2
  return (
    <header
      ref={ref}
      data-deck-bar=""
      data-fold={fold}
      className="fixed left-0 right-0 top-0 z-[60] flex h-[var(--bar)] items-stretch border-b border-input bg-card"
    >
      {film ? <FilmOnShow tight={tight} /> : <PresetInUse tight={tight} />}
      <Palette />
      <nav aria-label="Settings" className="relative flex h-full shrink-0 items-stretch">
        {fold >= 2 || narrow ? <AllFamilies named={!tight || !fps} /> : <Families />}
      </nav>
      {/* The room between the families and the bar's right end, never narrower than what it holds, which would lie over the
          families unseen by the bar's measure */}
      <div className={cn('flex flex-1 items-center justify-end gap-2 max-md:hidden', tight ? 'px-1' : 'px-2')}>
        <SceneFps />
      </div>
      <div
        ref={tools}
        role="toolbar"
        aria-label="The scene and the interface"
        onFocusCapture={roving.onFocusCapture}
        onKeyDown={roving.onKeyDown}
        className="flex shrink-0 items-stretch"
      >
        {/* The setup: its steps, what stands off, what is kept at hand */}
        <div role="none" className={TOOLS}>
          <History />
          <ChangedButton named={named} />
          <BenchButton named={named} />
        </div>
        <div role="none" className={TOOLS}>
          <FilmsButton named={named} />
        </div>
        {/* The page itself. Under 48rem the way back from a film has the room of full screen, which its transport has too */}
        <div role="none" className={TOOLS}>
          {!(film && narrow) && <Fullscreen />}
          <DeckMenu />
        </div>
      </div>
    </header>
  )
}

export default memo(Bar)
