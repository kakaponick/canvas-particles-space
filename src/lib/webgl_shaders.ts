// The door to the renderer's shaders and to the making of a program: nothing stands here, everything is read from here.
// The GLSL is kept by subject:
//   sheet_glsl.ts       the space sheet as a surface, its wells and what rides on it (shared text)
//   behind_glsl.ts      which side of the holes a thing stands on, and Ray Image (shared text)
//   stroke_shaders.ts   the trails' fade and their brightest, a particle's stroke and a line's
//   steady_shaders.ts   the trails drawn anew while the camera moves (Camera Trails off)
//   line_shaders.ts     the orbits' traces, the lattice and the flows
//   grid_shaders.ts     the space sheet's lines
//   composite_shader.ts the composite pass, joined from composite_sky, _grid, _lens, _bodies, _planet,
//                       _supernova, _show and _film
//   finish_shaders.ts   the bloom and the finish
//   gl_program.ts       a program handed to the driver, and the attribute locations
// A program's packed uniforms are rows of a table beside its shaders (uniform_rows.ts), exported from here too; its
// texture units are rows of texture_units.ts. They run on WebGL2: the composite pass and the sheet are written in the
// words of GLSL ES 1.00 and built as 3.00 (startProgram), and the programs that fade and stamp strokes are GLSL ES
// 3.00, which lets one draw write two targets. The checks' scripts read from here (scripts/laws.mjs, the lab). The
// scene does not reach it: each of its modules, the renderer and the step's runner too, reads the part it needs, since
// this door opens on the show and the joints as well (scripts/scene_kinds.mjs).

export { SHEET_GLSL, RIDE_GLSL, SHEET_ROWS, RIDE_ROWS } from './sheet_glsl'
export { BEHIND_GLSL } from './behind_glsl'
export {
  MODERN_VERTEX, QUAD_VERTICES, QUAD_VERTEX_COUNT, STROKE_REACH, FADE_ROWS, PARTICLE_ROWS, BRIGHTEST_BLOCK,
  fadeVertexShaderSource, fadeFragmentShaderSource, particleVertexShaderSource, particleFragmentShaderSource, steadyFragmentShaderSource, lineFragmentShaderSource, plainLineFragmentShaderSource,
  brightestFragmentShaderSource
} from './stroke_shaders'
export { STEADY_ROWS, STRETCH_ROWS, steadyKeepVertexShaderSource, steadySeenVertexShaderSource, steadyVertexShaderSource } from './steady_shaders'
export { SIDE_ROWS, ORBIT_ROWS, LATTICE_ROWS, FLOW_ROWS, orbitVertexShaderSource, orbitFramedVertexShaderSource, orbitCutVertexShaderSource, latticeVertexShaderSource, flowVertexShaderSource, flowCutVertexShaderSource, flowMapVertexShaderSource,
  flowScanVertexShaderSource, flowScanFragmentShaderSource, flowLookupVertexShaderSource, flowLookupFragmentShaderSource
} from './line_shaders'
export { GRID_LINE_ROWS, GRID_LIGHT_ROWS, GRID_GHOST_ROWS, gridVertexShaderSource, gridFragmentShaderSource } from './grid_shaders'
export {
  STARS_PER_CELL, STAR_RINGS, COMPOSITE_ROWS, COMPOSITE_SENT, TITLE_SENT,
  compositeVertexShaderSource, compositeFragmentShaderSource, compositeDiscFragmentShaderSource, compositeStarFragmentShaderSource,
  compositeDiscStarFragmentShaderSource, compositeEchoFragmentShaderSource, compositeMovingEchoFragmentShaderSource, compositeVariantSource
} from './composite_shader'
export { BLOOM_ROWS, FINISH_ROWS, PHOTO_ROWS, bloomBrightFragmentShaderSource, bloomDownFragmentShaderSource, bloomUpFragmentShaderSource, finishFragmentShaderSource, finishGrainFragmentShaderSource, finishPhotoFragmentShaderSource } from './finish_shaders'
export { ATTRIBUTE_LOCATIONS, askCompiled, linkAsideBy, startProgram, finishProgram, programDone, dropProgram, createProgram, type ProgramBuild } from './gl_program'
