// A star system's passes on the card (system_light.ts, system_shaders.ts): each frame its bodies into a layer of their
// own, their light and the share of a pixel they cover, with a depth beside it; the field's strokes and the lines are then
// laid under that depth, so what stands behind a body is not laid and what stands before it is. The trails keep no depth:
// where a body comes to stand they are wiped before the frame's strokes join them, and from then on they hold there only
// what passed before it. The composite lays the layer under the light in front of the holes (SYSTEM_NEAR_MAIN).
//
// While a system is drawn every stroke and line of a scene with no hole goes to the layers in front, which the composite
// lays over the bodies.
// Simplifications, taken as recommended (the operator's standing word of 09.12.2026, 26.12.2026):
// 1. The trails are parted by the bodies as they are laid, not after. It leaves out the afterglow of a trail before a
//    body where the body has only just come to stand, and that of one behind it where it has only just been; with Ray
//    Image under 1 what is seen through the lens behind the holes is not parted at all. It stops holding for a body that
//    crosses its own width within the trails' fade, and with Ray Image off where matter stands between the hole and a
//    body behind it. Nature's would cost trails that keep their depth: a second pair of half-float layers, some 33 MB at
//    1080p, and a fade of each.
// 2. A body stands whole on one side of what the composite draws at the centre: of the traced disc by the disc's plane,
//    else of the hole's middle. It stops holding for a body as it goes through the disc. Nature's would cost the bodies'
//    depth in the composite, a sampler more than its sixteen, against the disc's own at every crossing of its ray.
// 3. No body is drawn that the camera's own plane cuts, none in the picture of the camera that falls into the hole, and
//    the sheet, a diagram, is laid over them all. It stops holding with the camera within a body's radius of it, and
//    through a Descent. Nature's would cost a ball cut by that plane before it is seen, and a solve of the falling
//    camera's rays for each point of the lattice.

import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put3, put4, rowUniforms, setUniform2f } from './gl_uniforms'
import { SYSTEM_IMAGES, SYSTEM_NEAR, type SystemFrame } from './system_light'
import { SYSTEM_BODY_ROWS, systemBodyFragmentShaderSource, systemBodyVertexShaderSource, systemWipeFragmentShaderSource } from './system_shaders'
import { ORDER_ROWS, QUAD_VERTEX_COUNT, fadeVertexShaderSource, particleFragmentShaderSource, particleOrderedVertexShaderSource } from './stroke_shaders'
import { TEXTURE_UNITS } from './texture_units'
import { SHADOW_RADII } from './units'
import type { StepSettings } from './particle_simulation'

const NAMES = ['body', 'wipe', 'stroke'] as const
type SystemProgram = typeof NAMES[number]
export type SystemPrograms = Record<SystemProgram, ProgramBuild | null>

/** Hands the passes' programs to the driver: the bodies', the one that wipes the trails behind them, and the field's strokes under their depth */
export function startSystemPrograms (gl: WebGL2RenderingContext): SystemPrograms {
  const { position, segment, style, color, secondLight, heat, fieldPlace, fieldDrift, fieldLightLeft } = ATTRIBUTE_LOCATIONS
  return {
    body: startProgram(gl, systemBodyVertexShaderSource, systemBodyFragmentShaderSource, {}),
    wipe: startProgram(gl, fadeVertexShaderSource, systemWipeFragmentShaderSource, { a_position: position }),
    stroke: startProgram(gl, particleOrderedVertexShaderSource, particleFragmentShaderSource, {
      a_position: position, a_segment: segment, a_style: style, a_color: color, a_secondLight: secondLight, a_heat: heat, a_place: fieldPlace,
      a_drift: fieldDrift, a_lightLeft: fieldLightLeft
    })
  }
}

// How finely a body is cut, by its size on the picture, pixels: half planes round it and points along each. The finest
// draws the ring of a body behind the hole with corners under a tenth of a pixel off it at 1080p
const LATTICES = [[20, 8], [40, 16], [80, 32], [144, 56]] as const
const LATTICE_SIZES = [10, 60, 250]

/** How the layers are seen: the picture's size, device pixels a CSS pixel, and the zoom they are drawn at */
export interface SystemView {
  width: number
  height: number
  ratio: number
  zoom: number
  zoomX: number
  zoomY: number
}

