// What the viewer did to the settings, step by step, to take back and to put again (Ctrl+Z, Ctrl+Shift+Z).
// A step is one move of the hand: a drag of a slider, a hole carried, a preset applied, a category put back
// on its defaults. It is read off the store itself, so every way of moving a setting is covered: a row, the
// Bench, a gesture on the scene, a key. Looking round is no edit: where the hand on the scene puts the
// camera (byHand) is a step of the view's own history, with its own way back (viewBack), so Ctrl+Z after a
// look round takes back the last change of the setup and the list of what changed holds no camera moves. What a film writes into the store while it plays or lends it its
// settings is no step of the viewer's, and neither is anything before the opening hands the scene over.
import { create } from 'zustand'
import { SIMULATION_SETTING_KEYS, pickSimulationSettings, sameSettingsBut } from '../lib/simulation_presets'
import {
  DEVICE_SETTING_KEYS, PLAIN_SETTING_NAMES, SIMULATION_COLOR_SPECS, SIMULATION_SETTING_SPECS, SIMULATION_SHAPE_SPECS, SIMULATION_SYSTEM_SPECS, SIMULATION_TEXT_SPECS,
  type SimulationSettingSpec
} from '../lib/simulation_specs'
import { CAMERA_KEYS } from '../lib/camera_keys'
import { HAND_NAMES, formatPace } from '../lib/hand_names'
import { loopsWords } from '../lib/loop_words'
import { sceneHooks, type SceneStood } from '../lib/scene_hooks'
import { placedOf } from '../lib/stead_words'
import { systemCount, systemStep } from '../lib/system_words'
import { useFilmStore } from './film_store'
import { endsComparisonWith } from './own_settings'
import { useParticleStore, type ParticleState } from './particle_store'
import { activePresetOf, keptPreset, usePresetStore, type KeptPreset } from './preset_store'
import { markUsed, sayOverScene, sceneHand } from './scene_pointer_store'
import { LOOPS_ROW, VIEW_KEYS, categoryOf, rowOf } from './setting_changes'
import { holdForComparison, settingsHeld } from './settings_persistence'
import type { OpeningChoice } from '../lib/opening'
import { INTRO_NAMES, OPENING_FIRST, chooseOpening, paceWords, useOpeningChoice } from './opening_store'
import { deckShown, putBench, showDeck, useWorkspace, type DeckShown, type Hand } from './workspace_store'

// Writes of one kind that follow each other this closely are one step: a drag writes at the pointer's rate,
// a key held down at the keyboard's, the wheel's zoom frame by frame
const MERGE_MS = 800
// How many steps are kept
const MOST_STEPS = 200

type Values = Record<string, unknown>

// A saved preset as a step finds it or leaves it, with its Bench; null where there is none
type Kept = (KeptPreset & { bench: readonly string[] | undefined }) | null

// The one saved preset a step wrote: saved, replaced, updated or deleted. The rest of the list is no part of
// it, so what another page of the browser saved meanwhile stays
interface PresetWrite {
  id: string
  before: Kept
  after: Kept
  // Its Bench was written with it
  benched: boolean
}

export interface Step {
  // What each setting it moved held before it and holds after it
  before: Values
  after: Values
  // The preset in use before and after, for a step that changed it
  presetBefore?: string
  presetAfter?: string
  // The saved preset it wrote, for a step that wrote one (recordPreset)
  wrote?: PresetWrite
  // The Bench of the preset in use after it, where a named step laid another there: a file's, or the one that stood
  // as its preset was deleted
  bench?: { id: string, before: readonly string[] | undefined, after: readonly string[] | undefined }
  // What of the deck stood before it and stands after it, for a step that changed it (a view pasted)
  deck?: { before: DeckShown, after: DeckShown }
  // The moments the scene stood at before it and stands at after it, for a step that laid one (a view pasted)
  stood?: { before: SceneStood | null, after: SceneStood }
  // What it is called, where its maker named it (a preset, a reset); a step read off the store is named by
  // what it moved (stepName)
  label?: string
  // What it joins: the camera's settings are one kind, the hole's place another, any other setting its own
  kind: string
  at: number
  // Closed: no later write joins it
  sealed: boolean
}

