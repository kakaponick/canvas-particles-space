// Two galaxies that meet (src/lib/galaxies_meet.ts, its programs galaxies_meet_shaders.ts): when the Milky Way and Andromeda pass and when they
// are one, against the N-body work the measured speeds were published with; the pull a star flies in, the shader's own text run in Node, against
// energy. Elsewhere: that pull's two texts, row `roundPull` of scripts/mirrors/rows.mjs
import { readGlsl } from '../mirrors/glsl_run.mjs'

export default function galaxiesMeet ({ law }, m) {
  const G = m.galaxies_meet
  const N = G.WAY_NUMBERS
  const laid = (aside, heavy) => {
    const way = G.createMeetingWay()
    G.layWay(way, aside, heavy)
    const apart = Array.from({ length: G.MEET_STEPS + 1 }, (_, k) => Math.hypot(...[0, 1, 2].map(i => way.steps[N * k + 3 + i] - way.steps[N * k + i])))
    return { way, apart }
  }

  law('Two galaxies that meet, the Milky Way and Andromeda from the speeds measured today, pass and become one when the N-body work of van der Marel and others (2012) has them do so, within its errors', t => {
    const { way, apart } = laid(G.MEASURED_ASIDE, 1)
    t.near('kiloparsecs between them today', apart[0], 774, 6)
    const pass = apart.findIndex((r, k) => k > 0 && apart[k + 1] > r)
    // 3.87 (+0.42 -0.32) and 5.86 (+1.61 -0.72) thousand million years
    t.above('the first passage, millions of years from today', pass * G.MEET_STEP, 3550)
    t.below('the first passage, millions of years from today', pass * G.MEET_STEP, 4290)
    t.above('how near they pass, kiloparsecs, 31 (+38 -20)', apart[pass], 11)
    t.below('how near they pass, kiloparsecs, 31 (+38 -20)', apart[pass], 69)
    t.above('the merger, millions of years from today', way.merged * G.MEET_STEP, 5140)
    t.below('the merger, millions of years from today', way.merged * G.MEET_STEP, 7470)
    t.below('kiloparsecs between them from then on, at the most', Math.max(...apart.slice(way.merged + 500)), 10)
  })

  law('Of two galaxies that meet those that go aside faster pass wider and are one later, heavier ones sooner', t => {
    const passed = ({ apart }) => { const k = apart.findIndex((r, i) => i > 0 && apart[i + 1] > r); return [k, apart[k]] }
    const [real, quick, heavy] = [laid(17, 1), laid(50, 1), laid(17, 1.5)]
    t.below('the nearest at 17 km/s over that at 50', passed(real)[1] / passed(quick)[1], 1)
    t.below('the merger at 17 km/s over that at 50', real.way.merged / quick.way.merged, 1)
    t.below('the passage of ones half as heavy again over the real', passed(heavy)[0] / passed(real)[0], 1)
  })

  law('The pull a star of two galaxies that meet flies in keeps its energy: carried round any ring, it does no work', t => {
    const run = readGlsl(m.galaxies_meet_shaders.MEET_PULL_GLSL.replace(/\/\/.*/g, ''))
    for (const k of [0, 1]) for (const one of [0, 0.5, 1]) for (const [r, x, z] of [[2, 3, 1], [8, 4, -3], [30, 0, 10]]) {
      let work = 0
      let most = 0
      const steps = 240
      for (let i = 0; i < steps; i++) {
        const a = 2 * Math.PI * i / steps
        const at = [x + r * Math.cos(a), r * Math.sin(a) * 0.8, z + r * Math.sin(a) * 0.6]
        const by = [-r * Math.sin(a), r * Math.cos(a) * 0.8, r * Math.cos(a) * 0.6]
        const pull = run({ x: at[0], y: at[1], z: at[2], one }, `vec3 f = pullOf(${k}, vec3(x, y, z), one, 1.0);`, ['f.x', 'f.y', 'f.z'])
        const step = pull.reduce((sum, f, i) => sum + f * by[i], 0)
        work += step
        most += Math.abs(step)
      }
      t.below(`the work round a ring ${r} wide in galaxy ${k}, ${one} of the way to one, over what its parts do`, Math.abs(work) / most, 0.001)
    }
  })
}
