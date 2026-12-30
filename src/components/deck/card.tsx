import {
  memo, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent, type ReactNode
} from 'react'
import { ChevronDown, ChevronUp, Ellipsis, Pin, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useBenchName } from '../../hooks/use_bench_name'
import { useChanges, useChangesFrom } from '../../hooks/use_changes'
import { useViewport } from '../../hooks/use_viewport'
import {
  BENCH_CARD, CHANGED_CARD, CLEAR_SHARE, COLUMN_REM, CONTROLS_CARD, FILMS_CARD, FILMS_ROOM_REM, INTRO_CARD, MOST_COLUMNS, MOTION_CARD, barPx, showDeck, useWorkspace, type CardId, type Carried, type SheetSize
} from '../../store/workspace_store'
import { PopMenu, type MenuItem } from '../controls/pop_menu'
import Bench from './bench'
import { sortOf } from './cards'
import ChangedList from './changed_list'
import { hostOf, markContinued } from './hosts'
import LatePart from './late_part'
import { CONTROL_ROWS } from '../../lib/controls_help'
import { watchCancel } from '../../lib/drag_cancel'
import { sayOverScene } from '../../store/scene_pointer_store'
import { recordBench } from '../../store/setting_history'
import { loadFilmsCard } from '../../lib/mode_chunks'

// A card of the deck: one category of settings, the list of what stands off its defaults, or the Bench. It is
// as wide as its columns of rows and as tall as what it holds, up to the window, so it never stands half
// empty. Opened from the bar it is a peek under the bar, which the next one opened replaces; kept, it floats
// where it was put or stands in the stack along an edge, and outlasts a reload. Dragged by its header it is
// picked up, and let go near an edge it joins that edge's stack at the place the line shows; its menu does
// the same for the keyboard, and the arrows on its handle move it; a right click on its header opens that
// menu too. A floating card is brought before the others by a press on it, is made wider or narrower by its
// right edge, a column at a time, and shorter by its foot; a press on a rolled header unrolls it. In a stack
// the header of the card being scrolled stays at the stack's top. Its place is counted in rem, so it holds
// with the text at any size. A category's rows are not built here: the card takes in the element they were
// built into with the page (hosts.ts) and gives it back

// The list of the mouse, the keys and the hand's settings: a chunk of its own, fetched when first opened
const loadControls = () => import('./controls_list')
const loadMotion = () => import('./motion_card')
const loadIntro = () => import('./intro_card')

// How near an edge a carried card joins its stack, a header's press is a drag once it moves this far, and a
// card's margin from the window's edges, CSS pixels
const DOCK_REACH = 96
const SLOP = 5
// A docked card and a peek leave where they stand only past this: a press on the name that slips moves nothing
const HELD_SLOP = 24
const MARGIN = 8
// An arrow on the handle moves a floating card this far, and with Shift a pixel
const KEY_MOVE = 16
// The least a card's foot can be dragged up to
const LEAST_HEIGHT = 120

export type CardMode = 'peek' | 'float' | 'stack' | 'sheet'

// Where a carried card would stand in an edge's stack: before the first card whose middle lies under the
// pointer, the end otherwise; and how far down the window that is, for the line that shows it
function landing (zone: 'left' | 'right', clientY: number, id: CardId, bar: number) {
  const cards = [...document.querySelectorAll<HTMLElement>(`[data-stack="${zone}"] [data-card]`)].filter(card => card.dataset.card !== id)
  for (const card of cards) {
    const rect = card.getBoundingClientRect()
    if (clientY < rect.top + rect.height / 2) return { before: card.dataset.card ?? null, line: rect.top }
  }
  const last = cards[cards.length - 1]?.getBoundingClientRect()
  return { before: null, line: last ? last.bottom : bar }
}

// How many columns keep a category's card short: its rows at their height against half the window's, no more
// than the window is wide for
function columnsFor (rows: number, rem: number, width: number, height: number) {
  const tall = rows * 1.625 * rem
  const fit = Math.max(1, Math.floor((width - 2 * MARGIN) / (COLUMN_REM * rem)))
  return Math.min(Math.max(1, Math.ceil(tall / (height * 0.5))), MOST_COLUMNS, fit)
}

