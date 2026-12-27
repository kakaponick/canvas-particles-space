// The settings as something to hand on: a link that carries them, a file to keep, and the file or link read
// back. What is written is what stands off the defaults alone, as a saved preset is (preset_store.ts), so it
// stays short and follows the defaults where it says nothing; what is read is checked as a saved preset is
// (readSimulationSettings), so a file from an older page, or one edited by hand, still opens. What is a setup and what
// is none is setup_file.ts's to say, and how an address writes one setup_address.ts's.
import { create } from 'zustand'
import { changedSimulationSettings, normalizePresetName, pickSimulationSettings, sameSettingsBut, type SimulationPreset, type SimulationSettings } from '../lib/simulation_presets'
import { fileNameOf } from '../lib/preset_names'
import { sayWay } from '../lib/key_ways'
import { carriesSetup, linkTo, naming, readAddress, withoutSetup } from '../lib/setup_address'
import { SETUP_APP, laidOver, readSetup, readUnder, writeUnder, type LaidOver, type SetupRead } from '../lib/setup_file'
import { useFilmStore } from './film_store'
import { ownSettings } from './own_settings'
import { useParticleStore, type ParticleState } from './particle_store'
import { BUILT_IN_PRESETS, DEFAULT_PRESET, DEFAULT_PRESET_ID, activePresetOf, findPresetByName, usePresetStore } from './preset_store'
import { sayOverScene } from './scene_pointer_store'
import { VIEW_KEYS } from './setting_changes'
import { lent, noteStep, recordAs, useHistory } from './setting_history'
import { holdForLink, settingsChanged } from './settings_persistence'
import { bringsBack, keysOrTouch, takesBack } from './undo_words'
import { cardShown, giveBench, readBench, useWorkspace } from './workspace_store'

// How long a line of two or three facts is said, ms: what a file could not bring, what a link was laid over
const LONG_LINE_MS = 6000
// The address follows the settings once they have stood this long, ms: a slider drawn or a flight writes them every
// frame, and a browser refuses an address written that often
const ADDRESS_DELAY_MS = 300

interface SetupFile {
  app: string
  // The version of this form
  setup: number
  name: string
  // The settings that stand off the defaults
  settings: Record<string, unknown>
  // The settings on its Bench, by their keys, where it holds any
  bench?: readonly string[]
  // The presets saved in this browser, with the same settings, the Bench and the still of each: about 7 KB a
  // still, so a file holds them, and a link or a copied text does not
  presets?: { name: string, settings: Record<string, unknown>, bench?: readonly string[], still?: string }[]
}

// A preset's Bench as a file holds it: left out where nothing is on it
const benchPart = (id: string) => {
  const bench = useWorkspace.getState().benches[id] ?? []
  return bench.length > 0 ? { bench } : {}
}

const changed = (settings: SimulationSettings) => changedSimulationSettings(settings, DEFAULT_PRESET.settings)
// The viewer's own, where a comparison had put the preset's in the store
const current = () => {
  ownSettings()
  return pickSimulationSettings(useParticleStore.getState())
}

// What a link opens: the built-in preset whose settings stand, whole; else the one in use, which it names beside what was
// changed. A saved preset is this browser's own and has no address, and a film's settings are no preset's: their link says
// what stands off the defaults
function toLink () {
  const settings = current()
  const { activeId } = usePresetStore.getState()
  const whole = (preset: Readonly<SimulationPreset>) => sameSettingsBut(settings, preset.settings, NOTHING_APART)
  const inUse = lent() ? undefined : BUILT_IN_PRESETS.find(preset => preset.id === activeId)
  const same = inUse && whole(inUse) ? inUse : BUILT_IN_PRESETS.find(whole)
  return { settings, preset: same ?? inUse ?? DEFAULT_PRESET, whole: same !== undefined }
}

// Puts a text on the clipboard and says so. Where the browser refuses it, the text stands selected in a field of the
// Presets card, for the hand to copy
async function copyOut (what: 'link' | 'settings', text: string, said: string, next: string) {
  try {
    await navigator.clipboard.writeText(text)
    usePresetStore.setState({ refused: null })
    sayOverScene(said, next, LONG_LINE_MS)
  } catch {
    usePresetStore.setState({ refused: { what, text } })
    const workspace = useWorkspace.getState()
    if (!cardShown(workspace, 'presets')) workspace.show('presets')
    sayOverScene('The browser blocks the clipboard', keysOrTouch(`${sayWay(['Ctrl', 'C'])} copies the ${what} from Presets`, `Press and hold the ${what === 'link' ? 'link' : 'text'} in Presets to copy it`), LONG_LINE_MS)
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-refused]')?.focus())
  }
}

