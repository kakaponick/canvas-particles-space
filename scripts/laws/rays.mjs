// Light past a hole without spin: the Ray Traced lens (src/lib/lens_trace.ts), the traced disc
// (src/lib/disc_trace.ts) and the image of matter near a hole (src/lib/ray_image.ts), each against the same
// ray followed directly (direct.mjs). Lengths are in Schwarzschild radii.
import { impactThrough, rayAt, slopeFrom, sweepFrom } from './direct.mjs'

const DEGREE = Math.PI / 180

export default function rays ({ law, waiting }, m) {
  const { CRITICAL_IMPACT } = m.units
  const { traceSweep, einsteinRing, cameraFor } = m.lens_trace
  const { rayImpact, weakDelta, rayImageTable, surfaceDepth, surfaceEdge, RAY_IMAGE_SIDE } = m.ray_image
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

  law('A neutron star whose rim is seen sqrt(2) shadow radii out lies 3 r_s deep, and its face is seen 119 degrees round, 74% of it', t => {
    // The rim is the ray that grazes the surface: b = R / sqrt(1 - r_s / R), in the shadow's own b
    for (const seen of [1, 1.2, Math.SQRT2, 2, 6]) {
      const u = surfaceDepth(seen)
      t.within(`the grazing ray of the surface Star Surface ${seen.toFixed(2)} gives, in shadow radii`, 1 / (u * Math.sqrt(1 - u)) / CRITICAL_IMPACT, seen, 1e-12)
    }
    const u = surfaceDepth(Math.SQRT2)
    t.within('r_s / R at Star Surface sqrt(2)', u, 1 / 3, 1e-12)
    // How far round the star the rim's ray leaves its surface: where the ray followed directly from the
    // camera with the rim's impact parameter comes nearest the star, which is where it stands at R
    const rim = 1 / (u * Math.sqrt(1 - u))
    let phi = 0
    let was = 0
    for (let now = rayAt(0, 1 / rim, 1e-3); now > was; now = rayAt(0, 1 / rim, phi + 1e-3)) {
      was = now
      phi += 1e-3
    }
    const edge = surfaceEdge(u)
    t.near('degrees round the star its rim shows, against the grazing ray followed directly', edge / DEGREE, phi / DEGREE, 0.1)
    t.near('degrees round the star its rim shows', edge / DEGREE, 119.1, 0.05)
    t.near('the share of its surface that is seen', 0.5 * (1 - Math.cos(edge)), 0.743, 0.001)
    // Its poles, a quarter turn round from the middle of its face, are inside the rim
    t.near('where its poles are seen, as a share of the rim', rayImpact(u, 0.5 * Math.PI) / rim, 0.9433, 0.0005)
    t.near('the same from the ray followed directly', impactThrough(u, 0.5 * Math.PI) / rim, 0.9433, 0.0005)
    // A ball that bends no light ends at a quarter turn, and a star within 1.76 r_s shows all of itself
    t.is('degrees a flat ball shows', surfaceEdge(0) / DEGREE, 90)
    t.is('degrees a star 1.7 r_s deep shows', surfaceEdge(1 / 1.7) / DEGREE, 180)
    t.below('degrees a star 1.8 r_s deep shows', surfaceEdge(1 / 1.8) / DEGREE, 180)
  })

  law('The place a pixel of a neutron star shows, found as the card finds it, is where the ray followed directly leaves the surface', t => {
    // neutronSeen in composite_bodies.ts: ten halvings of the angle, each a read of the table between its
    // points, for a pixel a share of the way from the middle to the rim
    const table = rayImageTable()
    const side = RAY_IMAGE_SIDE
    const read = (root, psi) => {
      const y = root * (side - 1)
      const x = psi / Math.PI * (side - 1)
      const row = Math.min(Math.floor(y), side - 2)
      const column = Math.min(Math.floor(x), side - 2)
      const fy = y - row
      const fx = x - column
      return (table[row * side + column] * (1 - fx) + table[row * side + column + 1] * fx) * (1 - fy) +
        (table[(row + 1) * side + column] * (1 - fx) + table[(row + 1) * side + column + 1] * fx) * fy
    }
    const found = (share, u, edge) => {
      const seen = share / (u * Math.sqrt(1 - u))
      let low = 0
      let high = edge
      for (let i = 0; i < 10; i++) {
        const psi = 0.5 * (low + high)
        const straight = Math.sin(psi) / u
        const turn = 2 * Math.sin(0.5 * psi) ** 2
        const lens = 2 * turn * turn / u
        const adds = read(Math.sqrt(u), psi) * lens / Math.max(2 * (straight + Math.sqrt(straight * straight + lens)), 1e-6)
        if (straight + adds < seen) low = psi
        else high = psi
      }
      return 0.5 * (low + high)
    }
    for (const seen of [1.1, Math.SQRT2, 3]) {
      const u = surfaceDepth(seen)
      const edge = surfaceEdge(u)
      const rim = 1 / (u * Math.sqrt(1 - u))
      let worst = 0
      for (let k = 1; k < 40; k++) {
        const psi = edge * k / 40
        worst = Math.max(worst, Math.abs(found(impactThrough(u, psi) / rim, u, edge) - psi))
      }
      t.below(`degrees the place found is off at Star Surface ${seen.toFixed(2)}, the worst of 39 places`, worst / DEGREE, 0.5)
    }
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

  // A hole's shadow and its Einstein ring by the ray followed directly, from a camera at 1 / u: the angle
  // from the hole inside which a ray falls in, and the one whose ray comes from straight behind the hole,
  // half a turn round it. Each is found by halving, and stands 2 F tan(angle / 2) from the hole on the
  // lens's screen, F its focal length (1 here)
  const halved = (u, within) => {
    let lo = 0
    let hi = 0.5 * Math.PI
    for (let i = 0; i < 50; i++) {
      const mid = 0.5 * (lo + hi)
      if (within(sweepFrom(u, mid))) lo = mid
      else hi = mid
    }
    return 2 * Math.tan(0.25 * (lo + hi))
  }
  const shadowDirect = u => halved(u, sweep => sweep === Infinity)
  const ringDirect = u => halved(u, sweep => sweep > Math.PI)

  law('An Einstein ring comes of its hole\'s shadow on the screen by one length, 2 F over the shadow\'s radius in r_s: far from a hole the ray followed directly draws the point mass\'s ring', t => {
    // The bend's next term, 15 pi / 32 of r_s / b more, is what is left: half of it on the ring, 0.5% from
    // 10 000 r_s and 1.6% from 1000
    const lens = 2 / CRITICAL_IMPACT
    for (const [far, share] of [[1e5, 0.003], [1e4, 0.01], [1e3, 0.02]]) {
      const shadow = shadowDirect(1 / far)
      t.within(`the ring of a hole seen from ${far} r_s, in its shadow's radii`, einsteinRing(shadow, lens) / shadow, ringDirect(1 / far) / shadow, share)
    }
    // So the second hole's lens is as strong as its mass: its shadow at one depth is its size times the main
    // one's, and its ring the root of that
    const shadow = shadowDirect(1e-4)
    t.near('the ring of a hole a quarter as heavy at the same depth, over the first', einsteinRing(0.25 * shadow, lens) / einsteinRing(shadow, lens), 0.5, 1e-12)
    t.near('the ring of a hole twice as heavy, over the first', einsteinRing(2 * shadow, lens) / einsteinRing(shadow, lens), Math.SQRT2, 1e-12)
    t.within('the ring of a hole a quarter as heavy 10 000 r_s of the first away, over the first, against the two followed directly', einsteinRing(0.25 * shadow, lens) / einsteinRing(shadow, lens), ringDirect(0.25e-4) / ringDirect(1e-4), 0.01)
  })

  waiting('D2', 'The second hole\'s ring is the one a hole of its mass has from where the lens\'s camera stands, near the hole too', t => {
    // The default Einstein Radius stands the lens's camera 5.2 r_s from the main hole, 21 of the lighter
    // hole's own, where a ring no longer goes as the root of the mass
    const u = cameraFor(1.7)
    t.near('the lens\'s camera at Einstein Radius 1.7, r_s from the main hole', 1 / u, 5.24, 0.01)
    t.within('the ring of a hole a quarter as heavy at the same depth, over the first', Math.sqrt(0.25), ringDirect(0.25 * u) / ringDirect(u), 0.03)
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
