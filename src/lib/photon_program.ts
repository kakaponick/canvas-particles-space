// The photon program: draws the photons of the space sheet's flash (photons.ts) as strokes on the sheet, over
// the finished frame after the sheet's lines, riding its surface as the lit lines do. Each photon is
// PHOTON_PIECES pieces of its own path, from where it is at the run's time back along its trail, read from
// the table `tracePhotons` filled, which stands on the graphics card as a texture: places of the medium light
// runs in, which the program lays on the sheet by the sheet's own measure (MEASURE_GLSL in light_front.ts),
// where matter that far from the hole stands. The main thread traces the table again when the place the
// scene traces from (followFlash in photons.ts) or the count changes, and draws it moved to where the flash
// stands; a frame hands over a few uniforms and one instanced draw. Off (Photons 0), nothing of it is
// traced, bound or drawn

import { ATTRIBUTE_LOCATIONS, createProgram, finishProgram, startProgram, type ProgramBuild } from './gl_program'
import { getUniforms, put4, rowUniforms, setUniform1f, setUniform4f, type CachedUniform } from './gl_uniforms'
import { declareRows, type UniformRows } from './uniform_rows'
import { MODERN_VERTEX, OVER_FRAME_ROWS, QUAD_VERTEX_COUNT, STROKE_REACH } from './stroke_shaders'
import { SHEET_GLSL } from './sheet_glsl'
import { SHEET_UNIFORMS, sendSheet, type GridSettings } from './space_grid'
import { TEXTURE_UNITS } from './texture_units'
import { MAX_PHOTONS, PHOTON_COLUMNS, PHOTON_CORE_AFTER, PHOTON_CORE_BEFORE, PHOTON_SAMPLES, PHOTON_TICK, createPhotonClock, tickTime, traceKerrPhotons, tracePhotons, type PhotonClock } from './photons'
import { MEASURE_GLSL, copyMedium, createLightMedium, mediumIn, mediumKerr, sameField, type LightMedium } from './light_front'
import { createSceneColor, type SceneColor } from './scene_color'

// The pieces a photon's trail is drawn in: what the vertex work holds it to. A photon held at the photon
// sphere runs round the throat's rim a radian for each radius of run, and a straight piece cuts inside the
// rim by its angle squared over 8 of the rim's radius: 32 keep a trail a whole turn long, 6.3 radii, within
// half a percent of it (under a line's width: 0.9 px of a rim of 173 px at 720p, where 16 cut 3.8 px), and
// the default trail of 2 radii within a twentieth of a percent
const PHOTON_PIECES = 32

// The packed uniforms the photons' vertex shader reads (uniform_rows.ts), a row's components in the order
// they are packed: the frame, the scene camera's zoom and shake as Sheet Marks read them, then its own
export const PHOTON_ROWS = {
  frame: OVER_FRAME_ROWS.frame,
  lens: OVER_FRAME_ROWS.lens,
  jolt: OVER_FRAME_ROWS.jolt,
  // How far the light has run and the trail's length, both in throat radii of coordinate time, the run a
  // taken photon fades out over, the stroke's width in CSS pixels
  run: ['length', 'trail', 'fade', 'width'],
  // The nearer black hole's distance from the camera as a share of the main one's (0 = nothing is in front),
  // as the sheet takes it; 1 to draw a trail even, not fading toward its tail (a dash)
  hole: ['front', 'even', '', ''],
  // The throat's radius in the plane's units, how far the flash stands on the sheet from where it was
  // traced, in throat radii
  place: ['throat', 'shift.x', 'shift.y', ''],
  // The table's clock (photons.ts, PhotonClock): the run its core is centred at, the sample it stands at,
  // the ticks' spread past it, and the run at its last sample
  ticks: ['core', 'first', 'spread', 'last']
} as const satisfies UniformRows

// Those its fragment shader reads: the photons' colour, the frame's height, and the main hole's shadow with
// the radii Hole Clearing takes
export const PHOTON_LIGHT_ROWS = {
  color: OVER_FRAME_ROWS.color,
  frame: OVER_FRAME_ROWS.frame,
  shadow: OVER_FRAME_ROWS.shadow
} as const satisfies UniformRows