/** The textures the frame's strokes and lines are laid into and the trails they join, behind the holes and in front of them */
export interface SystemLayers {
  trails: WebGLTexture | null
  frontTrails: WebGLTexture | null
  fresh: WebGLTexture | null
  freshFront: WebGLTexture | null
  lines: WebGLTexture | null
  frontLines: WebGLTexture | null
}

function createSystemPass (gl: WebGL2RenderingContext, builds: SystemPrograms, layers: SystemLayers) {
  const programs = Object.fromEntries(NAMES.map(name => [name, finishProgram(gl, builds[name])])) as Record<SystemProgram, WebGLProgram>
  if (NAMES.some(name => !programs[name])) {
    for (const name of NAMES) gl.deleteProgram(programs[name])
    return null
  }
  const { body, wipe, stroke } = programs
  const u = {
    ...rowUniforms(gl, body, SYSTEM_BODY_ROWS),
    resolution: getUniform(gl, body, 'u_resolution'),
    turn: gl.getUniformLocation(body, 'u_bodyTurn'),
    others: gl.getUniformLocation(body, 'u_bodyOthers'),
    shine: gl.getUniformLocation(body, 'u_bodyShine'),
    spots: gl.getUniformLocation(body, 'u_bodySpots'),
    count: gl.getUniformLocation(body, 'u_bodyCount'),
    shades: gl.getUniformLocation(body, 'u_bodyShades')
  }
  gl.useProgram(body)
  gl.uniform1i(gl.getUniformLocation(body, 'u_behindShape'), TEXTURE_UNITS.shadowShape)
  gl.uniform1i(gl.getUniformLocation(body, 'u_rayImage'), TEXTURE_UNITS.rayImage)
  gl.uniform1i(gl.getUniformLocation(body, 'u_lightTime'), TEXTURE_UNITS.lightTime)
  gl.useProgram(wipe)
  gl.uniform1i(gl.getUniformLocation(wipe, 'u_systemLayer'), TEXTURE_UNITS.systemLayer)

  // Each lattice's two triangles a cell, one after another in one buffer; its points are counted by gl_VertexID alone
  const lattice = gl.createVertexArray()
  const corners = gl.createBuffer()
  const starts: number[] = []
  {
    const index: number[] = []
    for (const [around, along] of LATTICES) {
      starts.push(index.length)
      for (let i = 0; i < around; i++) {
        for (let j = 0; j < along; j++) {
          const at = i * (along + 1) + j
          index.push(at, at + 1, at + along + 1, at + along + 1, at + 1, at + along + 2)
        }
      }
    }
    gl.bindVertexArray(lattice)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, corners)
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW)
    gl.bindVertexArray(null)
  }

  // The bodies' layer: light in half floats, which a hot star's face needs, and the pixel's share covered
  const layer = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.systemLayer)
  gl.bindTexture(gl.TEXTURE_2D, layer)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  const depth = gl.createRenderbuffer()
  const framed = (textures: (WebGLTexture | null)[]) => {
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    textures.forEach((texture, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, texture, 0))
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, depth)
    gl.drawBuffers(textures.map((_, k) => gl.COLOR_ATTACHMENT0 + k))
    return framebuffer
  }
  let bodiesBuffer: WebGLFramebuffer | null = null
  let strokesBuffer: WebGLFramebuffer | null = null
  let linesBuffer: WebGLFramebuffer | null = null
  let trailsBuffer: WebGLFramebuffer | null = null
  let width = 0
  let height = 0

  // Gives the layer and its depth the picture's size; whether they were made anew
  function resize (wide: number, high: number) {
    if (wide === width && high === height) return false
    width = wide
    height = high
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.systemLayer)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth)
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, width, height)
    gl.bindRenderbuffer(gl.RENDERBUFFER, null)
    if (!bodiesBuffer) {
      bodiesBuffer = framed([layer])
      strokesBuffer = framed([layers.fresh, layers.freshFront])
      linesBuffer = framed([layers.lines, layers.frontLines])
      trailsBuffer = framed([layers.trails, layers.frontTrails])
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    return true
  }

  const dark = new Float32Array(4)
  const farthest = new Float32Array([1])
  const none = new Int32Array(1)

  // The bodies as the frame lays them, the second images first, being behind all, then the primaries, farthest first.
  // Leaves the depth of what is nearest, blending as it found it and the screen bound
  function draw (frame: SystemFrame, step: StepSettings, spins: ArrayLike<number>, view: SystemView) {
    const { ratio, zoom } = view
    const scale = ratio * zoom
    const x = view.zoomX * ratio
    const y = view.zoomY * ratio
    gl.bindFramebuffer(gl.FRAMEBUFFER, bodiesBuffer)
    gl.viewport(0, 0, width, height)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(true)
    gl.clearBufferfv(gl.COLOR, 0, dark)
    gl.clearBufferfv(gl.DEPTH, 0, farthest)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.useProgram(body)
    gl.bindVertexArray(lattice)
    setUniform2f(gl, u.resolution, width, height)
    const { unit } = frame
    put4(gl, u.bodyEye,
      'vanish.x', x + (step.vanishX * ratio - x) * zoom, 'vanish.y', y + (step.vanishY * ratio - y) * zoom, 'focal', step.focal * scale, 'rayImage', step.rayImage)
    const main = step.holeSeen > 0
    const second = step.companionSeen > 0
    put4(gl, u.bodyMain,
      'centre.x', main ? x + (step.holeX * ratio - x) * zoom : 0, 'centre.y', main ? y + (step.holeY * ratio - y) * zoom : 0,
      'radius', main ? step.holeSeen * scale : 0, 'away', main ? step.holeFront / unit : 0)
    put4(gl, u.bodySecond,
      'centre.x', second ? x + (step.companionX * ratio - x) * zoom : 0, 'centre.y', second ? y + (step.companionY * ratio - y) * zoom : 0,
      'radius', second ? step.companionSeen * scale : 0, 'away', second ? step.companionFront / unit : 0)
    put4(gl, u.bodyMainSpin, 'axis.x', spins[0], 'axis.y', spins[1], 'axis.z', spins[2], 'chi', spins[3])
    put4(gl, u.bodySecondSpin, 'axis.x', spins[4], 'axis.y', spins[5], 'axis.z', spins[6], 'chi', spins[7])
    put4(gl, u.bodyLens, 'mass', step.lensMass, 'growth', step.lensGrowth, 'shared', frame.shared, 'near', SYSTEM_NEAR * frame.shared)
    put4(gl, u.bodyShape, 'mainSpins', step.spinShape, 'mainTurn', step.spinTurn, 'secondSpins', step.companionSpinShape, 'secondTurn', step.companionSpinTurn)
    put4(gl, u.bodyMainBent, 'middle', step.bentMiddle, 'level', step.bentLevel, 'slope', step.bentSlope, 'curve', step.bentCurve)
    put4(gl, u.bodySecondBent,
      'middle', step.companionBentMiddle, 'level', step.companionBentLevel, 'slope', step.companionBentSlope, 'curve', step.companionBentCurve)
    put2(gl, u.bodyBentRoom, 'main', step.bentRoom, 'second', step.companionBentRoom)
    gl.uniform1i(u.count, frame.shown)
    for (let m = SYSTEM_IMAGES - 1; m >= 0; m--) {
      const image = frame.images[m]
      for (let k = 0; k < image.count; k++) {
        const i = image.order[k]
        const place = image.place[i]
        const speed = image.speed[i]
        const motion = image.motion[i]
        const observer = image.observer[i]
        const well = image.well[i]
        const ground = frame.ground[i]
        const face = frame.face[i]
        put4(gl, u.bodyAt, 'place.x', place[0], 'place.y', place[1], 'place.z', place[2], 'radius', place[3])
        put4(gl, u.bodyGoes, 'speed.x', speed[0], 'speed.y', speed[1], 'speed.z', speed[2], 'delay', speed[3])
        put4(gl, u.bodyMotion, 'own.x', motion[0], 'own.y', motion[1], 'own.z', motion[2], 'shift', motion[3])
        put4(gl, u.bodyObserver, 'turn.x', observer[0], 'turn.y', observer[1], 'turn.z', observer[2], 'doppler', observer[3])
        put3(gl, u.bodyWell, 'deep', well[0], 'reach', well[1], 'surface', well[2])
        put4(gl, u.bodyGround, 'colour.r', ground[0], 'colour.g', ground[1], 'colour.b', ground[2], 'heat', ground[3])
        put4(gl, u.bodyFace, 'light', face[0], 'seed', face[1], 'moon', face[2], 'wet', face[3])
        put4(gl, u.bodyLook, 'fill', frame.fill, 'detail', frame.detail, 'beam', step.particleBeam, 'behind', image.behind[i])
        gl.uniform3fv(u.turn, image.turned[i])
        if (ground[3] > 0) {
          gl.uniform4fv(u.spots, frame.spots[i])
        } else {
          gl.uniform4fv(u.others, image.others[i])
          gl.uniform2fv(u.shine, image.shine[i])
          gl.uniform1i(u.shades, image.shades[i])
        }
        let cut = 0
        while (cut < LATTICE_SIZES.length && image.size[i] * scale > LATTICE_SIZES[cut]) cut++
        const [around, along] = LATTICES[cut]
        put3(gl, u.bodyLattice, 'around', around, 'along', along, 'second', m)
        gl.drawElements(gl.TRIANGLES, 6 * around * along, gl.UNSIGNED_SHORT, 2 * starts[cut])
      }
    }
    gl.bindVertexArray(null)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.depthMask(false)
    gl.disable(gl.DEPTH_TEST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // Marks the pixels that were a body's as the last frame left the layer ("held": it drew a system), before this one's
  // bodies are drawn: the trails there hold only what passed before a body
  function markHeld (held: boolean) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, trailsBuffer)
    gl.viewport(0, 0, width, height)
    gl.clearBufferiv(gl.STENCIL, 0, none)
    if (!held) return
    gl.useProgram(wipe)
    gl.enable(gl.STENCIL_TEST)
    gl.stencilFunc(gl.ALWAYS, 1, 1)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE)
    gl.colorMask(false, false, false, false)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.colorMask(true, true, true, true)
    gl.disable(gl.STENCIL_TEST)
  }

  // Takes what the trails hold where a body has come to stand; leaves the trails' own framebuffer to its caller
  function wipeTrails () {
    gl.bindFramebuffer(gl.FRAMEBUFFER, trailsBuffer)
    gl.useProgram(wipe)
    gl.enable(gl.STENCIL_TEST)
    gl.stencilFunc(gl.EQUAL, 0, 1)
    gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP)
    // Their light, not their alpha
    gl.blendFuncSeparate(gl.ONE, gl.ZERO, gl.ZERO, gl.ONE)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.disable(gl.STENCIL_TEST)
  }

  function dispose () {
    for (const name of NAMES) gl.deleteProgram(programs[name])
    for (const framebuffer of [bodiesBuffer, strokesBuffer, linesBuffer, trailsBuffer]) gl.deleteFramebuffer(framebuffer)
    gl.deleteTexture(layer)
    gl.deleteRenderbuffer(depth)
    gl.deleteBuffer(corners)
    gl.deleteVertexArray(lattice)
  }

  return {
    stroke, resize, draw, markHeld, wipeTrails, dispose,
    strokes: () => strokesBuffer,
    lines: () => linesBuffer
  }
}

