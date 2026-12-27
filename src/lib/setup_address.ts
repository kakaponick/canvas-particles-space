// The address of a setup, as a film has its own (film_page.ts): `?preset=nile-delta` opens a preset that comes with the
// page, and `#setup=` after it carries what stands off that preset, or off the defaults where none is named. The rules
// alone: setup_share.ts reads the page's address and writes it
import { slugOf } from './preset_names'
import { readSetup } from './setup_file'
import { changedSimulationSettings, type SimulationPreset, type SimulationSettings } from './simulation_presets'

type Preset = Readonly<SimulationPreset>

const PRESET_PARAM = 'preset'
// After the hash, so no server ever sees the settings
const SETUP_PART = 'setup='

// Text as it travels in an address: base64 with the two signs an address would escape replaced
function pack (text: string) {
  const bytes = new TextEncoder().encode(text)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}
function unpack (packed: string) {
  const binary = atob(packed.replace(/-/g, '+').replace(/_/g, '/'))
  return new TextDecoder().decode(Uint8Array.from(binary, char => char.charCodeAt(0)))
}

/** Whether an address carries settings of its own */
export const carriesSetup = (href: string) => new URL(href).hash.startsWith(`#${SETUP_PART}`)

/**
 * The link that opens these settings: the preset's name where they are its own, its name and what stands off it where
 * they are not, and what stands off the defaults alone where the preset is the one that holds them (`defaults`)
 */
export function linkTo (href: string, settings: SimulationSettings, preset: Preset, defaults: Preset) {
  const url = new URL(href)
  url.search = ''
  url.hash = ''
  const changes = changedSimulationSettings(settings, preset.settings)
  const whole = Object.keys(changes).length === 0
  if (whole || preset.id !== defaults.id) url.searchParams.set(PRESET_PARAM, preset.id)
  if (!whole) url.hash = `${SETUP_PART}${pack(JSON.stringify(changes))}`
  return url.href
}

export type AddressRead =
  // The settings it opens, the preset it names (null for none), and whether they are that preset's own
  | { settings: SimulationSettings, preset: Preset | null, whole: boolean }
  // Why it opens nothing: no preset has the name, or what it carries cannot be read
  | { unknown: string }
  | { broken: true }

/** What an address opens; null where it names no setup. A preset is found by its id or its name, however it is written */
export function readAddress (href: string, presets: readonly Preset[], defaults: Preset): AddressRead | null {
  const url = new URL(href)
  const name = url.searchParams.get(PRESET_PARAM) ?? ''
  const slug = slugOf(name)
  const preset = slug === '' ? null : presets.find(({ id }) => id === slug) ?? presets.find(entry => slugOf(entry.name) === slug)
  if (preset === undefined) return { unknown: name }
  if (!carriesSetup(href)) return preset && { settings: preset.settings, preset, whole: true }
  try {
    const read = readSetup(unpack(url.hash.slice(SETUP_PART.length + 1)), (preset ?? defaults).settings, true)
    return read ? { settings: read.settings, preset, whole: false } : { broken: true }
  } catch {
    return { broken: true }
  }
}

/** The address with this preset named in it, or with none */
export function naming (href: string, id: string | null) {
  const url = new URL(href)
  if (id === null) url.searchParams.delete(PRESET_PARAM)
  else url.searchParams.set(PRESET_PARAM, id)
  return url.href
}

/** The address without the settings it carries */
export function withoutSetup (href: string) {
  if (!carriesSetup(href)) return href
  const url = new URL(href)
  url.hash = ''
  return url.href
}
