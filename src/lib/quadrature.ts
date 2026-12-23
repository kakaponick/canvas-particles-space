// The numbers the laws integrate with, written once: Carlson's symmetric elliptic integral R_F and Gauss and
// Legendre's points and weights. The composite's GLSL carlsonRF (composite_lens.ts) is its twin on the card,
// held by the mirror rows that read it (traceSweep, the disc's rows).

// Carlson's R_F(x, y, z), by duplication: seven steps hold to a double's last digits for every ray the scene
// follows, then the series of the fifth order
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

// Gauss and Legendre's four points on [-1, 1] and their weights
export const GAUSS_4_AT: readonly number[] = [-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526]
export const GAUSS_4_WEIGHT: readonly number[] = [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538]

// The same four on [0, 1]: each point (1 + x) / 2, each weight halved
export const GAUSS_4_UNIT_AT: readonly number[] = GAUSS_4_AT.map(x => 0.5 * (1 + x))
export const GAUSS_4_UNIT_WEIGHT: readonly number[] = GAUSS_4_WEIGHT.map(w => 0.5 * w)

// Five points on [-1, 1] and their weights
export const GAUSS_5_AT: readonly number[] = [-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664]
export const GAUSS_5_WEIGHT: readonly number[] = [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891]

// Eight points on [-1, 1] and their weights
export const GAUSS_8_AT: readonly number[] = [
  -0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
  0.1834346424956498, 0.5255324099163290, 0.7966664774136267, 0.9602898564975363
]
export const GAUSS_8_WEIGHT: readonly number[] = [
  0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620,
  0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763
]

// Sixteen points: the eight above the middle, each with its mirror below it
export const GAUSS_16_AT: readonly number[] = [
  0.9894009349916499, 0.9445750230732326, 0.8656312023878318, 0.755404408355003, 0.6178762444026438, 0.45801677765722737, 0.2816035507792589, 0.09501250983763744
]
export const GAUSS_16_WEIGHT: readonly number[] = [
  0.02715245941175409, 0.062253523938647894, 0.09515851168249279, 0.12462897125553388, 0.14959598881657674, 0.16915651939500254, 0.18260341504492358, 0.1894506104550685
]