const KEYS: readonly string[] = [...SIMULATION_SETTING_KEYS, ...DEVICE_SETTING_KEYS]
// The hand's own settings (workspace_store.ts) stand in a step beside the scene's, each under its key with this before it
const HAND_MARK = 'hand.'
const HAND_KEYS = (Object.keys(HAND_NAMES) as (keyof typeof HAND_NAMES)[]).map(key => `${HAND_MARK}${key}`)
const handOf = (hand: Hand): Values => Object.fromEntries(HAND_KEYS.map(key => [key, hand[key.slice(HAND_MARK.length) as keyof Hand]]))
// The intro's choices (opening_store.ts) too: kept with the browser as the hand's are
const INTRO_MARK = 'intro.'
const INTRO_KEYS = Object.keys(OPENING_FIRST).map(key => `${INTRO_MARK}${key}`)
const introOf = (choice: OpeningChoice): Values => Object.fromEntries(INTRO_KEYS.map(key => [key, choice[key.slice(INTRO_MARK.length) as keyof OpeningChoice]]))
// What a step holds that is none of the scene's settings
const isBrowsers = (key: string) => key.startsWith(HAND_MARK) || key.startsWith(INTRO_MARK)
const handName = (key: string) => key.startsWith(INTRO_MARK) ? `Intro ${INTRO_NAMES[key.slice(INTRO_MARK.length) as keyof OpeningChoice]}` : key.startsWith(HAND_MARK) ? HAND_NAMES[key.slice(HAND_MARK.length) as keyof typeof HAND_NAMES] : undefined
const isPlace = (key: string) => (CAMERA_KEYS as readonly string[]).includes(key)
const HOLE_KEYS = new Set(['blackHoleX', 'blackHoleY', 'blackHoleFollowing'])

function kindOf (keys: readonly string[]) {
  if (keys.every(key => HOLE_KEYS.has(key))) return 'hole'
  if (keys.every(key => categoryOf(key) === 'camera')) return 'view'
  return keys.length === 1 ? keys[0] : [...keys].sort().join(',')
}

const past: Step[] = []
const future: Step[] = []
// The view's own steps: where the hand on the scene put the camera
const views: Step[] = []
const viewsAhead: Step[] = []
// The hand on the scene is writing (byHand)
let hand = 0
// A step being made by recordAs: every write inside it is its own
let group: Step | null = null
// The store is being written by undo or redo itself
let applying = false
// A pointer is down: what it writes is one step however long it rests on the way
let pressed = false
// What moves the settings over several frames after the hand has let go (a camera that glides on, a view
// that eases home) holds its step open as a press does
let held = 0

interface HistoryState {
  // How many steps can be taken back and put again
  undos: number
  redos: number
  // The step that would be taken back, and the one that would be put again: told by which step it is, since the count
  // stands still at MOST_STEPS. What a drag writes joins its step in place, and tells nobody
  last: Step | null
  next: Step | null
  // How many views can be gone back to and forward to again
  views: number
  viewsAhead: number
  // The preset the scene shows in place of the viewer's settings while the two are compared (compare), by
  // its name; null while the settings are the viewer's own
  comparing: string | null
}

export const useHistory = create<HistoryState>()(() => ({ undos: 0, redos: 0, last: null, next: null, views: 0, viewsAhead: 0, comparing: null }))

// The viewer's setup, put by while the scene shows the preset it is compared with. Where the camera stands
// is no part of it: both are looked at from where the viewer is, and a look round goes on through both
let own: Values | null = null
const setupOf = (values: Values) => Object.fromEntries(Object.entries(values).filter(([key]) => !VIEW_KEYS.has(key)))

