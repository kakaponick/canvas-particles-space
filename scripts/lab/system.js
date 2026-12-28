// The field's step on the card among the bodies of a star system: the page side of `node scripts/lab.mjs system`.
//
// The step's push is held against the module's in Node (scripts/laws/system.mjs, systemPush read by glsl_run.mjs). What
// goes round it, the loop's entry into the frame of the holes' centre, its pieces and how long each may be, the pair's
// metric counted beside that centre and the record it leaves, needs the card. This makes the scene itself, as a film's
// render does, with a list of bodies, steps it `before` frames of 60 Hz and `frames` more, and reads the field's records
// off the card after each. The matter nearest the centre is flown from the first reading by the module's own integrator
// (system_motion.ts, whose steps err by 1e-10), as bodies of no mass on the same list among the same holes; `gap` is how
// far the card has it from there at the second reading, as a share of its distance from the centre, and `moved` how far
// the list's bodies moved it from where it would be were they weightless. With `rests` the flight's matter is past the
// reach of all of them, and `slid` is how far it went in the scene while the holes' centre went `centre`. `surfaces` tells of
// each body with a surface of its own, a neutron star in a hole's stead or on its orbit: how near its middle the nearest
// matter is at the second reading, over that surface, and how much stands within twice as far.
import { createScene } from '../../src/lib/scene'
import { createStarSystem, createSystemHoles, stepStarSystem, TAKEN_NONE } from '../../src/lib/system_motion'
import { readStarSystem, starSystemText, SYSTEM_MOST } from '../../src/lib/star_system'
import { copyOrbitTuning, createOrbitTuning } from '../../src/lib/orbiters'
import { FIELD_CLAIM_FLOAT, FIELD_DRIFT_FLOAT, FIELD_FLOATS, FIELD_PLACE_FLOAT, FIELD_SHARE_FLOAT, fieldKind } from '../../src/lib/step_record'
import { SYSTEM_BODY_FLOATS, SYSTEM_SLOTS } from '../../src/lib/step_system_rows'
import { steadDepth } from '../../src/lib/hole_stead'
import { SHADOW_RADII } from '../../src/lib/units'
import { useParticleStore } from '../../src/store/particle_store'

const WIDTH = 1280
const HEIGHT = 720
const SEED = 7
const DT = 1 / 60
// What a list weighs whose bodies are to move nothing: the step still runs its loop beside a centre
const WEIGHTLESS = 1e-9
const AXES = ['X', 'Y', 'Z']
const NONE = [0, 0, 0]

const length = v => Math.hypot(v[0], v[1], v[2])
const middle = values => [...values].sort((a, b) => a - b)[values.length >> 1] ?? 0
const most = values => values.reduce((worst, value) => Math.max(worst, value), 0)

