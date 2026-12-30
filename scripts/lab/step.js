// The field's own step on the graphics card, run on made-up records and read back: the check in numbers of a law of the
// step, which nothing in the scene reads back. The page side of `node scripts/lab.mjs step`, whose header lists the
// options.
//
// - The step's programs are built from the source. By default they step a ring of matter in orbit four radii (`radius`)
//   round a hole the camera at rest sees straight on, in the hole's plane, with the gas's census and means before each
//   step as field_feedback.ts takes them (`ringLines` says what is read).
// - With `records` it steps those particles instead and returns each one's record as the step wrote it.
// - Each reading ends in the picture's records' bytes as one number, which tells two texts of the step apart, and in the
//   matter's (place, speed and look). With `steps` the step of the newborn's past runs instead, that many steps a draw,
//   which no picture sees, and then the frame's step a step a draw over the same records:
//   the last line tells how far apart the two leave the matter (`besideFrame`).
// - With `passes` the flight's particles stand waiting at the far end and the steps are a past run in passes
//   (redrawStands in step_birth.ts), each reading told by how many wait, go their cycle and stand kept.
//
// A new law of the step gets its option here and its numbers from here.
import * as step from '../../src/lib/field_step'
import { createStepSettings } from '../../src/lib/particle_simulation'
import { useParticleStore } from '../../src/store/particle_store'
import { TEXTURE_UNITS } from '../../src/lib/texture_units'
import { PHOTON_SPHERE, SHADOW_RADII } from '../../src/lib/units'
import { BEHIND_GLSL, RIDE_GLSL } from '../../src/lib/webgl_shaders'

const COVER = `#version 300 es
  void main () { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`
const ATTRIBUTES = { a_place: 0, a_drift: 1, a_look: 2 }
const PICTURE_ATTRIBUTES = { a_place: 0, a_drift: 1, a_look: 2, a_told: 3, a_was: 4, a_lightLeft: 5 }
// The parts of the matter's record and of the picture's as the step's two programs write them (FIELD_VARYINGS,
// PICTURE_VARYINGS), by how many floats each takes
const PARTS = [['place', 4], ['drift', 4], ['look', 3], ['age', 1], ['told', 3], ['rushed', 1]]
const SEEN_PARTS = [['segment', 4], ['style', 4], ['second stroke', 4], ['second light', 3], ['heat', 1], ['deposit', 3], ['left at', 3], ['second left at', 3], ['light left', 4]]

function build (gl, vertex, fragment, attributes, varyings) {
  const program = gl.createProgram()
  const said = []
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) said.push(gl.getShaderInfoLog(shader))
    gl.attachShader(program, shader)
  }
  for (const [name, at] of Object.entries(attributes)) gl.bindAttribLocation(program, at, name)
  if (varyings) gl.transformFeedbackVaryings(program, varyings, gl.INTERLEAVED_ATTRIBS)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(`the step's programs do not build (node scripts/lab.mjs shaders says where):\n${[...said, gl.getProgramInfoLog(program)].join('\n').trim()}`)
  }
  return program
}

// Where a record stands from the hole on the screen of the camera at rest, in CSS pixels
function seenFromHole (back, o, settings) {
  const seen = settings.focal / back[o + 2]
  return [back[o] * seen + settings.vanishX - settings.holeX, back[o + 1] * seen + settings.vanishY - settings.holeY]
}

const turnOf = (x, y) => {
  const turn = Math.atan2(y, x) / (2 * Math.PI)
  return turn - Math.floor(turn)
}

// The whole ring's mean distance from the hole, in its radii, and its angular momentum summed, as the
// lines by eighths count it
function ringSums (back, count, settings, R) {
  let distance = 0
  let momentum = 0
  for (let i = 0; i < count; i++) {
    const o = i * step.FIELD_FLOATS
    const [x, y] = seenFromHole(back, o, settings)
    distance += Math.hypot(x, y) / R
    momentum += (x * back[o + 5] - y * back[o + 4]) / (R * R)
  }
  return { mean: distance / count, momentum: momentum * 60 }
}

const moved = (now, start) => `${now >= start ? '+' : ''}${((now / start - 1) * 100).toFixed(4)}%`

