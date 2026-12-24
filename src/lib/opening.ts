// The page's opening: the film films/opening/opening.json, planned when the page is built (openingFilm in
// vite.config.ts) and played here over the page's own settings, so the first script carries its tracks and
// not the planner. While it plays the scene is handed a copy of the settings with the film's values written
// over them; the store, the panel and what the browser has saved are never touched. Where a track comes back
// to its setting's default, the page lands it on its own value instead, so a viewer who changed that setting
// gets theirs; at its end the film hands the scene back whole.
import plan from 'virtual:opening'
import { easeShare, trackValue, type FilmTrack } from './film_track'
import { colorToCss } from './scene_color'
import type { ParticleState } from '../store/particle_store'

export interface OpeningPlan {
  duration: number
  // The second the scene is the viewer's: the hints show and the black hole follows the cursor again
  ready: number
  // What the film sets at its start, by key
  settings: Record<string, number | boolean | string>
  tracks: FilmTrack[]
  // For each track, whether it comes back to its setting's default, where the page lands it on its own value
  lands: boolean[]
}

// What the agent API does to the opening; the page's loop sets these while its scene is up
export const openingControl: {
  replay: (() => void) | null
  skip: (() => void) | null
  time: (() => number | null) | null
} = { replay: null, skip: null, time: null }

export interface Opening {
  readonly over: boolean
  // Its second, and whether the scene is the viewer's by now
  readonly time: number
  readonly ready: boolean
  // Moves the opening on by `dt` seconds and gives the settings this frame is drawn from: the page's own,
  // with the film's over them while it plays
  step: (state: ParticleState, dt: number) => ParticleState
  restart: () => void
  skip: () => void
}

export function createOpening (): Opening {
  const film = plan as OpeningPlan
  // The settings the scene is handed while the opening plays: the page's, copied when they change
  const shown: Record<string, unknown> = {}
  let source: ParticleState | null = null
  let time = 0
  let over = false
  // A colour track's value as last written and the text made of it, by track, so a colour that stands still
  // makes no new text each frame
  const colorAt: number[] = []
  const colorText: string[] = []

  function step (state: ParticleState, dt: number) {
    if (over) return state
    time += dt
    if (time >= film.duration) {
      over = true
      return state
    }
    // The page's settings are copied when they change, with what the film sets at its start over them; the
    // tracks then write only their own keys each frame
    if (state !== source) {
      Object.assign(shown, state)
      for (const key in film.settings) shown[key] = film.settings[key]
      source = state
    }
    const own = state as unknown as Record<string, unknown>
    for (let index = 0; index < film.tracks.length; index++) {
      const track = film.tracks[index]
      const last = track.times.length - 1
      let value: unknown = trackValue(track, time)
      if (track.words) value = track.words[value as number] ?? ''
      else if (track.choice) value = value as number
      else if (track.toggle) value = value === 1
      else if (track.color) {
        if (colorAt[index] !== value) {
          colorAt[index] = value as number
          colorText[index] = colorToCss(value as number)
        }
        value = colorText[index]
      }
      else if (film.lands[index] && typeof own[track.key] === 'number') {
        // The last move of a track that comes back to the default goes to the page's own value
        const to = own[track.key] as number
        if (time >= track.times[last]) value = to
        else if (last > 0 && time > track.times[last - 1]) {
          const from = track.values[last - 1]
          value = from + (to - from) * easeShare((time - track.times[last - 1]) / (track.times[last] - track.times[last - 1]), track.eases[last])
        }
      }
      shown[track.key] = value
    }
    // The black hole and the camera wait where they rest until the scene is the viewer's
    shown.blackHoleFollowing = time >= film.ready && state.blackHoleFollowing
    shown.cameraFollowing = time >= film.ready && state.cameraFollowing
    return shown as unknown as ParticleState
  }

  return {
    get over () { return over },
    get time () { return time },
    get ready () { return over || time >= film.ready },
    step,
    restart: () => {
      time = 0
      over = false
    },
    skip: () => {
      over = true
    }
  }
}
