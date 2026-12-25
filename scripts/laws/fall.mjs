// The camera that falls into the hole (src/lib/falling_camera.ts): where each ray it sees comes from, how much bluer its
// light is and where the hole's dark begins, against the photon followed directly back from the camera in the rain's own
// coordinates (Painleve 1921, Gullstrand 1922: ds^2 = -dt^2 + (dr + v dt)^2 + r^2 dphi^2, v = sqrt(r_s / r)), which run
// through the horizon; and against the static camera's sweep outside it, one frame carried into the other.

import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table } from '../mirrors/glsl_run.mjs'

// The photon seen at psi from straight up by the camera falling at r0, followed back by Runge and Kutta's fourth order on
// its Hamiltonian: the angle it swept from far away, null where it comes from inside. What is left of the way past
// `far`, where the hole bends nothing, is a straight line's
function followed (psi, r0) {
  const far = 3e4
  const energy = 1 + Math.sqrt(1 / r0) * Math.cos(psi)
  const spin = r0 * Math.sin(psi)
  const rate = (r, pr) => {
    const v = Math.sqrt(1 / r)
    const w = -energy - v * pr
    return [w * v + pr, w * 0.5 * v / r * pr + spin * spin / r ** 3, spin / (r * r)]
  }
  let r = r0
  let pr = -Math.cos(psi)
  let swept = 0
  for (let n = 0; n < 2e5; n++) {
    const h = -0.004 * r / (1 + Math.abs(pr))
    const a = rate(r, pr)
    const b = rate(r + 0.5 * h * a[0], pr + 0.5 * h * a[1])
    const c = rate(r + 0.5 * h * b[0], pr + 0.5 * h * b[1])
    const d = rate(r + h * c[0], pr + h * c[1])
    r += h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0])
    pr += h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])
    swept -= h / 6 * (a[2] + 2 * b[2] + 2 * c[2] + d[2])
    if (!(r > 0.3 * Math.min(r0, 1))) return null
    if (r > far) return swept + Math.asin(Math.min(spin / energy / r, 1))
  }
  return null
}

// Round a hole that spins: Kerr and Schild's own coordinates, Cartesian and one through both horizons (lengths in M, the
// spin along z), where the light's Hamiltonian is flat space's less 2 H (l . p)^2. The radius, f = 2 H and l at a place
function kerrSchild ([x, y, z], a) {
  const b = x * x + y * y + z * z - a * a
  const r2 = 0.5 * (b + Math.sqrt(b * b + 4 * a * a * z * z))
  const r = Math.sqrt(r2)
  return { r, f: 2 * r * r2 / (r2 * r2 + a * a * z * z), l: [(r * x + a * y) / (r2 + a * a), (r * y - a * x) / (r2 + a * a), z / r] }
}
const plus = (one, two, times) => one.map((value, k) => value + times * two[k])
const dot = (one, two) => one.reduce((sum, value, k) => sum + value * two[k], 0)
const cross = (one, two) => [one[1] * two[2] - one[2] * two[1], one[2] * two[0] - one[0] * two[2], one[0] * two[1] - one[1] * two[0]]

// The photon the camera at `r0`, `theta` and the azimuth `phi` sees along (up, north, east), followed back by Runge and
// Kutta's fourth order: the direction it comes from and its energy there, null where it comes from no sky. The camera's
// legs are laid here from the metric and its velocity alone: north against theta, east the gradient of the azimuth it
// keeps (Doran's, falling) or the turn's own way (hovering), up what is left
function kerrFollowed ({ a, r0, theta, phi, falls }, [up, north, east]) {
  const [s, c, sp, cp] = [Math.sin(theta), Math.cos(theta), Math.sin(phi), Math.cos(phi)]
  const from = [(r0 * cp - a * sp) * s, (r0 * sp + a * cp) * s, r0 * c]
  const here = kerrSchild(from, a)
  const l4 = [1, ...here.l]
  const metric = (one, two) => -one[0] * two[0] + one[1] * two[1] + one[2] * two[2] + one[3] * two[3] + here.f * dot(l4, one) * dot(l4, two)
  const unit = way => way.map(value => value / Math.sqrt(metric(way, way)))
  // A step of r, of theta and of the azimuth
  const byR = [0, s * cp, s * sp, c]
  const byTheta = [0, (r0 * cp - a * sp) * c, (r0 * sp + a * cp) * c, -r0 * s]
  const byPhi = [0, -from[1], from[0], 0]
  const round = r0 * r0 + a * a
  const fall = Math.sqrt(2 * r0 * round)
  let still
  if (falls) {
    // dr = -sqrt(2 r (r^2 + a^2)) / Sigma of its own time, and as much time as leaves it the energy 1 of rest far away
    const pace = -fall / (r0 * r0 + a * a * c * c)
    const moves = plus(byR.map(value => pace * value), byPhi, pace * a / (round + fall))
    const time = [1, 0, 0, 0]
    still = plus(moves, time, (-1 - metric(moves, time)) / metric(time, time))
  } else {
    still = [1 / Math.sqrt(1 - here.f), 0, 0, 0]
  }
  const square = way => plus(way, still, metric(way, still))
  const toNorth = unit(square(byTheta)).map(value => -value)
  let toEast = square(byPhi)
  if (falls) {
    const steps = [byR, byTheta, byPhi].map(way => way.slice(1))
    const size = dot(steps[0], cross(steps[1], steps[2]))
    const slope = plus(cross(steps[0], steps[1]), cross(steps[1], steps[2]), -a / (round + fall)).map(value => value / size)
    const along = here.f * dot(here.l, slope)
    toEast = [along, ...plus(slope, here.l, -along)]
  }
  toEast = unit(toEast)
  let toUp = square(byR)
  toUp = plus(toUp, toNorth, -metric(toUp, toNorth))
  toUp = unit(plus(toUp, toEast, -metric(toUp, toEast)))
  // Its own way is against the look
  const way = plus(plus(plus(still, toUp, -up), toNorth, -north), toEast, -east)
  const along = here.f * dot(l4, way)
  const pt = -way[0] + along
  let p = plus(way.slice(1), here.l, along)
  let q = from
  const rate = (q, p) => {
    const at = place => { const { f, l } = kerrSchild(place, a); const w = dot(l, p) - pt; return [f * w * w, f, l, w] }
    const [, f, l, w] = at(q)
    const pushed = [0, 1, 2].map(k => {
      const h = 1e-5 * (1 + Math.abs(q[k]))
      const beside = side => at(q.map((value, j) => value + (j === k ? side * h : 0)))[0]
      return (beside(1) - beside(-1)) / (4 * h)
    })
    return [plus(p, l, -f * w), pushed]
  }
  const horizon = 1 + Math.sqrt(1 - a * a)
  for (let n = 0; n < 6e4; n++) {
    const { r } = kerrSchild(q, a)
    if (r > 4e4) {
      const [moves] = rate(q, p)
      return { from: moves.map(value => -value / Math.hypot(...moves)), energy: -pt }
    }
    const h = -0.012 * Math.min(r, 2 * Math.abs(r - horizon) + 0.15 * r) / (Math.hypot(...p) + Math.abs(pt))
    const one = rate(q, p)
    const two = rate(plus(q, one[0], h / 2), plus(p, one[1], h / 2))
    const three = rate(plus(q, two[0], h / 2), plus(p, two[1], h / 2))
    const four = rate(plus(q, three[0], h), plus(p, three[1], h))
    const step = k => one[k].map((value, j) => h / 6 * (value + 2 * two[k][j] + 2 * three[k][j] + four[k][j]))
    q = plus(q, step(0), 1)
    p = plus(p, step(1), 1)
    if (!(Math.hypot(...p) < 1e5 * (1 + Math.abs(pt)))) return null
  }
  return null
}

