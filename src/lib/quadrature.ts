// What the laws integrate with: Carlson's symmetric elliptic integral R_F, Gauss-Legendre points and weights, on
// [-1, 1] (the UNIT ones on [0, 1]), and Dormand and Prince's pair of steps. R_F's GLSL twin is carlsonRF (composite_lens.ts), held by the mirror rows that
// read it (traceSweep, the disc's rows).

// By duplication, then the fifth-order series: seven steps reach a double's last digits for every ray the scene follows
export function carlsonRF (x: number, y: number, z: number) {
  for (let i = 0; i < 7; i++) {
    const sx = Math.sqrt(x)
    const sy = Math.sqrt(y)
    const sz = Math.sqrt(z)
    const l = sx * (sy + sz) + sy * sz
    x = 0.25 * (x + l)
    y = 0.25 * (y + l)
    z = 0.25 * (z + l)
  }
  const a = (x + y + z) / 3
  const dx = 1 - x / a
  const dy = 1 - y / a
  const dz = 1 - z / a
  const e2 = dx * dy - dz * dz
  const e3 = dx * dy * dz
  return (1 + (e2 / 24 - 0.1 - 3 * e3 / 44) * e2 + e3 / 14) / Math.sqrt(a)
}

export const GAUSS_4_AT: readonly number[] = [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526]
export const GAUSS_4_WEIGHT: readonly number[] = [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538]

export const GAUSS_4_UNIT_AT: readonly number[] = GAUSS_4_AT.map(x => 0.5 * (1 + x))
export const GAUSS_4_UNIT_WEIGHT: readonly number[] = GAUSS_4_WEIGHT.map(w => 0.5 * w)

export const GAUSS_5_AT: readonly number[] = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664]
export const GAUSS_5_WEIGHT: readonly number[] = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891]

export const GAUSS_8_AT: readonly number[] = [
  -0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
  0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363
]
export const GAUSS_8_WEIGHT: readonly number[] = [
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620,
  0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763
]

// Sixteen points, the eight above the middle: mirror each
export const GAUSS_16_AT: readonly number[] = [
  0.9894009349916499, 0.9445750230732326, 0.8656312023878318, 0.755404408355003, 0.6178762444026438, 0.45801677765722737, 0.2816035507792589, 0.09501250983763744
]
export const GAUSS_16_WEIGHT: readonly number[] = [
  0.02715245941175409, 0.062253523938647894, 0.09515851168249279, 0.12462897125553388, 0.14959598881657674, 0.16915651939500254, 0.18260341504492358, 0.1894506104550685
]

// Dormand and Prince's fifth-order pair (1980): each stage's share of the step, what it takes of the slopes of the stages
// before it (the last's are the fifth order's own step, so its slope opens the next), and what of them the fourth order's
// step differs by, the step's error
export const PRINCE_STAGES = 7
export const PRINCE_TIMES: readonly number[] = [0, 1 / 5, 3 / 10, 4 / 5, 8 / 9, 1, 1]
export const PRINCE_WEIGHTS: readonly (readonly number[])[] = [
  [],
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84]
]
export const PRINCE_ERRORS: readonly number[] = [71 / 57600, 0, -71 / 16695, 71 / 1920, -17253 / 339200, 22 / 525, -1 / 40]
// A step is lengthened and shortened by its error to the power -1/5, a little short of what that allows, within these
const PRINCE_SHORT = 0.9
const PRINCE_LEAST = 0.2
export const PRINCE_LONGEST = 5
/** How many times as long the next step may be after one whose error was `error` of what it may be. */
export const princeNext = (error: number) =>
  error > 0 ? Math.min(Math.max(PRINCE_SHORT * Math.pow(error, -0.2), PRINCE_LEAST), PRINCE_LONGEST) : PRINCE_LONGEST
