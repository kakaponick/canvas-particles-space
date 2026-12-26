// The traced disc's map read back from the card: the page side of `node scripts/lab.mjs disc`.
//
// The map (drawDiscMap in particle_renderer.ts) is a texture the composite reads and no frame reads back, so one empty
// but for its middle draws no disc and nothing else sees it (friction.md). It is drawn as a film's render does, from
// the Traced Disc preset with `settings` over it, and read off the unit the composite reads it from
// (TEXTURE_UNITS.discMap). Returned: the texels a stroke covers; the light (sum of colour, a texel at full white 3);
// its share inside the horizon, where no matter of a disc can lie; the radii at its 2nd and 98th hundredths, in the
// hole's radii, against the reach of the flows the disc takes; and its share in each eighth of the turn round the hole.
import { createScene } from '../../src/lib/scene'
import { DISC_MAP_SIZE } from '../../src/lib/disc_trace'
import { TEXTURE_UNITS } from '../../src/lib/texture_units'
import { useParticleStore } from '../../src/store/particle_store'
import { BUILT_IN_PRESETS } from '../../src/store/preset_store'

const WIDTH = 1280
const HEIGHT = 720
const SEED = 7
const PRESET = 'traced-disc'

function readMap (gl) {
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.discMap)
  const texture = gl.getParameter(gl.TEXTURE_BINDING_2D)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  if (!texture) return null
  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
  const texels = new Uint8Array(DISC_MAP_SIZE * DISC_MAP_SIZE * 4)
  if (status === gl.FRAMEBUFFER_COMPLETE) gl.readPixels(0, 0, DISC_MAP_SIZE, DISC_MAP_SIZE, gl.RGBA, gl.UNSIGNED_BYTE, texels)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteFramebuffer(framebuffer)
  return status === gl.FRAMEBUFFER_COMPLETE ? texels : null
}

// The radius within which `share` of the light lies; `radii` sorted, `lights` the light at each
function edge (radii, lights, total, share) {
  let sum = 0
  for (let i = 0; i < radii.length; i++) {
    sum += lights[i]
    if (sum >= share * total) return radii[i]
  }
  return radii[radii.length - 1] ?? 0
}

export function readDisc (gl, { frames = 60, settings = {} } = {}) {
  const preset = BUILT_IN_PRESETS.find(one => one.id === PRESET)
  if (!preset) throw new Error(`no preset ${PRESET}`)
  const state = {}
  for (const [key, value] of Object.entries(useParticleStore.getState())) if (typeof value !== 'function') state[key] = value
  const input = { settings: { ...state, ...preset.settings, ...settings }, reducedMotion: false, tilt: { x: 0, y: 0 } }
  gl.canvas.width = WIDTH
  gl.canvas.height = HEIGHT
  const scene = createScene(gl, SEED, input)
  scene.resize(WIDTH, HEIGHT, 1, true)
  if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs shaders says which)')
  scene.placeHole(input)
  let traced = 0
  for (let i = 0; i < frames; i++) {
    scene.advance(1 / 60, input)
    if (scene.frame.composite.discShare > 0) traced++
  }
  const composite = scene.frame.composite
  const reach = composite.discShare > 0 ? composite.discReach : 0
  const texels = traced > 0 ? readMap(gl) : null
  const error = gl.getError()
  scene.dispose()
  const told = { frames, traced, size: DISC_MAP_SIZE, reach, error }
  if (!texels) return told

  // A texel's radius in the hole's radii: the map is DISC_MAP_SIZE texels across twice its reach
  const unit = DISC_MAP_SIZE / (2 * reach)
  const middle = DISC_MAP_SIZE / 2
  const eighths = new Array(8).fill(0)
  const radii = []
  const lights = []
  let covered = 0
  let light = 0
  let inside = 0
  for (let y = 0; y < DISC_MAP_SIZE; y++) {
    for (let x = 0; x < DISC_MAP_SIZE; x++) {
      const at = (y * DISC_MAP_SIZE + x) * 4
      if (texels[at + 3] > 0) covered++
      const value = (texels[at] + texels[at + 1] + texels[at + 2]) / 255
      if (value === 0) continue
      const dx = x + 0.5 - middle
      const dy = y + 0.5 - middle
      const radius = Math.hypot(dx, dy) / unit
      light += value
      if (radius < 1) inside += value
      eighths[Math.min(Math.floor((Math.atan2(dy, dx) / (2 * Math.PI) + 0.5) * 8), 7)] += value
      radii.push(radius)
      lights.push(value)
    }
  }
  const order = radii.map((_, i) => i).sort((a, b) => radii[a] - radii[b])
  const sortedRadii = order.map(i => radii[i])
  const sortedLights = order.map(i => lights[i])
  return {
    ...told,
    covered,
    light,
    inside: light > 0 ? inside / light : 0,
    inner: edge(sortedRadii, sortedLights, light, 0.02),
    outer: edge(sortedRadii, sortedLights, light, 0.98),
    eighths: eighths.map(value => (light > 0 ? value / light : 0))
  }
}
