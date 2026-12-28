// The gas a neighbour star loses, solved: what the numbers of a frame make of the equations donor_gas_glsl.ts steps on the
// card and donor_gas_pass.ts keeps there. Nothing of the stream or the disc is laid by hand: gas rests in the neighbour's air, and
// the pulls, the turning, its own pressure, friction and light do the rest. It misses the body and comes round into itself, winds
// into a ring and spreads into a disc, or falls straight onto a body too wide to miss.
//
// - Lengths are in the distance between the two, masses in both of theirs, times in the pair's turn over 2 pi: Newton's constant is 1.
// - The gas is told by its height's sum: how much stands over each place of the orbit's plane, its speed there and its heat, in rings
//   round the body fed, each cell as long as it is wide (Euler's equations with friction, conserving mass, turning and energy).
// - Friction is Shakura and Sunyaev's: alpha times the pressure, on the shear of ring against ring.
// - Magnetism stirs it: eddies as wide as the gas is high, each living about as long as it takes to turn, push it to and fro by some root
//   alpha of its sound's speed where it goes round, and the star's own boiling lets go now more, now less. What becomes of the pushes, the threads, the
//   waves and the shocks, is the equations' own.
// - It cools by the light that finds its way out of its depth, 16/3 sigma T^4 over it, so its heat, its height and the light of each
//   place come of what friction and shocks give there: the spot where the stream lands burns by itself.
//
// Simplifications, on the operator's standing word (09.12.2026), taken 28.12.2026:
// - One sheet of gas, its height the balance of pressure and the pulls at each place. It leaves out what goes over the disc's edge
//   and under it as the stream lands, and a wind. It stops holding where Thickness nears 0.3. Nature's: the same equations in three
//   dimensions, some 60 layers for one, 4 ms a step of an RTX 3070 for 0.06.
// - Its friction and what stirs it are laws for the turbulence of magnetic fields, not that turbulence: the pushes are drawn by chance, by
//   the scene's own numbers. It leaves out how the field grows and what it throws off as a wind. Nature's: magnetohydrodynamics some
//   hundred cells to the disc's height.
// - The body's pull is Paczynski and Wiita's, GM / (r - r_s)^2: it puts the last stable orbit where Schwarzschild's is and is some
//   tenths off within two r_s. A spin's drag is left out. Nature's: the equations on Kerr's metric.
// - The gas leaves the star at SOUND of the pair's own speed, a stream as narrow as the cells hold. Nature's is a hundredth of that
//   or less for a pair this close, a thread. Nature's: cells a tenth as wide along the stream, a grid of its own.
// - Its height is drawn as a mean over the last radian of its swing, not stepped: it leaves out the swing past the balance and what that swing does
//   to the pressure. It stops holding where a shock is sharper than a radian's way, by the hot spot. Nature's: two more numbers to a cell, a second texture.
// - The warmth its threads carry from the star is drawn by chance and carried whole: it leaves out what they lose to one another by light. It stops holding
//   past the hot spot, where they are drawn no more. Nature's: one more number to a cell, on cells a tenth as wide.
// - Between the star's face and the first point the gas is Lubow and Shu's nozzle, a closed solution of the same equations for gas as warm as the
//   star. It leaves out how the outflow bends aside there, under a cell of the grid, and stops holding where the neighbour's lobe is cut
//   short by a passage. Nature's: the equations on cells a tenth as wide, a grid of its own, some 100 times the steps.
// - On an ellipse lengths go with the distance as it stands: the squeeze as the two near each other is left out past an
//   eccentricity of some 0.1. Nature's: the equations in a frame that breathes, two terms more.

/** The cells round a ring, and the most rings, of the finest grid */
export const GAS_ROUND = 512
export const GAS_RINGS = 256
/** An angle between two cells of it; a ring is as wide as its cells are long, so each ring is e^-GAS_CELL of the last */
export const GAS_CELL = 2 * Math.PI / GAS_ROUND
/** The finest grid's rings past the first point, in the neighbour's own air */
export const NECK_RINGS = 8
/** How far that grid reaches, over the first point's distance */
export const NECK = Math.exp(NECK_RINGS * GAS_CELL)
/** A step, in cells round and radians of the pair's turn over 2 pi: the fastest gas a step holds goes FASTEST of a cell in it */
export const GAS_STEP = 0.0122 * GAS_CELL
export const FASTEST = 0.4
/** The sound's speed where the gas leaves the star, in the pair's own speed */
export const SOUND = 0.024
// The gas's depth where the disc's own numbers are told, and that place, in the first point's distance
const DEEP = 1000
const RIM = 0.45
/** The exponent of a gas of single atoms */
export const GAMMA = 5 / 3
/** What stands for no gas, of what the star lets go */
export const NOTHING = 1e-6

