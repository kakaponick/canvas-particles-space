// A shape the field gathers into, as the step's runner (field_feedback.ts) is handed it: its places on the card,
// its numbers sent to the step (u_shape), and the census of the field round it before a step that may claim, its
// rows summed and the tally the step reads (claimRank in step_claim.ts). The runner knows it only as FieldClaims;
// the renderer makes it and hands it in, and tells it the shape a frame lays (use) before the field is stepped.
// Its GL objects are made here, which the renderer calls inside createParticleRenderer, so a restored context
// builds them again with the rest.
import { ATTRIBUTE_LOCATIONS, finishProgram, startProgram, type ProgramBuild } from './gl_program'
import { TEXTURE_UNITS } from './texture_units'
import { COVER_VERTEX, floatTarget, type FieldClaims } from './field_feedback'
import { SHAPE_SIDE, type ShapeTable } from './shape_spec'
import {
  SHAPE_CENSUS_SIDE, shapeCensusFragmentShaderSource, shapeCensusVertexShaderSource, shapeRowsFragmentShaderSource, shapeTallyFragmentShaderSource
} from './step_claim'
import { SHAPE_FLOATS, createShapeStep, fillShape, type ShapeStep } from './step_shape'

// The census's programs, handed to the driver (startProgram) so they compile beside the renderer's own
export interface ShapePrograms {
  census: ProgramBuild | null
  rows: ProgramBuild | null
  tally: ProgramBuild | null
}

export function startShapePrograms (gl: WebGL2RenderingContext): ShapePrograms {
  return {
    census: startProgram(gl, shapeCensusVertexShaderSource, shapeCensusFragmentShaderSource, {
      a_place: ATTRIBUTE_LOCATIONS.fieldPlace,
      a_look: ATTRIBUTE_LOCATIONS.fieldLook
    }),
    rows: startProgram(gl, COVER_VERTEX, shapeRowsFragmentShaderSource, {}),
    tally: startProgram(gl, COVER_VERTEX, shapeTallyFragmentShaderSource, {})
  }
}

// A step's program as the shape sends to it: where it reads u_shape, and the share held it was last sent
interface ShapeTarget {
  shape: WebGLUniformLocation | null
  heldSent: number
}

export interface ShapeCensus extends FieldClaims<ShapeTarget> {
  // The shape a frame lays (layShape in step_shape.ts), which the steps that follow send and count for
  use: (shape: ShapeStep) => void
  dispose: () => void
}

