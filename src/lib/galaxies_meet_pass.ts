// Two galaxies that meet, on the card (galaxies_meet.ts; programs in galaxies_meet_shaders.ts): their stars' places and speeds, stepped
// from today to the frame's clock, and a frame's draws.
//
// - The stars at a clock are what the steps from today make of them, whichever way the clock came there: a clock that goes back, another way or
//   seed begins them anew, so nothing of them is copied with the scene. The page takes PAGE_STEPS a frame at the most and shows them on their
//   way; a film owes nothing.
// - Between two steps a star is drawn as far on as the clock is.
// - Where a hole stands at the centre the galaxies lie behind it whole: at their size a hole that is seen is far before them.

import { LAID, LEFT, NEVER, createViewSets, type BodyCamera, type BodyLayers, type BodyPass } from './body_layer'
import { MEET_ROW, MEET_STEP, WAY_NUMBERS, type MeetingFrame } from './galaxies_meet'
import { MEET_ROWS, meetJoinFragment, meetLayFragment, meetStarFragment, meetStarVertex, meetStepFragment } from './galaxies_meet_shaders'
import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { put3, put4, rowUniforms } from './gl_uniforms'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { SUPERNOVA_VERTEX } from './supernova_glsl'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'

export const MEET_PROGRAMS = ['lay', 'step', 'stars', 'join'] as const
type Builds = Record<typeof MEET_PROGRAMS[number], ProgramBuild | null>
type Built = Record<typeof MEET_PROGRAMS[number], WebGLProgram>

export function startMeetPrograms (gl: WebGL2RenderingContext): Builds {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  return {
    lay: startProgram(gl, SUPERNOVA_VERTEX, meetLayFragment, quad),
    step: startProgram(gl, SUPERNOVA_VERTEX, meetStepFragment, quad),
    stars: startProgram(gl, meetStarVertex, meetStarFragment, {}),
    join: startProgram(gl, SUPERNOVA_VERTEX, meetJoinFragment, quad)
  }
}

// The steps a frame of the page takes at the most, and those handed to the card at once
const PAGE_STEPS = 250
const AT_ONCE = 500
// The light of all their stars over a square kiloparsec that the picture shows white, at Brightness 1
const WHITE = 90
const DARK = new Float32Array([0, 0, 0, 0])

interface Target { texture: WebGLTexture | null, framebuffer: WebGLFramebuffer | null }

