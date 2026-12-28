// Which settings change nothing in the scene as it stands: each one's gate is shut (setting_gates.ts, the one
// reading of a spec's `gate`). A row is dim by it (index.css, `[data-inert]`) and its menu
// says what it waits for (hint_menu.tsx). One listener on the particle store looks at the few settings a gate
// is read on, and the rows hear only when one of those turns on or off, so a slider's drag wakes no row but
// its own
import { create } from 'zustand'
import { HOLE_SPRING, needsOf, partStands, shutBy } from '../lib/setting_gates'
import {
  CURSOR_SETTING_KEYS, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SWITCH_KEYS, SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS, readGate,
  type GatePart
} from '../lib/simulation_specs'
import { lifeOf } from '../lib/life_size'
import type { SettingsCategory } from '../lib/settings_categories'
import { useFilmStore } from './film_store'
import { useParticleStore, type ParticleState } from './particle_store'

// Every setting that needs another to act
const NEEDS = [
  ...Object.keys(SIMULATION_SETTING_SPECS), ...Object.keys(SIMULATION_COLOR_SPECS), ...Object.keys(SIMULATION_SHAPE_SPECS),
  ...Object.keys(SIMULATION_SYSTEM_SPECS), ...Object.keys(SIMULATION_TEXT_SPECS), ...SIMULATION_SWITCH_KEYS
].filter(key => needsOf(key).length > 0)

// The settings the gates are read on, each at every place one turns it (on or off, or below a number), and whether each
// stood there when the rows were last told
const SOURCES: GatePart[] = [...new Map(NEEDS.flatMap(key => needsOf(key).flatMap(readGate)).map(part => [`${part.key}<${part.below ?? ''}=${part.face ?? ''}`, part])).values()]
const stood = new Uint8Array(SOURCES.length)

const valueIn = (state: ParticleState, key: string) => (state as unknown as Record<string, unknown>)[key]

// Whether a setting a gate is read on turned it since the last look
function turned (state: ParticleState) {
  let any = false
  for (let index = 0; index < SOURCES.length; index++) {
    const stands = partStands(SOURCES[index], valueIn(state, SOURCES[index].key)) ? 1 : 0
    if (stood[index] === stands) continue
    stood[index] = stands
    any = true
  }
  return any
}

// Each setting held back, with the entry that holds it: 'lensingEnabled', '!a', 'a|b', 'a<1'
function shutIn (state: ParticleState) {
  const read = (key: string) => valueIn(state, key)
  const shut: Record<string, string> = {}
  for (const key of NEEDS) {
    const entry = shutBy(key, read)
    if (entry !== null) shut[key] = entry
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

/** Whether a setting changes the picture now, for a hand that would move it: read off what the rows were last told, no work of its own */
export const actsNow = (key: string) => useInertStore.getState().shut[key] === undefined
export const useActs = (key: string) => useInertStore(state => state.shut[key] === undefined)

// What a category's switch waits for: the entry that holds back everything it turns, so on or off it draws nothing (the
// photon ring with no hole). Not one the switch opens itself as it turns on (`with`: Sheet Light brings the sheet)
function turnShut ({ turn }: SettingsCategory, shut: Record<string, string>) {
  if (!turn) return undefined
  const [keys, brings] = typeof turn === 'string' ? [[turn], {}] : 'list' in turn ? [[turn.list], {}] : 'face' in turn ? [['starSystem'], {}] : [[turn.key, ...(turn.also ?? [])], turn.with ?? {}]
  if (keys.some(key => shut[key] === undefined)) return undefined
  const entry = shut[keys[0]]
  return readGate(entry).some(({ key }) => key in brings) ? undefined : entry
}
export const turnInert = (category: SettingsCategory) => turnShut(category, useInertStore.getState().shut)
export const useTurnInert = (category: SettingsCategory) => useInertStore(state => turnShut(category, state.shut))

// Why a row changes nothing in the film the deck stands for, for its `data-idle`: the pointer's hold on the hole and the
// spring it hangs on are the page's, and no setting of the film turns them on
const AFTER_POINTER: readonly string[] = [...CURSOR_SETTING_KEYS, ...HOLE_SPRING]
export const useIdleInFilm = (key: string) => useFilmStore(state =>
  state.open && state.tweaking && AFTER_POINTER.includes(key) ? 'in a film the hole stands at Position X and Position Y, whatever the pointer does' : undefined)

// The hole's mass is not read where what stands in its place has a mass or a size of its own (life_size.ts)
const MEASURED = { hole: undefined, Earth: 'the Earth stands here, measured by its own size', 'neutron star': 'a neutron star stands here, and weighs 1.4 suns' } as const
const useIdleMass = (key: string) => useParticleStore(state => key === 'blackHoleMass' ? MEASURED[lifeOf(state).of] : undefined)

/** Why a row changes nothing where no gate says it, for its `data-idle` */
export function useIdle (key: string) {
  const film = useIdleInFilm(key)
  const mass = useIdleMass(key)
  return film ?? mass
}
