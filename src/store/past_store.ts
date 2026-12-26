import { create } from 'zustand'

// The newborn's past while the page carries it and the scene waits (scene.settle), for the page's line meanwhile
// (scene_waits.tsx): the share of its steps still to run and the seconds they will take at the pace so far
// (past_pace.ts). particle_canvas.tsx writes it a few times a second, once a past has lasted long enough to be worth a
// word; 0 while none is shown
interface PastState {
  left: number
  seconds: number | null
}

export const usePastStore = create<PastState>()(() => ({ left: 0, seconds: null }))
