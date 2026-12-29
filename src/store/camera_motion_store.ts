// The camera's loops as the Camera Motion card, the scene's menu and the button over the scene work them (camera_loops.ts): one
// parameter started or stopped, a flight between two views, their pace, and a view with its motion copied and pasted
import { create } from 'zustand'
import { CAMERA_LOOP_KEYS, cameraLoops, flightLoops, pacedLoops, withCameraLoops, type CameraLoopKey, type CameraStand } from '../lib/camera_loops'
import { loopSeen, loopsText, withLoop, type KnobLoop } from '../lib/knob_loops'
import { sceneHooks, type SceneStood } from '../lib/scene_hooks'
import { settingName } from '../lib/setting_names'
import { cameraOfView, readView, sceneOfView, viewText, type ViewDeck, type ViewRead } from '../lib/view_clip'
import { startingLoop, stopLoop } from './loop_store'
import { ownSettings } from './own_settings'
import { useParticleStore, type ParticleState } from './particle_store'
import { BUILT_IN_PRESETS, DEFAULT_PRESET, activePresetOf, findPresetByName, usePresetStore } from './preset_store'
import { sayOverScene } from './scene_pointer_store'
import { recordAs } from './setting_history'
import { bringsBack, keysOrTouch } from './undo_words'
import { BENCH_EMPTY, readBench, showDeck, useWorkspace } from './workspace_store'

/** Where a flight between two views starts, once the hand has said so; null else */
export const useFlight = create<{ from: CameraStand | null }>(() => ({ from: null }))

const standOf = (state: ParticleState) => Object.fromEntries(CAMERA_LOOP_KEYS.map(key => [key, loopSeen[key] ?? state[key]])) as CameraStand
const write = (label: string, patch: Partial<ParticleState>) => recordAs(label, () => useParticleStore.setState(patch))
const nameOf = (key: CameraLoopKey) => settingName(key)

export function toggleCameraLoop (key: CameraLoopKey, on: boolean) {
  if (!on) {
    stopLoop(key)
    return
  }
  const state = useParticleStore.getState()
  const loop = startingLoop(key)
  if (loop) write(`the loop of ${nameOf(key)}`, { loops: withLoop(state.loops, loop) })
}

/** Ends every loop of the camera where the last frame drew it, so the picture stands and does not leap to where they began */
export function stopCamera (label = 'the end of the camera\'s motion') {
  const state = useParticleStore.getState()
  if (cameraLoops(state.loops).length === 0) return false
  write(label, { ...standOf(state), loops: withCameraLoops(state.loops) })
  return true
}

// The loops as they went before the hand began to pace them, and the text it last made of them. Every pace is taken from these: a round
// is kept to a hundredth of a second, so short ones paced on from each other would lose their proportion for good
let paced: { from: readonly KnobLoop[], text: string } | null = null
export const paceCamera = (longest: number) => {
  const { loops } = useParticleStore.getState()
  const from = paced?.text === loops ? paced.from : cameraLoops(loops)
  const text = withCameraLoops(loops, loopsText(pacedLoops(from, longest)))
  paced = { from, text }
  useParticleStore.setState({ loops: text })
}

/** The first of a flight's two views: where the camera stands now. What led it stops, so the hand can take it to the other */
export function markFlight () {
  stopCamera()
  useFlight.setState({ from: standOf(useParticleStore.getState()) })
}
export const dropFlight = () => useFlight.setState({ from: null })

/** Whether the camera has left the flight's first view */
export const flightReady = (state: ParticleState, from: CameraStand | null) => from !== null && flightLoops(state, from).length > 0

/** Flies between the view marked and the one that stands, beginning from this one: the picture on the screen is the first frame */
export function fly () {
  const { from } = useFlight.getState()
  const state = useParticleStore.getState()
  if (!from) return
  const loops = flightLoops(state, from)
  if (loops.length === 0) return
  write('the flight between two views', { loops: withCameraLoops(state.loops, loopsText(loops)) })
  dropFlight()
  sayOverScene('Flying between the two views', bringsBack())
}

const NOT_COPIED = 'Not copied: the browser blocks the clipboard'
const NOT_PASTED = 'Not pasted: the browser blocks the clipboard'

// The preset a view's changes are counted from: the one in use where the page builds it in; a saved one is this browser's own, so
// its view says what stands off the defaults, and its name
const viewBase = () => {
  const { activeId } = usePresetStore.getState()
  return BUILT_IN_PRESETS.find(preset => preset.id === activeId) ?? DEFAULT_PRESET
}

