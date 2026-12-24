// The nebula's two maps on the card (nebula.ts): a cube of the sky for each shell of its gas, laid by two programs,
// one that follows each lighting star's light through the gas round it (nebulaReachFragmentShaderSource), a layer of
// an array to a star, and one that marches the shell along each direction with those (nebulaSkyFragmentShaderSource).
//
// The maps are what the settings alone say (NEBULA_LAID), so they are laid when one of those moves and never by a frame's
// clock: the drift and the camera's turn only turn the direction a map is read in. A frame drawn whole (a film's)
// lays them whole before it is drawn. On the page they come in three finenesses (STAGES), so no frame waits: the coarse
// ones within the frame that asks, then the finer a draw a frame (a tile, or REACHES_A_FRAME stars' maps) while the last ones stand.
//
// A map is a level of its cube's: the finer is drawn into a level the reads leave out (TEXTURE_BASE_LEVEL), which joins
// them once every face of it is there, its smaller levels made from it. Those are what a lens reads where it presses
// the sky together.

import { ATTRIBUTE_LOCATIONS, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put2, put4, rowUniforms } from './gl_uniforms'
import {
  NEBULA_FACE, NEBULA_LAID, NEBULA_ROWS, NEBULA_STARS, STRIP_READS, createNebulaShell, gasWidth, layNebulaShell, nebulaLayers, nebulaLevel, nebulaNorm,
  nebulaReachFragmentShaderSource, nebulaSkyFragmentShaderSource, type NebulaLaid
} from './nebula'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, CUBE_UNITS, TEXTURE_UNITS } from './texture_units'

