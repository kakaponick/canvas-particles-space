// The layer a body of the scene drawn by passes of its own hands the composite: the body's light with the field's trails
// over it, and in its alpha the share of the sky's light the body lets by. The composite reads it in the trails' stead
// (`point`), so a body takes no sampler of its sixteen and stands behind the holes' lens. One texture serves every such
// body, the galaxy (galaxy_pass.ts) and the star cluster (star_cluster_pass.ts), which is laid over the galaxy, whichever
// is nearer. Nothing of it is made until a frame shows one.

import { TEXTURE_UNITS } from './texture_units'

export interface BodyLayer {
  /** Whether the layer holds a body this frame */
  shown: boolean
  /** Makes it as large as the picture and binds its framebuffer */
  open: (width: number, height: number) => void
  /** Points the composite program in use at the layer, or at the trails while it holds none */
  point: (program: WebGLProgram) => void
  dispose: () => void
}

export function createBodyLayer (gl: WebGL2RenderingContext): BodyLayer {
  let texture: WebGLTexture | null = null
  let framebuffer: WebGLFramebuffer | null = null
  let sizedWidth = 0
  let sizedHeight = 0
  const pointed = new Map<WebGLProgram, { at: WebGLUniformLocation | null, unit: number }>()
  const layer: BodyLayer = {
    shown: false,
    open (width, height) {
      if (!texture) {
        texture = gl.createTexture()
        framebuffer = gl.createFramebuffer()
      }
      if (width !== sizedWidth || height !== sizedHeight) {
        sizedWidth = width
        sizedHeight = height
        gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.galaxy)
        gl.bindTexture(gl.TEXTURE_2D, texture)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
        gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
        gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    },
    point (program) {
      let held = pointed.get(program)
      if (!held) {
        held = { at: gl.getUniformLocation(program, 'u_image'), unit: TEXTURE_UNITS.scene }
        pointed.set(program, held)
      }
      const unit = layer.shown ? TEXTURE_UNITS.galaxy : TEXTURE_UNITS.scene
      if (held.unit === unit) return
      held.unit = unit
      gl.uniform1i(held.at, unit)
    },
    dispose () {
      gl.deleteFramebuffer(framebuffer)
      gl.deleteTexture(texture)
    }
  }
  return layer
}