type SystemPass = NonNullable<ReturnType<typeof createSystemPass>>

/** The system's hand in the renderer: its programs, its passes, and the framebuffers that lay strokes and lines under its bodies' depth */
export function createSystemHand (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null, layers: SystemLayers) {
  let builds: SystemPrograms | null = null
  let pass: SystemPass | null = null
  let failed = false
  let shown = false
  // What the bodies last drawn bend the sky by (SystemFrame.lens)
  let lens: Float32Array | null = null
  // Whether the layer holds the bodies of the frame before
  let held = false

  function start () {
    if (!builds && !pass && !failed) builds = startSystemPrograms(gl)
  }

  function waiting () {
    let left = 0
    if (builds) for (const name of NAMES) if (!programDone(gl, builds[name], parallel)) left++
    return left
  }

  return {
    /** Whether the last stepped frame drew a system: its strokes and lines lie under its bodies' depth, its layer is read */
    get shown () { return shown },
    get lens () { return lens },
    start,
    waiting,
    /** Whether a system can be drawn: true where there is none; false while the driver still compiles its programs, so it is left out of the frame */
    ready (frame: SystemFrame, whole: boolean) {
      if (!(frame.shown > 0) || failed) return true
      if (pass) return true
      const started = !builds
      start()
      if (!builds || (!whole && (started || waiting() > 0))) return false
      pass = createSystemPass(gl, builds, layers)
      builds = null
      failed = !pass
      return true
    },
    /** Whether a frame's bodies are drawn: there are any, and the programs stand */
    draws (frame: SystemFrame) { return pass !== null && frame.shown > 0 },
    /** Draws the frame's bodies, where there are any and the programs stand; whether it did is `shown`. `stepped`: strokes are to join the trails after it */
    draw (frame: SystemFrame, step: StepSettings, spins: ArrayLike<number>, view: SystemView, stepped: boolean) {
      shown = pass !== null && frame.shown > 0
      lens = frame.lens
      if (!pass || !shown) {
        held = false
        return
      }
      if (pass.resize(view.width, view.height)) held = false
      if (stepped) pass.markHeld(held)
      pass.draw(frame, step, spins, view)
      held = true
    },
    /** The program the field's strokes are stamped with under the bodies' depth */
    get stroke () { return pass?.stroke ?? null },
    get strokes () { return pass?.strokes() ?? null },
    get lines () { return pass?.lines() ?? null },
    wipeTrails () { pass?.wipeTrails() },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of NAMES) dropProgram(gl, builds[name])
    }
  }
}

