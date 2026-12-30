import { create } from 'zustand'
import { NARROW } from '../hooks/use_narrow'
import { timelineHasFoot } from '../hooks/use_timeline_shown'
import { pictureOnShow } from '../lib/film_page'
import { grouped, mergedBenches, mergedDeck, placed, stepped, type Benches } from '../lib/deck_merge'
import type { SimulationPreset } from '../lib/simulation_presets'
import { presetBench } from './preset_bench'
import { BUILT_IN_PRESETS, DEFAULT_PRESET_ID, activePresetOf, usePresetStore } from './preset_store'
import { markUsed, sayOverScene } from './scene_pointer_store'
import { categoryOf, rowKindOf } from './setting_changes'

// The deck as its user arranged it: the cards kept open and where each stands, the settings pinned to the
// Bench of each preset in their order, the groups folded away. All of it outlasts a reload. A card opened from the bar and
// not kept is a peek: it stands under the bar and leaves when another is opened. Kept, it joins the stack
// along the nearer edge, where every kept card stays whole and the frame between the stacks stays free for
// the picture and the next peek; it floats where its user takes it out or asks for that. There are two, a category's
// and a list's (what stands off its defaults, the Bench), so a setting picked in a list is shown in its
// category's card with the list still there

// A card: a category of settings by its id, the list of what stands off its defaults, or the Bench
export type CardId = string
export const CHANGED_CARD = 'changed'
export const BENCH_CARD = 'bench'
// What the mouse, a finger and the keys do (deck/controls_list.tsx)
export const CONTROLS_CARD = 'controls'
// The library of films with the film on show (films_card.tsx)
export const FILMS_CARD = 'films'
// What leads the camera round (deck/motion_card.tsx)
export const MOTION_CARD = 'motion'
// What plays as the page opens (deck/intro_card.tsx)
export const INTRO_CARD = 'intro'
/** Whether a card is one of the lists, which have a peek of their own */
export const isListCard = (id: CardId) => id === CHANGED_CARD || id === BENCH_CARD || id === CONTROLS_CARD || id === FILMS_CARD || id === MOTION_CARD || id === INTRO_CARD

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
  // How tall it stands while it floats, CSS pixels; 0 for as tall as what it holds, up to the window
  height: number
}

// How the hand moves the camera, the user's own and kept with the deck: how fast a drag turns it and the
// wheel zooms it, how fast it goes to a view asked for in one press (camera_ease.ts), how fast a camera going down into the hole turns after the sky by itself and how fast it goes down by
// itself, as multiples of the page's own pace; whether the mouse turns the camera as in a game (Mouse Look) and how
// fast; which way a drag up and the wheel go; whether the
// wheel is a trackpad's two fingers, which slide the view and leave the zoom to a pinch; whether the
// camera glides on after a drag is let go; and whether a key alone, with no Ctrl or Alt, does anything away
// from the scene and a row (the slash, the question mark, H), which a user of speech input turns off
export interface Hand {
  orbit: number
  zoom: number
  move: number
  look: number
  descent: number
  mouseLook: boolean
  mouse: number
  invertOrbit: boolean
  invertZoom: boolean
  trackpad: boolean
  glide: boolean
  keys: boolean
}
export const HAND: Hand = { orbit: 1, zoom: 1, move: 1, look: 1, descent: 1, mouseLook: false, mouse: 1, invertOrbit: false, invertZoom: false, trackpad: false, glide: true, keys: true }
// The ends of the paces: 0.01, where a drag across a 4K screen turns the camera 12 degrees and a notch of the wheel zooms by
// 0.2%, a step or two of what the hand writes; 20, where one pixel turns it 6 degrees, past an arrow key's step, and one
// notch runs through the whole zoom
export const HAND_PACE = { min: 0.01, max: 20, step: 0.01 }

// Where the view's controls (scene_nav.tsx) stand on a narrow screen: the edge they hold to, and how far down the free
// frame between the bar and the screen's foot, 0 its top and 1 its foot, where a thumb reaches them
export interface NavPlace {
  side: 'left' | 'right'
  at: number
}
const NAV_PLACE: NavPlace = { side: 'left', at: 1 }
// How long they take to the edge they are let go by, ms
export const NAV_GLIDE_MS = 180

// How much of a narrow screen the one card takes: its header alone, under the hole, or nearly all of it
export type SheetSize = 'low' | 'half' | 'full'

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
  // How tall the card stood as it was picked up: its stack keeps that much room for it while it is carried
  room: number
}

// A column of rows with its gutters, rem: a card is as wide as its columns, whatever it holds, so no content
// moves it. The bar's height, rem
export const COLUMN_REM = 19
// How far to each side of the frame's middle, where the hole stands, a card keeps clear: a share of the
// window's shorter side, a little over the default hole's radius (8% of it) with its ring
export const CLEAR_SHARE = 0.11
export const BAR_REM = 2.5
// The bar's height as index.css sets --bar, CSS pixels: a finger's target on a narrow screen and under a finger
export const COARSE = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches
export const barPx = (rem: number) => (COARSE || window.matchMedia(NARROW).matches ? 2.75 * rem + 1 : BAR_REM * rem)
export const MOST_COLUMNS = 4

// The room the films' card is given in a stack, rem: its library scrolls inside it (films_card.tsx)
export const FILMS_ROOM_REM = 30

const PLACE: CardPlace = { dock: 'float', x: 8, y: 48, columns: 0, rolled: false, height: 0 }

