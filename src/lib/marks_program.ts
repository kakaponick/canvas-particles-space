// The marks program: draws the lines of Sheet Marks (sheet_marks.ts) over the finished frame, after the sheet's
// lines, each riding the sheet's surface as its lit lines do or standing in the sheet's own space. A line is a
// row of the marks' table, which stands on the graphics card as a texture uploaded only when the scene changes
// it; a frame hands each line a few uniforms and one instanced draw of its pieces and its arrowhead's two
// barbs, and a line drawn several times round the hole (a ring's arcs, the lines of one foot of the field)
// is that one draw too, each copy at a turn of its own: a draw a copy was up to 96 draws for the field's
// lines. Off (Light Path, Spin Axis Line, Drag Rings and Field Lines at 0) nothing of it is bound or drawn

import { ATTRIBUTE_LOCATIONS, MODERN_VERTEX, QUAD_VERTEX_COUNT, SHEET_GLSL, STROKE_REACH, createProgram, finishProgram, startProgram, type ProgramBuild } from './webgl_shaders'
import { SHEET_UNIFORMS, sendSheet, type GridSettings } from './space_grid'
import { MARK_POINTS, MARK_ROWS, MAX_MARK_COPIES, type SheetMarks } from './sheet_marks'

// The texture unit the table stands on, beside the renderer's fixed ones (0 to 12) and the Earth's (13)
export const MARKS_TEXTURE_UNIT = 14