/** The nearest the camera sees, in the step's measure of a distance (CSS pixels at the pivot's depth), which rayOrder counts from */
export const systemNear = (step: StepSettings) => SYSTEM_NEAR * step.focal

/** Sends the strokes' program the pose, the holes and the speeds that say how far off each particle stood (particleOrderedVertexShaderSource): `pose` as cameraPose lays it */
export function sendStrokeOrder (gl: WebGL2RenderingContext, u: StrokeOrder, pose: ArrayLike<number>, step: StepSettings) {
  const unit = step.holeDepth / step.focal
  const front = step.holeSeen > 0
  const second = step.companionSeen > 0
  put4(gl, u.orderRight, 'turn.x', pose[0], 'turn.y', pose[1], 'turn.z', pose[2], 'move', pose[9])
  put4(gl, u.orderDown, 'turn.x', pose[3], 'turn.y', pose[4], 'turn.z', pose[5], 'move', pose[10])
  put4(gl, u.orderAhead, 'turn.x', pose[6], 'turn.y', pose[7], 'turn.z', pose[8], 'move', pose[11])
  put4(gl, u.orderHole,
    'place.x', front ? (step.holeX - step.vanishX) * step.holeFront / step.focal * unit : 0, 'place.y', front ? (step.holeY - step.vanishY) * step.holeFront / step.focal * unit : 0,
    'place.z', front ? step.holeFront * unit : step.holeDepth, 'size', front ? step.holeRadius * step.holeMass * unit / SHADOW_RADII : 0)
  put4(gl, u.orderSecond,
    'place.x', second ? (step.companionX - step.vanishX) * step.companionFront / step.focal * unit : 0, 'place.y', second ? (step.companionY - step.vanishY) * step.companionFront / step.focal * unit : 0,
    'place.z', second ? step.companionFront * unit : 0, 'size', second ? step.companionRadius * unit / SHADOW_RADII : 0)
  put4(gl, u.orderPivot, 'depth', step.holeDepth, 'near', SYSTEM_NEAR * step.holeDepth, 'flight', step.gravityInertia > 0 ? 0 : step.speed, 'light', step.light * unit)
  put3(gl, u.orderSide, 'before', step.frontAway > 0 ? 0 : 1, 'pull', step.gravityStrength, 'growth', step.expansion)
}
type StrokeOrder = ReturnType<typeof strokeOrderUniforms>
export const strokeOrderUniforms = (gl: WebGL2RenderingContext, program: WebGLProgram) => rowUniforms(gl, program, ORDER_ROWS)