function wholeLine ({ mean, momentum }, start, steps) {
  return `${steps} steps, the whole ring: mean radius ${mean.toFixed(5)} (${moved(mean, start.mean)} of the start), L ${momentum.toFixed(2)} (${moved(momentum, start.momentum)})`
}

// Two lines of the ring as the step left it: its inner edge by 64ths with its largest jump between neighbours (a ragged
// edge against a lopsided ring), then by eighths of the turn its inner and outer edges (the 2nd and 98th hundredths of
// its distances from the hole, in the hole's radii), mean radius and angular momentum
function ringLines (back, count, settings, R, steps) {
  const FLOATS = step.FIELD_FLOATS
  const sectors = Array.from({ length: 8 }, () => [])
  const fine = Array.from({ length: 64 }, () => [])
  let momentum = 0
  for (let i = 0; i < count; i++) {
    const o = i * FLOATS
    const [x, y] = seenFromHole(back, o, settings)
    const turn = turnOf(x, y)
    const radius = Math.hypot(x, y) / R
    sectors[Math.min(7, Math.floor(turn * 8))].push(radius)
    fine[Math.min(63, Math.floor(turn * 64))].push(radius)
    momentum += (x * back[o + 5] - y * back[o + 4]) / (R * R)
  }
  for (const sector of [...sectors, ...fine]) sector.sort((a, b) => a - b)
  const edge = fine.map(sector => sector[Math.floor(sector.length * 0.03)])
  const outer = fine.map(sector => sector[Math.floor(sector.length * 0.97)])
  let jump = 0
  let where = 0
  for (let k = 0; k < 64; k++) {
    const gap = Math.abs(edge[k] - edge[(k + 1) % 64])
    if (gap > jump) {
      jump = gap
      where = k
    }
  }
  return [
    `   inner edge ${Math.min(...edge).toFixed(2)}..${Math.max(...edge).toFixed(2)}, outer ${Math.min(...outer).toFixed(2)}..${Math.max(...outer).toFixed(2)}, ` +
      `largest jump ${jump.toFixed(2)} at ${(where / 64 * 360).toFixed(0)} deg; inner by 8ths of 64: ${edge.filter((_, k) => k % 4 === 0).map(value => value.toFixed(2)).join(' ')}`,
    `${steps} steps: ${sectors.map(sector => `${sector[Math.floor(sector.length * 0.02)].toFixed(2)}..${sector[Math.floor(sector.length * 0.98)].toFixed(2)}`).join('  ')}` +
      `  mean ${sectors.map(sector => (sector.reduce((sum, value) => sum + value, 0) / sector.length).toFixed(3)).join(' ')}  L ${(momentum * 60).toFixed(1)}`
  ]
}

// The pulse phase an aimed particle is marked by: a particle made anew draws its own, below two pi, so one
// that still holds the mark was never taken
const AIMED = 100
// The speed share that marks a particle living on the sheet (SHEET_PLACE of step_record.ts)
const SHEET_PLACE = -2

// What became of the particles aimed through the hole: taken by its horizon (made anew), out on its far side
// with the mark still on, or not yet past it
function aimLines (back, count, aim, steps) {
  let taken = 0
  let out = 0
  let notYet = 0
  const missed = []
  for (let i = 0; i < count; i++) {
    const o = i * step.FIELD_FLOATS
    if (back[o + 8] !== AIMED) {
      taken++
      continue
    }
    const past = (back[o] - aim.hole[0]) * aim.way[0] + (back[o + 1] - aim.hole[1]) * aim.way[1] + (back[o + 2] - aim.hole[2]) * aim.way[2]
    if (past > 0) {
      out++
      if (missed.length < 5) missed.push(`${i} (${(aim.offsets[i] / aim.capture).toFixed(3)} of the horizon off its centre)`)
    } else {
      notYet++
    }
  }
  return [
    `${steps} steps: ${count} particles aimed through the hole ${aim.by} at ${aim.widths} of its horizon's widths a frame ` +
      `(${aim.speed.toFixed(2)} units a frame, the horizon ${aim.capture.toFixed(2)} across its radius): the horizon took ${taken}, ` +
      `${out} came out on its far side${notYet > 0 ? `, ${notYet} not yet past it` : ''}${missed.length > 0 ? `; the first that came out: ${missed.join(', ')}` : ''}`
  ]
}

