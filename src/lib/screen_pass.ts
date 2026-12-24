// The last passes of a frame, which put the finished picture on the screen when it is not drawn there straight: drawn
// finer than the screen (Render Scale), smoothed (Antialiasing), or both. screen_shaders.ts says what each works out.
// With neither, `target` is the screen, no texture of this is made and no pass runs.
//
// The picture is drawn into a texture of the screen's 8 bits, which its own finish has dithered already, so a frame
// finer by nothing and not smoothed is the same bytes either way. Each texture is an array of one layer, on a unit whose
// 2D texture none of these programs reads (ARRAY_UNITS). The programs start in the page's idle time (prepare) or
// with the first frame that wants them; until the driver has them, and SMAA until its tables come (smaa_load.ts), the
// picture is copied to the screen as the card scales one.
import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, setUniform2f } from './gl_uniforms'
import {
  AREA_HEIGHT, AREA_WIDTH, SEARCH_HEIGHT, SEARCH_WIDTH,
  screenFragmentShaderSource, screenSmoothFragmentShaderSource, screenVertexShaderSource, smaaEdgesFragmentShaderSource, smaaWeightsFragmentShaderSource
} from './screen_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'

/** SMAA's tables: the areas past a line, red and green a texel, and the lengths of a line's last step */
export interface SmaaTables {
  area: Uint8Array
  search: Uint8Array
}

export interface ScreenPass {
  /** The picture is `width` x `height`, the screen `screenWidth` x `screenHeight`, pixels */
  resize: (width: number, height: number, screenWidth: number, screenHeight: number) => void
  /** Whether the picture is smoothed */
  setSmooth: (smooth: boolean) => void
  setTables: (tables: SmaaTables) => void
  /** What a frame's last draws go into: the screen itself, null, with nothing to do here */
  target: () => WebGLFramebuffer | null
  /** Starts the programs, so neither setting waits for them the first time it is turned on */
  prepare: () => void
  /** Puts the picture on the screen; false while a program or a table is still to come. With `wait`, waits for the programs */
  show: (wait: boolean) => boolean
  dispose: () => void
}

type Unit = keyof typeof ARRAY_UNITS
interface Sheet {
  texture: WebGLTexture | null
  framebuffer: WebGLFramebuffer | null
}