// The kept cards of one card's edge, from the stack's top; the Bench left alone over the scene has none beside it
function stackOf ({ open, places, benchAlone }: ReturnType<typeof useWorkspace.getState>, id: CardId) {
  return benchAlone ? [id] : open.filter(entry => places[entry]?.dock === places[id]?.dock)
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

// How many of a card's settings were changed (use_changes.ts), beside its name: the one thing a rolled card says. Changed
// says the number its button in the bar does, from the preset in use; a category what its own Reset would
function CardCount ({ id, rolled }: { id: CardId, rolled: boolean }) {
  const count = useChanges(changes => changes.byCategory[id] ?? 0)
  const fromPreset = useChangesFrom(changes => id === CHANGED_CARD ? changes.total : 0)
  const pinned = useWorkspace(state => state.pinned.length)
  if (id === CONTROLS_CARD || id === FILMS_CARD || id === MOTION_CARD || id === INTRO_CARD) return null
  // Open, a category's first line says the count beside its reset, the Changed card's does, and the bar
  // says the Bench's: said once
  const shown = rolled ? (id === BENCH_CARD ? pinned : id === CHANGED_CARD ? fromPreset : count) : 0
  return <span aria-hidden="true" className="w-[3ch] shrink-0 text-right font-mono text-micro tabular-nums text-muted-foreground">{shown > 0 ? shown : ''}</span>
}

// Whose Bench it is, after its card's name
function BenchOwner () {
  return <span className="font-normal text-muted-foreground">{useBenchName()}</span>
}

// A finger's target under 48rem and under a finger, its width in pixels: in rem, text set large pushed the
// header's last buttons past the screen's edge
const HEAD_BUTTON = cn(
  'flex h-7 w-7 shrink-0 items-center justify-center text-muted-foreground transition-colors duration-100 hover:bg-hover hover:text-foreground focus-visible:-outline-offset-2',
  'max-md:h-11 max-md:w-[44px] [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-[44px]'
)

const SHEET_SIZES: readonly SheetSize[] = ['low', 'half', 'full']
const SHEET_HEIGHT: Record<SheetSize, string> = {
  low: 'max-h-11',
  half: 'max-h-[46dvh]',
  full: 'max-h-[calc(100dvh-var(--bar)-0.5rem)]'
}

function Card ({ id, mode }: { id: CardId, mode: CardMode }) {
  const place = useWorkspace(state => state.places[id])
  const peekX = useWorkspace(state => (state.peek?.id === id ? state.peek.x : state.list?.id === id ? state.list.x : 0))
  const carried = useWorkspace(state => (state.carried?.id === id ? state.carried : null))
  // Where it stands among the floating cards, from the one behind
  const rank = useWorkspace(state => state.front.indexOf(id))
  const sheetSize = useWorkspace(state => state.sheet)
  const benchEmpty = useWorkspace(state => state.pinned.length === 0)
  const benchBack = useWorkspace(state => state.pinned.length === 0 && state.benchBefore.length > 0)
  // Among the kept cards, whatever shows it now: a narrow screen's sheet shows a kept card too
  const held = useWorkspace(state => state.open.includes(id))
  // The stacks a card that floats stands clear of, a peek and a kept one alike, so none covers a kept card
  // (left alone, the Bench has none beside it)
  const stackLeft = useWorkspace(state => !state.benchAlone && state.open.some(entry => entry !== id && state.places[entry]?.dock === 'left'))
  const stackRight = useWorkspace(state => !state.benchAlone && state.open.some(entry => entry !== id && state.places[entry]?.dock === 'right'))
  // The kept cards that float, by where each stands: a peek opens clear of them
  const floating = useWorkspace(state => state.open.filter(entry => entry !== id && state.places[entry]?.dock === 'float')
    .map(entry => `${entry}:${state.places[entry].x}:${state.places[entry].y}:${state.places[entry].columns}`).join('|'))
  // The other peek, where this one was opened after it: the later of the two stands clear of the earlier
  const earlier = useWorkspace((state) => {
    const own = state.peek?.id === id ? 'peek' : state.list?.id === id ? 'list' : null
    if (!own || state.latest !== own) return null
    return (own === 'peek' ? state.list : state.peek)?.id ?? null
  })
  // Where a peek stands when its own place is taken by a kept card (see `wanted`)
  const [spot, setSpot] = useState<number | null>(null)
  // Where it stands in its stack, for the menu's moves along it
  const first = useWorkspace(state => mode === 'stack' && stackOf(state, id)[0] === id)
  const last = useWorkspace(state => mode === 'stack' && stackOf(state, id).slice(-1)[0] === id)
  const view = useViewport()
  const ref = useRef<HTMLElement>(null)
  // Its header's name and the room beside it: a right click there opens the header's menu
  const titleRef = useRef<HTMLDivElement>(null)
  const { title, icon: Icon, category, columns: inColumns } = sortOf(id)
  const rolled = mode !== 'peek' && mode !== 'sheet' && !carried && (place?.rolled ?? false)
  const floats = mode === 'peek' || mode === 'float' || carried !== null
  const fit = Math.max(1, Math.floor((view.width - 2 * MARGIN) / (COLUMN_REM * view.rem)))
  const bar = barPx(view.rem)
  const stack = COLUMN_REM * view.rem
  // What the stacks leave free of the window, which a card that floats stands inside
  const frameLeft = MARGIN + (stackLeft && !carried ? stack : 0)
  const frameRight = view.width - MARGIN - (stackRight && !carried ? stack : 0)
  // The middle of the frame, where the hole stands, and how far to each side a card keeps clear of it. A card
  // that sets its own width is no wider than the side of that it stands on, and scrolls instead: the picture
  // a setting changes stays in sight beside it. A width its user chose is the user's
  const middle = view.width / 2
  const clear = CLEAR_SHARE * Math.min(view.width, view.height)
  const onLeft = (mode === 'float' ? place?.x ?? MARGIN : peekX) < middle - clear
  const aside = Math.max(1, Math.floor((onLeft ? middle - clear - frameLeft : frameRight - middle - clear) / (COLUMN_REM * view.rem)))
  // Its category's rows, counted as it renders. A card that stands as the page loads renders before the
  // page has built them (settings_body.tsx, in the same pass): they are counted again once they stand
  const rows = category ? hostOf(id).querySelectorAll('[data-setting-key]').length : inColumns ? CONTROL_ROWS : 0
  const [, recount] = useState(0)
  useLayoutEffect(() => {
    if (category && hostOf(id).querySelectorAll('[data-setting-key]').length !== rows) recount(count => count + 1)
  }, [category, id, rows])
  const columns = !floats || !inColumns ? 1 : Math.min(place?.columns || Math.min(columnsFor(rows, view.rem, view.width, view.height), aside), fit)
  const width = columns * COLUMN_REM * view.rem
  // A group that goes on in the next column is named there again (markContinued): as the card comes, and
  // when its columns, its folds or the number of its rows change
  const folds = useWorkspace(state => state.folded.length)
  useLayoutEffect(() => {
    if (!category) return
    const host = hostOf(id)
    markContinued(host, columns)
    // A row added or taken away (a colour of the palette) moves the columns' breaks: the host's own size
    // changes then, and only then are the rows read again
    let asked = 0
    let size = ''
    const watched = new ResizeObserver(([entry]) => {
      const now = `${Math.round(entry.borderBoxSize[0].inlineSize)}x${Math.round(entry.borderBoxSize[0].blockSize)}`
      if (now === size) return
      const first = size === ''
      size = now
      // The first report is of the size the effect has just read the rows at
      if (first) return
      cancelAnimationFrame(asked)
      asked = requestAnimationFrame(() => {
        markContinued(host, columns)
        // What the marks themselves changed of the host's height is no news
        const box = host.getBoundingClientRect()
        size = `${Math.round(box.width)}x${Math.round(box.height)}`
      })
    })
    watched.observe(host)
    return () => {
      cancelAnimationFrame(asked)
      watched.disconnect()
    }
  }, [id, category, columns, rows, folds, mode])
  const { keep, close, raise } = useWorkspace.getState()

  // A peek takes the focus as it opens, so the next Tab is its first control and Escape is its own; a row a
  // search shows takes it from here a moment later (hosts.ts). The card of controls leaves it on the scene where the
  // scene holds it: its keys are tried there (toggleControls)
  const cameAs = useRef(mode)
  // So does the Bench left alone over it (Shift+H, a view pasted)
  const leaves = useRef(id === CONTROLS_CARD || useWorkspace.getState().benchAlone)
  useLayoutEffect(() => {
    if (leaves.current && document.activeElement instanceof HTMLCanvasElement) return
    // Once, as it comes: a kept card is not given the focus by standing there
    if (cameAs.current === 'peek' || cameAs.current === 'sheet') ref.current?.focus({ preventScroll: true })
  }, [])

  const startMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (mode === 'sheet' || event.button !== 0 || (event.target as Element).closest('button:not([data-card-handle])')) return
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    // Held by the header, which in a scrolled stack stands lower than the card's own top
    const grab = { x: event.clientX - rect.left, y: event.clientY - (mode === 'stack' ? event.currentTarget.getBoundingClientRect().top : rect.top) }
    const from = { x: event.clientX, y: event.clientY }
    const slop = mode === 'float' ? SLOP : HELD_SLOP
    // A docked card stays its stack's across the whole column, so it is put in order there
    const reach = (side: 'left' | 'right') => mode === 'stack' && place?.dock === side ? Math.max(DOCK_REACH, stack) : DOCK_REACH
    let moved = false
    const at = (pointer: PointerEvent): Carried => {
      const zone = pointer.clientX < reach('left') ? 'left' : pointer.clientX > window.innerWidth - reach('right') ? 'right' : null
      return {
        id,
        x: Math.min(Math.max(pointer.clientX - grab.x, MARGIN - rect.width + 96), window.innerWidth - 96),
        y: Math.min(Math.max(pointer.clientY - grab.y, bar), window.innerHeight - 32),
        zone,
        room: rect.height,
        ...(zone ? landing(zone, pointer.clientY, id, bar) : { before: null, line: 0 })
      }
    }
    // The header holds the pointer from the press to the lift, a finger's too (its header takes no pan of
    // the browser's, touch-none), so the drag is never the page's to cancel
    const header = event.currentTarget
    const pointerId = event.pointerId
    // Where its stack stands scrolled, for a drag that changes nothing to leave it there
    const column = ref.current?.closest<HTMLElement>('[data-stack]')
    const scrolled = column?.scrollTop ?? 0
    const putBack = () => { if (column) column.scrollTop = scrolled }
    try {
      header.setPointerCapture(pointerId)
    } catch {
      // A pointer that has gone already: its lift ends the drag
    }
    const stop = () => {
      window.removeEventListener('pointermove', handleMove)
      window.removeEventListener('pointerup', handleUp)
      window.removeEventListener('pointercancel', handleCancel)
      window.removeEventListener('blur', handleCancel)
      header.removeEventListener('lostpointercapture', handleCancel)
      if (header.hasPointerCapture(pointerId)) header.releasePointerCapture(pointerId)
      useWorkspace.getState().setCarried(null)
    }
    const handleMove = (move: PointerEvent) => {
      if (!moved && Math.hypot(move.clientX - from.x, move.clientY - from.y) < slop) return
      moved = true
      useWorkspace.getState().setCarried(at(move))
    }
    const handleUp = (up: PointerEvent) => {
      const landed = moved ? at(up) : null
      stop()
      if (!landed) {
        if (rolled) keep(id, { rolled: false })
        return
      }
      // Let go on the place it was picked up from, it changes nothing
      if (mode === 'stack' && landed.zone === place?.dock) {
        const cards = stackOf(useWorkspace.getState(), id)
        if (landed.before === (cards[cards.indexOf(id) + 1] ?? null)) {
          putBack()
          return
        }
      }
      if (landed.zone) keep(id, { dock: landed.zone, rolled: false }, landed.before)
      else keep(id, { dock: 'float', x: landed.x, y: landed.y })
    }
    const handleCancel = () => {
      stop()
      if (moved) putBack()
    }
    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', handleUp)
    window.addEventListener('pointercancel', handleCancel)
    window.addEventListener('blur', handleCancel)
    // A carried card goes back where it was
    watchCancel(handleCancel)
    header.addEventListener('lostpointercapture', handleCancel)
  }

  // One place up or down its stack
  const moveInStack = (by: -1 | 1) => {
    const cards = stackOf(useWorkspace.getState(), id)
    const to = cards.indexOf(id) + by
    if (to < 0 || to >= cards.length) return
    // Before the card it passes going up; before the one after the card it passes going down
    keep(id, {}, by < 0 ? cards[to] : cards[to + 1] ?? null)
  }

  // The arrows on the handle: a floating card moves, a peek is kept and moves, a docked one changes its
  // place in its stack
  const moveByKey = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    const steps: Record<string, readonly [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
    const step = steps[event.key]
    if (!step || mode === 'sheet') return
    event.preventDefault()
    event.stopPropagation()
    if (mode === 'stack') {
      if (step[1] !== 0) moveInStack(step[1] < 0 ? -1 : 1)
      return
    }
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const by = event.shiftKey ? 1 : KEY_MOVE
    keep(id, {
      dock: 'float',
      x: Math.min(Math.max(rect.left + step[0] * by, MARGIN - rect.width + 96), window.innerWidth - 96),
      y: Math.min(Math.max(rect.top + step[1] * by, bar), window.innerHeight - 40)
    })
  }

  // A drag of the right edge sets how many columns the card has, and of its foot how tall it stands; a
  // double click on the foot gives it back the height of what it holds
  const startResize = (edge: 'right' | 'foot') => (event: ReactPointerEvent<HTMLSpanElement>) => {
    if (event.button !== 0) return
    event.preventDefault()
    event.stopPropagation()
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    const handle = event.currentTarget
    handle.setPointerCapture(event.pointerId)
    const column = COLUMN_REM * view.rem
    const handleMove = (move: PointerEvent) => {
      if (edge === 'right') {
        const next = Math.min(Math.max(Math.round((move.clientX - rect.left) / column), 1), MOST_COLUMNS, fit)
        if (next !== (useWorkspace.getState().places[id]?.columns || columns)) keep(id, { dock: 'float', x: rect.left, y: rect.top, columns: next })
      } else {
        const next = Math.max(Math.round(move.clientY - rect.top), LEAST_HEIGHT)
        if (next !== useWorkspace.getState().places[id]?.height) keep(id, { dock: 'float', x: rect.left, y: rect.top, height: next })
      }
    }
    const stop = () => {
      handle.removeEventListener('pointermove', handleMove)
      handle.removeEventListener('pointerup', stop)
      handle.removeEventListener('pointercancel', stop)
    }
    const stood = useWorkspace.getState().places[id]
    watchCancel(() => {
      stop()
      if (stood) keep(id, { ...stood, columns: stood.columns, height: stood.height })
    })
    handle.addEventListener('pointermove', handleMove)
    handle.addEventListener('pointerup', stop)
    handle.addEventListener('pointercancel', stop)
  }

  const kept = mode === 'float' || mode === 'stack'
  const columnWords = ['Columns to fit', 'One column', 'Two columns', 'Three columns', 'Four columns']
  // The menu holds what can be chosen where the card stands: in a stack a card is one column and as tall as
  // what it holds, so its columns and its height are a floating card's alone, and no more columns than fit
  // the window. Its close is the header's own button
  const sized = mode !== 'stack'
  // The ticked Dock is where the card stands, and pressed it moves nothing
  const dockItem = (side: 'left' | 'right', label: string): MenuItem => {
    const stands = kept && place?.dock === side
    return { label, checked: stands, onSelect: () => { if (!stands) keep(id, { dock: side, rolled: false }, null) } }
  }
  // A move the stack's end leaves no room for says so
  const moveItem = (by: -1 | 1, label: string, why: string | undefined, rule: boolean): MenuItem =>
    ({ label, rule, blocked: why, onSelect: () => { if (why) sayOverScene(why); else moveInStack(by) } })
  const emptied = 'The Bench is empty'
  const benchItem: MenuItem = benchBack
    ? { label: 'Put the Bench back', rule: true, onSelect: () => recordBench('the Bench put back', () => useWorkspace.getState().restoreBench()) }
    : { label: 'Empty the Bench', rule: true, blocked: benchEmpty ? emptied : undefined, onSelect: () => { if (benchEmpty) sayOverScene(emptied); else recordBench('the emptying of the Bench', () => useWorkspace.getState().emptyBench()) } }
  const items: MenuItem[] = [
    dockItem('left', 'Dock left'),
    dockItem('right', 'Dock right'),
    { label: 'Float', checked: kept && place?.dock === 'float', onSelect: () => keep(id, { dock: 'float' }) },
    ...(mode === 'stack'
      ? [
        moveItem(-1, 'Move up', first ? 'The card is at the top of its stack' : undefined, true),
        moveItem(1, 'Move down', last ? 'The card is at the foot of its stack' : undefined, false)
      ]
      : []),
    ...(inColumns && sized
      ? columnWords.slice(0, fit + 1).map((label, index): MenuItem => ({
        label, checked: (place?.columns ?? 0) === index, rule: index === 0, onSelect: () => keep(id, { columns: index })
      }))
      : []),
    ...(sized
      ? [
        { label: 'Height to fit', checked: (place?.height ?? 0) === 0, rule: true, onSelect: () => keep(id, { height: 0 }) },
        { label: 'Half the window high', checked: (place?.height ?? 0) > 0, onSelect: () => keep(id, { height: Math.round(view.height / 2) }) }
      ]
      : []),
    ...(id === BENCH_CARD ? [benchItem] : [])
  ]

  // Kept inside the window wherever it was put and however the window or the text's size changed since
  const top = bar + MARGIN
  const least = frameLeft
  const most = frameRight - width
  const left = (x: number) => Math.min(Math.max(x, least), Math.max(least, most))
  // A peek stands under what opened it, moved to the side of the frame's middle its opener is on where it
  // would lie across it; and where a kept card already floats there, or the peek opened before it stands, in
  // the free place nearest to that: beside one of them, at an edge of the frame, just past the middle (spot,
  // measured once it stands). With no place free it stays under its opener, over what stands there
  // Inside what the stacks leave free, and beside the middle: on the side its opener is on where that side
  // has the room, else on the other, and across the middle only where neither has
  const besideMiddle = (x: number) => {
    const held = left(x)
    if (held + width <= middle - clear || held >= middle + clear) return held
    const fitsLeft = middle - clear - width >= least
    const fitsRight = middle + clear <= most
    if (fitsLeft && (held + width / 2 < middle || !fitsRight)) return middle - clear - width
    return fitsRight ? middle + clear : held
  }
  const wanted = besideMiddle(peekX)
  useLayoutEffect(() => {
    if (mode !== 'peek') return
    const own = ref.current?.getBoundingClientRect()
    if (!own) return
    const others = [...document.querySelectorAll<HTMLElement>(`[data-card-mode="float"]${earlier ? `, [data-card="${earlier}"]` : ''}`)].map(card => card.getBoundingClientRect())
    const covers = (x: number) => others.some(rect => x < rect.right && x + own.width > rect.left && own.top < rect.bottom && own.bottom > rect.top)
    const inside = (x: number) => x >= least - 0.5 && x <= Math.max(least, most) + 0.5
    const acrossMiddle = (x: number) => x < middle + clear && x + own.width > middle - clear
    const free = [wanted, ...others.flatMap(rect => [rect.right + MARGIN, rect.left - MARGIN - own.width]), least, middle + clear, most]
      .filter(x => inside(x) && !covers(x) && (x === wanted || !acrossMiddle(x)))
      .sort((a, b) => Math.abs(a - wanted) - Math.abs(b - wanted))[0]
    setSpot(free === undefined || free === wanted ? null : free)
  }, [mode, wanted, least, most, middle, clear, floating, width, earlier])
  // A kept card the stacks have moved off its own place (a stack came to an edge it stood at, the window
  // got narrower) and onto another that floats takes a free place, or joins a stack (settle)
  const pushed = mode === 'float' && !carried && place !== undefined && Math.abs(left(place.x) - place.x) > 0.5
  useLayoutEffect(() => {
    if (!pushed) return
    const own = ref.current?.getBoundingClientRect()
    if (!own) return
    const covered = [...document.querySelectorAll<HTMLElement>('[data-card-mode="float"]')].some((card) => {
      if (card === ref.current) return false
      const rect = card.getBoundingClientRect()
      return own.left < rect.right && own.right > rect.left && own.top < rect.bottom && own.bottom > rect.top
    })
    if (covered) useWorkspace.getState().settle(id)
  }, [pushed, id, least, most, floating, width])
  const y = carried ? carried.y : mode === 'float' ? Math.min(Math.max(place?.y ?? top, bar), view.height - 40) : top
  // Its foot ends over a film's transport and timeline as over the window's (--dock-foot), and its header stays over them;
  // one in the hand goes anywhere
  const foot = carried ? '0px' : 'var(--dock-foot)'
  const at = carried ? `${y}px` : `min(${y}px, 100dvh - ${foot} - 40px)`
  const tall = mode === 'float' && !carried && !rolled && (place?.height ?? 0) > 0 ? place?.height : undefined
  // The films scroll their library inside the card, so the search and the film on show keep their places: in a stack the
  // card takes what the others leave of it, from the first, whether or not the library has come
  const scrolls = id === FILMS_CARD && mode !== 'sheet'
  const style: CSSProperties = mode === 'sheet'
    ? { ['--pane-columns' as string]: 1 }
    : {
      ['--pane-columns' as string]: columns,
      ...(floats
        ? {
          width: `${columns * COLUMN_REM}rem`,
          maxWidth: `calc(100vw - ${2 * MARGIN}px)`,
          left: carried ? carried.x : mode === 'float' ? left(place?.x ?? MARGIN) : spot ?? wanted,
          top: at,
          height: tall ?? (scrolls && !carried && !rolled ? '100dvh' : undefined),
          maxHeight: `calc(100dvh - ${at} - ${MARGIN}px - ${foot})`,
          zIndex: mode === 'float' && !carried ? Math.max(rank, 0) + 1 : undefined
        }
        : scrolls && !rolled ? { height: '100dvh', minHeight: `${FILMS_ROOM_REM}rem` } : {})
    }

  let body: ReactNode
  if (id === CHANGED_CARD) body = <ChangedList />
  else if (id === BENCH_CARD) body = <Bench />
  else if (id === CONTROLS_CARD) body = <LatePart load={loadControls} loading="Loading the list of controls" what="The list of controls" />
  else if (id === MOTION_CARD) body = <LatePart load={loadMotion} loading="Loading the camera's motion" what="The camera's motion" />
  else if (id === INTRO_CARD) body = <LatePart load={loadIntro} loading="Loading the intro" what="The intro" />
  else if (id === FILMS_CARD) body = <LatePart load={loadFilmsCard} loading="Loading the films" what="The library of films" />
  else body = <CategoryRows id={id} />

  const sheetAt = SHEET_SIZES.indexOf(sheetSize)
  const setSheet = (to: number) => useWorkspace.getState().setSheet(SHEET_SIZES[Math.min(Math.max(to, 0), SHEET_SIZES.length - 1)])

  return (
    <>
      {/* A card carried out of its stack leaves its room there, so nothing moves under the pointer */}
      {carried && mode === 'stack' && <div aria-hidden="true" className="shrink-0" style={{ height: carried.room }} />}
      <section
        ref={ref}
        role={mode === 'peek' ? 'dialog' : 'region'}
        aria-label={title}
        tabIndex={-1}
        data-card={id}
        data-card-mode={carried ? 'carried' : mode}
        data-columns={mode === 'sheet' ? 1 : columns}
        style={style}
        // A press anywhere on a floating card brings it before the others
        onPointerDownCapture={mode === 'float' ? () => raise(id) : undefined}
        className={cn(
          'flex min-h-0 flex-col bg-card text-foreground focus-visible:outline focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring',
          floats && 'card-in fixed border border-input',
          carried ? 'z-[65] cursor-grabbing select-none !animate-none' : mode === 'peek' && 'z-[56]',
          mode === 'stack' && !carried && cn('border-b border-input last:border-b-0', (id !== FILMS_CARD || rolled) && 'shrink-0'),
          // One card along the bottom of a narrow screen: its header alone, as tall as it holds up to under the
          // hole, or nearly all of the screen, as its user sets it
          mode === 'sheet' && cn('card-in fixed inset-x-0 bottom-0 z-50 border-t border-input', SHEET_HEIGHT[sheetSize])
        )}
      >
        <header
          onPointerDown={startMove}
          className={cn(
            'flex h-8 shrink-0 items-center gap-1 bg-card-head pl-0.5 pr-0.5 max-md:h-11 [@media(pointer:coarse)]:h-11',
            !rolled && 'border-b border-border',
            // Over the lines of the card's rows, which stick under it
            mode === 'stack' && !carried && 'sticky top-0 z-[6]',
            // A drag of the header is the card's, a finger's as well: the browser takes no pan from it
            mode !== 'sheet' && cn('touch-none', carried ? 'cursor-grabbing' : 'cursor-grab')
          )}
        >
          {/* The handle: what a pointer drags is the whole header; this is the keyboard's hold on the card */}
          <button
            type="button"
            data-card-handle=""
            aria-label={mode === 'sheet' ? title : `Move ${title}`}
            aria-keyshortcuts={mode === 'sheet' ? undefined : 'ArrowLeft ArrowRight ArrowUp ArrowDown'}
            title={mode === 'sheet' ? undefined : mode === 'stack' ? 'Drag to move or undock; Up and Down move it in the stack' : 'Drag to move or dock; the arrows move it, Shift by a pixel'}
            tabIndex={mode === 'sheet' ? -1 : 0}
            onKeyDown={moveByKey}
            className={cn(HEAD_BUTTON, 'cursor-[inherit] hover:bg-transparent max-md:w-[36px]')}
          >
            <Icon aria-hidden="true" className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
          </button>
          <div ref={titleRef} className="flex min-w-0 flex-1 items-center gap-1 self-stretch">
            <h2 className={cn('min-w-[3rem] flex-1 font-heading text-label font-medium', mode === 'sheet' ? 'line-clamp-2 leading-[1.2]' : 'truncate leading-5')}>{title}{id === BENCH_CARD && <>{' '}<BenchOwner /></>}</h2>
            <CardCount id={id} rolled={rolled} />
          </div>
          {mode === 'sheet' && (
            <>
              <button type="button" aria-label={`Make ${title} shorter`} title="Shorter" aria-disabled={sheetAt === 0 || undefined} onClick={() => setSheet(sheetAt - 1)} className={cn(HEAD_BUTTON, 'aria-disabled:text-subtle-foreground')}>
                <ChevronDown aria-hidden="true" className="h-4 w-4" />
              </button>
              <button type="button" aria-label={`Make ${title} taller`} title="Taller" aria-disabled={sheetAt === SHEET_SIZES.length - 1 || undefined} onClick={() => setSheet(sheetAt + 1)} className={cn(HEAD_BUTTON, 'aria-disabled:text-subtle-foreground')}>
                <ChevronUp aria-hidden="true" className="h-4 w-4" />
              </button>
            </>
          )}
          {kept && (
            <button type="button" aria-expanded={!rolled} aria-label={rolled ? `Unroll ${title}` : `Roll ${title} up`} title={rolled ? 'Unroll' : 'Roll up'} onClick={() => keep(id, { rolled: !rolled })} className={HEAD_BUTTON}>
              {rolled ? <ChevronDown aria-hidden="true" className="h-3.5 w-3.5" /> : <ChevronUp aria-hidden="true" className="h-3.5 w-3.5" />}
            </button>
          )}
          {!held && (
            <button type="button" aria-label={`Keep ${title} open`} title="Keep open at the side" onClick={() => keep(id)} className={HEAD_BUTTON}>
              <Pin aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.75} />
            </button>
          )}
          {mode !== 'sheet' && (
            <PopMenu label={`${title}: place and size`} items={items} className={HEAD_BUTTON} around={titleRef}>
              <Ellipsis aria-hidden="true" className="h-3.5 w-3.5" />
            </PopMenu>
          )}
          <button type="button" data-card-close="" aria-label={`Close ${title}`} title="Close" onClick={() => { if (useWorkspace.getState().benchAlone) showDeck('none'); else close(id) }} className={HEAD_BUTTON}>
            <X aria-hidden="true" className="h-3.5 w-3.5" />
          </button>
        </header>
        {/* Rolled, the rows are put away and stay built (the films go, and come back scrolled as they were: hidden, their list
            would lose its place). The line over them stays as they scroll, and a row the focus
            brings into sight stops under it. In a stack the body is no scroller of its own, so the header and that line
            stick to the stack's scroll (index.css) */}
        <div data-card-body="" className={cn('min-h-0 flex-1', scrolls ? 'overflow-hidden' : mode === 'stack' && !carried ? 'overflow-x-clip' : 'scroll-quiet scroll-pt-[var(--settings-head)]', rolled && 'hidden')}>{rolled && id === FILMS_CARD ? null : body}</div>
        {/* The edges a floating card is sized by */}
        {mode === 'float' && !carried && !rolled && (
          <>
            {inColumns && fit > 1 && (
              <span aria-hidden="true" title="Drag: more or fewer columns" onPointerDown={startResize('right')} className="absolute inset-y-0 -right-2 w-2 cursor-ew-resize touch-none" />
            )}
            <span
              aria-hidden="true"
              title="Drag: shorter or taller; double-click: height to fit"
              onPointerDown={startResize('foot')}
              onDoubleClick={() => keep(id, { height: 0 })}
              className="absolute inset-x-0 -bottom-2 h-2 cursor-ns-resize touch-none"
            />
          </>
        )}
      </section>
    </>
  )
}

export default memo(Card)
