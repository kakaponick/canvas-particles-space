// The trails without the camera's own motion in them (Camera Trails off): while the camera stands the picture's fading light
// is the trail, as ever; a frame it moves in drops that light, which lies where the camera then saw it, and draws every
// particle's trail anew, from the places it went through to where it stands, as the camera sees them now.
//
// - The places: each particle's are kept on the card (steadyKeepVertexShaderSource), KNOTS of them over the FOLDS e-folds in
//   which a trail fades away, in as many buffers. One joins them every frame or two, and the one whose loss bends the
//   trail's light least goes (leastKnot), so they stand close where the trail is bright and far apart where it is dark.
//   A frame that draws them anew keeps its own first, the newer end of the first stretch.
// - A stretch between two places lays the light its particle gave off over the time between them, faded by the trails' own
//   rate, so the trails drawn anew hold what a camera that had stood here all along would have in them (within a chord of
//   the way, below). Laid into the trails they are the trails: the camera stops, and the light goes on fading from there.
// - A camera whose motion would leave a tail under SLIGHT pixels stands (Hand Float at its default: 0.05 px a frame): its
//   trails are the picture's own.
// - Nothing is kept, made or drawn while the setting is on; what was made goes when it is turned back on.
//
// Simplifications, taken as recommended (the operator's standing word of 09.12.2026, 27.12.2026):
// 1. A trail is KNOTS chords, not a frame's strokes each. It leaves out the way's bend within a chord, and a stretch the
//    rays sweep over a sixth of a turn round a hole's ring in the chord's time (rayTorn), which a frame's stroke would
//    draw. It stops holding for matter that turns far within a chord: 1 to 2 frames where a trail is bright, 8 where it
//    has faded, at Trail Fade 0.15; four times as long at 0.04. The whole would cost a draw of the field for each frame of
//    the trail, some 40 at the defaults.
// 2. A place keeps how far its stroke was drawn from where this text sees it, as it was then: the light's time and the
//    disc's stretch by the rays are taken at the camera's old place. It stops holding for matter near light's speed under a
//    fast camera. The whole would cost the step's own solve (step_retarded.ts) for every place, each frame.
// 3. Below Trail Fade 0.025 a trail drawn anew ends after LONGEST frames, its older light dropped; at Trail Fade 0, where
//    the picture never fades, a moving camera keeps the last four seconds. Longer would cost more places, or coarser ones.

import { MOTION_EYE_ROWS, MOTION_ROWS } from './camera_motion'
import { NEAR_DEPTH, POSE_SLOTS } from './camera_pose'
import { dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, getUniforms, put3, put4, rowUniforms, setUniform1f, setUniform2f, type RowUniforms } from './gl_uniforms'
import type { StepSettings } from './particle_simulation'
import { LEAST_MARGIN } from './step_bounds'
import {
  FIELD_LOOK_OFFSET, FIELD_STRIDE, PICTURE_HEAT_OFFSET, PICTURE_LEFT_AT_OFFSET, PICTURE_SECOND_LEFT_AT_OFFSET, PICTURE_SECOND_LIGHT_OFFSET, PICTURE_SECOND_OFFSET, PICTURE_SEGMENT_OFFSET,
  PICTURE_STRIDE, PICTURE_STYLE_OFFSET, fieldStepFragmentShaderSource
} from './step_record'
import {
  SEEN_AT_OFFSET, SEEN_MOVED_OFFSET, SEEN_SECOND_AT_OFFSET, SEEN_SECOND_STANDS_OFFSET, SEEN_STRIDE, SEEN_VARYINGS, STEADY_AT_OFFSET, STEADY_COLOUR_OFFSET,
  STEADY_LIFE_OFFSET, STEADY_LOOK_OFFSET, STEADY_OFF_OFFSET, STEADY_ROWS, STEADY_SECOND_AT_OFFSET, STEADY_SECOND_LOOK_OFFSET, STEADY_SECOND_OFF_OFFSET, STEADY_STRIDE,
  STEADY_VARYINGS, STRETCH_ROWS, steadyKeepVertexShaderSource, steadySeenVertexShaderSource, steadyVertexShaderSource
} from './steady_shaders'
import { ORDER_ROWS, PARTICLE_ROWS, QUAD_VERTEX_COUNT, steadyFragmentShaderSource } from './stroke_shaders'
import { sendStrokeOrder } from './system_pass'
import { TEXTURE_UNITS } from './texture_units'

