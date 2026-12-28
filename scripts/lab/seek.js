// A seek against a play: the page side of `node scripts/lab.mjs seek`.
//
// A film seeks by a copy of its scene (save and load in scene.ts, docs/film_rules/player.md "Every film seeks"): what
// the scene carries from step to step that the copy leaves out comes back as it was last, not as at the copy's frame,
// and a seek shows another frame than the play.
//
// The scene is drawn as a film's render does, from the page's defaults with `preset` and `settings` over them (`then`
// too from frame `change` on; `filmed` stands the hole at its Position, as a film's keys do; `second`: a second view, its
// `camera` over the settings, from frame `second.from` on), for `frames` frames, a copy kept after frame `at`; the copy is put back and the frames
// after `at` stepped again under the same settings. Compared: the last frame's pixels, its measure() (the trails' light
// over the whole frame with it) and every number the scene handed the renderer for it (scene.frame: the step's
// settings, the composite's, the tables the scene lays; not the particles' records, which go up as they are born, nor
// the palette, a sampler). Returned: the numbers that differ, by path, and how many of the frame's bytes differ and by
// how much at most.
import { createScene } from '../../src/lib/scene'
import { useParticleStore } from '../../src/store/particle_store'
import { BUILT_IN_PRESETS } from '../../src/store/preset_store'
import { secondInput } from './views'

const WIDTH = 1280
const HEIGHT = 720
export const SIZE = [WIDTH, HEIGHT]

export function readFrame (gl) {
  const pixels = new Uint8Array(WIDTH * HEIGHT * 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.readPixels(0, 0, WIDTH, HEIGHT, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  return pixels
}

const UNREAD = new Set(['frame.field', 'frame.palette', 'frame.step.palette'])

export function leaves (value, path, out) {
  if (UNREAD.has(path) || typeof value === 'function') return out
  if (value !== null && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) leaves(item, path ? `${path}.${key}` : key, out)
  } else {
    out.set(path, value)
  }
  return out
}

export const same = (a, b) => a === b || (Number.isNaN(a) && Number.isNaN(b))

// The settings a scene is drawn from, before and after its change, and what it is handed
export function sceneGiven ({ preset, settings, then, filmed, second = null }) {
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
  return { before, after, input: { settings: before, reducedMotion: false, tilt: { x: 0, y: 0 }, filmed, second: second && secondInput(before, second) } }
}

export function seekField (gl, { frames = 240, at = 120, preset = null, settings = {}, change = -1, then = {}, seed = 7, filmed = false, second = null } = {}) {
  if (!(at > 0 && at < frames)) throw new Error(`the copy is taken after a frame between the first and the last: --at ${at} of --frames ${frames}`)
  const { before, after, input } = sceneGiven({ preset, settings, then, filmed, second })
  gl.canvas.width = WIDTH
  gl.canvas.height = HEIGHT
  const scene = createScene(gl, seed, input)
  scene.resize(WIDTH, HEIGHT, 1, true)
  if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs shaders says which)')
  scene.placeHole(input)
  const play = (from, to) => {
    for (let frame = from; frame < to; frame++) {
      input.settings = change >= 0 && frame >= change ? after : before
      if (input.second) input.second.drawn = input.second.shown = frame >= (second.from ?? 0)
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
