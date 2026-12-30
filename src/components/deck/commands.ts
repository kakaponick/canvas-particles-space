import { flushSync } from 'react-dom'
import { loadFilmSession } from '../../lib/mode_chunks'
import { fullscreenTarget } from '../../lib/film_page'
import { SAVING_HOLDS, useFilmStore } from '../../store/film_store'
import { stopLoops } from '../../store/loop_store'
import { useParticleStore } from '../../store/particle_store'
import { BUILT_IN_PRESETS, activePresetOf, findPresetByName, keptPreset, usePresetStore } from '../../store/preset_store'
import { NARROW } from '../../hooks/use_narrow'
import { changedFrom } from '../../hooks/use_preset_in_use'
import { isDescending } from '../../lib/descent_camera'
import { normalizePresetName, pickSimulationSettings, sameSettingsBut, type SimulationPreset } from '../../lib/simulation_presets'
import { enterDescent, hasHole, leaveDescent } from '../../store/descent_hand'
import { sayOverScene, sceneHand, togglePlacing } from '../../store/scene_pointer_store'
import { whyNoStart } from '../../store/start_place'
import { VIEW_KEYS, resetRows } from '../../store/setting_changes'
import { compare, lent, putAgain, recordAs, recordBench, recordPreset, takeBack, useHistory } from '../../store/setting_history'
import { backUnderLink, copySetupLink, exportSetup, pickSetupFile, useUnderLink } from '../../store/setup_share'
import { playOpening } from '../../store/opening_store'
import { playTitle } from '../../store/title_run_store'
import { REDO_KEYS, UNDO_KEYS, bringsBack, takesBack } from '../../store/undo_words'
import { BENCH_CARD, CHANGED_CARD, FILMS_CARD, INTRO_CARD, MOTION_CARD, benchOff, toggleBenchAlone, toggleControls, useWorkspace } from '../../store/workspace_store'
import { CONTROLS_TITLE, INTRO_TITLE, MOTION_TITLE } from './cards'

// What the deck does that is no setting: each thing once, by its name, for the palette to find and the deck's
// menu to list, with the key that does the same where it has one

export interface Command {
  label: string
  // The key that does the same, as a person reads it
  keys?: string
  // More words the palette finds it by
  also?: string
  run: () => void
  // There is nothing for it to do as the deck stands
  idle?: () => boolean
}

// The scene shows the preset in place of the viewer's settings
const comparing = () => useHistory.getState().comparing !== null

// A film is on show: what is done is done to the film
const overFilm = () => useFilmStore.getState().open

// The film's steps come with the films, never with the page's first script
const filmSteps = loadFilmSession

/** Takes back the last step, the film's while one is on show: the bar's button, the palette, the card of controls */
export function stepBack () {
  if (overFilm()) void filmSteps().then(({ undoStep }) => undoStep())
  else takeBack()
}

/** Puts again the step last taken back, the film's while one is on show */
export function stepOn () {
  if (overFilm()) void filmSteps().then(({ redoStep }) => redoStep())
  else putAgain()
}

/**
 * Shows a preset, one step, and says so: its card's row and the palette. A preset is a scene as a film is a film: with one
 * on show the scene comes back in its place, as the preset has it, or as it was left where the preset is the one in use
 */
export function applyPresetSaid (id: string, name: string) {
  if (overFilm()) {
    if (useFilmStore.getState().saving !== null) {
      sayOverScene(SAVING_HOLDS)
      return
    }
    // The page's own settings are back as the film leaves (stopFilmSettings), before the preset is laid over them
    flushSync(() => useFilmStore.getState().setOpen(false))
    if (id === usePresetStore.getState().activeId) return
  }
  const changed = changedFrom(useParticleStore.getState(), activePresetOf(usePresetStore.getState()).settings)
  recordAs(`preset ${name}`, () => usePresetStore.getState().applyPreset(id))
  sayOverScene(`Preset ${name}`, changed ? bringsBack('your changes') : '')
}

/** Lays a preset's settings over the film on show, one step of the film's; the scene's own preset stays the one in use */
export function layOverFilm ({ name, settings }: Pick<SimulationPreset, 'name' | 'settings'>) {
  useParticleStore.setState(pickSimulationSettings(settings))
  sayOverScene(`${name} laid over the film`, takesBack())
}

// Asks for the picture of a preset just written, which comes with the next frame drawn whole: the write never
// waits for it. While a film stands in front of the scene the page's own scene shows another setup, so there is none,
// and one the preset had is of settings it no longer holds. Whether one was asked for
function picturePreset (id: string) {
  const { presets, setStill } = usePresetStore.getState()
  const settings = presets.find(preset => preset.id === id)?.settings
  if (!settings) return false
  const { open, inScene } = useFilmStore.getState()
  if (open || inScene || !sceneHand.takeStill) {
    setStill(id, settings, null)
    return false
  }
  usePresetStore.setState({ picturing: id })
  void sceneHand.takeStill().then(async still => {
    const own = still !== null && sameSettingsBut(still.settings, settings, VIEW_KEYS)
    setStill(id, settings, own ? await still.address : null)
  })
  return true
}

