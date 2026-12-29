// The title played on the page's own scene: its words arrive, stand and leave by themselves, each way as In and Out set it. Like
// a loop (knob_loops.ts) a run writes no setting: the page lays what it leads over a copy of the settings it hands the scene
// (createTitleRunner in readInput of particle_canvas.tsx), so undo, the presets and Changed see a title that stands still, and
// the run over, the scene is as its settings have it. A film plays its title by its tracks (title() of film_script.ts)
import { create } from 'zustand'
import { useFilmStore } from './film_store'
import { useParticleStore } from './particle_store'
import { LOOP_SECONDS } from '../lib/knob_loops'
import { recordAs } from './setting_history'

export interface TitleTimes {
  // Seconds the words take to arrive, stand and take to leave
  arrive: number
  stand: number
  leave: number
}

// A part's length: the ends of a loop's round, for its reasons (LOOP_SECONDS)
export const TITLE_SECONDS = LOOP_SECONDS
const FIRST_TIMES: TitleTimes = { arrive: 1.2, stand: 2, leave: 2.4 }
// The empty scene after the words have gone, before they come again or the scene stands as its settings have it
const GONE_SECONDS = 0.8

const STORAGE_KEY = 'title-run-v1'

function readTimes (): TitleTimes {
  const times = { ...FIRST_TIMES }
  try {
    const kept = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>
    for (const part of Object.keys(times) as (keyof TitleTimes)[]) {
      const value = kept[part]
      if (typeof value === 'number' && value >= TITLE_SECONDS.min && value <= TITLE_SECONDS.max) times[part] = value
    }
  } catch {
    // No storage, or a broken text: the first times
  }
  return times
}

export const useTitleRun = create<{ playing: boolean, again: boolean, times: TitleTimes }>(() => ({ playing: false, again: false, times: readTimes() }))

export const wholeRun = ({ arrive, stand, leave }: TitleTimes) => arrive + stand + leave

// How far the run is, seconds: read by who draws it beside the scene, with no render of React's
export const titleSeen = { at: 0 }
const watchers = new Set<() => void>()
/** Calls `watch` after every frame a run leads, and once as it ends; returns what stops it */
export function watchTitle (watch: () => void) {
  watchers.add(watch)
  return () => { watchers.delete(watch) }
}
const tell = () => { for (const watch of watchers) watch() }

/** Plays the title from its start. One that is off comes on, a step of its own, so what its rows set is seen; a paused scene goes on */
export function playTitle () {
  if (useFilmStore.getState().open) return
  const { title, titleLeave, isPaused, togglePause } = useParticleStore.getState()
  if (title === 0 || titleLeave >= 1) recordAs('the title', () => useParticleStore.setState({ title: 1, titleLeave: 0 }))
  if (isPaused) togglePause()
  titleSeen.at = 0
  useTitleRun.setState({ playing: true })
  tell()
}

export function stopTitle () {
  if (!useTitleRun.getState().playing) return
  titleSeen.at = 0
  useTitleRun.setState({ playing: false })
  tell()
}

export const repeatTitle = (again: boolean) => useTitleRun.setState({ again })

export function setTitleTime (part: keyof TitleTimes, seconds: number) {
  const times = { ...useTitleRun.getState().times, [part]: Math.min(Math.max(seconds, TITLE_SECONDS.min), TITLE_SECONDS.max) }
  useTitleRun.setState({ times })
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(times))
  } catch {
    // Kept for this visit alone
  }
}

// The title turned off, or a film on show, ends the run
useParticleStore.subscribe((state, before) => { if (before.title > 0 && state.title === 0) stopTitle() })
useFilmStore.subscribe((state) => { if (state.open) stopTitle() })

interface Led {
  title: number
  titleLeave: number
  titleEntrance: number
  blast: number
}

/** The settings of a frame `dt` seconds after the last with the run laid over them, the very ones it was given while none plays */
export function createTitleRunner<Settings extends Led> () {
  const shown = {} as Settings
  let started = false

  return (settings: Settings, dt: number): Settings => {
    const { playing, again, times } = useTitleRun.getState()
    if (!playing) {
      started = false
      return settings
    }
    // The first frame of a run is its second 0
    if (started) titleSeen.at += dt
    started = true
    if (titleSeen.at >= wholeRun(times) + GONE_SECONDS) {
      if (!again) {
        started = false
        stopTitle()
        return settings
      }
      titleSeen.at = 0
    }
    const { at } = titleSeen
    Object.assign(shown, settings)
    const left = Math.min(Math.max((at - times.arrive - times.stand) / times.leave, 0), 1)
    // Lit by the light front, the words stand dark from the first and a blast of the run's own lights them
    const byBlast = Math.round(settings.titleEntrance) === 0
    shown.title = left >= 1 ? 0 : byBlast ? 1 : Math.min(at / times.arrive, 1)
    shown.titleLeave = left
    if (byBlast) shown.blast = at
    tell()
    return shown
  }
}
