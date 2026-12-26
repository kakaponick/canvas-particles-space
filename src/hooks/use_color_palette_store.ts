import { useParticleStore } from '../store/particle_store'
import { useShallow } from 'zustand/react/shallow'

export function useColorPaletteStore () {
  return useParticleStore(useShallow((state) => ({
    colorPalette: state.colorPalette,
    addColor: state.addColor,
    removeColor: state.removeColor,
    updateColor: state.updateColor
  })))
}

