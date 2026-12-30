import { shutBy } from '../lib/setting_gates'
import { SETTINGS_CATEGORIES } from '../lib/settings_categories'
import type { SimulationPreset, SimulationSettings } from '../lib/simulation_presets'
import { CURSOR_SETTING_KEYS } from '../lib/simulation_specs'
import { turnedOn } from './category_turn'
import type { ParticleState } from './particle_store'
import { categoryOf, changedIn, rowKindOf } from './setting_changes'

// The Bench a preset comes with, until its user makes one of their own: the settings its look is made of, so it is tuned
// from one card. They are those it sets apart from the defaults that act in it. What it only puts out (the field, the ring
// and the sky of a star seen near) stands in Changed alone: at 0 there is nothing to tune. Beside
// them stand those it names itself (`bench`), at their defaults
const known = new WeakMap<SimulationSettings, readonly string[]>()

// The hold on the pointer, which every scene lets go of, and what a preset puts out with no switch of its own to say so:
// the hole at no size, the camera that does not sway
const isPutOut = (key: string, value: unknown) =>
  (CURSOR_SETTING_KEYS as readonly string[]).includes(key) || (value === 0 && (key === 'blackHoleSize' || key === 'cameraFloat'))

/** The settings of a preset's own Bench, by their keys: its categories in the bar's order, each one's rows together */
export function presetBench ({ settings, bench }: Readonly<SimulationPreset>): readonly string[] {
  const before = known.get(settings)
  if (before) return before
  const state = settings as unknown as ParticleState
  const read = (key: string) => (settings as unknown as Record<string, unknown>)[key]
  const acts = changedIn(settings, bench).filter(key => rowKindOf(key) !== null && !isPutOut(key, read(key)) && shutBy(key, read) === null)
  const keys = SETTINGS_CATEGORIES.flatMap(category => turnedOn(category, state) === false ? [] : acts.filter(key => categoryOf(key) === category.id))
  known.set(settings, keys)
  return keys
}