/**
 * Puts the view on the clipboard as text, whole (view_clip.ts): the scene, where the camera stands in it, what moves it, and the moment
 * it all stands at. `shown`: it opens with the Bench alone, as it stands here, or with no interface; left out, with whatever stands
 * where it is pasted
 */
export function copyView (shown?: 'bench' | 'none') {
  const bench = shown === 'bench' ? useWorkspace.getState().pinned : []
  if (shown === 'bench' && bench.length === 0) {
    sayOverScene(...BENCH_EMPTY)
    return
  }
  // Not the preset's, where the two are being compared
  ownSettings()
  const state = useParticleStore.getState()
  const preset = viewBase()
  const inUse = activePresetOf(usePresetStore.getState())
  navigator.clipboard.writeText(viewText(state, preset, inUse.id === preset.id ? '' : inUse.name, sceneHooks.moment?.() ?? null, shown ? { shown, bench } : null)).then(
    () => sayOverScene('View copied', `the whole scene: ${inUse.name}${shown === 'bench' ? ', with the Bench only' : shown ? ', with no interface' : ''}`),
    () => sayOverScene(NOT_COPIED)
  )
}

// What Auto Orbit had turned the copied camera by, which no setting holds, beside what it has turned the one here
const spunOf = (stood: SceneStood | null | undefined) => {
  const spin = (stood?.moment.view as { spin?: unknown } | undefined)?.spin
  return typeof spin === 'number' ? spin * 180 / Math.PI : 0
}
function withSpin (read: ViewRead, camera: Partial<ParticleState>): Partial<ParticleState> {
  if (!read.stood || camera.cameraYaw === undefined) return camera
  const yaw = camera.cameraYaw + spunOf(read.stood) - spunOf(sceneHooks.moment?.())
  return { ...camera, cameraYaw: Number((yaw - 360 * Math.round(yaw / 360)).toFixed(4)) }
}

// The interface a view opens with. Its Bench takes the place of the preset's own, which the step taken back puts again; one of settings
// this page has not would leave nothing to work with, and the deck stands as it did
function layDeck ({ shown, bench }: ViewDeck) {
  const keys = readBench(bench)
  if (shown === 'bench' && keys.length === 0) return
  const { pinned, layBench } = useWorkspace.getState()
  if (shown === 'bench' && keys.join() !== pinned.join()) layBench(keys)
  showDeck(shown)
}

/**
 * Lays a view as one step: the scene it was copied in, at the moment it stood at, with its camera and motion, or the camera and its motion alone
 * (`cameraOnly`) over the scene that stands. A text of the camera alone, and one of a preset this page has not, lay the camera.
 * What was laid, in words
 */
export function layView (read: ViewRead, cameraOnly = false): { said: string, more: string } {
  const preset = read.scene && BUILT_IN_PRESETS.find(entry => entry.id === read.scene?.preset)
  const whole = !cameraOnly && preset
  const own = whole && read.scene ? findPresetByName(usePresetStore.getState().presets, read.scene.name) : undefined
  recordAs('Paste a view', () => {
    if (whole) {
      useParticleStore.setState({ ...sceneOfView(read, preset.settings), ...read.scene?.picture })
      usePresetStore.setState({ activeId: own?.id ?? preset.id })
      if (read.deck) layDeck(read.deck)
    } else useParticleStore.setState(withSpin(read, cameraOfView(read, useParticleStore.getState().loops)))
  }, whole ? read.stood : null)
  dropFlight()
  if (read.broken) return { said: 'View pasted, its motion was not', more: read.broken }
  if (read.scene && !preset && !cameraOnly) return { said: 'Its camera pasted', more: 'this page has not its preset' }
  if (whole && read.anew) return { said: `View pasted: ${own?.name ?? preset.name}`, more: 'its clocks start anew: the text is another version\'s' }
  if (whole && read.deck && useWorkspace.getState().hidden) {
    const key = useWorkspace.getState().hand.keys ? 'H' : 'Escape'
    return { said: `View pasted: ${own?.name ?? preset.name}`, more: `${keysOrTouch(key, 'The eye at the top')} shows the interface` }
  }
  return whole ? { said: `View pasted: ${own?.name ?? preset.name}`, more: bringsBack('your scene') } : { said: 'Its camera pasted', more: read.loops === '' ? '' : 'with its motion' }
}

/** Lays the view the clipboard holds; a text that holds none changes nothing and says so */
export function pasteView (cameraOnly = false) {
  navigator.clipboard.readText().then((text) => {
    const read = readView(text)
    if (!read) {
      sayOverScene('The clipboard holds no view', text.trim().slice(0, 24))
      return
    }
    const { said, more } = layView(read, cameraOnly)
    sayOverScene(said, more, 6000)
  }, () => sayOverScene(NOT_PASTED))
}
