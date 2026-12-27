// The sky's map of the universe (src/lib/cosmic_clock.ts; webSeen of the composite, composite_sky.ts): the universe's
// clock from Friedmann's equation with Planck's numbers, the share of today's stars made by an age from Madau and
// Dickinson's history of star formation (2014, eq. 15), and the cosmic web inside the plasma's wall seen as it stood
// when its light left; the web's light per area at every size of a void. The engine sums its clock over sqrt(a); here it
// is held against a sum over ln a, and the web's light is the composite's own text (cut.mjs, glsl_run.mjs), handed what
// the renderer sends.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

// Steps of ln a from a = 1e-9, deep in the radiation era, where way = a / sqrt(radiation) and age = a^2 / 2
// sqrt(radiation), to today
const STEPS = 200000
const FIRST = Math.log(1e-9)
// The wall in CSS px from the sky's centre; webSeen does not read the depth, mottles and mottling sent beside it
const WALL = 500

// The clock summed in ln a by the trapezoid: way (c / H0), age (1 / H0) and stars made (Madau and Dickinson's
// rate, its scale left out) at each step's end
function directClock ({ COSMIC_MATTER: matter, COSMIC_RADIATION: radiation, LAST_SCATTERING_Z: letGoZ }) {
  const vacuum = 1 - matter - radiation
  const lnA = new Float64Array(STEPS + 1)
  const way = new Float64Array(STEPS + 1)
  const age = new Float64Array(STEPS + 1)
  const stars = new Float64Array(STEPS + 1)
  const pace = lna => {
    const a = Math.exp(lna)
    const expansion = Math.sqrt(radiation / a ** 4 + matter / a ** 3 + vacuum)
    const grown = 1 / a
    return [1 / (a * expansion), 1 / expansion, grown ** 2.7 / (1 + (grown / 2.9) ** 5.6) / expansion]
  }
  const start = Math.exp(FIRST)
  way[0] = start / Math.sqrt(radiation)
  age[0] = start * start / (2 * Math.sqrt(radiation))
  lnA[0] = FIRST
  let before = pace(FIRST)
  for (let step = 1; step <= STEPS; step++) {
    lnA[step] = FIRST * (1 - step / STEPS)
    const now = pace(lnA[step])
    const width = lnA[step] - lnA[step - 1]
    way[step] = way[step - 1] + width * (before[0] + now[0]) / 2
    age[step] = age[step - 1] + width * (before[1] + now[1]) / 2
    stars[step] = stars[step - 1] + width * (before[2] + now[2]) / 2
    before = now
  }
  // A table's value where another passes a number, both rising with a
  const at = (table, given, wanted) => {
    let low = 0
    let high = STEPS
    while (high - low > 1) {
      const middle = (low + high) >> 1
      if (given[middle] <= wanted) low = middle
      else high = middle
    }
    return table[low] + (table[low + 1] - table[low]) * (wanted - given[low]) / (given[low + 1] - given[low])
  }
  const letGo = at(way, lnA, -Math.log(1 + letGoZ))
  return {
    ageToday: age[STEPS],
    // The share of today's stars made by the redshift z
    starsBy: z => at(stars, lnA, -Math.log(1 + z)) / stars[STEPS],
    // The share of the way from the sky's centre to the wall at which the light that left at redshift z is seen today
    depthOf: z => (way[STEPS] - at(way, lnA, -Math.log(1 + z))) / (way[STEPS] - letGo),
    // The share of today's stars the web holds a share `depth` of the way to the wall, seen at `seen` (1 / H0)
    webAt: (depth, seen) => {
      if (seen <= at(age, way, letGo)) return 0
      const now = at(way, age, seen)
      const left = now - depth * (now - letGo)
      return left <= letGo ? 0 : at(stars, way, left) / stars[STEPS]
    }
  }
}