export function createScreenPass (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null, quadVertices: number): ScreenPass {
  let width = 1
  let height = 1
  let screenWidth = 1
  let screenHeight = 1
  let smooth = false
  let tables: SmaaTables | null = null
  // The picture, its edges and the shares of its pixels past them, at the picture's size, and SMAA's two tables
  const sheets: Partial<Record<Unit, Sheet>> = {}
  const areaTables: (WebGLTexture | null)[] = []

  const position = { a_position: ATTRIBUTE_LOCATIONS.position }
  const PROGRAMS = {
    plain: { source: screenFragmentShaderSource, reads: { u_shown: 'screenPicture' } },
    smooth: { source: screenSmoothFragmentShaderSource, reads: { u_shown: 'screenPicture', u_weights: 'smaaWeights' } },
    edges: { source: smaaEdgesFragmentShaderSource, reads: { u_shown: 'screenPicture' } },
    weights: { source: smaaWeightsFragmentShaderSource, reads: { u_edges: 'smaaEdges', u_area: 'smaaArea', u_search: 'smaaSearch' } }
  } as const satisfies Record<string, { source: string, reads: Record<string, Unit> }>
  type Name = keyof typeof PROGRAMS
  const builds: Partial<Record<Name, ProgramBuild | null>> = {}
  const programs: Partial<Record<Name, { program: WebGLProgram, finer: ReturnType<typeof getUniform> }>> = {}

  // Starts a program unless it was; true when this call did
  function start (name: Name) {
    if (builds[name] !== undefined || programs[name]) return false
    builds[name] = startProgram(gl, screenVertexShaderSource, PROGRAMS[name].source, position)
    return true
  }

  // A program once the driver has it, started the first time it is asked for
  function programOf (name: Name, wait: boolean) {
    const ready = programs[name]
    if (ready) return ready
    const started = start(name)
    const build = builds[name] ?? null
    if (!wait && (started || !programDone(gl, build, parallel))) return null
    const program = finishProgram(gl, build)
    builds[name] = null
    if (!program) return null
    gl.useProgram(program)
    for (const [sampler, unit] of Object.entries(PROGRAMS[name].reads)) gl.uniform1i(gl.getUniformLocation(program, sampler), ARRAY_UNITS[unit])
    return programs[name] = { program, finer: getUniform(gl, program, 'u_finer') }
  }

  function createArray (unit: Unit, format: number, across: number, down: number, filter: number) {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS[unit])
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, format, across, down, 1)
    for (const [name, value] of [
      [gl.TEXTURE_MIN_FILTER, filter], [gl.TEXTURE_MAG_FILTER, filter], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]
    ]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, value)
    return texture
  }

  // A texture of the picture's size to draw into, made the first time it is asked for at this size
  function sheetOf (unit: Unit, format: number, filter: number) {
    const held = sheets[unit]
    if (held) return held.framebuffer
    const texture = createArray(unit, format, width, height, filter)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, 0)
    sheets[unit] = { texture, framebuffer }
    return framebuffer
  }
  function dropSheets () {
    for (const unit of Object.keys(sheets) as Unit[]) {
      gl.deleteFramebuffer(sheets[unit]?.framebuffer ?? null)
      gl.deleteTexture(sheets[unit]?.texture ?? null)
      delete sheets[unit]
    }
  }

  const finer = () => width !== screenWidth || height !== screenHeight
  const pictureOf = () => sheetOf('screenPicture', gl.RGBA8, gl.NEAREST)

  function layTables () {
    if (areaTables.length > 0 || !tables) return
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
    areaTables.push(createArray('smaaArea', gl.RG8, AREA_WIDTH, AREA_HEIGHT, gl.LINEAR))
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, AREA_WIDTH, AREA_HEIGHT, 1, gl.RG, gl.UNSIGNED_BYTE, tables.area)
    areaTables.push(createArray('smaaSearch', gl.R8, SEARCH_WIDTH, SEARCH_HEIGHT, gl.NEAREST))
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, 0, SEARCH_WIDTH, SEARCH_HEIGHT, 1, gl.RED, gl.UNSIGNED_BYTE, tables.search)
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The two passes that find how much of each pixel lies past the picture's edges; false while they cannot run
  function findShares (wait: boolean) {
    const edges = programOf('edges', wait)
    const weights = programOf('weights', wait)
    if (!edges || !weights || !tables) return false
    layTables()
    gl.viewport(0, 0, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheetOf('smaaEdges', gl.RG8, gl.LINEAR))
    gl.useProgram(edges.program)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, quadVertices)
    gl.bindFramebuffer(gl.FRAMEBUFFER, sheetOf('smaaWeights', gl.RGBA8, gl.NEAREST))
    gl.useProgram(weights.program)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, quadVertices)
    return true
  }

  function show (wait: boolean) {
    const picture = pictureOf()
    gl.disable(gl.BLEND)
    const smoothed = smooth ? programOf('smooth', wait) : null
    const shared = smoothed !== null && findShares(wait)
    const program = shared ? smoothed : finer() ? programOf('plain', wait) : null
    if (program) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      gl.viewport(0, 0, screenWidth, screenHeight)
      gl.useProgram(program.program)
      setUniform2f(gl, program.finer, width / screenWidth, height / screenHeight)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, quadVertices)
    } else {
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, picture)
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
      gl.blitFramebuffer(0, 0, width, height, 0, 0, screenWidth, screenHeight, gl.COLOR_BUFFER_BIT, finer() ? gl.LINEAR : gl.NEAREST)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    }
    gl.viewport(0, 0, width, height)
    gl.enable(gl.BLEND)
    return smooth ? shared : program !== null
  }

  return {
    resize (across, down, screenAcross, screenDown) {
      if (across !== width || down !== height) dropSheets()
      width = across
      height = down
      screenWidth = screenAcross
      screenHeight = screenDown
    },
    setSmooth (on) {
      smooth = on
      if (!on && !finer()) dropSheets()
    },
    setTables (read) { tables = read },
    target: () => smooth || finer() ? pictureOf() : null,
    prepare () { for (const name of Object.keys(PROGRAMS) as Name[]) start(name) },
    show,
    dispose () {
      dropSheets()
      for (const table of areaTables) gl.deleteTexture(table)
      for (const build of Object.values(builds)) dropProgram(gl, build)
      for (const one of Object.values(programs)) gl.deleteProgram(one.program)
    }
  }
}
