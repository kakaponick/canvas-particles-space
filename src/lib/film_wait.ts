// What a film waits for while the driver makes its programs (sceneBuilt in film_render.ts, and a setting moved over a
// film, film_live.ts), as the past of its field is told (past_pace.ts): how many are made of how many, and since when.
// It promises no end: how long a program takes is the driver's own, and nothing here has measured it. Read by the lines
// that say so (film_player.tsx, the save's), a few times a second
import { stoodWords } from './wait_words'

export interface FilmWait {
  done: number
  total: number
  // When it began, on the page's clock (performance.now)
  since: number
  // The settings that wait for the programs, by their keys; none where a film's whole player does
  keys: readonly string[]
}

// The wait the lines tell of: the last begun, since a film left for another goes on being made with no one waiting for it
let told: FilmWait | null = null

/** The wait under way, the last begun where there are several; null while no film waits for the driver */
export const filmWait = (): Readonly<FilmWait> | null => told

/** Begins a wait: `tell` says how far it has come, `end` is called once, however it ends */
export function beginFilmWait (now: number) {
  const wait: FilmWait = { done: 0, total: 0, since: now, keys: [] }
  told = wait
  return {
    tell (done: number, total: number, keys: readonly string[] = []) {
      wait.done = done
      wait.total = total
      wait.keys = keys
      // A setting's wait is of the film on the stage: it is told again once another, of a reel's next clip, is over
      if (keys.length > 0) told ??= wait
    },
    end () {
      if (told === wait) told = null
    }
  }
}

/** How far a wait has come at `now`: "3 of 7 steps, 12 s so far", in the room of the save's line; '' before it is known what it waits for */
export const filmWaitWords = (wait: Readonly<FilmWait>, now: number) => {
  if (wait.total === 0) return ''
  const stood = stoodWords(Math.floor((now - wait.since) / 1000))
  return `${wait.done} of ${wait.total} steps${stood && `,${stood} so far`}`
}
