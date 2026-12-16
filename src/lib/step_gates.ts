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
// Every gate on: the step's whole text
export const STEP_ALL = STEP_PAIR | STEP_GROW | STEP_SPIN | STEP_SHEET | STEP_SHAPE
// The variants there are, by their sum
export const STEP_VARIANTS = STEP_ALL + 1

// How many gates a sum holds
export function popCount (gates: number) {
  let count = 0
  for (let rest = gates; rest > 0; rest >>= 1) count += rest & 1
  return count
}

// Each gate by the word its lines name it by
const GATE_WORDS: Readonly<Record<string, number>> = { STEP_PAIR, STEP_GROW, STEP_SPIN, STEP_SHEET, STEP_SHAPE }

// The step's numbers each gate keeps at 0 while it is off, written into its text as 0.0 there (gateZeros), so the
// compiler folds what they gate where the text does not take it out: s_<name> of step_numbers.ts
export const GATE_ZEROS: Readonly<Record<number, readonly string[]>> = {
  [STEP_GROW]: [
    'expansion', 'holeLift', 'holeTurn', 'spinGrowth', 'lensGrowth', 'holeFlow', 'holeRoot', 'holeTop', 'holeWay', 'holeScale',
    'holeHalf', 'pairTurn', 'pairMainLift', 'pairSecondLift', 'pairMainPush', 'pairSecondPush', 'pairMainCapture',
    'pairSecondCapture', 'spinReach', 'spinCapture'
  ],
  [STEP_SPIN]: ['spinRight', 'spinUp', 'spinToward', 'companionSpinRight', 'companionSpinUp', 'companionSpinToward']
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
  readonly companionSize: number
  readonly expansion: number
  readonly blackHoleSpin: number
  readonly gridRide: number
  readonly shape: number
  readonly shapeShare: number
}

/**
 * The gates a scene's settings turn on: each law the step may run with them. The step's numbers keep every law
 * whose gate is off at 0 (scripts/laws/gates.mjs holds it for the defaults and every preset).
 */
export function stepGatesWanted (settings: GatedSettings): number {
  return (settings.companionSize > 0 ? STEP_PAIR : 0) | (settings.expansion !== 0 ? STEP_GROW : 0) |
    (settings.blackHoleSpin > 0 || settings.companionSize > 0 ? STEP_SPIN : 0) | (settings.gridRide > 0 ? STEP_SHEET : 0) |
    (settings.shape > 0 && settings.shapeShare > 0 ? STEP_SHAPE : 0)
}

// The gates whose variant writes on the card the bytes the whole text writes where they are off: a second hole's and
// a shape's, in a scene that runs neither a spin nor a growing space (step_pair.mjs same on the RTX 3070: the
// defaults, the sheet, Orbital Force with no flight and a shape draw the whole text's bytes). Without the sheet's, a
// spin's or a growing space's text, and without a second hole's where a spin or a growing space runs, Direct3D's
// compiler writes the live code otherwise, a product and a sum made one mad or not (a step's floats 1 to 5 units of
// their last digit apart, the field's own motion carrying that on), so such a scene takes the whole text
export const STEP_BITWISE = STEP_PAIR | STEP_SHAPE

/**
 * The variant of the step a scene takes: the whole text where a spin or a growing space runs, else the gates its
 * settings turn on (stepGatesWanted) and every gate whose variant does not write the whole text's bytes
 * (STEP_BITWISE).
 */
export function stepGatesOf (settings: GatedSettings): number {
  const wanted = stepGatesWanted(settings)
  return wanted & (STEP_SPIN | STEP_GROW) ? STEP_ALL : wanted | (STEP_ALL & ~STEP_BITWISE)
}