interface WorkspaceState {
  // The kept cards, in the order they stand in their stacks
  open: readonly CardId[]
  places: Readonly<Record<CardId, CardPlace>>
  // The category opened and not kept, and how far from the left edge it was opened, CSS pixels; and the list
  // opened and not kept. `latest` is the one of the two opened last: a narrow screen shows that one
  peek: { id: CardId, x: number } | null
  list: { id: CardId, x: number } | null
  latest: 'peek' | 'list'
  carried: Carried | null
  // The floating cards from the one behind to the one in front: a press on one brings it forward
  front: readonly CardId[]
  hand: Hand
  nav: NavPlace
  // The deck put away, so the picture is judged with nothing over it (H)
  hidden: boolean
  // Of the deck put away the Bench alone stays, where it stood (Shift+H, a view copied with it)
  benchAlone: boolean
  sheet: SheetSize
  // The settings on the Bench, by their keys, in the order their rows stand (lib/deck_merge.ts): those of the preset in use
  pinned: readonly string[]
  // The Bench of every preset whose user made it another than the preset's own (ownBench), by the preset's id, the one
  // touched last at the end; and the preset whose Bench stands (startBenches)
  benches: Benches
  benchOf: string
  // The groups folded away, each by its category and its names
  folded: readonly string[]
  // The setting a pointer carries by its grip, for what can take it; null while none is carried
  carrying: string | null
  // Opens a card as the peek; one already kept comes into sight where it stands and takes the focus as a peek does.
  // `from` is what opened it, which gets the focus back from Escape or the card's close
  show: (id: CardId, x?: number, from?: HTMLElement | null) => void
  // Shows a card or puts it away, for a button that does both by turns: a kept one put away so is kept again where it
  // stood by the next press, for as long as the page lives, and unrolled
  toggle: (id: CardId, x?: number, from?: HTMLElement | null) => void
  // Keeps a card open: the peek becomes one of the kept, or a kept one takes a new place. It goes before the
  // card named, to the end for null, and stays where it is among the kept when none is given
  keep: (id: CardId, place?: Partial<CardPlace>, before?: CardId | null) => void
  // The card's own close: a kept one forgets where it stood
  close: (id: CardId) => void
  // Puts a peek away, the one that holds the focus or else the one opened last; a kept card that was asked for and holds
  // the focus stays, and gives the focus back to what asked. True where there was anything to do
  closePeek: () => boolean
  raise: (id: CardId) => void
  // A floating card the stacks pushed onto another takes a free place, or joins the stack it is nearer
  settle: (id: CardId) => void
  setHand: (hand: Partial<Hand>) => void
  setNav: (nav: NavPlace) => void
  setHidden: (hidden: boolean) => void
  setSheet: (sheet: SheetSize) => void
  // Empties the Bench, and puts back what the last emptying, or the last Bench laid over it, took
  emptyBench: () => void
  restoreBench: () => void
  // The preset's own Bench again (ownBench)
  resetBench: () => void
  // Lays a whole Bench in place of the one that stands: another preset's, or the one a file brought
  layBench: (keys: readonly string[]) => void
  // What was taken off the Bench at once, until something is pinned again or another preset's stands
  benchBefore: readonly string[]
  // The kept cards Close every card put away, with their places, until a card is kept again
  cardsBefore: { open: readonly CardId[], places: Readonly<Record<CardId, CardPlace>> } | null
  restoreCards: () => void
  setCarried: (carried: Carried | null) => void
  // Pins a setting at a place among the pinned, the end of its category when none is given; one already pinned moves there
  pin: (key: string, at?: number) => void
  // Moves a pinned setting a step up or down (stepped)
  stepPin: (key: string, by: -1 | 1) => void
  unpin: (key: string) => void
  toggleFold: (id: string) => void
  setCarrying: (key: string | null) => void
  resetLayout: () => void
}

const STORAGE_KEY = 'deck-v1'

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const strings = (value: unknown) => Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === 'string') : []

/** A Bench read from storage or a file: a setting a later version renamed or took out leaves it */
export const readBench = (stored: unknown): readonly string[] => grouped([...new Set(strings(stored))].filter(key => rowKindOf(key) !== null), categoryOf)

/** The Bench a preset comes with (preset_bench.ts), which stands until its user changes it */
export const ownBench = (id: string) => presetBench(activePresetOf({ presets: usePresetStore.getState().presets, activeId: id }))
const benchIn = (benches: Benches, id: string) => benches[id] ?? ownBench(id)

// The Benches with one preset's written anew, which goes to the end: the one touched last (lastBench)
function withBench (benches: Benches, id: string, keys: readonly string[]): Benches {
  return { ...Object.fromEntries(Object.entries(benches).filter(([of]) => of !== id)), [id]: keys }
}

// What a stored deck names by a category that has gone into another, by where it stands now: a card opens as
// that category's, and a group folded away stays folded there. The longer name first
const STANDS_NOW: readonly (readonly [before: string, now: string])[] = [
  ['three-d/fine/Move', 'camera/Move'],
  ['three-d', 'camera']
]
function nameNow (stored: string) {
  const moved = STANDS_NOW.find(([before]) => stored === before || stored.startsWith(`${before}/`))
  return moved ? moved[1] + stored.slice(moved[0].length) : stored
}

