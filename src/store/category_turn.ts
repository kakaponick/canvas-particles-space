import { withFace, withoutFace, type SettingsCategory } from '../lib/settings_categories'
import { hasFace } from '../lib/star_system'
import { useParticleStore, type ParticleState } from './particle_store'
import { usePresetStore } from './preset_store'

// A category's switch (its `turn`, settings_categories.ts), read and flipped: in its card's head and beside
// its name in the bar's menu, the one way every category that can be off is turned on and off

// What a strength, or a list of bodies, stood at when its category was switched off, to come back to: the switch
// takes a look away and brings the same look back
const stoodAt = new Map<string, number | string>()
// A preset is another look: what stood before it is not its to bring back
usePresetStore.subscribe((state, previous) => {
  if (state.activeId !== previous.activeId) stoodAt.clear()
})

/** Whether a category's switch stands on, or null where the category has none */
export function turnedOn (category: SettingsCategory, state: ParticleState): boolean | null {
  const { turn, on } = category
  if (!turn) return null
  // A category of several strengths is on while it draws, whichever of them draws it
  if (typeof turn === 'string') return state[turn]
  return on ? on(state) : 'list' in turn ? state[turn.list] !== '' : 'face' in turn ? hasFace(state.starSystem, turn.face) : state[turn.key] > 0
}

/** Flips a category's switch: a switch of the scene's own to its other side, its strengths or its list to nothing or back */
export function flipCategory (category: SettingsCategory) {
  const { turn } = category
  if (!turn) return
  const state = useParticleStore.getState()
  if (typeof turn === 'string') {
    useParticleStore.setState({ [turn]: !state[turn] } as Partial<ParticleState>)
    return
  }
  if ('list' in turn) {
    const { list } = turn
    const standing = state[list]
    const next = standing === '' ? stoodAt.get(list) ?? turn.on(state) : ''
    if (standing === '') stoodAt.delete(list)
    else stoodAt.set(list, standing)
    useParticleStore.setState({ [list]: next } as Partial<ParticleState>)
    return
  }
  if ('face' in turn) {
    // The list as it stood comes back where nothing has moved it since; else the first body of the face joins it
    const { face } = turn
    const { starSystem } = state
    const stood = stoodAt.get(`with ${face}`)
    const before = stoodAt.get(`less ${face}`)
    if (hasFace(starSystem, face)) {
      const less = withoutFace(starSystem, face)
      stoodAt.set(`with ${face}`, starSystem)
      stoodAt.set(`less ${face}`, less)
      // What gave way to it comes back, where nothing has been put there since
      const gaveWay = turn.inStead && less === '' && !(state[turn.inStead] > 0) ? stoodAt.get(`for ${face}`) : undefined
      stoodAt.delete(`for ${face}`)
      useParticleStore.setState({ starSystem: less, ...(gaveWay === undefined ? {} : { [turn.inStead!]: gaveWay }) } as Partial<ParticleState>)
    } else {
      const yields = turn.inStead !== undefined && starSystem === '' && state[turn.inStead] > 0
      if (yields) stoodAt.set(`for ${face}`, state[turn.inStead!])
      const given = yields ? { [turn.inStead!]: 0 } : {}
      useParticleStore.setState({ ...given, starSystem: typeof stood === 'string' && before === starSystem ? stood : withFace({ ...state, ...given }, face) } as Partial<ParticleState>)
    }
    return
  }
  const keys = [turn.key, ...(turn.also ?? [])]
  const next: Record<string, number | string> = {}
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
