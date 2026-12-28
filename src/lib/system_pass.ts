// A star system's passes on the card (system_light.ts, system_shaders.ts): each frame its bodies into a layer of their
// own, their light and the share of a pixel they cover, with a depth beside it; the field's strokes and the lines are then
// laid under that depth, so what stands behind a body is not laid and what stands before it is. The trails keep no depth:
// where a body comes to stand they are wiped before the frame's strokes join them, and from then on they hold there only
// what passed before it. The composite lays the layer under the light in front of the holes (SYSTEM_NEAR_MAIN).
//
// While a system is drawn every stroke and line of a scene with no hole goes to the layers in front, which the composite
// lays over the bodies.
//
// A neutron star's radio beams are laid into the bodies' layer once every body is drawn: each pixel's light up to the nearest body
// or shadow in its ray's way, so a beam passes before one body and behind another (beamsFragmentShaderSource). Where a pixel holds
// no body they join the side of the centre most of their light there comes from, the beams of several stars all the near one.
// A neighbour star and its gas are another pass's (donor_pass.ts): here its ground goes into the bodies' depth and takes the light of those behind it, and where it feeds a
// body of the list, not what stands at the centre, that pass lays the pair over the bodies' layer once they are drawn (openGas).
//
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
import { getUniform, put2, put3, put4, rowUniforms, setUniform1f, setUniform2f, setUniform3f } from './gl_uniforms'
import { MOTION_ROWS } from './camera_motion'
import { FACE_DONOR, FACE_NEUTRON, FACE_PLAIN, FACE_PLANET, FACE_SUN, SYSTEM_IMAGES, SYSTEM_NEAR, type SystemFrame } from './system_light'
import type { DonorLaid } from './donor'
import { GROUND_ROWS, groundFragmentShaderSource, groundVertexShaderSource } from './donor_ground'
import { NEUTRON_ROWS, LEAN_VECTORS, beamsFragmentShaderSource, neutronFragmentShaderSource } from './neutron_shaders'
import { PLANET_ROWS, planetFragmentShaderSource } from './planet_shaders'
import type { PlanetLook } from './planet_turn'
import { BEAM_ROWS, beamPixel } from './pulsar_beam'
import type { NeutronLaid } from './star_surface'
import { createSunPass, dropSunPrograms, startSunPrograms, sunWaiting, type SunPass, type SunPrograms, type SunSeen, type SunStage } from './sun_pass'
import { SYSTEM_BODY_ROWS, systemBodyFragmentShaderSource, systemBodyVertexShaderSource, systemWipeFragmentShaderSource } from './system_shaders'
import { ORDER_ROWS, QUAD_VERTEX_COUNT, fadeVertexShaderSource, particleFragmentShaderSource, particleOrderedVertexShaderSource } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'
import { SHADOW_RADII } from './units'
import { STEAD_MAIN, STEAD_SECOND } from './system_motion'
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

/** Hands the program of a neutron star's face to the driver: the bodies' own lattice, a face of its own */
const startNeutronProgram = (gl: WebGL2RenderingContext) => startProgram(gl, systemBodyVertexShaderSource, neutronFragmentShaderSource, {})
/** The program of a mapped planet's face, the same way */
const startPlanetProgram = (gl: WebGL2RenderingContext) => startProgram(gl, systemBodyVertexShaderSource, planetFragmentShaderSource, {})
/** Hands the program of the neutron stars' radio beams to the driver */
const startBeamsProgram = (gl: WebGL2RenderingContext) => startProgram(gl, fadeVertexShaderSource, beamsFragmentShaderSource, { a_position: ATTRIBUTE_LOCATIONS.position })

/** Hands the program of a neighbour star's ground to the driver */
const startGroundProgram = (gl: WebGL2RenderingContext) => startProgram(gl, groundVertexShaderSource, groundFragmentShaderSource, {})

// What every program of a body's face is sent, its tables pointed at
function faceUniforms (gl: WebGL2RenderingContext, program: WebGLProgram) {
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, 'u_behindShape'), TEXTURE_UNITS.shadowShape)
  gl.uniform1i(gl.getUniformLocation(program, 'u_rayImage'), TEXTURE_UNITS.rayImage)
  gl.uniform1i(gl.getUniformLocation(program, 'u_lightTime'), TEXTURE_UNITS.lightTime)
  return { ...rowUniforms(gl, program, SYSTEM_BODY_ROWS), resolution: getUniform(gl, program, 'u_resolution') }
}
type FaceUniforms = ReturnType<typeof faceUniforms>
// And what those of a world's face are: how it is turned, and what lights it (WORLD_LIGHT_GLSL)
function worldUniforms (gl: WebGL2RenderingContext, program: WebGLProgram) {
  return {
    ...faceUniforms(gl, program),
    turn: gl.getUniformLocation(program, 'u_bodyTurn'),
    others: gl.getUniformLocation(program, 'u_bodyOthers'),
    shine: gl.getUniformLocation(program, 'u_bodyShine'),
    count: gl.getUniformLocation(program, 'u_bodyCount'),
    shades: gl.getUniformLocation(program, 'u_bodyShades')
  }
}
type WorldUniforms = ReturnType<typeof worldUniforms>

