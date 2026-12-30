// The mirrors: each law the scene writes twice, in GLSL for the graphics card and again in TypeScript or
// in a second shader, with the inputs both sides are run on and how far apart they may come out.
// `pnpm test` runs them in Node (scripts/laws/mirrors.mjs, the GLSL read by glsl_run.mjs), and
// `node scripts/lab.mjs mirrors` on the card.
//
// A row:
//   name       what the checks call it
//   law        what the two sides both say, in a line
//   sides      two of them: glsl(shader, function, { run, gives, uniforms }) or ts(module, function, run)
//   inputs     the cases, each an object of named numbers; both sides get them rounded to a float. Cases
//              that take seconds to lay stand in `later(() => cases)`, laid when the row is first run
//   tolerance  how far apart the sides may be on a card, in the measure below, with what sets it
//   said       how far apart in doubles, for a row whose GLSL side reads a table (below); SAID otherwise
//   waits      the package of docs/physics_plan.md that repairs a row a card does not hold today
//   inDoubles  true where the two sides part in doubles too, so the row's law in doubles waits for it as well
//
// A GLSL side names a function, never a line: it is cut out of the text the driver is given (shaderTexts)
// with all it reads (cut.mjs), its inputs floats of the row's names. `run` is the GLSL that calls it and
// `gives` the float expressions read back; a TypeScript side returns the same numbers in the same order.
// A run names no step number (s_<name>, a #define of the cut text, which glsl_run.mjs does not put into a
// run): it takes the number as an input of the row. A uniform the function reads is `uniforms(input)`'s, by name, for each input: its numbers, or for a
// sampler a table (glsl_run.mjs), sent as the renderer sends it, as many as it holds: a card sets nothing
// for another count and leaves it 0, so both readers refuse one. Every sampler the cut text declares is
// handed a table, one no branch of the row reads too (`roundShadow`): left out, it reads unit 0 on the card,
// where the lab's own target stands, and the draw is refused (lab/glsl.js says so). Two numbers a and b are
// |a - b| / max(1, |b|) apart (apart, below): their difference where they are small, their difference as
// a share of b where they are large.
//
// A row is held twice. In doubles the two texts say one thing to a millionth (SAID): the last digits of a
// constant written out in a shader. A function that reads a table between its points says what the
// points say, and its twin is then the law the table is made of, held to the table's own reach (`said`).
// On a card they part further, and `tolerance` is what a card's rounding does not trip and a constant
// changed on one side does: a card works in 32-bit floats, and under Direct3D its asin, acos and atan are
// short polynomials good to four digits, so that asin(0) comes back 0.0000675. A row a card does not hold
// within such a tolerance is a finding: it gets `waits`, and its tolerance stays what the law should hold
// to, with no input left out to pass it.
//
// The rows are a function of the scene's modules (`m.<module>.<its export>`, as the laws of scripts/laws/
// take them), so this file imports nothing of src/ and runs in Node and in a page alike. A module no row read
// before joins both lists of them: `MODULES` in scripts/laws.mjs, for Node, and the imports and `m` of
// scripts/lab/mirrors.js, for the card.
import { table } from './glsl_run.mjs'

// How far apart the two texts of any row may be in doubles
export const SAID = 1e-6

export const apart = (a, b) => (Number.isFinite(a) && Number.isFinite(b) ? Math.abs(a - b) / Math.max(1, Math.abs(b)) : a === b ? 0 : Infinity)

// The texts a GLSL side is cut out of, as the driver gets them
export const shaderTexts = m => ({
  composite: m.webgl_shaders.compositeFragmentShaderSource,
  'composite with the traced disc': m.webgl_shaders.compositeDiscFragmentShaderSource,
  'neutron star': m.neutron_shaders.neutronFragmentShaderSource,
  'neutron star beams': m.neutron_shaders.beamsFragmentShaderSource,
  'composite with the blast echo': m.webgl_shaders.compositeEchoFragmentShaderSource,
  'echo table': m.blast_echo.echoTableFragmentShaderSource,
  'composite with the moving echo': m.webgl_shaders.compositeMovingEchoFragmentShaderSource,
  'composite of the falling camera': m.composite_shader.compositeFallingFragmentShaderSource,
  'echo sheet table': m.blast_echo_moving.echoSheetFragmentShaderSource,
  'echo sheet outrun table': m.blast_echo_moving.echoSheetOutrunShaderSource,
  'galaxy map': m.galaxy_shaders.galaxyMapFragmentShaderSource,
  'galaxy crowd': m.galaxy_shaders.galaxyCrowdVertexShaderSource,
  'galaxies meet': m.galaxies_meet_shaders.meetStepFragment,
  step: m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL),
  sheet: m.webgl_shaders.gridVertexShaderSource,
  'line program': m.marks_program.marksVertexShaderSource,
  'flow program': m.line_shaders.flowVertexShaderSource,
  'photon program': m.photon_program.photonVertexShaderSource,
  'supernova knots': m.supernova_knots.supernovaKnotVertex,
  'neighbour star': m.donor_glsl.donorFragment,
  'sun lines': m.sun_corona.sunLineFragment,
  'sun skin': m.sun_corona.sunSkinFragment,
  'system body': m.system_shaders.systemBodyFragmentShaderSource,
  // The light time's table, which the step will join after BEHIND_GLSL (F43), whose angleOf it takes
  'light time': '#version 300 es\n' + m.webgl_shaders.BEHIND_GLSL + m.light_time.LIGHT_TIME_GLSL
})

const glsl = (shader, name, { run = '', gives, uniforms }) => ({ glsl: true, of: shader, function: name, run, gives, uniforms })
const ts = (module, name, run) => ({ of: module, function: name, run })

// Every way of taking one value of each list: { a: [1, 2], b: [3] } gives { a: 1, b: 3 } and { a: 2, b: 3 }
function each (lists) {
  let cases = [{}]
  for (const [name, values] of Object.entries(lists)) {
    cases = cases.flatMap(one => values.map(value => ({ ...one, [name]: value })))
  }
  return cases
}

// A row's inputs that take seconds to lay, a reference followed finely for each, are worked out when they are
// first read, and once: `later(() => inputs)` in their place. So a run that reads no such row (a law by its
// words, each process of `pnpm test`) pays nothing for them: laid with the rows they cost every start 6.4 s
const later = make => ({ later: make })
function laid (rows) {
  for (const row of rows) {
    const make = row.inputs.later
    if (!make) continue
    let made = null
    Object.defineProperty(row, 'inputs', { enumerable: true, get: () => (made ??= make()) })
  }
  return rows
}

// Distances from a well as shares of its throat: inside it, on its edge, and out to a thousand
const AWAY = [0.5, 1, 1.001, 1.01, 1.1, 1.5, 2, 3, 5, 10, 30, 100, 1000]

