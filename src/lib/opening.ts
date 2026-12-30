// The page's opening: films/opening/opening.json, planned when the page is built (openingFilm in vite.config.ts) and
// played here over the page's own settings, so the first script carries its tracks and not the planner. While it plays
// the scene is handed a copy of the settings with the film's values written over them; the store, the panel and what
// the browser has saved are never touched. Where a track comes back to its setting's default, the page lands it on its
// own value instead, so a viewer who changed that setting gets theirs; at its end the film hands the scene back whole.
// The viewer chooses what of it plays (OpeningChoice): a part left out stands as the page's own settings have it.
import plan from 'virtual:opening'
import { easeShare, trackValue, trackText, type FilmTrack } from './film_track'
import { colorToCss } from './scene_color'
import { REFERENCE_FPS } from './units'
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

/** What of the opening plays, and how (opening_store.ts) */
export interface OpeningChoice {
  // At a load of the page; played by hand it plays whatever this says
  plays: boolean
  // The star that brightens and explodes, the hole that forms, its ringing, the words
  star: boolean
  hole: boolean
  rings: boolean
  words: boolean
  text: string
  // Times its own pace
  pace: number
}

// The film's settings and tracks each part is
const PARTS = {
  star: ['star', 'blast', 'blastBirth'],
  hole: ['blackHoleFormed', 'lensingFormed', 'ringFormed'],
  rings: ['ringing']
} as const

/** Whether the choice leaves anything to play */
export const openingShows = ({ star, hole, rings, words }: OpeningChoice) => star || hole || rings || words

// The seconds of the words: from the blast's start its light finds them (with no star they fade in), and they leave the way the title's
// Out says, gone before the scene is the viewer's
const WORDS = { from: 0.6, whole: 1.8, leave: 2.9, gone: 5.3 } as const
const LIT_BY_THE_BLAST = 0
const FADES_IN = 1
const through = (time: number, from: number, to: number) => Math.min(Math.max((time - from) / (to - from), 0), 1)

// What the agent API, and a film played on the page, do to the opening; the page's loop sets these while its scene is
// up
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
  // with the film's over them while it plays. While the field is still coming (`fieldComing` of scene.ts) it plays with
  // none up to the blast that bears it, and waits there on the star at its brightest
  step: (state: ParticleState, dt: number, fieldComing?: boolean) => ParticleState
  restart: () => void
  skip: () => void
}

/** `choice`: what the viewer has it do, read every frame */
export function createOpening (choice: () => OpeningChoice): Opening {
  const film = plan as OpeningPlan
  // The last frame before the blast, the first moment the field would show
  const burst = (film.tracks.find(track => track.key === 'blast')?.times[0] ?? 0) - 1 / REFERENCE_FPS
  // The settings the scene is handed while the opening plays: the page's, copied when they change, with the film's
  // start values over them
  const shown: Record<string, unknown> = {}
  let source: ParticleState | null = null
  let chosen: OpeningChoice | null = null
  let left: readonly string[] = []
  let time = 0
  let over = false
  // A colour track's last value and the text made of it, by track: a colour that stands still makes no new text each
  // frame
  const colorAt: number[] = []
  const colorText: string[] = []

  function step (state: ParticleState, dt: number, fieldComing = false) {
    if (over) return state
    const now = choice()
    if (now !== chosen) {
      chosen = now
      source = null
      left = (['star', 'hole', 'rings'] as const).flatMap(part => now[part] ? [] : PARTS[part])
    }
    // With every part left out the scene is the viewer's at once
    if (!openingShows(now)) {
      over = true
      return state
    }
    time += dt * now.pace
    if (fieldComing && now.star) time = Math.min(time, burst)
    if (time >= film.duration) {
      over = true
      return state
    }
    if (state !== source) {
      Object.assign(shown, state)
      for (const key in film.settings) if (!left.includes(key)) shown[key] = film.settings[key]
      source = state
    }
    const own = state as unknown as Record<string, unknown>
    for (let index = 0; index < film.tracks.length; index++) {
      const track = film.tracks[index]
      if (left.includes(track.key)) continue
      const last = track.times.length - 1
      let value: unknown = trackValue(track, time)
      if (track.words) value = trackText(track, time)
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
    const worded = now.words && time < WORDS.gone
    shown.title = !worded ? own.title : now.star ? 1 : through(time, WORDS.from, WORDS.whole)
    shown.titleLeave = worded ? through(time, WORDS.leave, WORDS.gone) : own.titleLeave
    shown.titleText = worded ? now.text : own.titleText
    shown.titleEntrance = !worded ? own.titleEntrance : now.star ? LIT_BY_THE_BLAST : FADES_IN
    shown.fieldEnabled = state.fieldEnabled && !fieldComing
    // The black hole waits where it rests until the scene is the viewer's
    shown.blackHoleFollowing = time >= film.ready && state.blackHoleFollowing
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
