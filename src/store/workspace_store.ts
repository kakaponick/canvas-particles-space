import { create } from 'zustand'
import { rowKindOf } from './setting_changes'

// The deck as its user arranged it: the cards kept open and where each stands, the settings pinned to the
// Bench in their order, the groups folded away. All of it outlasts a reload. A card opened from the bar and
// not kept is a peek: there is one, it stands under the bar, and it leaves when another is opened

// A card: a category of settings by its id, the list of what stands off its defaults, or the Bench
export type CardId = string
export const CHANGED_CARD = 'changed'
export const BENCH_CARD = 'bench'

// A kept card stands in the stack along the left or the right edge, or floats where it was put
export type Dock = 'left' | 'right' | 'float'

export interface CardPlace {
  dock: Dock
  // A floating card's top left corner, CSS pixels
  x: number
  y: number
  // How many columns its rows stand in while it floats; 0 for as many as keep it short
  columns: number
  // Rolled up to its header
  rolled: boolean
}

// What a pointer carries by a card's header: where the card is now, and the edge and the place in that edge's
// stack it would take if let go
export interface Carried {
  id: CardId
  x: number
  y: number
  zone: 'left' | 'right' | null
  // The card of that stack it would stand before, null for the stack's end, and how far down the window
  // that place is, CSS pixels
  before: CardId | null
  line: number
}

// A column of rows with its gutters, rem: a card is as wide as its columns, whatever it holds, so no content
// moves it. The bar's height, rem
export const COLUMN_REM = 19
export const BAR_REM = 2.5
export const MOST_COLUMNS = 4

const PLACE: CardPlace = { dock: 'float', x: 8, y: 48, columns: 0, rolled: false }

interface WorkspaceState {
  // The kept cards, in the order they stand in their stacks
  open: readonly CardId[]
  places: Readonly<Record<CardId, CardPlace>>
  // The card opened and not kept, and how far from the left edge it was opened, CSS pixels
  peek: { id: CardId, x: number } | null
  carried: Carried | null
  // The settings on the Bench, by their keys, in the order their rows stand
  pinned: readonly string[]
  // The groups folded away, each by its category and its names
  folded: readonly string[]
  // The setting a pointer carries by its grip, for what can take it; null while none is carried
  carrying: string | null
  // Opens a card as the peek; one already kept is left where it stands
  show: (id: CardId, x?: number) => void
  // Keeps a card open: the peek becomes one of the kept, or a kept one takes a new place. It goes before the
  // card named, to the end for null, and stays where it is among the kept when none is given
  keep: (id: CardId, place?: Partial<CardPlace>, before?: CardId | null) => void
  close: (id: CardId) => void
  closePeek: () => void
  setCarried: (carried: Carried | null) => void
  // Pins a setting at a place among the pinned, the end when none is given; one already pinned moves there
  pin: (key: string, at?: number) => void
  unpin: (key: string) => void
  toggleFold: (id: string) => void
  setCarrying: (key: string | null) => void
  resetLayout: () => void
}

const STORAGE_KEY = 'deck-v1'

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const strings = (value: unknown) => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []

// A stored place read back: what a later version cannot take falls to a card's own
function readPlace (stored: unknown): CardPlace {
  if (!isRecord(stored)) return PLACE
  const number = (value: unknown, own: number) => typeof value === 'number' && Number.isFinite(value) ? value : own
  return {
    dock: stored.dock === 'left' || stored.dock === 'right' || stored.dock === 'float' ? stored.dock : PLACE.dock,
    x: number(stored.x, PLACE.x),
    y: number(stored.y, PLACE.y),
    columns: Math.min(Math.max(Math.round(number(stored.columns, 0)), 0), MOST_COLUMNS),
    rolled: stored.rolled === true
  }
}

function read () {
  let stored: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (isRecord(parsed)) stored = parsed
  } catch {
    // Storage blocked or its text unreadable: the deck as it comes
  }
  const open = [...new Set(strings(stored.open))]
  const places = isRecord(stored.places) ? stored.places : {}
  return {
    open,
    places: Object.fromEntries(open.map(id => [id, readPlace(places[id])])),
    // A setting a later version renamed or took out leaves the Bench
    pinned: [...new Set(strings(stored.pinned))].filter(key => rowKindOf(key) !== null),
    folded: strings(stored.folded)
  }
}

function write (state: WorkspaceState) {
  const { open, places, pinned, folded } = state
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ open, places, pinned, folded }))
  } catch {
    // Storage blocked: the deck holds until the page reloads
  }
}

export const useWorkspace = create<WorkspaceState>((set, get) => {
  const save = (patch: Partial<WorkspaceState>) => {
    set(patch)
    write(get())
  }
  const first = typeof window === 'undefined' ? { open: [], places: {}, pinned: [], folded: [] } : read()

  return {
    peek: null,
    carried: null,
    carrying: null,
    ...first,
    // Under the bar at the left edge unless a place is given: clear of the hole at the scene's middle
    show: (id, x = 8) => {
      if (get().open.includes(id)) {
        // Kept already: unrolled where it stands, and the peek gives way
        const place = get().places[id]
        save({ peek: null, places: place?.rolled ? { ...get().places, [id]: { ...place, rolled: false } } : get().places })
        return
      }
      set({ peek: { id, x } })
    },
    keep: (id, place, before) => {
      const { open, places, peek } = get()
      const rest = open.filter(entry => entry !== id)
      const held = before === undefined && open.includes(id) ? open.indexOf(id) : rest.length
      const index = typeof before === 'string' && rest.includes(before) ? rest.indexOf(before) : held
      // A peek kept without a place stays where it was opened
      const own = places[id] ?? { ...PLACE, x: peek?.id === id ? peek.x : PLACE.x }
      save({
        open: [...rest.slice(0, index), id, ...rest.slice(index)],
        places: { ...places, [id]: { ...own, ...place } },
        peek: peek?.id === id ? null : peek
      })
    },
    close: (id) => {
      const { open, places, peek } = get()
      const rest = { ...places }
      delete rest[id]
      save({ open: open.filter(entry => entry !== id), places: rest, peek: peek?.id === id ? null : peek })
    },
    closePeek: () => { if (get().peek) set({ peek: null }) },
    setCarried: (carried) => set({ carried }),
    pin: (key, at) => {
      if (rowKindOf(key) === null) return
      const before = get().pinned
      const rest = before.filter(entry => entry !== key)
      // The place is counted among the rows as they stood, the carried one still among them
      const held = before.indexOf(key)
      const index = at === undefined ? rest.length : Math.min(Math.max(held >= 0 && held < at ? at - 1 : at, 0), rest.length)
      save({ pinned: [...rest.slice(0, index), key, ...rest.slice(index)] })
    },
    unpin: (key) => save({ pinned: get().pinned.filter(entry => entry !== key) }),
    toggleFold: (id) => {
      const { folded } = get()
      save({ folded: folded.includes(id) ? folded.filter(entry => entry !== id) : [...folded, id] })
    },
    setCarrying: (carrying) => set({ carrying }),
    resetLayout: () => save({ open: [], places: {}, peek: null })
  }
})

// The type a carried setting travels under, from a row's grip to the Bench
export const SETTING_DRAG_TYPE = 'application/x-space-setting'
