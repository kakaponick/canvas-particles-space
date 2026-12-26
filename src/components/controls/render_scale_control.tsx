import { RENDER_SCALE_LEAST, RENDER_SCALE_MOST, RENDER_SCALE_STEP } from '../../lib/simulation_specs'
import { useParticleStore } from '../../store/particle_store'
import type { Away } from './row_name'
import SliderControl from './slider_control'

const formatScale = (scale: number) => `${scale}\u00d7`

// How many times finer than the screen the picture is drawn: the device's, like the FPS Limit
function RenderScaleControl ({ away }: { away?: Away }) {
  const renderScale = useParticleStore(state => state.renderScale)
  const setRenderScale = useParticleStore(state => state.setRenderScale)

  return (
    <SliderControl
      id={`${away ? `${away}-` : ''}render-scale`}
      settingKey="renderScale"
      label="Render Scale"
      value={renderScale}
      min={RENDER_SCALE_LEAST}
      max={RENDER_SCALE_MOST}
      step={RENDER_SCALE_STEP}
      formatValue={formatScale}
      onChange={setRenderScale}
      resetValue={RENDER_SCALE_LEAST}
      description="Finer than the screen; 2× = 4× the pixels"
    />
  )
}

export default RenderScaleControl
