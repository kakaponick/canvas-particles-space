// The supernova (src/lib/supernova.ts) and the dust its flash lights (src/lib/blast_dust.ts), each held to a law it
// shares no line with: the blast's energy and momentum in the gas it sweeps, the decay chain of its nickel, the light
// its photosphere gives, the star's own rim. The passes' text is cut out of their shaders by a function's name
// (cut.mjs) and worked out in Node (glsl_run.mjs). What the noise draws stands outside these laws: a still judges it.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

// A supernova's settings at their defaults, a star of 0.2 short sides before it
const settingsOf = m => {
  const keys = ['supernovaPace', 'supernovaRush', 'supernovaSize', 'supernovaGrowth', 'supernovaMass', 'supernovaEnergy', 'supernovaGas', 'supernovaNickel', 'supernovaKick']
  return {
    ...Object.fromEntries(keys.map(key => [key, m.simulation_specs.SIMULATION_SETTING_SPECS[key].default])),
    supernova: 1, star: 1, blast: 0, starRadiusStart: 0.2, starRadiusGrowth: 0
  }
}

export default function supernova ({ law }, m) {
  const { sampleSupernova, createSupernovaFrame, supernovaDays, forwardShock, reverseShock, decayHeat, bentShare, EDGE_SPEED, SEDOV_FROM } = m.supernova

  // Sedov and Taylor's blast: R = (E t^2 / (alpha rho))^(1/5) with alpha 0.49 for a gas of 5/3, which in the
  // solution's units (E = M = rho = 1) is 1.15 t^(2/5)
  law('A supernova\'s forward shock leaves at its ejecta\'s edge\'s pace and ends as Sedov and Taylor\'s blast', t => {
    t.near('its speed as it leaves, over the free edge\'s: the gas it sweeps is pushed ahead of the edge, Truelove and McKee\'s lead factor 1.10', forwardShock(1e-6) / (1e-6 * EDGE_SPEED), 1.10, 0.01)
    t.near('its radius 200 characteristic times on, over (t^2 / 0.49)^(1/5)', forwardShock(200) / (200 ** 2 / 0.4936) ** 0.2, 1, 0.01)
    let back = 0
    for (let time = 0.001; time < 50; time *= 1.01) back = Math.max(back, forwardShock(time) - forwardShock(time * 1.01))
    t.below('the furthest it ever steps back, across the join of its two parts', back, 1e-12)
    t.below('the reverse shock\'s jump across the same join, as a share of its radius', Math.abs(reverseShock(SEDOV_FROM - 1e-9) / reverseShock(SEDOV_FROM) - 1), 0.005)
  })

  // The chain followed step by step: nickel-56 to cobalt-56 to iron, half-lives of 6.075 and 77.24 days, 1.75 and
  // 3.73 MeV a decay left in the gas
  law('A supernova\'s glow follows its nickel\'s and cobalt\'s decays', t => {
    const nickel = Math.LN2 / 6.075
    const cobalt = Math.LN2 / 77.236
    let ni = 1
    let co = 0
    let widest = 0
    const step = 0.01
    const first = nickel * 1.75
    for (let day = 0; day < 700; day += step) {
      const heat = (nickel * ni * 1.75 + cobalt * co * 3.73) / first
      if (day > 0) widest = Math.max(widest, Math.abs(decayHeat(day) / heat - 1))
      const born = nickel * ni * step
      co += born - cobalt * co * step
      ni -= born
    }
    t.below('the widest gap between the glow and the chain followed by hand, 0 to 700 days, as a share', widest, 0.05)
  })

  // Light's path round a hole (u'' = 3/2 u^2 - u, r_s 1) followed by Runge and Kutta's steps from a camera at rest, and
  // the angle off the hole at which it comes back to the axis "behind" it
  function einsteinRing (away, behind) {
    const height = angle => {
      const b = away * Math.sin(angle) / Math.sqrt(1 - 1 / away)
      let u = 1 / away
      let du = Math.sqrt(1 / b ** 2 - u * u * (1 - u))
      const h = 5e-4
      const pull = at => 1.5 * at * at - at
      for (let phi = 0; phi < 7; phi += h) {
        const k1 = pull(u)
        const u2 = u + h / 2 * du
        const v2 = du + h / 2 * k1
        const k2 = pull(u2)
        const u3 = u + h / 2 * v2
        const v3 = du + h / 2 * k2
        const k3 = pull(u3)
        const v4 = du + h * k3
        const k4 = pull(u + h * v3)
        u += h / 6 * (du + 2 * v2 + 2 * v3 + v4)
        du += h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if (u >= 1) return -1
        if (u <= 0) return phi > Math.PI ? -1 : 1
        if (Math.cos(phi + h) / u < -behind) return Math.sin(phi + h)
      }
      return -1
    }
    let inside = 2.7 / away
    let outside = 0.5
    for (let i = 0; i < 26; i++) {
      const middle = (inside + outside) / 2
      if (height(middle) < 0) inside = middle
      else outside = middle
    }
    return inside
  }

  law('Gas a short way behind a hole stands in a smaller Einstein ring than the sky does', t => {
    const sky = einsteinRing(117, 117e4)
    for (const [behind, near] of [[0.1, 0.13], [0.3, 0.06], [1, 0.03]]) {
      t.near(`its ring over the sky's, ${behind} of the camera's distance behind a hole 117 r_s away, against the root of the share`, Math.sqrt(bentShare(behind, 1)) / (einsteinRing(117, 117 * behind) / sky), 1, near)
    }
  })

  // The film's one-frame hand-over, the star's face to the fireball: a ball beginning inside the shock's radius, or
  // lopsided at once, jumps here
  law('The fireball leaves the star\'s own rim, round, and the shock never steps back on the picture', t => {
    const settings = settingsOf(m)
    const frame = createSupernovaFrame()
    let last = null
    let rim = 0
    let bent = 0
    let back = 0
    for (let blast = 0.0002; blast < 14; blast *= 1.004) {
      sampleSupernova({ ...settings, blast }, frame)
      if (last?.stage === 1 && frame.stage === 2) {
        rim = frame.reach * frame.edge * frame.photosphere
        bent = frame.lopsided
      }
      if (last?.stage === 2) back = Math.max(back, last.reach - frame.reach)
      last = { stage: frame.stage, reach: frame.reach }
    }
    t.near('the fireball\'s opaque radius in its first frame, over the star\'s', rim / settings.starRadiusStart, 1, 0.03)
    t.below('how lopsided it is there', bent, 0.02)
    t.below('the furthest the shock steps back from one moment to the next, 0.02 s to 14 s of the clock, short sides', back, 0.002)
  })

  // Free gas stands at its speed times its age, so the ball's size is its place in the speeds times the days. 17
  // plateau supernovae's speeds fall as t^-0.464 (Nugent and others 2006); a ball running in to nothing would draw the
  // blast as gas falling onto the star it left
  law('A fireball never shrinks while it is opaque, and goes clear at its plateau\'s end', t => {
    const settings = settingsOf(m)
    const frame = createSupernovaFrame()
    const speeds = {}
    let last = 0
    let back = 0
    let left = 0
    for (let blast = 0.5; blast < 4; blast += 0.002) {
      sampleSupernova({ ...settings, blast }, frame)
      const size = frame.photosphere * frame.days
      if (frame.depth > 0.02) back = Math.max(back, 1 - size / last)
      last = size
      if (frame.days > 130) left = Math.max(left, frame.depth)
      if (frame.days < 75) speeds.early = [frame.days, frame.photosphere]
      if (frame.days < 95) speeds.late = [frame.days, frame.photosphere]
    }
    t.below('the furthest it steps back while its depth is over 0.02, as a share of it', back, 1e-9)
    t.near('the power of time its speed falls by from 75 to 95 days', Math.log(speeds.late[1] / speeds.early[1]) / Math.log(speeds.late[0] / speeds.early[0]), -0.464, 0.02)
    t.below('its depth past 130 days, under a hundredth of which hides nothing', left, 1e-3)
  })

  law('One moment of the Blast Clock is one supernova: sampled forward, back or alone', t => {
    const settings = settingsOf(m)
    const shared = createSupernovaFrame()
    const clocks = [0, 0.01, 0.02, 0.03, 0.5, 2, 3, 6, 9, 10.3, 12, 14]
    let gap = 0
    for (const order of [clocks, [...clocks].reverse()]) {
      for (const blast of order) {
        sampleSupernova({ ...settings, blast }, shared)
        const alone = sampleSupernova({ ...settings, blast }, createSupernovaFrame())
        if (alone.stage === 0) continue
        for (const key of ['stage', 'days', 'reach', 'kelvin', 'flash', 'breakout', 'kicked', ...(alone.stage === 2 ? Object.keys(alone) : [])]) gap = Math.max(gap, Math.abs(shared[key] - alone[key]))
      }
    }
    t.below('the widest gap between a frame used again and a fresh one, over both orders', gap, 1e-12)
    t.near('the star\'s days at 0 s', supernovaDays(0, 12, 1.1), 0, 1e-12)
  })

  // The march takes the dust's glow over a step whole, by its integral: a term lost there dims the ring or leaves it a
  // dark middle, where all the dust on the blast-camera line was struck at one moment
  law('A step of the echo\'s march holds the glow of the dust it crosses, struck at one moment or at many', t => {
    const run = readGlsl(cutFunction(m.blast_dust.blastDustFragment, 'glowing', ['from', 'to']).text)
    let widest = 0
    for (const [decay, swell, floor] of [[0.0225, 0.003, 0], [0.09, 0.0025, 0.05], [0.3, 0.04, 0.35], [0.05, 0.002, 1]]) {
      const glow = x => x <= 0 ? 0 : (1 - Math.exp(-x / swell)) * ((1 - floor) * Math.exp(-x / decay) + floor)
      for (const from of [-0.05, 0.001, 0.02, 0.1, 0.5]) {
        for (const length of [0, 1e-7, 0.0005, 0.004, 0.03, 0.2]) {
          const to = from - length
          let mean = 0
          const parts = 4000
          for (let i = 0; i < parts; i++) mean += glow(to + length * (i + 0.5) / parts) / parts
          const [held] = run({ from, to }, '', ['glowing(from, to)'], { u_dustGlow: [decay, swell, floor, 0] })
          widest = Math.max(widest, Math.abs(held - mean))
        }
      }
    }
    t.below('the widest gap between a step\'s glow and its mean summed finely, the glow at most 1', widest, 0.004)
  })

  // Echo Dims Over once cut the light off and softened its middle; read at a step's middle alone, it is lost or burnt
  // where the ray passes the star
  law('The light a step of the march gives its dust falls as one over the square of the way from the blast', t => {
    const run = readGlsl(cutFunction(m.blast_dust.blastDustFragment, 'fallen', ['from', 'to']).text)
    let widest = 0
    for (const miss of [0.0005, 0.02, 0.3]) {
      for (const from of [-0.4, -0.01, -0.002, 0.001, 0.05, 1.2]) {
        for (const length of [0.0004, 0.004, 0.05]) {
          const parts = 20000
          let mean = 0
          for (let i = 0; i < parts; i++) mean += 1 / (miss * miss + (from + length * (i + 0.5) / parts) ** 2) / parts
          const [held] = run({ from: from + 0.9, to: from + length + 0.9 }, 'nearest = 0.9; miss = ' + miss.toFixed(6) + ';', ['fallen(from, to)'], {})
          widest = Math.max(widest, Math.abs(held / mean - 1))
        }
      }
    }
    t.below('the widest gap between it and that mean summed finely along the ray, a share', widest, 1e-4)
  })

  // A thread's brightness is the ray's length in a thin sheet, taken over a step in closed form; held to that length
  // summed finely over whole rays past a sphere (from missing it to crossing squarely, rippled or not). A step's ends
  // lie anywhere against the fold, so each ray starts from several first places
  law('A thread of an old shock is as bright as its ray is long in the sheet, and its lines stand in the order the gas cools', t => {
    const run = readGlsl(cutFunction(m.supernova_threads.threadFragment, 'sheetStep', ['d0', 's0', 'd1', 's1', 'h']).text)
    const stride = 0.0016
    const depth = (miss, along, high) => Math.hypot(miss, along) - 1 - high * Math.sin(along * 200 + 1)
    const slope = (miss, along, high) => along / Math.hypot(miss, along) - high * 200 * Math.cos(along * 200 + 1)
    const thin = [0.0002, 0.0005, 0.0008]
    const off = [0, -0.0004, -0.0007]
    // The light of the three lines along one ray, by the shader's steps
    const drawn = (miss, high, first) => {
      const sum = [0, 0, 0]
      for (let from = -0.12 + first * stride; from < 0.12; from += stride) {
        const to = from + stride
        const [d0, s0, d1, s1] = [depth(miss, from, high), slope(miss, from, high), depth(miss, to, high), slope(miss, to, high)]
        // Nothing shines this far out of the sheet, or this deep behind it
        if (Math.min(d0, d1) > 0.002 || Math.max(d0, d1) < -0.012) continue
        const got = run({ d0, s0, d1, s1, h: stride }, `vec3 held = sheetStep(d0, s0, d1, s1, h, vec3(${off.map(v => v.toFixed(6))}), vec3(${thin.map(v => v.toFixed(6))}), 0.0);`, ['held.x', 'held.y', 'held.z'])
        for (let k = 0; k < 3; k++) sum[k] += got[k]
      }
      return sum
    }
    let widest = 0
    let brightest = 0
    for (const high of [0, 0.0006]) {
      for (const miss of [1.0006, 1.0002, 0.9999, 0.9995, 0.998, 0.995]) {
        const summed = [0, 0, 0]
        const fine = 0.000004
        for (let along = -0.12; along < 0.12; along += fine) {
          const d = depth(miss, along, high)
          for (let k = 0; k < 3; k++) if (d < off[k]) summed[k] += Math.exp((d - off[k]) / thin[k]) * fine
        }
        for (const first of [0, 0.37, 0.71]) {
          const got = drawn(miss, high, first)
          for (let k = 0; k < 3; k++) {
            widest = Math.max(widest, Math.abs(got[k] - summed[k]))
            brightest = Math.max(brightest, summed[k])
          }
        }
      }
    }
    t.below('the widest gap between the shader\'s light and the length summed finely, over the brightest thread', widest / brightest, 0.06)
    // Where each line is brightest across the edge, inward from the front
    const peak = [0, 0, 0]
    const most = [0, 0, 0]
    for (let inward = -0.0002; inward < 0.0022; inward += 0.0001) {
      drawn(1 - inward, 0, 0.2).forEach((light, k) => { if (light > most[k]) { most[k] = light; peak[k] = inward } })
    }
    t.above('hydrogen\'s thread behind oxygen\'s, shares of the shock\'s radius', peak[1] - peak[0], 0.0003)
    t.above('and sulphur\'s behind hydrogen\'s', peak[2] - peak[1], 0.0002)
  })

  // The march spends its fine steps where the flash seen now turned: put a little off, the ring is lit by coarse steps or
  // left out. The path is measured here from the places themselves
  law('The march finds the front where light that turned there has come as much later as it looked for', t => {
    const run = readGlsl(cutFunction(m.blast_dust.blastDustFragment, 'turnsAt', ['late', 'far_', 'lag']).text)
    let widest = 0
    for (const apart of [0.9, 4]) {
      for (const angle of [0, 0.002, 0.05, 0.3, 1.2, 2.5]) {
        const nearest = apart * Math.cos(angle)
        for (const late of [0.004, 0.05, 0.35, 1.5]) {
          const [s] = run({ late, far_: apart, lag: apart - nearest }, '', ['turnsAt(late, far_, lag)'], {})
          const back = Math.hypot(s - nearest, apart * Math.sin(angle))
          widest = Math.max(widest, Math.abs(back + s - apart - late))
        }
      }
    }
    t.below('the widest gap between the delay asked and the path by the place found, short sides', widest, 1e-5)
  })
}