// The places a trail is drawn through, and the e-folds of its light they span: what is older holds 0.25% of its light
const KNOTS = 12
const FOLDS = 6
// The longest a trail drawn anew is, 60 Hz frames: memory and the chord's length hold it
const LONGEST = 240
// How often a place joins the others, as a share of a trail's length over their number
const JOINS = 0.3
// The e-folds the places kept span before a trail is drawn by them, 86% of its light: until then, 0.2 s at the defaults
// after the setting is turned off or the field made anew, the frame's strokes are laid as ever
const FOLDS_FIRST = 2
// The longest tail, CSS pixels to an e-fold of its light, a camera taken as standing may leave
const SLIGHT = 0.5
// The nearest matter by which a camera's move is told, as a share of the pivot's depth
const NEAR_SHARE = 0.25
// The numbers a hole is kept by
const HOLE_SLOTS = 4
// Each attribute's location, in an array of its program's own
const KEEP_AT = { a_place: 0, a_look: 1, a_segment: 2, a_style: 3, a_secondStroke: 4, a_secondLight: 5, a_heat: 6, a_leftAt: 7, a_secondLeftAt: 8 } as const
const SEEN_AT = { a_at: 0, a_colour: 1, a_off: 2, a_secondAt: 3, a_secondOff: 4 } as const
const DRAW_AT = {
  a_newerSeen: 0, a_newerStands: 1, a_newerLife: 2, a_newerLook: 3, a_newerColour: 4, a_olderSeen: 5, a_olderStands: 6, a_olderLife: 7, a_olderLook: 8, a_nowLife: 9,
  a_nowLook: 10
} as const

const NAMES = ['keep', 'seen', 'stretch'] as const
type SteadyProgram = typeof NAMES[number]
export type SteadyPrograms = Record<SteadyProgram, ProgramBuild | null>

/** Hands the pass's programs to the driver: the one that keeps the places, the one that finds where the camera sees them now, the one that draws the stretches between them */
export function startSteadyPrograms (gl: WebGL2RenderingContext): SteadyPrograms {
  return {
    keep: startProgram(gl, steadyKeepVertexShaderSource, fieldStepFragmentShaderSource, KEEP_AT, STEADY_VARYINGS),
    seen: startProgram(gl, steadySeenVertexShaderSource, fieldStepFragmentShaderSource, SEEN_AT, SEEN_VARYINGS),
    stretch: startProgram(gl, steadyVertexShaderSource, steadyFragmentShaderSource, DRAW_AT)
  }
}

/** How the layers are seen: the picture's size, device pixels a CSS pixel, and the zoom they are drawn at */
export interface SteadyView {
  width: number
  height: number
  ratio: number
  zoom: number
  zoomX: number
  zoomY: number
}

// How long a trail drawn anew is that fades at `rate`, 60 Hz frames
const trailSpan = (rate: number) => Math.min(rate > 0 ? FOLDS / rate : Infinity, LONGEST)

/**
 * Which place of a trail goes as another joins, by its slot in `order`, newest first from 1 to `kept`, `ages` a slot's:
 * the oldest once the one before it is past the trail's end, else the one whose neighbours' chord bends the least light, a
 * chord missing its arc by the square of its time and holding light by its time and the fade
 */
