// Which programs a film's frames are drawn with, told before its first frame from its settings, every key its tracks open
// and what the viewer has taken over: the film waits for these and starts no other (scene.expect). On Direct3D the
// driver makes the composite's variants one after another, some twenty seconds each, so a film that waited for every
// program a frame could take came five minutes after it was asked for.
//
// A frame picks its programs from the numbers the scene lays it in (frameParts and compositeVariant of
// particle_renderer.ts); here the same is asked of the settings those numbers are laid from. Where the settings do not
// tell, both answers are named, the comment there says why. scripts/laws/film_programs.mjs plays films on the scene
// itself and holds that no frame takes a program that is not named; one that did would build it there and then (drawWhole),
// late and never less than whole.
import { applyTracks, type FilmPlan } from './film'
import { isDescending } from './descent_camera'
import { FLOW_KEYS } from './flows'
import { PROGRAM_PARTS, compositeVariant, type FilmPrograms, type ProgramPart } from './particle_renderer'
import { marksFieldShown } from './sheet_marks'
import { STEP_NONE, stepGatesOf } from './step_gates'
import { createSupernovaFrame, hazeShown, sampleSupernova, threadsShown } from './supernova'
import type { SimulationSettings } from './simulation_presets'

type Settings = Readonly<Record<string, unknown>>

const on = (value: unknown) => Number(value) > 0
const none = (value: unknown) => Number(value) === 0
const wide = (value: unknown) => Math.abs(Number(value)) > LOOKED_ASIDE
const atEdge = (value: unknown) => Math.abs(Number(value) - 0.5) > OFF_MIDDLE
// How far from the frame's middle the hole may rest, in shares of the frame, and stand before a camera that circles to
// its side
const OFF_MIDDLE = 0.4
// Degrees the camera's head may turn from the hole, each way and with the hand's sway, and the hole still stand before it
const LOOKED_ASIDE = 30

// Expansion's answer where space shrinks: on, as where it grows, and the hole may go out of sight
const SHRINKS = 2

/**
 * Whether each setting a program hangs on is on (false, 0, where it is off), by its key: all that the choice of programs
 * reads of the settings, so two frames, or two values of one setting, that answer alike take the same programs
 */
const OPENERS: Readonly<Record<string, (value: unknown) => boolean | number>> = {
  ...Object.fromEntries([
    'blackHoleSize', 'blackHoleFormed', 'lensingEnabled', 'lensingFormed', 'cameraFall', 'planet', 'neutronStar', 'neutronTwist', 'neutronLoopLight', 'companionSize',
    'blackHoleSpin', 'blast', 'star', 'supernova', 'dustVolume', 'dustDims', 'dustStarlight', 'dustCore', 'donor', 'sun', 'galaxy', 'cluster', 'nebula',
    'flowTrace', 'gridRide', 'gridFrontPhotons', 'gridPhotonCount', 'gridBeams', 'gridFrontField', 'gridFrontFieldLine', 'lightPath', 'lightPathStraight',
    'spinAxisLine', 'dragRings', 'fieldLines', 'orbitCount', 'shape', 'shapeShare', 'cameraMoveIn', 'fieldEnabled'
  ].map(key => [key, on])),
  starTelescope: value => Number(value) > 0.5,
  expansion: value => Number(value) < 0 ? SHRINKS : Number(value) > 0,
  cameraLookYaw: wide,
  cameraLookPitch: wide,
  cameraFloat: wide,
  blackHoleX: atEdge,
  blackHoleY: atEdge,
  // A star system's list, empty for none (stepGatesOf)
  starSystem: value => value !== '',
  ...Object.fromEntries(FLOW_KEYS.flatMap(keys => [
    [keys.brightness, on], [keys.count, (value: unknown) => Number(value) >= 1], [keys.tilt, none], [keys.face, none], [keys.pair, (value: unknown) => Number(value) <= -1]
  ]))
}
const KEYS = Object.keys(OPENERS)

