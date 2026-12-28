// A render that stopped and went on against one never stopped: the page side of `node scripts/lab.mjs resume`.
//
// A scene plays, a copy of it is taken after frame `at` and told as a file's bytes (copy_file.ts), once whole and once
// without its trails; a second scene, just made on a context of its own, takes the bytes and goes on. What the first
// keeps from frame to frame and the file leaves out stands in the second as a new scene has it, so it shows. Compared,
// frame by frame after `at`: the picture's bytes, and at the last frame every number of measure() and of the frame the
// scene handed the renderer, as seek compares them.
import { packScene, unpackScene } from '../../src/lib/copy_file'
import { CONTEXT_ATTRIBUTES } from '../../src/lib/particle_renderer'
import { createScene } from '../../src/lib/scene'
import { leaves, same, sceneGiven, readFrame, SIZE } from './seek'

const context = () => {
  const gl = document.createElement('canvas').getContext('webgl2', CONTEXT_ATTRIBUTES)
  if (!gl) throw new Error('this browser gives no WebGL2 context')
  gl.canvas.width = SIZE[0]
  gl.canvas.height = SIZE[1]
  return gl
}

export async function resumeScene ({ frames = 240, at = 120, preset = null, settings = {}, change = -1, then = {}, seed = 7, filmed = false, dark = false, second: view = null } = {}) {
  const { before, after, input } = sceneGiven({ preset, settings, then, filmed, second: view })
  const make = () => {
    const gl = context()
    input.settings = before
    const scene = createScene(gl, seed, input)
    scene.resize(SIZE[0], SIZE[1], 1, true)
    if (!scene.ready(true)) throw new Error('the scene did not come up: a program did not build (lab.mjs shaders says which)')
    scene.placeHole(input)
    const step = frame => {
      input.settings = change >= 0 && frame >= change ? after : before
      scene.advance(1 / 60, input)
    }
    return { gl, scene, step }
  }
  const first = make()
  for (let frame = 0; frame < at; frame++) first.step(frame)
  const copy = first.scene.save()
  const results = []
  const files = []
  for (const light of dark ? [true, false] : [true]) {
    const out = { pieces: [], size: 0 }
    first.gl.finish()
    const from = performance.now()
    const told = packScene(first.gl, first.scene, copy, out, light)
    const held = performance.now() - from
    await told.come
    const ms = performance.now() - from
    const packed = JSON.stringify(told.packed)
    const bytes = new Uint8Array(out.size)
    let place = 0
    for (const piece of out.pieces) {
      bytes.set(piece, place)
      place += piece.byteLength
    }
    files.push({ light, packed, bytes, size: bytes.byteLength + packed.length, told: packed.length, held, ms })
  }
  const played = []
  for (let frame = at; frame < frames; frame++) {
    first.step(frame)
    played.push(readFrame(first.gl))
  }
  const numbers = scene => leaves(scene.frame, 'frame', leaves(scene.measure(undefined, undefined, [0, 0, SIZE[0], SIZE[1]]), '', new Map()))
  const firstNumbers = numbers(first.scene)
  for (const { light, packed, bytes, size, told: words, held, ms } of files) {
    const second = make()
    const from = performance.now()
    const told = JSON.parse(packed)
    if (told.second) second.scene.openSecond(input)
    const laid = second.scene.save()
    unpackScene(second.gl, second.scene, laid, told, bytes)
    if (!second.scene.load(laid)) throw new Error('the copy did not fit the second scene')
    second.gl.finish()
    const back = performance.now() - from
    // The frames after which a byte still differs, the bytes of each, and by how much at most
    let last = -1
    const apart = []
    for (let frame = at; frame < frames; frame++) {
      second.step(frame)
      const pixels = readFrame(second.gl)
      const mine = played[frame - at]
      let bytesApart = 0
      let most = 0
      for (let i = 0; i < pixels.length; i++) {
        const gap = Math.abs(pixels[i] - mine[i])
        if (gap > 0) {
          bytesApart++
          if (gap > most) most = gap
        }
      }
      if (bytesApart > 0) last = frame - at
      apart.push([bytesApart, most])
    }
    const secondNumbers = numbers(second.scene)
    const differ = []
    for (const [path, value] of firstNumbers) if (!same(value, secondNumbers.get(path))) differ.push({ path, played: String(value), sought: String(secondNumbers.get(path)) })
    for (const path of secondNumbers.keys()) if (!firstNumbers.has(path)) differ.push({ path, played: 'none', sought: String(secondNumbers.get(path)) })
    results.push({ light, size, told: words, held, ms, back, last, apart, differ, error: second.gl.getError() })
    second.scene.dispose()
    second.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
  const error = first.gl.getError()
  first.scene.dispose()
  first.gl.getExtension('WEBGL_lose_context')?.loseContext()
  return { frames, at, seed, preset, settings, results, error }
}
