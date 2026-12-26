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

  // The hand-over a film shows in one frame: the star's face, then the fireball. A ball that began inside the shock's
  // radius, or lopsided at once, jumped 12% here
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

  // The march takes the glow of the dust whole over a step, by its integral: a term lost there dims the ring or leaves
  // it a dark middle, where all the dust on the line from the blast to the camera was struck at one moment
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
}