// The table's clock, the text of tickAt and tickTime in photons.ts: the sample a run stands at and the run at
// a sample, PHOTON_TICK apart round the core and spreading past it. A mirror of pnpm test holds the two texts
// together (photonTick in scripts/mirrors/rows.mjs)
const PHOTON_CLOCK_GLSL = `
  const float TICK = ${PHOTON_TICK};
  const float CORE_BEFORE = ${PHOTON_CORE_BEFORE.toFixed(1)};
  const float CORE_AFTER = ${PHOTON_CORE_AFTER.toFixed(1)};

  // The samples a run v from the core's centre stands from it, on a side whose core reaches "edge" radii of run
  float ticksFrom (float v, float edge) {
    return v <= edge ? v / TICK : edge / TICK + asinh(u_ticks_spread * (v - edge) / TICK) / u_ticks_spread;
  }

  // ticksFrom the other way: the run from the core's centre k samples from it
  float runFrom (float k, float edge) {
    float inCore = edge / TICK;
    return k <= inCore ? k * TICK : edge + TICK * sinh(u_ticks_spread * (k - inCore)) / u_ticks_spread;
  }

  // The sample, fractional, that run t stands at in the table
  float tickAt (float t) {
    float u = t - u_ticks_core;
    return u < 0.0 ? u_ticks_first - ticksFrom(-u, CORE_BEFORE) : u_ticks_first + ticksFrom(u, CORE_AFTER);
  }

  // The run at sample k of the table
  float tickTime (float k) {
    float off = k - u_ticks_first;
    return off < 0.0 ? u_ticks_core - runFrom(-off, CORE_BEFORE) : u_ticks_core + runFrom(off, CORE_AFTER);
  }
`

export const photonVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;  // quad corner: x picks the end of the piece, y the side

  uniform highp sampler2D u_table; // each photon's places at the runs of its clock (x, y, throat radii), its velocity past the table, the time it was taken (-1 = never) and whether its places are the medium's (1) or the sheet's plane's (0)
  uniform float u_tableFrom;  // the row the drawer's block of the table starts at (PhotonTables)
