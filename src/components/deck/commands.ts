import { fullscreenTarget } from '../../lib/film_page'
import { useFilmStore } from '../../store/film_store'
import { useParticleStore } from '../../store/particle_store'
import { BUILT_IN_PRESETS, usePresetStore } from '../../store/preset_store'
import { isDescending } from '../../lib/descent_camera'
import { enterDescent, hasHole, leaveDescent } from '../../store/descent_hand'
import { sayOverScene, sceneHand } from '../../store/scene_pointer_store'
import { resetRows } from '../../store/setting_changes'
import { compare, putAgain, recordAs, takeBack } from '../../store/setting_history'
import { copySetupLink, exportSetup, pickSetupFile } from '../../store/setup_share'
import { BENCH_CARD, CHANGED_CARD, useWorkspace } from '../../store/workspace_store'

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

/** Applies a preset as one step, and says so over the scene: its card's row and the palette */
export function applyPresetSaid (id: string, name: string, modified: boolean) {
  recordAs(`preset ${name}`, () => usePresetStore.getState().applyPreset(id))
  sayOverScene(`Preset ${name}`, modified ? 'Ctrl+Z brings your changes back' : '')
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
  { label: 'Undo', keys: 'Ctrl+Z', also: 'back take', run: takeBack },
  { label: 'Redo', keys: 'Ctrl+Shift+Z', also: 'again', run: putAgain },
  { label: 'Compare with the preset in use', keys: '\\', also: 'before after', run: compare },
  { label: 'Hide the interface', keys: 'H', also: 'clean picture deck', run: () => useWorkspace.getState().setHidden(true) },
  { label: 'Mouse, touch and keys', keys: '?', also: 'help shortcuts keyboard controls hand turn pace zoom pace descent look pace sensitivity invert trackpad glide single-key', run: () => useWorkspace.getState().setControls(true) },
  {
    label: 'Mouse Look on or off',
    also: 'camera cursor game free look round turn view sensitivity pointer lock',
    run: () => {
      const { hand, setHand } = useWorkspace.getState()
      setHand({ mouseLook: !hand.mouseLook })
    }
  },
  { label: 'Reset view', keys: 'Home', also: 'camera back', run: () => sceneHand.resetView?.() },
  {
    label: 'Go down into the hole',
    keys: 'G',
    also: 'fall descent inside horizon camera descend',
    idle: () => isDescending(useParticleStore.getState()) || !hasHole(useParticleStore.getState()),
    run: enterDescent
  },
  { label: 'Leave the descent', keys: 'G', also: 'out hole camera back exit', idle: () => !isDescending(useParticleStore.getState()), run: leaveDescent },
  { label: 'Copy a link to these settings', also: 'share url', run: copySetupLink },
  { label: 'Save the settings to a file', also: 'export download presets', run: exportSetup },
  { label: 'Load settings from a file', also: 'import open presets', run: pickSetupFile },
  {
    label: 'Reset every setting to its default',
    also: 'defaults all',
    run: () => recordAs('the reset of every category', () => resetRows('all'))
  },
  { label: 'Changed settings', also: 'list off defaults', run: () => useWorkspace.getState().show(CHANGED_CARD) },
  { label: 'The Bench', also: 'pinned favourites', run: () => useWorkspace.getState().show(BENCH_CARD) },
  { label: 'Close every card', also: 'layout', idle: () => useWorkspace.getState().open.length === 0 && useWorkspace.getState().peek === null && useWorkspace.getState().list === null, run: () => useWorkspace.getState().resetLayout() },
  { label: 'Put the cards back', also: 'layout restore', idle: () => useWorkspace.getState().cardsBefore === null, run: () => useWorkspace.getState().restoreCards() },
  { label: 'Empty the Bench', idle: () => useWorkspace.getState().pinned.length === 0, run: () => useWorkspace.getState().emptyBench() },
  { label: 'Put the Bench back', idle: () => useWorkspace.getState().benchBefore.length === 0, run: () => useWorkspace.getState().restoreBench() },
  { label: 'Films', also: 'library player movie', run: () => useFilmStore.getState().setOpen(true) },
  { label: 'Full screen', also: 'fullscreen', run: () => { void toggleFullscreen() } },
  { label: 'Pause or resume the motion', also: 'motion play stop', run: () => useParticleStore.getState().togglePause() }
]

/** The presets by their names, built-in and saved, for the palette */
export const presetChoices = () => [...BUILT_IN_PRESETS, ...usePresetStore.getState().presets].map(preset => ({ id: preset.id, name: preset.name, description: preset.description ?? '' }))