const marksVertexShaderSource = MODERN_VERTEX + `
  attribute vec2 a_position;  // quad corner: x picks the end of the piece, y the side

  uniform highp sampler2D u_points; // a line's points a row: place on the plane and depth below the hole's, throat radii, and the length along the line to it
  uniform vec4 u_frame;       // drawing buffer size in device pixels, device pixels per CSS pixel; unused
  uniform vec4 u_lens;        // the scene camera's zoom: the point it leaves in place, the zoom; unused
  uniform vec4 u_jolt;        // the scene camera's shake; unused
  uniform vec4 u_line;        // the line's row, its last point, the stretch drawn from and to (point indices)
  uniform vec4 u_copy;        // the point whose piece is left out (-1 = none); unused
  uniform vec4 u_turns[${MAX_MARK_COPIES}];   // a copy each: cosine and sine of the turn about the hole, round the sheet's up, it is drawn at; unused
  uniform vec4 u_style;       // the stroke's width and the arrowhead's barbs in CSS pixels, 1 when the points carry their depth, the nearer hole's distance as a share of the main one's (0 = nothing in front)
${SHEET_GLSL}
  out vec2 v_ends;            // distance along the piece from its start and from its end
  out float v_across;         // signed distance from its axis
  out float v_halfWidth;
  out float v_along;          // length along the line, throat radii, which the dashes are counted by (-1: a barb, never dashed)
  out float v_front;          // 1 for a piece nearer the camera than the holes, which passes in front of the shadow
  out float v_light;          // a stroke thinner than a pixel is dimmed by the area it would cover

  // The line's point at a fractional index, in the sheet camera's space, turned as this copy is, and its
  // length along the line
  float alongAt;
  vec2 turn;
  vec3 pointAt (float index) {
    int row = int(u_line.x);
    float i = clamp(index, 0.0, u_line.y);
    int a = int(floor(i));
    int b = min(a + 1, int(u_line.y));
    vec4 p = mix(texelFetch(u_points, ivec2(a, row), 0), texelFetch(u_points, ivec2(b, row), 0), i - float(a));
    alongAt = p.w;
    vec2 at = vec2(p.x * turn.x - p.y * turn.y, p.x * turn.y + p.y * turn.x) * u_sheetWell.x;
    float depth;
    if (u_style.z > 0.5) depth = u_sheetWell.z + p.z * u_sheetWell.x;
    else depth = sheetDepth(at) + sheetWave(at);
    return sheetSeen(at, depth);
  }

  vec2 onScreen (vec3 seen) {
    return (u_lens.xy + (sheetScreen(seen) - u_jolt.xy - u_lens.xy) * u_lens.z) * u_frame.z;
  }

  void main () {
    v_ends = vec2(0.0);
    v_across = 0.0;
    v_halfWidth = 0.0;
    v_along = 0.0;
    v_front = 0.0;
    v_light = 0.0;
    float last = u_line.y;
    // The instances are the copies' pieces and barbs, a copy after a copy
    int each = int(last) + 2;
    int copy = gl_InstanceID / each;
    float piece = float(gl_InstanceID - copy * each);
    turn = u_turns[copy].xy;
    float near = u_sheetV.w;
    vec3 first;
    vec3 second;
    float barb = 0.0;
    float alongFirst = 0.0;
    float alongSecond = 0.0;
    if (piece < last) {
      if (piece + 1.0 <= u_line.z || piece >= u_line.w || piece == u_copy.x) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      first = pointAt(max(piece, u_line.z));
      alongFirst = alongAt;
      second = pointAt(min(piece + 1.0, u_line.w));
      alongSecond = alongAt;
    } else {
      // The arrowhead's two barbs, back from the head along the way the line comes in
      if (u_style.y <= 0.0 || u_line.w <= u_line.z) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        return;
      }
      barb = piece - last < 0.5 ? 1.0 : -1.0;
      first = pointAt(u_line.w);
      second = pointAt(max(u_line.w - 0.5, u_line.z));
    }
    if (first.z < near && second.z < near) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    // A piece nearer the camera than the holes passes in front of their shadow; one behind it is hidden by it
    if (u_style.w > 0.0 && first.z + second.z < 2.0 * u_style.w * (u_sheetO.z + u_sheetN.z * u_sheetWell.z)) v_front = 1.0;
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
      to = from + vec2(way.x * c - way.y * s, way.x * s + way.y * c) * u_style.y * u_frame.z;
    }
    vec2 delta = to - from;
    float len = length(delta);
    vec2 direction = len > 0.0001 ? delta / len : vec2(1.0, 0.0);
    vec2 normal = vec2(-direction.y, direction.x);

    float end = a_position.x * 0.5 + 0.5;
    float width = u_style.x * u_frame.z;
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
    gl_Position = vec4(pixel.x / u_frame.x * 2.0 - 1.0, 1.0 - pixel.y / u_frame.y * 2.0, 0.0, 1.0);
  }
`

const marksFragmentShaderSource = `#version 300 es
  precision highp float;

  uniform vec4 u_color;  // the line's colour at its brightness; unused
  uniform vec4 u_frame;  // drawing buffer size in device pixels; the rest unused here
  uniform vec4 u_shadow; // where the composite pass put the main hole, in device pixels from the top left, and the radii inside which a line behind it is gone and beyond which it is whole: the body's outline
  uniform vec4 u_dash;   // a dash and its gap, throat radii along the line (0 = solid), the dash's share; unused

  in vec2 v_ends;
  in float v_across;
  in float v_halfWidth;
  in float v_along;
  in float v_front;
  in float v_light;
  out vec4 color;

  void main () {
    // Round caps, so the pieces of a line join without a notch
    float beyondEnds = max(0.0, -min(v_ends.x, v_ends.y));
    float alpha = v_light * clamp(v_halfWidth + 0.5 - length(vec2(beyondEnds, v_across)), 0.0, 1.0);
    if (u_dash.x > 0.0 && v_along >= 0.0 && fract(v_along / u_dash.x) > u_dash.y) alpha = 0.0;
    // A line behind the body does not cross it
    if (v_front < 0.5 && u_shadow.z > 0.0) alpha *= smoothstep(u_shadow.z, u_shadow.w + 1.0, length(vec2(gl_FragCoord.x, u_frame.y - gl_FragCoord.y) - u_shadow.xy));
    color = vec4(u_color.rgb * alpha, 1.0);
  }
`