/** Puts on the clipboard the address of this page with the settings as they stand */
export function copySetupLink () {
  const { settings, preset, whole } = toLink()
  void copyOut('link', linkTo(window.location.href, settings, preset, DEFAULT_PRESET), 'Link copied', whole ? `It opens preset ${preset.name}` : 'It opens the scene with these settings')
}

/**
 * A preset's settings as it was saved, put on the clipboard as the text of a settings file: readable where it
 * is pasted, its `settings` what window.space.set takes, and kept as a .json it opens by Load file
 */
export function copyPresetSettings ({ id, name, settings }: Readonly<SimulationPreset>) {
  const file: SetupFile = { app: SETUP_APP, setup: 1, name, settings: changed(settings), ...benchPart(id) }
  void copyOut('settings', JSON.stringify(file, null, 2), `Settings of ${name} copied`, 'Paste them into a .json file: Load file opens it')
}

// The viewer's own setup under the settings a link brought, for as long as it is theirs to go back to
export const useUnderLink = create<{ under: LaidOver | null }>()(() => ({ under: null }))

// It is kept from the first change on, when the link's settings take the place of the viewer's in the storage, and
// until they go back to it, put it away or lay another setup under a link
const NOTHING_APART: ReadonlySet<string> = new Set()
const storage = () => window.localStorage

// Whether it was written down
function keepUnder (under: LaidOver | null) {
  useUnderLink.setState({ under })
  return writeUnder(storage, under, DEFAULT_PRESET.settings)
}

// The link the page was opened by stands in the address, and nothing of the viewer's was written over, until the first
// change: a reload before it opens the same again. Where the browser refuses to write the viewer's own down beside the
// link's, it stays so through every change
let untouched = false
// It was said that the browser refuses it
let refusalSaid = false
function holdOwn () {
  untouched = true
  holdForLink(true)
}
// The settings as they were left for the viewer's own, which a step taken back puts again
let left: SimulationSettings | null = null

const putAddress = (href: string) => { if (href !== window.location.href) window.history.replaceState(window.history.state, '', href) }
const dropLinkPart = () => putAddress(withoutSetup(window.location.href))

// The address bar names a built-in preset while its settings stand, as it names a film while one is open
// (film_session.ts), so the address can be shared. A look round leaves the name, a setting moved or a film takes it out.
// Default is the page's bare address, but where the page was opened by its name and a reload is to open it again
function namePreset () {
  const href = window.location.href
  // What the address carries stands off the preset it names
  if (carriesSetup(href)) return
  const { open, inScene } = useFilmStore.getState()
  if (open || inScene) return putAddress(naming(href, null))
  // The films closed are about to give the viewer's settings back
  if (lent()) return namePresetSoon()
  const state = useParticleStore.getState()
  if (!state.openingOver || useHistory.getState().comparing !== null) return
  const { activeId } = usePresetStore.getState()
  const preset = BUILT_IN_PRESETS.find(entry => entry.id === activeId && (entry.id !== DEFAULT_PRESET_ID || untouched))
  putAddress(naming(href, preset && sameSettingsBut(state, preset.settings, VIEW_KEYS) ? preset.id : null))
}
let addressTimer = 0
function namePresetSoon () {
  window.clearTimeout(addressTimer)
  addressTimer = window.setTimeout(namePreset, ADDRESS_DELAY_MS)
}

function touch () {
  if (!untouched) return
  if (!keepUnder(useUnderLink.getState().under)) {
    if (refusalSaid) return
    refusalSaid = true
    // After the line of what was just done (a preset applied), which would stand in its place
    queueMicrotask(() => sayOverScene('The browser refuses to store your changes', 'They end on reload: Save file in Presets keeps them', LONG_LINE_MS))
    return
  }
  untouched = false
  dropLinkPart()
  holdForLink(false)
}

// Follows whether the viewer stands on their own settings again
function followUnder (state: ParticleState, previous: ParticleState) {
  const { under } = useUnderLink.getState()
  if (!under) return
  if (!under.back && sameSettingsBut(state, under.own.settings, NOTHING_APART)) {
    left = pickSimulationSettings(previous)
    keepUnder({ ...under, back: true })
  } else if (under.back && left && sameSettingsBut(state, left, NOTHING_APART) && !keepUnder({ ...under, back: false })) holdOwn()
}

