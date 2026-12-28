// What stands at a scene's centre and round it (src/lib/centre.ts, body_layer.ts, bodies.ts): the ball that hides matter, the plane
// that parts what is before it, the order the bodies drawn by passes of their own are laid in, and a galaxy's and a cluster's rays
// past a hole there. That a ball hides what the camera's line of sight meets behind it is earth.mjs's; how the layers lie over each
// other on the picture is judged by stills.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { AT_REST, frameOf, sceneOf } from './stand_in.mjs'

const add = (a, b, by = 1) => a.map((v, k) => v + by * b[k])
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const unit = a => a.map(v => v / Math.hypot(...a))

export default function centre ({ law }, m) {
  const { pastBall, NO_SHADOW } = m.centre
  const chances = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

  // Held against the line of sight tried point by point: of two bodies on one line, the ball covers the one behind it
  law('A body of the list goes behind the ball at the centre where the camera\'s line of sight meets the ball first, from afar and from low over it', t => {
    const chance = chances(11)
    for (const [what, middle, radius] of [['from afar', [40, -30, 900], 90], ['from low over it', [0, 1010, 260], 1000]]) {
      const ball = new Float32Array([...middle, radius])
      const met = at => {
        for (let step = 1; step < 3000; step++) if (Math.hypot(...at.map((v, k) => v * step / 3000 - middle[k])) < radius) return true
        return false
      }
      let [tried, hidden, wrong] = [0, 0, 0]
      while (tried < 300) {
        const at = middle.map(v => v + 3 * radius * (chance() - 0.5))
        // A place in the ball's cone but outside the ball: elsewhere neither covers the other
        const away = Math.hypot(...middle)
        const seen = dot(unit(at), middle)
        if (Math.hypot(...add(at, middle, -1)) < 1.001 * radius || seen < 1.0001 * Math.sqrt(away * away - radius * radius)) continue
        tried++
        const behind = met(at)
        if (behind) hidden++
        if (pastBall(ball, at[0] / 7, at[1] / 7, at[2] / 7, 7) !== behind) wrong++
      }
      t.is(`${what}: places told otherwise, of 300`, wrong, 0)
      t.above(`${what}: of them hidden`, hidden, 60)
    }
    t.is('with nothing there no place is behind it', pastBall(new Float32Array(8), 0, 0, 5, 1), false)
  })

  law('The ball that hides matter is as wide as the Sun and the fireball are drawn, and none once the fireball is clear; matter with no hole is parted there, and stays as it was where nothing stands', t => {
    const still = { ...AT_REST, blackHoleSize: 0, fieldEnabled: true, numParticles: 50 }
    const width = 1920
    // The half width of the ball's edge on the picture, CSS pixels: the camera stands straight before it
    const edge = ({ step }) => step.ball[3] / Math.sqrt(step.ball[2] ** 2 - step.ball[3] ** 2) * step.focal
    for (const sunSize of [10, 70, 180]) {
      const frame = frameOf(m, { ...still, sun: 1, sunSize })
      t.within(`the Sun of Size ${sunSize}: half its width, CSS pixels`, edge(frame), sunSize / 200 * 1080, 1e-5)
      t.within('and the plane matter is parted at stands at its edge', frame.step.frontAway, frame.step.focal * (1 - (frame.step.ball[3] / frame.step.ball[2]) ** 2), 1e-5)
    }
    const star = frameOf(m, { ...still, supernova: 1, star: 1, starRadiusStart: 0.2, starRadiusGrowth: 0 })
    t.within('the star before its blast: its radius over the short side', star.step.ball[3] * star.step.focal / star.step.holeDepth / 1080, 0.2, 1e-5)
    const burnt = frameOf(m, { ...still, supernova: 1, blast: 1.2, supernovaSize: 0.45 })
    const { reach, photosphere, edge: free } = burnt.supernova.frame
    t.within('the fireball: its photosphere', burnt.step.ball[3] * burnt.step.focal / burnt.step.holeDepth / 1080, photosphere * free * reach, 1e-5)
    const old = frameOf(m, { ...still, supernova: 1, blast: 10 })
    t.is('a remnant hides nothing', old.step.ball[3], 0)
    t.within('and parts matter at its middle', old.step.frontAway, width / 2, 1e-6)
    t.is('with nothing there no matter is parted', frameOf(m, still).step.frontAway, 0)
    const hole = frameOf(m, { ...still, blackHoleSize: 4, sun: 1, sunSize: 20 })
    t.above('a hole there parts matter by its own shadow', hole.step.holeSeen, 100 * NO_SHADOW)
  })

  // The passes' own calls on a stand-in of the context, in their order, each body known by a uniform its pass alone sends
  law('A frame lays every body it shows, the farthest first: a neighbour star under a blast from one side and over it from the other, the nearer of a galaxy and a cluster over the other', t => {
    const SENT = { blast: 'u_snPlace', neighbour: 'u_dnBody', sun: 'u_sunStar', galaxy: 'u_galaxyCurve', cluster: 'u_clusterCurve' }
    const laid = settings => {
      const calls = []
      const { scene, input } = sceneOf(m, { ...AT_REST, fieldEnabled: false, ...settings }, { calls })
      scene.advance(1 / 60, input)
      const first = Object.entries(SENT).map(([name, sent]) => [name, calls.findIndex(([, [at]]) => at?.name === sent)])
      return first.filter(([, at]) => at >= 0).sort((a, b) => a[1] - b[1]).map(([name]) => name).join(', ')
    }
    const pair = { supernova: 1, blast: 2.9, supernovaSize: 0.1, blackHoleSize: 3, blackHoleSpin: 0, starSystem: neighbourAt(0) }
    const orders = new Set([0, 90, 180, -90].map(phase => laid({ ...pair, starSystem: neighbourAt(phase), cameraPitch: 80 })))
    t.is('the neighbour round its orbit, each order there is', [...orders].sort().join(' | '), 'blast, neighbour | neighbour, blast')
    t.is('the neighbour that is the nearer', laid({ ...pair, starSystem: neighbourAt(nearPhase(m, pair)), cameraPitch: 80 }), 'blast, neighbour')
    const wide = { blackHoleSize: 0, galaxy: 1, galaxySize: 20, cluster: 1, clusterStars: 500 }
    t.is('a galaxy beyond a cluster', laid({ ...wide, galaxyAway: 80 }), 'galaxy, cluster')
    t.is('and before it', laid({ ...wide, galaxyAway: -80 }), 'cluster, galaxy')
    t.is('all in one frame', laid({ ...pair, sun: 1, sunSize: 5, galaxy: 1, galaxyAway: 400, cluster: 1, clusterStars: 500 }).split(', ').sort().join(', '), 'blast, cluster, galaxy, neighbour, sun')
  })

  // Light's own turn past a still hole, 2 of the integral of du / sqrt(1 / b^2 - u^2 + r_s u^3) from 0 to the closest approach, less pi,
  // by the angle whose cosine takes the root's end out of it
  const bend = b => {
    let [low, high] = [0, 2 / 3]
    for (let k = 0; k < 80; k++) {
      const u = 0.5 * (low + high)
      if (1 / (b * b) - u * u + u ** 3 > 0) low = u; else high = u
    }
    const top = low
    const parts = 4000
    let sum = 0
    for (let k = 0; k < parts; k++) {
      const a = Math.PI / 2 * (k + 0.5) / parts
      const u = top * Math.sin(a)
      sum += top * Math.cos(a) / Math.sqrt(Math.max(1 / (b * b) - u * u + u ** 3, 1e-300)) * Math.PI / 2 / parts
    }
    return 2 * sum - Math.PI
  }

  law('A galaxy\'s ray past a hole turns as light does from two shadow radii out, to a fortieth, and a star behind it is seen on the ray that comes from it', t => {
    const { PARTED_GLSL } = m.galaxy_shaders
    const turned = readGlsl(cutFunction(PARTED_GLSL, 'turnedPast', ['near', 'm']).text)
    const SHADOW = 1.5 * Math.sqrt(3)
    for (const [radii, bar] of [[30, 1e-3], [10, 2e-3], [4, 2e-3], [2, 0.025], [1.5, 0.08]]) {
      const b = radii * SHADOW
      const [angle] = turned({}, '', [`turnedPast(${(1 / b).toFixed(9)})`])
      t.within(`the turn ${radii} shadow radii off, radians`, angle, bend(b), bar)
    }
    // The star's image, sent back along the ray it is seen on: how far from the star that ray passes, over the star's own way aside
    const GLSL = ['turnedPast', 'pastCentre', 'seenPast'].map(name => cutFunction(PARTED_GLSL, name).text).join('\n')
    const run = readGlsl(GLSL, CARD)
    const vec = v => `vec3(${v.map(c => c.toFixed(6)).join(', ')})`
    let widest = 0
    let faintest = Infinity
    const chance = chances(5)
    for (let k = 0; k < 40; k++) {
      const [far, r] = [100 + 100 * chance(), 0.02]
      const eye = [0.3, -0.2, -100]
      const star = [6 * (chance() - 0.5), 6 * (chance() - 0.5), far - 100]
      if (Math.hypot(star[0], star[1]) < 0.4) continue
      const seen = run({}, `float swells = 1.0; vec3 seen = seenPast(${vec(eye)}, ${vec(add(star, eye, -1))}, vec4(vec3(0.0), ${r}), swells);
        vec3 eye = ${vec(eye)}; vec3 way = normalize(seen); float past = pastCentre(eye, way, vec4(vec3(0.0), ${r}));`,
      ['eye.x', 'eye.y', 'eye.z', 'way.x', 'way.y', 'way.z', 'past', 'swells'])
      const from = seen.slice(0, 3)
      const way = seen.slice(3, 6)
      const to = add(star, from, -1)
      const miss = Math.hypot(...add(to, way, -dot(to, way)))
      widest = Math.max(widest, miss / Math.hypot(star[0], star[1]))
      faintest = Math.min(faintest, seen[7])
    }
    t.below('the widest miss of a star\'s ray, over its way aside', widest, 0.01)
    t.above('the least a star is brightened by', faintest, 0.999)
  })

  law('The matter front bends the sky at its edge as the near camera sees a ball: where the ray grazes it, wherever the blast stands on the picture', t => {
    const text = m.composite_show.FRONT_MISS_GLSL
    const run = readGlsl(text.replace('float frontMiss', 'uniform vec4 u_frontSight;\n  float frontMiss').replaceAll('u_frontSight_centre', 'u_frontSight.xy').replace('u_frontSight_away2', 'u_frontSight.z').replace('u_frontSight_focal2', 'u_frontSight.w'), CARD)
    const [focal, ratio] = [960, 1.5]
    for (const [x, y, radius] of [[0, 0, 270], [0, 0, 540], [400, -200, 300]]) {
      const middle = [x, y, focal]
      const away = Math.hypot(...middle)
      const ahead = unit(middle)
      const aside = unit([ahead[2], 0, -ahead[0]])
      const up = [ahead[1] * aside[2] - ahead[2] * aside[1], ahead[2] * aside[0] - ahead[0] * aside[2], ahead[0] * aside[1] - ahead[1] * aside[0]]
      const lean = Math.asin(radius / away)
      for (const turn of [0, 1.3, 2.9, 4.4]) {
        const way = ahead.map((v, k) => v * Math.cos(lean) + Math.sin(lean) * (aside[k] * Math.cos(turn) + up[k] * Math.sin(turn)))
        const offset = [way[0] / way[2] * focal - x, way[1] / way[2] * focal - y].map(v => v * ratio)
        const [miss] = run({}, '', [`frontMiss(vec2(${offset.map(v => v.toFixed(4)).join(', ')}))`], { u_frontSight: [x * ratio, y * ratio, away * away * ratio * ratio, focal * focal * ratio * ratio] })
        t.within(`a ball of ${radius} at ${x}, ${y}, its edge ${turn} round`, miss, radius * ratio, 1e-4)
      }
    }
  })
}

