// The field of two holes that do not spin, written again in TypeScript for the laws: pairPull and pairPace of
// step_pair.ts (pairClosed's round is the model's, scripts/laws/step_model.mjs), which the step moves a body by where both pull (its header says what the metric is), and the
// energy that metric keeps. scripts/laws/step_model.mjs steps its model by it, and scripts/mirrors/rows.mjs
// holds it to the shader's text. Lengths and speeds in any one unit, with light's speed `light`; a hole is its
// place, its size (2 G M / c^2) and its floor (the nearest a distance from it is taken).

export interface PairHoles {
  first: [number, number, number]
  second: [number, number, number]
  sizes: [number, number]
  floors: [number, number]
}

/**
 * The geodesic's acceleration by the body's own clock, at `x`, `y`, `z` moving at `vx`, `vy`, `vz`, into `out`
 * from 0; and the rate of a far camera's clock at which its own runs, into `out[3]`.
 */
export function pairMotion (holes: PairHoles, x: number, y: number, z: number, vx: number, vy: number, vz: number, light: number, out: Float64Array | number[]) {
  const { first, second, sizes, floors } = holes
  const d1 = [x - first[0], y - first[1], z - first[2]]
  const d2 = [x - second[0], y - second[1], z - second[2]]
  const l1 = Math.max(Math.hypot(d1[0], d1[1], d1[2]), 0.000001)
  const l2 = Math.max(Math.hypot(d2[0], d2[1], d2[2]), 0.000001)
  const n1 = d1.map(c => c / l1)
  const n2 = d2.map(c => c / l2)
  const r1 = Math.max(Math.hypot(d1[0], d1[1], d1[2]), floors[0])
  const r2 = Math.max(Math.hypot(d2[0], d2[1], d2[2]), floors[1])
  const lightSq = light * light
  const speedSq = vx * vx + vy * vy + vz * vz
  const along1 = n1[0] * vx + n1[1] * vy + n1[2] * vz
  const along2 = n2[0] * vx + n2[1] * vy + n2[2] * vz
  const a1 = sizes[0] / (r1 - sizes[0])
  const a2 = sizes[1] / (r2 - sizes[1])
  const slope1 = -a1 / (r1 - sizes[0])
  const slope2 = -a2 / (r2 - sizes[1])
  const f1 = 1 - sizes[0] / r1
  const f2 = 1 - sizes[1] / r2
  const shared = sizes[0] * sizes[1] / (2 * Math.max(Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]), 0.000001))
  const lapseSq = f1 * f2 + shared * (1 / r1 + 1 / r2)
  const stretched = speedSq + a1 * along1 * along1 + a2 * along2 * along2
  const time = 0.5 * lightSq * (1 + stretched / lightSq) / Math.max(lapseSq, 0.000001)
  const c1 = 0.5 * slope1 * along1 * along1 + a1 * (speedSq - along1 * along1) / r1 + time * (sizes[0] * f2 - shared) / (r1 * r1)
  const c2 = 0.5 * slope2 * along2 * along2 + a2 * (speedSq - along2 * along2) / r2 + time * (sizes[1] * f1 - shared) / (r2 * r2)
  // The space, the identity stretched along the two radii, keeps their plane: the acceleration p n1 + q n2
  const k = n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]
  const whole = (1 + a1) * (1 + a2) - a1 * a2 * k * k
  const p = (a1 * k * c2 - (1 + a2) * c1) / whole
  const q = (a2 * k * c1 - (1 + a1) * c2) / whole
  for (let c = 0; c < 3; c++) out[c] = p * n1[c] + q * n2[c]
  out[3] = Math.sqrt(Math.max(lapseSq, 0)) / Math.sqrt(1 + stretched / lightSq)
}

/**
 * E^2 of a body at `x`, `y`, `z` moving at `vx`, `vy`, `vz` by its own clock: lapse^2 (1 + v h v / c^2), which the
 * geodesic keeps; 1 at rest far from both holes.
 */
export function pairEnergySq (holes: PairHoles, x: number, y: number, z: number, vx: number, vy: number, vz: number, light: number) {
  const { first, second, sizes, floors } = holes
  let lapseSq = 1
  let stretched = vx * vx + vy * vy + vz * vz
  const r = [0, 0]
  for (let k = 0; k < 2; k++) {
    const at = k === 0 ? first : second
    const d = [x - at[0], y - at[1], z - at[2]]
    const length = Math.max(Math.hypot(d[0], d[1], d[2]), 0.000001)
    r[k] = Math.max(length, floors[k])
    const along = (d[0] * vx + d[1] * vy + d[2] * vz) / length
    lapseSq *= 1 - sizes[k] / r[k]
    stretched += sizes[k] / (r[k] - sizes[k]) * along * along
  }
  lapseSq += sizes[0] * sizes[1] / (2 * Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2])) * (1 / r[0] + 1 / r[1])
  return lapseSq * (1 + stretched / (light * light))
}