/**
 * What the page's address opens, a built-in preset by its name or the settings of a link, put over the page's own before
 * the scene is up (main.tsx, after the stored settings are back), and said once it is; the page's own are one Ctrl+Z
 * away, and in the Presets card after that.
 * A link put into the address of the page as it stands (pasted into the same tab) changes the address's last part
 * alone and loads nothing: it is taken the same way, as one step, and said
 */
export function applyLinkedSetup () {
  useUnderLink.setState({ under: readUnder(storage, DEFAULT_PRESET.settings, DEFAULT_PRESET_ID) })
  takeLinkedSetup(false)
  window.addEventListener('hashchange', () => takeLinkedSetup(true))
  useParticleStore.subscribe((state, previous) => {
    if (state.openingOver && !previous.openingOver) namePresetSoon()
    if (!state.openingOver || !previous.openingOver || lent() || !settingsChanged(state, previous)) return
    followUnder(state, previous)
    touch()
    namePresetSoon()
  })
  usePresetStore.subscribe((state, previous) => {
    if (state.activeId === previous.activeId) return
    touch()
    namePresetSoon()
  })
  useFilmStore.subscribe((state, previous) => { if (state.open !== previous.open || state.inScene !== previous.inScene) namePresetSoon() })
}

// Says it as the opening hands the scene over, since nothing is said over the scene before
function sayOnceUp (said: string, next: string) {
  if (useParticleStore.getState().openingOver) return sayOverScene(said, next, LONG_LINE_MS)
  const stop = useParticleStore.subscribe((state) => {
    if (!state.openingOver) return
    stop()
    sayOverScene(said, next, LONG_LINE_MS)
  })
}

// Whether the page came back as it was left, by a reload or the browser's Back, and not by its address opened anew
function cameBack () {
  const [entry] = window.performance.getEntriesByType('navigation') as PerformanceNavigationTiming[]
  return entry?.type === 'reload' || entry?.type === 'back_forward'
}

function takeLinkedSetup (standing: boolean) {
  // The standing page takes the part after the hash alone: a preset put into its address loads it anew
  if (standing && !carriesSetup(window.location.href)) return
  const read = readAddress(window.location.href, BUILT_IN_PRESETS, DEFAULT_PRESET)
  if (!read) return
  if (!('settings' in read)) {
    putAddress(naming(withoutSetup(window.location.href), null))
    namePresetSoon()
    if ('unknown' in read) sayOnceUp(`Nothing changed: no preset is named ${normalizePresetName(read.unknown)}`, 'Presets lists them all')
    else sayOnceUp('Nothing changed: the link holds no settings', 'It may have been cut: copy it whole')
    return
  }
  const { settings, preset: named, whole } = read
  const before = current()
  const preset = usePresetStore.getState().activeId
  // Where the link names no preset, the one in use is no more what these settings started from
  const into = named?.id ?? DEFAULT_PRESET_ID
  const lay = () => {
    useParticleStore.setState(settings as Partial<ParticleState>)
    usePresetStore.setState({ activeId: into })
  }
  const [label, said] = whole && named ? [`preset ${named.name}`, `Preset ${named.name}`] : ['the settings from a link', 'Settings from the link']
  const note = () => noteStep(label, before as unknown as Record<string, unknown>, settings as unknown as Record<string, unknown>, preset, into)
  if (whole && preset === into && sameSettingsBut(before, settings, VIEW_KEYS)) {
    // The preset stands already, so nothing of the viewer's is covered. Opened anew it is seen from its own view
    if (cameBack()) return
    lay()
    note()
    return
  }
  if (standing && lent()) {
    // A film has the settings: the link's go to it, and the viewer's own are not touched
    dropLinkPart()
    recordAs('the settings from a link', () => useParticleStore.setState(settings as Partial<ParticleState>))
    sayOverScene('Settings from the link', bringsBack('the film\'s'))
    return
  }
  const under = laidOver(useUnderLink.getState().under, { settings: before, preset }, settings, DEFAULT_PRESET.settings, VIEW_KEYS)
  if (standing) {
    const kept = keepUnder(under)
    if (!kept) {
      refusalSaid = true
      holdOwn()
    }
    recordAs('the settings from a link', lay)
    // Held, it stays in the address, as when the page was opened by it: a reload opens the same again
    if (kept) dropLinkPart()
    touch()
    sayOverScene('Settings from the link', !under ? takesBack(2) : kept ? `${bringsBack('yours')}; Presets keeps them too` : `${bringsBack('yours')}. The browser refuses to store what you change now: Save file in Presets keeps it`, LONG_LINE_MS)
    return
  }
  holdOwn()
  useUnderLink.setState({ under })
  lay()
  note()
  sayOnceUp(under ? `${said}, in place of your settings` : said, under ? `${bringsBack('yours')}; Presets keeps them too` : '')
}

