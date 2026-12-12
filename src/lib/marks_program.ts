// The marks program: draws the lines of Sheet Marks (sheet_marks.ts) over the finished frame, after the sheet's
// lines, each riding the sheet's surface as its lit lines do or standing in the sheet's own space. A line is a
// row of the marks' table, which stands on the graphics card as a texture uploaded only when the scene changes
// it; a frame hands each line a few uniforms and one instanced draw of its pieces and its arrowhead's two
// barbs, and a line drawn several times round the hole (a ring's arcs, the lines of one foot of the field)
// is that one draw too, each copy at a turn of its own: a draw a copy was up to 96 draws for the field's
// lines. Off (Light Path, Spin Axis Line, Drag Rings and Field Lines at 0) nothing of it is bound or drawn

import { ATTRIBUTE_LOCATIONS, createProgram, finishProgram, startProgram, type ProgramBuild } from './gl_program'
import { getUniforms, put4, rowUniforms, setUniform3f, setUniform4f, type CachedUniform } from './gl_uniforms'
import { declareRows, type UniformRows } from './uniform_rows'
import { MODERN_VERTEX, OVER_FRAME_ROWS, QUAD_VERTEX_COUNT, STROKE_REACH } from './stroke_shaders'
import { SHEET_GLSL } from './sheet_glsl'
import { SHEET_UNIFORMS, sendSheet, type GridSettings } from './space_grid'
import { MARK_POINTS, MARK_ROWS, MAX_MARK_COPIES, type SheetMarks } from './sheet_marks'
import { TEXTURE_UNITS } from './texture_units'

// The packed uniforms Sheet Marks' vertex shader reads (uniform_rows.ts), a row's components in the order
// they are packed: the frame, the scene camera's zoom and shake as the photons read them, then a line's own
export const MARKS_ROWS = {
  frame: OVER_FRAME_ROWS.frame,
  lens: OVER_FRAME_ROWS.lens,
  jolt: OVER_FRAME_ROWS.jolt,
  // The line's row of the table, its last point, the stretch drawn from and to (point indices)
  line: ['row', 'last', 'from', 'to'],
  // The point whose piece is left out (-1 = none)
  copy: ['skip', '', '', ''],
  // A star's twisted loop's light: the field at its pole over the field that resonates with its light (0 = a
  // plain line), and the row of the table that holds the loop's field along it
  glow: ['resonance', 'row', '', ''],
  // The stroke's width and the arrowhead's barbs in CSS pixels, 1 when the points carry their depth, the
  // nearer hole's distance as a share of the main one's (0 = nothing in front)
  style: ['width', 'barb', 'free', 'front']
} as const satisfies UniformRows

// Those its fragment shader reads: the line's colour, the frame's height, the main hole with the radii of
// the body's outline, and the dashes
export const MARKS_LIGHT_ROWS = {
  color: OVER_FRAME_ROWS.color,
  frame: OVER_FRAME_ROWS.frame,
  shadow: OVER_FRAME_ROWS.shadow,
  // A dash and its gap together, throat radii along the line (0 = solid), the dash's share of them; how soft
  // the stroke's edge is (0 = a hard line, 1 = a bell of light across it)
  dash: ['period', 'share', 'soft', '']
} as const satisfies UniformRows

export const marksVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;  // quad corner: x picks the end of the piece, y the side

  uniform highp sampler2D u_points; // a line's points a row: place on the plane and depth below the hole's, throat radii, and the length along the line to it; a star's loop's field along it in a row of its own
${declareRows(MARKS_ROWS)}
  uniform vec4 u_turns[${MAX_MARK_COPIES}];   // a copy each: the turn about the hole, round the line's own third direction, it is drawn at, as one direction (its cosine and sine); zw nothing
  uniform vec3 u_lineX;       // the line's own frame in the sheet's: its first, second and third directions (the sheet's own but for a star's dipole, whose third is its magnetic north pole)
  uniform vec3 u_lineY;
  uniform vec3 u_lineZ;