export function mirrorRows (m) {
  // A star's field by its numbers, laid once
  const starFields = new Map()
  const starField = (seed, activity, source) => {
    const name = [seed, activity, source].join(' ')
    if (!starFields.has(name)) {
      const field = m.sun.createSunField()
      m.sun.laySunField(field, { state: 0 }, seed, activity, 1, source)
      starFields.set(name, field)
    }
    return starFields.get(name)
  }
  // Two holes on the x axis, 6 and 20 apart, of sizes 2 and 1 (or 0.5), each taken no nearer than its floor,
  // light 20: bodies between them, near each floor, beside and far off, at rest, slow, fast and faster than
  // light by their own clocks. The holes stand still, or turn about their centre with the line between them
  // moving at 2 or 5 a frame across it (a tenth and a quarter of light's speed), the centre still or drifting
  // at 1.5 along the line, read where they stand and a frame and a half before
  const PAIR_PLACES = [[3, 0, 0], [-4, 2, 1], [2.5, 0.6, 0], [0, 5, 0], [-40, 30, 10]]
  const PAIR_SPEEDS = [[0, 0, 0], [5, 0, 0], [-12, 4, 6], [30, -10, 0]]
  const PAIR_INPUTS = [6, 20].flatMap(apart => [1, 0.5].flatMap(s2 => [[0, 0, 0], [2, 0, 1.5], [5, 1.5, 0]].flatMap(([w, dx, before]) =>
    [...PAIR_PLACES, [apart + 1.5, 0.3, -0.2], [apart / 2, 9, -7]].flatMap(([x, y, z]) => PAIR_SPEEDS.map(([vx, vy, vz]) =>
      ({ x, y, z, vx, vy, vz, apart, s1: 2, s2, f1: 2.1, f2: 1.05 * s2, light: 20, w, dx, shut: 0, before }))))))
  // Beside a second hole at 0.185 and 0.254 of light's speed, along its motion just outside its floor, where
  // -g_00 falls below 0 as round a boosted hole and the clock is the root that runs on (pairTime), each way: the
  // clock's row reads them. The pull there is the difference of terms a lapse near 0 divides (up to 2e6 where it is
  // tens elsewhere), which the two texts' sums for L, equal and in another order, leave 5e-6 apart in doubles
  const PAIR_FAST = [6, 20].flatMap(apart => [1.06, 1.08].flatMap(r => [[0, 5, 0], [0, 30, 0], [0, -5, 0], [3, 12, -2]].map(([vx, vy, vz]) =>
    ({ x: apart, y: r, z: 0, vx, vy, vz, apart, s1: 2, s2: 1, f1: 2.1, f2: 1.05, light: 20, w: 8, dx: 0, shut: 0, before: 0 }))))
  // The pair as pairAt places it: the holes' chords over a frame of 1, the main hole at the origin and the second
  // at apart along x, each moving across the line by its share of w and toward the other by its share of shut, and both
  // along it by dx
  const pairHolesOf = ({ apart, s1, s2, w, dx, shut = 0, before }) => m.pair_metric.pairAt([0, 0, 0], [apart, 0, 0],
    [dx + shut * s2 / (s1 + s2), -w * s2 / (s1 + s2), 0], [dx - shut * s1 / (s1 + s2), w * s1 / (s1 + s2), 0], [s1, s2], 1, before)
  const pairOf = input => {
    const { x, y, z, vx, vy, vz, s1, s2, f1, f2, light, chi1 = 0, chi2 = 0 } = input
    const out = [0, 0, 0, 0]
    const spins = [PAIR_AXES[0].map(c => c * chi1), PAIR_AXES[1].map(c => c * chi2)]
    m.pair_metric.pairMotion(m.pair_metric.pairRow({ ...pairHolesOf(input), sizes: [s1, s2], floors: [f1, f2], spins }, light), [x, y, z, vx, vy, vz], out)
    return out
  }
  // Where either hole spins: the main one fastest, both, and the second alone, each about an axis of its own
  const PAIR_AXES = [[0.48, -0.6, 0.64], [0, 0.8, 0.6]]
  const SPUN_INPUTS = [[0.998, 0], [0.5, 0.9], [0, 0.7]].flatMap(([chi1, chi2]) => PAIR_INPUTS.map(input => ({ ...input, chi1, chi2 })))
  const PAIR_SPINS = `vec3(${PAIR_AXES[0].map(c => c.toFixed(2)).join(', ')}) * chi1, vec3(${PAIR_AXES[1].map(c => c.toFixed(2)).join(', ')}) * chi2`
  // What a closing kick hands pairWhirled: its shares of the speed kept, of the flight and of the push (kickOver; a
  // hundredth of a frame, as a piece near a hole is: the pull changes by some 17 a frame for each unit of speed there,
  // and a kick of 0.4 of a frame handed its own rounding back seven times over), the
  // flight, the rest of the push and the turn of the piece it closes; and the twin's numbers for a row, the pull,
  // then b, N^2, the turn of space and dt / dtau (own: the speed made w, then N^2)
  const WHIRL = { closing: [0.98, 0.01, 0.01], flow: [0, 0, -0.5], rest: [0.3, -0.2, 0.1], turned: [0.01, 0.02, -0.015] }
  const WHIRL_KICK = Object.values(WHIRL).map(v => `vec3(${v.map(c => c.toFixed(3)).join(', ')})`).join(', ')
  const whirledOf = (input, own, rounds, fresh = false) => {
    const { x, y, z, vx, vy, vz, s1, s2, f1, f2, light, chi1 = 0, chi2 = 0 } = input
    const { pairWhirled, pairOwnTime, pairRow, PAIR_FIELD, PAIR_FIELD_CARRY, PAIR_FIELD_LAPSE, PAIR_FIELD_TURN } = m.pair_metric
    const spins = [PAIR_AXES[0].map(c => c * chi1), PAIR_AXES[1].map(c => c * chi2)]
    const field = new Float64Array(PAIR_FIELD)
    const kept = [vx, vy, vz]
    const pull = [0, 0, 0]
    pairWhirled(pairRow({ ...pairHolesOf(input), sizes: [s1, s2], floors: [f1, f2], spins }, light), [x, y, z], kept, own, WHIRL.closing, WHIRL.flow, WHIRL.rest, WHIRL.turned, rounds, field, pull, fresh)
    if (own) return [...pull, ...kept, field[PAIR_FIELD_LAPSE]]
    return [...pull, ...field.subarray(PAIR_FIELD_CARRY, PAIR_FIELD_CARRY + 3), field[PAIR_FIELD_LAPSE], ...field.subarray(PAIR_FIELD_TURN, PAIR_FIELD_TURN + 3), pairOwnTime(field, light, kept, 0)]
  }
  // The same pair in GLSL, for a row's run
  const PAIR_RUN = 'vec3 m1 = vec3(dx + shut * s2 / (s1 + s2), -w * s2 / (s1 + s2), 0.0); vec3 m2 = vec3(dx - shut * s1 / (s1 + s2), w * s1 / (s1 + s2), 0.0); ' +
    'vec4 turned = pairTurned(vec3(0.0), vec3(apart, 0.0, 0.0), m1, m2, 1.0); float closing = gapClosing(vec3(0.0), vec3(apart, 0.0, 0.0), m1, m2, 1.0); ' +
    'vec3 v1; vec3 w1; vec3 j1; vec3 v2; vec3 w2; vec3 j2; ' +
    'vec3 p1 = pairHoleAt(vec3(0.0), vec3(dx, 0.0, 0.0), vec3(apart, 0.0, 0.0), turned, closing, -s2 / (s1 + s2), before, v1, w1, j1); ' +
    'vec3 p2 = pairHoleAt(vec3(apart, 0.0, 0.0), vec3(dx, 0.0, 0.0), vec3(apart, 0.0, 0.0), turned, closing, s1 / (s1 + s2), before, v2, w2, j2);'

  // The star systems the row systemPush reads, each some frames in: round a lone hole, one that spins, a pair that turns,
  // a lone hole at other knobs with the system's time half as fast, and with no hole; a body within, one of half the hole's
  // mass and one far heavier farther off. As the step is sent them (fillStepSystem), a Schwarzschild radius and light 1
  const SKIES = [{}, { spin: [0, 0.4, -0.8] }, { second: 0.5 }, { knobs: { gravity: 0.5, gravityFalloff: 3, gravityRelativity: 0.4 }, farClock: 0.5, pace: 0.5 }, { hole: 0 }]
  const skies = new Map()
  const skyOf = index => {
    if (skies.has(index)) return skies.get(index)
    const { spin = [0, 0, 0], second = 0, knobs = {}, farClock = 1, pace = 1, hole = 1 } = SKIES[index]
    const written = m.star_system.starSystemText([
      { name: 'A', mass: 0.03, closest: 4, phase: -160, radius: 0.1 }, { name: 'B', mass: 0.5, closest: 9, phase: 70, tilt: 25, radius: 0.4 }, { name: 'C', mass: 3, closest: 60, phase: -60, tilt: 60, radius: 1 }
    ])
    const flown = m.system_motion.createStarSystem()
    const holes = m.system_motion.createSystemHoles()
    const tuning = { ...m.orbiters.createOrbitTuning(m.particle_store.useParticleStore.getState()), ...knobs }
    holes.masses.set([hole, second])
    holes.spins.set(spin)
    for (let frame = 0; frame < 12; frame++) {
      const angle = Math.sqrt(0.75 / 216) * 0.65 * frame
      for (let c = 0; c < 3; c++) {
        const line = 6 * [Math.cos(angle), Math.sin(angle), 0][c]
        holes.places[c] = -second / (1 + second) * line
        holes.places[3 + c] = 1 / (1 + second) * line
      }
      m.system_motion.stepStarSystem(flown, written, 0.65, 1 / 60, farClock, holes, tuning, [0, 0, 0])
    }
    const laid = m.step_system_rows.createStepSystem()
    m.step_system_rows.fillStepSystem(laid, flown, 1, 1, pace, 1e6, tuning, 0, 0, 0)
    const sent = {
      u_step: stepWith(m, { gravityFalloff: tuning.gravityFalloff, gravityRelativity: tuning.gravityRelativity, gravityFarClock: farClock }),
      u_systemHead: laid.head, u_systemBodies: laid.bodies
    }
    skies.set(index, { flown, tuning, pace, sent })
    return skies.get(index)
  }

  // What the composite is sent of the bodies that bend the sky (createSystemLens): the lens's share and the main hole's distance
  // by the row's "hole", a star beside the line of sight, a companion past the hole and a world near the camera
  const LENS_AHEAD = [0.02, -0.01, Math.sqrt(1 - 0.0005)]
  const LENS_SCENES = [[1, 0], [1, 28.9], [0.4, 28.9]]
  const lensOf = scene => {
    const lens = m.system_lens.createSystemLens()
    lens.set([3, ...LENS_SCENES[scene], 0, 3, 0.5, 30, 1, -4, 2, 41, 0.5, 2, 1, 9, 0.01])
    return lens
  }

  // What the camera that goes down into the hole counts a photon by, falling (1) or hovering (0)
  const fallFrameOf = (u, falls) => {
    const frame = [0, 0, 0, 0]
    m.falling_camera.fallFrame(frame, u, falls > 0.5)
    return frame
  }
  // The camera round a hole that spins, and the rays both sides of the rows below are handed: Distance r (r_s), the
  // spin, the angle from its axis, falling (1) or hovering (0)
  const fallSpunOf = ({ r, a, tilt, falls }) => {
    const frame = new Array(m.falling_spin.SPUN_FRAME).fill(0)
    return m.falling_spin.fallSpunFrame(frame, 1 / r, a, Math.cos(tilt), falls > 0.5) ? frame : null
  }
  const fallSpunUniforms = input => {
    const [kappa, gamma, beta, azimuth, a, cosine, sine, r, sigma, delta] = fallSpunOf(input)
    return { u_fallHole: [a, cosine, sine, r], u_fallSpun: [kappa, gamma, beta, azimuth], u_fallNorth: [0, 1, 0, sigma], u_fallEast: [0, 0, 1, delta] }
  }
  const fallSpunRays = ({ keep }) => [
    [30, 0.9, 1.57, 0], [3, 0.9, 1.2, 0], [1.3, 0.998, 1.57, 0], [1.05, 0.6, 0.4, 0], [0.75, 0.9, 0.02, 0], [30, 0.9, 1.57, 1], [2, 0.3, 1.57, 1], [1, 0.9, 1, 1], [0.6, 0.9, 1.57, 1], [0.5, 0.998, 1.57, 1], [0.2, 0.5, 2, 1]
  ].flatMap(([r, a, tilt, falls]) => {
    const input = { r, a, tilt, falls }
    const frame = fallSpunOf(input)
    return [[0, 0], [0.4, 0.5], [0.4, 3.5], [0.9, 2], [1.3, 5], [1.6, 0], [1.6, 3.1], [2.1, 1], [2.5, 4]].flatMap(([psi, chi]) => {
      const [up, north, east] = [Math.cos(psi), Math.sin(psi) * Math.sin(chi), Math.sin(psi) * Math.cos(chi)]
      const ray = []
      const lit = m.falling_spin.fallSpunAim(up, north, east, frame, ray)
      return keep(ray, lit) ? [{ ...input, up, north, east }] : []
    })
  })
  // And beside the ergosphere, where the sky is a point: rays across it, by its own size, round the hole's own ray. The
  // hole and the distance are floats before the rays are chosen, as the row hands them on: there a last digit is a share of
  // the sky
  const fallSpunPoint = () => [[1e-3, 0.95, 1.57], [1e-5, 0.95, 1.57], [1e-7, 0.95, 1.57], [1e-7, 0.95, 0.9], [1e-6, 0.3, 1.57], [1e-7, 0.95, 0.17]].flatMap(([left, ...hole]) => {
    const [a, tilt] = hole.map(Math.fround)
    const input = { r: Math.fround(m.falling_spin.fallSpunEnd(a, Math.cos(tilt), false) + left), a, tilt, falls: 0 }
    const frame = fallSpunOf(input)
    return [[0, 0], [0.4, 0.5], [0.4, 3.5], [0.8, 2], [0.8, 5]].flatMap(([out, chi]) => {
      const up = 1 / frame[1] + out * Math.sqrt(left) * 2.5 * Math.sin(chi)
      const north = out * Math.sqrt(left) * 2.5 * Math.cos(chi)
      const way = [up, north, -Math.sqrt(Math.max(1 - up * up - north * north, 0))]
      const ray = []
      return m.falling_spin.fallSpunAim(...way, frame, ray) && Math.abs(ray[0]) > 0.01 ? [{ ...input, up: way[0], north: way[1], east: way[2] }] : []
    })
  })
  const { DISC_CROSSINGS, discRadius, discRay, discRising, discShift } = m.disc_trace
  const { DISC_KERR_CROSSINGS, DISC_KERR_FLOATS, kerrDiscCrossings } = m.disc_kerr
  const { discHeat, discHeatPeak } = m.disc_heat
  const { lastOrbit } = m.kerr_orbit
  const { SHADOW_RADII } = m.units
  const { kerrRayFrom, shadowCurve } = m.kerr_trace
  const { comovingCamera, pastHorizon, comovingPast, comovingSeen, comovingShadow, comovingSweep, growthHorizon, sliceLead, shadowAngle, traceSweep } = m.lens_trace
  // The camera that moves with the growth round the default hole (F41): r_s worked out from Size's shadow seen 28.87
  // r_s off, at Expansion 1.2 (within the growth's horizon), 3 and 10 (past it), the growth 0.0257 a unit of Expansion
  const comovingCameras = () => [1.2, 3, 10].map(expansion => comovingCamera(1 / 28.87, 0.02567 * expansion))
  // and the default hole's cameras that move in with a shrinking space, Expansion -0.3, -1 and -3 (F41's remainder),
  // but one past the shrinking space's horizon, where no light reaches it on the law's own terms (-3)
  const shrinkingCameras = () => [-0.3, -1, -3].map(expansion => comovingCamera(1 / 28.87, 0.02567 * expansion)).filter(({ u, g }) => !pastHorizon(u, g))
  const { echoKerrTraced, echoStraight, echoTraced } = m.blast_echo
  // What the row of the echo round a hole that does not spin reads of a grain: its direction round the blast,
  // its distance and its distance and seen time together
  const echoSeenOf = ([across, away, tau]) => [across / Math.max(away, 1), away, away + tau]
  // A pixel of the echo round a hole that does not spin (F11) whose grain a millionth of its angle moves by under
  // a thousandth, or that sees none either way, the inputs rounded to a card's floats as both sides get them
  const echoSteady = input => {
    const { slope, u, depth } = Object.fromEntries(Object.entries(input).map(([name, value]) => [name, Math.fround(value)]))
    const seen = echoSeenOf
    const grain = echoTraced(slope, u, depth)
    const moved = echoTraced(Math.tan(Math.atan(slope) * (1 + 1e-6)), u, depth)
    if (grain[1] < 0 || moved[1] < 0) return grain[1] < 0 && moved[1] < 0
    return seen(moved).every((value, i) => apart(value, seen(grain)[i]) < 1e-3)
  }
  // The pixels of the echo round a spinning hole (F15), each with its reference's grain worked out once, in a
  // card's floats as both sides are handed them; kept where the reference sees a grain a millionth of the
  // pixel's angle does not move by more than a thousandth
  const echoKerrGrains = new Map()
  const echoKerrSeen = ({ psi, chi, spin, incl, u, depth }) => {
    const key = [psi, chi, spin, incl, u, depth].join()
    if (!echoKerrGrains.has(key)) echoKerrGrains.set(key, echoKerrTraced(psi, chi, spin, incl, u, depth, 0.004))
    return echoKerrGrains.get(key)
  }
  const echoKerrInputs = () => {
    const edges = new Float32Array(64)
    const inputs = []
    for (const spin of [0.5, 0.9]) {
      for (const incl of [Math.PI / 2, Math.PI / 3, Math.PI / 9]) {
        for (const u of [1 / 28.87, 1 / 769.8]) {
          shadowCurve(spin, incl, u, 64, edges)
          for (const depth of [-190, -5, 0, 5].map(radii => radii * SHADOW_RADII)) {
            for (const off of [1.05, 1.2, 2, 4, 8]) {
              for (let k = 0; k < 4; k++) {
                const input = Object.fromEntries(Object.entries({ psi: off * edges[1 + 16 * k], chi: (1 + 16 * k) * Math.PI / 32, spin, incl, u, depth }).map(([name, value]) => [name, Math.fround(value)]))
                if (Math.tan(input.psi) >= 1.2) continue
                const grain = echoKerrSeen(input)
                const moved = grain && echoKerrTraced(input.psi * (1 + 1e-6), input.chi, spin, input.incl, input.u, input.depth, 0.004)
                if (moved && moved.every((value, i) => apart(value / (i < 2 ? Math.max(moved[2], 1) : 1), grain[i] / (i < 2 ? Math.max(grain[2], 1) : 1)) < 1e-3)) inputs.push(input)
              }
            }
          }
        }
      }
    }
    return inputs
  }
  const { ECHO_PAIR_FRAME, ECHO_TABLE_ANGLES, ECHO_TABLE_RADII, ECHO_TABLE_SHAPE, PAIR_FINE, echoPairFrame, echoPairTraced, echoTable, echoTableShape, pairLeg } = m.blast_echo
  // Pairs a blast stands between (F13), in the main hole's r_s: the second hole's size as a share of the main
  // one's, the gap in radii, the orbit's tilt toward the camera in degrees, the blast's distance from the
  // camera. Size 0.7 at the default Distance 8, face on, edge on to 60 degrees and from the camera of a hole of
  // 0.3%; the presets' close pair, 0.8 at 4; and a second hole four times the main one at 30
  const ECHO_PAIRS = [
    { size: 0.7, gap: 8, tilt: 0, far: 28.87, wide: true },
    { size: 0.8, gap: 4, tilt: 0, far: 28.87 },
    { size: 0.7, gap: 8, tilt: 60, far: 28.87 },
    { size: 4, gap: 30, tilt: 30, far: 28.87 },
    { size: 0.7, gap: 8, tilt: 0, far: 769.8 }
  ]
  // The frame echoPairFrame works out for a pair and a sheet depth radii toward the camera: the blast far
  // ahead, the holes either side of it along the orbit's axis, tilted toward the camera
  const echoFrameOf = ({ size, gap, tilt, far, depth = 0 }) => {
    const apart = gap * SHADOW_RADII
    const toFirst = apart * size / (1 + size)
    const toSecond = apart / (1 + size)
    const turn = tilt * Math.PI / 180
    const first = [-toFirst * Math.cos(turn), 0, far + toFirst * Math.sin(turn)]
    const second = [toSecond * Math.cos(turn), 0, far - toSecond * Math.sin(turn)]
    const l1 = Math.hypot(...first)
    const l2 = Math.hypot(...second)
    const frame = new Float64Array(ECHO_PAIR_FRAME.length)
    echoPairFrame(frame, first[0] / l1, first[1] / l1, first[2] / l1, l1, 1, second[0] / l2, second[1] / l2, second[2] / l2, l2, size, depth * SHADOW_RADII)
    return frame
  }
  const echoShapeOf = pair => {
    const frame = echoFrameOf(pair)
    const F = ECHO_PAIR_FRAME
    return { d1: frame[F.d1], d2: frame[F.d2], s1: frame[F.first + 3], s2: frame[F.second + 3], shared: frame[F.shared] }
  }
  // A pixel aimed at the place ex and ey gaps from the blast across its plane
  const echoPairLook = ({ gap, far, ex, ey }) => ({ lookX: ex * gap * SHADOW_RADII, lookY: ey * gap * SHADOW_RADII, lookZ: far })
  // The reference's grain, worked out once an input: null where none is seen, or it lies within a photon sphere
  const echoSeen = new Map()
  const echoPairSeen = input => {
    const key = JSON.stringify(input)
    if (!echoSeen.has(key)) {
      const frame = echoFrameOf(input)
      const grain = echoPairTraced(frame, [input.lookX, input.lookY, input.lookZ])
      const F = ECHO_PAIR_FRAME
      const outside = hole => grain && Math.hypot(grain[0] - frame[hole], grain[1] - frame[hole + 1], grain[2] - frame[hole + 2]) > 1.5 * frame[hole + 3]
      echoSeen.set(key, outside(F.first) && outside(F.second) ? grain : null)
    }
    return echoSeen.get(key)
  }
  // The uniforms the renderer sends for that frame, and its table, traced as the pass traces it (echoTable,
  // the pass's twin), once a shape
  const echoTables = new Map()
  const echoPairUniforms = input => {
    const frame = echoFrameOf(input)
    const shape = echoTableShape(new Float64Array(ECHO_TABLE_SHAPE.length), frame, input.depth * SHADOW_RADII)
    const key = shape.join()
    if (!echoTables.has(key)) echoTables.set(key, table(ECHO_TABLE_ANGLES, ECHO_TABLE_RADII, echoTable(shape)))
    const F = ECHO_PAIR_FRAME
    const four = at => Array.from(frame.subarray(at, at + 4))
    return {
      u_echo: [0, input.depth * SHADOW_RADII, 1, 1],
      u_echoPair: [1, frame[F.shared], shape[ECHO_TABLE_SHAPE.r0], shape[ECHO_TABLE_SHAPE.span]],
      u_echoFirst: four(F.first),
      u_echoSecond: four(F.second),
      u_echoBlast: four(F.blast),
      u_echoSheet: four(F.sheet),
      u_echoLookX: Array.from(frame.subarray(F.look, F.look + 3)),
      u_echoLookY: Array.from(frame.subarray(F.look + 3, F.look + 6)),
      u_echoLookZ: Array.from(frame.subarray(F.look + 6, F.look + 9)),
      u_echoTable: echoTables.get(key)
    }
  }
  // The echo round a pair that moves or spins (F16, blast_echo_moving.ts). A pair as its light meets it, in the
  // main hole's r_s: the second hole of `size`, `gap` r_s off along x about their centre, turning about z at
  // Kepler's rate, each hole's spin, and how many times slower than the world's the light runs
  const {
    ECHO_SHEET, ECHO_SHEET_ANGLES, LIGHT_PAIR, SHEET_CLOCK_UNIFORMS, echoMovingFrame, echoMovingTraced, echoSheetShape, frameClockTable, heardBefore, lightFloor, movingLeg, movingLegFine,
    flowAt, hearLight, pairLaunch, sheetCell, sheetHere, sheetRel, sheetTexel
  } = m.blast_echo_moving
  const { LIGHT_FLOW, LIGHT_HEARD, lightMomentum } = m.pair_light_field
  const { PAIR_CLOCK, CLOCK_HOLES, clockHoles } = m.pair_clock
  const { closingSpan, closingTop, horizonGap } = m.companion
  const movingRate = ({ size, gap }) => Math.sqrt((1 + size) / 2) / gap ** 1.5
  // The pair's clock (pair_clock.ts) of a pair below that closes (`inspiral`, Peters' law that many times over) or
  // whose plane its spins turn (`precession` times nature's), at its Orbit Floor, the gap it stands at, so it turns
  // at the circle's rate (or below it at `floorShare` of the gap): the plane as its tilt sets it the one square to `normal`, the line along x, the spins
  // the pair's own, and the hole the two leave of 0.95 of their mass and spin 0.69 along the normal. None for a
  // circle
  const clockOf = (input, normal = [0, 0, 1]) => {
    const clock = new Float64Array(PAIR_CLOCK.length)
    if (!(input.inspiral > 0 || input.precession > 0)) return clock
    const { size, gap } = input
    const closing = 6.4 * input.inspiral * size * (1 + size)
    clock[PAIR_CLOCK.kepler] = Math.sqrt((1 + size) / 2)
    clock[PAIR_CLOCK.closing] = closing
    clock[PAIR_CLOCK.floor] = gap * (input.floorShare ?? 1)
    clock[PAIR_CLOCK.gap] = gap
    // The closing held below light and the two one where their horizons meet (E42), as stepPair has them
    clock[PAIR_CLOCK.meet] = horizonGap(size, Math.hypot(input.c1x, input.c1y, input.c1z), Math.hypot(input.c2x, input.c2y, input.c2z))
    clock[PAIR_CLOCK.top] = closingTop(clock[PAIR_CLOCK.kepler], 1, size, clock[PAIR_CLOCK.floor], clock[PAIR_CLOCK.meet])
    clock[PAIR_CLOCK.merger] = closing > 0 ? closingSpan(gap, clock[PAIR_CLOCK.meet], closing, clock[PAIR_CLOCK.top]) : Infinity
    clock[PAIR_CLOCK.precess] = 2 * input.precession / 8
    clock[PAIR_CLOCK.lean] = size * Math.sqrt(2 / (1 + size))
    clock[PAIR_CLOCK.ratio] = size
    clock[PAIR_CLOCK.share] = 1
    clock.set([input.c1x, input.c1y, input.c1z, size * size * input.c2x, size * size * input.c2y, size * size * input.c2z], PAIR_CLOCK.own)
    clock.set(normal, PAIR_CLOCK.base)
    clock.set([1, 0, 0], PAIR_CLOCK.line)
    clock.set([input.c1x, input.c1y, input.c1z, input.c2x, input.c2y, input.c2z], PAIR_CLOCK.spins)
    clock[PAIR_CLOCK.mergedSize] = closing > 0 ? 0.95 * (1 + size) : 0
    clock.set(normal.map(c => 0.69 * c), PAIR_CLOCK.mergedSpin)
    return clock
  }
  // The clock's table (clockTable of pair_clock.ts) as the card holds it, a table laid from its first row `row`
  // over the moments `from` to `to`, the rest of the texture empty (the other table's rows and the Sheet Marks' below them); and its five rows of four
  const { CLOCK_SPAN, CLOCK_TABLE, CLOCK_TEXTURE_ROWS, clockTable, clockTableRows } = m.pair_clock
  const clockTexture = lay => {
    const block = new Float32Array(CLOCK_TABLE.rows * CLOCK_TABLE.columns * 4)
    const span = new Float64Array(CLOCK_SPAN.length)
    const row = lay(block, span)
    const whole = new Float32Array(CLOCK_TEXTURE_ROWS * CLOCK_TABLE.columns * 4)
    whole.set(block, row * CLOCK_TABLE.columns * 4)
    return { texture: table(CLOCK_TABLE.columns, CLOCK_TEXTURE_ROWS, whole, { channels: 4 }), rows: clockTableRows(span, new Float64Array(20)) }
  }
  const clockTextures = new Map()
  // The clock as the sheet table's pass is sent it, by name, its table over the moments `from` to `to` as
  // sheetClockTable lays it, after the composite's
  const sheetClockUniforms = (clock, from, to) => {
    const key = JSON.stringify([Array.from(clock), from, to])
    if (!clockTextures.has(key)) {
      clockTextures.set(key, clockTexture((block, span) => {
        clockTable(clock, 0, from, to, CLOCK_TABLE.rows, block, span)
        return CLOCK_TABLE.rows
      }))
    }
    const { texture, rows } = clockTextures.get(key)
    return { ...Object.fromEntries(SHEET_CLOCK_UNIFORMS.map((name, k) => [`u_${name}`, Array.from(rows.subarray(4 * k, 4 * k + 4))])), u_clockTable: texture }
  }
  const SHEET_CLOCK = m.pair_clock.clockArgs('u_sheetClock')
  // What the sheet table's pass launches the blast's light by (sheetLaunch), of a pair with the blast at its centre
  const SHEET_LAUNCH = 'u_sheetWells, u_sheetEven, u_sheetOdd'
  const sheetLaunchUniforms = input => {
    const by = pairLaunch(new Array(12).fill(0), movingPairOf(input))
    return { u_sheetWells: by.slice(0, 4), u_sheetEven: by.slice(4, 8), u_sheetOdd: by.slice(8, 12) }
  }
  const movingPairOf = input => {
    const pair = new Float64Array(LIGHT_PAIR.length)
    pair[LIGHT_PAIR.first] = -input.gap * input.size / (1 + input.size)
    pair[LIGHT_PAIR.second] = input.gap / (1 + input.size)
    pair[LIGHT_PAIR.sizes] = 1
    pair[LIGHT_PAIR.sizes + 1] = input.size
    pair[LIGHT_PAIR.turn + 2] = movingRate(input)
    pair[LIGHT_PAIR.slow] = input.slow
    pair.set([input.c1x, input.c1y, input.c1z], LIGHT_PAIR.spins)
    pair.set([input.c2x, input.c2y, input.c2z], LIGHT_PAIR.spins + 3)
    pair.set(clockOf(input), LIGHT_PAIR.clock)
    return pair
  }
  // The closest pair the scene turns, two holes of Size 1 at Orbit Floor, a fifth of light's speed each; one of
  // unequal holes; the closest with both holes spinning off the orbit's axis; the default Distance 8 round light
  // three times slower than the world's; and the closest at Inspiral 1, its main hole of Spin 0.9 100 degrees
  // off the orbit's axis turning its plane at Precession 1 (F27): it closes 6% of its gap in 20 r_s / c and merges
  // 82 r_s / c on
  const MOVING_PAIRS = [
    { size: 1, gap: 5.7, slow: 1, c1x: 0, c1y: 0, c1z: 0, c2x: 0, c2y: 0, c2z: 0, inspiral: 0, precession: 0 },
    { size: 0.5, gap: 6, slow: 1, c1x: 0, c1y: 0, c1z: 0, c2x: 0, c2y: 0, c2z: 0, inspiral: 0, precession: 0 },
    { size: 1, gap: 5.7, slow: 1, c1x: 0.3, c1y: 0.2, c1z: 0.8, c2x: 0, c2y: -0.6, c2z: 0.5, inspiral: 0, precession: 0 },
    { size: 0.7, gap: 20.8, slow: 3, c1x: 0, c1y: 0, c1z: 0, c2x: 0, c2y: 0, c2z: 0, inspiral: 0, precession: 0 },
    { size: 1, gap: 5.7, slow: 1, c1x: 0.886, c1y: 0, c1z: -0.156, c2x: 0, c2y: 0, c2z: 0, inspiral: 1, precession: 1 }
  ]
  // The rows' names of MOVING_PAIRS, a row each
  const MOVING_ROUNDS = ['the closest pair', 'Size 0.5 at 6', 'the closest pair, both holes spinning', 'Size 0.7 at 20.8, Light Crossing 3',
    'the closest pair closing and precessing'].map((round, k) => ({ pairs: [k], round }))
  // The reference's light-time to a place, worked out once an input
  const movingLegs = new Map()
  const movingLegSeen = input => {
    const key = JSON.stringify(input)
    if (!movingLegs.has(key)) movingLegs.set(key, movingLegFine(movingPairOf(input), input.tx, input.ty, input.tz))
    return movingLegs.get(key)
  }
  // The frame of a pixel of the echo round such a pair: the blast `far` r_s ahead of the camera, the holes either
  // side of it along x, the pair turning about the camera's line of sight (`edge` 0, seen face on) or about the
  // picture's y (`edge` 1, seen edge on), the blast `since` r_s / c old, the sheet `depth` r_s toward the camera;
  // with the shape its table wants and the blast's own light-time to the camera, as the renderer lays them
  const movingFrames = new Map()
  const movingFrameOf = input => {
    const key = JSON.stringify([input.size, input.gap, input.slow, input.c1x, input.c1y, input.c1z, input.c2x, input.c2y, input.c2z, input.inspiral, input.precession,
      input.far, input.edge, input.since, input.depth])
    if (!movingFrames.has(key)) {
      const first = [-input.gap * input.size / (1 + input.size), 0, input.far]
      const second = [input.gap / (1 + input.size), 0, input.far]
      const l1 = Math.hypot(...first)
      const l2 = Math.hypot(...second)
      const frame = new Float64Array(ECHO_PAIR_FRAME.length)
      echoPairFrame(frame, first[0] / l1, first[1] / l1, first[2] / l1, l1, 1, second[0] / l2, second[1] / l2, second[2] / l2, l2, input.size, input.depth)
      const rate = movingRate(input)
      const clock = clockOf(input, input.edge > 0 ? [0, 1, 0] : [0, 0, 1])
      const lay = here => echoMovingFrame(frame, 0, input.edge > 0 ? rate : 0, input.edge > 0 ? 0 : rate, input.slow, input.c1x, input.c1y, input.c1z,
        input.c2x, input.c2y, input.c2z, here, clock)
      lay(0)
      const shape = echoSheetShape(new Float64Array(ECHO_SHEET.length), frame, input.depth, input.since)
      const here = sheetHere(shape)
      lay(here)
      movingFrames.set(key, { frame, shape, here, texels: new Map() })
    }
    return movingFrames.get(key)
  }
  // The reference's grain, worked out once an input: null where none is seen, or it lies past the sheet's table
  // (a ray a hole has turned round meets the sheet far off the frame)
  const movingSeen = new Map()
  const movingGrainSeen = input => {
    const key = JSON.stringify(input)
    if (!movingSeen.has(key)) {
      const { frame, shape, here } = movingFrameOf(input)
      const grain = here < 0 ? null : echoMovingTraced(frame, [input.lookX, input.lookY, input.lookZ], input.depth, input.since)
      movingSeen.set(key, grain && grain[3] < shape[ECHO_SHEET.r0] * (Math.exp(shape[ECHO_SHEET.span]) - 1) ? grain : null)
    }
    return movingSeen.get(key)
  }
  // The uniforms the renderer sends for that frame, and the sheet's table as its pass traces it (sheetTexel, the
  // pass's twin) round the place the reference's grain stands at: the sixteen texels a read there may take, the
  // rest of the table left with no light, since a whole table is a minute of this light in Node
  const movingUniforms = input => {
    const { frame, shape, here, texels } = movingFrameOf(input)
    const F = ECHO_PAIR_FRAME
    const S = ECHO_SHEET
    const data = new Float32Array(ECHO_SHEET_ANGLES * ECHO_TABLE_RADII).fill(m.blast_echo.ECHO_NONE)
    const grain = movingGrainSeen(input)
    if (grain) {
      const cell = sheetCell([0, 0], shape, ...sheetRel([0, 0, 0], frame, grain[0], grain[1], grain[2]))
      for (let row = Math.max(Math.floor(cell[1]) - 1, 0); row <= Math.min(Math.floor(cell[1]) + 2, ECHO_TABLE_RADII - 1); row++) {
        for (let k = -1; k <= 2; k++) {
          const column = ((Math.floor(cell[0]) + k) % ECHO_SHEET_ANGLES + ECHO_SHEET_ANGLES) % ECHO_SHEET_ANGLES
          const at = row * ECHO_SHEET_ANGLES + column
          if (!texels.has(at)) texels.set(at, sheetTexel(shape, column, row))
          data[at] = texels.get(at)
        }
      }
    }
    const four = at => Array.from(frame.subarray(at, at + 4))
    const three = at => Array.from(frame.subarray(at, at + 3))
    const turn = Math.hypot(...three(F.turn))
    return {
      u_echo: [0, input.depth, 1, 1],
      u_echoPair: [1, frame[F.shared], shape[S.r0], shape[S.span]],
      u_echoFirst: four(F.first),
      u_echoSecond: four(F.second),
      u_echoBlast: four(F.blast),
      u_echoSheet: four(F.sheet),
      u_echoTurn: [...three(F.turn).map(c => c / turn), turn],
      u_echoMoving: [frame[F.slow], here, lightFloor(frame[F.first + 3], ...three(F.firstSpin)), lightFloor(frame[F.second + 3], ...three(F.secondSpin))],
      u_echoFirstSpin: [...three(F.firstSpin), frame[F.lags]],
      u_echoSecondSpin: [...three(F.secondSpin), frame[F.lags + 1]],
      u_echoSeenX: four(F.seen),
      u_echoSeenY: four(F.seen + 4),
      u_echoSeenZ: four(F.seen + 8),
      u_echoSheetAxis: [...three(F.axis), frame[F.sight]],
      u_echoSheetTable: table(ECHO_SHEET_ANGLES, ECHO_TABLE_RADII, data),
      // (the clock's table as far back as a frame that shows the grain lit has it)
      ...clockOfFrame(frame, Math.max(input.since, grain ? grain[4] : 0))
    }
  }
  // The frame's clock as the composite is sent it: its table as frameClockTable lays it and its rows
  const clockOfFrame = (frame, since) => {
    const { texture, rows } = clockTexture((block, span) => {
      frameClockTable(frame, since, block, span)
      return 0
    })
    return { ...Object.fromEntries(['X', 'Y', 'Z', 'A', 'B'].map((name, k) => [`u_echoClock${name}`, Array.from(rows.subarray(4 * k, 4 * k + 4))])), u_clockTable: texture }
  }
  const { dent, sheetSlow, sheetSpace, sheetDepthAt, spaceScale } = m.space_grid
  const { flightKick, hubbleDrag } = m.base_speed
  const dragged = new Float64Array(3)
  const { RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, RAY_IMAGE_CHANNELS, rayImageTable, rayImpact, rayImpactSlopes } = m.ray_image
  const slopes = new Float64Array(3)
  const { blackBodyLight } = m.black_body
  const { heatColor, heldStill, kerrSeen, shiftLight, shiftTint } = m.shift_light
  const { LEAN_CELLS, surfaceHeat, surfaceLight } = m.star_surface
  const { createMagnetoField, decodeMagnetosphere, fillDipole, fillSurfaceLean, fillTwisted, loopLight } = m.magnetosphere
  const { tickAt, tickTime, setClock, createPhotonClock, photonCore, LONGEST_RUN } = m.photons
  const { mediumRadius, sheetRadius } = m.light_front
  const { kerrSheetSeen } = m.sheet_kerr
  const { ringTone, ringBend } = m.ring_modes
  // The camera's wave of a struck hole, the uniform's 88 floats (camera_wave.ts), M one second
  const cameraRing = m.ring_modes.createRing()
  const cameraWaveFloats = new Float32Array(m.camera_wave.CAMERA_WAVE_FLOATS)
  const unitOf = v => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l] }
  const cameraWaveData = ({ spin, distance, wobble, reached }) => {
    const k = unitOf([0.3, -0.5, 0.8])
    const f = unitOf([0.8, 0.48, 0])
    const sx = k[1] * f[2] - k[2] * f[1]
    const sy = k[2] * f[0] - k[0] * f[2]
    const sz = k[0] * f[1] - k[1] * f[0]
    m.ring_modes.strikeRing(cameraRing, spin, k[0], k[1], k[2], f[0], f[1], f[2], sx, sy, sz, 0.3736716844, 0.08896231569)
    m.camera_wave.cameraWave(cameraRing, distance + reached, 1, distance, wobble, [1, 0, 0, 0, 1, 0, 0, 0, 1], cameraWaveFloats)
    return Array.from(cameraWaveFloats)
  }
  const { mergerSum } = m.merger_ring
  // Four samples of the merger's table, eleven harmonics each, by name: as the GLSL's texels hold them, three
  // to a sample with the last one's fourth float 0, and as mergerSum takes them, 44 in turn
  const mergerName = (sample, part) => `h${sample}_${part}`
  const mergerTexels = [0, 1, 2, 3].map(sample => [0, 4, 8].map(first =>
    `vec4(${[0, 1, 2, 3].map(part => (first + part < 11 ? mergerName(sample, first + part) : '0.0')).join(', ')})`).join(', ')).join(', ')
  const mergerSamples = input => Array.from({ length: 44 }, (_, at) => input[mergerName(Math.floor(at / 11), at % 11)])
  // Samples to read: the unit oval's quadrupole turning 0.4 radians a sample, and every harmonic at once, of
  // sizes from 0.01 to 2 and signs of their own
  const mergerCases = [0, 1].map(kind => {
    const samples = {}
    for (let sample = 0; sample < 4; sample++) {
      for (let part = 0; part < 11; part++) {
        samples[mergerName(sample, part)] = kind === 0
          ? (part === 3 ? Math.cos(0.4 * sample) : part === 4 ? Math.sin(0.4 * sample) : 0) * 2 * Math.sqrt(Math.PI / 5)
          : Math.sin(1.7 * part + 2.3 * sample + 0.4) * (0.01 + ((part * 7 + sample * 3) % 5) / 2)
      }
    }
    return samples
  })
  // Ray Image's table as the renderer sends it (sendRayImage): three numbers a point, as 32-bit floats
  let rayTableMade = null
  let gasLightMade = null
  const gasLight = () => (gasLightMade ??= table(m.gas_light.GAS_TEXELS, 1, m.gas_light.gasTable(), { channels: 4, depth: m.gas_light.GAS_PARTS }))
  // The nebula's own two colours, as its settings start
  const gasTaken = () => m.gas_light.gasTaken({ r: 1, g: 84 / 255, b: 104 / 255 }, { r: 72 / 255, g: 216 / 255, b: 192 / 255 }, new Float64Array(m.gas_light.GAS_TAKEN))
  const rayTable = () => (rayTableMade ??= table(RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, rayImageTable(), { channels: RAY_IMAGE_CHANNELS }))
  const roundShadow = table(1, 1, [1])
  // Two outlines of spinning holes as the renderer sends them (kerr_shadow.ts): the main hole's in the texture's
  // first row of texels, the second's in its second, each a radius round the hole in round-shadow radii, two shapes
  // apart all the way round, so a read of one hole's row in the other's, or between the two, shows
  const OUTLINE_SAMPLES = m.kerr_shadow.SHADOW_SAMPLES
  const outlines = table(OUTLINE_SAMPLES, 2, Array.from({ length: 2 * OUTLINE_SAMPLES }, (_, at) => {
    const around = 2 * Math.PI * (at % OUTLINE_SAMPLES) / OUTLINE_SAMPLES
    return at < OUTLINE_SAMPLES ? 1 - 0.12 * Math.cos(around) : 0.9 + 0.08 * Math.sin(2 * around + 0.5)
  }))
  // The sweep of a ray of the impact parameter b past a camera `camera` from the hole (cameraLeg of
  // BEHIND_GLSL), summed finely: Gauss-Legendre's four points on each of sixteen stretches of its angle, u =
  // sin(t) / (b sqrt(1 - 1 / camera)), which reaches every ray through the camera (F44's find, 13.12.2026)
  const LEG_POINTS = [[0.0694318442, 0.1739274226], [0.3300094782, 0.3260725774], [0.6699905218, 0.3260725774], [0.9305681558, 0.1739274226]]
  const legOf = (b, camera) => {
    const rise = Math.sqrt(1 - 1 / camera)
    const beta = b * rise
    const end = Math.asin(Math.min(beta / camera, 1))
    let sum = 0
    for (let i = 0; i < 16; i++) {
      for (const [at, weight] of LEG_POINTS) {
        const turn = (i + at) * end / 16
        const u = Math.sin(turn) / beta
        sum += weight / Math.sqrt(1 - b * b * u * u * (1 / camera - u) / Math.cos(turn) ** 2)
      }
    }
    return sum * end / (16 * rise)
  }
  // The two images of a point as a camera near the hole sees them, by the ray itself, the twin of the row
  // imageShift: a hole straight ahead, `hw` r_s off, on a picture of the focal length `ez` px, and a point
  // seen `ax` px from its centre, `away` r_s from the camera. Each image's b is halved to where b =
  // rayImpact(r, sweep + leg(b)); its place is the row's own law of the picture (the second where the camera
  // sees its ray, the primary where the straight line is drawn, moved by the turn of its ray from that
  // line's), and its light its place over the point's times how its place moves as the point steps outward
  // on the picture: the ray's own slopes (rayImpactSlopes) and the leg's, a ten-thousandth of b either side.
  // Last, the way each image's light leaves the point, its x and its depth: at the angle from the radius whose
  // sine is b sqrt(1 - 1 / r) / r, outward while b grows with the sweep, round the hole toward the camera for
  // the primary image and away from it for the second
  const imagesOf = ({ ax, away, hw: camera, ez: focal }) => {
    const x = ax * away / focal
    const r = Math.hypot(x, camera - away)
    const psi = Math.atan2(x, camera - away)
    const pace = away / focal
    const scale = Math.sqrt(1 - 1 / camera) / camera
    const seen = b => b * scale / Math.sqrt(1 - (b * scale) ** 2)
    const seenSlope = b => scale / (1 - (b * scale) ** 2) ** 1.5
    const places = []
    const lights = []
    const leaves = []
    for (const other of [false, true]) {
      const sweep = other ? 2 * Math.PI - psi : psi
      let low = 1e-9
      let high = camera / Math.sqrt(1 - 1 / camera) * (1 - 1e-12)
      for (let i = 0; i < 60; i++) {
        const b = 0.5 * (low + high)
        if (rayImpact(1 / r, sweep + legOf(b, camera)) > b) low = b
        else high = b
      }
      const b = 0.5 * (low + high)
      rayImpactSlopes(1 / r, sweep + legOf(b, camera), slopes)
      const legSlope = (legOf(b * 1.0001, camera) - legOf(b * 0.9999, camera)) / (0.0002 * b)
      const psiPace = (camera - away) / (r * r) * pace * (other ? -1 : 1)
      const bPace = (-slopes[0] / (r * r) * (x / r) * pace + slopes[1] * psiPace) / (1 - slopes[1] * legSlope)
      const sine = Math.min(b * Math.sqrt(1 - 1 / r) / r, 1)
      const cosine = Math.sign(slopes[1]) * Math.sqrt(1 - sine * sine)
      const turned = other ? -sine : sine
      leaves.push(cosine * x / r - turned * (camera - away) / r, cosine * (away - camera) / r - turned * x / r)
      if (other) {
        places.push(-focal * seen(b))
        lights.push(focal * seen(b) / ax * Math.abs(focal * seenSlope(b) * bPace))
        continue
      }
      // The straight line's b, the camera's distance times the sine of the point's angle from the hole's way
      const sight = Math.hypot(x, away)
      const straight = camera * x / sight
      const place = ax + focal * (seen(b) - seen(straight))
      places.push(place)
      lights.push(place / ax * Math.abs(1 + focal * (seenSlope(b) * bPace - seenSlope(straight) * camera * away / (sight * sight * sight) * away * pace)))
    }
    return [...places, ...lights, ...leaves]
  }
  // Cameras from 3 r_s to the 770 of Size 0.3%, and points from inside the photon sphere to 10 000 r_s,
  // in front of the hole, beside it and behind it: those whose two images both stand on a frame, no more
  // than 55 degrees from the hole's way (a frame's corner is 49 degrees off its axis). From the nearest
  // camera, 2 r_s (CLOSEST_CAMERA), the shadow's edge itself stands 64 degrees off, and no second image
  // is on a frame. The rows imageShift and imageLeaving
  // The light time's table as the renderer will send it, and the images of points round the hole whose times
  // the row imageTime reads: each image's b the ray's own through the point, solved with the leg summed
  // finely, and its sweep with the camera's leg
  const { LIGHT_TIME_HEIGHT, LIGHT_TIME_COLUMNS, LIGHT_TIME_CHANNELS, lightTimeTable, imageLightTime, outTime, comovingLightTime, leavingCosine, kerrImageTime, kerrRay, kerrTiltTime } = m.light_time
  let timeTableMade = null
  const timeTable = () => (timeTableMade ??= table(LIGHT_TIME_COLUMNS, LIGHT_TIME_HEIGHT, lightTimeTable(), { channels: LIGHT_TIME_CHANNELS }))
  // Those a frame can show: no more than 55 degrees off the camera's axis
  const timedPoints = () => [[3, [1.6, 2.5]], [12, [1.6, 3, 6, 11]], [28.9, [1.6, 3, 6, 12, 25, 100, 1000]]].flatMap(([camera, distances]) =>
    distances.flatMap(far => [10, 45, 90, 135, 170].filter(degrees => {
      const psi = degrees * Math.PI / 180
      return camera - far * Math.cos(psi) > far * Math.sin(psi) / Math.tan(55 * Math.PI / 180)
    }).flatMap(degrees => [false, true].map(other => {
      const psi = degrees * Math.PI / 180
      const sweep = other ? 2 * Math.PI - psi : psi
      let low = 1e-9
      let high = camera / Math.sqrt(1 - 1 / camera) * (1 - 1e-12)
      for (let i = 0; i < 60; i++) {
        const b = 0.5 * (low + high)
        if (rayImpact(1 / far, sweep + legOf(b, camera)) > b) low = b
        else high = b
      }
      const b = 0.5 * (low + high)
      return { far, swept: sweep + legOf(b, camera), b, camera }
    }))))
  // The images whose light time by McVittie's clock the row mcVittieTime reads (F41): round the default hole's
  // comoving cameras (comovingCameras), places on a frame, each image's b the ray's own through the place (solved as
  // timedPoints solves it), those whose light the comoving camera receives: g b under 0.95, and light leaving a place
  // past the growth's horizon only outward
  const comovingTimedPoints = (cameras = comovingCameras()) => cameras.flatMap(({ u, g }) => {
    const camera = 1 / u
    return [3, 6, 20, 0.6 * camera].flatMap(far => [10, 45, 90, 135, 170].filter(degrees => {
      const psi = degrees * Math.PI / 180
      return camera - far * Math.cos(psi) > far * Math.sin(psi) / Math.tan(55 * Math.PI / 180)
    }).flatMap(degrees => [false, true].map(other => {
      const psi = degrees * Math.PI / 180
      const sweep = other ? 2 * Math.PI - psi : psi
      let low = 1e-9
      let high = camera / Math.sqrt(1 - 1 / camera) * (1 - 1e-12)
      for (let i = 0; i < 60; i++) {
        const b = 0.5 * (low + high)
        if (rayImpact(1 / far, sweep + legOf(b, camera)) > b) low = b
        else high = b
      }
      const b = 0.5 * (low + high)
      return { far, swept: sweep + legOf(b, camera), b, camera, g }
    })))
  }).filter(({ far, swept, b, g }) => Math.abs(g) * b < 0.95 && (g > 0 ? leavingCosine(1 / far, swept, b) >= 0 || (1 - 1 / far) / (far * far) > g * g : (1 - 1 / far) / (far * far) > g * g))
  // The law's root for the row retardedDelay: a place `px`, `pz` of the camera's measure round a hole `hz` px of shadow
  // 1 000 deep and as far from the camera's plane (its r_s hz / SHADOW_RADII, light a r_s a frame), carried with the
  // growth `g`: the first time s, in frames, at which the light of its primary image from where its line put it s + the
  // step's slice lead back by McVittie's clock (comovingPast, sliceLead) takes s to come, by bisection, within 3 000
  // frames; -1 for none. Its light's time is NaN where none reaches the camera, which counts as none arriving
  // The step's numbers of McVittie's comoving frame round a hole of growth `g` whose shadow is `hz` px at the pivot 1 000
  // deep, the focal length 1 000 px, as advance sets them (particle_simulation.ts, step_numbers.ts): the turnaround
  // radius is the growth's own, either way
  const comovingFrame = (g, hz) => {
    const lift = turnaroundLift(Math.abs(g))
    const turn = m.units.PHOTON_SPHERE + lift
    return { holeDepth: 1000, focal: 1000, holeLift: lift, holeTurn: turn, holeWay: Math.sign(g), holeFlow: Math.sign(g) / Math.sqrt(2 * turn),
      holeRoot: Math.sqrt(lift), holeTop: 2 * Math.sqrt(lift * turn), holeScale: SHADOW_RADII / (hz * turn), holeHalf: 0.5 / lift }
  }
  const rootsMade = new Map()
  const retardedRoot = ({ px, pz, hz, g }) => {
    const key = [px, pz, hz, g].join()
    if (rootsMade.has(key)) return rootsMade.get(key)
    const unit = hz / SHADOW_RADII
    const camera = 1000 / unit
    const dx = Math.abs(px) / unit
    const dz = (pz - 1000) / unit
    const far = Math.hypot(dx, dz)
    const psi = Math.atan2(dx, -dz)
    const lead = sliceLead(far, camera, g)
    const late = s => {
      // a place its line put inside the hole's horizon sends no light (growthReach)
      const now = comovingPast(1 / far, s + lead, g)
      if (!(now < 1)) return Infinity
      const place = Math.max(1 / now, 1.01)
      let low = 1e-9
      let high = camera / Math.sqrt(1 - 1 / camera) * (1 - 1e-12)
      for (let i = 0; i < 60; i++) {
        const b = 0.5 * (low + high)
        if (rayImpact(1 / place, psi + legOf(b, camera)) > b) low = b
        else high = b
      }
      const b = 0.5 * (low + high)
      const time = comovingLightTime(1 / place, b, camera, g, leavingCosine(1 / place, psi + legOf(b, camera), b) < 0)
      return Number.isFinite(time) ? time - s : Infinity
    }
    let root = -1
    let before = late(0)
    for (let s = 4; s <= 3000 && root < 0; s += 4) {
      const now = late(s)
      if (Number.isFinite(before) && Number.isFinite(now) && before > 0 && now <= 0) {
        let low = s - 4
        let high = s
        for (let i = 0; i < 50; i++) {
          const mid = 0.5 * (low + high)
          if (late(mid) > 0) low = mid
          else high = mid
        }
        root = 0.5 * (low + high)
      }
      before = now
    }
    rootsMade.set(key, root)
    return root
  }
  const imagedPoints = () =>[[3, [1.2, 1.8, 2.7]], [5, [1.8, 3, 4.5, 20]], [12, [1.8, 4, 6, 11, 100]], [29, [1.8, 4, 10.4, 52, 1000, 10000]], [770, [1.8, 6, 100, 700, 3000]]]
    .flatMap(([camera, radii]) => radii.flatMap(r => [10, 45, 90, 135, 170].map(degrees => {
      const psi = degrees * Math.PI / 180
      const away = camera - r * Math.cos(psi)
      return { ax: 1000 * r * Math.sin(psi) / away, away, hz: 1000 * SHADOW_RADII / camera, hw: camera, ez: 1000 }
    })))
    .filter(input => {
      const frame = 1000 * Math.tan(55 * Math.PI / 180)
      return input.away > 0 && input.ax < frame && imagesOf(input).slice(0, 2).every(place => Math.abs(place) < frame)
    })
  // The table of a neutron star's field's lean at its surface (fillSurfaceLean), the star 3 r_s deep, at a
  // twist: the untwisted dipole's at 0, its magnetosphere's twisted field otherwise. As the scene holds it, in
  // doubles, and as the renderer sends it (sendNeutron of system_pass.ts): 32-bit floats, two
  // cells to a vector of u_neutronLean
  let magnetosphere = null
  const leanTables = new Map()
  const leansAt = twist => {
    if (!leanTables.has(twist)) {
      const field = createMagnetoField()
      if (twist > 0) fillTwisted(field, magnetosphere ??= decodeMagnetosphere(m.magnetosphere_table.MAGNETOSPHERE_TABLE), 1 / 3, twist)
      else fillDipole(field, 1 / 3)
      const held = fillSurfaceLean(field, new Float64Array(2 * LEAN_CELLS))
      leanTables.set(twist, { held, sent: Array.from(new Float32Array(held)) })
    }
    return leanTables.get(twist)
  }

  // Rays past a spinning hole: three spins, the camera near the axis, off it and in the equator, from 10 to
  // 1000 Schwarzschild radii away, each pixel by its angle from the hole and round it. The angles from the
  // hole are shares of the shadow a hole without spin would have: a quarter (inside every shadow), then from
  // 1.6 up, clear of the widest a spinning hole's shadow reaches (1.35 on the side that turns away: on the
  // shadow's edge itself the ray's roots lose their digits, as kerr_glsl.ts says), and three that face away
  const kerrRays = []
  for (const { spin, incl, u } of each({ spin: [0.3, 0.9, 0.998], incl: [0.3, 1, Math.PI / 2], u: [0.1, 0.02, 0.001] })) {
    const shadow = shadowAngle(u)
    for (const psi of [0.25 * shadow, 1.6 * shadow, 2.2 * shadow, 4 * shadow, 1.3, 1.9, 2.6]) {
      for (let turn = 0; turn < 8; turn++) {
        const chi = 0.3 + turn * Math.PI / 4
        kerrRays.push({
          sinPsi: Math.sin(psi), cosPsi: Math.cos(psi), sinChi: Math.sin(chi), cosChi: Math.cos(chi),
          spin, cosIncl: Math.cos(incl), sinIncl: Math.sin(incl), u
        })
      }
    }
  }

  // Rays past a spinning hole that cross a traced disc: spins 0.5, 0.9 and 0.998; the camera near the axis, off
  // it and near the equator, 20 and 1000 r_s away; the disc in the spin's equator going with it, against it,
  // and tilted from it; pixels from inside the shadow to four times it, round the hole. A ray is read where it
  // is settled (discKerrSettled): a millionth of its angle either way leaves each crossing there or gone and
  // moves it by under a tenth of the tolerance, as floats move it (beside the horizon the drag winds a ray
  // round without end, and its place there is no float's)
  const discKerrSettled = input => {
    const { sinPsi, cosPsi, sinChi, cosChi, spin, cosIncl, sinIncl, u, nx, ny, nz } = input
    const runs = [-1e-6, 0, 1e-6].map(share => {
      const psi = Math.atan2(sinPsi, cosPsi) * (1 + share)
      const out = new Float64Array(DISC_KERR_CROSSINGS * DISC_KERR_FLOATS + 4)
      kerrDiscCrossings(Math.sin(psi), Math.cos(psi), sinChi, cosChi, spin, cosIncl, sinIncl, u, [nx, ny, nz], out)
      return out
    })
    for (let i = 0; i < DISC_KERR_CROSSINGS; i++) {
      const at = i * DISC_KERR_FLOATS
      const there = runs[1][at + 6]
      for (const run of [runs[0], runs[2]]) {
        if (run[at + 6] !== there) return false
        if (there > 0 && Math.abs(1 / run[at] - 1 / runs[1][at]) > 1e-5) return false
        for (let k = 1; k <= 3; k++) if (Math.abs(run[at] * run[at + k] - runs[1][at] * runs[1][at + k]) > 3e-4) return false
        // Within a thousandth of the horizon's radius of it the drag and p_r have no end, a step ends past the
        // horizon, and its light comes out shifted to g^4 under 1e-6: no float's
        if (there > 0 && runs[1][at] < 1.001 * (1 + Math.sqrt(1 - spin * spin))) return false
        // du/dtau, as the row reads it
        const climb = out => out[at + 5] * (1 - 2 / Math.max(out[at], 1) + spin * spin / Math.max(out[at] * out[at], 1))
        if (there > 0 && Math.abs(climb(run) - climb(runs[1])) > 1e-5) return false
      }
    }
    return true
  }
  const discKerrRays = later(() => {
    const rays = []
    const tilted = [0.3, 0.2, Math.sqrt(1 - 0.13)]
    for (const { spin, incl, u, normal } of each({ spin: [0.5, 0.9, 0.998], incl: [0.3, 1.2, 1.5], u: [0.05, 0.001], normal: [[0, 0, 1], [0, 0, -1], tilted] })) {
      const shadow = shadowAngle(u)
      for (const share of [0.6, 0.9, 1.3, 1.7, 2.5, 4]) {
        for (const chi of [0.4, 2.0, 3.6, 5.2]) {
          const psi = share * shadow
          const ray = {
            sinPsi: Math.sin(psi), cosPsi: Math.cos(psi), sinChi: Math.sin(chi), cosChi: Math.cos(chi),
            spin, cosIncl: Math.cos(incl), sinIncl: Math.sin(incl), u, nx: normal[0], ny: normal[1], nz: normal[2]
          }
          if (discKerrSettled(ray)) rays.push(ray)
        }
      }
    }
    return rays
  })

  // Rays past a hole that does not spin, for cameras 1 / u Schwarzschild radii away, by their angle from
  // the hole: shares of its shadow from 2% outside it (inside, the shadow covers the ray and the sweep is
  // taken at its edge, where it has no end) to thirty, which is as far as a frame reaches; angles across
  // the sky; square to the hole on either side; and facing away
  const sweptRays = cameras => {
    const rays = []
    for (const u of cameras) {
      const shadow = shadowAngle(u)
      const byShadow = [1.02, 1.1, 1.5, 3, 10, 30].map(share => share * shadow).filter(theta => theta < 1.5)
      const across = [0.2, 0.5, 0.8, 1.2].filter(theta => theta > 1.02 * shadow)
      for (const theta of [...byShadow, ...across, 1.56, 1.58, 1.8, 2.2, 2.6, 3]) rays.push({ theta, u })
    }
    return rays
  }

  // A crossing of the equator is settled when two thousandths of a radian either way leave it there or
  // gone: at the end of a ray's sweep and at the horizon the two sides may round to either
  const discSettled = ({ slope, u, phi0 }) => {
    const ray = discRay(slope, u)
    for (let i = 0; i < DISC_CROSSINGS; i++) {
      const phi = phi0 + i * Math.PI
      const there = discRadius(ray, phi) > 0
      if (discRadius(ray, phi - 0.002) > 0 !== there || discRadius(ray, phi + 0.002) > 0 !== there) return false
    }
    return true
  }


  // Places of a neutron star's face: a flat ball's, its light leaving it facing the pixel, and a star 3 r_s
  // deep whose gravity bends its light (rayImpact: the pixel at which each place is seen); its spin's axis up
  // and leaning 10 degrees toward the camera, the magnetic pole 30 degrees from it at three turns; a million
  // kelvin and four thousand, still and untwisted, turning at 0.29 of light's speed twisted by 0.5 rad, and
  // at 0.6 with a hot spot twisted by 0.94, near the most the star holds (0.95); seen by cameras far away, 28.9
  // r_s from a hole (0.0255 doublings bluer, climbSeen) and 3 r_s (0.29)
  const neutronPlaces = () => {
    const { poleScale, starFrame } = m.star_surface
    const deep = 1 / 3
    const edge = m.ray_image.raySweep(deep, 1 / (deep * Math.sqrt(1 - deep)), false)
    const rim = 1 / (deep * Math.sqrt(1 - deep))
    const faces = []
    for (const turn of [0.4, 2.1, 4]) {
      for (const share of [0, 0.3, 0.6, 0.9, 0.99]) {
        const mu = Math.sqrt(1 - share * share)
        faces.push({ ax: share * Math.cos(turn), ay: share * Math.sin(turn), az: mu, mu, lean: 1 })
      }
      for (const part of [0.1, 0.4, 0.7, 0.95]) {
        const psi = edge * part
        const share = rayImpact(deep, psi) / rim
        faces.push({ ax: Math.sin(psi) * Math.cos(turn), ay: Math.sin(psi) * Math.sin(turn), az: Math.cos(psi), mu: Math.sqrt(1 - share * share), lean: share / Math.sin(psi) })
      }
    }
    const tilt = 80 * Math.PI / 180
    const spin = { sx: 0, sy: Math.sin(tilt), sz: Math.cos(tilt) }
    const frame = new Float64Array(6)
    const poles = [0, 2, 4].map(turned => {
      starFrame(spin.sx, spin.sy, spin.sz, 1, 0, 0, turned, 30 * Math.PI / 180, frame)
      return { mx: frame[3], my: frame[4], mz: frame[5] }
    })
    const heats = [1e6, 4000].flatMap(pole => [
      { kelvin: pole * Math.sqrt(1 - deep), scale: poleScale(pole), spotHeat: 0, speed: 0, doppler: 1, beam: 4, twist: 0, seen: 0 },
      { kelvin: pole * Math.sqrt(1 - deep), scale: poleScale(pole), spotHeat: 0, speed: 0.29, doppler: 1, beam: 4, twist: 0.5, seen: 0.0255 },
      { kelvin: pole * Math.sqrt(1 - deep), scale: poleScale(pole), spotHeat: 81, speed: 0.6, doppler: 2, beam: 3, twist: 0.94, seen: 0.29 }
    ])
    return faces.flatMap(face => poles.flatMap(pole => heats.map(heat => ({
      ...face, ...spin, ...pole, ...heat, chi: 1 / 16, spotInside: Math.cos(0.15), spotOutside: Math.cos(0.3), darkening: 0.6
    }))))
  }
  // Pulsars: the fastest known, the Crab, one of a second round a star near the photon sphere and one turning against its
  // spin round a wide one, and the slowest known, each with its dipole's gauss
  const beamStars = [
    { period: 0.0014, gauss: 9, well: 0.28, way: 1 }, { period: 0.0334, gauss: 12.9, well: 0.28, way: 1 }, { period: 1, gauss: 12, well: 0.6, way: 1 },
    { period: 1, gauss: 12, well: 0.02, way: -1 }, { period: 76, gauss: 14, well: 0.33, way: 1 }
  ]
  const BEAM_POSE = { camera: 62, reach: 40 }
  // Some of them through pixels a twentieth of the star's radius wide, as a small star is drawn, which the slowest
  // pulsar's beam is thinner than out to six radii
  const BEAM_BLUR = 0.01
  const beamShapes = new Map()
  // The shape advance lays for one of them, and what the renderer sends of it
  const beamShapeOf = ({ period, gauss, well, way }) => {
    // An input is rounded to a float, the shape's star with it
    const key = [period, gauss, well, way].join()
    let shape = beamShapes.get(key)
    if (!shape) beamShapes.set(key, shape = m.pulsar_beam.layBeamShape(period, gauss, 1, well, way, m.pulsar_beam.createBeamShape()))
    return shape
  }
  const beamSent = input => {
    const shape = beamShapeOf(input)
    return {
      u_beam: [1, shape.lag, shape.height, input.reach],
      u_beamEdge: [shape.cos, shape.sin, shape.bend, shape.open],
      u_beamStar: [shape.well, input.camera]
    }
  }
  // Rays of a camera at those stars, the axis leaning toward it: over the face, by the rim, beside a beam and through
  // one, and past the star's far side; a camera inside a beam that comes over it
  const beamRays = () => {
    const { starFrame } = m.star_surface
    const tilt = 70 * Math.PI / 180
    const spin = { sx: 0, sy: Math.sin(tilt), sz: Math.cos(tilt) }
    const frame = new Float64Array(6)
    return beamStars.flatMap(star => [0.6, 4.4].flatMap(turned => {
      starFrame(spin.sx, spin.sy, spin.sz, 1, 0, 0, turned, 50 * Math.PI / 180, frame)
      const pole = { mx: frame[3], my: frame[4], mz: frame[5] }
      const toBeam = Math.atan2(pole.my, pole.mx)
      return [[0.004, 0], [0.012, 0], [0.03, 0], [0.1, 0], [0.3, 0.02], [0.03, 2], [0.2, Math.PI], [1.2, 0]].map(([theta, aside]) => ({
        ...star, ...BEAM_POSE, ...spin, ...pole, depth: star.well, beam: 4, blur: turned > 1 ? BEAM_BLUR : 0, right: Math.cos(toBeam + aside), up: Math.sin(toBeam + aside), sine: Math.sin(theta), cosine: Math.cos(theta)
      }))
    }))
  }
  // Cosines from a neutron star's magnetic north pole, both hemispheres: its ends, the magnetic equator, points
  // of the lean's table (k / 128) and places between them, and the hot spot's edges (cos 0.15 and cos 0.3)
  const fromPole = [0, 0.001, 1 / 128, 0.0123, 0.2, 0.25, 0.33, 0.5, 0.61, 0.77, 0.9, 0.95, 0.96, 0.98, 0.99, 0.999, 1]
  const heatPlaces = () => [0, 0.5, 0.94].flatMap(twist => [1 / 16, 2.5 ** -4].flatMap(chi => [
    { spotInside: 1, spotOutside: 0, spotHeat: 0 },
    { spotInside: Math.cos(0.15), spotOutside: Math.cos(0.3), spotHeat: 81 }
  ].flatMap(spot => fromPole.flatMap(c => (c > 0 ? [c, -c] : [c]).map(signed => ({ c: signed, chi, twist, ...spot }))))))
  const kerr = m.kerr_orbit
  const { grownCapture, grownHorizon, holeWell, horizonRadius, leastCapture, leastRoom, shellPace, turnaroundLift } = m.units
  // Bodies round a spinning hole for Kerr's rows: places from near the pole of the fastest spin's horizon out to
  // twenty r_s, moving every way, about the scene's z and a tilted axis, at half the fastest spin and the
  // fastest; each with its constants as kerrHeld gives them, which kerrPull, kerrTurn and kerrClock are handed
  const held = new Float64Array(4)
  const shares = new Float64Array(3)
  const pair = new Float64Array(2)
  const KERR_BODIES = each({
    place: [[3, 0, 0], [0, 4, 1.5], [-1.1, 0.8, 0.9], [10, -20, 7], [0.2, 0.1, 1.4]],
    w: [[0, 0.4, 0], [0.1, -0.3, 0.2], [-0.5, 0.1, 0.05]],
    axis: [[0, 0, 1], [0.6, 0, 0.8]],
    spin: [0.5, 0.998]
  }).map(({ place: [x, y, z], w: [wx, wy, wz], axis: [ax, ay, az], spin }) => {
    kerr.kerrHeld(x, y, z, wx, wy, wz, ax, ay, az, spin, held)
    return { x, y, z, wx, wy, wz, ax, ay, az, spin, e: held[0], l: held[1], k: held[2], q: held[3] }
  })
  // The sheet's waves (sheetWave): four sheets, each one wave as waveSheet lays it, its source WAVE_SOURCE pixels
  // across: 0 the pair's spiral, 1 the same as the merger's wave takes over from it, 2 a struck hole's five tones
  // (forms of order 1), 3 the merger's table (made-up samples of order 1, as the renderer sends a table)
  const { createGridSettings, sendSheet, waveSheet, sheetWaveAt, SHEET_UNIFORMS } = m.space_grid
  const { MERGER_ROWS, MERGER_SAMPLES, MERGER_TEXTURE_ROWS } = m.merger_ring
  const { RING_TONES, RING_TERM_FLOATS } = m.ring_modes
  const WAVE_SOURCE = 40
  const WAVE_PAIR_AT = [5, -3]
  let waveData = null
  let waveTableMade = null
  const waveTableData = () => (waveData ??= Float32Array.from({ length: MERGER_ROWS * MERGER_SAMPLES * 4 }, (_, at) => Math.sin(0.37 * at + 0.5) * (0.2 + (at % 7) / 5)))
  const waveTable = () => waveTableData()
  // as the renderer's texture holds it, a neutron star's row of zeros below (MERGER_TEXTURE_ROWS)
  const waveTableSent = () => {
    if (waveTableMade) return waveTableMade
    const texels = new Float32Array(MERGER_TEXTURE_ROWS * MERGER_SAMPLES * 4)
    texels.set(waveTableData())
    return (waveTableMade = table(MERGER_SAMPLES, MERGER_TEXTURE_ROWS, texels, { channels: 4 }))
  }
  const waveGrids = new Map()
  function waveGrid ({ kind }) {
    if (waveGrids.has(kind)) return waveGrids.get(kind)
    const grid = createGridSettings()
    grid.waveLift = 2
    grid.throat2 = 10
    grid.pairX = WAVE_PAIR_AT[0]
    grid.pairY = WAVE_PAIR_AT[1]
    grid.pairPhase = 0.4
    grid.pairTurn = -1
    const ringSheet = new Float32Array(RING_TONES * RING_TERM_FLOATS)
    for (let at = 0; at < ringSheet.length; at++) {
      const part = at % RING_TERM_FLOATS
      ringSheet[at] = part === 0 ? 3 + at / RING_TERM_FLOATS : part === 1 ? 0.5 + at / 40 : Math.sin(1.3 * at + 0.2)
    }
    waveSheet(grid, {
      gravityWaveAmplitude: kind >= 2 ? 60 : 0,
      gravityWaveTime: kind === 2 ? 0.4 : 1,
      gravityWaveRadius: WAVE_SOURCE,
      gravityWaveSpeed: kind === 2 ? 300 : 3000,
      gravityWaveHandover: kind === 3 ? 0.05 : 0,
      pairWave: kind < 2 ? 60 : 0,
      pairSource: WAVE_SOURCE,
      pairPitch: 0.02,
      pairFront: kind === 1 ? 0.3 : -1,
      pairFrontSoft: 0.05,
      ringSheet,
      mergerOn: kind === 3 ? 1 : 0,
      mergerStart: -0.3,
      mergerStep: 0.0057
    })
    waveGrids.set(kind, grid)
    return grid
  }
  function waveSheetUniforms (input) {
    const uniforms = { u_mergerTable: waveTableSent() }
    // The rows of the waves alone, the ones sheetWave reads
    sendSheet((name, x, y, z, w) => { if (/^sheet(Wave|Merger|Ring|Pair)/.test(name)) uniforms[`u_${name}`] = [x, y, z, w] }, Object.fromEntries(SHEET_UNIFORMS.map(name => [name, name])), waveGrid(input))
    return uniforms
  }

  // The sheet the row sheetPose reads, laid once: its pose as laySheet writes it (SHEET_POSE_SLOTS: each direction
  // with the focal length, the near plane and the frame's centre, then the origin), the well a unit, the hole on
  // the plane
  let poseGridMade = null
  function poseGrid () {
    if (poseGridMade) return poseGridMade
    const grid = poseGridMade = createGridSettings()
    grid.pose.set([0.8, 0.1, 0.3, 800, -0.2, 0.6, 0.7, 1, 0.1, -0.7, 0.5, 640, 30, -20, 900, 360])
    grid.throat = 1
    grid.holeDepth = 0
    return grid
  }

  // Gravity Pace's paths (layPath of flows.ts) the row pathAt reads, round a hole of the main one's mass whose
  // r_s / c is a fiftieth of a second, a flow as big as the shadow, its band 4 radii wide, a disc 6% thick that does
  // not flare at alpha 0.1: falls into a hole that does not spin by its own clock and a far camera's, into one that
  // spins 0.9 going with it and against it and 0.998 with it, Swirl 0's fall round a spin, an outflow at Newton's
  // knobs, a ring round a spin. Each is laid once into a flow whose table is sent as the renderer sends it (putPath,
  // its two rows from the first here); pathPlace reads the fine path last laid, so the TypeScript side lays its own
  // again where another path was laid since
  const PATHS = [
    { from: 12, to: 1, swirl: 0.3, relativity: 1, farClock: 0, spin: 0 },
    { from: 12, to: 1, swirl: 0.3, relativity: 1, farClock: 1, spin: 0 },
    { from: 12, to: 1, swirl: 0.3, relativity: 1, farClock: 1, spin: 0.9 },
    { from: 12, to: 1, swirl: 0.3, relativity: 1, farClock: 0, spin: -0.9 },
    { from: 12, to: 1, swirl: 0.3, relativity: 1, farClock: 1, spin: 0.998 },
    { from: 12, to: 1, swirl: 0, relativity: 1, farClock: 1, spin: 0.9 },
    { from: 1.5, to: 12, swirl: 0.3, relativity: 0, farClock: 0, spin: 0 },
    { from: 6, to: 6, swirl: 0.3, relativity: 1, farClock: 1, spin: 0.5 }
  ]
  const pathKey = ({ from, to, swirl, relativity, farClock, spin }) => [from, to, swirl, relativity, farClock, spin].join(' ')
  let pathLast = ''
  const layFlowPath = (flow, input) => {
    const { from, to, swirl, relativity, farClock, spin } = input
    m.flows.layPath(flow, from, to, 4, m.units.SHADOW_RADII, 1, 0.02, { ...m.orbiters.createOrbitTuning(m.particle_store.useParticleStore.getState()), gravityRelativity: relativity }, farClock, swirl, 0.1, 0.06, 1, spin)
    // A ring turns a life of its own on its circles, as the scene hands it one: six seconds
    if (flow.pace[2] === 0) flow.pace[1] = 6
    pathLast = pathKey(input)
    return flow
  }
  const pathsLaid = new Map()
  const pathOf = input => {
    const key = pathKey(input)
    if (!pathsLaid.has(key)) {
      const flow = layFlowPath(m.flows.createFlowSettings(), input)
      pathsLaid.set(key, { flow, sent: table(m.flows.PATH_TEXELS, 2, flow.pathWords, { channels: 4, words: true }) })
    }
    return pathsLaid.get(key)
  }

  return laid([
    {
      name: 'kerrRay',
      law: 'where a ray past a spinning hole came from, and whether it came out of the hole',
      // The composite calls kerrRayFrom, which takes the angles as sines and cosines; kerrRay is its door
      sides: [
        glsl('composite', 'kerrRayFrom', {
          run: 'vec3 from; bool escaped = kerrRayFrom(vec2(sinPsi, cosPsi), vec2(sinChi, cosChi), vec4(spin, cosIncl, sinIncl, u), from);',
          gives: ['escaped ? from.x : 0.0', 'escaped ? from.y : 0.0', 'escaped ? from.z : 0.0', 'escaped ? 1.0 : 0.0']
        }),
        ts('kerr_trace.ts', 'kerrRayFrom', ({ sinPsi, cosPsi, sinChi, cosChi, spin, cosIncl, sinIncl, u }) => {
          const from = [0, 0, 0]
          return kerrRayFrom(sinPsi, cosPsi, sinChi, cosChi, spin, cosIncl, sinIncl, u, from) ? [...from, 1] : [0, 0, 0, 0]
        })
      ],
      inputs: kerrRays,
      // A direction's parts: the ray takes none of the card's own arcsines, and floats alone part the sides
      tolerance: 0.00001
    },
    {
      name: 'discRadii',
      law: 'how far from the hole a ray crosses the equator, at its first three crossings, and whether its light climbs out there on its way to the camera',
      // 1 / the radius, which is what the orbit's equation gives, and 0 where the ray is no longer there
      sides: [
        glsl('composite with the traced disc', 'discRadii', {
          run: 'float impact; vec3 there; vec3 rising; vec3 radii = discRadii(slope, u, phi0, impact, there, rising);',
          gives: ['there.x / radii.x', 'there.y / radii.y', 'there.z / radii.z', 'there.x', 'there.y', 'there.z', 'there.x * rising.x', 'there.y * rising.y', 'there.z * rising.z']
        }),
        ts('disc_trace.ts', 'discRay, discRadius, discRising', ({ slope, u, phi0 }) => {
          const ray = discRay(slope, u)
          const radii = Array.from({ length: DISC_CROSSINGS }, (_, i) => discRadius(ray, phi0 + i * Math.PI))
          return [
            ...radii.map(radius => (radius > 0 ? 1 / radius : 0)), ...radii.map(radius => (radius > 0 ? 1 : 0)),
            ...radii.map((radius, i) => (radius > 0 ? discRising(ray, phi0 + i * Math.PI) : 0))
          ]
        })
      ],
      inputs: each({ slope: [0.01, 0.03, 0.08, 0.12, 0.2, 0.35, 0.6, 0.9, 1.1, 1.6, 3, 8], u: [0.5, 0.2, 0.1, 0.03, 0.003], phi0: [0.2, 0.9, 1.6, 2.4, 3.1] }).filter(discSettled),
      // In 1 / Schwarzschild radii: the roots take no arcsine of the card (traceRoots), and floats alone part
      // the sides, by 0.0000011 on the card (0.00004 while the roots took its arcsine). At the disc's edge, 15
      // radii out, 0.00001 is a four-hundredth of a radius, an eightieth of a texel of its map
      tolerance: 0.00001
    },
    {
      name: 'discKerr',
      law: 'where a ray past a spinning hole crosses the traced disc\'s plane, at its first three crossings: how far from the hole, where on the sphere, and the photon\'s angular momentum about the disc\'s axis and its p_r there',
      // M / the radius, 0 where the ray is no longer there; the place in M as a share of 30 M, about the farthest
      // a disc's map reaches; the momentum over the shadow's impact parameter's size, 5.2 M, and p_r times
      // Delta / r^2, du/dtau, which stays finite at the horizon where p_r does not, each where the ray is there
      sides: [
        glsl('composite with the traced disc', 'discKerr', {
          run: 'vec3 radii; vec3 there; vec3 p0; vec3 p1; vec3 p2; vec3 mo; vec3 cl; ' +
            'discKerr(vec2(sinPsi, cosPsi), vec2(sinChi, cosChi), vec4(spin, cosIncl, sinIncl, u), vec3(nx, ny, nz), radii, there, p0, p1, p2, mo, cl);',
          gives: [
            'there.x / max(radii.x, 1e-6)', 'there.y / max(radii.y, 1e-6)', 'there.z / max(radii.z, 1e-6)',
            'radii.x * p0.x / 30.0', 'radii.x * p0.y / 30.0', 'radii.x * p0.z / 30.0', 'radii.y * p1.x / 30.0', 'radii.y * p1.y / 30.0', 'radii.y * p1.z / 30.0',
            'radii.z * p2.x / 30.0', 'radii.z * p2.y / 30.0', 'radii.z * p2.z / 30.0',
            'there.x * mo.x / 5.2', 'there.y * mo.y / 5.2', 'there.z * mo.z / 5.2',
            'there.x * cl.x * (1.0 - 2.0 / max(radii.x, 1.0) + spin * spin / max(radii.x * radii.x, 1.0))', 'there.y * cl.y * (1.0 - 2.0 / max(radii.y, 1.0) + spin * spin / max(radii.y * radii.y, 1.0))',
            'there.z * cl.z * (1.0 - 2.0 / max(radii.z, 1.0) + spin * spin / max(radii.z * radii.z, 1.0))'
          ]
        }),
        ts('disc_kerr.ts', 'kerrDiscCrossings', ({ sinPsi, cosPsi, sinChi, cosChi, spin, cosIncl, sinIncl, u, nx, ny, nz }) => {
          const out = new Float64Array(DISC_KERR_CROSSINGS * DISC_KERR_FLOATS + 4)
          kerrDiscCrossings(sinPsi, cosPsi, sinChi, cosChi, spin, cosIncl, sinIncl, u, [nx, ny, nz], out)
          const at = i => i * DISC_KERR_FLOATS
          const there = i => out[at(i) + 6]
          return [
            ...[0, 1, 2].map(i => (there(i) > 0 ? 1 / out[at(i)] : 0)),
            ...[0, 1, 2].flatMap(i => [1, 2, 3].map(k => out[at(i)] * out[at(i) + k] / 30)),
            ...[0, 1, 2].map(i => there(i) * out[at(i) + 4] / 5.2),
            ...[0, 1, 2].map(i => there(i) * out[at(i) + 5] * (1 - 2 / Math.max(out[at(i)], 1) + spin * spin / Math.max(out[at(i)] * out[at(i)], 1)))
          ]
        })
      ],
      inputs: discKerrRays,
      // M / r, a place's parts in 30 M, the momentum in the shadow's impact parameters and du/dtau: floats through
      // 32 steps of the ray part the two, and settled rays alone are read (discKerrSettled). 0.0001 of 30 M is
      // 0.003 M, a twentieth of a texel of a map reaching 30 M. du/dtau is sqrt(Q) at the crossing: taken as the
      // rate of the step's cubic it parted the two by 3.6e-4 of its 3.3 on the card
      tolerance: 0.0001
    },
    {
      name: 'discShift',
      law: 'the shift of light from a disc\'s gas, on a circular orbit outside its last stable one and plunging inside it, round a spin along its axis or against it',
      sides: [
        glsl('composite with the traced disc', 'discShift', { run: 'float g = discShift(r, ell, pr, a, x0);', gives: ['g'] }),
        ts('disc_trace.ts', 'discShift', ({ r, ell, pr, a, x0 }) => [discShift(r, ell, pr, a, x0)])
      ],
      // Radii from far out to just outside the horizon, either side of the last orbit; photons coming on, going
      // away and square to the orbit, climbing out and falling; spins 0, 0.9 with the orbit and 0.9 against it
      inputs: [0, 0.9, -0.9].flatMap(a => {
        const x0 = Math.sqrt(2 * lastOrbit(Math.abs(a), a < 0 ? -1 : 1))
        const horizon = 1 + Math.sqrt(1 - a * a)
        return [horizon * 1.05, horizon * 1.5, 0.95 * x0 * x0, x0 * x0, 1.2 * x0 * x0, 10, 40].flatMap(r =>
          [-6, -2, 0, 3, 7].flatMap(ell => [-0.5, 0, 0.5].map(pr => ({ r, ell, pr, a, x0 }))))
      }),
      // g from 0 near the horizon to a few. Beside the horizon the plunge's g is the difference of u^t and ell
      // u^phi, each some thirty times it, and floats part the two by 5e-6 of g there (1.3e-5 at 1.05 r+ round
      // spin 0.9); its light goes as g^4. A constant changed on one side moves g by a share of itself
      tolerance: 0.0001
    },
    {
      name: 'discHeat',
      law: 'how hot a thin disc\'s gas is at its distance from the hole, Novikov and Thorne\'s, in doublings of its hottest ring, the one text the step and the traced disc call',
      sides: [
        glsl('step', 'discHeat', { run: 'float heat = discHeat(dist, shadow, last, peak);', gives: ['heat'] }),
        ts('disc_heat.ts', 'discHeat', ({ dist, shadow, last }) => [discHeat(dist * SHADOW_RADII / shadow, last, discHeatPeak(last))])
      ],
      // Inner edges round no spin, 0.9 and 0.998 with the disc and 0.998 against it, from just outside each to
      // far out, a shadow of 36 pixels
      inputs: [3, lastOrbit(0.9, 1), lastOrbit(0.998, 1), lastOrbit(0.998, -1)].flatMap(last =>
        [1.001, 1.01, 1.1, 1.36, 1.6, 2, 4, 10, 100].map(share => ({ dist: share * last * 36 / SHADOW_RADII, shadow: 36, last, peak: discHeatPeak(last) }))),
      // Doublings of the heat: the card's acos, four digits, moves x1 by its share, which one step of Newton's
      // method squares. Near the inner edge the flux goes as (x - x0)^2, and at a thousandth of the edge's radius
      // out round spin 0.998 the bracket is 1e-7 of its terms: written as what each logarithm keeps past its
      // first order (logRest), floats leave it 0.003 of a doubling there (0.014 as a plain sum of logarithms),
      // 2e-5 from a hundredth out
      tolerance: 0.005
    },
    {
      name: 'echoGrain, straight light',
      law: 'the grain of a sheet of dust a pixel shows with no hole to bend its light, its distance from the blast and how late its light shows it lit: |P| + |C - P| - |C|',
      sides: [
        glsl('composite with the blast echo', 'echoGrain', { run: 'vec3 grain = echoGrain(slope, u, depth, 0.0);', gives: ['grain.x', 'grain.y', 'grain.y + grain.z'] }),
        ts('blast_echo.ts', 'echoStraight', ({ slope, u, depth }) => {
          const [across, away, tau] = echoStraight(slope, u, depth)
          return [across, away, away + tau]
        })
      ],
      // The scene's camera round the default hole (28.9 r_s), a hole of 3% (77) and 0.3% (770), the sheet 190
      // and 5 radii behind the blast, at it and 5 in front, pixels from a twentieth to a whole focal length off
      inputs: each({ u: [1 / 28.87, 1 / 76.98, 1 / 769.8], depth: [-190, -5, 0, 5].map(radii => radii * SHADOW_RADII), slope: [0.05, 0.12, 0.25, 0.5, 1] }),
      // r_s, or a share of them past one: a card's rounding of a few lengths of the camera's distance
      tolerance: 0.0001
    },
    {
      name: 'echoGrain, round a hole',
      law: 'the grain of a sheet of dust a pixel shows round the hole the blast stands at, its direction round the blast, its distance and how late its light shows it lit, against the ray followed in 63 000 even steps',
      sides: [
        glsl('composite with the blast echo', 'echoGrain', { run: 'vec3 grain = echoGrain(slope, u, depth, 1.0);', gives: ['grain.x / max(grain.y, 1.0)', 'grain.y', 'grain.y + grain.z'] }),
        ts('blast_echo.ts', 'echoTraced', ({ slope, u, depth }) => echoSeenOf(echoTraced(slope, u, depth)))
      ],
      // As above, and a sheet 190 radii behind the blast (Dust Depth's end), past the shadow: pixels from just
      // off its edge (1.05 of its angle) as far as the frame's corner, closely where a ray bent near a right angle
      // meets a sheet behind the hole, and through the Einstein rings of the sheets behind (2.4 to 3 of the
      // shadow's angle from 29 and 770 r_s, 4.4 from 77, 9.5 to 10 from 770), where a grain stands near the axis
      // behind the hole; and a planet of a thousandth of the default hole's mass
      // in its stead, its own r_s a thousandth of the hole's, the frame's pixels from a fortieth of a focal length
      // to a whole one. Left out, as in the row round a spinning hole: pixels a millionth of whose angle moves
      // the reference's grain by more than a thousandth (at 1.18 and 1.19 of the shadow's angle from 77 and 770
      // r_s, the sheet 190 radii behind, the grain 48 000 and 30 000 r_s out at a grazing angle), where a card's
      // rounding of the pixel moves the grain more than any stepping and the reference's own even steps part from
      // themselves
      inputs: later(() => [
        ...each({ u: [1 / 28.87, 1 / 76.98, 1 / 769.8], depth: [-190, -5, 0, 5].map(radii => radii * SHADOW_RADII), off: [1.05, 1.1, 1.15, 1.18, 1.19, 1.2, 1.25, 1.3, 1.5, 1.75, 2, 2.2, 2.4, 2.6, 2.8, 3, 3.5, 4, 4.4, 5, 6, 8, 9.5, 9.8, 10, 12, 16, 24] })
          .map(({ u, depth, off }) => ({ u, depth, slope: Math.tan(off * shadowAngle(u)) })),
        ...each({ u: [1 / 28870], depth: [-190, -5, 0, 5].map(radii => radii * SHADOW_RADII * 1000), slope: [0.025, 0.1, 0.4, 1] })
      ].filter(({ slope }) => slope > 0 && slope < 1.2).filter(echoSteady)),
      // The grain's place as its direction round the blast, its offset across the line of sight over its distance:
      // the picture is angles, and a grain near the axis behind the hole is a small offset of a far grain, which
      // its steps miss by 0.07 r_s at the Einstein ring of the sheet 190 radii behind from 770 r_s, 0.09 of a
      // pixel. The seen light-time to 2% (F11's bar) on a card; in doubles its 32 steps of at most 0.3 rad hold
      // within 0.8% of 63 000 even steps (blast_echo.ts), the grain's place and distance as its seen time
      said: 0.008,
      tolerance: 0.02
    },
    {
      name: 'echoKerrGrain, round a spinning hole',
      law: 'the grain of a sheet of dust a pixel shows round a spinning hole the blast stands at, its direction round the blast, its distance and how late its light shows it lit, against Hamilton\'s equations of Kerr\'s metric stepped finely',
      sides: [
        glsl('composite with the blast echo', 'echoKerrGrain', {
          run: 'vec2 across; vec3 grain = echoKerrGrain(vec2(sin(psi), cos(psi)), vec2(sin(chi), cos(chi)), vec4(spin, cos(incl), sin(incl), u), depth, across);',
          gives: ['across.x / max(grain.y, 1.0)', 'across.y / max(grain.y, 1.0)', 'grain.y', 'grain.y + grain.z']
        }),
        ts('blast_echo.ts', 'echoKerrTraced', input => {
          const grain = echoKerrSeen(input)
          return grain ? [grain[0] / Math.max(grain[2], 1), grain[1] / Math.max(grain[2], 1), grain[2], grain[2] + grain[3]] : [0, 0, -1, -1]
        })
      ],
      // Spins 0.5 and 0.9, the spin axis across the line of sight, 60 degrees off it and 20; the default hole's
      // camera (28.9 r_s) and one of 0.3% (770); the sheet 190 and 5 radii behind the blast, at it and 5 in front;
      // pixels from 1.05 of the shadow's edge in their direction to eight times it, round it a tenth of a radian
      // past the spin's side, up, against it and down (a ray through the axis, lambda 0, meets the axis of
      // Boyer-Lindquist's coordinates the reference is stepped in, where the card's floors it, as the lens's). Left out, where the reference sees no grain, and where a millionth of the pixel's
      // angle moves the grain by more than a thousandth (a ray bent near a right angle meets a sheet just behind
      // the hole thousands of radii out, at a grazing angle): there a card's rounding of the pixel moves the grain
      // more than any stepping does
      inputs: later(echoKerrInputs),
      // The grain's place as its direction round the blast, its offset over its distance (where the light it gets
      // and when are set by the distance and tau alone), and its seen time, to 2% (F11's bar) on a card; in doubles
      // its 48 steps of at most 0.3 rad hold within 1.4% of the reference
      said: 0.014,
      tolerance: 0.02
    },
    {
      name: 'echoLeg, round a pair',
      law: 'how long the light of a blast between two holes takes to a place of their plane, against the same light followed in steps ten times finer and aimed to a millionth',
      sides: [
        glsl('echo table', 'echoLeg', {
          run: 'float late = echoLeg(px, py, vec4(-d1, 0.0, 0.0, s1), vec4(d2, 0.0, 0.0, s2), shared);',
          gives: ['length(vec2(px, py)) + late']
        }),
        ts('blast_echo.ts', 'pairLeg', ({ px, py, d1, d2, s1, s2, shared }) =>
          [Math.hypot(px, py) + pairLeg(d1, d2, s1, s2, shared, px, py, PAIR_FINE, { shots: 60, aimed: 1e-6 })])
      ],
      // The pairs of echoPairGrain below, and places beside each hole, behind each from the blast, where its
      // light comes round it, between the two and far off; none inside a photon sphere
      inputs: ECHO_PAIRS.flatMap(pair => {
        const { d1, d2, s1, s2, shared } = echoShapeOf(pair)
        return [[0.5, 0.3], [0.9, 1.2], [1.12, 0.11], [1.3, 0.05], [1.3, 0.6], [2.5, 0.3], [6, 1.5]].flatMap(([out, lift]) => [
          { px: -d1 * out, py: d1 * lift }, { px: d2 * out, py: d2 * lift }
        ]).concat([{ px: 0.2 * d2, py: 0.1 * d1 }, { px: 0, py: 40 }]).map(place => ({ ...place, d1, d2, s1, s2, shared }))
      }).filter(({ px, py, d1, d2, s1, s2 }) => Math.hypot(px + d1, py) > 1.5 * s1 && Math.hypot(px - d2, py) > 1.5 * s2),
      // The light-time to 2% (F13's bar) on a card; in doubles its shots, aimed to 2% of the distance and
      // carried along the time's gradient, hold within some 0.1% of the fine light
      said: 0.003,
      tolerance: 0.02
    },
    {
      name: 'echoPairGrain, round a pair',
      law: 'the grain of a sheet of dust a pixel shows round a pair the blast stands between, and how late its light shows it lit, its march and the table of the blast\'s light against both followed finely',
      sides: [
        glsl('composite with the blast echo', 'echoPairGrain', {
          run: 'vec3 place; vec3 grain = echoPairGrain(vec3(lookX, lookY, lookZ), place);',
          gives: ['place.x / place.z * far', 'place.y / place.z * far', 'grain.y', 'grain.z'],
          uniforms: input => echoPairUniforms(input)
        }),
        ts('blast_echo.ts', 'echoPairTraced', input => {
          const [x, y, z, from, tau] = echoPairSeen(input)
          return [x / z * input.far, y / z * input.far, from, tau]
        })
      ],
      // The grain's place as the picture reads it (grainAt): where a straight view sees it, in r_s at the
      // blast's distance; its distance from the blast and tau in r_s
      // Each pair's camera stands where the lens sees the default hole, 28.9 r_s off, or one of 0.3% (770 r_s);
      // the sheet 5 radii behind the blast, at it and 5 in front, and 190 behind round the default pair; pixels
      // on the pair's axis and off it, beside each hole, behind it, between the two and toward the frame's
      // edge. A grain inside a photon sphere is left to a finer table (the photon sphere's own band)
      inputs: later(() => ECHO_PAIRS.flatMap(pair => [-5, 0, 5].concat(pair.wide ? [-190] : []).flatMap(depth =>
        [[-1.2, 0], [-0.9, 0.1], [-0.7, 0], [-0.4, 0.05], [-0.1, 0], [0.1, 0.02], [0.4, 0], [0.7, 0.1], [0.9, 0], [1.2, 0.05], [0, 0.4], [-0.6, 0.3], [0.6, 0.3]]
          .map(([ex, ey]) => ({ ...pair, depth, ex, ey }))))
        .map(input => ({ ...input, ...echoPairLook(input) }))
        .filter(input => echoPairSeen(input) !== null)),
      // Places in r_s and tau to 2% (F13's bar) on a card: in doubles the march's 32 steps of 0.3 of the
      // distance to the nearer horizon and the table's reads hold within 0.6% outside the photon spheres
      said: 0.02,
      tolerance: 0.02
    },
    {
      name: 'clockHoles',
      law: 'where the two holes of a pair stand, how they move and how each spins at a moment of the pair\'s time, by the closed forms of its closing, its turn and its plane\'s precession, and the one hole they leave once they merge',
      sides: [
        glsl('echo sheet table', 'clockHoles', {
          run: 'vec3 p1; vec3 p2; vec3 v1; vec3 v2; vec3 w1; vec3 w2; vec3 j1; vec3 j2; vec3 s1; vec3 s2; vec2 sizes; clockHoles(' + SHEET_CLOCK + ', vec3(0.0), vec2(1.0, size), tau, p1, p2, v1, v2, w1, w2, j1, j2, s1, s2, sizes);',
          gives: ['p1.x', 'p1.y', 'p1.z', 'p2.x', 'p2.y', 'v1.x', 'v1.y', 'v1.z', '10.0 * w1.x', '10.0 * w1.y', '10.0 * w1.z', '100.0 * j1.x', '100.0 * j1.y', '100.0 * j1.z', 's1.x', 's1.y', 's1.z', 'sizes.x', 'sizes.y'],
          uniforms: input => sheetClockUniforms(clockOf(input), -30, 90)
        }),
        ts('pair_clock.ts', 'clockHoles', input => {
          const out = clockHoles(clockOf(input), 0, 0, 0, 0, 1, input.size, input.tau, new Float64Array(CLOCK_HOLES.length))
          const H = CLOCK_HOLES
          return [out[H.places], out[H.places + 1], out[H.places + 2], out[H.places + 3], out[H.places + 4], out[H.speeds], out[H.speeds + 1], out[H.speeds + 2],
            10 * out[H.falls], 10 * out[H.falls + 1], 10 * out[H.falls + 2], 100 * out[H.jerks], 100 * out[H.jerks + 1], 100 * out[H.jerks + 2],
            out[H.spins], out[H.spins + 1], out[H.spins + 2], out[H.sizes], out[H.sizes + 1]]
        })
      ],
      // The closing, precessing pair of the echo's rows and the same pair closing above a floor of half its gap,
      // with the default pair's gap, read before the blast, at it, over the echo's run, close to the merger
      // and past it; the acceleration ten times over and its rate a hundred, of a size with the rest
      inputs: [
        { ...MOVING_PAIRS[4], floorShare: 1 },
        { ...MOVING_PAIRS[4], size: 0.7, gap: 20.8, c2y: 0.7, inspiral: 300, floorShare: 0.5 }
      ].flatMap(pair => [-30, 0, 7.3, 25, 60, 81, 90].map(tau => ({ ...pair, tau }))),
      // The phase and the plane's turn over 90 r_s / c in a card's floats
      tolerance: 1e-4
    },
    // Each row holds every pair since F31 (12.12.2026): a place behind a hole is sought in planes turned round the
    // hole's direction, from either side of it, and takes the first light; the reference finds every image from
    // launches over the whole sky, where it started from the search's own launch and took the later image for the
    // first with it: the close spinning pair's place (5, 3, 1) r_s, dark at 32 shots, was lit at 48 at 6.869 r_s / c
    // late where the first image comes at 5.999, and the closing pair's grain at (1.6, 0.2) gaps edge on, 13 r_s
    // behind the blast, read texels by a shadow's edge dark at 32 shots
    ...[
      // A row a pair, so a law lays one pair's inputs: the five as one row took 82 and 200 s, each pair's reference
      // light from launches over the whole sky a second a place (14.12.2026)
      ...MOVING_ROUNDS
    ].map(({ pairs, round, waits }) => ({
      name: `echoMovingLeg, round ${round}`,
      law: 'how long the light of a blast between two holes that turn or spin takes to a place, through the pair where it stands at each moment of the light, against the first of every image of the blast there, found from launches over the whole sky and followed in steps forty times finer to a thousand millionth of the distance',
      sides: [
        glsl('echo sheet table', 'echoMovingLeg', {
          run: 'float late = echoMovingLeg(vec3(tx, ty, tz), vec3(-gap * size / (1.0 + size), 0.0, 0.0), vec3(gap / (1.0 + size), 0.0, 0.0), vec3(0.0), vec4(1.0, size, floor1, floor2), vec4(0.0, 0.0, 1.0, rate), slow, vec3(c1x, c1y, c1z), vec3(c2x, c2y, c2z), ' + SHEET_CLOCK + ', ' + SHEET_LAUNCH + ');',
          gives: ['length(vec3(tx, ty, tz)) + late'],
          uniforms: input => ({ ...sheetLaunchUniforms(input), ...sheetClockUniforms(clockOf(input), -heardBefore(input.slow, Math.hypot(400, 60, -40), input.gap), 2 * input.slow * Math.hypot(400, 60, -40)) })
        }),
        ts('blast_echo_moving.ts', 'movingLegFine', input => [Math.hypot(input.tx, input.ty, input.tz) + movingLegSeen(input)])
      ],
      // The pairs of echoMovingGrain below; places beside the pair, behind each hole as the light meets it,
      // where the first light comes round the hole, off the orbit's plane and far off. The rate and the floors
      // are the pair's own, handed as the frame hands them
      // (laid when the row runs: the reference's light from launches over the whole sky takes a second a place)
      inputs: later(() => pairs.map(k => MOVING_PAIRS[k]).flatMap(pair => [[30, -4, 2], [72.9, 24.1, 18.1], [5, 3, 1], [-20.9, 3.3, 2.5], [10, 10, 10], [400, 60, -40], [0, 3, 40]]
        .map(([tx, ty, tz]) => ({
          ...pair, tx, ty, tz, rate: movingRate(pair), floor1: lightFloor(1, pair.c1x, pair.c1y, pair.c1z), floor2: lightFloor(pair.size, pair.c2x, pair.c2y, pair.c2z)
        })))
        .filter(input => movingLegSeen(Object.fromEntries(Object.entries(input).map(([name, value]) => [name, Math.fround(value)]))) >= 0)),
      // The light-time to 2% (F13's bar) on a card; in doubles its shots, aimed to 0.2% of the distance and
      // carried along the ray, hold within 1% of the fine light, the most beside a photon sphere
      said: 0.01,
      tolerance: 0.02,
      ...(waits ? { waits, inDoubles: true } : {})
    })),
    // F26: where a hole outruns the blast's light the sheet table's pass of its own (echoSheetOutrunShaderSource)
    // seeks the light over the whole sky too (echoOutrunSky), its marches the card's steps times the outrun. The
    // closest pair, its holes at 0.209 c, under Light Crossing 10, 20 and 48 (outruns of 2.1, 4.2 and 10, F26's law's
    // least); places in the orbit's plane and above it, 4 and 12 r_s from the centre, and one 30 r_s off. A row a place
    // and outrun: the card's text read in Node takes 50 s a place at an outrun of 10, and twice that at 20, which F26's
    // law holds against the first of every image
    ...[10, 20, 48].flatMap(slow => [[11.09, 4.59, 0], [-1.53, 3.7, 3], [-11.09, -4.59, 3], [30, -4, 2]].map(([tx, ty, tz]) => ({
      name: `echoOutrunSky, round the closest pair at Light Crossing ${slow}, at (${tx}, ${ty}, ${tz})`,
      law: 'how long the light of a blast between two holes that outrun it takes to a place, the first light found over the whole sky by rings of launches round the place, a bracket along a ring and Newton\'s steps, and in planes through each hole, the marches the card\'s steps times the outrun',
      sides: [
        glsl('echo sheet outrun table', 'echoMovingLeg', {
          run: 'float late = echoMovingLeg(vec3(tx, ty, tz), vec3(-gap * size / (1.0 + size), 0.0, 0.0), vec3(gap / (1.0 + size), 0.0, 0.0), vec3(0.0), vec4(1.0, size, floor1, floor2), vec4(0.0, 0.0, 1.0, rate), slow, vec3(c1x, c1y, c1z), vec3(c2x, c2y, c2z), ' + SHEET_CLOCK + ', ' + SHEET_LAUNCH + ');',
          gives: ['length(vec3(tx, ty, tz)) + late'],
          uniforms: input => ({ ...sheetLaunchUniforms(input), ...sheetClockUniforms(clockOf(input), -heardBefore(input.slow, Math.hypot(input.tx, input.ty, input.tz), input.gap), 2 * input.slow * Math.hypot(input.tx, input.ty, input.tz)) })
        }),
        ts('blast_echo_moving.ts', 'movingLeg', input => [Math.hypot(input.tx, input.ty, input.tz) + movingLeg(movingPairOf(input), input.tx, input.ty, input.tz)])
      ],
      inputs: [{ ...MOVING_PAIRS[0], slow, tx, ty, tz, rate: movingRate(MOVING_PAIRS[0]), floor1: lightFloor(1, 0, 0, 0), floor2: lightFloor(1, 0, 0, 0) }],
      // One text twice, a search that stops at the first shot within its aim's miss, 0.2% of the distance
      // (ECHO_LEG_AIM): a rounding of the last digit hands another shot within it, and both texts hold that light.
      // At (30, -4, 2) under Light Crossing 48 the twin's planes stopped at a shot 2.6e-5 of the light-time sooner,
      // the card's text at the sky's (14.12.2026); at outruns of 2.1 and 4.2 the eight places held within 3.6e-8
      said: m.blast_echo.ECHO_LEG_AIM,
      // On a card the echo's bar, 2% of the light-time (F13's)
      tolerance: 0.02
    }))),
    ...[
      // A row a pair, so a law lays one pair's inputs: the five as one row took 82 and 200 s, each pair's reference
      // light from launches over the whole sky a second a place (14.12.2026)
      ...MOVING_ROUNDS
    ].map(({ pairs, round, waits }) => ({
      name: `echoMovingGrain, round ${round}`,
      law: 'the grain of a sheet of dust a pixel shows round a pair that turns or spins, and how late its light shows it lit, its ray followed back through the pair where it stands at each moment and the sheet\'s table of the blast\'s light against both followed finely, the blast\'s light the first of every image from launches over the whole sky',
      sides: [
        glsl('composite with the moving echo', 'echoMovingGrain', {
          run: 'vec3 place; vec3 grain = echoMovingGrain(vec3(lookX, lookY, lookZ), place);',
          gives: ['place.x / place.z * far', 'place.y / place.z * far', 'grain.y', 'grain.z'],
          uniforms: input => movingUniforms(input)
        }),
        ts('blast_echo_moving.ts', 'echoMovingTraced', input => {
          const [x, y, z, from, tau] = movingGrainSeen(input)
          return [x / z * input.far, y / z * input.far, from, tau]
        })
      ],
      // Each pair's blast 75 r_s from the camera, 25 r_s / c old, the pair seen face on and edge on; the sheet
      // 13 r_s behind the blast, at it and 13 in front; pixels beside each hole, between the two, off the
      // pair's line and toward the frame's edge, in gaps from the blast across its plane
      // (laid when the row runs, as above)
      inputs: later(() => pairs.map(k => MOVING_PAIRS[k]).flatMap(pair => [0, 1].flatMap(edge => [-13, 0, 13].flatMap(depth =>
        [[-1.4, 0.3], [-0.6, 0.9], [0.2, 0.5], [0.9, -0.4], [1.6, 0.2], [0.3, -2.5]]
          .map(([ex, ey]) => ({ ...pair, far: 75, edge, since: 25, depth, lookX: ex * pair.gap, lookY: ey * pair.gap, lookZ: 75 })))))
        .filter(input => movingGrainSeen(Object.fromEntries(Object.entries(input).map(([name, value]) => [name, Math.fround(value)]))) !== null)),
      // Places in r_s and tau to 2% (F13's bar) on a card
      said: 0.02,
      tolerance: 0.02,
      ...(waits ? { waits, inDoubles: true } : {})
    })),
    {
      name: 'pairRayFlow',
      law: 'light\'s velocity, its clock and the slope its momentum follows between two holes that move, spin, close or merge, each heard from its retarded moment by the pair\'s clock: the field\'s one text (pair_light_field.ts) as the echo reads it against its twin',
      sides: [
        glsl('echo sheet table', 'pairRayFlow', {
          run: 'vec3 push; vec2 near; vec4 held; vec4 run; float turning; vec2 lags = vec2(lag1, lag2); vec4 flow = pairRayFlow(vec3(x, y, z), time, vec3(px, py, pz), ' +
            'vec3(-gap * size / (1.0 + size), 0.0, 0.0), vec3(gap / (1.0 + size), 0.0, 0.0), vec3(0.0), vec4(1.0, size, floor1, floor2), vec4(0.0, 0.0, 1.0, rate), slow, vec3(c1x, c1y, c1z), vec3(c2x, c2y, c2z), ' +
            SHEET_CLOCK + ', lags, push, near, held, run, turning);',
          gives: ['flow.x', 'flow.y', 'flow.z', 'flow.w', 'push.x', 'push.y', 'push.z'],
          uniforms: input => sheetClockUniforms(clockOf(input), -60, 140)
        }),
        ts('pair_light_field.ts', 'lightFlow', input => {
          const pair = movingPairOf(input)
          hearLight(pair, [input.x, input.y, input.z], input.time)
          const out = new Float64Array(LIGHT_FLOW.length)
          flowAt(pair, [input.x, input.y, input.z], [input.px, input.py, input.pz], input.time, out)
          return [0, 1, 2, 3, 4, 5, 6].map(k => out[k])
        })
      ],
      // Each pair of MOVING_PAIRS, the closing one before its merger, as its news passes and after it; light beside the
      // main hole, between the two, behind the second, off the orbit's plane and far off, running four ways
      inputs: MOVING_PAIRS.flatMap(pair => [0, 7.3, ...(pair.inspiral > 0 ? [84, 95] : [])].flatMap(time =>
        [[-0.5, 1.4, 0.2], [0.1, 0.3, -0.2], [1.2, -0.9, 0.4], [0.4, 0.5, 2.2], [5.3, -0.7, 0.35]].flatMap(([ex, ey, ez]) =>
          [[1, 0, 0], [-0.6, 0.64, 0.48], [0, -0.8, -0.6], [0.36, 0.48, -0.8]].map(way => {
            const at = [ex * pair.gap, ey * pair.gap, ez * pair.gap]
            const heard = hearLight(movingPairOf(pair), at, time)
            const p = new Float64Array(3)
            lightMomentum(heard, ...way, p)
            const [lag1, lag2] = [0, 1].map(a => heard[LIGHT_HEARD.delays + a] - Math.hypot(...at))
            return {
              ...pair, x: at[0], y: at[1], z: at[2], time, px: p[0], py: p[1], pz: p[2], lag1, lag2, rate: movingRate(pair),
              floor1: lightFloor(1, pair.c1x, pair.c1y, pair.c1z), floor2: lightFloor(pair.size, pair.c2x, pair.c2y, pair.c2z)
            }
          })))),
      tolerance: 0.0001
    },
    {
      name: 'traceSweep',
      law: 'how far round a hole that does not spin a ray travels before it is off to infinity',
      sides: [
        // The composite hands the angle as its sine and cosine, worked out from the pixel's lengths
        glsl('composite', 'traceSweep', { gives: ['traceSweep(vec2(sine, cosine), u)'] }),
        ts('lens_trace.ts', 'traceSweep', ({ theta, u }) => [traceSweep(theta, u)])
      ],
      // The camera from the nearest it stands, 2 Schwarzschild radii (a hole as large as the frame), to 100 000
      // (a speck): 28.9 round the default hole. The sine and cosine are the float angle's, as the TypeScript
      // side takes it
      inputs: sweptRays([0.5, 0.3, 0.1, 0.03, 0.01, 0.003, 0.001, 0.0001, 0.00001])
        .map(({ theta, u }) => ({ theta, u, sine: Math.sin(Math.fround(theta)), cosine: Math.cos(Math.fround(theta)) })),
      // Radians. The roots take no arcsine of the card (traceRoots), whose 0.00007 was the whole of a far
      // ray's angle and left the sweep about 0.00001 / u off: half a radian at 100 000 radii; the angle no sine
      // of the card, whose 1e-7 radians were 0.36% of a ray's 2.65e-5 just outside the shadow from 100 000
      // radii and left the sweep 0.03 off
      tolerance: 0.0001
    },
    {
      name: 'fallSweep',
      law: 'how far round the hole the ray the camera falling into it sees comes from, outside the horizon and inside',
      sides: [
        glsl('composite of the falling camera', 'fallSweep', {
          gives: ['fallSweep(vec2(sine, cosine), u)'], uniforms: ({ u, falls }) => ({ u_fallFrame: fallFrameOf(u, falls) })
        }),
        ts('falling_camera.ts', 'fallSweep', ({ sine, cosine, u, falls }) => [m.falling_camera.fallSweep(sine, cosine, u, fallFrameOf(u, falls))])
      ],
      // The camera from Distance's farther end to its nearest, 0.01, both sides of the photon sphere and of the horizon;
      // rays from beside straight up to a thousandth of the way short of the dark
      inputs: [...[50, 10, 3, 1.6, 1.4, 1, 0.5, 0.1, 0.01].map(r => [r, 1]), ...[50, 3, 1.6, 1.4, 1.1, 1.001, 1 + 1e-5, 1 + 1e-7].map(r => [r, 0])].flatMap(([r, falls]) => [0.001, 0.05, 0.3, 0.6, 0.9, 0.99, 0.999].map(share => {
        const psi = share * m.falling_camera.fallEdge(1 / r, fallFrameOf(1 / r, falls))
        return { sine: Math.sin(psi), cosine: Math.cos(psi), u: 1 / r, falls }
      })),
      // Radians: a pixel of a 4K frame is some 0.0005
      tolerance: 0.0002
    },
    {
      name: 'fallSpunAim',
      law: 'the ray a camera going down into a hole that spins sees along a way: how far short of the dark, its energy, its turn, Carter\'s K and its way in',
      sides: [
        glsl('composite of the falling camera', 'fallSpunAim', {
          run: 'vec4 kept; vec4 moves; float open = fallSpunAim(vec3(up, north, east), kept, moves);',
          gives: ['open', 'kept.w', 'kept.x', 'sqrt(kept.y)', 'moves.z'], uniforms: fallSpunUniforms
        }),
        ts('falling_spin.ts', 'fallSpunAim', input => {
          const ray = []
          m.falling_spin.fallSpunAim(input.up, input.north, input.east, fallSpunOf(input), ray)
          return [ray[0], ray[1], ray[2], Math.sqrt(ray[3]), ray[7]]
        })
      ],
      // Hovering and falling from far away to beside the ergosphere, the horizon and the second horizon, over a pole and
      // over the equator; every ray that had an energy far away
      inputs: [...fallSpunRays({ keep: ray => ray[1] > 0.02 }), ...fallSpunPoint()],
      tolerance: 0.0001
    },
    {
      name: 'fallSpunSky',
      law: 'where the ray a camera going down into a hole that spins sees comes from',
      sides: [
        glsl('composite of the falling camera', 'fallSpunSky', {
          run: 'vec4 kept; vec4 moves; float open = fallSpunAim(vec3(up, north, east), kept, moves); vec3 sky = fallSpunSky(open, kept, moves);',
          gives: ['sky.x', 'sky.y', 'sky.z'], uniforms: fallSpunUniforms
        }),
        ts('falling_spin.ts', 'fallSpunSky', input => {
          const frame = fallSpunOf(input)
          const ray = []
          const sky = [0, 0, 0]
          m.falling_spin.fallSpunAim(input.up, input.north, input.east, frame, ray)
          m.falling_spin.fallSpunSky(frame, ray, sky)
          return sky
        })
      ],
      // The same cameras' rays from the sky, those a hundredth short of the dark's edge and nearer left out: there a
      // float's last digit turns a ray by more
      inputs: [...fallSpunRays({ keep: (ray, lit) => lit && (Math.abs(ray[0]) > 0.01) }), ...fallSpunPoint()],
      // Radians: a pixel of a 4K frame is some 0.0005
      tolerance: 0.0003
    },
    {
      name: 'gasSeen',
      law: 'the light of a nebula\'s gas in the colours it is set, which the falling camera sees shifted',
      sides: [
        glsl('composite of the falling camera', 'gasSeen', {
          run: 'vec3 hydrogen; vec3 oxygen; gasSeen(doublings, hydrogen, oxygen);', gives: ['hydrogen.r', 'hydrogen.g', 'hydrogen.b', 'oxygen.r', 'oxygen.g', 'oxygen.b'],
          uniforms: () => ({ u_gasLight: gasLight(), u_gasTaken: gasTaken().subarray(0, 3), u_gasHydrogen: gasTaken().subarray(3, 6), u_gasOxygen: gasTaken().subarray(6, 9) })
        }),
        ts('gas_light.ts', 'gasSeen', ({ doublings }) => [0, 1].flatMap(kind => {
          const into = m.gas_light.gasSeen(gasTaken(), kind, doublings, { r: 0, g: 0, b: 0 })
          return [into.r, into.g, into.b]
        }))
      ],
      // Between the table's texels and on them, past both its ends
      inputs: [-4, -2.7, -1.2345, -0.5, -0.15, 0, 0.1, 0.26, 0.6, 1.003, 2.5, 4.4, 6].map(doublings => ({ doublings })),
      // The card reads between two texels in 256 steps, and the light is 3 at most
      tolerance: 0.002
    },
    {
      name: 'galaxyTurning',
      law: 'how fast a galaxy\'s matter turns at a radius, and how fast past its arms, which turn as one',
      sides: [
        glsl('galaxy map', 'drifting', { gives: ['turning(r)', 'drifting(r)'] }),
        ts('galaxy.ts', 'galaxyTurning', ({ r }) => [m.galaxy.galaxyTurning(r), m.galaxy.galaxyTurning(r) - m.galaxy.GALAXY_PATTERN])
      ],
      // The middle, the core's edge, the arms' corotation, the Sun, the disc's end and the map's
      inputs: [0, 0.3, 2.6, 8.2, 8.5, 15, 25].map(r => ({ r })),
      // Radians a million years: over the slider's 13 600 a float's last digit of a rate turns nothing by a pixel
      tolerance: 1e-7
    },
    {
      name: 'crowdDensity',
      law: 'how much light the stars of a galaxy\'s disc, bar and ball give at a place, by which they are dealt out, and what a star has to show against',
      sides: [
        glsl('galaxy crowd', 'crowdDensity', {
          gives: ['crowdDensity(int(kind), vec3(x, y, z))'],
          uniforms: ({ thick, reach }) => ({ u_galaxyBody: [thick, 1, 1, 1], u_galaxyShape: [1, reach, 1.5, 0.7] })
        }),
        ts('galaxy_crowd.ts', 'crowdDensity', ({ kind, x, y, z, thick, reach }) => [m.galaxy_crowd.crowdDensity(kind, x, y, z, { thick, bar: 1.5, barLength: reach, bulge: 0.7, young: 1 })])
      ],
      // The middle, the bulge, the bar's end, the Sun's distance and the halo; the plane and off it, the sliders' ends
      inputs: each({ kind: [0, 1, 2], x: [0, 0.3, 2.5, 8.2], y: [-0.4, 3], z: [0, 0.2, -2.5], thick: [0.1, 1, 5], reach: [0.1, 1, 2] }),
      // A dozen terms, the dearest an exponent of some tens, whose last digit is a millionth of it
      tolerance: 2e-5
    },
    {
      name: 'crowdGlow',
      law: 'how bright the sky about a star of a galaxy is, by how far off the middle its line passes: what it has to show against',
      sides: [
        glsl('galaxy crowd', 'crowdGlow', { gives: ['crowdGlow(vec3(x, 0.0, z), slope)'], uniforms: ({ thick }) => ({ u_galaxyBody: [thick, 1, 1, 1] }) }),
        ts('galaxy_crowd.ts', 'crowdGlow', ({ x, z, slope, thick }) => [m.galaxy_crowd.crowdGlow(Math.hypot(x, z), z, slope, thick)])
      ],
      // The middle, the bulge, the Sun's distance and past the disc; from the pole, aslant and along the plane
      inputs: each({ x: [0, 0.3, 2, 8.2, 25], z: [0, 0.4, -3], slope: [1, -0.4, 0.01, 0], thick: [0.1, 1, 5] }),
      tolerance: 2e-5
    },
    {
      name: 'roundPull',
      law: 'the pull of a galaxy that meets another, its halo\'s, its bulge\'s and its disc\'s, the disc round: what the way of the two is laid by and, once they are one, a star flies in',
      sides: [
        glsl('galaxies meet', 'pullOf', { run: 'vec3 f = pullOf(int(k), vec3(x, y, z), 1.0, heavy);', gives: ['f.x', 'f.y', 'f.z'] }),
        ts('galaxies_meet.ts', 'roundPull', ({ k, x, y, z, heavy }) => { const f = new Float64Array(3); m.galaxies_meet.roundPull(k, x, y, z, heavy, f); return [...f] })
      ],
      // Within a bulge, at the Sun's distance, in the halo and as far as Andromeda stands today
      inputs: each({ k: [0, 1], x: [0.3, 8.2, 60], y: [-0.5, 25], z: [0.2, 400], heavy: [0.5, 1] }),
      // Kiloparsecs a million years squared; the strongest is some 0.1: a last digit of three terms
      tolerance: 1e-7
    },
    {
      name: 'comovingSweep',
      law: 'how far round a still hole in a growing space the ray of the camera that moves with the growth travels before it reaches its sky, the growth\'s horizon (F41)',
      sides: [
        glsl('composite', 'comovingSweep', {
          gives: ['comovingSweep(vec2(sine, cosine), u)'],
          uniforms: ({ g }) => ({ u_traceGrowth: [g, growthHorizon(g)] })
        }),
        ts('lens_trace.ts', 'comovingSweep', ({ theta, u, g }) => [comovingSweep(theta, u, g)])
      ],
      // The default hole's comoving camera (r_s worked out from Size's shadow) at Expansion 1.2, within the growth's
      // horizon, and 3 and 10, past it, where rays seen far enough from the hole have Kottler's energy below 0;
      // rays from just outside its shadow to the camera's back
      inputs: comovingCameras().flatMap(({ u, g }) => {
        const edge = Math.atan(comovingShadow(u, g))
        return [1.02, 1.1, 1.5, 3].map(share => share * edge).filter(theta => theta < 1.5)
          .concat([0.5, 1.2, 1.58, 2.2, 2.6, 3].filter(theta => theta > 1.02 * edge))
          .map(theta => ({ theta, u, g, sine: Math.sin(Math.fround(theta)), cosine: Math.cos(Math.fround(theta)) }))
      }),
      // Radians, traceSweep's: the same roots and Carlson's integrals, the leg to the horizon by the orbit's own
      // equation there
      tolerance: 0.0001
    },
    {
      name: 'comovingTan',
      law: 'where the camera that moves with the growth sees the ray a static camera there sees at a b, and that place\'s slope by b (F41)',
      sides: [
        glsl('step', 'comovingTan', { run: 'imageGrowth = g; vec2 seen = comovingTan(b, camera);', gives: ['seen.x', 'seen.y'] }),
        ts('lens_trace.ts', 'comovingSeen', ({ b, camera, g }) => {
          const tan = at => {
            const s = Math.sqrt(1 - 1 / camera)
            const sine = Math.min(at * s / camera, 0.999)
            const seen = comovingSeen(sine, Math.sqrt(1 - sine * sine), 1 / camera, g)
            return seen && seen.cosine > 1e-4 * seen.sine ? seen.sine / seen.cosine : 10000
          }
          const there = tan(b)
          return there >= 10000 ? [10000, 0] : [there, (tan(b * (1 + 1e-6)) - tan(b * (1 - 1e-6))) / (2e-6 * b)]
        })
      ],
      // The same cameras, images from just outside the shadow's b out, those whose ray lies within the comoving
      // camera's cone by a thousandth or past it by as much
      inputs: comovingCameras().flatMap(({ u, g }) => [2.7, 3, 4, 8, 20, 50, 200].map(b => ({ b, camera: 1 / u, g })))
        .filter(({ b, camera, g }) => {
          const sine = b * Math.sqrt(1 - 1 / camera) / camera
          const away = g * camera
          return sine < 0.99 && Math.abs((1 - 1 / camera) - away * away * sine * sine) > 1e-3
        }),
      // The tan's share, and its slope's
      tolerance: 0.0001
    },
    {
      name: 'comovingPast',
      law: 'where a place carried with the growth round a still hole stood a time before, by McVittie\'s clock (F41)',
      sides: [
        glsl('step', 'comovingPast', { run: 'imageGrowth = g; float past = comovingPast(now, back);', gives: ['past'] }),
        ts('lens_trace.ts', 'comovingPast', ({ now, back, g }) => [comovingPast(now, back, g)])
      ],
      // The same cameras' growths, places from 1.5 r_s to 3 000 r_s, taken back from none to past where their line
      // leaves the hole's horizon, and on a little
      inputs: comovingCameras().flatMap(({ g }) => [1.5, 6, 40, 300, 3000].flatMap(R => [-5, 0, 10, 60, 0.9 * 2 * Math.atanh(Math.sqrt(1 - 1 / R)) / g, 3 / g]
        .map(back => ({ now: 1 / R, back, g })))),
      // 1 / R's share: the card's closed form in e^-2a, the twin's in tanh
      tolerance: 0.0001
    },
    {
      name: 'sliceLead',
      law: 'how much later by McVittie\'s clock the step\'s far clock\'s slice stands at a place than at the camera that moves with the growth round a still hole (F41)',
      // The card's: eight Gauss-Legendre points within the turnaround radius and eight past it, the hole's horizon by
      // two Newton steps. Its twin: forty-eight stretches of eight each, the horizon halved to a double's last digit
      sides: [
        glsl('step', 'sliceLead', { run: 'imageGrowth = g; float lead = sliceLead(far, camera, lift, turn);', gives: ['lead'] }),
        ts('lens_trace.ts', 'sliceLead', ({ far, camera, g }) => [sliceLead(far, camera, g)])
      ],
      // The same cameras' growths, places from 1.5 r_s to 3 000 r_s against the camera where it stands, nearer and
      // farther, so within the turnaround radius, across it and past it
      inputs: comovingCameras().flatMap(({ u, g }) => [1.5, 3, 6, 40, 300, 3000].map(far => ({
        far, camera: 1 / u, g, lift: turnaroundLift(g), turn: m.units.PHOTON_SPHERE + turnaroundLift(g)
      }))),
      // In r_s / c: eight points a stretch against the twin's 384, near the horizon where the term goes as
      // 1 / (R - R_h) at its root
      said: 0.0001,
      // and a card's floats in the logarithms and the root of e^2 - f
      tolerance: 0.001
    },
    {
      name: 'mcVittieTime',
      law: 'how long the light of an image takes by McVittie\'s clock to the camera that moves with the growth round a still hole (F41)',
      // The card's: Schwarzschild's time off the light time's table (imageTime) and the growth's legs at eight points
      // each. Its twin: Schwarzschild's time summed finely (outTime) and each leg in twelve stretches of eight
      sides: [
        glsl('light time', 'mcVittieTime', {
          run: 'imageGrowth = g; float time = mcVittieTime(imageTime(far, swept, b, camera), far, swept, b, camera, false);',
          gives: ['time'],
          uniforms: () => ({ u_lightTime: timeTable() })
        }),
        ts('light_time.ts', 'comovingLightTime', ({ far, swept, b, camera, g }) => [comovingLightTime(1 / far, b, camera, g, leavingCosine(1 / far, swept, b) < 0)])
      ],
      // Both images of places within the frame from 3 r_s to six tenths of the way to the camera, round the default
      // hole's comoving camera at Expansion 1.2, 3 and 10 and the shrinking one's at -0.3, -1 and -3, whose light that
      // camera receives (in a shrinking space a place within its horizon)
      inputs: later(() => [...comovingTimedPoints(), ...comovingTimedPoints(shrinkingCameras())]),
      // In doubles the card's text reads Schwarzschild's time off the table and sums each leg at eight points, so it
      // says what those say (14.12.2026: the table 2.3e-4 of the time at worst, a place 33 r_s out seen across the
      // hole, and the legs 2.5e-4, a ray that turns 1.03 of the photon sphere's b out after nearly a whole turn)
      said: 0.003,
      // As a share of the time: the table's reach (imageTime's 0.001) over e, and the time's share left after the
      // growth's legs take theirs off Schwarzschild's (some 2.5 times at Expansion 10)
      tolerance: 0.003
    },
    {
      name: 'retardedDelay',
      law: 'how long before the frame\'s end a place carried with the growth stood where the light of its primary image the camera that moves with the growth sees now left it: the root of t = T(x(t)) (F41)',
      // The card's: the step's solve, its rounds and their bracket in a shrinking space, a place handed the growth's carry
      // as its speed, so it moves with the growth alone, its image not drawn (-1) where the solve met no root. Its twin:
      // the place taken back along McVittie's line (comovingPast, past the step's slice, sliceLead), its b solved as
      // comovingTimedPoints solves it, its time comovingLightTime's, the root by bisection
      sides: [
        glsl('step', 'retardedDelay', {
          run: 'imageGrowth = g; imageMass = 1.0; vec4 hole = vec4(0.0, 0.0, hz, 1000.0); vec3 eye = vec3(0.0, 0.0, 1000.0); vec3 at = vec3(px, py, pz); ' +
            `vec3 from = at - vec3(0.0, 0.0, 1000.0); float unit = hz / ${SHADOW_RADII.toFixed(8)}; ` +
            'vec3 speed = from * (max(comoving(from).x, 0.000001) * imageGrowth * light / unit); vec2 kept = vec2(0.0); vec3 left; vec3 reached; ' +
            'vec2 delay = retardedDelay(at, speed, vec3(0.0), vec3(0.0), hole, eye, light, 0.0, 1.0, false, kept, false, -1.0, left, reached); ' +
            'float end = imagePastCone || imageLost ? -1.0 : delay.x;',
          gives: ['end'],
          uniforms: ({ g, hz }) => ({ u_lightTime: timeTable(), u_rayImage: rayTable(), u_step: stepWith(m, comovingFrame(g, hz)) })
        }),
        ts('light_time.ts', 'comovingLightTime', input => [retardedRoot(input)])
      ],
      // Places on the default hole's cameras that move with the growth, growing and shrinking, from 3 r_s to the camera's
      // own distance and round the hole from beside the camera to behind the hole, in front of the camera, whose
      // primary image's light the camera receives at a root within 3 000 frames
      inputs: later(() => [...comovingCameras(), ...shrinkingCameras()].flatMap(({ u, g }) => [3, 6, 12, 0.5 / u, 0.9 / u].flatMap(far =>
        [20, 60, 110, 160].map(degrees => {
          const psi = degrees * Math.PI / 180
          const unit = 1000 * u
          return { px: unit * far * Math.sin(psi), py: 0, pz: 1000 - unit * far * Math.cos(psi), hz: unit * SHADOW_RADII, g, light: unit }
        }))).filter(input => input.pz > 100 && retardedRoot(input) > 0)),
      // In doubles the twin roots the law and the card's text its solve, the light time off the table, so it says what
      // the solve's bracket holds a drawn root to: a quarter of the frame's span and half a percent (shrinkingRound)
      said: 0.01,
      tolerance: 0.01
    },
    {
      name: 'dent',
      law: 'how deep the well of slowed time lies at a distance from a hole',
      sides: [
        glsl('sheet', 'dent', { gives: ['dent(away * edge, edge)'] }),
        ts('space_grid.ts', 'dent', ({ away, edge }) => [dent(away * edge, edge)])
      ],
      inputs: each({ away: AWAY, edge: [1, 36, 250] }),
      // A share of the well's depth at the shadow's edge: the card's arccosine leaves 0.000005
      tolerance: 0.00002
    },
    {
      name: 'sheetSlow',
      law: 'the same well within a star, where it closes in a round bottom',
      sides: [
        glsl('sheet', 'sheetSlow', { gives: ['sheetSlow(away * edge, edge, star, spin)'] }),
        ts('space_grid.ts', 'sheetSlow', ({ away, edge, star, spin }) => [sheetSlow(away * edge, edge, star, spin)])
      ],
      inputs: each({ away: AWAY, edge: [1, 36], star: [0, 1.5, 4], spin: [0] }),
      // The same share as dent's, and its tolerance: the star's own part takes the same arccosine
      tolerance: 0.00002
    },
    {
      name: 'sheetSlow round a spin',
      law: 'the well of slowed time round a hole spinning along the sheet\'s normal: Kerr\'s equator\'s, a clock that does not turn against space slowed at the distance the measure of light going round with the spin gives (sheet_kerr.ts)',
      sides: [
        glsl('sheet', 'sheetSlow', { gives: ['sheetSlow(away * edge, edge, 0.0, spin)'] }),
        ts('space_grid.ts', 'sheetSlow', ({ away, edge, spin }) => [sheetSlow(away * edge, edge, 0, spin)])
      ],
      // Round spins of 0.5, 0.9 and 0.998 the throat stands at 0.78, 0.55 and 0.41 of the round one: inside it,
      // on and outside both rims
      inputs: each({ away: [0.3, 0.41, 0.45, 0.55, 0.6, 0.8, ...AWAY], edge: [1, 36], spin: [0.5, 0.9, 0.998] }),
      // A share of the well's depth at the round throat's edge: two of the card's arccosines, the bottom's and the
      // cubic's, leave 0.00004 at the bottom
      tolerance: 0.0001
    },
    {
      name: 'sheetSpace',
      law: 'how deep the well of curved space lies, round a hole and within a star, in throat radii, its height at the sheet\'s edge taken off',
      sides: [
        glsl('sheet', 'sheetSpace', { gives: ['sheetSpace(away * edge, edge, star, rim * edge, spin)'] }),
        ts('space_grid.ts', 'sheetSpace', ({ away, edge, star, rim, spin }) => [sheetSpace(away * edge, edge, star, rim * edge, spin)])
      ],
      inputs: each({ away: AWAY, edge: [1, 36], star: [0, 1.5, 4], rim: [12, 40], spin: [0] }),
      // The same share, and the same arccosine
      tolerance: 0.00002
    },
    {
      name: 'sheetSpace round a spin',
      law: 'the well of curved space round a hole spinning along the sheet\'s normal: Kerr\'s equator\'s surface over the measure of light going round with the spin, in throat radii, its height at the sheet\'s edge taken off (sheet_kerr.ts)',
      sides: [
        glsl('sheet', 'sheetSpace', { gives: ['sheetSpace(away * edge, edge, 0.0, rim * edge, spin)'] }),
        ts('space_grid.ts', 'sheetSpace', ({ away, edge, rim, spin }) => [sheetSpace(away * edge, edge, 0, rim * edge, spin)])
      ],
      inputs: each({ away: [0.3, 0.41, 0.45, 0.55, 0.6, 0.8, ...AWAY], edge: [1, 36], rim: [12, 40], spin: [0.5, 0.9, 0.998] }),
      // Throat radii of depth, some ten: the two arccosines of the well of time's row, and the eight points of
      // the rise's quadrature in floats
      tolerance: 0.0001
    },
    {
      name: 'sheetDepth',
      law: 'how deep the wells lie at a place of the sheet: the well of time a share of its depth, Well Shape of the way toward the well of space, the Flamm surface of a hole Well Width times larger, and a second well added',
      sides: [
        glsl('sheet', 'sheetDepth', {
          gives: ['sheetDepth(vec2(0.6, 0.8) * (away * throat))'],
          uniforms: ({ throat, depth, shape, width, rim, second, spin }) => ({
            u_sheetWell: [throat, depth, 0, 0],
            u_sheetWell2: [5 * throat, 0, 0.5 * throat, second * depth],
            u_sheetShape: [shape, rim * throat, spaceScale(width), spin]
          })
        }),
        ts('space_grid.ts', 'sheetDepthAt', ({ away, throat, depth, shape, width, rim, second, spin }) => [
          sheetDepthAt({
            throat, depth, star: 0, spin, shape, span: rim * throat, wellWidth: width,
            well2X: 5 * throat, well2Y: 0, throat2: 0.5 * throat, depth2: second * depth
          }, 0.6 * away * throat, 0.8 * away * throat)
        ])
      ],
      // A well 2.5 throat radii deep, as Well Depth 1 draws the well of time at Well Width 1, and one ten times
      // that; the sheet's edge 12 and 40 throat radii out; round no spin and a spin of 0.9 along the normal
      inputs: each({ away: AWAY, throat: [1, 36], depth: [2.5, 25], shape: [0, 0.5, 1], width: [1, 2.5], rim: [12, 40], second: [0, 0.5], spin: [0, 0.9] }),
      // The same arccosine as the wells', on a depth some ten times their share
      tolerance: 0.0002
    },
    {
      name: 'sheetSpot',
      law: 'where the sheet draws matter r from the hole: where light whose nearest approach is r is seen, round a hole spinning along the sheet\'s normal light going round with the spin, the throat\'s rim for what lies within that light\'s circle',
      sides: [
        glsl('step', 'sheetSpot', {
          run: 'vec2 spot = sheetSpot(vec2(0.6, 0.8) * r, width);',
          gives: ['length(spot)'],
          uniforms: ({ spin }) => ({ u_step: holeOne(m), u_sheetShape: [0, 0, 0, spin] })
        }),
        ts('sheet_kerr.ts', 'kerrSheetSeen', ({ r, width, spin }) => [kerrSheetSeen(r / width * SHADOW_RADII, spin) * width])
      ],
      // In the hole's radii, a shadow radius 1 on the screen: within the bottom, on it and out to a thousand
      // radii, at Well Width 1 and 2.5, round no spin and spins of 0.5, 0.9 and 0.998 along the normal
      inputs: each({ r: [0.1, 0.2, 0.3, 0.5, 0.58, 0.6, 1, 1.5, 3, 10, 100, 1000], width: [1, 2.5], spin: [0, 0.5, 0.9, 0.998] }),
      // A share of the place: the card's arccosine in the bottom, which only clamps
      tolerance: 0.00002
    },
    {
      name: 'sheetRadius',
      law: 'where the sheet shows a place of light\'s medium: at the impact parameter of light whose nearest approach is its areal radius, rho n(rho), round a hole spinning along the sheet\'s normal light going round with the spin, so light stands where matter as far from the hole does',
      sides: [
        glsl('photon program', 'sheetRadius', { gives: ['sheetRadius(rho, spin)'] }),
        ts('light_front.ts', 'sheetRadius', ({ rho, spin }) => [sheetRadius(rho, spin)])
      ],
      // Throat radii of the medium: within its photon sphere (0.359), on it and out to a thousand
      inputs: each({ rho: [0.2, 0.359, 0.4, 0.5, 1, 3, 10, 60, 1000], spin: [0, 0.5, 0.9, 0.998] }),
      // A share of the place, a float's last digits
      tolerance: 0.00002
    },
    {
      name: 'mediumRadius',
      law: 'the place of light\'s medium the sheet shows at a place of its own: the nearest approach of light seen there, its areal radius turned into the medium\'s, the photon sphere for the throat and within it',
      sides: [
        glsl('sheet', 'mediumRadius', { gives: ['mediumRadius(seen, spin)'] }),
        ts('light_front.ts', 'mediumRadius', ({ seen, spin }) => [mediumRadius(seen, spin)])
      ],
      // Throat radii of the sheet: inside both throats, between Kerr's throat and the place of the medium's
      // photon sphere (0.78 round 0.9, 0.77 round 0.998), on and past the round throat, out to a thousand
      inputs: each({ seen: [0.3, 0.6, 0.79, 0.85, 1, 1.01, 1.1, 2, 5, 30, 1000], spin: [0, 0.5, 0.9, 0.998] }),
      // Throat radii, near the photon sphere a root of the card's arccosine: as dent's
      tolerance: 0.0002
    },
    {
      name: 'sheetWave',
      law: 'how far the waves lift the sheet at a place of its plane: the transverse strain -2 h_tt across the way each goes, the pair\'s spiral, a struck hole\'s tones or the merger\'s table, falling as 1 over the distance from its source and within the source the one at its edge, in size and in the time it left',
      sides: [
        glsl('sheet', 'sheetWave', { gives: ['sheetWave(vec2(x, y))'], uniforms: input => waveSheetUniforms(input) }),
        ts('space_grid.ts', 'sheetWaveAt', input => [sheetWaveAt(waveGrid(input), input.x, input.y, waveTable())])
      ],
      // The pair's spiral, its front out and on its way; a struck hole's five tones; the merger's table: inside
      // the source, at its edge either side, and out to thirty of its sizes, in five directions
      inputs: [0, 1, 2, 3].flatMap(kind => [0.3, 0.999, 1, 1.001, 2, 7, 30].flatMap(away => [0, 0.7, 1.9, 3.5, 5.6].map(angle => {
        const from = kind < 2 ? WAVE_PAIR_AT : [0, 0]
        return { kind, x: from[0] + away * WAVE_SOURCE * Math.cos(angle), y: from[1] + away * WAVE_SOURCE * Math.sin(angle) }
      }))),
      // Lifts of order 1 to 10: a card's single floats hold a turn of some 50 radians to 3e-6 of a radian, and
      // a weight of the cubic or a phase changed by a hundredth moves the lift by more than this
      tolerance: 0.0001
    },
    {
      name: 'ringTone',
      law: 'one tone of a ringing hole read along a direction of the sheet, some seconds after it rang: its complex form there turned by its pitch and faded by its fade, and before it rang turned back at the strength it began with',
      sides: [
        glsl('sheet', 'ringTone', { gives: ['ringTone(pitch, fade, vec2(xxRe, xxIm), vec2(xyRe, xyIm), vec2(yyRe, yyIm), vec2(cos(angle), sin(angle)), t)'] }),
        ts('ring_modes.ts', 'ringTone', ({ pitch, fade, xxRe, xxIm, xyRe, xyIm, yyRe, yyIm, angle, t }) => [
          ringTone(pitch, fade, xxRe, xxIm, xyRe, xyIm, yyRe, yyIm, Math.cos(angle), Math.sin(angle), t)
        ])
      ],
      // The default scene's tone (1.3 wobbles a second, fading by e in 0.7 s) and the fastest the frame rate
      // allows (30 a second, 188 radians), each a little before it began, soon after the strike, a few wobbles
      // on and half a minute on, on a shape along one direction, across two and out of both, in five directions
      inputs: [[8.17, 1.43], [188, 0.05]].flatMap(([pitch, fade]) => [-0.04, 0.03, 1.7, 30].flatMap(t =>
        [[1, 0, 0, 0, -1, 0], [0.3, -0.8, 1.6, 0.2, -0.5, 0.9], [-0.04, 0.07, 0.01, -0.12, 0.09, 0.03]].flatMap(([xxRe, xxIm, xyRe, xyIm, yyRe, yyIm]) =>
          [0, 0.7, 1.9, 3.5, 5.6].map(angle => ({ pitch, fade, xxRe, xxIm, xyRe, xyIm, yyRe, yyIm, angle, t }))))),
      // Forms of order 1: a card's single floats hold the phase, up to 5 600 radians here, to some 3e-4 of a
      // radian, and the tone to as much of its size
      tolerance: 0.001
    },
    {
      name: 'ringBend',
      law: 'the turn a ringing hole\'s quadrupole gives a ray far from the shadow, toward the hole\'s direction within its plane and across it: flat space\'s closed form at the place it passes nearest, times the still quadrupole\'s factors round a hole without spin',
      sides: [
        glsl('composite', 'ringBend', {
          gives: ['b3 * ringBend(vec2(sinT, cosT), u, vec2(cos(angle), sin(angle)), vec3(xx, yy, zz), vec3(xy, xz, yz)).x',
            'b3 * ringBend(vec2(sinT, cosT), u, vec2(cos(angle), sin(angle)), vec3(xx, yy, zz), vec3(xy, xz, yz)).y']
        }),
        ts('ring_modes.ts', 'ringBend', ({ sinT, cosT, u, angle, xx, yy, zz, xy, xz, yz, b3 }) => {
          const out = ringBend(sinT, cosT, u, Math.cos(angle), Math.sin(angle), [xx, xy, xz, yy, yz, zz], [0, 0])
          return [b3 * out[0], b3 * out[1]]
        })
      ],
      // The default camera (28.87 r_s out) and one a thousand r_s out, rays inside the fit's reach (held there),
      // at it, at the default Einstein ring and far out as far as the camera sees, in five directions, on a
      // quadrupole along the hole's direction, one across it and one leaning every way, of the sizes a struck
      // hole's takes (kappa some 10 to 25 M^3 times Wobble Size); the turn times b^3, of order 1
      inputs: [1 / 28.867513459481284, 0.001].flatMap(u => [1.1, 1.25, 1.5, 3.34, 10, 60].flatMap(radii => {
        const sinT = radii * m.units.CRITICAL_IMPACT * u * Math.sqrt(1 - u)
        if (sinT > 0.9) return []
        const cosT = Math.sqrt(1 - sinT * sinT)
        const b3 = (2 * radii * m.units.CRITICAL_IMPACT) ** 3
        return [[-0.5, -0.5, 1, 0, 0, 0], [0.8, -0.3, -0.5, 0.6, 0, 0], [0.31, -1.12, 0.81, -0.47, 1.9, 0.66]].flatMap(([xx, yy, zz, xy, xz, yz]) =>
          [0, 0.7, 1.9, 3.5, 5.6].map(angle => ({ sinT, cosT, u, angle, xx, yy, zz, xy, xz, yz, b3 })))
      })),
      // Terms of order 1 to 10 in single floats, and the lean's cosine and sine of 2M / b: a factor changed by a
      // thousandth moves the turn by as much
      tolerance: 0.001
    },
    {
      name: 'cameraMotion',
      law: 'where a camera in motion sees light come from for where one at rest does, the way back, and how many doublings bluer (special relativity at the camera): read by the composite for every pixel, by the main thread for a caption and a star system\'s body',
      sides: [
        glsl('composite', 'motionRest', {
          run: 'vec3 way = normalize(vec3(nx, ny, nz)); vec3 seen = motionSeen(way); vec3 rest = motionRest(way);',
          gives: ['seen.x', 'seen.y', 'seen.z', 'rest.x', 'rest.y', 'rest.z', 'motionBluer(way)'],
          uniforms: ({ bx, by, bz }) => ({ u_cameraMotion: [bx, by, bz, Math.sqrt(1 - bx * bx - by * by - bz * bz)] })
        }),
        ts('camera_motion.ts', 'motionRest', ({ bx, by, bz, nx, ny, nz }) => {
          const moves = [bx, by, bz, Math.sqrt(1 - bx * bx - by * by - bz * bz)]
          const way = unitOf([nx, ny, nz])
          const seen = new Float64Array(3)
          const rest = new Float64Array(3)
          m.camera_motion.motionSeen(moves, ...way, seen)
          m.camera_motion.motionRest(moves, ...way, rest)
          return [...seen, ...rest, m.camera_motion.motionBluer(moves, ...way)]
        })
      ],
      inputs: [[0.23, 0, 0], [0, 0, 0.5], [0, 0, -0.5], [0.6, -0.5, 0.4], [0.01, 0, 0]].flatMap(([bx, by, bz]) =>
        [[0, 0, 1], [1, 0.5, 1], [-1, 0.2, 0.3], [0.1, 0.1, -1]].map(([nx, ny, nz]) => ({ bx, by, bz, nx, ny, nz }))),
      tolerance: 1e-5
    },
    {
      name: 'cameraWave',
      law: 'the direction a camera standing in a ringing hole\'s field would see with no ring for the one it sees: the field\'s turn of the light from the sky and of the camera\'s own frame, from the quadrupole at the camera\'s retarded time, less the far law at the time the ray passes the hole',
      sides: [
        glsl('composite', 'cameraWaveSeen', {
          gives: [0, 1, 2].map(i => `1e4 * (cameraWaveSeen(normalize(vec3(nx, ny, 1.0)), normalize(vec3(ax, ay, 1.0))) - normalize(vec3(nx, ny, 1.0))).${'xyz'[i]}`),
          uniforms: input => ({ u_cameraWave: cameraWaveData(input) })
        }),
        ts('camera_wave.ts', 'cameraWaveSeen', input => {
          const n = unitOf([input.nx, input.ny, 1])
          const seen = m.camera_wave.cameraWaveSeen(cameraWaveData(input), n, unitOf([input.ax, input.ay, 1]), [0, 0, 0])
          return [0, 1, 2].map(i => 1e4 * (seen[i] - n[i]))
        })
      ],
      // A hole struck about a leaning spin at 0, 0.6 and 0.9, Wobble Size 0.035 and 0.1, from the default camera
      // and one 20 M out, a quarter and two tones' times after its wave reached the camera; directions from 1.6
      // shadow radii of the hole to a 1080p frame's corner, the hole ahead or off the axis
      inputs: [0, 0.6, 0.9].flatMap(spin => [[57.735026918962575, 0.035], [20, 0.1]].flatMap(([distance, wobble]) => [3, 17].flatMap(reached =>
        [[0, 0], [0.15, -0.1]].flatMap(([ax, ay]) => [[0.2, 0.05], [0.5, 0.4], [-1, 0.5625], [0.05, -0.3]].map(([nx, ny]) =>
          ({ spin, distance, wobble, reached, ax, ay, nx, ny })))))),
      // The turn, 1e-5 to 1e-3 of a radian, a sum of terms some 30 times as large near the hole in single floats
      tolerance: 0.002
    },
    {
      name: 'mergerSum',
      law: 'the wave of the hole two leave between four samples of its table: their eleven harmonics of the angle round it joined by Catmull-Rom\'s cubic at a share of the way between the middle two, read along a direction of the sheet',
      sides: [
        glsl('sheet', 'mergerSum', { gives: [`mergerSum(${mergerTexels}, f, vec2(cos(angle), sin(angle)))`] }),
        ts('merger_ring.ts', 'mergerSum', input => [mergerSum(mergerSamples(input), input.f, Math.cos(input.angle), Math.sin(input.angle))])
      ],
      // On the middle two samples, a quarter, half and nearly all the way between them, in five directions
      inputs: mergerCases.flatMap(samples => [0, 0.25, 0.5, 0.999].flatMap(f => [0, 0.7, 1.9, 3.5, 5.6].map(angle => ({ ...samples, f, angle })))),
      // Some forty numbers of order 1 summed in single floats part by a few millionths; a weight of the cubic
      // changed by a hundredth moves the sum by as much as 0.01
      tolerance: 0.0001
    },
    {
      name: 'pairPull',
      law: 'the acceleration by its own clock of a body on the geodesic of two holes\' metric, still or moving: each hole\'s Schwarzschild space laid together, the product of their lapses with Einstein, Infeld and Hoffmann\'s interaction and the gauge\'s term, and each moving hole\'s own field Lorentz-boosted to its velocity',
      sides: [
        glsl('step', 'pairPull', {
          run: PAIR_RUN + ' vec3 a = pairPull(vec3(x, y, z), vec3(vx, vy, vz), p1, p2, v1, v2, w1, w2, j1, j2, vec4(s1, s2, f1, f2), light, 2);',
          gives: ['a.x', 'a.y', 'a.z']
        }),
        ts('pair_metric.ts', 'pairMotion', input => pairOf(input).slice(0, 3))
      ],
      inputs: PAIR_INPUTS,
      // Up to some 400 scene units a frame squared near a floor: a card's single floats, through a 3 x 3
      // inverse, keep them to 8e-5 of themselves near a moving hole's floor, where the pull is what is left of
      // terms forty times its size
      tolerance: 0.0001
    },
    {
      name: 'pairPace',
      law: 'the rate of a far camera\'s clock at which a body\'s own runs between two holes, still or moving, 1 / (dt / dtau) of their metric with its shift',
      sides: [
        glsl('step', 'pairPace', { run: PAIR_RUN, gives: ['pairPace(vec3(x, y, z), vec3(vx, vy, vz), p1, p2, v1, v2, w1, w2, vec4(s1, s2, f1, f2), light, 2)'] }),
        ts('pair_metric.ts', 'pairMotion', input => [pairOf(input)[3]])
      ],
      inputs: [...PAIR_INPUTS, ...PAIR_FAST],
      // A share between 0 and 1
      tolerance: 0.00001
    },
    {
      name: 'pairLapse',
      law: '-g_00 of two holes that light climbs out of (F34): the product of the holes\' own wells with the terms the two share, Einstein, Infeld and Hoffmann\'s interaction and the gauge\'s, and the holes\' accelerations\', the field\'s climb and the orbiting stars\'',
      sides: [
        glsl('step', 'pairLapse', { gives: ['pairLapse(own, carried, vec3(x1, y1, z1), vec3(x2, y2, z2), vec3(ex, ey, ez), gap, vec2(s1, s2))'] }),
        ts('pair_metric.ts', 'pairLapse', ({ own, carried, x1, y1, z1, x2, y2, z2, ex, ey, ez, gap, s1, s2 }) =>
          [m.pair_metric.pairLapse(own, carried, [x1, y1, z1], [x2, y2, z2], [ex, ey, ez], gap, [s1, s2])])
      ],
      // The main hole of r_s 1 at the origin, the second (r_s 1, or a quarter) 10 or 4 r_s off along a line out of
      // the axes' planes; places beside each, between them, past the second, far off and inside the main horizon
      // (own 0); own the wells' product there, still (carried 0) and with a circle's accelerations' term either way
      inputs: [[10, 1], [4, 1], [10, 0.25]].flatMap(([gap, s2]) => [[0, 6, 0], [3, 1.5, 0.5], [3, 0.5, 4.5], [-1.5, 0.2, 0], [7, 0.3, 9], [40, -30, 20], [0.5, 0, 0]]
        .flatMap(([x, y, z]) => {
          const [ex, ey, ez] = [0.6, 0, 0.8]
          const [x2, y2, z2] = [x - gap * ex, y - gap * ey, z - gap * ez]
          const own = Math.max(1 - 1 / Math.hypot(x, y, z), 0) * Math.max(1 - s2 / Math.hypot(x2, y2, z2), 0)
          return [0, -0.01, 0.004].map(carried => ({ own, carried, x1: x, y1: y, z1: z, x2, y2, z2, ex, ey, ez, gap, s1: 1, s2 }))
        })),
      // A share between 0 and 1, the terms the two share a few tenths of it at most: a float's last digits
      tolerance: 0.000002
    },
    {
      name: 'pairSpun',
      law: 'the acceleration by its own clock of a body on the geodesic of two holes\' metric where either spins, still or moving: each hole\'s own field Kerr\'s in Boyer and Lindquist\'s r, its space, its lapse and its turn of space, laid together as pairPull lays Schwarzschild\'s, each moving hole\'s boosted to its velocity',
      sides: [
        glsl('step', 'pairSpun', {
          run: PAIR_RUN + ` vec3 a = pairSpun(vec3(x, y, z), vec3(vx, vy, vz), p1, p2, v1, v2, w1, w2, j1, j2, ${PAIR_SPINS}, vec4(s1, s2, f1, f2), light, 2);`,
          gives: ['a.x', 'a.y', 'a.z']
        }),
        ts('pair_metric.ts', 'pairMotion', input => pairOf(input).slice(0, 3))
      ],
      inputs: SPUN_INPUTS,
      // pairPull's, through Kerr's terms besides
      tolerance: 0.0001
    },
    {
      name: 'pairSpunPace',
      law: 'the rate of a far camera\'s clock at which a body\'s own runs between two holes where either spins, still or moving, 1 / (dt / dtau) of their metric with its turn of space',
      sides: [
        glsl('step', 'pairSpunPace', { run: PAIR_RUN, gives: [`pairSpunPace(vec3(x, y, z), vec3(vx, vy, vz), p1, p2, v1, v2, w1, w2, ${PAIR_SPINS}, vec4(s1, s2, f1, f2), light, 2)`] }),
        ts('pair_metric.ts', 'pairMotion', input => [pairOf(input)[3]])
      ],
      inputs: SPUN_INPUTS,
      // A share between 0 and 1
      tolerance: 0.00001
    },
    {
      name: 'pairWhirled',
      law: 'the field of two holes where either spins, still or moving, and the rate in it of the speed a body keeps beside space\'s own, w = u + b T, at the speed a closing kick leaves and less the turn its piece\'s ride gives it: each hole\'s own field Kerr\'s in Boyer and Lindquist\'s r, laid together as pairPull lays Schwarzschild\'s; with it b = h^-1 B, N^2, the turn of space and the body\'s dt / dtau',
      sides: [
        glsl('step', 'pairWhirled', {
          run: PAIR_RUN + ` vec3 kept = vec3(vx, vy, vz); vec3 carry; float lapse; vec3 turn; vec3 hx; vec3 hy; vec3 hz; vec3 a = pairWhirled(vec3(x, y, z), kept, false, false, false, ${WHIRL_KICK}, p1, p2, v1, v2, w1, w2, ${PAIR_SPINS}, vec4(s1, s2, f1, f2), light, 2, 2, carry, lapse, turn, hx, hy, hz);`,
          gives: ['a.x', 'a.y', 'a.z', 'carry.x', 'carry.y', 'carry.z', 'lapse', 'turn.x', 'turn.y', 'turn.z', 'pairOwnTime(kept, hx, hy, hz, lapse, light)']
        }),
        ts('pair_metric.ts', 'pairWhirled', input => whirledOf(input, false, 2))
      ],
      inputs: SPUN_INPUTS,
      // pairPull's, through Kerr's terms besides
      tolerance: 0.0001
    },
    {
      name: 'pairWhirled as a body comes in',
      law: 'a body that comes into both holes\' reach where either spins: its own speed u made the speed beside space\'s own, w = u + b T, T its dt / dtau by the root of g u u = -c^2 that holds inside an ergosphere, and the field asked alone, as a piece\'s middle asks it',
      sides: [
        glsl('step', 'pairWhirled', {
          run: PAIR_RUN + ` vec3 kept = vec3(vx, vy, vz); vec3 carry; float lapse; vec3 turn; vec3 hx; vec3 hy; vec3 hz; vec3 a = pairWhirled(vec3(x, y, z), kept, true, false, false, ${WHIRL_KICK}, p1, p2, v1, v2, w1, w2, ${PAIR_SPINS}, vec4(s1, s2, f1, f2), light, 2, 0, carry, lapse, turn, hx, hy, hz);`,
          gives: ['a.x', 'a.y', 'a.z', 'kept.x', 'kept.y', 'kept.z', 'lapse']
        }),
        ts('pair_metric.ts', 'pairWhirled', input => whirledOf(input, true, 0))
      ],
      inputs: SPUN_INPUTS,
      // Speeds up to some 30 scene units a frame and their dt / dtau: a card's single floats, through a 3 x 3
      // inverse, keep them to some millionths of themselves
      tolerance: 0.0001
    },
    {
      name: 'pairWhirled as a newborn sets off',
      law: 'a newborn of a pair that spins neither hole, made where the pair stood still, as the pair sets off: its momentum there, p = h u of the static space, kept, and made the speed beside the moving space\'s own, w = h^-1 p; still, w = u (E53)',
      sides: [
        glsl('step', 'pairWhirled', {
          run: PAIR_RUN + ` vec3 kept = vec3(vx, vy, vz); vec3 carry; float lapse; vec3 turn; vec3 hx; vec3 hy; vec3 hz; vec3 a = pairWhirled(vec3(x, y, z), kept, true, true, false, ${WHIRL_KICK}, p1, p2, v1, v2, w1, w2, vec3(0.0), vec3(0.0), vec4(s1, s2, f1, f2), light, 2, 0, carry, lapse, turn, hx, hy, hz);`,
          gives: ['kept.x', 'kept.y', 'kept.z', 'lapse']
        }),
        ts('pair_metric.ts', 'pairWhirled', input => whirledOf(input, true, 0, true).slice(3))
      ],
      // Still and moving, by either floor, and beside a moving hole where -g_00 is below 0 (PAIR_FAST), where the
      // root of g u u = -c^2 is none for a speed along the hole's motion
      inputs: [...PAIR_INPUTS, ...PAIR_FAST],
      // Speeds up to some 30 scene units a frame, through the static space's stretch (up to 20 by a floor) and a
      // 3 x 3 inverse
      tolerance: 0.0001
    },
    {
      name: 'pairWhirled as a newborn sets off round a spin',
      law: 'a newborn of a pair where a hole spins, made where the pair stood still, as the pair sets off: its momentum there, p = h u + B T of the still pair\'s field, T by its root, kept, and made the speed beside the moving space\'s own, w = h^-1 p; still, w = u + b T as a body that comes in (E54)',
      sides: [
        glsl('step', 'pairWhirled', {
          run: PAIR_RUN + ` vec3 kept = vec3(vx, vy, vz); vec3 carry; float lapse; vec3 turn; vec3 hx; vec3 hy; vec3 hz; vec3 a = pairWhirled(vec3(x, y, z), kept, true, true, false, ${WHIRL_KICK}, p1, p2, v1, v2, w1, w2, ${PAIR_SPINS}, vec4(s1, s2, f1, f2), light, 2, 0, carry, lapse, turn, hx, hy, hz);`,
          gives: ['kept.x', 'kept.y', 'kept.z', 'lapse']
        }),
        ts('pair_metric.ts', 'pairWhirled', input => whirledOf(input, true, 0, true).slice(3))
      ],
      // Still and moving round each spin, and beside a moving hole that spins where -g_00 is below 0
      inputs: [...SPUN_INPUTS, ...[[0.9, 0], [0.5, 0.9]].flatMap(([chi1, chi2]) => PAIR_FAST.map(input => ({ ...input, chi1, chi2 })))],
      // As the row before, through Kerr's terms besides
      tolerance: 0.0001
    },
    {
      name: 'fieldRoom',
      law: 'the room a piece of the field\'s step has round a hole: its distance, and its distance from the horizon round a spinning one and round a still one a far clock slows, its field read no nearer than what holds it, and no less than the room of the nearest a horizon takes',
      sides: [
        glsl('step', 'fieldRoom', { gives: ['fieldRoom(away, held, rs, spin, slowed)'] }),
        ts('step_laws.ts', 'fieldRoom', ({ away, held, rs, spin, slowed }) => [m.step_laws.fieldRoom(away, held, rs, spin, slowed)])
      ],
      // Inside the nearest a horizon takes, at it, near the horizon and far out, the field held nowhere, inside
      // that sphere and past it (a pair's floor), round no spin, a fast one and nearly the most, by its own clock
      // and a far one
      inputs: each({ away: [1, 20, 26.5, 27, 30, 50.02, 54.2, 54.22, 60, 66.7, 4000], held: [0, 28, 52.5], rs: [50], spin: [0, 0.9, 0.998], slowed: [0, 1] }),
      // World units up to 4 000: a float's last digits, and the card's square root in the horizon
      tolerance: 0.00001
    },
    {
      name: 'pieceSpan',
      law: 'the most of the far camera\'s time a piece of the field\'s step may take: along the radius no farther than FIELD_PIECE of its room, any way no farther than that of its width, and its turn about a spinning hole\'s axis no more than that of a radian',
      sides: [
        glsl('step', 'pieceSpan', { gives: ['pieceSpan(vec3(kx, ky, kz), pull, vec3(tx, ty, tz), room, wide, nearest, turnSpeed, pace)'] }),
        ts('step_laws.ts', 'pieceSpan', ({ kx, ky, kz, pull, tx, ty, tz, room, wide, nearest, turnSpeed, pace }) =>
          [m.step_laws.pieceSpan(kx * tx + ky * ty + kz * tz, Math.hypot(kx, ky, kz), pull, room, wide, nearest, turnSpeed, pace)])
      ],
      // A body falling along the radius, across it and at rest, near a horizon (a room a thousandth of its
      // distance) and far from one, in a weak pull and a strong one, turned about an axis or not, its clock
      // running as the far camera's and a thousandth as fast
      inputs: each({ kx: [0, 0.3, 12], ky: [0, 5], kz: [0], pull: [0, 0.002, 40], tx: [0.6], ty: [0], tz: [0.8], room: [0.03, 30], wide: [30], nearest: [30, 400], turnSpeed: [0, 9], pace: [1, 0.001] }),
      // Frames, from a thousandth of one to a million where nothing moves: a float's last digits of a share of it
      tolerance: 0.00001
    },
    {
      name: 'dragSpan',
      law: 'the most of its own time a piece of the field\'s step may take under Inertia\'s drag: the speed left off by the push\'s share times the square of the piece times the lesser of the drag times the pull and the pull\'s change along it, over 24, no more than DRAG_BIAS of light\'s speed',
      sides: [
        glsl('step', 'dragSpan', { gives: ['dragSpan(vec3(kx, ky, kz), pull, vec3(tx, ty, tz), nearest, power, drag, share, light)'] }),
        ts('step_kerr.ts', 'dragSpan', ({ kx, ky, kz, pull, tx, ty, tz, nearest, power, drag, share, light }) =>
          [m.step_kerr.dragSpan(kx * tx + ky * ty + kz * tz, Math.hypot(kx, ky, kz), pull, nearest, power, drag, share, light)])
      ],
      // A body falling along the radius, across it and at rest, near a hole and far from it, in a weak pull and a
      // strong one, by Newton's falloff and with Relativity's two powers more, under no drag, Inertia 0.9's and
      // Inertia 0.1's with the stream's, with no light and the world's
      inputs: each({ kx: [0, 0.3, 12], ky: [0, 5], kz: [0], pull: [0, 0.002, 40], tx: [0.6], ty: [0], tz: [0.8], nearest: [30, 400], power: [2, 4], drag: [0, 0.105, 2.5], share: [1.05, 2.56], light: [0, 9] }),
      // Frames, from a hundredth of one to a billion where nothing bounds it: a float's last digits of a share of it
      tolerance: 0.00001
    },
    {
      name: 'ownSpan',
      law: 'the time s a piece of the far camera\'s time takes where the pace of s falls or quickens along s, an exponential of the far time: the share of the pace where it opens times the piece, the tortoise radius\'s law',
      sides: [
        glsl('step', 'ownSpan', { gives: ['ownSpan(piece, start, slope) / (piece * start)'] }),
        ts('step_laws.ts', 'ownSpan', ({ piece, start, slope }) => [m.step_laws.ownSpan(piece, start, slope) / (piece * start)])
      ],
      // Pieces from a thousandth of a frame to six, the pace where they open the far camera's and a few
      // thousandths of it, falling or quickening along s from nothing to some sixty e-folds a piece and holding
      inputs: each({ piece: [0.001, 0.5, 6], start: [1, 0.003], slope: [-30, -0.4, -0.001, 0, 0.0001, 0.5, 9] }),
      // A share from a sixtieth to e^40 / 40: a float's last digits of it, the card's exponential and logarithm
      tolerance: 0.00001
    },
    {
      name: 'farSpan',
      law: 'the far time an own span of s takes where the pace of s falls or quickens along it: ln(1 + y) / y of the span over the pace where it opens, y the pace\'s change over it as a share, and never where the pace falls to nothing first',
      sides: [
        glsl('step', 'farSpan', { gives: ['farSpan(own, start, slope) / (own / start)'] }),
        ts('step_laws.ts', 'farSpan', ({ own, start, slope }) => [m.step_laws.farSpan(own, start, slope) / (own / start)])
      ],
      // Spans from a ten-thousandth of a frame to three, the pace where they open the far camera's and a few
      // thousandths of it, falling past nothing, falling, holding and quickening along s (none at y = -1 itself,
      // where a float's rounding tells past nothing from short of it)
      inputs: each({ own: [0.0001, 0.05, 3], start: [1, 0.003], slope: [-25, -0.4, -0.001, 0, 0.5, 9] }),
      // A share up to some thousands: a float's last digits of it, the card's logarithm
      tolerance: 0.00001
    },
    {
      name: 'pairTurned',
      law: 'the axis and the rate at which the line between a pair\'s holes turned over a frame: the angle from where it stood to where it stands, an arctangent, over the frame\'s time',
      sides: [
        glsl('step', 'pairTurned', {
          run: 'vec4 turned = pairTurned(vec3(ax, ay, az), vec3(bx, by, bz), vec3(0.0), vec3(ux, uy, uz), frame);',
          gives: ['turned.x', 'turned.y', 'turned.z', 'turned.w * frame / angle']
        }),
        ts('pair_metric.ts', 'pairTurned', ({ ax, ay, az, bx, by, bz, ux, uy, uz, frame, angle }) => {
          const turned = m.pair_metric.pairTurned([ax, ay, az], [bx, by, bz], [0, 0, 0], [ux, uy, uz], frame)
          return [turned[0], turned[1], turned[2], turned[3] * frame / angle]
        })
      ],
      // The main hole at the origin and off it, as far as a scene puts one, the second 6 and 300 from it along a
      // line of no axis; the line turned a millionth of a radian a frame, a slow pair's, to 3 radians, which
      // takes the angle through each of its eighths of a turn and both sides of tan(pi / 8) (a half turn has
      // no axis); frames of a quarter, one and three 60 Hz frames
      inputs: [[[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[310, -120, 45], [0.6, 0.64, 0.48], [-0.8, 0.48, 0.36]], [[-37.5, 410.2, -250.7], [0.36, -0.48, 0.8], [0.8, 0.6, 0]]]
        .flatMap(([first, line, across]) => each({ gap: [6, 300], angle: [1e-6, 1e-4, 0.01, 0.1, 0.39, 0.4, 0.7, 0.8, 1.2, 1.57, 1.6, 2.2, 2.7, 3], frame: [0.25, 1, 3] })
          .map(({ gap, angle, frame }) => {
            // The second hole now, and its mean speed from where the line stood, turned back by the angle
            const [bx, by, bz] = line.map((part, i) => first[i] + gap * part)
            const [ux, uy, uz] = line.map((part, i) => gap * (part * (1 - Math.cos(angle)) + across[i] * Math.sin(angle)) / frame)
            return { ax: first[0], ay: first[1], az: first[2], bx, by, bz, ux, uy, uz, frame, angle }
          })),
      // The rate as a share of the angle handed, so a slow pair's is held as a fast one's: a float's digits
      // through a cross product and the arctangent's series. A card's own atan there is 0.00013 short of a small
      // angle, and the line crossed with where it stood a frame before left a turn of 0.0001 0.0004 off
      tolerance: 0.00001
    },
    {
      name: 'gapClosing',
      law: 'the rate the line between a pair\'s holes closed at over a frame, a share of its length: ln of its length at the frame\'s start over the one now, over the frame\'s time',
      sides: [
        glsl('step', 'gapClosing', {
          run: 'float closing = gapClosing(vec3(ax, ay, az), vec3(bx, by, bz), vec3(0.0), vec3(ux, uy, uz), frame);',
          gives: ['closing * frame / shut']
        }),
        ts('pair_metric.ts', 'gapClosing', ({ ax, ay, az, bx, by, bz, ux, uy, uz, frame, shut }) =>
          [m.pair_metric.gapClosing([ax, ay, az], [bx, by, bz], [0, 0, 0], [ux, uy, uz], frame) * frame / shut])
      ],
      // The main hole at the origin and off it, the line of no axis, turned by 0.1 of a radian over the frame and closing by a
      // ten-thousandth of its length, a hundredth and a fifth, and opening by a tenth (a knob's glide); what it closed by is
      // ln of the two lengths. A slower closing beside such a turn is lost to a float among the turn's own digits
      inputs: [[[0, 0, 0], [1, 0, 0], [0, 1, 0]], [[310, -120, 45], [0.6, 0.64, 0.48], [-0.8, 0.48, 0.36]]].flatMap(([first, line, across]) =>
        each({ gap: [6, 300], shut: [1e-4, 0.01, 0.2, -0.1], angle: [0, 0.1], frame: [0.25, 1, 3] }).map(({ gap, shut, angle, frame }) => {
          const [bx, by, bz] = line.map((part, i) => first[i] + gap * part)
          const [ux, uy, uz] = line.map((part, i) => gap * (part - Math.exp(shut) * (part * Math.cos(angle) - across[i] * Math.sin(angle))) / frame)
          return { ax: first[0], ay: first[1], az: first[2], bx, by, bz, ux, uy, uz, frame, shut }
        })),
      // A share of the closing itself: a float's 1e-7 of the line's length is a thousandth of a ten-thousandth of it
      tolerance: 0.003
    },
    {
      name: 'pairHoleAt',
      law: 'where each hole of a pair stands a while before the frame\'s end, and its speed, acceleration and the acceleration\'s rate there: the centre drifting at what the holes\' momenta give, the line between them turned back about its axis at the rate it turned over the frame and longer by the rate it closed at',
      sides: [
        glsl('step', 'pairHoleAt', { run: PAIR_RUN, gives: ['p1.x', 'p1.y', 'p1.z', 'v1.x', 'v1.y', 'w1.x', 'w1.y', 'j1.x', 'j1.y', 'p2.x', 'p2.y', 'v2.x', 'v2.y', 'w2.x', 'w2.y', 'j2.x', 'j2.y'] }),
        ts('pair_metric.ts', 'pairAt', input => {
          const { first, second, speeds, falls, jerks } = pairHolesOf(input)
          return [...first, speeds[0][0], speeds[0][1], falls[0][0], falls[0][1], jerks[0][0], jerks[0][1], second[0], second[1], speeds[1][0], speeds[1][1], falls[1][0], falls[1][1], jerks[1][0], jerks[1][1]]
        })
      ],
      // Each pair once, read where it stands and a frame and a half before; and each closing, by a tenth of its gap a frame
      // and by a millionth
      inputs: PAIR_INPUTS.filter(input => input.x === 3 && input.vx === 0).flatMap(input => [input, { ...input, shut: 0.1 * input.apart }, { ...input, shut: 1e-6 * input.apart }]),
      // Places of up to 20, speeds of up to 5: a card's sine and cosine of the turn back, good to some 1e-7
      tolerance: 0.00001
    },
    {
      name: 'flightKick',
      law: 'the speed a body keeps once the flight changes: the frame the camera and the holes share speeds up or slows, and every body in it is boosted along the line of flight by the change of the flight\'s rapidity',
      sides: [
        glsl('step', 'flightKick', { run: 'vec3 kicked = flightKick(vec3(ux, uy, uz), from, to, light);', gives: ['kicked.x', 'kicked.y', 'kicked.z'] }),
        ts('base_speed.ts', 'flightKick', ({ ux, uy, uz, from, to, light }) => [ux, uy, flightKick(ux, uy, uz, from, to, light)])
      ],
      // The default flight, 1.5 scene units a frame, and the slider's end, 300, where light is 33.75 (1080p,
      // Gravity 1): the wheel's steps either way, a stop, a turn round, the slider swept to its end and back,
      // and a step near light's speed; each for matter at rest in the flight before, a fast streak of it, a
      // body crossing the line of flight and one going round the hole faster than light by its own clock; and
      // the same with no speed of light, where speeds add as Newton has them
      inputs: [33.75, 0].flatMap(light => [[1.5, 3], [3, 1.5], [1.5, 0], [0, 1.5], [1.5, -1.5], [300, 0], [0, 300], [300, 299.95], [1.5, 1.55], [50, 300], [-300, 300]]
        .flatMap(([from, to]) => [[0, 0, -1.3 * from], [0, 0, -16 * from], [10, -5, -from], [0, 13, 0], [40, 0, 20], [-60, 30, -80]]
          .map(([ux, uy, uz]) => ({ ux, uy, uz, from, to, light })))),
      // Scene units a frame up to some 2 700 (a body at rest in a flight of 300 by its own clock, gamma 9):
      // a card's single floats keep them to a few millionths of themselves
      tolerance: 0.00002
    },
    {
      name: 'hubbleDrag',
      law: 'the speed a body keeps beside its own flight as space grows or shrinks: its momentum against space falls as 1 / a, so in the frame its flight is at rest in that speed is scaled by e^-(Expansion t), and taken back',
      sides: [
        glsl('step', 'hubbleDrag', { run: 'vec3 dragged = hubbleDrag(vec3(ux, uy, uz), flight, fade, light);', gives: ['dragged.x', 'dragged.y', 'dragged.z'] }),
        ts('base_speed.ts', 'hubbleDrag', ({ ux, uy, uz, flight, fade, light }) => {
          hubbleDrag(ux, uy, uz, flight, fade, light, dragged)
          return [dragged[0], dragged[1], dragged[2]]
        })
      ],
      // The default flight, 1.5 scene units a frame, a share 16 of it and the slider's end, 300, where light is
      // 33.75; a step of Expansion's least (0.01 a second, six frames) and its ends, growing and shrinking; for
      // matter at rest in its flight, a body crossing the line of flight and one going round the hole faster
      // than light by its own clock; and with no speed of light
      inputs: [33.75, 0].flatMap(light => [1.5, 24, 300].flatMap(flight => [Math.exp(-0.001), Math.exp(-12.8), Math.exp(21.5)]
        .flatMap(fade => [[0, 0, -flight], [10, -5, -flight], [0, 13, 0], [-60, 30, -80]]
          .map(([ux, uy, uz]) => ({ ux, uy, uz, flight, fade, light }))))),
      // Grown by e^21.5 a speed of 80 is 1.7e11: a card's single floats keep it to a few millionths of itself
      tolerance: 0.00002
    },
    {
      name: 'imageShift',
      law: 'where a camera near a hole sees a point\'s two images, and the light each carries: its area over the point\'s, its stretch along the line from the centre taken at the point itself',
      // The step solves each image off Ray Image's table through the camera's own leg of its ray (a secant),
      // and reads the image's stretch at the point off the solve's own slopes (imageShift's stretch). Its
      // twin is the ray itself, rayImpact and rayImpactSlopes, which the table is made of, with the leg
      // summed finely (imagesOf). What comes back: the two images' places along the line from the centre,
      // px, the second's below 0, and each one's light as a multiple of the point's
      sides: [
        glsl('step', 'imageGain', {
          run: 'float seed = 0.0; float stretchA = 0.0; float stretchB = 0.0; vec3 leaveA = vec3(0.0); vec3 leaveB = vec3(0.0); vec4 hole = vec4(0.0, 0.0, hz, hw); vec3 eye = vec3(0.0, 0.0, ez); vec2 a = imageShift(vec2(ax, 0.0), away, hole, eye, vec2(0.0), false, seed, true, stretchA, leaveA); seed = 0.0; vec2 b = imageShift(vec2(ax, 0.0), away, hole, eye, vec2(0.0), true, seed, true, stretchB, leaveB);',
          gives: ['ax + a.x', 'ax + b.x', 'imageGain(vec2(ax, 0.0), a, stretchA, 0.0)', 'imageGain(vec2(ax, 0.0), b, stretchB, 0.0)'],
          // The hole does not spin, so its shadow's outline is not read, but its sampler stands in the text:
          // a texel for it, as the renderer has until a hole spins
          uniforms: () => ({ u_rayImage: rayTable(), u_behindShape: roundShadow })
        }),
        ts('ray_image.ts', 'rayImpactSlopes', input => imagesOf(input).slice(0, 4))
      ],
      // Points on a frame from cameras 3 to 770 r_s off (imagedPoints)
      inputs: later(imagedPoints),
      // The table's reach: the places part by 0.0004 of themselves at most, and the light by 0.0018 of a
      // point's, at 1.8 r_s nearly straight behind the hole from a camera 5 r_s off, in doubles and in a
      // card's floats alike; a slope left out of the stretch shows as tenths
      said: 0.002,
      tolerance: 0.003
    },
    {
      name: 'imageLeaving',
      law: 'the way a point\'s light leaves it along the ray of each of its two images, as the observer at rest there sees it, which the step shifts each image\'s light by',
      // The step's solve of each image hands back the way its ray leaves the point (imageShift's "leaving"),
      // from the image's b and the sign of b's slope by the sweep, which says whether the ray has passed its
      // nearest point. Its twin takes the same from the ray itself (imagesOf): b halved to where the ray meets
      // the point, and the sign of rayImpactSlopes's. What comes back: each image's way, its x and its depth
      sides: [
        glsl('step', 'imageShift', {
          run: 'float seed = 0.0; float stretchA = 0.0; float stretchB = 0.0; vec3 leaveA = vec3(0.0); vec3 leaveB = vec3(0.0); vec4 hole = vec4(0.0, 0.0, hz, hw); vec3 eye = vec3(0.0, 0.0, ez); vec2 a = imageShift(vec2(ax, 0.0), away, hole, eye, vec2(0.0), false, seed, true, stretchA, leaveA); seed = 0.0; vec2 b = imageShift(vec2(ax, 0.0), away, hole, eye, vec2(0.0), true, seed, true, stretchB, leaveB);',
          gives: ['leaveA.x', 'leaveA.z', 'leaveB.x', 'leaveB.z'],
          uniforms: () => ({ u_rayImage: rayTable(), u_behindShape: roundShadow })
        }),
        ts('ray_image.ts', 'rayImpactSlopes', input => imagesOf(input).slice(4))
      ],
      // The points of the row imageShift
      inputs: later(imagedPoints),
      // The table's reach: 0.0022 at worst in doubles (the primary image of a point 1.8 r_s from the hole,
      // 170 degrees round, from 29 r_s) and 0.0003 in a card's floats. Where a ray passes its nearest point at
      // the point itself the way's part along the radius is the root of 1 - sin^2, so the table's 0.0004 of b
      // grows there by 1 / cos: over 17 312 numbers of points on a frame from cameras 3 to 770 r_s off and 1.2
      // to 100 r_s from the hole, two degrees apart round it, the widest is 0.0068, the second image of a point
      // 1.55 r_s out, whose ray winds by the photon sphere, which moves a shift by under 0.7% of the motion's
      // u; a sign of the slope read wrong, or a turn the wrong way round the hole, shows as tenths
      said: 0.003,
      tolerance: 0.003
    },
    {
      name: 'outlineRows',
      law: 'how far a spinning hole\'s shadow reaches toward a place on the picture, the main hole\'s and the second\'s, as the step lays matter\'s images and the band by it and as the composite draws that hole\'s shadow',
      // The step reads a hole's outline in the row its settings name (shadowToward, the bodies' table's shape:
      // OUTLINE_ROWS of lens_trace.ts), the composite in the row of the hole it draws (shadowEdgeOf, 0.25 and
      // 0.75): both off one texture of two rows, which differ all the way round. The step read 0.5, the two rows'
      // mean, until 15.12.2026, and the second hole round until 16.12.2026, which this row would have shown
      sides: [
        glsl('step', 'shadowToward', {
          run: 'float edge = shadowToward(vec2(fx, fy), radius, vec2(row, turn));',
          gives: ['edge'],
          uniforms: () => ({ u_behindShape: outlines })
        }),
        glsl('composite', 'shadowEdgeOf', {
          run: 'float edge = shadowEdgeOf(vec2(fx, fy), radius, 1.0, turn, row);',
          gives: ['edge'],
          uniforms: () => ({ u_shadowShape: outlines })
        })
      ],
      // Both holes' rows, the axis turned three ways, places all the way round the centre 30 px off a shadow of
      // radius 40
      inputs: m.lens_trace.OUTLINE_ROWS.flatMap(row => [0, 1.1, -2.5].flatMap(turn =>
        Array.from({ length: 17 }, (_, k) => ({ fx: 30 * Math.cos(0.37 * k), fy: 30 * Math.sin(0.37 * k), radius: 40, turn, row })))),
      // One text's arithmetic in both, a card's atan alike, and 2 pi written to eight digits beside PI: a read of
      // the other row moves the edge by up to a fifth of the radius
      tolerance: 1e-5
    },
    {
      name: 'sweptSlopes',
      law: 'how an image\'s impact parameter moves with the point\'s distance from the hole and with the sweep of its ray, which an image\'s stretch at the point is read from',
      // The step reads the slopes off Ray Image's table: the closed form's own with the table's multiple,
      // and the multiple's two slopes, which the table holds beside it. Its twin is the ray's own slopes,
      // which those are made of. By the distance, r_s a r_s, and by the sweep over the distance, so both are
      // of the size of 1
      sides: [
        glsl('step', 'sweptSlopes', {
          run: 'vec2 slopes = sweptSlopes(far, sweep);',
          gives: ['slopes.x', 'slopes.y / far'],
          uniforms: () => ({ u_rayImage: rayTable() })
        }),
        ts('ray_image.ts', 'rayImpactSlopes', ({ far, sweep }) => {
          rayImpactSlopes(1 / far, sweep, slopes)
          return [-slopes[0] / (far * far), slopes[1] / far]
        })
      ],
      // Points from inside the photon sphere to 5 000 r_s, their primary images from in front of the hole to
      // straight behind it and their second images on round to a whole turn
      inputs: each({ far: [1.2, 1.8, 3, 6, 15, 60, 400, 5000], sweep: [10, 45, 90, 135, 170, 179, 190, 225, 270, 330, 355].map(degrees => degrees * Math.PI / 180) }),
      // The table's points read between leave 0.0007 at worst, in doubles and in a card's floats alike, at
      // 5 000 r_s a degree off straight behind the hole, where the Einstein ring turns within a column of the
      // table; a slope left out, or one read for the other, shows as tenths
      said: 0.002,
      tolerance: 0.002
    },
    {
      name: 'legTime',
      law: 'how long light takes from a camera near a hole out to infinity along a ray, less R + ln R at the far end',
      // The camera's own leg of an image's light time, at Gauss-Legendre's four points of the angle cameraLeg
      // sums the sweep over. Its twin is the same time summed finely in the cubic's own variable (outTime)
      sides: [
        glsl('light time', 'legTime', { run: 'float time = legTime(b, camera);', gives: ['time'] }),
        ts('light_time.ts', 'outTime', ({ b, camera }) => [outTime(1 / camera, b)])
      ],
      // Rays from the hole's way to 0.9 of the most a ray through the camera has, from cameras 12, 29 and 770
      // r_s off
      inputs: [12, 28.9, 770].flatMap(camera => [0.0001, 0.01, 0.1, 0.4, 0.7, 0.9].map(share => ({ b: share * camera / Math.sqrt(1 - 1 / camera), camera }))),
      // The four points leave 9.7e-6 of the time at worst, 6.8e-5 r_s / c (a ray 0.9 of the way to the widest
      // through a camera 12 r_s off, 64 degrees from the hole's way), in doubles and in a card's floats alike,
      // which moves no image a thousandth of a pixel; a weight or a point written wrong shows as thousandths
      said: 2e-5,
      tolerance: 2e-5
    },
    {
      name: 'imageTime',
      law: 'how long the light of each image of a point near a hole takes to the camera, along its own ray',
      // The step reads it (F43) off the light time's table, the time a far camera's ray of the image's sweep
      // takes from the point over a closed form, and the cosine its light leaves the point at, between the
      // table's points, less the camera's own leg. Its twin is the law the table is made of, summed finely
      // (imageLightTime). Each image's b is the ray's own through the point, solved with the leg summed finely
      // (imagesOf's way), and the sweep the image's with the camera's leg
      sides: [
        glsl('light time', 'imageTime', {
          run: 'float time = imageTime(far, swept, b, camera);',
          gives: ['time'],
          uniforms: () => ({ u_lightTime: timeTable() })
        }),
        ts('light_time.ts', 'imageLightTime', ({ far, swept, camera }) => [imageLightTime(1 / far, swept, camera)])
      ],
      // Both images of points from 1.6 r_s to 1000, from in front of the hole to behind it, seen from cameras
      // 3, 12 and 29 r_s off
      inputs: later(timedPoints),
      // The table's reach, as a share of the time: 0.0005 at worst in doubles and 0.00043 in a card's floats,
      // 0.0025 r_s / c of an image of a point 2.5 r_s from the hole seen from a camera 3 r_s off, where the
      // leg's four points sum a ray that leaves the camera nearly square to the hole's way; a column read for
      // the next, or the cosine's sign the other way, shows as hundredths
      said: 0.001,
      tolerance: 0.001
    },
    {
      name: 'kerrLeg',
      law: 'how far round a spinning hole and how long light runs from a camera near it out to infinity along Kerr\'s ray in its plane\'s equator',
      // The camera's own leg of an image's light round a spinning hole (F45), at Gauss-Legendre's four points of
      // legTime's angle, the sweep and the time less R + ln R at the far end. Its twin is the same ray summed finely
      // about its cubic's roots (kerrRay)
      sides: [
        glsl('light time', 'kerrLeg', { run: 'vec2 leg = kerrLeg(lambda, a, camera);', gives: ['leg.x', 'leg.y'] }),
        ts('light_time.ts', 'kerrRay', ({ lambda, a, camera }) => {
          const sums = kerrRay(1 / camera, lambda, a, false)
          return [sums[1], sums[0]]
        })
      ],
      // Rays from the hole's way to 0.9 of the most a still hole's ray through the camera has, turning with spins
      // 0.5 and 0.9 and against 0.9 (a in r_s, half of chi), from cameras 12, 29 and 770 r_s off
      inputs: [12, 28.9, 770].flatMap(camera => [0.25, 0.45, -0.45].flatMap(a => [0.0001, 0.01, 0.1, 0.4, 0.7, 0.9].map(share => ({ lambda: share * camera / Math.sqrt(1 - 1 / camera), a, camera })))),
      // legTime's bar, its four points the same: a weight or a point written wrong shows as thousandths
      said: 2e-5,
      tolerance: 2e-5
    },
    {
      name: 'kerrImageTime',
      law: 'how long the light of each image of a point near a spinning hole takes to the camera, along Kerr\'s ray in its plane\'s equator',
      // The step reads it (F45) off the spin's blocks of the light time's table, between the two spins chi cos i falls
      // between and the table's points, Kerr's camera leg summed at four points, the far camera's sweep taken from
      // the still hole's by one turn and a secant. Its twin is the law the blocks are made of, summed finely, the
      // sweep solved by halving (kerrImageTime of light_time.ts); the still hole's sweep and b as timedPoints solves them
      sides: [
        glsl('light time', 'kerrImageTime', {
          run: 'float time = kerrImageTime(far, sweep, swept, camera, spin);',
          gives: ['time'],
          uniforms: () => ({ u_lightTime: timeTable() })
        }),
        ts('light_time.ts', 'kerrImageTime', ({ far, sweep, spin, camera }) => [kerrImageTime(1 / far, sweep, spin, camera)])
      ],
      // Both images of points from 3 r_s to 1000 seen from cameras 12 and 29 r_s off, their rays turning with spins
      // 0.5, 0.9 and 0.998 and against 0.5 and 0.9; spin 0.5 on a block's own rows, the others between
      inputs: later(() => timedPoints().filter(({ far, camera }) => camera > 10 && far >= 3).flatMap(({ far, swept, b, camera }) =>
        [0.5, 0.9, 0.998, -0.5, -0.9].map(spin => ({ far, sweep: swept - legOf(b, camera), swept, camera, spin })))),
      // Half a pixel at the paces F44's law reads near the hole (9 to 12 px a r_s / c), 0.05 r_s / c, of a light time
      // of some 30 r_s / c
      said: 0.002,
      tolerance: 0.002
    },
    {
      name: 'tiltTime',
      law: 'what the spin\'s part in the plane of each image\'s ray adds to its light\'s time round a spinning hole, at its first order',
      // The step reads the place's radial and drag integrals off the still hole's rows of the light time's table, in
      // the read imageTime makes, sums the camera's leg of them at four points and adds the closed forms. Its twin is
      // the law those rows are made of, both ends summed finely (kerrTiltTime of light_time.ts)
      sides: [
        glsl('light time', 'tiltTime', {
          run: 'float before = imageTime(far, swept, b, camera); float time = tiltTime(far, sweep, b, camera, along, across, spin, imageTilt);',
          gives: ['time'],
          uniforms: () => ({ u_lightTime: timeTable() })
        }),
        ts('light_time.ts', 'kerrTiltTime', ({ far, sweep, swept, b, camera, along, across, spin }) => [kerrTiltTime(1 / far, sweep, swept, b, camera, along, across, spin)])
      ],
      // Both images of points from 1.6 r_s to 1000 seen from cameras 3, 12 and 29 r_s off; the spin 0.998 (a 0.499 r_s)
      // in the ray's plane at four ways from the camera's (its plane over the pole), and 0.6 of it square to the plane
      inputs: later(() => timedPoints().flatMap(({ far, swept, b, camera }) => [[0, 1, 0], [0.5, 0.866, 0], [-0.7, 0.7, 0], [0.48, -0.64, 0.6]].map(([along, across, square]) =>
        ({ far, sweep: swept - legOf(b, camera), swept, b, camera, along: 0.499 * along, across: 0.499 * across, spin: 0.998 * square })))),
      // The table's points read between leave 0.0039 r_s / c at worst, in doubles and in a card's floats alike, of a
      // point 1.6 r_s from the hole ten degrees past straight behind it from 29 r_s, where the plane's turn near a half
      // turn changes fastest: 0.05 px at the paces F44's law reads near the hole; a column read for the next, or a
      // part's sign the other way, shows as tenths
      said: 0.005,
      tolerance: 0.005
    },
    {
      name: 'matterAgo',
      law: 'where the front of a blast\'s matter stood a while before the frame, which the flare on a grain of the echo\'s dust strikes by',
      sides: [
        glsl('composite with the blast echo', 'matterAgo', {
          run: 'float stood = matterAgo(late);',
          gives: ['stood'],
          uniforms: ({ front, left, since, power, stood }) => ({ u_waveRadius: [front], u_matterRun: [left, since, power, stood] })
        }),
        ts('blast.ts', 'matterAgo', ({ late, front, left, since, power, stood }) => [m.blast.matterAgo({ matterFront: front, matterLeft: left, matterSince: since, matterPower: power, matterStood: stood }, late)])
      ],
      // A front of a flash alone, which goes evenly from the blast, and an exploding star's, which leaves the star's face
      // and slows, as it stood at the frame, on the way, as it left and before; in shares of the reach
      inputs: each({ late: [0, 0.3, 1.9, 2, 5], front: [0.12, 0.9], left: [0, 0.034], stood: [0, 0.03], since: [0.2, 2, 11], power: [1, 0.86, 0.4] }),
      tolerance: 0.00001
    },
    {
      name: 'blackBodyLight',
      law: 'the light of a black body at a heat, in the screen\'s primaries made linear',
      // Its colour as the green's share of the red and the blue, and its brightness as the logarithm of the
      // green: the light spans 35 powers of ten from the coldest heat read to the hottest, so a difference of
      // the numbers themselves would be no test below a thousand kelvin
      sides: [
        glsl('neutron star', 'blackBodyLight', {
          run: 'vec3 light = blackBodyLight(kelvin);',
          gives: ['light.r / light.g', 'light.b / light.g', 'log(light.g)']
        }),
        ts('black_body.ts', 'blackBodyLight', ({ kelvin }) => {
          const light = blackBodyLight(kelvin, { source: '', r: 0, g: 0, b: 0 })
          return [light.r / light.g, light.b / light.g, Math.log(light.g)]
        })
      ],
      // From below the coldest heat read to past the hottest a slider sets, and either side of the hundredth
      // where e^x - 1 turns to its series
      inputs: [300, 420, 1000, 2000, 3000, 5000, 6500, 10000, 30000, 1e5, 1e6, 2.2e6, 2.6e6, 3.3e6, 1e7, 3e7].map(kelvin => ({ kelvin })),
      // The card's exp is good to its single floats, some 1e-7 of e^x, so to some 1e-7 x of the logarithm: 1e-5
      // where x is 80, the coldest heat read
      tolerance: 0.00002
    },
    {
      name: 'shiftLight',
      law: 'the share of its light a source seen shifted by g sends: g to the power Beaming (one shift of light, shift_light.ts)',
      // Its logarithm, as a power of g spans many powers of ten
      sides: [
        glsl('step', 'shiftLight', { run: 'float lit = shiftLight(doublings, beam);', gives: ['log2(lit)'] }),
        ts('shift_light.ts', 'shiftLight', ({ doublings, beam }) => [Math.log2(shiftLight(doublings, beam))])
      ],
      // Shifts of a sixteenth to sixteen times at Beaming 0, 3, nature's 4 and 12, and of a half to twice at the
      // slider's end, 48, past which a single float overflows
      inputs: [
        ...[-4, -1, -0.25, 0, 0.5, 1, 4].flatMap(doublings => [0, 3, 4, 12].map(beam => ({ doublings, beam }))),
        ...[-1, 1].map(doublings => ({ doublings, beam: 48 }))
      ],
      // exp2 and log2 on a card are good to some 2e-7 of the value, so to some 3e-7 of the logarithm
      tolerance: 0.00001
    },
    {
      name: 'heldStill',
      law: 'a body\'s motion as the observer at rest beside a hole counts it: its part along the hole\'s radius, beside the hole, 1 / sqrt(well) times as large, the well held at LEAST_CLIMB (the step\'s, and the orbiting stars\' on the main thread)',
      sides: [
        glsl('step', 'heldStill', { run: 'vec3 h = heldStill(vec3(ux, uy, uz), vec3(fx, fy, fz), well, vec3(hx, hy, hz));', gives: ['h.x', 'h.y', 'h.z'] }),
        ts('shift_light.ts', 'heldStill', ({ ux, uy, uz, fx, fy, fz, well, hx, hy, hz }) => [...heldStill(new Float64Array([ux, uy, uz]), fx, fy, fz, well, hx, hy, hz)])
      ],
      // A fall, an orbit and a slant, at rest beside a still hole and beside one moving, far out, near a
      // horizon and inside LEAST_CLIMB, where the well is held
      inputs: [[-0.3, 0.1, 0.05], [0, 0.6, 0], [0.4, -0.2, 0.3]].flatMap(([ux, uy, uz]) => [1, 0.5, 0.01, 0.0001].flatMap(well =>
        [[0, 0, 0], [0.1, -0.05, 0.02]].map(([hx, hy, hz]) => ({ ux, uy, uz, fx: 3, fy: -1, fz: 0.5, well, hx, hy, hz })))),
      tolerance: 0.00001
    },
    {
      name: 'kerrSeen',
      law: 'a body\'s motion round a spinning hole as the observer who turns with space beside it counts it, and that observer\'s own speed against the far camera\'s frame (the step\'s, and the orbiting stars\' on the main thread)',
      sides: [
        glsl('step', 'kerrSeen', {
          run: 'vec3 frame = vec3(0.0); vec3 h = kerrSeen(vec3(ux, uy, uz), vec3(fx, fy, fz), rs, normalize(vec3(ax, ay, az)), spin, vec3(hx, hy, hz), frame);',
          gives: ['h.x', 'h.y', 'h.z', 'frame.x', 'frame.y', 'frame.z']
        }),
        ts('shift_light.ts', 'kerrSeen', ({ ux, uy, uz, fx, fy, fz, rs, ax, ay, az, spin, hx, hy, hz }) => {
          const axis = Math.hypot(ax, ay, az)
          const frame = new Float64Array(3)
          const h = kerrSeen(new Float64Array([ux, uy, uz]), fx, fy, fz, rs, ax / axis, ay / axis, az / axis, spin, hx, hy, hz, frame)
          return [...h, ...frame]
        })
      ],
      // A fall, an orbit and a slant, beside a still hole and one moving, in the equator, off it and near the
      // axis, at spins 0.5, 0.9 and 0.998, far out and near the horizon
      inputs: [[-0.3, 0.1, 0.05], [0, 0.6, 0], [0.4, -0.2, 0.3]].flatMap(([ux, uy, uz]) => [0.5, 0.9, 0.998].flatMap(spin =>
        [[6, 0, 0], [1.2, 0.4, 0.1], [0.05, 1.3, 0]].flatMap(([fx, fy, fz]) =>
          [[0, 0, 0], [0.1, -0.05, 0.02]].map(([hx, hy, hz]) => ({ ux, uy, uz, fx, fy, fz, rs: 1, ax: 0, ay: 1, az: 0.2, spin, hx, hy, hz }))))),
      tolerance: 0.00001
    },
    {
      name: 'shiftTint',
      law: 'a colour with no heat turned by a shift toward one of two colours, taken at its brightest channel, wholly at a turn of 1',
      sides: [
        glsl('composite', 'shiftTint', {
          run: 'vec3 c = shiftTint(vec3(cr, cg, cb), turn, vec3(tr, tg, tb), vec3(ar, ag, ab));',
          gives: ['c.r', 'c.g', 'c.b']
        }),
        ts('shift_light.ts', 'shiftTint', ({ cr, cg, cb, turn, tr, tg, tb, ar, ag, ab }) => {
          const c = shiftTint({ source: '', r: cr, g: cg, b: cb }, turn, { source: '', r: tr, g: tg, b: tb }, { source: '', r: ar, g: ag, b: ab }, { source: '', r: 0, g: 0, b: 0 })
          return [c.r, c.g, c.b]
        })
      ],
      // A bright colour and a dim one, turned either way by none, a part and past the whole
      inputs: [[1, 0.6, 0.2], [0.1, 0.3, 0.05]].flatMap(([cr, cg, cb]) => [-1.5, -0.4, 0, 0.3, 1, 2].map(turn => ({
        cr, cg, cb, turn, tr: 0.55, tg: 0.75, tb: 1, ar: 1, ag: 0.35, ab: 0.12
      }))),
      tolerance: 0.00001
    },
    {
      name: 'heatColor',
      law: 'the light of a black body per its whole light, (T / 1e6 K)^4: the colour of what has a heat, seen at its heat times its shift',
      // As blackBodyLight's: its colour as the green's share of the red and the blue, and its brightness as the
      // logarithm of the green
      sides: [
        glsl('composite', 'heatColor', {
          run: 'vec3 light = heatColor(kelvin);',
          gives: ['light.r / light.g', 'light.b / light.g', 'log(light.g)']
        }),
        ts('shift_light.ts', 'heatColor', ({ kelvin }) => {
          const light = heatColor(kelvin, { source: '', r: 0, g: 0, b: 0 })
          return [light.r / light.g, light.b / light.g, Math.log(light.g)]
        })
      ],
      // From the coldest heat read, a disc's coldest Disc Temperature halved twice, to its hottest doubled
      inputs: [420, 1000, 3000, 6500, 20000, 1e5, 1e6, 1e7, 4e7].map(kelvin => ({ kelvin })),
      // As blackBodyLight's, and the fourth power of the heat's share, some 4e-7 of the logarithm
      tolerance: 0.00002
    },
    {
      name: 'neutronHeat',
      law: 'the share of its pole\'s fourth power of heat a place of a neutron star\'s surface has: Greenstein and Hartke\'s law, the field leaning from the normal as its table says, the untwisted dipole\'s or a twisted one\'s, and the hot spot',
      // The heat alone, which neutronLight below takes through a fourth root and the light of a black body:
      // the cosine from the magnetic north pole, the conduction ratio, the star's table of its field's lean
      // (3 r_s deep: untwisted, twisted by 0.5 rad and by 0.94) and the hot spot or none
      sides: [
        glsl('neutron star', 'neutronHeat', {
          run: 'float heat = neutronHeat(c);',
          gives: ['heat'],
          uniforms: input => ({
            u_neutronHeat: [1, input.chi, 1],
            u_neutronSpot: [input.spotInside, input.spotOutside, input.spotHeat],
            u_neutronLean: leansAt(input.twist).sent
          })
        }),
        ts('star_surface.ts', 'surfaceHeat', input => [surfaceHeat(input.c, input.chi, leansAt(input.twist).held, input.spotInside, input.spotOutside, input.spotHeat)])
      ],
      inputs: heatPlaces(),
      // A share of the pole's, from the equator's 1/39 up to a spot's 81: a card's floats keep the law's few
      // operations within some 1e-7 of it, its table's 32-bit floats within 6e-8; a lean read a cell off
      // moves it by up to 2.6e-3, two hundred and fifty times this
      tolerance: 0.00001
    },
    {
      name: 'neutronLight',
      law: 'the light a place of a neutron star\'s surface sends the camera: its heat under its field, the climb, the turn\'s shift and the limb',
      // The place on the face and the way its light leaves, its frame and its numbers as advance hands them,
      // its table of the field's lean as the renderer sends it; the light read as blackBodyLight's is
      sides: [
        glsl('neutron star', 'neutronLight', {
          run: 'vec3 light = neutronLight(vec3(ax, ay, az), vec3(0.0, 0.0, 1.0), mu, lean, seen);',
          gives: ['light.r / light.g', 'light.b / light.g', 'log(light.g)'],
          uniforms: input => ({
            u_neutronHeat: [input.kelvin, input.chi, input.scale],
            u_neutronLean: leansAt(input.twist).sent,
            u_neutronSpot: [input.spotInside, input.spotOutside, input.spotHeat],
            u_neutronFace: [input.speed, input.doppler, input.darkening],
            u_neutronSpin: [input.sx, input.sy, input.sz],
            u_neutronMagnet: [input.mx, input.my, input.mz],
            u_neutronBend: [0, 0, 0, 0],
            u_bodyLook: [0, 0, input.beam, 0]
          })
        }),
        ts('star_surface.ts', 'surfaceLight', input => {
          const numbers = { ...input, leans: leansAt(input.twist).held, spin: [input.sx, input.sy, input.sz], magnet: [input.mx, input.my, input.mz] }
          const light = surfaceLight([input.ax, input.ay, input.az], input.mu, input.lean, numbers, { source: '', r: 0, g: 0, b: 0 })
          return [light.r / light.g, light.b / light.g, Math.log(light.g)]
        })
      ],
      inputs: neutronPlaces(),
      // As blackBodyLight, through a fourth root, a power and the shift: a card keeps them within 1e-5
      tolerance: 0.00002
    },
    {
      name: 'starLight',
      law: 'the light of a black body beside one of 5800 K, whose brightness to the eye is 1: the unit a neighbour\'s, a supernova\'s and a star system\'s faces are counted in',
      sides: [
        glsl('neighbour star', 'starLight', { run: 'vec3 light = starLight(kelvin);', gives: ['light.r / light.g', 'light.b / light.g', 'log(light.g)'] }),
        ts('black_body.ts', 'starLight', ({ kelvin }) => {
          const light = m.black_body.starLight(kelvin, { source: '', r: 0, g: 0, b: 0 })
          return [light.r / light.g, light.b / light.g, Math.log(light.g)]
        })
      ],
      inputs: each({ kelvin: [2400, 3200, 5800, 9800, 30000, 2000000] }),
      // As blackBodyLight, over the unit written out to four decimals of it
      tolerance: 0.00002
    },
    {
      name: 'beamWidth',
      law: 'how wide a pulsar\'s radio beam is a distance out: the last open line of its dipole in the star\'s gravity up to the height the radio leaves at, the straight cone past it',
      sides: [
        glsl('neutron star beams', 'beamWidth', { run: 'float width = beamWidth(r);', gives: ['log(width)'], uniforms: beamSent }),
        ts('pulsar_beam.ts', 'beamWidth', input => [Math.log(m.pulsar_beam.beamWidth(input.r, beamShapeOf(input)))])
      ],
      // The surface, under and over the height, and far out, over the period's and the depth's ranges
      inputs: beamStars.flatMap(star => [1, 1.7, 6, 24, 130, 4000].map(r => ({ ...star, ...BEAM_POSE, r }))),
      // The width's logarithm: past the height it is 1 less a cosine, 4.4e-4 for the slowest pulsar's beam, of which a
      // float's last digit is 1.4e-4; the edge a hundredth wider moves it by 0.02
      tolerance: 0.0005
    },
    {
      name: 'beamTurn',
      law: 'how far round its axis past its pole a pulsar\'s radio beam is seen: the lead of its light over that of the surface under it, less what it trails since the light left',
      sides: [
        glsl('neutron star beams', 'beamTurn', { run: 'float turn = beamTurn(r, toward);', gives: ['turn'], uniforms: input => ({ u_beam: beamSent(input).u_beam, u_beamStar: beamSent(input).u_beamStar }) }),
        ts('pulsar_beam.ts', 'beamTurn', input => [m.pulsar_beam.beamTurn(input.r, input.toward, input.camera, beamShapeOf(input))])
      ],
      inputs: beamStars.flatMap(star => [1, 6, 130].flatMap(r => [-1, -0.3, 0.2, 0.999].map(toward => ({ ...star, ...BEAM_POSE, r, toward })))),
      tolerance: 0.00002
    },
    {
      name: 'beamLight',
      law: 'the light a ray of the camera gathers from a pulsar\'s two radio beams, along the null geodesic round the star, the star hiding what lies behind it',
      sides: [
        glsl('neutron star beams', 'beamLight', {
          run: 'float light = beamLight(vec2(right, up), sine, cosine, blur, vec3(sx, sy, sz), vec3(mx, my, mz));',
          gives: ['pow(max(light, 0.0), 0.45454545)'],
          uniforms: input => ({ ...beamSent(input), u_beamSight: [input.depth, 0, 0, 0], u_particleBeam: [input.beam] })
        }),
        ts('pulsar_beam.ts', 'beamLight', input => [m.pulsar_beam.beamLight(input.right, input.up, input.sine, input.cosine, input.camera, input.depth, input.reach, input.beam, input.blur,
          [input.sx, input.sy, input.sz], [input.mx, input.my, input.mz], beamShapeOf(input)) ** 0.45454545])
      ],
      inputs: beamRays(),
      // The light as the screen's number of it. A card's rounding moves the steps the march takes and leaves the sum
      // within 5e-5; an edge a hundredth wider on one side moves it by 0.005
      tolerance: 0.0005
    },
    {
      name: 'loopLight',
      law: 'the share of its light a point of a magnetar\'s twisted loop sends: a bell in the logarithm of its field over the field that resonates with the surface\'s light there, the field read along the loop as its row holds it',
      sides: [
        glsl('line program', 'loopLight', {
          run: 'float light = loopLight(strength);',
          gives: ['light'],
          uniforms: input => ({ u_glow: [input.resonance, 0, 0, 0] })
        }),
        ts('magnetosphere.ts', 'loopLight', ({ strength, resonance }) => [loopLight(strength, resonance)])
      ],
      // The log of the field over the pole's times light's climb, from the surface's pole (0) down to a loop's
      // top forty star radii out (some -11), for a field barely past the resonant one, a hundred times it and a
      // magnetar's (10^14 gauss at 3 million kelvin), where the bell is whole and down its sides
      inputs: each({ strength: [0, -0.4, -1.1, -2, -3.3, -4.6, -5.5, -6.2, -7.37, -8.1, -9, -11], resonance: [3, 100, 1588] }),
      // A card's log and exp are good to their single floats: the logarithm to some 1e-7, and the bell, at most
      // 0.6 a unit of it, to less than that
      tolerance: 0.00001
    },
    {
      name: 'pathAt',
      law: 'where Gravity Pace\'s path has a flow\'s particle at an age of its life, born at its place across the band: its radius in the flow\'s radii and the radians it has turned, read off the table\'s two rows as the path the table is laid from has it, round a hole that spins or not',
      // pathAt reads the table between its texels, so its twin is the fine path layPath sums (pathPlace)
      sides: [
        glsl('flow program', 'pathAt', {
          run: 'vec2 place = pathAt(age, band);',
          gives: ['place.x', 'place.y'],
          uniforms: input => {
            const { flow, sent } = pathOf(input)
            return { u_pace: [1, 0, flow.pace[1], flow.pace[2]], u_track: Array.from(flow.track), u_law: [1 / 1.5, 1.5, 0, 1 / input.from], u_flowLookup: sent }
          }
        }),
        ts('flows.ts', 'pathPlace', input => {
          const { flow } = pathOf(input)
          if (pathLast !== pathKey(input)) layFlowPath(m.flows.createFlowSettings(), input)
          return Array.from(m.flows.pathPlace(flow, input.from, input.age, input.band, new Float64Array(2)))
        })
      ],
      // Each path from its birth to its end, at the band's inner edge, middle and outer edge
      inputs: PATHS.flatMap(path => each({ age: [0, 0.2, 0.5, 0.8, 1], band: [0.85, 1, 1.15] }).map(at => ({ ...at, ...path }))),
      // Places in the flow's radii and radians to 2% (F11's bar) on a card: the table's times are floats of a path
      // some 10^4 seconds long, a float's step some 10^-3 s, a tenth of a frame, in which a plunging particle moves
      // some 1% of its radius. In doubles the same floats, and the rows' 1 024 texels against the 4 092 fine steps,
      // within 1% as estimated (written 13.12.2026, not run: the operator's word of no tests)
      said: 0.01,
      tolerance: 0.02
    },
    {
      name: 'photonTick',
      law: 'the sample of a photon table that a run stands at, and the runs of the samples round it: the table\'s clock',
      // The photon program reads every photon between the two samples round its run, weighed by the run between
      // them; its twin is the clock the table was traced on
      sides: [
        glsl('photon program', 'tickAt', {
          run: 'float tick = tickAt(t); float before = tickTime(floor(tick)); float after = tickTime(floor(tick) + 1.0);',
          gives: ['tick', 'before', 'after'],
          uniforms: ({ core, first, spread }) => ({ u_ticks: [core, first, spread, 0] })
        }),
        ts('photons.ts', 'tickAt, tickTime', ({ t, core, first, spread }) => {
          const clock = { core, first, spread }
          const tick = tickAt(t, clock)
          return [tick, tickTime(Math.floor(tick), clock), tickTime(Math.floor(tick) + 1, clock)]
        })
      ],
      // The clocks of flashes from the rim to the corner of Front Place's reach, and of a beam set off there,
      // read from the start of the run through the core to the end of Front Run
      inputs: [1.05, 3, 10, 100, 1000, 1556].flatMap(seen => {
        const clock = createPhotonClock()
        setClock(clock, photonCore(mediumRadius(seen)), LONGEST_RUN)
        return [0.1, 0.5, 0.9].map(share => share * clock.core)
          .concat([-7.9, -3, -0.13, 0, 0.6, 5, 23.9, 24.1, 40, 300].map(off => clock.core + off))
          .concat([0.5, 0.9, 0.999].map(share => clock.core + share * (LONGEST_RUN - clock.core)))
          .filter(t => t >= 0 && t < LONGEST_RUN)
          .map(t => ({ t, core: clock.core, first: clock.first, spread: clock.spread }))
      }),
      // A run in single floats: its last digit is 0.00024 radii at 2 600, and the run at a sample before the
      // core is the core less the run back from it, which loses a few of those (0.00013 radii at worst over these
      // inputs). A photon read there stands that much off, a ten-thousandth of a radius; a constant of the
      // clock changed on one side moves a sample by a tick, a quarter radius, or more
      tolerance: 0.001
    },
    {
      name: 'kerrHorizon',
      law: 'the horizon of a hole that spins, M (1 + sqrt(1 - chi^2)), in Schwarzschild radii, which the surface of no return is Event Horizon of',
      sides: [
        glsl('step', 'kerrHorizon', { gives: ['kerrHorizon(spin)'] }),
        ts('units.ts', 'horizonRadius', ({ spin }) => [horizonRadius(spin)])
      ],
      inputs: each({ spin: [0, 0.1, 0.5, 0.9, 0.99, 0.998] }),
      // Half a Schwarzschild radius to one: a float's last digits
      tolerance: 0.000001
    },
    {
      name: 'leastCapture',
      law: 'the nearest a horizon takes what falls to it, the sphere on which the climb out of the well leaves LEAST_CLIMB on the spin\'s axis, in Schwarzschild radii, where Kerr\'s terms are held',
      sides: [
        glsl('step', 'leastCapture', { gives: ['leastCapture(spin)'] }),
        ts('units.ts', 'leastCapture', ({ spin }) => [leastCapture(spin)])
      ],
      inputs: each({ spin: [0, 0.1, 0.5, 0.9, 0.99, 0.998] }),
      // Half a Schwarzschild radius to one, a thousandth of it from the horizon: a float's last digits, which a
      // LEAST_CLIMB changed on one side by a hundredth of itself passes ten times over
      tolerance: 0.000001
    },
    {
      name: 'holeWell',
      law: 'the well of a hole that does not spin in a growing space, Kottler\'s g_tt = 1 - r_s / r - (H r / c)^2 over its value at the turnaround radius and 1 past it, 1 - r_s / r at no growth: the square of the rate a clock at rest runs at, which the step\'s clocks, light and carry read',
      sides: [
        glsl('step', 'holeWell', { gives: ['holeWell(r, lift)'] }),
        ts('units.ts', 'holeWell', ({ r, lift }) => [holeWell(r, lift)])
      ],
      // Inside the horizon, at it and the sphere a horizon takes at, near and past the turnaround radius and far
      // out, at no growth, Expansion 1.2 and 10 round the default hole, and the most
      inputs: [0, 0.0308, 0.2568, m.units.GROWN_MOST].flatMap(growth => [0.5, 1, growth > 0 ? grownHorizon(growth) : 1, growth > 0 ? grownCapture(growth) : 1.001, 1.2, 1.5, 1.9, 1.96, 2, 3, 8, 8.1, 30]
        .map(r => ({ r, lift: turnaroundLift(growth) }))),
      // A share between 0 and 1: a float's last digits of r over the turnaround radius, which near the horizon at the
      // most growth the well's slope, 42 times its value a Schwarzschild radius, carries to the sixth digit (3.4e-6 on the
      // model of the card, E44)
      tolerance: 0.000005
    },
    {
      name: 'shellPace',
      law: 'the pace a growing space carries a place at by the far clock round a lone still hole, McVittie\'s comoving observer\'s clock against it: within the turnaround radius by Kottler\'s time counted there, past it by the clock of the free fall that leaves it at rest, the well at no growth',
      sides: [
        glsl('step', 'shellPace', { gives: ['shellPace(vec3(0.0, 0.0, r), SHADOW_RADII, lift)'] }),
        ts('units.ts', 'shellPace', ({ r, lift }) => [shellPace(r, lift)])
      ],
      // Near the horizon, within the turnaround radius, at it and just past it, past the growth's own horizon and far
      // out, at no growth, Expansion 1.2 and 10 round the default hole, and the most
      inputs: [0, 0.0308, 0.2568, m.units.GROWN_MOST].flatMap(growth => {
        const turn = m.units.PHOTON_SPHERE + turnaroundLift(growth)
        return [growth > 0 ? grownCapture(growth) : 1.001, 1.2, 0.5 * turn + 0.75, 0.999 * turn, turn, 1.001 * turn, 1.5 * turn, 3 * turn, 30]
          .map(r => ({ r, lift: turnaroundLift(growth) }))
      }),
      // A share between 0 and 1, held as the well's (holeWell): a float's last digits of r over the turnaround radius
      tolerance: 0.000005
    },
    {
      name: 'handOver',
      law: 'a kept speed handed over between space\'s carry and a lone still hole\'s static frame as a body crosses its turnaround radius: boosted by the speed of McVittie\'s comoving observer, the carry by its own clock, along lengths at rest, Kottler\'s along the radius, into the hole\'s frame and back out of it, relativity Far Clock\'s share',
      sides: [
        glsl('step', 'handOver', {
          gives: ['handOver(vec3(ux, uy, uz), vec3(fx, fy, fz), vec3(cx, cy, cz), SHADOW_RADII, lift, 1.0, still > 0.5).x', 'handOver(vec3(ux, uy, uz), vec3(fx, fy, fz), vec3(cx, cy, cz), SHADOW_RADII, lift, 1.0, still > 0.5).y', 'handOver(vec3(ux, uy, uz), vec3(fx, fy, fz), vec3(cx, cy, cz), SHADOW_RADII, lift, 1.0, still > 0.5).z'],
          uniforms: ({ farClock }) => {
            const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
            numbers[m.field_step.STEP_SLOTS.gravityFarClock] = farClock
            return { u_step: numbers }
          }
        }),
        ts('base_speed.ts', 'handOver', ({ ux, uy, uz, fx, fy, fz, cx, cy, cz, lift, farClock, still }) => [...m.base_speed.handOver([ux, uy, uz], [fx, fy, fz], [cx, cy, cz], lift, farClock, still > 0.5, [0, 0, 0])])
      ],
      // Inside the turnaround radius and just past it, outside the sphere the hole takes at, at Expansion 1.2 and 10
      // round the default hole and the most growth, at rest, along the radius and across it, space carrying out and in, each way, by a body's own clock,
      // half the far one's and the far one's
      inputs: [0.0308, 0.2568, m.units.GROWN_MOST].flatMap(growth => each({
        place: [[1.6, 0.4, -0.3], [0, 0.98, 0.98], [0.3, -0.2, 1]],
        u: [[0, 0, 0], [0.15, -0.05, 0.1], [-0.2, 0.25, 0]],
        carry: [0.04, -0.04],
        still: [0, 1],
        farClock: [0, 0.5, 1]
      }).map(({ place, u: [ux, uy, uz], carry, still, farClock }) => {
        const turn = m.units.PHOTON_SPHERE + turnaroundLift(growth)
        // No nearer than a tenth past the sphere the hole takes at, where a body is handed over before the horizon takes it
        const r = Math.max(turn * (place[2] === 1 ? 1.02 : place[0] === 0 ? 0.6 : 0.9), 1.1 * m.units.grownCapture(growth))
        const [fx, fy, fz] = place.map(value => value * r / Math.hypot(...place))
        return { ux, uy, uz, fx, fy, fz, cx: carry * fx, cy: carry * fy, cz: carry * fz, lift: turnaroundLift(growth), still, farClock }
      })),
      // Speeds of a fifth of light's: a float's last digits of the root of g_tt and of the boost, read whole
      tolerance: 0.00002
    },
    {
      name: 'leastRoom',
      law: 'how far the nearest a horizon takes stands outside the horizon, in Schwarzschild radii: the room of a piece of the step where Kerr\'s terms are held',
      sides: [
        glsl('step', 'leastRoom', { gives: ['leastRoom(spin) * 1000.0'] }),
        ts('units.ts', 'leastRoom', ({ spin }) => [leastRoom(spin) * 1000])
      ],
      inputs: each({ spin: [0, 0.1, 0.5, 0.9, 0.99, 0.998] }),
      // One to eight thousandths of a Schwarzschild radius, read in thousandths, so the row holds the room itself
      // to five digits: a float's last digits of the root of 1 - chi^2, which at 0.998 keeps five
      tolerance: 0.00005
    },
    {
      name: 'spaceTurn',
      law: 'how fast space turns round a spinning hole, Kerr\'s omega = 2 G M a r / A, a far camera\'s radians a Schwarzschild radius\'s light time',
      sides: [
        glsl('step', 'spaceTurn', { gives: ['spaceTurn(r, cosTheta, spin)'] }),
        ts('kerr_orbit.ts', 'spaceTurn', ({ r, cosTheta, spin }) => [kerr.spaceTurn(r, cosTheta, spin)])
      ],
      // From inside the horizon of the fastest spin (which the scene takes before it gets there) out to a hundred
      // r_s, in the equator, halfway up and near the axis
      inputs: each({ r: [0.6, 1, 1.5, 3, 10, 100], cosTheta: [0, 0.5, 0.95], spin: [0.1, 0.9, 0.998] }),
      // Up to 0.5 rad / (r_s / c) at the horizon: a float's last digits of A's fourth powers
      tolerance: 0.000002
    },
    {
      name: 'kerrHeld',
      law: 'a body\'s constants round a spinning hole: its energy E, its angular momentum about the axis L and Carter\'s K and Q, from its place and its w',
      sides: [
        glsl('step', 'kerrHeld', { run: 'vec4 held = kerrHeld(vec3(x, y, z), vec3(wx, wy, wz), vec3(ax, ay, az), spin);', gives: ['held.x', 'held.y', 'held.z', 'held.w'] }),
        ts('kerr_orbit.ts', 'kerrHeld', ({ x, y, z, wx, wy, wz, ax, ay, az, spin }) => {
          kerr.kerrHeld(x, y, z, wx, wy, wz, ax, ay, az, spin, held)
          return [...held]
        })
      ],
      inputs: KERR_BODIES,
      // E near 1 and L, K and Q up to some 300: a float keeps them to a few millionths of themselves, and E
      // is a root of D, whose terms of r^4 cancel to a part in ten thousand near the horizon
      tolerance: 0.00002
    },
    {
      name: 'kerrPull',
      law: 'Kerr\'s pull on a body with its constants, as shares of Newton\'s: along the radius with the spin squared, along the radius changing sign with the spin, and along the axis',
      sides: [
        glsl('step', 'kerrPull', { run: 'vec3 pull = kerrPull(vec3(x, y, z), vec3(ax, ay, az), spin, vec4(e, l, k, q));', gives: ['pull.x', 'pull.y', 'pull.z'] }),
        ts('kerr_orbit.ts', 'kerrPull', ({ x, y, z, ax, ay, az, spin, e, l, k, q }) => {
          kerr.kerrPull(x, y, z, ax, ay, az, spin, [e, l, k, q], shares)
          return [...shares]
        })
      ],
      inputs: KERR_BODIES,
      // Shares of order one, up to 3 K / r^2 some 30 near the horizon: a float's millionths of them
      tolerance: 0.00002
    },
    {
      name: 'kerrTurn',
      law: 'how fast a spinning hole turns a body with its constants about its axis: the turn of space itself, and the rest of the hole\'s turn of its place',
      sides: [
        glsl('step', 'kerrTurn', { run: 'vec2 turn = kerrTurn(vec3(x, y, z), vec3(ax, ay, az), spin, vec4(e, l, k, q));', gives: ['turn.x', 'turn.y'] }),
        ts('kerr_orbit.ts', 'kerrTurn', ({ x, y, z, ax, ay, az, spin, e, l, k, q }) => {
          kerr.kerrTurn(x, y, z, ax, ay, az, spin, [e, l, k, q], pair)
          return [...pair]
        })
      ],
      inputs: KERR_BODIES,
      // Radians a light time, up to some 2 near the horizon of the fastest spin, where Delta in the divisor is
      // a difference of r^2 and r: a float keeps it to a few parts in a million
      tolerance: 0.00005
    },
    {
      name: 'kerrClock',
      law: 'the pace of a body\'s own clock round a spinning hole, against a far camera\'s and against its time s',
      sides: [
        glsl('step', 'kerrClock', { run: 'vec2 clocks = kerrClock(vec3(x, y, z), vec3(ax, ay, az), spin, vec4(e, l, k, q));', gives: ['clocks.x', 'clocks.y'] }),
        ts('kerr_orbit.ts', 'kerrClock', ({ x, y, z, ax, ay, az, spin, e, l, k, q }) => {
          kerr.kerrClock(x, y, z, ax, ay, az, spin, [e, l, k, q], pair)
          return [...pair]
        })
      ],
      inputs: KERR_BODIES,
      // Shares of one: a float's millionths, a few of them where A E - 2 G M a r L cancels near the horizon
      tolerance: 0.00002
    },
    {
      name: 'kerrLapse',
      law: 'the square of the rate of a clock that does not turn against space round a spinning hole, against a far camera\'s, which light climbs out of the well by',
      sides: [
        glsl('step', 'kerrLapse', { gives: ['kerrLapse(r, cosTheta, spin)'] }),
        ts('kerr_orbit.ts', 'kerrLapse', ({ r, cosTheta, spin }) => [kerr.kerrLapse(r, cosTheta, spin)])
      ],
      inputs: each({ r: [0.5, 0.75, 1, 1.5, 3, 10, 100], cosTheta: [0, 0.5, 0.95], spin: [0.1, 0.9, 0.998] }),
      tolerance: 0.000002
    },
    {
      name: 'kerrCircle',
      law: 'the speed round the hole of a circular orbit in a spinning hole\'s equator, going with it or against it, which matter born in orbit starts its search from',
      sides: [
        glsl('step', 'kerrCircle', { gives: ['kerrCircle(r, spin)'] }),
        ts('kerr_orbit.ts', 'circleSpeed', ({ r, spin }) => [kerr.circleSpeed(r, spin)])
      ],
      // Inside the photon orbit, where it holds one a tenth of the way out, to a thousand r_s; against the spin too
      inputs: each({ r: [0.6, 0.62, 1, 1.5, 2, 3, 10, 1000], spin: [-0.998, -0.5, 0, 0.5, 0.9, 0.998] }),
      // Speeds up to some 1.5 of light's: a float's last digits, and pow's
      tolerance: 0.000005
    },
    {
      name: 'bodyPull',
      law: 'one law of gravity for the field and the stars: a body\'s pull on what keeps its speed, by Gravity, Pull Falloff and Relativity round a body that does not spin, and Kerr\'s with Frame Drag and Drag Falloff round one that does, the step\'s and the orbiting stars\'',
      sides: [
        glsl('step', 'spunPull', {
          run: `vec3 from = vec3(x, y, z);
          vec3 w = vec3(wx, wy, wz);
          vec3 axis = vec3(ax, ay, az);
          float away = length(from);
          float shadow = SHADOW_RADII * mass;
          vec3 pull;
          if (spin > 0.0) {
            pull = spunPull(from, away, axis, spin, kerrHeld(from / mass, w, axis, spin), mass, dragAt(away, shadow) * (1.0 + dragFalloff / 3.0), pullAt(away, shadow, 1.0) / away);
          } else {
            vec3 turn = cross(from, w);
            pull = -from * pullAt(away, shadow, 1.0) * wellPull(dot(turn, turn), away, 1.0) / away;
          }`,
          gives: ['pull.x', 'pull.y', 'pull.z'],
          uniforms: input => ({ u_step: pullKnobs(m, input) })
        }),
        ts('orbiters.ts', 'bodyPull', ({ x, y, z, wx, wy, wz, mass, spin, ax, ay, az, gravity, falloff, relativity, drag, dragFalloff }) => {
          if (spin > 0) kerr.kerrHeld(x / mass, y / mass, z / mass, wx, wy, wz, ax, ay, az, spin, held)
          const tuning = { ...m.orbiters.createOrbitTuning(m.particle_store.useParticleStore.getState()), gravity, gravityFalloff: falloff, gravityRelativity: relativity, frameDrag: drag, frameDragFalloff: dragFalloff }
          m.orbiters.bodyPull(x, y, z, wx, wy, wz, [mass, mass, spin, ax, ay, az], held, tuning, shares)
          return [...shares]
        })
      ],
      // In the main hole's Schwarzschild radii and light's speed, a pixel and a pixel a frame to the step: bodies
      // 3 to 80 out, at rest beside the body and moving round it, of the main hole's mass and a quarter of it, not
      // spinning, at 0.6 and at 0.998 about the axis and about one leaning from it; at nature's knobs and at two
      // sets away from them, pushing among them
      inputs: each({ x: [3, 12, 80], y: [0, 2], z: [0, 1.5], wx: [0, 0.1], wy: [0.3], wz: [0], mass: [1, 0.25], spin: [0, 0.6, 0.998], ax: [0, 0.6], ay: [0], knob: [0, 1, 2] })
        .map(({ ax, knob, ...rest }) => ({ ...rest, ax, az: ax === 0 ? 1 : 0.8, ...PULL_KNOBS[knob] })),
      // Pulls up to some 0.05 c^2 / r_s: a float's millionths of them, Kerr's shares near the horizon a few more
      tolerance: 0.00002
    },
    {
      name: 'systemPush',
      law: 'the bodies of a star system pull the field\'s matter as they pull the orbiting stars and each other: each by its own law in its own frame, less what it pulls one that goes with the holes with, or the fall of their centre for it',
      sides: [
        glsl('step', 'systemPush', {
          run: `float nearest = 1.0e18, room = 1.0e18, wide = 1.0e18, changes = 0.0;
          vec3 toward = vec3(0.0);
          bool took;
          vec3 push = systemPush(vec3(x, y, z), vec3(x, y, z), vec3(wx, wy, wz), gone, gone, true, 1.0, nearest, room, wide, toward, changes, took) * scale;`,
          gives: ['push.x', 'push.y', 'push.z'],
          uniforms: ({ sky }) => skyOf(sky).sent
        }),
        ts('system_motion.ts', 'drawAt', ({ sky, x, y, z, wx, wy, wz, gone, scale }) => {
          const { flown, tuning, pace } = skyOf(sky)
          m.system_motion.drawAt(flown.pulls, gone, [x, y, z, wx, wy, wz], pace, tuning, shares)
          return [...shares].map(value => value * scale)
        })
      ],
      // In the main hole's Schwarzschild radii and light's speed: near the holes, between them and the bodies, past them all
      // and beside each body; at rest, going round and fast; as the frame begins, within it and as it ends. Each push as a share of
      // the strongest pull there, one body's or what it pulls the centre with
      inputs: later(() => SKIES.flatMap((_, sky) => {
        const { from, move, mass, radius, count } = skyOf(sky).flown.pulls
        const at = (j, gone) => [0, 1, 2].map(c => from[3 * j + c] + move[3 * j + c] * gone)
        const places = [[3, 1, -2], [8, -5, 3], [-20, 12, 6], [70, -30, 50], [400, 200, -100], ...Array.from({ length: count }, (_, j) => at(j, 0).map((value, c) => value + radius[j] * [1.2, -0.8, 0.4][c]))]
        return places.flatMap(([x, y, z]) => [[0, 0, 0], [0.2, -0.1, 0.05], [-0.4, 0.3, 0.2]].flatMap(([wx, wy, wz]) => [0, 0.6, 1].map(gone => {
          const away = Array.from({ length: count }, (_, j) => [Math.hypot(x - at(j, gone)[0], y - at(j, gone)[1], z - at(j, gone)[2]), Math.hypot(...at(j, gone))].filter(value => value > 0))
          const pull = Math.max(...away.flatMap((ways, j) => ways.map(way => 0.5 * mass[j] / (way * way))))
          return { sky, x, y, z, wx, wy, wz, gone, scale: 1 / pull }
        })))
      })),
      // A float's millionths of the pull there, the places' and the frames' a few each; and in doubles the floats the rows are
      // sent as: a body 150 off is placed to 8e-6, which is 4e-6 of its pull 4 from it
      tolerance: 0.00002,
      said: 0.00001
    },
    {
      name: 'systemSeen',
      law: 'what moves beside the holes\' centre as the scene has it, a boost by the velocity the bodies of a star system send that centre at: the field\'s light and the orbiting stars\'',
      sides: [
        glsl('step', 'systemSeen', { run: 'vec3 seen = systemSeen(vec3(x, y, z), vec3(gx, gy, gz));', gives: ['seen.x', 'seen.y', 'seen.z'] }),
        ts('system_motion.ts', 'systemSeen', ({ x, y, z, gx, gy, gz }) => {
          const motion = Float64Array.of(x, y, z)
          m.system_motion.systemSeen(motion, gx, gy, gz)
          return [...motion]
        })
      ],
      // Speeds by their own clocks from rest to twice light's, beside a centre at rest, slow and at half light's
      inputs: each({ x: [0, 0.3, 2], y: [0, -0.4], z: [0, 0.1], gx: [0, 0.01, 0.5], gy: [0, -0.1], gz: [0, 0.05] }),
      // A float's last digits
      tolerance: 0.000002
    },
    {
      name: 'systemBent',
      law: 'where the sky\'s light comes from past the bodies of a star system, each turning the ray as a hole of its mass does: the composite\'s and its twin\'s, which the law holds to the ray followed',
      sides: [
        glsl('composite', 'systemBent', {
          run: 'vec3 seen = systemBent(vec3(x, y, z), vec3(lx, ly, lz));',
          gives: ['seen.x', 'seen.y', 'seen.z'],
          uniforms: ({ hole }) => ({ u_systemLens: lensOf(hole), u_holeAhead: LENS_AHEAD })
        }),
        ts('system_lens.ts', 'systemBent', ({ hole, x, y, z, lx, ly, lz }) => {
          m.system_lens.systemBent(lensOf(hole), LENS_AHEAD, [x, y, z], [lx, ly, lz], shares)
          return [...shares].slice(0, 3)
        })
      ],
      // With no hole and past one 28.9 off, at Lens Formed 1 and 0.4: rays over the frame and aside of it, as the hole leaves
      // them and turned by it, among them one right beside each body and one that falls on it
      inputs: each({ hole: [0, 1, 2], x: [-1.4, -0.3, -0.05, 0, 0.12, 0.7], y: [-0.4, 0, 0.21], bent: [0, 1] })
        .map(({ hole, x, y, bent }) => ({ hole, x, y, z: 1, lx: x - (bent ? 0.2 : 0), ly: y + (bent ? 0.1 : 0), lz: 1 })),
      // A direction's last digits, and the turn's, whose logarithm near a body's photon sphere is steep
      tolerance: 0.000005
    },
    {
      name: 'systemWells',
      law: 'how much of a clock\'s pace, squared, the wells of a star system\'s bodies leave, which light climbs out of: the field\'s and the orbiting stars\'',
      sides: [
        glsl('step', 'systemWells', {
          gives: ['systemWells(vec3(x, y, z))'],
          uniforms: ({ sky }) => ({ u_systemHead: skyOf(sky).sent.u_systemHead, u_systemBodies: skyOf(sky).sent.u_systemBodies })
        }),
        ts('system_motion.ts', 'systemWells', ({ sky, x, y, z }) => [m.system_motion.systemWells(skyOf(sky).flown.pulls, [x, y, z])])
      ],
      // Near the holes, between the bodies, past them, and on the way in to each body, inside its surface too
      inputs: later(() => SKIES.flatMap((_, sky) => {
        const { from, move, radius, count } = skyOf(sky).flown.pulls
        const beside = Array.from({ length: count }, (_, j) => [0, 0.7, 1.1, 3].map(out => [0, 1, 2].map(c => from[3 * j + c] + move[3 * j + c] + radius[j] * out * [0.6, -0.64, 0.48][c]))).flat()
        return [[3, 1, -2], [8, -5, 3], [70, -30, 50], [400, 200, -100], ...beside].map(([x, y, z]) => ({ sky, x, y, z }))
      })),
      // A place some 150 off is a float's 8e-6 and the least body's radius 0.26: a well of a fifth moves by 6e-6 of itself
      tolerance: 0.00002,
      said: 0.00001
    },
    {
      name: 'horizonMet',
      law: 'where a straight move first comes within a sphere, as a share of the move (-1 never): the field\'s horizons on the card and the orbiting stars\' surfaces and tides on the main thread',
      sides: [
        glsl('step', 'horizonMet', { gives: ['horizonMet(vec3(fx, fy, fz), vec3(tx, ty, tz), vec3(0.0), reach)'] }),
        ts('orbiters.ts', 'sphereMet', ({ fx, fy, fz, tx, ty, tz, reach }) => {
          const move = [fx, fy, fz, tx, ty, tz, reach, 0]
          m.orbiters.sphereMet(move)
          return [move[7]]
        })
      ],
      // A sphere of 5: moves straight in that end inside it, short and long, past its centre and through it
      // aslant, that graze it, miss it, start inside it and leave it
      inputs: [
        [60, 0, 0, 4, 0, 0], [5.2, 0, 0, 4.9, 0, 0], [30, 0, 0, -30, 0, 0], [40, 3, 1, -10, 2, -1], [8, 4.99, 0, -8, 4.99, 0], [8, 5.01, 0, -8, 5.01, 0],
        [3, 1, 0, 9, 2, 0], [4, 0, 0, 4, 0, 0], [7, 0, 0, 7.1, 0, 0], [5.01, 0, 0, 4.99, 0.02, 0]
      ].map(([fx, fy, fz, tx, ty, tz]) => ({ fx, fy, fz, tx, ty, tz, reach: 5 })),
      // Shares of moves of up to 60: a float's millionths of the move, its root at a graze a few more
      tolerance: 0.0001
    },
    // A moving hole's own frame inside its floor (E67, step_space_pair.ts): its boost, a place and a 4-velocity into
    // it and back, and the far camera's pace of a clock in it. Boosts of 0 to 0.6 c along three ways, places a few
    // r_s out, speeds by the body's own clock up to light's in it and its coordinates' clock to 400 times the far
    // camera's, as near the horizon where a hole takes a body
    ...(() => {
      const { pairBoostBy, ownPlace, labPlace, ownSpeedOf, ownTimeOf, labSpeedOf, ownPace } = m.pair_metric
      const boosts = [[0, 0, 0], [0.11, 0, 0], [0.05, -0.12, 0.03], [0.3, 0.4, -0.2]]
      const boostOf = ([x, y, z]) => ({ bx: x, by: y, bz: z, gamma: 1 / Math.sqrt(1 - (x * x + y * y + z * z)) })
      const places = [[3, 0, 0], [-1.2, 0.4, 0.9], [0.1, -2.5, 1]]
      const speeds = [[0, 0, 0], [-0.8, 0.1, 0.2], [0.3, -0.5, -0.4]]
      const light = 0.65
      const work = [0, 0, 0, 0]
      const one = (name, args, run, gives, inputs, side) => ({
        name,
        law: 'a moving hole\'s own frame, in which a body inside its floor moves by the hole\'s own law: ' + args,
        sides: [glsl('step', name, { run, gives }), ts('pair_metric.ts', name, side)],
        inputs,
        // Lengths of a few and times to 400: a float's millionths of them
        tolerance: 0.00002
      })
      return [
        one('pairBoostBy', 'its boost at the hole\'s velocity, beta and gamma', 'vec4 b = pairBoostBy(vec3(vx, vy, vz), light);', ['b.x', 'b.y', 'b.z', 'b.w'],
          boosts.map(([x, y, z]) => ({ vx: x * light, vy: y * light, vz: z * light, light })), ({ vx, vy, vz, light }) => [...pairBoostBy([vx, vy, vz], light, work)]),
        one('ownPlace', 'a place from the hole in its frame', 'vec3 o = ownPlace(vec3(x, y, z), vec4(bx, by, bz, gamma));', ['o.x', 'o.y', 'o.z'],
          boosts.flatMap(b => places.map(([x, y, z]) => ({ x, y, z, ...boostOf(b) }))), ({ x, y, z, bx, by, bz, gamma }) => ownPlace([x, y, z], [bx, by, bz, gamma], [0, 0, 0])),
        one('labPlace', 'a place in its frame back in the coordinates', 'vec3 o = labPlace(vec3(x, y, z), vec4(bx, by, bz, gamma));', ['o.x', 'o.y', 'o.z'],
          boosts.flatMap(b => places.map(([x, y, z]) => ({ x, y, z, ...boostOf(b) }))), ({ x, y, z, bx, by, bz, gamma }) => labPlace([x, y, z], [bx, by, bz, gamma], [0, 0, 0])),
        one('ownSpeedOf', 'a 4-velocity (c T, u) in its frame', 'vec3 o = ownSpeedOf(vec3(ux, uy, uz), time, vec4(bx, by, bz, gamma), light);', ['o.x', 'o.y', 'o.z'],
          boosts.flatMap(b => speeds.flatMap(([x, y, z]) => [1.1, 20, 400].map(time => ({ ux: x * light, uy: y * light, uz: z * light, time, ...boostOf(b), light })))),
          ({ ux, uy, uz, time, bx, by, bz, gamma, light }) => ownSpeedOf([ux, uy, uz], time, [bx, by, bz, gamma], light, [0, 0, 0])),
        one('ownTimeOf', 'the dt\' / dtau of a 4-velocity (c T, u) in its frame (F47)', 'float o = ownTimeOf(vec3(ux, uy, uz), time, vec4(bx, by, bz, gamma), light);', ['o'],
          boosts.flatMap(b => speeds.flatMap(([x, y, z]) => [1.1, 20, 400].map(time => ({ ux: x * light, uy: y * light, uz: z * light, time, ...boostOf(b), light })))),
          ({ ux, uy, uz, time, bx, by, bz, gamma, light }) => [ownTimeOf([ux, uy, uz], time, [bx, by, bz, gamma], light)]),
        one('labSpeedOf', 'a speed in its frame, with its own clock, back in the coordinates', 'vec3 o = labSpeedOf(vec3(ux, uy, uz), own, vec4(bx, by, bz, gamma), light);', ['o.x', 'o.y', 'o.z'],
          boosts.flatMap(b => speeds.flatMap(([x, y, z]) => [1.1, 20, 400].map(own => ({ ux: x * light, uy: y * light, uz: z * light, own, ...boostOf(b), light })))),
          ({ ux, uy, uz, own, bx, by, bz, gamma, light }) => labSpeedOf([ux, uy, uz], own, [bx, by, bz, gamma], light, [0, 0, 0])),
        one('ownPace', 'the far camera\'s pace of a clock in its frame', 'float p = ownPace(clock, vec3(ux, uy, uz), vec4(bx, by, bz, gamma), light);', ['p'],
          boosts.flatMap(b => speeds.flatMap(([x, y, z]) => [1, 0.05, 0.0025].map(clock => ({ clock, ux: x * light, uy: y * light, uz: z * light, ...boostOf(b), light })))),
          ({ clock, ux, uy, uz, bx, by, bz, gamma, light }) => [ownPace(clock, [ux, uy, uz], [bx, by, bz, gamma], light)])
      ]
    })(),
    // Kerr's w inside a spinning hole's floor (E66, step_space_pair.ts): a body's w from its u and dt / dtau, and its
    // u from its w and energy. Spins of 0.3 and 0.998 about two axes, places from 1.05 of the horizon to a few r_s,
    // on the axis's way and off it, speeds up to light's and clocks to 400 times the far camera's
    ...(() => {
      const { kerrBeside, kerrMotion } = m.pair_metric
      const rs = 2
      const light = 0.65
      const holes = [[0.3, [0, 0, 1]], [0.998, [0.6, 0, 0.8]]]
      const ways = [[1, 0, 0.05], [0.3, -0.7, 0.9], [0, 0.02, 1]].map(way => way.map(c => c / Math.hypot(...way)))
      const speeds = [[0, 0, 0], [-0.8, 0.1, 0.2], [0.3, -0.5, -0.4]]
      const cases = holes.flatMap(([spin, [ax, ay, az]]) => ways.flatMap(way => [1.05, 1.5, 4].flatMap(share => speeds.map(([vx, vy, vz]) => {
        const [x, y, z] = way.map(c => c * share * rs * m.units.horizonRadius(spin))
        return { spin, ax, ay, az, x, y, z, ux: vx * light, uy: vy * light, uz: vz * light, rs, light }
      }))))
      const one = (name, args, run, gives, inputs, side) => ({
        name,
        law: 'Kerr\'s w inside a spinning hole\'s floor, which the step\'s Kerr law keeps: ' + args,
        sides: [glsl('step', name, { run, gives }), ts('pair_metric.ts', name, side)],
        inputs,
        // Speeds to light's and times to 400, divided by Delta near the horizon: a float's ten-thousandths of them
        tolerance: 0.0002
      })
      return [
        one('kerrBeside', 'its w from its u and dt / dtau', 'vec3 o = kerrBeside(vec3(x, y, z), vec3(ux, uy, uz), time, vec3(ax, ay, az), spin, rs, light);',
          ['o.x', 'o.y', 'o.z'], cases.flatMap(c => [1.1, 20, 400].map(time => ({ ...c, time }))),
          ({ x, y, z, ux, uy, uz, time, ax, ay, az, spin, rs, light }) => kerrBeside([x, y, z], [ux, uy, uz], time, [ax, ay, az], spin, rs, light, [0, 0, 0])),
        one('kerrMotion', 'its u from its w and energy', 'vec3 o = kerrMotion(vec3(x, y, z), vec3(ux, uy, uz), energy, vec3(ax, ay, az), spin, rs, light);',
          ['o.x', 'o.y', 'o.z'], cases.flatMap(c => [0.6, 1, 3].map(energy => ({ ...c, energy }))),
          ({ x, y, z, ux, uy, uz, energy, ax, ay, az, spin, rs, light }) => kerrMotion([x, y, z], [ux, uy, uz], energy, [ax, ay, az], spin, rs, light, [0, 0, 0]))
      ]
    })(),
    // The motion a body of a pair that moves or spins is seen at, in the holes' own frames (F47, pairSeen of
    // step_light.ts), and the turn of the observers beside a spinning hole: a pair whose holes move at 0.11 c each
    // way and one at 0.05 and 0.3 c, neither spinning, the second at 0.9 and both (0.6 and 0.998) about two axes; a
    // body near the first hole, at its floor, near the second, between the two and far from both, at rest in the
    // coordinates, falling and going round, its T from the climb of a body at rest to 400 times the far camera's, as
    // near a horizon
    (() => {
      const { pairSeen } = m.pair_metric
      const light = 0.65
      const shadow = m.units.SHADOW_RADII
      const boostOf = ([x, y, z]) => [x, y, z, 1 / Math.sqrt(1 - (x * x + y * y + z * z))]
      const pairs = [[[0.11, 0, 0], [-0.11, 0, 0]], [[0, 0.05, 0.01], [0.3, -0.1, 0]]]
      const places = [[[1.1, 0.2, 0], [11, 0.2, 0]], [[1.05, 0, 0], [-8.95, 0, 0.1]], [[9.2, 0.3, 0.2], [-0.8, 0.3, 0.2]], [[5, 1, 0], [-5, 1, 0]],
        [[40, -30, 20], [30, -30, 20]]]
      const speeds = [[0, 0, 0], [-0.9, 0.1, 0], [0.2, 0.7, -0.3]]
      const spun = [[0, 0], [0, 0.9], [0.6, 0.998]]
      const axisFirst = [0, 1, 0.2].map(c => +(c / Math.hypot(0, 1, 0.2)).toFixed(9))
      const axisSecond = [0.3, -0.2, 1].map(c => +(c / Math.hypot(0.3, -0.2, 1)).toFixed(9))
      return {
        name: 'pairSeen',
        law: 'the motion a body of a pair that moves or spins is seen at, as the observers beside the holes count it (at rest beside a hole that does not spin, turning with space beside one that does), each in its hole\'s own frame, by the fourth power of its well\'s depth, and those observers\' turn (the step\'s, and the step\'s model\'s)',
        sides: [
          glsl('step', 'pairSeen', {
            run: `vec3 f = vec3(0.25); vec3 s = pairSeen(vec3(ux, uy, uz), time, vec3(ax, ay, az), vec3(bx, by, bz), vec4(fx, fy, fz, fw), vec4(gx, gy, gz, gw), vec2(shadow, shadow * 0.8), vec2(0.0), vec2(sa, sb), vec3(${axisFirst.map(c => c.toFixed(9)).join(', ')}), vec3(${axisSecond.map(c => c.toFixed(9)).join(', ')}), light, vec3(0.5), f);`,
            gives: ['s.x', 's.y', 's.z', 'f.x', 'f.y', 'f.z']
          }),
          ts('pair_metric.ts', 'pairSeen', ({ ux, uy, uz, time, ax, ay, az, bx, by, bz, fx, fy, fz, fw, gx, gy, gz, gw, sa, sb, shadow, light }) => {
            const frame = [0.25, 0.25, 0.25]
            const seen = pairSeen([ux, uy, uz], time, [[ax, ay, az], [bx, by, bz]], [[fx, fy, fz, fw], [gx, gy, gz, gw]], [shadow, shadow * 0.8], [0, 0], [sa, sb],
              [axisFirst, axisSecond], light, [0.5, 0.5, 0.5], [0, 0, 0], frame)
            return [...seen, ...frame]
          })
        ],
        inputs: pairs.flatMap(([first, second]) => {
          const [fx, fy, fz, fw] = boostOf(first)
          const [gx, gy, gz, gw] = boostOf(second)
          return spun.flatMap(([sa, sb]) => places.flatMap(([[ax, ay, az], [bx, by, bz]]) => speeds.flatMap(([x, y, z]) => [1.2, 20, 400].map(time =>
            ({ ux: x * light, uy: y * light, uz: z * light, time, ax, ay, az, bx, by, bz, fx, fy, fz, fw, gx, gy, gz, gw, sa, sb, shadow, light })))))
        }),
        // Motions of up to some 400 times light's speed, near a horizon: a float's millionths of them
        tolerance: 0.0001
      }
    })(),
    {
      name: 'debrisOffset',
      law: 'where a piece of a torn star stands in it, drawn by its mass from the star\'s table of mass (Lane and Emden\'s polytrope) and evenly over the sphere',
      sides: [
        glsl('step', 'debrisOffset', {
          run: 'vec3 o = debrisOffset(radius, index, vec3(mass, up, turn));',
          gives: ['o.x', 'o.y', 'o.z'],
          uniforms: ({ index }) => ({ u_starTable: starTableOf(m, index) })
        }),
        ts('tidal_debris.ts', 'debrisOffset', ({ radius, index, mass, up, turn }) => {
          m.tidal_debris.debrisOffset(radius, index, mass, up, turn, starTableOf(m, index), offset)
          return [...offset]
        })
      ],
      // A star of 1 r_s and one of 0.05, of even density, a convective one, the Sun's and the most gathered: pieces
      // at its centre, through its mass and at its surface, in three directions
      inputs: each({ radius: [1, 0.05], index: [0, 1.5, 3, 4.9], mass: [0, 0.003, 0.3, 0.77, 0.9999], up: [0.1, 0.5, 0.93], turn: [0.2, 0.6] }),
      // Places within the star's radius: a float's millionths of it, a power and a cosine's on a card a few more
      tolerance: 0.00002
    },
    {
      name: 'debrisSpeed',
      law: 'the velocity of a piece of a torn star: the star\'s, sped or slowed beside the hole that tore it by Debris Spread less 1 of the tide across its place',
      sides: [
        glsl('step', 'debrisSpeed', {
          run: 'vec3 v = debrisSpeed(vec3(vx, vy, vz), vec3(bx, by, bz), vec3(kx, ky, kz), vec3(ox, oy, oz));',
          gives: ['v.x', 'v.y', 'v.z']
        }),
        ts('tidal_debris.ts', 'debrisSpeed', ({ vx, vy, vz, bx, by, bz, kx, ky, kz, ox, oy, oz }) => {
          m.tidal_debris.debrisSpeed(vx, vy, vz, bx, by, bz, kx, ky, kz, ox, oy, oz, offset)
          return [...offset]
        })
      ],
      // A star at a parabola's speed 10 to 100 r_s out round a hole at rest and a moving one, its pieces' kicks
      // none, nature's half again, and one that stops the piece
      inputs: each({ vx: [-0.1, 0.02], vy: [0.3], vz: [0], bx: [0, 0.05], by: [0], bz: [0.02], kx: [0, 0.4, -30], ky: [0.1], kz: [0], ox: [0.5, -0.5], oy: [0.2], oz: [0] }),
      // Speeds up to 0.4 c: a float's millionths of them
      tolerance: 0.00001
    },
    {
      name: 'circularSpeed',
      law: 'the speed of a circular orbit by the step\'s own pull and relativity\'s term, v^2 = r g / (1 - 3 r g / c^2) held near the photon sphere, which matter born in orbit is given on the card and placed at its age by on the main thread',
      sides: [
        glsl('step', 'circularSpeed', { gives: ['circularSpeed(dist, pull, light, relativity)'] }),
        ts('orbit_age.ts', 'circularSpeed', ({ dist, pull, light, relativity }) => [m.orbit_age.circularSpeed(dist, pull, light, relativity)])
      ],
      // Scene units: a body 2 to 5 000 units out where the pull is a millionth to ten units a frame squared, with
      // the speed of light of a 1080p screen and none; Relativity 0, a half and 1, past the photon sphere too
      inputs: each({ dist: [2, 40, 600, 5000], pull: [0.000001, 0.01, 0.5, 10], light: [33.75, 0], relativity: [0, 0.5, 1] }),
      // Speeds up to some 220 units a frame: a float's last digits of a square root
      tolerance: 0.00001
    },
    {
      name: 'orbitSpeed',
      law: 'the speed matter born in orbit round a spin starts at, which holds Carter\'s R still at its birth (R\' = 0: Kerr\'s circle in the equator, off it the spherical orbit), at nature\'s knobs (Relativity 1, Frame Drag\'s push 1): the step\'s secant on its pull\'s miss and the main thread\'s on R\', which places it at its age',
      sides: [
        glsl('step', 'orbitSpeed', {
          gives: ['orbitSpeed(vec3(x, y, z), length(vec3(x, y, z)), normalize(vec3(rx, ry, rz)), 0.5 / dot(vec3(x, y, z), vec3(x, y, z)), 1.0, normalize(vec3(ax, ay, az)), spin, 1.0, 1.0)'],
          uniforms: () => ({ u_step: relativityOne(m) })
        }),
        ts('orbit_age.ts', 'kerrOrbitSpeed', ({ x, y, z, rx, ry, rz, ax, ay, az, spin }) => {
          const round = Math.hypot(rx, ry, rz)
          const axis = Math.hypot(ax, ay, az)
          return [m.orbit_age.kerrOrbitSpeed(x, y, z, rx / round, ry / round, rz / round, ax / axis, ay / axis, az / axis, spin, 1, 1)]
        })
      ],
      // In Schwarzschild radii and light's speed (G M = 1/2): births 3 to 40 out in the equator and lifted off
      // it, going round along it, against it and across it, round spins of 0.3, 0.9 and 0.998, the way round
      // across the radius
      inputs: each({ x: [3, 8, 40], y: [0], z: [0, 2], rx: [0], ry: [1, -1], rz: [0, 0.5], ax: [0, 0.5], ay: [0], az: [1], spin: [0.3, 0.9, 0.998] }).filter(({ z, rz }) => z === 0 || rz === 0),
      // Speeds up to some 0.5 c, a float's four secant rounds from a guess within a few percent
      tolerance: 0.0001
    },
    {
      name: 'ownClock',
      law: 'the pace of a body\'s own clock against a far camera\'s round a hole that does not spin, d tau / dt = (1 - r_s / r) / E, E from its speed along the radius and across it: the field\'s on the card, the stars\' and a flow\'s Gravity Pace on the main thread (ownPace)',
      sides: [
        glsl('step', 'ownClock', {
          gives: ['ownClock(vec3(r, 0.0, 0.0), r, SHADOW_RADII, vec3(along, across, 0.0), 1.0, 0.0)'],
          uniforms: () => ({ u_step: stepWith(m, {}) })
        }),
        ts('orbiters.ts', 'ownPace', ({ r, along, across }) => [m.orbiters.ownPace(1 - 1 / r, along * along, across * across)])
      ],
      // In Schwarzschild radii and light's speed, no growth: just outside the horizon, near it and far out, at
      // rest, falling and climbing along the radius, going round across it
      inputs: each({ r: [1.01, 1.1, 1.5, 3, 10, 1000], along: [0, 0.3, -0.6, 0.95], across: [0, 0.5] }),
      // A pace between 0 and 1: a float's last digits of the lapse and the root
      tolerance: 0.000002
    },
    {
      name: 'weakAdds',
      law: 'what the weak field adds to the straight projection of a point far from the hole, the thin lens\'s K / (2 (b0 + sqrt(b0^2 + K))), which Ray Image\'s table holds the primary image a multiple of, and the second image from it: the card\'s sweptImpact and the table\'s weakDelta',
      sides: [
        glsl('step', 'weakAdds', { gives: ['weakAdds(far, sin(psi), cos(psi))'] }),
        ts('ray_image.ts', 'weakDelta', ({ far, psi }) => [m.ray_image.weakDelta(1 / far, psi)])
      ],
      // In Schwarzschild radii: points 3 to a thousand out, nearly in front of the hole, beside it and nearly
      // straight behind it
      inputs: each({ far: [3, 10, 100, 1000], psi: [0.05, 0.3, 1, 1.5707963, 2.5, 3.1] }),
      // Up to some 30 r_s straight behind a far point: a float's last digits, and the card's sine and cosine
      tolerance: 0.00002
    },
    {
      name: 'lightIn',
      law: 'the field\'s speed of light in a unit, the world\'s light times the unit\'s scale: the step\'s clocks and Doppler shift, the newborn\'s birth speeds (fieldLight) and the drag rings\' pace (the marks\' view, handed the world\'s light) read the one number',
      sides: [
        glsl('step', 'lightIn', {
          gives: ['lightIn(scale)'],
          uniforms: ({ light }) => ({ u_step: stepWith(m, { light }) })
        }),
        ts('particle_simulation.ts', 'fieldLight', ({ light, scale }) => [m.particle_simulation.fieldLight({ light }) * scale])
      ],
      // CSS pixels per 60 Hz frame for a 720p, 1080p and 4K screen and a slowed light, in pixels, a hole's radii and a
      // world's unit
      inputs: each({ light: [22.5, 33.75, 67.5, 2], scale: [1, 0.004, 30] }),
      // A product: a float's last digit
      tolerance: 0.000001
    },
    {
      name: 'sheetDistance',
      law: 'where in the equator a body stands that the sheet draws at a place: sheetSpot turned round, the light whose nearest approach is that distance seen there, round a spin the light going round with it (sheetDistance, which the marks lay their rings and the step\'s sheet its matter by)',
      sides: [
        glsl('step', 'sheetSpot', {
          run: 'vec2 spot = sheetSpot(vec2(0.6, 0.8) * r, width);',
          gives: ['length(spot)'],
          uniforms: ({ spin }) => ({ u_step: holeOne(m), u_sheetShape: [0, 0, 0, spin] })
        }),
        ts('sheet_marks.ts', 'sheetDistance', ({ seen, width }) => [seen * width])
      ],
      // Throat radii from just outside the throat's rim to a thousand, at Well Width 1 and 2.5, round no spin and
      // spins of 0.5, 0.9 and 0.998 along the normal; the distance r each is drawn at, the main thread's (laid once)
      inputs: later(() => each({ seen: [1.1, 1.5, 3, 10, 100, 1000], width: [1, 2.5], spin: [0, 0.5, 0.9, 0.998] })
        .map(one => ({ ...one, r: m.sheet_marks.sheetDistance(one.seen, one.width, one.spin) }))),
      // As sheetSpot's: a share of the place, the halving's and the cubic's root the main thread's in doubles
      tolerance: 0.00002
    },
    {
      name: 'dragRate',
      law: 'how fast Frame Drag carries matter round a spinning hole in its equator: Kerr\'s turn of space times Frame Drag, steepened by Drag Falloff powers of the distance held at the Schwarzschild radius, the step\'s (spaceTurn, dragAt) and the drag rings\' (dragRate)',
      sides: [
        glsl('step', 'dragAt', {
          run: 'float rate = spaceTurn(away, 0.0, spin) * dragAt(away, SHADOW_RADII);',
          gives: ['rate'],
          uniforms: ({ falloff }) => ({ u_step: stepWith(m, { frameDrag: 1, frameDragFalloff: falloff }) })
        }),
        ts('sheet_marks.ts', 'dragRate', ({ away, spin, falloff }) => [m.sheet_marks.dragRate(away, SHADOW_RADII, 1, falloff, spin)])
      ],
      // In Schwarzschild radii and light's speed, the shadow SHADOW_RADII across: inside the radius the falloff is
      // held at, at it and out to a hundred, round slow and fast spins, at nature's falloff and two steeper
      inputs: each({ away: [0.6, 1, 1.5, 3, 10, 100], spin: [0.1, 0.9, 0.998], falloff: [0, 0.5, 1.2] }),
      // Up to 0.5 rad / (r_s / c) at the horizon: as spaceTurn's, and a float's pow
      tolerance: 0.000005
    },
    {
      name: 'sheetPose',
      law: 'where the sheet\'s camera draws a place of the sheet\'s space: its pose\'s three directions and origin, its focal length and the frame\'s centre, the card\'s sheetSeen and sheetScreen and the main thread\'s sheetSpacePoint (what the marks, the bodies and the solids round the hole are drawn by)',
      sides: [
        glsl('sheet', 'sheetScreen', {
          run: 'vec2 screen = sheetScreen(sheetSeen(vec2(x, y), depth));',
          gives: ['screen.x', 'screen.y'],
          uniforms: () => {
            const uniforms = {}
            sendSheet((name, a, b, c, d) => { if (/^sheet[UVNO]$/.test(name)) uniforms[`u_${name}`] = [a, b, c, d] }, Object.fromEntries(SHEET_UNIFORMS.map(name => [name, name])), poseGrid())
            return uniforms
          }
        }),
        ts('space_grid.ts', 'sheetSpacePoint', ({ x, y, depth }) => {
          const seen = m.space_grid.sheetSpacePoint(poseGrid(), x, y, depth)
          return [seen.x, seen.y]
        })
      ],
      // A pose leaning on all three axes, 900 pixels off, of a 1280 by 720 frame: places of the plane in front of
      // the hole, behind it and beside it, on the plane, down a well and above it, all beyond the near plane
      inputs: each({ x: [-300, 0, 250], y: [-300, 0, 250], depth: [0, 40, -120] }),
      // Pixels up to some 1 500: a float's last digits of the division by the distance
      tolerance: 0.000005
    },
    {
      name: 'holeKerr',
      law: 'a hole\'s spin as Kerr\'s rays of its images take it (F40, F45), the main hole\'s or the second\'s: its vector as the settings hold it turned by the camera\'s pose into the camera\'s frame as a unit axis, and its chi, none at Gravity 0 or with no spin: the field\'s step on the card (holeKerr) and the line programs\' rows on the main thread (seenSpin, which sendSides puts)',
      sides: [
        glsl('step', 'holeKerr', {
          run: 'vec4 k = holeKerr(second > 0.5);',
          gives: ['k.x', 'k.y', 'k.z', 'k.w'],
          uniforms: ({ yaw, pitch, roll, right, up, toward, second, gravity }) => {
            // The hole's spin in its own keys, and another in the other hole's, which holeKerr must not read
            const [own, other] = second > 0.5 ? ['companionSpin', 'spin'] : ['spin', 'companionSpin']
            const u_step = stepWith(m, {
              gravityStrength: gravity,
              [`${own}Right`]: right, [`${own}Up`]: up, [`${own}Toward`]: toward,
              [`${other}Right`]: 0.2, [`${other}Up`]: -0.7, [`${other}Toward`]: 0.4
            })
            const pose = poseOf(m, yaw, pitch, roll)
            return { u_step, u_pose: [0, 1, 2].flatMap(row => [pose[3 * row], pose[3 * row + 1], pose[3 * row + 2], pose[9 + row]]) }
          }
        }),
        ts('camera_pose.ts', 'seenSpin', ({ yaw, pitch, roll, right, up, toward, gravity }) => {
          const out = new Float64Array(4)
          m.camera_pose.seenSpin(right, up, toward, gravity, poseOf(m, yaw, pitch, roll), out, 0)
          return [...out]
        })
      ],
      // Either hole, the camera straight on and turned, raised and rolled, its look and place off its circle; a spin
      // along each of the scene's axes, one off them all at 0.998, a slow one and none; Gravity on and off
      inputs: each({
        second: [0, 1],
        camera: [[0, 0, 0], [0.61, 0.35, -0.4], [-2.4, -1.1, 0.9]],
        spin: [[0, 0, 0], [0.9, 0, 0], [0, 0.5, 0], [0, 0, -0.998], [0.3, -0.6, 0.7].map(v => v * 0.998 / Math.hypot(0.3, 0.6, 0.7)), [0.01, 0.002, 0]],
        gravity: [0, 1]
      }).map(({ second, camera: [yaw, pitch, roll], spin: [right, up, toward], gravity }) => ({ second, yaw, pitch, roll, right, up, toward, gravity })),
      // A unit axis and a chi under 1: a float's last digits of three products and a root
      tolerance: 0.000005
    },
    {
      name: 'metAt',
      law: 'when a supernova\'s reverse shock meets the gas that left at a share of the ejecta\'s edge\'s speed, in the shocks\' own time',
      // The shader turns the shock's place round: in closed form while the ejecta lead, by Newton's steps after. Its twin is the shock's own place (reverseShock), searched for where the gas stands
      sides: [
        glsl('supernova knots', 'metAt', { run: 'float t = metAt(x);', gives: ['t'] }),
        ts('supernova.ts', 'reverseShock', ({ x }) => {
          const { reverseShock, EDGE_SPEED } = m.supernova
          let [early, late] = [1e-6, 3]
          for (let i = 0; i < 60; i++) {
            const t = (early + late) / 2
            if (reverseShock(t) > x * EDGE_SPEED * t) early = t
            else late = t
          }
          return [(early + late) / 2]
        })
      ],
      // From the gas at the edge to a twentieth of its speed, met 1.8 characteristic times on
      inputs: each({ x: [0.99, 0.95, 0.9, 0.8, 0.7, 0.62, 0.6, 0.59, 0.5, 0.4, 0.3, 0.2, 0.15, 0.1, 0.07] }),
      // Its power and its logarithm in a card's floats
      tolerance: 0.00002
    },
    {
      name: 'well',
      law: 'Roche\'s potential of a close pair, whose surface through the first point a neighbour that spills over fills',
      sides: [
        glsl('neighbour star', 'well', { run: 'float w = well(vec3(x, y, z));', gives: ['w'], uniforms: ({ share }) => ({ u_dnPair: [share, 0, 0, 0] }) }),
        ts('donor.ts', 'rocheWell', ({ x, y, z, share }) => [m.donor.rocheWell(x, y, z, share)])
      ],
      // Round the neighbour, over the saddle and beside the body fed, for a light neighbour and a heavy one
      inputs: each({ x: [0.1, 0.537, 0.7, 1.35], y: [0.01, -0.3], z: [0.02, 0.25], share: [0.05, 0.41, 0.8] }),
      // Two roots and a square in a card's floats
      tolerance: 0.000002
    },
    {
      name: 'sunField',
      law: 'the magnetic field of a star seen near, gauss: its regions\' charges with their images in the source surface, over the dipole, and past that surface straight out',
      sides: [
        glsl('sun lines', 'sunField', {
          run: 'vec3 b = sunField(vec3(x, y, z));', gives: ['b.x', 'b.y', 'b.z'],
          uniforms: ({ seed, activity, source }) => {
            const field = starField(seed, activity, source)
            return { u_sunCharges: field.charges, u_sunMore: [0, seed, field.dipole, field.source] }
          }
        }),
        ts('sun.ts', 'sunField', ({ x, y, z, seed, activity, source }) => [...m.sun.sunField(starField(seed, activity, source), x, y, z, new Float64Array(3))])
      ],
      // On the face, over a spot's middle, in the loops, by the source surface on both its sides and far past it; a
      // busy star, a quiet one and one whose surface lies far out
      inputs: later(() => [[34, 0.6, 2.5], [5, 0, 2.5], [12, 1, 4]].flatMap(([seed, activity, source]) => {
        const [x, y, z] = starField(seed, activity, source).charges
        const spot = Math.hypot(x, y, z)
        return [[x / spot, y / spot, z / spot], [0.6, 0, 0.8], [0, 1.002, 0], [-0.7, 0.75, 0.3], [0.4, -1.1, 1.3], [1.9, 0.2, -1.4], [2.4, 1.6, 0.9], [-3, 4, 1]]
          .map(([px, py, pz]) => ({ x: px, y: py, z: pz, seed, activity, source }))
      })),
      // A hundred and four charges summed in a card's floats, the nearest a hundredth of a radius under the surface
      tolerance: 0.0005
    },
    {
      name: 'heldField',
      law: 'the upright field of a star seen near at the height its prominences are held at, gauss, and how it climbs along the surface: the lines where it is nought are where they and the dark channels lie',
      sides: [
        glsl('sun skin', 'heldField', {
          run: 'vec4 h = heldField(normalize(vec3(x, y, z)));', gives: ['h.x', 'h.y', 'h.z', 'h.w'],
          uniforms: ({ seed, activity }) => {
            const field = starField(seed, activity, 2.5)
            return { u_sunCharges: field.charges, u_sunMore: [0, seed, field.dipole, field.source] }
          }
        }),
        ts('sun.ts', 'heldField', ({ x, y, z, seed, activity }) => {
          const long = Math.hypot(x, y, z)
          return [...m.sun.heldField(starField(seed, activity, 2.5), x / long, y / long, z / long, new Float64Array(4))]
        })
      ],
      // Over a spot, beside it, over the quiet star and a pole; a busy star and a quiet one
      inputs: later(() => [[34, 0.6], [5, 0]].flatMap(([seed, activity]) => {
        const [x, y, z] = starField(seed, activity, 2.5).charges
        return [[x, y, z], [x + 0.03, y, z], [0.6, 0.1, 0.8], [0, 1, 0.001], [-0.7, 0.75, 0.3]].map(([px, py, pz]) => ({ x: px, y: py, z: pz, seed, activity }))
      })),
      // The same charges summed in a card's floats, four hundredths of a radius over the surface
      tolerance: 0.0005
    },
    {
      name: 'discsOver',
      law: 'the share of a star\'s disc another body\'s covers: of the light a world is given in the first\'s shadow, and of a near star\'s face, whose corona shows once none is left',
      sides: [
        glsl('system body', 'discsOver', { gives: ['discsOver(star, other, apart)'] }),
        ts('sun.ts', 'discsOver', ({ star, other, apart }) => [m.sun.discsOver(star, other, apart)])
      ],
      // Apart, touching, a third covered, a small one within, a large one over all, and the last hairs of a crescent
      inputs: [[0.02, 0.01, 0.05], [0.02, 0.01, 0.03], [0.02, 0.02, 0.02], [0.02, 0.005, 0.01], [0.02, 0.03, 0.005], [0.3, 0.31, 0.05], [0.3, 0.31, 0.012], [0.02, 0.0204, 0.0006]]
        .map(([star, other, apart]) => ({ star, other, apart })),
      // An arc cosine near 1 in a card's floats
      tolerance: 0.002
    }
  ])
}

