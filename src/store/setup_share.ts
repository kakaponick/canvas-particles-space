// The settings as something to hand on: a link that carries them, a file to keep, and the file or link read
// back. What is written is what stands off the defaults alone, as a saved preset is (preset_store.ts), so it
// stays short and follows the defaults where it says nothing; what is read is checked as a saved preset is
// (readSimulationSettings), so a file from an older page, or one edited by hand, still opens.
import { changedSimulationSettings, pickSimulationSettings, readSimulationSettings, type SimulationPreset, type SimulationSettings } from '../lib/simulation_presets'
import { ownSettings } from './own_settings'
import { useParticleStore, type ParticleState } from './particle_store'
import { DEFAULT_PRESET, activePresetOf, findPresetByName, usePresetStore } from './preset_store'
import { sayOverScene } from './scene_pointer_store'
import { noteStep, recordAs } from './setting_history'
import { giveBench, readBench, useWorkspace } from './workspace_store'

// The part of the address a linked setup travels in: after the hash, so no server ever sees it
const LINK_PART = 'setup='
const APP = 'canvas-particles-space'

interface SetupFile {
  app: string
  // The version of this form
  setup: number
  name: string
  // The settings that stand off the defaults
  settings: Record<string, unknown>
  // The settings on its Bench, by their keys, where it holds any
  bench?: readonly string[]
  // The presets saved in this browser, with the same settings and the Bench of each
  presets?: { name: string, settings: Record<string, unknown>, bench?: readonly string[] }[]
}

// A preset's Bench as a file holds it: left out where nothing is on it
const benchPart = (id: string) => {
  const bench = useWorkspace.getState().benches[id] ?? []
  return bench.length > 0 ? { bench } : {}
}

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const changed = (settings: SimulationSettings) => changedSimulationSettings(settings, DEFAULT_PRESET.settings)
// The viewer's own, where a comparison had put the preset's in the store
const current = () => {
  ownSettings()
  return pickSimulationSettings(useParticleStore.getState())
}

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

/** The address of this page with the settings as they stand */
export function setupLink () {
  const url = new URL(window.location.href)
  url.hash = `${LINK_PART}${pack(JSON.stringify(changed(current())))}`
  return url.href
}

export function copySetupLink () {
  navigator.clipboard.writeText(setupLink()).then(
    () => sayOverScene('Link copied', 'It opens the scene with these settings'),
    () => sayOverScene('Not copied: the browser blocks the clipboard')
  )
}

/**
 * A preset's settings as it was saved, put on the clipboard as the text of a settings file: readable where it
 * is pasted, its `settings` what window.space.set takes, and kept as a .json it opens by Load file
 */
export function copyPresetSettings ({ id, name, settings }: Readonly<SimulationPreset>) {
  const file: SetupFile = { app: APP, setup: 1, name, settings: changed(settings), ...benchPart(id) }
  navigator.clipboard.writeText(JSON.stringify(file, null, 2)).then(
    () => sayOverScene('Settings copied', name),
    () => sayOverScene('Not copied: the browser blocks the clipboard')
  )
}

interface SetupRead {
  settings: SimulationSettings
  // Empty where the file names none
  bench: readonly string[]
  presets: { name: string, settings: SimulationSettings, bench: readonly string[] }[]
}

// The settings a text holds, over the defaults; null where the text is no setup
function readSetup (text: string): SetupRead | null {
  let stored: unknown
  try {
    stored = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(stored)) return null
  // A file of this page, or the bare settings a link or an agent wrote
  const settings = isRecord(stored.settings) ? stored.settings : stored.app === undefined ? stored : null
  if (!settings) return null
  const presets = Array.isArray(stored.presets)
    ? stored.presets.flatMap(entry => isRecord(entry) && typeof entry.name === 'string' && isRecord(entry.settings)
      ? [{ name: entry.name, settings: readSimulationSettings(entry.settings, DEFAULT_PRESET.settings), bench: readBench(entry.bench) }]
      : [])
    : []
  return { settings: readSimulationSettings(settings, DEFAULT_PRESET.settings), bench: readBench(stored.bench), presets }
}

/**
 * The settings a link brought, put over the page's own before the scene is up (main.tsx, after the stored
 * settings are back). The link's part leaves the address, so a reload keeps what the viewer does next; and
 * the page's own settings are one Ctrl+Z away. A link put into the address of the page as it stands (pasted
 * into the same tab) changes the address's last part alone and loads nothing: it is taken the same way, as
 * one step, and said
 */
export function applyLinkedSetup () {
  takeLinkedSetup(false)
  window.addEventListener('hashchange', () => takeLinkedSetup(true))
}

function takeLinkedSetup (standing: boolean) {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash.startsWith(LINK_PART)) return
  const url = new URL(window.location.href)
  url.hash = ''
  window.history.replaceState(window.history.state, '', url)
  let read: ReturnType<typeof readSetup> = null
  try {
    read = readSetup(unpack(hash.slice(LINK_PART.length)))
  } catch {
    read = null
  }
  if (!read) {
    if (standing) sayOverScene('The link holds no settings')
    return
  }
  const settings = read.settings
  if (standing) {
    recordAs('the settings from a link', () => useParticleStore.setState(settings as Partial<ParticleState>))
    sayOverScene('Settings from the link', 'Ctrl+Z brings yours back')
    return
  }
  const before = current()
  useParticleStore.setState(settings as Partial<ParticleState>)
  noteStep('the settings from a link', before as unknown as Record<string, unknown>, settings as unknown as Record<string, unknown>)
}

/** Saves the settings as they stand, and the presets saved in this browser, as a file */
export function exportSetup () {
  const { presets } = usePresetStore.getState()
  const { id, name } = activePresetOf(usePresetStore.getState())
  const file: SetupFile = {
    app: APP,
    setup: 1,
    name,
    settings: changed(current()),
    ...benchPart(id),
    ...(presets.length > 0 ? { presets: presets.map(preset => ({ name: preset.name, settings: changed(preset.settings), ...benchPart(preset.id) })) } : {})
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
  link.download = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'setup'}.space.json`
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  sayOverScene('Settings saved to a file', presets.length > 0 ? `with ${presets.length} saved ${presets.length === 1 ? 'preset' : 'presets'}` : '')
}

/**
 * Reads a file exportSetup wrote: its settings become the scene's, as one step, its Bench the one that stands
 * (Put the Bench back brings yours again), and its presets join the saved, each with its Bench
 */
export async function importSetup (file: File) {
  const read = readSetup(await file.text())
  if (!read) {
    sayOverScene('Not a .space.json settings file', file.name.slice(0, 32))
    return
  }
  recordAs(`the import of ${file.name}`, () => useParticleStore.setState(read.settings as Partial<ParticleState>))
  if (read.bench.length > 0) useWorkspace.getState().layBench(read.bench)
  const before = usePresetStore.getState().presets
  const added = usePresetStore.getState().addPresets(read.presets)
  const { presets } = usePresetStore.getState()
  for (const { name, bench } of read.presets) {
    const preset = findPresetByName(presets, name)
    if (preset && bench.length > 0 && !before.includes(preset)) giveBench(preset.id, bench)
  }
  sayOverScene('Settings loaded', added > 0 ? `and ${added} ${added === 1 ? 'preset' : 'presets'}; Ctrl+Z brings yours back` : 'Ctrl+Z brings yours back')
}

/** Asks for a settings file and reads it */
export function pickSetupFile () {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json,application/json'
  input.addEventListener('change', () => {
    const file = input.files?.[0]
    if (file) void importSetup(file)
  })
  input.click()
}