// The neighbour's place on its orbit nearest the camera, by its own axes as the scene lays them
function nearPhase (m, pair) {
  let best = 0
  let least = Infinity
  for (let phase = -180; phase < 180; phase += 30) {
    const [{ turn }] = frameOf(m, { ...AT_REST, fieldEnabled: false, ...pair, starSystem: neighbourAt(phase), cameraPitch: 80 }, { frames: 1 }).system.donors.each
    if (turn[2] < least) [best, least] = [phase, turn[2]]
  }
  return best

  // The composite's variant is the sum of what a frame shows, so a part left out of the sum is left out of the picture. How many samplers
  // each reads, `lab.mjs shaders` counts on the card
  law('No body of the layers puts out the traced disc or a moving pair\'s echo: the composite\'s variant beside them holds every part the frame shows, whatever stands beside', t => {
    const { compositeVariant } = m.particle_renderer
    const { compositeVariantSource } = m.composite_shader
    const PARTS = { layers: 'SUPERNOVA', disc: 'TRACED_DISC', echo: 'BLAST_ECHO', moving: 'ECHO_MOVING', kerr: 'SPUN', telescope: 'TELESCOPE' }
    let wrong = ''
    for (let sum = 0; sum < 64; sum++) {
      const shows = Object.fromEntries(Object.keys(PARTS).map((part, bit) => [part, (sum >> bit & 1) > 0]))
      const text = compositeVariantSource(compositeVariant(shows.telescope, false, shows.layers, shows.disc, shows.echo, shows.moving, shows.kerr))
      for (const [part, name] of Object.entries(PARTS)) {
        // A pair's motion is the echo's own
        const asked = shows[part] && (part !== 'moving' || shows.echo)
        if (text.includes(`#define ${name}\n`) !== asked) wrong ||= `${name} of ${JSON.stringify(shows)}`
      }
    }
    t.is('the first part told otherwise', wrong, '')
    // And a film waits for that variant: a galaxy round a pair that turns, a blast's dust between, a disc round the main hole
    const { settingsPrograms } = m.scene_programs
    const settings = { ...m.particle_store.useParticleStore.getState(), companionSize: 0.7, companionDistance: 8, blast: 0.4, dustDepth: 2, sun: 1, flowA: 1, flowTrace: 1 }
    t.is('whether a film of a near star, a traced disc and a moving pair\'s echo waits for the one that holds all', settingsPrograms(settings).variants.includes(compositeVariant(false, false, true, true, true, true, true)), true)
  })
}

// A neighbour star that feeds the hole from 14 of its radii off
function neighbourAt (phase) {
  return JSON.stringify([{ name: 'Neighbour', face: 'donor', mass: 0.7, radius: 6, closest: 14, phase, heat: 4100 }])
}
