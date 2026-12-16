import { create } from 'zustand'

// The gestures on the scene the visitor has tried, so their hints retire one by one (interaction_hints.tsx)
export interface InteractionsUsed {
  // Moved the mouse far enough that a following hole showed it follows
  move: boolean
  // Switched the hole between following and anchored: a click, Enter or Space
  click: boolean
  // Carried the hole: a drag, a finger, W A S D
  drag: boolean
  // Changed the speed: the wheel, a swipe with 3D off, Page Up or Page Down
  scroll: boolean
  // Turned the 3D camera: a drag or a swipe away from the hole, the arrow keys
  orbit: boolean
  // Zoomed the camera: two fingers, Ctrl with the wheel or a trackpad's pinch, plus and minus
  zoom: boolean
  // Sent the hole to the middle: a double click or tap, C
  centre: boolean
}

// What the viewer's hand on the scene says to the words over it (particle_canvas.tsx writes it on a change
// alone, never a frame): whether a resting mouse is over a hole it can pick up, whether a hand carries the
// hole, the gestures tried, and how many times the viewer has switched the hole between following and
// anchored on the scene itself. The line of hints (interaction_hints.tsx) confirms such a switch and nothing
// else: a preset, saved settings coming back, a film or the Settings panel change the setting without a word
// over the scene
interface ScenePointerState {
  overHole: boolean
  carrying: boolean
  used: InteractionsUsed
  switched: number
}

export const useScenePointerStore = create<ScenePointerState>()(() => ({
  overHole: false,
  carrying: false,
  used: { move: false, click: false, drag: false, scroll: false, orbit: false, zoom: false, centre: false },
  switched: 0
}))
