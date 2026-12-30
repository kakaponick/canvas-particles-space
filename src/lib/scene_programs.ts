// Which programs a frame is drawn with, told from the settings it is laid from: what a scene hands the driver beside its
// own programs before it is up (createScene of scene.ts), and what a film waits for, over all its frames
// (film_programs.ts). On Direct3D the driver takes seconds to a minute over a variant, so one named late is a part that
// comes late, and one named for nothing is a wait for nothing.
//
// A frame picks its programs from the numbers the scene lays it in (frameParts and compositeVariant of
// particle_renderer.ts); here the same is asked of the settings those numbers are laid from. Where the settings do not
// tell, both answers are named, the comment there says why.
import { isDescending } from './falling_camera'
import { FLOW_KEYS } from './flows'
import { drawsKerrRays } from './lens_trace'
import { compositeVariant, type FilmPrograms, type ProgramPart } from './particle_renderer'
import { marksFieldShown } from './sheet_marks'
import { STEP_NONE, stepGatesOf } from './step_gates'
import { createSupernovaFrame, hazeShown, sampleSupernova, threadsShown } from './supernova'
import { bodyInStead, hasFace, readStarSystem, starSystemText } from './star_system'
import type { SimulationSettings } from './simulation_presets'

export type Settings = Readonly<Record<string, unknown>>

const on = (value: unknown) => Number(value) > 0
const none = (value: unknown) => Number(value) === 0
const wide = (value: unknown) => Math.abs(Number(value)) > LOOKED_ASIDE
const atEdge = (value: unknown) => Math.abs(Number(value) - 0.5) > OFF_MIDDLE
// How far from the frame's middle the hole may rest, in shares of the frame, and stand before a camera that circles to
// its side
const OFF_MIDDLE = 0.4
// Degrees the camera's head may turn from the hole, each way and with the hand's sway, and the hole still stand before it
const LOOKED_ASIDE = 30

// What a star system's list turns on: a body in it; a neutron star, and one in the hole's place; a neighbour star, and one that feeds
// what stands at the centre, whose gas the composite's layers hold (another's lies among the bodies); a planet with a map; a star seen
// near; the real Earth, and more than one
const LIST = 1
const NEUTRON = 2
const NEUTRON_STEAD = 4
const DONOR = 8
const DONOR_CENTRE = 16
const PLANET = 32
const SUN = 64
const EARTH = 128
const EARTHS = 256
const feedsCentre = (written: string) => {
  const bodies = readStarSystem(written)
  return bodies.some(({ face, stead, round }) => face === 'donor' && stead === 'orbit' && (round === '' || bodies.some(body => body.name === round && body.stead !== 'orbit')))
}
const listOpens = (written: string) => written === '' ? 0
  : LIST + (hasFace(written, 'neutron') ? NEUTRON : 0) + (bodyInStead(written, 'main')?.face === 'neutron' ? NEUTRON_STEAD : 0) +
    (hasFace(written, 'donor') ? DONOR : 0) + (feedsCentre(written) ? DONOR_CENTRE : 0) + (hasFace(written, 'planet') ? PLANET : 0) + (hasFace(written, 'sun') ? SUN : 0) +
    (hasFace(written, 'earth') ? EARTH : 0) + (readStarSystem(written).filter(({ face }) => face === 'earth').length > 1 ? EARTHS : 0)
// A list that turns on as much, for the rules shared with the scene
const LISTS = Array.from({ length: LIST + NEUTRON + NEUTRON_STEAD + DONOR + DONOR_CENTRE + PLANET + SUN + EARTH + EARTHS + 1 }, (_, opens) => opens === 0 ? '' : starSystemText([
  { name: 'A', face: opens & NEUTRON_STEAD ? 'neutron' : 'plain', stead: opens & NEUTRON_STEAD ? 'main' : 'orbit' }, { name: 'B', face: opens & NEUTRON ? 'neutron' : 'plain' },
  { name: 'C', face: opens & PLANET ? 'planet' : 'plain' }, { name: 'D', face: opens & SUN ? 'sun' : 'plain' }, { name: 'E', face: opens & EARTH ? 'earth' : 'plain' }
]))

