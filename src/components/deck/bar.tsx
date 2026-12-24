import {
  memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent as ReactDragEvent, type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent, type RefObject
} from 'react'
import { Bookmark, CircleHelp, Ellipsis, ListRestart, Maximize, Menu, Minimize, Redo2, Search, Undo2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useNarrow } from '../../hooks/use_narrow'
import { useViewport } from '../../hooks/use_viewport'
import { SETTINGS_CATEGORIES, SETTINGS_CATEGORY_RUNS, settingsCategory, type SettingsCategory } from '../../lib/settings_categories'
import { flipCategory, turnedOn } from '../../store/category_turn'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import { changesOf, shiftOf } from '../../store/setting_changes'
import { compare, lastStep, nextStep, putAgain, stepName, takeBack, useHistory, written } from '../../store/setting_history'
import { BENCH_CARD, CHANGED_CARD, COLUMN_REM, SETTING_DRAG_TYPE, useWorkspace, type CardId } from '../../store/workspace_store'
import { MeasuredFps } from '../controls/frame_rate_control'
import { PopMenu, type MenuItem } from '../controls/pop_menu'
import { usePresetInUse } from '../../hooks/use_preset_in_use'
import { FilmSettingsNote, FilmToggle } from '../mode_shell'
import { COMMANDS, applyPresetSaid, presetChoices, toggleFullscreen, type Command } from './commands'
import { revealSetting, settingIndex, type Found } from './hosts'

// The bar: the one line the deck is worked from, along the top of the scene, in three parts a Tab stops at
// once each. At its left the palette finds any setting, category, preset or command by what is typed; then
// the families of categories, a menu bar, each family a menu of its categories with what draws and what was
// moved; at its right a toolbar of what is no category: the last step taken back and put again, the list of
// what stands off its defaults, the Bench, the films, the sheet of the controls, full screen, the deck's own
// menu. Nothing in it moves: a count has its width whether or not it shows a number. What does not fit is
// folded by what the bar measures, never by a width written down: first the tools' names, then the families
// into one list

// The families the categories come in (SETTINGS_CATEGORY_RUNS), named for the bar, each with what it holds
const FAMILIES = ['View', 'Particles', 'Bodies', 'Events', 'Space', 'Sky', 'Image']
const FAMILY_HOLDS = [
  'Presets, the playback and the camera',
  'The field of particles, its shape and its light',
  'The black hole and what stands in its stead or round it',
  'What plays out on a clock: a supernova, the ringdown, a title',
  'Curved space drawn: its grids, the light on them and their marks',
  'What lies behind the scene: stars, nebula, the cosmic web, the plasma',
  'The picture as a whole: bloom, grade and the look of film'
]

const BAR_BUTTON = cn(
  'flex h-full shrink-0 items-center gap-1.5 px-2.5 text-label text-ink-2 transition-colors duration-100 hover:bg-ink/10 hover:text-ink',
  'focus-visible:-outline-offset-2 aria-expanded:bg-ink aria-expanded:text-carbon aria-expanded:focus-visible:outline-carbon',
  // The system's own pair, kept as written: left to the browser, its backplate would stand black under the label
  'forced-colors:aria-expanded:bg-[Highlight] forced-colors:aria-expanded:text-[HighlightText] forced-colors:aria-expanded:[forced-color-adjust:none]'
)
// A finger's width under 768 px and under a finger, in pixels: in rem, text set large pushed the bar's last
// tools past the screen's edge
const TOOL_BUTTON = cn(BAR_BUTTON, 'w-10 justify-center px-0 max-md:w-[44px] [@media(pointer:coarse)]:w-[44px]')
const NAMED_BUTTON = cn(BAR_BUTTON, 'relative max-md:w-[44px] max-md:justify-center max-md:px-0 [@media(pointer:coarse)]:min-w-[44px] [@media(pointer:coarse)]:justify-center')
const QUIET = 'aria-disabled:text-ink-3 aria-disabled:hover:bg-transparent'

const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

// Shows a card under what opened it, or puts it away if it is the one on show
function toggleCard (id: CardId, button: HTMLElement) {
  const { peek, list, open, show, close } = useWorkspace.getState()
  if (peek?.id === id || list?.id === id || open.includes(id)) close(id)
  else show(id, button.getBoundingClientRect().right - COLUMN_REM * remPx(), button)
}

const useCardShown = (id: CardId) => useWorkspace(state => state.peek?.id === id || state.list?.id === id || state.open.includes(id))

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

// The preset in use, said in the Presets row of a menu: the one place it stands at every width
function PresetWord () {
  const { name, changed } = usePresetInUse()
  return <span data-preset-word="" className="min-w-0 flex-1 truncate text-micro text-ink-2">{changed ? `${name} · changed` : name}</span>
}

