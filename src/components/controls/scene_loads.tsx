import { useSceneLoadsStore } from '../../store/scene_loads_store'
import { Spinner } from './pending'
import { useLate } from '../../hooks/use_late'

// A quiet line at the top left while the scene waits for something a setting turned on for the first time
// (scene_loads_store.ts): the part shows once it comes, and till then the line says what comes, so a setting
// that seems to do nothing is seen to be on its way. Shown once a wait has taken a moment, so a quick one does
// not blink
function SceneLoads () {
  const loads = useSceneLoadsStore(state => state.loads)
  const names = Object.keys(loads)
  const late = useLate(names.length > 0)
  if (!late) return null
  return (
    <p className="pointer-events-none fixed left-3 top-3 z-30 flex max-w-[60vw] items-center gap-2 bg-black/70 px-2.5 py-1.5 font-mono text-[11px] leading-4 text-text-light/85">
      <Spinner className="h-3 w-3" />
      <span role="status">Loading {names.join(', ')}…</span>
    </p>
  )
}

export default SceneLoads
