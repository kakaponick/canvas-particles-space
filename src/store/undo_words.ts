import { NARROW } from '../hooks/use_narrow'
import { sayWay, undoWay } from '../lib/key_ways'
import { useFilmStore } from './film_store'
import { useTimelineStore } from './timeline_store'
import { COARSE } from './workspace_store'

// The words for a way to do a thing where a line, a tip or a menu names it. No other text writes a key with Ctrl or Alt
// itself: a Mac's keys have other names, and a finger has none

// What Undo is for whoever reads the line now
function undoNow () {
  const { open } = useFilmStore.getState()
  // The bar stands over a film as over the scene; a film in full screen is alone
  const over = !open ? 'scene' : document.fullscreenElement ? 'film' : useTimelineStore.getState().open ? 'timeline' : 'scene'
  return undoWay({ touch: COARSE, narrow: window.matchMedia(NARROW).matches, over })
}

// What a step holds: how many things, or their name
const named = (what: number | string) => typeof what === 'string' ? what : what === 1 ? 'it' : 'them'

/** The way back from what took something away: "Ctrl+Z brings it back" */
export const bringsBack = (what: number | string = 1) => `${undoNow()} brings ${named(what)} back`

/** The way back from what made something: "Ctrl+Z takes it back" */
export const takesBack = (what: number | string = 1) => `${undoNow()} takes ${named(what)} back`

/** Undo's and Redo's own keys, as a tip names them */
export const UNDO_KEYS = sayWay(['Ctrl', 'Z'])
export const REDO_KEYS = sayWay(['Ctrl', 'Shift', 'Z'])

/** A tip or a menu's item with its keys, which a finger is not told */
export const withKeys = (label: string, keys?: string) => keys && !COARSE ? `${label} (${keys})` : label

/** What to do by keys, or by a finger where there are none */
export const keysOrTouch = (keys: string, touch: string) => COARSE ? touch : keys