export default function sky ({ law }, m) {
  const { AGE_TODAY, WEB_STARS, fillWebStars } = m.cosmic_clock
  const { HUBBLE_GYR } = m.units
  const direct = directClock(m.units)
  const run = readGlsl(cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'webSeen').text)
  // The share of the web's light the composite draws `d` CSS pixels from the sky's centre, the wall WALL out (or
  // `wall`), seen at `age` billions of years, its stars as the main thread works them out (fillWebStars)
  const stars = new Float64Array(WEB_STARS)
  const seenBy = (age, wall = WALL) => {
    fillWebStars(stars, age)
    const handed = { u_plasmaShape: [wall, 10, 60, 0.3] }
    for (const [row, from] of [['u_webStarsA', 0], ['u_webStarsB', 4], ['u_webStarsC', 8], ['u_webStarsD', 12]]) {
      handed[row] = Array.from(stars.subarray(from, from + 4))
    }
    let first = true
    return d => {
      const value = run({ d }, '', ['webSeen(d)'], first ? handed : {})[0]
      first = false
      return value
    }
  }

  law('The universe\'s clock is Friedmann\'s with Planck\'s numbers: it is 13.79 billion years old today', t => {
    t.within('the age today, billions of years, against Planck 2018\'s 13.787', AGE_TODAY, 13.787, 0.001)
    t.within('the age today against the clock summed in the log of the scale factor here', AGE_TODAY, HUBBLE_GYR * direct.ageToday, 1e-8)
  })

  law('Today\'s stars were made as Madau and Dickinson have it: a quarter by redshift 2, half by 1.3, three quarters by 0.7', t => {
    for (const [z, share] of [[2, 0.25], [1.3, 0.5], [0.7, 0.75]]) {
      t.near(`the share of today's stars made by redshift ${z}, summed here`, direct.starsBy(z), share, 0.02)
      const seen = seenBy(AGE_TODAY)
      t.near(`the composite's web where the light that left at redshift ${z} is seen today, ${direct.depthOf(z).toFixed(3)} of the way to the wall`,
        seen(direct.depthOf(z) * WALL), direct.starsBy(z), 0.01)
    }
  })

  law('The cosmic web inside the plasma\'s wall is seen as it stood when its light left, its galaxies holding the stars made by then', t => {
    for (const age of [AGE_TODAY, 10, 7, 4.5, 2, 1, 0.3]) {
      const seen = seenBy(age)
      let widest = 0
      let where = 0
      for (let i = 0; i < 400; i++) {
        const depth = i / 400
        const gap = Math.abs(seen(depth * WALL) - direct.webAt(depth, age / HUBBLE_GYR))
        if (gap > widest) {
          widest = gap
          where = depth
        }
      }
      t.below(`the widest gap, as a share of today's stars, between the composite's web and the share made when its light left, over 400 depths, seen at ${age.toFixed(2)} billion years (at ${where.toFixed(3)} of the way)`, widest, 0.01)
    }
    t.near('the middle of the web seen today: every star of today', seenBy(AGE_TODAY)(0), 1, 1e-6)
    t.below('the web at nine tenths of the way, seen today: the dark ages before the first galaxies', seenBy(AGE_TODAY)(0.9 * WALL), 1e-3)
    t.above('the web at the farthest corner of a 16:9 frame (2.04 short sides) round a wall 210 short sides out, seen today: Last Scattering\'s end', seenBy(AGE_TODAY)(2.04 / 210 * WALL), 0.99)
  })

  law('Nothing of the cosmic web is seen behind the plasma\'s wall, nor anywhere while the plasma fills the frame', t => {
    const today = seenBy(AGE_TODAY)
    let behind = 0
    for (let d = WALL + 1.5; d < 4 * WALL; d += 7.3) behind = Math.max(behind, today(d))
    t.is('the most of the web drawn from a pixel and a half past the wall to four times its radius', behind, 0)
    const filled = seenBy(AGE_TODAY, 0)
    let anywhere = 0
    for (let d = 0; d < 2000; d += 13.7) anywhere = Math.max(anywhere, filled(d))
    t.is('the most of the web drawn anywhere with no wall left (Last Scattering 0)', anywhere, 0)
    const early = seenBy(0.0003)
    let before = 0
    for (let d = 0; d < WALL; d += 3.1) before = Math.max(before, early(d))
    t.is('the most of the web drawn inside the wall seen at 300 000 years, before the plasma let its light go', before, 0)
  })

  // Voids 768 px across show galaxies one by one, 36 px the light their places share, 3 px one even glow: the means of
  // the composite's own cosmicWeb over places strewn on the web. At Galaxy Size 0.5 a galaxy fills its square, so
  // 60 000 places tell 4%; at the default 0.12, where one place in three hundred meets a galaxy, 3 million would.
  // Broken by a mean of glow other than its own, by points or spread light that saturate alone, by a wide galaxy cut
  // off at its square, by an even glow off the foam's mean
  law('The cosmic web gives the same light per area drawn as galaxies, as the light they share and as one even glow', t => {
    const web = readGlsl(cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'cosmicWeb').text)
    const mean = (voidPx, places, { fill = 0.42, clusters = 2, width = 0.06, contrast = 1 }) => {
      const handed = { u_webShape: [voidPx, width, 24, 0.5], u_webMix: [fill, clusters, 0.03, contrast], u_cosmicWebSuper: 3.1, u_webColor: [1, 1, 1] }
      const random = m.random.createRandom(11)
      let sum = 0
      for (let i = 0; i < places; i++) {
        const x = 3000 * voidPx * (m.random.nextRandom(random) - 0.5)
        const y = 3000 * voidPx * (m.random.nextRandom(random) - 0.5)
        sum += web({ x, y }, 'vec3 light = cosmicWeb(vec2(x, y));', ['light.x'], i === 0 ? handed : {})[0]
      }
      return sum / places
    }
    for (const mix of [{}, { fill: 1, clusters: 6.2 }, { fill: 1, clusters: 0 }, { width: 0.4, contrast: 0 }]) {
      const shared = mean(36, 60000, mix)
      t.within(`galaxies one by one against the light they share, ${JSON.stringify(mix)}`, mean(768, 60000, mix), shared, 0.04)
      t.within(`one even glow against it, ${JSON.stringify(mix)}`, mean(3, 1, mix), shared, 0.04)
    }
  })
}