/** Back to the viewer's own setup as it was before the link, one step */
export function backUnderLink () {
  const { under } = useUnderLink.getState()
  if (!under) return
  recordAs('the way back from the link', () => {
    useParticleStore.setState(under.own.settings as Partial<ParticleState>)
    usePresetStore.setState({ activeId: activePresetOf({ presets: usePresetStore.getState().presets, activeId: under.own.preset }).id })
  })
  sayOverScene('Your settings from before the link', bringsBack('the link\'s settings'))
}

/** Puts the viewer's setup from before the link away for good */
export function forgetUnderLink () {
  keepUnder(null)
  sayOverScene('Deleted your settings from before the link')
}

/** Saves the settings as they stand, and the presets saved in this browser, as a file */
export function exportSetup () {
  const { presets, stills } = usePresetStore.getState()
  const { id, name } = activePresetOf(usePresetStore.getState())
  const file: SetupFile = {
    app: SETUP_APP,
    setup: 1,
    name,
    settings: changed(current()),
    ...benchPart(id),
    ...(presets.length > 0 ? { presets: presets.map(preset => ({ name: preset.name, settings: changed(preset.settings), ...benchPart(preset.id), still: stills[preset.id] })) } : {})
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' }))
  link.download = fileNameOf(name)
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  sayOverScene('Settings saved to a file', presets.length > 0 ? `with ${presets.length} saved ${presets.length === 1 ? 'preset' : 'presets'}` : '')
}

// What came of a file's presets: how many joined, how many did not and why
function presetsRead (added: number, left: readonly string[], unread: number) {
  const presets = (count: number) => `${count} ${count === 1 ? 'preset' : 'presets'}`
  const out = left.length + unread
  const why = [
    ...(left.length === 0 ? [] : unread > 0 ? [`${left.length} with ${left.length === 1 ? 'a name' : 'names'} already taken`] : [`${left.length === 1 ? 'its name is' : 'their names are'} already taken`]),
    ...(unread > 0 ? [`${left.length > 0 ? `${unread} ` : ''}unreadable`] : [])
  ].join(', ')
  const parts = [
    ...(added > 0 ? [`${presets(added)} added`] : []),
    ...(out > 0 ? [`${out === 1 && left.length === 1 ? `preset ${left[0]}` : added > 0 ? out : presets(out)} left out: ${why}`] : [])
  ].join(', ')
  return parts === '' ? '' : `${parts[0].toUpperCase()}${parts.slice(1)}. `
}

/**
 * Reads a file exportSetup wrote: its settings become the scene's, as one step, with the preset it names in use, or
 * Default where there is none of the name, and its Bench the one that stands (Put the Bench back brings yours again);
 * its presets join the saved, each with its Bench. A file that is no setup changes nothing
 */
export async function importSetup (file: File) {
  let read: SetupRead | null = null
  try {
    read = readSetup(await file.text(), DEFAULT_PRESET.settings)
  } catch {
    // The browser could not read the file
  }
  if (!read) {
    sayOverScene('Nothing changed: not a settings file', 'Load file opens what Save file made', LONG_LINE_MS)
    return
  }
  const { settings, name, presets, unread } = read
  const { added, left } = usePresetStore.getState().addPresets(presets)
  for (const preset of added) {
    const bench = readBench(presets.find(entry => entry.name === preset.name)?.bench)
    if (bench.length > 0) giveBench(preset.id, bench)
  }
  const film = lent()
  recordAs(`the import of ${file.name}`, () => {
    useParticleStore.setState(settings as Partial<ParticleState>)
    if (!film) usePresetStore.setState({ activeId: (findPresetByName([...BUILT_IN_PRESETS, ...usePresetStore.getState().presets], name) ?? DEFAULT_PRESET).id })
    const { pinned, layBench } = useWorkspace.getState()
    const bench = readBench(read?.bench)
    if (bench.length > 0 && bench.join() !== pinned.join()) layBench(bench)
  })
  sayOverScene('Settings loaded', `${presetsRead(added.length, left, unread)}${bringsBack('your settings')}`, left.length + unread > 0 ? LONG_LINE_MS : undefined)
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