const vertexShaderSource = `#version 300 es
  in vec2 a_position;

  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

const LEVELS = Math.log2(NEBULA_FACE) + 1
// Texels across a star's map of how far its light goes: 2.8 degrees of its sky each in the middle
const REACH_WIDTH = 128
// A map's finenesses, coarse to fine: the level of the cube, the texels across a star's map and the steps its light is
// followed by, the steps of a ray, and the texels across one draw, the most a frame gives the maps on the page (frame
// time). The last two take the same maps of the stars, so the page ends at the map a film draws
const STAGES = [
  { level: 4, reach: 32, followed: 32, steps: 32, tile: 64 },
  { level: 2, reach: REACH_WIDTH, followed: 64, steps: 48, tile: 256 },
  { level: 0, reach: REACH_WIDTH, followed: 64, steps: 72, tile: 256 }
] as const
const WHOLE = STAGES.length - 1
// The stars' maps laid by one frame of the page
const REACHES_A_FRAME = 12

export interface NebulaPrograms {
  reach: ProgramBuild | null
  sky: ProgramBuild | null
}

/** Hands the maps' two programs to the driver */
export function startNebulaPrograms (gl: WebGL2RenderingContext): NebulaPrograms {
  const attributes = { a_position: ATTRIBUTE_LOCATIONS.position }
  return {
    reach: startProgram(gl, vertexShaderSource, nebulaReachFragmentShaderSource, attributes),
    sky: startProgram(gl, vertexShaderSource, nebulaSkyFragmentShaderSource, attributes)
  }
}

export interface NebulaMaps {
  /**
   * Brings the maps to `laid`, all the way when `whole`, else as far as a frame goes. Leaves the screen's frame buffer
   * bound, no scissor and the viewport its own: the caller sets it back
   */
  lay: (laid: NebulaLaid, whole: boolean) => void
  dispose: () => void
}

// A cube no map is laid into yet: a black texel a face stands in, so the composite's sampler always reads a whole texture
export function createNebulaCube (gl: WebGL2RenderingContext, unit: number) {
  const cube = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube)
  const black = new Uint8Array(4)
  for (let face = 0; face < 6; face++) gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X + face, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, black)
  gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  return cube
}

/** The maps, their textures made and bound to their units; `reachProgram` and `skyProgram` are startNebulaPrograms' built */
export function createNebulaMaps (gl: WebGL2RenderingContext, reachProgram: WebGLProgram, skyProgram: WebGLProgram): NebulaMaps {
  const strips = gl.getExtension('EXT_texture_filter_anisotropic')
  const cubes = [CUBE_UNITS.nebulaNear, CUBE_UNITS.nebulaFar].map(unit => {
    const cube = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, cube)
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, LEVELS, gl.RGBA16F, NEBULA_FACE, NEBULA_FACE)
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    if (strips) gl.texParameterf(gl.TEXTURE_CUBE_MAP, strips.TEXTURE_MAX_ANISOTROPY_EXT, STRIP_READS)
    return cube
  })
  const reaches = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.nebulaReach)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, reaches)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA16F, REACH_WIDTH, REACH_WIDTH, 2 * NEBULA_STARS)
  for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) {
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, value)
  }
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  const framebuffer = gl.createFramebuffer()

  const uniformsOf = (program: WebGLProgram) => ({
    ...rowUniforms(gl, program, NEBULA_ROWS),
    star: getUniform(gl, program, 'u_nebulaStar')
  })
  const reachUniforms = uniformsOf(reachProgram)
  const skyUniforms = uniformsOf(skyProgram)
  gl.useProgram(skyProgram)
  gl.uniform1i(gl.getUniformLocation(skyProgram, 'u_nebulaReachMaps'), ARRAY_UNITS.nebulaReach)

  // What the maps are laid from, and the shells it comes to. The maps are the settings' alone, so this is what the card
  // holds and no state of the scene: a film that seeks finds them by its frame's own settings
  const held = new Float64Array(NEBULA_LAID.length).fill(NaN)
  const shells = [createNebulaShell(), createNebulaShell()]
  // The stage being laid, and how far: the stars whose maps are laid, then the draws of its faces, over both shells
  let stage = 0
  let starsLaid = 0
  let drawn = 0

  // The rows a program takes for a shell at a stage, its noise as fine as a texel of `level`, along `steps`
  function send (u: typeof skyUniforms, laid: NebulaLaid, which: number, at: typeof STAGES[number], level: number, steps: number) {
    const shell = shells[which]
    const texel = Math.PI / 2 / (NEBULA_FACE >> level)
    put4(gl, u.nebulaCloud, 'size', shell.size, 'near', shell.near, 'far', shell.far, 'seed', shell.seed)
    put4(gl, u.nebulaGas, 'width', gasWidth(laid.nebulaMach), 'kept', laid.nebulaRoughness, 'norm', nebulaNorm(laid.nebulaRoughness), 'sheets', laid.nebulaFilaments)
    put4(gl, u.nebulaDraw, 'level', nebulaLevel(laid.nebulaSparseness), 'layers', nebulaLayers(shell.size, texel), 'texel', texel, 'steps', steps)
    put4(gl, u.nebulaLight, 'reach', laid.nebulaReach, 'dust', laid.nebulaDust, 'scattered', laid.nebulaScatter, 'stars', laid.nebulaStars)
    put4(gl, u.nebulaStars, 'followed', shell.followed, 'count', shell.count, 'layer', which * NEBULA_STARS, 'width', at.reach)
    gl.uniform4fv(u.star.location, shell.stars)
  }

  // Lays the maps of up to `most` stars more; true once every star of both shells has its own
  function layReaches (laid: NebulaLaid, at: typeof STAGES[number], most: number) {
    const all = shells[0].count + shells[1].count
    if (starsLaid >= all) return true
    gl.useProgram(reachProgram)
    gl.viewport(0, 0, at.reach, at.reach)
    let sent = -1
    for (let left = most; left > 0 && starsLaid < all; left--) {
      const which = starsLaid < shells[0].count ? 0 : 1
      const star = which === 0 ? starsLaid : starsLaid - shells[0].count
      if (which !== sent) send(reachUniforms, laid, which, at, stage === 0 ? at.level : 0, at.followed)
      sent = which
      put2(gl, reachUniforms.nebulaPass, 'face', star, 'width', at.reach)
      gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, reaches, 0, which * NEBULA_STARS + star)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      starsLaid++
    }
    return starsLaid >= all
  }

  // Draws up to `most` tiles more of the stage's faces, both cubes' in turn; true once all are there, the cubes then read
  // from this level on
  function layFaces (laid: NebulaLaid, at: typeof STAGES[number], most: number) {
    const width = NEBULA_FACE >> at.level
    const across = Math.max(width / at.tile, 1)
    const tiles = across * across
    const all = 12 * tiles
    gl.useProgram(skyProgram)
    gl.viewport(0, 0, width, width)
    gl.enable(gl.SCISSOR_TEST)
    let sent = -1
    for (let left = most; left > 0 && drawn < all; left--) {
      const face = Math.floor(drawn / tiles)
      const tile = drawn - face * tiles
      const which = face < 6 ? 0 : 1
      if (which !== sent) send(skyUniforms, laid, which, at, at.level, at.steps)
      sent = which
      put2(gl, skyUniforms.nebulaPass, 'face', face % 6, 'width', width)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + face % 6, cubes[which], at.level)
      gl.scissor((tile % across) * at.tile, Math.floor(tile / across) * at.tile, at.tile, at.tile)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      // A map laid whole is hundreds of draws: handed over one at a time, so none holds the card long
      gl.flush()
      drawn++
    }
    gl.disable(gl.SCISSOR_TEST)
    if (drawn < all) return false
    for (const unit of [CUBE_UNITS.nebulaNear, CUBE_UNITS.nebulaFar]) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_BASE_LEVEL, at.level)
      gl.generateMipmap(gl.TEXTURE_CUBE_MAP)
    }
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return true
  }

  function lay (laid: NebulaLaid, whole: boolean) {
    let same = true
    for (let i = 0; i < NEBULA_LAID.length; i++) same &&= held[i] === laid[NEBULA_LAID[i]]
    if (same && stage >= STAGES.length) return
    if (!same) {
      for (let i = 0; i < NEBULA_LAID.length; i++) held[i] = laid[NEBULA_LAID[i]]
      layNebulaShell(shells[0], laid, 0)
      layNebulaShell(shells[1], laid, 1)
      stage = starsLaid = drawn = 0
    }
    if (whole && stage < WHOLE) {
      stage = WHOLE
      starsLaid = drawn = 0
    }
    const at = STAGES[stage]
    // The coarse maps are there within the frame that asks for them, and all of them in a frame drawn whole
    const now = whole || stage === 0
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.disable(gl.BLEND)
    if (layReaches(laid, at, now ? Infinity : REACHES_A_FRAME) && layFaces(laid, at, now ? Infinity : 1)) {
      stage++
      drawn = 0
      // The finest maps take the stars' maps the ones before them were laid with
      if (stage >= STAGES.length || STAGES[stage].reach !== at.reach) starsLaid = 0
    }
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  function dispose () {
    gl.deleteFramebuffer(framebuffer)
    for (const cube of cubes) gl.deleteTexture(cube)
    gl.deleteTexture(reaches)
    gl.deleteProgram(reachProgram)
    gl.deleteProgram(skyProgram)
  }

  return { lay, dispose }
}
