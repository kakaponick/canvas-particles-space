// The pass that draws a close pair's neighbour and its gas (donor.ts, donor_glsl.ts) into two layers of light and of what
// they let through, as a supernova's are (supernova_pass.ts) and read by the same part of the composite: what lies past the
// body fed, and what lies before it. The rays are bent here (donor_glsl.ts), so the composite reads both straight.

import { ATTRIBUTE_LOCATIONS, finishProgram, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put4, rowUniforms, setUniform3f } from './gl_uniforms'
import { DONOR_ROWS, donorFragment } from './donor_glsl'
import type { DonorLaid } from './donor'
import { SUPERNOVA_VERTEX, SUPERNOVA_VOLUME, supernovaVolumeFragment } from './supernova_glsl'
import type { SupernovaView } from './supernova'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'

export interface DonorPrograms {
  volume: ProgramBuild | null
  march: ProgramBuild | null
}

/** Hands the pass's programs to the driver */
export function startDonorPrograms (gl: WebGL2RenderingContext): DonorPrograms {
  const quad = { a_position: ATTRIBUTE_LOCATIONS.position }
  return { volume: startProgram(gl, SUPERNOVA_VERTEX, supernovaVolumeFragment, quad), march: startProgram(gl, SUPERNOVA_VERTEX, donorFragment, quad) }
}

/** The pass, its turbulence and layers made; null where a program does not build. `builds` are startDonorPrograms' */
export function createDonorPass (gl: WebGL2RenderingContext, builds = startDonorPrograms(gl)) {
  const volumeProgram = finishProgram(gl, builds.volume)
  const marchProgram = finishProgram(gl, builds.march)
  if (!volumeProgram || !marchProgram) {
    gl.deleteProgram(volumeProgram)
    gl.deleteProgram(marchProgram)
    return null
  }
  // The turbulence its gas and the neighbour's face are cut from, laid once, its coarser levels for what is seen small
  const volume = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.donor)
  gl.bindTexture(gl.TEXTURE_3D, volume)
  gl.texStorage3D(gl.TEXTURE_3D, 1 + Math.log2(SUPERNOVA_VOLUME), gl.RGBA8, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, name, gl.REPEAT)
  const layersBuffer = gl.createFramebuffer()
  gl.disable(gl.BLEND)
  gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
  gl.viewport(0, 0, SUPERNOVA_VOLUME, SUPERNOVA_VOLUME)
  gl.useProgram(volumeProgram)
  gl.uniform1f(gl.getUniformLocation(volumeProgram, 'u_salt'), 0)
  const slice = gl.getUniformLocation(volumeProgram, 'u_slice')
  for (let i = 0; i < SUPERNOVA_VOLUME; i++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, volume, 0, i)
    gl.uniform1f(slice, i)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }
  gl.generateMipmap(gl.TEXTURE_3D)
  gl.deleteProgram(volumeProgram)
  gl.enable(gl.BLEND)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

  const u = {
    ...rowUniforms(gl, marchProgram, DONOR_ROWS),
    eye: getUniform(gl, marchProgram, 'u_dnEye'),
    right: getUniform(gl, marchProgram, 'u_dnRight'),
    down: getUniform(gl, marchProgram, 'u_dnDown'),
    ahead: getUniform(gl, marchProgram, 'u_dnAhead')
  }
  const path = gl.getUniformLocation(marchProgram, 'u_dnPath')
  gl.useProgram(marchProgram)
  gl.uniform1i(gl.getUniformLocation(marchProgram, 'u_dnVolume'), VOLUME_UNITS.donor)
  // The share of both masses the stream's path was sent for
  let pathOf = NaN
  let width = 0
  let height = 0

  let layers: WebGLTexture | null = null

  function resize (wide: number, high: number) {
    if (wide === width && high === height) return
    width = wide
    height = high
    gl.deleteTexture(layers)
    layers = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.supernovaLayers)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, layers)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, width, height, 2)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, layers, 0, 0)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, layers, 0, 1)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // Draws the frame's pair into the layers; leaves the page's blending as it found it, the screen bound, and the viewport
  // to its caller
  function draw (laid: DonorLaid, view: SupernovaView) {
    const { frame, look, turn, magnet, apart } = laid
    gl.bindFramebuffer(gl.FRAMEBUFFER, layersBuffer)
    gl.viewport(0, 0, width, height)
    gl.disable(gl.BLEND)
    gl.useProgram(marchProgram)
    // The camera from the body fed, by the pair's axes, which `turn` gives right, up and toward the camera; the view's own
    // are right, down and ahead
    const x = -view.x / apart
    const y = view.y / apart
    const z = view.z / apart
    put4(gl, u.dnView, 'axis.x', view.axisX, 'axis.y', view.axisY, 'focal', view.focal, 'height', view.height)
    setUniform3f(gl, u.eye, x * turn[0] + y * turn[1] + z * turn[2], x * turn[3] + y * turn[4] + z * turn[5], x * turn[6] + y * turn[7] + z * turn[8])
    put2(gl, u.dnBody, 'well', laid.well, 'bend', laid.bend)
    put4(gl, u.dnPair, 'share', frame.share, 'first', frame.first, 'level', frame.level, 'pole', frame.pole)
    put4(gl, u.dnStar, 'light', look.donor, 'kelvin', look.donorHeat, 'heated', look.donorHeated, 'spots', look.donorSpots)
    put4(gl, u.dnDisc, 'inner', laid.inner, 'outer', laid.outer, 'thick', look.donorDiscThick, 'light', look.donorDisc * look.donor)
    put4(gl, u.dnGas, 'kelvin', look.donorDiscHeat, 'lumps', look.donorDiscLumps, 'clock', laid.clock, 'stream', look.donorStream * look.donor)
    put4(gl, u.dnFall,
      'pole.x', magnet[0] * turn[0] + magnet[1] * turn[1] + magnet[2] * turn[2],
      'pole.y', magnet[0] * turn[3] + magnet[1] * turn[4] + magnet[2] * turn[5],
      'pole.z', magnet[0] * turn[6] + magnet[1] * turn[7] + magnet[2] * turn[8], 'light', laid.fall * look.donor)
    setUniform3f(gl, u.right, turn[0], turn[3], turn[6])
    setUniform3f(gl, u.down, -turn[1], -turn[4], -turn[7])
    setUniform3f(gl, u.ahead, -turn[2], -turn[5], -turn[8])
    if (pathOf !== frame.share) {
      pathOf = frame.share
      gl.uniform1fv(path, frame.path)
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  function dispose () {
    gl.deleteProgram(marchProgram)
    gl.deleteTexture(volume)
    gl.deleteTexture(layers)
    gl.deleteFramebuffer(layersBuffer)
  }

  return { resize, draw, dispose, layers: () => layers }
}

export type DonorPass = NonNullable<ReturnType<typeof createDonorPass>>