// A stored place read back: what a later version cannot take falls to a card's own
function readPlace (stored: unknown): CardPlace {
  if (!isRecord(stored)) return PLACE
  const number = (value: unknown, own: number) => typeof value === 'number' && Number.isFinite(value) ? value : own
  return {
    dock: stored.dock === 'left' || stored.dock === 'right' || stored.dock === 'float' ? stored.dock : PLACE.dock,
    x: number(stored.x, PLACE.x),
    y: number(stored.y, PLACE.y),
    columns: Math.min(Math.max(Math.round(number(stored.columns, 0)), 0), MOST_COLUMNS),
    rolled: stored.rolled === true,
    height: Math.max(0, Math.round(number(stored.height, 0)))
  }
}

function readHand (stored: unknown): Hand {
  if (!isRecord(stored)) return HAND
  const pace = (value: unknown) => typeof value === 'number' && Number.isFinite(value) ? Math.min(Math.max(value, HAND_PACE.min), HAND_PACE.max) : 1
  const flag = (value: unknown, own: boolean) => typeof value === 'boolean' ? value : own
  return {
    orbit: pace(stored.orbit),
    zoom: pace(stored.zoom),
    move: pace(stored.move),
    look: pace(stored.look),
    descent: pace(stored.descent),
    mouseLook: flag(stored.mouseLook, HAND.mouseLook),
    mouse: pace(stored.mouse),
    invertOrbit: flag(stored.invertOrbit, HAND.invertOrbit),
    invertZoom: flag(stored.invertZoom, HAND.invertZoom),
    trackpad: flag(stored.trackpad, HAND.trackpad),
    glide: flag(stored.glide, HAND.glide),
    keys: flag(stored.keys, HAND.keys)
  }
}

function readNav (stored: unknown): NavPlace {
  if (!isRecord(stored) || (stored.side !== 'left' && stored.side !== 'right') || typeof stored.at !== 'number' || !Number.isFinite(stored.at)) return NAV_PLACE
  return { side: stored.side, at: Math.min(Math.max(stored.at, 0), 1) }
}

function read () {
  let stored: Record<string, unknown> = {}
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? 'null')
    if (isRecord(parsed)) stored = parsed
  } catch {
    // Storage blocked or its text unreadable: the deck as it comes
  }
  const cards = strings(stored.open)
  const open = [...new Set(cards.map(nameNow))]
  const places = isRecord(stored.places) ? stored.places : {}
  return {
    open,
    // Its own place, or that of the card that went into it
    places: Object.fromEntries(open.map(id => [id, readPlace(places[cards.includes(id) ? id : cards.find(card => nameNow(card) === id) ?? id])])),
    // A deck stored with one Bench for every preset (before 25.12.2026) holds it under "pinned": it stands until
    // startBenches gives it to the preset in use
    pinned: readBench(stored.pinned),
    benches: isRecord(stored.benches) ? Object.fromEntries(Object.entries(stored.benches).map(([id, keys]) => [id, readBench(keys)])) : {},
    folded: [...new Set(strings(stored.folded).map(nameNow))],
    hand: readHand(stored.hand),
    nav: readNav(stored.nav)
  }
}

type StoredDeck = Pick<WorkspaceState, 'open' | 'places' | 'benches' | 'folded' | 'hand' | 'nav'>

// The deck as this page and the storage last had it alike: what this page changed since is what a write changes
// there, and what another page of this browser wrote stays. The Benches come in from there too; the cards, the
// folds and the hand stay on this page as its user has them
let alike: StoredDeck | null = null

function write (state: WorkspaceState) {
  const own = partsOf(state)
  try {
    const next = window.localStorage.getItem(STORAGE_KEY) === null ? own : mergedDeck(alike ?? own, own, partsOf(read()))
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    alike = { ...own, benches: next.benches }
    takeBenches(next.benches)
  } catch {
    // Storage blocked: the deck holds until the page reloads
  }
}

const partsOf = ({ open, places, benches, folded, hand, nav }: StoredDeck): StoredDeck => ({ open, places, benches, folded, hand, nav })

// Scrolls a stack by the least that shows a card's header where the card begins: the header stays in sight at
// the stack's top by itself, so asked where it is, it may be at the card's end
function bringHeader (card: HTMLElement) {
  const stack = card.closest<HTMLElement>('[data-stack]')
  const header = card.querySelector<HTMLElement>(':scope > header')
  if (!stack || !header) return
  stack.scrollTop = Math.max(Math.min(stack.scrollTop, card.offsetTop), card.offsetTop + header.offsetHeight - stack.clientHeight)
}

// Scrolls a stack by the least that shows a card whole, or from its start where the stack has not the height for it
function bringCard (card: HTMLElement) {
  const stack = card.closest<HTMLElement>('[data-stack]')
  if (!stack) return
  stack.scrollTop = Math.max(Math.min(stack.scrollTop, card.offsetTop), Math.min(card.offsetTop, card.offsetTop + card.offsetHeight - stack.clientHeight))
}

// Keeps a docked card's header at the height of the window it was pressed at, as the card rolls up or unrolls.
// Where the stack's rows end too soon to scroll that far, room is left under them, and it goes as the stack is
// scrolled back
function holdHeader (card: HTMLElement, at: number) {
  const stack = card.closest<HTMLElement>('[data-stack]')
  if (!stack) return
  stack.style.paddingBottom = ''
  stack.onscroll = null
  const target = card.offsetTop - (at - stack.getBoundingClientRect().top)
  stack.scrollTop = target
  if (stack.scrollTop >= target - 1) return
  // Room enough for any place first, so the stack's height and its rows' end can be read
  stack.style.paddingBottom = `${window.innerHeight}px`
  stack.scrollTop = target
  const room = target + stack.clientHeight - (stack.scrollHeight - window.innerHeight)
  stack.style.paddingBottom = `${Math.max(room, 0)}px`
  stack.onscroll = () => {
    const left = parseFloat(stack.style.paddingBottom) || 0
    const need = stack.scrollTop > 0 ? stack.scrollTop + stack.clientHeight - (stack.scrollHeight - left) : 0
    if (need >= left - 0.5) return
    stack.style.paddingBottom = need > 0 ? `${need}px` : ''
    if (need <= 0) stack.onscroll = null
  }
}