const tell = () => {
  const told = useHistory.getState()
  const last = lastStep()
  const next = future[future.length - 1] ?? null
  if (told.last !== last || told.next !== next || told.undos !== past.length || told.redos !== future.length || told.views !== views.length || told.viewsAhead !== viewsAhead.length) {
    useHistory.setState({ undos: past.length, redos: future.length, last, next, views: views.length, viewsAhead: viewsAhead.length })
  }
}

const same = (a: unknown, b: unknown) => a === b || (Array.isArray(a) && Array.isArray(b) && JSON.stringify(a) === JSON.stringify(b))
const unmoved = (step: Step) =>
  !step.wrote && !step.bench && !step.stood && !step.deck && Object.keys(step.before).every(key => same(step.before[key], step.after[key])) && step.presetBefore === step.presetAfter

function push (step: Step, done: Step[] = past, ahead: Step[] = future) {
  done.push(step)
  if (done.length > MOST_STEPS) done.shift()
  ahead.length = 0
}

function note (changed: readonly string[], previous: Values, state: Values, now: number) {
  if (group) {
    for (const key of changed) {
      if (!(key in group.before)) group.before[key] = previous[key]
      group.after[key] = state[key]
    }
    return
  }
  // The hand on the scene moving the camera alone, and stopping what led it round: a step of the view's, not of the settings'
  const looking = hand > 0 && changed.every(key => VIEW_KEYS.has(key) || key === LOOPS_ROW)
  const done = looking ? views : past
  const ahead = looking ? viewsAhead : future
  const kind = looking ? 'view' : kindOf(changed)
  const last = done[done.length - 1]
  if (last && !last.sealed && last.kind === kind && (pressed || held > 0 || now - last.at < MERGE_MS)) {
    for (const key of changed) {
      if (!(key in last.before)) last.before[key] = previous[key]
      last.after[key] = state[key]
    }
    last.at = now
    // Brought back to where it started: no step at all
    if (unmoved(last)) done.pop()
    ahead.length = 0
    tell()
    return
  }
  const before: Values = {}
  const after: Values = {}
  for (const key of changed) {
    before[key] = previous[key]
    after[key] = state[key]
  }
  push({ before, after, kind, at: now, sealed: false }, done, ahead)
  tell()
}

/**
 * Runs what the hand on the scene writes: where it puts the camera is the view's own step (viewBack), and
 * anything else it writes there (the hole's place, its size) a step of the settings as ever
 */
export function byHand<Result> (run: () => Result): Result {
  hand++
  try {
    return run()
  } finally {
    hand--
  }
}

/** Whether the store is a film's now and not the viewer's: nothing done then is a step, and none is taken back */
export const lent = () => settingsHeld() || useFilmStore.getState().inScene

/** Starts keeping the steps; call once the stored settings have been applied (main.tsx) */
export function startSettingHistory () {
  // A press begins a step of its own, and holds it open until the lift, which closes it: what the hand does
  // next (the wheel, a key) is a step of its own however soon it comes. A motion the lift starts (a glide)
  // holds the step on, and closes it as it ends (holdStep); it is asked about once the lift's own handlers
  // have run
  window.addEventListener('pointerdown', () => { sealStep(); pressed = true }, true)
  const lift = () => {
    pressed = false
    window.setTimeout(() => { if (!pressed && held === 0) sealStep() }, 0)
  }
  window.addEventListener('pointerup', lift, true)
  window.addEventListener('pointercancel', lift, true)
  window.addEventListener('blur', lift)
  useParticleStore.subscribe((state, previous) => {
    if (applying || !state.openingOver || !previous.openingOver || lent()) return
    let changed: string[] | null = null
    const now = state as unknown as Values
    const then = previous as unknown as Values
    for (const key of KEYS) {
      if (now[key] !== then[key]) (changed ??= []).push(key)
    }
    if (!changed) return
    // A setting of the setup moved while the preset is on show is moved on the viewer's own setup, which
    // comes back under it: the step goes from the viewer's value, so nothing of theirs is lost. A look round
    // is no such move, and the comparison goes on through it
    const moved = own ? changed.filter(key => !VIEW_KEYS.has(key)) : []
    if (own && moved.length > 0) {
      const back = own
      own = null
      holdForComparison(false)
      const rest: Values = {}
      for (const key of Object.keys(back)) if (!moved.includes(key)) rest[key] = back[key]
      apply(rest, undefined)
      useHistory.setState({ comparing: null })
      const from: Values = { ...then }
      for (const key of moved) from[key] = back[key]
      const stepped = changed.filter(key => !same(from[key], now[key]))
      if (stepped.length > 0) note(stepped, from, now, performance.now())
      sayOverScene('Your settings again', 'with your last change')
      return
    }
    note(changed, then, now, performance.now())
  })
  useWorkspace.subscribe(({ hand: is }, { hand: was }) => {
    if (is === was || applying || !useParticleStore.getState().openingOver || lent()) return
    const now = handOf(is)
    const then = handOf(was)
    const changed = HAND_KEYS.filter(key => now[key] !== then[key])
    if (changed.length > 0) note(changed, then, now, performance.now())
  })
  // While the intro plays too: that is when it is set
  useOpeningChoice.subscribe((is, was) => {
    if (applying || lent()) return
    const now = introOf(is)
    const then = introOf(was)
    const changed = INTRO_KEYS.filter(key => now[key] !== then[key])
    if (changed.length > 0) note(changed, then, now, performance.now())
  })
}

