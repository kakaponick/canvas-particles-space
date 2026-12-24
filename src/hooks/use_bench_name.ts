import { activePresetOf, usePresetStore } from '../store/preset_store'
import { useWorkspace } from '../store/workspace_store'

/** The preset whose Bench stands, by its name */
export function useBenchName () {
  const activeId = useWorkspace(state => state.benchOf)
  return usePresetStore(state => activePresetOf({ presets: state.presets, activeId }).name)
}