const PLACES = [20, 3, 1.6, 1.5, 1.4, 1, 0.5, 0.1, 0.02]

export default function fall ({ law }, m) {
  const { fallFrame, fallSweep, fallEdge, fallDoublings, fallSeen, heatOfColor, layFall, createFallLaid } = m.falling_camera
  const { SPUN_FRAME, fallSpunAim, fallSpunFrame, fallSpunSky } = m.falling_spin
  const { traceSweep } = m.lens_trace
  const { SHADOW_RADII } = m.units
  // What the camera r away counts a photon by, in free fall and hovering
  const falling = r => { const frame = [0, 0, 0, 0]; fallFrame(frame, 1 / r, true); return frame }
  const hovering = r => { const frame = [0, 0, 0, 0]; fallFrame(frame, 1 / r, false); return frame }

  law('The camera falling into the hole sees each ray come from where the photon followed back from it came from, outside the horizon and inside', t => {
    for (const r of PLACES) {
      const edge = fallEdge(1 / r, falling(r))
      for (const share of [0.05, 0.3, 0.6, 0.9, 0.99]) {
        const psi = share * edge
        t.near(`from ${r} r_s, ${share} of the way to the dark`, fallSweep(Math.sin(psi), Math.cos(psi), 1 / r, falling(r)), followed(psi, r) ?? NaN, 1e-6)
      }
    }
  })

  law('The dark the falling camera sees begins where the photons followed back from it no longer come from the sky', t => {
    for (const r of PLACES) {
      const edge = fallEdge(1 / r, falling(r))
      t.is(`from ${r} r_s a ray a thousandth short of the edge comes from the sky`, followed(edge - 0.001, r) === null ? 1 : 0, 0)
      t.is('and one a thousandth past it does not', followed(edge + 0.001, r) === null ? 1 : 0, 1)
    }
    // At the horizon tan(psi / 2) = b_c; at the middle half of the view
    t.near('its edge at the horizon, 2 atan(b_c)', fallEdge(1, falling(1)), 2 * Math.atan(SHADOW_RADII), 1e-12)
    t.near('its edge at a millionth of r_s, a quarter turn', fallEdge(1e6, falling(1e-6)), Math.PI / 2, 0.003)
  })

  law('Outside the horizon the falling camera sees the static camera\'s sky, carried by its fall', t => {
    for (const r of [20, 3, 2, 1.6]) {
      const v = Math.sqrt(1 / r)
      for (const psi of [0.3, 1, 1.8]) {
        // Special relativity's aberration, the camera at rest seeing the one that falls pass at v
        const still = Math.acos((Math.cos(psi) + v) / (1 + v * Math.cos(psi)))
        // The static sweep of a ray that only climbs out is four points of Gauss's, good to some 2e-5 this near
        t.near(`from ${r} r_s at ${psi} from straight up`, fallSweep(Math.sin(psi), Math.cos(psi), 1 / r, falling(r)), traceSweep(Math.PI - still, 1 / r), 5e-5)
      }
    }
  })

  law('Light falls in after the camera redder from straight up, by its fall and no more: half its frequency at the horizon', t => {
    t.near('its doublings from straight up at the horizon', fallDoublings(1, falling(1)), -1, 1e-12)
    for (const r of [20, 3, 1.6]) {
      // The static camera's climb and the Doppler shift of the fall past it, met one after the other
      const v = Math.sqrt(1 / r)
      for (const psi of [0, 1, 2]) {
        const still = (Math.cos(psi) + v) / (1 + v * Math.cos(psi))
        t.near(`from ${r} r_s at ${psi}`, fallDoublings(Math.cos(psi), falling(r)), Math.log2((1 - v * still) / Math.sqrt(1 - v * v)) - 0.5 * Math.log2(1 - v * v), 1e-9)
      }
    }
  })

  law('The hovering camera sees the static camera\'s sky, down to the horizon, where it closes to a point and no camera hovers', t => {
    // Below the photon sphere too, where the static lens stops: against the falling camera there, carried back to rest
    for (const r of [20, 3, 1.6, 1.4, 1.1, 1.01]) {
      const v = Math.sqrt(1 / r)
      const edge = fallEdge(1 / r, hovering(r))
      for (const share of [0.1, 0.5, 0.95]) {
        const psi = share * edge
        const seen = Math.acos((Math.cos(psi) - v) / (1 - v * Math.cos(psi)))
        t.near(`from ${r} r_s, ${share} of the way to the dark`, fallSweep(Math.sin(psi), Math.cos(psi), 1 / r, hovering(r)), fallSweep(Math.sin(seen), Math.cos(seen), 1 / r, falling(r)), 1e-6)
      }
      if (r >= 1.6) t.near(`its dark from ${r} r_s, the lens's shadow`, Math.PI - edge, m.lens_trace.shadowAngle(1 / r), 1e-12)
      t.near(`all its light bluer by its climb from ${r} r_s`, fallDoublings(0.3, hovering(r)), -0.5 * Math.log2(1 - 1 / r), 1e-12)
    }
    t.near('at the photon sphere the dark is half of all it sees', fallEdge(1 / 1.5, hovering(1.5)), Math.PI / 2, 1e-7)
    t.below('0.001 r_s over the horizon the whole sky lies within 5 degrees of straight up', fallEdge(1 / 1.001, hovering(1.001)) * 180 / Math.PI, 5)
    t.is('at the horizon none hovers', fallFrame([0, 0, 0, 0], 1, false) ? 1 : 0, 0)
  })

  law('A line and a star\'s tint keep their light unshifted, and a line past the red or the blue is seen no more', t => {
    const { lineLight } = m.gas_light
    const into = { r: 0, g: 0, b: 0 }
    // CIE 1931's own V at the two lines of a nebula and the green's peak
    for (const [nanometres, bright] of [[656.3, 0.0733], [500.7, 0.3323], [555, 1]]) t.near(`how bright ${nanometres} nm is to the eye`, lineLight(nanometres, into), bright, 0.06)
    lineLight(656.3, into)
    t.above('the red line\'s red over its green', into.r / Math.max(into.g, 1e-9), 10)
    t.near('the red line seen an octave redder', lineLight(1312.6, into), 0, 1e-6)
    const tint = { r: 0, g: 0, b: 0 }
    for (const kelvin of [3000, 6000, 12000]) {
      m.black_body.blackBodyLight(kelvin, tint)
      const most = Math.max(tint.r, tint.g, tint.b)
      t.within(`the heat read off the tint of ${kelvin} K`, heatOfColor({ r: (tint.r / most) ** (1 / 2.2), g: (tint.g / most) ** (1 / 2.2), b: (tint.b / most) ** (1 / 2.2) }), kelvin, 0.01)
    }
  })

  law('The gas of a nebula keeps the colours it is set unshifted, and shifted shows another stretch of its own spectrum, never none', t => {
    const { gasGlow, gasSeen, gasTaken, GAS_TAKEN } = m.gas_light
    const into = { r: 0, g: 0, b: 0 }
    const colours = [['#ff5468', '#48d8c0'], ['#ffd040', '#ff0000'], ['#00ff00', '#ffffff']]
    const channels = hex => ({ r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 })
    for (const pair of colours) {
      const taken = gasTaken(...pair.map(channels), new Float64Array(GAS_TAKEN))
      for (const kind of [0, 1]) {
        gasSeen(taken, kind, 0, into)
        const set = channels(pair[kind])
        t.below(`${pair[kind]} unshifted, the widest gap of its three`, Math.max(...['r', 'g', 'b'].map(k => Math.abs(into[k] - set[k] ** 2.2))), 1e-6)
      }
    }
    const taken = gasTaken(...colours[0].map(channels), new Float64Array(GAS_TAKEN))
    const bright = (kind, g) => m.black_body.lightLuma(gasSeen(taken, kind, Math.log2(g), into))
    // CIE 1931's V at the two green lines and where they go to a tenth redder, 556 and 551 nm
    t.within('the oxygen a tenth redder, over itself', bright(1, 0.9) / bright(1, 1), (3.838 + 1.282 * 0.996) / (3.838 * 0.3323 + 1.282 * 0.2627), 0.05)
    // Two lines alone go dark here, between 0.6 and 0.7 and past 1.7
    let least = Infinity
    for (let g = 0.3; g <= 3; g *= 1.02) least = Math.min(least, bright(0, g) / bright(0, 1))
    t.above('the hydrogen\'s gas at its darkest from 0.3 to 3 times its frequency, over itself', least, 0.2)
    // Hydrogen's step at Balmer's edge over its eleventh line, whose light is 0.0397 of H-beta's (Liu et al. 2001): 0.112 an angstrom at
    // 10 000 K, which Kramers's law overshoots by a tenth
    t.within('its glow\'s step at 364.6 nm, a nanometre', gasGlow(364.5) - gasGlow(364.8), 0.0446, 0.15)
  })

  // The camera r (r_s) from the middle of a hole of spin a, `tilt` degrees from its axis, and what it sees along a way
  const spun = (r, a, tilt, falls) => {
    const frame = new Array(SPUN_FRAME).fill(0)
    const stands = fallSpunFrame(frame, 1 / r, a, Math.cos(tilt * Math.PI / 180), falls)
    return { frame, stands, a, r0: 2 * r, theta: tilt * Math.PI / 180, phi: frame[3], falls }
  }
  const spunSeen = (camera, way) => {
    const ray = []
    const from = [0, 0, 0]
    if (!fallSpunAim(...way, camera.frame, ray)) return null
    fallSpunSky(camera.frame, ray, from)
    return { from, energy: ray[1] }
  }
  const wayOf = (psi, chi) => [Math.cos(psi), Math.sin(psi) * Math.sin(chi), Math.sin(psi) * Math.cos(chi)]
  const apart = (one, two) => Math.hypot(...one.map((value, k) => value - two[k]))

  law('Round a hole that spins the camera going down sees each ray come from where the photon followed back from it came from, hovering and falling, outside the horizon and inside', t => {
    for (const [r, a, tilt, falls] of [
      [6, 0.9, 90, false], [1.3, 0.9, 90, false], [1.05, 0.998, 90, false], [1, 0.9, 1, false],
      [6, 0.9, 90, true], [1.5, 0.9, 60, true], [0.8, 0.9, 90, true], [0.6, 0.9, 90, true], [0.4, 0.9, 30, true], [0.6, 0.998, 90, true], [0.3, 0.5, 75, true]
    ]) {
      const camera = spun(r, a, tilt, falls)
      const [s, c] = [Math.sin(camera.theta), Math.cos(camera.theta)]
      let widest = 0
      let shift = 0
      let parted = 0
      for (const [psi, chi] of [[0.02, 0], [0.5, 2], [1, 3.14], [1, 4], [1.4, 1], [1.7, 5], [2.1, 2.5], [2.6, 0.3]]) {
        const seen = spunSeen(camera, wayOf(psi, chi))
        const met = kerrFollowed(camera, wayOf(psi, chi))
        if (!seen || !met) {
          parted += seen || met ? 1 : 0
          continue
        }
        const [x, y, z] = met.from
        widest = Math.max(widest, apart(seen.from, [s * x + c * z, s * z - c * x, y]))
        shift = Math.max(shift, Math.abs(seen.energy - met.energy))
      }
      if (r === 0.6 && a === 0.9) {
        // Light all but at rest against the hole's own way out, which no sky sent: its turn is too great to have come in
        for (const east of [-0.6, -0.63, -0.66, -0.7]) parted += (spunSeen(camera, [-Math.sqrt(1 - east * east), 0, east]) === null) === (kerrFollowed(camera, [-Math.sqrt(1 - east * east), 0, east]) === null) ? 0 : 1
      }
      const name = `${falls ? 'falling' : 'hovering'} ${r} r_s from spin ${a}, ${tilt} degrees from its axis`
      t.is(`${name}, the rays one calls dark and the other sky`, parted, 0)
      t.below(`${name}, the widest gap in radians`, widest, 2e-4)
      t.below(`${name}, the widest gap of the light's energy`, shift, 1e-9)
    }
  })

  law('The hovering camera round a hole that spins sees the lens\'s own sky, and at no spin the still hole\'s', t => {
    for (const [a, tilt] of [[0.9, 90], [0.998, 50], [0.5, 120]]) {
      const camera = spun(3, a, tilt, false)
      for (const [psi, chi] of [[0.7, 1], [1.4, 4], [2, 0.2], [2, 3.3]]) {
        const lens = [0, 0, 0]
        // The lens counts from straight at the hole, its right the east and its ahead the way in
        m.kerr_trace.kerrRay(Math.PI - psi, chi, a, camera.theta, 1 / 3, lens)
        t.below(`3 r_s from spin ${a} at ${psi}, ${chi}, apart`, apart(spunSeen(camera, wayOf(psi, chi)).from, [-lens[2], lens[1], lens[0]]), 2e-4)
      }
    }
    for (const falls of [false, true]) {
      const camera = spun(1.6, 1e-6, 90, falls)
      const frame = falls ? falling(1.6) : hovering(1.6)
      for (const share of [0.2, 0.7, 0.95]) {
        const psi = share * fallEdge(1 / 1.6, frame)
        const sweep = fallSweep(Math.sin(psi), Math.cos(psi), 1 / 1.6, frame)
        t.below(`at spin 0, ${falls ? 'falling' : 'hovering'}, ${share} of the way to the dark, apart`, apart(spunSeen(camera, wayOf(psi, 1)).from, wayOf(sweep, 1)), 1e-4)
      }
    }
  })

  law('No camera hovers inside the ergosphere, and none falls past the second horizon', t => {
    t.is('over the equator of spin 0.9 one hovers at 1.001 r_s', spun(1.001, 0.9, 90, false).stands ? 1 : 0, 1)
    t.is('and none at 0.999', spun(0.999, 0.9, 90, false).stands ? 1 : 0, 0)
    // The horizon of spin 0.9 is at 0.718 r_s, the second at 0.282
    t.is('over its pole one hovers at 0.72', spun(0.72, 0.9, 0, false).stands ? 1 : 0, 1)
    t.is('and none at 0.717', spun(0.717, 0.9, 0, false).stands ? 1 : 0, 0)
    t.is('one falls at 0.29', spun(0.29, 0.9, 90, true).stands ? 1 : 0, 1)
    t.is('and none is drawn at 0.28', spun(0.28, 0.9, 90, true).stands ? 1 : 0, 0)
    // Beside the ergosphere the sky draws together toward the side the turn comes from
    const beside = spun(1.0005, 0.9, 90, false)
    t.is('beside the ergosphere the sky lies against the turn', spunSeen(beside, [0.05, 0, -0.99875]) ? 1 : 0, 1)
    t.is('and none of it straight up', spunSeen(beside, [1, 0, 0]) ? 1 : 0, 0)
  })

  // The settings of a descent read with no scene (src/lib/descent_camera.ts)
  const { createDescentCamera, descentDepth, descentEnd, descentLeast, distanceAt } = m.descent_camera
  const { aimOnSky, descentSight } = m.descent_look
  const settingsOf = given => ({
    cameraFall: 3, cameraFallFree: 0, cameraFallLook: 0, cameraFallTurn: 0, cameraYaw: 40, cameraPitch: 20, cameraRoll: 0, cameraLookYaw: 0, cameraLookPitch: 0,
    cameraZoom: 1, blackHoleSpin: 0, spinTilt: 0, spinAxis: 0, starsBrightness: 1, nebula: 1, cosmicWeb: 0, plasma: 0, gridSky: 0, ...given
  })
  const DESCENTS = [
    ['a still hole', {}], ['a hole of spin 0.9 across its axis', { blackHoleSpin: 0.9, spinTilt: 90, spinAxis: 30 }], ['a hole of spin 0.95 near its pole', { blackHoleSpin: 0.95, cameraPitch: 80, spinTilt: 80 }]
  ]

  law('A descent\'s end is where its view ends, hovering and falling', t => {
    const camera = createDescentCamera()
    for (const [name, given] of DESCENTS) {
      for (const cameraFallFree of [0, 1]) {
        const end = descentEnd(settingsOf({ ...given, cameraFallFree }))
        const stands = cameraFall => camera.lay(settingsOf({ ...given, cameraFallFree, cameraFall })) ? 1 : 0
        const how = `${cameraFallFree ? 'falling to' : 'hovering over'} ${name}`
        t.is(`${how}, a view a ten-thousandth over ${end.toFixed(4)} r_s`, stands(end + 1e-4), 1)
        if (end > 0) t.is(`${how}, and none a ten-thousandth under it`, stands(end - 1e-4), 0)
      }
    }
  })

  law('The sky over a hovering camera closes to a point at the end of its view, as the root of what is left, and the hand goes all the way', t => {
    for (const [name, given] of DESCENTS) {
      const end = descentEnd(settingsOf(given))
      // The sky's size at `left` over the end, degrees across, counted over a frame round its middle
      const across = left => {
        const state = settingsOf({ ...given, cameraFall: end + left })
        const to = { look: 0, turn: 0 }
        aimOnSky(state, 'sky', 0, 0, 1e-9, to)
        const camera = createDescentCamera()
        camera.lay({ ...state, cameraFallLook: to.look, cameraFallTurn: to.turn })
        const out = [0, 0, 0]
        const reach = Math.tan(20 * Math.sqrt(left / 0.002) * Math.PI / 180)
        let lit = 0
        for (let i = 0; i < 100; i++) for (let k = 0; k < 100; k++) if (fallSeen(camera.laid, reach * (i - 49.5) / 50, reach * (k - 49.5) / 50, 0, out)) lit++
        return 2 * Math.atan(reach * Math.sqrt(4 * lit / 1e4 / Math.PI)) * 180 / Math.PI
      }
      const near = across(1e-4)
      t.within(`over ${name}, ${near.toFixed(3)} degrees across at 1e-4 r_s, and a tenth of it at a hundredth of that`, across(1e-6) / near, 0.1, 0.03)
      t.below('and at the lowest a hand goes, a pixel or two of a frame 1920 wide', across(descentLeast(end, false) - end) / (90 / 1920), 4.5)
      const depths = [3, 0.1, 0.0021, 0.002, 0.0019, 1e-4, 1e-7].map(left => descentDepth(end + left, end))
      t.is('its depth is a scale of one way', depths.every((depth, k) => k === 0 || depth < depths[k - 1]) ? 1 : 0, 1)
      depths.forEach((depth, k) => t.near('and back', distanceAt(depth, end), end + [3, 0.1, 0.0021, 0.002, 0.0019, 1e-4, 1e-7][k], 1e-9))
    }
  })

  law('The camera a hand takes down keeps some of the sky in its frame all the way', t => {
    for (const [name, given] of DESCENTS) {
      for (const cameraFallFree of [0, 1]) {
        const end = descentEnd(settingsOf({ ...given, cameraFallFree }))
        for (const [width, height] of [[1920, 1080], [390, 844]]) {
          const half = Math.atan(height / Math.max(width, height)) * 180 / Math.PI
          let black = 0
          for (const left of [8, 4, 2, 1, 0.5, 0.2, 0.1, 0.05, 0.02, 0.01, 1e-3, 1e-4, 1e-5, 1e-6, 0]) {
            const state = settingsOf({ ...given, cameraFallFree, cameraFall: Math.max(end + left, descentLeast(end, cameraFallFree > 0.5)) })
            const to = { look: 0, turn: 0 }
            aimOnSky(state, 'free', 0, 0, half, to)
            if (descentSight({ ...state, cameraFallLook: to.look, cameraFallTurn: to.turn }, width, height) !== 'sky') black++
          }
          t.is(`black frames ${cameraFallFree ? 'falling to' : 'hovering over'} ${name}, ${width} x ${height}`, black, 0)
        }
      }
    }
    t.is('the operator\'s view of 23.12.2026, hovering at 0.002 r_s, is told as too deep to hover', descentSight(settingsOf({ cameraFall: 0.002, cameraFallLook: 180 }), 1920, 1080) === 'hovers' ? 1 : 0, 1)
    t.is('and a look at the hole from 1.1 r_s as the dark', descentSight(settingsOf({ cameraFall: 1.1 }), 1920, 1080) === 'dark' ? 1 : 0, 1)
  })

  law('Where a descent looks goes by its place and the hand\'s look, not by where it looks now, and moves with the place without a jump', t => {
    const D = Math.PI / 180
    const wayOfLook = ({ look, turn }) => [Math.sin(look * D) * Math.sin(turn * D), -Math.sin(look * D) * Math.cos(turn * D), Math.cos(look * D)]
    const aimed = (state, look, turn) => {
      const to = { look: 0, turn: 0 }
      aimOnSky(state, 'free', look, turn, 29.4, to)
      return to
    }
    for (const [name, given] of DESCENTS) {
      const end = descentEnd(settingsOf(given))
      let trembles = 0
      let share = 0
      for (const [look, turn] of [[109, -24], [0, 130], [-60, 40]]) {
        const at = depth => aimed(settingsOf({ ...given, cameraFall: distanceAt(depth, end) }), look, turn)
        let before = null
        for (let depth = 2; depth > descentDepth(descentLeast(end, false), end); depth -= 0.2) {
          const now = at(depth)
          const turnedThere = aimed(settingsOf({ ...given, cameraFall: distanceAt(depth, end), cameraFallLook: now.look, cameraFallTurn: now.turn }), look, turn)
          trembles = Math.max(trembles, Math.abs(turnedThere.look - now.look), Math.abs(turnedThere.turn - now.turn))
          // A step the look moves over 2 degrees in, cut in ten: a jump would lie whole in one of them
          const whole = before ? apart(wayOfLook(before), wayOfLook(now)) / D : 0
          if (whole > 2) {
            let most = 0
            for (let k = 0; k < 10; k++) most = Math.max(most, apart(wayOfLook(at(depth + 0.02 * k)), wayOfLook(at(depth + 0.02 * (k + 1)))) / D)
            share = Math.max(share, most / whole)
          }
          before = now
        }
      }
      const under = aimed(settingsOf({ ...given, cameraFall: distanceAt(-1, end) }), -60, 40)
      const same = aimed(settingsOf({ ...given, cameraFall: distanceAt(-1, end) }), 60, 220)
      t.below(`over ${name}, a look from upside down aims where the same look upright does`, apart(wayOfLook(under), wayOfLook(same)), 1e-9)
      t.is('and stays upside down', under.look < 0 ? 1 : 0, 1)
      t.is(`over ${name}, degrees the aim moves once the camera looks there`, trembles, 0)
      t.below('the most of a move that lies in a tenth of its step', share, 0.5)
    }
  })

  law('The wheel carries the camera the same way at any frame rate, from its first frame on, and never past its goal', t => {
    const { scrolledBy, tickSeconds, SCROLL_RATE } = m.scroll_motion
    const { zoomToward } = m.camera_hand
    // Half a second after a notch, the frames counted as the page's clock gives them
    const run = (fps, left, step) => {
      for (let k = 1; k <= Math.round(fps / 2); k++) left = step(left, tickSeconds(1000 * k / fps, 1000 * (k - 1) / fps))
      return left
    }
    const pixels = (left, seconds) => left - scrolledBy(left, seconds)
    const zoomed = (zoom, seconds) => zoomToward(zoom, 1.25, seconds)
    for (const fps of [30, 60, 144, 240]) {
      t.near(`at ${fps} frames a second, the pixels of a notch left after half a second`, run(fps, 100, pixels), 100 * Math.exp(-SCROLL_RATE / 2), 1e-9)
      t.near('and the zoom of a notch', Math.log(1.25 / run(fps, 1, zoomed)), Math.log(1.25) * Math.exp(-SCROLL_RATE / 2), 1e-9)
    }
    // The wheel's event comes after the frame it is counted from began: a frame of no time, which moves nothing
    t.is('a frame with no time in it leaves the zoom where it is', zoomToward(1, 1.25, tickSeconds(1000, 1003)), 1)
    t.is('and the pixels', scrolledBy(100, tickSeconds(1000, 1003)), 0)
    t.is('a way too short to see is covered whole', scrolledBy(0.04, 0.001), 0.04)
    t.is('and the zoom ends on its goal', zoomToward(1.2499, 1.25, 0.001), 1.25)
    t.below('the zoom in a frame after a stall, under Cut at Zoom\'s jump', zoomToward(1, 8, 0.05), 1.0600001)
  })

  law('The exposure of a descent holds the mean brightness of the sky the camera sees, its own heat\'s and the cosmic background\'s', t => {
    const { meanLevel, skyLevel } = m.fall_light
    const gas = m.gas_light.gasTaken({ r: 1, g: 0.33, b: 0.41 }, { r: 0.28, g: 0.85, b: 0.75 }, new Float64Array(m.gas_light.GAS_TAKEN))
    const light = {
      dust: 4300, dustShare: 0.4, hydrogenShare: 0.4, oxygenShare: 0.2, gas, warm: 4000, cool: 9000, starShare: 0.5, restShare: 0.2, background: m.units.COSMIC_KELVIN, redshift: 1, beam: 4
    }
    const still = (r, falls) => {
      const frame = [0, 0, 0, 0]
      fallFrame(frame, 1 / r, falls)
      return { fallFrame: frame, fallEdge: fallEdge(1 / r, frame), fallSpun: new Float64Array(SPUN_FRAME) }
    }
    const spun = (r, a, tilt, falls) => {
      const frame = new Float64Array(SPUN_FRAME)
      fallSpunFrame(frame, 1 / r, a, Math.cos(tilt), falls)
      return { fallFrame: [0, 0, 0, 0], fallEdge: 1, fallSpun: frame }
    }
    // Every ray of the sky counted by itself, on a grid of angles
    const ray = []
    const counted = stands => {
      const spins = stands.fallSpun[4] > 0
      let sum = 0
      let sky = 0
      for (let j = 0; j < (spins ? 60 : 1); j++) {
        const round = Math.PI * (j + 0.5) / 60
        const angles = spins ? 3000 : 40000
        for (let i = 0; i < angles; i++) {
          const psi = Math.PI * (i + 0.5) / angles
          const sine = Math.sin(psi)
          let energy = stands.fallFrame[0] + stands.fallFrame[1] * Math.cos(psi)
          if (spins) {
            if (!fallSpunAim(Math.cos(psi), sine * Math.sin(round), sine * Math.cos(round), stands.fallSpun, ray)) continue
            energy = ray[1]
          } else if (psi > stands.fallEdge) continue
          sum += sine * 2 ** (skyLevel(-Math.log2(energy), light) / m.shift_light.SCREEN_GAMMA)
          sky += sine
        }
      }
      return m.shift_light.SCREEN_GAMMA * Math.log2(sum / sky)
    }
    for (const r of [20, 3, 1, 0.3, 0.05]) t.near(`the stops of the sky falling at ${r} r_s, against every ray's`, meanLevel(still(r, true), true, light), counted(still(r, true)), 0.02)
    for (const [r, a, tilt] of [[3, 0.95, 1.57], [1, 0.95, 1.57], [0.5, 0.95, 0.8], [0.6, 0.5, 1.57]]) {
      t.near(`falling at ${r} r_s round a spin of ${a}, ${tilt} from its axis`, meanLevel(spun(r, a, tilt, true), true, light), counted(spun(r, a, tilt, true)), 0.03)
    }
    t.near('at spin 0 the turning hole\'s sum is the still one\'s', meanLevel(spun(0.7, 1e-6, 1.2, true), true, light), meanLevel(still(0.7, true), true, light), 1e-3)
    t.near('hovering, the light of all the sky is one ray\'s', meanLevel(still(1.01, false), false, light), skyLevel(-0.5 * Math.log2(1 - 1 / 1.01), light), 1e-9)
    t.near('and beside the equator of a spinning hole too', meanLevel(spun(1.01, 0.95, Math.PI / 2, false), false, light), skyLevel(-0.5 * Math.log2(1 - 1 / 1.01), light), 1e-9)
    t.near('far from the hole the exposure is the picture\'s own', meanLevel(still(1e6, false), false, light), 0, 1e-4)
    // What a black body is to the eye, millions of candelas a square metre: Planck's law through the CIE 1931 observer's
    // curve, summed every 20 nm from its table
    const seen = { r: 0, g: 0, b: 0 }
    for (const [kelvin, bright] of [[3000, 30.25], [5772, 1846], [1e5, 568400]]) {
      m.black_body.blackBodyLight(kelvin, seen)
      t.near(`the light of a black body of ${kelvin} K over Planck's law through the eye's curve`, m.black_body.BLACK_BODY_NITS * m.black_body.lightLuma(seen) / 1e6 / bright, 1, 0.04)
    }
  })

  law('A pixel beside the dark holds the mean of the sky it takes in, and one ray of it does not', t => {
    // The falling variant's own text, a map of the sky drawn by a formula in place of the nebula's: a card reads a strip of
    // a map as reads along it, averaged
    const text = m.composite_shader.compositeFallingFragmentShaderSource.replaceAll('textureGrad(map, ', 'stripOf(') + `
      vec4 skyAt (vec3 way) { return vec4(0.5 + 0.5 * sin(5.0 * way.x + 3.0 * way.y + 1.0), 0.5 + 0.5 * sin(9.0 * way.y - 4.0 * way.z), 0.5 + 0.5 * sin(2.0 * way.z + 7.0 * way.x), 1.0); }
      vec4 stripOf (vec3 way, vec3 along, vec3 aside) {
        vec4 sum = vec4(0.0);
        for (int k = 0; k < 16; k++) sum += skyAt(normalize(way + ((float(k) + 0.5) / 16.0 - 0.5) * along));
        return sum / 16.0;
      }
      vec4 pixelRead (vec2 frag) {
        float energy;
        fallRoundSeen(frag, 1.0, energy);
        return fallRead(u_nebulaNear, vec4(0.0, 0.0, 0.0, 1.0));
      }
      vec4 pointRead (vec2 frag, float px) {
        float energy;
        float seen = fallRoundSeen(frag, px, energy);
        return vec4(seen > 0.0 ? skyAt(lensLook).rgb : vec3(0.0), seen);
      }`
    const cut = ['pixelRead', 'pointRead'].map(name => cutFunction(text, name).text)
    const [read, point] = cut.map(one => readGlsl(one))
    const onCard = readGlsl(cut[0], CARD)
    const HALF = 200
    const focal = 240
    for (const [r, falls] of [[3, 0], [1.1, 0], [3, 1], [0.5, 1]]) {
      const frame = falls ? falling(r) : hovering(r)
      const edge = fallEdge(1 / r, frame)
      // Straight up leans off the picture's middle, so the edge lies near it
      const lean = edge - 0.3
      const middle = HALF + focal * Math.tan(0.3)
      const uniforms = {
        u_pixelRatio: 1, u_skyLens: [HALF, HALF, focal, focal],
        u_fall: [-Math.sin(lean), 0, Math.cos(lean), 1 / r], u_fallLook: [edge, 1, 0, 0], u_fallFrame: [...frame]
      }
      const mapped = { ...uniforms, u_turnRight: [1, 0, 0], u_turnDown: [0, 1, 0], u_turnAhead: [0, 0, 1], u_nebulaNear: table(1, 1, new Array(18).fill(0), { channels: 3, depth: 6 }) }
      const seen = (run, x, given) => run({}, `vec4 got = pixelRead(vec2(${x.toFixed(6)}, ${HALF}.0));`, ['got.r', 'got.g', 'got.b'], given)
      const pointAt = (x, px) => point({}, `vec4 got = pointRead(vec2(${x.toFixed(6)}, ${HALF}.0), ${px.toFixed(6)});`, ['got.r', 'got.g', 'got.b', 'got.a'], uniforms)
      for (const off of [-0.4, -0.1, 0.05, 0.3, 0.8, 2, 4]) {
        const x = middle - off
        const PARTS = 128
        const sum = [0, 0, 0, 0]
        for (let k = 0; k < PARTS; k++) {
          const got = pointAt(x + (k + 0.5) / PARTS - 0.5, 1 / PARTS)
          for (let i = 0; i < 3; i++) sum[i] += got[i] * got[3]
          sum[3] += got[3]
        }
        const mean = sum.slice(0, 3).map(value => value / sum[3])
        // By how much of the pixel's light a read is out, the sky's own swing 1
        const gap = got => Math.max(...[0, 1, 2].map(i => Math.abs(got[i] - mean[i]))) * sum[3] / PARTS
        const where = `${falls ? 'falling' : 'hovering'} at ${r} r_s, ${off} pixels from the dark`
        // The piece at the edge is read straight, where the sky goes by without end: that is what is left
        t.below(`${where}: the averaged pixel from the mean of ${PARTS} rays`, gap(seen(read, x, mapped)), 0.025)
        t.below('and in a card\'s floats', gap(seen(onCard, x, mapped)), 0.025)
        if (off === 0.3) t.above('and one ray of it', gap(pointAt(x, 1)), 0.25)
      }
    }
  })

  law('Look turns the falling camera from the hole to straight up, the sky with the hole, and its head from there', t => {
    const colors = { starWarm: { r: 1, g: 0.8, b: 0.6 }, starCool: { r: 0.6, g: 0.8, b: 1 }, nebulaHydrogen: { r: 1, g: 0.33, b: 0.41 }, nebulaOxygen: { r: 0.28, g: 0.85, b: 0.75 }, nebulaStarlight: { r: 0.6, g: 0.8, b: 1 } }
    const lay = (look, head = {}, shadow = 1, distance = 0.5, turned = 0) => {
      const camera = { roll: 0, lookYaw: 0, lookPitch: 0, spin: 0, spinRight: 0, spinUp: 0, spinToward: 0, ...head }
      const turn = new Float64Array(12)
      m.camera_pose.cameraPose(0.4, -0.3, camera.roll, camera.lookYaw, camera.lookPitch, 0, 0, 0, 0, turn)
      const laid = { ...createFallLaid(), ...colors, turn }
      layFall(laid, { cameraFall: distance, cameraFallFree: 1, cameraFallLook: look, cameraFallTurn: turned, gravityRedshift: 1, cameraFallExposure: 1, cosmicBackground: 0, particleBeam: 4, skyLight: 1, nebula: 1, nebulaReach: 0.8, starsBrightness: 1, cosmicWeb: 0, plasma: 0, gridSky: 0 }, camera, shadow)
      return laid
    }
    const seen = (name, laid, x, y, z) => t.near(name, Math.hypot(laid.fallUp[0] - x, laid.fallUp[1] - y, laid.fallUp[2] - z), 0, 1e-12)
    seen('looking at the hole, straight up is behind the camera', lay(0), 0, 0, -1)
    seen('looking level, straight up is the top of the picture', lay(90), 0, -1, 0)
    seen('looking straight up, it is ahead', lay(180), 0, 0, 1)
    seen('the head turned up 30 degrees from level sees it 60 off', lay(90, { lookPitch: Math.PI / 6 }), 0, -Math.cos(Math.PI / 6), 0.5)
    t.is('with no hole nothing falls', lay(180, {}, 0).fallU, 0)
    // The scene's direction of a way the camera sees: its turn taken back
    const scene = (laid, way) => [0, 1, 2].map(k => way[0] * laid.fallTurn[k] + way[1] * laid.fallTurn[3 + k] + way[2] * laid.fallTurn[6 + k])
    const head = { roll: 0.7, lookYaw: 0.2, lookPitch: -0.1 }
    for (const look of [40, 90, 180]) t.below(`whatever it looks at, the same of the sky is overhead (Look ${look})`, apart(scene(lay(look, head), lay(look, head).fallUp), scene(lay(0, head), lay(0, head).fallUp)), 1e-12)
    // Far off, where nothing is bent, a turn of the look carries every star across the picture by as much
    const star = [0, 0, 0]
    const moved = [0, 0, 0]
    fallSeen(lay(90, {}, 1, 1e7), 0, 0, 0.01, star)
    fallSeen(lay(100, {}, 1, 1e7), 0, Math.tan(10 * Math.PI / 180), 0.01, moved)
    t.below('a star 10 degrees lower on the picture once the camera looks 10 degrees higher', apart(star, moved), 2e-3)
    fallSeen(lay(90, {}, 1, 1e7, 10), -Math.tan(10 * Math.PI / 180), 0, 0.01, moved)
    t.below('and 10 degrees to the left once it turns 10 degrees to the right', apart(star, moved), 2e-3)
    seen('a turn leaves straight up where it was', lay(90, {}, 1, 0.5, 70), 0, -1, 0)
    // The spin's axis: one that points along the picture's up, seen level with the hole ahead, is the camera's north, and
    // the turn goes to its right, as the lens has it
    const spins = { spin: 0.9, spinUp: 0.9 }
    const legs = lay(0, spins)
    t.below('the north along the picture\'s up', apart(legs.fallNorth, [0, -1, 0]), 1e-12)
    t.below('the east along its right', apart(legs.fallEast, [1, 0, 0]), 1e-12)
    t.near('over a pole the legs are square and whole', Math.hypot(...lay(35, { spin: 0.9, spinToward: 0.9 }).fallEast), 1, 1e-12)
  })
}