// Expansion's answer where space shrinks: on, as where it grows, and the hole may go out of sight
const SHRINKS = 2

/**
 * Whether each setting a program hangs on is on (false, 0, where it is off), by its key: all that the choice of programs
 * reads of the settings, so two frames, or two values of one setting, that answer alike take the same programs
 */
export const OPENERS: Readonly<Record<string, (value: unknown) => boolean | number>> = {
  ...Object.fromEntries([
    'blackHoleSize', 'blackHoleFormed', 'lensingEnabled', 'lensingFormed', 'cameraFall', 'neutronTwist', 'neutronLoopLight', 'neutronBeam', 'companionSize',
    'blackHoleSpin', 'blast', 'star', 'supernova', 'dustVolume', 'dustDims', 'dustStarlight', 'dustCore', 'galaxy', 'cluster', 'meet', 'nebula',
    'flowTrace', 'gridRide', 'gridFrontPhotons', 'gridPhotonCount', 'gridBeams', 'gridFrontField', 'gridFrontFieldLine', 'lightPath', 'lightPathStraight',
    'spinAxisLine', 'dragRings', 'fieldLines', 'orbitCount', 'shape', 'shapeShare', 'cameraMoveIn', 'fieldEnabled', 'gridHorizon'
  ].map(key => [key, on])),
  starTelescope: value => Number(value) > 0.5,
  expansion: value => Number(value) < 0 ? SHRINKS : Number(value) > 0,
  cameraLookYaw: wide,
  cameraLookPitch: wide,
  cameraFloat: wide,
  blackHoleX: atEdge,
  blackHoleY: atEdge,
  // A star system's list, 0 for none (stepGatesOf), else 1 and a bit more for what its bodies need of their own (LISTS)
  starSystem: value => listOpens(String(value ?? '')),
  orbitalStrength: value => Number(value) !== 0,
  gravityInertia: on,
  ...Object.fromEntries(FLOW_KEYS.flatMap(keys => [
    [keys.brightness, on], [keys.count, (value: unknown) => Number(value) >= 1], [keys.tilt, none], [keys.face, none], [keys.pair, (value: unknown) => Number(value) <= -1]
  ]))
}
export const KEYS = Object.keys(OPENERS)

// An answer is a character, 0 the first: a list's go past what a digit holds
const NONE = 48
export const answerOf = (key: string, value: unknown) => String.fromCharCode(NONE + Number(OPENERS[key](value)))
/** What a frame's settings turn on, a character a key of OPENERS, 0 for off */
export const opensOf = (settings: Settings) => {
  let opens = ''
  for (const key of KEYS) opens += answerOf(key, settings[key])
  return opens
}

