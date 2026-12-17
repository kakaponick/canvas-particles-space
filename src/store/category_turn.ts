import type { SettingsCategory } from '../lib/settings_categories'
import { useParticleStore, type ParticleState } from './particle_store'
import { usePresetStore } from './preset_store'

// A category's switch (its `turn`, settings_categories.ts), read and flipped: in its card's head and beside
// its name in the bar's menu, the one way every category that can be off is turned on and off

// What a strength stood at when its category was switched off, to come back to: the switch takes a look
// away and brings the same look back
const stoodAt = new Map<string, number>()
// A preset is another look: what stood before it is not its to bring back
usePresetStore.subscribe((state, previous) => {
  if (state.activeId !== previous.activeId) stoodAt.clear()
})

/** The setting a category's switch turns, or null where the category has no switch */
export const turnKey = (category: SettingsCategory) => (typeof category.turn === 'string' ? category.turn : category.turn?.key ?? null)

/** Whether a category's switch stands on, or null where the category has none */
export function turnedOn (category: SettingsCategory, state: ParticleState): boolean | null {
  const { turn, on } = category
  if (!turn) return null
  // A category of several strengths is on while it draws, whichever of them draws it
  return typeof turn === 'string' ? state[turn] : on ? on(state) : state[turn.key] > 0
}

/** Flips a category's switch: a switch of the scene's own to its other side, its strengths to nothing or back */
export function flipCategory (category: SettingsCategory) {
  const { turn } = category
  if (!turn) return
  const state = useParticleStore.getState()
  if (typeof turn === 'string') {
    useParticleStore.setState({ [turn]: !state[turn] } as Partial<ParticleState>)
    return
  }
  const keys = [turn.key, ...(turn.also ?? [])]
  const next: Record<string, number> = {}
  if (turnedOn(category, state)) {
    for (const key of keys) {
      if (state[key] > 0) {
        stoodAt.set(key, state[key])
        next[key] = 0
      } else stoodAt.delete(key)
    }
  } else {
    for (const key of keys) {
      const stood = stoodAt.get(key)
      if (stood !== undefined) next[key] = stood
      stoodAt.delete(key)
    }
    const drawn = () => !category.on || category.on({ ...state, ...next } as ParticleState)
    // Nothing stood, or what stood draws nothing as the scene is now (a mark whose own gate has shut since):
    // the category's own strength comes in
    if (Object.keys(next).length === 0 || !drawn()) next[turn.key] = turn.on
    // What still holds the effect back once its strength is in
    if (turn.with && !drawn()) Object.assign(next, turn.with)
  }
  // One write: one step of the history, which Ctrl+Z takes back whole
  useParticleStore.setState(next as Partial<ParticleState>)
}