function createMeetPass (gl: WebGL2RenderingContext, built: Built) {
  const [lay, step, stars, join] = MEET_PROGRAMS.map(name => {
    const program = built[name]
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_meetStars'), ARRAY_UNITS.meetStars)
    gl.uniform1i(gl.getUniformLocation(program, 'u_trails'), TEXTURE_UNITS.scene)
    return { program, u: rowUniforms(gl, program, MEET_ROWS) }
  })
  type Program = typeof lay
  const views = createViewSets(() => ({ light: null as Target | null, width: 0, height: 0 }), () => {})
  const starArray = gl.createVertexArray()
  // The stars, read and written by turns, the first the last step's
  let two: Target[] = []
  const held = { rows: 0, seed: NaN, aside: NaN, heavy: NaN, step: -1 }

  function target (width: number, height: number, layers: number, format: number): Target {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.meetStars)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, format, width, height, layers)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.NEAREST)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    for (let layer = 0; layer < layers; layer++) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + layer, texture, 0, layer)
    if (layers > 1) gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    return { texture, framebuffer }
  }
  function drop ({ texture, framebuffer }: Target) {
    gl.deleteFramebuffer(framebuffer)
    gl.deleteTexture(texture)
  }

  // The two galaxies as they stand `past` of the way from the step `n` to the next
  function sendWay ({ u }: Program, f: MeetingFrame, n: number, past: number) {
    const w = f.way.steps
    const o = WAY_NUMBERS * n
    const next = o + WAY_NUMBERS
    const at = (i: number) => w[o + i] + (w[next + i] - w[o + i]) * past
    const goes = (i: number) => (w[next + i] - w[o + i]) / MEET_STEP
    put4(gl, u.meetFirst, 'at.x', at(0), 'at.y', at(1), 'at.z', at(2), 'one', w[o + 12])
    put4(gl, u.meetSecond, 'at.x', at(3), 'at.y', at(4), 'at.z', at(5), 'heavy', f.way.heavy)
    put4(gl, u.meetBrakeA, 'by.x', w[o + 6], 'by.y', w[o + 7], 'by.z', w[o + 8], 'seed', f.meetSeed)
    put3(gl, u.meetBrakeB, 'by.x', w[o + 9], 'by.y', w[o + 10], 'by.z', w[o + 11])
    put4(gl, u.meetGoesA, 'by.x', goes(0), 'by.y', goes(1), 'by.z', goes(2), 'clock', (n + past) * MEET_STEP)
    put4(gl, u.meetGoesB, 'by.x', goes(3), 'by.y', goes(4), 'by.z', goes(5), 'since', Math.max(n + past - f.way.merged, 0) * MEET_STEP)
  }

  const lastStep = (f: MeetingFrame) => Math.min(Math.floor(f.clock / MEET_STEP), f.way.steps.length / WAY_NUMBERS - 2)

  /** Runs the stars on to the frame's clock; `whole` leaves nothing for later */
  function advance (f: MeetingFrame, whole: boolean) {
    const rows = Math.max(Math.ceil(f.stars / MEET_ROW), 1)
    const wanted = lastStep(f)
    const same = f.meetSeed === held.seed && f.way.aside === held.aside && f.way.heavy === held.heavy
    if (rows === held.rows && same && wanted === held.step) return
    gl.disable(gl.BLEND)
    if (rows !== held.rows) {
      two.forEach(drop)
      two = [target(MEET_ROW, rows, 2, gl.RGBA32F), target(MEET_ROW, rows, 2, gl.RGBA32F)]
      held.rows = rows
      held.step = -1
    }
    gl.viewport(0, 0, MEET_ROW, rows)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.meetStars)
    if (held.step < 0 || held.step > wanted || !same) {
      held.seed = f.meetSeed
      held.aside = f.way.aside
      held.heavy = f.way.heavy
      held.step = 0
      gl.useProgram(lay.program)
      sendWay(lay, f, 0, 0)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, two[1].texture)
      gl.bindFramebuffer(gl.FRAMEBUFFER, two[0].framebuffer)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    gl.useProgram(step.program)
    const until = whole ? wanted : Math.min(wanted, held.step + PAGE_STEPS)
    for (; held.step < until; held.step++) {
      sendWay(step, f, held.step, 0)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, two[0].texture)
      gl.bindFramebuffer(gl.FRAMEBUFFER, two[1].framebuffer)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      two.reverse()
      if (held.step % AT_ONCE === AT_ONCE - 1) gl.flush()
    }
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  function sendLook ({ u }: Program, f: MeetingFrame, { width, height, ratio, zoom, zoomX, zoomY, trail }: BodyCamera, past: number, flips: boolean) {
    const v = f.view
    put4(gl, u.meetEye, 'at.x', v[0], 'at.y', v[1], 'at.z', v[2], 'focal', f.focal * zoom)
    put4(gl, u.meetRight, 'to.x', v[3], 'to.y', v[4], 'to.z', v[5], 'middleX', zoomX + (f.middleX - zoomX) * zoom)
    put4(gl, u.meetDown, 'to.x', v[6], 'to.y', v[7], 'to.z', v[8], 'middleY', zoomY + (f.middleY - zoomY) * zoom)
    put4(gl, u.meetAhead, 'to.x', v[9], 'to.y', v[10], 'to.z', v[11], 'past', past * MEET_STEP)
    // A star's light over the sky it covers, so that no count of them, no distance and no zoom changes a galaxy's
    put4(gl, u.meetPicture, 'width', width / ratio, 'height', height / ratio, 'ratio', ratio, 'light', f.brightness * WHITE / (2 * Math.PI * f.stars))
    put4(gl, u.meetLook, 'arms', f.meetArms, 'point', f.meetPoint, 'lifts', f.meetRange, 'scale', 1 / Math.asinh(f.meetRange))
    put4(gl, u.meetOld, 'tint.r', f.old.r, 'tint.g', f.old.g, 'tint.b', f.old.b, 'trail', trail)
    put4(gl, u.meetYoung, 'tint.r', f.young.r, 'tint.g', f.young.g, 'tint.b', f.young.b, 'flips', flips ? 1 : 0)
    put3(gl, u.meetHydrogen, 'tint.r', f.hydrogen.r, 'tint.g', f.hydrogen.g, 'tint.b', f.hydrogen.b)
  }

  function draw (f: MeetingFrame, camera: BodyCamera, layers: BodyLayers) {
    advance(f, camera.whole)
    const { width, height, second } = camera
    const kept = views.take(second)
    if (!kept.light || kept.width !== width || kept.height !== height) {
      if (kept.light) drop(kept.light)
      Object.assign(kept, { light: target(width, height, 1, gl.RGBA16F), width, height })
    }
    const light = kept.light as Target
    const past = held.step < lastStep(f) ? 0 : Math.min(f.clock / MEET_STEP - held.step, 1)
    gl.viewport(0, 0, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, light.framebuffer)
    gl.clearBufferfv(gl.COLOR, 0, DARK)
    gl.useProgram(stars.program)
    sendWay(stars, f, held.step, past)
    sendLook(stars, f, camera, past, false)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.meetStars)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, two[0].texture)
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.bindVertexArray(starArray)
    gl.drawArrays(gl.POINTS, 0, f.stars)
    gl.bindVertexArray(null)
    gl.useProgram(join.program)
    sendLook(join, f, camera, past, camera.parted)
    if (camera.parted) layers.openWide()
    else layers.openBehind()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.meetStars)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, light.texture)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    layers.close()
  }

  function dispose () {
    two.forEach(drop)
    for (const { light } of views.sets) if (light) drop(light)
    gl.deleteVertexArray(starArray)
    for (const name of MEET_PROGRAMS) gl.deleteProgram(built[name])
  }
  return { advance, draw, dispose }
}