// What tells whether a supernova's haze and its old shock's threads are drawn: the age of its shocks, which its clock, its
// star and the gas round it give together, and the light of each
export const BLAST_KEYS = [
  'blast', 'star', 'supernova', 'supernovaPace', 'supernovaRush', 'supernovaMass', 'supernovaEnergy', 'supernovaGas', 'supernovaHaze', 'supernovaSheets'
] as const
const SAMPLED = createSupernovaFrame()
// The two parts the blasts of `rows`, the values of BLAST_KEYS, are drawn with, a digit each: the haze, the threads
export function blastOpens (settings: Settings, rows: readonly (readonly number[])[], over: Settings) {
  const state = { ...settings, ...over } as unknown as SimulationSettings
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

const EITHER = [false, true]

// Adds what frames that turn on `opens`, their blast `blast` (blastOpens), are drawn with
export function addPrograms (opens: string, blast: string, parts: Set<ProgramPart>, variants: Set<number>, steps: Set<number>) {
  const answers = Object.fromEntries(KEYS.map((key, index) => [key, opens.charCodeAt(index) - NONE]))
  const is = (key: string) => answers[key] > 0
  // The settings as this choice sees them, 1 where one is on and a list by a word: what the rules shared with the scene
  // are asked by
  const state = {
    ...Object.fromEntries(KEYS.map(key => [key, is(key) ? 1 : 0])), starSystem: LISTS[answers.starSystem]
  } as unknown as SimulationSettings
  const add = (part: ProgramPart, taken: boolean) => { if (taken) parts.add(part) }

  const gates = stepGatesOf(state)
  if (gates !== STEP_NONE) steps.add(gates)
  add('nebula', is('nebula'))
  add('galaxy', is('galaxy'))
  add('cluster', is('cluster'))
  add('meet', is('meet'))
  add('system', is('starSystem'))
  add('neutron', (answers.starSystem & NEUTRON) > 0)
  add('sun', (answers.starSystem & SUN) > 0)
  add('pulsar', (answers.starSystem & NEUTRON) > 0 && is('neutronBeam'))
  // (a second real Earth wears a planet's map, and so does one behind a hole or in its stead)
  const earth = (answers.starSystem & EARTH) > 0
  add('planet', (answers.starSystem & (PLANET | EARTHS)) > 0 || (earth && is('blackHoleSize')))
  add('photons', is('gridFrontPhotons') && is('gridPhotonCount'))
  add('beams', is('gridBeams'))
  add('fieldRing', is('gridFrontField') && is('gridFrontFieldLine'))
  add('marks', is('lightPath') || is('lightPathStraight') || is('spinAxisLine') || is('dragRings') || marksFieldShown(state))

  // A hole that has not formed is as wide as none
  const hole = is('blackHoleSize') && is('blackHoleFormed')
  const pair = hole && is('companionSize')
  const lens = hole && is('lensingEnabled') && is('lensingFormed')
  const falls = isDescending(state)
  const kerr = drawsKerrRays(state)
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
  // A pair is one hole once the two have merged, which its clock tells; and as they do, what they leave spins
  const two = pair && lens ? EITHER : [false]
  add('pairRays', pair && lens && !falls)
  add('pairRaysSpun', pair && lens && !falls)
  const closes = pair && lens && !falls && is('companionInspiral')
  add('pairRaysClosing', closes)
  add('pairRaysClosingSpun', closes)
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
    add('donor', (answers.starSystem & DONOR) > 0)
    add('earth', earth)
  }
  // The traced disc is drawn while the camera sees the hole, and a blast,
  // laid into the layers, while it sees the centre the hole rests at. The settings alone do not tell where a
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
    const layers = (centreSeen && blown) || (hole && (answers.starSystem & DONOR_CENTRE) > 0) || dust || earth
    // A galaxy or a cluster round a hole is parted by it where it reaches before it, which its place and size tell, not these
    const parts = (is('galaxy') || is('cluster') || is('meet')) && hole
    for (const layered of (dustLit || parts) && !layers ? EITHER : [layers]) {
      // The echo is the light of a blast at the centre
      for (const lit of centreSeen ? echo : [false]) {
        for (const moves of holeSeen && centreSeen ? moving : [false]) {
          for (const paired of two) {
            const variant = compositeVariant(is('starTelescope'), falls, layered, holeSeen && disc, lit, moves, kerr, paired)
            // 0 is every renderer's own
            if (variant > 0) variants.add(variant)
          }
        }
      }
    }
  }
}

/** The programs a frame of a scene of `settings` is drawn with beside every scene's own; `unsettled`: its field is carried through no past */
export function settingsPrograms (settings: SimulationSettings, unsettled = false): FilmPrograms {
  const read = settings as unknown as Settings
  const parts = new Set<ProgramPart>()
  const variants = new Set<number>()
  const steps = new Set<number>()
  addPrograms(opensOf(read), blastOpens(read, [BLAST_KEYS.map(key => settings[key])], {}), parts, variants, steps)
  return { parts: [...parts], variants: [...variants], steps: [...steps], pasts: unsettled ? [] : [...steps] }
}
