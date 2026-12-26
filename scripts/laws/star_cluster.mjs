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
    let sent = { u_clusterKinds: [...population.kinds], u_clusterMore: [...population.more], u_clusterLight: [stars, (KINDS - 1) / Math.log(1 + stars), 1, 0], u_clusterCrowd: [0, 0] }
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
        // Three deviations of a count of so many, the three sides of a star taken as one and a half stars
        const share = within(r * low)
        t.near(`Core to Edge ${concentration}: the share of the stars within ${r} of that circle`, out.filter(far => far < r).length / out.length, share, 3 * Math.sqrt(share * (1 - share) / (1.5 * stars)) + 0.002)
      }
    }
  })

  law('A star cluster holds as many stars of each brightness as nature makes of the masses that shine so', t => {
    // Kroupa's count of stars born above a mass, and the light of the measured main sequence (Pecaut and Mamajek 2013):
    // a class, its mass in Suns, its absolute magnitude, at an age when none of them has left the sequence or is on its way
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
    // An old cluster's giants: the time a star spends on the horizontal branch over that above it, by the counts of
    // fifteen globular clusters (Buzzoni and others 1983: 1.15 to a tenth or so)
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
}