/** The two galaxies as the renderer holds them (bodies.ts): nothing on the card until a frame shows them */
export function createMeetBody (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null): BodyPass<{ meeting: MeetingFrame }> {
  let builds: Builds | null = null
  let pass: ReturnType<typeof createMeetPass> | null = null
  let failed = false
  let halved = false
  const start = () => { if (!builds && !pass && !failed) builds = startMeetPrograms(gl) }
  function waiting () {
    let left = 0
    if (builds) for (const name of MEET_PROGRAMS) if (!programDone(gl, builds[name], parallel)) left++
    return left
  }
  function ready (whole: boolean) {
    if (failed) return NEVER
    if (pass) return 0
    const started = !builds
    start()
    if (!builds || (!whole && (started || waiting() > 0))) return LEFT
    const built = {} as Built
    for (const name of MEET_PROGRAMS) {
      const program = finishProgram(gl, builds[name])
      if (program) built[name] = program
      else failed = true
    }
    builds = null
    if (failed) for (const name of MEET_PROGRAMS) gl.deleteProgram(built[name] ?? null)
    else pass = createMeetPass(gl, built)
    return failed ? NEVER : 0
  }
  return {
    starts: { meet: start },
    waiting,
    stands: (_, camera) => ready(camera.whole),
    step ({ meeting }, whole) { if (ready(whole) === 0) pass?.advance(meeting, whole) },
    nearest ({ meeting: { view, across } }, camera) {
      halved = camera.parted
      return -(view[0] * view[9] + view[1] * view[10] + view[2] * view[11]) * across
    },
    underTrails: () => !halved,
    draw ({ meeting }, camera, layers) {
      if (!pass) return LEFT
      pass.draw(meeting, camera, layers)
      return LAID
    },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of MEET_PROGRAMS) dropProgram(gl, builds[name])
    }
  }
}