// The row of a category in a family's menu: its name opens its card; where it has a switch, the switch
// stands beside the name as an item of the menu too, and a category that draws nothing and has none says so
function MenuRow ({ category, onOpen }: { category: SettingsCategory, onOpen: (id: string) => void }) {
  const { id, title, icon: Icon } = category
  const word = useParticleStore(state => offWord(category, state))
  const changed = useParticleStore(state => changesOf(state).byCategory[id] ?? 0)
  const shown = useCardShown(id)
  const turned = useParticleStore(state => turnedOn(category, state))
  return (
    <li role="none" className="flex h-7 items-stretch max-md:h-11">
      <button
        type="button"
        role="menuitem"
        data-menu-item=""
        data-category={id}
        tabIndex={-1}
        title={turned === null ? category.help : `${category.help}\nSpace switches it ${turned ? 'off' : 'on'}`}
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
          'flex min-w-0 flex-1 items-center gap-2 pl-2.5 pr-1 text-left text-label transition-colors duration-100 hover:bg-ink/10 focus-visible:-outline-offset-2',
          turned === false || word ? 'text-ink-2' : 'text-ink'
        )}
      >
        <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span className={cn('truncate', id === 'presets' ? 'shrink-0' : 'min-w-0 flex-1')}>{title}</span>
        {id === 'presets' && <PresetWord />}
        {/* Open already: a mark, so the menu says which cards stand */}
        {shown && <span aria-hidden="true" className="h-1 w-1 shrink-0 bg-ink" />}
        <span aria-hidden="true" className="w-[2ch] shrink-0 text-right font-mono text-micro tabular-nums text-ink-2">{changed > 0 ? changed : ''}</span>
        <span className="sr-only">{`${turned === null && word ? `, ${word}` : ''}${turned === null ? '' : turned ? ', drawn' : ', not drawn'}${changed > 0 ? `, ${changed} changed` : ''}${shown ? ', open' : ''}`}</span>
      </button>
      <span className="flex w-14 shrink-0 items-center justify-end">
        {turned !== null
          ? (
            <button
              type="button"
              role="menuitemcheckbox"
              tabIndex={-1}
              aria-checked={turned}
              aria-label={`Draw ${title}`}
              title={turned ? `Take ${title} out of the picture` : `Bring ${title} into the picture`}
              onClick={() => flipCategory(category)}
              className="group/switch flex h-full w-full items-center justify-end pr-2.5 focus-visible:-outline-offset-2"
            >
              <span
                className={cn(
                  'relative block h-4 w-7 rounded-full border transition-colors duration-150 motion-reduce:transition-none forced-colors:border-[ButtonText]',
                  turned ? 'border-ink bg-ink forced-colors:bg-[Highlight]' : 'border-ink-3 bg-transparent group-hover/switch:border-ink-2'
                )}
              >
                <span
                  className={cn(
                    'absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full transition-[left] duration-150 motion-reduce:transition-none forced-colors:bg-[ButtonText]',
                    turned ? 'left-[0.875rem] bg-carbon' : 'left-0.5 bg-ink-3 group-hover/switch:bg-ink-2'
                  )}
                />
              </span>
            </button>
          )
          // No on and off (a paused scene, a neutral grade): the word, where a switch would stand
          : word !== '' && <span aria-hidden="true" className="pr-2.5 font-mono text-micro text-ink-2">{word}</span>}
      </span>
    </li>
  )
}

// The arrows down and up a menu's items, Home and End, and a letter to the next item that starts with it;
// true where the key was the menu's
function moveInMenu (event: ReactKeyboardEvent, menu: Element | null) {
  const items = [...(menu?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? [])]
  if (items.length === 0) return false
  const at = items.indexOf(event.target as HTMLElement)
  let next = -1
  if (event.key === 'ArrowDown') next = (at + 1) % items.length
  else if (event.key === 'ArrowUp') next = at <= 0 ? items.length - 1 : at - 1
  else if (event.key === 'Home') next = 0
  else if (event.key === 'End') next = items.length - 1
  else if (event.key.length === 1 && /\S/.test(event.key) && !event.ctrlKey && !event.altKey && !event.metaKey) {
    const letter = event.key.toLowerCase()
    const order = [...items.slice(at + 1), ...items.slice(0, at + 1)]
    const named = order.find(item => item.getAttribute('role') === 'menuitem' && item.textContent?.trim().toLowerCase().startsWith(letter))
    if (!named || named === items[at]) return false
    next = items.indexOf(named)
  }
  if (next < 0) return false
  event.preventDefault()
  items[next].focus()
  return true
}