/** The field after `before` frames and after `frames` more of the scene of `settings` with the list `bodies` */
export function readSystem (gl, { bodies, settings = {}, before = 30, frames = 120, tested = 39, rests = false, nearest = 4 }) {
  const state = {}
  for (const [key, value] of Object.entries(useParticleStore.getState())) if (typeof value !== 'function') state[key] = value
  // The matter alone, moved by gravity alone: no gas, no flight, no hand on the camera
  Object.assign(state, {
    numParticles: 2000, fieldOrbit: 0.5, fieldOrbitRadius: 5, fieldOrbitSpread: 4, fieldCollisions: 0, baseSpeed: 0, speedVariance: 0, cameraFloat: 0, blackHoleFollowing: false, orbitCount: 0
  }, settings, { starSystem: starSystemText(bodies) })
  const input = { settings: state, reducedMotion: false, tilt: { x: 0, y: 0 } }
  // The records as measure() reads them off the card
  let records = new Float32Array(0)
  const read = gl.getBufferSubData.bind(gl)
  gl.getBufferSubData = (target, offset, into, ...rest) => {
    read(target, offset, into, ...rest)
    records = into
  }
  gl.canvas.width = WIDTH
  gl.canvas.height = HEIGHT
  const scene = createScene(gl, SEED, input)
  scene.resize(WIDTH, HEIGHT, 1, true)
  if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs shaders says which)')
  scene.placeHole(input)

  // Where the holes stand from their centre each frame, in the module's units: what the same list is flown among beside it
  const { step } = scene.frame
  const heavy = bodies.findIndex(body => body.mass > 0)
  const unitOf = () => heavy >= 0 ? step.system.bodies[SYSTEM_BODY_FLOATS * heavy + 3] / bodies[heavy].mass : step.holeRadius / SHADOW_RADII * step.holeDepth / step.focal
  // (with no list the step counts matter from the hole)
  const centreOf = () => AXES.map(axis => heavy >= 0 ? step.system.head[SYSTEM_SLOTS[`centre${axis}`]] : step[`holeWorld${axis}`])
  const holed = state.blackHoleSize > 0
  const holesAt = []
  const play = count => {
    for (let i = 0; i < count; i++) {
      scene.advance(DT, input)
      const unit = unitOf()
      const centre = centreOf()
      holesAt.push(['hole', 'companion'].flatMap(hole => AXES.map((axis, c) => (step[`${hole}World${axis}`] - centre[c]) / unit)))
    }
  }
  const look = () => {
    const measured = scene.measure()
    const rs = holed ? measured.world.rs : state.gridLatticeUnit * HEIGHT / SHADOW_RADII
    const unit = unitOf()
    return {
      records: records.slice(), unit, light: step.light * unit / rs, pace: measured.world.light / rs, told: measured.system?.centre ?? NONE, gone: measured.system?.bodies.map(body => body.taken) ?? [], centre: centreOf()
    }
  }
  play(before)
  const first = look()
  play(frames)
  const last = look()
  const error = gl.getError()
  scene.dispose()
  delete gl.getBufferSubData

  const at = (told, i, float) => told.records[i * FIELD_FLOATS + float]
  const placeOf = (told, i) => NONE.map((_, c) => (at(told, i, FIELD_PLACE_FLOAT + c) - told.centre[c]) / told.unit)
  const speedOf = (told, i) => NONE.map((_, c) => at(told, i, FIELD_DRIFT_FLOAT + c) / told.light)
  // What takes matter at a surface: its middle from the centre, and that surface, r_s
  const surfaces = readStarSystem(state.starSystem).flatMap((body, i) => {
    if (body.face !== 'neutron') return []
    const k = body.stead === 'second' ? 1 : 0
    const size = k === 1 ? state.companionSize : 1
    const row = step.system.bodies.subarray(SYSTEM_BODY_FLOATS * i, SYSTEM_BODY_FLOATS * i + 8)
    const [at, surface] = body.stead === 'orbit'
      ? [NONE.map((_, c) => (row[c] + row[4 + c]) / last.unit), row[7] / last.unit]
      : [holesAt[holesAt.length - 1].slice(3 * k, 3 * k + 3), size / steadDepth(body.radius, size)]
    let nearest = Infinity
    let near = 0
    for (let n = 0; n < last.records.length / FIELD_FLOATS; n++) {
      const kind = fieldKind(last.records[n * FIELD_FLOATS + FIELD_SHARE_FLOAT], last.records[n * FIELD_FLOATS + FIELD_CLAIM_FLOAT])
      if (kind !== 'orbit' && kind !== 'flight') continue
      const away = length(NONE.map((_, c) => (last.records[n * FIELD_FLOATS + FIELD_PLACE_FLOAT + c] - last.centre[c]) / last.unit - at[c])) / surface
      nearest = Math.min(nearest, away)
      if (away < 2) near++
    }
    return [{ name: body.name, surface, nearest, near }]
  })
  const told = { frames, bodies: step.systemBodies, surfaces, error, centre: length(last.centre.map((value, c) => value - first.centre[c])) / last.unit, gone: last.gone.filter(Boolean) }
  const kinds = { orbit: [], flight: [] }
  for (let i = 0; i < first.records.length / FIELD_FLOATS; i++) {
    // One made anew between the two readings has another light of its own
    if (at(first, i, FIELD_DRIFT_FLOAT + 3) !== at(last, i, FIELD_DRIFT_FLOAT + 3)) continue
    const kind = fieldKind(at(last, i, FIELD_SHARE_FLOAT), at(last, i, FIELD_CLAIM_FLOAT))
    if (kinds[kind]) kinds[kind].push(i)
  }
  if (rests) {
    const slid = kinds.flight.map(i => length(NONE.map((_, c) => at(last, i, FIELD_PLACE_FLOAT + c) - at(first, i, FIELD_PLACE_FLOAT + c))) / last.unit)
    // (the few the holes hold within that reach fall: a hundredth of them are let go)
    return { ...told, resting: slid.length, slid: middle(slid), slidMost: slid.sort((a, b) => a - b)[Math.floor(0.99 * slid.length)] ?? 0 }
  }

  // The same list flown the same frames by the module, the matter chosen among it as bodies of no mass
  const tuning = createOrbitTuning(state)
  tuning.gravity = state.gravityStrength
  copyOrbitTuning(tuning, state)
  const holes = createSystemHoles()
  if (holed) holes.masses.set([1, state.companionSize])
  const known = readStarSystem(state.starSystem).length
  // With no hole the first body stands for one in the module, whose well slows the clock a speed is kept by there and not
  // in the step (pullInWell of system_motion.ts)
  const keptBy = i => holed || known === 0 ? 1 : 1 + state.gravityFarClock * (Math.sqrt(1 - bodies[0].mass / length(placeOf(first, i))) - 1)
  let sync = 0
  const fly = (some, weigh) => {
    const list = starSystemText([
      ...bodies.map(body => ({ ...body, mass: body.mass * weigh })), ...some.map((_, n) => ({ name: `probe ${n}`, mass: 0, radius: 0, closest: 5 }))
    ])
    const flown = createStarSystem()
    const go = frame => {
      holes.places.set(holesAt[frame])
      stepStarSystem(flown, list, DT * first.pace * state.systemSpeed, DT, state.gravityFarClock, holes, tuning, NONE)
    }
    for (let frame = 0; frame < before; frame++) go(frame)
    some.forEach((i, n) => {
      flown.place.set(placeOf(first, i), 3 * (known + n))
      flown.speed.set(speedOf(first, i).map(value => value / keptBy(i)), 3 * (known + n))
    })
    for (let frame = before; frame < before + frames; frame++) go(frame)
    if (weigh === 1) sync = Math.max(sync, length(NONE.map((_, c) => flown.centre[c] - last.told[c])))
    // (nothing of one a hole or a body took)
    return some.map((_, n) => flown.taken[known + n] === TAKEN_NONE ? [...flown.place.subarray(3 * (known + n), 3 * (known + n) + 3)] : null)
  }
  const free = SYSTEM_MOST - known
  const compared = {}
  for (const [kind, all] of Object.entries(kinds)) {
    const away = i => length(placeOf(first, i))
    const chosen = all.filter(i => away(i) > nearest).sort((a, b) => away(a) - away(b)).slice(0, tested)
    const gaps = []
    const moved = []
    for (let from = 0; from < chosen.length; from += free) {
      const some = chosen.slice(from, from + free)
      const among = fly(some, 1)
      const alone = fly(some, WEIGHTLESS)
      some.forEach((i, n) => {
        if (!among[n] || !alone[n]) return
        const card = placeOf(last, i)
        const far = length(among[n])
        gaps.push(length(card.map((value, c) => value - among[n][c])) / far)
        moved.push(length(alone[n].map((value, c) => value - among[n][c])) / far)
      })
    }
    compared[kind] = { count: gaps.length, gap: middle(gaps), worst: most(gaps), moved: middle(moved), movedMost: most(moved), reach: chosen.length > 0 ? away(chosen[chosen.length - 1]) : 0 }
  }
  return { ...told, ...compared, sync }
}