export function createShapeCensus (gl: WebGL2RenderingContext, programs: ShapePrograms): ShapeCensus | null {
  const censusProgram = finishProgram(gl, programs.census)
  const rowsProgram = finishProgram(gl, programs.rows)
  const tallyProgram = finishProgram(gl, programs.tally)
  if (!censusProgram || !rowsProgram || !tallyProgram) {
    for (const program of [censusProgram, rowsProgram, tallyProgram]) if (program) gl.deleteProgram(program)
    return null
  }
  const censusUniforms = {
    step: gl.getUniformLocation(censusProgram, 'u_step'),
    pose: gl.getUniformLocation(censusProgram, 'u_pose'),
    shape: gl.getUniformLocation(censusProgram, 'u_shape')
  }
  gl.useProgram(rowsProgram)
  gl.uniform1i(gl.getUniformLocation(rowsProgram, 'u_census'), TEXTURE_UNITS.shapeCensus)
  gl.useProgram(tallyProgram)
  gl.uniform1i(gl.getUniformLocation(tallyProgram, 'u_census'), TEXTURE_UNITS.shapeCensus)
  gl.uniform1i(gl.getUniformLocation(tallyProgram, 'u_rows'), TEXTURE_UNITS.shapeRows)

  // The places of the field's two shapes, A in the first SHAPE_SIDE rows and B in the next, as three floats a
  // place. A texel stands in until a shape is first shown, so the step's sampler always reads a whole texture
  const shapeTexture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.shapePlaces)
  gl.bindTexture(gl.TEXTURE_2D, shapeTexture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, 1, 1, 0, gl.RGB, gl.FLOAT, null)
  gl.activeTexture(gl.TEXTURE0)
  let shapeRoom = false
  const shapeSent: [ShapeTable | null, ShapeTable | null] = [null, null]

  // The census of a shape that gathers (shapeCensusVertexShaderSource): two counts in a texel, a bin for each
  // square of the shape's curve and for each share of the ranks, counted in floats added up, which a card
  // blends only with EXT_float_blend (every desktop WebGL2 has it, Devices); its rows summed, and the tally,
  // which the step reads
  gl.getExtension('EXT_float_blend')
  const census = floatTarget(gl, TEXTURE_UNITS.shapeCensus, SHAPE_CENSUS_SIDE, SHAPE_CENSUS_SIDE, gl.RG32F)
  const censusRows = floatTarget(gl, TEXTURE_UNITS.shapeRows, SHAPE_CENSUS_SIDE, 1, gl.RG32F)
  const tally = floatTarget(gl, TEXTURE_UNITS.shapeTally, SHAPE_CENSUS_SIDE, SHAPE_CENSUS_SIDE, gl.RGBA32F)
  gl.activeTexture(gl.TEXTURE0)
  const shapeNumbers = new Float32Array(SHAPE_FLOATS)
  // The shape the frame laid, none until the first is handed
  let shape = createShapeStep()
  // The share the shape held and how far from A to B it stood at the step before, which tell the step what it
  // comes to hold this step (shapeTakes in step_claim.ts)
  let heldBefore = 0
  let morphBefore = 0

  function ready (program: WebGLProgram): ShapeTarget {
    gl.uniform1i(gl.getUniformLocation(program, 'u_shapePoints'), TEXTURE_UNITS.shapePlaces)
    gl.uniform1i(gl.getUniformLocation(program, 'u_shapeTally'), TEXTURE_UNITS.shapeTally)
    return { shape: gl.getUniformLocation(program, 'u_shape'), heldSent: -1 }
  }

  // A shape's places into its half of the texture, bound on its unit, when they are not there yet
  function sendPlaces (slot: number, table: ShapeTable | null) {
    if (!table || table === shapeSent[slot]) return
    if (!shapeRoom) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, SHAPE_SIDE, SHAPE_SIDE * 2, 0, gl.RGB, gl.FLOAT, null)
      shapeRoom = true
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, slot * SHAPE_SIDE, SHAPE_SIDE, Math.ceil(table.count / SHAPE_SIDE), gl.RGB, gl.FLOAT, table.points, 0)
    shapeSent[slot] = table
  }

  // A shape's numbers as the step takes them (u_shape), and its places when they changed. True when the step
  // may claim particles, as the shape comes to hold more of them or a morph moves. A program without the shape's
  // text (a variant of step_gates.ts, which the page steps with while the driver compiles the shape's own) holds
  // nothing, whatever the scene lays: so the first step that can claim is told the shape held none before it
  function send (target: ShapeTarget) {
    if (shape.held <= 0 || target.shape === null) {
      if (target.heldSent !== 0) {
        shapeNumbers.fill(0)
        gl.uniform4fv(target.shape, shapeNumbers)
        target.heldSent = 0
      }
      heldBefore = 0
      return false
    }
    // Into the texture that stays bound on its unit
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.shapePlaces)
    sendPlaces(0, shape.a)
    sendPlaces(1, shape.b)
    gl.activeTexture(gl.TEXTURE0)
    fillShape(shapeNumbers, shape, heldBefore, morphBefore)
    gl.uniform4fv(target.shape, shapeNumbers)
    target.heldSent = shape.held
    const claims = shape.held !== heldBefore || shape.morph !== morphBefore
    heldBefore = shape.held
    morphBefore = shape.morph
    return claims
  }

  // Counts what a shape is to claim and the ranks it holds as the step is about to find them, for the claims
  // it makes (claimRank in step_claim.ts): the census, its rows summed, and the tally. Leaves the step's program
  // in use, the frame buffer unbound (the step reads the tally) and the viewport for the caller to set
  function count (records: WebGLVertexArrayObject | null, cover: WebGLVertexArrayObject | null, held: number, numbers: Float32Array, pose: Float32Array, program: WebGLProgram) {
    gl.useProgram(censusProgram)
    gl.uniform4fv(censusUniforms.step, numbers)
    gl.uniform4fv(censusUniforms.pose, pose)
    gl.uniform4fv(censusUniforms.shape, shapeNumbers)
    gl.bindFramebuffer(gl.FRAMEBUFFER, census.framebuffer)
    gl.viewport(0, 0, SHAPE_CENSUS_SIDE, SHAPE_CENSUS_SIDE)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.bindVertexArray(records)
    gl.drawArrays(gl.POINTS, 0, held)
    // The sums are written, not blended
    gl.disable(gl.BLEND)
    gl.bindVertexArray(cover)
    gl.bindFramebuffer(gl.FRAMEBUFFER, censusRows.framebuffer)
    gl.viewport(0, 0, SHAPE_CENSUS_SIDE, 1)
    gl.useProgram(rowsProgram)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.bindFramebuffer(gl.FRAMEBUFFER, tally.framebuffer)
    gl.viewport(0, 0, SHAPE_CENSUS_SIDE, SHAPE_CENSUS_SIDE)
    gl.useProgram(tallyProgram)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(program)
  }

  // The share held and the morph at the step before, into a copy of the field and back
  function save (into: number[]) {
    into[0] = heldBefore
    into[1] = morphBefore
  }
  function load (from: readonly number[]) {
    heldBefore = from[0] ?? 0
    morphBefore = from[1] ?? 0
  }

  function dispose () {
    gl.deleteTexture(shapeTexture)
    for (const target of [census, censusRows, tally]) {
      gl.deleteFramebuffer(target.framebuffer)
      gl.deleteTexture(target.texture)
    }
    for (const program of [censusProgram, rowsProgram, tallyProgram]) gl.deleteProgram(program)
  }

  return { use: laid => { shape = laid }, ready, send, count, save, load, dispose }
}