// How finely a body is cut, by its size on the picture, pixels: half planes round it and points along each. The finest
// draws the ring of a body behind the hole with corners under a tenth of a pixel off it at 1080p
const LATTICES = [[20, 8], [40, 16], [80, 32], [144, 56]] as const
const LATTICE_SIZES = [10, 60, 250]
// The one a neighbour star's ground is cut by
const GROUND_LATTICE = 2

// Whether a frame has a pair laid over the bodies' layer: one that feeds a body of the list
const pairsOver = (frame: SystemFrame) => {
  for (let k = 0; k < frame.donors.count; k++) if (frame.donors.each[k].side !== 0) return true
  return false
}

function cutOf (size: number) {
  let cut = 0
  while (cut < LATTICE_SIZES.length && size > LATTICE_SIZES[cut]) cut++
  return cut
}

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

// What one view of a scene holds of its system (docs/render.md, "A view"): the layer its bodies are drawn into, their depth and
// the side of the centre each is on, the framebuffers over these and over the view's own layers, their size, and what the last
// frame left in them: whether it drew a system, whether the layer holds its bodies, the pairs' gas over them and the colours of the
// Earth's air before them, and what they bend the sky by
export interface SystemSeen {
  layers: SystemLayers
  layer: WebGLTexture | null
  depth: WebGLTexture | null
  side: WebGLTexture | null
  buffers: Record<'bodies' | 'strokes' | 'lines' | 'trails' | 'sided' | 'beams' | 'tint', WebGLFramebuffer | null>
  width: number
  height: number
  shown: boolean
  held: boolean
  gassed: boolean
  tinted: boolean
  // Whether it is the second view
  second: boolean
  lens: Float32Array | null
}
const createSystemSeen = (layers: SystemLayers, second: boolean): SystemSeen => ({
  layers, layer: null, depth: null, side: null, buffers: { bodies: null, strokes: null, lines: null, trails: null, sided: null, beams: null, tint: null },
  width: 0, height: 0, shown: false, held: false, gassed: false, tinted: false, second, lens: null
})

