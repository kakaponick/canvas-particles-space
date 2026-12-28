// A neighbour star's gas on the card (src/lib/donor_gas_glsl.ts) against laws it shares no line with: the page side of
// `node scripts/lab.mjs gas`. Each case runs a pair's gas as a film does before its first frame and reads the grid back:
//
// - `mass`: what the grid gains before any gas has reached the body, over what the star lets go by Euler's law of a gas at rest;
// - `strays`: how far the stream's middle goes from the way of one thing let go at the first point, followed by Newton's law in a frame
//   that does not turn, radians;
// - `rate`: what falls in at the edge over what the star lets go, a disc fed for long;
// - `light`: what that disc shines within 0.28 of the distance over what its gas loses there, by the energy a thing keeps in the pair's
//   turning frame (Jacobi's) and its heat, less what friction hands on outward and what the disc still gathers;
// - `round`: how much of the gas has come round behind the body, which a stream that meets a wide body never does;
// - `again`: bytes that differ when all of it is run a second time.
import { ATTRIBUTE_LOCATIONS } from '../../src/lib/gl_program'
import { createDonorFrame, layDonorShape } from '../../src/lib/donor'
import { createGasLaid, GAS_CELL, GAS_ROUND, GAS_RINGS, GAS_STEP, layGas, NECK, SOUND } from '../../src/lib/donor_gas'
import { createGasPass, startGasPrograms } from '../../src/lib/donor_gas_pass'

const TAU = 2 * Math.PI

// One thing let go at the first point at the gas's own speed, by both pulls where they then stand: its angle in the pair's frame at `radii`
function falls (share, first, radii) {
  const h = 1e-4
  let [x, y, u, v] = [first - share, 0, -SOUND, first - share]
  const pull = (px, py, time) => {
    const [c, s] = [Math.cos(time), Math.sin(time)]
    const [ax, ay, bx, by] = [px + share * c, py + share * s, px - (1 - share) * c, py - (1 - share) * s]
    const [a, b] = [Math.hypot(ax, ay) ** 3, Math.hypot(bx, by) ** 3]
    return [-(1 - share) * ax / a - share * bx / b, -(1 - share) * ay / a - share * by / b]
  }
  const angles = []
  for (let i = 0; i < 40000 && angles.length < radii.length; i++) {
    let [fx, fy] = pull(x, y, i * h)
    u += fx * h / 2
    v += fy * h / 2
    x += u * h
    y += v * h
    ;[fx, fy] = pull(x, y, (i + 1) * h)
    u += fx * h / 2
    v += fy * h / 2
    const [c, s] = [Math.cos((i + 1) * h), Math.sin((i + 1) * h)]
    const [ax, ay] = [x * c + y * s + share, -x * s + y * c]
    if (Math.hypot(ax, ay) <= radii[angles.length]) angles.push(Math.atan2(ay, ax))
  }
  return angles
}

