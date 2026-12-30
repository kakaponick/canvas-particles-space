// The particle field on the graphics card: the two buffers its particles live in, the pass that steps them
// from one into the other, the pass that draws a camera's picture of the step from both (the step's two programs,
// field_step.ts), the pass that adds what they leave to the photon ring's light, and the passes that count the field before a step for what the step reads of it: the map of the gas of matter in
// orbit, and what a step may claim for the show (FieldClaims: the census of a shape that gathers, shape_census.ts).
// The step's text and the claims are handed in by the renderer, which joins the laws and the show: this module
// reads the step's parts, never its join.
// Its GL objects are made by createFieldFeedback, which the renderer calls, so a restored context builds
// them again with the rest.
// The scene still makes a particle when the field grows, with its own random generator (spawnParticle);
// those newborns go up once (`fieldBorn`), and the step carries them through their past before their first
// frame (`settle`, settleSteps in particle_simulation.ts), all of it at once or a slice a frame, in draws of
// many steps each. After that a particle is the card's: no frame reads anything of it back, and only
// scene.measure, asked on demand, does (`read`).
import { TEXTURE_UNITS } from './texture_units'
import { ATTRIBUTE_LOCATIONS, askCompiled, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { RING_BINS } from './ring_energy'
import { POSE_SLOTS, cameraPose } from './camera_pose'
import { sendSheet } from './space_grid'
import { SETTLE_SCALE, bornSpeed, type PaletteSampler, type ParticleField, type StepSettings } from './particle_simulation'
import { fallLaid, fallSpent, layFall, placeNewborn, prepareFall } from './newborn_fall'
import { SWIRL_NODES, layStream, laySwirl, placeStream, placeSwirl, prepareStream, prepareSwirl, streamKept, streamPasses, streamRinged, streamSpan, streamToLay, swirlLaid, swirlSpent } from './newborn_swirl'
import { ORBIT_PLACED, orbitKind, orbitSpent, ownOrbit, ownSheet, placeOrbit, placeSheet, sheetKind } from './orbit_age'
import {
  COLOR_KEPT, FIELD_AGE_FLOAT, FIELD_COLOR_OFFSET, FIELD_DRIFT_OFFSET, FIELD_FLOATS, FIELD_LOOK_OFFSET, FIELD_STRIDE, FIELD_TOLD_OFFSET, FIELD_VARYINGS, GROWN,
  PICTURE_DEPOSIT_OFFSET, PICTURE_HEAT_OFFSET, PICTURE_LEFT_AT_OFFSET, PICTURE_LIGHT_LEFT_OFFSET, PICTURE_SECOND_LEFT_AT_OFFSET, PICTURE_SECOND_LIGHT_OFFSET, PICTURE_SECOND_OFFSET, PICTURE_SEGMENT_OFFSET, PICTURE_STRIDE,
  PICTURE_STYLE_OFFSET, PICTURE_VARYINGS, STREAM_WAITS, fieldStepFragmentShaderSource
} from './step_record'
import { STEP_VECTOR_COUNT, fillStepNumbers, flightStepNumbers, settleStepNumbers } from './step_numbers'
import { FIELD_PALETTE, PALETTE_SIZE_FLOATS, fillPalette, fillPaletteSize } from './step_birth'
import { GAS_FLOATS, GAS_SIDE, fillGas, gasCensusFragmentShaderSource, gasCensusVertexShaderSource, gasMeansFragmentShaderSource } from './step_gas'
import { ringDepositFragmentShaderSource, ringDepositVertexShaderSource } from './step_ring'
import { RIDE_FLOATS, fillRide } from './step_sheet'
import { createStepSystem, settleStepSystem } from './step_system_rows'
import { STREAMS, streamWord } from './step_chance'
import { STEP_NONE, STEP_VARIANTS, popCount } from './step_gates'

// A texture of the scene's copy and the frame buffer it is copied through, made on the unit `make`, and its size
export interface CopyTarget {
  texture: WebGLTexture | null
  framebuffer: WebGLFramebuffer | null
  width: number
  height: number
  format: number
}

// A target `width` x `height` in `format`: the one given when it has that size, or a new one in its place
export function copyTarget (gl: WebGL2RenderingContext, held: CopyTarget | null, width: number, height: number, format: number): CopyTarget {
  if (held && held.width === width && held.height === height && held.format === format) return held
  dropTarget(gl, held)
  const texture = gl.createTexture()
  // made on the unit kept for making textures no shader reads, which no sampler points at, and left empty
  // (TEXTURE_UNITS)
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.make)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, 1, format, width, height)
  gl.bindTexture(gl.TEXTURE_2D, null)
  gl.activeTexture(gl.TEXTURE0)
  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { texture, framebuffer, width, height, format }
}

export function dropTarget (gl: WebGL2RenderingContext, target: CopyTarget | null) {
  if (!target) return
  gl.deleteFramebuffer(target.framebuffer)
  gl.deleteTexture(target.texture)
}

// Copies the whole of what frame buffer `from` holds into `to`, both `width` x `height` of one format, and
// leaves no frame buffer bound
export function copyPixels (gl: WebGL2RenderingContext, from: WebGLFramebuffer | null, to: WebGLFramebuffer | null, width: number, height: number) {
  gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from)
  gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, to)
  gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}

// Copies `bytes` bytes from the front of buffer `from` to the front of `to`
export function copyBytes (gl: WebGL2RenderingContext, from: WebGLBuffer | null, to: WebGLBuffer | null, bytes: number) {
  if (bytes <= 0) return
  gl.bindBuffer(gl.COPY_READ_BUFFER, from)
  gl.bindBuffer(gl.COPY_WRITE_BUFFER, to)
  gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.COPY_WRITE_BUFFER, 0, 0, bytes)
  gl.bindBuffer(gl.COPY_READ_BUFFER, null)
  gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
}

// A buffer the card alone writes and reads (a transform feedback's, a copy's) is hinted STATIC_COPY, whose memory is the
// card's: hinted DYNAMIC_COPY it lay in the machine's under Vulkan (ANGLE's GetPreferredMemoryType), and every step read
// and wrote each particle's record over the bus (a still of the defaults 2.3 s against 0.55, RTX 3070). Direct3D 11 takes
// the two hints for one
//
// A buffer of at least `bytes` bytes for a copy: the one given when it is large enough, or a new one
export function copyBuffer (gl: WebGL2RenderingContext, held: { buffer: WebGLBuffer | null, bytes: number } | null, bytes: number) {
  if (held && held.bytes >= bytes) return held
  if (held) gl.deleteBuffer(held.buffer)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.COPY_WRITE_BUFFER, buffer)
  gl.bufferData(gl.COPY_WRITE_BUFFER, Math.max(bytes, 4), gl.STATIC_COPY)
  gl.bindBuffer(gl.COPY_WRITE_BUFFER, null)
  return { buffer, bytes: Math.max(bytes, 4) }
}

// What a second view keeps of the field between two steps, copied: its picture's records, its ring's light and the particles
// from which on it has seen none
export interface PictureCopy {
  pictures: { buffer: WebGLBuffer | null, bytes: number } | null
  ring: CopyTarget | null
  seenTo: number
}

// What the card holds of the field between two steps, copied: every particle's record, the picture's and the rings' light;
// and what the step carries from the step before, the share a shape held and its morph then, and the flight
// the records last flew at with those made since
export interface FieldCopy {
  records: { buffer: WebGLBuffer | null, bytes: number } | null
  pictures: { buffer: WebGLBuffer | null, bytes: number } | null
  held: number
  ring: CopyTarget | null
  // What the claims carry from one step to the next (FieldClaims.save)
  claims: number[]
  flown: number
  newbornFrom: number
  newbornFlight: number
  // The particles from here on no picture has seen yet
  seenTo: number
  // The same of the second view, null while there is none (PictureCopy)
  second: PictureCopy | null
  // Whether the field's last step stood a pair still
  pairStood: boolean
}

// What a frame says about the field
export interface FieldInput {
  // The particles as they are born, and how many the field holds now. Those from `fieldBorn` on are newborn
  // and not yet on the card; the renderer sends them up, carries them through their past by `fieldSettle`
  // steps of SETTLE_SCALE frames (settleSteps) and moves `fieldBorn` past them. With `fieldPaced` a frame
  // carries them a slice of it, as much as the card does between two frames (scene.settle); otherwise the
  // whole of what is left
  field: ParticleField
  fieldCount: number
  fieldBorn: number
  fieldSettle: number
  fieldPaced: boolean
  // Where every newborn falls from rest toward one hole, the steps of their past the main thread carries them
  // through instead, by the fall itself (newborn_fall.ts), before they go up; under Orbital Force with no flight
  // above 0 where it places them in the stream's state (newborn_swirl.ts). `fieldSettle` is then 0
  fieldPlaced: number
  // Under Orbital Force with no flight where no meridian plane holds (streamKind in newborn_swirl.ts gave
  // STREAM_REDRAWN): the card carries the stream's state itself, in passes whose steps and number the far end's
  // births give once laid, and `fieldSettle` becomes theirs as the past begins
  fieldRedrawn: boolean
  // Where matter in orbit is placed at its age on the main thread (orbitKind in orbit_age.ts gave
  // ORBIT_PLACED), each of its newborn goes up so, by placeOrbit
  fieldOrbitPlaced: boolean
  // The same for the sheet's matter (sheetKind), each of its newborn placed by placeSheet
  fieldSheetPlaced: boolean
  // The most work a paced frame (`fieldPaced`) may spend placing newborn on the main thread, in the law's
  // evaluations (orbitSpent in orbit_age.ts, SEND_WORK a newborn besides): whoever calls settle sizes it to a
  // slice of its frame by its own clock, which the scene does not read
  fieldWork: number
  // How long the caller's last paced frame took, by its own clock (the page's frames, ms), which a slice of the
  // past the card held a frame past PAST_GAP_MOST sizes the next by (paceReady); 0 where there is no clock (a
  // film's render)
  fieldGap: number
  // Whether the classes' kinds are still being worked out (orbitKind, sheetKind, ORBIT_PENDING): the newborn
  // wait to go up until they are
  fieldPending: boolean
  // The scene's seed and how many steps the field has made since it was last made anew: together they are
  // where this step's random numbers come from
  fieldSeed: number
  fieldTick: number
  // What a particle born on the card is made from
  palette: PaletteSampler
  spawnRadius: number
  speedVariance: number
  // The step's numbers, the sheet Particles on Sheet lays them on among them
  step: StepSettings
  // The photon ring's light from the field: radians its pattern has turned, the share of it a step keeps,
  // and whether it is to be put out first
  ringTurned: number
  ringKeep: number
  ringClear: boolean
}

