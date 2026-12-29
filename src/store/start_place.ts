import { isDescending } from '../lib/descent_camera'
import { useFilmStore } from './film_store'
import { useParticleStore } from './particle_store'

// Whether the hand can place where the flight begins, and fill the field from there, as the scene stands: the card's two
// buttons (controls/start_controls.tsx) and the palette ask the one place

type Stands = Pick<ReturnType<typeof useParticleStore.getState>, 'fieldEnabled' | 'blackHoleSize' | 'cameraFall' | 'isPaused'>

const why = (state: Stands, filming: boolean, fills: boolean) =>
  filming ? 'A film has the scene'
    : !state.fieldEnabled ? 'Particles are off'
      : fills && state.isPaused ? 'The scene is paused'
        : !fills && isDescending(state) ? 'The camera is down in the hole' : undefined

/** Why the start cannot be placed now, or with `fills` the field not filled from it; undefined where it can */
export const whyNoStart = (fills = false) => {
  const { open, inScene } = useFilmStore.getState()
  return why(useParticleStore.getState(), open || inScene, fills)
}

/** The same for a component, drawn again as it changes */
export function useWhyNoStart (fills = false) {
  const filming = useFilmStore(state => state.open || state.inScene)
  return useParticleStore(state => why(state, filming, fills))
}
