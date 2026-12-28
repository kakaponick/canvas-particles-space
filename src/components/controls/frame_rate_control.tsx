import { cn } from '@/lib/utils'
import { FRAME_RATE_CAP_MAX, FRAME_RATE_CAP_MIN } from '@/lib/particle_simulation'
import { useParticleStore } from '../../store/particle_store'
import type { Away } from './row_name'
import SettingSwitch from './setting_switch'
import SliderControl from './slider_control'

const MIN_FRAME_RATE = FRAME_RATE_CAP_MIN
const MAX_FRAME_RATE = FRAME_RATE_CAP_MAX
// The track holds the range as the square of the way along it (SliderControl's curve), so the rates displays
// run at, 30 to 240, keep most of it
const TRACK_CURVE = 2
// The slider's last stop, one past the highest limit, is no limit at all (a cap of 0): the scene
// follows the display's refresh rate
const AUTO_POSITION = MAX_FRAME_RATE + 1

const toPosition = (cap: number) => cap <= 0 ? AUTO_POSITION : Math.min(Math.max(cap, MIN_FRAME_RATE), MAX_FRAME_RATE)
const formatPosition = (position: number) => position >= AUTO_POSITION ? 'AUTO' : `${position} FPS`

// The frame rate the scene reaches, in the Playback head, and beside the toolbar while FPS Counter is on.
// Kept in a leaf of its own, so its updates every half second re-render nothing else; of one width at any
// rate, so what stands beside it holds still
export function MeasuredFps ({ className = 'text-muted-foreground' }: { className?: string }) {
  const measuredFps = useParticleStore(state => state.measuredFps)
  return (
    <span className={cn('w-[4.25rem] shrink-0 text-right font-mono text-data tabular-nums', className)} title="Frames per second the scene reaches now">
      {measuredFps > 0 ? `${measuredFps} FPS` : '—'}
    </span>
  )
}

export function FrameRateSlider ({ away }: { away?: Away }) {
  const frameRateCap = useParticleStore(state => state.frameRateCap)
  const setFrameRateCap = useParticleStore(state => state.setFrameRateCap)

  return (
    <SliderControl
      id={`${away ? `${away}-` : ''}frame-rate-cap`}
      settingKey="frameRateCap"
      label="FPS Limit"
      value={toPosition(frameRateCap)}
      min={MIN_FRAME_RATE}
      max={AUTO_POSITION}
      step={1}
      curve={TRACK_CURVE}
      whole
      formatValue={formatPosition}
      onChange={(position) => setFrameRateCap(position >= AUTO_POSITION ? 0 : position)}
      resetValue={AUTO_POSITION}
      description="AUTO = display rate; lower saves power"
    />
  )
}

function FrameRateControl () {
  return (
    <>
      <FrameRateSlider />
      <SettingSwitch field="fpsCounter" />
    </>
  )
}

export default FrameRateControl