/**
 * Holds the step in hand open until the function it gives back is called: every write of the same kind
 * meanwhile joins it, as it would under a press. For a motion the hand started and a clock finishes; as the
 * last such motion ends the step is closed, so the next gesture is a step of its own
 */
export function holdStep () {
  held++
  let over = false
  return () => {
    if (over) return
    over = true
    held = Math.max(held - 1, 0)
    if (held === 0 && !pressed) sealStep()
  }
}

/** Closes the step in hand, so the next write starts one of its own: a press that begins a new gesture */
export function sealStep () {
  const last = past[past.length - 1]
  if (last) last.sealed = true
  const view = views[views.length - 1]
  if (view) view.sealed = true
}

/**
 * Runs what changes the settings as one named step, whatever it writes and in how many writes: a preset
 * applied, a category put back on its defaults, a value pasted. `moment`: one the scene starts again at with it, and the one it
 * stood at comes back with the step taken back
 */
export function recordAs<Result> (label: string, run: () => Result, moment: SceneStood | null = null): Result {
  if (lent()) return run()
  // A preset applied, a reset, a paste: done to the viewer's own setup, never to the preset on show
  if (!group && !applying) endComparison()
  return recordStep(label, run, moment)
}

/** The same for what lays the Bench alone and writes no setting: a preset on show to compare with stays on show */
export const recordBench = (label: string, run: () => void) => { if (lent()) run(); else recordStep(label, run) }
/** The same for the hand's own settings and the intro's, which are none of the scene's either */
export const recordHand = recordBench

function recordStep<Result> (label: string, run: () => Result, moment: SceneStood | null = null): Result {
  if (group || applying) return run()
  sealStep()
  const presetBefore = usePresetStore.getState().activeId
  const benchesBefore = useWorkspace.getState().benches
  const deckBefore = deckShown(useWorkspace.getState())
  const step: Step = { before: {}, after: {}, label, kind: 'named', at: performance.now(), sealed: true }
  if (moment) step.stood = { before: sceneHooks.moment?.() ?? null, after: moment }
  group = step
  try {
    const result = run()
    if (moment) sceneHooks.layMoment?.(moment)
    return result
  } finally {
    group = null
    const presetAfter = usePresetStore.getState().activeId
    if (presetAfter !== presetBefore) {
      step.presetBefore = presetBefore
      step.presetAfter = presetAfter
    }
    const [before, after] = [benchesBefore[presetAfter], useWorkspace.getState().benches[presetAfter]]
    if (step.wrote?.id !== presetAfter && !same(before, after)) step.bench = { id: presetAfter, before, after }
    const deckAfter = deckShown(useWorkspace.getState())
    if (deckAfter !== deckBefore) step.deck = { before: deckBefore, after: deckAfter }
    if (!unmoved(step)) {
      push(step)
      tell()
    }
  }
}