/** The turns a grid of a coarser cell is run before the finest: a grid's cells round, and its turns; the first takes what is left */
export const SETTLES = [{ round: GAS_ROUND / 4, turns: 0, sound: 2 * SOUND }, { round: GAS_ROUND / 2, turns: 0.4, sound: 1.5 * SOUND }, { round: GAS_ROUND, turns: 0.15, sound: SOUND }] as const

/** The most steps a second of the scene takes. A pair that turns faster than one in some 17 seconds has its gas lag behind its turn */
const STEPS_A_SECOND = 2400

/** The equations' numbers for one pair */
export interface GasLaid {
  // Of the finest grid, how many rings reach from its edge in to the body or as far as GAS_RINGS go, by fours, as the coarser ones have them
  rings: number
  // The gas's share of friction, how hard its light finds its way out, its depth for what stands over a place
  drag: number
  cool: number
  deep: number
  // What the star lets go, against 1, and how far past its lobe's potential its air can be seen through
  feed: number
  skin: number
  // The steps of the finest grid since the pair was laid, and the turns it had fed before that
  run: number
  fed: number
  // The light of a place, over which its heat is told in the rim's: what friction gives there in a disc at rest
  rim: number
  // How steeply the two pulls close round the first point, across the plane: what goes through is a sound's speed over the root of it
  // high, and over the root of one less wide, by Euler's law of gas at rest
  neck: number
  // The least heat, what the neighbour's light keeps the gas at
  coldest: number
  // How hard it is stirred, against root alpha
  stirred: number
}
export const createGasLaid = (): GasLaid => ({ rings: 0, drag: 0.1, cool: 1, deep: 1, feed: 1, skin: 0, run: 0, fed: 0, rim: 1, neck: 8, coldest: 1e-3, stirred: 1 })

/**
 * Lays the numbers of a pair of the share `share`, its first point at `first` and the body's edge at `inner`, for a disc `thick` high
 * over its radius at its rim and a friction of `drag`.
 */
export function layGas (out: GasLaid, share: number, first: number, inner: number, thick: number, drag: number, feed: number, stirred: number) {
  out.rings = Math.min(Math.max(NECK_RINGS + 4 * Math.round(Math.log(first / inner) / GAS_CELL / 4), 32), GAS_RINGS)
  out.drag = drag
  out.feed = feed
  out.stirred = stirred
  // A disc that hands on all it is given: 3 pi nu Sigma is what the star lets go, and friction gives 9/4 nu Sigma w^2 there
  const at = RIM * first
  const turn = Math.sqrt((1 - share) / at ** 3)
  const heat = (thick * at * turn) ** 2
  out.neck = (1 - share) / first ** 3 + share / (1 - first) ** 3
  out.coldest = Math.min(0.5 * SOUND * SOUND, 0.25 * heat)
  const given = Math.sqrt(2 * Math.PI / (out.neck - 1)) * SOUND * SOUND
  const over = given / (3 * Math.PI * drag * heat / turn)
  out.deep = DEEP / over
  // The air at rest thins by e as its potential falls by a sound's speed squared, and is seen from aside through more of it
  // (and through what a cell of the grid blurs it by, or the stream would leave a neck narrower than itself)
  out.skin = (SOUND * SOUND + 0.4 * (GAS_CELL * first) ** 2 * (out.neck - 1)) * Math.log(1 + Math.E * out.deep * feed)
  out.rim = 9 / 4 * drag * heat * turn * over
  out.cool = out.rim * DEEP / heat ** 4
}

/** The steps `turned` radians of the pair's turn and `dt` seconds of the scene ask for */
export const gasSteps = (turned: number, dt: number) => Math.min(Math.max(turned, 0) / GAS_STEP, STEPS_A_SECOND * dt)