// One camera's view of the field: its picture's two records' buffers, written in turn by the steps that are seen, the array
// the ring's pass reads of each, the arrays its program reads, by which of the matter's buffers holds the step's end and
// which of its own the picture before, and the rings' light from the field as this camera sees it. No picture has seen the
// particles from `seenTo` on: newborn sent up with no past to run since the last step, or all of them in a view begun
export interface FieldView {
  buffers: [WebGLBuffer | null, WebGLBuffer | null]
  current: number
  deposits: [WebGLVertexArrayObject | null, WebGLVertexArrayObject | null]
  arrays: (WebGLVertexArrayObject | null)[]
  seenTo: number
  ringTexture: WebGLTexture | null
  ringFramebuffer: WebGLFramebuffer | null
}

export interface FieldFeedback {
  // Whether a field of these gates (step_gates.ts) can be stepped now; its program is started where it is not
  stands: (gates: number) => boolean
  // Whether it cannot yet, and will once the driver has its program: not where that one does not build
  coming: (gates: number) => boolean
  // Sends the newborn up and carries them through their past, whether or not the frame steps: all that is
  // left of it, or with `fieldPaced` a slice. Nothing of it is drawn. Leaves the frame buffer unbound and
  // the viewport for the caller to set
  settle: (input: FieldInput) => void
  // The steps of a past begun that are still to run, and its steps in all; 0 while none is under way. While
  // newborn are being placed before it, the steps it will take, one at least
  past: () => number
  pastSpan: () => number
  // The work the last settle or step spent placing newborn on the main thread, in the units of `fieldWork`
  placeSpent: () => number
  // Sends the newborn and carries them through all of their past that is left, and steps every particle once
  step: (input: FieldInput) => void
  // The step's variants (step_gates.ts): whether the last step ran on one that leaves out a law its settings turn on,
  // its own still compiling (1, else 0); every step from now on drawn whole, a step then waiting for its own variant
  // and a past for its own program; the variants `steps` and `pasts` name started, the frame's and the past's, and how many
  // of those the driver still compiles (a film's render asks until 0 for every variant its frames take)
  leftOut: () => number
  drawWhole: () => void
  waiting: (steps: readonly number[], pasts: readonly number[]) => number
  // Another view of the field, its picture's records and its ring's light its own; and has every call from here on that
  // draws, binds or lights by a picture mean that view (docs/render.md, "A second view"). The step sees by the first
  createView: () => FieldView
  take: (view: FieldView) => void
  first: FieldView
  // Draws the picture the view taken has of the step just made, by `input`: that step's numbers, with this view's camera
  see: (input: FieldInput) => void
  // The view taken starts anew: its next picture solves every light time afresh
  forgetPicture: () => void
  // Adds what the step's particles left to the ring's light and lets the rest fade. Leaves the frame buffer
  // and the viewport for the caller to set
  lightRing: (input: FieldInput) => void
  // Whether the ring's light from the field can be kept on this card at all
  ringKept: boolean
  // How many strokes the last step wrote, and the instanced attributes pointed at them: the strokes, or their
  // second images (the stroke's segment, its own light, and the particle's style and colour), and where each particle
  // stands and moves, with the time its images' light left it, for a stroke that is ordered by its depth
  count: () => number
  bindStrokes: () => void
  bindSecondStrokes: () => void
  bindStands: () => void
  // Binds the matter's records, or the picture's, as the last step wrote them, for a pass that points at them itself
  // (step_record.ts: their strides and offsets)
  bindMatter: () => void
  bindPicture: () => void
  // Copies the records and the rings' light into `into` (made when null) and returns it, `second` the other view to copy
  // beside the first; puts a copy back, the records into the buffer the next step reads; lets a copy's memory go
  save: (into: FieldCopy | null, second?: FieldView | null) => FieldCopy
  load: (copy: FieldCopy) => void
  drop: (copy: FieldCopy) => void
  // The matter's records of the particles the last step moved, read back from the card: on demand, never by a frame
  read: () => Float32Array
  dispose: () => void
}

// A past is carried in draws of many of its steps each, by a program of its own (the step's text round a loop,
// u_steps in field_step.ts), so a particle's record is read and written once a draw, not once a step: that was
// what a step of the past cost the card, not its arithmetic (0.32 ms a step of 24 000 particles on the
// integrated card, docs/step_cost.md), and a draw costs what PAST_DRAW particles do besides (35 us a step of
// 500 newborn). A draw holds PAST_DRAW_MOST particle-steps at most, what the RTX 3070 does in about a frame by
// the step's cost since F43, and one step where the step counts the field before it moves it (a shape's census,
// the gas's map), which a draw of several steps could not hold. The steps, their numbers and their step numbers
// are those of a draw a step, so the field it ends in is the same to the compiler's rounding: a draw ends a step by
// main's end and goes on to the next by the loop's own (step_space_past.ts), one arithmetic in two places of the text,
// which a driver may round apart. So a past drawn whole (a film's) is drawn in the same draws every time, cut at steps
// counted from its own first (drawStart), and the card's pace says only how many of them a slice takes.
// A past carried a slice a frame (fieldPaced) is sliced in particle-steps. The card holds two slices at most,
// so it has the next while it does one. The first holds what the card does in some 16 ms; when the older is
// done by the first frame that asks, the next slice is twice as large, up to PAST_BUDGET_MOST, about two
// frames, and when the card is still on it at the third, half: so a slice keeps the card one to two frames, it
// never waits for the page, and the page's own frames come. A step of the past cost the card some 16 ns a
// particle on the RTX 3070 by 15.12.2026 (a visible tab at 200 000 from the defaults drew a frame in 1.0 to
// 1.13 s at the slices' old most of 64 x 10^6, so a draw of the old 4 x 10^6 some 65 ms); sized when a
// step was a twentieth of that (0.18 ms a step of 200 000, docs/past_cost.md), the slices held the card and every tab with it a second a frame, which on a slower
// card trips Windows' two seconds of TDR. Frame time sets these numbers, and none of them changes what the past
// does
export const PAST_DRAW_MOST = 1_000_000
// The most floats of newborn a paced frame sends up to the card, a MiB: the card takes them at some 4 ms a MiB
// on the RTX machine, and 200 000 newborn in one send, 18 MiB, held the main thread 80 to 90 ms
export const SEND_FLOATS_MOST = 262_144
const PAST_DRAW = 2_700
// The most steps a past spreads its births in orbit over (orbitWaits in step_birth.ts), the last of its steps:
// the card counts the steps from the first of them as a signed 32-bit word (2^31 steps of 24 000 particles
// take it some three days)
const ORBIT_SPREAD_MOST = 2 ** 31 - 1
// The most steps a past run in passes takes (redrawStands in step_birth.ts): the card counts the steps from its
// first as an unsigned 32-bit word. A longer one stays the past without the passes
const REDRAW_STEPS_MOST = 2 ** 32 - 1
// A paced past run in passes is sliced by the particles that move, not by those it holds: at a step of a pass
// only those born in it whose cycle has not ended go their cycle (passShare), from none as the pass opens to
// the share it keeps, of ever fewer left to draw, and the rest stand at the cost of their record's reading, which
// PASS_SHARE_LEAST of a particle's step stands for. The share is read a stretch of the pass ahead, PASS_STRETCHES
// to a pass, since it grows along one. Sliced by the particles held, the slices sized on a pass's first steps
// ran on into its last at sixteen times their cost, and the page drew 11 to 19 frames a second in such a slice
// (RTX, Spin 0.9, 11.12.2026)
const PASS_SHARE_LEAST = 1 / 32
const PASS_STRETCHES = 16
// The last steps of a past, each drawn as a frame's is: the picture's program solves the first of them afresh (u_afresh),
// the next from what it found, which the field's first frame starts its own from. The steps before them move the matter
// alone
export const PAST_SEEN = 2
// What a step that solves them costs beside one that does not, as slices are weighed
const SEEN_WORK = 8
const PAST_BUDGET_FIRST = 1_000_000
const PAST_BUDGET_LEAST = 50_000
const PAST_BUDGET_MOST = 2_000_000
// A frame of the caller's longer than this while a slice is on the card (ms, `fieldGap`) was the card's: the
// next slice is sized to PAST_GAP_AIM of a frame at its pace (paceReady). Three 60 Hz frames, so a display of
// 30 Hz, or a page whose own frame is slow, is not taken for a card held
const PAST_GAP_MOST = 50
const PAST_GAP_AIM = 25
// What the most a slice may hold grows by with each slice done in a frame that was not held: a frame is held by another
// tab, a sound or a collection too, and what one such frame took off has to come back, or the rest of a long past
// crawls (2 steps a frame of 24 000). At this rate 40-fold is back in some 190 slices, and on a card too slow for it a
// slice goes from PAST_GAP_AIM up to PAST_GAP_MOST in 35 and is cut again
const PAST_BUDGET_REGAIN = 1.02
// The newborn placed on the main thread before their past (send) are placed a slice a paced frame, counted in
// the law's evaluations (orbitSpent in orbit_age.ts: one takes some 50 to 130 ns on the RTX machine's CPU) and
// in what a newborn costs besides, as many: one sent as it was made (SEND_WORK, its fall's speed, bornSpeed),
// one placed by its fall (FALL_WORK, placeNewborn). A paced frame that is told no budget places PLACE_WORK,
// some 5 to 13 ms there; the page sizes its own by its clock (particle_canvas.tsx). Frame time sets these
// numbers, and none of them changes where a newborn goes up
export const SEND_WORK = 4
export const FALL_WORK = 40
export const PLACE_WORK = 100_000

// Whether matter in orbit is a gas the step maps from the records before each step (takeGas): Collisions or
// Pressure above 0, a hole that pulls, and matter in orbit since the field was last emptied
function gasMapped (settings: StepSettings) {
  return (settings.fieldCollisions > 0 || settings.fieldPressure > 0) && settings.gasMatter > 0 && settings.gravityStrength > 0 && settings.holeRadius > 0
}

// What a step may claim of the field for what the scene shows beside the laws: the share of it a shape that
// gathers holds (shape_census.ts), which the renderer makes and hands in. Before each step the runner sends it
// to the step's program in use and, where it may claim, has it count the field as the step is about to find
// it; what it carries from one step to the next goes into a copy of the field and back
export interface FieldClaims<Target> {
  // A step's program, in use: its samplers set and its uniforms found, what `send` is then handed for it
  ready: (program: WebGLProgram) => Target
  // Sends what the step reads of the claims to the program `target` stands for, in use: true when the step
  // may claim, which the field is then counted for first (count)
  send: (target: Target) => boolean
  // Counts the `count` records the step's vertex array `records` reads, by the step's numbers and the pose of the
  // eye a shape is laid for this step (u_shapeEye's rows), a pass over its targets drawn with `cover`. Leaves `program` in use, the
  // frame buffer unbound and the viewport for the caller to set
  count: (records: WebGLVertexArrayObject | null, cover: WebGLVertexArrayObject | null, count: number, numbers: Float32Array, eye: Float32Array, program: WebGLProgram) => void
  save: (into: number[]) => void
  load: (from: readonly number[]) => void
}

// The vertex shaders of the step's two programs (matterStepSource and pictureStepSource of field_step.ts, their parts
// joined), with the laws `gates` turns on (step_gates.ts), which the renderer hands in: the matter's of a frame's own step
// or, `steps`, of the newborn's past, and the picture's
export interface StepSources {
  matter: (steps: boolean, gates: number) => string
  picture: (gates: number) => string
}

