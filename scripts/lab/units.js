// Which texture each sampler reads on a unit: the page side of `node scripts/lab.mjs units`.
//
// Every texture keeps a unit no other texture takes, bound once when it is made (TEXTURE_UNITS, G18 of
// docs/physics_plan.md): the title on its own, the lines' table on its own, the light time's table on its own,
// and the targets no shader reads made on a unit kept for making them, which no sampler points at. A texture
// read on another's unit draws nothing wrong that a still shows at once: the composite would read the table as
// the title, or a trace its title as its table. This makes the scene as a film's render does, from the Traced
// Disc preset with the traced disc off, stars round the hole and a title, on a view of 1280 x 720, steps it
// `frames` frames of 60 Hz, and at every draw reads the texture bound on each unit `units` names for each
// sampler of the program in use that reads that unit. It returns, a unit at a time, each sampler's textures (as
// numbers, one a texture) and how many draws read it: a unit holds when each sampler reads one texture there
// and no texture is read by two samplers.
import { createScene } from '../../src/lib/scene'
import { TEXTURE_UNITS } from '../../src/lib/texture_units'
import { useParticleStore } from '../../src/store/particle_store'
import { BUILT_IN_PRESETS } from '../../src/store/preset_store'

const WIDTH = 1280
const HEIGHT = 720
const SEED = 7
const PRESET = 'traced-disc'
const SCENE = { flowTrace: 0, threeDImage: 1, orbitCount: 16, orbitSize: 3, orbitTrail: 3, title: 1 }
const SAMPLERS = new Set(['SAMPLER_2D', 'INT_SAMPLER_2D', 'UNSIGNED_INT_SAMPLER_2D'])

/** The textures each sampler read on `units` over `frames` frames of the scene, with `settings` over it */
export function readUnits (gl, { frames = 30, units = ['title', 'lineTable', 'lightTime', 'make'], settings = {} } = {}) {
  const preset = BUILT_IN_PRESETS.find(one => one.id === PRESET)
  if (!preset) throw new Error(`no preset ${PRESET}`)
  const state = {}
  for (const [key, value] of Object.entries(useParticleStore.getState())) if (typeof value !== 'function') state[key] = value
  const input = { settings: { ...state, ...preset.settings, ...SCENE, ...settings }, reducedMotion: false, tilt: { x: 0, y: 0 }, cursor: { x: 0, y: 0 } }
  const watched = units.map(name => {
    if (TEXTURE_UNITS[name] === undefined) throw new Error(`no texture unit ${name}`)
    return TEXTURE_UNITS[name]
  })
  const samplerTypes = new Set([...SAMPLERS].map(type => gl[type]))
  // A program's samplers on the watched units, by its uniforms' names, found once a program
  const samplersOf = new Map()
  const samplers = program => {
    if (samplersOf.has(program)) return samplersOf.get(program)
    const found = []
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i)
      if (!info || !samplerTypes.has(info.type)) continue
      const unit = gl.getUniform(program, gl.getUniformLocation(program, info.name))
      if (watched.includes(unit)) found.push({ name: info.name, unit })
    }
    samplersOf.set(program, found)
    return found
  }
  const ids = new Map()
  const idOf = texture => {
    if (!texture) return 0
    if (!ids.has(texture)) ids.set(texture, ids.size + 1)
    return ids.get(texture)
  }
  // unit -> sampler's name -> texture -> draws
  const seen = new Map(watched.map(unit => [unit, new Map()]))
  const look = () => {
    const program = gl.getParameter(gl.CURRENT_PROGRAM)
    if (!program) return
    const list = samplers(program)
    if (list.length === 0) return
    const active = gl.getParameter(gl.ACTIVE_TEXTURE)
    for (const { name, unit } of list) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      const texture = idOf(gl.getParameter(gl.TEXTURE_BINDING_2D))
      const byName = seen.get(unit)
      if (!byName.has(name)) byName.set(name, new Map())
      const byTexture = byName.get(name)
      byTexture.set(texture, (byTexture.get(texture) ?? 0) + 1)
    }
    gl.activeTexture(active)
  }
  const kept = {}
  for (const call of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced', 'drawRangeElements']) {
    kept[call] = gl[call]
    gl[call] = function (...args) {
      look()
      return kept[call].apply(gl, args)
    }
  }
  gl.canvas.width = WIDTH
  gl.canvas.height = HEIGHT
  const scene = createScene(gl, SEED, input)
  try {
    scene.resize(WIDTH, HEIGHT, 1, true)
    if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs hlsl --only <program> says why without the turn, lab.mjs shaders which)')
    scene.placeHole(input)
    for (let i = 0; i < frames; i++) scene.advance(1 / 60, input)
  } finally {
    for (const call of Object.keys(kept)) gl[call] = kept[call]
  }
  const error = gl.getError()
  scene.dispose()
  const told = []
  for (const [unit, byName] of seen) {
    const name = Object.keys(TEXTURE_UNITS).find(key => TEXTURE_UNITS[key] === unit)
    told.push({
      unit: name,
      samplers: [...byName].map(([sampler, byTexture]) => ({ sampler, textures: [...byTexture].map(([texture, draws]) => ({ texture, draws })) }))
    })
  }
  return { frames, settings: { ...SCENE, ...settings }, units: told, error }
}