const answerOf = (key: string, value: unknown) => String(Number(OPENERS[key](value)))
/** What a frame's settings turn on, a digit a key of OPENERS, 0 for off */
const opensOf = (settings: Settings) => {
  let opens = ''
  for (const key of KEYS) opens += answerOf(key, settings[key])
  return opens
}

// What tells whether a supernova's haze and its old shock's threads are drawn: the age of its shocks, which its clock, its
// star and the gas round it give together, and the light of each
const BLAST_KEYS = [
  'blast', 'star', 'supernova', 'supernovaPace', 'supernovaRush', 'supernovaMass', 'supernovaEnergy', 'supernovaGas', 'supernovaHaze', 'supernovaSheets'
] as const
const SAMPLED = createSupernovaFrame()
// The two parts the blasts of `rows`, the values of BLAST_KEYS, are drawn with, a digit each: the haze, the threads
function blastOpens (plan: FilmPlan, rows: readonly number[][], over: Settings) {
  const state = { ...plan.settings, ...over } as SimulationSettings
  let haze = false
  let threads = false
  for (const row of rows) {
    for (let index = 0; index < BLAST_KEYS.length; index++) if (!(BLAST_KEYS[index] in over)) state[BLAST_KEYS[index]] = row[index]
    sampleSupernova(state, SAMPLED)
    haze ||= hazeShown(state, SAMPLED)
    threads ||= threadsShown(state, SAMPLED)
    if (haze && threads) break
  }
  return `${Number(haze)}${Number(threads)}`
}

// Frames of a film that turn on the same: their digits of OPENERS, the different blasts they lay and the parts those open
interface FilmOpens { opens: string, rows: number[][], blast: string }

// The different answers a film's frames give, each once: one where no track moves a key they hang on. A plan's settings are
// its film's own, which its tracks write as it plays, so they are laid into a copy
function filmOpens (plan: FilmPlan): FilmOpens[] {
  const scan = { ...plan, settings: { ...plan.settings } }
  const found = new Map<string, Map<string, number[]>>()
  const read = () => {
    const opens = opensOf(scan.settings)
    const rows = found.get(opens) ?? new Map<string, number[]>()
    found.set(opens, rows)
    const row = BLAST_KEYS.map(key => scan.settings[key])
    rows.set(row.join(), row)
  }
  applyTracks(scan, 0)
  read()
  if (plan.powers || plan.tracks.some(track => track.key in OPENERS || (BLAST_KEYS as readonly string[]).includes(track.key))) {
    for (let index = 1; index < plan.frames; index++) {
      applyTracks(scan, index / plan.fps)
      read()
    }
  }
  return [...found].map(([opens, blasts]) => {
    const rows = [...blasts.values()]
    return { opens, rows, blast: blastOpens(plan, rows, {}) }
  })
}
// A film's answers hold while its tracks do; the player asks for them at each setting the viewer moves (layableNow)
const opensKept = new WeakMap<FilmPlan['tracks'], FilmOpens[]>()
const opensOfFilm = (plan: FilmPlan) => {
  const kept = opensKept.get(plan.tracks) ?? filmOpens(plan)
  opensKept.set(plan.tracks, kept)
  return kept
}

const EITHER = [false, true]

