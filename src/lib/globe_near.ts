// The finer maps of a film's globe (film_globe.ts): of one or two pieces of the world, the second over the first, as the layers of
// one texture, for a globe's sixteen units are all taken. A piece may tell its water finer than the globe's `sea` does, which goes
// into its layer's alpha.

/** A finer map of a piece of the world, its sides, degrees (west, south, east, north), and, where the piece tells it, how much of
 *  each place is water, red */
export interface GlobeNear {
  picture: ImageBitmap
  water: ImageBitmap | null
  box: readonly [number, number, number, number]
}

/** How many a globe wears at most: the boxes the shader holds (u_nearBox) */
export const NEAR_MOST = 2

/** What was laid of each first picture: the pictures, and their texture */
export type NearMaps = WeakMap<ImageBitmap, { of: readonly (ImageBitmap | null)[], texture: WebGLTexture }[]>

const LAY = `#version 300 es
precision highp float;
uniform sampler2D u_near;
uniform vec2 u_size;
out vec4 outColor;
void main () { outColor = texture(u_near, gl_FragCoord.xy / u_size).rgbr; }`

/** The texture of these pieces, laid once and kept; none for no piece. A piece smaller than the other is drawn as wide as it. It
 *  binds and draws on the unit that is active, which is u_near's, and leaves another program in use */
export function nearOf (gl: WebGL2RenderingContext, kept: NearMaps, pieces: readonly GlobeNear[], programOf: (fragment: string) => WebGLProgram) {
  if (pieces.length === 0) return null
  const of = pieces.flatMap(piece => [piece.picture, piece.water])
  const laid = kept.get(pieces[0].picture) ?? []
  const same = laid.find(one => one.of.length === of.length && one.of.every((picture, at) => picture === of[at]))
  if (same) return same.texture
  const wide = Math.max(...pieces.map(piece => piece.picture.width))
  const tall = Math.max(...pieces.map(piece => piece.picture.height))
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(wide, tall))) + 1, gl.RGBA8, wide, tall, pieces.length)
  const program = programOf(LAY)
  gl.uniform2f(gl.getUniformLocation(program, 'u_size'), wide, tall)
  const target = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.viewport(0, 0, wide, tall)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  pieces.forEach((piece, layer) => {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, layer)
    // The colours, then the water into alpha alone
    for (const [picture, colours] of [[piece.picture, true], [piece.water, false]] as const) {
      if (!picture) continue
      const sent = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, sent)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.colorMask(colours, colours, colours, !colours)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
      gl.deleteTexture(sent)
    }
  })
  gl.colorMask(true, true, true, true)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteFramebuffer(target)
  gl.deleteProgram(program)
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, side, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
  if (anisotropy) gl.texParameterf(gl.TEXTURE_2D_ARRAY, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  kept.set(pieces[0].picture, [...laid, { of, texture }])
  return texture
}