// Puts the Benches of every page in this one's, the one that stands included
function takeBenches (benches: Benches) {
  const { benches: before, benchOf, pinned } = useWorkspace.getState()
  if (JSON.stringify(benches) === JSON.stringify(before)) return
  const standing = benchIn(benches, benchOf)
  useWorkspace.setState({ benches, ...(JSON.stringify(standing) === JSON.stringify(pinned) ? {} : { pinned: standing }) })
}

export const useWorkspace = create<WorkspaceState>((set, get) => {
  const save = (patch: Partial<WorkspaceState>) => {
    set(patch)
    write(get())
  }
  // The Bench that stands, written as its preset's own
  const bench = (pinned: readonly string[], benchBefore: readonly string[] = []) =>
    save({ pinned, benchBefore, benches: withBench(get().benches, get().benchOf, pinned) })
  const first = typeof window === 'undefined' ? { open: [], places: {}, pinned: [], benches: {}, folded: [], hand: HAND, nav: NAV_PLACE } : read()
  alike = partsOf(first)
  // What opened each peek, for the focus to go back to: what was named, or what held the focus as it opened. Where that is gone, or nothing held it, the focus goes to the
  // picture (pictureOnShow)
  const openers: Record<'peek' | 'list', HTMLElement | null> = { peek: null, list: null }
  const focused = () => {
    const active = document.activeElement
    return active instanceof HTMLElement && active !== document.body ? active : null
  }
  // Whether the focus has nowhere better to be than where the card goes: it stands in the card, or nowhere
  const loose = (id: CardId) => {
    const active = document.activeElement
    return !active || active === document.body || !active.isConnected || active.closest(`[data-card="${id}"]`) !== null
  }
  const back = (opener: HTMLElement | null) => (opener?.isConnected ? opener : pictureOnShow())?.focus({ preventScroll: true })
  // Puts one of the two peeks away, the focus back to what opened it where the focus has nowhere better: it
  // stood in the card that goes, or nowhere
  const shut = (slot: 'peek' | 'list') => {
    const entry = get()[slot]
    if (!entry) return false
    const free = loose(entry.id)
    set({ [slot]: null, latest: slot === 'peek' ? 'list' : 'peek' } as Partial<WorkspaceState>)
    if (free) back(openers[slot])
    openers[slot] = null
    return true
  }
  // The kept card that was asked for and took the focus, with what asked for it, until the focus goes elsewhere: Escape
  // in it much later is no way back to that
  let asked: { id: CardId, opener: HTMLElement | null } | null = null
  const forgetAsked = () => {
    asked = null
    document.removeEventListener('focusin', watchFocus)
  }
  const watchFocus = ({ target }: FocusEvent) => {
    if (asked && target instanceof Element && !target.closest(`[data-card="${asked.id}"], [role="menu"]`)) forgetAsked()
  }
  // Brings a kept card before its viewer: over the other floating ones, or into sight in its stack, whole where the
  // stack has the height for it, else from its header; and gives it the focus. A narrow screen shows one card, the one
  // opened last, so it stands in that place there too
  const bringForth = (id: CardId, x: number, from: HTMLElement | null) => {
    const opener = from ?? focused()
    if (window.matchMedia(NARROW).matches) {
      const slot = isListCard(id) ? 'list' : 'peek'
      set({ [slot]: { id, x }, latest: slot } as Partial<WorkspaceState>)
    }
    get().raise(id)
    requestAnimationFrame(() => {
      const card = document.querySelector<HTMLElement>(`[data-card="${id}"]`)
      if (!card) return
      const stack = card.closest<HTMLElement>('[data-stack]')
      if (stack && card.offsetHeight <= stack.clientHeight) card.scrollIntoView({ block: 'nearest' })
      else if (stack) stack.scrollTop = card.offsetTop
      // The card of controls leaves the focus on the scene, as its peek does (deck/card.tsx)
      if (id === CONTROLS_CARD && document.activeElement instanceof HTMLCanvasElement) return
      card.focus({ preventScroll: true })
      asked = { id, opener }
      document.addEventListener('focusin', watchFocus)
    })
  }
  // Where each card put away by the button that shows it stood (toggle); and the order of each stack with those away in
  // their places, so several come back as they stood in whatever turn
  const putAwayAt = new Map<CardId, CardPlace>()
  const stackOrder = new Map<Dock, CardId[]>()
  const dockedWith = (dock: Dock) => get().open.filter(entry => get().places[entry]?.dock === dock)
  // The order as it stands now, the cards away kept after the one they stood after
  const noteOrder = (dock: Dock) => {
    const docked = dockedWith(dock)
    const before = (stackOrder.get(dock) ?? []).filter(entry => docked.includes(entry) || putAwayAt.get(entry)?.dock === dock)
    // The docked ones may have been moved since: they take the docked places in the order they stand
    const standing = docked.filter(entry => before.includes(entry))
    let at = 0
    const order = before.map(entry => docked.includes(entry) ? standing[at++] : entry)
    docked.forEach((entry, index) => { if (!order.includes(entry)) order.splice(index === 0 ? 0 : order.indexOf(docked[index - 1]) + 1, 0, entry) })
    stackOrder.set(dock, order)
  }
  // A card about to float where others already do takes the free place nearest to where it stood: beside one
  // of them or under one, where what the stacks leave of the window has the room. Whether it found one
  const clearOf = (id: CardId, next: CardPlace, others: readonly CardId[]) => {
    const own = document.querySelector(`[data-card="${id}"]`)?.getBoundingClientRect()
    const rects = others.map(other => document.querySelector(`[data-card="${other}"]`)?.getBoundingClientRect()).filter(rect => rect !== undefined)
    if (!own || rects.length === 0) return true
    const gap = 8
    const { open, places } = get()
    const page = getComputedStyle(document.documentElement)
    const rem = parseFloat(page.fontSize) || 16
    // Over a film's transport and its timeline, where they stand
    const floor = window.innerHeight - gap - (parseFloat(page.getPropertyValue('--dock-foot')) || 0)
    const stacked =(side: Dock) => open.some(entry => entry !== id && places[entry]?.dock === side)
    const from = gap + (stacked('left') ? COLUMN_REM * rem : 0)
    const to = window.innerWidth - gap - (stacked('right') ? COLUMN_REM * rem : 0)
    const covers = (x: number, y: number) => rects.some(rect => x < rect.right && x + own.width > rect.left && y < rect.bottom && y + own.height > rect.top)
    const held = Math.min(Math.max(next.x, from), Math.max(from, to - own.width))
    if (!covers(held, next.y)) return true
    const top = next.y
    // Not across the frame's middle either, where the hole stands
    const middle = window.innerWidth / 2
    const clear = CLEAR_SHARE * Math.min(window.innerWidth, window.innerHeight)
    const overHole = (x: number) => x < middle + clear && x + own.width > middle - clear
    const xs = [from, to - own.width, ...rects.flatMap(rect => [rect.right + gap, rect.left - gap - own.width])]
    const ys = [top, ...rects.map(rect => rect.bottom + gap)]
    let best: { x: number, y: number, far: number } | null = null
    for (const y of ys) {
      for (const x of xs) {
        if (x < from || x + own.width > to || y < top || y + own.height > floor || covers(x, y) || overHole(x)) continue
        const far = Math.abs(x - next.x) + Math.abs(y - next.y)
        if (!best || far < best.far) best = { x, y, far }
      }
    }
    if (!best) return false
    next.x = best.x
    next.y = best.y
    return true
  }

  return {
    peek: null,
    list: null,
    latest: 'peek',
    carried: null,
    carrying: null,
    front: [],
    hidden: false,
    benchAlone: false,
    sheet: 'half',
    benchOf: DEFAULT_PRESET_ID,
    benchBefore: [],
    cardsBefore: null,
    ...first,
    // Under the bar at the left edge unless a place is given: clear of the hole at the scene's middle
    show: (id, x = 8, from = null) => {
      if (get().open.includes(id)) {
        // Kept already: unrolled where it stands and brought forth
        const place = get().places[id]
        if (place?.rolled) save({ places: { ...get().places, [id]: { ...place, rolled: false } } })
        bringForth(id, x, from)
        return
      }
      // Put away by its button: back at its place in its stack
      const last = putAwayAt.get(id)
      if (last) {
        putAwayAt.delete(id)
        const { open, places } = get()
        const order = stackOrder.get(last.dock) ?? []
        const docked = dockedWith(last.dock)
        const next = order.slice(order.indexOf(id) + 1).find(entry => docked.includes(entry))
        const index = next === undefined ? open.length : open.indexOf(next)
        save({ open: [...open.slice(0, index), id, ...open.slice(index)], places: { ...places, [id]: { ...last, rolled: false } }, cardsBefore: null })
        bringForth(id, x, from)
        return
      }
      // The films stand beside the picture they play in for as long as it lasts, never over it: docked under their
      // button from the first
      if (id === FILMS_CARD && !window.matchMedia(NARROW).matches) {
        const opener = from ?? focused()
        get().keep(id, { dock: 'right' }, null)
        bringForth(id, x, opener)
        return
      }
      const slot = isListCard(id) ? 'list' : 'peek'
      const standing = get()[slot]?.id === id
      openers[slot] = from ?? focused()
      set({ [slot]: { id, x }, latest: slot } as Partial<WorkspaceState>)
      // A card that comes takes the focus by itself (deck/card.tsx); one that stands already is given it, once the
      // menu that asked has gone. The card of controls leaves it on the scene
      if (!standing) return
      requestAnimationFrame(() => {
        if (id === CONTROLS_CARD && document.activeElement instanceof HTMLCanvasElement) return
        document.querySelector<HTMLElement>(`[data-card="${id}"]`)?.focus({ preventScroll: true })
      })
    },
    toggle: (id, x = 8, from = null) => {
      const { open, places } = get()
      if (cardShown(get(), id) && !cardInSight(get(), id)) {
        get().show(id, x, from)
        return
      }
      if (cardShown(get(), id)) {
        const place = open.includes(id) ? places[id] : undefined
        if (place) noteOrder(place.dock)
        get().close(id)
        if (place) putAwayAt.set(id, place)
        return
      }
      get().show(id, x, from)
    },
    keep: (id, place, before) => {
      putAwayAt.delete(id)
      const { open, places, peek, list } = get()
      const rest = open.filter(entry => entry !== id)
      const held = before === undefined && open.includes(id) ? open.indexOf(id) : rest.length
      const index = typeof before === 'string' && rest.includes(before) ? rest.indexOf(before) : held
      // Where it stands now, for the place it is given
      const stands = document.querySelector(`[data-card="${id}"]`)?.getBoundingClientRect()
      const own = places[id] ?? { ...PLACE, x: stands?.left ?? (peek?.id === id ? peek.x : list?.id === id ? list.x : PLACE.x) }
      const next = { ...own, ...place }
      // A peek kept by its pin, with no word of where: the stack along the edge it stands nearer, or the
      // other one where a floating card stands over the nearer stack's place and not over the other's, so
      // keeping a card moves no card its user placed
      if (!places[id] && place?.dock === undefined) {
        const strip = COLUMN_REM * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16)
        const floats = rest.filter(entry => places[entry]?.dock === 'float')
          .map(entry => document.querySelector(`[data-card="${entry}"]`)?.getBoundingClientRect()).filter(rect => rect !== undefined)
        const covered = (side: Dock) => floats.some(rect => side === 'left' ? rect.left < strip : rect.right > window.innerWidth - strip)
        const nearer: Dock = (stands ? stands.left + stands.width / 2 : next.x) < window.innerWidth / 2 ? 'left' : 'right'
        const other: Dock = nearer === 'left' ? 'right' : 'left'
        next.dock = covered(nearer) && !covered(other) ? other : nearer
      }
      // One asked to float with no place named takes the free place nearest to where it stands, and where
      // none is free stands there over what does: its user asked for it, and moves it
      if (next.dock === 'float' && place?.x === undefined && place?.y === undefined && places[id]?.dock !== 'float') {
        clearOf(id, next, rest.filter(entry => places[entry]?.dock === 'float'))
      }
      // One that joins a stack which has no room for it whole rolls the others there up to their headers,
      // so it stands in sight under them and every kept card still shows its name and its count
      let stood = places
      if (next.dock !== 'float' && places[id]?.dock !== next.dock && !next.rolled) {
        const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
        const rows = document.querySelectorAll(`[data-card="${id}"] [data-setting-key]`).length
        const tall = id === FILMS_CARD ? FILMS_ROOM_REM * rem : rows > 0 ? (rows * 1.625 + 5) * rem : stands?.height ?? 0
        const others = rest.filter(entry => places[entry]?.dock === next.dock && !places[entry].rolled)
        // The films give way down to their own room
        const heldBy = (entry: CardId) => entry === FILMS_CARD ? FILMS_ROOM_REM * rem : document.querySelector(`[data-card="${entry}"]`)?.getBoundingClientRect().height ?? 0
        const held = others.reduce((sum, entry) => sum + heldBy(entry), 0)
        if (held + tall > window.innerHeight - barPx(rem)) stood = { ...places, ...Object.fromEntries(others.map(entry => [entry, { ...places[entry], rolled: true }])) }
      }
      // The focus the card holds as it moves to another layer goes to its handle there
      const focused = document.activeElement?.closest(`[data-card="${id}"]`) !== null && document.activeElement !== null
      const after = [...rest.slice(0, index), id, ...rest.slice(index)]
      // What a docked card does to its stack's scroll: one that joins is shown by its header, one moved along it
      // whole, one rolled or unrolled holds its header where it was, and one left as it was moves nothing
      const stayed = next.dock !== 'float' && places[id]?.dock === next.dock
      const moved = stayed && after.filter(entry => entry === id || places[entry]?.dock === next.dock).join() !== open.filter(entry => places[entry]?.dock === next.dock).join()
      const headerAt = stayed && !moved && next.rolled !== own.rolled ? document.querySelector(`[data-card="${id}"] > header`)?.getBoundingClientRect().top : undefined
      save({
        open: after,
        places: { ...stood, [id]: next },
        peek: peek?.id === id ? null : peek,
        list: list?.id === id ? null : list,
        cardsBefore: null
      })
      get().raise(id)
      requestAnimationFrame(() => {
        const card = document.querySelector<HTMLElement>(`[data-card="${id}"]`)
        // Its header, never the card: a card taller than its stack would be scrolled to the stack's top, and
        // the rolled cards over it out of sight
        if (card && next.dock !== 'float') {
          if (!stayed) bringHeader(card)
          else if (moved) bringCard(card)
          else if (headerAt !== undefined) holdHeader(card, headerAt)
        }
        const active = document.activeElement
        if (focused && (!active || active === document.body || !active.isConnected)) card?.querySelector<HTMLElement>('[data-card-handle]')?.focus({ preventScroll: true })
      })
    },
    close: (id) => {
      putAwayAt.delete(id)
      const { open, places, peek, list } = get()
      if (!open.includes(id)) {
        if (peek?.id === id) shut('peek')
        else if (list?.id === id) shut('list')
        return
      }
      const rest = { ...places }
      delete rest[id]
      const free = loose(id)
      const opener = asked?.id === id ? asked.opener : null
      save({
        open: open.filter(entry => entry !== id),
        places: rest,
        front: get().front.filter(entry => entry !== id),
        peek: peek?.id === id ? null : peek,
        list: list?.id === id ? null : list
      })
      if (free) back(opener)
      if (asked?.id === id) forgetAsked()
    },
    closePeek: () => {
      const { peek, list, latest } = get()
      const within = (entry: { id: CardId } | null) => entry !== null && (document.activeElement?.closest(`[data-card="${entry.id}"]`) ?? null) !== null
      if (asked && within(asked)) {
        const { opener } = asked
        forgetAsked()
        back(opener)
        return true
      }
      const slot = within(peek) ? 'peek' : within(list) ? 'list' : latest === 'list' && list ? 'list' : peek ? 'peek' : 'list'
      return shut(slot)
    },
    raise: (id) => {
      const { front } = get()
      if (front[front.length - 1] !== id) set({ front: [...front.filter(entry => entry !== id), id] })
    },
    settle: (id) => {
      const { open, places } = get()
      const place = places[id]
      if (!place || place.dock !== 'float') return
      const next = { ...place }
      if (clearOf(id, next, open.filter(entry => entry !== id && places[entry]?.dock === 'float'))) {
        if (next.x !== place.x || next.y !== place.y) save({ places: { ...places, [id]: next } })
        return
      }
      const rect = document.querySelector(`[data-card="${id}"]`)?.getBoundingClientRect()
      const middle = rect ? rect.left + rect.width / 2 : place.x
      save({ places: { ...places, [id]: { ...place, dock: middle < window.innerWidth / 2 ? 'left' : 'right', rolled: false } } })
    },
    setHand: (hand) => save({ hand: { ...get().hand, ...hand } }),
    setNav: (nav) => save({ nav }),
    setHidden: (hidden) => {
      set({ hidden, benchAlone: false })
      if (hidden) markUsed('hide')
    },
    setSheet: (sheet) => set({ sheet }),
    emptyBench: () => {
      const { pinned } = get()
      if (pinned.length > 0) bench([], pinned)
    },
    restoreBench: () => {
      const { benchBefore } = get()
      if (benchBefore.length > 0) bench(benchBefore)
    },
    resetBench: () => putBench(get().benchOf, undefined),
    layBench: keys => bench(grouped(keys, categoryOf), get().pinned),
    setCarried: (carried) => set({ carried }),
    pin: (key, at) => {
      if (rowKindOf(key) !== null) bench(placed(get().pinned, key, at, categoryOf))
    },
    stepPin: (key, by) => bench(stepped(get().pinned, key, by, categoryOf)),
    unpin: key => bench(get().pinned.filter(entry => entry !== key), get().benchBefore),
    toggleFold: (id) => {
      const { folded } = get()
      save({ folded: folded.includes(id) ? folded.filter(entry => entry !== id) : [...folded, id] })
    },
    setCarrying: (carrying) => set({ carrying }),
    // Close every card: the kept ones are put by with their places, to put back until a card is kept again
    resetLayout: () => {
      putAwayAt.clear()
      const { open, places } = get()
      save({ open: [], places: {}, peek: null, list: null, front: [], cardsBefore: open.length > 0 ? { open, places } : get().cardsBefore })
    },
    restoreCards: () => {
      const { cardsBefore } = get()
      if (cardsBefore) save({ open: cardsBefore.open, places: cardsBefore.places, cardsBefore: null })
    }
  }
})

