// The laws a scene's step leaves out of its text (docs/step_cost.md, "The step's cold compile"): Direct3D's compiler
// takes seconds as the cube of a text's slots and works through a branch whose condition is 0 as through any, so a
// law the scene does not run is taken out of the text before ANGLE reads it. The step's parts mark the text of such
// a law with lines of their own, `#if STEP_<GATE>`, `#else` and `#endif`, which gatedText resolves here; ANGLE never
// sees them. With every gate on the text is the one the parts write, line for line.
//
// A gate is a set of the scene's settings: off, every number the law's text reads to run is 0 in the step, so the law
// takes no branch of its own and the text without it runs what the whole text runs (scripts/laws/gates.mjs).
// The variant of the step a scene takes is its gates' sum, never the numbers' values: a slider
// moved within a law's range builds nothing.

import { flownEarth } from './star_system'

// A second hole: its size, 0 for none (b_size(1); hasSecond, ownHole, paired, whirled and lit of stepSpace follow it)
export const STEP_PAIR = 1
// A growing or shrinking space: Expansion, 0 for none (the lift, McVittie's frame and clock, the comoving camera's
// lens, Kerr and de Sitter's well and a pair's static frame all follow it)
export const STEP_GROW = 2
// A spinning hole: Spin of the main hole, and any second hole, whose own spin and the remnant a merger leaves spin
// (Kerr's law of the field, of its images' light time and the way their light leaves, and the stepped past's)
export const STEP_SPIN = 4
// Particles on Sheet: the share of the field that lives on the sheet, 0 for none (u_ride_share; stepSheet and the
// stroke laid on the surface follow it)
export const STEP_SHEET = 8
// A shape that holds matter: Shape times Shape Share, 0 for none (shape_held; stepShape follows it)
export const STEP_SHAPE = 16
// The bodies of a star system: its list, empty for none (system_count; step_system.ts)
export const STEP_SYSTEM = 32
// The stream that turns round the hole: Orbital Force, 0 for none (its draw and the turn of a piece in it, step_stream.ts;
// the passes of a past that leave its own state, which run under it alone, step_birth.ts)
export const STEP_STREAM = 64
// The real Earth, which shades matter: a row of the list, none with none (flownEarth; ball_night of step_ball.ts). It is a ball too
export const STEP_EARTH = 128
// An opaque ball at the centre, which hides matter: the Earth or an exploding star, none with no light of any
// (ball_radius; step_ball.ts)
export const STEP_BALL = 256
// The flight's matter keeps no speed: Inertia at 0 (its pieces closed at the mean of its place's speeds, step_space.ts, and
// its past its place's flow run backward, pastDrifts of step_past.ts). Unlike the rest it is a setting's 0 that turns it on
export const STEP_DRIFT = 512
// Every gate on: the whole text of the step's programs
export const STEP_ALL = STEP_PAIR | STEP_GROW | STEP_SPIN | STEP_SHEET | STEP_SHAPE | STEP_SYSTEM | STEP_STREAM | STEP_EARTH | STEP_BALL | STEP_DRIFT
// The variants there are, by their sum; one is two programs of the same gates, the matter's and the picture's (field_step.ts)
export const STEP_VARIANTS = STEP_ALL + 1

// What stands for the variant of a scene with no field: it steps no particle, so no step is built for it
export const STEP_NONE = -1

// How many gates a sum holds
export function popCount (gates: number) {
  let count = 0
  for (let rest = gates; rest > 0; rest >>= 1) count += rest & 1
  return count
}

// Each gate by the word its lines name it by
const GATE_WORDS: Readonly<Record<string, number>> = { STEP_PAIR, STEP_GROW, STEP_SPIN, STEP_SHEET, STEP_SHAPE, STEP_SYSTEM, STEP_STREAM, STEP_EARTH, STEP_BALL, STEP_DRIFT }

// The step's numbers each gate keeps at 0 while it is off, written into its text as 0.0 there (gateZeros), so the
// compiler folds what they gate where the text does not take it out: s_<name> of step_numbers.ts
export const GATE_ZEROS: Readonly<Record<number, readonly string[]>> = {
  [STEP_GROW]: [
    'expansion', 'holeLift', 'holeTurn', 'spinGrowth', 'lensGrowth', 'holeFlow', 'holeRoot', 'holeTop', 'holeWay', 'holeScale',
    'holeHalf', 'pairTurn', 'pairMainLift', 'pairSecondLift', 'pairMainPush', 'pairSecondPush', 'pairMainCapture',
    'pairSecondCapture', 'spinReach', 'spinCapture'
  ],
  [STEP_SPIN]: ['spinRight', 'spinUp', 'spinToward', 'companionSpinRight', 'companionSpinUp', 'companionSpinToward'],
  [STEP_STREAM]: ['orbitalStrength']
}

