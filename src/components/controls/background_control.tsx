import { memo } from 'react'
import { PLAIN_SETTING_NAMES } from '../../lib/simulation_specs'
import { hexToRgb, rgbToHex } from '../../lib/utils'
import { useParticleStore } from '../../store/particle_store'
import { BACKGROUND_ROW, defaultOf } from '../../store/setting_changes'
import ColorPickerInput from './color_picker_input'

// The sky's colour as the scene starts with it, which the row marks itself off and returns to
const BACKGROUND_DEFAULT = rgbToHex(defaultOf('backgroundR') as number, defaultOf('backgroundG') as number, defaultOf('backgroundB') as number)

// The colour behind the scene: three channels of the store and one row, in its category, on the Bench and in Changed
function BackgroundControl () {
  const backgroundR = useParticleStore(state => state.backgroundR)
  const backgroundG = useParticleStore(state => state.backgroundG)
  const backgroundB = useParticleStore(state => state.backgroundB)
  const setBackgroundColor = useParticleStore(state => state.setBackgroundColor)

  return (
    <ColorPickerInput
      label={PLAIN_SETTING_NAMES[BACKGROUND_ROW] ?? BACKGROUND_ROW}
      description="Color behind the scene"
      resetValue={BACKGROUND_DEFAULT}
      settingKey={BACKGROUND_ROW}
      value={rgbToHex(backgroundR, backgroundG, backgroundB)}
      onChange={(hex) => {
        const rgb = hexToRgb(hex)
        if (rgb) setBackgroundColor(rgb.r, rgb.g, rgb.b)
      }}
    />
  )
}

export default memo(BackgroundControl)
