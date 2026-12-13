// The flows (src/lib/flows.ts): matter told where to go, on a path of two powers, its fall and its turn. Under
// Gravity Pace the path is the field's own (layPath): its matter on the field's circles drifting in as a thin
// disc's viscosity lets it, or falling from rest at infinity where it does not turn, by Gravity, Pull Falloff,
// Relativity and Far Clock, as the stars and the step move, laid in a table the flow vertex shader reads.
//
// layPath's units are handed over: lengths in the hole's Schwarzschild radii and times in r_s / c (`second` 1), so
// GM is 1/2 and light's speed 1. A flow's radius is the shadow's, SHADOW_RADII of them, as the scene has it.
import { frameOf } from './stand_in.mjs'

const GM = 0.5
// The flow: born twelve of its radii out and falling to one, the new flow's, a disc 6% thick that does not flare,
// at the default Viscosity
const FROM = 12
const TO = 1
const SPREAD = 4
const THICK = 0.06
const ALPHA = 0.1

export default function flows ({ law }, m) {
  const { createFlowSettings, layPath, PATH_TEXELS } = m.flows
  const { createOrbitTuning } = m.orbiters
  const { SHADOW_RADII, PHOTON_SPHERE } = m.units
  // The path laid for the knobs given, read back off its table: the radius row's radii in r_s, the seconds (r_s / c)
  // and radians from the farthest at each
  const lay = ({ gravity = 1, falloff = 2, relativity = 0, farClock = 0, swirl = 1, from = FROM, to = TO, alpha = ALPHA, thick = THICK } = {}) => {
    const flow = createFlowSettings()
    const laid = layPath(flow, from, to, SPREAD, SHADOW_RADII, 1, 1, { ...createOrbitTuning(), gravity, falloff, relativity }, farClock, swirl, alpha, thick, 1)
    const far = flow.track[0]
    const near = flow.track[1]
    const radius = i => SHADOW_RADII * Math.exp(far + i * (near - far) / (PATH_TEXELS - 1))
    return { laid, flow, radius, time: i => flow.path[i * 4], turn: i => flow.path[i * 4 + 1] }
  }
  // The rate the path turns at and the speed it moves in at, between the radius row's texels `i` and `i + 1`, at
  // the radius between them
  const between = (path, i) => {
    const r = Math.sqrt(path.radius(i) * path.radius(i + 1))
    const time = path.time(i + 1) - path.time(i)
    return { r, turn: (path.turn(i + 1) - path.turn(i)) / time, fall: (path.radius(i) - path.radius(i + 1)) / time }
  }
  // The radius row's texel nearest a radius `r` in r_s
  const texelAt = (path, r) => {
    let best = 0
    for (let i = 0; i < PATH_TEXELS - 1; i++) if (Math.abs(path.radius(i) - r) < Math.abs(path.radius(best) - r)) best = i
    return best
  }
  // Three radii outside the last stable circle, in r_s
  const RADII = [4, 8, 20]

  law('A flow at Gravity Pace 1 turns at the field\'s circle\'s rate at every radius: sqrt(GM / r^3) at Relativity and Far Clock both 0 or both 1, and by its own clock, sqrt(GM / r^3) / sqrt(1 - 1.5 r_s / r), at Relativity 1 and Far Clock 0 (E10)', t => {
    for (const [relativity, farClock] of [[0, 0], [1, 1], [1, 0]]) {
      const path = lay({ relativity, farClock })
      t.is(`at Relativity ${relativity} and Far Clock ${farClock}, a path stands`, path.laid, true)
      for (const r of RADII) {
        const { r: at, turn } = between(path, texelAt(path, r))
        const kepler = Math.sqrt(GM / at ** 3)
        t.within(`its turn at ${at.toFixed(2)} r_s, radians per r_s / c`, turn, relativity === 1 && farClock === 0 ? kepler / Math.sqrt(1 - 1.5 / at) : kepler, 0.01)
      }
    }
  })

  law('A flow that turns drifts in as a thin disc does: at 3/2 alpha (H / R)^2 of its circle\'s speed over 1 - sqrt(r_in / r), r_in its inner edge, the photon sphere at Newton\'s knobs; its turns on the way in grow as alpha and the thickness squared fall', t => {
    const path = lay()
    for (const r of RADII) {
      const { r: at, fall } = between(path, texelAt(path, r))
      const circling = Math.sqrt(GM / at)
      t.within(`its speed in at ${at.toFixed(2)} r_s, c`, fall, 1.5 * ALPHA * THICK ** 2 * circling / (1 - Math.sqrt(PHOTON_SPHERE / at)), 0.01)
    }
    const thinner = lay({ alpha: ALPHA / 2 })
    const last = PATH_TEXELS - 1
    t.within('at half the viscosity, twice the radians to the photon sphere', thinner.turn(last) / path.turn(last), 2, 0.01)
  })

  law('With Relativity a flow that turns keeps the last stable circle\'s angular momentum inside it and plunges: inside 3 r_s it moves in faster than the disc\'s drift ever does, and turns at that L, L / r^2 by its own clock at Far Clock 0', t => {
    const path = lay({ relativity: 1 })
    const held = Math.sqrt(12 * GM * GM)
    const sound = THICK * Math.sqrt(GM / 3) / Math.sqrt(1 - 1.5 / 3)
    for (const r of [2.5, 2]) {
      const { r: at, turn, fall } = between(path, texelAt(path, r))
      t.above(`its speed in at ${at.toFixed(2)} r_s over the speed of sound at the edge`, fall / sound, 1)
      t.within(`its turn there, radians per r_s / c`, turn, held / at ** 2, 0.01)
    }
  })

  law('A flow with Swirl 0 at Gravity Pace 1 has no angular momentum: it falls from rest at infinity at sqrt(2 GM / r) at Newton\'s knobs and at (1 - r_s / r) sqrt(r_s / r) c by a far camera\'s clock with Relativity, and turns not at all; under a pull that falls no faster than 1 / r no path stands', t => {
    for (const [relativity, farClock] of [[0, 0], [1, 1]]) {
      const path = lay({ relativity, farClock, swirl: 0 })
      for (const r of RADII) {
        const { r: at, fall, turn } = between(path, texelAt(path, r))
        t.within(`at Relativity ${relativity} and Far Clock ${farClock}, its speed in at ${at.toFixed(2)} r_s`, fall, farClock ? (1 - 1 / at) * Math.sqrt(1 / at) : Math.sqrt(2 * GM / at), 0.01)
        t.within('its turn', turn, 0, 1e-12)
      }
    }
    t.is('at Pull Falloff 1, no path', lay({ falloff: 1, swirl: 0 }).laid, false)
  })

  law('A life under Gravity Pace is the path\'s seconds from the flow\'s first radius to its last at the band\'s middle, in for a fall and out for a rise; a ring keeps its own', t => {
    const path = lay()
    const from = texelAt(path, FROM * SHADOW_RADII)
    const to = texelAt(path, TO * SHADOW_RADII)
    t.within('the life, r_s / c', path.flow.pace[1], path.time(to) - path.time(from), 0.01)
    t.is('which runs in', path.flow.pace[2], 1)
    t.is('a rise runs out', lay({ from: TO, to: FROM }).flow.pace[2], -1)
    t.is('a ring turns on its circles', lay({ to: FROM }).flow.pace[2], 0)
  })

  law('The scene hands a flow under Gravity Pace the field\'s path round the hole it shows, laid once while its knobs stand, and none at Gravity Pace 0', t => {
    const flow = { flowA: 1, flowAFrom: FROM, flowATo: TO, flowASwirl: 0.3, flowATrail: 0.4, flowGravity: 1 }
    const shown = frameOf(m, flow).flows[0]
    t.within('its share of the place', shown.pace[0], 1, 1e-12)
    t.is('which runs in', shown.pace[2], 1)
    t.above('over a life of seconds', shown.pace[1], 0)
    t.within('from past twelve radii', shown.track[0], Math.log(FROM * (1 + SPREAD / FROM / 2) * 1.1), 1e-6)
    t.within('to the photon sphere, in the flow\'s radii', shown.track[1], Math.log(PHOTON_SPHERE / SHADOW_RADII), 1e-6)
    t.within('at Gravity Pace 0, no share', frameOf(m, { ...flow, flowGravity: 0 }).flows[0].pace[0], 0, 1e-12)
  })
}