// Adds what frames that turn on `opens`, their blast `blast` (blastOpens), are drawn with
function addPrograms (opens: string, blast: string, parts: Set<ProgramPart>, variants: Set<number>, steps: Set<number>) {
  const answers = Object.fromEntries(KEYS.map((key, index) => [key, Number(opens[index])]))
  const is = (key: string) => answers[key] > 0
  // The settings as this choice sees them, 1 where one is on and a list by a word: what the rules shared with the scene
  // are asked by
  const state = {
    ...Object.fromEntries(KEYS.map(key => [key, is(key) ? 1 : 0])), starSystem: is('starSystem') ? 'bodies' : ''
  } as unknown as SimulationSettings
  const add = (part: ProgramPart, taken: boolean) => { if (taken) parts.add(part) }

  const gates = stepGatesOf(state)
  if (gates !== STEP_NONE) steps.add(gates)
  add('nebula', is('nebula'))
  add('galaxy', is('galaxy'))
  add('cluster', is('cluster'))
  add('system', is('starSystem'))
  add('photons', is('gridFrontPhotons') && is('gridPhotonCount'))
  add('beams', is('gridBeams'))
  add('fieldRing', is('gridFrontField') && is('gridFrontFieldLine'))
  add('marks', is('lightPath') || is('lightPathStraight') || is('spinAxisLine') || is('dragRings') || marksFieldShown(state))

  // A hole that has not formed is as wide as none
  const hole = is('blackHoleSize') && is('blackHoleFormed')
  const pair = hole && is('companionSize')
  const lens = hole && is('lensingEnabled') && is('lensingFormed')
  const falls = isDescending(state)
  const flows = FLOW_KEYS.filter(keys => is(keys.brightness) && is(keys.count))
  add('flows', flows.length > 0)
  // The flows the traced disc takes (layTracedDisc of disc_trace.ts). One round the second hole stays its own once the
  // two are one, and a lone hole takes every one whatever its Around
  const disc = lens && is('flowTrace') && !is('gridRide') && flows.some(keys => is(keys.tilt) && is(keys.face) && (!pair || is(keys.pair)))
  add('disc', disc)

  // The blast's light on the dust goes out by its own clock, the frame's width and where the grains stand
  // (layDustEcho of blast_echo.ts), so a frame with the blast's clock running may show it or not
  const echo = is('blast') ? EITHER : [false]
  // Whether a pair's echo is a still pair's or a moving one's hangs on its speed, its spins and the clock of its
  // merger, and a moving pair's table has no light where none of the blast's reaches the camera
  const moving = pair && lens ? EITHER : [false]
  add('echoTable', is('blast') && pair && lens)
  add('echoSheet', is('blast') && pair && lens)

  const dust = is('dustVolume') && (is('dustDims') || is('dustStarlight') || is('dustCore'))
  // Dust that shows by the echo's light alone goes out with it
  const dustLit = is('dustVolume') && is('blast') && !dust
  const blown = is('supernova') && (is('blast') || is('star'))
  if (!falls) {
    // The dust takes the blast's first part too (frameParts of particle_renderer.ts)
    add('supernova', blown || dust || dustLit)
    add('supernovaHaze', blast[0] === '1')
    add('supernovaThreads', blast[1] === '1')
    add('supernovaDust', dust || dustLit)
    add('donor', is('donor') && hole)
    add('sun', is('sun'))
  }
  // The neutron star and the traced disc are drawn while the camera sees the hole, and a blast, a neighbour's gas and a
  // near star, laid into the layers, while it sees the centre the hole rests at. The settings alone do not tell where a
  // second hole's orbit, or the pull of a star system's bodies, has carried the hole from the centre by a frame: either
  // may then stand behind the camera without the other. A camera that looks or moves past them has both behind it, and
  // in a space that shrinks past its horizon it sees no hole, the centre all the same (skyOnly of particle_simulation.ts)
  const apart = is('companionSize') || is('starSystem')
  const passes = apart || is('cameraLookYaw') || is('cameraLookPitch') || is('cameraFloat') || is('cameraMoveIn') || is('blackHoleX') || is('blackHoleY')
  const seen = [{ holeSeen: true, centreSeen: true }]
  if (passes) seen.push({ holeSeen: false, centreSeen: false })
  if (apart || answers.expansion === SHRINKS) seen.push({ holeSeen: false, centreSeen: true })
  if (apart) seen.push({ holeSeen: true, centreSeen: false })
  for (const { holeSeen, centreSeen } of seen) {
    const layers = (centreSeen && (blown || (is('donor') && hole) || is('sun'))) || dust
    for (const layered of dustLit && !layers ? EITHER : [layers]) {
      // The echo is the light of a blast at the centre
      for (const lit of centreSeen ? echo : [false]) {
        for (const moves of holeSeen && centreSeen ? moving : [false]) {
          // A planet lighter than the hole takes the lens's mass, and the disc's flows stay strokes then
          for (const traced of holeSeen && disc ? is('planet') ? EITHER : [true] : [false]) {
            const variant = compositeVariant(is('starTelescope'), falls, layered, traced, holeSeen && hole && is('neutronStar'), lit, moves)
            // 0 is every renderer's own
            if (variant > 0) variants.add(variant)
          }
        }
      }
    }
  }
}

