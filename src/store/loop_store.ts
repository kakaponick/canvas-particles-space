// The loops of the sliders as the panels start, change and stop them (knob_loops.ts), and which one the editor stands open on
import { create } from 'zustand'
import { leadsCamera, turnTimes } from '../lib/camera_loops'
import { endShare, firstEnd, firstLoop, hasEnd, loopHeld, loopOf, loopSeen, loopSpec, readLoops, withLoop, withoutLoops, type KnobLoop } from '../lib/knob_loops'
import { settingName } from '../lib/setting_names'
import { useFilmStore } from './film_store'
import { useParticleStore } from './particle_store'
import { recordAs } from './setting_history'

interface OpenEditor {
  key: string
  // The row it stands under
  row: HTMLElement
}
export const useLoopEditor = create<{ open: OpenEditor | null }>(() => ({ open: null }))
export const closeLoopEditor = () => useLoopEditor.setState({ open: null })
/** Whether the editor stands open under this very row: a setting has rows on several cards */
export const editorStandsUnder = (key: string, row: Element | null | undefined) => {
  const { open } = useLoopEditor.getState()
  return open !== null && open.key === key && open.row === row
}

/** Whether a row can be led by a loop now: a slider's, while the deck is the scene's own; a film moves its settings by its timeline */
export const canLoop = (key: string | undefined): key is string => key !== undefined && loopSpec(key) !== null && !useFilmStore.getState().open

/** The loop of a setting, for its row; the same object until it changes */
export const useLoop = (key: string | undefined) => useParticleStore(state => key === undefined ? null : loopOf(state.loops, key))

// How each row's loop went last, while the page is open: Stop is no loss of what was set, whoever pressed it
const lastLoops = new Map<string, KnobLoop>()
let lastText = ''
const keepLast = ({ loops }: { loops: string }) => {
  if (loops === lastText) return
  lastText = loops
  for (const loop of readLoops(loops)) lastLoops.set(loop.key, loop)
}
keepLast(useParticleStore.getState())
useParticleStore.subscribe(keepLast)

/** The loop a row starts with: as its last one went, or the first of all for it */
export function startingLoop (key: string): KnobLoop | null {
  const spec = loopSpec(key)
  if (!spec) return null
  const state = useParticleStore.getState()
  const value = (state as unknown as Record<string, number>)[key]
  const last = lastLoops.get(key)
  if (!last) return firstLoop(key, spec, value, turnTimes(key, state))
  // The row has since come to its other end, where it would stand still
  return hasEnd(last.way) && last.to === value ? { ...last, to: firstEnd(spec, value) } : last
}

/** Opens the editor under a row, its loop started first where it has none, so what it sets is seen at once */
export function openLoop (key: string, row: HTMLElement) {
  const first = startingLoop(key)
  if (!first) return
  const state = useParticleStore.getState()
  if (!loopOf(state.loops, key)) {
    recordAs(`the loop of ${settingName(key)}`, () => useParticleStore.setState({
      loops: withLoop(state.loops, first),
      // A hole that follows the pointer reads no place of its own
      ...(key === 'blackHoleX' || key === 'blackHoleY' ? { blackHoleFollowing: false } : {})
    }))
  }
  useLoopEditor.setState({ open: { key, row } })
}

/** A press on what opens the editor, which closes the one it opened */
export function pressLoop (key: string, row: HTMLElement) {
  if (editorStandsUnder(key, row)) closeLoopEditor()
  else openLoop(key, row)
}

export const changeLoop = (loop: KnobLoop) => useParticleStore.setState({ loops: withLoop(useParticleStore.getState().loops, loop) })

/** The other end of a loop, set by the hand: the scene stands there while it is */
export function setLoopEnd (loop: KnobLoop, to: number) {
  holdLoop(loop, 'to')
  changeLoop({ ...loop, to })
}
/** Where a loop starts, the setting's own value, set from its editor */
export function setLoopStart (loop: KnobLoop, value: number) {
  holdLoop(loop, 'start')
  useParticleStore.setState({ [loop.key]: value })
}

// Where the last frame drew the camera's settings among these. A loop of the camera ends there, so Stop stops it and the picture never
// leaps to where the loop began, as the Camera Motion card's own Stop has it; any other setting is back at the value its row shows
const drawnCamera = (keys: readonly string[]) =>
  Object.fromEntries(keys.filter(key => leadsCamera(key) && key in loopSeen).map(key => [key, Number(loopSeen[key].toFixed(4))]))

export function stopLoop (key: string) {
  const { loops } = useParticleStore.getState()
  recordAs(`the end of ${settingName(key)}'s loop`, () => useParticleStore.setState({ ...drawnCamera([key]), loops: withoutLoops(loops, [key]) }))
}
export function stopLoops () {
  const { loops } = useParticleStore.getState()
  recordAs('the end of every loop', () => useParticleStore.setState({ ...drawnCamera(readLoops(loops).map(loop => loop.key)), loops: '' }))
}

// How long a loop stands at the end just set after the last move of the hand, so a key pressed again finds it there still
const HOLD_MS = 700
let release = 0
let pressed = false
const letGo = () => { for (const key of Object.keys(loopHeld)) delete loopHeld[key] }
const letGoSoon = () => {
  window.clearTimeout(release)
  release = window.setTimeout(letGo, HOLD_MS)
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', () => { pressed = true }, true)
  for (const lift of ['pointerup', 'pointercancel']) {
    window.addEventListener(lift, () => {
      pressed = false
      if (Object.keys(loopHeld).length > 0) letGoSoon()
    }, true)
  }
}

/** Holds a loop at the end the hand is setting, its start or the other, for as long as the hand is on it */
export function holdLoop (loop: KnobLoop, end: 'start' | 'to') {
  letGo()
  loopHeld[loop.key] = end === 'start' ? 0 : endShare(loop.way)
  window.clearTimeout(release)
  if (!pressed) letGoSoon()
}