// Says what was done to a preset, with its way back: the step is the page's own, so while a film has the settings
// Ctrl+Z is the film's and comes to it once the scene is back
const sayOfPreset = (said: string, back: string) => sayOverScene(said, `${back}${lent() ? ' once the scene is back' : ''}`)

/** Saves the settings as a preset, one step, and says so */
export function savePresetSaid (name: string) {
  const replaces = findPresetByName(usePresetStore.getState().presets, name) !== undefined
  const { activeId } = usePresetStore.getState()
  const id = recordPreset(`the ${replaces ? 'replacement' : 'save'} of ${name}`, () => usePresetStore.getState().savePreset(name))
  if (id === null) return
  // A film's settings saved: the scene behind it stays what it was, with its own preset in use
  if (overFilm()) usePresetStore.getState().putPreset(id, keptPreset(usePresetStore.getState(), id), activeId)
  const without = picturePreset(id) ? '' : ', with no picture'
  sayOfPreset(`${replaces ? 'Replaced' : 'Saved as'} ${name}${without}`, replaces ? bringsBack() : takesBack())
}

/** Writes the settings as they stand, and their picture, into a preset: one step, said as a save is */
export function updatePresetSaid ({ id, name }: { id: string, name: string }) {
  recordPreset(`the update of ${name}`, () => {
    usePresetStore.getState().updatePreset(id)
    return id
  })
  const without = picturePreset(id) ? '' : ', with no picture'
  sayOfPreset(`Updated ${name}${without}`, takesBack())
}

/** Gives a preset another name, one step, said as a save is */
export function renamePresetSaid ({ id, name }: { id: string, name: string }, to: string) {
  recordPreset(`the rename of ${name}`, () => {
    usePresetStore.getState().renamePreset(id, to)
    return id
  })
  sayOfPreset(`Renamed to ${normalizePresetName(to)}`, takesBack())
}

/** Deletes a preset, one step, said as a save is; a Bench its user made stays on show, whichever preset it was saved with */
export function deletePresetSaid ({ id, name }: { id: string, name: string }) {
  recordPreset(`the deletion of ${name}`, () => {
    const { benches, benchOf, pinned } = useWorkspace.getState()
    usePresetStore.getState().deletePreset(id)
    if (benchOf === id && id in benches && pinned.length > 0) useWorkspace.getState().layBench(pinned)
    return id
  })
  sayOfPreset(`Deleted ${name}`, bringsBack())
}

// Opens the Presets card with the field for a name open and the focus in it, once the card stands
function namePreset () {
  useWorkspace.getState().show('presets', undefined, window.matchMedia(NARROW).matches ? null : document.querySelector<HTMLElement>('[data-palette]'))
  // After the card has taken the focus (bringForth), which the field would lose to it and close
  requestAnimationFrame(() => {
    usePresetStore.setState({ naming: true })
    requestAnimationFrame(() => document.querySelector<HTMLElement>('[data-preset-name]')?.focus())
  })
}

export const toggleFullscreen = async () => {
  try {
    if (!document.fullscreenElement) await fullscreenTarget().requestFullscreen()
    else await document.exitFullscreen()
  } catch (error) {
    console.warn('Fullscreen toggle failed:', error)
  }
}

