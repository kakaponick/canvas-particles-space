import { create } from 'zustand'
import type { CameraKey } from '../lib/camera_keys'
import type { Handle, HandlesSeen } from '../lib/hole_handles'
import type { SceneStill } from '../lib/scene_still'
import type { StartSeen } from '../lib/start_sight'
import { sayOverFilm, useFilmStore } from './film_store'

// The gestures on the scene the visitor has tried, so their hints retire one by one (interaction_hints.tsx)
export interface InteractionsUsed {
  // Moved the mouse far enough that a following hole showed it follows
  move: boolean
  // Switched the hole between following and anchored: a click, Enter or Space
  click: boolean
  // Carried the hole: a drag, a finger, W A S D
  drag: boolean
  // Carried it along one line, by a drag with Shift, or past the middle's hold, with Alt
  dragLine: boolean
  dragFree: boolean
  // Changed the speed: Shift with the wheel, Page Up or Page Down
  scroll: boolean
  // Turned the camera: a drag or a swipe away from the hole, the arrow keys
  orbit: boolean
  // Zoomed the camera: the wheel, two fingers, a trackpad's pinch, plus and minus
  zoom: boolean
  // Slid the view: a drag with the right or the middle button, two fingers, I J K L
  pan: boolean
  // Opened the scene's menu: a right-click, Shift+F10
  menu: boolean
  // Sent the hole to the middle: C, the scene's menu
  centre: boolean
  // Brought the hole to the middle of the view: a double click or tap on it, F, the button over the scene
  frame: boolean
  // Zoomed in on a point: a double click or tap off the hole
  point: boolean
  // Sized the hole by its edge or the square brackets, or by Alt with the wheel
  size: boolean
  sizeWheel: boolean
  // Under Mouse Look: freed the mouse by a click; turned its pace by the wheel with the button held
  lookFree: boolean
  lookPace: boolean
  // Looked from the front, the side or the top: the gizmo over the scene, 1 3 7
  views: boolean
  // Looked from the side opposite one of those: the gizmo's hollow ends, 1 3 7 with Shift
  opposite: boolean
  // Put the camera back where the preset has it: Home, a middle click, the button over the scene
  reset: boolean
  // Went to the view before, and forward again: Backspace, with Shift, the button over the scene
  previous: boolean
  next: boolean
  // Opened the deck: a menu of the bar, the palette
  deck: boolean
  // Dragged the tip of the spin's axis on the hole
  handle: boolean
  // Dragged the knob of the hole's depth
  depth: boolean
  // Placed the flight's start on the scene: its middle or its rim dragged
  start: boolean
  // Carried the second hole
  second: boolean
  // Went down into the hole or left it: G, the button over the scene, the menu
  descent: boolean
  // Went down toward the hole or back up in a descent: the wheel, two fingers, plus and minus, its panel
  descend: boolean
  // Let a descent go by itself, or stopped it: Space, its panel
  play: boolean
  // Looked round in a descent: a drag, a swipe, the arrow keys
  gaze: boolean
  // Looked at the hole, its edge or the sky in a descent: 1 3 7, the menu
  look: boolean
  // Took a step on the settings back, and put it again
  undo: boolean
  redo: boolean
  // Showed the preset in use beside the viewer's settings
  compare: boolean
  // Put the interface away
  hide: boolean
}

// The side a view of the camera looks from (sceneHand.lookFrom)
export type ViewSide = 'front' | 'back' | 'left' | 'right' | 'top' | 'bottom'

// The scene's menu as it stands open: where it was asked for, CSS pixels, whether that is on the hole, and
// whether the keyboard asked (the focus goes back to the scene when it closes)
export interface SceneMenuAt {
  x: number
  y: number
  onHole: boolean
  byKey: boolean
  // A finger's long press asked, and may still be down
  byTouch: boolean
}

// What the viewer's hand on the scene says to the words over it (particle_canvas.tsx writes it on a change
// alone, never a frame): whether a resting mouse is over a hole it can pick up, whether a hand carries a
// hole and which, the handles on the main hole and the one in hand,
// the gestures tried, and how many times the viewer has switched the hole between following and
// anchored on the scene itself. The line of hints (interaction_hints.tsx) confirms such a switch, and says
// for a moment what the hand moves that the picture does not show as a number (`saidValues`: the zoom, the
// speed, the two angles of a turn) or what became of the scene (`said`, and after it `saidValue`, a value or a
// note), counted by `told`, for `saidFor` ms, and aloud to a screen reader where `spoken` (sayOverScene: a step
// taken back, a value copied); saved settings coming back, a film or a card change a setting without a word over the scene
export type SaidValue = readonly [name: string, value: string]