export function leastKnot (order: ArrayLike<number>, ages: ArrayLike<number>, kept: number, rate: number) {
  if (ages[order[kept - 1]] >= trailSpan(rate)) return kept
  let least = Infinity
  let found = kept
  for (let k = 1; k < kept; k++) {
    const chord = ages[order[k + 1]] - (k > 1 ? ages[order[k - 1]] : 0)
    const bends = chord * chord * chord * Math.exp(-rate * ages[order[k]])
    if (bends < least) {
      least = bends
      found = k
    }
  }
  return found
}

function createSteadyPass (gl: WebGL2RenderingContext, builds: SteadyPrograms) {
  const keep = finishProgram(gl, builds.keep)
  const seen = finishProgram(gl, builds.seen)
  const stretch = finishProgram(gl, builds.stretch)
  if (!keep || !seen || !stretch) {
    for (const program of [keep, seen, stretch]) gl.deleteProgram(program)
    return null
  }
  for (const program of [keep, seen]) {
    gl.useProgram(program)
    gl.uniform1i(gl.getUniformLocation(program, 'u_behindShape'), TEXTURE_UNITS.shadowShape)
    gl.uniform1i(gl.getUniformLocation(program, 'u_rayImage'), TEXTURE_UNITS.rayImage)
  }
  const keepUniforms = {
    ...rowUniforms(gl, keep, STEADY_ROWS),
    ...rowUniforms(gl, keep, ORDER_ROWS),
    picture: getUniform(gl, keep, 'u_picture'),
    radius: getUniform(gl, keep, 'u_steadyRadius'),
    equator: gl.getUniformLocation(keep, 'u_steadyEquator')
  }
  const seenUniforms = {
    ...rowUniforms(gl, seen, STEADY_ROWS),
    ...getUniforms(gl, seen, ['face', 'ordered'] as const),
    carry: gl.getUniformLocation(seen, 'u_carry')
  }
  // The strokes' own by their names, which the renderer sends (sendStrokes)
  const stretchUniforms = {
    ...getUniforms(gl, stretch, ['resolution', 'pixelRatio', 'center', 'doppler', 'tintAhead', 'tintEdge', 'tintBehind', 'shiftToward', 'shiftAway', 'heatScale', 'energy', 'second', 'ordered'] as const),
    ...rowUniforms(gl, stretch, PARTICLE_ROWS),
    ...rowUniforms(gl, stretch, MOTION_ROWS),
    ...rowUniforms(gl, stretch, MOTION_EYE_ROWS),
    ...rowUniforms(gl, stretch, STEADY_ROWS),
    ...rowUniforms(gl, stretch, STRETCH_ROWS),
    ...rowUniforms(gl, stretch, ORDER_ROWS)
  }
  const arrayOf = (locations: Readonly<Record<string, number>>, divisor: number) => {
    const array = gl.createVertexArray()
    gl.bindVertexArray(array)
    for (const location of Object.values(locations)) {
      gl.enableVertexAttribArray(location)
      gl.vertexAttribDivisor(location, divisor)
    }
    gl.bindVertexArray(null)
    return array
  }
  const keepArray = arrayOf(KEEP_AT, 0)
  const seenArray = arrayOf(SEEN_AT, 0)
  const drawArray = arrayOf(DRAW_AT, 1)

  // The places kept, KNOTS and the one a frame keeps: each one's buffer, how many particles it holds, how long ago it was
  // kept (60 Hz frames), and the camera's pose, its pivot's depth and the holes then (HOLE_SLOTS each: where it stood in the
  // camera's frame, scene units, and its shadow's radius on the picture times its distance, 0 for none); and the two last
  // found, as the camera sees them
  const SLOTS = KNOTS + 1
  const buffers = Array.from({ length: SLOTS }, () => gl.createBuffer())
  const counts = new Int32Array(SLOTS)
  const ages = new Float64Array(SLOTS)
  const poses = new Float64Array(SLOTS * POSE_SLOTS)
  const pivots = new Float64Array(SLOTS)
  const holes = new Float64Array(SLOTS * 2 * HOLE_SLOTS)
  const found = [gl.createBuffer(), gl.createBuffer()]
  const carried = new Float32Array(12)
  // The main hole's equator in the camera's frame
  const equator = new Float32Array(9)
  // Room in each buffer, particles
  let room = 0

  function size (buffer: WebGLBuffer | null, bytes: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, bytes, gl.STATIC_COPY)
  }
  // Makes room for `count` particles; whether that dropped the places kept
  function reserve (count: number) {
    if (count <= room) return false
    room = Math.max(count, Math.ceil(room * 1.5))
    for (const buffer of buffers) size(buffer, room * STEADY_STRIDE)
    for (const buffer of found) size(buffer, room * SEEN_STRIDE)
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    return true
  }

  function sendSeen (u: RowUniforms<typeof STEADY_ROWS>, step: StepSettings) {
    put4(gl, u.steadyEye, 'vanish.x', step.vanishX, 'vanish.y', step.vanishY, 'focal', step.focal, 'unit', step.holeDepth / step.focal)
    put4(gl, u.steadySpin, 'main.x', step.spinShape, 'main.y', step.spinTurn, 'second.x', step.companionSpinShape, 'second.y', step.companionSpinTurn)
    put4(gl, u.steadyLens, 'mass', step.lensMass, 'growth', step.lensGrowth, 'image', step.frontAway > 0 ? step.rayImage : 0, 'past', step.clipMargin - LEAST_MARGIN)
  }
  // and the holes, as they stand this frame
  function sendHoles (u: RowUniforms<typeof STEADY_ROWS>, step: StepSettings) {
    put4(gl, u.steadyMain, 'centre.x', step.holeX, 'centre.y', step.holeY, 'radius', step.holeSeen, 'away', step.holeFront)
    put4(gl, u.steadySecond, 'centre.x', step.companionX, 'centre.y', step.companionY, 'radius', step.companionSeen, 'away', step.companionFront)
  }
  function keepHole (at: number, x: number, y: number, radius: number, away: number, step: StepSettings) {
    const deep = away * step.holeDepth / step.focal
    holes[at] = (x - step.vanishX) / step.focal * deep
    holes[at + 1] = (y - step.vanishY) / step.focal * deep
    holes[at + 2] = deep
    holes[at + 3] = radius * away
  }
  // or as one stood when a slot was kept, at `at` of `holes`, seen from where the camera stands now (carried)
  function sendHoleThen (uniform: RowUniforms<typeof STEADY_ROWS>['steadyMain'] | RowUniforms<typeof STEADY_ROWS>['steadySecond'], at: number, step: StepSettings) {
    const x = holes[at]
    const y = holes[at + 1]
    const z = holes[at + 2]
    const deep = carried[8] * x + carried[9] * y + carried[10] * z + carried[11]
    const there = holes[at + 3] > 0 && deep > NEAR_DEPTH
    const away = deep * step.focal / step.holeDepth
    put4(gl, uniform,
      'centre.x', there ? step.vanishX + (carried[0] * x + carried[1] * y + carried[2] * z + carried[3]) / deep * step.focal : 0,
      'centre.y', there ? step.vanishY + (carried[4] * x + carried[5] * y + carried[6] * z + carried[7]) / deep * step.focal : 0,
      'radius', there ? holes[at + 3] / away : 0, 'away', there ? away : 0)
  }
  // From the camera's frame as slot `slot` was kept to the frame of slot `now`: c' = A' (A^T (c - b) + (0, 0, the pivots'
  // step)) + b', A and b a pose's turn and move
  function carry (slot: number, now: number) {
    const was = slot * POSE_SLOTS
    const is = now * POSE_SLOTS
    const deeper = pivots[slot] - pivots[now]
    for (let row = 0; row < 3; row++) {
      let move = poses[is + 9 + row] + poses[is + row * 3 + 2] * deeper
      for (let column = 0; column < 3; column++) {
        let sum = 0
        for (let k = 0; k < 3; k++) sum += poses[is + row * 3 + k] * poses[was + column * 3 + k]
        carried[row * 4 + column] = sum
        move -= sum * poses[was + 9 + column]
      }
      carried[row * 4 + 3] = move
    }
  }

  // Runs the program in use over `count` points of the array bound into `into`, drawing nothing
  function feed (into: WebGLBuffer | null, count: number) {
    gl.bindBuffer(gl.ARRAY_BUFFER, null)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, into)
    gl.enable(gl.RASTERIZER_DISCARD)
    gl.beginTransformFeedback(gl.POINTS)
    gl.drawArrays(gl.POINTS, 0, count)
    gl.endTransformFeedback()
    gl.disable(gl.RASTERIZER_DISCARD)
    gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null)
  }
  function pointRecord (location: number, floats: number, stride: number, offset: number) {
    gl.vertexAttribPointer(location, floats, gl.FLOAT, false, stride, offset)
  }

  // Finds where the camera sees the places of slot `slot` now, into `into`
  function find (slot: number, now: number, step: StepSettings, into: WebGLBuffer | null) {
    carry(slot, now)
    gl.uniform4fv(seenUniforms.carry, carried)
    sendHoleThen(seenUniforms.steadyMain, slot * 2 * HOLE_SLOTS, step)
    sendHoleThen(seenUniforms.steadySecond, slot * 2 * HOLE_SLOTS + HOLE_SLOTS, step)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[slot])
    gl.vertexAttribPointer(SEEN_AT.a_at, 3, gl.FLOAT, false, STEADY_STRIDE, STEADY_AT_OFFSET)
    gl.vertexAttribIPointer(SEEN_AT.a_colour, 1, gl.UNSIGNED_INT, STEADY_STRIDE, STEADY_COLOUR_OFFSET)
    gl.vertexAttribIPointer(SEEN_AT.a_off, 1, gl.UNSIGNED_INT, STEADY_STRIDE, STEADY_OFF_OFFSET)
    gl.vertexAttribPointer(SEEN_AT.a_secondAt, 3, gl.FLOAT, false, STEADY_STRIDE, STEADY_SECOND_AT_OFFSET)
    gl.vertexAttribIPointer(SEEN_AT.a_secondOff, 1, gl.UNSIGNED_INT, STEADY_STRIDE, STEADY_SECOND_OFF_OFFSET)
    feed(into, counts[slot])
  }

  return {
    ages, reserve, stretch, uniforms: stretchUniforms,
    // Keeps where every particle of the matter's records and the picture's stands in slot `slot`
    keep (slot: number, count: number, step: StepSettings, pose: ArrayLike<number>, view: SteadyView, bindMatter: () => void, bindPicture: () => void) {
      const u = keepUniforms
      gl.useProgram(keep)
      sendSeen(u, step)
      sendHoles(u, step)
      sendStrokeOrder(gl, u, step)
      setUniform2f(gl, u.picture, view.width / view.ratio, view.height / view.ratio)
      setUniform1f(gl, u.radius, step.holeRadius * step.holeDepth / step.focal)
      for (let way = 0; way < 9; way += 3) {
        for (let row = 0; row < 3; row++) {
          equator[way + row] = pose[row * 3] * step.sheet.equator[way] + pose[row * 3 + 1] * step.sheet.equator[way + 1] + pose[row * 3 + 2] * step.sheet.equator[way + 2]
        }
      }
      gl.uniform3fv(u.equator, equator)
      gl.bindVertexArray(keepArray)
      bindMatter()
      pointRecord(KEEP_AT.a_place, 4, FIELD_STRIDE, 0)
      pointRecord(KEEP_AT.a_look, 3, FIELD_STRIDE, FIELD_LOOK_OFFSET)
      bindPicture()
      pointRecord(KEEP_AT.a_segment, 4, PICTURE_STRIDE, PICTURE_SEGMENT_OFFSET)
      pointRecord(KEEP_AT.a_style, 4, PICTURE_STRIDE, PICTURE_STYLE_OFFSET)
      pointRecord(KEEP_AT.a_secondStroke, 4, PICTURE_STRIDE, PICTURE_SECOND_OFFSET)
      pointRecord(KEEP_AT.a_secondLight, 3, PICTURE_STRIDE, PICTURE_SECOND_LIGHT_OFFSET)
      pointRecord(KEEP_AT.a_heat, 1, PICTURE_STRIDE, PICTURE_HEAT_OFFSET)
      pointRecord(KEEP_AT.a_leftAt, 3, PICTURE_STRIDE, PICTURE_LEFT_AT_OFFSET)
      pointRecord(KEEP_AT.a_secondLeftAt, 3, PICTURE_STRIDE, PICTURE_SECOND_LEFT_AT_OFFSET)
      feed(buffers[slot], count)
      gl.bindVertexArray(null)
      counts[slot] = count
      ages[slot] = 0
      pivots[slot] = step.holeDepth
      keepHole(slot * 2 * HOLE_SLOTS, step.holeX, step.holeY, step.holeSeen, step.holeFront, step)
      keepHole(slot * 2 * HOLE_SLOTS + HOLE_SLOTS, step.companionX, step.companionY, step.companionSeen, step.companionFront, step)
      for (let k = 0; k < POSE_SLOTS; k++) poses[slot * POSE_SLOTS + k] = pose[k]
    },
    // Draws the stretches between the slots of `order`, newest first, `kept` of them after the first, into the layers bound,
    // the stretches' program sent the strokes' own numbers
    draw (order: Int32Array, kept: number, step: StepSettings, rate: number, face: number, ordered: boolean) {
      const now = order[0]
      gl.useProgram(seen)
      sendSeen(seenUniforms, step)
      setUniform1f(gl, seenUniforms.face, face)
      setUniform1f(gl, seenUniforms.ordered, ordered ? 1 : 0)
      gl.bindVertexArray(seenArray)
      find(now, now, step, found[0])
      gl.useProgram(stretch)
      sendSeen(stretchUniforms, step)
      sendHoles(stretchUniforms, step)
      sendStrokeOrder(gl, stretchUniforms, step)
      setUniform1f(gl, stretchUniforms.ordered, ordered ? 1 : 0)
      const images = step.rayImage > 0 && step.frontAway > 0 ? 2 : 1
      for (let k = 0; k < kept; k++) {
        const newer = order[k]
        const older = order[k + 1]
        gl.useProgram(seen)
        gl.bindVertexArray(seenArray)
        find(older, now, step, found[(k + 1) % 2])
        gl.useProgram(stretch)
        gl.bindVertexArray(drawArray)
        put3(gl, stretchUniforms.steadyAges, 'newer', ages[newer], 'older', ages[older], 'rate', rate)
        const count = Math.min(counts[newer], counts[older], counts[now])
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[newer])
        gl.vertexAttribPointer(DRAW_AT.a_newerLife, 2, gl.FLOAT, false, STEADY_STRIDE, STEADY_LIFE_OFFSET - 4)
        gl.vertexAttribIPointer(DRAW_AT.a_newerColour, 1, gl.UNSIGNED_INT, STEADY_STRIDE, STEADY_COLOUR_OFFSET)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[older])
        gl.vertexAttribPointer(DRAW_AT.a_olderLife, 1, gl.FLOAT, false, STEADY_STRIDE, STEADY_LIFE_OFFSET)
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[now])
        gl.vertexAttribPointer(DRAW_AT.a_nowLife, 1, gl.FLOAT, false, STEADY_STRIDE, STEADY_LIFE_OFFSET)
        for (let image = 0; image < images; image++) {
          const look = image ? STEADY_SECOND_LOOK_OFFSET : STEADY_LOOK_OFFSET
          const at = image ? SEEN_SECOND_AT_OFFSET : SEEN_AT_OFFSET
          const stands = image ? SEEN_SECOND_STANDS_OFFSET : SEEN_MOVED_OFFSET
          setUniform1f(gl, stretchUniforms.second, image)
          gl.bindBuffer(gl.ARRAY_BUFFER, found[k % 2])
          gl.vertexAttribPointer(DRAW_AT.a_newerSeen, 3, gl.FLOAT, false, SEEN_STRIDE, at)
          gl.vertexAttribIPointer(DRAW_AT.a_newerStands, 1, gl.UNSIGNED_INT, SEEN_STRIDE, stands)
          gl.bindBuffer(gl.ARRAY_BUFFER, found[(k + 1) % 2])
          gl.vertexAttribPointer(DRAW_AT.a_olderSeen, 3, gl.FLOAT, false, SEEN_STRIDE, at)
          gl.vertexAttribIPointer(DRAW_AT.a_olderStands, 1, gl.UNSIGNED_INT, SEEN_STRIDE, stands)
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[newer])
          gl.vertexAttribIPointer(DRAW_AT.a_newerLook, 2, gl.UNSIGNED_INT, STEADY_STRIDE, look)
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[older])
          gl.vertexAttribIPointer(DRAW_AT.a_olderLook, 2, gl.UNSIGNED_INT, STEADY_STRIDE, look)
          gl.bindBuffer(gl.ARRAY_BUFFER, buffers[now])
          gl.vertexAttribIPointer(DRAW_AT.a_nowLook, 2, gl.UNSIGNED_INT, STEADY_STRIDE, look)
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT, count)
        }
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, null)
      gl.bindVertexArray(null)
    },
    dispose () {
      for (const buffer of [...buffers, ...found]) gl.deleteBuffer(buffer)
      for (const array of [keepArray, seenArray, drawArray]) gl.deleteVertexArray(array)
      for (const program of [keep, seen, stretch]) gl.deleteProgram(program)
    }
  }
}
type SteadyPass = NonNullable<ReturnType<typeof createSteadyPass>>