export function readGas (gl, cases) {
  gl.getExtension('EXT_color_buffer_float')
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.position)
  gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.position, 2, gl.FLOAT, false, 0, 0)
  const results = cases.map(({ ratio, inner, well, fed, asks }) => {
    const frame = createDonorFrame()
    layDonorShape(ratio, 1, frame)
    const { share, first } = frame
    const gas = createGasLaid()
    layGas(gas, share, first, inner, 0.05, 0.1, 1, 0)
    gas.fed = fed
    // The gas as it stands, and a disc's again and again over two turns more, eight turns after the last grid was laid: that rings it
    const read = (times = 1) => {
      const pass = createGasPass(gl, startGasPrograms(gl))
      if (!pass) throw new Error('a program of the gas did not build')
      const taken = Array.from({ length: times }, (_, k) => {
        gas.run = times === 1 ? 0 : Math.round((8 + 2 * k / times) * TAU / GAS_STEP)
        pass.step([{ body: 0, frame, gas, well }], 1, true)
        const cells = new Float32Array(GAS_ROUND * GAS_RINGS * 4)
        const copy = pass.save(null)
        gl.bindFramebuffer(gl.FRAMEBUFFER, copy.pairs[0].gas.framebuffer)
        gl.readPixels(0, 0, GAS_ROUND, GAS_RINGS, gl.RGBA, gl.FLOAT, cells)
        pass.drop(copy)
        return cells
      })
      pass.dispose()
      return taken
    }
    const taken = read(asks.includes('light') ? 24 : 1)
    const cells = taken[0]
    const given = Math.sqrt(TAU / (gas.neck - 1)) * SOUND * SOUND
    const told = {}
    const ring = (row, cells = taken[0]) => {
      const r = NECK * first * Math.exp(-(row + 0.5) * GAS_CELL)
      let [over, falling, shines, x, y, behind] = [0, 0, 0, 0, 0, 0]
      for (let k = 0; k < GAS_ROUND; k++) {
        const at = 4 * (row * GAS_ROUND + k)
        const angle = (k + 0.5) * GAS_CELL
        const depth = gas.deep * cells[at]
        over += cells[at]
        falling -= cells[at] * cells[at + 1]
        shines += gas.cool * cells[at + 3] ** 4 / (depth + 1 / depth) / GAS_ROUND
        x += cells[at] * Math.cos(angle)
        y += cells[at] * Math.sin(angle)
        if (Math.cos(angle) < 0) behind += cells[at]
      }
      return { r, over: over * r * r * GAS_CELL * GAS_CELL, falls: falling * r * GAS_CELL, shines, angle: Math.atan2(y, x), behind: behind * r * r * GAS_CELL * GAS_CELL }
    }
    const rings = Array.from({ length: gas.rings }, (_, row) => ring(row))
    told.whole = cells.every(Number.isFinite)
    const mass = rings.reduce((sum, { over }) => sum + over, 0)
    if (asks.includes('mass')) {
      // By what a twentieth of a turn adds, once the star's own air stands
      gas.fed = fed - 0.05
      const [before] = read()
      told.mass = (mass - rings.reduce((sum, _, row) => sum + ring(row, before).over, 0)) / (given * 0.05 * TAU)
      gas.fed = fed
    }
    if (asks.includes('strays')) {
      const seen = rings.filter(({ r }) => r < 0.92 * first && r > 0.45 * first)
      const ways = falls(share, first, seen.map(({ r }) => r))
      told.strays = Math.max(...ways.map((angle, k) => Math.abs(seen[k].angle - angle)))
    }
    if (asks.includes('light')) {
      // What passes a ring: the mass, and the energy with it and by the drag of the rings within on those without; and the energy it keeps
      const passes = (row, cells) => {
        const r = NECK * first * Math.exp(-(row + 0.5) * GAS_CELL)
        const circle = Math.sqrt((1 - share) * r) / (r - well)
        const shear = circle / (r * r) * (0.5 + r / (r - well))
        let [flow, energy, keeps] = [0, 0, 0]
        for (let k = 0; k < GAS_ROUND; k++) {
          const at = 4 * (row * GAS_ROUND + k)
          const [over, outward, round, heat] = cells.subarray(at, at + 4)
          const angle = (k + 0.5) * GAS_CELL
          const wells = (1 - share) / (r - well) + share / Math.hypot(r * Math.cos(angle) - 1, r * Math.sin(angle)) + ((r * Math.cos(angle) - share) ** 2 + (r * Math.sin(angle)) ** 2) / 2
          const one = -over * outward * r * GAS_CELL
          flow += one
          const moves = (outward ** 2 + (circle + round - r) ** 2) / 2 - wells
          energy += one * (moves + 2.5 * heat)
          keeps += over * (moves + 1.5 * heat) * r * r * GAS_CELL * GAS_CELL
          if (row < gas.rings - 1) energy -= gas.drag * over * heat * shear * r / circle * r * GAS_CELL * (circle - r)
        }
        return { flow, energy, keeps }
      }
      const [from, last] = [Math.round(Math.log(NECK * first / 0.28) / GAS_CELL), gas.rings - 1]
      const share_ = row => row < from ? 0 : row === from || row === last ? 0.5 : 1
      const kept = one => rings.reduce((sum, _, row) => sum + share_(row) * passes(row, one).keeps, 0)
      const over = tell => taken.reduce((sum, one) => sum + tell(one), 0) / taken.length
      told.rate = over(one => passes(last - 2, one).flow) / given
      told.light = over(one => rings.reduce((sum, { r }, row) => sum + share_(row) * ring(row, one).shines * r * r * GAS_CELL * TAU, 0)) /
        (over(one => passes(from, one).energy - passes(last, one).energy) - (kept(taken[taken.length - 1]) - kept(cells)) / (2 * TAU * (1 - 1 / taken.length)))
    }
    if (asks.includes('round')) {
      // (of what has left the star's own air)
      const loose = rings.filter(({ r }) => r < 0.95 * first)
      told.round = loose.reduce((sum, { behind }) => sum + behind, 0) / loose.reduce((sum, { over }) => sum + over, 0)
    }
    if (asks.includes('again')) {
      const other = new Uint8Array(read()[0].buffer)
      told.again = new Uint8Array(cells.buffer).reduce((sum, byte, k) => sum + (byte === other[k] ? 0 : 1), 0)
    }
    return told
  })
  return { results, error: gl.getError() }
}
