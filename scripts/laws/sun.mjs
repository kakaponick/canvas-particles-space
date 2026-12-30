// A star seen near (src/lib/sun.ts): its limb, its magnetic field, its spots and its turn, each held to what is measured
// of the Sun or to the field's own potential. The passes' text is cut out of their shaders by a function's name (cut.mjs)
// and worked out in Node (glsl_run.mjs). What the noise draws stands outside these laws: a still judges it.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { AT_REST, frameOf } from './stand_in.mjs'

const LUMA = [0.2126, 0.7152, 0.0722]

export default function sun ({ law }, m) {
  const { createSunField, laySunField, sunField, sunPotential, laySunTurn, laySunAxes, createSunFrame, laySun, SUN_TURN_DAYS, UMBRA_GAUSS, PENUMBRA_GAUSS, REGION_CHARGES } = m.sun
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

  // The continuum at 550 nm (Cox, Allen's Astrophysical Quantities, 2000, 14.7). A grey atmosphere models no spectral
  // lines, so it is held within a twentieth, down to a cosine of 0.2
  law('A star\'s limb darkens as the Sun\'s does, and turns redder toward it', t => {
    const run = readGlsl(cutFunction(m.sun_glsl.sunFaceFragment, 'calm').text)
    const calm = (mu, limb) => run({ mu }, 'vec3 c = calm(mu, 0.0);', ['c.r', 'c.g', 'c.b'], { u_sunStar: [limb, 0, 1, 0], u_bodyGround: [0, 0, 0, 5772], u_bodyLook: [0, 0, 4, 0] })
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

  // Read off sunField at that height: a slip of a sign in how the upright field climbs (heldField) leads the spines off the line,
  // and they end some places from their middles
  law('A star\'s prominences lie along the lines where its field turns from out to in', t => {
    const { laySpines, SUN_PROMINENCES, SPINE_PLACES, PROMINENCE_HEIGHT } = m.sun
    let [found, places, widest, sharpest] = [0, 0, 0, 1]
    for (const field of stars) {
      laySpines(field, { state: 0 }, 34)
      for (let group = 0; group < SUN_PROMINENCES; group++) {
        const spine = Array.from({ length: SPINE_PLACES }, (_, i) => [...field.spines.subarray(4 * (SPINE_PLACES * group + i), 4 * (SPINE_PLACES * group + i) + 4)])
        if (spine[SPINE_PLACES >> 1][3] > 0) found++
        const held = spine.filter(p => p[3] > 0).map(p => p.slice(0, 3))
        held.forEach((p, i) => {
          places++
          const upright = q => {
            const long = size(q)
            const b = at(field, q.map(v => v / long * (1 + PROMINENCE_HEIGHT)))
            return (b[0] * q[0] + b[1] * q[1] + b[2] * q[2]) / long
          }
          const h = 1e-4
          const climbs = [0, 1, 2].map(k => (upright(p.map((v, j) => v + (j === k ? h : 0))) - upright(p.map((v, j) => v - (j === k ? h : 0)))) / (2 * h))
          widest = Math.max(widest, Math.abs(upright(p)) / size(climbs))
          if (i < 2) return
          const [one, two] = [held[i - 1].map((v, k) => v - held[i - 2][k]), p.map((v, k) => v - held[i - 1][k])]
          sharpest = Math.min(sharpest, (one[0] * two[0] + one[1] * two[1] + one[2] * two[2]) / (size(one) * size(two)))
        })
      }
    }
    t.above('the prominences of three stars, nine to each', found, 24)
    t.above('the places their spines are kept by', places, 400)
    t.below('the farthest of them from the line, radii', widest, 2e-4)
    t.above('the cosine of the sharpest turn from one to the next', sharpest, 0.6)
  })

  // Two plane waves, one up and its share back from one height: what a string tied to a heavier one does. Any slip of a sign or
  // of the way back moves the dark place
  law('A spot\'s wave that turns back leaves its line dark a quarter of a wave under the height it turns at, and goes on whole over it', t => {
    const { SPOT_WAVES, TURNED_BACK } = m.sun
    const run = readGlsl(cutFunction(m.sun_corona.sunStrandFragment, 'waveUp').text)
    const rate = [SPOT_WAVES.speed, SPOT_WAVES.above].map(speed => 2 * Math.PI / (speed * SPOT_WAVES.period))
    // The widest swing at a place, over a whole turn of the wave
    const widest = up => Math.hypot(...[[1, 0], [0, 1]].map(([mx, my]) => run({ up }, `float s = waveUp(vec2(${mx.toFixed(1)}, ${my.toFixed(1)}), vec2(${rate[0].toFixed(9)}, ${rate[1].toFixed(9)}), ${SPOT_WAVES.turns.toFixed(9)}, up, ${TURNED_BACK.toFixed(9)});`, ['s'])[0]))
    const quarter = SPOT_WAVES.speed * SPOT_WAVES.period / 4
    t.near('the swing a quarter of a wave under that height, against its widest', widest(SPOT_WAVES.turns - quarter), SPOT_WAVES.speed / SPOT_WAVES.above, 1e-6)
    t.near('the swing just under that height', widest(SPOT_WAVES.turns - 1e-6), 1, 1e-5)
    t.near('the swing far over it', widest(20), 1, 1e-6)
    t.near('the share that turns back by default', m.simulation_specs.SIMULATION_SETTING_SPECS.sunFieldReflection.default, TURNED_BACK, 0.005)
  })

  // The potential's fall between a line's two ends is the field summed over its length. The card's `followed`
  // (SUN_LINE_POINTS steps, its text from the shader) against steps a hundred times finer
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
    // Radians the line turns at one of its places: a corner to the eye from some 10 degrees up
    let turned = 0
    for (const a of [0.01, 0.02, 0.03, 0.04]) {
      const foot = [Math.sin(a), 0, Math.cos(a)]
      let p = foot
      let sum = 0
      let points = 1
      let before = null
      while (points < m.sun_corona.SUN_LINE_POINTS) {
        const next = run({ x: p[0], y: p[1], z: p[2] }, 'vec3 q = followed(vec3(x, y, z), 1.0);', ['q.x', 'q.y', 'q.z'], handed)
        const share = size(next) < 1 ? (size(p) - 1) / (size(p) - size(next)) : 1
        const q = next.map((v, k) => p[k] + (v - p[k]) * share)
        const middle = q.map((v, k) => (v + p[k]) / 2)
        sum += size(q.map((v, k) => v - p[k])) * (size(at(field, p)) + 4 * size(at(field, middle)) + size(at(field, q))) / 6
        const way = q.map((v, k) => (v - p[k]) / size(q.map((v, k) => v - p[k])))
        if (before) turned = Math.max(turned, size(way.map((v, k) => v - before[k])))
        before = way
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
    t.below('the widest turn at one place, radians', turned, 0.15)
    t.below('the widest gap between the field summed along a line and the fall of the potential, as a share', fell, 0.02)
    t.below('the widest gap between its end and that of a line followed finely, as a share of the way between its feet', apart, 0.02)
  })

  // Hathaway 2013 (arXiv 1304.8060), the Greenwich records of 1874 to 1976: the penumbral area over the umbral goes from 5 to
  // 6 as a group grows from 100 to 2000 millionths of the hemisphere
  law('A grown spot\'s penumbra covers five to six times what its umbra does', t => {
    const shares = []
    for (const field of stars.slice(0, 2)) {
      for (let k = 0; k < m.sun.SUN_REGIONS; k++) {
        const [x, y, z, q] = field.charges.subarray(4 * REGION_CHARGES * k, 4 * REGION_CHARGES * k + 4)
        if (field.stands[k] < 0.999) continue
        const deep = 1 - Math.hypot(x, y, z)
        // A charge alone over flat ground: the upright field q d / (d^2 + s^2)^(3/2), the whole of it q / (d^2 + s^2)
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
    t.is('the regions that stand at no activity', quiet.stands.filter(share => share > 0).length, 0)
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
    const turned = new Float32Array(9)
    const [near, none] = [m.star_system.starSystemText([{ name: 'Sun', face: 'sun' }]), '']
    const shown = (change, seconds) => {
      Object.assign(settings, change)
      for (let i = 0; i <= seconds; i++) laySun(frame, settings, i > 0 ? 1 : 0)
      // The star's x and z over the way toward the camera, which is against the third of the camera's frame
      laySunAxes(turned, frame, [1, 0, 0, 0, 1, 0, 0, 0, 1], 0)
      return Math.atan2(-turned[2], -turned[8]) * 180 / Math.PI
    }
    t.near('degrees turned in 30 s at two days a second', shown({ starSystem: near, sunPace: 2 }, 30) + 60 / SUN_TURN_DAYS * 360 - 720, 0, 1e-4)
    t.near('the longitude that faces the camera once it is aimed at 7.75 and held', shown({ sunLongitude: 7.75, sunPace: 0 }, 5), 7.75, 1e-5)
    shown({ starSystem: none, sunPace: 2 }, 100)
    t.near('the same after 100 s out of sight', shown({ starSystem: near, sunPace: 0 }, 1), 7.75, 1e-5)
  })

  // The Moon's own passage over the face, by the list: the share left bare against the disc counted place by place
  law('A body of the list that covers a near star\'s face lays its white corona bare: none while a half per cent of the face shows, all of it once none does', t => {
    const { coronaShown } = m.sun
    const row = [{ name: 'Sun', face: 'sun', mass: 0.0001, radius: 2 }]
    // A camera at rest with no hole: the Moon half way to the star, before its middle at 90 degrees of its orbit
    const seen = (radius, phase) => {
      const { system } = frameOf(m, {
        ...AT_REST, fieldEnabled: false, blackHoleSize: 0, gridLatticeUnit: 0.01, systemSpeed: 0,
        starSystem: m.star_system.starSystemText([...row, { name: 'Moon', mass: 0, radius, closest: 40, tilt: 90, phase }])
      })
      return system.images[0]
    }
    for (const [radius, phase] of [[0.3, 90], [0.9, 91], [0.9, 92.2], [1.4, 91.5], [0.5, 100]]) {
      const image = seen(radius, phase)
      const [star, moon] = [image.place[0], image.place[1]]
      const far = Math.hypot(...star.subarray(0, 3))
      const [ahead, side] = [[...star.subarray(0, 3)].map(v => v / far), []]
      side[0] = [ahead[2], 0, -ahead[0]].map(v => v / Math.hypot(ahead[0], ahead[2]))
      side[1] = [ahead[1] * side[0][2] - ahead[2] * side[0][1], ahead[2] * side[0][0] - ahead[0] * side[0][2], ahead[0] * side[0][1] - ahead[1] * side[0][0]]
      let [bare, all] = [0, 0]
      const wide = star[3] / Math.sqrt(far * far - star[3] * star[3])
      for (let i = -150; i < 150; i++) {
        for (let j = -150; j < 150; j++) {
          const [x, y] = [(i + 0.5) / 150, (j + 0.5) / 150]
          if (x * x + y * y > 1) continue
          const way = ahead.map((v, k) => v + wide * (x * side[0][k] + y * side[1][k]))
          const long = Math.hypot(...way)
          const along = (way[0] * moon[0] + way[1] * moon[1] + way[2] * moon[2]) / long
          all++
          if (moon[0] ** 2 + moon[1] ** 2 + moon[2] ** 2 - along * along > moon[3] ** 2) bare++
        }
      }
      t.within(`a body of ${radius} at ${phase} degrees: the share of the face left bare`, image.bare[0], bare / all, 2e-3)
    }
    t.is('with the whole face bare', coronaShown(1), 0)
    t.is('with a half per cent of it', coronaShown(0.005), 0)
    t.within('with a quarter of a per cent, half its light', coronaShown(0.0025), 0.5, 1e-9)
    t.is('with none', coronaShown(seen(1.2, 90).bare[0]), 1)
  })

  // A ray no hole bends is the picture's own: the strands' layer is read at its pixel, from afar and from low over the star, whether the
  // far picture asks the pixel itself or, with a hole in the frame, works it out from where the ray passes the star
  law('A ray past a near star reads its loops where the camera sees them', t => {
    const text = m.sun_corona.sunFarFragment
    const run = readGlsl(['turnedWith', 'strandsAt'].map(name => cutFunction(text, name).text).join('\n'), CARD)
    const vec = v => `vec3(${v.map(c => c.toFixed(8)).join(', ')})`
    let [widest, read] = [0, 0]
    for (const [place, radius] of [[[0.4, -0.3, 40], 1], [[3, 2, 10], 2], [[0.3, 1.1, 0.4], 1]]) {
      for (const pixel of [[900, 500], [1100, 640], [300, 200], [1500, 900]]) {
        const ray = [(pixel[0] - 960) / 960, (pixel[1] - 540) / 960, 1]
        const long = Math.hypot(...ray)
        const to = ray.map(v => v / long)
        const along = to[0] * place[0] + to[1] * place[1] + to[2] * place[2]
        const aside = place.map((v, k) => (to[k] * along - v) / radius)
        // One that passes the star many radii off, or goes away from it, meets none of its gas
        if (Math.hypot(...aside) > 6 || along < 0) continue
        read++
        const [x, y] = run({}, `vec2 at = strandsAt(${vec(aside)}, ${vec(to.map(v => -v))});`, ['at.x', 'at.y'], {
          u_bodyMain: [0, 0, 50, 100], u_bodySecond: [0, 0, 0, 0], u_bodyAt: [...place, 3 * radius], u_sunStar: [1, 0, 3, 0], u_bodyEye: [960, 540, 960, 1]
        })
        widest = Math.max(widest, Math.hypot(x - pixel[0], y - pixel[1]))
      }
    }
    t.above('the rays read', read, 6)
    t.below('the widest miss, pixels', widest, 0.05)
  })


  // Two rays of the camera a pixel apart round the line to the body's middle, followed to where each meets the ball
  law('A pixel is as wide on a body\'s ground as its rays lie apart there, from afar and from low over it', t => {
    const run = readGlsl(`const float LEAST = 0.75;\n${cutFunction(m.system_shaders.systemBodyFragmentShaderSource, 'bodyPixel').text}`)
    const pixel = 1e-4
    for (const [away, angle] of [[60, 0.01], [3, 0.2], [1.05, 0.3], [1.05, 1.0], [1.002, 0.5]]) {
      const met = turn => {
        const ray = [Math.sin(angle) * Math.cos(turn), Math.sin(angle) * Math.sin(turn), Math.cos(angle)]
        const far = away * Math.cos(angle) - Math.sqrt(1 - (away * Math.sin(angle)) ** 2)
        return ray.map(v => v * far)
      }
      const [one, two] = [met(0), met(pixel / Math.sin(angle))]
      const wide = Math.hypot(...one.map((v, k) => v - two[k]))
      const [said] = run({}, '', [`bodyPixel(${((away * pixel) ** 2).toExponential(9)}, ${(away * Math.sin(angle)).toFixed(9)}, 2.0)`], { u_bodyAt: [0, 0, away * 3, 6], u_bodyWell: [0, 1, 1, 0] })
      t.within(`${away} radii off, ${angle} radians aside: the pixel's width there`, said, wide, 1e-4)
    }
  })

}