function FamilyTitle ({ index, open, onToggle, onEnter }: { index: number, open: boolean, onToggle: () => void, onEnter: () => void }) {
  const run = SETTINGS_CATEGORY_RUNS[index]
  const changed = useParticleStore(state => run.reduce((sum, category) => sum + (changesOf(state).byCategory[category.id] ?? 0), 0))
  return (
    <button
      type="button"
      role="menuitem"
      data-family={index}
      data-roving=""
      tabIndex={-1}
      aria-haspopup="menu"
      aria-expanded={open}
      title={FAMILY_HOLDS[index]}
      onClick={onToggle}
      onPointerEnter={onEnter}
      className={BAR_BUTTON}
    >
      {FAMILIES[index]}
      <span aria-hidden="true" className="w-[2ch] font-mono text-micro tabular-nums opacity-70">{changed > 0 ? changed : ''}</span>
      {changed > 0 && <span className="sr-only">{`, ${changed} changed`}</span>}
    </button>
  )
}

// The families side by side, a menu bar: one opens its menu under its name, and with one open the pointer
// moving along the bar opens the next. One Tab stop; the arrows move along the bar and down a menu, Home and
// End go to the ends, a letter to the item that starts with it, Escape closes the menu and Tab leaves it
function Families () {
  const [open, setOpen] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)
  const roving = useRoving(ref)

  useEffect(() => {
    if (open === null) return
    const handlePress = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(null) }
    window.addEventListener('pointerdown', handlePress, true)
    return () => window.removeEventListener('pointerdown', handlePress, true)
  }, [open])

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
    if (event.key === 'ArrowRight') step(family + 1)
    else if (event.key === 'ArrowLeft') step(family - 1)
    else if (event.key === 'Tab') setOpen(null)
    else if (event.key === 'Escape' && open !== null) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(null)
      title(family)?.focus()
    } else if (inMenu) {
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

  return (
    <div
      ref={ref}
      role="menubar"
      aria-label="Categories of settings"
      onKeyDown={handleKey}
      onFocusCapture={roving.onFocusCapture}
      className="flex h-full shrink-0 items-stretch"
    >
      {SETTINGS_CATEGORY_RUNS.map((run, index) => (
        <div key={index} role="none" data-family-column={index} className="relative flex h-full items-stretch">
          <FamilyTitle
            index={index}
            open={open === index}
            onToggle={() => {
              const opening = open !== index
              // Opened by the keyboard, the focus goes to its first row
              const keyed = title(index)?.matches(':focus-visible') ?? false
              setOpen(opening ? index : null)
              if (opening && keyed) requestAnimationFrame(() => rows(index)[0]?.focus())
            }}
            onEnter={() => {
              if (open === null || open === index) return
              // The focus, where it stood in the menu that goes, follows to the family the pointer opened
              if (ref.current?.contains(document.activeElement)) title(index)?.focus()
              setOpen(index)
            }}
          />
          {open === index && (
            <ul role="menu" aria-label={FAMILIES[index]} className="absolute left-0 top-full z-[59] w-64 border border-t-0 border-rule-strong bg-surface py-1">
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
function AllFamilies () {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const changed = useParticleStore(state => changesOf(state).total)
  useEffect(() => {
    if (!open) return
    const handlePress = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false) }
    window.addEventListener('pointerdown', handlePress, true)
    return () => window.removeEventListener('pointerdown', handlePress, true)
  }, [open])
  // Opened, the focus goes to its first row
  useLayoutEffect(() => {
    if (open) menuRef.current?.querySelector<HTMLElement>('[data-menu-item]')?.focus({ preventScroll: true })
  }, [open])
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
    <div ref={ref} className="relative flex h-full items-stretch">
      <button
        ref={buttonRef}
        type="button"
        data-all-families=""
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Categories of settings${changed > 0 ? `, ${changed} changed` : ''}`}
        title="Categories of settings"
        onClick={() => setOpen(!open)}
        className={NAMED_BUTTON}
      >
        <Menu aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
        <span className="max-md:hidden">Categories</span>
      </button>
      {open && (
        <div
          ref={menuRef}
          role="menu"
          aria-label="Categories of settings"
          onKeyDown={handleKey}
          // Under its button; across the whole of a narrow screen
          className="scroll-quiet absolute left-0 top-full z-[59] max-h-[calc(100dvh-var(--bar))] w-72 border border-t-0 border-rule-strong bg-surface pb-2 max-md:fixed max-md:inset-x-0 max-md:top-[var(--bar)] max-md:w-auto max-md:border-x-0"
        >
          {SETTINGS_CATEGORY_RUNS.map((run, index) => (
            <div key={index} role="group" aria-label={FAMILIES[index]}>
              <p aria-hidden="true" className="flex h-7 items-end px-2.5 text-micro font-medium text-ink-2">{FAMILIES[index]}</p>
              <ul role="none">
                {run.map(category => <MenuRow key={category.id} category={category} onOpen={(id) => { setOpen(false); useWorkspace.getState().show(id, undefined, buttonRef.current) }} />)}
              </ul>
            </div>
          ))}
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
  | { kind: 'command', command: Command }

// How many results the list shows; past them it says how many more there are
const MOST_HITS = 50

// Whether two words are one slip of the hand apart: a letter missed, added, mistyped or swapped with its
// neighbour
function oneSlip (a: string, b: string) {
  // The first letter is the one a hand gets right
  if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false
  let i = 0
  while (i < a.length && i < b.length && a[i] === b[i]) i++
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i) || a.slice(i) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2))
}

// How well a text answers one word of what was typed: its start best, a word's start next, inside one after
// that, and last a word of five letters or more one slip away from the start of one of its words (a shorter
// one is a slip away from too much); -1 where it does not
function fit (text: string, word: string) {
  const at = text.indexOf(word)
  if (at >= 0) return at === 0 ? 0 : text[at - 1] === ' ' ? 1 : 2
  if (word.length < 5) return -1
  for (const part of text.split(' ')) {
    for (const length of [word.length - 1, word.length, word.length + 1]) {
      if (length <= part.length && oneSlip(part.slice(0, length), word)) return 3
    }
  }
  return -1
}

// A name against every word typed: the sum of how each fits, less where the whole of what was typed is the
// name itself; null where a word fits neither the name nor the texts round it. The less, the better
function scoreOf (words: readonly string[], whole: string, name: string, around: string, far: string) {
  let score = name === whole ? -3 : 0
  for (const word of words) {
    const inName = fit(name, word)
    if (inName >= 0) score += inName
    // Where it lives answers too, a slip of the hand forgiven there as in its name
    else if (around !== '' && fit(around, word) >= 0) score += fit(around, word) === 3 ? 5 : 4
    else if (far !== '' && far.includes(word)) score += 6
    else return null
  }
  return score
}

function search (query: string): Hit[] {
  const whole = query.trim().toLowerCase().replace(/\s+/g, ' ')
  const words = whole.split(' ').filter(Boolean)
  if (words.length === 0) return []
  const scored: { hit: Hit, score: number }[] = []
  const state = useParticleStore.getState()
  // The categories that draw nothing as the scene stands: their settings answer after those of what draws
  const idle = new Set(SETTINGS_CATEGORIES.filter(category => category.on && !category.on(state)).map(category => category.id as string))
  for (const run of SETTINGS_CATEGORY_RUNS) {
    for (const category of run) {
      const score = scoreOf(words, whole, category.title.toLowerCase(), '', (category.help ?? '').toLowerCase())
      if (score !== null) scored.push({ hit: { kind: 'category', id: category.id, title: category.title }, score: score - 1 })
    }
  }
  for (const row of settingIndex()) {
    const name = row.name.toLowerCase()
    const label = row.label.toLowerCase()
    const around = `${settingsCategory(row.category).title} ${row.group}`.toLowerCase()
    const hint = row.hint.toLowerCase()
    // By its full name, or by the short one its row shows, whichever answers better
    const byName = scoreOf(words, whole, name, around, hint)
    const byLabel = label === name ? null : scoreOf(words, whole, label, around, hint)
    const score = byName === null ? byLabel : byLabel === null ? byName : Math.min(byName, byLabel)
    // A setting of Fine Tuning after the ones that set the effect, one of a category that draws nothing after
    // those of what draws, one already moved before the rest, a shorter name before a longer
    if (score !== null) {
      scored.push({
        hit: { kind: 'setting', ...row },
        score: score + (row.fine ? 0.5 : 0) + (idle.has(row.category) ? 0.75 : 0) - (shiftOf(row.key, state) ? 0.25 : 0) + name.length / 100
      })
    }
  }
  for (const preset of presetChoices()) {
    const score = scoreOf(words, whole, preset.name.toLowerCase(), 'preset', preset.description.toLowerCase())
    if (score !== null) scored.push({ hit: { kind: 'preset', ...preset }, score: score + 0.3 })
  }
  for (const command of COMMANDS) {
    if (command.idle?.()) continue
    const score = scoreOf(words, whole, command.label.toLowerCase(), (command.also ?? '').toLowerCase(), '')
    if (score !== null) scored.push({ hit: { kind: 'command', command }, score: score + 0.2 })
  }
  return scored.sort((a, b) => a.score - b.score).map(entry => entry.hit)
}

const hitName = (hit: Hit) => hit.kind === 'category' ? hit.title : hit.kind === 'command' ? hit.command.label : hit.name
const hitKey = (hit: Hit) => hit.kind === 'category' ? `c:${hit.id}` : hit.kind === 'setting' ? `s:${hit.category}:${hit.key}` : hit.kind === 'preset' ? `p:${hit.id}` : `k:${hit.command.label}`

// A name with what was typed underlined in it
function Marked ({ text, query }: { text: string, query: string }) {
  const word = query.trim().toLowerCase().split(/\s+/)[0] ?? ''
  const at = word ? text.toLowerCase().indexOf(word) : -1
  if (at < 0) return <>{text}</>
  return <>{text.slice(0, at)}<span className="underline decoration-[1.5px] underline-offset-2">{text.slice(at, at + word.length)}</span>{text.slice(at + word.length)}</>
}

const SHIFT_SIGN = { up: '▴', down: '▾', moved: '▪' } as const

// What a result says at its right end: a setting its value, with the sign of the way it stands off its
// default, and where it lives; a category, a preset and a command what they are, a command its key
function HitFacts ({ hit, active }: { hit: Hit, active: boolean }) {
  const quiet = active ? 'text-carbon/75' : 'text-ink-2'
  if (hit.kind !== 'setting') {
    return (
      <span className={cn('shrink-0 truncate text-micro', quiet)}>
        {hit.kind === 'category' ? 'Category' : hit.kind === 'preset' ? 'Preset' : hit.command.keys ? `Command · ${hit.command.keys}` : 'Command'}
      </span>
    )
  }
  const state = useParticleStore.getState()
  const value = written(hit.key, (state as unknown as Record<string, unknown>)[hit.key])
  const shift = shiftOf(hit.key, state)
  return (
    <>
      {value !== '' && (
        <span data-changed={!active && shift ? shift : undefined} className={cn('row-value shrink-0 font-mono text-data tabular-nums', shift && 'font-semibold', active && 'text-carbon')}>
          {shift && <span aria-hidden="true">{`${SHIFT_SIGN[shift]} `}</span>}
          {value}
          {shift && <span className="sr-only">, changed</span>}
        </span>
      )}
      <span className={cn('w-[9.5rem] shrink-0 truncate text-right text-micro max-md:hidden', quiet)}>
        {`${settingsCategory(hit.category).title}${hit.group && hit.group !== hit.name ? ` · ${hit.group}` : ''}`}
      </span>
    </>
  )
}

// The palette: what is typed is looked for among the categories, every setting's name, group, category and
// hint, the presets and the deck's own commands, a slip of the hand forgiven, and the list under it is taken
// with the arrows and Enter: a category opens its card, a setting is shown in its card with the focus on its
// control, so the arrows move it at once, a preset is applied, a command done. A slash from anywhere comes
// here
function Palette () {
  const view = useViewport()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const found = useMemo(() => search(query), [query])
  const hits = found.slice(0, MOST_HITS)
  const open = focused && query.trim() !== ''

  const take = (hit: Hit) => {
    setQuery('')
    inputRef.current?.blur()
    if (hit.kind === 'category') useWorkspace.getState().show(hit.id, undefined, inputRef.current)
    else if (hit.kind === 'setting') revealSetting(hit.key, undefined, inputRef.current)
    else if (hit.kind === 'preset') applyPresetSaid(hit.id, hit.name, changesOf(useParticleStore.getState()).total > 0)
    else hit.command.run()
  }

  const handleKey = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const next = Math.min(Math.max(active + (event.key === 'ArrowDown' ? 1 : -1), 0), Math.max(hits.length - 1, 0))
      setActive(next)
      listRef.current?.children[next]?.scrollIntoView({ block: 'nearest' })
    } else if (event.key === 'Enter' && hits[active]) {
      event.preventDefault()
      take(hits[active])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      if (query) setQuery('')
      else event.currentTarget.blur()
    } else if (event.key === '/') {
      // The key that brings the search, pressed in it: its words picked, to type the next over them
      event.preventDefault()
      event.currentTarget.select()
    }
  }

  return (
    <div role="search" className="relative flex h-full w-60 min-w-40 shrink items-stretch border-r border-rule-strong max-md:w-auto max-md:min-w-0 max-md:flex-1">
      <label className="flex min-w-0 flex-1 items-center gap-2 pl-3 pr-2 text-ink-2 focus-within:text-ink focus-within:outline focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-ink">
        <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Find a setting, a category, a preset or a command"
          aria-expanded={open}
          aria-controls="palette-list"
          aria-activedescendant={open && hits[active] ? `palette-hit-${active}` : undefined}
          aria-keyshortcuts="/"
          autoComplete="off"
          spellCheck={false}
          data-palette=""
          // A phone's field holds the short word whole
          placeholder={view.width < 30 * view.rem ? 'Find' : 'Find a setting'}
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0) }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={handleKey}
          className="h-full min-w-0 flex-1 bg-transparent text-label text-ink placeholder:text-ink-2 [outline:none]"
        />
        {query
          ? (
            <button type="button" aria-label="Clear" tabIndex={-1} onMouseDown={event => event.preventDefault()} onClick={() => { setQuery(''); inputRef.current?.focus() }} className="flex h-6 w-6 shrink-0 items-center justify-center text-ink-2 hover:text-ink">
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )
          : <kbd aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center border border-rule-strong font-mono text-micro text-ink-2 max-md:hidden">/</kbd>}
      </label>
      {/* How many were found, told to a screen reader as the list changes */}
      <span role="status" className="sr-only">{open ? (found.length === 0 ? 'Nothing found' : `${found.length} found`) : ''}</span>
      {open && (
        <ul
          ref={listRef}
          id="palette-list"
          role="listbox"
          aria-label="Found"
          // A press in the list must not take the focus from the field before it is taken as a choice
          onMouseDown={event => event.preventDefault()}
          className="scroll-quiet absolute left-0 top-full z-[59] max-h-[min(26rem,calc(100dvh-var(--bar)-1rem))] w-[32rem] max-w-[100vw] border border-t-0 border-rule-strong bg-surface py-1"
        >
          {hits.length === 0 && <li className="px-3 py-2 text-micro text-ink-2">Nothing matches. Try a setting&apos;s name or what it does (glow, spin, trail), a preset, or a command (undo, reset, link).</li>}
          {hits.map((hit, index) => (
            <li
              key={hitKey(hit)}
              id={`palette-hit-${index}`}
              role="option"
              aria-selected={index === active}
              data-hit={hit.kind}
              title={hit.kind === 'setting' ? hit.hint : hit.kind === 'preset' ? hit.description : undefined}
              onPointerMove={() => { if (index !== active) setActive(index) }}
              onClick={() => take(hit)}
              className={cn('flex h-7 cursor-default items-center gap-3 px-3 text-label max-md:h-11', index === active ? 'bg-ink text-carbon forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:[forced-color-adjust:none]' : 'text-ink')}
            >
              <span className="min-w-0 flex-1 truncate">
                <Marked text={hitName(hit)} query={query} />
              </span>
              <HitFacts hit={hit} active={index === active} />
            </li>
          ))}
          {found.length > hits.length && (
            <li role="presentation" data-more="" className="px-3 py-1.5 text-micro text-ink-2">{`${found.length - hits.length} more: add a word to narrow them`}</li>
          )}
        </ul>
      )}
    </div>
  )
}

// ---- What is not a category

// The last step on the settings taken back, and put again (setting_history.ts): the pointer's twins of Ctrl+Z
// and Ctrl+Shift+Z. Each names the step it would act on; with none it stays in its place, dim
function History () {
  const undos = useHistory(state => state.undos)
  const redos = useHistory(state => state.redos)
  const last = undos > 0 ? lastStep() : null
  const next = redos > 0 ? nextStep() : null
  return (
    <>
      <button
        type="button"
        data-undo=""
        data-roving=""
        tabIndex={-1}
        aria-disabled={!last || undefined}
        aria-label={last ? `Undo ${stepName(last)}` : 'Undo'}
        aria-keyshortcuts="Control+Z"
        title={last ? `Undo ${stepName(last)} (Ctrl+Z)` : 'Nothing to undo (Ctrl+Z)'}
        onClick={() => { if (last) takeBack() }}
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
        aria-label={next ? `Redo ${stepName(next)}` : 'Redo'}
        aria-keyshortcuts="Control+Shift+Z"
        title={next ? `Redo ${stepName(next)} (Ctrl+Shift+Z)` : 'Nothing to redo (Ctrl+Shift+Z)'}
        onClick={() => { if (next) putAgain() }}
        className={cn(TOOL_BUTTON, QUIET, 'max-md:hidden')}
      >
        <Redo2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      </button>
    </>
  )
}

// A count beside a tool's sign: in its own place in the bar, kept while there is nothing to count, and on a
// narrow screen a small one on the sign's corner; a number only while there is something to count
function Count ({ count }: { count: number }) {
  return (
    <>
      <span aria-hidden="true" className="w-[3ch] text-left font-mono text-micro tabular-nums max-md:hidden">{count > 0 ? count : ''}</span>
      {count > 0 && (
        <span aria-hidden="true" className="absolute right-0.5 top-1 hidden min-w-4 rounded-full bg-ink px-1 text-center font-mono text-[0.625rem] font-semibold leading-4 text-carbon max-md:block">{count}</span>
      )}
    </>
  )
}

function ChangedButton ({ named }: { named: boolean }) {
  const count = useParticleStore(state => changesOf(state).total)
  const shown = useCardShown(CHANGED_CARD)
  return (
    <button
      type="button"
      data-roving=""
      data-changed-button=""
      tabIndex={-1}
      aria-expanded={shown}
      aria-label={`Changed: ${count} ${count === 1 ? 'setting' : 'settings'} off the defaults`}
      title="What stands off its default"
      onClick={event => toggleCard(CHANGED_CARD, event.currentTarget)}
      className={NAMED_BUTTON}
    >
      <ListRestart aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      {named && <span className="max-md:hidden">Changed</span>}
      <Count count={count} />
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
        useWorkspace.getState().pin(key)
      }}
      className={cn(NAMED_BUTTON, carrying && 'outline-dashed outline-1 -outline-offset-2 outline-ink', over && 'bg-ink/25 text-ink')}
    >
      <Bookmark aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      {named && <span className="max-md:hidden">Bench</span>}
      <Count count={count} />
    </button>
  )
}

function Help () {
  const open = useWorkspace(state => state.controls)
  return (
    <button
      type="button"
      data-roving=""
      data-help=""
      tabIndex={-1}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label="Mouse, touch and keys"
      aria-keyshortcuts="?"
      title="Mouse, touch and keys (?)"
      onClick={() => useWorkspace.getState().setControls(true)}
      className={cn(TOOL_BUTTON, 'max-md:hidden')}
    >
      <CircleHelp aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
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
    <button type="button" data-roving="" tabIndex={-1} onClick={() => { void toggleFullscreen() }} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} className={TOOL_BUTTON}>
      {isFullscreen ? <Minimize aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} /> : <Maximize aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />}
    </button>
  )
}

// The measured frame rate while FPS Counter is on, in the room between the families and the tools: no button
// moves as it comes and goes, and no empty place is kept for it
function SceneFps () {
  const shown = useParticleStore(state => state.fpsCounter)
  return shown ? <MeasuredFps className="shrink-0 text-ink" /> : null
}

// The preset in use, as a document's name stands in its window's bar, with a word once the setup was changed
// from it; a press opens the presets, where it is saved. Looking round changes no setup. It asks the bar for
// its least width alone and grows to its name where there is room, so a long name folds nothing
function PresetInUse () {
  const { name, changed } = usePresetInUse()
  const shown = useCardShown('presets')
  return (
    <button
      type="button"
      data-preset-in-use=""
      aria-expanded={shown}
      aria-label={`Preset in use: ${name}${changed ? ', changed' : ''}. Open the presets`}
      title={changed ? `${name}, changed since it was applied: the presets save it` : `The preset in use: ${name}`}
      onClick={event => useWorkspace.getState().show('presets', event.currentTarget.getBoundingClientRect().left, event.currentTarget)}
      className="flex h-6 w-0 min-w-[4.5rem] max-w-max grow items-center gap-1.5 px-1.5 text-micro text-ink-2 transition-colors duration-100 hover:text-ink"
    >
      <span className="truncate font-medium text-ink">{name}</span>
      {changed && <span className="shrink-0">· changed</span>}
    </button>
  )
}

// The preset on show in place of the viewer's settings (compare of setting_history.ts): said for as long as
// it shows, with the way back
function Comparing () {
  const preset = useHistory(state => state.comparing)
  if (!preset) return null
  return (
    <button type="button" data-comparing="" onClick={compare} title="Bring your settings back (\)" className="flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap border border-ink px-2 text-micro font-medium text-ink">
      <span>{`Showing ${preset} as saved`}</span>
      <kbd aria-hidden="true" className="font-mono">\</kbd>
    </button>
  )
}

// The deck's own menu: what is done to the deck as a whole and has no button of its own, each with its key.
// Under 768 px, where undo, redo and the sheet of controls leave the bar, they stand here
function DeckMenu () {
  const narrow = useNarrow()
  // Drawn again when what an item waits for changes
  useWorkspace(state => `${state.open.length},${state.pinned.length},${state.benchBefore.length},${state.peek !== null},${state.list !== null},${state.cardsBefore !== null}`)
  useHistory(state => state.undos + state.redos)
  const last = lastStep()
  const next = nextStep()
  const item = (label: string, more: Partial<MenuItem> = {}): MenuItem => {
    const command = COMMANDS.find(entry => entry.label === label)
    return { label: command?.keys ? `${label}  (${command.keys})` : label, disabled: command?.idle?.() ?? false, onSelect: () => command?.run(), ...more }
  }
  // The menu holds what can be done as the deck stands: an item with nothing to act on (no step to take
  // back, no card to close, an empty Bench) is left out, and a group with none left takes its rule with it
  const groups: MenuItem[][] = [
    narrow
      ? [
        { label: last ? `Undo ${stepName(last)}  (Ctrl+Z)` : 'Undo  (Ctrl+Z)', disabled: !last, onSelect: takeBack },
        { label: next ? `Redo ${stepName(next)}  (Ctrl+Shift+Z)` : 'Redo  (Ctrl+Shift+Z)', disabled: !next, onSelect: putAgain }
      ]
      : [],
    [item('Compare with the preset in use'), ...(narrow ? [item('Mouse, touch and keys')] : []), item('Hide the interface')],
    [item('Close every card'), item('Put the cards back'), useWorkspace.getState().benchBefore.length > 0 ? item('Put the Bench back') : item('Empty the Bench')]
  ]
  const items = groups.map(group => group.filter(entry => !entry.disabled)).filter(group => group.length > 0)
    .flatMap((group, index) => group.map((entry, at): MenuItem => ({ ...entry, rule: index > 0 && at === 0 })))
  return (
    <PopMenu label="The deck" items={items} className={TOOL_BUTTON} roving>
      <Ellipsis aria-hidden="true" className="h-4 w-4" />
    </PopMenu>
  )
}

// How much of itself the bar shows: everything; the tools without their names; the families in one list,
// which gives the tools' names and the preset's their room back; that list and the tools without their names
type Fold = 0 | 1 | 2 | 3
const MOST_FOLDED = 3

// What the bar shows is what fits: it is drawn in full, and when its own content is wider than it, it folds a
// step and remembers how wide that content was, to unfold when it has that room again. The text's size, the
// window and a count that grows all go through the one measure
function useFold (ref: RefObject<HTMLElement | null>, holds: string) {
  const [fold, setFold] = useState<Fold>(0)
  // The width each fold was left for, written as the bar folds a step
  const needs = useRef<[number, number, number]>([0, 0, 0])
  // The text's size the bar was last measured at
  const measured = useRef(0)
  const view = useViewport()
  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    // The text's size changed: every width remembered is stale, and the bar is measured in full again, each
    // fold it then takes writing its width anew
    if (measured.current !== view.rem) {
      measured.current = view.rem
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

// With a film on show and its panel open the scene's settings are not at hand: the bar is its right end
// alone, over the film's corner, as small as it can be
function Bar ({ whole }: { whole: boolean }) {
  const ref = useRef<HTMLElement>(null)
  const tools = useRef<HTMLDivElement>(null)
  // What stands in the room between the families and the tools and cannot be cut short: the bar folds for it
  const comparing = useHistory(state => state.comparing)
  const fps = useParticleStore(state => state.fpsCounter)
  const fold = useFold(ref, `${comparing ?? ''} ${fps}`)
  const roving = useRoving(tools)
  const named = fold === 0 || fold === 2
  // A film on show has its own full screen, of its stage, in its transport: the page's leaves the bar then
  const filmLoaded = useFilmStore(state => state.entry !== null)
  const filmNote = useFilmStore(state => state.open && state.tweaking)
  return (
    <header
      ref={ref}
      data-deck-bar=""
      data-fold={fold}
      className={cn(
        'fixed right-0 top-0 z-[60] flex h-[var(--bar)] items-stretch border-b border-rule-strong bg-surface',
        whole ? 'left-0' : 'border-l'
      )}
    >
      {whole && (
        <>
          <Palette />
          <nav aria-label="Settings" className="relative flex h-full shrink-0 items-stretch">
            {fold >= 2 ? <AllFamilies /> : <Families />}
          </nav>
          {/* The film the deck stands for, the preset on show in place of the settings, and the room between
              the families and the bar's right end. It is never narrower than what it holds, which would lie
              over the families unseen by the bar's measure; a film's title alone is cut short to fit */}
          <div className={cn('flex flex-1 items-center justify-end gap-2 px-2 max-md:hidden', filmNote && 'min-w-0')}>
            <SceneFps />
            {/* Folded to its marks the bar has no room for a name: the Presets row of the menu says it */}
            {comparing ? <Comparing /> : fold < MOST_FOLDED && <PresetInUse />}
            <FilmSettingsNote />
          </div>
        </>
      )}
      <div
        ref={tools}
        role="toolbar"
        aria-label="The scene and the deck"
        onFocusCapture={roving.onFocusCapture}
        onKeyDown={roving.onKeyDown}
        className={cn('flex shrink-0 items-stretch divide-x divide-rule-strong', whole && 'border-l border-rule-strong')}
      >
        {whole && <History />}
        {whole && <ChangedButton named={named} />}
        {whole && <BenchButton named={named} />}
        <FilmToggle className={cn(NAMED_BUTTON, 'whitespace-nowrap')} named={whole && named} />
        {whole && <Help />}
        {(whole || !filmLoaded) && <Fullscreen />}
        {whole && <DeckMenu />}
      </div>
    </header>
  )
}

export default memo(Bar)