${SHEET_GLSL}
  out vec2 v_ends;            // distance along the piece from its start and from its end
  out float v_across;         // signed distance from its axis
  out float v_halfWidth;
  out float v_along;          // length along the line, throat radii, which the dashes are counted by (-1: a barb, never dashed)
  out float v_front;          // 1 for a piece nearer the camera than the holes, which passes in front of the shadow
  out float v_light;          // a stroke thinner than a pixel is dimmed by the area it would cover
  out float v_lit;            // the share of its light a star's twisted loop sends here (loopLight); 1 for any other line

  // The share of its light a point of a star's twisted loop sends (loopLight in magnetosphere.ts): a bell in
  // the logarithm of the field there over the field that resonates with the surface's light there, strength
  // the log of the field over the pole's times light's climb from there, as the loop's row of its field holds it
  float loopLight (float strength) {
    float off = log(u_glow_resonance) + strength;
    return exp(-0.5 * off * off);
  }

  // The line's point at a fractional index, in the sheet camera's space, turned as this copy is about the
  // line's own third direction and carried from the line's frame into the sheet's, and its length along the
  // line and its light
  float alongAt;
  float litAt;
  vec2 turn;
  vec3 pointAt (float index) {
    int row = int(u_line_row);
    float i = clamp(index, 0.0, u_line_last);
    int a = int(floor(i));
    int b = min(a + 1, int(u_line_last));
    vec4 p = mix(texelFetch(u_points, ivec2(a, row), 0), texelFetch(u_points, ivec2(b, row), 0), i - float(a));
    alongAt = p.w;
    vec3 q = vec3(p.x * turn.x - p.y * turn.y, p.x * turn.y + p.y * turn.x, p.z);
    litAt = 1.0;
    if (u_glow_resonance > 0.0) {
      int strengths = int(u_glow_row);
      litAt = loopLight(mix(texelFetch(u_points, ivec2(a, strengths), 0).x, texelFetch(u_points, ivec2(b, strengths), 0).x, i - float(a)));
    }
    q = q.x * u_lineX + q.y * u_lineY + q.z * u_lineZ;
    vec2 at = q.xy * u_sheetWell_throat;
    float depth;
    if (u_style_free > 0.5) depth = u_sheetWell_stands + q.z * u_sheetWell_throat;
    else depth = sheetDepth(at) + sheetWave(at);
    return sheetSeen(at, depth);
  }

  vec2 onScreen (vec3 seen) {
    return (u_lens_centre + (sheetScreen(seen) - u_jolt_shake - u_lens_centre) * u_lens_zoom) * u_frame_ratio;
  }

  void main () {
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_along = 0.0;
    v_front = 0.0;
    v_light = 0.0;
    v_lit = 0.0;
    float last = u_line_last;
    // The instances are the copies' pieces and barbs, a copy after a copy
    int each = int(last) + 2;
    int copy = gl_InstanceID / each;
    float piece = float(gl_InstanceID - copy * each);
    turn = u_turns[copy].xy;
    float near = u_sheetV_near;
    vec3 first;
    vec3 second;
    float barb = 0.0;
    float alongFirst = 0.0;
    float alongSecond = 0.0;
    float litFirst = 1.0;
    float litSecond = 1.0;
    if (piece < last) {
      if (piece + 1.0 <= u_line_from || piece >= u_line_to || piece == u_copy_skip) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      first = pointAt(max(piece, u_line_from));
      alongFirst = alongAt;
      litFirst = litAt;
      second = pointAt(min(piece + 1.0, u_line_to));
      alongSecond = alongAt;
      litSecond = litAt;
    } else {
      // The arrowhead's two barbs, back from the head along the way the line comes in
      if (u_style_barb <= 0.0 || u_line_to <= u_line_from) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      barb = piece - last < 0.5 ? 1.0 : -1.0;
      first = pointAt(u_line_to);
      second = pointAt(max(u_line_to - 0.5, u_line_from));
    }
    if (first.z < near && second.z < near) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    // A piece nearer the camera than the holes passes in front of their shadow; one behind it is hidden by it
    if (u_style_front > 0.0 && first.z + second.z < 2.0 * u_style_front * (u_sheetO_at.z + u_sheetN_to.z * u_sheetWell_stands)) v_front = 1.0;
    if (first.z < near || second.z < near) {
      vec3 cut = mix(first, second, (near - first.z) / (second.z - first.z));
      if (first.z < near) first = cut;
      else second = cut;
    }
    vec2 from = onScreen(first);
    vec2 to = onScreen(second);
    if (barb != 0.0) {
      // The barb runs from the head back along the line, turned off it by half a radian to its side
      vec2 back = to - from;
      float backLength = length(back);
      vec2 way = backLength > 0.0001 ? back / backLength : vec2(-1.0, 0.0);
      float c = cos(0.5);
      float s = sin(0.5) * barb;
      to = from + vec2(way.x * c - way.y * s, way.x * s + way.y * c) * u_style_barb * u_frame_ratio;
    }
    vec2 delta = to - from;
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    float end = a_position.x * 0.5 + 0.5;
    float width = u_style_width * u_frame_ratio;
    float drawWidth = max(width, 1.0);
    float halfWidth = drawWidth * 0.5;
    float extent = halfWidth + ${STROKE_REACH};
    float alongPiece = mix(-extent, len + extent, end);
    float acrossPiece = a_position.y * extent;
    vec2 pixel = from + direction * alongPiece + normal * acrossPiece;

    v_ends = vec2(alongPiece, len - alongPiece);
    v_across = acrossPiece;
    v_halfWidth = halfWidth;
    v_along = barb != 0.0 ? -1.0 : mix(alongFirst, alongSecond, clamp(alongPiece / max(len, 0.0001), 0.0, 1.0));
    v_light = width / drawWidth;
    v_lit = mix(litFirst, litSecond, clamp(alongPiece / max(len, 0.0001), 0.0, 1.0));
    gl_Position = vec4(pixel.x / u_frame_size.x * 2.0 - 1.0, 1.0 - pixel.y / u_frame_size.y * 2.0, 0.0, 1.0);
  }
