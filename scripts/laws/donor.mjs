// A close pair's neighbour and the gas it loses (src/lib/donor.ts, donor_glsl.ts), each held to a law it shares no line
// with: Eggleton's width of a star that spills over, the stream followed in a frame that does not turn, light's sweep past
// a mass as an integral. What the noise draws stands outside these laws: a still judges it.
import { AT_REST, frameOf } from './stand_in.mjs'
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

// Neighbours of a tenth of a sun, one and four beside a neutron star of 1.4, and the ends of what a pair is
const RATIOS = [0.02, 0.0714, 0.714, 2.86, 20]
const GM = 0.5
const NEIGHBOUR = { name: 'Neighbour', face: 'donor', mass: 0.7, radius: 40, closest: 14, heat: 4100 }

export default function donor ({ law }, m) {
  const { firstPoint, lobeShare, rocheWell, createDonorFrame, layDonorShape, streamPath, PATH_POINTS } = m.donor
  const { SHADOW_RADII } = m.units
  const { starSystemText } = m.star_system
  const length = v => Math.hypot(...v)

  // Of the surface of the potential `level`, the radius of a ball as large, summed by its reach along rays from its middle
  const ballOf = (level, m2, first) => {
    let volume = 0
    const [up, round] = [40, 80]
    for (let i = 0; i < up; i++) {
      const z = (2 * (i + 0.5)) / up - 1
      for (let j = 0; j < round; j++) {
        const turn = (2 * Math.PI * (j + 0.5)) / round
        const x = Math.sqrt(1 - z * z) * Math.cos(turn)
        const y = Math.sqrt(1 - z * z) * Math.sin(turn)
        let [low, high] = [0, 1 - first]
        for (let k = 0; k < 40; k++) {
          const reach = (low + high) / 2
          if (rocheWell(1 + reach * x, reach * y, reach * z, m2) > level) low = reach
          else high = reach
        }
        volume += low ** 3 / 3 * (4 * Math.PI) / (up * round)
      }
    }
    return Math.cbrt(3 * volume / (4 * Math.PI))
  }

  // Eggleton (1983), good to 1%, by which the list holds a neighbour in its lobe, against the lobe's volume; and the drop drawn
  law('A neighbour that spills over is as large as Eggleton\'s lobe, from a fiftieth of the fed body\'s mass to 20 times it, and one that fills less of it is drawn as large as it is', t => {
    for (const ratio of RATIOS) {
      const m2 = ratio / (1 + ratio)
      const first = firstPoint(ratio)
      const lobe = lobeShare(ratio)
      t.near(`its radius over the lobe's at ${ratio} of the body's mass`, ballOf(rocheWell(first, 0, 0, m2), m2, first) / lobe, 1, 0.012)
      const frame = createDonorFrame()
      for (const fill of [1, 0.985, 0.7, 0.31]) {
        layDonorShape(ratio, fill, frame)
        t.near(`the drop drawn over its own radius, ${fill} of the lobe at ${ratio}`, ballOf(frame.level, m2, first) / (lobe * fill), 1, 0.015)
      }
    }
  })

  // The neighbour's tip is where the stream sets out: its surface's end on the line between the two, as the march finds it, against
  // the stream's own nozzle, 0.013 of the distance wide either way
  law('The drop and its stream meet at the tip, from a fiftieth of the fed body\'s mass to 20 times it', t => {
    const run = readGlsl(['well', 'slope', 'outside'].map(name => cutFunction(m.donor_glsl.donorFragment, name).text).join('\n'))
    const frame = createDonorFrame()
    for (const ratio of RATIOS) {
      const tipOf = fill => {
        layDonorShape(ratio, fill, frame)
        const uniforms = { u_dnPair: [frame.share, frame.first, frame.level, frame.pole], u_dnLaid: [0, 0, 0, frame.reach] }
        let [low, high] = [frame.first - 0.05, 1]
        for (let k = 0; k < 30; k++) {
          const x = (low + high) / 2
          const [gap] = run({ x, first: frame.first }, 'vec3 p = vec3(x, 0.0, 0.0);', ['outside(p, length(slope(p)), first - x)'], uniforms)
          if (gap > 1e-4) low = x
          else high = x
        }
        return high - frame.first
      }
      t.below(`its tip off the first point, in the distance between the two, at ${ratio}`, Math.abs(tipOf(1)), 0.006)
      t.is(`the stream's way from there at ${ratio}`, frame.path[0], 0)
      t.above(`the tip of one that fills nine tenths of its lobe at ${ratio}`, tipOf(0.9), 0.013)
      // Behind it nothing of the pair's outer saddle is its: from its far end on, the march finds itself outside
      layDonorShape(ratio, 1, frame)
      const behind = [0.01, 0.03, 0.1, 0.3].map(way => run({ x: 1 + frame.reach + way, first: frame.first }, 'vec3 p = vec3(x, 0.0, 0.0);', ['outside(p, length(slope(p)), first - x)'], { u_dnPair: [frame.share, frame.first, frame.level, frame.pole], u_dnLaid: [0, 0, 0, frame.reach] })[0] / way)
      t.above(`how far out the march has itself behind it, over how far it is, at ${ratio}`, Math.min(...behind), 0.99)
    }
  })

  law('A neighbour star is a row of the list: as large as the smaller of its Radius and its lobe, which goes with the distance on an ellipse, so it feeds as the two are near, and one with no one to feed is a star as any other', t => {
    const { createStarSystem, createSystemHoles, stepStarSystem, fedBy } = m.system_motion
    const tuning = m.orbiters.createOrbitTuning(m.particle_store.useParticleStore.getState())
    const flown = (list, { mass = 1, elapsed = 0 } = {}) => {
      const system = createStarSystem()
      const holes = createSystemHoles()
      holes.masses[0] = mass
      stepStarSystem(system, starSystemText(list), 0, 1, 0, holes, tuning, [0, 0, 0])
      if (elapsed > 0) stepStarSystem(system, starSystemText(list), elapsed, 1e3, 0, holes, tuning, [0, 0, 0])
      return system
    }
    const wide = flown([NEIGHBOUR])
    t.near('one of a wide Radius, over its lobe', wide.radius[0] / (lobeShare(0.7) * 14 * SHADOW_RADII), 1, 1e-6)
    t.near('one of a narrow Radius keeps it', flown([{ ...NEIGHBOUR, radius: 2 }]).radius[0], 2 * SHADOW_RADII, 1e-12)
    t.near('and the same star with a plain face', flown([{ ...NEIGHBOUR, radius: 2, face: 'plain' }]).radius[0], 2 * SHADOW_RADII, 1e-12)
    // Half a turn on, by Kepler's time of it, on an ellipse whose lobe holds it at its nearest alone
    const swings = { ...NEIGHBOUR, eccentricity: 0.4, radius: 6 }
    const near = 14 * SHADOW_RADII
    const half = Math.PI * Math.sqrt((near / 0.6) ** 3 / (GM * 1.7))
    t.below('one on an ellipse at its nearest, over its Radius', flown([swings]).radius[0] / (6 * SHADOW_RADII), 0.95)
    t.near('and at its farthest', flown([swings], { elapsed: half }).radius[0], 6 * SHADOW_RADII, 1e-9)
    t.is('whom it feeds round a hole', fedBy(wide, 0), m.donor.FEEDS_CENTRE)
    const two = [{ name: 'Dwarf', mass: 1, radius: 0.5 }, { ...NEIGHBOUR, round: 'Dwarf' }]
    t.is('round the first body of a list with no hole', fedBy(flown(two, { mass: 0 }), 1), 0)
    t.is('and round one of its bodies', fedBy(flown([{ name: 'Other', mass: 0.1, closest: 300 }, ...two.map((body, i) => i === 0 ? { ...body, closest: 90 } : { ...body, closest: 4 })]), 2), 1)
    t.is('alone at the centre', fedBy(flown([NEIGHBOUR], { mass: 0 }), 0), m.donor.FEEDS_NONE)
    t.is('one that weighs nothing', fedBy(flown([{ ...NEIGHBOUR, mass: 0 }]), 0), m.donor.FEEDS_NONE)
    // The gas of the frame: fed at the nearest, spilled no more at the farthest
    const laid = (settings, frames = 1) => frameOf(m, { ...AT_REST, fieldEnabled: false, blackHoleFollowing: false, blackHoleSize: 2, systemSpeed: 0, ...settings }, { frames }).system.donors
    const [close, off] = [0, 180].map(phase => laid({ starSystem: starSystemText([{ ...swings, phase }]) }).each[0])
    t.is('what it spills at its nearest and at its farthest', `${close.spills} ${off.spills}`, '1 0')
    t.is('and what its disc holds at each', `${close.held} ${off.held}`, '1 1')
    t.near('the disc at the farthest, over its width at the nearest', off.outer * off.apart / (close.outer * close.apart), 1, 1e-3)
    t.is('the pairs of a list with a plain star', laid({ starSystem: starSystemText([{ ...NEIGHBOUR, face: 'plain' }]) }).count, 0)
  })

  // Where the pass draws the pair, against where the list's own images have its bodies, and its plane against the orbit's
  law('A pair is drawn where the list has it: the body fed and the neighbour at their own places, the disc in the plane and the way the two go round, before a hole, a star that stands in for one and a body on its orbit', t => {
    const places = [
      ['a hole', [{ ...NEIGHBOUR, tilt: 50, phase: 70 }], {}, 0],
      ['a neutron star in its place', [{ name: 'Star', face: 'neutron', stead: 'main', radius: 1.4 }, { ...NEIGHBOUR, tilt: 130, node: 40, phase: -60 }], {}, 0],
      ['the first body with no hole', [{ name: 'Dwarf', mass: 1, radius: 0.5, heat: 9000 }, { ...NEIGHBOUR, tilt: 70, phase: 200 - 360 }], { blackHoleSize: 0, gridLatticeUnit: 0.02 }, 1],
      ['a body far from the hole', [{ name: 'Dwarf', mass: 0.5, radius: 0.5, closest: 20, phase: 180, heat: 9000 }, { ...NEIGHBOUR, mass: 0.2, closest: 3, tilt: 20, round: 'Dwarf' }], {}, 1]
    ]
    for (const [what, list, settings, side] of places) {
      const { system, step } = frameOf(m, { ...AT_REST, fieldEnabled: false, blackHoleFollowing: false, blackHoleSize: 2, ...settings, starSystem: starSystemText(list) }, { frames: 3 })
      const { count, each: [pair] } = system.donors
      t.is(`the pairs round ${what}`, count, 1)
      const own = list.length - 1
      const at = [0, 1, 2].map(c => (pair.fed[c] + pair.turn[c]) * pair.apart)
      t.below(`the neighbour round ${what} off its own image, r_s`, length(at.map((value, c) => value - system.images[0].place[own][c])), 1e-4)
      const fed = [...pair.fed].map(value => value * pair.apart)
      const seen = side === 0 ? [(step.holeX - step.vanishX) * step.holeFront / (step.focal * system.unit), (step.holeY - step.vanishY) * step.holeFront / (step.focal * system.unit), step.holeFront / system.unit]
        : [...system.images[0].place[own - 1]]
      t.below(`${what} off its own`, length(fed.map((value, c) => value - seen[c])), 1e-3)
      t.is(`how it is laid round ${what}`, Math.abs(pair.side), side)
      // The orbit's plane as Tilt and Tilt Toward lay it (tiltPlane of companion.ts)
      const plane = new Float64Array(9)
      const { tilt = 0, node = 0 } = list[own]
      m.companion.tiltPlane(tilt, node, plane)
      t.within(`the disc's axis along the orbit's round ${what}`, [0, 1, 2].reduce((sum, c) => sum + pair.turn[6 + c] * plane[6 + c], 0), 1, 2e-3)
    }
  })

  // The three bodies followed by Newton's law from a place that does not move, the star's own path beside the hole's
  law('An orbiting star is turned by the neighbour as by any mass there', t => {
    const { createStarDraw, createStarSystem, createSystemHoles, stepStarSystem } = m.system_motion
    const { createOrbiters, createOrbitTuning, createStarBodies, stepOrbiters } = m.orbiters
    const tuning = { ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitEscape: Infinity, gravityRelativity: 0 }
    const frame = 0.05
    const fly = list => {
      const system = createStarSystem()
      const holes = createSystemHoles()
      holes.masses[0] = 1
      const draw = createStarDraw(system)
      const orbiters = createOrbiters(m.random.createRandom(1))
      const bodies = createStarBodies()
      Object.assign(bodies[0], { mass: 1, radius: 1, taken: 0 })
      const go = elapsed => {
        stepStarSystem(system, starSystemText(list), elapsed, Math.abs(elapsed), 0, holes, tuning, [0, 0, 0])
        stepOrbiters(orbiters, 1, 4, 0, 1, elapsed, SHADOW_RADII, bodies, [1, 0, 0, 0, 1, 0, 0, 0, 1], 1, 1, 1, m.particle_simulation.createPaletteSampler([]), null, tuning, [1, 0, 0, 0, 1, 0], 0, 0, 0, draw)
      }
      go(0)
      const told = () => ({ star: [orbiters.x[0], orbiters.y[0], orbiters.z[0]], speed: [orbiters.vx[0], orbiters.vy[0], orbiters.vz[0]], other: [...system.place.subarray(0, 3)], pace: [...system.speed.subarray(0, 3)] })
      const first = told()
      for (let step = 0; step < 2400; step++) go(frame)
      return { first, last: told() }
    }
    const { first, last } = fly([NEIGHBOUR])
    const pull = (from, to, mass) => {
      const line = to.map((value, c) => value - from[c])
      return line.map(value => GM * mass * value / length(line) ** 3)
    }
    // The hole, the neighbour and the star, from the hole's first place, the hole at rest there
    const state = [[0, 0, 0], first.other, first.star].map(value => [...value])
    const speeds = [[0, 0, 0], first.pace, first.speed].map(value => [...value])
    const pulls = () => [pull(state[0], state[1], 0.7), pull(state[1], state[0], 1), pull(state[2], state[0], 1).map((value, c) => value + pull(state[2], state[1], 0.7)[c])]
    let now = pulls()
    const parts = 24000
    const h = 2400 * frame / parts
    for (let step = 0; step < parts; step++) {
      for (let i = 0; i < 3; i++) for (let c = 0; c < 3; c++) { speeds[i][c] += now[i][c] * h / 2; state[i][c] += speeds[i][c] * h }
      now = pulls()
      for (let i = 0; i < 3; i++) for (let c = 0; c < 3; c++) speeds[i][c] += now[i][c] * h / 2
    }
    const beside = state[2].map((value, c) => value - state[0][c])
    const alone = fly([{ ...NEIGHBOUR, mass: 0 }]).last.star
    const moved = length(alone.map((value, c) => value - last.star[c]))
    t.above('how far it moved the star off the way it goes beside a neighbour of no mass, r_s', moved, 0.3)
    t.below('the star off the three bodies\' own way, as a share of that', length(beside.map((value, c) => value - last.star[c])) / moved, 0.02)
  })

  // No turning frame: the two bodies go round, and a thing let go at the saddle, moving with it, is pulled by each
  // where it then stands. No Coriolis's force and no potential to share
  law('The stream follows what the first point lets go, seen from a frame that does not turn', t => {
    for (const ratio of RATIOS) {
      const m2 = ratio / (1 + ratio)
      const first = firstPoint(ratio)
      const path = streamPath(ratio, new Float32Array(PATH_POINTS))
      const start = first - 2e-3 - m2
      let [x, y, u, v] = [start, 0, -2e-2, start]
      const step = 2e-4
      const pull = (px, py, time) => {
        const [c, s] = [Math.cos(time), Math.sin(time)]
        const [ax, ay, bx, by] = [px + m2 * c, py + m2 * s, px - (1 - m2) * c, py - (1 - m2) * s]
        const [a, b] = [Math.hypot(ax, ay) ** 3, Math.hypot(bx, by) ** 3]
        return [-(1 - m2) * ax / a - m2 * bx / b, -(1 - m2) * ay / a - m2 * by / b]
      }
      let widest = 0
      let next = 1
      for (let i = 0; i < 40000 && next < PATH_POINTS; i++) {
        const time = i * step
        let [fx, fy] = pull(x, y, time)
        u += fx * step / 2
        v += fy * step / 2
        x += u * step
        y += v * step
        ;[fx, fy] = pull(x, y, time + step)
        u += fx * step / 2
        v += fy * step / 2
        const [c, s] = [Math.cos(time + step), Math.sin(time + step)]
        const [ax, ay] = [x * c + y * s + m2, -x * s + y * c]
        if (Math.hypot(ax, ay) > first * (1 - 0.7 * next / (PATH_POINTS - 1))) continue
        widest = Math.max(widest, Math.abs(Math.atan2(ay, ax) - path[next]))
        next++
      }
      // (what a light neighbour lets go turns back a little farther out than the path is kept to)
      t.above(`the points of the path it came to at ${ratio} of the body's mass`, next, PATH_POINTS - 3)
      t.below('the widest gap between the two angles, radians', widest, 0.002)
    }
  })

  // The drop's face is found and shaded by the slope of the potential, and the march steps by it
  law('The slope the neighbour\'s face is lit by is its potential\'s own', t => {
    const frame = createDonorFrame()
    layDonorShape(0.7, 1, frame)
    const uniforms = { u_dnPair: [frame.share, frame.first, frame.level, frame.pole] }
    const run = readGlsl(cutFunction(m.donor_glsl.donorFragment, 'slope', ['x', 'y', 'z']).text)
    let widest = 0
    for (const [x, y, z] of [[0.6, 0.02, 0.01], [0.8, 0.3, 0.1], [1, 0, 0.34], [1.36, -0.05, 0.02], [0.3, 0.2, -0.1]]) {
      const got = run({ x, y, z }, 'vec3 s = slope(vec3(x, y, z));', ['s.x', 's.y', 's.z'], uniforms)
      const h = 1e-5
      const by = [[h, 0, 0], [0, h, 0], [0, 0, h]].map(([a, b, c]) => (rocheWell(x + a, y + b, z + c, frame.share) - rocheWell(x - a, y - b, z - c, frame.share)) / (2 * h))
      widest = Math.max(widest, ...by.map((value, i) => Math.abs(value - got[i])))
    }
    t.below('the widest gap between the slope and the potential\'s differences', widest, 1e-6)
    t.near('the pull at its pole the face is told of, over the slope there', Math.hypot(...run({ x: 1, y: 0, z: m.donor.polarRadius(frame.level, frame.share) }, 'vec3 s = slope(vec3(x, y, z));', ['s.x', 's.y', 's.z'], uniforms)) / frame.pole, 1, 1e-6)
  })

  // The disc's far side stands up behind the body by what its gravity turns the ray: a fall of light's path taken in the
  // march's own steps, 0.14 of the distance each, against the sweep as an integral of du / sqrt(1 / b^2 - u^2 + r_s u^3)
  law('A ray of the march turns by the body as light does', t => {
    const run = readGlsl(cutFunction(m.donor_glsl.donorFragment, 'turned', ['x', 'y', 'z', 'u', 'v', 'w', 'length_', 'whirl']).text)
    const well = 0.0117
    let widest = 0
    for (const [from, lean] of [[0.05, 1.5], [0.07, 1.2], [0.1, 0.9], [0.2, 0.5]]) {
      let [p, go] = [[from, 0, 0], [Math.cos(lean), Math.sin(lean), 0]]
      const whirl = (from * Math.sin(lean)) ** 2
      let [turned, last] = [0, 0]
      while (Math.hypot(...p) < 1) {
        const length = 0.14 * Math.hypot(...p)
        const [x, y, z, u, v, w] = run({ x: p[0], y: p[1], z: p[2], u: go[0], v: go[1], w: go[2], length_: length, whirl },
          'vec3 p = vec3(x, y, z); vec3 go = turned(p, vec3(u, v, w), length_, whirl);', ['p.x', 'p.y', 'p.z', 'go.x', 'go.y', 'go.z'], { u_dnBody: [well, well] })
        go = [u, v, w]
        p = [x + 0.5 * length * u, y + 0.5 * length * v, z + 0.5 * length * w]
        const angle = Math.atan2(p[1], p[0])
        turned += angle - last
        last = angle
      }
      // b by the path's own slope: h over the speed far off, sqrt(1 + r_s h^2 / r^3) less here than there
      const b = Math.sqrt(whirl / (1 - well * whirl / from ** 3))
      const top = 1 / from
      const end = 1 / Math.hypot(...p)
      let sweep = 0
      const parts = 20000
      for (let i = 0; i < parts; i++) {
        const at = end + (top - end) * (i + 0.5) / parts
        sweep += (top - end) / parts / Math.sqrt(1 / (b * b) - at * at + well * at ** 3)
      }
      widest = Math.max(widest, Math.abs(turned - sweep))
    }
    t.below('the widest gap between the march\'s sweep round the body and light\'s, radians', widest, 0.004)
  })
}