// Another page of this browser wrote its deck: the Benches it changed are this one's too
if (typeof window !== 'undefined') {
  window.addEventListener('storage', ({ key, newValue }) => {
    if (key !== STORAGE_KEY || newValue === null || alike === null) return
    const { benches } = read()
    const next = mergedBenches(alike.benches, useWorkspace.getState().benches, benches)
    alike = { ...alike, benches }
    takeBenches(next)
  })
}

/** Whether the Bench stands off the one its preset comes with, where that holds anything to go back to */
export function benchOff ({ pinned, benchOf }: Pick<WorkspaceState, 'pinned' | 'benchOf'> = useWorkspace.getState()) {
  const own = ownBench(benchOf)
  return own.length > 0 && own.join() !== pinned.join()
}

/** The preset whose Bench was touched last and holds something, beside the one in use: what an empty Bench offers */
export function lastBench ({ benches, benchOf }: Pick<WorkspaceState, 'benches' | 'benchOf'>): Readonly<SimulationPreset> | null {
  const presets = [...BUILT_IN_PRESETS, ...usePresetStore.getState().presets]
  for (const id of Object.keys(benches).reverse()) {
    const preset = id !== benchOf && benches[id].length > 0 ? presets.find(entry => entry.id === id) : undefined
    if (preset) return preset
  }
  return null
}