`

const marksFragmentShaderSource = `#version 300 es
  precision highp float;

${declareRows(MARKS_LIGHT_ROWS)}

  in vec2 v_ends;
  in float v_across;
  in float v_halfWidth;
  in float v_along;
  in float v_front;
  in float v_light;
  in float v_lit;
  out vec4 color;

  void main () {
    // Round caps, so the pieces of a line join without a notch
    float beyondEnds = max(0.0, -min(v_ends.x, v_ends.y));
    float fromAxis = length(vec2(beyondEnds, v_across));
    float alpha = clamp(v_halfWidth + 0.5 - fromAxis, 0.0, 1.0);
    // A soft stroke is a bell of light across it, a twentieth of its middle's at its edge
    if (u_dash_soft > 0.0) alpha = mix(alpha, exp(-3.0 * fromAxis * fromAxis / (v_halfWidth * v_halfWidth)), u_dash_soft);
    alpha *= v_light * v_lit;
    if (u_dash_period > 0.0 && v_along >= 0.0 && fract(v_along / u_dash_period) > u_dash_share) alpha = 0.0;
    // A line behind the body does not cross it
    if (v_front < 0.5 && u_shadow_gone > 0.0) alpha *= smoothstep(u_shadow_gone, u_shadow_whole + 1.0, length(vec2(gl_FragCoord.x, u_frame_size.y - gl_FragCoord.y) - u_shadow_centre));
    color = vec4(u_color_light * alpha, 1.0);
  }
