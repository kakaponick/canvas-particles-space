// A second view of the matter (src/lib/second_view.ts): the page side of `node scripts/lab.mjs views`.
//
// Each scene is drawn from one seed as a film's render draws it, from the page's defaults with `preset` and `settings`
// over them, in a scene of its own each time: alone; with a second view of its own camera over the whole picture; and
// with one of another camera in a window. The first's own camera seen twice is one picture, so the second must be the
// bytes of the scene alone: every part of a frame a view holds, its trails, layers, tables and numbers, is then its own
// and whole. Another camera's must leave the picture beside its window and the matter as they were. The frames are as
// many as the light of a first step is seen for: a view begun solves its first light times afresh, where the first
// view's came with the newborn's past (docs/render.md, "A second view").
import { createScene } from '../../src/lib/scene'
import { useParticleStore } from '../../src/store/particle_store'
import { BUILT_IN_PRESETS } from '../../src/store/preset_store'

const WIDTH = 640
const HEIGHT = 360
// The window of the other camera, shares of the picture
const WINDOW = { x: 0.75, y: 0.25, width: 0.4, height: 0.4 }

export function settingsOf (preset, settings) {
  const state = {}
  for (const [key, value] of Object.entries(useParticleStore.getState())) if (typeof value !== 'function') state[key] = value
  const found = preset ? BUILT_IN_PRESETS.find(one => one.id === preset) : null
  if (preset && !found) throw new Error(`no preset ${preset}: ${BUILT_IN_PRESETS.map(one => one.id).join(', ')}`)
  return { ...state, ...found?.settings, ...settings }
}

/** What a scene is told of a second view: a camera's settings over the scene's, and its window */
export const secondInput = (settings, { camera = {}, window = WINDOW } = {}) => ({
  settings: { ...settings, ...camera }, reducedMotion: false, tilt: { x: 0, y: 0 }, filmed: true, ...window, drawn: true, shown: true
})

function readFrame (gl, width, height) {
  const pixels = new Uint8Array(width * height * 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
  return pixels
}

function sceneOf (gl, settings, second, width, height) {
  const input = { settings, reducedMotion: false, tilt: { x: 0, y: 0 }, filmed: true, second }
  gl.canvas.width = width
  gl.canvas.height = height
  const scene = createScene(gl, 7, input)
  scene.resize(width, height, 1, true)
  if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs shaders says which)')
  scene.placeHole(input)
  return { scene, input }
}

export function viewsField (gl, { preset = null, settings = {}, camera = { cameraPitch: 80, cameraYaw: -30 }, frames = 400 } = {}) {
  // (the trails let their light go in the frames there are)
  const given = settingsOf(preset, { trailIntensity: 0.25, ...settings })
  const draw = second => {
    const { scene, input } = sceneOf(gl, given, second, WIDTH, HEIGHT)
    for (let frame = 0; frame < frames; frame++) scene.advance(1 / 60, input)
    const pixels = readFrame(gl, WIDTH, HEIGHT)
    const { field, ...measured } = scene.measure()
    const error = gl.getError()
    scene.dispose()
    return { pixels, matter: JSON.stringify({ field, pair: measured.pair, stars: measured.stars, time: measured.time }), error }
  }
  const alone = draw(null)
  const own = draw(secondInput(given, { window: { x: 0.5, y: 0.5, width: 1, height: 1 } }))
  const other = draw(secondInput(given, { camera }))
  // The window from the bottom left, as the pixels are read
  const left = Math.round(WINDOW.x * WIDTH - WINDOW.width * WIDTH / 2)
  const right = left + Math.round(WINDOW.width * WIDTH)
  const low = Math.round((1 - WINDOW.y) * HEIGHT - WINDOW.height * HEIGHT / 2)
  const high = low + Math.round(WINDOW.height * HEIGHT)
  const inside = i => (i >> 2) % WIDTH >= left && (i >> 2) % WIDTH < right && (i >> 2) / WIDTH >= low && Math.floor((i >> 2) / WIDTH) < high
  const apart = (a, b, seen) => {
    let bytes = 0
    let most = 0
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i] || !seen(i)) continue
      bytes++
      most = Math.max(most, Math.abs(a[i] - b[i]))
    }
    return { bytes, most }
  }
  return {
    frames,
    own: apart(alone.pixels, own.pixels, () => true),
    beside: apart(alone.pixels, other.pixels, i => !inside(i)),
    window: apart(alone.pixels, other.pixels, inside).bytes,
    matter: alone.matter === own.matter && alone.matter === other.matter,
    error: alone.error || own.error || other.error
  }
}

/**
 * Milliseconds a frame of 1920 by 1080 takes with each of `windows` over it (null: none). The scenes stand side by side and take
 * turns, `rounds` of them, each a run of `frames` frames the card is waited for at the end of: waited for at every frame it would
 * idle between them and clock down, and read slower the less it has to do
 */
export function viewsCost (gl, { preset = null, settings = {}, camera = { cameraPitch: 80, cameraYaw: -30 }, windows = [null], frames = 40, rounds = 9 } = {}) {
  const given = settingsOf(preset, settings)
  const pixel = new Uint8Array(4)
  const wait = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
  const runs = windows.map(window => ({ window, ...sceneOf(gl, given, window && secondInput(given, { camera, window }), 1920, 1080), times: [], main: [] }))
  for (let round = -1; round < rounds; round++) {
    for (const { scene, input, times, main } of runs) {
      wait()
      const from = performance.now()
      for (let frame = 0; frame < frames; frame++) scene.advance(1 / 60, input)
      const handed = performance.now()
      wait()
      if (round < 0) continue
      times.push((performance.now() - from) / frames)
      main.push((handed - from) / frames)
    }
  }
  const middle = list => list.sort((a, b) => a - b)[list.length >> 1]
  return {
    particles: given.numParticles,
    runs: runs.map(({ window, scene, times, main }) => {
      scene.dispose()
      return { window, frame: middle(times), main: middle(main) }
    })
  }
}
