// The jets' field (src/lib/jet_table.ts, its table; src/lib/step_jet.ts, the step's law): the table holds the
// simulation it was built from, the field holds where the simulation's flow carries the gas (sigma above 1,
// or below it the gas that leaves for good) and moves it at the table's speed, and Jet Length is the one
// boundary of matter in orbit and in a jet, its end where a float stops telling a jet's move from its place.
//
// The table is read here from public/jets as the page reads it (gzip's, then readJetTable), and held against
// the first snapshot's own numbers at points between its cells, which scripts/jet_table/build.py wrote into
// jet_points.json from the snapshot itself. What the step does on the card is jetHolds of step_jet.ts, the
// twin of jetHolds here, held together by the row "jetHolds" of scripts/mirrors/rows.mjs.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { frameOf, sceneOf } from './stand_in.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')

// A model's table as the page reads it, or null when its file is not in public/jets
export function readTable (m, name) {
  const file = path.join(root, 'public', 'jets', name)
  if (!fs.existsSync(file)) return null
  return m.jet_table.readJetTable(new Uint8Array(zlib.gunzipSync(fs.readFileSync(file))))
}

export default function jets ({ law }, m) {
  const {
    jetField, jetTexel, jetLines, jetSigma, jetSpeedPart, jetEnergy, jetHolds, createJetStep, createJetSpinPair, jetSpinPair, JET_LENGTH_MOST,
    JET_SIGMA_HIGH, JET_SIGMA_LOW, JET_SPEED_KNEE, JET_SPEED_SPAN, JET_ENERGY_KNEE, JET_ENERGY_SPAN
  } = m.jet_table
  const points = JSON.parse(fs.readFileSync(path.join(root, 'scripts', 'laws', 'jet_points.json'), 'utf8'))

  law('The jets\' table holds its simulation\'s snapshot between its cells: sigma to a quarter of its decade, the speed to 0.05 c, the gas\'s energy to a tenth of itself, psi to 0.02 of its scale', t => {
    for (const [name, { spin, points: picked }] of Object.entries(points)) {
      const table = readTable(m, name)
      if (!table) continue
      const field = jetField([table])
      const pair = createJetSpinPair()
      const texel = new Float64Array(5)
      const lines = new Float64Array(3)
      t.near(`${name}: its spin, the simulation's`, table.spin, spin, 1e-6)
      let sigmaWorst = 0
      let speedWorst = 0
      let energyWorst = 0
      let psiWorst = 0
      const sigmaOff = []
      const energyOff = []
      for (const p of picked) {
        jetTexel(field, pair, 0, Math.log(p.r), p.theta, texel)
        jetLines(field, pair, 0, Math.log(p.r), p.theta, lines)
        // sigma where the table's bytes reach (10^-3 to 10^3)
        const kept = Math.min(Math.max(p.sigma, 1e-3), 1e3)
        const off = Math.abs(Math.log10(jetSigma(texel[0])) - Math.log10(kept))
        sigmaOff.push(off)
        sigmaWorst = Math.max(sigmaWorst, off)
        const u = [jetSpeedPart(texel[1]), jetSpeedPart(texel[2]), jetSpeedPart(texel[3])]
        const gamma = Math.sqrt(1 + u[0] * u[0] + u[1] * u[1] + u[2] * u[2])
        const v = [p.vr, p.vtheta, p.vphi]
        for (let i = 0; i < 3; i++) speedWorst = Math.max(speedWorst, Math.abs(u[i] / gamma - v[i]))
        // -u_t, whose byte's step grows with its distance from 1 (jet_table.ts)
        const energyAt = Math.abs(jetEnergy(texel[4]) - p.energy)
        energyOff.push(energyAt)
        energyWorst = Math.max(energyWorst, energyAt / Math.abs(p.energy))
        psiWorst = Math.max(psiWorst, Math.abs(lines[0] - p.psi))
      }
      sigmaOff.sort((a, b) => a - b)
      energyOff.sort((a, b) => a - b)
      t.below(`${name}: the median of |log10 sigma| off the snapshot's at ${picked.length} points between cells, decades`, sigmaOff[Math.floor(sigmaOff.length / 2)], 0.1)
      t.below(`${name}: the most of it, decades`, sigmaWorst, 0.25)
      t.below(`${name}: the most a part of the gas's speed is off, light's speed`, speedWorst, 0.05)
      t.below(`${name}: the median of the gas's energy -u_t off the snapshot's, its rest mass`, energyOff[Math.floor(energyOff.length / 2)], 0.01)
      t.below(`${name}: the most it is off, a share of itself`, energyWorst, 0.1)
      t.below(`${name}: the most psi is off, a share of its scale`, psiWorst, 0.02)
    }
  })

  law('Where the table holds the gas the snapshot does: sigma above 1, or below it unbound (-u_t at least 1) and moving out, read off the table, decides as the snapshot\'s own numbers do, but where a byte\'s step of one of them would turn the decision', t => {
    // A byte's step where each number meets its threshold: sigma's at 1, the radial speed's at rest and the
    // energy's at 1 (jet_table.ts)
    const sigmaStep = (JET_SIGMA_HIGH - JET_SIGMA_LOW) / 255
    const speedStep = JET_SPEED_KNEE * Math.sinh(2 * JET_SPEED_SPAN / 255)
    const energyStep = JET_ENERGY_KNEE * Math.sinh(2 * JET_ENERGY_SPAN / 255)
    const decides = (sigma, vr, energy) => sigma > 1 || (vr > 0 && energy >= 1)
    // Whether the snapshot's decision at a point turns when any of its numbers moves by a byte's step
    const turns = p => [-1, 1].some(a => [-1, 1].some(b => [-1, 1].some(c =>
      decides(p.sigma * 10 ** (a * sigmaStep), p.vr + b * speedStep, p.energy + c * energyStep) !== decides(p.sigma, p.vr, p.energy))))
    const step = createJetStep()
    step.on = 1
    step.most = 1000
    const axis = [0, 0, 1]
    const kinds = { sigma: 0, leaving: 0, left: 0 }
    for (const [name, { points: picked }] of Object.entries(points)) {
      const table = readTable(m, name)
      if (!table) continue
      const field = jetField([table])
      const pair = createJetSpinPair()
      step.inner = field.inner
      step.outer = field.outer
      const texel = new Float64Array(5)
      const decided = picked.filter(p => !turns(p))
      let apart = 0
      for (const p of decided) {
        jetTexel(field, pair, 0, Math.log(p.r), p.theta, texel)
        const from = [p.r * Math.sin(p.theta), 0, p.r * Math.cos(p.theta)]
        const holds = jetHolds(step, texel, from, axis, 1, 1, false, [0, 0, 0], [0, 0, 0])
        const snapshot = decides(p.sigma, p.vr, p.energy)
        if (holds !== snapshot) apart++
        kinds[p.sigma > 1 ? 'sigma' : snapshot ? 'leaving' : 'left']++
      }
      t.is(`${name}: of its ${picked.length} points, the ${decided.length} a byte's step does not turn, those the table decides otherwise than the snapshot`, apart, 0)
    }
    t.above('points held where sigma is above 1', kinds.sigma, 0)
    t.above('points held below sigma 1, unbound and moving out', kinds.leaving, 0)
    t.above('points left to the disc, bound or falling in', kinds.left, 0)
  })

  law('Every kind\'s tables in public/jets join into one field, which the page reads its spins between cell for cell: one grid of ln r, one clock', t => {
    const dir = path.join(root, 'public', 'jets')
    for (const kind of m.jet_table.JET_KINDS.slice(1)) {
      const files = fs.readdirSync(dir).filter(name => name.startsWith(`${kind}_`) && name.endsWith('.jet'))
      if (files.length === 0) continue
      const field = jetField(files.map(name => readTable(m, name)))
      t.is(`${kind}: the tables of its ${files.length} spins joined`, field ? field.tables.length : 0, files.length)
    }
  })

  law('A spin is read between two of the library\'s neighbouring spins, or past its least or most: where a table it needs is missing no other stands in, and the field holds nothing', t => {
    const tables = ['-0.94', '-0.5', '0.5', '0.94'].map(spin => readTable(m, `MAD_${spin}.jet`))
    if (tables.some(table => !table)) return
    // MAD without its table at spin 0
    const field = jetField(tables)
    const pair = createJetSpinPair()
    for (const [spin, covered] of [[0.7, true], [0.998, true], [-0.7, true], [-0.998, true], [0.2, false], [0, false], [-0.2, false]]) {
      t.is(`MAD without spin 0's table, spin ${spin} covered`, jetSpinPair(field, spin, pair).covered, covered)
    }
    const lone = jetField([tables[3]])
    t.is('a lone table, at its own spin', jetSpinPair(lone, tables[3].spin, pair).covered, true)
    t.is('a lone table, at spin 0.5', jetSpinPair(lone, 0.5, pair).covered, false)
    // The scene tells the step the field is off where the spin along the disc's axis is not covered (the swirl
    // along the spin's axis, Follow Curve 0)
    for (const [spin, on] of [[0.9, 1], [0.2, 0]]) {
      const { scene, input } = sceneOf(m, { magnet: 2, blackHoleSpin: spin, orbitalSpinFollow: 1, orbitalSpinFollowCurve: 0 })
      scene.setJetField(field)
      scene.advance(1 / 60, input)
      t.is(`the step told at spin ${spin}, the field on`, scene.frame.step.jet.on, on)
    }
  })

  law('The jets\' field holds what stands where sigma is above 1, and below it what the table\'s gas carries away for good, unbound and moving out, and moves it at the table\'s speed, by the far camera\'s clock; what is bound or falls in it leaves to the disc', t => {
    const table = readTable(m, 'MAD_0.94.jet')
    if (!table) return
    const field = jetField([table])
    const pair = jetSpinPair(field, table.spin, createJetSpinPair())
    const step = createJetStep()
    step.on = 1
    step.inner = field.inner
    step.outer = field.outer
    step.most = 11
    const texel = new Float64Array(5)
    // The disc's axis along the scene's -z (the camera's way), a gravitational radius of 3 scene units and light
    // at 20 of them a 60 Hz frame
    const axis = [0, 0, -1]
    const gravitational = 3
    const light = 20
    const kinds = { sigma: 0, leaving: 0, bound: 0, falling: 0 }
    let worst = 0
    for (const r of [2, 5, 12, 20, 40, 80, 150, 300, 600]) {
      for (const degrees of [3, 10, 25, 45, 60, 70, 80, 89, 110, 135, 160]) {
        const theta = degrees * Math.PI / 180
        const from = [r * gravitational * Math.sin(theta), 0, -r * gravitational * Math.cos(theta)]
        jetTexel(field, pair, 0, Math.log(r), theta, texel)
        const own = [0, 0, 0]
        const moving = [0, 0, 0]
        const holds = jetHolds(step, texel, from, axis, gravitational, light, false, own, moving)
        const sigma = jetSigma(texel[0])
        const outward = jetSpeedPart(texel[1]) > 0
        const energy = jetEnergy(texel[4])
        const kind = sigma > 1 ? 'sigma' : !outward ? 'falling' : energy >= 1 ? 'leaving' : 'bound'
        kinds[kind]++
        t.is(`r ${r} r_g, ${degrees} degrees from the axis, sigma ${sigma.toPrecision(3)}, -u_t ${energy.toFixed(4)}, ${outward ? 'out' : 'in'}: held`, holds,
          kind === 'sigma' || kind === 'leaving')
        if (!holds) continue
        // The table's speed in r, theta and round the axis, by the far camera's clock
        const u = [jetSpeedPart(texel[1]), jetSpeedPart(texel[2]), jetSpeedPart(texel[3])]
        const gamma = Math.sqrt(1 + u[0] ** 2 + u[1] ** 2 + u[2] ** 2)
        const radial = [Math.sin(theta), 0, -Math.cos(theta)]
        const polar = [Math.cos(theta), 0, Math.sin(theta)]
        const around = [0, -1, 0]
        const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
        worst = Math.max(worst, Math.abs(dot(moving, radial) / light - u[0] / gamma), Math.abs(dot(moving, polar) / light - u[1] / gamma),
          Math.abs(dot(moving, around) / light - u[2] / gamma))
      }
    }
    t.above('places held where sigma is above 1', kinds.sigma, 0)
    t.above('places held below sigma 1, the gas there unbound and moving out', kinds.leaving, 0)
    t.above('places left to the disc below sigma 1, the gas there bound and moving out', kinds.bound, 0)
    t.above('places left to the disc below sigma 1, the gas there falling in', kinds.falling, 0)
    t.below('the most a part of the speed it moves at is off the table\'s, light\'s speed', worst, 1e-9)
  })

  law('No matter in a jet passes the Lorentz factor its loading gives, 1 + 1 / Jet Loading, and past the table\'s reach it keeps its speed along a line of the jet\'s shape', t => {
    const step = createJetStep()
    step.on = 1
    step.inner = 0
    step.outer = Math.log(1000)
    step.most = 1 + 1 / 0.5
    step.shape = 1.7
    const axis = [0, 0, 1]
    const gravitational = 1
    const light = 1
    // Far past the table, 5 000 r_g out and 3 degrees off the axis, at a Lorentz factor of 10
    const theta = 3 * Math.PI / 180
    const from = [5000 * Math.sin(theta), 0, 5000 * Math.cos(theta)]
    const own = [0, 0, Math.sqrt(99)]
    const moving = [0, 0, 0]
    t.is('past the table, held', jetHolds(step, new Float64Array(4), from, axis, gravitational, light, true, own, moving), true)
    const gamma = Math.sqrt(1 + own[0] ** 2 + own[1] ** 2 + own[2] ** 2)
    t.near('its Lorentz factor, Jet Loading 0.5', gamma, 3, 1e-9)
    // The line of z ~ R^1.7 through it leans out by dR / dz = R / (1.7 z)
    const lean = own[0] / own[2]
    t.near('its lean off the axis, the line\'s', lean, Math.tan(theta) / 1.7, 1e-9)
    const free = [0, 0, 0]
    t.is('past the table, what it did not hold stays free', jetHolds(step, new Float64Array(4), from, axis, gravitational, light, false, [0, 0, 1], free), false)
  })

  law('Jet Length is the one boundary of matter in orbit and in a jet: the step reads it for both, whatever Gravity Reach and the orbit\'s band are', t => {
    const text = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    t.is('the step\'s tests of distance against s_jetLength', (text.match(/> s_jetLength \* radius/g) ?? []).length, 1)
    t.is('the step\'s text names no other escape for matter in orbit', /s_orbitEscape/.test(text), false)
    for (const settings of [{ jetLength: 37 }, { jetLength: 37, gravityReach: 120, fieldOrbit: 0.5, fieldOrbitRadius: 30, fieldOrbitSpread: 20 }]) {
      const frame = frameOf(m, { ...settings, magnet: 2 })
      t.is(`what the step is handed with ${JSON.stringify(settings)}`, frame.step.jetLength, 37)
    }
  })

  law('Jet Length\'s end is where a float stops telling a jet\'s move in a 60 Hz frame from its place to a hundredth, at the default size', t => {
    // A jet's matter at light's speed far out takes a whole frame in one piece; its place is a float of the
    // scene's coordinates, worst along the line of sight away from the camera, where the hole's depth adds to it
    const step = frameOf(m, {}).step
    const worldPerPixel = step.holeDepth / step.focal
    const radius = step.holeRadius * worldPerPixel
    const light = m.particle_simulation.fieldLight(step) * worldPerPixel
    // The most a move can lose to the rounding of its end: half the gap between two floats there, a float
    // keeping 24 bits
    const lost = distance => {
      const place = Math.fround(Math.abs(step.holeWorldZ) + distance * radius)
      return 2 ** (Math.floor(Math.log2(place)) - 24) / light
    }
    t.near('light\'s move in a 60 Hz frame at the default size, hole radii', light / radius, 0.25, 1e-9)
    t.below('the most of the move a float loses at the end', lost(JET_LENGTH_MOST), 0.01)
    t.above('the most it loses at a twentieth past the end and on', Math.max(lost(JET_LENGTH_MOST * 1.05), lost(JET_LENGTH_MOST * 1.5)), 0.01)
  })

  law('A disc\'s gas is what its hole holds: energy per mass under 1, as on every circular orbit and below the escape speed, and not a jet\'s matter the field let go; the disc\'s heat, its census and its push read only that', t => {
    // boundTo and energySq read in Node as the step's text has them, round a hole of r_s 1 with light 1 whose
    // spin (its axis times its chi) is "spin" along z, at Gravity `gravity`
    const step = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const read = readGlsl(cutFunction(step, 'boundTo', ['energySq']).text)
    const shadow = m.units.SHADOW_RADII
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const at = (r, radial, around, light = 1, spin = 0, gravity = 1) => {
      const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
      numbers[STEP_SLOTS.gravityStrength] = gravity
      const [held, energy] = read({ r, radial, around, shadow, light, spin }, 'vec3 from = vec3(r, 0.0, 0.0); vec3 velocity = vec3(radial, around, 0.0); float held = float(boundTo(from, velocity, shadow, light, vec3(0.0, 0.0, spin), 0.0)); float energy = energySq(from, r, shadow, velocity, light, 0.0);', ['held', 'energy'], { u_step: numbers })
      return { held: held > 0.5, energy }
    }
    // Round a spinning hole the energy is Kerr's (kerrHeld), alpha gamma and the turn of space times the
    // angular momentum, omega L: at 2 r_s, spin 0.9, going round at 0.85 c by its own clock (w), alpha gamma is
    // 0.925 and omega L 0.089, so it is bound going against the spin and not going with it
    t.is('at 2 r_s, 0.85 c round a hole of no spin, bound', at(2, 0, 0.85).held, true)
    t.is('the same against a spin of 0.9, bound (0.836)', at(2, 0, -0.85, 1, 0.9).held, true)
    t.is('the same with it, not (1.014)', at(2, 0, 0.85, 1, 0.9).held, false)
    // With no pull the hole holds all of it, as Frame Drag's gate keeps its turn of space to Gravity above 0
    t.is('the same at Gravity 0, held: no pull throws nothing out', at(2, 0, 0.85, 1, 0.9, 0).held, true)
    // A circular orbit's speed by its own clock, in light's: u^2 = r_s / (2 r - 3 r_s)
    const circular = r => Math.sqrt(1 / (2 * r - 3))
    const last = at(3, 0, circular(3))
    t.near('the last stable orbit\'s energy squared, 8/9', last.energy, 8 / 9, 1e-12)
    t.is('the last stable orbit, bound', last.held, true)
    for (const r of [5, 20, 300]) t.is(`a circular orbit at ${r} r_s, bound`, at(r, 0, circular(r)).held, true)
    // Straight out, the escape speed is u^2 = r_s / r
    for (const r of [2, 20, 300]) {
      const escape = Math.sqrt(1 / r)
      t.near(`at ${r} r_s at the escape speed, energy squared 1`, at(r, escape, 0).energy, 1, 1e-12)
      t.is(`at ${r} r_s at 0.99 of it, bound`, at(r, 0.99 * escape, 0).held, true)
      t.is(`at ${r} r_s at 1.01 of it, not`, at(r, 1.01 * escape, 0).held, false)
    }
    t.is('a jet\'s matter let go at 100 r_g at half light\'s speed, not bound', at(50, 0.5 / Math.sqrt(0.75), 0).held, false)
    t.is('with no pull (no light) everything is, as before the jets', at(50, 5, 0, 0).held, true)
    // Who reads it: the heat of the step, and the gas's census and its meeting through gasBound
    t.is('the step\'s disc heat warms only what boundTo holds', (step.match(/if \(boundTo\([^;]*\)\) \{\s*shown \*= heated\(/g) ?? []).length, 1)
    t.is('the step meets the gas only where gasBound holds', (step.match(/!gasBound\(from, velocity, shadow\)\) return gas;/g) ?? []).length, 1)
    t.is('the census counts only what gasBound holds', (m.field_step.gasCensusVertexShaderSource.match(/!gasBound\(from, velocity, shadow\)\) return;/g) ?? []).length, 1)
  })
}
