import { usePastStore } from '../store/past_store'
import { sceneWaits, useSceneLoadsStore } from '../store/scene_loads_store'
import { useLate } from './use_late'

// What the line over the scene says it waits for (scene_waits.tsx):
// - the field's newborn carried through their past while the scene stands still (scene.settle; docs/scene.md, "The
//   field is born as the stream")
// - what a setting turned on for the first time still needs (scene_loads_store.ts), once that has taken a moment
//   (useLate), so a quick one does not blink
// The hints give way to the line while either holds (interaction_hints.tsx)
export function useSceneWaits () {
  const left = usePastStore(state => state.left)
  const seconds = usePastStore(state => state.seconds)
  const loads = useSceneLoadsStore(state => state.loads)
  const preparing = useSceneLoadsStore(state => state.preparing > 0)
  const waiting = useLate(useSceneLoadsStore(sceneWaits))
  return { left, seconds, settling: left > 0, waiting, loads: waiting ? Object.keys(loads) : [], preparing: waiting && preparing }
}