const kept = (id: string): Kept => {
  const preset = keptPreset(usePresetStore.getState(), id)
  return preset && { ...preset, bench: useWorkspace.getState().benches[id] }
}

/**
 * Runs what writes one saved preset (`write` gives its id, null where it wrote none) as one named step, which
 * Ctrl+Z takes back whole: the preset's settings, its still, its Bench and the preset in use. The presets are the
 * viewer's while a film has the settings too: a write then is a step as ever, which holds no setting of the scene and is
 * taken back once Films is closed
 */
export function recordPreset (label: string, write: () => string | null): string | null {
  if (!lent()) endComparison()
  return recordStep(label, () => {
    // The lists are never written in place, so what stood is what these hold
    const stood = usePresetStore.getState()
    const { benches } = useWorkspace.getState()
    const id = write()
    if (id !== null && group) {
      const preset = keptPreset(stood, id)
      const after = kept(id)
      group.wrote = { id, before: preset && { ...preset, bench: benches[id] }, after, benched: benches[id] !== useWorkspace.getState().benches[id] }
    }
    return id
  })
}

function apply (values: Values, preset: string | undefined, wrote?: { id: string, to: Kept, benched: boolean }) {
  applying = true
  try {
    const hands = Object.keys(values).filter(key => key.startsWith(HAND_MARK))
    if (hands.length > 0) useWorkspace.getState().setHand(Object.fromEntries(hands.map(key => [key.slice(HAND_MARK.length), values[key]])) as Partial<Hand>)
    const intros = Object.keys(values).filter(key => key.startsWith(INTRO_MARK))
    if (intros.length > 0) chooseOpening(Object.fromEntries(intros.map(key => [key.slice(INTRO_MARK.length), values[key]])) as Partial<OpeningChoice>)
    if (hands.length + intros.length < Object.keys(values).length) {
      useParticleStore.setState(Object.fromEntries(Object.entries(values).filter(([key]) => !isBrowsers(key))) as Partial<ParticleState>)
    }
    if (wrote) {
      usePresetStore.getState().putPreset(wrote.id, wrote.to, preset)
      if (wrote.benched) putBench(wrote.id, wrote.to?.bench)
    } else if (preset !== undefined) usePresetStore.setState({ activeId: preset })
  } finally {
    applying = false
  }
}

// Goes a step back or on. What a preset it wrote has gained since (its still, which comes a moment after the
// save, a row put on its Bench) is kept with the side that is left, for the way back to it; so is the Bench it laid
function go (step: Step, back: boolean) {
  const { wrote, bench } = step
  if (wrote) wrote[back ? 'after' : 'before'] = kept(wrote.id)
  if (bench) bench[back ? 'after' : 'before'] = useWorkspace.getState().benches[bench.id]
  apply(back ? step.before : step.after, back ? step.presetBefore : step.presetAfter, wrote && { id: wrote.id, to: back ? wrote.before : wrote.after, benched: wrote.benched })
  if (bench) putBench(bench.id, back ? bench.before : bench.after)
  // One the hand has changed since is the hand's
  if (step.deck) {
    const [from, to] = back ? [step.deck.after, step.deck.before] : [step.deck.before, step.deck.after]
    if (deckShown(useWorkspace.getState()) === from) showDeck(to)
  }
  const stood = step.stood && (back ? step.stood.before : step.stood.after)
  if (stood) sceneHooks.layMoment?.(stood)
}

/** Takes the last step back; the step, or null when there is none */
export function undo (): Step | null {
  if (lent()) return null
  endComparison()
  const step = past.pop()
  if (!step) return null
  step.sealed = true
  go(step, true)
  future.push(step)
  tell()
  return step
}

