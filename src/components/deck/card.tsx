import { memo, useLayoutEffect, useRef, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { ChevronDown, ChevronUp, Ellipsis, Pin, PinOff, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useParticleStore } from '../../store/particle_store'
import { changesOf } from '../../store/setting_changes'
import {
  BAR_REM, BENCH_CARD, CHANGED_CARD, COLUMN_REM, MOST_COLUMNS, useWorkspace, type CardId, type Carried
} from '../../store/workspace_store'
import { PopMenu, type MenuItem } from '../controls/pop_menu'
import Bench from './bench'
import { sortOf } from './cards'
import ChangedList from './changed_list'
import { hostOf } from './hosts'

// A card of the deck: one category of settings, the list of what stands off its defaults, or the Bench. It is
// as wide as its columns of rows and as tall as what it holds, up to the window, so it never stands half
// empty. Opened from the bar it is a peek under the bar, which the next one opened replaces; kept, it floats
// where it was put or stands in the stack along an edge, and outlasts a reload. Dragged by its header it is
// picked up, and let go near an edge it joins that edge's stack at the place the line shows; its menu does
// the same for the keyboard. A category's rows are not built here: the card takes in the element they were
// built into with the page (hosts.ts) and gives it back

// How near an edge a carried card joins its stack, a header's press is a drag once it moves this far, and a
// card's margin from the window's edges, CSS pixels
const DOCK_REACH = 96
const SLOP = 5
const MARGIN = 8

const remPx = () => parseFloat(getComputedStyle(document.documentElement).fontSize) || 16

export type CardMode = 'peek' | 'float' | 'stack' | 'sheet'

// Where a carried card would stand in an edge's stack: before the first card whose middle lies under the
// pointer, the end otherwise; and how far down the window that is, for the line that shows it
function landing (zone: 'left' | 'right', clientY: number, id: CardId) {
  const cards = [...document.querySelectorAll<HTMLElement>(`[data-stack="${zone}"] [data-card]`)].filter(card => card.dataset.card !== id)
  for (const card of cards) {
    const rect = card.getBoundingClientRect()
    if (clientY < rect.top + rect.height / 2) return { before: card.dataset.card ?? null, line: rect.top }
  }
  const last = cards[cards.length - 1]?.getBoundingClientRect()
  return { before: null, line: last ? last.bottom : BAR_REM * remPx() }
}

// How many columns keep a category's card short: its rows at their height against half the window's, no more
// than the window is wide for
function columnsFor (id: CardId) {
  const rows = hostOf(id).querySelectorAll('[data-setting-key]').length
  const tall = rows * 1.625 * remPx()
  const fit = Math.max(1, Math.floor((window.innerWidth - 2 * MARGIN) / (COLUMN_REM * remPx())))
  return Math.min(Math.max(1, Math.ceil(tall / (window.innerHeight * 0.5))), MOST_COLUMNS, fit)
}

// A category's rows, taken in while the card shows them
function CategoryRows ({ id }: { id: CardId }) {
  const ref = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const host = hostOf(id)
    ref.current?.appendChild(host)
    return () => { host.remove() }
  }, [id])
  return <div ref={ref} />
}

// How many of a card's settings stand off their defaults, beside its name: the one thing a rolled card says
function CardCount ({ id }: { id: CardId }) {
  const count = useParticleStore(state => id === CHANGED_CARD ? changesOf(state).total : id === BENCH_CARD ? 0 : changesOf(state).byCategory[id] ?? 0)
  const pinned = useWorkspace(state => state.pinned.length)
  const shown = id === BENCH_CARD ? pinned : count
  return <span aria-hidden="true" className="w-[3ch] shrink-0 text-right font-mono text-micro tabular-nums text-ink-2">{shown > 0 ? shown : ''}</span>
}

const HEAD_BUTTON = 'flex h-6 w-6 shrink-0 items-center justify-center text-ink-3 transition-colors duration-100 hover:bg-ink/10 hover:text-ink max-md:h-11 max-md:w-9'

