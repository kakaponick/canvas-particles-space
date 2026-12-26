// A close pair's neighbour and the gas it loses (src/lib/donor.ts, donor_glsl.ts), each held to a law it shares no line
// with: Eggleton's width of a star that spills over, the stream followed in a frame that does not turn, light's sweep past
// a mass as an integral. What the noise draws stands outside these laws: a still judges it.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

// Neighbours of a tenth of a sun, one and four beside a neutron star of 1.4
const RATIOS = [0.0714, 0.714, 2.86]

export default function donor ({ law }, m) {
  const { firstPoint, rocheWell, createDonorFrame, layDonorShape, streamPath, PATH_POINTS } = m.donor

  // Eggleton (1983): r = 0.49 q^(2/3) / (0.6 q^(2/3) + ln(1 + q^(1/3))), the radius of a ball as large as the lobe, good to
  // 1%; the lobe's volume is summed here by its reach along rays from its middle
  law('A neighbour that spills over is as large as Eggleton\'s lobe', t => {
    for (const ratio of RATIOS) {
      const m2 = ratio / (1 + ratio)
      const first = firstPoint(ratio)
      const level = rocheWell(first, 0, 0, m2)
      let volume = 0
      const [up, round] = [40, 80]
      for (let i = 0; i < up; i++) {
        const z = (2 * (i + 0.5)) / up - 1
        for (let j = 0; j < round; j++) {
          const turn = (2 * Math.PI * (j + 0.5)) / round
          const x = Math.sqrt(1 - z * z) * Math.cos(turn)
          const y = Math.sqrt(1 - z * z) * Math.sin(turn)
          let [low, high] = [0.01, 1 - first]
          for (let k = 0; k < 40; k++) {
            const reach = (low + high) / 2
            if (rocheWell(1 + reach * x, reach * y, reach * z, m2) > level) low = reach
            else high = reach
          }
          volume += low ** 3 / 3 * (4 * Math.PI) / (up * round)
        }
      }
      const cube = Math.cbrt(ratio)
      const lobe = 0.49 * cube * cube / (0.6 * cube * cube + Math.log(1 + cube))
      t.near(`its radius over the lobe's at ${ratio} of the body's mass`, Math.cbrt(3 * volume / (4 * Math.PI)) / lobe, 1, 0.012)
    }
  })

  // The same fall with no turning frame: the two bodies go round, and a thing let go at the saddle, moving with it, is
  // pulled by each where it then stands. No Coriolis's force and no potential to share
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
      t.near(`the points of the path it came to at ${ratio} of the body's mass`, next, PATH_POINTS, 0)
      t.below('the widest gap between the two angles, radians', widest, 0.002)
    }
  })

  // The drop's face is found and shaded by the slope of the potential, and the march steps by it
  law('The slope the neighbour\'s face is lit by is its potential\'s own', t => {
    const frame = createDonorFrame()
    layDonorShape(0.7, frame)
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