/** Gives a preset a Bench of its own while another's stands: one a file brought with the preset */
export function giveBench (id: string, keys: readonly string[]) {
  const state = useWorkspace.getState()
  if (id === state.benchOf) return state.layBench(keys)
  useWorkspace.setState({ benches: { [id]: keys, ...state.benches } })
  write(useWorkspace.getState())
}

/** Puts a preset's Bench as a step had it (setting_history.ts); none takes its entry away */
export function putBench (id: string, keys: readonly string[] | undefined) {
  const { benches, benchOf } = useWorkspace.getState()
  const rest = Object.fromEntries(Object.entries(benches).filter(([of]) => of !== id))
  useWorkspace.setState({ benches: keys ? { ...rest, [id]: keys } : rest, ...(id === benchOf ? { pinned: keys ?? ownBench(id), benchBefore: [] } : {}) })
  write(useWorkspace.getState())
}

/**
 * Every preset has a Bench of its own: the one that stands is that of the preset in use, however the preset
 * came to be in use (its row, the palette, a step taken back, an agent). It is the one the preset comes with until
 * its user changes it. A preset saved from the settings as they stand takes the Bench as it stands where that was
 * changed, and one deleted takes its Bench with it. Call once the stored
 * settings, and the preset they started from, are back (main.tsx)
 */