// The camera's pose (cameraPose of camera_pose.ts) at a turn, an elevation and a roll, its look 0.2 right and 0.1 up,
// moved off its circle, about a pivot 30 away
function poseOf (m, yaw, pitch, roll) {
  const pose = new Float64Array(m.camera_pose.POSE_SLOTS)
  m.camera_pose.cameraPose(yaw, pitch, roll, 0.2, 0.1, 3, -2, 5, 30, pose)
  return pose
}

// The step's numbers with those named set and the rest 0, as u_step holds them
function stepWith (m, values) {
  const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
  for (const [name, value] of Object.entries(values)) numbers[m.field_step.STEP_SLOTS[name]] = value
  return numbers
}

// The field's knobs of gravity the bodyPull row runs at: nature's, and two sets away from it, one pushing
const PULL_KNOBS = [
  { gravity: 1, falloff: 2, relativity: 1, drag: 1, dragFalloff: 0 },
  { gravity: 2.5, falloff: 3.5, relativity: 0.4, drag: 3, dragFalloff: 0.5 },
  { gravity: -1, falloff: 1, relativity: 0, drag: 0.3, dragFalloff: 1.2 }
]

// The step's numbers as u_step holds them for a row of the field's pull in the stars' unit: a Schwarzschild
// radius of the main hole is a pixel and light a pixel a frame, the main hole's shadow SHADOW_RADII of them, and
// the knobs of `input`
// A star's table of mass for a polytropic index, as the step is sent it (starTable in tidal_debris.ts), made
// once for each index; and the three numbers the debris's rows land in
const starTables = new Map()
function starTableOf (m, index) {
  if (!starTables.has(index)) {
    const table = new Float32Array(m.tidal_debris.STAR_TABLE)
    m.tidal_debris.starTable(index, table)
    starTables.set(index, table)
  }
  return starTables.get(index)
}
const offset = new Float64Array(3)

