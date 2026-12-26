// The changes made to a film by hand, in their order: each is made on the film the one before it left, and is a step
// that is taken back and put again. The rules alone: the page's film, its store and its clock are handed in
// (film_session.ts), and the steps stand in timeline_store.ts, which the page's first script carries, so nothing of the
// planner is reached from here
import type { FilmPlan } from './film'
import type { Patch } from './agent_values'

// How many steps can be taken back
const MOST_UNDO = 50

/** A key of the timeline: its lane's id, a setting's key or "speed" or "fade", and its place among the lane's */
export interface TimelinePick {
  lane: string
  index: number
}

/** The places of a lane's keys among the picked, as one text ('1,4'), so a lane is drawn again only when its own change */
export const placesOn = (picks: readonly TimelinePick[], lane: string) => picks.filter(pick => pick.lane === lane).map(pick => pick.index).join()

export const isAmong = (picks: readonly TimelinePick[], { lane, index }: TimelinePick) => picks.some(pick => pick.lane === lane && pick.index === index)

/** The film as it stands: its JSON and the settings taken over from it in Simulation */
export interface Standing {
  source: Patch
  overrides: Record<string, unknown>
}

/** One step made on the film: what it was called, as a noun ("Undid the move of ..."), and the film as it stood before it */
export interface FilmStep extends Standing {
  label: string
  // The turn of the camera this step let go, where it was no change of the film but a seek away from it
  turn?: Turn
  // The names of the film before this step and after it, where it gave a film another and changed nothing in it
  renamed?: { from: string, to: string }
}

/** The hand's turn of a film's camera over its own, and the second it was made at */
export interface Turn {
  yaw: number
  pitch: number
  zoom: number
  time: number
}

/** The steps made on a film, the newest last, and those taken back since, the next to be put again last */
export interface FilmSteps {
  history: FilmStep[]
  ahead: FilmStep[]
}

// A turn let go is a step only while it is the last thing done
const withoutTurn = (steps: FilmStep[]) => steps[steps.length - 1]?.turn ? steps.slice(0, -1) : steps
const withStep = (history: FilmStep[], step: FilmStep) => [...withoutTurn(history).slice(-(MOST_UNDO - 1)), step]

/** A step was made: `step` holds the film before it. What was taken back before it is not put again */
export const stepMade = ({ history }: FilmSteps, step: FilmStep): FilmSteps => ({ history: withStep(history, step), ahead: [] })

/** A turn of the camera was let go by a seek: `step` holds it over the film as it stands. The film is as it was, so what was taken back before it can still be put again */
export const turnLost = ({ history, ahead }: FilmSteps, step: FilmStep): FilmSteps => ({ history: withStep(history, step), ahead: withoutTurn(ahead) })

// The film as it stands, kept under the name of the step gone over
const goneOver = (stands: Standing, { label, turn, renamed }: FilmStep): FilmStep => ({ ...stands, label, ...(turn ? { turn } : {}), ...(renamed ? { renamed } : {}) })

/** The name a step gone over takes from a film and the one it gives it: taken back, the one it had; null for a step that named none */
export const namesOver = ({ renamed }: FilmStep, way: 'takeBack' | 'putAgain') =>
  !renamed ? null : way === 'putAgain' ? renamed : { from: renamed.to, to: renamed.from }

/** The newest step taken back: the film to go to, and the steps then, with the film as it stands kept to be put again; null with none */
export function stepBack ({ history, ahead }: FilmSteps, stands: Standing): { to: FilmStep, steps: FilmSteps } | null {
  const to = history[history.length - 1]
  return to ? { to, steps: { history: history.slice(0, -1), ahead: [...ahead, goneOver(stands, to)] } } : null
}

/** The step last taken back put again, the same way */
export function stepOn ({ history, ahead }: FilmSteps, stands: Standing): { to: FilmStep, steps: FilmSteps } | null {
  const to = ahead[ahead.length - 1]
  return to ? { to, steps: { history: [...history, goneOver(stands, to)], ahead: ahead.slice(0, -1) } } : null
}

/**
 * A step back or on once its film `to` is read. The hand may have moved settings meanwhile, over the film `before` it:
 * they stand over the film gone to, and the steps they made, those of `steps` that are not in `began`, are steps from
 * that film on, so the next step back takes them and not the change just gone over
 */
export function stepRead (began: FilmSteps, steps: FilmSteps, before: Standing, to: Standing, overrides: Standing['overrides']): { steps: FilmSteps, stands: Standing } {
  const over = (now: Standing['overrides']) => {
    const kept = Object.entries(to.overrides).filter(([key]) => key in now || !(key in before.overrides))
    return { ...Object.fromEntries(kept), ...Object.fromEntries(Object.entries(now).filter(([key, value]) => before.overrides[key] !== value)) }
  }
  const history = steps.history.map(step => began.history.includes(step) ? step : { ...step, source: to.source, overrides: over(step.overrides) })
  return { steps: { history, ahead: steps.ahead }, stands: { source: to.source, overrides: over(overrides) } }
}

