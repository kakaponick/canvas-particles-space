// A seek against a play: the page side of `node scripts/lab.mjs seek`.
//
// A film seeks by a copy of its scene (save and load in scene.ts, docs/film_rules/player.md "Every film
// seeks"): what the scene carries from one step to the next that the copy leaves out comes back as it was
// last, not as it was at the copy's frame, and a seek shows another frame than the play. This makes the scene
// as a film's render does, from the page's defaults with `preset` and `settings` over it, on a view of 1280 x
// 720, and steps it `frames` frames of 60 Hz, `then` laid over the settings from frame `change` on; it keeps a
// copy after frame `at`. It reads the last frame's pixels, its measure(), the trails' light over the whole
// frame with it, and every number of what the scene handed the renderer for it (scene.frame: the step's
// settings, the composite's, the tables the scene lays; the particles' records, which go up as they are
// born, and the palette, a sampler, left out), puts the copy back, steps the frames after `at` again under the
// same settings, and reads them again. It returns both reads' differences: the numbers that are not the same,
// by their path, and how many of the frame's bytes differ and by how much at most.
import { createScene } from '../../src/lib/scene'
import { useParticleStore } from '../../src/store/particle_store'
import { BUILT_IN_PRESETS } from '../../src/store/preset_store'

const WIDTH = 1280
const HEIGHT = 720

function readFrame (gl) {
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.readPixels(0, 0, WIDTH, HEIGHT, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  return pixels
}

// What of the frame is not compared: the particles' records and the palette's sampler
const UNREAD = new Set(['frame.field', 'frame.palette', 'frame.step.palette'])

// Every leaf of a measure() or a frame by its path, a number or what it says
function leaves (value, path, out) {
  if (UNREAD.has(path) || typeof value === 'function') return out
  if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) leaves(item, path ? `${path}.${key}` : key, out)
  } else {
    out.set(path, value)
  }
  return out
}

const same = (a, b) => a === b || (Number.isNaN(a) && Number.isNaN(b))

/** The frame and the measure() after `frames` frames, played and sought to from a copy after frame `at` */
export function seekField (gl, { frames = 240, at = 120, preset = null, settings = {}, change = -1, then = {}, seed = 7 } = {}) {
  if (!(at > 0 && at < frames)) throw new Error(`the copy is taken after a frame between the first and the last: --at ${at} of --frames ${frames}`)
  const state = {}
  for (const [key, value] of Object.entries(useParticleStore.getState())) if (typeof value !== 'function') state[key] = value
  let given = {}
  if (preset) {
    const found = BUILT_IN_PRESETS.find(one => one.id === preset)
    if (!found) throw new Error(`no preset ${preset}: ${BUILT_IN_PRESETS.map(one => one.id).join(', ')}`)
    given = found.settings
  }
  const before = { ...state, ...given, ...settings }
  const after = { ...before, ...then }
  const input = { settings: before, reducedMotion: false, tilt: { x: 0, y: 0 }, cursor: { x: 0, y: 0 } }
  gl.canvas.width = WIDTH
  gl.canvas.height = HEIGHT
  const scene = createScene(gl, seed, input)
  scene.resize(WIDTH, HEIGHT, 1, true)
  if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs shaders says which)')
  scene.placeHole(input)
  const play = (from, to) => {
    for (let frame = from; frame < to; frame++) {
      input.settings = change >= 0 && frame >= change ? after : before
      scene.advance(1 / 60, input)
    }
  }
  play(0, at)
  const copy = scene.save()
  if (!copy) throw new Error('the scene kept no copy: it has no renderer')
  play(at, frames)
  const playedFrame = readFrame(gl)
  const played = leaves(scene.frame, 'frame', leaves(scene.measure(undefined, undefined, [0, 0, WIDTH, HEIGHT]), '', new Map()))
  if (!scene.load(copy)) throw new Error('the copy did not fit its scene')
  play(at, frames)
  const soughtFrame = readFrame(gl)
  const sought = leaves(scene.frame, 'frame', leaves(scene.measure(undefined, undefined, [0, 0, WIDTH, HEIGHT]), '', new Map()))
  const error = gl.getError()
  scene.drop(copy)
  scene.dispose()

  const differ = []
  for (const [path, value] of played) {
    if (!same(value, sought.get(path))) differ.push({ path, played: String(value), sought: String(sought.get(path)) })
  }
  for (const [path, value] of sought) if (!played.has(path)) differ.push({ path, played: 'none', sought: String(value) })
  let bytes = 0
  let most = 0
  // Where they lie: the box round them, pixels from the top left
  const box = [Infinity, Infinity, -Infinity, -Infinity]
  for (let i = 0; i < playedFrame.length; i++) {
    const gap = Math.abs(playedFrame[i] - soughtFrame[i])
    if (gap > 0) {
      bytes++
      if (gap > most) most = gap
      const x = (i >> 2) % WIDTH
      const y = HEIGHT - 1 - Math.floor((i >> 2) / WIDTH)
      box[0] = Math.min(box[0], x)
      box[1] = Math.min(box[1], y)
      box[2] = Math.max(box[2], x)
      box[3] = Math.max(box[3], y)
    }
  }
  return { frames, at, change, seed, preset, settings, then, numbers: played.size, differ, bytes, most, box, error, time: played.get('time') }
}