${declareRows(PHOTON_ROWS)}
${SHEET_GLSL}
${MEASURE_GLSL}
${PHOTON_CLOCK_GLSL}
  out vec2 v_ends;            // distance along the piece from its start and from its end
  out float v_across;         // signed distance from its axis
  out float v_halfWidth;
  out float v_light;          // how bright, 0 to 1: the trail fades toward its tail, a taken photon as it fades out
  out float v_front;          // 1 for a piece nearer the camera than the holes, which passes in front of the shadow

  const int PIECES = ${PHOTON_PIECES};
  const float PIECES_F = ${PHOTON_PIECES}.0;
  const int SAMPLES = ${PHOTON_SAMPLES};

  // Where photon "row" is at coordinate time t, in throat radii from the hole: between the table's two samples
  // round it, weighed by the run (the sample's index is no even measure of it where the ticks grow), or past
  // the table flying on straight at its last velocity
  vec2 photonAt (int row, float t) {
    float tick = tickAt(t);
    if (tick >= float(SAMPLES - 1)) {
      vec2 last = texelFetch(u_table, ivec2(SAMPLES - 1, row), 0).xy;
      return last + texelFetch(u_table, ivec2(SAMPLES, row), 0).xy * (t - u_ticks_last);
    }
    // At run 0 a card's floats may put the tick a hair below the first sample
    float i = max(floor(tick), 0.0);
    float from = tickTime(i);
    vec2 a = texelFetch(u_table, ivec2(int(i), row), 0).xy;
    vec2 b = texelFetch(u_table, ivec2(int(i) + 1, row), 0).xy;
    return mix(a, b, (t - from) / (tickTime(i + 1.0) - from));
  }

  // A traced place, in throat radii from the hole, in the sheet camera's space. A place of the medium
  // ("medium" above a half: the flash's photons) is laid on the sheet by its measure, where matter that far
  // from the hole stands; one of the sheet's own plane as it is
  vec3 onSheet (vec2 traced, float medium) {
    if (medium > 0.5) {
      float rho = length(traced);
      traced *= sheetRadius(rho, u_sheetShape_spin) / max(rho, 0.000001);
    }
    vec2 at = (traced + u_place_shift) * u_place_throat;
    return sheetSeen(at, sheetDepth(at) + sheetWave(at));
  }

  void main () {
    int photon = gl_InstanceID / PIECES;
    int piece = gl_InstanceID - photon * PIECES;
    int row = photon + int(u_tableFrom);
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_light = 0.0;
    v_front = 0.0;
    float run = u_run_length;
    float head = run - u_run_trail * float(piece) / PIECES_F;
    float tail = max(run - u_run_trail * float(piece + 1) / PIECES_F, 0.0);
    // A taken photon stays where it was taken and fades out over the fade's run from then
    vec2 fate = texelFetch(u_table, ivec2(SAMPLES + 1, row), 0).xy;
    float taken = fate.x;
    float left = taken < 0.0 ? 1.0 : 1.0 - clamp((run - taken) / max(u_run_fade, 0.0001), 0.0, 1.0);
    vec3 first = onSheet(photonAt(row, max(head, 0.0)), fate.y);
    vec3 last = onSheet(photonAt(row, tail), fate.y);
    float near = u_sheetV_near;
    if (head <= 0.0 || left <= 0.0 || (first.z < near && last.z < near)) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    // A piece nearer the camera than the holes passes in front of their shadow; one behind it is hidden by it
    if (u_hole_front > 0.0 && first.z + last.z < 2.0 * u_hole_front * (u_sheetO_at.z + u_sheetN_to.z * u_sheetWell_stands)) v_front = 1.0;
    // What lies nearer than the camera's near plane is cut off where the piece crosses it
    if (first.z < near || last.z < near) {
      vec3 cut = mix(first, last, (near - first.z) / (last.z - first.z));
      if (first.z < near) first = cut;
      else last = cut;
    }
    vec2 from = (u_lens_centre + (sheetScreen(first) - u_jolt_shake - u_lens_centre) * u_lens_zoom) * u_frame_ratio;
    vec2 to = (u_lens_centre + (sheetScreen(last) - u_jolt_shake - u_lens_centre) * u_lens_zoom) * u_frame_ratio;
    vec2 delta = to - from;
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    // A stroke thinner than a pixel is drawn one pixel wide and dimmed by the area it would cover
    float end = a_position.x * 0.5 + 0.5;
    float width = u_run_width * u_frame_ratio;
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    float alongPiece = mix(-extent, len + extent, end);
    float acrossPiece = a_position.y * extent;
    vec2 pixel = from + direction * alongPiece + normal * acrossPiece;

    v_ends = vec2(alongPiece, len - alongPiece);
    v_across = acrossPiece;
    v_halfWidth = halfWidth;
    // The trail fades from the photon toward its tail as the square of what is left of it
    float along = (float(piece) + end) / PIECES_F;
    float faded = u_hole_even > 0.0 ? 0.0 : along;
    v_light = (1.0 - faded) * (1.0 - faded) * left * width / drawWidth;

    // The screen has its first row at the top
    gl_Position = vec4(pixel.x / u_frame_size.x * 2.0 - 1.0, 1.0 - pixel.y / u_frame_size.y * 2.0, 0.0, 1.0);
  }
`

const photonFragmentShaderSource = `#version 300 es
  precision highp float;