interface Uniform {
  location: WebGLUniformLocation | null
  x: number
  y: number
  z: number
  w: number
}

export interface MarksDrawer {
  // Draws the frame's lines over what is bound, through the sheet as `grid` lays it, at the scene camera's
  // zoom (centre zoomX, zoomY, in CSS pixels) and shake, a line behind the main hole hidden inside its body
  // (where the frame has it and the radii, in device pixels; a radius of 0: nothing hidden) unless nearer the
  // camera than the holes (front, as the sheet takes it). Uploads the table first when the scene changed it
  draw: (marks: SheetMarks, grid: GridSettings, zoomX: number, zoomY: number, zoom: number, shakeX: number, shakeY: number,
    width: number, height: number, pixelRatio: number, body: readonly [number, number, number, number], front: number) => void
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
  const names = ['points', 'frame', 'lens', 'jolt', 'line', 'style', 'copy', 'color', 'shadow', 'dash', ...SHEET_UNIFORMS] as const
  const u = {} as Record<(typeof names)[number], Uniform>
  for (const name of names) u[name] = { location: gl.getUniformLocation(program, `u_${name}`), x: NaN, y: NaN, z: NaN, w: NaN }
  // A uniform, every one a vec4, is sent only when its value changed
  const set = (uniform: Uniform, x: number, y: number, z: number, w: number) => {
    if (uniform.x === x && uniform.y === y && uniform.z === z && uniform.w === w) return
    uniform.x = x
    uniform.y = y
    uniform.z = z
    uniform.w = w
    gl.uniform4f(uniform.location, x, y, z, w)
  }

  const turns = gl.getUniformLocation(program, 'u_turns')

  const texture = gl.createTexture()
  gl.activeTexture(gl.TEXTURE0 + MARKS_TEXTURE_UNIT)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, MARK_POINTS, MARK_ROWS, 0, gl.RGBA, gl.FLOAT, null)
  gl.activeTexture(gl.TEXTURE0)
  gl.useProgram(program)
  gl.uniform1i(u.points.location, MARKS_TEXTURE_UNIT)
  // The table's version on the card (NaN: nothing yet)
  let uploaded = NaN

  function draw (marks: SheetMarks, grid: GridSettings, zoomX: number, zoomY: number, zoom: number, shakeX: number, shakeY: number,
    width: number, height: number, pixelRatio: number, body: readonly [number, number, number, number], front: number) {
    if (marks.count <= 0) return
    // The unit is the table's alone, but bound each time, so nothing else drawn on it can stand in its place
    gl.activeTexture(gl.TEXTURE0 + MARKS_TEXTURE_UNIT)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    if (marks.version !== uploaded) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, MARK_POINTS, MARK_ROWS, gl.RGBA, gl.FLOAT, marks.table)
      uploaded = marks.version
    }
    gl.activeTexture(gl.TEXTURE0)
    gl.useProgram(program)
    sendSheet(set, u, grid)
    set(u.frame, width, height, pixelRatio, 0)
    set(u.lens, zoomX, zoomY, zoom, 0)
    set(u.jolt, shakeX, shakeY, 0, 0)
    set(u.shadow, body[0], body[1], body[2], body[3])
    // Brighter of the stroke and the frame, so the pieces of a line and crossing lines do not add up
    gl.blendEquation(gl.MAX)
    for (let slot = 0; slot < marks.count; slot++) {
      const line = marks.draws[slot]
      set(u.line, line.row, line.last, line.from, line.to)
      set(u.style, Math.max(line.width, 0), line.arrow, line.free, front)
      set(u.copy, line.skip, 0, 0, 0)
      gl.uniform4fv(turns, line.turns, 0, 4 * line.copies)
      set(u.dash, line.dash, line.dashShare, 0, 0)
      set(u.color, line.r, line.g, line.b, 0)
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