function createSystemPass (gl: WebGL2RenderingContext, builds: SystemPrograms, first: SystemSeen) {
  // The view it draws (take)
  let seen = first
  const programs = Object.fromEntries(NAMES.map(name => [name, finishProgram(gl, builds[name])])) as Record<SystemProgram, WebGLProgram>
  if (NAMES.some(name => !programs[name])) {
    for (const name of NAMES) gl.deleteProgram(programs[name])
    return null
  }
  const { body, wipe, stroke } = programs
  const u = {
    ...worldUniforms(gl, body),
    spots: gl.getUniformLocation(body, 'u_bodySpots')
  }
  // A mapped planet's, once a frame has shown one and the driver has its program
  let planet: ReturnType<typeof planetUniforms> | null = null
  function planetUniforms (program: WebGLProgram) {
    const world = worldUniforms(gl, program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_planetMap'), TEXTURE_UNITS.planetMap)
    return { program, ...world, ...rowUniforms(gl, program, PLANET_ROWS), air: getUniform(gl, program, 'u_planetAir') }
  }
  // A neutron star's, once a frame has shown one and the driver has its program
  let neutron: ReturnType<typeof neutronUniforms> | null = null
  function neutronUniforms (program: WebGLProgram) {
    return {
      program, ...faceUniforms(gl, program), ...rowUniforms(gl, program, NEUTRON_ROWS),
      spin: getUniform(gl, program, 'u_neutronSpin'), magnet: getUniform(gl, program, 'u_neutronMagnet'), lean: gl.getUniformLocation(program, 'u_neutronLean')
    }
  }
  // Their radio beams, once a frame has shown any and the driver has their program
  let beams: ReturnType<typeof beamsUniforms> | null = null
  function beamsUniforms (program: WebGLProgram) {
    const seen = faceUniforms(gl, program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_systemDepth'), ARRAY_UNITS.systemDepth)
    gl.uniform1i(gl.getUniformLocation(program, 'u_systemSide'), ARRAY_UNITS.systemSide)
    return {
      program, ...seen, ...rowUniforms(gl, program, BEAM_ROWS), ...rowUniforms(gl, program, MOTION_ROWS), beaming: getUniform(gl, program, 'u_particleBeam'),
      color: getUniform(gl, program, 'u_beamColor'), spin: getUniform(gl, program, 'u_neutronSpin'), magnet: getUniform(gl, program, 'u_neutronMagnet')
    }
  }
  // A neighbour star's ground, once a frame has shown one and the driver has its program
  let ground: ReturnType<typeof groundUniforms> | null = null
  function groundUniforms (program: WebGLProgram) {
    return {
      program, ...faceUniforms(gl, program), ...rowUniforms(gl, program, GROUND_ROWS),
      toward: getUniform(gl, program, 'u_dnToward'), aside: getUniform(gl, program, 'u_dnAside'), orbit: getUniform(gl, program, 'u_dnOrbit')
    }
  }
  // The near stars' passes, once a frame has shown one and the driver has their programs
  let sun: SunPass | null = null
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
  function makeLayer () {
    const layer = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.systemLayer)
    gl.bindTexture(gl.TEXTURE_2D, layer)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return layer
  }
  // Its depth, which the beams read, and the side of the centre each body is on (u_systemSide), made by the first frame with beams
  const arrayed = (unit: number) => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.NEAREST)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return texture
  }
  const framed = (textures: (WebGLTexture | null)[], deep = true) => {
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    textures.forEach((texture, k) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, gl.TEXTURE_2D, texture, 0))
    if (deep) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, seen.depth, 0, 0)
    gl.drawBuffers(textures.map((_, k) => gl.COLOR_ATTACHMENT0 + k))
    return framebuffer
  }
  let width = 0
  let height = 0
  // Takes up a view, its textures on their units
  function take (view: SystemSeen) {
    seen = view
    width = view.width
    height = view.height
    if (!view.layer) return
    sun?.resize(width, height, view.second)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.systemLayer)
    gl.bindTexture(gl.TEXTURE_2D, view.layer)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.systemDepth)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, view.depth)
    if (view.side) {
      gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.systemSide)
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, view.side)
    }
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // Gives the layer and its depth the picture's size; whether they were made anew
  function resize (wide: number, high: number) {
    if (wide === width && high === height) return false
    seen.width = width = wide
    seen.height = height = high
    if (!seen.layer) {
      seen.layer = makeLayer()
      seen.depth = arrayed(ARRAY_UNITS.systemDepth)
    }
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.systemLayer)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.systemDepth)
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.DEPTH24_STENCIL8, width, height, 1, 0, gl.DEPTH_STENCIL, gl.UNSIGNED_INT_24_8, null)
    if (seen.side) sizeSide()
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    sun?.resize(width, height, seen.second)
    const { layers, buffers } = seen
    if (!buffers.bodies) {
      buffers.bodies = framed([seen.layer])
      buffers.strokes = framed([layers.fresh, layers.freshFront])
      buffers.lines = framed([layers.lines, layers.frontLines])
      buffers.trails = framed([layers.trails, layers.frontTrails])
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    return true
  }

  function sizeSide () {
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.systemSide)
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RG8, width, height, 1, 0, gl.RG, gl.UNSIGNED_BYTE, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }
  function makeSide () {
    if (seen.side) return
    seen.side = arrayed(ARRAY_UNITS.systemSide)
    sizeSide()
    seen.buffers.beams = framed([seen.layer], false)
    seen.buffers.sided = framed([seen.layer])
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, seen.side, 0, 0)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  }

  const dark = new Float32Array(4)
  const farthest = new Float32Array([1])
  const none = new Int32Array(1)

  const leanSent = new Float32Array(4 * LEAN_VECTORS)
  // What the table the neutron stars' program holds was filled for (StarLean)
  let leanDepth = NaN
  let leanTwist = NaN
  let leanTabled = NaN

  // What the camera and the holes are to every face, sent to a program as the frame first draws by it
  function sendSeen (u: FaceUniforms, frame: SystemFrame, step: StepSettings, spins: ArrayLike<number>, view: SystemView) {
    const { ratio, zoom } = view
    const scale = ratio * zoom
    const x = view.zoomX * ratio
    const y = view.zoomY * ratio
    setUniform2f(gl, u.resolution, width, height)
    put4(gl, u.bodyEye,
      'vanish.x', x + (step.vanishX * ratio - x) * zoom, 'vanish.y', y + (step.vanishY * ratio - y) * zoom, 'focal', step.focal * scale, 'rayImage', step.rayImage)
    put4(gl, u.bodyMainSpin, 'axis.x', spins[0], 'axis.y', spins[1], 'axis.z', spins[2], 'chi', spins[3])
    put4(gl, u.bodySecondSpin, 'axis.x', spins[4], 'axis.y', spins[5], 'axis.z', spins[6], 'chi', spins[7])
    put4(gl, u.bodyLens, 'mass', step.lensMass, 'growth', step.lensGrowth, 'shared', frame.shared, 'near', SYSTEM_NEAR * frame.shared)
    put4(gl, u.bodyShape, 'mainSpins', step.spinShape, 'mainTurn', step.spinTurn, 'secondSpins', step.companionSpinShape, 'secondTurn', step.companionSpinTurn)
    put4(gl, u.bodyMainBent, 'middle', step.bentMiddle, 'level', step.bentLevel, 'slope', step.bentSlope, 'curve', step.bentCurve)
    put4(gl, u.bodySecondBent,
      'middle', step.companionBentMiddle, 'level', step.companionBentLevel, 'slope', step.companionBentSlope, 'curve', step.companionBentCurve)
  }

  // The holes whose rays show body `i`: a body in a hole's stead is seen by the other's alone, its own bend being its face's
  function sendHoles (u: FaceUniforms, stead: number, frame: SystemFrame, step: StepSettings, view: SystemView, straight = false) {
    const { ratio, zoom } = view
    const scale = ratio * zoom
    const x = view.zoomX * ratio
    const y = view.zoomY * ratio
    const main = !straight && step.holeSeen > 0 && stead !== STEAD_MAIN
    const second = !straight && step.companionSeen > 0 && stead !== STEAD_SECOND
    put4(gl, u.bodyMain,
      'centre.x', main ? x + (step.holeX * ratio - x) * zoom : 0, 'centre.y', main ? y + (step.holeY * ratio - y) * zoom : 0,
      'radius', main ? step.holeSeen * scale : 0, 'away', main ? step.holeFront / frame.unit : 0)
    put4(gl, u.bodySecond,
      'centre.x', second ? x + (step.companionX * ratio - x) * zoom : 0, 'centre.y', second ? y + (step.companionY * ratio - y) * zoom : 0,
      'radius', second ? step.companionSeen * scale : 0, 'away', second ? step.companionFront / frame.unit : 0)
  }

  // A neutron star's own numbers (star_surface.ts)
  function sendNeutron (u: NonNullable<typeof neutron>, face: NeutronLaid) {
    put3(gl, u.neutronHeat, 'kelvin', face.neutronKelvin, 'chi', face.neutronChi, 'scale', face.neutronScale)
    put3(gl, u.neutronSpot, 'inside', face.neutronSpotInside, 'outside', face.neutronSpotOutside, 'heat', face.neutronSpotHeat)
    put3(gl, u.neutronFace, 'speed', face.neutronSpeed, 'doppler', face.neutronDoppler, 'darkening', face.neutronDarkening)
    put4(gl, u.neutronBend, 'depth', face.neutronDepth, 'growth', face.neutronGrowth, 'stretch', face.neutronStretch, 'near', face.neutronNear)
    put4(gl, u.neutronCamera, 'reach', face.neutronReach, 'rim', face.neutronRim, 'carry', face.neutronCarry, 'sine', face.neutronSine)
    setUniform3f(gl, u.spin, face.neutronSpin[0], face.neutronSpin[1], face.neutronSpin[2])
    setUniform3f(gl, u.magnet, face.neutronTurn[3], face.neutronTurn[4], face.neutronTurn[5])
    const lean = face.neutronLean
    if (lean.depth === leanDepth && lean.twist === leanTwist && lean.tabled === leanTabled) return
    leanDepth = lean.depth
    leanTwist = lean.twist
    leanTabled = lean.tabled
    leanSent.set(lean.table)
    gl.uniform4fv(u.lean, leanSent)
  }

  function sendPlanet (u: NonNullable<typeof planet>, look: PlanetLook) {
    put4(gl, u.planetSky, 'night', look.night, 'air', look.air, 'from', look.from, 'full', look.full)
    setUniform3f(gl, u.air, look.color[0], look.color[1], look.color[2])
  }
  function sendWorld (u: WorldUniforms, image: SystemFrame['images'][number], i: number) {
    gl.uniform4fv(u.others, image.others[i])
    gl.uniform2fv(u.shine, image.shine[i])
    gl.uniform1i(u.shades, image.shades[i])
  }

  // Body `i` of the image `m`, as every face's program is sent it: its lattice's ball `swell` of its radii
  function sendBody (v: FaceUniforms, frame: SystemFrame, step: StepSettings, view: SystemView, m: number, i: number, swell: number, behind: boolean, cut: number) {
    const image = frame.images[m]
    sendHoles(v, frame.steads[i], frame, step, view, image.straight[i] > 0)
    const place = image.place[i]
    const speed = image.speed[i]
    const motion = image.motion[i]
    const observer = image.observer[i]
    const well = image.well[i]
    const ground = frame.ground[i]
    const face = frame.face[i]
    put4(gl, v.bodyAt, 'place.x', place[0], 'place.y', place[1], 'place.z', place[2], 'radius', place[3] * swell)
    put4(gl, v.bodyGoes, 'speed.x', speed[0], 'speed.y', speed[1], 'speed.z', speed[2], 'delay', speed[3])
    put4(gl, v.bodyMotion, 'own.x', motion[0], 'own.y', motion[1], 'own.z', motion[2], 'shift', motion[3])
    put4(gl, v.bodyObserver, 'turn.x', observer[0], 'turn.y', observer[1], 'turn.z', observer[2], 'doppler', observer[3])
    put4(gl, v.bodyWell, 'deep', well[0], 'reach', well[1], 'surface', well[2], 'over', image.over[i])
    put4(gl, v.bodyGround, 'colour.r', ground[0], 'colour.g', ground[1], 'colour.b', ground[2], 'heat', ground[3])
    put4(gl, v.bodyFace, 'light', face[0], 'seed', face[1], 'moon', face[2], 'wet', face[3])
    put4(gl, v.bodyLook, 'fill', frame.fill, 'detail', frame.detail, 'beam', step.particleBeam, 'behind', behind ? 1 : 0)
    const [around, along] = LATTICES[cut]
    put3(gl, v.bodyBentRoom, 'main', step.bentRoom, 'second', step.companionBentRoom, 'flat', swell > 1 ? 1 : 0)
    put4(gl, v.bodyLattice, 'around', around, 'along', along, 'second', m, 'stead', frame.steads[i] < 0 ? 1 : 0)
  }
  function drawLattice (cut: number) {
    gl.drawElements(gl.TRIANGLES, 6 * LATTICES[cut][0] * LATTICES[cut][1], gl.UNSIGNED_SHORT, 2 * starts[cut])
  }

  // What the near stars' passes draw a body by: the one the loop below is at
  const at = { frame: null as SystemFrame | null, step: null as StepSettings | null, spins: null as ArrayLike<number> | null, view: null as SystemView | null, m: 0, i: 0 }
  const sunSeen: SunSeen = { radius: 1, turned: new Float32Array(9), bare: 1, behind: false, veils: false, room: 1 }
  const stage: SunStage<FaceUniforms> = {
    target: null,
    uniforms: program => faceUniforms(gl, program),
    send (v, swell, behind, deep) {
      sendSeen(v, at.frame!, at.step!, at.spins!, at.view!)
      sendBody(v, at.frame!, at.step!, at.view!, at.m, at.i, swell, behind, cutAt(swell, deep))
    },
    lattice (swell, deep) {
      gl.bindVertexArray(lattice)
      drawLattice(cutAt(swell, deep))
      gl.bindVertexArray(null)
    }
  }
  // Straight rays are whole on the coarsest lattice, whose fewer edges the card shades twice; the depth is not, which runs evenly
  // over a triangle
  function cutAt (swell: number, deep: boolean) {
    const image = at.frame!.images[at.m]
    return image.straight[at.i] > 0 && !deep ? 0 : cutOf(image.size[at.i] * swell * at.view!.ratio * at.view!.zoom)
  }

  // The bodies as the frame lays them, the second images first, being behind all, then the primaries, farthest first.
  // Leaves the depth of what is nearest, blending as it found it and the screen bound
  function draw (frame: SystemFrame, step: StepSettings, spins: ArrayLike<number>, view: SystemView) {
    const scale = view.ratio * view.zoom
    const beaming = beams !== null && frame.beaming > 0
    // (a pair laid over the bodies reads the side of each as the beams do)
    const sided = beaming || pairsOver(frame)
    seen.gassed = seen.tinted = false
    if (sided) makeSide()
    stage.target = sided ? seen.buffers.sided : seen.buffers.bodies
    at.frame = frame
    at.step = step
    at.spins = spins
    at.view = view
    gl.bindFramebuffer(gl.FRAMEBUFFER, stage.target)
    gl.viewport(0, 0, width, height)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(true)
    gl.clearBufferfv(gl.COLOR, 0, dark)
    if (sided) gl.clearBufferfv(gl.COLOR, 1, dark)
    gl.clearBufferfv(gl.DEPTH, 0, farthest)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(lattice)
    gl.useProgram(body)
    sendSeen(u, frame, step, spins, view)
    gl.uniform1i(u.count, frame.shown)
    let using: WebGLProgram | null = body
    let neutronSeen = false
    let planetSeen = false
    for (let m = SYSTEM_IMAGES - 1; m >= 0; m--) {
      const image = frame.images[m]
      for (let k = 0; k < image.count; k++) {
        const i = image.order[k]
        if (frame.faces[i] === FACE_DONOR) {
          if (m > 0 || !ground) continue
          for (let pair = 0; pair < frame.donors.count; pair++) if (frame.donors.each[pair].body === i) drawGround(frame, frame.donors.each[pair], step, spins, view)
          using = ground.program
          continue
        }
        if (frame.faces[i] === FACE_SUN) {
          if (!sun) continue
          at.m = m
          at.i = i
          sunSeen.radius = Math.max(image.place[i][3] * step.focal * scale / Math.abs(image.place[i][2]), 0.000001)
          sunSeen.turned = image.turned[i]
          sunSeen.bare = image.bare[i]
          sunSeen.behind = image.behind[i] > 0
          sunSeen.veils = image.veils[i] > 0
          sunSeen.room = image.room[i]
          gl.bindVertexArray(null)
          sun.draw(frame.sun, sunSeen)
          gl.bindVertexArray(lattice)
          using = null
          continue
        }
        const own = frame.faces[i] === FACE_NEUTRON ? neutron : null
        const world = frame.faces[i] === FACE_PLANET ? planet : null
        // (one whose program the driver still compiles is left out: ready)
        if (!own && !world && frame.faces[i] !== FACE_PLAIN) continue
        const v: FaceUniforms = own ?? world ?? u
        const program = own ? own.program : world ? world.program : body
        if (program !== using) {
          gl.useProgram(program)
          using = program
        }
        if (own && !neutronSeen) {
          sendSeen(own, frame, step, spins, view)
          neutronSeen = true
        }
        if (world && !planetSeen) {
          sendSeen(world, frame, step, spins, view)
          sendPlanet(world, frame.planet)
          gl.uniform1i(world.count, frame.shown)
          planetSeen = true
        }
        const cut = cutOf(image.size[i] * scale)
        sendBody(v, frame, step, view, m, i, 1, image.behind[i] > 0, cut)
        if (own) sendNeutron(own, image.neutron[i])
        else if (world) {
          gl.uniform3fv(world.turn, image.turned[i])
          sendWorld(world, image, i)
        } else {
          gl.uniform3fv(u.turn, image.turned[i])
          if (frame.ground[i][3] > 0) gl.uniform4fv(u.spots, frame.spots[i])
          else sendWorld(u, image, i)
        }
        drawLattice(cut)
      }
    }
    gl.bindVertexArray(null)
    gl.depthMask(false)
    gl.disable(gl.DEPTH_TEST)
    if (beaming) drawBeams(frame, step, spins, view)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // A neighbour star's ground among the bodies, by the lattice they are cut by: its depth, and nothing of what lies behind it
  function drawGround (frame: SystemFrame, laid: DonorLaid, step: StepSettings, spins: ArrayLike<number>, view: SystemView) {
    if (!ground) return
    const { turn, fed, apart, frame: shape } = laid
    gl.useProgram(ground.program)
    sendSeen(ground, frame, step, spins, view)
    sendHoles(ground, 0, frame, step, view)
    put4(gl, ground.bodyAt,
      'place.x', (fed[0] + turn[0]) * apart, 'place.y', (fed[1] + turn[1]) * apart, 'place.z', (fed[2] + turn[2]) * apart, 'radius', 0)
    put4(gl, ground.dnPair, 'share', shape.share, 'first', shape.first, 'level', shape.level, 'apart', apart)
    setUniform3f(gl, ground.toward, turn[0], turn[1], turn[2])
    setUniform3f(gl, ground.aside, turn[3], turn[4], turn[5])
    setUniform3f(gl, ground.orbit, turn[6], turn[7], turn[8])
    const [around, along] = LATTICES[GROUND_LATTICE]
    put4(gl, ground.bodyLattice, 'around', around, 'along', along, 'second', 0, 'stead', 0)
    // It takes what the farther bodies, drawn before it, have laid there
    gl.disable(gl.BLEND)
    gl.drawElements(gl.TRIANGLES, 6 * around * along, gl.UNSIGNED_SHORT, 2 * starts[GROUND_LATTICE])
    gl.enable(gl.BLEND)
  }

  // The radio beams of each neutron star of the first image, over the whole picture, each added to the bodies' layer
  function drawBeams (frame: SystemFrame, step: StepSettings, spins: ArrayLike<number>, view: SystemView) {
    if (!beams) return
    const image = frame.images[0]
    gl.bindFramebuffer(gl.FRAMEBUFFER, seen.buffers.beams)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.useProgram(beams.program)
    sendSeen(beams, frame, step, spins, view)
    setUniform1f(gl, beams.beaming, step.particleBeam)
    put4(gl, beams.cameraMotion, 'way.x', frame.motion[0], 'way.y', frame.motion[1], 'way.z', frame.motion[2], 'rest', frame.motion[3])
    setUniform3f(gl, beams.color, frame.beamColor[0], frame.beamColor[1], frame.beamColor[2])
    // Beams of several stars add where they cross, so all of them join one side: before the centre
    const parts = frame.beaming > 1 ? 0 : 1
    put4(gl, beams.beamParts, 'way.x', parts * frame.parts[0], 'way.y', parts * frame.parts[1], 'way.z', parts * frame.parts[2], 'past', parts > 0 ? frame.parts[3] : 1)
    put2(gl, beams.beamNear, 'near', SYSTEM_NEAR * frame.shared, 'round', frame.round)
    for (let k = 0; k < image.count; k++) {
      const i = image.order[k]
      const laid = frame.beams[i]
      if (frame.faces[i] !== FACE_NEUTRON || !(laid.beamLight > 0)) continue
      const { beamShape: shape } = laid
      const face = image.neutron[i]
      const place = image.place[i]
      sendHoles(beams, frame.steads[i], frame, step, view)
      put4(gl, beams.beam, 'light', laid.beamLight, 'lag', shape.lag, 'height', shape.height, 'reach', laid.beamReach)
      put4(gl, beams.beamEdge, 'cos', shape.cos, 'sin', shape.sin, 'bend', shape.bend, 'open', shape.open)
      put2(gl, beams.beamStar, 'well', shape.well, 'camera', laid.beamCamera)
      put4(gl, beams.beamSight,
        'depth', face.neutronDepth, 'carry', face.neutronCarry, 'climb', step.cameraClimb, 'pixel', beamPixel(laid.beamCamera, step.focal * view.ratio * view.zoom))
      put4(gl, beams.beamAt,
        'place.x', place[0], 'place.y', place[1], 'place.z', place[2], 'radius', Math.sqrt(place[0] * place[0] + place[1] * place[1] + place[2] * place[2]) / laid.beamCamera)
      setUniform3f(gl, beams.spin, face.neutronSpin[0], face.neutronSpin[1], face.neutronSpin[2])
      setUniform3f(gl, beams.magnet, face.neutronTurn[3], face.neutronTurn[4], face.neutronTurn[5])
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
  }

  // Marks the pixels that were a body's as the last frame left the layer ("held": it drew a system), before this one's
  // bodies are drawn: the trails there hold only what passed before a body
  function markHeld (held: boolean) {
    gl.bindFramebuffer(gl.FRAMEBUFFER, seen.buffers.trails)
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
    gl.bindFramebuffer(gl.FRAMEBUFFER, seen.buffers.trails)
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
    if (neutron) gl.deleteProgram(neutron.program)
    if (beams) gl.deleteProgram(beams.program)
    if (ground) gl.deleteProgram(ground.program)
    if (planet) gl.deleteProgram(planet.program)
    sun?.dispose()
    gl.deleteBuffer(corners)
    gl.deleteVertexArray(lattice)
  }

  return {
    stroke, take, resize, draw, markHeld, wipeTrails, dispose,
    setNeutron: (program: WebGLProgram) => { neutron = neutronUniforms(program) },
    setBeams: (program: WebGLProgram) => { beams = beamsUniforms(program) },
    setGround: (program: WebGLProgram) => { ground = groundUniforms(program) },
    // Binds the bodies' layer to be multiplied by what the Earth's air leaves of their light; false where it has been
    openTint () {
      if (seen.tinted || width === 0) return false
      seen.tinted = true
      seen.buffers.tint ??= framed([seen.layer], false)
      gl.bindFramebuffer(gl.FRAMEBUFFER, seen.buffers.tint)
      gl.viewport(0, 0, width, height)
      gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE)
      return true
    },
    // Binds the bodies' layer for the pairs that go over it, blending over what it holds; false where they lie there already, the bodies not
    // drawn anew since
    openGas () {
      if (seen.gassed || !seen.buffers.beams) return false
      seen.gassed = true
      gl.bindFramebuffer(gl.FRAMEBUFFER, seen.buffers.beams)
      gl.viewport(0, 0, width, height)
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      return true
    },
    setPlanet: (program: WebGLProgram) => { planet = planetUniforms(program) },
    /** Takes the near stars' programs; whether they build */
    setSun (built: SunPrograms) {
      sun = createSunPass(gl, built, stage)
      if (width > 0) sun?.resize(width, height, seen.second)
      return sun !== null
    }
  }
}