// A list of `n` bodies for a cost: a companion and planets of a five hundredth of the hole's mass from 4 of its radii out
const crowd = n => n === 0 ? '' : starSystemText([
  { name: 'Companion', mass: 0.3, closest: 14, radius: 0.5, heat: 5800 },
  ...Array.from({ length: n - 1 }, (_, i) => ({ name: `Planet ${i + 1}`, mass: 0.002, closest: 4 + 1.3 * i, phase: (i * 137) % 360 - 180, radius: 0.1 }))
])

/**
 * What a frame of the scene of `settings` takes with each of `counts` bodies, µs by the page's clock: the middle of
 * `frames`, each waited for by a read of one pixel, the scenes in turn frame by frame so a busy card weighs on all alike;
 * `handed` is the main thread's part of it.
 */
export function costSystem (gl, { counts, settings = {}, frames = 160 }) {
  const state = {}
  for (const [key, value] of Object.entries(useParticleStore.getState())) if (typeof value !== 'function') state[key] = value
  gl.canvas.width = WIDTH
  gl.canvas.height = HEIGHT
  const scenes = counts.map(count => {
    const input = { settings: { ...state, cameraFloat: 0, blackHoleFollowing: false, ...settings, starSystem: crowd(count) }, reducedMotion: false, tilt: { x: 0, y: 0 } }
    const scene = createScene(gl, SEED, input)
    scene.resize(WIDTH, HEIGHT, 1, true)
    if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs shaders says which)')
    scene.placeHole(input)
    for (let i = 0; i < 40; i++) scene.advance(DT, input)
    return { count, scene, input, whole: [], handed: [] }
  })
  const pixel = new Uint8Array(4)
  const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  for (let i = 0; i < frames; i++) {
    for (const one of scenes) {
      wait()
      const from = performance.now()
      one.scene.advance(DT, one.input)
      one.handed.push(performance.now() - from)
      wait()
      one.whole.push(performance.now() - from)
    }
  }
  for (const one of scenes) one.scene.dispose()
  return scenes.map(({ count, whole, handed }) => ({ count, whole: 1000 * middle(whole), handed: 1000 * middle(handed) }))
}
