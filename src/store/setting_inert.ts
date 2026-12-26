// Which settings change nothing in the scene as it stands: each one's gate is shut (setting_gates.ts, the one
// reading of a spec's `gate`). A row is dim by it (index.css, `[data-inert]`) and its menu
// says what it waits for (hint_menu.tsx). One listener on the particle store looks at the few settings a gate
// is read on, and the rows hear only when one of those turns on or off, so a slider's drag wakes no row but
// its own
import { create } from 'zustand'
import { entryOpen, isOn, needsOf } from '../lib/setting_gates'
import {
  SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SWITCH_KEYS, SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS, readGate
} from '../lib/simulation_specs'
import { useParticleStore, type ParticleState } from './particle_store'

// Every setting that needs another to act, with what it needs
const NEEDS = [
  ...Object.keys(SIMULATION_SETTING_SPECS), ...Object.keys(SIMULATION_COLOR_SPECS), ...Object.keys(SIMULATION_SHAPE_SPECS),
  ...Object.keys(SIMULATION_SYSTEM_SPECS), ...Object.keys(SIMULATION_TEXT_SPECS), ...SIMULATION_SWITCH_KEYS
].map(key => [key, needsOf(key)] as const).filter(([, needs]) => needs.length > 0)

// The settings a gate is read on, and whether each was on when the rows were last told
const SOURCES = [...new Set(NEEDS.flatMap(([, needs]) => needs.flatMap(entry => readGate(entry).map(({ key }) => key))))]
const wasOn = new Uint8Array(SOURCES.length)

const valueIn = (state: ParticleState, key: string) => (state as unknown as Record<string, unknown>)[key]

// Whether a setting a gate is read on turned on or off since the last look
function turned (state: ParticleState) {
  let any = false
  for (let index = 0; index < SOURCES.length; index++) {
    const on = isOn(valueIn(state, SOURCES[index])) ? 1 : 0
    if (wasOn[index] === on) continue
    wasOn[index] = on
    any = true
  }
  return any
}

// Each setting held back, with the entry of its gate that holds it: 'lensingEnabled', '!a', 'a|b'
function shutIn (state: ParticleState) {
  const read = (key: string) => valueIn(state, key)
  const shut: Record<string, string> = {}
  for (const [key, needs] of NEEDS) {
    const entry = needs.find(need => !entryOpen(need, read))
    if (entry !== undefined) shut[key] = entry
  }
  return shut
}

const first = useParticleStore.getState()
turned(first)
const useInertStore = create(() => ({ shut: shutIn(first) }))

useParticleStore.subscribe((state) => {
  if (turned(state)) useInertStore.setState({ shut: shutIn(state) })
})

// The entry that holds a row's setting back, for its `data-inert`; undefined while the setting acts
export const useInert = (key: string | undefined) => useInertStore(state => (key === undefined ? undefined : state.shut[key]))