function Card ({ id, mode }: { id: CardId, mode: CardMode }) {
  const place = useWorkspace(state => state.places[id])
  const peekX = useWorkspace(state => (state.peek?.id === id ? state.peek.x : 0))
  const carried = useWorkspace(state => (state.carried?.id === id ? state.carried : null))
  // The stacks a peek stands clear of, so the card just opened covers none that are kept
  const stackLeft = useWorkspace(state => state.open.some(entry => entry !== id && state.places[entry]?.dock === 'left'))
  const stackRight = useWorkspace(state => state.open.some(entry => entry !== id && state.places[entry]?.dock === 'right'))
  const ref = useRef<HTMLElement>(null)
  const { title, icon: Icon, category } = sortOf(id)
  const rolled = mode !== 'peek' && mode !== 'sheet' && !carried && (place?.rolled ?? false)
  const floats = mode === 'peek' || mode === 'float' || carried !== null
  const columns = !floats || !category ? 1 : place?.columns || columnsFor(id)
  const width = columns * COLUMN_REM * remPx()

  const startMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (mode === 'sheet' || event.button !== 0 || (event.target as Element).closest('button')) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const grab = { x: event.clientX - rect.left, y: event.clientY - rect.top }
    const from = { x: event.clientX, y: event.clientY }
    const bar = BAR_REM * remPx()
    let moved = false
    const at = (pointer: PointerEvent): Carried => {
      const zone = pointer.clientX < DOCK_REACH ? 'left' : pointer.clientX > window.innerWidth - DOCK_REACH ? 'right' : null
      return {
        id,
        x: Math.min(Math.max(pointer.clientX - grab.x, MARGIN - rect.width + 96), window.innerWidth - 96),
        y: Math.min(Math.max(pointer.clientY - grab.y, bar), window.innerHeight - 32),
        zone,
        ...(zone ? landing(zone, pointer.clientY, id) : { before: null, line: 0 })
      }
    }
    const stop = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleCancel)
      window.removeEventListener('keydown', handleKey, true)
      useWorkspace.getState().setCarried(null)
    }
    const handleMove = (move: PointerEvent) => {
      if (!moved && Math.hypot(move.clientX - from.x, move.clientY - from.y) < SLOP) return
      moved = true
      useWorkspace.getState().setCarried(at(move))
    }
    const handleUp = (up: PointerEvent) => {
      const landed = moved ? at(up) : null
      stop()
      if (!landed) return
      if (landed.zone) useWorkspace.getState().keep(id, { dock: landed.zone, rolled: false }, landed.before)
      else useWorkspace.getState().keep(id, { dock: 'float', x: landed.x, y: landed.y })
    }
    const handleCancel = () => stop()
    // Escape takes a carried card back where it was
    const handleKey = (key: KeyboardEvent) => {
      if (key.key !== 'Escape') return
      key.preventDefault()
      key.stopPropagation()
      stop()
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleCancel)
    window.addEventListener('keydown', handleKey, true)
  }

  const { keep, close } = useWorkspace.getState()
  const kept = mode === 'float' || mode === 'stack'
  const columnWords = ['As many as keep it short', 'One column', 'Two columns', 'Three columns', 'Four columns']
  const items: MenuItem[] = [
    { label: 'Dock left', checked: kept && place?.dock === 'left', onSelect: () => keep(id, { dock: 'left', rolled: false }, null) },
    { label: 'Dock right', checked: kept && place?.dock === 'right', onSelect: () => keep(id, { dock: 'right', rolled: false }, null) },
    { label: 'Float', checked: kept && place?.dock === 'float', onSelect: () => keep(id, { dock: 'float' }) },
    ...(category
      ? columnWords.map((label, index): MenuItem => ({
        label, checked: (place?.columns ?? 0) === index, rule: index === 0, disabled: mode === 'stack', onSelect: () => keep(id, { columns: index })
      }))
      : []),
    { label: `Close ${title}`, rule: true, onSelect: () => close(id) }
  ]

  // Kept inside the window wherever it was put and however the window changed since
  const top = BAR_REM * remPx() + MARGIN
  const stack = COLUMN_REM * remPx()
  const least = MARGIN + (mode === 'peek' && stackLeft ? stack : 0)
  const most = window.innerWidth - width - MARGIN - (mode === 'peek' && stackRight ? stack : 0)
  const left = (x: number) => Math.min(Math.max(x, least), Math.max(least, most))
  const y = carried ? carried.y : mode === 'float' ? Math.min(Math.max(place?.y ?? top, BAR_REM * remPx()), window.innerHeight - 40) : top
  const style: CSSProperties = mode === 'sheet'
    ? { ['--pane-columns' as string]: 1 }
    : {
      ['--pane-columns' as string]: columns,
      ...(floats
        ? { width, left: carried ? carried.x : left(mode === 'float' ? place?.x ?? MARGIN : peekX), top: y, maxHeight: `calc(100dvh - ${y + MARGIN}px)` }
        : {})
    }

  let body: ReactNode
  if (id === CHANGED_CARD) body = <ChangedList />
  else if (id === BENCH_CARD) body = <Bench />
  else body = <CategoryRows id={id} />

  return (
    <section
      ref={ref}
      role={mode === 'peek' ? 'dialog' : 'region'}
      aria-label={title}
      tabIndex={-1}
      data-card={id}
      data-card-mode={carried ? 'carried' : mode}
      style={style}
      className={cn(
        'flex min-h-0 flex-col bg-surface text-ink [outline:none]',
        floats && 'card-in fixed border border-rule-strong',
        carried ? 'z-[65] cursor-grabbing select-none !animate-none' : floats && (mode === 'peek' ? 'z-[56]' : 'z-50'),
        mode === 'stack' && !carried && 'border-b border-rule-strong last:border-b-0',
        // One card along the bottom of a narrow screen, as tall as it holds up to under the hole
        mode === 'sheet' && 'card-in fixed inset-x-0 bottom-0 z-50 max-h-[46dvh] border-t border-rule-strong'
      )}
    >
      <header
        onPointerDown={startMove}
        className={cn(
          'flex h-8 shrink-0 items-center gap-1.5 bg-raised pl-2.5 pr-1 max-md:h-11',
          !rolled && 'border-b border-rule-strong',
          mode !== 'sheet' && (carried ? 'cursor-grabbing' : 'cursor-grab')
        )}
      >
        <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-ink-2" strokeWidth={1.75} />
        <h2 className="min-w-0 flex-1 truncate text-label font-semibold leading-5">{title}</h2>
        <CardCount id={id} />
        {kept
          ? (
            <button type="button" aria-expanded={!rolled} aria-label={rolled ? `Unroll ${title}` : `Roll ${title} up`} title={rolled ? 'Unroll' : 'Roll up'} onClick={() => keep(id, { rolled: !rolled })} className={cn(HEAD_BUTTON, 'max-md:hidden')}>
              {rolled ? <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" /> : <ChevronUp aria-hidden="true" className="h-3.5 w-3.5" />}
            </button>
          )
          : (
            <button type="button" aria-label={`Keep ${title} open`} title="Keep open" onClick={() => keep(id)} className={HEAD_BUTTON}>
              <Pin aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
        {mode !== 'sheet' && (
          <PopMenu label={`${title}: place and columns`} items={items} className={HEAD_BUTTON}>
            <Ellipsis aria-hidden="true" className="h-3.5 w-3.5" />
          </PopMenu>
        )}
        {mode === 'sheet' && kept && (
          <button type="button" aria-label={`Stop keeping ${title}`} title="Stop keeping" onClick={() => close(id)} className={HEAD_BUTTON}>
            <PinOff aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        )}
        <button type="button" data-card-close="" aria-label={`Close ${title}`} title="Close" onClick={() => close(id)} className={HEAD_BUTTON}>
          <X aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </header>
      {/* Rolled, the rows are put away and stay built */}
      <div data-card-body="" className={cn('scroll-quiet min-h-0 flex-1', rolled && 'hidden')}>{body}</div>
    </section>
  )
}

export default memo(Card)