// The lines that write those numbers as 0.0 while their gate is off, after the step's numbers are named
export const GATE_ZEROS_GLSL = Object.entries(GATE_ZEROS).map(([gate, names]) => {
  const word = Object.keys(GATE_WORDS).find(each => GATE_WORDS[each] === Number(gate))
  // (a body's spin is read by bodySpin too, the main one's by s_<name> and the second's by its row alone)
  const spins = Number(gate) === STEP_SPIN ? '#undef bodySpin\n#define bodySpin(k) vec3(0.0)\n' : ''
  const named = names.filter(name => !name.startsWith('companion'))
  return `#if !${word}\n${spins}${named.map(name => `#undef s_${name}\n#define s_${name} 0.0`).join('\n')}\n#endif\n`
}).join('')

/**
 * The step's text with each block of a gate that is off taken out and the lines that mark the blocks gone: `#if
 * STEP_<GATE>` (or `#if !STEP_<GATE>`), an optional `#else` and `#endif`, each on a line of its own, nested as the
 * text nests them. Any other line is kept as it stands.
 */
export function gatedText (text: string, gates: number): string {
  const lines = text.split('\n')
  const kept: string[] = []
  // For each open block: whether its lines are kept, and whether the block it stands in keeps its lines
  const open: { on: boolean, outer: boolean }[] = []
  let keeping = true
  for (const line of lines) {
    const opened = /^\s*#if\s+(!?)(STEP_[A-Z]+)\s*$/.exec(line)
    if (opened) {
      const gate = GATE_WORDS[opened[2]]
      if (gate === undefined) throw new Error(`gatedText: no gate ${opened[2]}`)
      const on = ((gates & gate) !== 0) !== (opened[1] === '!')
      open.push({ on, outer: keeping })
      keeping = keeping && on
      continue
    }
    if (open.length > 0 && /^\s*#else\s*$/.test(line)) {
      const block = open[open.length - 1]
      block.on = !block.on
      keeping = block.outer && block.on
      continue
    }
    if (open.length > 0 && /^\s*#endif\s*$/.test(line)) {
      keeping = open.pop()!.outer
      continue
    }
    if (keeping) kept.push(line)
  }
  if (open.length > 0) throw new Error('gatedText: a block of a gate is not closed')
  return kept.join('\n')
}

// What of the scene's settings the gates read
export interface GatedSettings {
  readonly fieldEnabled: boolean
  readonly companionSize: number
  readonly expansion: number
  readonly blackHoleSpin: number
  readonly gridRide: number
  readonly shape: number
  readonly shapeShare: number
  readonly starSystem: string
  readonly orbitalStrength: number
  readonly gravityInertia: number
  readonly blackHoleSize: number
  readonly supernova: number
  readonly blast: number
  readonly star: number
}

// A build made with VITE_STEP_WHOLE=1 steps every scene on the whole text, which step_pair.mjs same --nudge reads a
// variant beside (docs/step_cost.md); a build without it takes each scene's own variant
const WHOLE = import.meta.env?.VITE_STEP_WHOLE === '1'

/**
 * The variant of the step a scene takes: the gates its settings turn on, from the settings alone, so a scene, a seed
 * or a film takes the same variant at every run. The step's numbers keep every law whose gate is off at 0
 * (scripts/laws/gates.mjs holds it for the defaults and every preset). A variant draws what the whole text draws to
 * the card compiler's rounding. A scene with no field steps no particle and takes none (STEP_NONE). Without a law's text Direct3D's compiler writes the live code otherwise, a product
 * and a sum made one mad or not (step_pair.mjs same --nudge, docs/step_cost.md).
 */
export function stepGatesOf (settings: GatedSettings): number {
  if (!settings.fieldEnabled) return STEP_NONE
  if (WHOLE) return STEP_ALL
  return (settings.companionSize > 0 ? STEP_PAIR : 0) | (settings.expansion !== 0 ? STEP_GROW : 0) |
    (settings.blackHoleSpin > 0 || settings.companionSize > 0 ? STEP_SPIN : 0) | (settings.gridRide > 0 ? STEP_SHEET : 0) |
    (settings.shape > 0 && settings.shapeShare > 0 ? STEP_SHAPE : 0) | (settings.starSystem !== '' ? STEP_SYSTEM : 0) |
    (settings.orbitalStrength !== 0 ? STEP_STREAM : 0) | (flownEarth(settings) >= 0 ? STEP_EARTH : 0) |
    (flownEarth(settings) >= 0 || (settings.supernova > 0 && (settings.blast > 0 || settings.star > 0)) ? STEP_BALL : 0) |
    (settings.gravityInertia > 0 ? 0 : STEP_DRIFT)
}