interface ScenePointerState {
  overHole: boolean
  // A resting mouse is on the hole's edge, where a drag sizes it
  overEdge: boolean
  // A hand carries a hole: the main one, or the second while `second`
  carrying: boolean
  // A resting mouse is over the second hole, which a drag carries, or a hand carries it
  second: boolean
  // The handles on the main hole are on show (hole_handles.ts): a resting mouse is near an anchored hole, a
  // finger has tapped the hole, or a hand drags one
  handles: boolean
  // The flight's start is being placed on the scene (togglePlacing): its disc stands over the picture for the hand to
  // drag till a click beside it, Escape or the same button ends it. `start`: the disc is on show, for that or for a
  // moment as its rows move it
  placing: boolean
  start: boolean
  // The handle a resting pointer is on or a hand drags, and whether a hand drags it
  handle: Handle
  handling: boolean
  // Mouse Look has the mouse: it turns the camera, and no cursor is on the scene
  looking: boolean
  // A carried hole holds on to the middle of the frame across (its x) or down (its y): the guides show
  snapX: boolean
  snapY: boolean
  used: InteractionsUsed
  switched: number
  said: string
  saidValue: string
  // The settings the hand moves, each its name and its number as its slider writes it; empty while `said` is what is said
  saidValues: readonly SaidValue[]
  saidFor: number
  spoken: boolean
  told: number
  menu: SceneMenuAt | null
  // What the hand did to the scene last, which the card of controls marks (deck/controls_list.tsx); '' before any
  doing: keyof InteractionsUsed | ''
  // A descent goes by itself: 1 down to the hole, -1 back up, 0 where a hand moves it (descent_hand.ts)
  descentPlays: number
}

// The gestures tried are kept with the browser, so a hint retired stays retired on the next visit
const USED_KEY = 'scene-used-v1'
const NOT_USED: InteractionsUsed = {
  move: false, click: false, drag: false, scroll: false, orbit: false, zoom: false, pan: false, menu: false, centre: false, frame: false, point: false, size: false, views: false,
  opposite: false, reset: false, previous: false, next: false, deck: false, handle: false, depth: false, start: false, second: false, descent: false, descend: false, play: false, gaze: false, look: false,
  undo: false, redo: false, compare: false, hide: false, dragLine: false, dragFree: false, sizeWheel: false, lookFree: false, lookPace: false
}
// A hint speaks of a gesture whatever it lands on: a double click, a handle, a hole dragged, a way down. The act that
// one of these is retires the hint with the act the hint is kept by (interaction_hints.tsx)
const RETIRES: Partial<Record<keyof InteractionsUsed, keyof InteractionsUsed>> = { point: 'frame', depth: 'handle', second: 'drag', play: 'descend', dragLine: 'drag', dragFree: 'drag', sizeWheel: 'size' }
function readUsed (): InteractionsUsed {
  try {
    const kept = JSON.parse(localStorage.getItem(USED_KEY) ?? '{}') as Record<string, unknown>
    const used = { ...NOT_USED }
    for (const key of Object.keys(used) as (keyof InteractionsUsed)[]) used[key] = kept[key] === true
    return used
  } catch {
    return { ...NOT_USED }
  }
}

export const useScenePointerStore = create<ScenePointerState>()(() => ({
  overHole: false,
  overEdge: false,
  carrying: false,
  second: false,
  handles: false,
  placing: false,
  start: false,
  handle: '',
  handling: false,
  looking: false,
  snapX: false,
  snapY: false,
  used: typeof localStorage === 'undefined' ? { ...NOT_USED } : readUsed(),
  switched: 0,
  said: '',
  saidValue: '',
  saidValues: [],
  saidFor: 1200,
  spoken: false,
  told: 0,
  menu: null,
  doing: '',
  descentPlays: 0
}))

useScenePointerStore.subscribe((state, previous) => {
  if (state.used === previous.used) return
  try {
    localStorage.setItem(USED_KEY, JSON.stringify(state.used))
  } catch {
    // A browser that keeps nothing shows the hints again
  }
})