/** Puts the step last taken back again */
export function redo (): Step | null {
  if (lent()) return null
  endComparison()
  const step = future.pop()
  if (!step) return null
  go(step, false)
  past.push(step)
  tell()
  return step
}

// Lays a view of the hand's: the camera goes there as it goes Home, and what is no place of it (Auto Orbit, the loops) stands at once
function layView (values: Values) {
  const rest = Object.fromEntries(Object.entries(values).filter(([key]) => !isPlace(key)))
  const place = Object.fromEntries(Object.entries(values).filter(([key]) => isPlace(key)))
  if (!sceneHand.easeView) return apply(values, undefined)
  if (Object.keys(rest).length > 0) apply(rest, undefined)
  sceneHand.easeView(place, to => apply(to, undefined), LOOPS_ROW in rest)
}

/** Back to the view before the hand's last look round; false when there is none */
export function viewBack () {
  if (lent()) return false
  const step = views.pop()
  if (!step) {
    sayOverScene('No view before this one')
    return false
  }
  step.sealed = true
  layView(step.before)
  viewsAhead.push(step)
  tell()
  sayOverScene('Previous view', 'Shift+Backspace goes forward')
  markUsed('previous')
  return true
}

/** Forward again to the view last gone back from */
export function viewAgain () {
  if (lent()) return false
  const step = viewsAhead.pop()
  if (!step) {
    sayOverScene('No view after this one')
    return false
  }
  layView(step.after)
  views.push(step)
  tell()
  sayOverScene('Next view')
  markUsed('next')
  return true
}

/** The step undo would take back */
export const lastStep = (): Step | null => past[past.length - 1] ?? null

/** The settings the hand moved last, one by one, the latest first: a preset, a reset or a paste sets many at once and is none */
export function movedLast (most: number): string[] {
  const keys = new Set<string>()
  for (let at = past.length - 1; at >= 0 && keys.size < most; at--) {
    if (past[at].label === undefined) for (const key of Object.keys(past[at].after)) if (!isBrowsers(key)) keys.add(rowOf(key))
  }
  return [...keys].slice(0, most)
}

const specOf = (key: string) => (SIMULATION_SETTING_SPECS as Record<string, SimulationSettingSpec | undefined>)[key]
// The settings that are no slider, by what their specs name them
const OTHER_NAMES: Record<string, { label: string, spokenName?: string } | undefined> = {
  ...SIMULATION_COLOR_SPECS, ...SIMULATION_SHAPE_SPECS, ...SIMULATION_SYSTEM_SPECS, ...SIMULATION_TEXT_SPECS
}

/** A value as its row writes it; empty for what no row writes in a word (the palette) */
export function written (key: string, value: unknown) {
  const spec = specOf(key)
  if (spec && typeof value === 'number') return spec.format(value)
  if (key === 'renderScale') return `${value}\u00d7`
  if (key.startsWith(HAND_MARK) && typeof value === 'number') return formatPace(value)
  if (key.startsWith(INTRO_MARK) && typeof value === 'number') return paceWords(value)
  if (typeof value === 'boolean') return value ? 'on' : 'off'
  if (typeof value !== 'string') return ''
  if (key in SIMULATION_SYSTEM_SPECS) return systemCount(value)
  if (key === LOOPS_ROW) return loopsWords(value)
  // A colour as its row writes it; a shape or words cut to what a list has room for
  return /^#[0-9a-f]{6}$/i.test(value) ? value.toUpperCase() : value.replace(/\s+/g, ' ').slice(0, 18)
}

// What a step that moved a star system's list alone did to it, by its bodies
function systemStepOf (step: Step) {
  const [key, more] = Object.keys(step.before)
  return more === undefined && key in SIMULATION_SYSTEM_SPECS ? systemStep(step.before[key] as string, step.after[key] as string) : null
}