// The bytes of the first `floats` of each record of `stride` as one number (FNV-1a over their 32-bit words): two texts of
// the step that leave them the same bytes give the same
function recordsHash (back, stride, floats = stride) {
  let hash = 2166136261
  const words = new Uint32Array(back.buffer, back.byteOffset, back.length)
  for (let i = 0; i < words.length; i++) if (i % stride < floats) hash = Math.imul(hash ^ words[i], 16777619) >>> 0
  return hash.toString(16).padStart(8, '0')
}
// The matter's own of a record: its place, its speed and its look
const MATTER_FLOATS = 11

// How the matter the past's draws of many steps left stands beside the frame's step's, a draw a step, float for float: the
// particles whose every float is the same bits, and by float the most the rest are apart
function besideFrame (past, frame, count) {
  const names = ['x', 'y', 'z', 'speed share', 'speed x', 'speed y', 'speed z', 'clock', 'pulse', 'claim', 'colour']
  const most = new Float64Array(MATTER_FLOATS)
  const apart = new Int32Array(MATTER_FLOATS)
  let same = 0
  for (let i = 0; i < count; i++) {
    let one = true
    for (let k = 0; k < MATTER_FLOATS; k++) {
      const [a, b] = [past[i * step.FIELD_FLOATS + k], frame[i * step.FIELD_FLOATS + k]]
      if (Object.is(a, b)) continue
      one = false
      apart[k]++
      most[k] = Math.max(most[k], Math.abs(a - b) || 0)
    }
    if (one) same++
  }
  const floats = names.map((name, k) => (apart[k] > 0 ? `${name} of ${apart[k]} by ${most[k].toPrecision(2)} at most` : '')).filter(Boolean)
  return `the past's draws beside the frame's step a draw a step: the matter of ${same} of ${count} the same bytes${floats.length > 0 ? `; apart: ${floats.join(', ')}` : ''}`
}

function recordLines (back, seen, count, steps) {
  const lines = [`${steps} steps:`]
  const told = (records, stride, i, names) => {
    let at = i * stride
    return names.map(([name, floats]) => {
      const numbers = Array.from(records.subarray(at, at + floats), value => Number(value.toPrecision(7)))
      at += floats
      return `${name} ${numbers.join(' ')}`
    })
  }
  for (let i = 0; i < count; i++) {
    lines.push(`   ${i}: ${[...told(back, step.FIELD_FLOATS, i, PARTS), ...(seen ? told(seen, step.PICTURE_FLOATS, i, SEEN_PARTS) : [])].join('  ')}`)
  }
  return lines
}

// A past run in passes after `steps` steps: how many of its particles wait for their step of a pass, go their
// cycle and stand kept, by the marks on their speed share (step_birth.ts), and of those not waiting how many stand
// within 6 and within 30 of the hole's radii
function passLine (back, count, steps, settings) {
  let waiting = 0
  let kept = 0
  let near = 0
  let middle = 0
  const unit = settings.holeDepth / settings.focal
  for (let i = 0; i < count; i++) {
    const o = i * step.FIELD_FLOATS
    const share = back[o + 3]
    if (share > 0 && share < step.STREAM_WAITS_BELOW) {
      waiting++
      continue
    }
    if (share >= step.STREAM_KEPT_FROM) kept++
    const away = Math.hypot(back[o] - settings.holeWorldX, back[o + 1] - settings.holeWorldY, back[o + 2] - settings.holeWorldZ) / (settings.holeRadius * unit)
    if (away < 6) near++
    if (away < 30) middle++
  }
  return `${steps} steps: ${waiting} waiting, ${count - waiting - kept} going their cycle, ${kept} kept; of those not waiting ${near} within 6 radii of the hole, ${middle} within 30`
}

export function stepField (gl, opts = {}) {
  if (opts.steps === undefined) return runField(gl, opts).lines
  const { steps, ...frame } = opts
  const past = runField(gl, { ...frame, steps })
  return [...past.lines, besideFrame(past.back, runField(gl, frame).back, past.back.length / step.FIELD_FLOATS)]
}

