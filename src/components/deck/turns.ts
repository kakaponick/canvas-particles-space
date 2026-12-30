import { useSyncExternalStore } from 'react'
import { flushSync } from 'react-dom'
import { SETTINGS_CATEGORIES } from '../../lib/settings_categories'

// The settings' categories are built a part at a time, in the page's idle moments from its start on: built together, their
// nine hundred rows held the page for most of a second as the opening began, and React, which cannot break off a render
// a store has changed under, kept the loading ring over a scene that was already drawn. A card that stands or is asked
// for has them all at once
const order = SETTINGS_CATEGORIES.map(category => category.id as string)
// The turns a category takes, each a share of its rows: the largest whole held a frame for a tenth of a second
export const TURNS_EACH = 4
const ALL = order.length * TURNS_EACH
// How many turns are done
let count = 0
const heard = new Set<() => void>()
const hear = (tell: () => void) => {
  heard.add(tell)
  return () => { heard.delete(tell) }
}
function buildTo (next: number) {
  if (next <= count) return
  count = next
  heard.forEach(tell => tell())
}

/** How many of a category's turns are done, 0 to TURNS_EACH */
export const useTurnsOf = (id: string) => useSyncExternalStore(hear, () => Math.min(Math.max(count - order.indexOf(id) * TURNS_EACH, 0), TURNS_EACH))
/** Whether every category is built: what reads another category's rows waits for it */
export const useAllStand = () => useSyncExternalStore(hear, allStand)
export const allStand = () => count === ALL
export const buildAll = () => buildTo(ALL)

// An idle moment is waited for no longer than this
const IDLE_WITHIN_MS = 400
const whenFree = (run: () => void) => {
  // Safari has no idle callback
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: IDLE_WITHIN_MS })
  else window.setTimeout(run, 30)
}

/** Starts the turns, each in an idle moment of its own; gives what stops them */
export function buildInTurns () {
  let stopped = false
  const turn = () => {
    if (stopped || allStand()) return
    flushSync(() => buildTo(count + 1))
    whenFree(turn)
  }
  whenFree(turn)
  return () => { stopped = true }
}