/** Where a lane's key stands among its keys once they changed: in its own place where there are as many, else by its second; null where it is gone */
export function placeAmong (before: readonly number[], after: readonly number[] | undefined, index: number): number | null {
  if (!after) return null
  if (after.length === before.length) return index < after.length ? index : null
  const place = after.findIndex(second => Math.abs(second - before[index]) < 1e-6)
  return place < 0 ? null : place
}

/** What a change writes into the film of what the hand had over it: settings taken over and the turn of the camera, which are the film's own from then on */
export interface Written {
  settings: Record<string, unknown>
  look: { yaw: number, pitch: number, zoom: number }
}

/** A film changed: its JSON, the keys then picked in the timeline, what of the hand's is in it, and the step's name where the change alone knows it */
export interface Made {
  next: Patch
  picks?: readonly TimelinePick[]
  written?: Written
  label?: string
}

/**
 * A change once it is read, asked at the end of the read: the step it makes, with the film as it stands at that moment,
 * so a setting moved meanwhile is a step of its own under it, and the film then. A setting written into the film is
 * the film's, but one the hand has moved on since stays the hand's
 */
export function changeRead (stands: Standing, { next, written, label }: Made, name: string): { step: FilmStep, stands: Standing } {
  const overrides = written
    ? Object.fromEntries(Object.entries(stands.overrides).filter(([key, value]) => !(key in written.settings) || written.settings[key] !== value))
    : stands.overrides
  return { step: { ...stands, label: label ?? name }, stands: { source: next, overrides } }
}

/** What makes a change of the film as it stands when its turn comes; null where there is nothing to do any more */
export type Make = (source: Patch, plan: FilmPlan) => Made | null

/** How a change ended: taken, refused, or null where it changed nothing */
export type Ended = (taken: boolean | null) => void

interface EditsOf {
  // The film as it stands; null with none that can be changed
  film: () => { source: Patch, plan: FilmPlan } | null
  // Has the film read again as changed, and says whether it was taken
  write: (made: Made, label: string, done: (taken: boolean) => void) => void
  refuse: (words: string) => void
  // Runs an act once the hand has paused; what it returns calls that off
  later: (act: () => void) => () => void
}

// An act that waits for its turn; a change of the film says what it makes and who hears how it ended
interface Waiting {
  act: (done: () => void) => void
  change?: { label: string, make: Make, ended?: Ended }
}

/** The hand's changes to one film after another */
export function filmEdits ({ film, write, refuse, later }: EditsOf) {
  let waiting: Waiting[] = []
  let busy = false
  // The run of moves the hand is in: its last act, done once the hand pauses or does something else
  let run: { id: string, act: () => void, callOff: () => void } | null = null

  const next = () => {
    const first = waiting.shift()
    busy = first !== undefined
    first?.act(next)
  }

  /** The run under way let go, with nothing done of it */
  const drop = () => {
    run?.callOff()
    run = null
  }

  const flush = () => {
    const act = run?.act
    drop()
    act?.()
  }

  const ask = (asked: Waiting) => {
    flush()
    waiting.push(asked)
    if (!busy) next()
  }

  /** Does `act` once everything asked for before it is done; it says when it is done itself */
  const turn = (act: Waiting['act']) => ask({ act })

  /** Changes the film, as the step `label` names, when its turn comes */
  const edit = (label: string, make: Make, ended?: Ended) => ask({
    change: { label, make, ended },
    act: (done) => {
      const end = (taken: boolean | null) => {
        ended?.(taken)
        done()
      }
      const stands = film()
      if (!stands) return end(null)
      let made: Made | null
      try {
        made = make(stands.source, stands.plan)
      } catch (error) {
        refuse(error instanceof Error ? error.message : String(error))
        return end(false)
      }
      if (!made || (!made.written && JSON.stringify(made.next) === JSON.stringify(stands.source))) return end(null)
      write(made, label, end)
    }
  })

  /** One move of a run (an arrow held, a colour looked for): the last alone is done, once the hand pauses. `id` names the run */
  const gather = (id: string, act: () => void) => {
    if (run?.id !== id) flush()
    run?.callOff()
    run = { id, act, callOff: later(flush) }
  }

  /** Another film takes the place of this one: what was asked of this one meanwhile goes with it */
  const leave = () => {
    drop()
    const gone = waiting.filter(asked => asked.change)
    waiting = waiting.filter(asked => !asked.change)
    for (const { change } of gone) change?.ended?.(null)
  }

  /**
   * The film with everything asked of it, for a page that goes before the reads can end. `stands` is asked once the run
   * under way is handed on: the film that comes of the change being read, else the one in hand
   */
  const asked = (stands: () => Standing): Standing => {
    flush()
    const plan = film()?.plan
    return waiting.reduce((film, { change }) => {
      if (!plan || !change) return film
      try {
        const made = change.make(film.source, plan)
        return made ? changeRead(film, made, change.label).stands : film
      } catch {
        // It would be refused in its turn too
        return film
      }
    }, stands())
  }

  return { turn, edit, gather, flush, drop, leave, asked }
}
