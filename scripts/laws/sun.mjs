// A star seen near (src/lib/sun.ts): its limb, its magnetic field, its spots and its turn, each held to what is measured
// of the Sun or to the field's own potential. The passes' text is cut out of their shaders by a function's name (cut.mjs)
// and worked out in Node (glsl_run.mjs). What the noise draws stands outside these laws: a still judges it.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

const LUMA = [0.2126, 0.7152, 0.0722]

export default function sun ({ law }, m) {
  const { createSunField, laySunField, sunField, sunPotential, laySunTurn, createSunFrame, laySun, SUN_TURN_DAYS, UMBRA_GAUSS, PENUMBRA_GAUSS, REGION_CHARGES } = m.sun
  // The stars of three seeds, quiet and active, over two source surfaces
  const stars = [[34, 0.6, 2.5], [12, 1, 2.5], [5, 0.1, 3]].map(([seed, activity, source]) => {
    const field = createSunField()
    laySunField(field, { state: 0 }, seed, activity, 1, source)
    return field
  })
  // Ways spread evenly over the sphere
  const ways = Array.from({ length: 40 }, (_, i) => {
    const y = 1 - (2 * i + 1) / 40
    const r = Math.sqrt(1 - y * y)
    return [r * Math.cos(2.3999632 * i), y, r * Math.sin(2.3999632 * i)]
  })
  const at = (field, p) => [...sunField(field, ...p, new Float64Array(3))]
  const size = v => Math.hypot(...v)

  // The continuum at 550 nm (Cox, Allen's Astrophysical Quantities, 2000, 14.7): I(mu) / I(1) = 1 - 0.93 (1 - mu) + 0.23 (1 - mu^2).
  // A grey atmosphere is no model of the Sun's lines, so it is held to within a twentieth, down to a cosine of 0.2
  law('A star\'s limb darkens as the Sun\'s does, and turns redder toward it', t => {
    const run = readGlsl(cutFunction(m.sun_glsl.sunFaceFragment, 'calm').text)
    const calm = (mu, limb) => run({ mu }, 'vec3 c = calm(mu);', ['c.r', 'c.g', 'c.b'], { u_sunStar: [5772, limb, 1, 0] })
    const luma = c => c[0] * LUMA[0] + c[1] * LUMA[1] + c[2] * LUMA[2]
    t.near('the light at its middle', luma(calm(1, 1)), 1, 1e-6)
    for (const mu of [0.8, 0.5, 0.2]) t.near(`the light where the surface slants by a cosine of ${mu}`, luma(calm(mu, 1)), 1 - 0.93 * (1 - mu) + 0.23 * (1 - mu * mu), 0.05)
    const [red, , blue] = calm(0.2, 1).map((c, i) => c / calm(1, 1)[i])
    t.above('the red left at a cosine of 0.2 over the blue left there', red / blue, 1.2)
    t.near('the light at the very limb with Limb Darkening at 0', luma(calm(0, 0)), 1, 1e-6)
  })

  law('A star\'s field is the slope of its potential, and meets the source surface square, where that is nought', t => {
    let slope = 0
    let aside = 0
    let left = 0
    let thinned = 0
    for (const field of stars) {
      for (const way of ways) {
        for (const r of [1.0005, 1.02, 1.3, 2.2]) {
          const p = way.map(v => v * r)
          const b = at(field, p)
          const h = 2e-6
          const down = [0, 1, 2].map(k => (sunPotential(field, ...p.map((v, i) => v - (i === k ? h : 0))) - sunPotential(field, ...p.map((v, i) => v + (i === k ? h : 0)))) / (2 * h))
          slope = Math.max(slope, size(b.map((v, k) => v - down[k])) / size(b))
        }
        const edge = way.map(v => v * field.source)
        const b = at(field, edge)
        const out = b[0] * way[0] + b[1] * way[1] + b[2] * way[2]
        // The mean field there is some hundredth of a gauss: a gap is told as a share of the largest
        aside = Math.max(aside, size(b.map((v, k) => v - out * way[k])))
        left = Math.max(left, Math.abs(sunPotential(field, ...edge)))
        thinned = Math.max(thinned, Math.abs(size(at(field, way.map(v => v * field.source * 2))) * 4 / size(b) - 1))
      }
    }
    t.below('the widest gap between the field and the potential\'s slope, as a share of the field', slope, 2e-4)
    t.below('the widest field along the source surface, gauss', aside, 1e-6)
    t.below('the widest potential on it, gauss radii', left, 1e-6)
    t.below('the widest gap between the field twice as far out and a quarter of it', thinned, 1e-12)
  })

  // A line's two ends say how much the potential falls along it: the sum of the field over its length. The card follows each
  // in SUN_LINE_POINTS steps by `followed`, drawn here from the shader's own text, against one a hundred times finer
  law('A line of a star\'s field followed on the card comes down where the potential says, and at the other pole', t => {
    const field = createSunField()
    const pole = [0.05, -0.05].map(a => [0.97 * Math.sin(a), 0, 0.97 * Math.cos(a)])
    pole.forEach((p, i) => field.charges.set([...p, i ? -0.09 : 0.09], 4 * i))
    Object.assign(field, { count: 2, dipole: 0, source: 2.5 })
    const run = readGlsl(cutFunction(m.sun_corona.sunLineFragment, 'followed').text)
    const handed = { u_sunCharges: Array.from({ length: m.sun.SUN_CHARGES }, (_, i) => i < 2 ? [...field.charges.subarray(4 * i, 4 * i + 4)] : [0, 0, 1e-3, 0]).flat(), u_sunMore: [0, 0, 0, 2.5] }
    let fell = 0
    let apart = 0
    let most = 0
    for (const a of [0.01, 0.02, 0.03, 0.04]) {
      const foot = [Math.sin(a), 0, Math.cos(a)]
      let p = foot
      let sum = 0
      let points = 1
      while (points < m.sun_corona.SUN_LINE_POINTS) {
        const next = run({ x: p[0], y: p[1], z: p[2] }, 'vec3 q = followed(vec3(x, y, z), 1.0);', ['q.x', 'q.y', 'q.z'], handed)
        const share = size(next) < 1 ? (size(p) - 1) / (size(p) - size(next)) : 1
        const q = next.map((v, k) => p[k] + (v - p[k]) * share)
        const middle = q.map((v, k) => (v + p[k]) / 2)
        sum += size(q.map((v, k) => v - p[k])) * (size(at(field, p)) + 4 * size(at(field, middle)) + size(at(field, q))) / 6
        p = q
        points++
        if (share < 1) break
      }
      most = Math.max(most, points)
      let fine = foot
      let went = 0
      do {
        const b = at(field, fine)
        const half = at(field, fine.map((v, k) => v + 1e-4 * b[k] / size(b)))
        fine = fine.map((v, k) => v + 2e-4 * half[k] / size(half))
      } while (size(fine) > 1 && ++went < 40000)
      fell = Math.max(fell, Math.abs(sum / (sunPotential(field, ...foot) - sunPotential(field, ...p)) - 1))
      apart = Math.max(apart, size(p.map((v, k) => v - fine[k])) / size(fine.map((v, k) => v - foot[k])))
    }
    t.below('the places the longest of them takes', most, m.sun_corona.SUN_LINE_POINTS)
    t.below('the widest gap between the field summed along a line and the fall of the potential, as a share', fell, 0.02)
    t.below('the widest gap between its end and that of a line followed finely, as a share of the way between its feet', apart, 0.02)
  })

  // Hathaway 2013 (arXiv 1304.8060), the Greenwich records of 1874 to 1976: the penumbral area over the umbral goes from 5 to
  // 6 as a group grows from 100 to 2000 millionths of the hemisphere
  law('A grown spot\'s penumbra covers five to six times what its umbra does', t => {
    const shares = []
    for (const field of stars.slice(0, 2)) {
      for (let k = 0; k < m.sun.SUN_REGIONS * REGION_CHARGES; k += REGION_CHARGES) {
        const [x, y, z, q] = field.charges.subarray(4 * k, 4 * k + 4)
        if (field.weights[k] < 0.999) continue
        const deep = 1 - Math.hypot(x, y, z)
        // By itself, over flat ground: the upright field q d / (d^2 + s^2)^(3/2), the whole of it q / (d^2 + s^2)
        const reach = strong => {
          let [near, off] = [0, 1]
          for (let i = 0; i < 60; i++) {
            const s = (near + off) / 2
            if (strong(s) > 1) near = s
            else off = s
          }
          return near
        }
        const umbra = reach(s => Math.abs(q) * deep / (deep * deep + s * s) ** 1.5 / UMBRA_GAUSS)
        const spot = reach(s => Math.abs(q) / (deep * deep + s * s) / PENUMBRA_GAUSS)
        shares.push((spot / umbra) ** 2 - 1)
      }
    }
    t.above('the spots read', shares.length, 5)
    const quiet = createSunField()
    laySunField(quiet, { state: 0 }, 34, 0, 1, 2.5)
    t.is('the regions that stand at no activity', quiet.weights.filter(weight => weight > 0).length, 0)
    t.near('the least penumbra over its umbra', Math.min(...shares), 5.5, 0.5)
    t.near('the greatest', Math.max(...shares), 5.5, 0.5)
  })

  law('A star turns from its east limb to its west one, north up, and aimed anew shows the place it is aimed at', t => {
    const axes = new Float64Array(9)
    laySunTurn(axes, [1, 0, 0, 0, 1, 0, 0, 0, 1], 0, 0, 0)
    const seen = (longitude, latitude) => {
      const p = [Math.cos(latitude) * Math.sin(longitude), Math.sin(latitude), Math.cos(latitude) * Math.cos(longitude)]
      return [0, 1, 2].map(k => axes[3 * k] * p[0] + axes[3 * k + 1] * p[1] + axes[3 * k + 2] * p[2])
    }
    t.near('how near the camera longitude 0 stands', seen(0, 0)[2], 1, 1e-12)
    t.near('how high its north pole stands', seen(0, Math.PI / 2)[1], 1, 1e-12)
    // As the days pass the longitude that faces the camera falls (laySun), so what faced it moves to the right
    laySunTurn(axes, [1, 0, 0, 0, 1, 0, 0, 0, 1], -Math.PI / 6, 0, 0)
    t.near('how far to the right a place that faced the camera stands a twelfth of a turn later', seen(0, 0)[0], 0.5, 1e-12)
    // A preset aims at a spot by its longitude: the turn a star has made before it, shown or not, is none of the new view's
    const specs = m.simulation_specs.SIMULATION_SETTING_SPECS
    const settings = Object.fromEntries(Object.keys(specs).filter(key => key.startsWith('sun')).map(key => [key, specs[key].default]))
    const frame = createSunFrame()
    const shown = (change, seconds) => {
      Object.assign(settings, change)
      for (let i = 0; i <= seconds; i++) laySun(frame, settings, [1, 0, 0, 0, 1, 0, 0, 0, 1], 1, 1080, i > 0 ? 1 : 0)
      return Math.atan2(frame.turn[6], frame.turn[8]) * 180 / Math.PI
    }
    t.near('degrees turned in 30 s at two days a second', shown({ sun: 1, sunPace: 2 }, 30) + 60 / SUN_TURN_DAYS * 360 - 720, 0, 1e-6)
    t.near('the longitude that faces the camera once it is aimed at 7.75 and held', shown({ sunLongitude: 7.75, sunPace: 0 }, 5), 7.75, 1e-9)
    shown({ sun: 0, sunPace: 2 }, 100)
    t.near('the same after 100 s out of sight', shown({ sun: 1, sunPace: 0 }, 1), 7.75, 1e-9)
  })
}
