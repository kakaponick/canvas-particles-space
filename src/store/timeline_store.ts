import { create } from 'zustand'
import type { KeyClip } from '../lib/film_timeline'
import { stepBack, stepMade, stepOn, turnLost, type FilmStep, type FilmSteps, type Standing, type TimelinePick } from '../lib/film_steps'

// The film mode's timeline (film_timeline.tsx): whether its dock is open, the keys picked in it and the ones in the
// hand, how far its time is zoomed in, what was wrong with the last change, and the steps made on the film, to go back
// and forth over (film_session.ts makes and takes them, whether the dock is open or not). That the dock is open
// outlasts a reload; the rest lives with the film
const STORAGE_KEY = 'film-timeline-v1'

function wasOpen () {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'open'
  } catch {
    return false
  }
}

function keepOpen (open: boolean) {
  try {
    window.localStorage.setItem(STORAGE_KEY, open ? 'open' : 'closed')
  } catch {
    // The browser keeps nothing for this page: it is open until the page goes
  }
}

// Keys that are being moved together, by a drag or by the arrows, and the seconds they go by: the film does not have
// them there yet
export interface TimelineHeld {
  picks: readonly TimelinePick[]
  by: number
}

interface TimelineState extends FilmSteps {
  open: boolean
  // The keys picked, the last one picked last
  picks: readonly TimelinePick[]
  held: TimelineHeld | null
  // The keys last copied here, for the dock's Paste, which a finger has in place of the keyboard's; into another film too
  copied: KeyClip | null
  // How many times the width in sight the whole film takes: 1 shows all of it
  zoom: number
  // Why the last change was not taken, in the planner's own words; empty when it was, and once another key is
  // picked or let go
  problem: string
  // Bumped by every change the film took, so the dock reads the film again
  revision: number
  // Changes and undos the film is still being read or its picture made for, which the dock's header shows
  pending: number
  setOpen: (open: boolean) => void
  pick: (picks: readonly TimelinePick[]) => void
  hold: (held: TimelineHeld | null) => void
  setZoom: (zoom: number) => void
  setProblem: (problem: string) => void
  // A change or an undo starts or ends its work
  setPending: (change: 1 | -1) => void
  // A step was made: `step` holds the film before it
  taken: (step: FilmStep) => void
  // A turn of the camera was let go by a seek
  letTurnGo: (step: FilmStep) => void
  // The newest step taken back, or the one last taken back put again: the film to go to; null when there is none
  takeBack: (stands: Standing) => FilmStep | null
  putAgain: (stands: Standing) => FilmStep | null
  // The film was read again: the dock reads it too, with the keys then picked, where they are given, so no others are
  // shown between the two
  refresh: (picks?: readonly TimelinePick[]) => void
  // Another film was opened: nothing of the last one is kept but the keys copied
  forget: () => void
}

export const useTimelineStore = create<TimelineState>((set, get) => {
  const go = (way: typeof stepBack) => (stands: Standing) => {
    const gone = way(get(), stands)
    if (!gone) return null
    set({ ...gone.steps, problem: '' })
    return gone.to
  }
  return {
    open: wasOpen(),
    picks: [],
    held: null,
    copied: null,
    zoom: 1,
    problem: '',
    revision: 0,
    history: [],
    ahead: [],
    pending: 0,
    setOpen: (open) => {
      keepOpen(open)
      set({ open })
    },
    setPending: change => set(state => ({ pending: Math.max(0, state.pending + change) })),
    pick: picks => set({ picks, problem: '' }),
    hold: held => set({ held }),
    setZoom: zoom => set({ zoom }),
    setProblem: problem => set({ problem }),
    taken: step => set(state => ({ problem: '', ...stepMade(state, step) })),
    letTurnGo: step => set(state => turnLost(state, step)),
    takeBack: go(stepBack),
    putAgain: go(stepOn),
    refresh: picks => set(state => ({ revision: state.revision + 1, picks: picks ?? state.picks })),
    forget: () => set({ picks: [], held: null, zoom: 1, problem: '', history: [], ahead: [], revision: get().revision + 1 })
  }
})