/** The programs the film of `plan` is drawn with, `over` the settings the viewer has taken over from it */
export function filmPrograms (plan: FilmPlan, over: Settings = {}): FilmPrograms {
  const parts = new Set<ProgramPart>()
  const variants = new Set<number>()
  const steps = new Set<number>()
  const seen = new Set<string>()
  const taken = KEYS.map(key => key in over ? answerOf(key, over[key]) : null)
  const blastTaken = BLAST_KEYS.some(key => key in over)
  let orbits = false
  let spins = false
  for (const own of opensOfFilm(plan)) {
    let opens = ''
    for (let index = 0; index < KEYS.length; index++) opens += taken[index] ?? own.opens[index]
    const blast = blastTaken ? blastOpens(plan, own.rows, over) : own.blast
    if (seen.has(opens + blast)) continue
    seen.add(opens + blast)
    addPrograms(opens, blast, parts, variants, steps)
    const is = (key: string) => opens[KEYS.indexOf(key)] === '1'
    orbits ||= is('orbitCount')
    spins ||= is('blackHoleSpin') || is('companionSize')
  }
  // A stretch flown round a spin is drawn by its own frame until its light is out, after the spin is gone too, and what
  // two holes leave spins
  if (orbits && spins) parts.add('orbitFramed')
  const order = Object.keys(PROGRAM_PARTS)
  return { parts: [...parts].sort((a, b) => order.indexOf(a) - order.indexOf(b)), variants: [...variants], steps: [...steps] }
}

/** Whether `wanted` takes a program that `built` has not */
export const programsLacking = (wanted: FilmPrograms, built: FilmPrograms) =>
  wanted.parts.some(part => !built.parts.includes(part)) || wanted.variants.some(variant => !built.variants.includes(variant)) ||
  wanted.steps.some(gates => !built.steps.includes(gates))

/** The programs of both */
export const programsWith = (some: FilmPrograms, more: FilmPrograms): FilmPrograms => ({
  parts: [...new Set([...some.parts, ...more.parts])],
  variants: [...new Set([...some.variants, ...more.variants])],
  steps: [...new Set([...some.steps, ...more.steps])]
})

/**
 * What of the settings the viewer takes over, `values`, can be laid on the film now, over the `laid` that are: every
 * one that opens no program, and the rest as they stand. All of them where `built` has the programs they take together
 */
export function layableNow (plan: FilmPlan, values: Settings, laid: Settings, built: FilmPrograms): Record<string, unknown> {
  if (!programsLacking(filmPrograms(plan, values), built)) return { ...values }
  const now: Record<string, unknown> = { ...values }
  const hold = (key: string) => {
    if (key in laid) now[key] = laid[key]
    else delete now[key]
  }
  for (const key of KEYS) {
    if (key in values && key in laid && OPENERS[key](values[key]) === OPENERS[key](laid[key])) continue
    hold(key)
  }
  // A blast's numbers open its parts together, none of them by itself
  if (programsLacking(filmPrograms(plan, now), built)) BLAST_KEYS.forEach(hold)
  return now
}
