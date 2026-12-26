// Which settings the viewer moved whose effect the scene is still preparing: a setting turned on for the first
// time may wait for its programs or its tables (scene_loads_store.ts), on some cards for many seconds, and
// until they come the picture does not answer the hand. The row that asked says so itself (its mark turns,
// index.css `[data-pending]`), beside the line over the scene, which names it (scene_waits.tsx). The settings
// are those of the step taken just before the wait began, or just before one more part joined it
// (setting_history.ts), the one that asked for it; the wait's end clears them
import { create } from 'zustand'
import { sceneWaits, useSceneLoadsStore } from './scene_loads_store'
import { lastStep, stepName, type Step } from './setting_history'

// A step this long before a wait began is the one that asked for it, ms: the page finds a compile by asking,
// a moment after the change
const ASKED_WITHIN_MS = 2500

interface PendingState {
  pending: Readonly<Record<string, true>>
  // The one setting the wait is for, as its row names it; null where several asked, or none of the viewer's own
  // (a preset, a film, an agent)
  asked: string | null
}

const NONE: PendingState = { pending: {}, asked: null }
const usePendingStore = create<PendingState>(() => NONE)

// The setting a step moved, by name; null for one that moved several, and for the camera's and the hole's place
const oneSetting = (step: Step) =>
  step.kind !== 'named' && step.kind !== 'view' && step.kind !== 'hole' && Object.keys(step.before).length === 1 ? stepName(step) : null

function mark (began: boolean) {
  const step = lastStep()
  const own = step !== null && performance.now() - step.at <= ASKED_WITHIN_MS ? step : null
  const name = own && oneSetting(own)
  const { pending, asked } = usePendingStore.getState()
  // A step that set many things at once (a preset, a reset, a pasted setup) is no row's own asking
  const keys = own && own.kind !== 'named' ? Object.keys(own.before).filter(key => !pending[key]) : []
  const next: Record<string, true> = { ...pending }
  for (const key of keys) next[key] = true
  usePendingStore.setState({ pending: next, asked: began || name === asked ? name : null })
}

useSceneLoadsStore.subscribe((state, previous) => {
  const now = sceneWaits(state)
  const before = sceneWaits(previous)
  if (now && !before) mark(true)
  else if (now && state.preparing > previous.preparing) mark(false)
  else if (!now && before) usePendingStore.setState(NONE)
})

/** Whether a row's setting waits for the scene to prepare what it asked for, for its `data-pending` */
export const usePending = (key: string | undefined) => usePendingStore(state => (key !== undefined && state.pending[key] === true ? '' : undefined))

/** The one setting the scene prepares the effect of, by name; null where there is no one such */
export const usePreparedFor = () => usePendingStore(state => state.asked)
