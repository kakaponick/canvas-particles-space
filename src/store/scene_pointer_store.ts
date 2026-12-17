import { create } from 'zustand'

// The gestures on the scene the visitor has tried, so their hints retire one by one (interaction_hints.tsx)
export interface InteractionsUsed {
  // Moved the mouse far enough that a following hole showed it follows
  move: boolean
  // Switched the hole between following and anchored: a click, Enter or Space
  click: boolean
  // Carried the hole: a drag, a finger, W A S D
  drag: boolean
  // Changed the speed: Shift with the wheel, a swipe with 3D off, Page Up or Page Down
  scroll: boolean
  // Turned the 3D camera: a drag or a swipe away from the hole, the arrow keys
  orbit: boolean
  // Zoomed the camera: the wheel, two fingers, a trackpad's pinch, plus and minus
  zoom: boolean
  // Slid the view: a drag with the right or the middle button, two fingers, I J K L
  pan: boolean
  // Opened the scene's menu: a right-click, Shift+F10
  menu: boolean
  // Sent the hole to the middle: a double click or tap, C
  centre: boolean
}

// The scene's menu as it stands open: where it was asked for, CSS pixels, whether that is on the hole, and
// whether the keyboard asked (the focus goes back to the scene when it closes)
export interface SceneMenuAt {
  x: number
  y: number
  onHole: boolean
  byKey: boolean
}

// What the viewer's hand on the scene says to the words over it (particle_canvas.tsx writes it on a change
// alone, never a frame): whether a resting mouse is over a hole it can pick up, whether a hand carries the
// hole, the gestures tried, and how many times the viewer has switched the hole between following and
// anchored on the scene itself. The line of hints (interaction_hints.tsx) confirms such a switch, and says
// for a moment a value the hand moves that the picture does not show as a number (`said` its name and
// `saidValue` the number as its slider writes it: the zoom, the speed, the hole's size), counted by `told`;
// a preset, saved settings coming back, a film or a card change a setting without a word over the scene
interface ScenePointerState {
  overHole: boolean
  carrying: boolean
  used: InteractionsUsed
  switched: number
  said: string
  saidValue: string
  told: number
  menu: SceneMenuAt | null
}

export const useScenePointerStore = create<ScenePointerState>()(() => ({
  overHole: false,
  carrying: false,
  used: { move: false, click: false, drag: false, scroll: false, orbit: false, zoom: false, pan: false, menu: false, centre: false },
  switched: 0,
  said: '',
  saidValue: '',
  told: 0,
  menu: null
}))

// What the scene's menu does, which the canvas alone can do: it holds the hole's spring and the camera of the
// last frame. The canvas sets them while it stands (particle_canvas.tsx), as the opening sets its control
export const sceneHand: {
  // An anchored hole follows from where it stands; a following one is anchored there
  switchHole?: () => void
  centreHole?: () => void
  // Anchors the hole at a point of the screen, CSS pixels
  putHole?: (x: number, y: number) => void
  resetView?: () => void
} = {}