export function startBenches () {
  const { pinned, benches } = useWorkspace.getState()
  const { activeId } = usePresetStore.getState()
  useWorkspace.setState({
    benchOf: activeId,
    pinned: benches[activeId] ?? (pinned.length > 0 ? pinned : ownBench(activeId)),
    benches: benches[activeId] || pinned.length === 0 ? benches : withBench(benches, activeId, pinned)
  })
  usePresetStore.subscribe((state, previous) => {
    if (state.activeId === previous.activeId && state.presets === previous.presets) return
    const { benches, benchOf, pinned } = useWorkspace.getState()
    const id = state.activeId
    const kept = Object.fromEntries(Object.entries(benches)
      .filter(([of]) => state.presets.some(preset => preset.id === of) || !previous.presets.some(preset => preset.id === of)))
    // Saved in this very change: its entry is new, or written anew
    const saved = state.presets.find(preset => preset.id === id)
    const fresh = saved !== undefined && id !== benchOf && !previous.presets.includes(saved)
    // One a preset came with goes on by what the saved one sets itself, but for the settings that preset named beside
    const named = BUILT_IN_PRESETS.some(preset => preset.id === benchOf && preset.bench)
    const taken = fresh && (benchOf in benches || named)
    // Another page's preset came or was written: this one's deck stands as it stood, and writes nothing over
    // that page's. The preset in use written anew has another Bench where it is its own that stands
    if (id === benchOf && Object.keys(kept).length === Object.keys(benches).length) {
      if (!(id in benches) && ownBench(id).join() !== pinned.join()) useWorkspace.setState({ pinned: ownBench(id) })
      return
    }
    const own = !taken ? benchIn(kept, id) : benchOf in benches ? pinned : grouped([...new Set([...pinned, ...ownBench(id)])], categoryOf)
    useWorkspace.setState({
      benches: taken ? withBench(kept, id, own) : kept,
      ...(id === benchOf ? {} : { benchOf: id, pinned: own, benchBefore: [] })
    })
    write(useWorkspace.getState())
  })
}

