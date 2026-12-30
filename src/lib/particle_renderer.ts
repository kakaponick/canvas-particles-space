import {
  ATTRIBUTE_LOCATIONS, askCompiled, finishProgram, startProgram, programDone, dropProgram, webgl2Context, type ProgramBuild
} from './gl_program'
import {
  RIDE_ROWS
} from './sheet_glsl'
import {
  QUAD_VERTICES, QUAD_VERTEX_COUNT, fadeVertexShaderSource, fadeFragmentShaderSource, brightestFragmentShaderSource, BRIGHTEST_BLOCK, FRESH_EMPTY, particleVertexShaderSource, particleFragmentShaderSource, lineFragmentShaderSource, plainLineFragmentShaderSource, FADE_ROWS, PARTICLE_ROWS
} from './stroke_shaders'
import {
  orbitVertexShaderSource, orbitFramedVertexShaderSource, orbitCutVertexShaderSource, latticeVertexShaderSource, flowVertexShaderSource, flowCutVertexShaderSource, flowMapVertexShaderSource, flowScanVertexShaderSource, flowScanFragmentShaderSource, flowLookupVertexShaderSource, flowLookupFragmentShaderSource, SIDE_ROWS, ORBIT_ROWS, LATTICE_ROWS, FLOW_ROWS
} from './line_shaders'
import {
  gridVertexShaderSource, gridFragmentShaderSource, GRID_LINE_ROWS, GRID_LIGHT_ROWS, GRID_GHOST_ROWS
} from './grid_shaders'
import {
  compositeVertexShaderSource, compositeFragmentShaderSource, compositeVariantSource, compositeVariantVertex, FALLING_VARIANT, PAIR_VARIANT, SPUN_VARIANT, SUPERNOVA_VARIANT, TELESCOPE_VARIANT, STARS_PER_CELL, COMPOSITE_ROWS, COMPOSITE_SENT, TITLE_SENT
} from './composite_shader'
import {
  bloomBrightFragmentShaderSource, bloomDownFragmentShaderSource, bloomUpFragmentShaderSource, finishFragmentShaderSource, finishGrainFragmentShaderSource, finishPhotoFragmentShaderSource, BLOOM_ROWS, FINISH_ROWS, PHOTO_ROWS
} from './finish_shaders'
import {
  copyBuffer, copyBytes, copyPixels, copyTarget, createFieldFeedback, dropTarget, startFieldPrograms, startStep,
  type CopyTarget, type FieldCopy, type FieldFeedback, type FieldPrograms, type FieldInput, type FieldView, type StepBuild, type StepSources
} from './field_feedback'
import { copyState, putState, type StateCopy } from './state_copy'
import type { SceneColor } from './scene_color'
import type { GradeSettings } from './grade'
import type { PhotoLaid } from './film_look'
import type { StepSettings } from './particle_simulation'
import { matterStepSource, pictureStepSource } from './field_step'
import { STEP_ALL, STEP_NONE } from './step_gates'
import { BEHIND_GLSL } from './behind_glsl'
import { RIDE_GLSL } from './sheet_glsl'
import type { ShapeStep } from './step_shape'
import { createShapeCensus, startShapePrograms, type ShapeCensus, type ShapePrograms } from './shape_census'
import { STRETCH_FLOATS, STRETCH_FRAME, STRETCH_LIGHT, TRACE_CAPACITY, TRACE_ROWS } from './orbiters'
import type { TitleSprite } from './title_sprite'
import { RING_BINS } from './ring_energy'
import { SHADOW_SAMPLES, type ShadowShape } from './kerr_shadow'
import { RAY_IMAGE_ROWS, RAY_IMAGE_SIDE, rayImageTable } from './ray_image'
import { LIGHT_TIME_COLUMNS, LIGHT_TIME_HEIGHT, lightTimeTable } from './light_time'
import { ARRAY_UNITS, CUBE_UNITS, TEXTURE_UNITS, VOLUME_UNITS } from './texture_units'
import { GAS_PARTS, GAS_TEXELS, gasTable } from './gas_light'
import { LAID, LEFT, NEVER, createBodyCamera, createBodyLayers, type BodyPass, type Pointed } from './body_layer'
import { BODIES, BODY_PARTS, type BodiesInput, type BodyPart, type BodyPartName } from './bodies'
import { NEBULA_LAID } from './nebula'
import { NEBULA_GAIN } from './composite_sky'
import { createScreenPass, type SmaaTables } from './screen_pass'
import type { EarthPainter } from './earth_painter'
import { SUN_PROGRAMS } from './sun_pass'
import { FACE_NEUTRON, FACE_PLANET, type SystemFrame } from './system_light'
import { createSteadyTrails } from './steady_trails'
import { createSystemHand, sendStrokeOrder, strokeOrderUniforms, systemNear, type SystemHand, type SystemLayers, type SystemSeen, type SystemView } from './system_pass'
import { createNebulaCube, createNebulaMaps, startNebulaPrograms, type NebulaMaps, type NebulaPrograms } from './nebula_map'
import { FREE_LENS_KEYS, sendFreeLens } from './free_lens'
import { sendHoleLens, type HoleLens } from './hole_lens'
import { MOTION_EYE_ROWS, MOTION_ROWS, motionPlace, sendMotion } from './camera_motion'
import { PAIR_RAYS } from './pair_rays_glsl'
import { createPairRays, type PairRaysPass } from './pair_rays_pass'
import type { PairRaysLaid } from './pair_rays'
import { cameraPose, holeFrame, POSE_SLOTS, seenSpin } from './camera_pose'
import {
  getUniform, getUniforms, put2, put3, put4, rowUniforms, setUniform1f, setUniform2f, setUniform3f, setUniform4f,
  type CachedUniform, type RowUniforms
} from './gl_uniforms'
import { GRID_INSTANCE_COUNT, GRID_INSTANCE_FLOATS, GRID_LINES_PER_SIDE, createGridInstances, createRingTable, layRings, sendSheet, SHEET_UNIFORMS, type GridSettings } from './space_grid'
import { LATTICE_INSTANCE_FLOATS, createLatticeInstances, latticeInstancesWithin, type LatticeSettings } from './space_lattice'
import {
  CUT_TEXELS, FLOW_CAPACITY, FLOW_CORNER_FLOATS, FLOW_CUT_AHEAD, FLOW_INDEX_COUNT, FLOW_KEPT_FLOATS, FLOW_LOOKUP_HEIGHT, FLOW_LOOKUP_WIDTH, FLOW_SCAN_AHEAD,
  FLOW_SCAN_RADIX, FLOW_SEED_FLOATS, FLOW_SEGMENTS, FLOW_SPARES, FLOW_TURN_FLOATS, LEFT_FIRST, LEFT_TEXELS, LOOKUP_TRAILS, ORBIT_SPARES, PATH_TEXELS, PATHS_FROM, RECORDS_ACROSS,
  RECORDS_FROM, STRETCH_TEXELS,
  createFlowCorners, createFlowIndices, createFlowSeeds, type FlowSettings } from './flows'
import { DISC_CROSSINGS, DISC_MAP_SIZE } from './disc_trace'
import { LEAST_SINCE } from './blast'
import { ECHO_NONE, ECHO_PAIR_FRAME, ECHO_TABLE_ANGLES, ECHO_TABLE_RADII, ECHO_TABLE_SHAPE, echoPairFrame, echoTableFragmentShaderSource, echoTableShape } from './blast_echo'
import {
  ECHO_FRONT, ECHO_FRONT_ATTRIBUTES, ECHO_FRONT_QUADS, ECHO_FRONT_RECORDS, ECHO_FRONT_VARYINGS, ECHO_OUTRUN_MOST, ECHO_SHEET, ECHO_SHEET_ANGLES,
  SHEET_CLOCK_UNIFORMS,
  echoFrontMarchFragmentShaderSource, echoFrontMarchShaderSource, echoFrontScatterFragmentShaderSource, echoFrontScatterShaderSource, echoMovingFrame,
  echoSheetFragmentShaderSource, echoSheetOutrun, echoSheetOutrunShaderSource, echoSheetShape, frameClockTable, frontRow, lightFloor, sheetClockTable,
  sheetBlast, sheetLaunch, sheetSince
} from './blast_echo_moving'
import { CLOCK_SPAN, CLOCK_TABLE, CLOCK_TEXTURE_ROWS, clockTableRows } from './pair_clock'
import { CRITICAL_IMPACT, REFERENCE_FPS, SHADOW_RADII } from './units'
import { SCREEN_GAMMA, grownPerPixel, shiftLight } from './shift_light'
import { MERGER_RING_FROM, MERGER_RING_ROW, MERGER_ROWS, MERGER_SAMPLES, MERGER_TEXTURE_ROWS } from './merger_ring'
import { copyMedium, createFrontField, createLightMedium, sameField, FRONT_FIELD_ANGLES, FRONT_FIELD_RADII, FRONT_FIELD_ROWS, type FrontField } from './light_front'
import { createPhotonDrawer, createPhotonTables, startPhotonProgram, type PhotonDrawer, type PhotonSettings } from './photon_program'
import { createBeamTrace, type BeamSettings } from './beams'
import { createMarksDrawer, startMarksProgram, type MarksDrawer } from './marks_program'
import type { SheetMarks } from './sheet_marks'
import { traceFieldRing, type FieldRingSettings } from './field_ring'

const STRETCH_STRIDE = STRETCH_FLOATS * 4
const INSTANCED_ATTRIBUTES = [ATTRIBUTE_LOCATIONS.segment, ATTRIBUTE_LOCATIONS.style, ATTRIBUTE_LOCATIONS.color]
// and those its strokes read beside them while a star system's bodies are drawn, by which each is laid behind or before one
const ORDERED_ATTRIBUTES = [ATTRIBUTE_LOCATIONS.fieldPlace, ATTRIBUTE_LOCATIONS.fieldLeftAt, ATTRIBUTE_LOCATIONS.fieldSecondLeftAt]
// An orbit's trace reads those and the light each of its ends left with (pointTraces)
const TRACE_ATTRIBUTES = [...INSTANCED_ATTRIBUTES, ATTRIBUTE_LOCATIONS.secondLight]

// The trails' drawn anew, handed on for scripts/lab/hlsl.js, which reads a tree's programs from here alone
export { startSteadyPrograms } from './steady_trails'

// The most times the bloom halves the frame. Each level holds a quarter of the pixels of the one above it,
// so the levels past the second cost the frame almost nothing; eight is where the smallest is a few pixels
// high at the pixel budget (PIXEL_BUDGET), and Bloom Reach's top, half the frame's height, needs no more
const BLOOM_LEVELS = 8
// The knee's level while the finish takes the knee in the composite's stead (F35): the largest half float, the
// most the finished frame's texture holds, so the composite's softKnee leaves every number it writes there as it is
const UNKNEED = 65504
// The widest a stroke is drawn into the traced disc's map, texels for each CSS pixel of a flow's Size
const DISC_STROKE_MOST = 4
// Samples the traced disc's map is read with along the way it is squeezed
const DISC_ANISOTROPY = 4

// The trails fade when the fade they owe comes to this many e-folds of their light, a halving, all of it in
// one draw; until then they hold the light laid on them carried at e^owed / 2 of what it is, and the stamp is
// handed its light so and the composite pass takes it back (trailCarried). A fade of a half or more moves
// whatever a half float holds, where the share of one frame is under half a step of a half float's 10 bits
// for light near steady once it is small (Trail Fade 0.01 takes 0.17% a frame at 360 Hz), and such light
// rounded back to itself: faded every frame, the trails stood short of their steady light by up to a quarter
// at the slow end of Trail Fade on a fast display
const OWED_MOST = Math.LN2
// The share of their light the trails hold while they owe `owed` e-folds of fade: from a half after a fade to
// the whole as the fade comes due
export function trailCarried (owed: number) {
  return 0.5 * Math.exp(owed)
}
// The trails hold light in half floats, linear light above black, carried at half of it at least: the most
// light they hold, a half float's most at that share, and the light under half a step of the screen's 8 bits
// through the gamma, which shows as nothing on a black background
export const TRAIL_MOST = 65504 * 2
export const TRAIL_DARK = Math.pow(0.5 / 255, 2.2)
// The least share of its light a trail keeps over a 60 Hz frame: Trail Fade at its top keeps this, since a
// fade of the whole would leave no light at all, the light given off over the frame having faded by its end
const TRAIL_KEPT_LEAST = 0.01
// What a fade takes from the trails besides its share: the least a half float holds above 0, so light that
// rounds back to itself cannot stay, leaving the faded trails a hair under 0, which the composite pass reads
// as none
const FADE_FLOOR = Math.pow(2, -24)

// The e-folds of their light the trails lose over a 60 Hz frame at Trail Fade `trailFade`, its share of the
// light: one rate at any frame rate, a frame of `frameScale` keeping e^(-rate frameScale) of what it found
export function trailRate (trailFade: number) {
  return -Math.log(Math.max(1 - trailFade, TRAIL_KEPT_LEAST))
}

// Rows of the stars there are the ring is first given room for, about ten seconds of them
const FIRST_TRACE_ROWS = 640

// The output is opaque and fully redrawn every frame, so the context skips alpha, depth and MSAA
export const CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: false,
  antialias: false,
  depth: false,
  stencil: false,
  preserveDrawingBuffer: false,
  powerPreference: 'high-performance'
}

// The settings the frame takes unchanged, by the store's keys: each is a number of FrameInput, of its title
// (TitleSettings) or of its composite (CompositeSettings) under its key, what it means is its spec's
// (simulation_specs.ts), and copyFrameSettings hands them all over in one loop a list. The title's and the
// composite's begin with those the composite reads as uniforms of their own, u_<key> (COMPOSITE_SENT and
// TITLE_SENT of composite_shader.ts), which composite sends in one loop; the rest are packed into a row of their
// part beside numbers worked out, or read here. A number worked out from several, or from one by more than a
// copy, keeps a name of its own
export const FRAME_COPIES = ['orbitStarSize', 'flightTintGradient', 'flightTintLimit', 'lightEnergy', 'cameraCutShift'] as const
export const TITLE_COPIES = [
  ...TITLE_SENT, 'titleTrailCopies', 'titleTrailLag', 'titleSpeckSize', 'titleCurrentSize', 'titleBeyondSpeed', 'titleWink',
  'titleSpiralRadius', 'titleSpiralMin', 'titleSpiralMax', 'titleBurnGrain', 'titleBurnFine', 'titleBurnEnds',
  'titleBurnRim', 'titleCurrentContrast', 'titleOrderReach', 'titleCaptureEdge',
  'titleReachFade', 'titleDustSize', 'titleDustClumps', 'titleDustLow', 'titleDustHigh', 'titleBurnMix',
  'titleBurnEdge'
] as const
export const COMPOSITE_COPIES = [
  ...COMPOSITE_SENT, ...FREE_LENS_KEYS, 'lensingFormed', 'discKelvin', 'gridHorizonCells', 'gridHorizonLine', 'gridHorizonHaze',
  'gridHorizonHazeFrom', 'gridHorizonHazeTo', 'gridHorizonCellsAround', 'gridHorizonShift', 'gridHorizonCompanion',
  'threeDFrontWaves', 'ringWidthMin', 'ringOffset', 'ringSoftness', 'ringGlowCore',
  'ringGlowSkirt', 'ringGlowCoreShare', 'ringGlowSkirtShare',
  'echoHoldThin', 'echoHoldThick', 'echoSwell', 'echoSwellMin', 'echoReach', 'lightCrossTime', 'lightPower',
  'echoPower', 'dustShock', 'dustBlowTime', 'dustShockOffset', 'dustShockSharpness', 'dustShockTint', 'dustLayers',
  'dustFineness', 'dustRoughness', 'dustEdge', 'dustContrast', 'dustGrain', 'dustGrainSize', 'remnantEmberAt',
  'remnantWhiteness', 'remnantDeep', 'remnantDim', 'starsPlacement', 'starsPerCell',
  'starsCellWarp', 'starsSkyEven', 'skyCenter', 'skySize', 'cosmicWebWidth', 'cosmicWebGalaxies', 'cosmicWebSize',
  'cosmicWebFill', 'cosmicWebClusters', 'cosmicWebVoids', 'cosmicWebSuperContrast', 'plasmaGrain', 'plasmaMottle',
  ...NEBULA_LAID, 'nebulaFlash', 'nebulaFlashDecay', 'starsTwinkle', 'starsTwinkleSpeed', 'starsFaintest', 'starFlareDecay',
  'vignetteStart', 'vignetteEnd', 'filmKnee', 'gridSkyHaze', 'gridSkyHazeSpan', 'gridSkySphere', 'gridSkySlant',
  'gridSkyDecades'
] as const
export type FrameCopy = typeof FRAME_COPIES[number]
export type TitleCopy = typeof TITLE_COPIES[number]
export type CompositeCopy = typeof COMPOSITE_COPIES[number]
// The state they are copied from: the scene's settings, whose defaults are the specs' (simulation_specs.ts)
export type FrameCopied = Readonly<Record<FrameCopy | TitleCopy | CompositeCopy, number>>

// Copies the settings the frame, its title and its composite take unchanged from `state` into `frame`,
// allocating nothing
export function copyFrameSettings (frame: FrameInput, state: FrameCopied) {
  for (let i = 0; i < FRAME_COPIES.length; i++) {
    const key = FRAME_COPIES[i]
    frame[key] = state[key]
  }
  const title = frame.title
  for (let i = 0; i < TITLE_COPIES.length; i++) {
    const key = TITLE_COPIES[i]
    title[key] = state[key]
  }
  const composite = frame.composite
  for (let i = 0; i < COMPOSITE_COPIES.length; i++) {
    const key = COMPOSITE_COPIES[i]
    composite[key] = state[key]
  }
}

/**
 * The programs an effect builds the first time it is drawn, but the composite's variants and the step's: each part by its
 * name, with how many programs it is made of (scripts/laws/film_programs.mjs holds the counts); the bodies' are their rows'
 * (bodies.ts). `flows` is the flows' strokes with the pass that times and cuts them, `disc` their
 * strokes on the traced disc's map, which takes that pass too;`echoTable` a still pair's table and `echoSheet` a moving one's, both its passes and its light front's two;
 * `system` a star system's passes, with the field's strokes under its bodies' depth, `neutron` the face of its neutron stars, `pulsar` their radio beams, `planet` the face of its mapped planets.
 * Which of them a frame takes is frameParts, and which a film's frames may, film_programs.ts.
 */
export const PROGRAM_PARTS = {
  nebula: 2, ...BODY_PARTS, flows: 2, disc: 1, echoTable: 1, echoSheet: 4,
  photons: 1, beams: 1, fieldRing: 1, marks: 1, orbitFramed: 1, system: 3, neutron: 1, pulsar: 1, planet: 1, sun: SUN_PROGRAMS, pairRays: 1, pairRaysSpun: 1, pairRaysClosing: 1, pairRaysClosingSpun: 1
} as const
export type ProgramPart = keyof typeof PROGRAM_PARTS
const PART_NAMES = Object.keys(PROGRAM_PARTS) as ProgramPart[]
// Each part's bit in a frame's sum of them
const PART = Object.fromEntries(PART_NAMES.map((name, index) => [name, 1 << index])) as Record<ProgramPart, number>
// The pass of a pair's rays by the frame's pairRaysOn, from 1
const PAIR_RAYS_PARTS = [PART.pairRays, PART.pairRaysSpun, PART.pairRaysClosing, PART.pairRaysClosingSpun] as const

/**
 * What a film's frames are drawn with beside the programs every scene has: the parts, the composite's variants and the step's
 * (step_gates.ts), and the variants whose newborn are carried through a past, none where the field starts as it is born
 */
export interface FilmPrograms {
  readonly parts: readonly ProgramPart[]
  readonly variants: readonly number[]
  readonly steps: readonly number[]
  readonly pasts: readonly number[]
}

/**
 * The composite's variants but those with a telescope's sky, in the order the page's defaults first draw them: the echo
 * (the opening's blast lights the dust), the traced disc, then those of more parts; and with Kerr's rays beside nothing, each other part by itself and the most at once. A lab, which has no film,
 * has them all built
 */
export const VARIANT_ORDER: readonly number[] = [
  4, SUPERNOVA_VARIANT + 4, SUPERNOVA_VARIANT, 1, 5, 12, 13, ...[1, 5, 12, 13].map(parts => SUPERNOVA_VARIANT + parts), FALLING_VARIANT,
  ...[0, 4, SUPERNOVA_VARIANT + 4, 1, 12, SUPERNOVA_VARIANT + 13].map(parts => SPUN_VARIANT + parts),
  ...[0, 1, 4, 12, SUPERNOVA_VARIANT + 13].map(parts => PAIR_VARIANT + SPUN_VARIANT + parts)
]

// The bodies drawn by passes of their own, their parts beside their bits
const BODY_ROWS = Object.values(BODIES).map(({ asked, parts, falls, create }) => ({
  asked: asked as (frame: BodiesInput) => boolean, falls: falls as boolean, create: create as (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null) => BodyPass<BodiesInput>,
  parts: Object.entries(parts as Record<string, BodyPart>).map(([name, part]) => ({ bit: PART[name as ProgramPart], taken: part.taken }))
}))

/** The parts a frame is drawn with, the sum of their bits, by the numbers the scene laid it in; allocates nothing */
function frameParts (frame: FrameInput): number {
  const c = frame.composite
  let sum = c.nebula > 0 ? PART.nebula : 0
  for (let row = 0; row < BODY_ROWS.length; row++) {
    const { asked, falls, parts } = BODY_ROWS[row]
    // A camera falling into the hole sees none of what stands in it (FALLING_VARIANT)
    if (!asked(frame) || (c.fallU > 0 && !falls)) continue
    for (let part = 0; part < parts.length; part++) if (parts[part].taken(frame)) sum |= parts[part].bit
  }
  for (let slot = 0; slot < frame.flows.length; slot++) {
    if (frame.flows[slot].brightness > 0 && frame.flows[slot].count > 0) sum |= PART.flows
  }
  if ((sum & PART.flows) > 0 && c.discShare > 0) sum |= PART.disc
  if (c.echo > 0 && c.echoPair > 0 && c.echoTraced > 0) sum |= c.echoMoving > 0 ? PART.echoSheet : PART.echoTable
  if (frame.grid.throat > 0) {
    if (frame.photons.brightness > 0 && frame.photons.count > 0) sum |= PART.photons
    if (frame.beams.brightness > 0) sum |= PART.beams
    if (frame.fieldRing.brightness > 0) sum |= PART.fieldRing
    if (frame.marks.count > 0) sum |= PART.marks
  }
  if (frame.orbitCount > 0 && frame.orbitFramed) sum |= PART.orbitFramed
  // A falling camera's frame takes them too, though its picture shows no body (system_pass.ts)
  if (frame.system.shown > 0) sum |= PART.system
  for (let i = 0; i < frame.system.shown; i++) {
    if (frame.system.faces[i] === FACE_NEUTRON) sum |= PART.neutron
    else if (frame.system.faces[i] === FACE_PLANET) sum |= PART.planet
  }
  if (frame.system.beaming > 0) sum |= PART.pulsar
  if (frame.system.shown > 0 && frame.system.sun.on) sum |= PART.sun
  if (c.pairRaysOn > 0) sum |= PAIR_RAYS_PARTS[c.pairRaysOn - 1]
  return sum
}

/**
 * The variant of the composite a frame wants, by what it shows: a telescope's sky, a camera falling into the hole, the
 * layers the bodies drawn by passes of their own lie in, the traced disc,
 * the echo and its pair in motion, Kerr's rays (`kerr`), and two holes by the light followed round both (`pair`). The one
 * home of which stand together: a frame asks it (composite) and so does a film's list (film_programs.ts). A falling
 * camera's stands alone
 */
export function compositeVariant (telescope: boolean, falls: boolean, layers: boolean, disc: boolean, echo: boolean, moving: boolean, kerr: boolean, pair: boolean): number {
  return (telescope ? TELESCOPE_VARIANT : 0) + (pair && !falls ? PAIR_VARIANT : 0) + (kerr && !falls ? SPUN_VARIANT : 0) +
    (falls ? FALLING_VARIANT : (layers ? SUPERNOVA_VARIANT : 0) + (disc ? 1 : 0) + (echo ? 4 : 0) + (echo && moving ? 8 : 0))
}

// Every length here is in CSS pixels; the renderer scales to device pixels
export interface CompositeSettings extends Record<CompositeCopy, number>, PairRaysLaid {
  time: number
  holeX: number
  holeY: number
  // The main hole's shadow where the scene's camera sees it, CSS pixels on the plane square to its direction,
  // and the projection of CRITICAL_IMPACT r_s at its distance, its mass over that distance (the far field's
  // measure, which the Einstein rings go by)
  horizon: number
  holeProjected: number
  einstein: number
  // The ring by the hole's mass alone, and the lens's knobs (hole_lens.ts)
  einsteinMass: number
  holeLens: HoleLens
  // The Ray Traced lens: 1 / the camera's distance in Schwarzschild radii (0 = no lens), the camera's
  // focal length (a direction theta from the hole lies traceScale * tan(theta) from it, on the plane square to
  // the hole's direction); the share of the bend shown is lensingFormed
  traceU: number
  traceScale: number
  // The camera that moves with the growth (F41): the hole's growth H r_s / c (0 = the static camera) and 1 / the
  // growth's own horizon in its r_s
  traceGrowth: number
  traceHorizon: number
  // The traced disc (disc_trace.ts): its share (0 = off, and the flows are drawn as strokes), how much of what
  // is behind it a stroke hides, the Doppler shift as a multiple of nature's, the share of its colour a
  // doubling of the shift turns, the power of a thin disc's heat (0: none, the flows' own colours), what the
  // colour of a black body at its hottest ring's heat (discKelvin) is multiplied by (heatScale), its map's
  // reach in black hole radii, and the equator's two directions and the axis the disc turns about
  // (anticlockwise seen from its tip) as the camera sees them, row by row; its gas's inner edge, the last
  // stable orbit of its tilt round the spin, in Schwarzschild radii, log2 of its hottest ring's flux and the
  // spin of the equator's disc with that edge (disc_heat.ts)
  discShare: number
  discHide: number
  // The surface of a body of the list in the main hole's stead, r_s (0: none), which ends a ray that meets it
  discSurface: number
  discDoppler: number
  discTint: number
  discHeat: number
  discHeatScale: number
  discReach: number
  // The scene's axes along the line to the main hole (spinsAtHoles of camera_pose.ts), which its handles are laid by
  holeTurn: Float64Array
  discTurn: Float32Array
  // The disc along the line to its hole (layTracedDisc of disc_trace.ts): its first two directions, the axis its gas turns
  // about and the way it faces, the first two and the last the map's (sendFlow); its hole's motion in a pair and the other
  // hole (u_discCarried, u_discBeside)
  discSeen: Float32Array
  discCarried: Float32Array
  discBeside: Float32Array
  discLast: number
  discPeak: number
  discSpin: number
  // The doublings growing space stretches the disc's light by for each of the lens's Schwarzschild radii of its way
  // to the camera (grownPerPixel of shift_light.ts, E9), 0 with no growth
  discGrowth: number
  // Growing space's stretch of what the composite draws at the holes (E9; all 0 with no growth): the doublings of the
  // straight line from the main hole to the camera and of that from the second (grownPerPixel of shift_light.ts times
  // each)
  stretchMain: number
  stretchCompanion: number
  // The hole's spin (a/M, 0 = none), the angle between its axis and the line to the camera and the turn
  // of the axis on the screen from up, radians; the outline of its shadow (kerr_shadow.ts)
  spin: number
  spinTilt: number
  spinAxis: number
  shadowShape: ShadowShape
  // The grid on the horizon: its brightness (0 turns it off); the camera it is seen from and the scale of the
  // picture, as traceU and traceScale but with the lens off too; the axis it is drawn about, as spinTilt and
  // spinAxis but kept while the hole does not spin; the longitude of the camera's meridian less the turn the
  // horizon has made, radians, and the horizon's rate of turn, radians per M
  // 1 while the scene is drawn by Kerr's rays (drawsKerrRays of lens_trace.ts)
  kerrRays: number
  horizonGrid: number
  horizonGridU: number
  // The main hole's growth H r_s / c while the camera moves with the growth (F41), 0 for the static camera
  horizonGrowth: number
  horizonGridScale: number
  horizonTilt: number
  horizonAxis: number
  horizonTurn: number
  horizonRate: number
  // The second hole's grid, seen at companionGridScale pixels of tan(angle) from
  // that hole (CSS pixels) by a camera 1 / companionGridU of its Schwarzschild radii away, about an axis tilted
  // companionGridTilt from the line to the camera and turned companionGridAxis on the screen, with the
  // camera's meridian at companionGridTurn less the turn its horizon has made, its spin companionGridSpin and
  // that horizon turning at companionGridRate radians per M
  companionGridScale: number
  companionGridTurn: number
  companionGridU: number
  companionGridRate: number
  companionGridSpin: number
  companionGridTilt: number
  companionGridAxis: number
  ring: number
  // Doppler Contrast as Follow Spin turns it toward the spin's own
  ringDoppler: number
  // Radians
  ringSide: number
  // The camera that falls into the hole (layFall of falling_camera.ts): 1 / its distance in Schwarzschild radii (0: none
  // falls), straight up in its frame, the angle from it the dark begins at, Redshift's multiple and the heats of the
  // stars' two tints and of the dust's starlight, kelvin
  fallU: number
  fallUp: Float64Array
  // What it counts a photon's energy and its way in by (fallFrame)
  fallFrame: Float64Array
  fallEdge: number
  // The camera's turn with Look in it, and, round a hole that spins, its frame (fallSpunFrame) and its north and east
  fallTurn: Float64Array
  fallSpun: Float64Array
  fallNorth: Float64Array
  fallEast: Float64Array
  fallRedshift: number
  fallWarm: number
  fallCool: number
  fallDust: number
  // Its exposure in doublings, and the cosmic background's heat (0: none) and gain (fall_light.ts)
  fallStops: number
  fallBackground: number
  fallBackgroundGain: number
  // What the nebula's two colours take of its gas's light (gasTaken of gas_light.ts)
  fallGas: Float64Array
  // The doublings all light reaches the camera bluer by for its own climb out of the holes' wells (climbSeen)
  cameraClimb: number
  // Radians the energy pattern has turned
  ringPhase: number
  ringBase: number
  ringFeed: number
  // How far from the hole the ring and its glow are drawn, in shadow radii
  ringReach: number
  // The rim of a world of the list in the main hole's stead, in its shadow's radii; 1 where none stands there
  worldRim: number
  // The ring's colour and what its approaching and receding sides turn toward
  ringColor: SceneColor
  ringApproaching: SceneColor
  ringReceding: SceneColor
  // Explosion center and its light
  centerX: number
  centerY: number
  starGlow: number
  starRadius: number
  sourcePower: number
  glareRadius: number
  exposure: number
  lightRadius: number
  lightWidth: number
  // The light front's and the echo's brightness now, Light Power and Echo Power as they have faded since the
  // blast (blast.ts)
  lightPowerNow: number
  lightSpeed: number
  echoPowerNow: number
  waveRadius: number
  // Where the matter front left from, CSS pixels, the Blast Clock's seconds since, the power of them it has grown by, and
  // where it stood till it left, CSS pixels
  waveLeft: number
  waveSince: number
  wavePower: number
  waveStood: number
  waveStrength: number
  waveWidth: number
  remnantGlow: number
  remnantRedshift: number
  remnantRadius: number
  // The ringing horizon's shape on the picture, a share of its radius for the direction n there, as harmonics of
  // its angle: the mean, then h_1 to h_5 (real, imaginary), mean + sum_k Re(h_k (n.x + i n.y)^k); zeros leave it
  // round
  holeOval: Float32Array
  // A struck hole's mass quadrupole in the camera's right, down and ahead, M^3 (xx, yy, zz, xy, xz, yz), and its
  // part of holeOval (the mean, h_2, h_4), which the composite bends far light by (ringBend in ring_modes.ts);
  // zeros while it does not ring
  ringBend: Float32Array
  // The camera in a struck hole's field (cameraWave in camera_wave.ts): each tone at the camera, J and the
  // camera's distance in M; its last float 1 while the camera stands in the field
  cameraWave: Float32Array
  // The camera's own motion (layCameraMotion in camera_motion.ts): its velocity along its right, down and ahead, shares of
  // light's speed, and 1 / g, 0 for one seen at rest; the zoom the layers are drawn at for it, the point it holds and how
  // far past the picture they reach (layMotionLens); the picture's middle and focal length. CSS pixels
  cameraMotion: Float32Array
  motionLens: Float32Array
  motionEye: Float32Array
  // The gravitational waves, which the sheet draws (waveSheet in space_grid.ts) and the composite does not: a
  // wave moves no picture across its path (docs/scene.md, "Every gravitational wave"). The terms of a struck
  // hole whose wave is out (ring_modes.ts), RING_TERM_FLOATS each, along the sheet's two directions (ringForms)
  ringSheet: Float32Array
  // The wave of the hole two leave instead (merger_ring.ts): its table, MERGER_ROWS rows of MERGER_SAMPLES
  // texels, sent when its version moves; 1 while the waves read it, and the seconds of its first sample from the
  // merger and of a sample
  mergerTable: Float32Array
  mergerVersion: number
  mergerOn: number
  mergerStart: number
  mergerStep: number
  // The wave a struck hole or the hole two leave sends: its reach, its strain's h D / 2 at the distance D times
  // a shadow radius (CSS pixels squared; 0 turns it off), seconds since it left the hole, and its source's size,
  // the horizon, within which the wave is the one at its edge (sheetWave in sheet_glsl.ts)
  gravityWaveAmplitude: number
  gravityWaveTime: number
  gravityWaveRadius: number
  // The seconds either side of the moment two became one over which the wave of the hole they leave takes
  // over from the pair's, a quarter of its wobble (0 = a struck hole's), and the pixels the wave travels a
  // second
  gravityWaveHandover: number
  gravityWaveSpeed: number
  // A second black hole: its centre; its shadow (0 = none) and its Einstein ring where the scene's camera sees
  // them, CSS pixels on the plane square to its direction, as the main hole's; and the projection of
  // CRITICAL_IMPACT r_s at its distance
  companionX: number
  companionY: number
  companionRadius: number
  companionEinstein: number
  companionProjected: number
  // Its lens: its own spin (a/M, 0 = none), the turn of its axis on the screen, its axis's angle to the line to the
  // camera and its shadow's outline; its rays followed as the main hole's (G2: tracedLook of composite_lens.ts) from
  // a camera 1 / companionTraceU of its Schwarzschild radii away (0 = no lens), through companionTraceScale CSS
  // pixels of tan(angle) from it, companionTraceShare of the bend shown; its ring's Doppler contrast, the angle of
  // the bright side and the light of what falls in
  companionSpin: number
  companionSpinAxis: number
  companionSpinTilt: number
  companionTraceU: number
  companionTraceScale: number
  companionTraceShare: number
  companionShape: ShadowShape
  companionRingDoppler: number
  companionRingSide: number
  companionRingFeed: number
  // Its light with nothing falling in: Base Light, which the main ring's (ringBase) gives up under the traced disc
  companionRingBase: number
  // The pair's spiral gravitational wave, which the sheet draws: its reach, as the ringing's (0 = off), its
  // source's size, the orbit of the farther of the two (CSS pixels), and how far its arms turn per pixel of
  // distance
  pairWave: number
  pairSource: number
  pairPitch: number
  // Once the two are one: seconds since then (negative before), and the seconds over which the pair's
  // wave gives way to the ringing that follows it out
  pairFront: number
  pairFrontSoft: number
  // Two holes, each seen through the other's rays (layPairBends of pair_sight.ts): how far the farther stands behind the nearer over its own distance, below 0 where the companion is
  // the farther, and which one's shadow covers the other's ring, from -1 (the main hole's, wholly) to 1 (the
  // companion's, wholly), 0 while the two stand side by side
  pairBehind: number
  pairNearer: number
  // Where each hole's middle is drawn, CSS pixels: holeX, holeY and companionX, companionY as the other hole's rays
  // show them
  holeShownX: number
  holeShownY: number
  companionShownX: number
  companionShownY: number
  // The camera's turn, row by row: where its right, its down and its line of sight point in the scene. The sky
  // is seen through it
  turn: Float32Array
  // The field's vanishing point, CSS pixels, which Sky Center (skyCenter) moves the sky's centre toward
  skyVanishX: number
  skyVanishY: number
  backgroundStars: number
  // The nebula's brightness (0 turns it off), the share of its dust there is, and the colours of its three lights:
  // hydrogen's, oxygen's and the starlight its dust scatters
  nebula: number
  nebulaShare: number
  nebulaHydrogen: SceneColor
  nebulaOxygen: SceneColor
  nebulaStarlight: SceneColor
  // How far its two shells have turned past the camera, a quaternion each (nebulaDrifted in composite_sky.ts)
  nebulaTurn: Float64Array
  // A background star: the two colours its tint lies between and the spread of its bell of light (the square
  // of its radius, CSS pixels)
  starWarm: SceneColor
  starCool: SceneColor
  starSpread: number
  // The light echo on a sheet of dust (blast_echo.ts): 1 while it is drawn (the composite's variant with it),
  // 1 / the camera's distance from the blast and the sheet's depth toward the camera, in the hole's r_s or, with
  // no hole, in CSS pixels of the blast's depth, the share of the hole's bend its light takes, and the CSS
  // pixels of that unit at the blast's depth, the measure its fronts are drawn in
  echo: number
  echoCamera: number
  echoDepth: number
  echoTraced: number
  echoUnit: number
  // Round one hole while the camera moves with the growth (F41, echoLine of blast_echo.ts): the carry, how much
  // sooner the blast's light reached where the camera stood when it saw the blast's own light than where it stands,
  // in that hole's r_s / c, below 0 while space shrinks; the turnaround radius's lift past the photon sphere, that
  // radius and the hole's horizon in the growth, in its r_s. 0 else
  echoCarry: number
  echoLift: number
  echoTurn: number
  echoDeep: number
  // Round a pair (F13, echoPairFrame in blast_echo.ts): 1 while the echo is drawn round two holes, where each
  // stands on the picture now, CSS pixels, the main hole's distance from the camera and the r_s that bends its light, the second's distance and r_s, all in
  // the main hole's r_s; echoDepth and echoUnit are then in it too, echoUnit at the blast's depth
  echoPair: number
  echoMainX: number
  echoMainY: number
  echoSecondX: number
  echoSecondY: number
  echoMainFar: number
  echoMainSize: number
  echoSecondFar: number
  echoSecondSize: number
  // Round a pair that moves or spins (F16, blast_echo_moving.ts): 1 while the pair turns or a hole spins and the
  // echo's light is bent; the pair's turn in the sky camera's frame (x right, y down, z ahead), its axis times
  // its rate in radians per r_s / c of the world's light; how many times slower than the world's the blast's
  // light runs; how long ago the star exploded, in r_s / c of the world's light; and each hole's spin, chi along
  // its axis, in that frame
  echoMoving: number
  echoTurnX: number
  echoTurnY: number
  echoTurnZ: number
  echoSince: number
  echoFirstSpinX: number
  echoFirstSpinY: number
  echoFirstSpinZ: number
  echoSecondSpinX: number
  echoSecondSpinY: number
  echoSecondSpinZ: number
  // The pair's clock at the frame, in that frame (PAIR_CLOCK of pair_clock.ts): where it closes, turns its plane
  // or merges, the holes at every moment of the light's run
  echoClock: Float64Array
  // The blast's light at a grain of that sheet, by its distance from the blast: the front's and the echo's
  // fade a CSS pixel out (their strength at the blast lightPower and echoPower), and the CSS pixels over which
  // the matter front's push is spent (its flare on the dust at the blast dustShock)
  echoFrontFade: number
  echoGlowFade: number
  echoShockReach: number
  // The matter front's flare on the dust now, Dust Shock by the wave's strength (blast.ts)
  dustShockNow: number
  // CSS pixels per second the dust drifts, and the way it is read from as it drifts
  dustDrift: number
  dustDriftX: number
  dustDriftY: number
  // The cosmic web: brightness (0 = off), a void's width in CSS pixels, and its colour
  web: number
  webCell: number
  // The radius round the sky's centre the web is faded inside, CSS pixels (0: none)
  webHole: number
  webColor: SceneColor
  // The share of today's stars the web's galaxies held when the light we see of them left, at even steps of the
  // way from the sky's centre to the plasma's wall (WEB_STARS of them, fillWebStars in cosmic_clock.ts), read
  // while the plasma stands round the web
  webStars: Float64Array
  // The primordial plasma: brightness (0 turns it off), the wall's radius and the depth past it where it is
  // hottest in CSS pixels, and its colours at the wall and where it is hottest
  plasma: number
  plasmaRadius: number
  plasmaDepth: number
  plasmaColor: SceneColor
  plasmaHot: SceneColor
  // The cell size of the flat grid on the sky behind the black hole (its brightness gridSky, 0 off)
  gridCell: number
  // How far that grid is drawn in towards the hole (0 leaves it flat), and the colour of every grid
  gridPull: number
  gridColor: SceneColor
  // The white hole: the share of the shadow its surface's light fills (0 = a black hole's shadow), and that light's colour
  whiteHole: number
  whiteColor: SceneColor
  // The frame's short side in CSS pixels, which each power of ten of the sky grid's cell is measured against
  gridSide: number
  // Colours of the blast and of the title
  colorFlash: SceneColor
  colorLight: SceneColor
  colorDust: SceneColor
  colorTitle: SceneColor
  colorEmber: SceneColor
  // Camera and film
  cameraZoom: number
  // The point of the frame the zoom leaves where it is
  zoomX: number
  zoomY: number
  shakeX: number
  shakeY: number
  // Height of each black bar
  letterbox: number
}

export interface TitleSettings extends Record<TitleCopy, number> {
  alpha: number
  // Centre in CSS pixels
  x: number
  y: number
  reveal: number
  dissolve: number
  // The black hole's gravity relative to its default; 0 leaves the crumbling dust where it is
  pull: number
  // Radians the falling dust turns around the hole
  swirl: number
  // Reach of gravity and radius of no return, CSS pixels
  reach: number
  capture: number
  // Size of the title relative to its sprite
  scale: number
  // CSS pixels
  grain: number
  // 0..1 progress of the title burning away
  burn: number
  // 0..1 how far the title has been drawn towards the hole
  fall: number
}

// The bodies drawn by passes of their own are BodiesInput's (bodies.ts)
export interface FrameInput extends FieldInput, Record<FrameCopy, number>, Omit<BodiesInput, 'composite'> {
  // A shape the field gathers into, its numbers beside the step's (layShape in step_shape.ts), which the step's
  // runner is handed through the shape's census (shape_census.ts)
  shape: ShapeStep
  // The bodies of a star system as the camera sees them (layStarSystem in system_light.ts), which its own passes draw
  system: SystemFrame
  background: readonly [number, number, number]
  // False keeps the scene texture as it is (a frozen frame) and only recomposites it
  updateScene: boolean
  // False draws into the scene only and shows nothing: a film's extra step between two of its frames
  present: boolean
  // True steps the field and keeps what a later frame reads of this one, and draws nothing: no stroke, no fade, no line. The
  // trails are then to be laid again by the frames before the first that is seen (LAID_AGAIN)
  matterAlone: boolean
  // The trails: the e-folds of their light they lose over a 60 Hz frame (trailRate)
  fadeRate: number
  // Whether the camera's own motion is kept out of them (Camera Trails off; steady_trails.ts)
  steadyTrails: boolean
  // Stars in orbit: `orbitRow` holds the stretch each of the `orbitCount` stars is flying, in the scene's
  // three coordinates, in Schwarzschild radii from the black hole. The renderer keeps the stretches and
  // draws the traces from them
  orbitCount: number
  orbitRow: Float32Array
  // True when the row is a new one, kept beside the earlier rows; false when it redraws the last row
  orbitRowNew: boolean
  // Brightness every trace has lost since the traces began; a stretch is dark once this has grown by 1
  // since it was flown
  orbitDimmed: number
  // True while a stretch still lit was flown round a spinning hole, whose ends carry the frame of the observer
  // who turns with space there (STRETCH_FRAME of orbiters.ts): the orbit program reads it only then
  orbitFramed: boolean
  // The black hole the orbits circle, and CSS pixels in a Schwarzschild radius
  orbitX: number
  orbitY: number
  orbitUnit: number
  // A pair's holes as the stars beside each are moved with it (turnedOrbit of line_shaders.ts), along the camera's right,
  // down and ahead, CSS pixels at the pivot's depth: how far from where the frame has it the main one is drawn and how far
  // its own space reaches (0: no pair), the same of the second, then where the second stands from the main one
  orbitBeside: Float32Array
  // The camera sees the orbits through its turn: the columns of it (where it sends the scene's x, then y,
  // then z, three numbers each), its focal length in CSS pixels and the black hole's distance in the same
  // pixels (below 0: behind the camera, not drawn), which the flows are set at too
  orbitTurn: Float32Array
  orbitFocal: number
  // Each hole's spin as the stars move round it, the main one's and from 4 the second's: its unit axis in the scene's
  // axes, turned round where their time runs backwards, and chi (0: none), which Kerr's ray of each of its images
  // takes (starKerr of line_shaders.ts, F40)
  orbitSpin: Float32Array
  orbitDepth: number
  doppler: number
  // The tint that shift gives the particles: its colours round the vanishing point and toward the edges
  tintAhead: SceneColor
  tintEdge: SceneColor
  // the colour it turns past a quarter turn off the line of flight, whole straight behind it
  tintBehind: SceneColor
  // The colours a particle's light turns toward as its own motion shifts it bluer (coming) and redder
  // (going): the photon ring's Approaching Side and Receding Side
  shiftToward: SceneColor
  shiftAway: SceneColor
  // What the colour of a disc's gas, a black body at the heat it is seen at (heatColor), is multiplied by:
  // (Disc Temperature / 1e6 K)^4 over the luminance of a black body at Disc Temperature (heatScale)
  heatScale: number
  // Vanishing point of the particle field in CSS pixels, then the line of flight the doppler tint is
  // measured from: where the field's far end lies for the camera (the scene's +z through the camera's
  // turn, 0, 0, 1 straight on) and the focal length in CSS pixels
  vanishX: number
  vanishY: number
  flightX: number
  flightY: number
  flightZ: number
  flightFocal: number
  // A camera that zooms by more than this ratio in one frame, or moves the picture by more than cameraCutShift
  // CSS pixels, has cut: the particles' strokes then start afresh instead of crossing the screen
  cutZoom: number
  // Photon ring energy around the circle, RING_BINS values
  ringTexels: Uint8Array
  // False while nothing feeds the ring: its energy is not read then, so it is not uploaded
  ringFed: boolean
  title: TitleSettings
  composite: CompositeSettings
  // The space sheet, drawn over the finished frame
  grid: GridSettings
  // The space lattice, drawn into the orbits' layer and read through the lens
  lattice: LatticeSettings
  // The flows (flows.ts), drawn into that layer too: one record for each slot, each with its own plane as
  // the camera sees it, set at the black hole's distance with orbitFocal
  flows: FlowSettings[]
  // Which set of numbers the flows' particles start from (Flow Seed, a whole number; 0 the set in the code)
  flowSeed: number
  // The halo a camera spreads round whatever is bright, laid over the finished frame and the sheet
  bloom: BloomSettings
  // A photograph's detector and filters (film_look.ts), laid on the whole frame before its grade
  photo: PhotoLaid
  // The film's grade (grade.ts), the last thing done to the frame, the halo included
  grade: GradeSettings
  // The photons of the sheet's flash (photons.ts), drawn on the sheet over it
  photons: PhotonSettings
  // Sheet Beams' two beams along the dented surface (beams.ts), drawn by the photon program
  beams: BeamSettings
  // The dashed circle where Light Front's field for light ends (field_ring.ts), drawn by the photon program
  fieldRing: FieldRingSettings
  // Sheet Marks (sheet_marks.ts): the traced path of light and its twin, the spin's axis, the drag's rings
  marks: SheetMarks
}

// The bloom (Bloom, Bloom Threshold, Bloom Knee, Bloom Reach, Bloom Tail, Bloom Color): 0 strength, with no
// grade either, draws the frame straight to the screen, with no pass and no texture more
export interface BloomSettings {
  strength: number
  // Where the light the halo takes begins, and the half width of the soft edge round it, levels of light (1 white)
  threshold: number
  knee: number
  // The radius of the widest halo, a share of the frame's height
  reach: number
  // The light of each wider level as a share of the one inside it
  tail: number
  color: SceneColor
}

export interface ParticleRenderer {
  resize: (width: number, height: number, pixelRatio: number, screenRatio: number) => void
  // Whether the picture is smoothed as it is put on the screen (Antialiasing), and the tables that takes (screen_pass.ts)
  setSmooth: (smooth: boolean) => void
  setSmaaTables: (tables: SmaaTables) => void
  setTitle: (sprite: TitleSprite) => void
  setPlanetMap: (map: TexImageSource) => void
  setEarth: (painter: EarthPainter) => void
  clearScene: () => void
  // Draws a frame, and with `beside` a second view of the matter it steps over a window of the picture
  render: (frame: FrameInput, beside?: SecondDrawn | null) => void
  // Only carries the newborn on through their past, as render does first, and draws nothing: a past begun
  // goes on with the numbers `frame` holds (scene.settle)
  settle: (frame: FrameInput) => void
  // Hands the programs built only when an effect first turns on (the composite's variants, the echo's tables,
  // the photons' and the marks') or on demand (the trails' brightest) to the driver, in two stages, so they
  // compile on its threads while the scene runs; true once every one is started, and until then the page asks
  // again, its second stage starting once the driver has the first
  prepare: () => boolean
  // How many parts the last frame left out while the driver compiled their programs: 0 once the page's frame
  // shows every part it sets (a measure waits for it)
  compiling: () => number
  // How many programs a frame drawn whole may take that the driver still compiles, every one of them started by
  // the call: a film's render asks until it is 0 before its first frame, so no frame of it waits for the driver
  waiting: () => number
  // The programs a film's frames take (film_programs.ts), which waiting then starts and counts, and no other: before it
  // is told, and for a lab, every one there is. Told anew, it starts those it has not
  expect: (programs: FilmPrograms) => void
  // From now on every frame is drawn whole, waiting for the program of a part it shows that the driver still
  // compiles (a film's render, the labs); the page's frame leaves such a part out until the driver has it
  drawWhole: () => void
  // Copies what the renderer keeps from one frame to the next into `into` (made when null): its `own` whole, and on
  // the card the trails, the layers a frame that moves nothing shows again, the field and the orbits' traces. A
  // load puts a copy back, works the tables the card holds out again from `own`'s keys and sends again what goes
  // by a version, and returns false when it no longer fits (the size changed since); a drop lets its memory go
  save: (into: RendererCopy | null) => RendererCopy
  load: (copy: RendererCopy) => boolean
  // Draws again what a copy does not hold and the next frame reads, from the frame put back with it: a star system's
  // layer, whose bodies' trails the next frame's are parted from
  layAgain: (frame: FrameInput, beside?: FrameInput | null) => void
  // Makes the second view, at so many device pixels a CSS pixel, for a copy that holds one
  openSecond: (ratio: number) => void
  drop: (copy: RendererCopy) => void
  // The field's records as the last step left them, read back from the card (`read` in field_feedback.ts):
  // for scene.measure, on demand, and never for a frame
  readField: () => Float32Array
  // The mean light of a patch of the trails, `w` x `h` device pixels from `x`, `y` (from the top left), in
  // linear light, each colour alike: behind the holes and in front of them (0 while nothing stands in front).
  // Read back from the card, for scene.measure, on demand and never for a frame
  readLight: (x: number, y: number, w: number, h: number) => TrailLight
  // The brightest light the trails hold, behind the holes or in front of them, in linear light, a colour at a
  // time: found by a pass over them and read back from the card, which waits for it, on demand and never for
  // a frame (a paused film's tail, film_live.ts). Null until the pass's program is built, which prepare or the
  // first ask starts
  brightest: () => number | null
  // Whether a field of these gates (step_gates.ts) can be stepped now, and whether it only waits for its program
  // (FieldFeedback.stands, coming)
  fieldStands: (gates: number) => boolean
  fieldComing: (gates: number) => boolean
  // The steps of the newborn's past begun and still to run (`past` in field_feedback.ts), and its steps in all;
  // 0 while none is
  fieldPast: () => number
  fieldPastSpan: () => number
  // The work the last settle spent placing newborn on the main thread (`placeSpent` in field_feedback.ts)
  fieldPlaceSpent: () => number
  dispose: () => void
}

export interface TrailLight {
  behind: number
  front: number
}

/** A second view of the matter a frame steps (renderer.render): its own frame, the device pixels a CSS pixel its picture is drawn
 *  at, and the window it shows of that picture's middle: the window's own middle and its sides, shares of the screen */
export interface SecondDrawn {
  frame: FrameInput
  ratio: number
  x: number
  y: number
  width: number
  height: number
}

// What a view keeps between frames, copied
export interface ViewCopy {
  // Its size and its device pixels a CSS pixel
  width: number
  height: number
  ratio: number
  // Its `own` whole, every number a frame reads from the one before (state_copy.ts), with the first's what the views share
  own: StateCopy | null
  scene: CopyTarget | null
  // The layers, each held only while it holds light (null: it did not)
  front: CopyTarget | null
  lines: CopyTarget | null
  frontLines: CopyTarget | null
  disc: CopyTarget | null
  discKept: boolean
}
const createViewCopy = (): ViewCopy => ({ width: 0, height: 0, ratio: 1, own: null, scene: null, front: null, lines: null, frontLines: null, disc: null, discKept: false })

// What the renderer keeps between frames, copied (save above): the first view's, and the second's while a frame has one;
// `bytes` the memory it takes, on the card and off it
export interface RendererCopy extends ViewCopy {
  second: ViewCopy | null
  field: FieldCopy | null
  // The trails' ring of traces, its stretches (0: no trace was kept)
  traces: { buffer: WebGLBuffer | null, bytes: number } | null
  traceRoom: number
  // What the bodies drawn by passes of their own carry from step to step (BodyPass), by their rows
  bodies: unknown[]
  bytes: number
}
// The layers of a copy that a file of it may leave out (copy_file.ts): the trails, whose light goes out, and the lines,
// drawn anew by every frame that moves. Put back without them the frames after the copy lay them again
export const LAID_AGAIN = ['scene', 'front', 'lines', 'frontLines'] as const satisfies readonly (keyof RendererCopy)[]

// Sends a hole's direction and the right and down square to it (holeFrame, written into `frame`)
function sendHoleFrame (gl: WebGL2RenderingContext, ahead: CachedUniform, right: CachedUniform, down: CachedUniform, x: number, y: number, focal: number, frame: Float64Array) {
  holeFrame(x, y, focal, frame)
  setUniform3f(gl, ahead, frame[0], frame[1], frame[2])
  setUniform3f(gl, right, frame[3], frame[4], frame[5])
  setUniform3f(gl, down, frame[6], frame[7], frame[8])
}

// The radius of what stands at the main hole as it is drawn, CSS pixels: its shadow, or a world in its stead, which the sheet's
// lines and the photons on it clear round as they clear a shadow
const drawnAtHole = (composite: CompositeSettings) => composite.horizon * composite.worldRim

// The scene's context of the canvas, or why the browser gave none (webgl2Context)
export function getRenderingContext (canvas: HTMLCanvasElement): WebGL2RenderingContext | string {
  return webgl2Context(canvas, CONTEXT_ATTRIBUTES)
}

// e^(x * factor) for the composite shader, which takes it as 2^(x * rate). The shader's compiler turns
// exp(x) into 2^(x * log2 e) and, where the factor is a number written in the shader, folds the two into
// one constant in single precision. A uniform cannot be folded, so the same fold is done here: the number
// the code held gives the bytes it gave
const LOG2_E = Math.fround(Math.LOG2E)
const expRate = (factor: number) => Math.fround(Math.fround(factor) * LOG2_E)
// The same for e^(-x / seconds), a fall to about a third in that time
const decayRate = (seconds: number) => -Math.fround(Math.fround(1 / Math.fround(seconds)) * LOG2_E)

// Whether two byte rows of one length hold the same bytes
function sameBytes (a: Uint8Array, b: Uint8Array) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false
  return true
}

// The uniforms every line program takes its side of the holes by (SIDE_GLSL), and the light the camera's own
// climb gives it
type SideUniforms = RowUniforms<typeof SIDE_ROWS> & { seen: CachedUniform, order: CachedUniform }

/**
 * Draws the particle field with WebGL:
 * 1. fades the persistent scene texture, which holds the trails' light in half floats, linear light above
 *    black, by the share of it a frame's fade takes,
 * 2. stamps every particle segment as one instanced, anti-aliased round-capped quad, adding the light
 *    the particle gave off over the frame to what is there, and draws the traces of the orbiting stars
 *    into their layer, both already at the camera's zoom,
 *    While something can stand in front of the black holes, what lies nearer the camera than them
 *    goes into a second scene texture, faded the same way, and a second layer of lines: one draw
 *    writes both targets, each stroke into the one on its side,
 * 3. composites the scene to the screen through the black hole shader, which also lays the
 *    title behind the lens so it bends like starlight, and lays the front layers over the holes
 *    where the pixel is, unbent and uncovered,
 * 4. while the space sheet is on, draws its lines over the frame, keeping the brighter of the two.
 * Returns null when a program fails to build.
 */
// What the pass that cuts a line's trails keeps (orbitCutVertexShaderSource, trailCuts in line_shaders.ts),
// FLOW_TURN_FLOATS a trail in this order, a flow's with its points' light times after them (FLOW_KEPT_FLOATS), and
// where the table reads it, each attribute on a location of the table program's own array (drawTable)
const FLOW_TURN_VARYINGS = ['v_turns0', 'v_turns1', 'v_turns2', 'v_turns3', 'v_turns4', 'v_turns5', 'v_asks'] as const
const FLOW_KEPT_VARYINGS = [...FLOW_TURN_VARYINGS, 'v_left0', 'v_left1', 'v_left2', 'v_left3', 'v_left4', 'v_left5'] as const
const FLOW_LOOKUP_ATTRIBUTES = {
  a_turns0: 0, a_turns1: 1, a_turns2: 2, a_turns3: 3, a_turns4: 4, a_turns5: 5, a_asks: 6,
  a_left0: 7, a_left1: 8, a_left2: 9, a_left3: 10, a_left4: 11, a_left5: 12, a_sums: 13, a_total: 14, a_seed: 15
} as const
const FLOW_LOOKUP_ATTRIBUTE_COUNT = Object.keys(FLOW_LOOKUP_ATTRIBUTES).length
// Where in the cuts' buffer the first trail's numbers begin, after the zeros the sums read ahead of it, at the
// longer of the two lines' strides so both leave them zeros, and where among a trail's its asks stand, in bytes
const FIRST_KEPT = FLOW_CUT_AHEAD * FLOW_KEPT_FLOATS * 4
const ASKS_AT = 6 * 4 * 4

// The renderer's programs, handed to the driver and not yet waited for (startRendererPrograms)
export interface RendererPrograms {
  fade: ProgramBuild | null
  particle: ProgramBuild | null
  orbit: ProgramBuild | null
  composite: ProgramBuild | null
  grid: ProgramBuild | null
  lattice: ProgramBuild | null
  flowScan: ProgramBuild | null
  orbitCut: ProgramBuild | null
  flowLookup: ProgramBuild | null
  bloomBright: ProgramBuild | null
  bloomDown: ProgramBuild | null
  bloomUp: ProgramBuild | null
  finish: ProgramBuild | null
  finishGrain: ProgramBuild | null
  finishPhoto: ProgramBuild | null
  field: FieldPrograms
  shape: ShapePrograms
  // The laws the field's step was started with (step_gates.ts), the scene's first settings'
  stepGates: number
}

// The texts of the step's two programs, their parts joined (field_step.ts), the picture's round the sheet and the holes'
// sides, which the step's runner is handed (field_feedback.ts)
const stepSources: StepSources = { matter: matterStepSource, picture: gates => pictureStepSource(RIDE_GLSL, BEHIND_GLSL, gates) }

// Hands every program of the renderer to the driver at once, so they compile side by side, on the driver's
// threads where it has KHR_parallel_shader_compile. Nothing here waits: createParticleRenderer does
// The flows' strokes' program, which the renderer starts the first time a frame draws a flow (flowReady), and the labs with
// the programs startRendererPrograms starts
export function startFlowProgram (gl: WebGL2RenderingContext) {
  return startProgram(gl, flowVertexShaderSource, lineFragmentShaderSource, {
    a_flowCorner: ATTRIBUTE_LOCATIONS.flowCorner,
    a_flowSeed: ATTRIBUTE_LOCATIONS.flowSeed
  })
}

// The same on the traced disc's map, which the renderer starts the first time it draws one
export function startFlowMapProgram (gl: WebGL2RenderingContext) {
  return startProgram(gl, flowMapVertexShaderSource, plainLineFragmentShaderSource, {
    a_flowCorner: ATTRIBUTE_LOCATIONS.flowCorner,
    a_flowSeed: ATTRIBUTE_LOCATIONS.flowSeed
  })
}

// And the pass before their draws, which times and cuts its trails (flowCutVertexShaderSource), started with either
export function startFlowCutProgram (gl: WebGL2RenderingContext) {
  return startProgram(gl, flowCutVertexShaderSource, flowScanFragmentShaderSource, { a_flowSeed: ATTRIBUTE_LOCATIONS.flowSeed }, FLOW_KEPT_VARYINGS)
}

export function startRendererPrograms (gl: WebGL2RenderingContext, stepGates = STEP_ALL): RendererPrograms {
  const position = { a_position: ATTRIBUTE_LOCATIONS.position }
  return {
    fade: startProgram(gl, fadeVertexShaderSource, fadeFragmentShaderSource, position),
    particle: startProgram(gl, particleVertexShaderSource, particleFragmentShaderSource, {
      ...position,
      a_segment: ATTRIBUTE_LOCATIONS.segment,
      a_style: ATTRIBUTE_LOCATIONS.style,
      a_color: ATTRIBUTE_LOCATIONS.color,
      a_secondLight: ATTRIBUTE_LOCATIONS.secondLight,
      a_heat: ATTRIBUTE_LOCATIONS.heat
    }),
    // A trace's start and end take the places of a stroke's segment and style
    orbit: startProgram(gl, orbitVertexShaderSource, lineFragmentShaderSource, {
      ...position,
      a_from: ATTRIBUTE_LOCATIONS.segment,
      a_to: ATTRIBUTE_LOCATIONS.style,
      a_color: ATTRIBUTE_LOCATIONS.color,
      a_light: ATTRIBUTE_LOCATIONS.secondLight
    }),
    composite: startProgram(gl, compositeVertexShaderSource, compositeFragmentShaderSource, position),
    grid: startProgram(gl, gridVertexShaderSource, gridFragmentShaderSource, {
      ...position,
      a_gridLine: ATTRIBUTE_LOCATIONS.gridLine
    }),
    lattice: startProgram(gl, latticeVertexShaderSource, plainLineFragmentShaderSource, {
      a_position: ATTRIBUTE_LOCATIONS.position,
      a_latticeLine: ATTRIBUTE_LOCATIONS.latticeLine
    }),
    // The sums of a flow's trails' asks and the table its spares find their trails in (drawFlows), each attribute
    // on a location of its own program's arrays (flowScanArray, flowLookupArray)
    flowScan: startProgram(gl, flowScanVertexShaderSource, flowScanFragmentShaderSource,
      Object.fromEntries(Array.from({ length: FLOW_SCAN_RADIX }, (_, m) => [`a_sum${m}`, m])), ['v_sum']),
    flowLookup: startProgram(gl, flowLookupVertexShaderSource, flowLookupFragmentShaderSource, FLOW_LOOKUP_ATTRIBUTES),
    // The pass that cuts the stars' traces where the rays sweep their images, a trail of stretches a point (drawOrbits)
    orbitCut: startProgram(gl, orbitCutVertexShaderSource, flowScanFragmentShaderSource, {}, FLOW_TURN_VARYINGS),
    bloomBright: startProgram(gl, compositeVertexShaderSource, bloomBrightFragmentShaderSource, position),
    bloomDown: startProgram(gl, compositeVertexShaderSource, bloomDownFragmentShaderSource, position),
    bloomUp: startProgram(gl, compositeVertexShaderSource, bloomUpFragmentShaderSource, position),
    finish: startProgram(gl, compositeVertexShaderSource, finishFragmentShaderSource, position),
    finishGrain: startProgram(gl, compositeVertexShaderSource, finishGrainFragmentShaderSource, position),
    finishPhoto: startProgram(gl, compositeVertexShaderSource, finishPhotoFragmentShaderSource, position),
    field: startFieldPrograms(gl, stepSources, stepGates),
    stepGates,
    shape: startShapePrograms(gl)
  }
}

// The mark behind each set of programs the driver has not taken yet: beside the set, whose every field is a program
const marks = new WeakMap<RendererPrograms, WebGLSync>()

/**
 * Marks the end of what a scene hands the driver as it opens. Till the driver has taken it all, a question about one
 * program waits in the same queue, and the page with it: the first ask held the page's opening for a second. The mark
 * itself answers at once
 */
export function markSent (gl: WebGL2RenderingContext, programs: RendererPrograms) {
  const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (mark) marks.set(programs, mark)
  gl.flush()
}

/** Whether the driver has taken what it was handed (markSent), so that asking of a program does not wait */
export function programsTaken (gl: WebGL2RenderingContext, programs: RendererPrograms) {
  const mark = marks.get(programs)
  if (!mark) return true
  if (gl.getSyncParameter(mark, gl.SYNC_STATUS) !== gl.SIGNALED) return false
  dropMark(gl, programs)
  return true
}
function dropMark (gl: WebGL2RenderingContext, programs: RendererPrograms) {
  gl.deleteSync(marks.get(programs) ?? null)
  marks.delete(programs)
}

// Every build of the renderer's programs, the composite first: it is by far the longest to compile, and the
// others are done before it. Every one of them, so createParticleRenderer waits for none (the flows' scan,
// lookup and cut were left out of the ask before 15.12.2026)
function rendererBuilds (programs: RendererPrograms) {
  const { composite, field, shape, stepGates, ...own } = programs
  void stepGates
  return [composite, ...Object.values(field), ...Object.values(shape), ...Object.values(own)] as (ProgramBuild | null)[]
}

// Whether the driver has finished every program, so createParticleRenderer will not wait. Without
// KHR_parallel_shader_compile there is no asking, and it says yes: the renderer is then made at once
export function rendererProgramsDone (gl: WebGL2RenderingContext, programs: RendererPrograms) {
  if (!programsTaken(gl, programs)) return false
  const parallel = askCompiled(gl)
  if (!parallel) return true
  for (const build of rendererBuilds(programs)) {
    if (!programDone(gl, build, parallel)) return false
  }
  return true
}

// How many programs every renderer is made of
export const rendererProgramsTotal = (programs: RendererPrograms) => rendererBuilds(programs).filter(build => build !== null).length

/** How many programs a film's frames take beside them, `first` the variant of the step the renderer is made with */
export function filmProgramsTotal (programs: FilmPrograms, first: number) {
  let total = programs.variants.length + 2 * programs.steps.filter(gates => gates !== first).length + programs.pasts.length
  for (const part of programs.parts) total += PROGRAM_PARTS[part]
  // The disc's map and the flows' strokes share the pass that cuts them (PROGRAM_PARTS)
  return total
}

// How many of the renderer's programs the driver has finished, and of how many, for the line the page shows
// while it waits (scene_loading.tsx). Without KHR_parallel_shader_compile every one reads finished
export function rendererProgramsCount (gl: WebGL2RenderingContext, programs: RendererPrograms) {
  const builds = rendererBuilds(programs).filter((build): build is ProgramBuild => build !== null)
  if (!programsTaken(gl, programs)) return { done: 0, total: builds.length }
  const parallel = askCompiled(gl)
  const done = parallel ? builds.filter(build => programDone(gl, build, parallel)).length : builds.length
  return { done, total: builds.length }
}

/**
 * The variants of the composite and of the field's step a film's frames take, by their number and their gates, handed to
 * the driver beside the renderer's own programs, which the renderer takes over once it is made: the plain composite's
 * compile holds the renderer some twenty seconds on Direct3D, and a variant that began after it took as long again
 */
export interface VariantBuilds {
  composite: Map<number, ProgramBuild | null>
  step: Map<number, StepBuild>
  // and the step of the newborn's past (field_feedback.ts)
  past: Map<number, StepBuild>
}
export const noVariants = (): VariantBuilds => ({ composite: new Map(), step: new Map(), past: new Map() })
// (a variant of the step is two programs, the matter's and the picture's, and the past's one)
const buildsOf = (ahead: VariantBuilds) => [...ahead.composite.values(), ...[...ahead.step.values()].flatMap(build => [build.matter, build.picture]), ...[...ahead.past.values()].map(build => build.matter)]
export const variantsTotal = (ahead: VariantBuilds) => buildsOf(ahead).length
const startVariantProgram = (gl: WebGL2RenderingContext, variant: number) =>
  startProgram(gl, compositeVariantVertex(variant), compositeVariantSource(variant), { a_position: ATTRIBUTE_LOCATIONS.position })
// (`first`: the variant of the step the renderer's own programs hold)
export function startVariantsAhead (gl: WebGL2RenderingContext, ahead: VariantBuilds, { variants, steps, pasts }: FilmPrograms, first: number) {
  for (const variant of variants) if (!ahead.composite.has(variant)) ahead.composite.set(variant, startVariantProgram(gl, variant))
  for (const gates of steps) if (gates !== first && !ahead.step.has(gates)) ahead.step.set(gates, startStep(gl, stepSources, gates))
  for (const gates of pasts) if (!ahead.past.has(gates)) ahead.past.set(gates, startStep(gl, stepSources, gates, true))
}
// How many of them the driver has made
export function variantsDone (gl: WebGL2RenderingContext, ahead: VariantBuilds) {
  const parallel = askCompiled(gl)
  let done = 0
  for (const build of buildsOf(ahead)) if (programDone(gl, build, parallel)) done++
  return done
}

// Throws started programs away without waiting for them: a scene closed before its renderer was made
export function dropRendererPrograms (gl: WebGL2RenderingContext, programs: RendererPrograms, ahead: VariantBuilds) {
  const { field, shape, stepGates, ...own } = programs
  void stepGates
  dropMark(gl, programs)
  for (const build of [...Object.values(own), ...Object.values(field), ...Object.values(shape), ...buildsOf(ahead)]) dropProgram(gl, build)
}

export function createParticleRenderer (
  gl: WebGL2RenderingContext, built: RendererPrograms = startRendererPrograms(gl), ahead: VariantBuilds = noVariants()
): ParticleRenderer | null {
  const position = { a_position: ATTRIBUTE_LOCATIONS.position }
  const fadeProgram = finishProgram(gl, built.fade)
  const particleProgram = finishProgram(gl, built.particle)
  const orbitProgram = finishProgram(gl, built.orbit)
  const compositeProgram = finishProgram(gl, built.composite)
  const gridProgram = finishProgram(gl, built.grid)
  const latticeProgram = finishProgram(gl, built.lattice)
  const flowScanProgram = finishProgram(gl, built.flowScan)
  const flowLookupProgram = finishProgram(gl, built.flowLookup)
  const orbitCutProgram = finishProgram(gl, built.orbitCut)
  const bloomBrightProgram = finishProgram(gl, built.bloomBright)
  const bloomDownProgram = finishProgram(gl, built.bloomDown)
  const bloomUpProgram = finishProgram(gl, built.bloomUp)
  const lastProgram = finishProgram(gl, built.finish)
  const grainProgram = finishProgram(gl, built.finishGrain)
  const photoProgram = finishProgram(gl, built.finishPhoto)
  const programs = [fadeProgram, particleProgram, orbitProgram, compositeProgram, gridProgram, latticeProgram, flowScanProgram, flowLookupProgram, orbitCutProgram, bloomBrightProgram, bloomDownProgram, bloomUpProgram, lastProgram, grainProgram, photoProgram]

  if (!fadeProgram || !particleProgram || !orbitProgram || !compositeProgram || !gridProgram || !latticeProgram || !flowScanProgram || !flowLookupProgram || !orbitCutProgram ||
    !bloomBrightProgram || !bloomDownProgram || !bloomUpProgram || !lastProgram || !grainProgram || !photoProgram) {
    for (const program of programs) {
      if (program) gl.deleteProgram(program)
    }
    for (const build of Object.values(built.field)) dropProgram(gl, build)
    for (const build of Object.values(built.shape)) dropProgram(gl, build)
    return null
  }

  // The particle field: its buffers and the passes that step it, with the census of a shape that gathers, what
  // the step may claim of it for the show (FieldClaims), handed in
  const madeCensus = createShapeCensus(gl, built.shape)
  const madeField = madeCensus ? createFieldFeedback(gl, built.field, built.stepGates, stepSources, madeCensus, ahead) : null
  if (!madeCensus || !madeField) {
    for (const program of programs) gl.deleteProgram(program)
    if (!madeCensus) for (const build of Object.values(built.field)) dropProgram(gl, build)
    madeCensus?.dispose()
    return null
  }
  const shapeCensus: ShapeCensus = madeCensus
  const field: FieldFeedback = madeField
  // What the renderer carries from one frame to the next on the main thread, the numbers a frame reads from the
  // one before, which a film's copy takes whole (save, state_copy.ts) as it does the scene's `own`: a number a
  // later frame reads is a field of `shared`, or of a view's `own` where a camera has a part in it (makeView), written
  // once. What a frame draws from them stands on the card: the layers and the trails' ring a copy keeps beside it, and
  // the tables worked out again from these keys as a copy is put back (load). What the card was sent by a version is
  // `sent`'s, outside it
  const shared = {
    // The trails' ring of traces: the stretches it has room for, where each kept row begins, how many stretches it
    // holds and how far the traces had dimmed when it was last flown (oldest first), the oldest row, the rows, and
    // how far the traces had dimmed at the last frame
    traceRoom: 0,
    rowStart: new Int32Array(TRACE_ROWS),
    rowSize: new Uint8Array(TRACE_ROWS),
    rowFlown: new Float64Array(TRACE_ROWS),
    oldestRow: 0,
    rowCount: 0,
    traceDimmed: 0,
    // What the ring's texture holds (zeros, as made), so a ring that did not change, as one nothing feeds, stays
    // all zero and is not sent to the graphics card again every frame
    ringSent: new Uint8Array(RING_BINS),
    // The shape the echo's still table holds (NaN: none); the moving pair's sheet table: the shape it holds (NaN:
    // none), the shape it was traced for, which differs from it in the camera's place alone, and the pass it was traced
    // by (0 the search's, 1 the one that seeks the light over the whole sky too), and how much later than its distance
    // at c the blast's own light reaches the camera through the pair that shape holds, and how much sooner the star
    // exploded than the blast's clock says (`early`; sheetBlast). Two views that ask two shapes have them traced in turn
    echoHeld: new Float64Array(ECHO_TABLE_SHAPE.length).fill(NaN),
    sheetHeld: new Float64Array(ECHO_SHEET.length).fill(NaN),
    sheetTraced: new Float64Array(ECHO_SHEET.length).fill(NaN),
    echoSheetPass: 0,
    echoHere: 0,
    echoEarly: 0,
    // What the flash's delay field was last solved for: the flash's distance from the hole and the reach, in throat
    // radii, and the medium (its strength NaN: none yet); whether that solve gave a field
    fieldFlash: 0,
    fieldReach: 0,
    fieldMedium: createLightMedium(),
    fieldSolved: false
  }
  shared.fieldMedium.strength = NaN
  // What the card was last sent of a table the scene hands over with a version (the holes' shadow outlines, the
  // merger's table) and which lay of each flow's path the lines' table holds
  // (FlowSettings.pathMade; -1: none since the texture was made). A copy put back forgets them, and each is sent
  // again from the scene's copy: in another stretch of the film one version may stand for another table
  const sent = {
    shadow: -1,
    companionShape: -1,
    merger: -1,
    paths: [-1, -1, -1]
  }
  function forgetSent () {
    sent.shadow = -1
    sent.companionShape = -1
    sent.merger = -1
    sent.paths.fill(-1)
  }
  // The photons', the beams' and the field ring's tables, three blocks of one texture on its unit (PhotonTables),
  // and their drawers, each with its program, built the first time it draws (null: it did not build)
  const photonTables = createPhotonTables(gl)
  let photonDrawer: PhotonDrawer | null | undefined
  let beamDrawer: PhotonDrawer<BeamSettings> | null | undefined
  let ringDrawer: PhotonDrawer<FieldRingSettings> | null | undefined
  // Where the main hole's shadow stands for the photons, filled each frame they are drawn
  const photonShadow: [number, number, number, number] = [0, 0, 0, 0]
  // Sheet Marks' program, built the first time one is drawn (null: it did not build), its table on the clock's
  // texture, and the body's
  // outline they hide behind, filled each frame they are drawn
  let marksDrawer: MarksDrawer | null | undefined
  let marksBuild: ProgramBuild | null = null
  const marksBody: [number, number, number, number] = [0, 0, 0, 0]
  // The flash's delay field, made the first time a flash is drawn, solved for what `own` says (layFlash)
  let frontField: FrontField | null = null

  const fadeUniforms = rowUniforms(gl, fadeProgram, FADE_ROWS)
  const particleUniformsOf = (program: WebGLProgram) => ({
    ...getUniforms(gl, program, ['resolution', 'pixelRatio', 'center', 'doppler', 'tintAhead', 'tintEdge', 'tintBehind', 'shiftToward', 'shiftAway', 'heatScale', 'energy', 'second'] as const),
    ...rowUniforms(gl, program, PARTICLE_ROWS),
    ...rowUniforms(gl, program, MOTION_ROWS),
    ...rowUniforms(gl, program, MOTION_EYE_ROWS)
  })
  const particleUniforms = particleUniformsOf(particleProgram)
  const plainParticleUniforms = particleUniforms
  const orbitUniformsOf = (program: WebGLProgram) => ({
    ...getUniforms(gl, program, ['resolution', 'dimmed', 'turnZ', 'orbitFrom', 'second', 'seen', 'order', 'cuts', 'drawnFrom', 'particles', 'ringFrom', 'ringRoom', 'stretches'] as const),
    ...rowUniforms(gl, program, ORBIT_ROWS),
    ...rowUniforms(gl, program, MOTION_ROWS),
    ...rowUniforms(gl, program, MOTION_EYE_ROWS),
    ...rowUniforms(gl, program, SIDE_ROWS)
  })
  const orbitUniforms = orbitUniformsOf(orbitProgram)
  const plainOrbitUniforms = orbitUniforms
  const orbitCutUniforms = orbitUniformsOf(orbitCutProgram)
  // The composite's plain uniforms but the settings it reads as they are (COMPOSITE_SENT, TITLE_SENT)
  const COMPOSITE_UNIFORMS = [
    'background', 'trailScale', 'resolution', 'pixelRatio', 'time', 'hole', 'holeAhead', 'holeRight', 'holeDown', 'companionAhead', 'companionRight', 'companionDown', 'horizon', 'einstein', 'discX', 'discY', 'discAxis', 'discSurface', 'whiteHole', 'whiteColor', 'ring',
    'ringDoppler', 'ringSide', 'cameraClimb', 'ringPhase', 'ringField', 'ringBase', 'ringFeed', 'ringColor', 'ringApproaching', 'ringReceding',
    'center', 'starGlow', 'starRadius', 'sourcePower', 'glareRadius', 'exposure',
    'lightRadius', 'lightWidth', 'lightPowerNow', 'lightSpeed', 'echoPowerNow',
    'waveRadius', 'waveStrength', 'waveWidth', 'remnantGlow', 'remnantRedshift', 'remnantRadius',
    'turnRight', 'turnDown', 'turnAhead', 'backgroundStars',
    'titleCenter', 'titleHalfSize', 'titleAlpha', 'titleReveal', 'titleDissolve',
    'titlePull', 'titleSwirl', 'titleReach', 'titleCapture', 'titleScale',
    'titleGrain', 'titleBurn', 'titleFall', 'dustShockNow', 'dustDrift',
    'titleWinkRest', 'starFlareRate',
    'web', 'webHole', 'webColor', 'plasma', 'plasmaColor', 'plasmaHot', 'gridCell', 'orbits', 'galaxy', 'nebula', 'nebulaHydrogen', 'nebulaOxygen', 'nebulaStarlight', 'gridPull', 'gridColor',
    'colorFlash', 'colorLight', 'colorDust', 'colorTitle', 'colorEmber',
    'cameraZoom', 'zoomCenter', 'shake', 'letterbox', 'system'
  ] as const
  // The composite's uniforms as one of its programs holds them: the plain ones by these names, the settings it
  // reads as they are in their lists' order, the packed ones by their rows
  const compositeUniformsOf = (program: WebGLProgram) => ({
    ...getUniforms(gl, program, COMPOSITE_UNIFORMS),
    sent: COMPOSITE_SENT.map(key => getUniform(gl, program, `u_${key}`)),
    titleSent: TITLE_SENT.map(key => getUniform(gl, program, `u_${key}`)),
    ...rowUniforms(gl, program, COMPOSITE_ROWS),
    // The unit the coarse grid is read from, its own, which the grid's pass points elsewhere (drawEchoGrid)
    echoGridTable: getUniform(gl, program, 'u_echoGridTable'),
    // The camera's wave, an array of vec4 sent whole while the camera stands in the field and once as it leaves
    cameraWave: getUniform(gl, program, 'u_cameraWave'),
    // What the bodies of a star system bend the sky by (system_lens.ts), sent whole while they are drawn and once as they leave
    systemLens: getUniform(gl, program, 'u_systemLens')
  })
  const compositeUniforms = compositeUniformsOf(compositeProgram)
  const gridUniforms = {
    ...getUniforms(gl, gridProgram, ['resolution', 'pixelRatio', ...SHEET_UNIFORMS, 'jolt', 'front', 'body', 'lightColor', 'flashColor'] as const),
    ...rowUniforms(gl, gridProgram, GRID_LINE_ROWS),
    ...rowUniforms(gl, gridProgram, MOTION_ROWS),
    ...rowUniforms(gl, gridProgram, MOTION_EYE_ROWS),
    ...rowUniforms(gl, gridProgram, GRID_LIGHT_ROWS),
    ...rowUniforms(gl, gridProgram, GRID_GHOST_ROWS)
  }
  // Sheet Rings' radii (layRings), sent to u_ringAt when they were laid again
  const ringTable = createRingTable()
  const ringAt = gl.getUniformLocation(gridProgram, 'u_ringAt')
  let ringVersion = -1

  const latticeUniforms = {
    ...getUniforms(gl, latticeProgram, [
      'resolution', 'shift', 'vanish', 'seen', 'order'
    ] as const),
    ...rowUniforms(gl, latticeProgram, LATTICE_ROWS),
    ...rowUniforms(gl, latticeProgram, SIDE_ROWS)
  }

  const flowLookupUniforms = getUniforms(gl, flowLookupProgram, ['spares'] as const)
  const flowUniformsOf = (program: WebGLProgram) => ({
    ...getUniforms(gl, program, [
      'resolution', ...SHEET_UNIFORMS, 'flowFrom', 'second', 'seen', 'order', 'cuts', 'particles'
    ] as const),
    ...rowUniforms(gl, program, FLOW_ROWS),
    ...rowUniforms(gl, program, MOTION_ROWS),
    ...rowUniforms(gl, program, MOTION_EYE_ROWS),
    ...rowUniforms(gl, program, RIDE_ROWS),
    ...rowUniforms(gl, program, SIDE_ROWS)
  })
  const bloomBrightUniforms = { ...getUniforms(gl, bloomBrightProgram, ['texel', 'target'] as const), ...rowUniforms(gl, bloomBrightProgram, BLOOM_ROWS) }
  const bloomDownUniforms = getUniforms(gl, bloomDownProgram, ['texel', 'target', 'fill'] as const)
  const bloomUpUniforms = getUniforms(gl, bloomUpProgram, ['texel', 'target', 'weight', 'fill'] as const)
  const FINISH_UNIFORMS = ['resolution', 'texel', 'fill', 'letterbox', 'gain', 'lift'] as const
  const lastUniforms = { ...getUniforms(gl, lastProgram, FINISH_UNIFORMS), ...rowUniforms(gl, lastProgram, FINISH_ROWS) }
  const grainUniforms = { ...getUniforms(gl, grainProgram, [...FINISH_UNIFORMS, 'filmGrain', 'time'] as const), ...rowUniforms(gl, grainProgram, FINISH_ROWS) }
  const photoUniforms = { ...getUniforms(gl, photoProgram, [...FINISH_UNIFORMS, 'filmGrain', 'time'] as const), ...rowUniforms(gl, photoProgram, FINISH_ROWS), ...rowUniforms(gl, photoProgram, PHOTO_ROWS) }
  gl.useProgram(bloomBrightProgram)
  gl.uniform1i(gl.getUniformLocation(bloomBrightProgram, 'u_source'), TEXTURE_UNITS.frame)
  gl.useProgram(bloomDownProgram)
  gl.uniform1i(gl.getUniformLocation(bloomDownProgram, 'u_source'), TEXTURE_UNITS.bloom)
  gl.useProgram(bloomUpProgram)
  gl.uniform1i(gl.getUniformLocation(bloomUpProgram, 'u_source'), TEXTURE_UNITS.bloom)
  for (const program of [lastProgram, grainProgram, photoProgram]) {
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_frame'), TEXTURE_UNITS.frame)
    gl.uniform1i(gl.getUniformLocation(program, 'u_bloom'), TEXTURE_UNITS.bloom)
  }
  gl.useProgram(fadeProgram)
  gl.uniform1i(gl.getUniformLocation(fadeProgram, 'u_fresh'), TEXTURE_UNITS.fresh)
  gl.uniform1i(gl.getUniformLocation(fadeProgram, 'u_freshFront'), TEXTURE_UNITS.freshFront)
  // The sheet's surface and pose go to the grid and flow programs through the same setter
  const setSheetUniform = (uniform: CachedUniform, x: number, y: number, z: number, w: number) => setUniform4f(gl, uniform, x, y, z, w)

  // Each texture of the composite pass on its fixed unit
  function bindCompositeTextures (program: WebGLProgram) {
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_image'), TEXTURE_UNITS.scene)
    gl.uniform1i(gl.getUniformLocation(program, 'u_title'), TEXTURE_UNITS.title)
    gl.uniform1i(gl.getUniformLocation(program, 'u_systemLayer'), TEXTURE_UNITS.systemLayer)
    gl.uniform1i(gl.getUniformLocation(program, 'u_orbitTrails'), TEXTURE_UNITS.lines)
    gl.uniform1i(gl.getUniformLocation(program, 'u_shadowShape'), TEXTURE_UNITS.shadowShape)
    gl.uniform1i(gl.getUniformLocation(program, 'u_ringLight'), TEXTURE_UNITS.ringLight)
    gl.uniform1i(gl.getUniformLocation(program, 'u_frontImage'), TEXTURE_UNITS.frontScene)
    gl.uniform1i(gl.getUniformLocation(program, 'u_frontLines'), TEXTURE_UNITS.frontLines)
    gl.uniform1i(gl.getUniformLocation(program, 'u_discMap'), TEXTURE_UNITS.discMap)
    gl.uniform1i(gl.getUniformLocation(program, 'u_mergerTable'), TEXTURE_UNITS.mergerTable)
    gl.uniform1i(gl.getUniformLocation(program, 'u_echoTable'), TEXTURE_UNITS.echoTable)
    gl.uniform1i(gl.getUniformLocation(program, 'u_echoSheetTable'), TEXTURE_UNITS.echoSheet)
    gl.uniform1i(gl.getUniformLocation(program, 'u_echoGridTable'), TEXTURE_UNITS.echoGrid)
    gl.uniform1i(gl.getUniformLocation(program, 'u_clockTable'), TEXTURE_UNITS.clockTable)
    gl.uniform1i(gl.getUniformLocation(program, 'u_nebulaNear'), CUBE_UNITS.nebulaNear)
    gl.uniform1i(gl.getUniformLocation(program, 'u_nebulaFar'), CUBE_UNITS.nebulaFar)
    gl.uniform1i(gl.getUniformLocation(program, 'u_gasLight'), VOLUME_UNITS.gasLight)
    gl.uniform1i(gl.getUniformLocation(program, 'u_bodyLayers'), ARRAY_UNITS.bodyLayers)
    gl.uniform1i(gl.getUniformLocation(program, 'u_pairRaysTable'), ARRAY_UNITS.pairRays)
  }
  bindCompositeTextures(compositeProgram)

  // The composite pass with the traced disc, with a blast's light echo and with both
  // together: each a program of its own so that every other frame runs the pass without them, built the first
  // time it is needed, its uniforms keeping their own last values. A variant is the sum of its parts: 1 the
  // disc, 4 the echo, 8 the echo's pair moving or spinning, which only a variant with the echo
  // takes; 0 is compositeProgram. The first frame that wants one starts it (a film's are started before its
  // first frame, those its frames want: waiting); on the page a part turned on is left out of the frame until the
  // driver has its variant (variantComposite). FALLING_VARIANT stands apart, wanted alone
  // The parts a variant keeps, most first, when the one wanted does not build or is not compiled yet
  // The bodies' layers (SUPERNOVA_VARIANT) are kept over the disc and the echo beside them
  const VARIANT_FALLBACK = [FALLING_VARIANT, ...[13, 12, 5, 4, 1, 0].map(parts => SUPERNOVA_VARIANT + parts), 13, 12, 5, 4, 1]
  const LAYERED = 7   // how many of them come first: the falling camera's and those with the layers
  // Beside a telescope's sky a supernova is what the frame is of: it is kept over the sky's own look
  const TELESCOPE_FALLBACK = [
    ...VARIANT_FALLBACK.slice(0, LAYERED).map(parts => TELESCOPE_VARIANT + parts), ...VARIANT_FALLBACK.slice(1, LAYERED),
    ...VARIANT_FALLBACK.slice(LAYERED).map(parts => TELESCOPE_VARIANT + parts), TELESCOPE_VARIANT, ...VARIANT_FALLBACK
  ]
  // Round a spinning hole Kerr's rays are kept first (SPUN_VARIANT), so its lens never turns back to a still hole's while
  // another part's variant compiles, then they alone
  const SPUN_FALLBACK = [...TELESCOPE_FALLBACK.filter(parts => (parts & FALLING_VARIANT) === 0).map(parts => SPUN_VARIANT + parts), SPUN_VARIANT, ...TELESCOPE_FALLBACK]
  // And round a pair the light followed round both before them
  const PAIR_FALLBACK = [...SPUN_FALLBACK.filter(parts => (parts & FALLING_VARIANT) === 0).map(parts => PAIR_VARIANT + parts), PAIR_VARIANT, ...SPUN_FALLBACK]
  // The variants there are: VARIANT_ORDER's, and each of them, and none, with the sky a telescope photographs
  // (TELESCOPE_VARIANT), with Kerr's rays (SPUN_VARIANT) and with a pair's (PAIR_VARIANT). A film's render starts those its frames show (expect), and the page the one a frame wants
  const VARIANTS = PAIR_VARIANT + SPUN_VARIANT + TELESCOPE_VARIANT + SUPERNOVA_VARIANT + 14
  // A variant there is: every sum of the parts but the moving pair's without the echo
  const partsStand = (variant: number) => variant === FALLING_VARIANT || (variant > 0 && (variant & (FALLING_VARIANT | 2)) === 0 && ((variant & 8) === 0 || (variant & 4) > 0))
  const variantStands = (variant: number) => {
    const parts = variant & ~(PAIR_VARIANT | SPUN_VARIANT | TELESCOPE_VARIANT)
    return variant > 0 && (parts === 0 || partsStand(parts)) && !(variant >= SPUN_VARIANT && parts === FALLING_VARIANT)
  }
  const variantPrograms: (WebGLProgram | null)[] = Array.from({ length: VARIANTS }, (_, variant) => variant > 0 ? null : compositeProgram)
  const variantUniforms: (typeof compositeUniforms | null)[] = Array.from({ length: VARIANTS }, (_, variant) => variant > 0 ? null : compositeUniforms)
  const variantFailed = Array.from({ length: VARIANTS }, () => false)
  // A variant's program while the driver compiles it (the first frame that wants it, or a render's waiting)
  const variantBuilds: (ProgramBuild | null)[] = Array.from({ length: VARIANTS }, (_, variant) => ahead.composite.get(variant) ?? null)
  // How the driver is asked whether a program is compiled (programDone); null where it cannot be
  const parallelCompile = askCompiled(gl)
  // 1 once every frame is to be drawn whole (drawWhole: a film's render), a frame then waiting for the program
  // of a part it shows; 0 on the page, whose frame leaves a part out while the driver compiles its program
  let whole = 0
  // The parts the last frame left out while the driver compiled their programs (compiling)
  let leftOut = 0
  // The nebula's maps (nebula_map.ts), made by the first frame that shows one: until then its two units hold a black
  // texel, its programs are compiling or not started, and nothing of it is kept on the card
  const nebulaCubes = [createNebulaCube(gl, CUBE_UNITS.nebulaNear), createNebulaCube(gl, CUBE_UNITS.nebulaFar)]
  let nebulaBuilds: NebulaPrograms | null = null
  let nebulaMaps: NebulaMaps | null = null
  let nebulaFailed = false
  // The bodies drawn by passes of their own (bodies.ts), a row each, their layers and the camera they are drawn by. Of a frame:
  // whether one it asks for still waits for its programs or its picture, those that can be drawn, farthest first, and how far
  // the nearest place of each is
  const bodyCamera = createBodyCamera()
  const bodies = BODY_ROWS.map(({ create }) => create(gl, parallelCompile))
  let bodiesDue = false
  const standing = new Int32Array(bodies.length)
  const nearest = new Float64Array(bodies.length)
  // The blast's light round a pair (echoTable in blast_echo.ts, F13): a texel an angle and a distance round the
  // blast, how much later than its distance at c its light gets there, in 32-bit floats read between their
  // points. Its pass traces it while the echo is drawn round a pair, when the pair's shape it is traced for
  // changes; that shape is the frame's own rounded to a ten-thousandth of each length and its reach to a power
  // of two, so a still pair traces it once and a frame's table is the same whichever frame came before. Its
  // program is started by prepare, and the first frame that wants it waits for what is left
  const echoTableTexture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.echoTable)
  gl.bindTexture(gl.TEXTURE_2D, echoTableTexture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, ECHO_TABLE_ANGLES, ECHO_TABLE_RADII, 0, gl.RED, gl.FLOAT, null)
  const echoTableFramebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, echoTableFramebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, echoTableTexture, 0)
  // The uniforms of the sheet table's pass (echoSheetFragmentShaderSource)
  const ECHO_SHEET_UNIFORMS = ['sheetFirst', 'sheetSecond', 'sheetSizes', 'sheetTurn', 'sheetFirstSpin', 'sheetSecondSpin', 'sheetNormal', 'sheetAxis',
    'sheetWells', 'sheetEven', 'sheetOdd', ...SHEET_CLOCK_UNIFORMS] as const
  // The pair's clock as the card is sent it (pair_clock.ts): its table, the composite's rows of the frame's clock
  // laid each frame and the sheet's of the clock at the blast laid with each trace, in 32-bit floats read at their
  // texels' centres, with the Sheet Marks' table below them (CLOCK_MARKS_ROW, which createMarksDrawer sends); one
  // table's numbers before they are sent, what each table's card is sent of it, and its five rows of four
  const clockTableTexture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.clockTable)
  gl.bindTexture(gl.TEXTURE_2D, clockTableTexture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, CLOCK_TABLE.columns, CLOCK_TEXTURE_ROWS, 0, gl.RGBA, gl.FLOAT, null)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  const clockData = new Float32Array(CLOCK_TABLE.rows * CLOCK_TABLE.columns * 4)
  const frameSpan = new Float64Array(CLOCK_SPAN.length)
  const sheetSpan = new Float64Array(CLOCK_SPAN.length)
  const clockSent = new Float64Array(20)
  // A table laid in clockData into the texture from its first row, its columns that are filled
  function sendClockTable (row: number, columns: number) {
    if (columns <= 0) return
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.clockTable)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, CLOCK_TABLE.columns)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, row, columns, CLOCK_TABLE.rows, gl.RGBA, gl.FLOAT, clockData)
    gl.pixelStorei(gl.UNPACK_ROW_LENGTH, 0)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }
  // Its program (undefined until built, null where it does not build) and its uniforms
  let echoTableBuild: ProgramBuild | null = null
  let echoTableProgram: WebGLProgram | null | undefined
  let tableHolesUniform: CachedUniform | null = null
  let tableShapeUniform: CachedUniform | null = null
  // The frame's pair (ECHO_PAIR_FRAME's places) and the shape its table wants (the holes' distances from the
  // blast, their r_s, the shared term, r0, the span); the shape the table holds is `shared.echoHeld`
  const echoFrame = new Float64Array(ECHO_PAIR_FRAME.length)
  const echoWanted = new Float64Array(ECHO_TABLE_SHAPE.length)
  // The same round a pair that moves or spins (the sheet's table in blast_echo_moving.ts, F16): a texel an angle
  // and a distance round the foot of the blast on the dust's sheet, read at its texels' centres. Its pass traces
  // it when the shape it is traced for moves a ten-thousandth in the sheet's own frame, which a camera turning
  // about itself does not turn (echoSheetShape): the pair as it stood at the blast, which every frame of a
  // circular pair turns back to alike, the sheet's depth, or the line of sight past the pair. Its program is
  // started by the first frame that wants it (a render's before its first frame, waiting)
  const echoSheetTexture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.echoSheet)
  gl.bindTexture(gl.TEXTURE_2D, echoSheetTexture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, ECHO_SHEET_ANGLES, ECHO_TABLE_RADII, 0, gl.RED, gl.FLOAT, null)
  // Its depth: the light-time of the first light the blast's front lays on a texel (ECHO_FRONT), 1 where it lays
  // none, which the search's pass draws only on; a renderbuffer, no texture and no unit
  const echoSheetDepth = gl.createRenderbuffer()
  gl.bindRenderbuffer(gl.RENDERBUFFER, echoSheetDepth)
  gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT32F, ECHO_SHEET_ANGLES, ECHO_TABLE_RADII)
  gl.bindRenderbuffer(gl.RENDERBUFFER, null)
  const echoSheetFramebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, echoSheetFramebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, echoSheetTexture, 0)
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, echoSheetDepth)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  // The blast's light front over the sheet (ECHO_FRONT, F42): the words its marches keep of a band of rows, a
  // launch's record each, written by a transform feedback of its own and read by the scatter's vertex array as its
  // quads' corners; the two programs (undefined until built, null where they do not build), started with the sheet
  // table's, and their uniforms. The table's cleared value and the depth the search draws at
  const echoFrontBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, echoFrontBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, ECHO_FRONT_RECORDS * ECHO_FRONT.stride, gl.STATIC_COPY)
  gl.bindBuffer(gl.ARRAY_BUFFER, null)
  const echoFrontFeedback = gl.createTransformFeedback()
  const echoFrontArray = gl.createVertexArray()
  gl.bindVertexArray(echoFrontArray)
  for (const location of Object.values(ECHO_FRONT_ATTRIBUTES)) {
    gl.enableVertexAttribArray(location)
    gl.vertexAttribDivisor(location, 1)
  }
  gl.bindVertexArray(null)
  const ECHO_FRONT_UNIFORMS = [...ECHO_SHEET_UNIFORMS, 'frontBand'] as const
  let echoFrontMarchBuild: ProgramBuild | null = null
  let echoFrontMarchProgram: WebGLProgram | null | undefined
  let echoFrontMarchUniforms: Record<typeof ECHO_FRONT_UNIFORMS[number], CachedUniform> | null = null
  let echoFrontScatterBuild: ProgramBuild | null = null
  let echoFrontScatterProgram: WebGLProgram | null | undefined
  let echoFrontRowUniform: CachedUniform | null = null
  const echoSheetCleared = new Float32Array([ECHO_NONE, 0, 0, 1])
  const echoSheetFar = new Float32Array([1])
  const echoFrontRow = new Float64Array(4)
  const sheetBy = new Float64Array(12)
  function startEchoFront () {
    if (!echoFrontMarchBuild && echoFrontMarchProgram === undefined) {
      echoFrontMarchBuild = startProgram(gl, echoFrontMarchShaderSource, echoFrontMarchFragmentShaderSource, {}, ECHO_FRONT_VARYINGS)
    }
    if (!echoFrontScatterBuild && echoFrontScatterProgram === undefined) {
      echoFrontScatterBuild = startProgram(gl, echoFrontScatterShaderSource, echoFrontScatterFragmentShaderSource, ECHO_FRONT_ATTRIBUTES)
    }
  }
  // Whether the front's programs are past building (built or failed): on the page each is asked of the driver
  // and the trace waits a frame while it compiles, a frame drawn whole waits for it
  function echoFrontReady () {
    startEchoFront()
    if (!whole && (!programDone(gl, echoFrontMarchBuild, parallelCompile) || !programDone(gl, echoFrontScatterBuild, parallelCompile))) return false
    if (echoFrontMarchProgram === undefined) {
      echoFrontMarchProgram = finishProgram(gl, echoFrontMarchBuild)
      echoFrontMarchBuild = null
      if (echoFrontMarchProgram) {
        echoFrontMarchUniforms = getUniforms(gl, echoFrontMarchProgram, ECHO_FRONT_UNIFORMS)
        gl.useProgram(echoFrontMarchProgram)
        gl.uniform1i(gl.getUniformLocation(echoFrontMarchProgram, 'u_clockTable'), TEXTURE_UNITS.clockTable)
      }
    }
    if (echoFrontScatterProgram === undefined) {
      echoFrontScatterProgram = finishProgram(gl, echoFrontScatterBuild)
      echoFrontScatterBuild = null
      if (echoFrontScatterProgram) echoFrontRowUniform = getUniform(gl, echoFrontScatterProgram, 'u_frontRow')
    }
    return true
  }
  // The sheet table's two passes: 0 the search's, 1 where a hole outruns the blast's light, which seeks the light
  // over the whole sky too (F26); each its build, its program (undefined: not built yet) and its uniforms; the
  // pass the wanted shape asks (echoSheetOutrun past 1) is `shared.echoSheetPass`
  const ECHO_SHEET_SOURCES = [echoSheetFragmentShaderSource, echoSheetOutrunShaderSource] as const
  const echoSheetBuilds: Array<ProgramBuild | null> = [null, null]
  const echoSheetPrograms: Array<WebGLProgram | null | undefined> = [undefined, undefined]
  const echoSheetUniformSets: Array<Record<typeof ECHO_SHEET_UNIFORMS[number], CachedUniform> | null> = [null, null]
  // The shape the sheet's table wants (ECHO_SHEET's places); the one it holds, and the blast's own light-time
  // to the camera through it, are `own`'s
  const sheetWanted = new Float64Array(ECHO_SHEET.length)
  // The photons' programs, started by prepare or the first frame that draws them: each drawer made takes one
  // (the photons', the beams', the field ring's), the last started first. On the page a drawer is made once the
  // driver has its program, its light left out of the frames before; a frame drawn whole finds one started for
  // each drawer not yet made (waiting)
  const photonBuilds: ProgramBuild[] = []
  function takePhotonBuild () {
    return photonBuilds.pop() ?? null
  }
  // The photons' drawers not yet made, each of which takes a program of its own
  const photonDrawersLeft = () => (photonDrawer === undefined ? 1 : 0) + (beamDrawer === undefined ? 1 : 0) + (ringDrawer === undefined ? 1 : 0)
  // The orbits' program that reads the frame each end of a stretch carries round a spinning hole
  // (orbitFramedVertexShaderSource, STRETCH_FRAME of orbiters.ts): started by a render's waiting or by the
  // first frame flown round a spin (orbitFramed), which on the page draws with the program that reads none,
  // the frame's turn left out, until the driver has it. Undefined until it is taken, null where it does not build
  let orbitFramedBuild: ProgramBuild | null = null
  let orbitFramedProgram: WebGLProgram | null | undefined
  let orbitFramedUniforms: ReturnType<typeof orbitUniformsOf> | null = null
  function startOrbitFramed () {
    if (orbitFramedBuild || orbitFramedProgram !== undefined) return
    orbitFramedBuild = startProgram(gl, orbitFramedVertexShaderSource, lineFragmentShaderSource, {
      ...position,
      a_from: ATTRIBUTE_LOCATIONS.segment,
      a_to: ATTRIBUTE_LOCATIONS.style,
      a_color: ATTRIBUTE_LOCATIONS.color,
      a_light: ATTRIBUTE_LOCATIONS.secondLight,
      a_frame: ATTRIBUTE_LOCATIONS.orbitFrame
    })
  }
  function orbitFramedReady () {
    if (orbitFramedProgram === undefined) {
      if (!orbitFramedBuild) {
        startOrbitFramed()
        if (orbitFramedBuild && !whole) {
          leftOut++
          return false
        }
      }
      if (!whole && !programDone(gl, orbitFramedBuild, parallelCompile)) {
        leftOut++
        return false
      }
      orbitFramedProgram = orbitFramedBuild ? finishProgram(gl, orbitFramedBuild) : null
      orbitFramedBuild = null
      if (orbitFramedProgram) {
        orbitFramedUniforms = orbitUniformsOf(orbitFramedProgram)
        gl.useProgram(orbitFramedProgram)
        gl.uniform1i(gl.getUniformLocation(orbitFramedProgram, 'u_behindShape'), TEXTURE_UNITS.shadowShape)
        gl.uniform1i(gl.getUniformLocation(orbitFramedProgram, 'u_rayImage'), TEXTURE_UNITS.rayImage)
        gl.uniform1i(gl.getUniformLocation(orbitFramedProgram, 'u_flowLookup'), TEXTURE_UNITS.lineTable)
        setUniform2f(gl, orbitFramedUniforms.resolution, width, height)
      }
    }
    return !!orbitFramedProgram
  }
  // The flows' programs: the strokes', the strokes' on the traced disc's map, and the pass's that times and cuts their
  // trails before either, the largest the page has after the step and the composite (docs/step_cost.md). Each is built
  // the first time a frame draws by it, side by side, which on the page leaves those flows out until the driver has
  // them; no frame of the defaults draws a flow, so the page's first frame waits for none (docs/render.md, "No large
  // program is started on speculation"). A program is undefined until it is taken, null where it does not build
  const flowOf = (start: (gl: WebGL2RenderingContext) => ProgramBuild | null) => ({
    start,
    build: null as ProgramBuild | null,
    program: undefined as WebGLProgram | null | undefined,
    uniforms: null as ReturnType<typeof flowUniformsOf> | null
  })
  const flowStrokes = flowOf(startFlowProgram)
  const flowOnMap = flowOf(startFlowMapProgram)
  const flowCut = flowOf(startFlowCutProgram)
  const flowPrograms = [flowStrokes, flowOnMap, flowCut]
  // Hands one to the driver, if it was not yet: whether it did
  function startFlow (one: typeof flowStrokes) {
    if (one.build || one.program !== undefined) return false
    one.build = one.start(gl)
    return !!one.build
  }
  // Takes one from the driver, with the units it reads its tables on: a hole's outline, the images of the holes' rays,
  // the merger's, the light time's (F4) and the lines' own, where its spares find their trails and its corners their
  // light times
  function takeFlow (one: typeof flowStrokes) {
    if (one.program !== undefined) return
    const program = one.build ? finishProgram(gl, one.build) : null
    one.program = program
    one.build = null
    if (!program) return
    one.uniforms = flowUniformsOf(program)
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_behindShape'), TEXTURE_UNITS.shadowShape)
    gl.uniform1i(gl.getUniformLocation(program, 'u_rayImage'), TEXTURE_UNITS.rayImage)
    gl.uniform1i(gl.getUniformLocation(program, 'u_mergerTable'), TEXTURE_UNITS.mergerTable)
    gl.uniform1i(gl.getUniformLocation(program, 'u_lightTime'), TEXTURE_UNITS.lightTime)
    gl.uniform1i(gl.getUniformLocation(program, 'u_flowLookup'), TEXTURE_UNITS.lineTable)
  }
  // Whether the strokes can be drawn by `drawn`, and their trails timed and cut
  function flowReady (drawn: typeof flowStrokes) {
    if (drawn.program === undefined || flowCut.program === undefined) {
      const begun = startFlow(drawn)
      if (startFlow(flowCut) || begun || !programDone(gl, drawn.build, parallelCompile) || !programDone(gl, flowCut.build, parallelCompile)) {
        if (!whole) {
          leftOut++
          return false
        }
      }
      takeFlow(drawn)
      takeFlow(flowCut)
    }
    return !!drawn.program && !!flowCut.program
  }
  // A program a frame starts is asked about from the next frame on
  function photonProgramReady () {
    if (photonBuilds.length === 0) {
      const build = startPhotonProgram(gl)
      if (build) photonBuilds.push(build)
      if (build && !whole) {
        leftOut++
        return false
      }
    }
    if (whole > 0 || programDone(gl, photonBuilds[photonBuilds.length - 1] ?? null, parallelCompile)) return true
    leftOut++
    return false
  }
  // Starts a variant's program unless it is built, compiling or failed (as one WebGL could not make is); true
  // when it started it
  function startVariant (variant: number) {
    if (!variantStands(variant) || variantPrograms[variant] || variantBuilds[variant] || variantFailed[variant]) return false
    variantBuilds[variant] = startVariantProgram(gl, variant)
    if (!variantBuilds[variant]) variantFailed[variant] = true
    return !variantFailed[variant]
  }
  // Hands the driver the small programs an effect builds the first time it is on (the still pair's echo table,
  // the photons', the marks', the trails' brightest), so they compile on its threads while the scene runs and
  // that effect's first frames find them: each of 14 to 29 KB of text, done a second after it is started on the
  // RTX 3070. The large ones start with the first frame that wants them, or a film's wait (partStart), never on speculation: a
  // page closed, reloaded or left while the driver still compiles a program holds every tab of the browser till
  // that compile ends, as the GPU process waits for it to let the context go, and the composite's variants (316
  // KB of text each, still compiling 15 s after they started) held a reload 17.4 s, the past's step (511 KB, some
  // twenty minutes cold, docs/step_cost.md) more than 30 s (15.12.2026, the page 20 s past its first frame; before
  // F43 a reload so held it none over 11 ms). Returns true once they are started
  function prepare () {
    startSmall()
    // A film draws without them, so its render, which waits for the small and the large, starts none
    screenPass.prepare()
    return true
  }
  const bodyStarts = Object.assign({}, ...bodies.map(({ starts }) => starts)) as Record<BodyPartName, () => void>
  function startSmall () {
    startNebula()
    bodyStarts.galaxy()
    startEchoTable()
    if (photonBuilds.length === 0 && photonDrawersLeft() === 3) {
      const build = startPhotonProgram(gl)
      if (build) photonBuilds.push(build)
    }
    startMarks()
    // The pass that finds the trails' brightest light, for a paused film's tail (a film's scene starts it itself)
    startBrightest()
  }
  function startNebula () {
    if (!nebulaBuilds && !nebulaMaps && !nebulaFailed) nebulaBuilds = startNebulaPrograms(gl)
  }
  function startEchoTable () {
    if (!echoTableBuild && echoTableProgram === undefined) echoTableBuild = startProgram(gl, compositeVertexShaderSource, echoTableFragmentShaderSource, position)
  }
  function startMarks () {
    if (!marksBuild && marksDrawer === undefined) marksBuild = startMarksProgram(gl)
  }
  // Starts a part's programs unless they are built, compiling or failed (waiting). The photons' drawers each take a
  // program of their own from those started, so waiting starts as many as the parts not yet drawn
  const partStart: Record<ProgramPart, () => void> = {
    nebula: startNebula,
    ...bodyStarts,
    flows: () => { startFlow(flowStrokes); startFlow(flowCut) },
    disc: () => { startFlow(flowOnMap); startFlow(flowCut) },
    echoTable: startEchoTable,
    echoSheet: () => {
      for (let pass = 0; pass < 2; pass++) {
        if (!echoSheetBuilds[pass] && echoSheetPrograms[pass] === undefined) {
          echoSheetBuilds[pass] = startProgram(gl, compositeVertexShaderSource, ECHO_SHEET_SOURCES[pass], position)
        }
      }
      startEchoFront()
    },
    photons: () => {},
    beams: () => {},
    fieldRing: () => {},
    marks: startMarks,
    orbitFramed: startOrbitFramed,
    system: () => system.start(),
    neutron: () => system.startNeutron(),
    pulsar: () => system.startBeams(),
    planet: () => system.startPlanet(),
    sun: () => system.startSun(),
    // The neighbour stars' pass, and their ground among the bodies of the list
    donor: () => {
      bodyStarts.donor()
      system.startGround()
    },
    pairRays: () => pairMade().start(1),
    pairRaysSpun: () => pairMade().start(2),
    pairRaysClosing: () => pairMade().start(3),
    pairRaysClosingSpun: () => pairMade().start(4)
  }
  // How many programs a frame drawn whole may take that the driver still compiles, every one of them started
  // first: those a film's frames take (expect), and with no film every one an effect builds on first use, the small
  // and the large. A film's render waits, asking again, until this is 0 before its first frame, so no frame of it
  // waits for the driver; 0 where the driver cannot be asked (no KHR_parallel_shader_compile), or the context is lost.
  // Not among them, for a film, the trails' brightest (startBrightest)
  function waiting () {
    if (!parallelCompile || gl.isContextLost()) return 0
    if (!expected) startSmall()
    const parts = expected?.parts ?? PART_NAMES
    for (const part of parts) partStart[part]()
    for (const variant of expected?.variants ?? VARIANT_ORDER) startVariant(variant)
    const drawers = (photonDrawer === undefined && parts.includes('photons') ? 1 : 0) + (beamDrawer === undefined && parts.includes('beams') ? 1 : 0) +
      (ringDrawer === undefined && parts.includes('fieldRing') ? 1 : 0)
    for (let left = drawers - photonBuilds.length; left > 0; left--) {
      const build = startPhotonProgram(gl)
      if (build) photonBuilds.push(build)
    }
    let left = 0
    const count = (build: ProgramBuild | null) => {
      if (!programDone(gl, build, parallelCompile)) left++
    }
    for (const build of variantBuilds) count(build)
    for (const build of photonBuilds) count(build)
    for (const build of echoSheetBuilds) count(build)
    for (const { build } of flowPrograms) count(build)
    for (const build of [echoTableBuild, marksBuild, brightestBuild, orbitFramedBuild, echoFrontMarchBuild, echoFrontScatterBuild, nebulaBuilds?.reach ?? null, nebulaBuilds?.sky ?? null]) count(build)
    for (const body of bodies) left += body.waiting()
    // and the variants of the field's step its frames take
    return left + (pairPass?.waiting() ?? 0) + system.waiting() + field.waiting(expected?.steps ?? [], expected?.pasts ?? [])
  }
  // The programs a film's frames take (film_programs.ts), which waiting starts and counts; null while no film is told of
  let expected: FilmPrograms | null = null
  let expectedParts = 0
  function expect (programs: FilmPrograms) {
    expected = programs
    expectedParts = 0
    for (const part of programs.parts) expectedParts |= PART[part]
  }
  // A film's frame that takes a program its film's list has not (film_programs.ts) builds it there and then, whole, and
  // holds the page for the driver: said once for each, in development
  const missed = new Set<string>()
  function tellMissed (what: string) {
    if (missed.has(what)) return
    missed.add(what)
    console.warn(`A film's frame took ${what}, which its list of programs has not (film_programs.ts): the page waited for the driver`)
  }
  function tellMissedParts (parts: number, gates: number) {
    for (const part of PART_NAMES) if ((parts & ~expectedParts & PART[part]) !== 0) tellMissed(`the programs of "${part}"`)
    if (gates !== STEP_NONE && !expected?.steps.includes(gates)) tellMissed(`the field's step of gates ${gates}`)
  }
  // Every frame from now on drawn whole: a part whose program the driver still compiles is waited for
  function drawWhole () {
    whole = 1
    field.drawWhole()
  }
  // The variant's program (null when it does not build). Not built yet, it is built now where a frame is drawn
  // whole; on the page it is started when "start" says so, and null until the driver has it, the frame drawn
  // without the part meanwhile
  function variantComposite (variant: number, start: boolean) {
    if (!variantStands(variant)) return null
    if (!variantPrograms[variant] && !variantFailed[variant]) {
      if (!whole) {
        if (start && startVariant(variant)) return null
        if (!variantBuilds[variant] || !programDone(gl, variantBuilds[variant], parallelCompile)) return null
      }
      const program = finishProgram(gl, variantBuilds[variant] ?? startVariantProgram(gl, variant))
      variantBuilds[variant] = null
      if (program) {
        variantPrograms[variant] = program
        variantUniforms[variant] = compositeUniformsOf(program)
        bindCompositeTextures(program)
      } else {
        variantFailed[variant] = true
      }
    }
    return variantPrograms[variant]
  }
  // The line programs read a spinning hole's outline in the band behind it, and what the holes' rays add
  // to matter near them (Ray Image)
  for (const program of [orbitProgram, orbitCutProgram, latticeProgram]) {
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_behindShape'), TEXTURE_UNITS.shadowShape)
    gl.uniform1i(gl.getUniformLocation(program, 'u_rayImage'), TEXTURE_UNITS.rayImage)
  }
  // The table the stars' spares find their stretches in, and the stretches below it, on its own unit
  for (const program of [orbitProgram, orbitCutProgram]) {
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_flowLookup'), TEXTURE_UNITS.lineTable)
  }
  // The sheet reads the light front's delay field; it and the flows laid on it, the merger's table
  gl.useProgram(gridProgram)
  gl.uniform1i(gl.getUniformLocation(gridProgram, 'u_flashDelay'), TEXTURE_UNITS.flashDelay)
  gl.uniform1i(gl.getUniformLocation(gridProgram, 'u_mergerTable'), TEXTURE_UNITS.mergerTable)

  // Shared quad at location 0, bound once for every program
  const quadBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, QUAD_VERTICES, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.position)
  gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.position, 2, gl.FLOAT, false, 0, 0)

  // A stroke is read one record an instance: the field's from the buffer its step wrote (field_feedback.ts),
  // an orbit's trace from the ring of rows. Points the three attributes at the trace `offset` bytes into
  // the trace buffer, which must be bound: its start in the scene and the dimming, its end and brightness,
  // its colour, its four bytes as one word, which the shader turns into numbers as a spare reading the ring does
  // (orbitVertexShaderSource), and the light each end left with, as half floats, in the place of a stroke's
  // second light. The field's strokes point the colour's place at their own bytes again before they draw
  // (bindStrokes in field_feedback.ts)
  function pointTraces (offset: number) {
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.segment, 4, gl.FLOAT, false, STRETCH_STRIDE, offset)
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.style, 4, gl.FLOAT, false, STRETCH_STRIDE, offset + 16)
    gl.vertexAttribIPointer(ATTRIBUTE_LOCATIONS.color, 1, gl.UNSIGNED_INT, STRETCH_STRIDE, offset + 32)
    gl.vertexAttribIPointer(ATTRIBUTE_LOCATIONS.secondLight, 4, gl.UNSIGNED_INT, STRETCH_STRIDE, offset + STRETCH_LIGHT * 4)
    gl.vertexAttribIPointer(ATTRIBUTE_LOCATIONS.orbitFrame, 3, gl.UNSIGNED_INT, STRETCH_STRIDE, offset + STRETCH_FRAME * 4)
  }
  for (const location of INSTANCED_ATTRIBUTES) gl.vertexAttribDivisor(location, 1)
  gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.secondLight, 1)
  // The frames of a trace's ends, read by the orbits' program round a spin alone (drawOrbits), its attribute on
  // only while that program draws
  gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.orbitFrame, 1)
  gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.heat, 1)

  // The lines of the space sheet never change: the grid vertex shader places them
  const gridBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, gridBuffer)
  gl.bufferData(gl.ARRAY_BUFFER, createGridInstances(), gl.STATIC_DRAW)
  gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.gridLine, GRID_INSTANCE_FLOATS, gl.FLOAT, false, 0, 0)
  gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.gridLine, 1)

  // The lattice's lines never change either; they get their buffer the first time the lattice is shown
  const latticeBuffer = gl.createBuffer()
  let latticeFilled = false

  // The pieces of a trail never change, and the particles' numbers only with Flow Seed; they get their
  // buffers the first time a flow is shown, the numbers again when the seed changes
  const flowSeedBuffer = gl.createBuffer()
  const flowCornerBuffer = gl.createBuffer()
  const flowIndexBuffer = gl.createBuffer()
  let flowFilled = false
  // Where the rays sweep a flow's or the stars' traces' image their trails are cut once a frame (trailCuts and
  // orbitCutVertexShaderSource in line_shaders.ts): each piece's turn and the trail's asks, FLOW_TURN_FLOATS a
  // trail after FLOW_CUT_AHEAD trails of zeros, kept by a transform feedback; the asks summed across the trails in
  // passes of the sums' program (flowScanVertexShaderSource), to and fro between two buffers that hold
  // FLOW_SCAN_AHEAD zeros before the first trail; and the table the spares find their trails in, drawn from both
  // (flowLookupVertexShaderSource) into a texture of its own, read on its unit by the draws of the lines.
  // Made the first time the lines are cut, each program's attributes in an array of its own. Below the table's
  // bands the texture holds the ring of traces (recordsHeld), each stretch as the ring buffer keeps it, from the
  // first time the traces are cut, and between the two Gravity Pace's paths (layPath in flows.ts), two rows a flow
  const flowCutBuffer = gl.createBuffer()
  const flowSumBuffers = [gl.createBuffer(), gl.createBuffer()]
  const flowCutFeedback = gl.createTransformFeedback()
  const flowScanArray = gl.createVertexArray()
  const flowLookupArray = gl.createVertexArray()
  const flowLookupTexture = gl.createTexture()
  const flowLookupFramebuffer = gl.createFramebuffer()
  // A texel until the lines are first cut (makeCuts): the line programs read it as words wherever they draw, an
  // integer sampler that takes no texture of another kind, on a unit no other texture takes
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.lineTable)
  gl.bindTexture(gl.TEXTURE_2D, flowLookupTexture)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, 1, 1, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, null)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  let flowCutsMade = false
  let tableRows = 0
  // The rows of stretches the table's texture holds below its bands, and whether they are the ring's as it stands:
  // keepRow lays each new row there, and a ring made anew (growTraces, a copy put back) is laid whole at the next cut
  let recordRows = 0
  let recordsHeld = false
  // The words of the row of stretches keepRow is handed, the same bytes as its numbers
  let rowWords: Uint32Array | null = null
  // A stretch of an orbit's trace is drawn by indices of its own, four corners to each of its slices
  // (pieceSlice), which the vertex shader tells apart by gl_VertexID: the flows' quads, its first slice the first,
  // and the spares' draw takes all FLOW_SEGMENTS, a spare each
  const stretchIndexBuffer = gl.createBuffer()
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, stretchIndexBuffer)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, createFlowIndices(), gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, null)
  let flowSeeded = Number.NaN
  // Whether the layer of lines holds the flows as they now stand is `own.flowsLaid`. A step that is not shown
  // leaves them out: they have no past to keep, so only a frame that is seen pays for them

  function createLinearTexture (unit: number) {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    return texture
  }

  // Each texture keeps its own unit, so no draw ever rebinds one
  // The outline of a spinning hole's shadow, its radius all the way round, a row for the main hole and one
  // for the second; it repeats so the outline has no seam. Half floats are filterable in WebGL2, and a
  // radius needs more than 8 bits
  const shadowTexture = createLinearTexture(TEXTURE_UNITS.shadowShape)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, SHADOW_SAMPLES, 2, 0, gl.RED, gl.FLOAT, null)
  // The light front's delay field: a row of radii for each angle, half floats, read between the nodes
  const flashTexture = createLinearTexture(TEXTURE_UNITS.flashDelay)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, FRONT_FIELD_RADII, FRONT_FIELD_ROWS, 0, gl.RED, gl.FLOAT, null)
  // Ray Image's table (ray_image.ts): a texel stands in until matter is first drawn where a hole's rays show
  // it, so the samplers always read a whole texture; then 32-bit floats, three a point, read between the
  // table's points (OES_texture_float_linear): half floats put a place seen near a body's rim, where the
  // image barely moves as the place goes round, 0.013 of a radian off it. Its sums (some 28 ms, once a page) are done before the first frame, so the frame in which a
  // hole first bends matter does not wait for them: by the scene while the driver compiles (build in
  // scene.ts), and here only for a renderer made without that wait (a film's render, a restored context)
  const rayTexture = createLinearTexture(TEXTURE_UNITS.rayImage)
  let raySent = false
  rayImageTable()
  // How long each image's light takes along its own ray (light_time.ts), read by the step for where each image
  // stands (step_retarded.ts): 32-bit floats, four a point, read between the table's points, with a block of rows for
  // each spin of Kerr's ray below the still hole's (F45). Its sums, some 85 ms once a page for the still hole's and
  // the spin's blocks' own (not measured: no tests, 13.12.2026), are done before the first frame as Ray Image's
  // are, and it is sent the first time the step reads it, while a hole stands in front of the camera
  createLinearTexture(TEXTURE_UNITS.lightTime)
  let lightTimeSent = false
  lightTimeTable()
  // The merger's wave as it left (merger_ring.ts): a texel a sample of four harmonics of the angle, the sky's
  // rows and the sheet's, read at their middles with no filtering (the shaders join four samples by a cubic),
  // as 32-bit floats; sent when its version moves, before the field's step, whose riders go with the sheet's
  // waves. In its last row (MERGER_RING_ROW) stands the light left round the photon ring, a texel a bin from
  // MERGER_RING_FROM on, sent when it changes (sendRing), so the two take one unit
  const mergerTexture = createLinearTexture(TEXTURE_UNITS.mergerTable)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MERGER_SAMPLES, MERGER_TEXTURE_ROWS, 0, gl.RGBA, gl.FLOAT, null)
  const ringTexels = new Float32Array(4 * RING_BINS)
  // What the eye sees of the light of the nebula's gas at each shift (gas_light.ts), as 32-bit floats read between their
  // points: made and sent by the first frame of a falling camera that shows a nebula
  let gasLight: WebGLTexture | null = null
  function sendGasLight () {
    if (gasLight) return
    gasLight = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + VOLUME_UNITS.gasLight)
    gl.bindTexture(gl.TEXTURE_3D, gasLight)
    for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, wrap, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage3D(gl.TEXTURE_3D, 0, gl.RGBA32F, GAS_TEXELS, 1, GAS_PARTS, 0, gl.RGBA, gl.FLOAT, gasTable())
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }
  // A planet's map: a texel of the ocean's deep blue until the page hands the map over (setPlanetMap). It
  // wraps round in longitude and is read through its smaller levels, so a small planet does not shimmer
  const planetTexture = createLinearTexture(TEXTURE_UNITS.planetMap)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([12, 30, 66, 255]))
  const titleTexture = createLinearTexture(TEXTURE_UNITS.title)
  let titleWidth = 0
  let titleHeight = 0

  // Drawing into half floats (the trails, the finished frame, the bloom's levels) takes EXT_color_buffer_float,
  // which every desktop WebGL2 has (Devices)
  gl.getExtension('EXT_color_buffer_float')
  // Reading 32-bit floats between their points (Ray Image's table) takes OES_texture_float_linear, which every
  // desktop WebGL2 has too
  gl.getExtension('OES_texture_float_linear')

  // A layer the scene draws into besides the scene texture: a texture on its own unit and the frame buffer
  // that draws into it, in 8 bits, or in half floats for the trails in front of the holes, which hold light
  // as the scene texture does. It gets its full size only when it is first opened, and again after a resize;
  // its `own.lit`, one of the renderer's `own`, says it may hold light
  interface Layer {
    texture: WebGLTexture | null
    framebuffer: WebGLFramebuffer | null
    unit: number
    half: boolean
    sized: boolean
    own: { lit: boolean }
  }

  function createLayer (unit: number, layerOwn: { lit: boolean }, half = false): Layer {
    const texture = createLinearTexture(unit)
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { texture, framebuffer, unit, half, sized: false, own: layerOwn }
  }

  // Makes a layer ready to draw into: its full size, black, and bound
  function openLayer (layer: Layer) {
    if (!layer.sized) {
      layer.sized = true
      gl.activeTexture(gl.TEXTURE0 + layer.unit)
      if (layer.half) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    layer.own.lit = true
  }

  // Puts out a layer that may hold light, and leaves the screen bound
  function clearLayer (layer: Layer) {
    if (!layer.own.lit) return
    layer.own.lit = false
    gl.bindFramebuffer(gl.FRAMEBUFFER, layer.framebuffer)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // The stretches the stars have flown, a ring of records the layer is drawn from every frame. Rows of
  // them are written one after another and start again at the front when the end is reached, over the
  // oldest. It holds `shared.traceRoom` stretches: some ten seconds of the stars there are when the first is drawn,
  // grown (growTraces) whenever a new row would land on one still lit, up to TRACE_CAPACITY, so a long trail
  // or many stars take the memory only once they are asked for; its rows are `own`'s
  let traceBuffer = gl.createBuffer()
  // The stretches the buffer has room for, which a copy put back (load) may leave above shared.traceRoom
  let traceMade = 0

  // A frame buffer that holds a layer the lens reads and its layer in front of the black holes side by
  // side: the stroke programs write both in one draw, each stroke into the one on its side. Both textures
  // must be open (openLayer) at one size before it is bound
  function createBoth (behind: WebGLTexture | null, before: WebGLTexture | null) {
    const framebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, behind, 0)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, before, 0)
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return framebuffer
  }
  // The strokes' uniforms under a star system's depth
  let orderedUniforms: (typeof particleUniforms & ReturnType<typeof strokeOrderUniforms>) | null = null
  // The trails drawn anew while the camera moves (steady_trails.ts), made while Camera Trails is off
  const steady = createSteadyTrails(gl, parallelCompile)
  // The motion of a camera seen at rest (sendMotion)
  const STILL = new Float32Array(4)
  const systemView: SystemView = { width: 1, height: 1, ratio: 1, zoom: 1, zoomX: 0, zoomY: 0 }
  function drawSystem (frame: FrameInput, stepped: boolean) {
    systemLaid = true
    if (!system.ready(frame.system, whole > 0)) leftOut++
    if (frame.system.shown > 0) {
      layHoleSpins(frame.step)
      // The bodies read these tables in a frame that steps nothing too, a film's first
      sendShadows(frame.composite)
      sendRayImage(frame.step.rayImage > 0)
      sendLightTime(frame.step.frontAway > 0)
    }
    // The trails in front of the holes, which its first frame marks, get their size
    if (stepped && !frontScene.own.lit && system.draws(frame.system)) openLayer(frontScene)
    systemView.width = width
    systemView.height = height
    systemView.ratio = ratio
    systemView.zoom = own.layerZoom
    systemView.zoomX = own.layerZoomX
    systemView.zoomY = own.layerZoomY
    system.draw(frame.system, frame.step, sideSpins, systemView, stepped)
  }

  // Canvas 2D source-over: color blends by its alpha, the scene alpha stays opaque
  gl.disable(gl.DEPTH_TEST)
  gl.enable(gl.BLEND)
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)

  interface BloomLevel {
    framebuffer: WebGLFramebuffer | null
    width: number
    height: number
    fillX: number
    fillY: number
  }

  // A view: what one camera's picture keeps from frame to frame and is drawn through, each texture on its own unit. The
  // scene has one; a film that shows two has another made by the first frame that draws it, and the renderer takes them in
  // turn (takeView). Of the field and of a star system it holds their own (FieldView, SystemSeen), of the bodies drawn by
  // passes of their own the layers
  function makeView (fieldView: FieldView, systemOf: (layers: SystemLayers) => SystemSeen) {
    const own = {
      // The zoom the particles and the orbits were last drawn at: its fixed point in CSS pixels and the zoom; and the
      // same for the frame before, which is where the particles' strokes start
      layerZoomX: 0,
      layerZoomY: 0,
      layerZoom: 1,
      zoomLaid: false,
      fromZoomX: 0,
      fromZoomY: 0,
      fromZoom: 1,
      // Whether each layer a later frame reads may hold light (Layer)
      frontScene: { lit: false },
      lines: { lit: false },
      frontLines: { lit: false },
      // Whether the composite pass reads the ring's light from the field; whether the layer of lines holds the flows
      // as they now stand, and is read by the composite pass this frame; whether it holds the sheet Sheet Through
      // Lens draws into it; whether the layer of lines in front of the holes holds this frame's lines; whether the
      // last stepped frame had a front, whose sides a frame that only lays the flows takes; the share of its light
      // the trail in front has kept since the front ended; the e-folds of fade both scene textures owe since their
      // last fade (OWED_MOST, trailCarried)
      ringLit: false,
      flowsLaid: false,
      orbitsShown: false,
      sheetLaid: false,
      frontLinesShown: false,
      frontSides: false,
      frontLeft: 0,
      trailOwed: 0,
      // 1 while the frame's pair has its echo's table and its rays are bent (0 sends the composite straight light), and
      // 1 while the frame's echo is the moving pair's
      echoBent: 0,
      echoMovingOn: 0
    }
    // The layer of lines: the orbiting stars' traces, the lattice and the flows, drawn anew every frame and
    // read by the composite pass through the lens (`own.orbitsShown`, and `own.sheetLaid` while it holds the
    // sheet Sheet Through Lens draws into it)
    const lines = createLayer(TEXTURE_UNITS.lines, own.lines)
    // While something can stand in front of the black holes (frontAway in the step's numbers): the
    // particles nearer the camera than the holes keep their trails in a scene texture of their own, which
    // fades as the scene texture does and is lit while the composite pass reads it; the lines nearer than the
    // holes go into a layer of lines of their own (`own.frontLinesShown` while it holds this frame's lines).
    // The trail in front is faded after the front ends until the brightest light the trails hold would be dark
    // (`own.frontLeft`)
    const frontScene = createLayer(TEXTURE_UNITS.frontScene, own.frontScene, true)
    const frontLines = createLayer(TEXTURE_UNITS.frontLines, own.frontLines)

    // Persistent scene texture: the trails live here between frames, the light of every stroke added in half
    // floats, linear light above black (resize gives it its size)
    const sceneTexture = createLinearTexture(TEXTURE_UNITS.scene)
    const sceneFramebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFramebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTexture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    const sceneBoth = createBoth(sceneTexture, frontScene.texture)
    const linesBoth = createBoth(lines.texture, frontLines.texture)

    // The light a frame's strokes lay, behind the holes and in front of them: two layers cleared for each frame,
    // which the fade adds into the trails in one draw over the screen (fadeFragmentShaderSource). A stroke
    // blended straight into the trails had the card read back from the lit half floats every pixel it covered,
    // in the order the particles come, which was most of the stamp's time; a cleared layer gives a stroke's
    // pixels for nothing until a stroke has been there (docs/frame_cost.md, "The stamp's time, part by part").
    // They are R11F_G11F_B10F, 4 bytes a pixel and 7 significant bits (6 in blue): a frame's light rounded once
    // to them before it joins the trails keeps the steady light within 0.6% in red and green and 1.3% in blue
    // at every Trail Fade and frame rate, the most where faint strokes fall on a pixel others lit a thousand
    // times brighter in the same frame (a model of the card's rounding); the trails' half floats round the sum.
    // resize gives them their size
    const freshTexture = createLinearTexture(TEXTURE_UNITS.fresh)
    const freshFrontTexture = createLinearTexture(TEXTURE_UNITS.freshFront)
    const freshFramebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, freshFramebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, freshTexture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    const freshBoth = createBoth(freshTexture, freshFrontTexture)

    // The coarse grid of the camera's rays round a pair that moves or spins (echoMovingSeen in blast_echo_moving.ts,
    // F30): a texel the ray of every second pixel each way, with a ring of rays round them, each its place on the
    // sheet and its light-time there, drawn by the composite's own program in a pass before the composite. On a unit
    // of its own (G18), which the Sheet Marks' table gave up for the clock's texture. Sized by the first frame that
    // draws it, and again when the view's size changes
    const echoGridTexture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.echoGrid)
    gl.bindTexture(gl.TEXTURE_2D, echoGridTexture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1, 1, 0, gl.RGBA, gl.FLOAT, null)
    const echoGridFramebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, echoGridFramebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, echoGridTexture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

    // The traced disc's map: the equator seen from straight above it, the flows that lie in it drawn anew
    // whenever the flows are, its light in colour and its coverage in alpha. It gets its size the first time
    // the disc is traced, and is read by the composite pass only while it is
    const discMap = createLinearTexture(TEXTURE_UNITS.discMap)
    const discFramebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, discFramebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, discMap, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

    // The finish pass's textures: the finished frame, which the composite pass and the sheet draw into while
    // the frame blooms or is graded, and the levels the bloom halves it into, the first half the frame's size.
    // All hold light in half floats: the frame, so the grade works on more than the 8 bits the screen takes
    // and the frame is cut to them once, with a dither, at the very end; the levels, so a halo summed from
    // eight of them neither stops at full nor bands. They get their sizes the first time a frame is finished,
    // and again after a resize; until then they hold a texel each
    const finishFrame = createLinearTexture(TEXTURE_UNITS.frame)
    const finishFrameBuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, finishFrameBuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, finishFrame, 0)
    // The bloom's levels are the mip levels of one texture on `bloom` (G18): a pass draws into level k and reads
    // level k - 1, the texture's base and top level set to it, a texture parameter and no binding, which WebGL2
    // takes for no feedback loop, the level read not the one drawn. Its storage is fixed (texStorage2D), so any of
    // its levels can be drawn into whatever its base and top; it is made anew, and bound, when the frame's size
    // changes (sizeFinish). Each level keeps the bloom's own size, half the one above rounded up, in the lower
    // corner of its mip level, which halving rounded down makes as large or larger; the passes read a level's
    // own share of its mip level's texels (`fill`, levelAt in finish_shaders.ts). A framebuffer a level
    const bloomTexture = createLinearTexture(TEXTURE_UNITS.bloom)
    const bloomLevels: BloomLevel[] = []
    for (let level = 0; level < BLOOM_LEVELS; level++) {
      bloomLevels.push({ framebuffer: gl.createFramebuffer(), width: 1, height: 1, fillX: 1, fillY: 1 })
    }
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)

    return {
      own, lines, frontScene, frontLines, sceneTexture, sceneFramebuffer, sceneBoth, linesBoth, freshTexture, freshFrontTexture, freshFramebuffer, freshBoth,
      echoGridTexture, echoGridFramebuffer, discMap, discFramebuffer, finishFrame, finishFrameBuffer, bloomTexture, bloomLevels,
      // The grid's texels across and down
      echoGridAcross: 1,
      echoGridDown: 1,
      // Whether the traced disc's map and the finish's textures have their sizes
      discSized: false,
      finishSized: false,
      field: fieldView,
      layers: createBodyLayers(gl, pointed, () => system.openGas(), () => system.openTint()),
      system: systemOf({
        trails: sceneTexture, frontTrails: frontScene.texture, fresh: freshTexture, freshFront: freshFrontTexture, lines: lines.texture, frontLines: frontLines.texture
      }),
      // Whether the system's layer holds the bodies as they now stand, which a resize takes
      systemLaid: false,
      width: 1,
      height: 1,
      ratio: 1,
      // What a view beside the first is finished into, laid over the first's picture
      picture: null as CopyTarget | null
    }
  }
  type View = ReturnType<typeof makeView>

  // What each composite program is pointed at (BodyLayers' point), and a star system's passes (system_pass.ts): its bodies'
  // layer, and the depth the frame's strokes and lines are laid under while it is drawn
  const pointed: Pointed = new Map()
  let system: SystemHand
  const first = makeView(field.first, seen => {
    system = createSystemHand(gl, parallelCompile, seen)
    return system.first
  })
  // The second view, once a frame has drawn one, and whether the last frame that stepped did: one that begins starts black
  let second: View | null = null
  let secondOn = false
  // The view taken, its parts by their own names
  let taken = first
  let {
    own, lines, frontScene, frontLines, sceneFramebuffer, sceneBoth, linesBoth, freshFramebuffer, freshBoth, echoGridFramebuffer, echoGridAcross, echoGridDown,
    discFramebuffer, discSized, finishFrameBuffer, bloomTexture, bloomLevels, finishSized, layers, systemLaid, width, height, ratio
  } = first
  function takeView (next: View) {
    if (next === taken) return
    // What of the view changes as it is drawn goes back to it
    taken.echoGridAcross = echoGridAcross
    taken.echoGridDown = echoGridDown
    taken.discSized = discSized
    taken.bloomTexture = bloomTexture
    taken.finishSized = finishSized
    taken.systemLaid = systemLaid
    taken.width = width
    taken.height = height
    taken.ratio = ratio
    taken = next;
    ({
      own, lines, frontScene, frontLines, sceneFramebuffer, sceneBoth, linesBoth, freshFramebuffer, freshBoth, echoGridFramebuffer, echoGridAcross, echoGridDown,
      discFramebuffer, discSized, finishFrameBuffer, bloomTexture, bloomLevels, finishSized, layers, systemLaid, width, height, ratio
    } = next)
    layers.take()
    system.take(next.system)
    field.take(next.field)
    bindTo(TEXTURE_UNITS.lines, next.lines.texture)
    bindTo(TEXTURE_UNITS.frontScene, next.frontScene.texture)
    bindTo(TEXTURE_UNITS.frontLines, next.frontLines.texture)
    bindTo(TEXTURE_UNITS.fresh, next.freshTexture)
    bindTo(TEXTURE_UNITS.freshFront, next.freshFrontTexture)
    bindTo(TEXTURE_UNITS.echoGrid, next.echoGridTexture)
    bindTo(TEXTURE_UNITS.discMap, next.discMap)
    bindTo(TEXTURE_UNITS.frame, next.finishFrame)
    bindTo(TEXTURE_UNITS.bloom, next.bloomTexture)
    // The scene's last: its unit is the one left active
    bindTo(TEXTURE_UNITS.scene, next.sceneTexture)
    // The outlines and the flows' paths a view hands over by a version are its own; the merger's table is the matter's
    sent.shadow = -1
    sent.companionShape = -1
    sent.paths.fill(-1)
    photonDrawer?.forget()
    beamDrawer?.forget()
    ringDrawer?.forget()
    marksDrawer?.forget()
    tellSize()
  }
  function bindTo (unit: number, texture: WebGLTexture | null) {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
  }

  // What puts the picture on the screen when it is finer than it or smoothed
  const screenPass = createScreenPass(gl, parallelCompile, QUAD_VERTEX_COUNT)

  // The picture at `pixelRatio` device pixels a CSS pixel, on a screen of `screenRatio`; every view is of the same CSS pixels
  let cssWide = 1
  let cssHigh = 1
  function resize (cssWidth: number, cssHeight: number, pixelRatio: number, screenRatio: number) {
    cssWide = cssWidth
    cssHigh = cssHeight
    const screenWidth = Math.max(1, Math.round(cssWidth * screenRatio))
    const screenHeight = Math.max(1, Math.round(cssHeight * screenRatio))
    if (gl.canvas.width !== screenWidth) gl.canvas.width = screenWidth
    if (gl.canvas.height !== screenHeight) gl.canvas.height = screenHeight
    sizeView(pixelRatio)
    screenPass.resize(width, height, screenWidth, screenHeight)
  }

  // Gives the view taken its size, at `pixelRatio` device pixels a CSS pixel
  function sizeView (pixelRatio: number) {
    ratio = pixelRatio
    width = Math.max(1, Math.round(cssWide * pixelRatio))
    height = Math.max(1, Math.round(cssHigh * pixelRatio))
    // The scene texture, on the unit left active, and the layers a frame's strokes are laid into
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    for (const unit of [TEXTURE_UNITS.fresh, TEXTURE_UNITS.freshFront]) {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, width, height, 0, gl.RGB, gl.HALF_FLOAT, null)
    }
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    // The layers get their new size when they are next opened: the lines are drawn anew then, and the
    // trails in front of the holes start again black, as the scene's do here
    for (const layer of [lines, frontScene, frontLines]) {
      layer.sized = false
      layer.own.lit = false
    }
    own.flowsLaid = false
    own.frontLinesShown = false
    finishSized = false
    systemLaid = false
    // The picture is drawn again at the new size; the orbits' traces are lines and outlast it
    wipeScene()
    tellSize()
  }

  // Tells the programs that are told once the size of the view taken
  function tellSize () {
    gl.viewport(0, 0, width, height)
    gl.useProgram(particleProgram)
    setUniform2f(gl, particleUniforms.resolution, width, height)
    setUniform1f(gl, particleUniforms.pixelRatio, ratio)
    gl.useProgram(orbitProgram)
    setUniform2f(gl, orbitUniforms.resolution, width, height)
    if (orbitFramedProgram && orbitFramedUniforms) {
      gl.useProgram(orbitFramedProgram)
      setUniform2f(gl, orbitFramedUniforms.resolution, width, height)
    }
    gl.useProgram(compositeProgram)
    setUniform2f(gl, compositeUniforms.resolution, width, height)
    setUniform1f(gl, compositeUniforms.pixelRatio, ratio)
    gl.useProgram(gridProgram)
    setUniform2f(gl, gridUniforms.resolution, width, height)
    setUniform1f(gl, gridUniforms.pixelRatio, ratio)
    gl.useProgram(latticeProgram)
    setUniform2f(gl, latticeUniforms.resolution, width, height)
  }

  // The scene texture holds the light above the background, so it starts black
  function wipeScene () {
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFramebuffer)
    gl.clearColor(0, 0, 0, 1)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    clearLayer(lines)
    own.sheetLaid = false
    // The trails in front of the holes go too: unread until the next stepped frame opens their layer black.
    // Black owes no fade
    frontScene.own.lit = false
    own.trailOwed = 0
    steady.forget()
  }

  // A scene that starts over: the trails and the orbits' traces both go
  function clearScene () {
    secondOn = false
    wipeScene()
    dropTraces()
  }

  function setTitle (sprite: TitleSprite) {
    titleWidth = sprite.width
    titleHeight = sprite.height
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.title)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sprite.canvas)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The planet's map, an equirectangular picture (planet_map.ts), sent once with its smaller levels
  function setPlanetMap (map: TexImageSource) {
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.planetMap)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
    if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // What the programs that stamp the particles' light are sent of a frame alike: the light a particle lays, `energy`, its
  // colour's turn, the zoom
  function sendStrokes (u: Omit<typeof particleUniforms, 'resolution' | 'pixelRatio'>, frame: FrameInput, energy: number) {
    setUniform1f(gl, u.energy, energy)
    setUniform1f(gl, u.doppler, frame.doppler)
    setUniform3f(gl, u.tintAhead, frame.tintAhead.r, frame.tintAhead.g, frame.tintAhead.b)
    setUniform3f(gl, u.tintEdge, frame.tintEdge.r, frame.tintEdge.g, frame.tintEdge.b)
    setUniform3f(gl, u.tintBehind, frame.tintBehind.r, frame.tintBehind.g, frame.tintBehind.b)
    put2(gl, u.tint, 'gradient', frame.flightTintGradient, 'limit', frame.flightTintLimit)
    setUniform3f(gl, u.shiftToward, frame.shiftToward.r, frame.shiftToward.g, frame.shiftToward.b)
    setUniform3f(gl, u.shiftAway, frame.shiftAway.r, frame.shiftAway.g, frame.shiftAway.b)
    setUniform2f(gl, u.center, frame.vanishX, frame.vanishY)
    put4(gl, u.flight, 'to.x', frame.flightX, 'to.y', frame.flightY, 'to.z', frame.flightZ, 'focal', frame.flightFocal)
    put4(gl, u.zoom, 'centre.x', own.layerZoomX * ratio, 'centre.y', own.layerZoomY * ratio, 'zoom', own.layerZoom, '', 0)
    put4(gl, u.zoomFrom, 'centre.x', own.fromZoomX * ratio, 'centre.y', own.fromZoomY * ratio, 'zoom', own.fromZoom, '', 0)
    setUniform1f(gl, u.second, 0)
    setUniform1f(gl, u.heatScale, frame.heatScale)
    const eye = frame.composite.motionEye
    sendMotion(gl, u, frame.composite.cameraMotion, eye[0], eye[1], eye[2], frame.step.particleDopplerTint)
  }

  // Draws the particles' trails anew into the layers a frame's strokes go to, as the camera sees them now, `energy` the
  // light a particle lays on each device pixel of its disc over a 60 Hz frame
  function drawSteady (frame: FrameInput, energy: number) {
    const pass = steady.stretch
    if (!pass) return
    gl.useProgram(pass.stretch)
    setUniform2f(gl, pass.uniforms.resolution, width, height)
    setUniform1f(gl, pass.uniforms.pixelRatio, ratio)
    sendStrokes(pass.uniforms, frame, energy)
    if (system.shown) gl.enable(gl.DEPTH_TEST)
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)
    steady.draw(frame.step, frame.fadeRate, frame.shape.face, system.shown)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (system.shown) gl.disable(gl.DEPTH_TEST)
  }

  // Stamps the field's strokes into the bound target, each adding the light its particle gave off over the
  // frame, `energy` on each device pixel of its disc for light 1 (particleFragmentShaderSource). Into the two
  // layers bound side by side, each stroke goes on its side of the black holes: the step writes the light of
  // one in front of them below 0. While the step draws matter where the holes' rays show it (Ray Image), a
  // second draw stamps the particles' second images, in front of the holes; a particle with none has no
  // light there and its quad is dropped by its vertex shader
  // Under a star system's depth (system_pass.ts) by a program of its own, which knows how far off each particle stands
  function drawParticles (frame: FrameInput, energy: number) {
    if (field.count() === 0) return
    const ordered = system.shown ? system.stroke : null
    if (ordered) orderedUniforms ??= { ...particleUniformsOf(ordered), ...strokeOrderUniforms(gl, ordered) }
    const particleUniforms = ordered && orderedUniforms ? orderedUniforms : plainParticleUniforms
    gl.useProgram(ordered ?? particleProgram)
    if (ordered && orderedUniforms) {
      setUniform2f(gl, orderedUniforms.resolution, width, height)
      setUniform1f(gl, orderedUniforms.pixelRatio, ratio)
      sendStrokeOrder(gl, orderedUniforms, frame.step)
    }
    sendStrokes(particleUniforms, frame, energy)
    field.bindStrokes()
    if (ordered) {
      field.bindStands()
      for (const location of ORDERED_ATTRIBUTES) {
        gl.vertexAttribDivisor(location, 1)
        gl.enableVertexAttribArray(location)
      }
      gl.enable(gl.DEPTH_TEST)
    }
    for (const location of INSTANCED_ATTRIBUTES) gl.enableVertexAttribArray(location)
    gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.heat)
    gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT, field.count())
    if (frame.step.rayImage > 0 && frame.step.frontAway > 0) {
      setUniform1f(gl, particleUniforms.second, 1)
      field.bindSecondStrokes()
      gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.secondLight)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT, field.count())
      gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.secondLight)
    }
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.heat)
    for (const location of INSTANCED_ATTRIBUTES) gl.disableVertexAttribArray(location)
    if (ordered) {
      gl.disable(gl.DEPTH_TEST)
      for (const location of ORDERED_ATTRIBUTES) gl.disableVertexAttribArray(location)
    }
  }

  // Forgets every trace
  function dropTraces () {
    shared.oldestRow = 0
    shared.rowCount = 0
  }

  // Lays `count` stretches of the ring from `start` on below the table's bands (TABLE_GLSL in line_shaders.ts),
  // RECORDS_ACROSS a row: from `words`, the row keepRow is handed, or with none from the ring's buffer itself,
  // which a ring made anew is laid from once, into the table's texture on its own unit
  function putRecords (start: number, count: number, words: Uint32Array | null) {
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.lineTable)
    if (!words) gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, traceBuffer)
    let at = start
    let left = count
    while (left > 0) {
      const row = Math.floor(at / RECORDS_ACROSS)
      const across = at - row * RECORDS_ACROSS
      // Whole rows at once where the run starts a row, else what is left of this one
      const rows = across === 0 ? Math.max(Math.floor(left / RECORDS_ACROSS), 1) : 1
      const taken = rows > 1 ? rows * RECORDS_ACROSS : Math.min(left, RECORDS_ACROSS - across)
      const width = (rows > 1 ? RECORDS_ACROSS : taken) * STRETCH_TEXELS
      const y = RECORDS_FROM + row
      if (words) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, across * STRETCH_TEXELS, y, width, rows, gl.RGBA_INTEGER, gl.UNSIGNED_INT, words, (at - start) * STRETCH_FLOATS)
      } else {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, across * STRETCH_TEXELS, y, width, rows, gl.RGBA_INTEGER, gl.UNSIGNED_INT, at * STRETCH_STRIDE)
      }
      at += taken
      left -= taken
    }
    if (!words) gl.bindBuffer(gl.PIXEL_UNPACK_BUFFER, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // Gives the ring of traces room for `need` stretches or half as many again as it had, up to TRACE_CAPACITY,
  // in a new buffer that takes the kept rows over, oldest first from its front
  function growTraces (need: number) {
    const room = Math.min(Math.max(need, Math.ceil(shared.traceRoom * 1.5)), TRACE_CAPACITY)
    const grown = gl.createBuffer()
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, grown)
    gl.bufferData(gl.COPY_WRITE_BUFFER, room * STRETCH_STRIDE, gl.DYNAMIC_DRAW)
    if (shared.rowCount > 0) {
      // The kept rows lie in one run of the ring, or in two when they pass its end
      const from = shared.rowStart[shared.oldestRow]
      const newest = (shared.oldestRow + shared.rowCount - 1) % TRACE_ROWS
      const to = shared.rowStart[newest] + shared.rowSize[newest]
      const head = (from < to ? to : shared.traceRoom) - from
      gl.bindBuffer(gl.COPY_READ_BUFFER, traceBuffer)
      gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, from * STRETCH_STRIDE, 0, head * STRETCH_STRIDE)
      if (from >= to) gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, head * STRETCH_STRIDE, to * STRETCH_STRIDE)
      gl.bindBuffer(gl.COPY_READ_BUFFER, null)
      for (let i = 0; i < shared.rowCount; i++) {
        const row = (shared.oldestRow + i) % TRACE_ROWS
        shared.rowStart[row] += shared.rowStart[row] >= from ? -from : head
      }
    }
    gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
    gl.deleteBuffer(traceBuffer)
    traceBuffer = grown
    shared.traceRoom = room
    recordsHeld = false
    traceMade = room
  }

  // Takes the row of stretches the stars are flying into the ring: over the last row while they go on
  // with it, after it when a new one begins
  function keepRow (frame: FrameInput) {
    // The measure going back means the stars were made anew: their old traces are gone
    if (frame.orbitDimmed < shared.traceDimmed) dropTraces()
    shared.traceDimmed = frame.orbitDimmed

    const count = frame.orbitCount
    let newest = (shared.oldestRow + shared.rowCount - 1) % TRACE_ROWS
    if (shared.rowCount === 0 || frame.orbitRowNew || shared.rowSize[newest] !== count) {
      if (shared.traceRoom === 0) growTraces(count * FIRST_TRACE_ROWS)
      let start = shared.rowCount === 0 ? 0 : shared.rowStart[newest] + shared.rowSize[newest]
      if (start + count > shared.traceRoom) start = 0
      // A row that would land on the oldest, which is still lit, makes the ring larger first while it may grow
      if (shared.rowCount > 0 && shared.traceRoom < TRACE_CAPACITY &&
        shared.rowStart[shared.oldestRow] < start + count && shared.rowStart[shared.oldestRow] + shared.rowSize[shared.oldestRow] > start) {
        const from = shared.rowStart[shared.oldestRow]
        const to = shared.rowStart[newest] + shared.rowSize[newest]
        growTraces((from < to ? to - from : shared.traceRoom - from + to) + count)
        start = shared.rowStart[newest] + shared.rowSize[newest]
        if (start + count > shared.traceRoom) start = 0
      }
      // The oldest rows give way where the new one lands, and when there is no row left to name it
      while (shared.rowCount > 0 && (shared.rowCount === TRACE_ROWS ||
        (shared.rowStart[shared.oldestRow] < start + count && shared.rowStart[shared.oldestRow] + shared.rowSize[shared.oldestRow] > start))) {
        shared.oldestRow = (shared.oldestRow + 1) % TRACE_ROWS
        shared.rowCount--
      }
      newest = (shared.oldestRow + shared.rowCount) % TRACE_ROWS
      shared.rowStart[newest] = start
      shared.rowSize[newest] = count
      shared.rowCount++
    }
    shared.rowFlown[newest] = frame.orbitDimmed

    gl.bindBuffer(gl.ARRAY_BUFFER, traceBuffer)
    gl.bufferSubData(gl.ARRAY_BUFFER, shared.rowStart[newest] * STRETCH_STRIDE, frame.orbitRow, 0, count * STRETCH_FLOATS)
    // and below the table's bands while they hold the ring (putRecords)
    if (recordsHeld) {
      if (rowWords?.buffer !== frame.orbitRow.buffer || rowWords.byteOffset !== frame.orbitRow.byteOffset) {
        rowWords = new Uint32Array(frame.orbitRow.buffer, frame.orbitRow.byteOffset, frame.orbitRow.length)
      }
      putRecords(shared.rowStart[newest], count, rowWords)
    }

    // Rows that have gone dark are let go, oldest first
    while (shared.rowCount > 1 && frame.orbitDimmed - shared.rowFlown[shared.oldestRow] > 1) {
      shared.oldestRow = (shared.oldestRow + 1) % TRACE_ROWS
      shared.rowCount--
    }
  }

  // sendSides' scratch: the camera's pose, and each hole's spin in its frame (the main one's, from 4 the second's)
  const sidePose = new Float64Array(POSE_SLOTS)
  const sideSpins = new Float64Array(8)
  // Each hole's spin in the camera's frame as the field's step takes it (holeKerr): Kerr's rays of its images
  function layHoleSpins (step: StepSettings) {
    cameraPose(
      step.cameraYaw, step.cameraPitch, step.cameraRoll, step.cameraLookYaw, step.cameraLookPitch,
      step.cameraMoveRight, step.cameraMoveUp, step.cameraMoveIn, step.holeDepth, sidePose
    )
    seenSpin(step.spinRight, step.spinUp, step.spinToward, step.gravityStrength, sidePose, sideSpins, 0)
    seenSpin(step.companionSpinRight, step.companionSpinUp, step.companionSpinToward, step.gravityStrength, sidePose, sideSpins, 4)
  }

  // The side a line program's piece takes of the holes (SIDE_GLSL): `front` 1 while the layer in front of
  // them is bound beside the layer of lines, Front Depth, the nearer hole's reach and how it lets go, and the
  // two shadows where the layers of lines hold them, at the camera's zoom, with Front Curve and a spinning
  // hole's outline, and for Ray Image (`image` of it: 0 for the lattice, a diagram the rays do not move)
  // the camera as the layer has it (BEHIND_GLSL). `depth` turns the step's measure of a
  // hole's distance from the camera into the shader's own
  function sendSides (u: SideUniforms, front: number, step: StepSettings, depth: number, image = 1) {
    const scale = ratio * own.layerZoom
    layHoleSpins(step)
    put4(gl, u.sideMainSpin, 'axis.x', sideSpins[0], 'axis.y', sideSpins[1], 'axis.z', sideSpins[2], 'chi', sideSpins[3])
    put4(gl, u.sideSecondSpin, 'axis.x', sideSpins[4], 'axis.y', sideSpins[5], 'axis.z', sideSpins[6], 'chi', sideSpins[7])
    const x = own.layerZoomX * ratio
    const y = own.layerZoomY * ratio
    put4(gl, u.side, 'on', front, 'depth', step.frontDepth * depth, 'reach', step.frontReach, 'letGo', step.frontLetGo)
    put4(gl, u.sideEye,
      'vanish.x', x + (step.vanishX * ratio - x) * own.layerZoom,
      'vanish.y', y + (step.vanishY * ratio - y) * own.layerZoom,
      'focal', step.focal * scale,
      'rayImage', step.rayImage * image)
    put3(gl, u.sideShape, 'curve', step.frontPower, 'spins', step.spinShape, 'spinTurn', step.spinTurn)
    put2(gl, u.sideSecondShape, 'spins', step.companionSpinShape, 'spinTurn', step.companionSpinTurn)
    // The field's camera, which the lines' images are seen by: the one that moves with the growth (F41) or the static
    put2(gl, u.sideLens, 'mass', step.lensMass, 'growth', step.lensGrowth)
    // The camera's own climb out of the holes' wells, its doublings g^Beaming in light, the lines being drawn in
    // the screen's numbers: shiftLight at Beaming / SCREEN_GAMMA, the light the composite makes of them g^Beaming
    setUniform1f(gl, u.seen, shiftLight(step.cameraClimb, step.particleBeam / SCREEN_GAMMA))
    // Under a star system's bodies each piece is laid at its own depth (lineOrder)
    setUniform1f(gl, u.order, system.shown ? systemNear(step) * depth : 0)
    if (step.holeSeen > 0) {
      put4(gl, u.sideMain,
        'centre.x', x + (step.holeX * ratio - x) * own.layerZoom,
        'centre.y', y + (step.holeY * ratio - y) * own.layerZoom,
        'radius', step.holeSeen * scale,
        'away', step.holeFront * depth)
    } else {
      put4(gl, u.sideMain, 'centre.x', 0, 'centre.y', 0, 'radius', 0, 'away', 0)
    }
    put4(gl, u.sideBent, 'middle', step.bentMiddle, 'level', step.bentLevel, 'slope', step.bentSlope, 'curve', step.bentCurve)
    put4(gl, u.sideSecondBent,
      'middle', step.companionBentMiddle, 'level', step.companionBentLevel, 'slope', step.companionBentSlope, 'curve', step.companionBentCurve)
    put2(gl, u.sideBentRoom, 'main', step.bentRoom, 'second', step.companionBentRoom)
    if (step.companionSeen > 0) {
      put4(gl, u.sideSecond,
        'centre.x', x + (step.companionX * ratio - x) * own.layerZoom,
        'centre.y', y + (step.companionY * ratio - y) * own.layerZoom,
        'radius', step.companionSeen * scale,
        'away', step.companionFront * depth)
    } else {
      put4(gl, u.sideSecond, 'centre.x', 0, 'centre.y', 0, 'radius', 0, 'away', 0)
    }
  }

  // The images a line program the holes' rays move draws of each piece (Ray Image; pieceSide in
  // line_shaders.ts): its primary, and in a draw of its own its second, while there is a front for it to
  // stand in (`front` 1)
  const imagesDrawn = (step: StepSettings, front: number) => front > 0 && step.rayImage > 0 ? 2 : 1
  // Whether a piece of a line is drawn in slices (pieceSlice) while a hole's rays move the lines (Ray Image):
  // its trail cut once a frame and its spares drawn after the pieces (keepTrails, sumAsks, drawTable); else each piece whole, in one
  const cutsDrawn = (step: StepSettings, front: number) =>
    front > 0 && step.rayImage > 0 && (step.holeSeen > 0 || step.companionSeen > 0)

  // The orbit programs' numbers for a frame, the drawing program's and the cut's alike
  function sendOrbit (u: typeof plainOrbitUniforms, frame: FrameInput, front: number) {
    // The nearer hole's distance in the device pixels the stars' depth is measured in
    sendSides(u, front, frame.step, ratio)
    put4(gl, u.zoom, 'centre.x', own.layerZoomX * ratio, 'centre.y', own.layerZoomY * ratio, 'zoom', own.layerZoom, '', 0)
    put4(gl, u.orbit,
      'hole.x', frame.orbitX * ratio,
      'hole.y', frame.orbitY * ratio,
      'unit', frame.orbitUnit * ratio,
      'width', frame.orbitStarSize * ratio)
    setUniform1f(gl, u.dimmed, frame.orbitDimmed)
    const turn = frame.orbitTurn
    put4(gl, u.turnX, 'to.x', turn[0], 'to.y', turn[1], 'to.z', turn[2], 'focal', frame.orbitFocal * ratio)
    put4(gl, u.turnY, 'to.x', turn[3], 'to.y', turn[4], 'to.z', turn[5], 'depth', frame.orbitDepth * ratio)
    setUniform3f(gl, u.turnZ, turn[6], turn[7], turn[8])
    const spin = frame.orbitSpin
    put4(gl, u.starSpin, 'axis.x', spin[0], 'axis.y', spin[1], 'axis.z', spin[2], 'chi', spin[3])
    put4(gl, u.starSecond, 'axis.x', spin[4], 'axis.y', spin[5], 'axis.z', spin[6], 'chi', spin[7])
    const beside = frame.orbitBeside
    put4(gl, u.mainOff, 'to.x', beside[0] * ratio, 'to.y', beside[1] * ratio, 'to.z', beside[2] * ratio, 'reach', beside[3] * ratio)
    put4(gl, u.secondOff, 'to.x', beside[4] * ratio, 'to.y', beside[5] * ratio, 'to.z', beside[6] * ratio, 'reach', beside[7] * ratio)
    put4(gl, u.secondAt, 'to.x', beside[8] * ratio, 'to.y', beside[9] * ratio, 'to.z', beside[10] * ratio, '', 0)
    // Each point is seen in its own perspective, the hole off the line of sight by its place on the picture
    setUniform2f(gl, u.orbitFrom, (frame.orbitX - frame.vanishX) * ratio, (frame.orbitY - frame.vanishY) * ratio)
  }

  // The orbiting stars' layer is drawn anew every frame from the stretches kept (keepRow, once a frame): each
  // is a line placed around the black hole as it is now and at the camera's zoom, dimmed by its age in the
  // vertex shader, so the traces are sharp at any zoom, follow the hole and all reach black. `front` is 1
  // while the layer in front of the holes is bound beside the layer of lines, and each piece goes on its side.
  // While the holes' rays move the traces (Ray Image), a second draw of the rows lays their second images, in
  // front of the holes; where they sweep a stretch's image round a ring the traces are cut as a flow's trails
  // are (keepTrails, sumAsks, drawTable), FLOW_SEGMENTS stretches a trail in the order they are drawn, oldest first, each stretch is
  // drawn in its first slice and the slices past one in one draw an image of the spares the trails ask
  function drawOrbits (frame: FrameInput, front: number, target: WebGLFramebuffer | null) {
    // The kept rows lie in one run of the ring, or in two when they pass its end
    const newest = (shared.oldestRow + shared.rowCount - 1) % TRACE_ROWS
    const from = shared.rowStart[shared.oldestRow]
    const to = shared.rowStart[newest] + shared.rowSize[newest]
    const head = from < to ? to - from : shared.traceRoom - from
    const stretches = from < to ? head : head + to
    const trails = Math.ceil(stretches / FLOW_SEGMENTS)
    const step = frame.step
    const cut = cutsDrawn(step, front)
    if (cut) {
      // The table's texture holds the ring below its bands, and the trails' turns are read from there
      const rows = Math.ceil(shared.traceRoom / RECORDS_ACROSS)
      if (rows > recordRows) {
        recordRows = rows
        recordsHeld = false
      }
      makeCuts(target)
      if (!recordsHeld) {
        putRecords(0, shared.traceRoom, null)
        recordsHeld = true
      }
      gl.useProgram(orbitCutProgram)
      sendOrbit(orbitCutUniforms, frame, front)
      setUniform1f(gl, orbitCutUniforms.stretches, stretches)
      setUniform1f(gl, orbitCutUniforms.ringFrom, from)
      setUniform1f(gl, orbitCutUniforms.ringRoom, shared.traceRoom)
      keepTrails(trails, FLOW_TURN_FLOATS)
      drawTable(trails, FLOW_TURN_FLOATS, sumAsks(trails, FLOW_TURN_FLOATS), flowCutBuffer, FIRST_KEPT, FLOW_TURN_FLOATS * 4, trails * ORBIT_SPARES, 0, CUT_TEXELS, target)
    }
    // Round a spin the program that reads each end's frame, once the driver has it
    const framed = frame.orbitFramed && orbitFramedReady()
    gl.useProgram(framed && orbitFramedProgram ? orbitFramedProgram : orbitProgram)
    const orbitUniforms = framed && orbitFramedUniforms ? orbitFramedUniforms : plainOrbitUniforms
    sendOrbit(orbitUniforms, frame, front)
    const eye = frame.composite.motionEye
    sendMotion(gl, orbitUniforms, frame.composite.cameraMotion, eye[0] * ratio, eye[1] * ratio, eye[2] * ratio, 0)
    // A star's light is shifted as the field's particles' is: its motion at Particle Doppler, its climb at
    // Redshift, the growth's stretch at Far Redshift (E9), its colour turned toward the ring's two by Doppler Tint
    // (docs/scene/light.md)
    put4(gl, orbitUniforms.light, 'doppler', step.particleDoppler, 'redshift', step.gravityRedshift, 'beam', step.particleBeam, 'climb', step.cameraClimb)
    put4(gl, orbitUniforms.toward, 'colour.r', frame.shiftToward.r, 'colour.g', frame.shiftToward.g, 'colour.b', frame.shiftToward.b, 'tint', step.particleDopplerTint)
    put4(gl, orbitUniforms.away, 'colour.r', frame.shiftAway.r, 'colour.g', frame.shiftAway.g, 'colour.b', frame.shiftAway.b,
      'growth', grownPerPixel(step.expansion, step.expansionRedshift, step.light) / ratio)
    setUniform1f(gl, orbitUniforms.cuts, cut ? 1 : 0)
    if (cut) {
      setUniform1f(gl, orbitUniforms.particles, trails)
      setUniform1f(gl, orbitUniforms.ringFrom, from)
      setUniform1f(gl, orbitUniforms.ringRoom, shared.traceRoom)
    }

    gl.bindBuffer(gl.ARRAY_BUFFER, traceBuffer)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, stretchIndexBuffer)
    gl.blendEquationSeparate(gl.MAX, gl.FUNC_ADD)
    // Each image's stretches, each its first slice, then the spares its trails ask, FLOW_SEGMENTS an instance,
    // each reading its stretch from the ring below the table. The spares read nothing of the stretches'
    // attributes, but their arrays stay on, pointed at the ring's front, which holds a stretch for every instance:
    // an attribute whose array is off reads its generic value, a float, and WebGL2 refuses a draw whose program
    // takes an integer there (a_color, a_light, a_frame) and draws nothing (docs/render.md)
    const instances = Math.ceil(trails * ORBIT_SPARES / FLOW_SEGMENTS)
    for (let image = 0; image < imagesDrawn(step, front); image++) {
      setUniform1f(gl, orbitUniforms.second, image)
      for (const location of TRACE_ATTRIBUTES) gl.enableVertexAttribArray(location)
      if (framed) gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.orbitFrame)
      pointTraces(from * STRETCH_STRIDE)
      setUniform1f(gl, orbitUniforms.drawnFrom, 0)
      gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, head)
      if (stretches > head || cut) pointTraces(0)
      if (stretches > head) {
        setUniform1f(gl, orbitUniforms.drawnFrom, head)
        gl.drawElementsInstanced(gl.TRIANGLES, 6, gl.UNSIGNED_SHORT, 0, to)
      }
      if (cut) {
        setUniform1f(gl, orbitUniforms.cuts, 3)
        gl.drawElementsInstanced(gl.TRIANGLES, FLOW_INDEX_COUNT, gl.UNSIGNED_SHORT, 0, instances)
        setUniform1f(gl, orbitUniforms.cuts, 1)
      }
      for (const location of TRACE_ATTRIBUTES) gl.disableVertexAttribArray(location)
      gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.orbitFrame)
    }
    gl.blendEquation(gl.FUNC_ADD)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
  }

  // The lattice is drawn anew every frame into the layer of lines, bent towards the holes and seen by the
  // camera at its zoom, the brighter of a line and what is there so crossings do not add up; `front` as for
  // the orbits, with the nearer hole `frontAway` CSS pixels seen straight on from the camera and Front Depth
  // `frontDepth` of them behind it
  function drawLattice (lattice: LatticeSettings, color: SceneColor, front: number, step: StepSettings) {
    gl.bindBuffer(gl.ARRAY_BUFFER, latticeBuffer)
    if (!latticeFilled) {
      latticeFilled = true
      gl.bufferData(gl.ARRAY_BUFFER, createLatticeInstances(), gl.STATIC_DRAW)
      gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.latticeLine, LATTICE_INSTANCE_FLOATS, gl.FLOAT, false, 0, 0)
      gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.latticeLine, 1)
    }
    const u = latticeUniforms
    const turn = lattice.turn
    gl.useProgram(latticeProgram)
    put4(gl, u.zoom, 'centre.x', own.layerZoomX * ratio, 'centre.y', own.layerZoomY * ratio, 'zoom', own.layerZoom, '', 0)
    put4(gl, u.row0, 'turn.x', turn[0], 'turn.y', turn[1], 'turn.z', turn[2], 'focal', lattice.focal * ratio)
    put4(gl, u.row1, 'turn.x', turn[3], 'turn.y', turn[4], 'turn.z', turn[5], 'pivot', lattice.pivot)
    put4(gl, u.row2, 'turn.x', turn[6], 'turn.y', turn[7], 'turn.z', turn[8], 'near', lattice.near)
    setUniform3f(gl, u.shift, turn[9], turn[10], turn[11])
    setUniform2f(gl, u.vanish, lattice.vanishX * ratio, lattice.vanishY * ratio)
    put4(gl, u.hole, 'at.x', lattice.holeX, 'at.y', lattice.holeY, 'at.z', lattice.holeZ, 'edge', lattice.edge)
    put4(gl, u.companion, 'at.x', lattice.companionX, 'at.y', lattice.companionY, 'at.z', lattice.companionZ, 'edge', lattice.companionEdge)
    put4(gl, u.lattice, 'cell', lattice.cell, 'reach', lattice.reach, 'pull', lattice.warp, 'width', lattice.lineWidth * ratio)
    put4(gl, u.anchor, 'past.x', lattice.anchorX, 'past.y', lattice.anchorY, 'past.z', lattice.anchorZ, '', 0)
    put3(gl, u.fade, 'from', lattice.fadeFrom, 'farthest', lattice.farthest, 'gone', lattice.gone)
    // The lattice's depth is in scene units, pivot / focal of them in a CSS pixel
    const sceneUnits = lattice.pivot / Math.max(lattice.focal, 1)
    sendSides(u, front, step, sceneUnits, 0)
    const light = lattice.brightness * lattice.gain
    put4(gl, u.color,
      'light.r', Math.min(color.r * light, 1),
      'light.g', Math.min(color.g * light, 1),
      'light.b', Math.min(color.b * light, 1),
      '', 1)
    gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.latticeLine)
    gl.blendEquationSeparate(gl.MAX, gl.FUNC_ADD)
    // Only the lines the reach lights, which the buffer holds first
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT, latticeInstancesWithin(lattice.lines))
    gl.blendEquation(gl.FUNC_ADD)
    gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.latticeLine)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
  }

  // Makes what the lines are cut with, the first time a flow or the stars' traces are cut: the buffers of the
  // trails' cuts and sums, the arrays of the sums' and the table's programs, and the table's texture, laid
  // again whenever the ring of traces it holds below its bands needs more rows (recordRows). Leaves `target` bound
  function makeCuts (target: WebGLFramebuffer | null) {
    if (!flowCutsMade) {
      flowCutsMade = true
      gl.bindBuffer(gl.ARRAY_BUFFER, flowCutBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, (FLOW_CUT_AHEAD + LOOKUP_TRAILS) * FLOW_KEPT_FLOATS * 4, gl.STATIC_COPY)
      for (const buffer of flowSumBuffers) {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
        gl.bufferData(gl.ARRAY_BUFFER, (FLOW_SCAN_AHEAD + LOOKUP_TRAILS) * 2 * 4, gl.STATIC_COPY)
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.bindVertexArray(flowScanArray)
      for (let m = 0; m < FLOW_SCAN_RADIX; m++) gl.enableVertexAttribArray(m)
      gl.bindVertexArray(flowLookupArray)
      for (let at = 0; at < FLOW_LOOKUP_ATTRIBUTE_COUNT; at++) {
        gl.enableVertexAttribArray(at)
        gl.vertexAttribDivisor(at, 1)
      }
      gl.bindVertexArray(null)
    }
    sizeTable(target)
  }

  // The table's texture made again whenever the ring of traces it holds below its bands and paths needs more rows
  // (recordRows), which drops the paths and the stretches it held. Leaves `target` bound
  function sizeTable (target: WebGLFramebuffer | null) {
    if (tableRows === RECORDS_FROM + recordRows) return
    tableRows = RECORDS_FROM + recordRows
    sent.paths.fill(-1)
    // The table's texels are 32-bit words read whole; made again on its own unit
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.lineTable)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32UI, FLOW_LOOKUP_WIDTH, tableRows, 0, gl.RGBA_INTEGER, gl.UNSIGNED_INT, null)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.bindFramebuffer(gl.FRAMEBUFFER, flowLookupFramebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, flowLookupTexture, 0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  }

  // A flow's path under Gravity Pace (layPath) laid into its two rows of the table when it was laid anew, the table's
  // texture sized first, on its own unit
  function putPath (flow: FlowSettings, slot: number, target: WebGLFramebuffer | null) {
    sizeTable(target)
    if (sent.paths[slot] === flow.pathMade) return
    sent.paths[slot] = flow.pathMade
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.lineTable)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, PATHS_FROM + 2 * slot, PATH_TEXELS, 2, gl.RGBA_INTEGER, gl.UNSIGNED_INT, flow.pathWords)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The trails of a line program cut where the rays sweep its image (drawFlows, drawOrbits), in three steps.
  // First a pass of the program in use, one point a trail drawing nothing, keeps `floats` numbers a trail after the
  // zeros ahead of the first (FIRST_KEPT): each piece's turn, the trail's asks and, a flow's, how long ago the light
  // left each of its points.
  // A buffer a transform feedback writes is named by no attribute of the array bound meanwhile, or ANGLE refuses the
  // draw: the line programs' arrays name none of them, the sums' program's are named again before each pass, and the
  // table's are in an array of their own
  function keepTrails (count: number, floats: number) {
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, flowCutFeedback)
    gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, flowCutBuffer, FIRST_KEPT, count * floats * 4)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArraysInstanced(gl.POINTS, 0, 1, count)
    gl.endTransformFeedback()
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
    gl.disable(gl.RASTERIZER_DISCARD)
  }

  // Then passes of the sums' program add the asks up across the trails, FLOW_SCAN_RADIX numbers a stride apart a
  // pass, from one buffer of sums into the other, until the stride reaches the trails' count. Hands back the buffer
  // that holds the sums
  function sumAsks (count: number, floats: number): WebGLBuffer | null {
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, flowCutFeedback)
    gl.useProgram(flowScanProgram)
    gl.bindVertexArray(flowScanArray)
    let source = flowCutBuffer
    let stride = floats * 4
    let first = FIRST_KEPT + ASKS_AT
    let into = 0
    for (let apart = 1; ; apart *= FLOW_SCAN_RADIX) {
      gl.bindBuffer(gl.ARRAY_BUFFER, source)
      for (let m = 0; m < FLOW_SCAN_RADIX; m++) gl.vertexAttribPointer(m, 2, gl.FLOAT, false, stride, first - m * apart * stride)
      const sums = flowSumBuffers[into]
      gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, sums, FLOW_SCAN_AHEAD * 8, count * 8)
      gl.beginTransformFeedback(gl.POINTS)
      gl.drawArrays(gl.POINTS, 0, count)
      gl.endTransformFeedback()
      source = sums
      stride = 8
      first = FLOW_SCAN_AHEAD * 8
      into = 1 - into
      if (apart * FLOW_SCAN_RADIX >= count) break
    }
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.bindVertexArray(null)
    return source
  }

  // And the table the lines' corners read is drawn from both, a point a texel, `texels` of them a trail from `from`
  // on: the first CUT_TEXELS what the spares find their trails by, `spares` drawn at an image, a trail's own numbers
  // read from `seeds` at `seedAt` bytes, `seedStride` apart; the rest a flow's light times. A trail reads the whole
  // count's sum too (a divisor past the count). Leaves `target` bound, the default array and no program the caller
  // had in use
  function drawTable (
    count: number, floats: number, sums: WebGLBuffer | null, seeds: WebGLBuffer | null, seedAt: number, seedStride: number,
    spares: number, from: number, texels: number, target: WebGLFramebuffer | null
  ) {
    const bytes = floats * 4
    gl.useProgram(flowLookupProgram)
    gl.bindVertexArray(flowLookupArray)
    gl.bindBuffer(gl.ARRAY_BUFFER, flowCutBuffer)
    // The turns, the asks and a flow's light times, one after another as they are kept; the stars' traces have no
    // light times, and the texels drawn for them read none
    const kept = floats / 4
    for (let k = 0; k < FLOW_KEPT_FLOATS / 4; k++) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, bytes, FIRST_KEPT + (k < kept ? k * 16 : 0))
    gl.bindBuffer(gl.ARRAY_BUFFER, sums)
    gl.vertexAttribPointer(FLOW_LOOKUP_ATTRIBUTES.a_sums, 2, gl.FLOAT, false, 8, FLOW_SCAN_AHEAD * 8)
    gl.vertexAttribPointer(FLOW_LOOKUP_ATTRIBUTES.a_total, 2, gl.FLOAT, false, 8, (FLOW_SCAN_AHEAD + count - 1) * 8)
    gl.vertexAttribDivisor(FLOW_LOOKUP_ATTRIBUTES.a_total, count)
    gl.bindBuffer(gl.ARRAY_BUFFER, seeds)
    gl.vertexAttribPointer(FLOW_LOOKUP_ATTRIBUTES.a_seed, FLOW_SEED_FLOATS, gl.FLOAT, false, seedStride, seedAt)
    setUniform1f(gl, flowLookupUniforms.spares, spares)
    gl.bindFramebuffer(gl.FRAMEBUFFER, flowLookupFramebuffer)
    gl.viewport(0, 0, FLOW_LOOKUP_WIDTH, FLOW_LOOKUP_HEIGHT)
    gl.disable(gl.BLEND)
    gl.drawArraysInstanced(gl.POINTS, from, texels, count)
    gl.enable(gl.BLEND)
    gl.viewport(0, 0, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.bindVertexArray(null)
  }

  // The numbers of the flows' two programs that hold for a whole draw of the flows (drawFlows): the picture, or the
  // map laid straight on, a flow's light, and Particles on Sheet
  function sendFlows (u: ReturnType<typeof flowUniformsOf>, frame: FrameInput, onMap: boolean) {
    const composite = frame.composite
    const step = frame.step
    if (onMap) {
      setUniform2f(gl, u.resolution, DISC_MAP_SIZE, DISC_MAP_SIZE)
      put4(gl, u.zoom, 'centre.x', 0, 'centre.y', 0, 'zoom', 1, '', 0)
      put4(gl, u.turnX, 'to.x', 1, 'to.y', 0, 'to.z', 0, 'focal', 0)
      put4(gl, u.turnY, 'to.x', 0, 'to.y', 1, 'to.z', 0, 'depth', 1)
      put4(gl, u.turnZ, 'to.x', 0, 'to.y', 0, 'to.z', 1, 'ratio', 1)
      put4(gl, u.side, 'on', 0, 'depth', 0, 'reach', 0, 'letGo', 0)
      // The map holds the flows' own light: the composite shifts the disc by the camera's climb as it reads it (discSeen)
      setUniform1f(gl, u.seen, 1)
      put4(gl, u.shift, 'unit', 0, 'doppler', 0, 'tint', 0, 'climb', 0)
    } else {
      setUniform2f(gl, u.resolution, width, height)
      put4(gl, u.zoom, 'centre.x', own.layerZoomX * ratio, 'centre.y', own.layerZoomY * ratio, 'zoom', own.layerZoom, '', 0)
    }
    // Drawn as strokes, a flow's light is shifted as the traced disc's gas is, by the disc's knobs
    // and stretched by the growth on its way to the camera (E9), on the map not: the composite stretches the traced disc
    if (!onMap) {
      put4(gl, u.heat, 'share', composite.discHeat, 'kelvin', composite.discKelvin, 'scale', composite.discHeatScale, 'beam', composite.particleBeam)
      put3(gl, u.toward, 'colour.r', frame.shiftToward.r, 'colour.g', frame.shiftToward.g, 'colour.b', frame.shiftToward.b)
    }
    put4(gl, u.away, 'colour.r', frame.shiftAway.r, 'colour.g', frame.shiftAway.g, 'colour.b', frame.shiftAway.b,
      'growth', onMap ? 0 : grownPerPixel(step.expansion, step.expansionRedshift, step.light) / ratio)
    const riding = step.ride > 0 && !onMap
    if (riding) {
      put4(gl, u.ride, 'share', step.ride, 'slab', Math.max(step.rideDepth, 0.001), 'lensed', step.rideLensed, 'body', step.rideBody)
      put4(gl, u.rideShape, 'soft', step.sheet.rideSoft, 'far', step.sheet.rideFar, 'wave', step.sheet.rideWave, 'cut', step.sheet.rideCut)
      sendSheet(setSheetUniform, u, step.sheet)
    } else {
      put4(gl, u.ride, 'share', 0, 'slab', 1, 'lensed', 0, 'body', 1)
    }
  }

  // Whether the scene's light has a speed a flow's points are timed by, as strokes or on the traced disc's map
  const flowTimed = (frame: FrameInput, flow: FlowSettings, onMap: boolean) =>
    frame.step.light * flow.seconds > 0 && (onMap ? frame.composite.horizon > 0 && frame.composite.traceU > 0 : flow.depth > 0)

  // One flow's numbers: its place, its plane, its path and its pace, its light, and the light's speed its points are timed
  // by, in the measure they are timed in, with the lives every body's light shares, from the pivot's depth straight
  // ahead (focal / c, the field's step's)
  function sendFlow (u: ReturnType<typeof flowUniformsOf>, frame: FrameInput, slot: number, front: number, brightness: number, onMap: boolean, crossing: number) {
    const flow = frame.flows[slot]
    const composite = frame.composite
    const step = frame.step
    const riding = step.ride > 0 && !onMap
    // (the traced disc's map has no camera)
    const eye = composite.motionEye
    sendMotion(gl, u, onMap ? STILL : composite.cameraMotion, eye[0] * ratio, eye[1] * ratio, eye[2] * ratio, 0)
    const timed = flowTimed(frame, flow, onMap)
    // The map: the equator straight on, its centre the hole, DISC_MAP_SIZE texels across twice its reach; a
    // stroke as wide in black hole radii as it is drawn on the screen at the hole's distance
    const mapUnit = DISC_MAP_SIZE / (2 * Math.max(composite.discReach, 0.01))
    // A hole that is still growing has few pixels to a radius; its strokes are held to DISC_STROKE_MOST
    // texels a pixel of Size, or each would cover the map
    const mapWidth = Math.min(mapUnit / Math.max(composite.horizon, 0.0001), DISC_STROKE_MOST)
    if (onMap) {
      put4(gl, u.place, 'hole.x', DISC_MAP_SIZE / 2, 'hole.y', DISC_MAP_SIZE / 2, 'unit', mapUnit, 'width', flow.size * mapWidth)
    } else {
      put4(gl, u.place, 'hole.x', flow.x * ratio, 'hole.y', flow.y * ratio, 'unit', flow.unit * ratio, 'width', flow.size * ratio)
      // Its own plane as the camera sees it, and the disc's thickness
      const turn = flow.turn
      put4(gl, u.turnX, 'to.x', turn[0], 'to.y', turn[1], 'to.z', turn[2], 'focal', frame.orbitFocal * ratio)
      put4(gl, u.turnY, 'to.x', turn[3], 'to.y', turn[4], 'to.z', turn[5], 'depth', flow.depth * ratio)
      put4(gl, u.turnZ, 'to.x', turn[6], 'to.y', turn[7], 'to.z', turn[8], 'ratio', ratio)
      // A flow's depth is a share of its centre's distance from the camera
      const share = flow.depth > 0 ? 1 / flow.depth : 0
      sendSides(u, front, step, share)
      setUniform2f(gl, u.flowFrom, (flow.x - frame.vanishX) * ratio, (flow.y - frame.vanishY) * ratio)
      put4(gl, u.shift, 'unit', flow.hole * ratio / SHADOW_RADII, 'doppler', composite.discDoppler, 'tint', composite.discTint, 'climb', step.cameraClimb)
      const orbit = flow.orbit
      put4(gl, u.orbit, 'spin', orbit[0], 'last', orbit[1], 'peak', orbit[2], 'second', orbit[3])
      const { carried, beside } = flow
      put4(gl, u.carried, 'to.x', carried[0], 'to.y', carried[1], 'to.z', carried[2], 'slow', carried[3])
      put4(gl, u.beside, 'to.x', beside[0] * ratio, 'to.y', beside[1] * ratio, 'to.z', beside[2] * ratio, 'size', beside[3] * ratio)
    }
    if (riding) {
      // Where its own places fall in the equator: a device pixel of the flow is a CSS pixel over the ratio;
      // its height is measured the way the well goes down
      const plane = flow.plane
      const down = step.sheet.down
      put4(gl, u.inPlaneU, 'step.x', plane[0] / ratio, 'step.y', plane[1] / ratio, 'step.z', plane[2] / ratio, 'centre', plane[3])
      put4(gl, u.inPlaneV, 'step.x', plane[4] / ratio, 'step.y', plane[5] / ratio, 'step.z', plane[6] / ratio, 'centre', plane[7])
      put4(gl, u.inPlaneH,
        'step.x', plane[8] * down / ratio,
        'step.y', plane[9] * down / ratio,
        'step.z', plane[10] * down / ratio,
        'centre', plane[11] * down)
    }
    const law = flow.law
    put4(gl, u.law, 'fall', law[0], 'turn', law[1], 'ratio', law[2], 'first', law[3])
    const shape = flow.shape
    put4(gl, u.shape, 'height', shape[0], 'grow', shape[1], 'bell', shape[2], 'bend', shape[3])
    const draw = flow.draw
    put4(gl, u.draw, 'phase', draw[0], 'anew', draw[1], 'appear', draw[2], 'leave', draw[3])
    const style = flow.style
    put4(gl, u.style, 'dimmest', style[0], 'trail', style[1], 'fadeFrom', style[2], 'fadeTo', style[3])
    put4(gl, u.path, 'from', flow.from, 'to', flow.to, 'spread', flow.spread, 'wound', flow.wound)
    put4(gl, u.arms, 'count', flow.arms, 'width', flow.armWidth, 'turn', flow.armTurn, 'wind', flow.armWind)
    put3(gl, u.age, 'phase', flow.phase, 'lives', flow.lives, 'piece', flow.piece)
    const pace = flow.pace
    put4(gl, u.pace, 'share', pace[0], 'row', PATHS_FROM + 2 * slot, 'span', pace[1], 'way', pace[2])
    if (pace[0] > 0) {
      const track = flow.track
      put4(gl, u.track, 'far', track[0], 'near', track[1], 'end', track[2], 'rest', track[3])
    }
    put4(gl, u.light, 'colour.r', flow.color.r, 'colour.g', flow.color.g, 'colour.b', flow.color.b, 'brightness', brightness)
    // The scene's light, CSS pixels a second: as strokes in the flow's centre's distance a life, on the map in the
    // hole's Schwarzschild radii (Size over SHADOW_RADII) a life, from the lens's camera's distance
    const light = step.light * REFERENCE_FPS * flow.seconds
    const shared = light > 0 ? step.pivotAway / light : 0
    if (onMap) {
      const radius = composite.horizon / SHADOW_RADII
      const turn = composite.discSeen
      put4(gl, u.delay, 'light', timed ? light / radius : 0, 'shared', shared, 'order', crossing, 'camera', composite.traceU > 0 ? 1 / composite.traceU : 0)
      put4(gl, u.mapX, 'to.x', turn[0], 'to.y', turn[1], 'to.z', turn[2], 'unit', SHADOW_RADII / mapUnit)
      put4(gl, u.mapY, 'to.x', turn[3], 'to.y', turn[4], 'to.z', turn[5], 'growth', composite.traceGrowth)
      put3(gl, u.mapZ, 'to.x', turn[9], 'to.y', turn[10], 'to.z', turn[11])
      const orbit = flow.orbit
      put4(gl, u.orbit, 'spin', orbit[0], 'last', orbit[1], 'peak', orbit[2], 'second', orbit[3])
    } else {
      put4(gl, u.delay, 'light', timed ? light / flow.depth : 0, 'shared', shared, 'order', 0, 'camera', 0)
    }
  }

  // A flow's trails before their draws (drawFlows): how long ago the light left each of their points where the
  // scene's light has a speed (`timed`), and their cuts where the rays sweep its image (`cut`), its particles' own
  // numbers its trails', in a program of their own; the table holds the light times of the `images` drawn. Leaves
  // `target` and the seeds' buffer bound
  function readyFlow (count: number, slot: number, images: number, timed: boolean, cut: boolean, target: WebGLFramebuffer | null) {
    keepTrails(count, FLOW_KEPT_FLOATS)
    const from = cut ? 0 : CUT_TEXELS
    const sums = cut ? sumAsks(count, FLOW_KEPT_FLOATS) : flowSumBuffers[0]
    drawTable(count, FLOW_KEPT_FLOATS, sums, flowSeedBuffer, slot * FLOW_CAPACITY * FLOW_SEED_FLOATS * 4, 0, count * FLOW_SPARES,
      from, CUT_TEXELS + (timed ? images > 1 ? LEFT_TEXELS : LEFT_FIRST : 0) - from, target)
    gl.bindBuffer(gl.ARRAY_BUFFER, flowSeedBuffer)
  }

  // The flows are drawn anew every frame into the layer of lines: every particle and its trail are placed by
  // the vertex shader from the flow's clock, the brighter of a stroke and what is there; `front` as for the
  // orbits, and a second draw of each flow for its second images, as theirs. A flow the traced disc takes is
  // drawn here only by the share it leaves, and `onMap` draws the flows it takes into its map instead
  // (drawDiscMap), where no ray moves them, the map of a crossing (`crossing`) each where it stood when the light of
  // that crossing's image left it.
  // Each end of a stroke is drawn where its particle stood when the light of its image left it (F4, seenEnd in
  // line_shaders.ts): the light's speed a life in the measure the ends are timed in, and the lives every body's light
  // shares, from the pivot's depth straight ahead (focal / c, the field's step's)
  function drawFlows (frame: FrameInput, front: number, target: WebGLFramebuffer | null, onMap = false, crossing = 0) {
    const drawn = onMap ? flowOnMap : flowStrokes
    if (!flowReady(drawn) || !drawn.program || !drawn.uniforms || !flowCut.program || !flowCut.uniforms) return
    if (!flowFilled) {
      flowFilled = true
      gl.bindBuffer(gl.ARRAY_BUFFER, flowCornerBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, createFlowCorners(), gl.STATIC_DRAW)
      gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.flowCorner, FLOW_CORNER_FLOATS, gl.FLOAT, false, 0, 0)
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, flowIndexBuffer)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, createFlowIndices(), gl.STATIC_DRAW)
      gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.flowSeed, 1)
    }
    if (frame.flowSeed !== flowSeeded) {
      flowSeeded = frame.flowSeed
      gl.bindBuffer(gl.ARRAY_BUFFER, flowSeedBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, createFlowSeeds(flowSeeded), gl.STATIC_DRAW)
    }
    const u = drawn.uniforms
    // The light time's table, which the points are timed by round a hole in front of the camera and on the map
    sendLightTime(frame.step.frontAway > 0 || onMap)
    const step = frame.step
    const images = onMap ? 1 : imagesDrawn(step, front)
    // Where the rays sweep the pieces' images, a flow's trails are cut first (readyFlow) and its spares drawn after
    // its pieces, in one draw an image of those the trails ask
    const cut = !onMap && cutsDrawn(step, front)
    if (cut || step.light > 0) {
      makeCuts(target)
      gl.useProgram(flowCut.program)
      sendFlows(flowCut.uniforms, frame, onMap)
    }
    for (let slot = 0; slot < frame.flows.length; slot++) {
      const flow = frame.flows[slot]
      if (flow.pace[0] > 0 && flow.brightness > 0 && flow.count > 0) putPath(flow, slot, target)
    }
    gl.useProgram(drawn.program)
    sendFlows(u, frame, onMap)
    setUniform1f(gl, u.cuts, cut ? 1 : 0)
    setUniform1f(gl, u.second, 0)
    gl.bindBuffer(gl.ARRAY_BUFFER, flowSeedBuffer)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, flowIndexBuffer)
    gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.flowCorner)
    gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.flowSeed)
    gl.blendEquationSeparate(gl.MAX, gl.FUNC_ADD)
    for (let slot = 0; slot < frame.flows.length; slot++) {
      const flow = frame.flows[slot]
      const brightness = onMap ? flow.traced > 0 ? flow.brightness : 0 : flow.brightness * (1 - flow.traced)
      if (!(brightness > 0) || flow.count === 0) continue
      // Each flow reads its own stretch of the particles' numbers
      gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.flowSeed, FLOW_SEED_FLOATS, gl.FLOAT, false, 0, slot * FLOW_CAPACITY * FLOW_SEED_FLOATS * 4)
      const timed = flowTimed(frame, flow, onMap)
      if (cut || timed) {
        gl.useProgram(flowCut.program)
        sendFlow(flowCut.uniforms, frame, slot, front, brightness, onMap, crossing)
        readyFlow(flow.count, slot, images, timed, cut, target)
        gl.useProgram(drawn.program)
        if (onMap) gl.viewport(crossing * DISC_MAP_SIZE, 0, DISC_MAP_SIZE, DISC_MAP_SIZE)
      }
      sendFlow(u, frame, slot, front, brightness, onMap, crossing)
      setUniform1f(gl, u.particles, flow.count)
      // Each image's pieces, then the spares its trails ask, FLOW_SEGMENTS an instance, each reading its
      // particle's numbers from the table, so the seeds' attribute is left out of their draw
      const instances = Math.ceil(flow.count * FLOW_SPARES / FLOW_SEGMENTS)
      for (let image = 0; image < images; image++) {
        setUniform1f(gl, u.second, image)
        gl.drawElementsInstanced(gl.TRIANGLES, FLOW_INDEX_COUNT, gl.UNSIGNED_SHORT, 0, flow.count)
        if (cut) {
          setUniform1f(gl, u.cuts, 3)
          gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.flowSeed)
          gl.drawElementsInstanced(gl.TRIANGLES, FLOW_INDEX_COUNT, gl.UNSIGNED_SHORT, 0, instances)
          gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.flowSeed)
          setUniform1f(gl, u.cuts, 1)
        }
      }
      setUniform1f(gl, u.second, 0)
    }
    gl.blendEquation(gl.FUNC_ADD)
    gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.flowCorner)
    gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.flowSeed)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
  }

  // Gives the traced disc's map its size, and leaves its unit active
  function sizeDiscMap () {
    discSized = true
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.discMap)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, DISC_CROSSINGS * DISC_MAP_SIZE, DISC_MAP_SIZE, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
    // Seen nearly edge on, the disc is squeezed across its orbits many times more than along them: the map
    // is read from its levels of detail, DISC_ANISOTROPY samples along the squeeze (16 cost the traced
    // disc a third of its frame rate)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    const anisotropic = gl.getExtension('EXT_texture_filter_anisotropic')
    if (anisotropic) {
      gl.texParameterf(gl.TEXTURE_2D, anisotropic.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(DISC_ANISOTROPY, gl.getParameter(anisotropic.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number))
    }
  }

  // The traced disc's map, drawn anew with the flows: it starts empty, without coverage, and the flows the
  // disc takes are drawn into it, the brighter of a stroke and what is there and the coverage of both. One map a
  // crossing of the disc's plane the composite reads (DISC_CROSSINGS, side by side in one texture, discLight), each
  // with the flows where they stood when the light of that crossing's image left them (F4).
  // Leaves the screen bound
  function drawDiscMap (frame: FrameInput) {
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.discMap)
    if (!discSized) sizeDiscMap()
    gl.bindFramebuffer(gl.FRAMEBUFFER, discFramebuffer)
    gl.viewport(0, 0, DISC_CROSSINGS * DISC_MAP_SIZE, DISC_MAP_SIZE)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    for (let crossing = 0; crossing < DISC_CROSSINGS; crossing++) {
      gl.viewport(crossing * DISC_MAP_SIZE, 0, DISC_MAP_SIZE, DISC_MAP_SIZE)
      drawFlows(frame, 0, discFramebuffer, true, crossing)
    }
    gl.viewport(0, 0, width, height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The holes' shadow outlines, sent when they changed: before the field's step, which reads them behind the
  // holes in a frame that is not shown too, and before the composite pass, which a frame that moves nothing
  // runs alone
  function sendShadows (settings: CompositeSettings) {
    if (settings.shadowShape.version !== sent.shadow) {
      sent.shadow = settings.shadowShape.version
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.shadowShape)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, SHADOW_SAMPLES, 1, gl.RED, gl.FLOAT, settings.shadowShape.table)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    }
    if (settings.companionShape.version !== sent.companionShape) {
      sent.companionShape = settings.companionShape.version
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.shadowShape)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 1, SHADOW_SAMPLES, 1, gl.RED, gl.FLOAT, settings.companionShape.table)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    }
  }

  // The merger's table, sent when it moved: before the field's step and the composite pass, which read it
  function sendMergerTable (settings: CompositeSettings) {
    if (settings.mergerVersion === sent.merger) return
    sent.merger = settings.mergerVersion
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.mergerTable)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MERGER_SAMPLES, MERGER_ROWS, gl.RGBA, gl.FLOAT, settings.mergerTable)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // Ray Image's table, sent the first time a step draws matter where the holes' rays show it, before the
  // field's step, which reads it in a frame that is not shown too
  function sendRayImage (wanted: boolean) {
    if (raySent || !wanted) return
    raySent = true
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.rayImage)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB32F, RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, 0, gl.RGB, gl.FLOAT, rayImageTable())
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The light time's table, sent the first time a step reads it: a hole stands in front of the camera
  function sendLightTime (wanted: boolean) {
    if (lightTimeSent || !wanted) return
    lightTimeSent = true
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.lightTime)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, LIGHT_TIME_COLUMNS, LIGHT_TIME_HEIGHT, 0, gl.RGBA, gl.FLOAT, lightTimeTable())
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The sky's camera (composite_lens.ts), which the lens sees through: its centre, moved from the middle of the
  // screen toward the field's vanishing point by Sky Centre, and its focal length, half the long side, CSS pixels
  const skyCamera = new Float64Array(3)
  // The frame a hole is seen in (holeFrame), scratch of the composite's
  const holeLooks = new Float64Array(9)
  function placeSky (settings: CompositeSettings) {
    const middleX = 0.5 * width / ratio
    const middleY = 0.5 * height / ratio
    skyCamera[0] = middleX + (settings.skyVanishX - middleX) * settings.skyCenter
    skyCamera[1] = middleY + (settings.skyVanishY - middleY) * settings.skyCenter
    skyCamera[2] = Math.max(middleX, middleY)
  }

  // The frame of the echo round a pair (echoPairFrame in blast_echo.ts): each hole along its direction through
  // the sky's camera, as far as the lens sees it; and the table of the blast's light traced where the shape it
  // wants is not the one it holds. Leaves the screen bound
  function prepareEcho (settings: CompositeSettings) {
    own.echoBent = 0
    own.echoMovingOn = 0
    if (settings.echo <= 0 || settings.echoPair <= 0) return
    placeSky(settings)
    const mainX = settings.echoMainX - skyCamera[0]
    const mainY = settings.echoMainY - skyCamera[1]
    const mainLength = Math.hypot(mainX, mainY, skyCamera[2])
    const secondX = settings.echoSecondX - skyCamera[0]
    const secondY = settings.echoSecondY - skyCamera[1]
    const secondLength = Math.hypot(secondX, secondY, skyCamera[2])
    echoPairFrame(echoFrame, mainX / mainLength, mainY / mainLength, skyCamera[2] / mainLength, settings.echoMainFar, settings.echoMainSize,
      secondX / secondLength, secondY / secondLength, skyCamera[2] / secondLength, settings.echoSecondFar, settings.echoSecondSize, settings.echoDepth)
    if (settings.echoTraced <= 0) return
    if (settings.echoMoving > 0) {
      prepareMovingEcho(settings)
      return
    }
    echoTableShape(echoWanted, echoFrame, settings.echoDepth)
    let held = true
    for (let i = 0; i < echoWanted.length; i++) held &&= echoWanted[i] === shared.echoHeld[i]
    if (!held) {
      if (echoTableProgram === undefined) {
        // On the page a table the driver still compiles leaves the light straight meanwhile
        if (!echoTableBuild) {
          echoTableBuild = startProgram(gl, compositeVertexShaderSource, echoTableFragmentShaderSource, position)
          if (echoTableBuild && !whole) {
            leftOut++
            return
          }
        }
        if (!whole && !programDone(gl, echoTableBuild, parallelCompile)) {
          leftOut++
          return
        }
        echoTableProgram = finishProgram(gl, echoTableBuild)
        echoTableBuild = null
        if (echoTableProgram) {
          tableHolesUniform = getUniform(gl, echoTableProgram, 'u_echoTableHoles')
          tableShapeUniform = getUniform(gl, echoTableProgram, 'u_echoTableShape')
        }
      }
      if (!traceStill(echoWanted)) return
      shared.echoHeld.set(echoWanted)
    }
    own.echoBent = 1
  }
  // The still pair's table traced for `shape` (ECHO_TABLE_SHAPE's places), false where its program is not built.
  // Leaves the screen bound
  function traceStill (shape: Float64Array) {
    if (!echoTableProgram || !tableHolesUniform || !tableShapeUniform) return false
    const S = ECHO_TABLE_SHAPE
    gl.bindFramebuffer(gl.FRAMEBUFFER, echoTableFramebuffer)
    gl.viewport(0, 0, ECHO_TABLE_ANGLES, ECHO_TABLE_RADII)
    gl.disable(gl.BLEND)
    gl.useProgram(echoTableProgram)
    setUniform4f(gl, tableHolesUniform, shape[S.d1], shape[S.d2], shape[S.s1], shape[S.s2])
    setUniform4f(gl, tableShapeUniform, shape[S.shared], shape[S.r0], shape[S.span], 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    return true
  }

  // The same for a pair that moves or spins (blast_echo_moving.ts): what its motion and spins add to the frame,
  // and the sheet's table traced where the shape it wants is not the one it holds, the blast's own light-time
  // to the camera worked out with it. Where its program does not build, or no light of the blast reaches the
  // camera, the composite is sent straight light. Leaves the screen bound
  function layMovingEcho (settings: CompositeSettings) {
    echoMovingFrame(echoFrame, settings.echoTurnX, settings.echoTurnY, settings.echoTurnZ, settings.lightCrossTime,
      settings.echoFirstSpinX, settings.echoFirstSpinY, settings.echoFirstSpinZ, settings.echoSecondSpinX, settings.echoSecondSpinY, settings.echoSecondSpinZ, shared.echoHere,
      settings.echoClock, settings.pairRaysOn > 0 ? settings.pairRays[4 * PAIR_RAYS.centre + 3] : undefined)
    echoFrame[ECHO_PAIR_FRAME.early] = shared.echoEarly
    sendClockTable(0, frameClockTable(echoFrame, settings.echoSince, clockData, frameSpan))
  }
  function prepareMovingEcho (settings: CompositeSettings) {
    layMovingEcho(settings)
    echoSheetShape(sheetWanted, echoFrame, settings.echoDepth, sheetSince(echoFrame, settings.echoSince))
    // The table holds for the whole shape but the camera's place, which the blast's own shot to the camera alone
    // takes: a camera that has moved off along its line of sight asks the shot again and no trace
    let traced = true
    let shot = true
    for (let i = 0; i < sheetWanted.length; i++) {
      if (sheetWanted[i] === shared.sheetHeld[i]) continue
      shot = false
      if (i < ECHO_SHEET.camera || i >= ECHO_SHEET.camera + 3) traced = false
    }
    if (!shot) {
      // Where a hole outruns the blast's light, the pass that seeks it over the whole sky too
      const pass = echoSheetOutrun(sheetWanted) > 1 ? 1 : 0
      if (echoSheetPrograms[pass] === undefined) {
        if (!echoSheetBuilds[pass]) {
          echoSheetBuilds[pass] = startProgram(gl, compositeVertexShaderSource, ECHO_SHEET_SOURCES[pass], position)
          if (echoSheetBuilds[pass] && !whole) {
            leftOut++
            return
          }
        }
        if (!whole && !programDone(gl, echoSheetBuilds[pass], parallelCompile)) {
          leftOut++
          return
        }
        const built = finishProgram(gl, echoSheetBuilds[pass])
        echoSheetPrograms[pass] = built
        echoSheetBuilds[pass] = null
        if (built) {
          echoSheetUniformSets[pass] = getUniforms(gl, built, ECHO_SHEET_UNIFORMS)
          gl.useProgram(built)
          gl.uniform1i(gl.getUniformLocation(built, 'u_clockTable'), TEXTURE_UNITS.clockTable)
        }
      }
      if (!echoSheetPrograms[pass] || !echoSheetUniformSets[pass]) return
      if (!traced && !echoFrontReady()) {
        leftOut++
        return
      }
      const here = sheetBlast(sheetWanted, echoFrame, settings.echoDepth, settings.echoSince)
      if (here < 0) return
      shared.echoHere = here
      shared.echoEarly = echoFrame[ECHO_PAIR_FRAME.early]
      layMovingEcho(settings)
      if (!traced) {
        traceSheet(sheetWanted, pass)
        shared.sheetTraced.set(sheetWanted)
        shared.echoSheetPass = pass
      }
      shared.sheetHeld.set(sheetWanted)
    }
    own.echoBent = 1
    own.echoMovingOn = 1
  }
  // The sheet table's pass for `shape` (ECHO_SHEET's places), by the pass it asks (0 or 1), with the sheet's rows
  // of the clock table it reads. Leaves the screen bound
  function traceSheet (shape: Float64Array, pass: number) {
    const echoSheetProgram = echoSheetPrograms[pass]
    const echoSheetUniforms = echoSheetUniformSets[pass]
    if (!echoSheetProgram || !echoSheetUniforms) return
    sendClockTable(CLOCK_TABLE.rows, sheetClockTable(shape, clockData, sheetSpan))
    clockTableRows(sheetSpan, clockSent)
    gl.bindFramebuffer(gl.FRAMEBUFFER, echoSheetFramebuffer)
    gl.viewport(0, 0, ECHO_SHEET_ANGLES, ECHO_TABLE_RADII)
    gl.disable(gl.BLEND)
    gl.depthMask(true)
    gl.clearBufferfv(gl.COLOR, 0, echoSheetCleared)
    gl.clearBufferfv(gl.DEPTH, 0, echoSheetFar)
    // The blast's light front first, where its programs build; the search then only where it laid no light
    if (echoFrontMarchProgram && echoFrontMarchUniforms && echoFrontScatterProgram && echoFrontRowUniform) {
      layFront(shape, echoFrontMarchProgram, echoFrontMarchUniforms, echoFrontScatterProgram, echoFrontRowUniform)
    }
    gl.viewport(0, 0, ECHO_SHEET_ANGLES, ECHO_TABLE_RADII)
    gl.useProgram(echoSheetProgram)
    sendSheetPair(echoSheetUniforms, shape)
    // The search draws at depth 1, which only a texel the front laid no light on holds, so the card runs it there
    // alone (the depth test before the fragment's shader)
    gl.enable(gl.DEPTH_TEST)
    gl.depthFunc(gl.LEQUAL)
    gl.depthMask(false)
    gl.depthRange(1, 1)
    if (pass > 0) {
      // Where a hole outruns the light a texel's search may take some twenty times its shots' steps and twice its
      // shots: a row a draw, each sent on its own, so no one draw holds the card for the whole table
      gl.enable(gl.SCISSOR_TEST)
      for (let row = 0; row < ECHO_TABLE_RADII; row++) {
        gl.scissor(0, row, ECHO_SHEET_ANGLES, 1)
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
        gl.flush()
      }
      gl.disable(gl.SCISSOR_TEST)
    } else gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.depthRange(0, 1)
    gl.depthMask(true)
    gl.depthFunc(gl.LESS)
    gl.disable(gl.DEPTH_TEST)
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
  }

  // The blast's light front over the sheet for `shape` (ECHO_FRONT, F42), into the sheet table and its depth: a band
  // of rows at a time, the launches' marches kept by the transform feedback, in ECHO_FRONT.draws draws times the
  // outrun's share of steps, each sent on its own so no draw holds the card long; then each row's quads laid into
  // its line of texels, the least light-time kept by the depth test. Leaves the sheet table's framebuffer bound,
  // the default vertex array and no buffer bound
  function layFront (shape: Float64Array, march: WebGLProgram, marchUniforms: Record<typeof ECHO_FRONT_UNIFORMS[number], CachedUniform>, scatter: WebGLProgram,
    rowUniform: CachedUniform) {
    const F = ECHO_FRONT
    const across = F.across + 1
    const outrun = echoSheetOutrun(shape)
    const per = Math.ceil(ECHO_FRONT_RECORDS / (F.draws * Math.ceil(Math.min(Math.max(outrun, 1), ECHO_OUTRUN_MOST))))
    gl.useProgram(march)
    sendSheetPair(marchUniforms, shape)
    for (let band = 0; band < ECHO_TABLE_RADII / F.band; band++) {
      gl.useProgram(march)
      gl.enable(gl.RASTERIZER_DISCARD)
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, echoFrontFeedback)
      for (let first = 0; first < ECHO_FRONT_RECORDS; first += per) {
        const count = Math.min(per, ECHO_FRONT_RECORDS - first)
        setUniform4f(gl, marchUniforms.frontBand, band * F.band, outrun, first, 0)
        gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, echoFrontBuffer, first * F.stride, count * F.stride)
        gl.beginTransformFeedback(gl.POINTS)
        gl.drawArraysInstanced(gl.POINTS, 0, 1, count)
        gl.endTransformFeedback()
        gl.flush()
      }
      gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
      gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null)
      gl.disable(gl.RASTERIZER_DISCARD)
      gl.useProgram(scatter)
      gl.bindVertexArray(echoFrontArray)
      gl.bindBuffer(gl.ARRAY_BUFFER, echoFrontBuffer)
      gl.enable(gl.DEPTH_TEST)
      gl.depthFunc(gl.LESS)
      for (let b = 0; b < F.band; b++) {
        const row = band * F.band + b
        // Each corner's record (n, n + 1, n + W, n + W + 1), the row's words in it
        for (let corner = 0; corner < 4; corner++) {
          const offset = (corner < 2 ? corner : across + corner - 2) * F.stride + b * F.kept * 2 * 4
          gl.vertexAttribIPointer(ECHO_FRONT_ATTRIBUTES.a_lead0 + 2 * corner, 4, gl.UNSIGNED_INT, F.stride, offset)
          gl.vertexAttribIPointer(ECHO_FRONT_ATTRIBUTES.a_last0 + 2 * corner, 2, gl.UNSIGNED_INT, F.stride, offset + 16)
        }
        frontRow(echoFrontRow, shape, row)
        setUniform4f(gl, rowUniform, echoFrontRow[0], echoFrontRow[1], echoFrontRow[2], echoFrontRow[3])
        gl.viewport(0, row, ECHO_SHEET_ANGLES, 1)
        gl.drawArraysInstanced(gl.TRIANGLES, 0, 6 * F.kept, ECHO_FRONT_QUADS)
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.bindVertexArray(null)
      gl.disable(gl.DEPTH_TEST)
      gl.flush()
    }
  }

  // The pair and the sheet as the sheet table's pass and the front's march are sent them, with the sheet's rows of
  // the clock table (clockSent)
  function sendSheetPair (uniforms: Record<typeof ECHO_SHEET_UNIFORMS[number], CachedUniform>, shape: Float64Array) {
    const S = ECHO_SHEET
    const turn = Math.hypot(shape[S.turn], shape[S.turn + 1], shape[S.turn + 2])
    const echoSheetUniforms = uniforms
    setUniform4f(gl, echoSheetUniforms.sheetFirst, shape[S.first], shape[S.first + 1], shape[S.first + 2], 0)
    setUniform4f(gl, echoSheetUniforms.sheetSecond, shape[S.second], shape[S.second + 1], shape[S.second + 2], 0)
    setUniform4f(gl, echoSheetUniforms.sheetSizes, shape[S.sizes], shape[S.sizes + 1],
      lightFloor(shape[S.sizes], shape[S.spins], shape[S.spins + 1], shape[S.spins + 2]),
      lightFloor(shape[S.sizes + 1], shape[S.spins + 3], shape[S.spins + 4], shape[S.spins + 5]))
    setUniform4f(gl, echoSheetUniforms.sheetTurn, turn > 0 ? shape[S.turn] / turn : 0, turn > 0 ? shape[S.turn + 1] / turn : 0,
      turn > 0 ? shape[S.turn + 2] / turn : 1, turn)
    setUniform4f(gl, echoSheetUniforms.sheetFirstSpin, shape[S.spins], shape[S.spins + 1], shape[S.spins + 2], shape[S.slow])
    setUniform4f(gl, echoSheetUniforms.sheetSecondSpin, shape[S.spins + 3], shape[S.spins + 4], shape[S.spins + 5], shape[S.span])
    setUniform4f(gl, echoSheetUniforms.sheetNormal, shape[S.normal], shape[S.normal + 1], shape[S.normal + 2], shape[S.depth])
    setUniform4f(gl, echoSheetUniforms.sheetAxis, shape[S.axis], shape[S.axis + 1], shape[S.axis + 2], shape[S.r0])
    const by = sheetLaunch(sheetBy, shape)
    setUniform4f(gl, echoSheetUniforms.sheetWells, by[0], by[1], by[2], by[3])
    setUniform4f(gl, echoSheetUniforms.sheetEven, by[4], by[5], by[6], by[7])
    setUniform4f(gl, echoSheetUniforms.sheetOdd, by[8], by[9], by[10], by[11])
    for (let k = 0; k < SHEET_CLOCK_UNIFORMS.length; k++) {
      setUniform4f(gl, echoSheetUniforms[SHEET_CLOCK_UNIFORMS[k]], clockSent[4 * k], clockSent[4 * k + 1], clockSent[4 * k + 2], clockSent[4 * k + 3])
    }
  }

  // The nebula's maps brought to the frame's settings (nebula_map.ts), made by the first frame that shows a nebula, whose
  // programs prepare or that frame starts: on the page the sky stands without it while the driver compiles them. Leaves
  // the screen bound
  function prepareNebula (settings: CompositeSettings, parts: number) {
    if ((parts & PART.nebula) === 0 || nebulaFailed) return
    if (!nebulaMaps) {
      const started = !nebulaBuilds
      nebulaBuilds ??= startNebulaPrograms(gl)
      if (!whole && (started || !programDone(gl, nebulaBuilds.reach, parallelCompile) || !programDone(gl, nebulaBuilds.sky, parallelCompile))) {
        leftOut++
        return
      }
      const reach = nebulaBuilds.reach && finishProgram(gl, nebulaBuilds.reach)
      const sky = nebulaBuilds.sky && finishProgram(gl, nebulaBuilds.sky)
      nebulaBuilds = null
      if (!reach || !sky) {
        if (reach) gl.deleteProgram(reach)
        if (sky) gl.deleteProgram(sky)
        nebulaFailed = true
        return
      }
      nebulaMaps = createNebulaMaps(gl, reach, sky)
      for (const cube of nebulaCubes) gl.deleteTexture(cube)
      nebulaCubes.length = 0
    }
    nebulaMaps.lay(settings, whole > 0)
    gl.viewport(0, 0, width, height)
  }

  // Hands whoever paints a body's pictures to the pass that lays them
  function setEarth (painter: EarthPainter) {
    for (const body of bodies) body.setPainter?.(painter)
  }

  // Lays the bodies drawn by passes of their own into their layers, farthest first by their nearest places, each made by the
  // first frame that shows it, on the page once the driver has its programs. Leaves the screen bound
  function drawBodies (frame: FrameInput, parts: number) {
    const c = frame.composite
    bodiesDue = false
    layBodyCamera(c)
    let count = 0
    let centred = false
    for (let row = 0; row < bodies.length; row++) {
      const body = bodies[row]
      if ((parts & BODY_ROWS[row].parts[0].bit) === 0) {
        body.rest?.()
        continue
      }
      const told = body.stands(frame, bodyCamera)
      if (told === NEVER) continue
      if (told === LEFT) {
        leftOut++
        // The composite that lays it is compiled meanwhile
        if (!body.underTrails) bodiesDue = true
        continue
      }
      if (!body.underTrails) centred = true
      standing[count++] = row
    }
    layers.begin(width, height, false)
    if (count === 0) return
    bodyCamera.parted = centred || partsAtHole(c, count)
    // The ring of what stands behind it far off, whose square is 2 r_s over the distance
    bodyCamera.bends = c.horizon > 0 ? 0.5 * (c.einsteinMass / skyCamera[2]) ** 2 : 0
    // The farthest first; of two as far, by their rows
    let last = -1
    let halves = false
    for (let k = 0; k < count; k++) {
      const row = standing[k]
      const away = bodies[row].nearest(frame, bodyCamera)
      let slot = k
      for (; slot > 0 && nearest[slot - 1] < away; slot--) {
        nearest[slot] = nearest[slot - 1]
        standing[slot] = standing[slot - 1]
      }
      nearest[slot] = away
      standing[slot] = row
    }
    for (let k = 0; k < count; k++) {
      const whole = bodies[standing[k]].underTrails?.()
      if (whole) last = k
      else if (whole === false) halves = true
    }
    layers.begin(width, height, halves)
    const trail = 1 / trailCarried(own.trailOwed)
    for (let k = 0; k < count; k++) {
      const body = bodies[standing[k]]
      // The trails lie over the last body under them
      bodyCamera.trail = k === last ? trail : 0
      const did = body.draw(frame, bodyCamera, layers)
      if ((did & LEFT) > 0) leftOut++
      if ((did & LAID) === 0) bodiesDue = true
    }
    gl.viewport(0, 0, width, height)
  }

  // Whether a hole alone parts what reaches past it, a galaxy or a cluster. The layer before it is the composite's variant's
  // (SUPERNOVA_VARIANT): on the page all of the galaxy lies behind the hole while the driver compiles it. The echo's motion is
  // this frame's (prepareEcho)
  function partsAtHole (c: CompositeSettings, count: number) {
    if (count === 0 || c.fallU > 0 || !(c.horizon > 0 || c.companionRadius > 0)) return false
    const wanted = compositeVariant(c.starTelescope > 0.5, false, true, c.discShare > 0, c.echo > 0, own.echoMovingOn > 0, c.kerrRays > 0, c.pairRaysOn > 0 && pairReady(c.pairRaysOn))
    const stands = variantComposite(wanted, true)
    if (!stands && !variantFailed[wanted]) leftOut++
    return stands !== null
  }

  // The pass of a pair's rays (pair_rays_pass.ts), made with the first frame that shows a pair, or a film's that will
  let pairPass: PairRaysPass | null = null
  const pairMade = () => pairPass ??= createPairRays(gl, parallelCompile, QUAD_VERTEX_COUNT)
  // Whether it can be drawn, its program started if it is not
  function pairReady (kind: number) {
    const ready = pairMade().ready(kind, whole > 0)
    if (!ready && !pairMade().failed(kind)) leftOut++
    return ready
  }

  function layBodyCamera (c: CompositeSettings) {
    placeSky(c)
    const zoom = own.layerZoom
    const camera = bodyCamera
    camera.width = width
    camera.height = height
    camera.ratio = ratio
    camera.zoom = zoom
    camera.zoomX = own.layerZoomX
    camera.zoomY = own.layerZoomY
    camera.axisX = (own.layerZoomX + (skyCamera[0] - own.layerZoomX) * zoom) * ratio
    camera.axisY = (own.layerZoomY + (skyCamera[1] - own.layerZoomY) * zoom) * ratio
    camera.focal = skyCamera[2] * zoom * ratio
    camera.x = c.centerX - skyCamera[0]
    camera.y = c.centerY - skyCamera[1]
    camera.z = skyCamera[2]
    camera.centreX = c.centerX
    camera.centreY = c.centerY
    camera.whole = whole > 0
    camera.second = taken !== first
  }

  // `kneed`: whether the composite takes the film's knee; a finished frame's is the finish's, after its bloom and grade
  // and `target` what it draws into, which it finds bound
  function composite (settings: CompositeSettings, title: TitleSettings, background: readonly [number, number, number], kneed: boolean, target: WebGLFramebuffer | null) {
    // The program with the traced disc while the disc is traced
    // (a part whose program does not build is left out); the size of the frame is set here for it, and skipped
    // for the plain one, which resize has told
    const telescope = settings.starTelescope > 0.5
    // A body asked for whose passes the driver still compiles has its composite compiled meanwhile, and that alone, so
    // a blast's gas and its sky come in one frame and not a part at a time
    const layered = layers.shown
    // The light followed round a pair, once its pass is there: until then a second hole is drawn by straight light
    const paired = settings.pairRaysOn > 0 && settings.fallU === 0 && pairReady(settings.pairRaysOn)
    const wanted = compositeVariant(telescope, settings.fallU > 0, layered || bodiesDue, settings.discShare > 0,
      settings.echo > 0, own.echoMovingOn > 0, settings.kerrRays > 0, paired)
    const drawable = layered || !bodiesDue ? wanted : wanted - SUPERNOVA_VARIANT
    if (import.meta.env?.DEV && whole > 0 && expected && wanted > 0 && !expected.variants.includes(wanted)) tellMissed(`the composite's variant ${wanted}`)
    // Where its program does not build, or on the page is still compiling, the most of its parts that has one:
    // the variant wanted is started if it is not, and the fewer parts only taken where they are compiled
    let variant = wanted > 0 && variantComposite(wanted, true) && drawable === wanted ? wanted : 0
    for (const part of paired ? PAIR_FALLBACK : settings.kerrRays > 0 ? SPUN_FALLBACK : telescope ? TELESCOPE_FALLBACK : VARIANT_FALLBACK) {
      if (variant > 0) break
      const tried = drawable & part
      // The telescope's sky, Kerr's rays or a pair's alone are what is left of any of their sums, and the last of them
      if ((tried & ~(TELESCOPE_VARIANT | SPUN_VARIANT | PAIR_VARIANT)) === 0 && part !== tried) continue
      if (tried > 0 && variantComposite(tried, false)) {
        variant = tried
        break
      }
    }
    if (variant !== wanted && !variantFailed[wanted]) leftOut++
    const program = variantPrograms[variant] ?? compositeProgram
    const u = variantUniforms[variant] ?? compositeUniforms
    // A moving pair's echo whose variant does not build is sent straight light: the still pair's table is not
    // traced for it
    const echoMoves = (variant & 8) > 0
    if (own.echoMovingOn > 0 && !echoMoves) own.echoBent = 0
    if ((variant & PAIR_VARIANT) > 0 && pairPass) {
      placeSky(settings)
      pairPass.draw(settings, width, height, ratio, skyCamera, shared.ringSent, taken !== first)
      gl.enable(gl.BLEND)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target)
      gl.viewport(0, 0, width, height)
    }
    gl.useProgram(program)
    setUniform2f(gl, u.resolution, width, height)
    setUniform1f(gl, u.pixelRatio, ratio)
    // The background's light, linear as the trails' is, which it is added to, and the trails' light for each
    // unit they hold
    setUniform3f(gl, u.background, Math.pow(background[0] / 255, 2.2), Math.pow(background[1] / 255, 2.2), Math.pow(background[2] / 255, 2.2))
    setUniform1f(gl, u.trailScale, layers.behind ? 1 : 1 / trailCarried(own.trailOwed))
    setUniform1f(gl, u.galaxy, layers.behind ? 1 : 0)
    if (program) layers.point(program)
    // The settings it reads as they are, the title's while it is shown, each under its store's key
    for (let i = 0; i < COMPOSITE_SENT.length; i++) setUniform1f(gl, u.sent[i], settings[COMPOSITE_SENT[i]])
    const titleVisible = title.alpha > 0 && titleWidth > 0
    setUniform1f(gl, u.titleAlpha, titleVisible ? title.alpha : 0)
    if (titleVisible) {
      for (let i = 0; i < TITLE_SENT.length; i++) setUniform1f(gl, u.titleSent[i], title[TITLE_SENT[i]])
      setUniform2f(gl, u.titleCenter, title.x * ratio, title.y * ratio)
      setUniform2f(gl, u.titleHalfSize, titleWidth * 0.5 * ratio, titleHeight * 0.5 * ratio)
      setUniform1f(gl, u.titleReveal, title.reveal)
      setUniform1f(gl, u.titleDissolve, title.dissolve)
      setUniform1f(gl, u.titlePull, title.pull)
      setUniform1f(gl, u.titleSwirl, title.swirl)
      setUniform1f(gl, u.titleReach, title.reach * ratio)
      setUniform1f(gl, u.titleCapture, title.capture * ratio)
      setUniform1f(gl, u.titleScale, Math.max(title.scale, 0.01))
      setUniform1f(gl, u.titleGrain, title.grain)
      setUniform1f(gl, u.titleBurn, title.burn)
      setUniform1f(gl, u.titleFall, title.fall)
      // The copies' brightness falls evenly to none past the last, the whole as Trail sets it at any count
      const copies = Math.min(Math.max(Math.round(title.titleTrailCopies), 0), 8)
      put3(gl, u.titleTrailShape, 'copies', copies, 'lag', Math.max(title.titleTrailLag, 0), 'share', copies > 0 ? 1.8 / (copies * (copies + 1)) : 0)
      put4(gl, u.titleSpeck,
        'specks', 1 / Math.max(title.titleSpeckSize, 0.1),
        'currents', 1 / Math.max(title.titleCurrentSize, 0.1),
        'beyond', title.titleBeyondSpeed,
        'wink', Math.max(title.titleWink, 0.001))
      setUniform1f(gl, u.titleWinkRest, 1 - title.titleWink)
      put3(gl, u.titleWind, 'radius', title.titleSpiralRadius, 'least', title.titleSpiralMin, 'most', Math.max(title.titleSpiralMax, title.titleSpiralMin))
      put4(gl, u.titleBurnShape,
        'grain', Math.max(title.titleBurnGrain, 0.1),
        'fine', Math.max(title.titleBurnFine, 0.1),
        'ends', title.titleBurnEnds,
        'rim', title.titleBurnRim)
      put4(gl, u.titleFallShape,
        'contrast', title.titleCurrentContrast,
        'order', Math.max(title.titleOrderReach, 0.001),
        'captureEdge', 1 + Math.max(title.titleCaptureEdge, 0),
        'reachFade', 1 + Math.max(title.titleReachFade, 0.001))
      put3(gl, u.titleDustShape, 'size', Math.max(title.titleDustSize, 0.1), 'clumps', title.titleDustClumps, 'rest', 1 - title.titleDustClumps)
      put2(gl, u.titleDustCut, 'low', title.titleDustLow, 'high', Math.max(title.titleDustHigh, title.titleDustLow + 0.001))
      put3(gl, u.titleBurnEdge, 'large', title.titleBurnMix, 'rest', 1 - title.titleBurnMix, 'soft', Math.max(title.titleBurnEdge, 0.001))
    }
    setUniform3f(gl, u.colorFlash, settings.colorFlash.r, settings.colorFlash.g, settings.colorFlash.b)
    setUniform3f(gl, u.colorLight, settings.colorLight.r, settings.colorLight.g, settings.colorLight.b)
    setUniform3f(gl, u.colorDust, settings.colorDust.r, settings.colorDust.g, settings.colorDust.b)
    setUniform3f(gl, u.colorTitle, settings.colorTitle.r, settings.colorTitle.g, settings.colorTitle.b)
    setUniform3f(gl, u.colorEmber, settings.colorEmber.r, settings.colorEmber.g, settings.colorEmber.b)
    setUniform1f(gl, u.cameraZoom, Math.max(settings.cameraZoom, 0.05))
    setUniform2f(gl, u.zoomCenter, settings.zoomX * ratio, settings.zoomY * ratio)
    put4(gl, u.layerZoom, 'centre.x', own.layerZoomX * ratio, 'centre.y', own.layerZoomY * ratio, 'zoom', own.layerZoom, '', 0)
    sendMotion(gl, u, settings.cameraMotion, settings.motionEye[0], settings.motionEye[1], settings.motionEye[2], 0)
    setUniform2f(gl, u.shake, settings.shakeX * ratio, settings.shakeY * ratio)
    setUniform1f(gl, u.letterbox, settings.letterbox * ratio)
    put2(gl, u.vignetteSpan, 'from', settings.vignetteStart, 'to', Math.max(settings.vignetteEnd, settings.vignetteStart + 0.001))
    // The knee and the room above it, which the roll-off fills; none, for a frame the finish knees
    const knee = Math.min(settings.filmKnee, 0.999)
    if (kneed) put4(gl, u.knee, 'level', knee, 'room', 1 - knee, 'rate', decayRate(1 - knee), 'grain', 1)
    else put4(gl, u.knee, 'level', UNKNEED, 'room', 0, 'rate', 0, 'grain', 0)
    setUniform1f(gl, u.time, settings.time)
    setUniform2f(gl, u.hole, settings.holeX * ratio, settings.holeY * ratio)
    setUniform1f(gl, u.horizon, settings.horizon * ratio)
    const shape = settings.holeOval
    let oval = false
    for (let part = 0; part < shape.length; part++) if (shape[part] !== 0) oval = true
    put4(gl, u.holeOval, 'mean', shape[0], 'one.x', shape[1], 'one.y', shape[2], 'on', oval ? 1 : 0)
    if (oval) {
      put4(gl, u.holeOvalTwo, 'two.x', shape[3], 'two.y', shape[4], 'three.x', shape[5], 'three.y', shape[6])
      put4(gl, u.holeOvalFour, 'four.x', shape[7], 'four.y', shape[8], 'five.x', shape[9], 'five.y', shape[10])
    }
    const bent = settings.ringBend
    const bends = oval && (bent[0] !== 0 || bent[1] !== 0 || bent[2] !== 0 || bent[3] !== 0 || bent[4] !== 0 || bent[5] !== 0)
    put4(gl, u.ringBend, 'xx', bent[0], 'yy', bent[1], 'zz', bent[2], 'on', bends ? 1 : 0)
    if (bends) {
      put4(gl, u.ringBendRest, 'xy', bent[3], 'xz', bent[4], 'yz', bent[5], 'mean', bent[6])
      put4(gl, u.ringOval, 'two.x', bent[7], 'two.y', bent[8], 'four.x', bent[9], 'four.y', bent[10])
    }
    const wave = settings.cameraWave
    const inWave = wave[wave.length - 1] > 0
    if (inWave || u.cameraWave.x !== 0) {
      gl.uniform4fv(u.cameraWave.location, wave)
      u.cameraWave.x = inWave ? 1 : 0
    }
    setUniform1f(gl, u.einstein, settings.einstein * ratio)
    put4(gl, u.trace, 'camera', settings.traceU, 'scale', settings.traceScale * ratio, 'share', settings.lensingFormed, '', 0)
    sendFreeLens(gl, u, settings, width, height)
    sendHoleLens(gl, u, settings.holeLens, ratio)
    put2(gl, u.traceGrowth, 'growth', settings.traceGrowth, 'horizon', settings.traceHorizon)
    put4(gl, u.disc,
      'share', settings.discShare,
      'hide', settings.discHide,
      'doppler', settings.discDoppler,
      'mapScale', 0.5 / (Math.max(settings.discReach, 0.01) * CRITICAL_IMPACT))
    if (settings.discShare > 0) {
      setUniform1f(gl, u.discSurface, settings.discSurface)
      put4(gl, u.discLook, 'tint', settings.discTint, 'heat', settings.discHeat, 'kelvin', settings.discKelvin, 'scale', settings.discHeatScale)
      put4(gl, u.discOrbit, 'last', settings.discLast, 'peak', settings.discPeak, 'spin', settings.discSpin, 'growth', settings.discGrowth)
      const { discCarried: carried, discBeside: beside, discSeen: turn } = settings
      put4(gl, u.discCarried, 'to.x', carried[0], 'to.y', carried[1], 'to.z', carried[2], 'slow', carried[3])
      put4(gl, u.discBeside, 'to.x', beside[0], 'to.y', beside[1], 'to.z', beside[2], 'size', beside[3])
      setUniform3f(gl, u.discX, turn[0], turn[1], turn[2])
      setUniform3f(gl, u.discY, turn[3], turn[4], turn[5])
      setUniform3f(gl, u.discAxis, turn[6], turn[7], turn[8])
    }
    put4(gl, u.spin, 'a', settings.spin, 'cos', Math.cos(settings.spinTilt), 'sin', Math.sin(settings.spinTilt), 'turn', settings.spinAxis)
    put4(gl, u.horizonGrid,
      'light', settings.horizonGrid,
      'camera', settings.horizonGridU,
      'scale', settings.horizonGridScale * ratio,
      'line', 0.5 * settings.gridHorizonLine * ratio)
    // The share of its light the grid gives way is the show's White Hole, handed to the grid as a number of its own
    put2(gl, u.horizonGrowth, 'growth', settings.horizonGrowth, 'given', settings.whiteHole)
    put2(gl, u.holeStretch, 'main', settings.stretchMain, 'companion', settings.stretchCompanion)
    if (settings.horizonGrid > 0) {
      const cellsPerRadian = settings.gridHorizonCells / Math.PI
      put4(gl, u.horizonAxis,
        'cos', Math.cos(settings.horizonTilt),
        'sin', Math.sin(settings.horizonTilt),
        'turn', settings.horizonAxis,
        'haze', settings.gridHorizonHaze)
      // Cells round the equator: Horizon Cells Around, or twice those from pole to pole, which keeps them square there
      const around = settings.gridHorizonCellsAround > 0 ? Math.max(Math.round(settings.gridHorizonCellsAround), 1) : 2 * settings.gridHorizonCells
      put4(gl, u.horizonTurn, 'meridian', settings.horizonTurn, 'rate', settings.horizonRate, 'cells', cellsPerRadian, 'around', around)
      const hazeFrom = Math.max(settings.gridHorizonHazeFrom, 0.02)
      put4(gl, u.horizonLook,
        'hazeFrom', hazeFrom * ratio,
        'hazeTo', Math.min(Math.max(settings.gridHorizonHazeTo, 0), hazeFrom - 0.01) * ratio,
        'shift', settings.gridHorizonShift,
        'companion', settings.gridHorizonCompanion)
      put4(gl, u.companionGrid,
        'scale', Math.max(settings.companionGridScale * ratio, 0.0001),
        'turn', settings.companionGridAxis,
        'meridian', settings.companionGridTurn,
        'rate', settings.companionGridRate)
      put4(gl, u.companionHole,
        'a', settings.companionGridSpin,
        'cos', Math.cos(settings.companionGridTilt),
        'sin', Math.sin(settings.companionGridTilt),
        'camera', settings.companionGridU)
    }
    setUniform1f(gl, u.whiteHole, settings.whiteHole)
    if (settings.whiteHole > 0) setUniform3f(gl, u.whiteColor, settings.whiteColor.r, settings.whiteColor.g, settings.whiteColor.b)
    sendShadows(settings)
    sendMergerTable(settings)
    setUniform1f(gl, u.ring, settings.ring)
    setUniform1f(gl, u.ringDoppler, settings.ringDoppler)
    setUniform1f(gl, u.ringSide, settings.ringSide)
    setUniform1f(gl, u.cameraClimb, settings.cameraClimb)
    setUniform1f(gl, u.ringPhase, settings.ringPhase)
    setUniform1f(gl, u.ringField, own.ringLit ? 1 : 0)
    setUniform1f(gl, u.ringBase, settings.ringBase)
    setUniform1f(gl, u.ringFeed, settings.ringFeed)
    put4(gl, u.ringLine, 'floor', settings.ringWidthMin, 'offset', settings.ringOffset, 'reach', settings.ringReach, 'soft', settings.ringSoftness)
    put4(gl, u.ringGlowShape,
      'reach.x', settings.ringGlowCore,
      'reach.y', settings.ringGlowSkirt,
      'share.x', settings.ringGlowCoreShare,
      'share.y', settings.ringGlowSkirtShare)
    setUniform3f(gl, u.ringColor, settings.ringColor.r, settings.ringColor.g, settings.ringColor.b)
    setUniform3f(gl, u.ringApproaching, settings.ringApproaching.r, settings.ringApproaching.g, settings.ringApproaching.b)
    setUniform3f(gl, u.ringReceding, settings.ringReceding.r, settings.ringReceding.g, settings.ringReceding.b)
    setUniform2f(gl, u.center, settings.centerX * ratio, settings.centerY * ratio)
    setUniform1f(gl, u.starGlow, settings.starGlow)
    setUniform1f(gl, u.starRadius, Math.max(settings.starRadius * ratio, 0.5))
    setUniform1f(gl, u.sourcePower, settings.sourcePower)
    setUniform1f(gl, u.glareRadius, Math.max(settings.glareRadius * ratio, 0.5))
    // The exposure dims the screen's numbers by its share, so the light they stand for by its power the gamma: the
    // composite works in light (F22)
    setUniform1f(gl, u.exposure, settings.exposure ** SCREEN_GAMMA)
    if (layers.shown) put4(gl, u.bodyFar, 'wide', (layers.wide ? 1 : -1) * (layers.dusty ? 2 : 1), 'straight', layers.straight ? 1 : 0, 'bent', layers.bent ? 1 : 0, 'share', layers.share)
    setUniform1f(gl, u.lightRadius, settings.lightRadius * ratio)
    setUniform1f(gl, u.lightWidth, Math.max(settings.lightWidth * ratio, 1))
    setUniform1f(gl, u.lightPowerNow, settings.lightPowerNow)
    setUniform1f(gl, u.lightSpeed, settings.lightSpeed * ratio)
    setUniform1f(gl, u.echoPowerNow, settings.echoPowerNow)
    put4(gl, u.echoShape,
      'thin', Math.max(settings.echoHoldThin, 0.001),
      'thick', Math.max(settings.echoHoldThick, 0.001),
      'longest', Math.max(settings.echoHoldThin, settings.echoHoldThick, 0.001),
      'reach', Math.max(settings.echoReach, 0.001))
    put2(gl, u.echoSwell, 'share', settings.echoSwell, 'least', Math.max(settings.echoSwellMin, 0.001))
    setUniform1f(gl, u.waveRadius, settings.waveRadius * ratio)
    put4(gl, u.matterRun, 'left', settings.waveLeft * ratio, 'since', Math.max(settings.waveSince, LEAST_SINCE), 'power', settings.wavePower, 'stood', settings.waveStood * ratio)
    setUniform1f(gl, u.waveStrength, settings.waveStrength * ratio)
    setUniform1f(gl, u.waveWidth, Math.max(settings.waveWidth * ratio, 1))
    setUniform1f(gl, u.remnantGlow, settings.remnantGlow)
    setUniform1f(gl, u.remnantRedshift, settings.remnantRedshift)
    setUniform1f(gl, u.remnantRadius, Math.max(settings.remnantRadius * ratio, 0.5))
    put4(gl, u.remnantShape,
      'emberAt', Math.min(Math.max(settings.remnantEmberAt, 0.001), 0.999),
      'white', settings.remnantWhiteness,
      'deep', settings.remnantDeep,
      'dim', settings.remnantDim)
    put2(gl, u.companion, 'radius', settings.companionRadius * ratio, '', 0)
    put4(gl, u.companionSpin, 'a', settings.companionSpin, 'turn', settings.companionSpinAxis, 'cos', Math.cos(settings.companionSpinTilt), 'sin', Math.sin(settings.companionSpinTilt))
    put4(gl, u.companionRing,
      'doppler', settings.companionRingDoppler,
      'side', settings.companionRingSide,
      'feed', own.ringLit ? settings.companionRingFeed : 0,
      'base', settings.companionRingBase)
    put4(gl, u.pairDepth, 'behind', settings.pairBehind, 'nearer', settings.pairNearer, 'eye.x', settings.skyVanishX, 'eye.y', settings.skyVanishY)
    const turn = settings.fallU > 0 ? settings.fallTurn : settings.turn
    setUniform3f(gl, u.turnRight, turn[0], turn[1], turn[2])
    setUniform3f(gl, u.turnDown, turn[3], turn[4], turn[5])
    setUniform3f(gl, u.turnAhead, turn[6], turn[7], turn[8])
    // The sky's centre, moved from the middle of the screen toward the field's vanishing point by Sky Centre, the
    // focal length it is seen through, half the long side, and its sphere's radius, all CSS pixels
    placeSky(settings)
    const skyCentreX = skyCamera[0]
    const skyCentreY = skyCamera[1]
    const skyFocal = skyCamera[2]
    const skyRadius = settings.skySize > 0 ? settings.skySize : skyFocal
    if (settings.fallU > 0) {
      const up = settings.fallUp
      put4(gl, u.fall, 'up.x', up[0], 'up.y', up[1], 'up.z', up[2], 'u', settings.fallU)
      put4(gl, u.fallLook, 'edge', settings.fallEdge, 'redshift', settings.fallRedshift, 'warm', settings.fallWarm, 'cool', settings.fallCool)
      const counts = settings.fallFrame
      put4(gl, u.fallFrame, 'energy', counts[0], 'energyUp', counts[1], 'inward', counts[2], 'inwardUp', counts[3])
      put4(gl, u.fallDust, 'kelvin', settings.fallDust, 'stops', settings.fallStops, 'background', settings.fallBackground, 'backgroundGain', settings.fallBackgroundGain)
      // Round a hole that spins; the spin 0 leaves the rest unread
      const spun = settings.fallSpun
      put4(gl, u.fallHole, 'spin', spun[4], 'cos', spun[5], 'sin', spun[6], 'r', spun[7])
      if (spun[4] > 0) {
        const north = settings.fallNorth
        const east = settings.fallEast
        put4(gl, u.fallSpun, 'kappa', spun[0], 'gamma', spun[1], 'beta', spun[2], 'azimuth', spun[3])
        put4(gl, u.fallNorth, 'way.x', north[0], 'way.y', north[1], 'way.z', north[2], 'sigma', spun[8])
        put4(gl, u.fallEast, 'way.x', east[0], 'way.y', east[1], 'way.z', east[2], 'delta', spun[9])
      }
    }
    put4(gl, u.skyLens, 'centre.x', skyCentreX, 'centre.y', skyCentreY, 'focal', skyFocal, 'radius', skyRadius)
    if (settings.waveStrength > 0) {
      const x = (settings.centerX - skyCentreX) * ratio
      const y = (settings.centerY - skyCentreY) * ratio
      const focal2 = (skyFocal * ratio) ** 2
      put4(gl, u.frontSight, 'centre.x', x, 'centre.y', y, 'away2', x * x + y * y + focal2, 'focal2', focal2)
    }
    // The main hole's direction through that camera, and the right and down square to it (composite_lens.ts),
    // and the second hole's while there is one
    sendHoleFrame(gl, u.holeAhead, u.holeRight, u.holeDown, settings.holeX - skyCentreX, settings.holeY - skyCentreY, skyFocal, holeLooks)
    if (settings.companionRadius > 0) {
      sendHoleFrame(gl, u.companionAhead, u.companionRight, u.companionDown, settings.companionX - skyCentreX, settings.companionY - skyCentreY, skyFocal, holeLooks)
    }
    setUniform1f(gl, u.backgroundStars, settings.backgroundStars)
    // The nebula once its maps are laid (prepareNebula): each of its lights by its colour and its brightness, as light
    const nebulaShown = settings.nebula > 0 && nebulaMaps !== null
    setUniform1f(gl, u.nebula, nebulaShown ? 1 : 0)
    if (nebulaShown) {
      const gain = NEBULA_GAIN * settings.nebula ** SCREEN_GAMMA
      const { nebulaHydrogen: hydrogen, nebulaOxygen: oxygen, nebulaStarlight: starlight, nebulaTurn: turn } = settings
      setUniform3f(gl, u.nebulaHydrogen, gain * hydrogen.r ** SCREEN_GAMMA, gain * hydrogen.g ** SCREEN_GAMMA, gain * hydrogen.b ** SCREEN_GAMMA)
      setUniform3f(gl, u.nebulaOxygen, gain * oxygen.r ** SCREEN_GAMMA, gain * oxygen.g ** SCREEN_GAMMA, gain * oxygen.b ** SCREEN_GAMMA)
      setUniform3f(gl, u.nebulaStarlight, gain * starlight.r ** SCREEN_GAMMA, gain * starlight.g ** SCREEN_GAMMA, gain * starlight.b ** SCREEN_GAMMA)
      put3(gl, u.nebulaDust, 'share', settings.nebulaShare, 'flash', settings.nebulaFlash, 'flashRate', decayRate(Math.max(settings.nebulaFlashDecay, 0.003)))
      if (settings.fallU > 0) {
        sendGasLight()
        const taken = settings.fallGas
        put3(gl, u.gasTaken, 'red', gain * taken[0], 'blue', gain * taken[1], 'oxygen', gain * taken[2])
        put3(gl, u.gasHydrogen, 'rest.r', gain * taken[3], 'rest.g', gain * taken[4], 'rest.b', gain * taken[5])
        put3(gl, u.gasOxygen, 'rest.r', gain * taken[6], 'rest.g', gain * taken[7], 'rest.b', gain * taken[8])
      }
      put4(gl, u.nebulaNearTurn, 'turn.x', turn[0], 'turn.y', turn[1], 'turn.z', turn[2], 'turn.w', turn[3])
      put4(gl, u.nebulaFarTurn, 'turn.x', turn[4], 'turn.y', turn[5], 'turn.z', turn[6], 'turn.w', turn[7])
    }
    if (settings.backgroundStars > 0) {
      const warm = settings.starWarm
      const cool = settings.starCool
      put4(gl, u.starWarm, 'tint.r', warm.r, 'tint.g', warm.g, 'tint.b', warm.b, 'faintest', settings.starsFaintest)
      put4(gl, u.starCool, 'tint.r', cool.r, 'tint.g', cool.g, 'tint.b', cool.b, 'span', 1 - settings.starsFaintest)
      put4(gl, u.starLook,
        'radiusSq', settings.starSpread,
        'steady', 1 - settings.starsTwinkle,
        'swing', settings.starsTwinkle,
        'rate', settings.starsTwinkleSpeed)
      put2(gl, u.starGrid,
        'spread', Math.min(Math.max(settings.starsPlacement, 0), 1),
        'perCell', Math.min(Math.max(Math.round(settings.starsPerCell), 1), STARS_PER_CELL))
      // Half a face's angle, scaled by the warp, and its tangent
      const warp = Math.min(Math.max(settings.starsCellWarp, 0.01), 1) * Math.PI / 4
      put3(gl, u.starSphere, 'angle', warp, 'tangent', Math.tan(warp), 'even', Math.min(Math.max(settings.starsSkyEven, 0), 1))
    }
    setUniform1f(gl, u.starFlareRate, decayRate(Math.max(settings.starFlareDecay, 0.001)))
    setUniform1f(gl, u.dustShockNow, settings.dustShockNow)
    setUniform1f(gl, u.dustDrift, settings.dustDrift)
    put3(gl, u.dustMotion, 'way.x', settings.dustDriftX, 'way.y', settings.dustDriftY, 'ease', decayRate(Math.max(settings.dustBlowTime, 0.001)))
    const echoRound = settings.echo > 0 && settings.echoPair > 0
    put4(gl, u.echo, 'camera', settings.echoCamera, 'depth', settings.echoDepth, 'traced', echoRound && own.echoBent === 0 ? 0 : settings.echoTraced, 'unit', settings.echoUnit * ratio)
    put4(gl, u.echoGrowth, 'carry', settings.echoCarry, 'lift', settings.echoLift, 'turn', settings.echoTurn, 'deep', settings.echoDeep)
    put4(gl, u.echoPair, 'on', echoRound ? 1 : 0, 'shared', echoFrame[ECHO_PAIR_FRAME.shared],
      'r0', own.echoBent > 0 ? (echoMoves ? shared.sheetHeld[ECHO_SHEET.r0] : shared.echoHeld[ECHO_TABLE_SHAPE.r0]) : 1,
      'span', own.echoBent > 0 ? (echoMoves ? shared.sheetHeld[ECHO_SHEET.span] : shared.echoHeld[ECHO_TABLE_SHAPE.span]) : 1)
    if (echoRound && echoMoves) {
      const F = ECHO_PAIR_FRAME
      const turn = Math.hypot(echoFrame[F.turn], echoFrame[F.turn + 1], echoFrame[F.turn + 2])
      put4(gl, u.echoTurn, 'x', turn > 0 ? echoFrame[F.turn] / turn : 0, 'y', turn > 0 ? echoFrame[F.turn + 1] / turn : 0, 'z', turn > 0 ? echoFrame[F.turn + 2] / turn : 1, 'rate', turn)
      put4(gl, u.echoMoving, 'slow', echoFrame[F.slow], 'here', echoFrame[F.here],
        'firstFloor', lightFloor(echoFrame[F.first + 3], echoFrame[F.firstSpin], echoFrame[F.firstSpin + 1], echoFrame[F.firstSpin + 2]),
        'secondFloor', lightFloor(echoFrame[F.second + 3], echoFrame[F.secondSpin], echoFrame[F.secondSpin + 1], echoFrame[F.secondSpin + 2]))
      put4(gl, u.echoFirstSpin, 'x', echoFrame[F.firstSpin], 'y', echoFrame[F.firstSpin + 1], 'z', echoFrame[F.firstSpin + 2], 'lag', echoFrame[F.lags])
      put4(gl, u.echoSecondSpin, 'x', echoFrame[F.secondSpin], 'y', echoFrame[F.secondSpin + 1], 'z', echoFrame[F.secondSpin + 2], 'lag', echoFrame[F.lags + 1])
      put4(gl, u.echoSeenX, 'x', echoFrame[F.seen], 'y', echoFrame[F.seen + 1], 'z', echoFrame[F.seen + 2], 'rest', echoFrame[F.seen + 3])
      put4(gl, u.echoSeenY, 'x', echoFrame[F.seen + 4], 'y', echoFrame[F.seen + 5], 'z', echoFrame[F.seen + 6], 'rest', echoFrame[F.seen + 7])
      put4(gl, u.echoSeenZ, 'x', echoFrame[F.seen + 8], 'y', echoFrame[F.seen + 9], 'z', echoFrame[F.seen + 10], 'rest', echoFrame[F.seen + 11])
      put4(gl, u.echoSheetAxis, 'x', echoFrame[F.axis], 'y', echoFrame[F.axis + 1], 'z', echoFrame[F.axis + 2], 'sight', echoFrame[F.sight])
      const c = clockTableRows(frameSpan, clockSent)
      put4(gl, u.echoClockX, 'way.x', c[0], 'way.y', c[1], 'way.z', c[2], 'closing', c[3])
      put4(gl, u.echoClockY, 'way.x', c[4], 'way.y', c[5], 'way.z', c[6], 'merger', c[7])
      put4(gl, u.echoClockZ, 'way.x', c[8], 'way.y', c[9], 'way.z', c[10], 'gap', c[11])
      put4(gl, u.echoClockA, 'start', c[12], 'per', c[13], 'count', c[14], 'split', c[15])
      put4(gl, u.echoClockB, 'start', c[16], 'per', c[17], 'count', c[18], 'row', c[19])
    }
    if (echoRound) {
      const F = ECHO_PAIR_FRAME
      put4(gl, u.echoFirst, 'x', echoFrame[F.first], 'y', echoFrame[F.first + 1], 'z', echoFrame[F.first + 2], 'size', echoFrame[F.first + 3])
      put4(gl, u.echoSecond, 'x', echoFrame[F.second], 'y', echoFrame[F.second + 1], 'z', echoFrame[F.second + 2], 'size', echoFrame[F.second + 3])
      put4(gl, u.echoBlast, 'x', echoFrame[F.blast], 'y', echoFrame[F.blast + 1], 'z', echoFrame[F.blast + 2], 'far', echoFrame[F.blast + 3])
      put4(gl, u.echoSheet, 'x', echoFrame[F.sheet], 'y', echoFrame[F.sheet + 1], 'z', echoFrame[F.sheet + 2], 'level', echoFrame[F.sheet + 3])
      put3(gl, u.echoLookX, 'x', echoFrame[F.look], 'y', echoFrame[F.look + 1], 'z', echoFrame[F.look + 2])
      put3(gl, u.echoLookY, 'x', echoFrame[F.look + 3], 'y', echoFrame[F.look + 4], 'z', echoFrame[F.look + 5])
      put3(gl, u.echoLookZ, 'x', echoFrame[F.look + 6], 'y', echoFrame[F.look + 7], 'z', echoFrame[F.look + 8])
    }
    put4(gl, u.echoLight, 'front', settings.lightPower, 'frontFade', settings.echoFrontFade / ratio, 'echo', settings.echoPower, 'echoFade', settings.echoGlowFade / ratio)
    put2(gl, u.echoShock, 'full', settings.dustShock, 'reach', Math.max(settings.echoShockReach * ratio, 1))
    put3(gl, u.dustFlare, 'offset', settings.dustShockOffset, 'thin', expRate(-settings.dustShockSharpness), 'tint', settings.dustShockTint)
    put3(gl, u.dustNoise,
      'layers', Math.min(Math.max(settings.dustLayers, 1), 6),
      'finer', Math.max(settings.dustFineness, 1),
      'fainter', Math.max(settings.dustRoughness, 0.01))
    put4(gl, u.dustCloud,
      'edge', Math.max(settings.dustEdge, 0.001),
      'contrast', Math.min(Math.max(settings.dustContrast, 0), 1),
      'grain', Math.min(Math.max(settings.dustGrain, 0), 1),
      'grainSize', settings.dustGrainSize)
    setUniform1f(gl, u.orbits, own.orbitsShown ? 1 : 0)
    setUniform1f(gl, u.system, system.shown ? 1 : 0)
    const lens = system.lens
    if (system.shown && lens !== null && lens[0] > 0) {
      gl.uniform4fv(u.systemLens.location, lens)
      u.systemLens.x = 1
    } else if (u.systemLens.x !== 0) {
      gl.uniform4f(u.systemLens.location, 0, 0, 0, 0)
      u.systemLens.x = 0
    }
    // The front layers are read while they hold light: the trails in front until they are dark, the lines
    // while the last stepped frame drew them; Front Waves says how far the waves slide them
    put4(gl, u.front,
      'on', frontScene.own.lit ? 1 : 0,
      'lines', frontScene.own.lit && own.frontLinesShown ? 1 : 0,
      'waves', settings.threeDFrontWaves,
      'trail', 1 / trailCarried(own.trailOwed))
    setUniform1f(gl, u.web, settings.web)
    setUniform1f(gl, u.plasma, settings.plasma)
    if (settings.plasma > 0) {
      put4(gl, u.plasmaShape,
        'radius', Math.max(settings.plasmaRadius, 0),
        'depth', Math.max(settings.plasmaDepth, 0),
        'grain', Math.max(settings.plasmaGrain, 1),
        'mottle', Math.min(Math.max(settings.plasmaMottle, 0), 1))
      setUniform3f(gl, u.plasmaColor, settings.plasmaColor.r, settings.plasmaColor.g, settings.plasmaColor.b)
      setUniform3f(gl, u.plasmaHot, settings.plasmaHot.r, settings.plasmaHot.g, settings.plasmaHot.b)
    }
    if (settings.web > 0) {
      put4(gl, u.webShape,
        'cell', Math.max(settings.webCell, 0.01),
        'width', Math.max(settings.cosmicWebWidth, 0.001),
        'galaxies', Math.max(settings.cosmicWebGalaxies, 1),
        'size', Math.max(settings.cosmicWebSize, 0.001))
      setUniform3f(gl, u.webColor, settings.webColor.r, settings.webColor.g, settings.webColor.b)
      setUniform1f(gl, u.webHole, settings.webHole)
      put4(gl, u.webMix,
        'fill', Math.max(settings.cosmicWebFill, 0),
        'clusters', Math.max(settings.cosmicWebClusters, 0),
        'voids', Math.max(settings.cosmicWebVoids, 0),
        'contrast', Math.min(Math.max(settings.cosmicWebSuperContrast, 0), 1))
      if (settings.plasma > 0) {
        const stars = settings.webStars
        put4(gl, u.webStarsA, 's0', stars[0], 's1', stars[1], 's2', stars[2], 's3', stars[3])
        put4(gl, u.webStarsB, 's4', stars[4], 's5', stars[5], 's6', stars[6], 's7', stars[7])
        put4(gl, u.webStarsC, 's8', stars[8], 's9', stars[9], 's10', stars[10], 's11', stars[11])
        put4(gl, u.webStarsD, 's12', stars[12], 's13', stars[13], 's14', stars[14], 's15', stars[15])
      }
    }
    if (settings.gridSky > 0 || settings.horizonGrid > 0) setUniform3f(gl, u.gridColor, settings.gridColor.r, settings.gridColor.g, settings.gridColor.b)
    if (settings.gridSky > 0) {
      setUniform1f(gl, u.gridCell, Math.max(settings.gridCell, 1))
      // Drawn in toward the hole on the picture of a camera that stands outside it alone
      setUniform1f(gl, u.gridPull, settings.fallU > 0 ? 0 : settings.gridPull)
      if (settings.gridPull > 0) {
        const haze = Math.max(settings.gridSkyHaze, 0.1) * ratio
        put2(gl, u.gridHaze, 'from', haze, 'to', haze * (1 - Math.min(Math.max(settings.gridSkyHazeSpan, 0.05), 0.95)))
      }
      put2(gl, u.gridDecades, 'share', Math.min(Math.max(settings.gridSkyDecades, 0), 1), 'side', Math.max(settings.gridSide, 1))
      // On the sphere a latitude is a cell of the sky's sphere apart, a longitude as near that as a whole
      // number of them round the equator allows
      const gridCell = Math.max(settings.gridCell, 1)
      const around = Math.max(Math.round(2 * Math.PI * skyRadius / gridCell), 1)
      put4(gl, u.gridShape,
        'sphere', Math.min(Math.max(settings.gridSkySphere, 0), 1),
        'slant', Math.max(settings.gridSkySlant, 0),
        'latitude', gridCell / skyRadius,
        'longitude', 2 * Math.PI / around)
    }
    // Round a pair that moves or spins, the coarse grid of the camera's rays first, which the composite reads
    const gridOn = echoRound && echoMoves && own.echoBent > 0 && settings.echoTraced > 0
    if (gridOn) drawEchoGrid(u, target)
    put4(gl, u.echoGrid, 'pass', 0, 'on', gridOn ? 1 : 0, 'width', echoGridAcross, 'height', echoGridDown)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
  }

  // The coarse grid's pass (echoMovingSeen in blast_echo_moving.ts, F30): the composite's program, its uniforms
  // sent, drawn over the grid's texels with u_echoGrid_pass 1, its texture on its own unit and the program's
  // sampler of it pointed at another while it is drawn into, which WebGL2 would take for a feedback loop.
  // Leaves `target` bound
  function drawEchoGrid (u: typeof compositeUniforms, target: WebGLFramebuffer | null) {
    const across = (width >> 1) + 4
    const down = (height >> 1) + 4
    if (across !== echoGridAcross || down !== echoGridDown) {
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.echoGrid)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, across, down, 0, gl.RGBA, gl.FLOAT, null)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
      echoGridAcross = across
      echoGridDown = down
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, echoGridFramebuffer)
    gl.viewport(0, 0, across, down)
    gl.disable(gl.BLEND)
    pointGrid(u, TEXTURE_UNITS.echoSheet)
    put4(gl, u.echoGrid, 'pass', 1, 'on', 1, 'width', across, 'height', down)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    pointGrid(u, TEXTURE_UNITS.echoGrid)
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.viewport(0, 0, width, height)
  }
  function pointGrid (u: typeof compositeUniforms, unit: number) {
    if (u.echoGridTable.x === unit) return
    u.echoGridTable.x = unit
    gl.uniform1i(u.echoGridTable.location, unit)
  }

  // The flash's delay field for a flash `flash` throat radii from the main hole, solved again (light_front.ts,
  // a few milliseconds) only when the flash's distance, the sheet's reach or the medium the light on the sheet
  // runs in (grid.medium: its field, a star's surface, the spin whose equator the sheet is) has changed: a hole dragged after the flash moves the flash against it, and each
  // frame of the drag solves once. The
  // reach, out to the sheet's farthest corner, goes up in steps of a fifth, so a sheet that grows a little
  // solves nothing; false while the flash stands at the throat or inside the field's floor, where none of its
  // light comes out
  function layFlash (grid: GridSettings, flash: number): boolean {
    const corner = Math.SQRT2 * Math.max(grid.span, 1) / grid.throat
    const reach = Math.pow(2, Math.ceil(Math.log2(Math.max(corner, 2)) * 4) / 4)
    const medium = grid.medium
    // The field turns with the spin's sense in the shader (u_flashField's turn): its size is what is solved for
    if (frontField && Math.abs(flash - shared.fieldFlash) <= flash * 1e-5 && reach === shared.fieldReach && sameField(medium, shared.fieldMedium) &&
      Math.abs(medium.spin) === Math.abs(shared.fieldMedium.spin)) return shared.fieldSolved
    if (!frontField) frontField = createFrontField()
    shared.fieldFlash = flash
    shared.fieldReach = reach
    copyMedium(shared.fieldMedium, medium)
    // These are radii of the sheet; the field stands on the medium's nodes, as the grid's shader reads it
    shared.fieldSolved = frontField.solveSheet(flash, reach, medium)
    if (shared.fieldSolved) sendFlash(frontField)
    return shared.fieldSolved
  }
  // A frame that is not shown keeps the field as the shown one would: it is solved again only past a step of its numbers, so
  // the one a later frame draws by hangs on the frames before it
  function holdFlash (grid: GridSettings) {
    if (grid.brightness > 0 && grid.front > 0 && grid.throat > 0) layFlash(grid, grid.frontSolve)
  }
  function sendFlash (solved: FrontField) {
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.flashDelay)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, FRONT_FIELD_RADII, solved.turn ? FRONT_FIELD_ROWS : FRONT_FIELD_ANGLES, gl.RED, gl.FLOAT, solved.delay)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }
  // The ring's energy as `shared.ringSent` holds it, onto its half of the merger's texture's last row: each bin's and the
  // step to the next one's, the last's to the first's (ringFedAt of composite_bodies.ts)
  function sendRing () {
    for (let bin = 0; bin < RING_BINS; bin++) {
      ringTexels[4 * bin] = shared.ringSent[bin] / 255
      ringTexels[4 * bin + 1] = (shared.ringSent[(bin + 1) % RING_BINS] - shared.ringSent[bin]) / 255
    }
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.mergerTable)
    gl.texSubImage2D(gl.TEXTURE_2D, 0, MERGER_RING_FROM, MERGER_RING_ROW, RING_BINS, 1, gl.RGBA, gl.FLOAT, ringTexels)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // The sheet is drawn over the frame, seen through its pose: it follows the scene camera's zoom and shake
  // and the letterbox, ripples with the gravitational wave and stops at the black hole's shadow, unless it
  // passes in front of the holes: nearer the camera than the nearer hole, `front` as a share of the main
  // hole's distance (0 = nothing is in front). The share of it behind the holes that Sheet Through Lens
  // takes is drawn instead into the layer of lines (`intoLayer`), at the layer's zoom and with no shake,
  // which the composite pass reads through the lens and lays the shadow over
  // Where the composite put a hole of the finished frame, seen at `x`, `y` by a camera at rest: the point, device pixels, and
  // how many device pixels a CSS pixel of its shadow is, into `holeAt`
  function seeHoleAt (c: CompositeSettings, x: number, y: number) {
    holeAt[0] = x
    holeAt[1] = y
    holeAt[2] = 1
    if (c.cameraMotion[3] > 0) motionPlace(c.cameraMotion, x, y, c.motionEye[0], c.motionEye[1], c.motionEye[2], holeAt)
    const zoom = Math.max(c.cameraZoom, 0.05)
    holeAt[0] = (c.zoomX + (holeAt[0] - c.shakeX - c.zoomX) * zoom) * ratio
    holeAt[1] = (c.zoomY + (holeAt[1] - c.shakeY - c.zoomY) * zoom) * ratio
    holeAt[2] *= zoom * ratio
  }
  const holeAt = new Float64Array(3)

  function drawGrid (grid: GridSettings, settings: CompositeSettings, front: number, intoLayer: boolean) {
    const u = gridUniforms
    const zoom = Math.max(settings.cameraZoom, 0.05)
    const lensed = Math.min(Math.max(grid.lensed, 0), 1)
    gl.useProgram(gridProgram)
    sendSheet(setSheetUniform, u, grid)
    setUniform1f(gl, u.front, front)
    setUniform1f(gl, u.body, grid.body * grid.throat)
    put4(gl, u.lines, 'cell', Math.max(grid.cell, 1), 'span', Math.max(grid.span, 1), 'anchor.x', grid.anchorX, 'anchor.y', grid.anchorY)
    put4(gl, u.sheet, 'width', grid.lineWidth, 'widen', grid.lineScale, 'fadeFrom', grid.fadeFrom, '', 0)
    // A spoke is half of a line through the hole
    const rings = Math.min(Math.floor(grid.rings), GRID_LINES_PER_SIDE)
    if (rings > 0) {
      layRings(ringTable, grid, rings)
      if (ringTable.version !== ringVersion) {
        ringVersion = ringTable.version
        gl.uniform4fv(ringAt, ringTable.radii)
      }
    }
    put4(gl, u.rings,
      'count', rings,
      'spokes', Math.min(Math.floor(grid.spokes / 2), GRID_LINES_PER_SIDE),
      'even', Math.min(Math.max(grid.ringSpacing, 0), 1),
      '', 0)
    // Whole no nearer than gone
    put2(gl, u.clearing, 'from', grid.clearFrom, 'to', Math.max(grid.clearTo, grid.clearFrom))
    // The sheet's light, in the screen's numbers, comes in brighter by the camera's own climb out of the holes'
    // wells, as all it sees (the share the lines are sent, u_seen)
    const seen = shiftLight(settings.cameraClimb, settings.particleBeam / SCREEN_GAMMA)
    const lit = grid.brightness * seen
    put4(gl, u.color,
      'light.r', settings.gridColor.r * lit,
      'light.g', settings.gridColor.g * lit,
      'light.b', settings.gridColor.b * lit,
      '', 1)
    // A light that reaches no farther than nothing sheds none, which keeps the shader off a division by zero
    const light = grid.lightReach > 0 ? Math.max(grid.light, 0) : 0
    put4(gl, u.glow, 'throat', Math.max(grid.throatGlow, 0), 'curve', Math.max(grid.throatCurve, 0.01), 'light', light, 'reach', grid.lightReach)
    setUniform3f(gl, u.lightColor, grid.lightColor.r * lit, grid.lightColor.g * lit, grid.lightColor.b * lit)
    // The flash running over the lines, its lengths from the main well's radii into the plane's units. Off,
    // the shader works none of it out and no field is solved
    let flash = grid.front > 0 && grid.throat > 0 ? grid.front : 0
    if (flash > 0 && !layFlash(grid, grid.frontSolve)) flash = 0
    put4(gl, u.flash, 'light', flash, 'at.x', grid.frontX, 'at.y', grid.frontY, 'run', grid.frontRun * grid.throat)
    if (flash > 0) {
      put4(gl, u.flashShape,
        'lead', grid.frontLead * grid.throat,
        'tail', grid.frontTail * grid.throat,
        'pulses', grid.frontPulses,
        'gap', grid.frontPulseGap * grid.throat)
      const turned = frontField !== null && frontField.turn !== 0
      put4(gl, u.flashField,
        'inner', frontField ? frontField.inner : 0,
        'perLog', (FRONT_FIELD_RADII - 1) / Math.max(frontField ? frontField.outer - frontField.inner : 1, 0.001),
        'perRadian', turned ? (FRONT_FIELD_ROWS - 1) / (2 * Math.PI) : (FRONT_FIELD_ANGLES - 1) / Math.PI,
        'turn', turned ? grid.spinSense : 0)
      const flashLit = flash * seen
      setUniform3f(gl, u.flashColor, grid.frontColor.r * flashLit, grid.frontColor.g * flashLit, grid.frontColor.b * flashLit)
      // The ghost in its own colour (Ghost Color), a cool white unless set, so it never reads as the warm light itself
      const ghost = grid.frontGhost * flash
      put4(gl, u.flashGhost,
        'colour.r', grid.frontGhostColor.r * ghost * seen,
        'colour.g', grid.frontGhostColor.g * ghost * seen,
        'colour.b', grid.frontGhostColor.b * ghost * seen,
        'on', ghost > 0 ? 1 : 0)
    }
    if (intoLayer) {
      sendMotion(gl, u, STILL, 0, 0, 1, 0)
      put2(gl, u.kept, 'behind', lensed, 'front', 0)
      put4(gl, u.lens, 'centre.x', own.layerZoomX, 'centre.y', own.layerZoomY, 'zoom', own.layerZoom, '', 0)
      setUniform2f(gl, u.jolt, 0, 0)
      put4(gl, u.shadow, 'centre.x', 0, 'centre.y', 0, 'radius', 0, '', 0)
      put4(gl, u.shadow2, 'centre.x', 0, 'centre.y', 0, 'radius', 0, '', 0)
      put2(gl, u.frame, 'height', height, 'letterbox', 0)
    } else {
      const eye = grid.motionEye
      sendMotion(gl, u, grid.motion, eye[0], eye[1], eye[2], 0)
      put2(gl, u.kept, 'behind', 1 - lensed, 'front', 1)
      put4(gl, u.lens, 'centre.x', settings.zoomX, 'centre.y', settings.zoomY, 'zoom', zoom, '', 0)
      setUniform2f(gl, u.jolt, settings.shakeX, settings.shakeY)
      seeHoleAt(settings, settings.holeX, settings.holeY)
      put4(gl, u.shadow, 'centre.x', holeAt[0], 'centre.y', holeAt[1], 'radius', drawnAtHole(settings) * holeAt[2], '', 0)
      seeHoleAt(settings, settings.companionX, settings.companionY)
      put4(gl, u.shadow2, 'centre.x', holeAt[0], 'centre.y', holeAt[1], 'radius', settings.companionRadius * holeAt[2], '', 0)
      put2(gl, u.frame, 'height', height, 'letterbox', settings.letterbox * ratio)
    }

    gl.enableVertexAttribArray(ATTRIBUTE_LOCATIONS.gridLine)
    // Brighter of the line and the frame, so crossings and the joints of a line do not add up
    gl.blendEquation(gl.MAX)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT, GRID_INSTANCE_COUNT)
    gl.blendEquation(gl.FUNC_ADD)
    gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.gridLine)
  }

  // The newborn go up and are carried through their past: all of it, or with `fieldPaced` a slice (scene.settle).
  // A past whose particles the field no longer holds goes
  function settle (frame: FrameInput) {
    if (frame.fieldBorn >= frame.fieldCount && field.past() === 0) return
    sendShadows(frame.composite)
    sendMergerTable(frame.composite)
    sendRayImage(frame.step.rayImage > 0)
    sendLightTime(frame.step.frontAway > 0)
    shapeCensus.use(frame.shape)
    field.settle(frame)
  }

  function render (frame: FrameInput, beside: SecondDrawn | null = null) {
    leftOut = 0
    // Whether or not this frame steps, so a step with no time in it (a film's first frame, the page's field
    // born into its own scene) finds them as the stream. A frame of no particles (drawIdle) leaves them be
    if (frame.fieldCount > 0) settle(frame)
    drawView(frame, true)
    if (beside) drawBeside(beside)
    else if (frame.updateScene) secondOn = false
  }

  // Takes the second view, made by the first call, at `asked` device pixels a CSS pixel, and as new where the frame before had none
  function takeSecond (asked: number) {
    second ??= makeView(field.createView(), system.createView)
    takeView(second)
    if (ratio !== asked || width !== Math.max(1, Math.round(cssWide * ratio)) || height !== Math.max(1, Math.round(cssHigh * ratio))) sizeView(asked)
    if (secondOn) return
    secondOn = true
    wipeScene()
    own.zoomLaid = false
    field.forgetPicture()
  }

  // The second view of the matter the first has just stepped, by its own frame, and over the first's picture the window of
  // it `beside` asks for. The first is left taken, the screen bound
  function drawBeside (beside: SecondDrawn) {
    takeSecond(beside.ratio)
    drawView(beside.frame, false)
    const picture = second?.picture
    const wide = width
    const high = height
    takeView(first)
    if (!beside.frame.present || !picture) return
    // Its window, whole device pixels of the screen, and as many of its picture's from the middle
    const { canvas } = gl
    const across = Math.min(Math.round(beside.width * canvas.width), wide)
    const down = Math.min(Math.round(beside.height * canvas.height), high)
    const left = Math.round(beside.x * canvas.width - across / 2)
    const bottom = Math.round((1 - beside.y) * canvas.height - down / 2)
    const x = (wide - across) >> 1
    const y = (high - down) >> 1
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, picture.framebuffer)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, null)
    gl.blitFramebuffer(x, y, x + across, y + down, left, bottom, left + across, bottom + down, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // The ring's energy, sent when it changed
  function feedRing (frame: FrameInput) {
    if (!frame.ringFed || sameBytes(shared.ringSent, frame.ringTexels)) return
    shared.ringSent.set(frame.ringTexels)
    sendRing()
  }

  // What a frame that draws nothing (matterAlone) leaves for the frames after it, as drawView leaves it: how much fade the
  // trails owe, so the next fade falls on the same frame, the stars' traces and the ring's energy
  function carryUndrawn (frame: FrameInput, leads: boolean) {
    const due = own.trailOwed + frame.fadeRate * frame.step.frameScale
    own.trailOwed = due > OWED_MOST ? 0 : due
    if (!leads) return
    if (frame.orbitCount > 0) keepRow(frame)
    else dropTraces()
    feedRing(frame)
  }

  // Draws the view taken: its picture of the field's step, its trails, its layers and its composite. The first steps the
  // field, keeps the stars' traces and is put on the screen; the second is finished into a picture of its own
  function drawView (frame: FrameInput, leads: boolean) {
    const parts = frameParts(frame)
    if (import.meta.env?.DEV && whole > 0 && expected) tellMissedParts(parts, frame.step.gates)
    // A film's first frame has no step in it, and its layers hold nothing yet: it lays its zoom too
    if (frame.updateScene || !own.zoomLaid) {
      own.zoomLaid = true
      // The particles and the orbits are drawn magnified, so a zoom shows them sharp. A camera that
      // pulls back (a zoom below 1) is left to the composite pass, which then reads a wider view
      own.fromZoom = own.layerZoom
      own.fromZoomX = own.layerZoomX
      own.fromZoomY = own.layerZoomY
      own.layerZoom = Math.max(frame.composite.cameraZoom, 1)
      own.layerZoomX = own.layerZoom > 1 ? frame.composite.zoomX : 0
      own.layerZoomY = own.layerZoom > 1 ? frame.composite.zoomY : 0
      // A camera in motion sees more than the picture holds, or another part of it (layMotionLens)
      const wide = frame.composite.motionLens
      if (wide[0] > 0) {
        own.layerZoom = wide[0]
        own.layerZoomX = wide[1]
        own.layerZoomY = wide[2]
      }
      const turned = own.layerZoom / own.fromZoom
      const shifted = Math.min(own.layerZoom, own.fromZoom) < 1
        ? Math.abs(own.layerZoomX * (1 - own.layerZoom) - own.fromZoomX * (1 - own.fromZoom)) + Math.abs(own.layerZoomY * (1 - own.layerZoom) - own.fromZoomY * (1 - own.fromZoom))
        : (Math.abs(own.layerZoomX - own.fromZoomX) + Math.abs(own.layerZoomY - own.fromZoomY)) * (Math.max(own.layerZoom, own.fromZoom) - 1)
      if (turned > frame.cutZoom || turned * frame.cutZoom < 1 || shifted > frame.cameraCutShift) {
        own.fromZoom = own.layerZoom
        own.fromZoomX = own.layerZoomX
        own.fromZoomY = own.layerZoomY
      }
    }
    if (frame.updateScene) {
      // The field is stepped on the graphics card, and what it left lights the photon ring
      sendShadows(frame.composite)
      sendMergerTable(frame.composite)
      sendRayImage(frame.step.rayImage > 0)
      sendLightTime(frame.step.frontAway > 0)
      if (leads) {
        shapeCensus.use(frame.shape)
        for (let row = 0; row < bodies.length; row++) if ((parts & BODY_ROWS[row].parts[0].bit) > 0) bodies[row].step?.(frame, whole > 0)
        field.step(frame)
      } else field.see(frame)
      field.lightRing(frame)
      own.ringLit = field.ringKept && frame.step.ringEnergy !== null
      if (frame.matterAlone) {
        carryUndrawn(frame, leads)
        holdFlash(frame.grid)
        return
      }
      gl.viewport(0, 0, width, height)
      drawSystem(frame, true)
      // The trails keep e^(-rate t) of their light over t 60 Hz frames, so this frame keeps that over its
      // share of one, every frame. The light a particle gave off over the frame has faded by its end by the
      // mean of that over the frame, (1 - kept) / (rate t), so the trails hold the same light at any frame
      // rate: light given off D a 60 Hz frame, the whole of it D / rate
      const rate = frame.fadeRate
      const lasted = frame.step.frameScale
      const kept = Math.exp(-rate * lasted)
      // This frame's fade joins what the trails owe, and once that passes a halving they take all of it
      const due = own.trailOwed + rate * lasted
      // With Camera Trails off a frame the camera moved in drops what the trails hold, laid where it saw it before, and
      // lays them whole as it sees them now (steady_trails.ts)
      // (the first view's alone: a film, which alone has a second, keeps its camera's trails)
      if (leads && !steady.ready(frame.steadyTrails, whole > 0)) leftOut++
      if (leads && steady.stretch) layHoleSpins(frame.step)
      const anew = leads && steady.step(field.count(), lasted, rate, frame.step, sidePose, systemView, field.bindMatter, field.bindPicture)
      const fades = anew || due > OWED_MOST
      own.trailOwed = fades ? 0 : due
      // The light the frame's strokes lay, carried at the share the trails now hold their light at: a trail drawn anew
      // takes its fade along its way
      const energy = frame.lightEnergy * (anew ? 1 : rate > 0 ? (1 - kept) / rate : lasted) * trailCarried(own.trailOwed)
      // While something can stand in front of the holes the strokes in front go into a layer of their own
      // for the frame and so into their own scene texture, faded and added with the scene's in one draw. It
      // fades toward black, the light it holds being added over the rest. A front that begins starts black; one
      // that ends (the hole gone or behind the camera) draws nothing more into it, and its trails fade on as the scene's do until the
      // brightest light the trails hold would be dark, when it is no longer read
      // A star system's bodies are laid under the layers in front, so with no hole every stroke goes there while one is drawn
      const inFront = frame.step.frontAway > 0 || system.shown
      own.frontSides = inFront
      if (inFront) {
        if (!frontScene.own.lit) openLayer(frontScene)
        own.frontLeft = 1
      } else if (frontScene.own.lit) {
        own.frontLeft *= kept
        if (own.frontLeft * TRAIL_MOST < TRAIL_DARK) frontScene.own.lit = false
      }
      // The frame's strokes into their layers, cleared for the frame, then into the trails with the fade:
      // src + dst * (1 - share) (fadeFragmentShaderSource), share and step 0 on a frame that owes on; half
      // floats are not clamped at 0
      gl.bindFramebuffer(gl.FRAMEBUFFER, system.shown ? system.strokes : frontScene.own.lit ? freshBoth : freshFramebuffer)
      gl.clearColor(FRESH_EMPTY, FRESH_EMPTY, FRESH_EMPTY, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      if (anew) drawSteady(frame, energy)
      else drawParticles(frame, energy)
      if (system.shown) system.wipeTrails()
      gl.bindFramebuffer(gl.FRAMEBUFFER, frontScene.own.lit ? sceneBoth : sceneFramebuffer)
      gl.useProgram(fadeProgram)
      put2(gl, fadeUniforms.fade, 'share', anew ? 1 : fades ? 1 - Math.exp(-due) : 0, 'step', fades && !anew ? FADE_FLOOR : 0)
      gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
      // The orbits' traces, the lattice and the flows share one layer of lines, and those in front of the
      // holes another
      const latticeShown = frame.lattice.brightness > 0
      own.flowsLaid = (parts & PART.flows) > 0 && frame.present
      // Sheet Through Lens draws the sheet behind the holes into the same layer
      const sheetLensed = frame.grid.brightness > 0 && frame.grid.lensed > 0
      const linesShown = latticeShown || own.flowsLaid || sheetLensed
      const anyLines = frame.orbitCount > 0 || linesShown
      if (leads && frame.orbitCount > 0) keepRow(frame)
      if (anyLines) {
        // Both layers start black, and one draw of each kind of line writes the two
        openLayer(lines)
        const target = system.shown ? system.lines : inFront ? linesBoth : lines.framebuffer
        if (inFront) {
          openLayer(frontLines)
          gl.bindFramebuffer(gl.FRAMEBUFFER, target)
        }
        const front = inFront ? 1 : 0
        if (system.shown) gl.enable(gl.DEPTH_TEST)
        if (frame.orbitCount > 0) drawOrbits(frame, front, target)
        if (latticeShown) drawLattice(frame.lattice, frame.composite.gridColor, front, frame.step)
        if (own.flowsLaid) drawFlows(frame, front, target)
        gl.disable(gl.DEPTH_TEST)
        if (sheetLensed) {
          // The sheet's program writes one target: the layer behind the holes alone
          if (inFront) gl.bindFramebuffer(gl.FRAMEBUFFER, lines.framebuffer)
          drawGrid(frame.grid, frame.composite, sheetFront(frame), true)
        }
      }
      own.sheetLaid = sheetLensed
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      if (own.flowsLaid && (parts & PART.disc) > 0) drawDiscMap(frame)
      // The last star gone, its traces go with it
      if (frame.orbitCount === 0) {
        if (!linesShown) clearLayer(lines)
        if (leads) dropTraces()
      }
      own.orbitsShown = anyLines
      own.frontLinesShown = inFront && anyLines
      if (!own.frontLinesShown) clearLayer(frontLines)

      if (leads) feedRing(frame)
    }
    // A frame that moves nothing and is shown after a resize draws the bodies' layer again
    if (!frame.updateScene && frame.present && !systemLaid) drawSystem(frame, false)
    // A flow is whole in the frame it is first asked for, a still one too: a frame that moves nothing and
    // is shown lays the flows into the layer of lines, over the orbits and the lattice if they are there
    if (!frame.updateScene && frame.present && !own.flowsLaid) {
      if ((parts & PART.flows) > 0) {
        // The sides are those of the last stepped frame
        const inFront = own.frontSides
        // A layer that holds nothing yet starts black, with the lattice in it
        const fresh = !lines.own.lit || (inFront && !frontLines.own.lit)
        if (!lines.own.lit) openLayer(lines)
        if (inFront && !frontLines.own.lit) openLayer(frontLines)
        const target = inFront && system.shown ? system.lines : inFront ? linesBoth : lines.framebuffer
        gl.bindFramebuffer(gl.FRAMEBUFFER, target)
        const front = inFront ? 1 : 0
        if (system.shown) gl.enable(gl.DEPTH_TEST)
        if (fresh && frame.lattice.brightness > 0) drawLattice(frame.lattice, frame.composite.gridColor, front, frame.step)
        drawFlows(frame, front, target)
        gl.disable(gl.DEPTH_TEST)
        gl.bindFramebuffer(gl.FRAMEBUFFER, null)
        if ((parts & PART.disc) > 0) drawDiscMap(frame)
        own.flowsLaid = true
        own.orbitsShown = true
        own.frontLinesShown = inFront
        if (fresh) own.sheetLaid = false
      }
    }
    // The sheet through the lens the same way, into the layer behind the holes
    if (!frame.updateScene && frame.present && !own.sheetLaid && frame.grid.brightness > 0 && frame.grid.lensed > 0) {
      if (!lines.own.lit) openLayer(lines)
      gl.bindFramebuffer(gl.FRAMEBUFFER, lines.framebuffer)
      drawGrid(frame.grid, frame.composite, sheetFront(frame), true)
      gl.bindFramebuffer(gl.FRAMEBUFFER, null)
      own.sheetLaid = true
      own.orbitsShown = true
    }
    if (!frame.present) {
      holdFlash(frame.grid)
      return
    }
    // A frame that blooms, is graded or takes a photograph's noise goes into a texture, the sheet with it, and the
    // finish pass lays it on the screen; any other goes straight there
    const bloomed = frame.bloom.strength > 0
    const finished = bloomed || frame.grade.on || frame.photo.on
    prepareEcho(frame.composite)
    drawBodies(frame, parts)
    prepareNebula(frame.composite, parts)
    // The screen itself, or the picture the last passes smooth or bring down to it (screen_pass.ts), or the second view's
    if (!leads) taken.picture = copyTarget(gl, taken.picture, width, height, gl.RGBA8)
    const shown = leads ? screenPass.target() : taken.picture?.framebuffer ?? null
    if (finished) {
      if (!finishSized) sizeFinish()
      gl.bindFramebuffer(gl.FRAMEBUFFER, finishFrameBuffer)
    } else {
      gl.bindFramebuffer(gl.FRAMEBUFFER, shown)
    }
    composite(frame.composite, frame.title, frame.background, !finished, finished ? finishFrameBuffer : shown)
    if (frame.grid.brightness > 0) drawGrid(frame.grid, frame.composite, sheetFront(frame), false)
    const photonsShown = (parts & PART.photons) > 0
    const beamsShown = (parts & PART.beams) > 0
    const ringShown = (parts & PART.fieldRing) > 0
    if (photonsShown || beamsShown || ringShown) {
      const c = frame.composite
      const zoom = Math.max(c.cameraZoom, 0.05)
      // The main hole's shadow where the composite pass put it, and the radii Hole Clearing clears, as drawGrid sends them
      seeHoleAt(c, c.holeX, c.holeY)
      const radius = drawnAtHole(c) * holeAt[2]
      photonShadow[0] = holeAt[0]
      photonShadow[1] = holeAt[1]
      photonShadow[2] = radius * frame.grid.clearFrom
      photonShadow[3] = radius * Math.max(frame.grid.clearTo, frame.grid.clearFrom)
      const front = sheetFront(frame)
      // Their light, in the screen's numbers, brighter by the camera's own climb, as the sheet's (drawGrid)
      const seen = shiftLight(c.cameraClimb, c.particleBeam / SCREEN_GAMMA)
      if (photonsShown) {
        if (photonDrawer === undefined && photonProgramReady()) photonDrawer = createPhotonDrawer(gl, photonTables, 0, undefined, false, takePhotonBuild())
        photonDrawer?.draw(frame.photons, frame.grid, c.zoomX, c.zoomY, zoom, c.shakeX, c.shakeY, width, height, ratio, photonShadow, front, seen)
      }
      if (beamsShown) {
        if (beamDrawer === undefined && photonProgramReady()) beamDrawer = createPhotonDrawer<BeamSettings>(gl, photonTables, 1, createBeamTrace(), false, takePhotonBuild())
        beamDrawer?.draw(frame.beams, frame.grid, c.zoomX, c.zoomY, zoom, c.shakeX, c.shakeY, width, height, ratio, photonShadow, front, seen)
      }
      if (ringShown) {
        if (ringDrawer === undefined && photonProgramReady()) ringDrawer = createPhotonDrawer<FieldRingSettings>(gl, photonTables, 2, traceFieldRing, true, takePhotonBuild())
        ringDrawer?.draw(frame.fieldRing, frame.grid, c.zoomX, c.zoomY, zoom, c.shakeX, c.shakeY, width, height, ratio, photonShadow, front, seen)
      }
    }
    // Sheet Marks over the frame and the sheet, a line behind the main hole hidden inside the body's outline
    if ((parts & PART.marks) > 0) {
      const c = frame.composite
      const zoom = Math.max(c.cameraZoom, 0.05)
      seeHoleAt(c, c.holeX, c.holeY)
      const radius = c.horizon * holeAt[2] * frame.marks.body
      marksBody[0] = holeAt[0]
      marksBody[1] = holeAt[1]
      marksBody[2] = radius
      marksBody[3] = radius
      if (marksDrawer === undefined) {
        // On the page the marks wait for nothing: drawn once the driver has their program
        const started = !marksBuild
        if (started) marksBuild = startMarksProgram(gl)
        if (whole || (!(started && marksBuild) && programDone(gl, marksBuild, parallelCompile))) {
          marksDrawer = createMarksDrawer(gl, marksBuild)
          marksBuild = null
        } else {
          leftOut++
        }
      }
      marksDrawer?.draw(frame.marks, frame.grid, c.zoomX, c.zoomY, zoom, c.shakeX, c.shakeY, width, height, ratio, marksBody, sheetFront(frame),
        shiftLight(c.cameraClimb, c.particleBeam / SCREEN_GAMMA))
    }
    if (finished) {
      const halo = bloomed ? bloom(frame.bloom) : 0
      finish(frame.bloom, halo, frame.photo, frame.grade, frame.composite, shown)
    }
    if (leads && shown && !screenPass.show(whole > 0)) leftOut++
  }

  // Gives the finished frame's texture the frame's size, and each level of the bloom half the size of the
  // one above it, rounded up: the bloom's texture made anew, its first mip level as wide and high as the deepest
  // level's size doubled up level by level, taking a level's own size where that is larger, so each mip level,
  // half the one above rounded down, holds its level whole
  function sizeFinish () {
    finishSized = true
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.frame)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null)
    let levelWidth = width
    let levelHeight = height
    for (const level of bloomLevels) {
      levelWidth = Math.max(Math.ceil(levelWidth / 2), 1)
      levelHeight = Math.max(Math.ceil(levelHeight / 2), 1)
      level.width = levelWidth
      level.height = levelHeight
    }
    let mipWidth = 0
    let mipHeight = 0
    for (let k = BLOOM_LEVELS - 1; k >= 0; k--) {
      mipWidth = Math.max(bloomLevels[k].width, 2 * mipWidth)
      mipHeight = Math.max(bloomLevels[k].height, 2 * mipHeight)
    }
    gl.deleteTexture(bloomTexture)
    bloomTexture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.bloom)
    gl.bindTexture(gl.TEXTURE_2D, bloomTexture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texStorage2D(gl.TEXTURE_2D, BLOOM_LEVELS, gl.RGBA16F, mipWidth, mipHeight)
    for (let k = 0; k < BLOOM_LEVELS; k++) {
      const level = bloomLevels[k]
      level.fillX = level.width / Math.max(mipWidth >> k, 1)
      level.fillY = level.height / Math.max(mipHeight >> k, 1)
      gl.bindFramebuffer(gl.FRAMEBUFFER, level.framebuffer)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, bloomTexture, k)
    }
    bloomRead(0)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  }

  // Points the bloom's texture at its level `k` alone, the level its samplers read: its base and top level, on
  // the active unit, which is to be `bloom`
  function bloomRead (k: number) {
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_BASE_LEVEL, k)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, k)
  }

  // The halo of the frame the composite pass and the sheet drew into the finished frame's texture: its light
  // above the threshold halved level by level, down as far as Bloom Reach asks, then each level added back
  // into the one above it at Bloom Tail's share, the first left for the finish pass to lay over the frame.
  // The reach is a share of the frame's height, so a 720p and a 4K frame of a film bloom alike: a level k
  // halvings down spreads its light some 2^(k+1) pixels, and the deepest level is weighed by how far into it
  // the reach goes, so the halo widens smoothly as Bloom Reach moves. Returns what the finish pass multiplies
  // the first level by: Bloom over the levels' summed weights, so Bloom alone sets how bright the halo is
  function bloom (settings: BloomSettings) {
    const depth = Math.min(Math.max(Math.log2(Math.max(settings.reach * height, 1)) - 1, 1), BLOOM_LEVELS)
    const count = Math.ceil(depth)
    const deepest = depth - (count - 1)
    const tail = Math.max(settings.tail, 0)
    // The levels' weights summed, which the halo is divided by, so Bloom alone sets how bright it is
    let total = 0
    let weight = 1
    for (let level = 0; level < count; level++) {
      total += level === count - 1 ? weight * deepest : weight
      weight *= tail
    }
    // Every pass but the way back up covers its target whole
    // The first level through the bright pass, from the frame; each after it halved from the one before
    gl.disable(gl.BLEND)
    gl.useProgram(bloomBrightProgram)
    let down: { texel: CachedUniform, target: CachedUniform } = bloomBrightUniforms
    const knee = Math.max(settings.knee, 0)
    put3(gl, bloomBrightUniforms.bright, 'threshold', settings.threshold, 'knee', knee, 'quarter', 1 / (4 * knee + 0.00001))
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.bloom)
    let sourceWidth = width
    let sourceHeight = height
    for (let level = 0; level < count; level++) {
      const target = bloomLevels[level]
      if (level === 1) {
        gl.useProgram(bloomDownProgram)
        down = bloomDownUniforms
      }
      if (level > 0) {
        const source = bloomLevels[level - 1]
        bloomRead(level - 1)
        setUniform2f(gl, bloomDownUniforms.fill, source.fillX, source.fillY)
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
      gl.viewport(0, 0, target.width, target.height)
      setUniform2f(gl, down.texel, 1 / sourceWidth, 1 / sourceHeight)
      setUniform2f(gl, down.target, target.width, target.height)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
      sourceWidth = target.width
      sourceHeight = target.height
    }
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.useProgram(bloomUpProgram)
    const up = bloomUpUniforms
    for (let level = count - 1; level > 0; level--) {
      const source = bloomLevels[level]
      const target = bloomLevels[level - 1]
      bloomRead(level)
      gl.bindFramebuffer(gl.FRAMEBUFFER, target.framebuffer)
      gl.viewport(0, 0, target.width, target.height)
      setUniform2f(gl, up.texel, 0.5 / source.width, 0.5 / source.height)
      setUniform2f(gl, up.fill, source.fillX, source.fillY)
      setUniform2f(gl, up.target, target.width, target.height)
      setUniform1f(gl, up.weight, level === count - 1 ? tail * deepest : tail)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    // The first level for the finish
    bloomRead(0)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    return settings.strength / total
  }

  // The finish pass (finishFragmentShaderSource): the finished frame into `shown`, the screen or the picture the last
  // passes put there (screen_pass.ts), with the bloom's halo
  // at `halo` of its first level (0 with no bloom, and that level is not read), graded while the grade is
  // on, grained, kneed and dithered as it is cut to 8 bits. Bloom Color is a colour of the screen's numbers, its light
  // to the gamma
  function finish (halo: BloomSettings, haloScale: number, photo: PhotoLaid, grade: GradeSettings, film: CompositeSettings, shown: WebGLFramebuffer | null) {
    const first = bloomLevels[0]
    gl.disable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, shown)
    gl.viewport(0, 0, width, height)
    // The finish with a photograph's noise and filters while there are any (finishPhotoFragmentShaderSource), with the
    // film's grain while there is grain (finishGrainFragmentShaderSource), so one with none works none of it out
    const grained = photo.on ? photoUniforms : film.filmGrain > 0 ? grainUniforms : null
    gl.useProgram(photo.on ? photoProgram : grained ? grainProgram : lastProgram)
    const u = grained ?? lastUniforms
    setUniform2f(gl, u.resolution, width, height)
    setUniform2f(gl, u.texel, 0.5 / first.width, 0.5 / first.height)
    setUniform2f(gl, u.fill, first.fillX, first.fillY)
    put4(gl, u.tint,
      'halo.r', halo.color.r ** SCREEN_GAMMA * haloScale,
      'halo.g', halo.color.g ** SCREEN_GAMMA * haloScale,
      'halo.b', halo.color.b ** SCREEN_GAMMA * haloScale,
      'on', haloScale > 0 ? 1 : 0)
    setUniform1f(gl, u.letterbox, film.letterbox * ratio)
    const knee = Math.min(film.filmKnee, 0.999)
    put3(gl, u.knee, 'level', knee, 'room', 1 - knee, 'rate', decayRate(1 - knee))
    // The film's grain, which the composite left to the finish, at the composite's second
    if (grained) {
      setUniform1f(gl, grained.filmGrain, film.filmGrain)
      setUniform1f(gl, grained.time, film.time)
    }
    if (photo.on) {
      put4(gl, photoUniforms.photo, 'full', photo.full, 'read', photo.read, 'seed.x', photo.seedX, 'seed.y', photo.seedY)
      put4(gl, photoUniforms.aside, 'red.x', photo.redX * ratio, 'red.y', photo.redY * ratio, 'blue.x', photo.blueX * ratio, 'blue.y', photo.blueY * ratio)
    }
    if (grade.on) {
      put4(gl, u.grade, 'on', 1, 'contrast', grade.contrast, 'pivot', Math.max(grade.pivot, 0.001), 'saturation', grade.saturation)
      setUniform3f(gl, u.gain, grade.gain.r, grade.gain.g, grade.gain.b)
      setUniform3f(gl, u.lift, grade.lift.r, grade.lift.g, grade.lift.b)
    } else {
      put4(gl, u.grade, 'on', 0, 'contrast', 1, 'pivot', 1, 'saturation', 1)
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.enable(gl.BLEND)
  }

  // The share of the main hole's distance the nearer hole stands at, which the sheet's pieces in front of
  // the holes are told by; the orbits are set at the former (0 = nothing is in front)
  // With nothing in front of the holes (no hole, or one behind the camera) but a planet, the sheet nearer its
  // camera than the planet's middle, outside it, still passes in front of it
  function sheetFront (frame: FrameInput) {
    const frontAway = frame.step.frontAway
    if (frontAway > 0 && frame.orbitDepth > 0) return frontAway / frame.orbitDepth
    return frame.grid.body > 0 ? 1 : 0
  }

  // A layer copied while it holds light: its target in the copy, made or kept at the frame's size, in the
  // layer's own format (the trails' half floats, or 8 bits)
  function keepLayer (held: CopyTarget | null, from: WebGLFramebuffer | null, layerWidth: number, layerHeight: number, format: number = gl.RGBA8) {
    const target = copyTarget(gl, held, layerWidth, layerHeight, format)
    copyPixels(gl, from, target.framebuffer, layerWidth, layerHeight)
    return target
  }
  function keepLit (held: CopyTarget | null, layer: Layer, format: number = gl.RGBA8) {
    if (layer.own.lit) return keepLayer(held, layer.framebuffer, width, height, format)
    dropTarget(gl, held)
    return null
  }
  const targetBytes = (target: CopyTarget | null) => target ? target.width * target.height * (target.format === gl.RGBA16F ? 8 : 4) : 0

  // The view taken, copied into `copy`
  function saveView (copy: ViewCopy, ...beside: object[]) {
    copy.width = width
    copy.height = height
    copy.ratio = ratio
    copy.own = copyState([own, ...beside])
    copy.scene = keepLayer(copy.scene, sceneFramebuffer, width, height, gl.RGBA16F)
    // The layers a later frame reads without drawing them again first: the trails in front of the holes while
    // lit, and the lines and the disc's map, which a frame that moves nothing shows as the last step left them.
    // A copy holds a layer's target while the layer is lit, and none while it is not
    copy.front = keepLit(copy.front, frontScene, gl.RGBA16F)
    copy.lines = keepLit(copy.lines, lines)
    copy.frontLines = keepLit(copy.frontLines, frontLines)
    copy.discKept = discSized
    if (discSized) copy.disc = keepLayer(copy.disc, discFramebuffer, DISC_CROSSINGS * DISC_MAP_SIZE, DISC_MAP_SIZE)
  }
  const viewBytes = (copy: ViewCopy) =>
    targetBytes(copy.scene) + targetBytes(copy.front) + targetBytes(copy.lines) + targetBytes(copy.frontLines) + targetBytes(copy.disc) + (copy.own?.bytes ?? 0)

  function save (into: RendererCopy | null): RendererCopy {
    const copy: RendererCopy = into ?? { ...createViewCopy(), second: null, field: null, traces: null, traceRoom: 0, bodies: [], bytes: 0 }
    saveView(copy, shared)
    if (secondOn && second) {
      takeView(second)
      saveView(copy.second ??= createViewCopy())
      takeView(first)
    } else if (copy.second) {
      dropView(copy.second)
      copy.second = null
    }
    copy.field = field.save(copy.field, secondOn && second ? second.field : null)
    copy.bodies = bodies.map((body, row) => body.save?.(copy.bodies[row] ?? null) ?? null)
    copy.traceRoom = shared.rowCount > 0 ? shared.traceRoom : 0
    if (copy.traceRoom > 0) {
      copy.traces = copyBuffer(gl, copy.traces, copy.traceRoom * STRETCH_STRIDE)
      copyBytes(gl, traceBuffer, copy.traces.buffer, copy.traceRoom * STRETCH_STRIDE)
    }
    copy.bytes = viewBytes(copy) + (copy.second ? viewBytes(copy.second) : 0) + (copy.field.records?.bytes ?? 0) +
      (copy.field.pictures?.bytes ?? 0) + (copy.field.second?.pictures?.bytes ?? 0) + (copy.field.ring ? RING_BINS * 2 * 2 : 0) + (copy.traces?.bytes ?? 0)
    return copy
  }

  // Whether a view's copy fits the view taken: not one from before a resize. A layer or the disc's map the view has not
  // opened at this size, as in a scene just made, is opened for it
  function fits (copy: ViewCopy) {
    if (copy.width !== width || copy.height !== height || !copy.own || (copy.discKept && !copy.disc)) return false
    if (copy.front && !frontScene.sized) openLayer(frontScene)
    if (copy.lines && !lines.sized) openLayer(lines)
    if (copy.frontLines && !frontLines.sized) openLayer(frontLines)
    if (copy.discKept && !discSized) sizeDiscMap()
    return true
  }

  // Everything the frames carried of the view taken, its layers' lit with it
  function loadView (copy: ViewCopy) {
    if (!copy.own) return
    putState(copy.own)
    if (copy.scene) copyPixels(gl, copy.scene.framebuffer, sceneFramebuffer, width, height)
    else {
      // A file's copy without its layers (LAID_AGAIN): black, the fade owed as it was, so the next falls on the same frame
      const owed = own.trailOwed
      wipeScene()
      own.lines.lit = own.frontLines.lit = own.flowsLaid = own.frontLinesShown = false
      own.trailOwed = owed
    }
    if (copy.front) copyPixels(gl, copy.front.framebuffer, frontScene.framebuffer, width, height)
    if (copy.lines) copyPixels(gl, copy.lines.framebuffer, lines.framebuffer, width, height)
    if (copy.frontLines) copyPixels(gl, copy.frontLines.framebuffer, frontLines.framebuffer, width, height)
    if (copy.discKept && copy.disc) {
      copyPixels(gl, copy.disc.framebuffer, discFramebuffer, DISC_CROSSINGS * DISC_MAP_SIZE, DISC_MAP_SIZE)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.discMap)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    }
  }

  function load (copy: RendererCopy) {
    if (!copy.field || !fits(copy)) return false
    if (copy.second && !second) return false
    if (copy.second && second) {
      takeView(second)
      // As fine as it was
      if (ratio !== copy.second.ratio || width !== copy.second.width || height !== copy.second.height) sizeView(copy.second.ratio)
      const stands = fits(copy.second)
      if (stands) loadView(copy.second)
      takeView(first)
      if (!stands) return false
    }
    secondOn = copy.second !== null
    loadView(copy)
    steady.forget()
    field.load(copy.field)
    for (let row = 0; row < bodies.length; row++) bodies[row].load?.(copy.bodies[row])
    // The ring's buffer as large as the room put back, which a copy with no trace kept says too: a buffer made
    // smaller since (growTraces after an earlier load) would take its rows past its end
    if (shared.traceRoom > traceMade) {
      gl.deleteBuffer(traceBuffer)
      traceBuffer = gl.createBuffer()
      gl.bindBuffer(gl.ARRAY_BUFFER, traceBuffer)
      gl.bufferData(gl.ARRAY_BUFFER, shared.traceRoom * STRETCH_STRIDE, gl.DYNAMIC_DRAW)
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      traceMade = shared.traceRoom
    }
    if (copy.traceRoom > 0 && copy.traces) copyBytes(gl, copy.traces.buffer, traceBuffer, copy.traceRoom * STRETCH_STRIDE)
    recordsHeld = false
    // The tables the card holds of `own`'s keys, worked out again from them as the frames that laid them did: the
    // ring's energy, the echo's two tables and the flash's delay field
    sendRing()
    if (!Number.isNaN(shared.echoHeld[0])) traceStill(shared.echoHeld)
    if (!Number.isNaN(shared.sheetTraced[0])) traceSheet(shared.sheetTraced, shared.echoSheetPass)
    if (shared.fieldSolved) {
      if (!frontField) frontField = createFrontField()
      if (frontField.solveSheet(shared.fieldFlash, shared.fieldReach, shared.fieldMedium)) sendFlash(frontField)
    }
    // What was sent up by a version is sent again: in another stretch of the film one version may stand for
    // another outline or table
    forgetSent()
    photonDrawer?.forget()
    beamDrawer?.forget()
    ringDrawer?.forget()
    marksDrawer?.forget()
    return true
  }

  function layAgain (frame: FrameInput, beside: FrameInput | null = null) {
    sendShadows(frame.composite)
    drawSystem(frame, false)
    if (!beside || !secondOn || !second) return
    takeView(second)
    sendShadows(beside.composite)
    drawSystem(beside, false)
    takeView(first)
  }

  function dropView (copy: ViewCopy) {
    for (const target of [copy.scene, copy.front, copy.lines, copy.frontLines, copy.disc]) dropTarget(gl, target)
    copy.scene = copy.front = copy.lines = copy.frontLines = copy.disc = null
  }
  function drop (copy: RendererCopy) {
    dropView(copy)
    if (copy.second) dropView(copy.second)
    copy.second = null
    if (copy.field) field.drop(copy.field)
    copy.field = null
    for (let row = 0; row < bodies.length; row++) bodies[row].drop?.(copy.bodies[row])
    copy.bodies = []
    if (copy.traces) gl.deleteBuffer(copy.traces.buffer)
    copy.traces = null
    copy.bytes = 0
  }

  // The mean light of a patch of the trails (readLight in ParticleRenderer). The scene texture's rows run
  // from the top of the frame, as the composite pass reads them
  function readLight (x: number, y: number, w: number, h: number): TrailLight {
    const left = Math.max(0, Math.min(Math.round(x), width - 1))
    const top = Math.max(0, Math.min(Math.round(y), height - 1))
    const across = Math.max(1, Math.min(Math.round(w), width - left))
    const down = Math.max(1, Math.min(Math.round(h), height - top))
    const floats = new Float32Array(across * down * 4)
    // What they hold is their light carried at a share of it (trailCarried)
    const carried = trailCarried(own.trailOwed)
    const mean = (framebuffer: WebGLFramebuffer | null) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
      gl.readPixels(left, top, across, down, gl.RGBA, gl.FLOAT, floats)
      let sum = 0
      for (let i = 0; i < floats.length; i += 4) sum += floats[i] + floats[i + 1] + floats[i + 2]
      return sum / (3 * across * down * carried)
    }
    const behind = mean(sceneFramebuffer)
    const front = frontScene.own.lit ? mean(frontScene.framebuffer) : 0
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return { behind, front }
  }

  // The brightest light the trails hold (brightest in ParticleRenderer): a pass takes the most of each block of
  // BRIGHTEST_BLOCK device pixels a side into a target of half floats that many times smaller each way, which
  // holds a half float's most exactly, and the most of it is read back: 8 160 pixels at 1080p. Its program is
  // started by prepare or the first ask and waited for by nothing: until the driver has it, and where the
  // driver cannot be asked how a compile goes (no KHR_parallel_shader_compile), there is no answer
  const parallel = parallelCompile
  let brightestBuild: ProgramBuild | null = null
  let brightestProgram: WebGLProgram | null = null
  let brightestFront: CachedUniform | null = null
  let brightestStarted = false
  let brightestTarget: CopyTarget | null = null
  let brightestFloats = new Float32Array(0)
  function startBrightest () {
    if (brightestStarted || !parallel) return
    brightestStarted = true
    brightestBuild = startProgram(gl, fadeVertexShaderSource, brightestFragmentShaderSource, position)
  }
  function brightestReady () {
    if (brightestProgram || !brightestBuild) return brightestProgram
    if (!parallel || !programDone(gl, brightestBuild, parallel)) return null
    brightestProgram = finishProgram(gl, brightestBuild)
    brightestBuild = null
    if (!brightestProgram) return null
    gl.useProgram(brightestProgram)
    gl.uniform1i(gl.getUniformLocation(brightestProgram, 'u_behind'), TEXTURE_UNITS.scene)
    gl.uniform1i(gl.getUniformLocation(brightestProgram, 'u_before'), TEXTURE_UNITS.frontScene)
    brightestFront = getUniform(gl, brightestProgram, 'u_beforeLit')
    return brightestProgram
  }
  function brightest (): number | null {
    startBrightest()
    const program = brightestReady()
    if (!program) return null
    const across = Math.ceil(width / BRIGHTEST_BLOCK)
    const down = Math.ceil(height / BRIGHTEST_BLOCK)
    brightestTarget = copyTarget(gl, brightestTarget, across, down, gl.RGBA16F)
    if (brightestFloats.length !== across * down * 4) brightestFloats = new Float32Array(across * down * 4)
    gl.bindFramebuffer(gl.FRAMEBUFFER, brightestTarget.framebuffer)
    gl.viewport(0, 0, across, down)
    gl.disable(gl.BLEND)
    gl.useProgram(program)
    if (brightestFront) setUniform1f(gl, brightestFront, frontScene.own.lit ? 1 : 0)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    gl.readPixels(0, 0, across, down, gl.RGBA, gl.FLOAT, brightestFloats)
    gl.enable(gl.BLEND)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, width, height)
    let most = 0
    for (let index = 0; index < brightestFloats.length; index += 4) most = Math.max(most, brightestFloats[index])
    // What they hold is their light carried at a share of it (trailCarried)
    return most / trailCarried(own.trailOwed)
  }

  // A view's textures and framebuffers, the field's and the system's their own to let go
  function dropWhole (view: View) {
    for (const framebuffer of [
      view.sceneFramebuffer, view.sceneBoth, view.linesBoth, view.freshFramebuffer, view.freshBoth, view.discFramebuffer, view.echoGridFramebuffer, view.finishFrameBuffer,
      ...view.bloomLevels.map(level => level.framebuffer), view.lines.framebuffer, view.frontScene.framebuffer, view.frontLines.framebuffer
    ]) gl.deleteFramebuffer(framebuffer)
    for (const texture of [
      view.sceneTexture, view.freshTexture, view.freshFrontTexture, view.discMap, view.echoGridTexture, view.finishFrame, view.bloomTexture, view.lines.texture,
      view.frontScene.texture, view.frontLines.texture
    ]) gl.deleteTexture(texture)
    view.layers.dispose()
    dropTarget(gl, view.picture)
  }

  function dispose () {
    photonDrawer?.dispose()
    beamDrawer?.dispose()
    ringDrawer?.dispose()
    photonTables.dispose()
    for (const location of INSTANCED_ATTRIBUTES) gl.vertexAttribDivisor(location, 0)
    gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.secondLight, 0)
    gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.heat, 0)
    gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.orbitFrame, 0)
    gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.gridLine, 0)
    gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.latticeLine, 0)
    gl.vertexAttribDivisor(ATTRIBUTE_LOCATIONS.flowSeed, 0)
    gl.disableVertexAttribArray(ATTRIBUTE_LOCATIONS.position)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    // The bloom's texture is made anew as it is sized
    taken.bloomTexture = bloomTexture
    for (const view of second ? [first, second] : [first]) dropWhole(view)
    gl.deleteFramebuffer(echoTableFramebuffer)
    gl.deleteTexture(echoTableTexture)
    gl.deleteTexture(gasLight)
    pairPass?.dispose()
    gl.deleteFramebuffer(echoSheetFramebuffer)
    gl.deleteTexture(echoSheetTexture)
    gl.deleteRenderbuffer(echoSheetDepth)
    gl.deleteBuffer(echoFrontBuffer)
    gl.deleteTransformFeedback(echoFrontFeedback)
    gl.deleteVertexArray(echoFrontArray)
    screenPass.dispose()
    gl.deleteTexture(titleTexture)
    gl.deleteTexture(planetTexture)
    gl.deleteTexture(shadowTexture)
    gl.deleteTexture(rayTexture)
    gl.deleteTexture(mergerTexture)
    gl.deleteTexture(flashTexture)
    gl.deleteBuffer(quadBuffer)
    field.dispose()
    shapeCensus.dispose()
    gl.deleteBuffer(traceBuffer)
    gl.deleteBuffer(gridBuffer)
    gl.deleteBuffer(latticeBuffer)
    gl.deleteBuffer(flowSeedBuffer)
    gl.deleteBuffer(flowCornerBuffer)
    gl.deleteBuffer(flowIndexBuffer)
    gl.deleteBuffer(flowCutBuffer)
    for (const buffer of flowSumBuffers) gl.deleteBuffer(buffer)
    gl.deleteTransformFeedback(flowCutFeedback)
    gl.deleteVertexArray(flowScanArray)
    gl.deleteVertexArray(flowLookupArray)
    gl.deleteFramebuffer(flowLookupFramebuffer)
    gl.deleteTexture(flowLookupTexture)
    gl.deleteBuffer(stretchIndexBuffer)
    for (const program of programs) gl.deleteProgram(program)
    for (let variant = 1; variant < VARIANTS; variant++) {
      const program = variantPrograms[variant]
      if (program) gl.deleteProgram(program)
      dropProgram(gl, variantBuilds[variant])
    }
    for (const build of photonBuilds) dropProgram(gl, build)
    if (orbitFramedProgram) gl.deleteProgram(orbitFramedProgram)
    dropProgram(gl, orbitFramedBuild)
    for (const { program, build } of flowPrograms) {
      if (program) gl.deleteProgram(program)
      dropProgram(gl, build)
    }
    nebulaMaps?.dispose()
    for (const body of bodies) body.dispose()
    system.dispose()
    steady.dispose()
    for (const cube of nebulaCubes) gl.deleteTexture(cube)
    dropProgram(gl, nebulaBuilds?.reach ?? null)
    dropProgram(gl, nebulaBuilds?.sky ?? null)
    if (echoTableProgram) gl.deleteProgram(echoTableProgram)
    dropProgram(gl, echoTableBuild)
    for (let pass = 0; pass < 2; pass++) {
      const program = echoSheetPrograms[pass]
      if (program) gl.deleteProgram(program)
      dropProgram(gl, echoSheetBuilds[pass])
    }
    if (echoFrontMarchProgram) gl.deleteProgram(echoFrontMarchProgram)
    dropProgram(gl, echoFrontMarchBuild)
    if (echoFrontScatterProgram) gl.deleteProgram(echoFrontScatterProgram)
    dropProgram(gl, echoFrontScatterBuild)
    marksDrawer?.dispose()
    dropProgram(gl, marksBuild)
    dropProgram(gl, brightestBuild)
    if (brightestProgram) gl.deleteProgram(brightestProgram)
    dropTarget(gl, brightestTarget)
  }

  return { resize, setSmooth: screenPass.setSmooth, setSmaaTables: screenPass.setTables, setTitle, setPlanetMap, setEarth, clearScene, render, settle, prepare, compiling: () => leftOut + field.leftOut(), waiting, expect, drawWhole, save, load, layAgain, openSecond: (asked: number) => { takeSecond(asked); takeView(first) }, drop, fieldStands: field.stands, fieldComing: field.coming, readField: field.read, readLight, brightest, fieldPast: field.past, fieldPastSpan: field.pastSpan, fieldPlaceSpent: field.placeSpent, dispose }
}