// Where the numbers of a camera stand after its pose: its place in the scene, its pivot's depth, its focal length and
// vanishing point, its zoom
const CAMERA_PLACE = POSE_SLOTS
const CAMERA_SLOTS = POSE_SLOTS + 10

/** The renderer's hand on the pass: its programs are started by the first frame that asks for it, its places kept only while it is asked */
export function createSteadyTrails (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null) {
  let builds: SteadyPrograms | null = null
  let pass: SteadyPass | null = null
  let failed = false
  // The slots: the one this frame keeps, then the places kept, newest first, then the free ones
  const order = Int32Array.from({ length: KNOTS + 1 }, (_, slot) => slot)
  let kept = 0
  // Whether the place the frame before kept joins the others, and how long since the last that did
  let joins = false
  let since = 0
  // The camera of the last frame (NaN: none), and of this one
  const camera = new Float64Array(CAMERA_SLOTS).fill(NaN)
  const stands = new Float64Array(CAMERA_SLOTS)

  function forget () {
    kept = 0
    joins = false
    since = 0
    camera.fill(NaN)
  }

  // How far the camera moved the picture since the last frame, CSS pixels, by what it moves most: its turn, its move past
  // matter near it, its zoom at the picture's corner. NaN on the first frame
  function moved (step: StepSettings, pose: ArrayLike<number>, view: SteadyView) {
    for (let k = 0; k < POSE_SLOTS; k++) stands[k] = pose[k]
    // Where it stands from the pivot: -A^T b
    for (let k = 0; k < 3; k++) stands[CAMERA_PLACE + k] = -(pose[k] * pose[9] + pose[3 + k] * pose[10] + pose[6 + k] * pose[11])
    stands[CAMERA_PLACE + 3] = step.holeDepth
    stands[CAMERA_PLACE + 4] = step.focal
    stands[CAMERA_PLACE + 5] = step.vanishX
    stands[CAMERA_PLACE + 6] = step.vanishY
    stands[CAMERA_PLACE + 7] = view.zoom
    stands[CAMERA_PLACE + 8] = view.zoomX
    stands[CAMERA_PLACE + 9] = view.zoomY
    let turned = 0
    for (let k = 0; k < 9; k++) turned += (stands[k] - camera[k]) * (stands[k] - camera[k])
    let went = Math.abs(stands[CAMERA_PLACE + 3] - camera[CAMERA_PLACE + 3])
    for (let k = CAMERA_PLACE; k < CAMERA_PLACE + 3; k++) went += Math.abs(stands[k] - camera[k])
    const corner = 0.5 * (view.width + view.height) / view.ratio
    const zoomed = Math.abs(view.zoom / camera[CAMERA_PLACE + 7] - 1) + Math.abs(step.focal / camera[CAMERA_PLACE + 4] - 1)
    const slid = Math.abs(stands[CAMERA_PLACE + 5] - camera[CAMERA_PLACE + 5]) + Math.abs(stands[CAMERA_PLACE + 6] - camera[CAMERA_PLACE + 6]) +
      (view.zoom - 1) * (Math.abs(stands[CAMERA_PLACE + 8] - camera[CAMERA_PLACE + 8]) + Math.abs(stands[CAMERA_PLACE + 9] - camera[CAMERA_PLACE + 9]))
    camera.set(stands)
    return (step.focal * (Math.sqrt(0.5 * turned) + went / (NEAR_SHARE * step.holeDepth)) + corner * zoomed + slid) * view.zoom
  }

  return {
    forget,
    /** Whether the trails can be drawn so: true where it is not asked; false while the driver still compiles the programs, the frame's strokes laid as ever meanwhile */
    ready (asked: boolean, whole: boolean) {
      if (!asked) {
        if (pass) {
          pass.dispose()
          pass = null
          forget()
        }
        return true
      }
      if (pass || failed) return true
      const started = !builds
      const made = builds ??= startSteadyPrograms(gl)
      if (!whole && (started || NAMES.some(name => !programDone(gl, made[name], parallel)))) return false
      pass = createSteadyPass(gl, made)
      builds = null
      failed = !pass
      return true
    },
    /**
     * Takes a stepped frame, `lasted` 60 Hz frames long, of `count` particles, the trails fading at `rate`: keeps their
     * places when one is to join, or when the frame draws the trails anew. Whether it does: the camera has moved
     */
    step (count: number, lasted: number, rate: number, step: StepSettings, pose: ArrayLike<number>, view: SteadyView, bindMatter: () => void, bindPicture: () => void) {
      if (!pass || count === 0) return false
      if (pass.reserve(count)) forget()
      const { ages } = pass
      if (joins) {
        const slot = kept < KNOTS ? kept + 1 : leastKnot(order, ages, kept, rate)
        const free = order[slot]
        order.copyWithin(1, 0, slot)
        order[0] = free
        kept = Math.min(kept + 1, KNOTS)
        since = 0
      }
      for (let k = 1; k <= kept; k++) ages[order[k]] += lasted
      since += lasted
      const tail = moved(step, pose, view) / lasted * Math.min(rate > 0 ? 1 / rate : Infinity, LONGEST)
      joins = kept === 0 || since >= trailSpan(rate) / KNOTS * JOINS
      const anew = tail > SLIGHT && kept > 0 && (kept === KNOTS || ages[order[kept]] * rate >= FOLDS_FIRST)
      if (joins || anew) pass.keep(order[0], count, step, pose, view, bindMatter, bindPicture)
      return anew
    },
    /** The program the stretches are drawn by and its uniforms, those of the strokes among them; null while there is none */
    get stretch () { return pass },
    /** Draws the trails anew into the layers bound, blended by adding; `face`: how far a shape's matter goes with the camera */
    draw (step: StepSettings, rate: number, face: number, ordered: boolean) {
      pass?.draw(order, kept, step, rate, face, ordered)
    },
    dispose () {
      pass?.dispose()
      if (builds) for (const name of NAMES) dropProgram(gl, builds[name])
    }
  }
}