// A float texture on the unit `unit` and the frame buffer that draws into it, for a pass that counts the field
// (the gas's sums here, a shape's census in shape_census.ts)
export function floatTarget (gl: WebGL2RenderingContext, unit: number, width: number, height: number, format: number) {
  const texture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, format, width, height, 0, format === gl.RG32F ? gl.RG : gl.RGBA, gl.FLOAT, null)
  const framebuffer = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { texture, framebuffer }
}

// One triangle over the whole target, for the pass that fades the ring's light and the passes that sum a census
export const COVER_VERTEX = `#version 300 es
  void main () {
    gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0);
  }
`

// Where the step's first program reads a particle's record, and its second, by numbers of its own (its vertex arrays are
// read by no other), the matter's records before the step and after it and its own of the step before
const STEP_ATTRIBUTES = {
  a_place: ATTRIBUTE_LOCATIONS.fieldPlace,
  a_drift: ATTRIBUTE_LOCATIONS.fieldDrift,
  a_look: ATTRIBUTE_LOCATIONS.fieldLook
}
const PICTURE_ATTRIBUTES = { a_place: 0, a_drift: 1, a_look: 2, a_told: 3, a_was: 4, a_lightLeft: 5 }

// The field's programs, handed to the driver (startProgram) so they compile beside the renderer's own. The
// step of the newborn's past is not among them: no first frame waits for it (startVariantsAhead of particle_renderer.ts)
export interface FieldPrograms {
  // the frame's step with the laws of the scene's first settings (stepGates), its two programs, none for a scene with no field
  matter: ProgramBuild | null
  picture: ProgramBuild | null
  deposit: ProgramBuild | null
  cover: ProgramBuild | null
  gasCensus: ProgramBuild | null
  gasMeans: ProgramBuild | null
}

// A variant of the step handed to the driver: the program of the matter and the one of the picture, none for the newborn's
// past, whose steps nobody sees
export interface StepBuild {
  matter: ProgramBuild | null
  picture: ProgramBuild | null
}

// The step with the laws `gates` turns on, handed to the driver: the frame's two programs, or with `past` the newborn's
// past's one
export const startStep = (gl: WebGL2RenderingContext, sources: StepSources, gates: number, past = false): StepBuild => ({
  matter: startProgram(gl, sources.matter(past, gates), fieldStepFragmentShaderSource, STEP_ATTRIBUTES, FIELD_VARYINGS),
  picture: past ? null : startProgram(gl, sources.picture(gates), fieldStepFragmentShaderSource, PICTURE_ATTRIBUTES, PICTURE_VARYINGS)
})

export function startFieldPrograms (gl: WebGL2RenderingContext, sources: StepSources, gates: number): FieldPrograms {
  return {
    ...(gates === STEP_NONE ? { matter: null, picture: null } : startStep(gl, sources, gates)),
    deposit: startProgram(gl, ringDepositVertexShaderSource, ringDepositFragmentShaderSource, {
      a_deposit: ATTRIBUTE_LOCATIONS.fieldDeposit
    }),
    cover: startProgram(gl, COVER_VERTEX, fieldStepFragmentShaderSource, {}),
    gasCensus: startProgram(gl, gasCensusVertexShaderSource, gasCensusFragmentShaderSource, {
      a_place: ATTRIBUTE_LOCATIONS.fieldPlace,
      a_drift: ATTRIBUTE_LOCATIONS.fieldDrift,
      a_look: ATTRIBUTE_LOCATIONS.fieldLook
    }),
    gasMeans: startProgram(gl, COVER_VERTEX, gasMeansFragmentShaderSource, {})
  }
}

