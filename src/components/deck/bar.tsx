import { memo, useEffect, useMemo, useRef, useState, type DragEvent as ReactDragEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Ellipsis, ListRestart, Maximize, Menu, Minimize, Pin, Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { SETTINGS_CATEGORY_RUNS, settingsCategory, type SettingsCategory } from '../../lib/settings_categories'
import { fullscreenTarget } from '../../lib/film_page'
import { useParticleStore, type ParticleState } from '../../store/particle_store'
import { changesOf } from '../../store/setting_changes'
import { BENCH_CARD, CHANGED_CARD, COLUMN_REM, SETTING_DRAG_TYPE, useWorkspace, type CardId } from '../../store/workspace_store'
import { MeasuredFps } from '../controls/frame_rate_control'
import { PopMenu, type MenuItem } from '../controls/pop_menu'
import { SettingsSwitch } from '../controls/settings_section'
import { FilmSettingsNote, FilmToggle } from '../mode_shell'
import { revealSetting, settingIndex, switchOf, type Found } from './hosts'

// The bar: the one line the deck is worked from, along the top of the scene. At its left the palette finds
// any setting or category by what is typed; then the families of categories, each a menu of its categories
// with what draws and what was moved; at its right what is not a category: the list of what stands off its
// defaults, the Bench, the films, full screen. Nothing in it moves: a count has its width whether or not it
// shows a number

// The families the categories come in (SETTINGS_CATEGORY_RUNS), named for the bar
const FAMILIES = ['View', 'Particles', 'Bodies', 'Events', 'Sheet', 'Sky', 'Finish']

const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
const BAR_BUTTON = cn(
  'flex h-full items-center gap-1.5 px-2.5 text-label text-ink-2 transition-colors duration-100 hover:bg-ink/10 hover:text-ink',
  'focus-visible:-outline-offset-2 aria-expanded:bg-ink aria-expanded:text-carbon aria-expanded:focus-visible:outline-carbon',
  'forced-colors:aria-expanded:bg-[Highlight] forced-colors:aria-expanded:text-[HighlightText]'
)
const TOOL_BUTTON = cn(BAR_BUTTON, 'w-10 justify-center px-0 max-md:w-11')

// Shows a card under what opened it, or puts it away if it is the one on show
function toggleCard (id: CardId, x: number) {
  const { peek, open, show, close } = useWorkspace.getState()
  if (peek?.id === id || open.includes(id)) close(id)
  else show(id, x)
}

const useCardShown = (id: CardId) => useWorkspace(state => state.peek?.id === id || state.open.includes(id))

// ---- The families' menus

function MenuRow ({ category, onOpen }: { category: SettingsCategory, onOpen: (id: string) => void }) {
  const { id, title, icon: Icon, on } = category
  const drawing = useParticleStore(state => (on ? on(state) : null))
  const changed = useParticleStore(state => changesOf(state).byCategory[id] ?? 0)
  const shown = useCardShown(id)
  const field = switchOf(id)
  const value = useParticleStore(state => (field ? state[field] : false))
  return (
    <li role="none" className="flex h-7 items-stretch max-md:h-11">
      <button
        type="button"
        role="menuitem"
        data-menu-item=""
        onClick={() => onOpen(id)}
        className={cn(
          'flex min-w-0 flex-1 items-center gap-2 pl-2.5 pr-1 text-left text-label transition-colors duration-100 hover:bg-ink/10 focus-visible:-outline-offset-2',
          drawing === false ? 'text-ink-3' : 'text-ink'
        )}
      >
        <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
        <span className="min-w-0 flex-1 truncate">{title}</span>
        {/* Open already: a mark, so the menu says which cards stand */}
        {shown && <span aria-hidden="true" className="h-1 w-1 shrink-0 bg-ink" />}
        <span aria-hidden="true" className="w-[2ch] shrink-0 text-right font-mono text-micro tabular-nums text-ink-2">{changed > 0 ? changed : ''}</span>
        <span className="sr-only">{`${drawing === false ? ', off' : ''}${changed > 0 ? `, ${changed} changed` : ''}`}</span>
      </button>
      <span className="flex w-10 shrink-0 items-center justify-center">
        {field && <SettingsSwitch on={value} onToggle={() => useParticleStore.setState({ [field]: !value } as Partial<ParticleState>)} label={title} />}
      </span>
    </li>
  )
}

function FamilyTitle ({ index, open, onToggle, onEnter }: { index: number, open: boolean, onToggle: () => void, onEnter: () => void }) {
  const run = SETTINGS_CATEGORY_RUNS[index]
  const changed = useParticleStore(state => run.reduce((sum, category) => sum + (changesOf(state).byCategory[category.id] ?? 0), 0))
  return (
    <button
      type="button"
      data-family={index}
      aria-haspopup="menu"
      aria-expanded={open}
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

// The families side by side; one opens its menu under its name, and with one open the pointer moving along
// the bar opens the next, as a menu bar does. The arrows move along the bar and down the menu
function Families () {
  const [open, setOpen] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (open === null) return
    const handlePress = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(null) }
    window.addEventListener('pointerdown', handlePress, true)
    return () => window.removeEventListener('pointerdown', handlePress, true)
  }, [open])

  const title = (index: number) => ref.current?.querySelector<HTMLElement>(`[data-family="${index}"]`)
  const handleKey = (event: ReactKeyboardEvent) => {
    const target = event.target as HTMLElement
    const family = Number(target.closest<HTMLElement>('[data-family-column]')?.dataset.familyColumn ?? -1)
    if (family < 0) return
    const items = [...(target.closest('[data-family-column]')?.querySelectorAll<HTMLElement>('[data-menu-item]') ?? [])]
    const at = items.indexOf(target)
    const step = (to: number) => { event.preventDefault(); const next = (to + FAMILIES.length) % FAMILIES.length; if (open !== null) setOpen(next); title(next)?.focus() }
    if (event.key === 'ArrowRight') step(family + 1)
    else if (event.key === 'ArrowLeft') step(family - 1)
    else if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (open !== family) setOpen(family)
      // The menu's rows stand once it has opened
      requestAnimationFrame(() => {
        const rows = [...(ref.current?.querySelectorAll<HTMLElement>(`[data-family-column="${family}"] [data-menu-item]`) ?? [])]
        rows[Math.min(at + 1, rows.length - 1)]?.focus()
      })
    } else if (event.key === 'ArrowUp' && at >= 0) {
      event.preventDefault()
      if (at === 0) title(family)?.focus()
      else items[at - 1]?.focus()
    } else if (event.key === 'Escape' && open !== null) {
      event.preventDefault()
      event.stopPropagation()
      setOpen(null)
      title(family)?.focus()
    }
  }

  return (
    <div ref={ref} role="menubar" aria-label="Categories" onKeyDown={handleKey} className="flex h-full items-stretch max-lg:hidden">
      {SETTINGS_CATEGORY_RUNS.map((run, index) => (
        <div key={index} data-family-column={index} className="relative flex h-full items-stretch">
          <FamilyTitle index={index} open={open === index} onToggle={() => setOpen(open === index ? null : index)} onEnter={() => { if (open !== null) setOpen(index) }} />
          {open === index && (
            <ul role="menu" aria-label={FAMILIES[index]} className="absolute left-0 top-full z-[59] w-64 border border-t-0 border-rule-strong bg-surface py-1">
              {run.map(category => (
                <MenuRow
                  key={category.id}
                  category={category}
                  onOpen={(id) => {
                    setOpen(null)
                    useWorkspace.getState().show(id)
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

// Every family in one list, for a bar too narrow to name them side by side
function AllFamilies () {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const handlePress = (event: PointerEvent) => { if (!ref.current?.contains(event.target as Node)) setOpen(false) }
    const handleKey = (event: KeyboardEvent) => { if (event.key === 'Escape') { event.stopPropagation(); setOpen(false) } }
    window.addEventListener('pointerdown', handlePress, true)
    window.addEventListener('keydown', handleKey, true)
    return () => {
      window.removeEventListener('pointerdown', handlePress, true)
      window.removeEventListener('keydown', handleKey, true)
    }
  }, [open])
  return (
    <div ref={ref} className="flex h-full items-stretch lg:hidden">
      <button type="button" aria-haspopup="menu" aria-expanded={open} aria-label="Categories" title="Categories" onClick={() => setOpen(!open)} className={TOOL_BUTTON}>
        <Menu aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      </button>
      {open && (
        <div role="menu" aria-label="Categories" className="scroll-quiet fixed inset-x-0 top-[var(--bar)] z-[59] max-h-[calc(100dvh-var(--bar))] border-b border-rule-strong bg-surface pb-2 sm:left-auto sm:w-72 sm:border-l">
          {SETTINGS_CATEGORY_RUNS.map((run, index) => (
            <div key={index}>
              <h3 className="flex h-7 items-end px-2.5 text-micro font-medium text-ink-3">{FAMILIES[index]}</h3>
              <ul role="none">
                {run.map(category => <MenuRow key={category.id} category={category} onOpen={(id) => { setOpen(false); useWorkspace.getState().show(id) }} />)}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// ---- The palette

type Hit = { kind: 'category', id: string, title: string } | ({ kind: 'setting' } & Found)

// How well a text answers one word of what was typed: its start best, a word's start next, anywhere last
function fit (text: string, word: string) {
  const at = text.indexOf(word)
  if (at < 0) return -1
  return at === 0 ? 0 : text[at - 1] === ' ' ? 1 : 2
}

function search (query: string): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const scored: { hit: Hit, score: number }[] = []
  for (const run of SETTINGS_CATEGORY_RUNS) {
    for (const category of run) {
      const name = category.title.toLowerCase()
      const fits: number[] = words.map(word => fit(name, word))
      if (fits.every(found => found >= 0)) scored.push({ hit: { kind: 'category', id: category.id, title: category.title }, score: fits.reduce((sum, found) => sum + found, 0) - 1 })
    }
  }
  for (const row of settingIndex()) {
    const name = row.name.toLowerCase()
    const around = `${settingsCategory(row.category).title} ${row.group}`.toLowerCase()
    const hint = row.hint.toLowerCase()
    let score = 0
    for (const word of words) {
      const inName = fit(name, word)
      if (inName >= 0) score += inName
      else if (around.includes(word)) score += 4
      else if (hint.includes(word)) score += 6
      else { score = -1; break }
    }
    if (score >= 0) scored.push({ hit: { kind: 'setting', ...row }, score: score + name.length / 100 })
  }
  return scored.sort((a, b) => a.score - b.score).slice(0, 40).map(entry => entry.hit)
}

// A name with what was typed underlined in it
function Marked ({ text, query }: { text: string, query: string }) {
  const word = query.trim().toLowerCase().split(/\s+/)[0] ?? ''
  const at = word ? text.toLowerCase().indexOf(word) : -1
  if (at < 0) return <>{text}</>
  return <>{text.slice(0, at)}<span className="underline decoration-[1.5px] underline-offset-2">{text.slice(at, at + word.length)}</span>{text.slice(at + word.length)}</>
}

// The palette: what is typed is looked for among the categories' names and every setting's name, group,
// category and hint, and the list under it is taken with the arrows and Enter: a category opens its card, a
// setting is shown in its card with the focus on its control, so the arrows move it at once. A slash from
// anywhere comes here
function Palette () {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLUListElement>(null)
  const hits = useMemo(() => search(query), [query])
  const open = focused && query.trim() !== ''

  const take = (hit: Hit) => {
    setQuery('')
    inputRef.current?.blur()
    if (hit.kind === 'category') useWorkspace.getState().show(hit.id)
    else revealSetting(hit.key)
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
    }
  }

  return (
    <div className="relative flex h-full w-60 shrink items-stretch border-r border-rule-strong max-md:w-auto max-md:min-w-0 max-md:flex-1">
      <label className="flex min-w-0 flex-1 items-center gap-2 pl-3 pr-2 text-ink-3 focus-within:text-ink">
        <Search aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
        <input
          ref={inputRef}
          type="text"
          role="combobox"
          aria-label="Find a setting or a category"
          aria-expanded={open}
          aria-controls="palette-list"
          aria-activedescendant={open && hits[active] ? `palette-hit-${active}` : undefined}
          aria-keyshortcuts="/"
          autoComplete="off"
          spellCheck={false}
          data-palette=""
          placeholder="Find a setting"
          value={query}
          onChange={(event) => { setQuery(event.target.value); setActive(0) }}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onKeyDown={handleKey}
          className="h-full min-w-0 flex-1 bg-transparent text-label text-ink placeholder:text-ink-3 [outline:none]"
        />
        {query
          ? (
            <button type="button" aria-label="Clear" tabIndex={-1} onMouseDown={event => event.preventDefault()} onClick={() => { setQuery(''); inputRef.current?.focus() }} className="flex h-6 w-6 shrink-0 items-center justify-center text-ink-3 hover:text-ink">
              <X aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          )
          : <kbd aria-hidden="true" className="flex h-5 w-5 shrink-0 items-center justify-center border border-rule-strong font-mono text-micro text-ink-3 max-md:hidden">/</kbd>}
      </label>
      {open && (
        <ul
          ref={listRef}
          id="palette-list"
          role="listbox"
          aria-label="Found"
          // A press in the list must not take the focus from the field before it is taken as a choice
          onMouseDown={event => event.preventDefault()}
          className="scroll-quiet absolute left-0 top-full z-[59] max-h-[min(26rem,calc(100dvh-var(--bar)-1rem))] w-[22rem] max-w-[100vw] border border-t-0 border-rule-strong bg-surface py-1"
        >
          {hits.length === 0 && <li className="px-3 py-2 text-micro text-ink-3">No setting or category matches. Try a name or what it does: glow, spin, trail.</li>}
          {hits.map((hit, index) => (
            <li
              key={hit.kind === 'category' ? `c:${hit.id}` : `${hit.category}:${hit.key}`}
              id={`palette-hit-${index}`}
              role="option"
              aria-selected={index === active}
              onPointerMove={() => { if (index !== active) setActive(index) }}
              onClick={() => take(hit)}
              className={cn('flex h-7 cursor-default items-center gap-2 px-3 text-label max-md:h-11', index === active ? 'bg-ink text-carbon' : 'text-ink')}
            >
              <span className="min-w-0 flex-1 truncate">
                <Marked text={hit.kind === 'category' ? hit.title : hit.name} query={query} />
              </span>
              <span className={cn('shrink-0 truncate text-micro', index === active ? 'text-carbon/70' : 'text-ink-3')}>
                {hit.kind === 'category' ? 'Category' : `${settingsCategory(hit.category).title}${hit.group && hit.group !== hit.name ? ` · ${hit.group}` : ''}`}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

// ---- What is not a category

function ChangedButton () {
  const count = useParticleStore(state => changesOf(state).total)
  const shown = useCardShown(CHANGED_CARD)
  return (
    <button
      type="button"
      aria-expanded={shown}
      aria-label={`Changed: ${count} ${count === 1 ? 'setting' : 'settings'} off the defaults`}
      title="What stands off its default"
      onClick={event => toggleCard(CHANGED_CARD, event.currentTarget.getBoundingClientRect().right - COLUMN_REM * remPx())}
      className={cn(BAR_BUTTON, 'max-md:w-11 max-md:justify-center max-md:px-0')}
    >
      <ListRestart aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      <span aria-hidden="true" className="w-[3ch] text-left font-mono text-micro tabular-nums max-md:hidden">{count}</span>
    </button>
  )
}

const carriesSetting = (event: ReactDragEvent) => event.dataTransfer.types.includes(SETTING_DRAG_TYPE)

// The Bench's button: it shows and puts away the Bench, and takes a setting carried by its row's grip, so one
// can be pinned while the Bench is away
function BenchButton () {
  const count = useWorkspace(state => state.pinned.length)
  const carrying = useWorkspace(state => state.carrying !== null)
  const shown = useCardShown(BENCH_CARD)
  const [over, setOver] = useState(false)
  return (
    <button
      type="button"
      aria-expanded={shown}
      aria-label={`Bench: ${count} pinned`}
      title={carrying ? 'Drop to pin to the Bench' : 'Bench: the settings you pinned'}
      onClick={event => toggleCard(BENCH_CARD, event.currentTarget.getBoundingClientRect().right - COLUMN_REM * remPx())}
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
      className={cn(BAR_BUTTON, 'max-md:w-11 max-md:justify-center max-md:px-0', carrying && 'outline-dashed outline-1 -outline-offset-2 outline-ink', over && 'bg-ink/25 text-ink')}
    >
      <Pin aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />
      <span aria-hidden="true" className="w-[3ch] text-left font-mono text-micro tabular-nums max-md:hidden">{count}</span>
    </button>
  )
}

function Fullscreen () {
  const [isFullscreen, setIsFullscreen] = useState(false)
  // The fullscreenchange listener below follows the result, Esc and the browser's own exit included
  const toggle = async () => {
    try {
      if (!document.fullscreenElement) await fullscreenTarget().requestFullscreen()
      else await document.exitFullscreen()
    } catch (error) {
      console.warn('Fullscreen toggle failed:', error)
    }
  }
  useEffect(() => {
    const handleChange = () => setIsFullscreen(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', handleChange)
    return () => document.removeEventListener('fullscreenchange', handleChange)
  }, [])
  return (
    <button type="button" onClick={toggle} aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'} title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'} className={TOOL_BUTTON}>
      {isFullscreen ? <Minimize aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} /> : <Maximize aria-hidden="true" className="h-4 w-4" strokeWidth={1.75} />}
    </button>
  )
}

// The measured frame rate while FPS Counter is on. Its place is kept while it is off, so no button moves
function SceneFps () {
  const shown = useParticleStore(state => state.fpsCounter)
  return <div className="flex h-full w-[4.75rem] items-center justify-center max-md:hidden">{shown && <MeasuredFps className="text-ink" />}</div>
}

function DeckMenu () {
  const kept = useWorkspace(state => state.open.length)
  const pinned = useWorkspace(state => state.pinned.length)
  const items: MenuItem[] = [
    { label: 'Close every card', disabled: kept === 0, onSelect: () => useWorkspace.getState().resetLayout() },
    { label: 'Unpin every setting', danger: true, rule: true, disabled: pinned === 0, onSelect: () => useWorkspace.setState({ pinned: [] }) }
  ]
  return (
    <PopMenu label="The deck" items={items} className={TOOL_BUTTON}>
      <Ellipsis aria-hidden="true" className="h-4 w-4" />
    </PopMenu>
  )
}

// With a film on show and its panel open the scene's settings are not at hand: the bar is its right end
// alone, over the film's corner, as small as it can be
function Bar ({ whole }: { whole: boolean }) {
  return (
    <header
      data-deck-bar=""
      className={cn(
        'fixed right-0 top-0 z-[60] flex h-[var(--bar)] items-stretch border-b border-rule-strong bg-surface',
        whole ? 'left-0' : 'border-l'
      )}
    >
      {whole && (
        <>
          <Palette />
          <Families />
          <AllFamilies />
          {/* The film the deck stands for, and the room between the families and the bar's right end */}
          <div className="flex min-w-0 flex-1 items-center justify-end max-md:hidden"><FilmSettingsNote /></div>
        </>
      )}
      <div role="group" aria-label="Scene controls" className={cn('flex items-stretch divide-x divide-rule-strong', whole && 'border-l border-rule-strong')}>
        {whole && <SceneFps />}
        {whole && <ChangedButton />}
        {whole && <BenchButton />}
        <FilmToggle className={TOOL_BUTTON} />
        <Fullscreen />
        {whole && <DeckMenu />}
      </div>
    </header>
  )
}

export default memo(Bar)