function pullKnobs (m, { gravity, falloff, relativity, drag, dragFalloff }) {
  const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
  const slots = m.field_step.STEP_SLOTS
  numbers[slots.gravityStrength] = gravity
  numbers[slots.gravityFalloff] = falloff
  numbers[slots.gravityRelativity] = relativity
  numbers[slots.frameDrag] = drag
  numbers[slots.frameDragFalloff] = dragFalloff
  numbers[slots.light] = 1
  numbers[slots.holeRadius] = m.units.SHADOW_RADII
  return numbers
}

// The step's numbers with the main hole's shadow 1 CSS pixel across, the rest 0, as u_step holds them: what
// sheetSpot reads
function holeOne (m) {
  const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
  numbers[m.field_step.STEP_SLOTS.holeRadius] = 1
  return numbers
}

// The step's numbers at Relativity 1, the rest 0, as u_step holds them (fillStepNumbers): what orbitSpeed reads
function relativityOne (m) {
  const numbers = new Float32Array(m.field_step.STEP_VECTOR_COUNT * 4)
  numbers[m.field_step.STEP_SLOTS.gravityRelativity] = 1
  return numbers
}

/**
 * Runs one row: `sides` are its two sides as functions of an input that return the numbers. Returns how
 * many numbers there were and their gaps, widest first, each with what it is, its input and both numbers.
 */
export function gapsOf (row, sides) {
  const names = Object.keys(row.inputs[0])
  const given = row.sides.find(side => side.glsl).gives
  const gaps = []
  for (const input of row.inputs) {
    const rounded = Object.fromEntries(names.map(name => [name, Math.fround(input[name])]))
    const [first, second] = sides.map(side => side(rounded))
    if (first.length !== second.length) throw new Error(`the sides of ${row.name} give ${first.length} and ${second.length} numbers`)
    for (let i = 0; i < first.length; i++) gaps.push({ gap: apart(first[i], second[i]), gives: given[i], input: rounded, values: [first[i], second[i]] })
  }
  return gaps.sort((a, b) => (b.gap > a.gap) - (b.gap < a.gap))
}