export function createFieldFeedback<Target> (
  gl: WebGL2RenderingContext, programs: FieldPrograms, stepGates: number, sources: StepSources, claims: FieldClaims<Target>,
  // Variants of the frame's step and of the past's started before this, by their gates
  ahead: { step: ReadonlyMap<number, StepBuild | null>, past: ReadonlyMap<number, StepBuild | null> } = { step: new Map(), past: new Map() }
): FieldFeedback | null {
  const matterProgram = finishProgram(gl, programs.matter)
  const pictureProgram = finishProgram(gl, programs.picture)
  const depositProgram = finishProgram(gl, programs.deposit)
  const coverProgram = finishProgram(gl, programs.cover)
  const gasCensusProgram = finishProgram(gl, programs.gasCensus)
  const gasMeansProgram = finishProgram(gl, programs.gasMeans)
  const made = [matterProgram, pictureProgram, depositProgram, coverProgram, gasCensusProgram, gasMeansProgram]
  if (((!matterProgram || !pictureProgram) && stepGates !== STEP_NONE) || !depositProgram || !coverProgram || !gasCensusProgram || !gasMeansProgram) {
    for (const program of made) if (program) gl.deleteProgram(program)
    return null
  }

  // A program of the step with the places of its uniforms, and what it was last told of what is sent only
  // when it changes: the matter's of a frame, a step a draw, the newborn's past's, which takes the steps it is
  // told (u_steps, `steps`), and a picture's. Each is sent what its text reads (a place the driver gives none for is not
  // written)
  function stepProgramOf (program: WebGLProgram, past: boolean) {
    const uniform = (name: string) => gl.getUniformLocation(program, name)
    gl.useProgram(program)
    gl.uniform1i(uniform('u_behindShape'), TEXTURE_UNITS.shadowShape)
    gl.uniform1i(uniform('u_rayImage'), TEXTURE_UNITS.rayImage)
    gl.uniform1i(uniform('u_lightTime'), TEXTURE_UNITS.lightTime)
    gl.uniform1i(uniform('u_gasMeans'), TEXTURE_UNITS.gasMeans)
    gl.uniform1i(uniform('u_mergerTable'), TEXTURE_UNITS.mergerTable)
    return {
      program,
      uniforms: {
        step: uniform('u_step'),
        pose: uniform('u_pose'),
        poseFrom: uniform('u_poseFrom'),
        shapeEye: uniform('u_shapeEye'),
        shapeEyeFrom: uniform('u_shapeEyeFrom'),
        afresh: uniform('u_afresh'),
        palette: uniform('u_palette'),
        paletteSize: uniform('u_paletteSize'),
        starTable: uniform('u_starTable'),
        tick: uniform('u_tick'),
        steps: past ? uniform('u_steps') : null,
        orbitFrom: uniform('u_orbitFrom'),
        orbitSpan: uniform('u_orbitSpan'),
        redrawFrom: uniform('u_redrawFrom'),
        redrawSpan: uniform('u_redrawSpan'),
        redrawPasses: uniform('u_redrawPasses'),
        redrawPass: uniform('u_redrawPass'),
        redrawAt: uniform('u_redrawAt'),
        ride: uniform('u_ride'),
        equator: uniform('u_equator'),
        sheetU: uniform('u_sheetU'),
        sheetV: uniform('u_sheetV'),
        sheetN: uniform('u_sheetN'),
        sheetO: uniform('u_sheetO'),
        sheetWell: uniform('u_sheetWell'),
        sheetWell2: uniform('u_sheetWell2'),
        sheetWave: uniform('u_sheetWave'),
        sheetWaveSpread: uniform('u_sheetWaveSpread'),
        sheetMerger: uniform('u_sheetMerger'),
        sheetRing0: uniform('u_sheetRing0'),
        sheetRingForm0: uniform('u_sheetRingForm0'),
        sheetRing1: uniform('u_sheetRing1'),
        sheetRingForm1: uniform('u_sheetRingForm1'),
        sheetRing2: uniform('u_sheetRing2'),
        sheetRingForm2: uniform('u_sheetRingForm2'),
        sheetRing3: uniform('u_sheetRing3'),
        sheetRingForm3: uniform('u_sheetRingForm3'),
        sheetRing4: uniform('u_sheetRing4'),
        sheetRingForm4: uniform('u_sheetRingForm4'),
        sheetPairWave: uniform('u_sheetPairWave'),
        sheetPairAt: uniform('u_sheetPairAt'),
        sheetPairFront: uniform('u_sheetPairFront'),
        sheetShape: uniform('u_sheetShape'),
        rideShape: uniform('u_rideShape'),
        systemHead: uniform('u_systemHead'),
        systemBodies: uniform('u_systemBodies[0]'),
        ball: uniform('u_ball[0]'),
        gas: uniform('u_gas')
      },
      past,
      // What the claims send to it (FieldClaims.ready)
      claim: claims.ready(program),
      paletteSent: null as PaletteSampler | null,
      // The writing of the stars' table of mass it was last sent (StepSettings.starTableMade), -1 before any
      starTableSent: -1,
      // Whether it has been told that nothing rides the sheet, which is said once
      rideOff: false,
      // What it was last told of the gas: its two numbers, 0 and 0 while it is off
      gasCollisionsSent: 0,
      gasPressureSent: 0,
      // The steps a draw it was last told takes (u_steps), 0 before it is told: a program never told takes one
      stepsSent: 0,
      // The steps it was last told a past's births in orbit are spread over (u_orbitSpan), 0 on a frame's own
      orbitSpanSent: 0,
      // The steps of a pass it was last told (u_redrawSpan), 0 on a frame's own step and in a past with no passes
      redrawSpanSent: 0
    }
  }
  type StepProgram = ReturnType<typeof stepProgramOf>
  // A variant of the step the driver has made: its programs (the past's has no picture) and the laws their texts hold
  // (step_gates.ts)
  interface StepVariant {
    matter: StepProgram
    picture: StepProgram | null
    gates: number
  }
  // The variants of a step by their gates, the sum of those its text keeps (step_gates.ts), started before this or by the
  // first step that asks
  const parallel = askCompiled(gl)
  const stepDone = (build: StepBuild | null) => programDone(gl, build?.matter ?? null, parallel) && (!build?.picture || programDone(gl, build.picture, parallel))
  function variantsOf (past: boolean, started: ReadonlyMap<number, StepBuild | null>) {
    const programs: (StepVariant | null)[] = Array.from({ length: STEP_VARIANTS }, () => null)
    const builds: (StepBuild | null)[] = Array.from({ length: STEP_VARIANTS }, (_, gates) => started.get(gates) ?? null)
    const failed = Array.from({ length: STEP_VARIANTS }, () => false)
    // Starts the variant where it is not, and takes it once the driver has it (with `now`, at once, waiting for the
    // driver): the program, or null while it compiles or where it does not build
    function take (gates: number, now: boolean) {
      if (programs[gates] || failed[gates]) return programs[gates]
      if (!builds[gates]) builds[gates] = startStep(gl, sources, gates, past)
      const build = builds[gates]
      if (!now && !stepDone(build)) return null
      const matter = finishProgram(gl, build?.matter ?? null)
      const picture = finishProgram(gl, build?.picture ?? null)
      builds[gates] = null
      if (matter && (picture || past)) programs[gates] = { matter: stepProgramOf(matter, past), picture: picture ? stepProgramOf(picture, false) : null, gates }
      else {
        failed[gates] = true
        if (matter) gl.deleteProgram(matter)
        if (picture) gl.deleteProgram(picture)
      }
      return programs[gates]
    }
    // Starts it where it is not: whether the driver still compiles it
    function compiles (gates: number) {
      if (programs[gates] || failed[gates]) return false
      if (!builds[gates]) builds[gates] = startStep(gl, sources, gates, past)
      return !stepDone(builds[gates])
    }
    function dispose () {
      for (const variant of programs) {
        if (!variant || variant === frameStep) continue
        gl.deleteProgram(variant.matter.program)
        if (variant.picture) gl.deleteProgram(variant.picture.program)
      }
      for (const build of builds) {
        dropProgram(gl, build?.matter ?? null)
        dropProgram(gl, build?.picture ?? null)
      }
    }
    return { programs, failed, take, compiles, dispose }
  }
  // The frame's step: the scene's first settings' variant first, which the renderer waited for. The page steps with a
  // compiled variant that keeps every law the settings turn on while the driver compiles their own, and where there is
  // none with the one it last stepped with, which leaves the new law out
  // (leftOut: the scene's wait line says so); a step drawn whole (a film's render, drawWhole) takes its own
  // variant always, finished now if the driver still has it, so its bytes are its settings' alone
  // The step the scene started with; none where it had no field, whose first is built when one is turned on
  const frameStep: StepVariant | null = matterProgram && pictureProgram
    ? { matter: stepProgramOf(matterProgram, false), picture: stepProgramOf(pictureProgram, false), gates: stepGates }
    : null
  const frameVariants = variantsOf(false, ahead.step)
  if (frameStep) frameVariants.programs[stepGates] = frameStep
  // The variant the last step ran on, and whether it left a law of its settings out
  let lastFrame = frameStep
  let frameLeftOut = 0
  let whole = false
  // The step of the newborn's past, many steps a draw and nothing a frame sees worked out (docs/past_cost.md, "The
  // past in draws of many steps"), of the variant the frame's step takes. No first frame waits for it: until the
  // driver has it the page's past takes a draw a step of the frame's own, the same matter to the compiler's rounding,
  // and a step drawn whole takes its past by it always, so a film's bytes never hang on when a compile ended. Where the
  // driver cannot be asked how a compile goes (no KHR_parallel_shader_compile) the page never starts it, since
  // finishing it would hold the page for the whole compile
  const pastVariants = variantsOf(true, ahead.past)
  // The frame's step for a step whose settings turn on `wanted`: its own variant, else (on the page, while the
  // driver compiles it) one compiled that keeps all of it, the fewest gates more first, else the last one taken; null
  // while the first of a scene that began with no field compiles
  function frameFor (wanted: number): StepVariant | null {
    frameLeftOut = 0
    let chosen = frameVariants.take(wanted, whole)
    if (!chosen) {
      for (let more = 1; more < STEP_VARIANTS && !chosen; more++) {
        for (let gates = 0; gates < STEP_VARIANTS; gates++) {
          if ((gates & wanted) === wanted && popCount(gates & ~wanted) === more && frameVariants.programs[gates]) {
            chosen = frameVariants.programs[gates]
            break
          }
        }
      }
    }
    if (!chosen) {
      chosen = lastFrame
      if (!frameVariants.failed[wanted]) frameLeftOut = 1
    }
    lastFrame = chosen
    return chosen
  }
  function waiting (steps: readonly number[], pasts: readonly number[]) {
    if (!parallel) return 0
    let left = 0
    for (const gates of steps) if (frameVariants.compiles(gates)) left++
    for (const gates of pasts) if (pastVariants.compiles(gates)) left++
    return left
  }
  const gasUniforms = {
    step: gl.getUniformLocation(gasCensusProgram, 'u_step'),
    gas: gl.getUniformLocation(gasCensusProgram, 'u_gas'),
    means: gl.getUniformLocation(gasMeansProgram, 'u_gas')
  }
  gl.useProgram(gasMeansProgram)
  gl.uniform1i(gl.getUniformLocation(gasMeansProgram, 'u_gasSums'), TEXTURE_UNITS.gasSums)
  const setUniform4 = gl.uniform4f.bind(gl)
  const depositPhase = gl.getUniformLocation(depositProgram, 'u_phase')

  // The two buffers a step reads and writes in turn, and for each the array a step reads
  let buffers: [WebGLBuffer | null, WebGLBuffer | null] = [null, null]
  const stepArrays: [WebGLVertexArrayObject | null, WebGLVertexArrayObject | null] = [null, null]
  const coverArray = gl.createVertexArray()
  let current = 0
  // The views there are, the page's camera's first, and the one taken (take): all draw by one program, each with its own
  // camera's uniforms (docs/render.md, "The step is two programs")
  const makeView = (seenTo: number): FieldView => ({
    buffers: [null, null], current: 0, deposits: [null, null], arrays: [null, null, null, null], seenTo, ringTexture: null, ringFramebuffer: null
  })
  const first = makeView(Infinity)
  const views = [first]
  let view = first
  let capacity = 0
  // Particles the last step moved, each with its stroke: those through their past
  let held = 0
  // The newborn's past while it runs: the particles it carries, `pastFrom` to `pastTo`, its steps in all and
  // those still to run, the step number its first was told, and the frame it was begun in, whose numbers a
  // step that cannot wait carries it on with
  let pastFrom = 0
  let pastTo = 0
  let pastSteps = 0
  let pastLeft = 0
  let pastTick = 0
  let pastInput: FieldInput | null = null
  // Where the past is the stream's state run in passes (redrawStands in step_birth.ts): a pass's steps and the
  // passes, 0 in any other past
  let redrawSpan = 0
  let redrawPasses = 0
  // and the share of its draws a pass keeps (streamKept), which a paced past sizes its slices by (passShare)
  let redrawKept = 0
  // The newborn being placed before their past, a slice a paced frame (begin): `placeFrom` to `placeTo`, the
  // next to place, the frame that began it, the past they then go through, the work the last call spent, and
  // which laying of the fall's tables or the stream's nodes (fallLaid and swirlLaid, summed) their placing reads
  let placing = false
  let placeFrom = 0
  let placeTo = 0
  let placeAt = 0
  let placeInput: FieldInput | null = null
  let placeSettle = 0
  let placeSpent = 0
  let placeLaid = -1
  // Whether the placing's newborn go up marked as waiting, for a past run in passes
  let placeMarked = false
  // Whether the fall's tables or the stream's nodes of the placing are still being laid, a slice at a time
  let fallLaying = false
  // The newborn of the placing sent up to the card so far: up to here
  let sentTo = 0
  // A past carried a slice a frame (fieldPaced): the fences after the two slices the card may hold at once,
  // the older first, so it has the next while it does one; the asks that found it still on the older; and
  // how much the next slice holds, in particle-steps
  const pastFences: [WebGLSync | null, WebGLSync | null] = [null, null]
  let pastWaits = 0
  let pastBudget = PAST_BUDGET_FIRST
  // and the most a slice of the past under way may hold: PAST_BUDGET_MOST until a frame the card held past
  // PAST_GAP_MOST lowers it, and from there slowly back (paceReady)
  let pastBudgetMost = PAST_BUDGET_MOST

  const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
  const pose = new Float64Array(POSE_SLOTS)
  // The camera's pose this step, and the frame's before it, as the step's programs take them: the picture's as its
  // camera, the matter's as the eye a shape is laid for, with the census
  const poseNow = new Float32Array(12)
  const poseBefore = new Float32Array(12)
  const paletteNumbers = new Float32Array(FIELD_PALETTE * 4)
  let staging = new Float32Array(0)
  let stagingBits = new Uint32Array(0)

  // The rings' light from the field: a row of half floats for each hole, which a card may blend into
  function makeRing (of: FieldView) {
    of.ringTexture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.ringLight)
    gl.bindTexture(gl.TEXTURE_2D, of.ringTexture)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, RING_BINS, 2, 0, gl.RED, gl.HALF_FLOAT, null)
    gl.activeTexture(gl.TEXTURE0)
    of.ringFramebuffer = gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, of.ringFramebuffer)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, of.ringTexture, 0)
    // A card draws into floats only with this extension
    const kept = gl.getExtension('EXT_color_buffer_float') !== null && gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE
    if (kept) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return kept
  }
  const ringKept = makeRing(first)

  // A second view of the field, made by the first frame that shows one and left taken
  function createView () {
    const made = makeView(0)
    views.push(made)
    makeRing(made)
    if (capacity > 0) {
      made.buffers = grown(made.buffers, 0, capacity, PICTURE_STRIDE, 0)
      pointView(made)
    }
    view = made
    return made
  }
  function take (next: FieldView) {
    if (next === view) return
    view = next
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.ringLight)
    gl.bindTexture(gl.TEXTURE_2D, view.ringTexture)
    gl.activeTexture(gl.TEXTURE0)
  }
  function forgetPicture () {
    view.seenTo = 0
    if (!ringKept) return
    gl.bindFramebuffer(gl.FRAMEBUFFER, view.ringFramebuffer)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }

  // The packed uniforms' numbers as they go up, each filled by the part of the step that names them
  const gasNumbers = new Float32Array(GAS_FLOATS)
  const rideNumbers = new Float32Array(RIDE_FLOATS)
  const paletteSize = new Float32Array(PALETTE_SIZE_FLOATS)
  // A star system's bodies as a step of the newborn's past has them (settleStepSystem)
  const systemStill = createStepSystem()
  // The flight the field's records last flew at (NaN before the field's first step), and the records made
  // since that step, from `newbornFrom` on (0 for a field made anew), with the flight they were made at. A change of
  // the flight is the acceleration of the camera's and the holes' frame, which the next step pushes every particle
  // by, each from the flight it flew at (flightStepNumbers, stepSpace)
  let flown = NaN
  let newbornFrom = Infinity
  let newbornFlight = NaN
  // Whether the field's last step stood a pair still: a past's (settleStepNumbers), or a frame's whose holes moved at
  // no speed. A body the pair then moves keeps its momentum as it sets off (pairWhirled, E53)
  let pairStood = true
  // These four as the step just made found them, by which its pictures are drawn
  const found = { flown: NaN, newbornFrom: Infinity, newbornFlight: NaN, pairStood: true }

  // The gas of matter in orbit (Collisions, Pressure): the census of it (gasCensusVertexShaderSource), floats
  // added up, which a card blends only with EXT_float_blend (every desktop WebGL2 has it, Devices), with a spare
  // column at each end of the angle, and its means, which the step reads. A texel stands in for the means until a
  // gas is first asked for, so the step's sampler always reads a whole texture and a scene with no gas keeps no map
  gl.getExtension('EXT_float_blend')
  const gasMeansTexture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.gasMeans)
  gl.bindTexture(gl.TEXTURE_2D, gasMeansTexture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, 1, 1, 0, gl.RGBA, gl.FLOAT, null)
  gl.activeTexture(gl.TEXTURE0)
  let gasSums: { texture: WebGLTexture | null, framebuffer: WebGLFramebuffer | null } | null = null
  let gasMeansFramebuffer: WebGLFramebuffer | null = null
  // What the passes that make the gas's map were last told of it
  let mapCollisionsSent = NaN
  let mapPressureSent = NaN

  function readFrom (buffer: WebGLBuffer | null, location: number, size: number, stride: number, offset: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.enableVertexAttribArray(location)
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, offset)
  }

  // A pair of buffers of `room` records in the place of `old`, the current one's first `kept` bytes carried over
  function grown (old: [WebGLBuffer | null, WebGLBuffer | null], from: number, room: number, stride: number, kept: number) {
    const pair: [WebGLBuffer | null, WebGLBuffer | null] = [gl.createBuffer(), gl.createBuffer()]
    for (const buffer of pair) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
      gl.bufferData(gl.ARRAY_BUFFER, room * stride, gl.STATIC_COPY)
    }
    copyBytes(gl, old[from], pair[from], kept * stride)
    for (const buffer of old) gl.deleteBuffer(buffer)
    return pair
  }

  // Room for `count` particles; what is already on the card is carried over whole
  function reserve (count: number) {
    if (count <= capacity) return
    const room = Math.ceil(Math.max(count, capacity * 1.5))
    buffers = grown(buffers, current, room, FIELD_STRIDE, capacity)
    for (const one of views) one.buffers = grown(one.buffers, one.current, room, PICTURE_STRIDE, capacity)
    for (let side = 0; side < 2; side++) {
      gl.deleteVertexArray(stepArrays[side])
      stepArrays[side] = gl.createVertexArray()
      gl.bindVertexArray(stepArrays[side])
      readFrom(buffers[side], STEP_ATTRIBUTES.a_place, 4, FIELD_STRIDE, 0)
      readFrom(buffers[side], STEP_ATTRIBUTES.a_drift, 4, FIELD_STRIDE, FIELD_DRIFT_OFFSET)
      readFrom(buffers[side], STEP_ATTRIBUTES.a_look, 4, FIELD_STRIDE, FIELD_LOOK_OFFSET)
    }
    for (const one of views) pointView(one)
    capacity = room
  }

  // A view's vertex arrays over the matter's two buffers and its own
  function pointView (of: FieldView) {
    for (let side = 0; side < 2; side++) {
      gl.deleteVertexArray(of.deposits[side])
      of.deposits[side] = gl.createVertexArray()
      gl.bindVertexArray(of.deposits[side])
      readFrom(of.buffers[side], ATTRIBUTE_LOCATIONS.fieldDeposit, 3, PICTURE_STRIDE, PICTURE_DEPOSIT_OFFSET)
      for (let before = 0; before < 2; before++) {
        gl.deleteVertexArray(of.arrays[side * 2 + before])
        of.arrays[side * 2 + before] = gl.createVertexArray()
        gl.bindVertexArray(of.arrays[side * 2 + before])
        readFrom(buffers[side], PICTURE_ATTRIBUTES.a_place, 4, FIELD_STRIDE, 0)
        readFrom(buffers[side], PICTURE_ATTRIBUTES.a_drift, 4, FIELD_STRIDE, FIELD_DRIFT_OFFSET)
        readFrom(buffers[side], PICTURE_ATTRIBUTES.a_look, 4, FIELD_STRIDE, FIELD_LOOK_OFFSET)
        readFrom(buffers[side], PICTURE_ATTRIBUTES.a_told, 4, FIELD_STRIDE, FIELD_TOLD_OFFSET)
        readFrom(buffers[1 - side], PICTURE_ATTRIBUTES.a_was, 4, FIELD_STRIDE, 0)
        readFrom(of.buffers[before], PICTURE_ATTRIBUTES.a_lightLeft, 4, PICTURE_STRIDE, PICTURE_LIGHT_LEFT_OFFSET)
      }
    }
    gl.bindVertexArray(null)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
  }

  // The newborn from `from` to `to` of `input`'s field go up as the scene made them, each moving as its fall
  // from its birth would have it move under the frame's numbers (bornSpeed): the field keeps the flight
  // spawnParticle gave them, so a field sent again to a restored context goes up the same way. Where the main
  // thread carries them through their past (`fieldPlaced`), each goes up where it stands at its end: under
  // Orbital Force in the stream's state (placeSwirl, newborn_swirl.ts), elsewhere where its fall puts it
  // (placeNewborn, newborn_fall.ts), from the same field, the same seed and the same numbers, so the same way
  // again
  //
  // They are placed into `staging` from `at` on, the newborn from `from` on in order, for `work` at most (in the
  // law's evaluations, SEND_WORK a newborn besides, and one newborn at least), and go up once the last is
  // placed (sendUp): returns the next to place. Each is placed by its own number and the scene's seed, so the field
  // they go up as is the same however many calls place it
  function send (input: FieldInput, from: number, to: number, at = from, work = Infinity) {
    const field = input.field
    const step = input.step
    const placed = input.fieldPlaced > 0
    // Under Orbital Force the stream's state carries them (streamKind, the only past placed there)
    const swirled = placed && step.orbitalStrength !== 0
    // Where no meridian plane holds the card carries the stream's state in passes, and the main thread lays the
    // far end's births alone, for the passes' numbers (prepareStream)
    const redrawn = !placed && input.fieldRedrawn
    const laid = placed || redrawn
    // The fall's tables or the stream's nodes, laid again where another scene has laid its own since this
    // placing began, and laid a slice of work at a time: no newborn is placed until they all are
    const fallBefore = fallSpent() + swirlSpent()
    if (laid && ((at === from && !fallLaying) || fallLaid() + swirlLaid() !== placeLaid)) {
      if (redrawn) prepareStream(step, input.spawnRadius, input.speedVariance, 0)
      else if (swirled) prepareSwirl(step, input.spawnRadius, input.speedVariance, 0)
      else prepareFall(step, input.spawnRadius, input.speedVariance, field, from, to, input.fieldPlaced, 0)
      placeLaid = fallLaid() + swirlLaid()
    }
    fallLaying = laid && !(redrawn ? layStream(work) : swirled ? laySwirl(work) : layFall(work))
    if (fallLaying) {
      placeSpent += fallSpent() + swirlSpent() - fallBefore
      return at
    }
    // The flight's newborn go up marked as waiting where the passes carry them (passesFor): each is born at the
    // far end at its own step of a pass, wherever the scene made it. Where the far end's births settle on rings
    // the stream holds (streamRinged, E22) there are no passes: each goes up on a ring, placed here (placeStream)
    if (at === from) placeMarked = redrawn && passesFor(input, to - from) > 0
    const ringed = redrawn && streamRinged()
    const floats = (to - from) * FIELD_FLOATS
    if (staging.length < floats) {
      const grown = new Float32Array(Math.ceil(floats * 1.5))
      grown.set(staging.subarray(0, (at - from) * FIELD_FLOATS))
      staging = grown
      stagingBits = new Uint32Array(staging.buffer)
    }
    // The numbers placeOrbit reads, laid again where another scene's laid others since (orbitKind keeps them)
    const orbits = input.fieldOrbitPlaced && orbitKind(step) === ORBIT_PLACED ? step.fieldOrbit : 0
    // A slot of the sheet is the sheet's before it is in orbit, as the step has it
    const sheets = input.fieldSheetPlaced && sheetKind(step) === ORBIT_PLACED ? step.ride : 0
    const spentBefore = orbitSpent()
    let i = at
    for (let o = (at - from) * FIELD_FLOATS; i < to; o += FIELD_FLOATS) {
      if (sheets > 0 && ownSheet(i, sheets)) placeSheet(field, i, input.fieldSeed, staging, stagingBits, o)
      else if (orbits > 0 && !(step.ride > 0 && ownSheet(i, step.ride)) && ownOrbit(i, orbits)) placeOrbit(field, i, input.fieldSeed, staging, stagingBits, o)
      else if (swirled) placeSwirl(step, field, i, input.palette, input.fieldSeed, staging, stagingBits, o)
      else if (placed) placeNewborn(field, i, input.palette, input.fieldSeed, staging, stagingBits, o)
      else if (ringed && !(step.ride > 0 && ownSheet(i, step.ride)) && !(step.fieldOrbit > 0 && ownOrbit(i, step.fieldOrbit))) {
        placeStream(i, input.palette, input.fieldSeed, staging, stagingBits, o)
      } else {
        staging[o] = field.x[i]
        staging[o + 1] = field.y[i]
        staging[o + 2] = field.z[i]
        staging[o + 3] = field.speedMultiplier[i]
        // (a slot of the sheet or of orbit is born there at its own step, orbitWaits)
        if (placeMarked && !(step.ride > 0 && ownSheet(i, step.ride)) && !(step.fieldOrbit > 0 && ownOrbit(i, step.fieldOrbit))) staging[o + 3] *= STREAM_WAITS
        bornSpeed(step, field, i, staging, o + 4)
        staging[o + 7] = field.alpha[i]
        staging[o + 8] = field.pulsePhase[i]
        // A newborn is the field's: no shape has a claim on it
        staging[o + 9] = 0
        stagingBits[o + 10] = (field.color[i] & 0xffffff) | COLOR_KEPT
      }
      // A newborn is older than any light of it on its way, and no step has told anything of it
      staging.fill(0, o + FIELD_AGE_FLOAT, o + FIELD_FLOATS)
      staging[o + FIELD_AGE_FLOAT] = GROWN
      i++
      if (orbitSpent() - spentBefore + fallSpent() + swirlSpent() - fallBefore + (i - at) * (placed ? FALL_WORK : SEND_WORK) >= work) break
    }
    placeSpent += orbitSpent() - spentBefore + fallSpent() + swirlSpent() - fallBefore + (i - at) * (placed ? FALL_WORK : SEND_WORK)
    return i
  }

  // The passes of the stream's state for `newborn` newborn of `input` (streamPasses, the far end's births laid),
  // no fewer than the past the field's other classes ask takes; 0 where the past is not run in passes: a far-end
  // birth's cycle does not end, or the passes take more steps than a step's number counts
  function passesFor (input: FieldInput, newborn: number) {
    const span = streamSpan()
    if (!(span > 0)) return 0
    const passes = Math.max(streamPasses(newborn), Math.ceil(input.fieldSettle / span), 1)
    return passes * span <= REDRAW_STEPS_MOST ? passes : 0
  }

  // Sends the newborn placed into `staging` up to the card, from `placeFrom` to `placeTo`, from where the last
  // call left off: all of them, or with `paced` SEND_FLOATS_MOST floats at most. Whether all are up
  function sendUp (paced: boolean) {
    const most = paced ? Math.max(Math.floor(SEND_FLOATS_MOST / FIELD_FLOATS), 1) : Infinity
    const upTo = Math.min(placeTo, sentTo + most)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[current])
    gl.bufferSubData(gl.ARRAY_BUFFER, sentTo * FIELD_STRIDE, staging, (sentTo - placeFrom) * FIELD_FLOATS, (upTo - sentTo) * FIELD_FLOATS)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    sentTo = upTo
    return sentTo >= placeTo
  }

  // The pose cameraPose laid, as a shader takes it: a row of the turn and its share of the offset in each vec4
  function layPose (rows: Float32Array) {
    for (let row = 0; row < 3; row++) {
      rows[row * 4] = pose[row * 3]
      rows[row * 4 + 1] = pose[row * 3 + 1]
      rows[row * 4 + 2] = pose[row * 3 + 2]
      rows[row * 4 + 3] = pose[9 + row]
    }
  }

  // A step's program, `target`, in use with what a step of `input`
  // reads: its numbers, a step `scale` 60 Hz frames long when one is given (the newborn's past,
  // settleStepNumbers) and otherwise the push of the flight's change since the field's last step, and, where its text
  // reads them, the camera's two poses, a shape's eye's, the palette and the sheet
  function prepare (input: FieldInput, target: StepProgram, scale = -1) {
    const settings = input.step
    const u = target.uniforms
    gl.useProgram(target.program)
    fillStepNumbers(numbers, settings, input.spawnRadius, input.speedVariance)
    if (scale >= 0) settleStepNumbers(numbers, settings, scale)
    else {
      flightStepNumbers(
        numbers, Number.isFinite(found.flown) ? found.flown : settings.speed, Math.min(found.newbornFrom, input.fieldCount),
        Number.isFinite(found.newbornFlight) ? found.newbornFlight : settings.speed, found.pairStood
      )
    }
    gl.uniform4fv(u.step, numbers)
    // The bodies of a star system, for the variants whose text has them (STEP_SYSTEM)
    if (u.systemHead) {
      if (scale >= 0) settleStepSystem(systemStill, settings.system)
      const bodies = scale >= 0 ? systemStill : settings.system
      gl.uniform4fv(u.systemHead, bodies.head)
      gl.uniform4fv(u.systemBodies, bodies.bodies)
    }
    // The ball at the centre, for those whose text has it (STEP_BALL)
    if (u.ball) gl.uniform4fv(u.ball, settings.ball)
    cameraPose(
      settings.cameraYaw, settings.cameraPitch, settings.cameraRoll, settings.cameraLookYaw, settings.cameraLookPitch,
      settings.cameraMoveRight, settings.cameraMoveUp, settings.cameraMoveIn, settings.holeDepth, pose
    )
    layPose(poseNow)
    cameraPose(
      settings.cameraYawFrom, settings.cameraPitchFrom, settings.cameraRollFrom, settings.cameraLookYawFrom, settings.cameraLookPitchFrom,
      settings.cameraMoveRightFrom, settings.cameraMoveUpFrom, settings.cameraMoveInFrom, settings.holeDepth, pose
    )
    layPose(poseBefore)
    if (u.pose) gl.uniform4fv(u.pose, poseNow)
    if (u.poseFrom) gl.uniform4fv(u.poseFrom, poseBefore)
    if (u.shapeEye) gl.uniform4fv(u.shapeEye, poseNow)
    if (u.shapeEyeFrom) gl.uniform4fv(u.shapeEyeFrom, poseBefore)
    if (u.palette && input.palette !== target.paletteSent) {
      target.paletteSent = input.palette
      const colors = fillPalette(paletteNumbers.fill(0), input.palette)
      gl.uniform4fv(u.palette, paletteNumbers)
      fillPaletteSize(paletteSize, colors, input.palette.totalWeight)
      gl.uniform4fv(u.paletteSize, paletteSize)
    }
    if (u.starTable && settings.starTableMade !== target.starTableSent) {
      target.starTableSent = settings.starTableMade
      gl.uniform4fv(u.starTable, settings.starTable)
    }
    // Particles on Sheet: the surface and the pose it is seen through, which the matter on it is drawn on
    const sheet = settings.sheet
    if (settings.ride > 0) {
      fillRide(rideNumbers, settings.ride, Math.max(settings.rideDepth, 0.001), settings.rideLensed, settings.rideBody)
      gl.uniform4fv(u.ride, rideNumbers)
      gl.uniform4f(u.rideShape, sheet.rideSoft, sheet.rideFar, sheet.rideWave, sheet.rideCut)
      gl.uniform3fv(u.equator, sheet.equator)
      sendSheet(setUniform4, u, sheet)
      target.rideOff = false
    } else if (!target.rideOff) {
      fillRide(rideNumbers, 0, 1, 0, 1)
      gl.uniform4fv(u.ride, rideNumbers)
      target.rideOff = true
    }
  }

  // Steps the particles `from`..`count` in one draw of `target`, the program in use (prepare), `steps` steps numbered
  // from `tick` on where it takes many (the past's): one when what the step reads of the field as it stands is
  // counted first, all `count` of it, since no step after it in the draw could read the field it left. The step
  // reads one buffer and the feedback writes the other, from the same place; nothing is drawn. Returns the
  // steps taken
  function stepOnce (input: FieldInput, target: StepProgram, from: number, count: number, tick: number, steps = 1, spreadFrom = 0, spread = 0, passFrom = 0, passSpan = 0, passes = 0) {
    const settings = input.step
    const seeded = streamWord(STREAMS.seed, input.fieldSeed | 0)
    gl.uniform1ui(target.uniforms.tick, (seeded + tick) >>> 0)
    // A past spreads its births in orbit over its last `spread` steps, from the one numbered `spreadFrom` on
    // (orbitWaits in step_birth.ts); a frame's own step spreads none
    if (spread !== target.orbitSpanSent) {
      gl.uniform1f(target.uniforms.orbitSpan, spread)
      target.orbitSpanSent = spread
    }
    if (spread > 0) gl.uniform1ui(target.uniforms.orbitFrom, (seeded + spreadFrom) >>> 0)
    // A past run in passes: `passes` passes of `passSpan` steps from the one numbered `passFrom` on (redrawStands
    // in step_birth.ts), the draw told its pass and the step of it the draw opens at, since it ends with its pass
    // (carry); a frame's own step and any other past run none
    if (passSpan !== target.redrawSpanSent) {
      gl.uniform1ui(target.uniforms.redrawSpan, passSpan)
      target.redrawSpanSent = passSpan
    }
    if (passSpan > 0) {
      gl.uniform1ui(target.uniforms.redrawFrom, (seeded + passFrom) >>> 0)
      gl.uniform1ui(target.uniforms.redrawPasses, passes)
      const pass = Math.floor((tick - passFrom) / passSpan)
      gl.uniform1ui(target.uniforms.redrawPass, pass)
      gl.uniform1ui(target.uniforms.redrawAt, tick - passFrom - pass * passSpan)
    }
    // The field is counted for the claims only for a step that may claim some of it
    let taken = target.past ? steps : 1
    if (claims.send(target.claim)) {
      claims.count(stepArrays[current], coverArray, count, numbers, poseNow, target.program)
      taken = 1
    }
    // Matter in orbit is a gas while Collisions or Pressure is above 0, a hole pulls and the field has had
    // matter in orbit: its map is made from the records as they stand, and the step told its two numbers;
    // otherwise the step is told once that there is none, and no record is read for a map nothing would read
    const collisions = settings.fieldCollisions
    const pressure = settings.fieldPressure
    if (gasMapped(settings)) {
      takeGas(count, collisions, pressure, target.program)
      taken = 1
      if (collisions !== target.gasCollisionsSent || pressure !== target.gasPressureSent) {
        fillGas(gasNumbers, collisions, pressure, true)
        gl.uniform4fv(target.uniforms.gas, gasNumbers)
        target.gasCollisionsSent = collisions
        target.gasPressureSent = pressure
      }
    } else if (target.gasCollisionsSent !== 0 || target.gasPressureSent !== 0) {
      fillGas(gasNumbers, 0, 0, false)
      gl.uniform4fv(target.uniforms.gas, gasNumbers)
      target.gasCollisionsSent = 0
      target.gasPressureSent = 0
    }
    if (target.uniforms.steps && taken !== target.stepsSent) {
      gl.uniform1ui(target.uniforms.steps, taken)
      target.stepsSent = taken
    }

    feed(stepArrays[current], buffers[1 - current], from, count, FIELD_STRIDE)
    current = 1 - current
    return taken
  }

  // Runs the program in use over the particles `from`..`count` of `records`, its record of each into the same place of
  // `into`
  function feed (records: WebGLVertexArrayObject | null, into: WebGLBuffer | null, from: number, count: number, stride: number) {
    gl.bindVertexArray(records)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    if (from === 0) gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, into)
    else gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, into, from * stride, (count - from) * stride)
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArrays(gl.POINTS, from, count - from)
    gl.endTransformFeedback()
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
    gl.bindVertexArray(null)
  }

  // Draws the picture of the step just made of the particles `from`..`count` by `target`, the picture's program in use
  // (prepare): from the matter's records before it and after it, and from the picture before for all but the particles
  // numbered from `afresh` on, which no picture has seen yet
  function seeOnce (target: StepProgram, from: number, count: number, afresh: number) {
    gl.uniform1ui(target.uniforms.afresh, Math.min(afresh, count))
    feed(view.arrays[current * 2 + view.current], view.buffers[1 - view.current], from, count, PICTURE_STRIDE)
    view.current = 1 - view.current
  }

  // The newborn, `fieldBorn` on, go up as the scene made them, where a flight with no hole would have put
  // them, and their past begins: `fieldSettle` steps of SETTLE_SCALE frames with the frame's own numbers
  // (settleSteps in particle_simulation.ts), the whole span however long, numbered before the frame's own
  // step so their chance is their own. What the field held already is put in both buffers first, so
  // whichever one a step reads holds it, for the censuses that count the whole field, and whichever one the
  // last step wrote ends as the one the next frame reads. Only what is sent is marked so: a frame of no
  // particles (drawIdle) leaves the newborn to the next
  //
  // A paced frame places them a slice at a time (send, for its `fieldWork`), and their past begins in the frame
  // that places the last: returns whether it has. Until then they are the placing's, which past() counts as
  // a step of the past still to run, so the page keeps settling, and they are drawn by no frame
  function begin (input: FieldInput, paced: boolean) {
    if (!placing) {
      reserve(input.fieldCount)
      placing = true
      placeFrom = input.fieldBorn
      placeTo = input.fieldCount
      placeAt = placeFrom
      placeInput = input
      placeSettle = input.fieldSettle
      fallLaying = false
      placeMarked = false
      sentTo = placeFrom
      input.fieldBorn = Number.MAX_SAFE_INTEGER
    }
    placeAt = send(input, placeFrom, placeTo, placeAt, paced ? input.fieldWork : Infinity)
    if (placeAt < placeTo || !sendUp(paced)) return false
    placing = false
    placeInput = null
    const from = placeFrom
    const count = placeTo
    // They are made at this frame's flight: a whole field made anew flies at it from now on, and a growth's
    // newborn stand apart from the rest until the next step, which pushes the rest from the flight they last
    // flew at and these from the one they were made at. Either way the step takes them as newborn, made where a
    // pair stood still (settleStepNumbers), whose momentum a moving pair's space takes over (pairWhirled, E53)
    if (from === 0) flown = input.step.speed
    newbornFrom = Math.min(newbornFrom, from)
    newbornFlight = input.step.speed
    // The stream's state on the card: the past is its passes, which the newborn went up marked for (send), and
    // the frame is told their steps
    redrawSpan = 0
    redrawPasses = 0
    if (placeMarked) {
      redrawSpan = Math.max(streamSpan(), 1)
      redrawPasses = Math.max(passesFor(input, count - from), 1)
      redrawKept = Math.min(Math.max(streamKept(), 0), 1)
      input.fieldSettle = redrawSpan * redrawPasses
    }
    const steps = input.fieldSettle
    // With no past to run they are the field's at once, so a copy taken before any frame steps them (a film's
    // first frame with no warm-up, whose copy a seek goes back to) holds them; their strokes are drawn only
    // after a step
    held = steps > 0 ? from : count
    // The past's last steps are seen by the first view alone
    for (const one of views) if (!(steps > 0) || one !== view) one.seenTo = Math.min(one.seenTo, from)
    if (!(steps > 0)) return true
    if (from > 0) {
      copyBytes(gl, buffers[current], buffers[1 - current], from * FIELD_STRIDE)
      copyBytes(gl, view.buffers[view.current], view.buffers[1 - view.current], from * PICTURE_STRIDE)
    }
    pastFrom = from
    pastTo = count
    pastSteps = steps
    pastLeft = steps
    pastBudgetMost = PAST_BUDGET_MOST
    pastTick = input.fieldTick - steps
    pastInput = input
    return true
  }

  // How far the past's step `stood` stands from where its draws are counted from: its first step, or in a past run in
  // passes the first of the stretch of its pass, which has a draw's length of its own (passShare)
  const passStretch = () => Math.ceil(redrawSpan / PASS_STRETCHES)
  const drawStart = (stood: number) => redrawSpan > 0 ? stood % redrawSpan % passStretch() : stood

  // Carries the past on by `steps` of its steps, from where it stands, in draws of `target`'s of `most` steps at
  // most, each of its last (PAST_SEEN) seen by `picture`; at its end its particles are the field's. Returns the draws made
  function carry (input: FieldInput, steps: number, target: StepProgram, most: number, picture: StepProgram | null) {
    if (picture) prepare(input, picture, SETTLE_SCALE)
    prepare(input, target, SETTLE_SCALE)
    let draws = 0
    // Its births in orbit are spread over its last ORBIT_SPREAD_MOST steps at most, whose count a step's number
    // holds
    const spread = Math.min(pastSteps, ORBIT_SPREAD_MOST)
    for (let done = 0; done < steps; draws++) {
      const stood = pastSteps - pastLeft
      // A draw of a past run in passes ends with its pass: the past's program reads where a particle stands in
      // its pass once a draw (redrawFirst in step_birth.ts)
      const inPass = redrawSpan > 0 ? redrawSpan - stood % redrawSpan : Infinity
      const took = stepOnce(input, target, pastFrom, pastTo, pastTick + stood, Math.min(steps - done, most - drawStart(stood) % most, inPass), pastTick + pastSteps - spread, spread, pastTick, redrawSpan, redrawPasses)
      pastLeft -= took
      done += took
      if (!picture) continue
      gl.useProgram(picture.program)
      seeOnce(picture, pastFrom, pastTo, stood === Math.max(pastSteps - PAST_SEEN, 0) ? pastFrom : pastTo)
      gl.useProgram(target.program)
    }
    if (pastLeft === 0) held = pastTo
    pairStood = true
    return draws
  }

  // The share of a past's particles that go their cycle `ahead` steps on from its step `stood`, in a past run in
  // passes: those still to draw as the pass opened, (1 - kept) of them a pass, that were born by then and whose
  // cycle has not ended, which comes to the share a pass keeps; PASS_SHARE_LEAST at least
  function passShare (stood: number, ahead: number) {
    const pass = Math.floor(stood / redrawSpan)
    const at = Math.min(stood % redrawSpan + ahead, redrawSpan)
    return Math.max(Math.pow(1 - redrawKept, pass) * Math.min(at / redrawSpan, redrawKept), PASS_SHARE_LEAST)
  }

  // Whether a paced past may hand the card its next slice: it holds fewer than two, or is done with the older.
  // How soon it was done sizes the next: by the first ask, twice as much; still on it at the third, half
  //
  // A frame the card was held past PAST_GAP_MOST by the caller's clock (`gap`) sizes the next slice to
  // PAST_GAP_AIM of it at that pace, and the slices grow past that by PAST_BUDGET_REGAIN alone: where the page waits
  // for the card to show a frame (a visible tab), the older slice is always done by the next ask, so the doubling
  // alone took the slices to PAST_BUDGET_MOST and held every tab of the browser a second a frame (200 000
  // particles from the defaults on the RTX 3070, 15.12.2026)
  function paceReady (gap: number) {
    const held = gap > PAST_GAP_MOST && pastFences[0] !== null
    if (held) {
      pastBudgetMost = Math.max(Math.min(pastBudgetMost, pastBudget * PAST_GAP_AIM / gap), PAST_BUDGET_LEAST)
      pastBudget = Math.min(pastBudget, pastBudgetMost)
    }
    const older = pastFences[0]
    if (!older || !pastFences[1]) return true
    if (gl.getSyncParameter(older, gl.SYNC_STATUS) !== gl.SIGNALED) {
      pastWaits++
      return false
    }
    gl.deleteSync(older)
    pastFences[0] = pastFences[1]
    pastFences[1] = null
    if (!held) pastBudgetMost = Math.min(pastBudgetMost * PAST_BUDGET_REGAIN, PAST_BUDGET_MOST)
    if (pastWaits === 0 && !held) pastBudget = Math.min(pastBudget * 2, pastBudgetMost)
    else if (pastWaits >= 2) pastBudget = Math.max(pastBudget / 2, PAST_BUDGET_LEAST)
    pastWaits = 0
    return true
  }

  // Sends the newborn up and carries them through their past: all that is left of it, or with `paced` a slice
  // the card does in about a frame (none while it is still on the last). The steps, their numbers and their
  // step numbers are the same either way, and in a past drawn whole the draws they come in, so the field the past ends
  // in is too, to the byte. A past begun before newborn
  // came is carried to its end first, and theirs follows; what the scene has since made anew or taken away
  // is no longer the past's to carry
  function carryPast (input: FieldInput, paced: boolean) {
    const count = input.fieldCount
    placeSpent = 0
    // Newborn being placed that the scene has since made anew or taken away: what is newborn now is placed from
    // the start
    if (placing && (input.fieldBorn < placeTo || count < placeTo)) {
      input.fieldBorn = Math.min(input.fieldBorn, placeFrom)
      placing = false
      placeInput = null
    }
    if (pastLeft > 0) {
      pastTo = Math.min(pastTo, input.fieldBorn, count)
      if (pastTo <= pastFrom) {
        pastLeft = 0
        held = Math.min(pastFrom, count)
      }
    }
    if (paced && !paceReady(input.fieldGap)) return
    let budget = paced ? pastBudget : Infinity
    let carried = false
    for (;;) {
      if (pastLeft === 0) {
        if (!placing && (input.fieldBorn >= count || input.fieldPending)) break
        if (!begin(input, paced)) break
        continue
      }
      // The past's own program, and the frame's a step a draw for its last steps, which a frame sees, and on the page
      // until the driver has the past's: the steps a draw holds, and those the slice has room for with their draws
      const particles = pastTo - pastFrom
      const frame = frameFor(input.step.gates)
      if (!frame) break
      const unseen = pastLeft > PAST_SEEN
      const own = unseen && (parallel || whole) ? pastVariants.take(frame.gates, whole)?.matter ?? null : null
      // A past run in passes is taken a stretch of a pass at a time, weighed by the particles that move in it
      const stood = pastSteps - pastLeft
      const alike = unseen ? pastLeft - PAST_SEEN : pastLeft
      const into = drawStart(stood)
      const stretch = redrawSpan > 0 ? Math.min(passStretch() - into, redrawSpan - stood % redrawSpan, alike) : alike
      const moving = (redrawSpan > 0 ? particles * passShare(stood - into, passStretch()) : particles) * (unseen ? 1 : SEEN_WORK)
      const most = own && !gasMapped(input.step) ? Math.max(Math.floor(PAST_DRAW_MOST / moving), 1) : 1
      const room = paced ? Math.floor(budget / (moving + PAST_DRAW / most)) : stretch
      if (room <= 0 && carried) break
      let steps = Math.min(Math.max(room, 1), stretch)
      // A past drawn whole takes whole draws, as many as come nearest to the slice's room, and one at least: rounded down,
      // a slice of 200 000 particles left half its room empty and their past took a quarter longer
      if (whole && steps < stretch) {
        const draws = Math.round((into + steps) / most) - Math.floor(into / most)
        if (draws <= 0 && carried) break
        steps = Math.min((Math.floor(into / most) + Math.max(draws, 1)) * most - into, stretch)
      }
      const draws = carry(input, steps, own ?? frame.matter, most, unseen ? null : frame.picture)
      carried = true
      if (paced) budget -= steps * moving + draws * PAST_DRAW
    }
    if (pastLeft === 0) pastInput = null
    if (paced && carried) {
      // A context with no fences (a stand-in) holds none, and is never waited for
      const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) ?? null
      if (pastFences[0]) pastFences[1] = fence
      else pastFences[0] = fence
      gl.flush()
    }
  }

  // Whether a field of these gates can be stepped now: not while the first step of a scene that began with no field
  // compiles, its newborn waiting to go up until it is there
  const stands = (gates: number) => frameFor(gates) !== null
  const coming = (gates: number) => !stands(gates) && !frameVariants.failed[gates]

  function settle (input: FieldInput) {
    if (stands(input.step.gates)) carryPast(input, input.fieldPaced)
  }

  // A frame that moves the field finds every particle through its past, whatever is left of it run now
  function step (input: FieldInput) {
    const count = input.fieldCount
    reserve(count)
    if (count === 0) frameLeftOut = 0
    const target = count > 0 ? frameFor(input.step.gates) : null
    if (!target) {
      held = 0
      return
    }
    carryPast(input, false)
    held = count
    found.flown = flown
    found.newbornFrom = newbornFrom
    found.newbornFlight = newbornFlight
    found.pairStood = pairStood
    prepare(input, target.matter)
    stepOnce(input, target.matter, 0, count, input.fieldTick)
    see(input)
    flown = input.step.speed
    newbornFrom = Infinity
    newbornFlight = NaN
    const s = input.step
    pairStood = s.holeVelX === 0 && s.holeVelY === 0 && s.holeVelZ === 0 && s.companionVelX === 0 && s.companionVelY === 0 && s.companionVelZ === 0
  }

  function see (input: FieldInput) {
    const picture = lastFrame?.picture
    if (!picture || held === 0) return
    prepare(input, picture)
    seeOnce(picture, 0, held, view.seenTo)
    view.seenTo = Infinity
  }

  // The gas of matter in orbit as the step is about to find it: the census of the records, then its means,
  // which the step's collisions and pressure read (gasMeet in field_step.ts). The map is made the first time
  // a gas is asked for. Leaves `step`, the step's program, in use, the frame buffer unbound and the viewport for the
  // caller to set
  function takeGas (count: number, collisions: number, pressure: number, step: WebGLProgram) {
    if (!gasSums) {
      gasSums = floatTarget(gl, TEXTURE_UNITS.gasSums, GAS_SIDE + 2, GAS_SIDE, gl.RGBA32F)
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.gasMeans)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, GAS_SIDE * 2, GAS_SIDE, 0, gl.RGBA, gl.FLOAT, null)
      gasMeansFramebuffer = gl.createFramebuffer()
      gl.bindFramebuffer(gl.FRAMEBUFFER, gasMeansFramebuffer)
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, gasMeansTexture, 0)
      gl.activeTexture(gl.TEXTURE0)
    }
    const told = collisions !== mapCollisionsSent || pressure !== mapPressureSent
    mapCollisionsSent = collisions
    mapPressureSent = pressure
    gl.useProgram(gasCensusProgram)
    gl.uniform4fv(gasUniforms.step, numbers)
    if (told) {
      fillGas(gasNumbers, collisions, pressure, true)
      gl.uniform4fv(gasUniforms.gas, gasNumbers)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, gasSums.framebuffer)
    gl.viewport(0, 0, GAS_SIDE + 2, GAS_SIDE)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.bindVertexArray(stepArrays[current])
    gl.drawArrays(gl.POINTS, 0, count)
    // The means are written, not blended
    gl.disable(gl.BLEND)
    gl.bindVertexArray(coverArray)
    gl.bindFramebuffer(gl.FRAMEBUFFER, gasMeansFramebuffer)
    // The map's second half and the change of the mass are Pressure's: with none, neither is made
    gl.viewport(0, 0, pressure > 0 ? GAS_SIDE * 2 : GAS_SIDE, GAS_SIDE)
    gl.useProgram(gasMeansProgram)
    if (told) gl.uniform4fv(gasUniforms.means, gasNumbers)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    gl.enable(gl.BLEND)
    gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.useProgram(step)
  }

  function lightRing (input: FieldInput) {
    if (!ringKept) return
    const fed = input.step.ringEnergy !== null
    if (!fed && !input.ringClear) return
    gl.bindFramebuffer(gl.FRAMEBUFFER, view.ringFramebuffer)
    gl.viewport(0, 0, RING_BINS, 2)
    if (input.ringClear) {
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
    }
    if (fed) {
      // What the particles left this step is added, each in the bin of its direction, and then all of it
      // fades by the share a step keeps, with the field taken away too
      if (held > 0) {
        gl.blendFunc(gl.ONE, gl.ONE)
        gl.useProgram(depositProgram)
        gl.uniform1f(depositPhase, input.ringTurned)
        gl.bindVertexArray(view.deposits[view.current])
        gl.drawArrays(gl.POINTS, 0, held)
      }
      gl.blendFunc(gl.ZERO, gl.CONSTANT_ALPHA)
      gl.blendColor(0, 0, 0, input.ringKeep)
      gl.useProgram(coverProgram)
      gl.bindVertexArray(coverArray)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      gl.bindVertexArray(null)
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    }
    input.ringClear = false
  }

  const bindMatter = () => gl.bindBuffer(gl.ARRAY_BUFFER, buffers[current])
  const bindPicture = () => gl.bindBuffer(gl.ARRAY_BUFFER, view.buffers[view.current])
  function bindStrokes () {
    bindMatter()
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.color, 4, gl.UNSIGNED_BYTE, true, FIELD_STRIDE, FIELD_COLOR_OFFSET)
    bindPicture()
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.segment, 4, gl.FLOAT, false, PICTURE_STRIDE, PICTURE_SEGMENT_OFFSET)
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.style, 4, gl.FLOAT, false, PICTURE_STRIDE, PICTURE_STYLE_OFFSET)
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.heat, 1, gl.FLOAT, false, PICTURE_STRIDE, PICTURE_HEAT_OFFSET)
  }

  function bindSecondStrokes () {
    bindPicture()
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.segment, 4, gl.FLOAT, false, PICTURE_STRIDE, PICTURE_SECOND_OFFSET)
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.secondLight, 3, gl.FLOAT, false, PICTURE_STRIDE, PICTURE_SECOND_LIGHT_OFFSET)
  }

  function bindStands () {
    bindMatter()
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.fieldPlace, 4, gl.FLOAT, false, FIELD_STRIDE, 0)
    bindPicture()
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.fieldLeftAt, 3, gl.FLOAT, false, PICTURE_STRIDE, PICTURE_LEFT_AT_OFFSET)
    gl.vertexAttribPointer(ATTRIBUTE_LOCATIONS.fieldSecondLeftAt, 3, gl.FLOAT, false, PICTURE_STRIDE, PICTURE_SECOND_LEFT_AT_OFFSET)
  }

  // A copy holds a field through its past: what is left of a past under way runs first. A paced past is the
  // page's, which keeps no copies, and a film's is whole before its first frame, so this waits for nothing
  function save (into: FieldCopy | null, second: FieldView | null = null): FieldCopy {
    if (placing && placeInput) carryPast(placeInput, false)
    if (pastLeft > 0 && pastInput) carryPast(pastInput, false)
    const copy = into ?? { records: null, pictures: null, held: 0, seenTo: Infinity, second: null, ring: null, claims: [], flown: NaN, newbornFrom: Infinity, newbornFlight: NaN, pairStood: true }
    copy.records = copyBuffer(gl, copy.records, held * FIELD_STRIDE)
    copyBytes(gl, buffers[current], copy.records.buffer, held * FIELD_STRIDE)
    copy.held = held
    claims.save(copy.claims)
    copy.flown = flown
    copy.newbornFrom = newbornFrom
    copy.newbornFlight = newbornFlight
    copy.pairStood = pairStood
    savePicture(first, copy)
    if (second) savePicture(second, copy.second ??= { pictures: null, ring: null, seenTo: 0 })
    else dropPicture(copy)
    return copy
  }
  function savePicture (of: FieldView, copy: PictureCopy) {
    copy.pictures = copyBuffer(gl, copy.pictures, held * PICTURE_STRIDE)
    copyBytes(gl, of.buffers[of.current], copy.pictures.buffer, held * PICTURE_STRIDE)
    copy.seenTo = of.seenTo
    if (ringKept) {
      copy.ring = copyTarget(gl, copy.ring, RING_BINS, 2, gl.R16F)
      copyPixels(gl, of.ringFramebuffer, copy.ring.framebuffer, RING_BINS, 2)
    }
  }
  function loadPicture (of: FieldView, copy: PictureCopy, count: number) {
    if (copy.pictures) copyBytes(gl, copy.pictures.buffer, of.buffers[of.current], count * PICTURE_STRIDE)
    of.seenTo = copy.seenTo
    if (ringKept && copy.ring) copyPixels(gl, copy.ring.framebuffer, of.ringFramebuffer, RING_BINS, 2)
  }
  // A copy's second view lets its memory go
  function dropPicture (copy: FieldCopy) {
    if (copy.second?.pictures) gl.deleteBuffer(copy.second.pictures.buffer)
    dropTarget(gl, copy.second?.ring ?? null)
    copy.second = null
  }

  // The copy's field takes the place of a past under way
  function load (copy: FieldCopy) {
    reserve(copy.held)
    if (copy.records) copyBytes(gl, copy.records.buffer, buffers[current], copy.held * FIELD_STRIDE)
    loadPicture(first, copy, copy.held)
    if (copy.second && views[1]) loadPicture(views[1], copy.second, copy.held)
    held = copy.held
    pastLeft = 0
    pastInput = null
    placing = false
    placeInput = null
    claims.load(copy.claims)
    flown = copy.flown
    newbornFrom = copy.newbornFrom
    newbornFlight = copy.newbornFlight
    pairStood = copy.pairStood
  }

  function drop (copy: FieldCopy) {
    if (copy.records) gl.deleteBuffer(copy.records.buffer)
    if (copy.pictures) gl.deleteBuffer(copy.pictures.buffer)
    dropTarget(gl, copy.ring)
    dropPicture(copy)
    copy.records = null
    copy.pictures = null
    copy.ring = null
  }

  // The records of the particles the last step moved, read back from the card into a new array,
  // FIELD_FLOATS floats each (step_record.ts). The read waits until the card has done all it was handed,
  // so it is for scene.measure, asked on demand: no frame calls it
  function read () {
    const records = new Float32Array(held * FIELD_FLOATS)
    if (held === 0) return records
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[current])
    gl.getBufferSubData(gl.ARRAY_BUFFER, 0, records)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    return records
  }

  function dispose () {
    for (let side = 0; side < 2; side++) {
      gl.deleteBuffer(buffers[side])
      gl.deleteVertexArray(stepArrays[side])
    }
    for (const one of views) {
      for (const buffer of one.buffers) gl.deleteBuffer(buffer)
      for (const array of [...one.deposits, ...one.arrays]) gl.deleteVertexArray(array)
      gl.deleteFramebuffer(one.ringFramebuffer)
      gl.deleteTexture(one.ringTexture)
    }
    gl.deleteVertexArray(coverArray)
    gl.deleteTexture(gasMeansTexture)
    gl.deleteFramebuffer(gasMeansFramebuffer)
    if (gasSums) {
      gl.deleteFramebuffer(gasSums.framebuffer)
      gl.deleteTexture(gasSums.texture)
    }
    for (const program of made) gl.deleteProgram(program)
    frameVariants.dispose()
    pastVariants.dispose()
    for (const fence of pastFences) if (fence) gl.deleteSync(fence)
  }

  // The steps of the past still to run, and in all: while newborn are being placed, those their past will take
  // (one at least) and a step for each newborn still to place, so a placing of seconds (the stream's state,
  // newborn_swirl.ts) is seen going down
  // and, while the far end's births are laid for a past run in passes, a step for each still to lay (streamToLay)
  const laying = () => placeInput !== null && placeInput.fieldRedrawn && fallLaying
  const past = () => pastLeft > 0 ? pastLeft : placing ? Math.max(placeSettle, 1) + placeTo - placeAt + (laying() ? streamToLay() : 0) : 0
  const pastSpan = () => pastLeft > 0 ? pastSteps : placing ? Math.max(placeSettle, 1) + placeTo - placeFrom + (laying() ? SWIRL_NODES : 0) : 0
  return { stands, coming, settle, past, pastSpan, placeSpent: () => placeSpent, step, leftOut: () => frameLeftOut, drawWhole: () => { whole = true }, waiting, first, createView, take, see, forgetPicture, lightRing, ringKept, count: () => held, bindStrokes, bindSecondStrokes, bindStands, bindMatter, bindPicture, save, load, drop, read, dispose }
}