${declareRows(PHOTON_LIGHT_ROWS)}

  in vec2 v_ends;
  in float v_across;
  in float v_halfWidth;
  in float v_light;
  in float v_front;
  out vec4 color;

  void main () {
    // Round caps, so the pieces of a trail join without a notch
    float beyondEnds = max(0.0, -min(v_ends.x, v_ends.y));
    float alpha = v_light * clamp(v_halfWidth + 0.5 - length(vec2(beyondEnds, v_across)), 0.0, 1.0);
    // A photon behind the hole does not cross its shadow or its ring, as the sheet's lines do not
    if (v_front < 0.5 && u_shadow_gone > 0.0) alpha *= smoothstep(u_shadow_gone + 1.0, u_shadow_whole + 2.0, length(vec2(gl_FragCoord.x, u_frame_size.y - gl_FragCoord.y) - u_shadow_centre));
    color = vec4(u_color_light * alpha, 1.0);
  }
`

// The settings the photon program draws from, filled by the scene once a frame
export interface PhotonSettings {
  // The photons' brightness, a multiple of their colour (0: none, nothing of them is traced or drawn)
  brightness: number
  // How many photons the flash sends
  count: number
  // Where the flash went off on the sheet, in throat radii from the main hole (x along the plane's first
  // direction, y along its second, as sheetPoint takes them; the scene holds it on the sheet), where on the
  // sheet the photons are traced from (photons.ts, followFlash; NaN: nowhere yet), and how far its light has
  // run, in throat radii of coordinate time
  x: number
  y: number
  traceX: number
  traceY: number
  // The main hole's spin along the sheet's normal, above 0 turning the plane's first direction toward its
  // second (GridSettings.spin times its spinSense): round a spin at the real strength the flash's photons are
  // Kerr's light, traced on the sheet (traceKerrPhotons)
  spin: number
  // The medium the flash's photons are traced in (light_front.ts), the one Light Front and Light Path run in,
  // as last traced (followFlash); its spin is `spin`
  medium: LightMedium
  run: number
  // How far back along its path a photon's trail reaches, in radii of run; the width of a stroke in CSS pixels;
  // the run over which a photon taken by the hole fades out
  trail: number
  width: number
  fade: number
  // Their colour
  color: SceneColor
  // Bumped by whoever fills the settings when what the table is filled from changes in a way x, y and the count
  // do not say (Sheet Beams' lanes and well); 0 for the flash's photons
  version: number
}

export function createPhotonSettings (): PhotonSettings {
  return { brightness: 0, count: 0, x: 0, y: 0, traceX: NaN, traceY: NaN, spin: 0, medium: createLightMedium(), run: 0, trail: 0, width: 1, fade: 1, color: createSceneColor(), version: 0 }
}

export interface PhotonDrawer<S extends PhotonSettings = PhotonSettings> {
  // Draws the photons over what is bound, through the sheet as `grid` lays it, at the scene camera's zoom
  // (centre zoomX, zoomY, in CSS pixels) and shake, hidden behind the main hole's shadow (where the frame has it
  // and the radii the clearing takes, in device pixels; a radius of 0: no shadow) unless nearer the camera than
  // the holes (front, as the sheet takes it), their light, in the screen's numbers, the share `seen` the
  // camera's own climb out of the holes' wells gives all it sees. Traces them first when the flash's place or
  // the count changed
  draw: (photons: S, grid: GridSettings, zoomX: number, zoomY: number, zoom: number, shakeX: number, shakeY: number,
    width: number, height: number, pixelRatio: number, shadow: readonly [number, number, number, number], front: number, seen: number) => void
  // Forgets what the table was traced for, so the next draw traces it again: the scene went back to a copy of
  // itself (load in scene.ts), where a version may stand for another table
  forget: () => void
  dispose: () => void
}

// The flash's photons fill the table by tracing them from the flash's place in their medium: the place of it
// the sheet shows there (mediumIn), or round a spin at the real strength the sheet's own (Kerr's light in its
// equator). A flash at the floor or within it, the well's bottom or a star's surface, sends nothing
function traceFlash (table: Float32Array, count: number, photons: PhotonSettings, clock: PhotonClock) {
  const medium = photons.medium
  if (mediumKerr(medium)) {
    traceKerrPhotons(table, count, photons.traceX, photons.traceY, photons.spin, clock)
    return
  }
  const seen = Math.hypot(photons.traceX, photons.traceY)
  const share = seen > 0 ? mediumIn(medium, seen) / seen : 0
  tracePhotons(table, count, photons.traceX * share, photons.traceY * share, clock, medium)
}

// The photons', the beams' and the field ring's tables, one texture on the photons' unit (G18), so no draw binds
// one in another's place: PHOTON_BLOCKS blocks of `rows` rows one above the other, a drawer's from row
// block * rows. Grown for the most photons a drawer asks, at least doubling, by a new image on the unit, no
// binding; `grown` counts the growths, after each of which every drawer sends its table, kept on the main thread,
// into its block again. Three blocks of MAX_PHOTONS rows are 12 288, within the 16 384 a desktop card takes
export interface PhotonTables {
  rows: number
  grown: number
  dispose: () => void
}
export const PHOTON_BLOCKS = 3

/** The photons' tables, a row a block until a drawer asks more. Made inside createParticleRenderer */
export function createPhotonTables (gl: WebGL2RenderingContext): PhotonTables {
  const texture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.photons)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, PHOTON_COLUMNS, PHOTON_BLOCKS, 0, gl.RG, gl.FLOAT, null)
  gl.activeTexture(gl.TEXTURE0)
  return { rows: 1, grown: 0, dispose: () => gl.deleteTexture(texture) }
}

// The tables grown to hold `count` rows a block, on the photons' unit, which holds their texture; what they held is
// gone, and each drawer sends its own again
function growTables (gl: WebGL2RenderingContext, tables: PhotonTables, count: number) {
  tables.rows = Math.min(Math.max(count, 2 * tables.rows), MAX_PHOTONS)
  tables.grown++
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.photons)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG32F, PHOTON_COLUMNS, PHOTON_BLOCKS * tables.rows, 0, gl.RG, gl.FLOAT, null)
  gl.activeTexture(gl.TEXTURE0)
}

// Hands the photons' program to the driver ahead of the first drawer, which takes it (createPhotonDrawer)
export function startPhotonProgram (gl: WebGL2RenderingContext) {
  return startProgram(gl, photonVertexShaderSource, photonFragmentShaderSource, { a_position: ATTRIBUTE_LOCATIONS.position })
}

/**
 * The photon program and its table, block `block` of `tables`; null when it does not build. Made inside
 * createParticleRenderer. `fill` fills the table for the settings it is drawn with, on the clock it sets: the
 * flash's photons by default, Sheet Beams' walk along the surface for the beams, the field's dashes for its
 * circle; `even` draws each trail at one brightness (dashes)
 */
export function createPhotonDrawer<S extends PhotonSettings = PhotonSettings> (gl: WebGL2RenderingContext, tables: PhotonTables, block: number,
  fill: (table: Float32Array, count: number, settings: S, clock: PhotonClock) => void = traceFlash, even = false,
  // The program, if startPhotonProgram already handed it to the driver
  started: ProgramBuild | null = null): PhotonDrawer<S> | null {
  const program = started ? finishProgram(gl, started) : createProgram(gl, photonVertexShaderSource, photonFragmentShaderSource, { a_position: ATTRIBUTE_LOCATIONS.position })
  if (!program) return null
  // Each uniform is sent only when its value changed (gl_uniforms.ts): the sheet's through sendSheet, the
  // photons' own by their rows
  const u = {
    ...getUniforms(gl, program, SHEET_UNIFORMS),
    ...rowUniforms(gl, program, PHOTON_ROWS),
    ...rowUniforms(gl, program, PHOTON_LIGHT_ROWS)
  }
  const setSheet = (uniform: CachedUniform, x: number, y: number, z: number, w: number) => setUniform4f(gl, uniform, x, y, z, w)
  const { tableFrom } = getUniforms(gl, program, ['tableFrom'] as const)

  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, 'u_table'), TEXTURE_UNITS.photons)
  gl.uniform1i(gl.getUniformLocation(program, 'u_mergerTable'), TEXTURE_UNITS.mergerTable)

  // The table on the main thread, grown to the most photons asked for so far; the tables' growths its block was
  // last sent after (-1: never); what it was traced for (NaN: nothing yet)
  let table = new Float32Array(0)
  let sentAfter = -1
  let tracedX = NaN
  let tracedY = NaN
  let tracedCount = 0
  let tracedVersion = NaN
  let tracedSpin = NaN
  const tracedMedium = createLightMedium()
  tracedMedium.strength = NaN
  // The table's clock, and the run at its last sample
  const clock = createPhotonClock()
  let lastRun = 0

  function draw (photons: S, grid: GridSettings, zoomX: number, zoomY: number, zoom: number, shakeX: number, shakeY: number,
    width: number, height: number, pixelRatio: number, shadow: readonly [number, number, number, number], front: number, seen: number) {
    const count = Math.min(Math.max(Math.round(photons.count), 1), MAX_PHOTONS)
    // The scene says where to trace from (followFlash); the table here only follows it
    if (photons.run <= 0 || Number.isNaN(photons.traceX)) return
    const x = photons.traceX
    const y = photons.traceY
    // The photons, the beams and the field's circle each have a block of the one table on this unit
    if (count > tables.rows) growTables(gl, tables, count)
    const traced = x !== tracedX || y !== tracedY || count !== tracedCount || photons.version !== tracedVersion || photons.spin !== tracedSpin || !sameField(photons.medium, tracedMedium)
    if (traced) {
      if (table.length < count * PHOTON_COLUMNS * 2) table = new Float32Array(count * PHOTON_COLUMNS * 2)
      fill(table, count, photons, clock)
      lastRun = tickTime(PHOTON_SAMPLES - 1, clock)
    }
    if (traced || sentAfter !== tables.grown) {
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.photons)
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, block * tables.rows, PHOTON_COLUMNS, count, gl.RG, gl.FLOAT, table, 0)
      gl.activeTexture(gl.TEXTURE0)
      sentAfter = tables.grown
    }
    if (traced) {
      tracedX = x
      tracedY = y
      tracedCount = count
      tracedVersion = photons.version
      tracedSpin = photons.spin
      copyMedium(tracedMedium, photons.medium)
    }

    gl.useProgram(program)
    setUniform1f(gl, tableFrom, block * tables.rows)
    sendSheet(setSheet, u, grid)
    put4(gl, u.frame, 'size.x', width, 'size.y', height, 'ratio', pixelRatio, '', 0)
    put4(gl, u.lens, 'centre.x', zoomX, 'centre.y', zoomY, 'zoom', zoom, '', 0)
    put4(gl, u.jolt, 'shake.x', shakeX, 'shake.y', shakeY, '', 0, '', 0)
    put4(gl, u.shadow, 'centre.x', shadow[0], 'centre.y', shadow[1], 'gone', shadow[2], 'whole', shadow[3])
    put4(gl, u.hole, 'front', front, 'even', even ? 1 : 0, '', 0, '', 0)
    put4(gl, u.run, 'length', photons.run, 'trail', Math.max(photons.trail, 0), 'fade', photons.fade, 'width', Math.max(photons.width, 0))
    put4(gl, u.place, 'throat', grid.throat, 'shift.x', photons.x - x, 'shift.y', photons.y - y, '', 0)
    put4(gl, u.ticks, 'core', clock.core, 'first', clock.first, 'spread', clock.spread, 'last', lastRun)
    const light = photons.brightness * seen
    put4(gl, u.color, 'light.r', photons.color.r * light, 'light.g', photons.color.g * light, 'light.b', photons.color.b * light, '', 0)
    // Brighter of the stroke and the frame, so the pieces of a trail and crossing trails do not add up
    gl.blendEquation(gl.MAX)
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT, count * PHOTON_PIECES)
    gl.blendEquation(gl.FUNC_ADD)
  }

  function forget () {
    tracedVersion = NaN
    tracedSpin = NaN
    tracedMedium.strength = NaN
  }

  function dispose () {
    gl.deleteProgram(program)
  }

  return { draw, forget, dispose }
}