/** Marks a gesture as tried, from wherever it was (the canvas, the deck, the buttons over the scene) */
export function markUsed (kind: keyof InteractionsUsed) {
  const { used, doing } = useScenePointerStore.getState()
  const also = RETIRES[kind] ?? kind
  if (!used[kind] || !used[also]) useScenePointerStore.setState({ used: { ...used, [kind]: true, [also]: true } })
  // A pointer that passes over the scene, or opens the deck, does nothing to it: `doing` changes with what the
  // hand does, never with each move of it
  if (kind !== doing && kind !== 'move' && kind !== 'deck') useScenePointerStore.setState({ doing: kind })
}

// How long a word stands where whoever says it does not ask for more, ms
const SAID_MS = 2400

/** Words where the hints stand, for `ms`: what happened, and a value or a note after it */
export const sayWords = (said: string, saidValue: string, ms: number, spoken: boolean) =>
  useScenePointerStore.setState(state => ({ said, saidValue, saidValues: [], saidFor: ms, spoken, told: state.told + 1 }))

/** The settings a hand moves, there too, each number beside its own name */
export const sayValues = (saidValues: readonly SaidValue[], ms: number) =>
  useScenePointerStore.setState(state => ({ said: '', saidValue: '', saidValues, saidFor: ms, spoken: false, told: state.told + 1 }))

// A word said where the hints stand, by whatever did something the picture may not show: a step taken back
// or put again, a value copied or pasted, a preset applied. It is told to a screen reader too. While films are open the
// scene's words are off the page, and it is said over the film's picture: whoever calls it need not ask which stands
export function sayOverScene (said: string, saidValue = '', ms?: number) {
  if (useFilmStore.getState().open) sayOverFilm(said, saidValue, ms)
  else sayWords(said, saidValue, ms ?? SAID_MS, true)
}

// What the scene's menu does, which the canvas alone can do: it holds the hole's spring and the camera of the
// last frame. The canvas sets them while it stands (particle_canvas.tsx), as the opening sets its control
export const sceneHand: {
  // An anchored hole follows from where it stands; a following one is anchored there
  switchHole?: () => void
  centreHole?: () => void
  // Anchors the hole at a point of the screen, CSS pixels
  putHole?: (x: number, y: number) => void
  // The camera back where the preset in use has it, eased there
  resetView?: () => void
  // The camera eased to a view of the hand's history, laid by `write`; `atOnce`, where a loop leads it from there
  easeView?: (to: Partial<Record<CameraKey, number>>, write: (place: Record<CameraKey, number>) => void, atOnce: boolean) => void
  // Turns the camera by so many degrees round the hole and above it: eased for a step of the buttons over
  // the scene, at once (`eased` false) for each move of a drag on the gizmo, which the press makes one step
  turnBy?: (yawDegrees: number, pitchDegrees: number, eased?: boolean) => void
  // Zooms by a factor about the middle of the view, eased: the plus and the minus over the scene
  zoomBy?: (factor: number) => void
  // The camera looks from one side of the hole, eased
  lookFrom?: (side: ViewSide) => void
  // Brings the hole to the middle of the view at a size that shows what is round it, eased
  frameHole?: () => void
  // The field made anew from where the flight begins now, as if it had flown from there all along
  fillField?: () => void
  // A still of the next frame the scene draws with nothing left out, for a preset (scene_still.ts); a paused
  // scene is drawn once for it. Null where the scene is not the viewer's to see yet
  takeStill?: () => Promise<SceneStill | null>
} = {}

// What the canvas saw in the frame it just drew, told to whoever draws over the scene without a render of
// React's: the canvas calls each one that is set, once a frame, with numbers alone (particle_canvas.tsx)
export const sceneSeen: {
  // The main hole on the screen: its centre and the radius of its shadow, CSS pixels; a radius of 0 while it
  // is not drawn
  hole?: (x: number, y: number, radius: number) => void
  // The second hole the same way, told while the pointer is on it or a hand carries it
  second?: (x: number, y: number, radius: number) => void
  // The handles on the main hole, told while they are on show: the record the canvas keeps of them, read at
  // the call and not kept
  handles?: (seen: HandlesSeen) => void
  // The disc the flight begins in, the same way. `off`: its middle is outside the frame, and the knob stands at the
  // frame's edge toward it
  start?: (seen: StartSeen, knobX: number, knobY: number, off: boolean) => void
} = {}

/** Puts the flight's start on the scene for the hand to place, or away again (particle_canvas.tsx draws and takes it) */
export function togglePlacing () {
  const placing = !useScenePointerStore.getState().placing
  useScenePointerStore.setState({ placing })
}