function runField (gl, opts) {
  gl.getExtension('EXT_color_buffer_float')
  gl.getExtension('EXT_float_blend')
  // --steps: the step of the newborn's past instead (field_step.ts, `steps`), up to that many steps a draw
  // (u_steps), numbered from u_tick on as a draw a step numbers them; a draw takes one step where the gas is
  // mapped before each, as the past's does, and ends where a line is read or the flight changes
  const past = opts.steps !== undefined
  const most = Math.max(Math.floor(opts.steps ?? 1), 1)
  const stepProgram = build(gl, step.matterStepSource(past, opts.gates), step.fieldStepFragmentShaderSource, ATTRIBUTES, step.FIELD_VARYINGS)
  // the picture of each step, which the past's has none of
  const pictureProgram = past ? null : build(gl, step.pictureStepSource(RIDE_GLSL, BEHIND_GLSL, opts.gates), step.fieldStepFragmentShaderSource, PICTURE_ATTRIBUTES, step.PICTURE_VARYINGS)
  const census = build(gl, step.gasCensusVertexShaderSource, step.gasCensusFragmentShaderSource, ATTRIBUTES)
  const means = build(gl, COVER, step.gasMeansFragmentShaderSource, {})
  const SIDE = step.GAS_SIDE
  const FLOATS = step.FIELD_FLOATS
  const STRIDE = FLOATS * 4

  // The scene's numbers: a shadow of 36 px radius at the middle of a 1280 x 720 frame, at the depth where a unit of the
  // scene is a CSS pixel (with `engine`: 72 px on 1600 x 900, focal 800, depth 1500), the hole taking matter at its
  // horizon's sphere (Event Horizon 1). G0 is the pull at the shadow's edge, CSS pixels a frame squared, which Gravity
  // 1 gives a world whose light is LIGHT0 CSS pixels a frame (edgePull in step_laws.ts)
  const R = opts.engine ? 72 : 36
  const G0 = opts.engine ? 0.86605 : (2 * Math.PI / 660) ** 2 * 125 * R
  const LIGHT0 = Math.sqrt(2 * SHADOW_RADII * G0 * R)
  const settings = createStepSettings(useParticleStore.getState())
  const unknown = Object.keys(opts.settings ?? {}).filter(key => !(key in settings))
  if (unknown.length > 0) throw new Error(`the step has no setting ${unknown.join(', ')} (StepSettings in particle_simulation.ts)`)
  Object.assign(settings, {
    frameScale: 1, time: 0, speed: 0, width: 1280, height: 720, focal: 1000, vanishX: 640, vanishY: 360, holeX: 640, holeY: 360,
    holeRadius: R, captureRadius: R / SHADOW_RADII, gravityReach: 5 * R, holeDepth: 1000, holeWorldX: 0, holeWorldY: 0, holeWorldZ: 1000,
    gravityInertia: 0, gravityFarClock: opts.farClock ?? 0, gravityStrength: 1, light: LIGHT0, gravityFalloff: 2, farZ: 2000, gravityRelativity: opts.relativity ?? 1,
    fieldOrbit: 1, fieldOrbitRadius: opts.radius ?? 4, fieldOrbitSpread: 0.3, fieldOrbitThick: 0, fieldOrbitScatter: 0, orbitReach: 12.9, orbitSense: 1, fieldViscosity: 0, particleSize: 2, particleSizeMin: 1,
    baseBrightness: 1, maxOpacity: 1, opacityScale: 1, revealRadius: Infinity, swirlZ: -1
  }, opts.engine
    ? {
      width: 1600, height: 900, focal: 800, vanishX: 800, vanishY: 450, holeX: 800, holeY: 450, holeDepth: 1500, holeWorldZ: 1500,
      farZ: 5000, orbitalStrength: 40, gravityRedshift: 1, particleDoppler: 1, particleBeam: 4, particleDopplerTint: 1, companionX: 800, companionY: 450
    }
    : {}, opts.settings ?? {})
  // The camera at rest, its light counted from the pivot straight ahead
  if (!('pivotAway' in (opts.settings ?? {}))) settings.pivotAway = settings.focal
  // --aim: the flight's particles shot through the hole, that many of its horizon's widths a 60 Hz frame: across the
  // view by the speed they keep (Inertia 1), or with --slide toward the camera by the flight itself (Base Speed) at
  // Inertia 0, born with it as rebirth gives it; none is born in orbit when made anew. With --sheet, sheet particles
  // shot across the well's bottom in the hole's equator, in the hole's radii (the well's throat one radius out, Well
  // Width 1); the sheet holds its matter under the field's speed of light, so the world's light, and with it the pull
  // Gravity 1 gives the hole, is raised until their speed is 0.9 of it
  const bottom = PHOTON_SPHERE / SHADOW_RADII
  const capture = opts.sheet ? bottom : settings.captureRadius * settings.holeDepth / settings.focal
  const aim = opts.aim > 0
    ? {
      widths: opts.aim, speed: opts.aim * 2 * capture, capture,
      by: opts.sheet ? 'on the sheet' : opts.slide ? 'by the flight' : 'by the speed they keep',
      hole: opts.sheet ? [0, 0, 0] : [settings.holeWorldX, settings.holeWorldY, settings.holeWorldZ], way: opts.slide ? [0, 0, -1] : [1, 0, 0],
      across: opts.sheet ? [[0, 1, 0]] : opts.slide ? [[1, 0, 0], [0, 1, 0]] : [[0, 1, 0], [0, 0, 1]], offsets: []
    }
    : null
  if (aim) Object.assign(settings, { gravityInertia: opts.slide ? 0 : 1, fieldOrbit: 0, speed: opts.slide ? aim.speed : 0 }, opts.settings ?? {})
  // --passes: the flight's matter with no flight, every particle waiting at the far end for its step of a pass
  // (the mark a past run in passes sends its newborn up with), none born in orbit
  const [passSpan, passCount] = opts.passes ?? [0, 0]
  if (passSpan > 0) Object.assign(settings, { gravityInertia: 1, fieldOrbit: 0, speed: 0 }, opts.settings ?? {})
  if (aim && opts.sheet) settings.light = aim.speed * R / 0.9
  // The ring laid here goes round counterclockwise seen from the camera, against the swirl's axis away from it: what a
  // horizon takes is born again (orbitBirth) going the ring's way, so its sum of L reads what the horizon took and not
  // a newborn turned back (at orbitSense 1 a ring the gas spread read L -176% after 3 000 steps of frameScale 6)
  if (!opts.shaderBirth && !aim && !opts.records && passSpan === 0) settings.orbitSense = -1
  const numbers = new Float32Array(step.STEP_VECTOR_COUNT * 4)
  step.fillStepNumbers(numbers, settings, 400, 0)

  // The particles: those handed over, those aimed through the hole, or a ring four radii out (`radius`), each on
  // its circular orbit
  const given = opts.records ?? null
  const count = given ? given.length : opts.count ?? (aim ? 1000 : passSpan > 0 ? 2000 : 24000)
  const half = opts.half ?? 0.15
  const middle = opts.radius ?? 4
  const records = new Float32Array(count * FLOATS)
  let seed = opts.seed ?? 7
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  const light = LIGHT0
  for (let i = 0; i < count; i++) {
    if (given) {
      // x, y, z, its share of the flight; the speed it keeps, its alpha; pulse, claim, colour
      const [x = 0, y = 0, z = settings.holeDepth, share = 0, dx = 0, dy = 0, dz = 0, alpha = 1, pulse = 0, claim = 0, colour = 0] = given[i]
      records.set([x, y, z, share, dx, dy, dz, alpha, pulse, claim, colour, step.GROWN], i * FLOATS)
      continue
    }
    if (passSpan > 0) {
      records.set([0, 0, settings.farZ, step.STREAM_WAITS, 0, 0, 0, 1, 0, 0, 0, step.GROWN], i * FLOATS)
      continue
    }
    if (aim && opts.sheet) {
      // Evenly across the well's bottom, starting as the flight's do; its place and speed in the hole's radii,
      // its speed share the sheet's mark
      const off = capture * (2 * random() - 1) * 0.999
      const before = 4 * capture + aim.speed * (1 + random())
      aim.offsets.push(Math.abs(off))
      records.set([-before, off, 0, SHEET_PLACE, aim.speed, 0, 0, 1, AIMED, 0, 0, step.GROWN], i * FLOATS)
      continue
    }
    if (aim) {
      // Evenly by area over the horizon's disc across the way, starting between one and two frames' flight
      // and four of its radii before the hole's centre, so a frame ends at every place along the crossing
      const off = capture * Math.sqrt(random()) * 0.999
      const turn = random() * 2 * Math.PI
      const before = 4 * capture + aim.speed * (1 + random())
      const [a, b] = aim.across
      const at = [0, 1, 2].map(k => aim.hole[k] - aim.way[k] * before + (a[k] * Math.cos(turn) + b[k] * Math.sin(turn)) * off)
      const kept = aim.way.map(k => k * aim.speed)
      aim.offsets.push(off)
      records.set([...at, 1, ...kept, 1, AIMED, 0, 0, step.GROWN], i * FLOATS)
      continue
    }
    const d = Math.sqrt((middle - half) ** 2 + ((middle + half) ** 2 - (middle - half) ** 2) * random()) * R
    const angle = random() * 2 * Math.PI
    const newton = d * G0 * (R / d) ** 2
    const speed = Math.sqrt(newton / Math.max(1 - 3 * settings.gravityRelativity * newton / (light * light), 0.1))
    if (opts.shaderBirth) {
      records.set([0, 0, settings.holeDepth, 1, 0, 0, 0, 1, 0, 0, 0, step.GROWN], i * FLOATS)
      continue
    }
    records.set([Math.cos(angle) * d, Math.sin(angle) * d, 1000, 0, -Math.sin(angle) * speed + (opts.push ?? 0) * Math.sqrt(G0 * R / middle), Math.cos(angle) * speed, 0, 1, 0, 0, 0, step.GROWN], i * FLOATS)
  }
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  const arrays = [gl.createVertexArray(), gl.createVertexArray()]
  for (let side = 0; side < 2; side++) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[side])
    gl.bufferData(gl.ARRAY_BUFFER, records, gl.STATIC_COPY)
    gl.bindVertexArray(arrays[side])
    for (const at of [0, 1, 2]) {
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, STRIDE, at * 16)
    }
  }
  // The picture's two buffers and its arrays: each step's from the matter it left, the matter before it and the picture
  // before. Both go round together, so side k holds the same step's
  const pictures = [gl.createBuffer(), gl.createBuffer()]
  const pictureArrays = [gl.createVertexArray(), gl.createVertexArray()]
  for (let side = 0; side < 2; side++) {
    gl.bindBuffer(gl.ARRAY_BUFFER, pictures[side])
    gl.bufferData(gl.ARRAY_BUFFER, count * step.PICTURE_STRIDE, gl.STATIC_COPY)
  }
  for (let side = 0; side < 2; side++) {
    gl.bindVertexArray(pictureArrays[side])
    for (let at = 0; at < 6; at++) {
      gl.bindBuffer(gl.ARRAY_BUFFER, at < 4 ? buffers[side] : at === 4 ? buffers[1 - side] : pictures[1 - side])
      gl.enableVertexAttribArray(at)
      gl.vertexAttribPointer(at, 4, gl.FLOAT, false, at === 5 ? step.PICTURE_STRIDE : STRIDE, at < 4 ? at * 16 : at === 4 ? 0 : step.PICTURE_LIGHT_LEFT_OFFSET)
    }
  }
  gl.bindVertexArray(null)
  gl.bindBuffer(gl.ARRAY_BUFFER, null)
  const coverArray = gl.createVertexArray()
  const target = (unit, width, height) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, width, height, 0, gl.RGBA, gl.FLOAT, null)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return framebuffer
  }
  const units = TEXTURE_UNITS
  const sumsTarget = target(units.gasSums, SIDE + 2, SIDE)
  const meansTarget = target(units.gasMeans, SIDE * 2, SIDE)
  // Stand-ins for the textures the step's other samplers read, each on its own unit: a sampler left at unit 0 beside
  // one of another kind there makes WebGL refuse every draw with INVALID_OPERATION (error 1282 at the step's last
  // check)
  for (const unit of [units.shadowShape, units.shapePlaces, units.shapeTally, units.rayImage, units.lightTime]) target(unit, 1, 1)
  const collisions = opts.collisions ?? (aim ? 0 : 4)
  const pressure = opts.pressure ?? 0
  gl.useProgram(census)
  const censusStep = gl.getUniformLocation(census, 'u_step')
  // The packed uniforms go up as the step's own parts pack them (fillGas, fillRide, fillPaletteSize)
  const packedNumbers = (floats, fill, ...values) => {
    const out = new Float32Array(floats)
    fill(out, ...values)
    return out
  }
  const gasNumbers = on => packedNumbers(step.GAS_FLOATS, step.fillGas, on ? collisions : 0, on ? pressure : 0, on)
  gl.uniform4fv(gl.getUniformLocation(census, 'u_gas'), gasNumbers(true))
  // The means read Pressure: with none they leave the mass and its change unmade
  gl.useProgram(means)
  gl.uniform1i(gl.getUniformLocation(means, 'u_gasSums'), units.gasSums)
  gl.uniform4fv(gl.getUniformLocation(means, 'u_gas'), gasNumbers(true))
  for (const program of [pictureProgram, stepProgram]) {
    if (!program) continue
    gl.useProgram(program)
    const at = name => gl.getUniformLocation(program, name)
    gl.uniform1i(at('u_behindShape'), units.shadowShape)
    gl.uniform1i(at('u_shapePoints'), units.shapePlaces)
    gl.uniform1i(at('u_shapeTally'), units.shapeTally)
    gl.uniform1i(at('u_rayImage'), units.rayImage)
    gl.uniform1i(at('u_lightTime'), units.lightTime)
    gl.uniform1i(at('u_gasMeans'), units.gasMeans)
    gl.uniform4fv(at('u_ride'), packedNumbers(step.RIDE_FLOATS, step.fillRide, opts.sheet ? 1 : 0, 0, 0, 1))
    // The main hole's well on the sheet: its throat one radius out (Well Width 1), as deep as a radius; and the
    // equator the sheet's places run along in the scene (--equator), the plane across the line of flight a hole
    // with no spin lays otherwise, which a change of the flight pushes nothing of
    if (opts.sheet) gl.uniform4fv(at('u_sheetWell'), new Float32Array([R, 1, 0, 0]))
    if (opts.sheet) gl.uniform3fv(at('u_equator'), new Float32Array(opts.equator ?? [1, 0, 0, 0, 1, 0, 0, 0, 1]))
    // The camera at rest, this step and the one before: no turn, the pivot at the hole's depth where it stands
    const atRest = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, settings.holeDepth])
    for (const name of ['u_pose', 'u_poseFrom', 'u_shapeEye', 'u_shapeEyeFrom']) gl.uniform4fv(at(name), atRest)
    gl.uniform1ui(at('u_afresh'), count)
    gl.uniform4fv(at('u_gas'), gasNumbers(collisions > 0 || pressure > 0))
    gl.uniform4fv(at('u_palette'), new Float32Array(step.FIELD_PALETTE * 4).fill(255))
    gl.uniform4fv(at('u_paletteSize'), packedNumbers(step.PALETTE_SIZE_FLOATS, step.fillPaletteSize, 1, 255))
    gl.uniform4fv(at('u_step'), numbers)
  }
  const at = name => gl.getUniformLocation(stepProgram, name)
  // --passes: the passes run from the first step on
  if (passSpan > 0) {
    gl.uniform1ui(at('u_redrawFrom'), 1 + (opts.tick ?? 0))
    gl.uniform1ui(at('u_redrawSpan'), passSpan)
    gl.uniform1ui(at('u_redrawPasses'), passCount)
  }
  gl.enable(gl.BLEND)

  const feed = (array, into) => {
    gl.bindVertexArray(array)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, into)
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArrays(gl.POINTS, 0, count)
    gl.endTransformFeedback()
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindVertexArray(null)
  }

  const lines = []
  let current = 0
  // Aimed particles are read once, when the last has gone four of the horizon's radii past the hole's centre
  const frames = opts.frames ?? (aim ? Math.ceil((8 * capture + 3 * aim.speed) / (aim.speed * settings.frameScale)) + 1 : 300)
  const every = opts.every ?? (aim ? frames : 100)
  const back = new Float32Array(count * FLOATS)
  const seen = pictureProgram ? new Float32Array(count * step.PICTURE_FLOATS) : null
  // The ring as it was born, which its whole is told against
  const start = given || aim ? null : ringSums(records, count, settings, R)
  if (start) lines.push(wholeLine(start, start, 0))
  const gassy = collisions > 0 || pressure > 0
  const gasFrom = (opts.delay ?? 0) + 1
  for (let f = 1, taken = 1; f <= frames; f += taken) {
    const gas = f >= gasFrom && gassy
    taken = gas || (opts.before !== undefined && f <= 2)
      ? 1
      : Math.min(most, frames - f + 1, every - (f - 1) % every, gassy ? gasFrom - f : Infinity, passSpan > 0 ? passSpan - (f - 1) % passSpan : Infinity)
    if (gas) {
      gl.useProgram(census)
      gl.uniform4fv(censusStep, numbers)
      gl.bindFramebuffer(gl.FRAMEBUFFER, sumsTarget)
      gl.viewport(0, 0, SIDE + 2, SIDE)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.blendFunc(gl.ONE, gl.ONE)
      gl.bindVertexArray(arrays[current])
      gl.drawArrays(gl.POINTS, 0, count)
      gl.disable(gl.BLEND)
      gl.bindVertexArray(coverArray)
      gl.bindFramebuffer(gl.FRAMEBUFFER, meansTarget)
      gl.viewport(0, 0, SIDE * 2, SIDE)
      gl.useProgram(means)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.enable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    gl.useProgram(stepProgram)
    gl.uniform1ui(at('u_tick'), f + (opts.tick ?? 0))
    // (a draw ends with its pass, and is told it and the step of it it opens at)
    if (passSpan > 0) {
      gl.uniform1ui(at('u_redrawPass'), Math.floor((f - 1) / passSpan))
      gl.uniform1ui(at('u_redrawAt'), (f - 1) % passSpan)
    }
    if (past) gl.uniform1ui(at('u_steps'), taken)
    // --before: the first step is the frame the flight changes in, and pushes every particle by it
    if (opts.before !== undefined && f <= 2) {
      step.flightStepNumbers(numbers, f === 1 ? opts.before : settings.speed, count, settings.speed)
      gl.uniform4fv(at('u_step'), numbers)
    }
    gl.uniform4fv(at('u_gas'), gasNumbers(gas))
    feed(arrays[current], buffers[1 - current])
    current = 1 - current
    if (pictureProgram) {
      gl.useProgram(pictureProgram)
      if (opts.before !== undefined && f <= 2) gl.uniform4fv(gl.getUniformLocation(pictureProgram, 'u_step'), numbers)
      feed(pictureArrays[current], pictures[current])
    }
    const done = f + taken - 1
    if (done % every === 0) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[current])
      gl.getBufferSubData(gl.ARRAY_BUFFER, 0, back)
      if (seen) {
        gl.bindBuffer(gl.ARRAY_BUFFER, pictures[current])
        gl.getBufferSubData(gl.ARRAY_BUFFER, 0, seen)
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      if (passSpan > 0) lines.push(passLine(back, count, done, settings))
      if (given) lines.push(...recordLines(back, seen, count, done))
      else if (passSpan > 0) {}
      else if (aim) lines.push(...aimLines(back, count, aim, done))
      else lines.push(...ringLines(back, count, settings, R, done), wholeLine(ringSums(back, count, settings, R), start, done))
      lines.push(`  the records after ${done} steps${past ? `, up to ${most} a draw` : ''}: ${seen ? `the picture's ${recordsHash(seen, step.PICTURE_FLOATS)}, ` : ''}the matter's ${recordsHash(back, FLOATS, MATTER_FLOATS)}`)
    }
  }
  const error = gl.getError()
  if (error !== gl.NO_ERROR) throw new Error(`WebGL said error ${error} while the field was stepped`)
  return { lines, back }
}