export const COMMANDS: readonly Command[] = [
  { label: 'Undo', keys: UNDO_KEYS, also: 'back take', run: stepBack },
  { label: 'Redo', keys: REDO_KEYS, also: 'again', run: stepOn },
  // The scene's own, which a film stands in front of
  {
    label: 'Compare with preset',
    keys: '\\',
    also: 'before after',
    idle: () => overFilm() || comparing(),
    run: compare
  },
  { label: 'Stop comparing', keys: '\\', also: 'compare preset own mine before after', idle: () => !comparing(), run: compare },
  { label: 'Hide interface', keys: 'H', also: 'clean picture deck', idle: overFilm, run: () => useWorkspace.getState().setHidden(true) },
  { label: 'Show Bench only', keys: 'Shift+H', also: 'hide interface clean pinned only', idle: () => overFilm() || useWorkspace.getState().pinned.length === 0, run: toggleBenchAlone },
  { label: MOTION_TITLE, also: 'loop animate animation turntable fly flight between two views rotate orbit swing share', idle: overFilm, run: () => useWorkspace.getState().show(MOTION_CARD) },
  { label: 'Stop all loops', also: 'loops animation motion end still slider', idle: () => overFilm() || useParticleStore.getState().loops === '', run: stopLoops },
  { label: INTRO_TITLE, also: 'opening start load reload splash explosion explode blast star animation words text skip turn off', idle: overFilm, run: () => useWorkspace.getState().show(INTRO_CARD) },
  { label: 'Play intro', also: 'opening replay explosion blast start', idle: overFilm, run: playOpening },
  {
    label: 'Play title',
    also: 'animation animate animated text words lettering headline credits preview',
    idle: overFilm,
    run: () => {
      useWorkspace.getState().show('title')
      playTitle()
    }
  },
  { label: CONTROLS_TITLE, keys: '?', also: 'help shortcuts mouse touch keyboard controls hand turn pace zoom pace descent look pace sensitivity invert trackpad glide single-key right click right-click context menu button wheel drag', idle: overFilm, run: () => toggleControls() },
  {
    label: 'Toggle Mouse Look',
    also: 'camera cursor game free look round turn view sensitivity pointer lock',
    run: () => {
      const { hand, setHand } = useWorkspace.getState()
      setHand({ mouseLook: !hand.mouseLook })
    }
  },
  { label: 'Reset view', keys: 'Home', also: 'camera back', run: () => sceneHand.resetView?.() },
  {
    label: 'Descend into the hole',
    keys: 'G',
    also: 'fall descent inside horizon camera descend',
    idle: () => isDescending(useParticleStore.getState()) || !hasHole(useParticleStore.getState()),
    run: enterDescent
  },
  { label: 'Leave descent', keys: 'G', also: 'out hole camera back exit', idle: () => !isDescending(useParticleStore.getState()), run: leaveDescent },
  {
    label: 'Set particle start',
    also: 'spawn origin source emitter birth disc position coordinates move drag',
    idle: () => whyNoStart() !== undefined,
    run: togglePlacing
  },
  { label: 'Refill particle field', also: 'fill spawn restart particles anew again respawn', idle: () => whyNoStart(true) !== undefined, run: () => sceneHand.fillField?.() },
  { label: 'Copy link', also: 'share url scene settings', run: copySetupLink },
  { label: 'Save as preset', also: 'keep name store', run: namePreset },
  { label: 'Save file', also: 'export download settings presets', run: exportSetup },
  { label: 'Load file', also: 'import open settings presets', run: pickSetupFile },
  { label: 'Restore settings from before the link', also: 'back your opened own mine restore return shared', idle: () => useUnderLink.getState().under?.back ?? true, run: backUnderLink },
  {
    label: 'Reset all settings',
    also: 'defaults all',
    // Said where something was put back: the scene shows no sign of which press did it
    run: () => {
      let changed = false
      recordAs('the reset of every category', () => {
        const before = useParticleStore.getState()
        resetRows('all')
        changed = useParticleStore.getState() !== before
      })
      if (changed) sayOverScene('Settings reset, the view stands', takesBack())
    }
  },
  { label: 'Changed settings', also: 'list off defaults', run: () => useWorkspace.getState().show(CHANGED_CARD) },
  { label: 'Bench', also: 'pinned favourites', run: () => useWorkspace.getState().show(BENCH_CARD) },
  { label: 'Close all cards', also: 'layout', idle: () => useWorkspace.getState().open.length === 0 && useWorkspace.getState().peek === null && useWorkspace.getState().list === null, run: () => useWorkspace.getState().resetLayout() },
  { label: 'Reopen cards', also: 'layout put back restore', idle: () => useWorkspace.getState().cardsBefore === null, run: () => useWorkspace.getState().restoreCards() },
  { label: 'Clear Bench', also: 'empty', idle: () => useWorkspace.getState().pinned.length === 0, run: () => recordBench('the emptying of the Bench', () => useWorkspace.getState().emptyBench()) },
  { label: 'Restore Bench', also: 'put back', idle: () => useWorkspace.getState().benchBefore.length === 0, run: () => recordBench('the Bench put back', () => useWorkspace.getState().restoreBench()) },
  { label: 'Reset Bench', also: 'preset own settings restore', idle: () => !benchOff(), run: () => recordBench('the reset of the Bench', () => useWorkspace.getState().resetBench()) },
  { label: 'Films', also: 'library player movie save video render export mp4', run: () => useWorkspace.getState().show(FILMS_CARD) },
  { label: 'Back to the scene', keys: 'Q', also: 'close film films leave exit stop', idle: () => !overFilm(), run: () => useFilmStore.getState().setOpen(false) },
  { label: 'Film the scene', also: 'make record video timeline keyframes', run: () => { void filmSteps().then(({ openFromScene }) => openFromScene()) } },
  { label: 'Full screen', also: 'fullscreen', run: () => { void toggleFullscreen() } },
  { label: 'Pause or resume scene', also: 'motion play stop', run: () => useParticleStore.getState().togglePause() }
]

/** The presets by their names, built-in and saved, for the palette */
export const presetChoices = () => [...BUILT_IN_PRESETS, ...usePresetStore.getState().presets].map(preset => ({ id: preset.id, name: preset.name, description: preset.description ?? '' }))
