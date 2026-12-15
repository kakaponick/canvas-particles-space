import { create } from 'zustand'
import type { Patch } from '../lib/agent_values'

// The film mode's timeline (film_timeline.tsx): whether its dock is open, the key picked in it, what was
// wrong with the last change, and the film's JSON before each change, to go back to

export interface TimelinePick {
  // The lane's id: a setting's key, or "speed" or "fade"
  lane: string
  index: number
}

// How many changes can be undone
const MOST_UNDO = 50

interface TimelineState {
  open: boolean
  picked: TimelinePick | null
  // Why the last change was not taken, in the planner's own words; empty when it was
  problem: string
  // Bumped by every change the film took, so the dock reads the film again
  revision: number
  // The film's JSON as it was before each change taken, the newest last
  history: Patch[]
  // Changes and undos the planner is still reading the film for, which the dock's header shows
  pending: number
  setOpen: (open: boolean) => void
  pick: (picked: TimelinePick | null) => void
  setProblem: (problem: string) => void
  // A change or an undo starts or ends its reading
  setPending: (change: 1 | -1) => void
  // A change was taken: `before` is the film it was made to
  taken: (before: Patch) => void
  // The newest of the films to go back to, taken off the list; null when there is none
  takeBack: () => Patch | null
  // The film was read again: the dock reads it too
  refresh: () => void
  // Another film was opened: nothing of the last one is kept
  forget: () => void
}

export const useTimelineStore = create<TimelineState>((set, get) => ({
  open: false,
  picked: null,
  problem: '',
  revision: 0,
  history: [],
  pending: 0,
  setOpen: open => set({ open }),
  setPending: change => set(state => ({ pending: Math.max(0, state.pending + change) })),
  pick: picked => set({ picked }),
  setProblem: problem => set({ problem }),
  taken: before => set(state => ({ revision: state.revision + 1, problem: '', history: [...state.history.slice(-(MOST_UNDO - 1)), before] })),
  takeBack: () => {
    const { history } = get()
    if (history.length === 0) return null
    set({ history: history.slice(0, -1), problem: '', picked: null })
    return history[history.length - 1]
  },
  refresh: () => set({ revision: get().revision + 1 }),
  forget: () => set({ picked: null, problem: '', history: [], revision: get().revision + 1 })
}))