type SystemPass = NonNullable<ReturnType<typeof createSystemPass>>

/** The system's hand in the renderer: its programs, its passes, and the framebuffers that lay strokes and lines under its bodies' depth;
 *  `layers` those of the first view */
export function createSystemHand (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null, layers: SystemLayers) {
  let builds: SystemPrograms | null = null
  let pass: SystemPass | null = null
  let failed = false
  // The programs of a neutron star's face, of its beams, of a planet's face and of a neighbour star's ground: each started by the first frame that shows one
  const looks = {
    neutron: { start: startNeutronProgram, build: null as ProgramBuild | null, stands: false, failed: false },
    beams: { start: startBeamsProgram, build: null as ProgramBuild | null, stands: false, failed: false },
    planet: { start: startPlanetProgram, build: null as ProgramBuild | null, stands: false, failed: false },
    ground: { start: startGroundProgram, build: null as ProgramBuild | null, stands: false, failed: false }
  }
  type Look = typeof looks.neutron
  // The near stars' programs, the same way
  const suns = { builds: null as SunPrograms | null, stand: false, failed: false }
  const views = [createSystemSeen(layers, false)]
  const [first] = views
  let seen = first

  function start () {
    if (!builds && !pass && !failed) builds = startSystemPrograms(gl)
  }
  function startLook (look: Look) {
    if (!look.build && !look.stands && !look.failed) look.build = look.start(gl)
  }
  // Whether a look a frame shows is the driver's to finish no more; false while it still compiles
  function lookDone (look: Look, whole: boolean) {
    if (look.stands || look.failed) return true
    const started = !look.build
    startLook(look)
    return whole || (!started && programDone(gl, look.build, parallel))
  }
  function startSun () {
    if (!suns.builds && !suns.stand && !suns.failed) suns.builds = startSunPrograms(gl)
  }
  function sunDone (whole: boolean) {
    if (suns.stand || suns.failed) return true
    const started = !suns.builds
    startSun()
    return whole || (!started && sunWaiting(gl, suns.builds!, parallel) === 0)
  }
  function finishLook (look: Look, set: (program: WebGLProgram) => void) {
    if (!look.build) return
    const program = finishProgram(gl, look.build)
    look.build = null
    if (program) {
      set(program)
      look.stands = true
    } else look.failed = true
  }

  // Whether the programs of the faces a frame shows beside a star's and a world's are the driver's to finish; false while it
  // still compiles one
  function facesDone (frame: SystemFrame, whole: boolean) {
    let shows = false
    let mapped = false
    for (let i = 0; i < frame.shown; i++) {
      if (frame.faces[i] === FACE_NEUTRON) shows = true
      else if (frame.faces[i] === FACE_PLANET) mapped = true
    }
    // (each asked, so that all a frame wants compile at once)
    const beamed = !(frame.beaming > 0) || lookDone(looks.beams, whole)
    const faced = !shows || lookDone(looks.neutron, whole)
    const grounded = frame.donors.count === 0 || lookDone(looks.ground, whole)
    const wrapped = !mapped || lookDone(looks.planet, whole)
    const granulated = !frame.sun.on || sunDone(whole)
    return beamed && faced && grounded && wrapped && granulated
  }
  function finishFaces () {
    if (!pass) return
    finishLook(looks.neutron, pass.setNeutron)
    finishLook(looks.beams, pass.setBeams)
    finishLook(looks.ground, pass.setGround)
    finishLook(looks.planet, pass.setPlanet)
    if (!suns.builds) return
    suns.stand = pass.setSun(suns.builds)
    suns.failed = !suns.stand
    suns.builds = null
  }

  function waiting () {
    let left = 0
    if (builds) for (const name of NAMES) if (!programDone(gl, builds[name], parallel)) left++
    for (const look of Object.values(looks)) if (look.build && !programDone(gl, look.build, parallel)) left++
    if (suns.builds) left += sunWaiting(gl, suns.builds, parallel)
    return left
  }

  return {
    /** Whether the last stepped frame drew a system: its strokes and lines lie under its bodies' depth, its layer is read */
    get shown () { return seen.shown },
    get lens () { return seen.lens },
    first,
    /** Another view of the system, over the layers of that view */
    createView (layers: SystemLayers) {
      views.push(createSystemSeen(layers, true))
      return views[views.length - 1]
    },
    /** Every call from here on is of this view */
    take (view: SystemSeen) {
      seen = view
      pass?.take(view)
    },
    start,
    startNeutron: () => startLook(looks.neutron),
    startBeams: () => startLook(looks.beams),
    startGround: () => startLook(looks.ground),
    /** Binds the bodies' layer for the pairs that go over it; whether they are to be laid (createSystemPass) */
    openGas: () => seen.shown && pass !== null && pass.openGas(),
    /** Binds the bodies' layer for the Earth's air before them; whether it is to be laid (createSystemPass) */
    openTint: () => seen.shown && pass !== null && pass.openTint(),
    startPlanet: () => startLook(looks.planet),
    startSun,
    waiting,
    /** Whether a system can be drawn: true where there is none; false while the driver still compiles its programs, so it is left out of the frame */
    ready (frame: SystemFrame, whole: boolean) {
      if (!(frame.shown > 0) || failed) return true
      const faces = facesDone(frame, whole)
      if (!pass) {
        const started = !builds
        start()
        if (!builds || (!whole && (started || !faces || waiting() > 0))) return false
        pass = createSystemPass(gl, builds, seen)
        builds = null
        failed = !pass
      }
      if (faces) finishFaces()
      return faces
    },
    /** Whether a frame's bodies are drawn: there are any, and the programs stand */
    draws (frame: SystemFrame) { return pass !== null && frame.shown > 0 },
    /** Draws the frame's bodies, where there are any and the programs stand; whether it did is `shown`. `stepped`: strokes are to join the trails after it */
    draw (frame: SystemFrame, step: StepSettings, spins: ArrayLike<number>, view: SystemView, stepped: boolean) {
      seen.shown = pass !== null && frame.shown > 0
      seen.lens = frame.lens
      if (!pass || !seen.shown) {
        seen.held = false
        return
      }
      if (pass.resize(view.width, view.height)) seen.held = false
      if (stepped) pass.markHeld(seen.held)
      pass.draw(frame, step, spins, view)
      seen.held = true
    },
    /** The program the field's strokes are stamped with under the bodies' depth */
    get stroke () { return pass?.stroke ?? null },
    get strokes () { return seen.buffers.strokes },
    get lines () { return seen.buffers.lines },
    wipeTrails () { pass?.wipeTrails() },
    dispose () {
      pass?.dispose()
      for (const { buffers, layer, depth, side } of views) {
        for (const framebuffer of Object.values(buffers)) gl.deleteFramebuffer(framebuffer)
        for (const texture of [layer, depth, side]) gl.deleteTexture(texture)
      }
      if (builds) for (const name of NAMES) dropProgram(gl, builds[name])
      for (const look of Object.values(looks)) if (look.build) dropProgram(gl, look.build)
      if (suns.builds) dropSunPrograms(gl, suns.builds)
    }
  }
}

export type SystemHand = ReturnType<typeof createSystemHand>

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
