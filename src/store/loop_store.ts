// The loops of the sliders as the panels start, change and stop them (knob_loops.ts), and which one the editor stands open on
import { create } from 'zustand'
import { turnTimes } from '../lib/camera_loops'
import { firstLoop, loopOf, loopSpec, withLoop, withoutLoops, type KnobLoop } from '../lib/knob_loops'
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

/** Whether a row can be led by a loop now: a slider's, while the deck is the scene's own; a film moves its settings by its timeline */
export const canLoop = (key: string | undefined): key is string => key !== undefined && loopSpec(key) !== null && !useFilmStore.getState().open

/** The loop of a setting, for its row; the same object until it changes */
export const useLoop = (key: string | undefined) => useParticleStore(state => key === undefined ? null : loopOf(state.loops, key))

/** Opens the editor under a row, its loop started first where it has none, so what it sets is seen at once */
export function openLoop (key: string, row: HTMLElement) {
  const spec = loopSpec(key)
  if (!spec) return
  const state = useParticleStore.getState()
  if (!loopOf(state.loops, key)) {
    const value = (state as unknown as Record<string, number>)[key]
    recordAs(`the loop of ${settingName(key)}`, () => useParticleStore.setState({
      loops: withLoop(state.loops, firstLoop(key, spec, value, turnTimes(key, state))),
      // A hole that follows the pointer reads no place of its own
      ...(key === 'blackHoleX' || key === 'blackHoleY' ? { blackHoleFollowing: false } : {})
    }))
  }
  useLoopEditor.setState({ open: { key, row } })
}

export const changeLoop = (loop: KnobLoop) => useParticleStore.setState({ loops: withLoop(useParticleStore.getState().loops, loop) })

export function stopLoop (key: string) {
  recordAs(`the end of ${settingName(key)}'s loop`, () => useParticleStore.setState({ loops: withoutLoops(useParticleStore.getState().loops, [key]) }))
}
export function stopLoops () {
  recordAs('the end of every loop', () => useParticleStore.setState({ loops: '' }))
}