/** What of the deck stands: all of it, the Bench alone, or none */
export type DeckShown = 'all' | 'bench' | 'none'
export const deckShown = ({ hidden, benchAlone }: Pick<WorkspaceState, 'hidden' | 'benchAlone'>): DeckShown => !hidden ? 'all' : benchAlone ? 'bench' : 'none'

/** Leaves so much of the deck; the focus a card held as it went goes to the picture. The Bench comes unrolled */
export function showDeck (shown: DeckShown) {
  const { places, setHidden } = useWorkspace.getState()
  setHidden(shown !== 'all')
  if (shown === 'bench') {
    const place = places[BENCH_CARD]
    useWorkspace.setState({ benchAlone: true, ...(place?.rolled ? { places: { ...places, [BENCH_CARD]: { ...place, rolled: false } } } : {}) })
  }
  if (shown !== 'all') pictureOnShow()?.focus({ preventScroll: true })
}

/** Leaves the Bench alone, or brings the whole deck back; an empty Bench would leave nothing to work with, and says so */
export function toggleBenchAlone () {
  const state = useWorkspace.getState()
  if (deckShown(state) === 'bench') showDeck('all')
  else if (state.pinned.length === 0) sayOverScene(...BENCH_EMPTY)
  else showDeck('bench')
}
export const BENCH_EMPTY = ['The Bench is empty', 'Put a setting on it first'] as const

/** The one card a narrow screen has room for: the peek opened last, else the card kept last */
export const sheetCard = ({ peek, list, latest, open }: Pick<WorkspaceState, 'peek' | 'list' | 'latest' | 'open'>): CardId | null =>
  (latest === 'list' ? list ?? peek : peek ?? list)?.id ?? open[open.length - 1] ?? null

/** Whether a card is before the eye: it shows, and on a narrow screen it is the one there, with no timeline in its place */
export const cardInSight = (state: WorkspaceState, id: CardId) =>
  cardShown(state, id) && (!window.matchMedia(NARROW).matches || (sheetCard(state) === id && !timelineHasFoot()))

/** Whether a card shows, as a peek or kept */
export const cardShown = ({ peek, list, open }: WorkspaceState, id: CardId) => peek?.id === id || list?.id === id || open.includes(id)

/**
 * Opens the card of controls, or puts it away: the question mark, the bar's menu, the scene's menu, the line of
 * hints. It opens at the left, whatever opened it, clear of the hole and of the view's controls it speaks of;
 * a deck put away comes back with it. The scene keeps or takes the focus, so the key just read works, and Escape
 * closes the card from there; opened by the bar's menu, or while a film stands over the scene, the card takes it
 */
export function toggleControls (from: HTMLElement | null = null) {
  const state = useWorkspace.getState()
  if (state.hidden) state.setHidden(false)
  else if (cardShown(state, CONTROLS_CARD)) {
    state.toggle(CONTROLS_CARD)
    return
  }
  const scene = from?.closest('[data-deck-bar]') ? null : document.querySelector<HTMLElement>('canvas[role="application"][tabindex="0"]')
  scene?.focus({ preventScroll: true })
  if (cardShown(state, CONTROLS_CARD)) state.show(CONTROLS_CARD, undefined, scene ?? from)
  else state.toggle(CONTROLS_CARD, undefined, scene ?? from)
}

// The type a carried setting travels under, from a row's grip to the Bench
export const SETTING_DRAG_TYPE = 'application/x-space-setting'
