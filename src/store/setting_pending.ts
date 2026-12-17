// Which settings the viewer moved whose effect the scene is still building: a setting turned on for the first
// time may wait for its programs or its tables (scene_loads_store.ts), on some cards for many seconds, and
// until they come the picture does not answer the hand. The row that asked says so itself (its mark turns,
// index.css `[data-pending]`), beside the line over the scene that names the wait. The settings are those of
// the step taken just before the wait began (setting_history.ts), the one that asked for it; the wait's end
// clears them
import { create } from 'zustand'
import { useSceneLoadsStore } from './scene_loads_store'
import { lastStep } from './setting_history'

// A step this long before a wait began is the one that asked for it, ms: the page finds a compile by asking,
// a moment after the change
const ASKED_WITHIN_MS = 2500

const usePendingStore = create(() => ({ pending: {} as Readonly<Record<string, true>> }))
function mark () {
  const step = lastStep()
  // A step that set many things at once (a preset, a reset, a pasted setup) is no row's own asking
  if (!step || step.kind === 'named' || performance.now() - step.at > ASKED_WITHIN_MS) return
  const { pending } = usePendingStore.getState()
  const keys = Object.keys(step.before).filter(key => !pending[key])
  if (keys.length === 0) return
  const next: Record<string, true> = { ...pending }
  for (const key of keys) next[key] = true
  usePendingStore.setState({ pending: next })
}

useSceneLoadsStore.subscribe((state, previous) => {
  const now = Object.keys(state.loads).length > 0
  const before = Object.keys(previous.loads).length > 0
  if (now && !before) mark()
  else if (!now && before && Object.keys(usePendingStore.getState().pending).length > 0) usePendingStore.setState({ pending: {} })
})

/** Whether a row's setting waits for the scene to build what it asked for, for its `data-pending` */
export const usePending = (key: string | undefined) => usePendingStore(state => (key !== undefined && state.pending[key] === true ? '' : undefined))
