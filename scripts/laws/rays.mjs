// Light past a hole without spin: the Ray Traced lens (src/lib/lens_trace.ts), the traced disc
// (src/lib/disc_trace.ts) and the image of matter near a hole (src/lib/ray_image.ts), each against the same
// ray followed directly (direct.mjs). Lengths are in Schwarzschild radii.
import { impactThrough, rayAt, slopeFrom, sweepFrom } from './direct.mjs'

const DEGREE = Math.PI / 180

export default function rays ({ law }, m) {
  const { CRITICAL_IMPACT } = m.units
  const { traceSweep } = m.lens_trace
  const { rayImpact, weakDelta, rayImageTable, RAY_IMAGE_SIDE } = m.ray_image
  const { discRay, discRadius } = m.disc_trace
  const { createRandom, nextRandom } = m.random

  law('Ray Image finds a point\'s primary image where the ray followed directly does, to 0.03% of its impact parameter', t => {
    // Sixteen points from the horizon to 50 r_s: in front of the hole, beside it and behind it
    for (const r of [1.05, 2, 6, 50]) {
      for (const degrees of [20, 90, 150, 178]) {
        const psi = degrees * DEGREE
        t.within(`b of a point ${r} r_s from the hole, ${degrees} degrees round it`, rayImpact(1 / r, psi), impactThrough(1 / r, psi), 3e-4)
      }
    }
  })

  law('Ray Image\'s table, read as the card reads it, gives the impact parameter to 0.05% over 20 000 points', t => {
    const table = rayImageTable()
    const side = RAY_IMAGE_SIDE
    // A half float keeps eleven bits of a number
    const half = value => {
      if (value === 0) return 0
      const step = 2 ** (Math.floor(Math.log2(Math.abs(value))) - 10)
      return Math.round(value / step) * step
    }
    const texel = (row, column) => half(table[row * side + column])
    // rayMultiple in behind_glsl.ts: sqrt(r_s / r) down the rows and the angle along them, read between the
    // four texels round the place
    const read = (u, psi) => {
      const y = Math.sqrt(u) * (side - 1)
      const x = psi / Math.PI * (side - 1)
      const row = Math.min(Math.floor(y), side - 2)
      const column = Math.min(Math.floor(x), side - 2)
      const fy = y - row
      const fx = x - column
      return (texel(row, column) * (1 - fx) + texel(row, column + 1) * fx) * (1 - fy) +
        (texel(row + 1, column) * (1 - fx) + texel(row + 1, column + 1) * fx) * fy
    }
    const random = createRandom(20000)
    let worst = 0
    let worstAt = ''
    for (let i = 0; i < 20000; i++) {
      // From 1.0001 to 10 000 r_s, evenly down the table's rows, and every angle but the two ends
      const root = 0.01 + 0.98995 * nextRandom(random)
      const u = root * root
      const psi = Math.PI * (0.001 + 0.998 * nextRandom(random))
      const exact = rayImpact(u, psi)
      const off = Math.abs(Math.sin(psi) / u + read(u, psi) * weakDelta(u, psi) - exact) / exact
      if (off > worst) {
        worst = off
        worstAt = `${(1 / u).toFixed(3)} r_s, ${(psi / DEGREE).toFixed(1)} degrees`
      }
    }
    t.below(`the farthest the table's b is from the sum's, as a share of it (at ${worstAt})`, worst, 5e-4)
    // The table's two ends: the weak field itself infinitely far away, and the most at the horizon straight
    // behind the hole, its last entry
    const most = Math.max(...table)
    t.is('the lens\'s share of the weak field\'s infinitely far away', table[side - 1], 1)
    t.near('the most the lens adds, as a multiple of the weak field\'s', most, 1.58, 0.005)
    t.is('the entry that holds it, of the table\'s 4096', table.indexOf(most), side * side - 1)
  })

  // Ten rays from a camera 30 r_s from the hole, by their impact parameter in the shadow's: three that fall
  // in, the last within 1% of the shadow's edge, six that turn, the first within 1% of it, and one that
  // leaves facing away from the hole
  const CAMERA = 1 / 30
  const aimed = share => Math.asin(share * CRITICAL_IMPACT * CAMERA * Math.sqrt(1 - CAMERA))
  const RAYS = [
    ['0.3 of the shadow\'s edge', aimed(0.3)],
    ['0.8', aimed(0.8)],
    ['0.995, inside the edge', aimed(0.995)],
    ['1.005, outside it', aimed(1.005)],
    ['1.05', aimed(1.05)],
    ['1.3', aimed(1.3)],
    ['2', aimed(2)],
    ['4', aimed(4)],
    ['8', aimed(8)],
    ['4, facing away', Math.PI - aimed(4)]
  ]

  law('The Ray Traced lens sweeps a ray as far round the hole as the ray followed directly goes', t => {
    for (const [name, theta] of RAYS) {
      const direct = sweepFrom(CAMERA, theta)
      // A ray that falls in has no sweep: the lens takes it just outside the edge, where the shadow covers it
      if (direct === Infinity) continue
      t.within(`radians swept by the ray at ${name}`, traceSweep(theta, CAMERA), direct, 1e-6)
    }
  })

  law('The traced disc\'s ray stands where the ray followed directly does, at every angle round the hole', t => {
    for (const [name, theta] of RAYS) {
      const ray = discRay(Math.tan(theta / 2), CAMERA)
      const slope = slopeFrom(CAMERA, theta)
      // Every third of a radian for a turn and a half, which is as far as the disc's three crossings go
      let worst = 0
      let there = 0
      let wrong = 0
      for (let phi = 1 / 3; phi < 3 * Math.PI; phi += 1 / 3) {
        const direct = rayAt(CAMERA, slope, phi)
        const radius = discRadius(ray, phi)
        const gone = direct === 0 || direct === Infinity
        if (gone !== (radius === 0)) wrong++
        if (gone || radius === 0) continue
        there++
        worst = Math.max(worst, Math.abs(1 / radius - direct))
      }
      t.is(`angles at which the ray at ${name} is there for one and gone for the other`, wrong, 0)
      t.below(`r_s / r of the ray at ${name}, its farthest from the direct ray's over ${there} angles`, worst, 1e-6)
    }
  })
}
