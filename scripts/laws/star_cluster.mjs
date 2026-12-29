// The star cluster (src/lib/star_cluster.ts, its programs star_cluster_shaders.ts): where its stars stand, against King's
// law summed here on its own; how many shine to each brightness, against the count of stars nature makes and their
// measured light; how wide it is on the picture. The stars are drawn by the programs' own text (CLUSTER_STAR_GLSL), run in
// Node (glsl_run.mjs) from the tables the main thread lays.
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

export default function starCluster ({ law }, m) {
  const C = m.star_cluster
  const KINDS = C.CLUSTER_KINDS

  // The drawing of a cluster's stars: star `n` of `seed`, its light over the faintest's, its heat, its place
  const shapes = (population, stars) => {
    const run = readGlsl(`uniform vec4 u_clusterLight; uniform vec2 u_clusterCrowd;
#define u_clusterLight_ranks u_clusterLight.y
#define u_clusterCrowd_clumps u_clusterCrowd.x
#define u_clusterCrowd_segregation u_clusterCrowd.y
${m.star_cluster_shaders.CLUSTER_STAR_GLSL.replace(/\/\/.*/g, '')}
vec4 lawStar (float n, float seed) {
  uint word = uint(seed) * 131u;
  float mass;
  vec2 kind = starKind(int(n), chance(uvec4(uint(n), 0u, word, 5u)), mass);
  return vec4(kind, mass, 0.0);
}
vec3 lawPlace (float n, float seed) {
  uint word = uint(seed) * 131u;
  return starPlace(int(n), chance(uvec4(uint(n), 1u, word, 5u)), 1.0, word);
}`)
    let sent = { u_clusterKinds: [...population.kinds], u_clusterMore: [...population.more], u_clusterLight: [stars, population.ranks, 1, 0], u_clusterCrowd: [0, 0] }
    return (n, seed, gives) => {
      const got = run({ n, seed }, '', gives, sent)
      sent = {}
      return got
    }
  }
  const kind = ['lawStar(n, seed).x', 'lawStar(n, seed).y']
  const place = ['lawPlace(n, seed).x', 'lawPlace(n, seed).y', 'lawPlace(n, seed).z']
  const laid = (age, metals, stars, depth, stragglers = 0, concentration = 1.7) => {
    const { population, bins } = C.createClusterFrame()
    C.layPopulation(population, bins, age, metals, stars, depth, 1, stragglers, concentration)
    return { population, bins }
  }

  law('A star cluster\'s stars stand on the sky as King\'s law counts them from the middle to the edge, half of them within the circle that Cluster Size draws', t => {
    const stars = 9000
    for (const concentration of [0.75, 1.7, 2.5]) {
      const draw = shapes(laid(12500, 0.02, stars, 3, 0, concentration).population, stars)
      const out = []
      for (let n = 0; n < stars; n++) {
        const [x, y, z] = draw(n, 3, place)
        // One star seen from three sides stands for three
        out.push(Math.hypot(x, y), Math.hypot(y, z), Math.hypot(z, x))
      }
      // King 1962, equation 14, the core the unit, summed over its rings
      const edge = 10 ** concentration
      const steps = 40000
      const ring = i => {
        const r = Math.sinh((i + 0.5) / steps * Math.asinh(edge))
        return (1 / Math.hypot(1, r) - 1 / Math.hypot(1, edge)) ** 2 * r * Math.cosh((i + 0.5) / steps * Math.asinh(edge))
      }
      let whole = 0
      for (let i = 0; i < steps; i++) whole += ring(i)
      const within = far => {
        let sum = 0
        for (let i = 0; i < steps && Math.sinh((i + 0.5) / steps * Math.asinh(edge)) < far; i++) sum += ring(i)
        return sum / whole
      }
      let [low, high] = [0, edge]
      for (let i = 0; i < 40; i++) {
        const middle = 0.5 * (low + high)
        if (within(middle) < 0.5) low = middle
        else high = middle
      }
      for (const r of [0.25, 0.5, 1, 2, 4]) {
        // 3 sigma of the count, a star's three sides counted as one and a half stars
        const share = within(r * low)
        t.near(`Core to Edge ${concentration}: the share of the stars within ${r} of that circle`, out.filter(far => far < r).length / out.length, share, 3 * Math.sqrt(share * (1 - share) / (1.5 * stars)) + 0.002)
      }
    }
  })

  law('A star cluster holds as many stars of each brightness as nature makes of the masses that shine so', t => {
    // Kroupa's count of stars born above a mass and the measured main sequence's light (Pecaut and Mamajek 2013):
    // class, mass in Suns, absolute magnitude, at an age when none of them has left the sequence or is on its way off
    const above = mass => (mass > 0.5 ? 0 : 2 * (mass ** -0.3 - 0.5 ** -0.3) / 0.3) + (Math.max(mass, 0.5) ** -1.3 - turnoff ** -1.3) / 1.3
    const stars = 100000
    const { population, bins } = laid(600, 1, stars, 40)
    const turnoff = population.turnoff
    const draw = shapes(population, stars)
    const faintest = Math.min(...bins.light)
    // The stars are drawn by their rank: every 40th tells how many are brighter than each class
    const seen = []
    for (let n = 0; n < stars; n += 40) seen.push(4.8 - 2.5 * (faintest + Math.log10(draw(n, 1, kind)[0])))
    const lost = stars / above(0.08)
    for (const [name, mass, magnitude] of [['F0', 1.61, 2.57], ['F5', 1.33, 3.37], ['G2', 1, 4.8], ['K0', 0.88, 5.78], ['K5', 0.7, 7.28], ['M0', 0.57, 8.8]]) {
      t.within(`600 million years old: the stars brighter than an ${name} dwarf, of ${stars}`, 40 * seen.filter(bright => bright < magnitude).length, above(mass) * lost, 0.12)
    }
    t.near('the mass that leaves the sequence at the Sun\'s ten thousand million years, Suns', C.turnoffMass(10000, 1), 1, 0.03)
    // The giants of the Hyades, some 625 million years old, stand at 4 850 to 4 960 K
    const hyades = laid(625, 1.4, stars, 40)
    const giants = [...hyades.bins.kelvin].filter((_, i) => hyades.bins.mass[i] >= hyades.population.turnoff)
    t.near('625 million years old, as the Hyades: the coolest giant, kelvins', Math.min(...giants), 4900, 150)
    // Time on the horizontal branch over that of the giants above it, by the counts of fifteen globular clusters
    // (Buzzoni and others 1983: 1.15 to a tenth or so)
    const old = shapes(laid(12500, 0.02, 40000, 3).population, 40000)
    let [branch, higher] = [0, 0]
    let level = 0
    const kinds = Array.from({ length: 2400 }, (_, n) => old(n, 2, kind))
    for (const [light, kelvin] of kinds) if (kelvin > 6700) level = Math.max(level, light)
    for (const [light, kelvin] of kinds) {
      if (kelvin > 6700 && light > 0.15 * level) branch++
      else if (light > level) higher++
    }
    t.near('12 500 million years old: stars of the horizontal branch for each brighter giant', branch / higher, 1.15, 0.25)
  })

  law('A star cluster\'s circle of half its stars is as wide on the picture as Cluster Size says, from the resting camera', t => {
    const { scene, input } = sceneOf(m, { fieldEnabled: false, cluster: 1, clusterSize: 40, blackHoleFollowing: false, cameraFloat: 0, cameraYaw: 0, cameraPitch: 0 })
    scene.advance(1 / 60, input)
    const { view, focal } = scene.frame.cluster
    t.near('Cluster Size 40: across, CSS pixels of a 1080p frame', 2 * focal / Math.hypot(view[0], view[1], view[2]), 0.4 * 1080, 0.01)
  })

  law('However near or far a star cluster is seen, the light of the stars that show one by one and of the glow under them is all its stars\' light, and the fainter ones are as many as nature makes', t => {
    // The Pleiades' stars, down to the least that burns hydrogen
    const stars = 260
    const { population: p } = laid(110, 1, stars, 9.5, 0, 0.75)
    const above = mass => (mass > 0.5 ? 0 : 2 * (mass ** -0.3 - 0.5 ** -0.3) / 0.3) + (Math.max(mass, 0.5) ** -1.3 - p.turnoff ** -1.3) / 1.3
    // A star of 5 Suns leaves the sequence at an absolute magnitude of some -1 to -1.7: 9.5 under it lie a K5 dwarf's
    // 7.28 of 0.7 Suns and an M0's 8.8 of 0.57 (Pecaut and Mamajek 2013), one to either side
    t.below('stars there are for one down to Depth, under the births over 0.08 Suns for one over 0.7', p.count / stars, above(0.08) / above(0.7))
    t.above('and over those for one over 0.57', p.count / stars, above(0.08) / above(0.57))
    const draw = shapes(p, stars)
    const light = Array.from({ length: p.count }, (_, n) => draw(n, 5, kind)[0])
    const all = stars * p.mean * (1 + p.unseen)
    for (const least of [0.003, 0.03, 0.3, 3, 30, 300]) {
      const at = Math.min(Math.max((Math.log(least) - p.low) * p.span, 0), KINDS - 1)
      const j = Math.min(Math.floor(at), KINDS - 2)
      const glow = p.more[4 * j + 2] + (p.more[4 * j + 6] - p.more[4 * j + 2]) * (at - j)
      const drawn = light.reduce((sum, one) => sum + one * C.shownOf(one / least), 0)
      t.near(`the least light seen ${least} of Depth's last star: both over all`, drawn / all + glow, 1, 0.12)
    }
  })

  law('The sheets a cluster\'s dust lies in face every way alike, and a ray meets as much dust in them from any side as if it were spread evenly', t => {
    const run = readGlsl(`uniform vec4 u_clusterCloud;
#define u_clusterCloud_reach u_clusterCloud.y
#define u_clusterCloud_from u_clusterCloud.w
${m.star_cluster_shaders.CLUSTER_SHEETS_GLSL.replace(/\/\/.*/g, '')}
float lawLevel (float x, float y, float z) { return sheetAt(vec3(x, y, z)); }
float lawDust (float level) { return sheeted(level); }`)
    let from = 0
    const level = p => run({ x: p[0], y: p[1], z: p[2] }, '', ['lawLevel(x, y, z)'], { u_clusterCloud: [1, 1, 1, from] })[0]
    const dust = at => run({ at }, '', ['lawDust(at)'], {})[0]
    // Sheets' area facing each axis: the square of the levels' slope along it, over that of all three, weighed by the
    // slope, since a place holds as many sheets as the levels climb there
    const faces = [0, 0, 0]
    let area = 0
    const met = [0, 0, 0]
    let rays = 0
    const near = 1e-3
    for (from = 0; from < 12; from++) {
      for (let i = 0; i < 60; i++) {
        const p = [0.37, 0.61, 0.83].map((step, axis) => 3 * (((i + 1) * step * (axis + 1) + 0.19 * from) % 1) - 1.5)
        const slope = [0, 1, 2].map(axis => (level(p.map((x, on) => x + (on === axis ? near : 0))) - level(p)) / near)
        const long = Math.hypot(...slope)
        slope.forEach((part, axis) => { faces[axis] += part * part / long })
        area += long
      }
      // Dust on a way of 3 units along each axis, in the march's own half steps, over the way
      for (let i = 0; i < 6; i++, rays++) {
        for (let axis = 0; axis < 3; axis++) {
          const at = far => [0, 1, 2].map(on => (on === axis ? far : 2 * (((i + 1) * (on ? 0.62 : 0.38) + 0.27 * from) % 1) - 1))
          let under = level(at(-1.5))
          for (let k = 1; k <= 20; k++) {
            const over = level(at(-1.5 + 0.15 * k))
            const climbs = Math.abs(over - under) < 1e-3 ? 1e-3 : over - under
            met[axis] += (dust(under + climbs) - dust(under)) / climbs / 20
            under = over
          }
        }
      }
    }
    for (const [axis, name] of ['across', 'down', 'toward the resting camera'].entries()) {
      t.near(`the sheets' area that faces ${name}, a third of it all`, faces[axis] / area, 1 / 3, 0.1)
      t.near(`the dust a ray ${name} meets, over an even cloud's`, met[axis] / rays, 1, 0.15)
    }
  })
}
