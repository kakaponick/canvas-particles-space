import { create } from 'zustand'

// The newborn's past while the page carries it and the scene waits (scene.settle): the share of its steps
// still to run and the seconds they will take at the pace so far (past_pace.ts), for the line the page shows
// meanwhile (scene_waits.tsx). particle_canvas.tsx writes it a few times a second, and only once a past has
// lasted long enough to be worth a word; 0 while none is shown
interface PastState {
  left: number
  seconds: number | null
}

export const usePastStore = create<PastState>()(() => ({ left: 0, seconds: null }))
