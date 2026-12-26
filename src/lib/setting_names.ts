import { PLAIN_SETTING_NAMES, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS } from './simulation_specs'

const SPECS: Record<string, { label: string, spokenName?: string } | undefined> = { ...SIMULATION_SETTING_SPECS, ...SIMULATION_COLOR_SPECS, ...SIMULATION_SHAPE_SPECS, ...SIMULATION_SYSTEM_SPECS, ...SIMULATION_TEXT_SPECS }
const BACKGROUND_NAMES: Record<string, string | undefined> = { backgroundR: 'red', backgroundG: 'green', backgroundB: 'blue' }

/** A setting's full name by its key, as its row says it; the background's three numbers are its colour's parts */
export function settingName (key: string) {
  if (BACKGROUND_NAMES[key]) return `${PLAIN_SETTING_NAMES.background}, ${BACKGROUND_NAMES[key]}`
  return SPECS[key]?.spokenName ?? SPECS[key]?.label ?? PLAIN_SETTING_NAMES[key] ?? key
}

/** Names in a line of words: "A", "A and B", "A, B and C", and past three "A, B, C and 2 more" */
export function namesTold (names: readonly string[]) {
  const shown = names.length > 4 ? [...names.slice(0, 3), `${names.length - 3} more`] : names
  return shown.length < 2 ? shown.join('') : `${shown.slice(0, -1).join(', ')} and ${shown[shown.length - 1]}`
}
