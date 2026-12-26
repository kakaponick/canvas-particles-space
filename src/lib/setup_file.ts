// What a setup is read from, a file or a link, and what a link was laid over. The rules alone: setup_share.ts asks for
// the file, reads the address and writes what comes of it
import { hasName } from './preset_names'
import { SIMULATION_SETTING_KEYS, changedSimulationSettings, normalizePresetName, readSimulationSettings, sameSettingsBut, type SimulationSettings } from './simulation_presets'
import { isStill } from './scene_still'

export const SETUP_APP = 'canvas-particles-space'

interface PresetRead {
  name: string
  settings: SimulationSettings
  // As the file holds it, for whoever knows which settings a Bench takes (readBench)
  bench: unknown
  still?: string
}

export interface SetupRead {
  settings: SimulationSettings
  // The preset the setup was made from, by its name; empty where the text names none
  name: string
  bench: unknown
  presets: PresetRead[]
  // How many of its presets have no name or no settings
  unread: number
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)

// The settings a scene takes, and the one a page before them wrote (readSimulationSettings)
const KNOWN = new Set<string>([...SIMULATION_SETTING_KEYS, 'eventHorizon'])
// What a film's JSON has and a setup never: its settings are its first second's
const FILM_PARTS = ['duration', 'tracks', 'clips']

/**
 * The setup a text holds, over the defaults; null where it is none. A file of this page says so itself and may stand
 * on its defaults; bare settings, as an agent writes them, hold a setting the scene has, but for the link's (`link`),
 * which is empty where nothing was changed
 */
export function readSetup (text: string, defaults: SimulationSettings, link = false): SetupRead | null {
  let stored: unknown
  try {
    stored = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(stored)) return null
  const ours = stored.app === SETUP_APP && isRecord(stored.settings)
  if (!ours && (stored.app !== undefined || FILM_PARTS.some(part => part in stored))) return null
  const settings = isRecord(stored.settings) ? stored.settings : stored
  const keys = Object.keys(settings)
  if (!ours && !keys.some(key => KNOWN.has(key)) && !(link && keys.length === 0)) return null
  const entries: unknown[] = Array.isArray(stored.presets) ? stored.presets : []
  const presets = entries.flatMap(entry => isRecord(entry) && typeof entry.name === 'string' && normalizePresetName(entry.name) !== '' && isRecord(entry.settings)
    ? [{ name: normalizePresetName(entry.name), settings: readSimulationSettings(entry.settings, defaults), bench: entry.bench, still: isStill(entry.still) ? entry.still : undefined }]
    : [])
  return {
    settings: readSimulationSettings(settings, defaults),
    name: typeof stored.name === 'string' ? stored.name : '',
    bench: stored.bench,
    presets,
    unread: entries.length - presets.length
  }
}

/** The presets of a file that join those whose names stand, and the names of the others: a preset never takes another's place unasked */
export function joinPresets<Preset extends { name: string }> (names: readonly string[], incoming: readonly Preset[]) {
  const joined: Preset[] = []
  const left: string[] = []
  for (const preset of incoming) {
    if (hasName([...names, ...joined.map(entry => entry.name)], preset.name)) left.push(preset.name)
    else joined.push(preset)
  }
  return { joined, left }
}

export interface OwnSetup {
  settings: SimulationSettings
  // The preset in use, by its id
  preset: string
}

/** The viewer's own setup under a link's */
export interface LaidOver {
  own: OwnSetup
  link: SimulationSettings
  // They went back to it: it is kept for a step taken back and no longer than the page
  back: boolean
}

const UNDER_KEY = 'setup-under-link-v1'

/** The viewer's own setup as it was written down under a link's; null where none is, or the browser gives none out */
export function readUnder (storage: () => Storage, defaults: SimulationSettings, preset: string): LaidOver | null {
  try {
    const stored: unknown = JSON.parse(storage().getItem(UNDER_KEY) ?? 'null')
    if (!isRecord(stored) || !isRecord(stored.own) || !isRecord(stored.link)) return null
    return { own: { settings: readSimulationSettings(stored.own, defaults), preset: typeof stored.preset === 'string' ? stored.preset : preset }, link: readSimulationSettings(stored.link, defaults), back: false }
  } catch {
    return null
  }
}

/**
 * Writes the viewer's own setup down beside the settings a link brought, or takes it out where there is none or they went
 * back to it. False where the browser refused it: written over, it would be lost
 */
export function writeUnder (storage: () => Storage, under: LaidOver | null, defaults: SimulationSettings) {
  const keeps = under !== null && !under.back
  try {
    if (keeps) storage().setItem(UNDER_KEY, JSON.stringify({ own: changedSimulationSettings(under.own.settings, defaults), preset: under.own.preset, link: changedSimulationSettings(under.link, defaults) }))
    else storage().removeItem(UNDER_KEY)
    return true
  } catch {
    return !keeps
  }
}

/**
 * What stands under a link as it is opened over `own`; null where nothing of the viewer's does. A second link over a
 * first that was only looked round in (`view`, the camera's settings), or put on the defaults, is laid over what the
 * first was
 */
export function laidOver (before: LaidOver | null, own: OwnSetup, link: SimulationSettings, defaults: SimulationSettings, view: ReadonlySet<string>): LaidOver | null {
  const apart = (from: SimulationSettings) => Object.keys(changedSimulationSettings(own.settings, from)).length > 0
  if (before && !before.back && (!apart(defaults) || sameSettingsBut(own.settings, before.link, view))) return { ...before, link }
  return apart(defaults) && apart(link) ? { own, link, back: false } : null
}