/** What a step is called: its maker's name for it, or the setting it moved, or how many it moved */
export function stepName (step: Step): string {
  if (step.label) return step.label
  if (step.kind === 'view') return 'the view'
  if (step.kind === 'hole') return `the ${placedOf(useParticleStore.getState())}'s place`
  const keys = Object.keys(step.before)
  // The background is three channels of the store and one row of the panel
  if (keys.every(key => key.startsWith('background'))) return PLAIN_SETTING_NAMES.background ?? ''
  if (keys.length !== 1) return `${keys.length} settings`
  const system = systemStepOf(step)
  if (system) return system.name
  const hands = handName(keys[0])
  if (hands) return hands
  const spec = specOf(keys[0]) ?? OTHER_NAMES[keys[0]]
  return spec?.spokenName ?? spec?.label ?? PLAIN_SETTING_NAMES[keys[0]] ?? keys[0]
}

/** The values a step of one setting went between, as its row writes them; empty for any other step */
export function stepValues (step: Step, back: boolean): string {
  const keys = Object.keys(step.before)
  if (step.label || keys.length !== 1) return ''
  const system = systemStepOf(step)
  if (system) return system.values ? (back ? [...system.values].reverse() : system.values).join(' → ') : ''
  const from = written(keys[0], back ? step.after[keys[0]] : step.before[keys[0]])
  const to = written(keys[0], back ? step.before[keys[0]] : step.after[keys[0]])
  return from !== '' && to !== '' ? `${from} → ${to}` : ''
}

/** Takes the last step back and says so over the scene: Ctrl+Z, the bar's button, the main menu */
export function takeBack () {
  const step = undo()
  if (step) {
    sayOverScene(`Undid ${stepName(step)}`, stepValues(step, true))
    markUsed('undo')
  } else sayOverScene('Nothing to undo')
}

/** Puts again the step last taken back: Ctrl+Shift+Z or Ctrl+Y */
export function putAgain () {
  const step = redo()
  if (step) {
    sayOverScene(`Redid ${stepName(step)}`, stepValues(step, false))
    markUsed('redo')
  } else sayOverScene('Nothing to redo')
}

/**
 * A step made elsewhere than by a write the store saw: the settings a link brought, put over the viewer's own
 * before the scene was up, and the preset in use before and after it. Ctrl+Z then brings the viewer's back
 */
export function noteStep (label: string, before: Values, after: Values, presetBefore: string, presetAfter: string) {
  const step: Step = { before, after, label, kind: 'named', at: performance.now(), sealed: true, ...(presetBefore === presetAfter ? {} : { presetBefore, presetAfter }) }
  if (unmoved(step)) return
  push(step)
  tell()
}

// The viewer's setup is the store's again; false where no comparison stood
function endComparison () {
  const back = own
  if (!back) return false
  own = null
  holdForComparison(false)
  apply(back, undefined)
  useHistory.setState({ comparing: null })
  return true
}
// What saves the settings or passes them on asks for the viewer's own (own_settings.ts)
endsComparisonWith(endComparison)

/**
 * Shows the preset in use in place of the viewer's setup, and at the next call the viewer's again: the
 * picture before and after what was moved, at one key (the backslash), from where the camera stands now. It
 * is no step, and nothing is lost by it: a setting moved while the preset shows is moved on the viewer's own
 * setup, which comes back under it, and a step taken back, a preset applied or saved, a reset, a paste, a
 * link and a file are the viewer's own setup's too
 */
export function compare () {
  if (lent()) return
  if (endComparison()) {
    sayOverScene('Your settings')
    markUsed('compare')
    return
  }
  const preset = activePresetOf(usePresetStore.getState())
  const now = pickSimulationSettings(useParticleStore.getState())
  if (sameSettingsBut(now, preset.settings, VIEW_KEYS)) {
    sayOverScene(`Nothing to compare: these are ${preset.name}'s settings`)
    return
  }
  sealStep()
  own = setupOf(now as unknown as Values)
  holdForComparison(true)
  apply(setupOf(pickSimulationSettings(preset.settings) as unknown as Values), undefined)
  useHistory.setState({ comparing: preset.name })
  sayOverScene(`Preset ${preset.name}, as it was saved`, 'Backslash brings yours back')
  markUsed('compare')
}