`

export interface MarksDrawer {
  // Draws the frame's lines over what is bound, through the sheet as `grid` lays it, at the scene camera's
  // zoom (centre zoomX, zoomY, in CSS pixels) and shake, a line behind the main hole hidden inside its body
  // (where the frame has it and the radii, in device pixels; a radius of 0: nothing hidden) unless nearer the
  // camera than the holes (front, as the sheet takes it), their light, in the screen's numbers, the share `seen`
  // the camera's own climb out of the holes' wells gives all it sees. Uploads the table first when the scene
  // changed it
  draw: (marks: SheetMarks, grid: GridSettings, zoomX: number, zoomY: number, zoom: number, shakeX: number, shakeY: number,
    width: number, height: number, pixelRatio: number, body: readonly [number, number, number, number], front: number, seen: number) => void
  // Forgets which table is on the card, so the next draw uploads it again: the scene went back to a copy of
  // itself (load in scene.ts), where a version may stand for another table
  forget: () => void
  dispose: () => void
}

// Hands the program to the driver ahead of the drawer, which takes it (createMarksDrawer)
export function startMarksProgram (gl: WebGL2RenderingContext) {
  return startProgram(gl, marksVertexShaderSource, marksFragmentShaderSource, { a_position: ATTRIBUTE_LOCATIONS.position })
}

/** The marks program and its table; null when it does not build. Made inside createParticleRenderer */
export function createMarksDrawer (gl: WebGL2RenderingContext, started: ProgramBuild | null = null): MarksDrawer | null {
  const program = started ? finishProgram(gl, started) : createProgram(gl, marksVertexShaderSource, marksFragmentShaderSource, { a_position: ATTRIBUTE_LOCATIONS.position })
  if (!program) return null
  // Each uniform is sent only when its value changed (gl_uniforms.ts): the sheet's through sendSheet, the
  // lines' own by their rows
  const u = {
    ...getUniforms(gl, program, [...SHEET_UNIFORMS, 'lineX', 'lineY', 'lineZ'] as const),
    ...rowUniforms(gl, program, MARKS_ROWS),
    ...rowUniforms(gl, program, MARKS_LIGHT_ROWS)
  }
  const setSheet = (uniform: CachedUniform, x: number, y: number, z: number, w: number) => setUniform4f(gl, uniform, x, y, z, w)

  const turns = gl.getUniformLocation(program, 'u_turns')

  const texture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.marks)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MARK_POINTS, MARK_ROWS, 0, gl.RGBA, gl.FLOAT, null)
  gl.activeTexture(gl.TEXTURE0)
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, 'u_points'), TEXTURE_UNITS.marks)
  gl.uniform1i(gl.getUniformLocation(program, 'u_mergerTable'), TEXTURE_UNITS.mergerTable)
  // The table's version on the card (NaN: nothing yet)
  let uploaded = NaN

  function draw (marks: SheetMarks, grid: GridSettings, zoomX: number, zoomY: number, zoom: number, shakeX: number, shakeY: number,
    width: number, height: number, pixelRatio: number, body: readonly [number, number, number, number], front: number, seen: number) {
    if (marks.count <= 0) return
    // The unit is the table's alone, but bound each time, so nothing else drawn on it can stand in its place
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.marks)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    if (marks.version !== uploaded) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MARK_POINTS, MARK_ROWS, gl.RGBA, gl.FLOAT, marks.table)
      uploaded = marks.version
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.useProgram(program)
    sendSheet(setSheet, u, grid)
    put4(gl, u.frame, 'size.x', width, 'size.y', height, 'ratio', pixelRatio, '', 0)
    put4(gl, u.lens, 'centre.x', zoomX, 'centre.y', zoomY, 'zoom', zoom, '', 0)
    put4(gl, u.jolt, 'shake.x', shakeX, 'shake.y', shakeY, '', 0, '', 0)
    put4(gl, u.shadow, 'centre.x', body[0], 'centre.y', body[1], 'gone', body[2], 'whole', body[3])
    // Brighter of the stroke and the frame, so the pieces of a line and crossing lines do not add up
    gl.blendEquation(gl.MAX)
    for (let slot = 0; slot < marks.count; slot++) {
      const line = marks.draws[slot]
      put4(gl, u.line, 'row', line.row, 'last', line.last, 'from', line.from, 'to', line.to)
      put4(gl, u.style, 'width', Math.max(line.width, 0), 'barb', line.arrow, 'free', line.free, 'front', front)
      put4(gl, u.copy, 'skip', line.skip, '', 0, '', 0, '', 0)
      put4(gl, u.glow, 'resonance', line.resonance, 'row', line.glowRow, '', 0, '', 0)
      const frame = line.frame
      setUniform3f(gl, u.lineX, frame[0], frame[1], frame[2])
      setUniform3f(gl, u.lineY, frame[3], frame[4], frame[5])
      setUniform3f(gl, u.lineZ, frame[6], frame[7], frame[8])
      gl.uniform4fv(turns, line.turns, 0, 4 * line.copies)
      put4(gl, u.dash, 'period', line.dash, 'share', line.dashShare, 'soft', line.soft, '', 0)
      put4(gl, u.color, 'light.r', line.r * seen, 'light.g', line.g * seen, 'light.b', line.b * seen, '', 0)
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT, (line.last + 2) * line.copies)
    }
    gl.blendEquation(gl.FUNC_ADD)
  }

  function forget () {
    uploaded = NaN
  }

  function dispose () {
    gl.deleteTexture(texture)
    gl.deleteProgram(program)
  }

  return { draw, forget, dispose }
}
