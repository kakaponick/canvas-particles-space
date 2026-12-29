// The pass that lays a pair's rays (pair_rays_glsl.ts) over the frame before the composite, which reads all it sees along a
// bent ray off its table (PAIR_READ_GLSL): where a pixel's light comes from in the sky, the hole it falls into, and how
// it goes past each hole. Laws and cost: docs/scene/pair_light.md, docs/composite_cost.md.
//
// - Two draws of one program: the ray of every PITCH-th pixel each way into a coarse table with a ring round it, then the
//   table of every pixel, which takes its place between the sixteen rays round it, or the four far from both holes, where
//   they lie on a smooth surface, and follows its own ray where they part: beside a shadow and its rings, some 2 to 4% of a
//   frame, and wherever a hole is no wider than the pitch.
// - A texel is four words: the way the light comes from, x and y along the camera's right and down (in the coarse table
//   thrown on a plane, less the straight ray's: pairThrown), with 8 times what became of it added to x (ahead, behind,
//   into the first hole, into the second); and how far the ray moves the place of the pixel on the plane square to each
//   hole's direction, tans, halves of a word each.
// - The light left round the main hole's photon ring lies in a row under the table, 256 bytes: the fullest variant of the
//   composite that reads it has no sampler left for the texture it stands on.
// - A program for holes that do not spin and one for a pair with one that does, some two fifths dearer.
// - Made with the first frame that shows a pair: with no second hole there is no program, texture or uniform of it.
//
// A simplification, the operator's yes under the standing word of 09.12.2026, taken 28.12.2026: a pixel's own ray is left
// out where its sixteen neighbours' agree. What it leaves out: what is finer than the pitch and leaves none of them out of
// line, which is nothing the holes make (their images are thin only beside a shadow, where the rays part). Where it stops
// holding: nowhere past BAR, a pixel. What nature's law would cost: every pixel's own ray, 12 to 27 ms of an RTX A4500 at
// 1080p, 17 to 38 where a hole spins.
import { holeFrame } from './camera_pose'
import { CAMERA_WAVE_GLSL, CAMERA_WAVE_VECTORS } from './camera_wave'
import { MOTION_EYE_ROWS, MOTION_GLSL, MOTION_ROWS, sendMotion } from './camera_motion'
import { SEEN_MAIN } from './composite_seen'
import { LENS_SHAPE_GLSL } from './lens_shape'
import { FREE_LENS_GLSL, FREE_LENS_ROWS, sendFreeLens, type FreeLensSettings } from './free_lens'
import { CAMERA_RAY_GLSL } from './composite_lens'
import { getUniform, getUniforms, put2, put4, rowUniforms, setUniform1f, setUniform2f, setUniform3f } from './gl_uniforms'
import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { createViewSets } from './body_layer'
import { RING_BINS } from './ring_energy'
import { PAIR_RAY_STEPS, PAIR_RAYS, pairRaysGlsl, type PairRaySteps } from './pair_rays_glsl'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'
import { declareRows, type UniformRows } from './uniform_rows'

/** Pixels each way between the coarse table's rays */
export const PAIR_PITCH = 8
// The most a place between the coarse rays may be off, pixels: how far the straight line between the four nearest leaves
// the curve through the sixteen, whose own error is its square over the way to the hole
const BAR = 1
// The farthest a way is thrown: a texel's x tells ways to 4 either side from what became of the ray
const THROWN = 3
// The share of a pixel a line between the coarse rays may stand off the curve through them
const PLAIN = 0.05
const RING_WORDS = RING_BINS / 4
// The coarse table's unit and every pixel's
const UNITS = [ARRAY_UNITS.pairCoarse, ARRAY_UNITS.pairRays] as const

const PASS_ROWS = {
  skyLens: ['centre.x', 'centre.y', 'focal', 'radius'],
  // 1 in the coarse draw; a device pixel of the screen as a tan of the angle seen; the middle of the picture the holes'
  // matter is drawn on, CSS pixels
  pairGrid: ['coarse', 'pixel', 'eye.x', 'eye.y'],
  // The sine of the angle a ray of the impact parameter 1 is seen at from each hole's direction
  pairSines: ['first', 'second']
} as const satisfies UniformRows

// A texel of either table
const PAIR_PACK_GLSL = `  uvec4 pairPack (vec2 way, float became, vec4 moved) {
    return uvec4(floatBitsToUint(way.x + 8.0 * became), floatBitsToUint(way.y), packHalf2x16(moved.xy), packHalf2x16(moved.zw));
  }`
const PAIR_UNPACK_GLSL = `  // A texel of a pair's rays (pair_rays_pass.ts): the way, x and y, what became of the ray (0 ahead, 1 behind the camera, 2
  // into the first hole, 3 into the second), and how far each hole's place of the pixel is moved
  float pairUnpack (uvec4 texel, out vec2 way, out vec4 moved) {
    float x = uintBitsToFloat(texel.x);
    float became = floor(x / 8.0 + 0.5);
    way = vec2(x - 8.0 * became, uintBitsToFloat(texel.y));
    moved = vec4(unpackHalf2x16(texel.z), unpackHalf2x16(texel.w));
    return became;
  }`

/** The composite's read of the table (its variant PAIR_RAYS): PAIR_LENS_MAIN of composite_lens.ts calls it */
export const PAIR_READ_GLSL = `  uniform highp usampler2DArray u_pairRaysTable;
${PAIR_UNPACK_GLSL}`

export const pairRaysFragment = (spun: boolean, closing: boolean, steps: PairRaySteps = PAIR_RAY_STEPS) => `#version 300 es
  precision highp float;
  precision highp int;
  out uvec4 texel;
  uniform highp usampler2DArray u_pairCoarse;
  uniform vec2 u_resolution;
  uniform float u_pixelRatio;
  uniform float u_cameraZoom;
  uniform vec2 u_zoomCenter;
  uniform vec2 u_shake;
  uniform vec3 u_holeAhead;
  uniform vec3 u_holeRight;
  uniform vec3 u_holeDown;
  uniform vec3 u_companionAhead;
  uniform vec3 u_companionRight;
  uniform vec3 u_companionDown;
${declareRows(PASS_ROWS)}
${declareRows(MOTION_ROWS)}
${declareRows(MOTION_EYE_ROWS)}
${declareRows(FREE_LENS_ROWS)}
  const float TRACE_FAR = 64.0;
  float seenTone = 0.0;

${CAMERA_RAY_GLSL}

${LENS_SHAPE_GLSL}

${FREE_LENS_GLSL}

${CAMERA_WAVE_GLSL}

${MOTION_GLSL}

${pairRaysGlsl(spun, closing, steps)}

${PAIR_PACK_GLSL}

${PAIR_UNPACK_GLSL}

  // The unit way the pixel at "fc" is seen along by a camera at rest
  vec3 pairLook (vec2 fc) {
${SEEN_MAIN}
    return u_cameraMotion_rest > 0.0 && restLook.z < length(restLook.xy) / TRACE_FAR ? restLook : normalize(vec3(frag / u_pixelRatio - u_pairGrid_eye, u_skyLens_focal));
  }

  // How far a hole's rays move the pixel's place on the plane square to its direction, tans: from where the straight way
  // "look" has it to where a camera alone with that hole sees the ray that goes past it by "about" (pairRay). None from
  // some 60 degrees off the hole on, where the plane runs out
  vec2 pairMoved (vec3 look, vec3 about, vec3 ahead, vec3 right, vec3 down, float sine) {
    float near = dot(look, ahead);
    vec2 stands = vec2(dot(look, right), dot(look, down)) / max(near, 0.0001);
    vec3 way = cross(about, ahead);
    vec2 side = vec2(dot(way, right), dot(way, down));
    float seen = min(length(about) * sine, 0.99);
    vec2 passes = side * (seen * inversesqrt(max(1.0 - seen * seen, 0.0001) * max(dot(side, side), 1.0e-20)));
    return near <= 0.0 ? vec2(0.0) : (passes - stands) * (1.0 - smoothstep(1.0, 2.0, length(stands)));
  }

  vec4 pairCubic (float t) {
    return 0.5 * vec4(t * (-1.0 + t * (2.0 - t)), 2.0 + t * t * (3.0 * t - 5.0), t * (1.0 + t * (4.0 - 3.0 * t)), t * t * (t - 1.0));
  }

  // A unit way on the plane it is thrown on from the one straight behind the camera, where light bent past a right angle
  // goes on as smoothly as it came; from ${THROWN} on, light from near straight behind, it is held, which a texel has room for
  vec2 pairThrown (vec3 way) {
    vec2 thrown = way.xy / max(1.0 + way.z, 0.0001);
    return thrown * min(1.0, ${THROWN.toFixed(1)} / max(length(thrown), 0.0001));
  }

  // The steps a pixel's own ray took, 0 where it took its place between the coarse table's
  float steps = 0.0;

  void main () {
    steps = 0.0;
    bool coarse = u_pairGrid_coarse > 0.0;
    vec2 fc = coarse ? ${PAIR_PITCH.toFixed(1)} * (floor(gl_FragCoord.xy) - 1.0) + 0.5 : gl_FragCoord.xy;
    vec3 look = pairLook(fc);
    if (!coarse) {
      vec2 at = (fc - 0.5) / ${PAIR_PITCH.toFixed(1)} + 1.0;
      ivec2 k = ivec2(floor(at));
      vec2 t = at - vec2(k);
      vec4 curveX = pairCubic(t.x);
      vec4 curveY = pairCubic(t.y);
      vec4 lineX = vec4(0.0, 1.0 - t.x, t.x, 0.0);
      vec4 lineY = vec4(0.0, 1.0 - t.y, t.y, 0.0);
      vec2 way = vec2(0.0);
      vec4 moved = vec4(0.0);
      vec2 straightWay = vec2(0.0);
      vec4 straightMoved = vec4(0.0);
      // A hole's bend falls off as E^2 / r, E^2 twice its r_s over its distance, so ${PLAIN} of a pixel past the r where a line
      // between the table's rays stands off by as much, four of them are read and not sixteen
      vec2 fromFirst = vec2(dot(look, u_holeRight), dot(look, u_holeDown)) / max(dot(look, u_holeAhead), 0.0001);
      vec2 fromSecond = vec2(dot(look, u_companionRight), dot(look, u_companionDown)) / max(dot(look, u_companionAhead), 0.0001);
      vec2 wide = vec2(length(fromFirst), length(fromSecond));
      vec2 bends = ${(PAIR_PITCH ** 2 / 2 / PLAIN).toFixed(1)} * u_pairGrid_pixel * vec2(u_pairSines_first, u_pairSines_second) * u_pairRays[${PAIR_RAYS.holes}].zw;
      bool plain = wide.x * wide.x * wide.x > bends.x && wide.y * wide.y * wide.y > bends.y;
      if (plain) {
        curveX = lineX;
        curveY = lineY;
      }
      int low = plain ? 1 : 0;
      int high = plain ? 3 : 4;
      float first = 0.0;
      bool agree = true;
      vec2 beside[4];
      for (int j = low; j < high; j++) {
        for (int i = low; i < high; i++) {
          vec2 oneWay;
          vec4 oneMoved;
          float became = pairUnpack(texelFetch(u_pairCoarse, ivec3(k + ivec2(i - 1, j - 1), 0), 0), oneWay, oneMoved);
          if (i == low && j == low) first = became;
          agree = agree && became == first;
          float curve = curveX[i] * curveY[j];
          float line = lineX[i] * lineY[j];
          way += curve * oneWay;
          moved += curve * oneMoved;
          straightWay += line * oneWay;
          straightMoved += line * oneMoved;
          if (i > 0 && i < 3 && j > 0 && j < 3) beside[2 * j + i - 3] = oneWay;
        }
      }
      vec2 thrown = pairThrown(look) + way;
      float open = 2.0 / (1.0 + dot(thrown, thrown));
      vec3 seen = vec3(thrown * open, open - 1.0);
      vec2 offFirst = fromFirst + moved.xy;
      vec2 offSecond = fromSecond + moved.zw;
      float least = ${(3 * PAIR_PITCH).toFixed(1)} * u_pairGrid_pixel;
      vec4 parts = abs(moved - straightMoved);
      // What the way is off by, as pixels its light is shown aside: where the sky runs by quicker under a pixel, by less
      float runs = max(max(length(beside[1] - beside[0]), length(beside[3] - beside[2])), max(length(beside[2] - beside[0]), length(beside[3] - beside[1])));
      float wayParts = first < 1.5 ? open * length(way - straightWay) / max(1.0, open * runs / (${PAIR_PITCH.toFixed(1)} * u_pairGrid_pixel) - 1.0) : 0.0;
      if (agree && (first > 1.5 || (open > ${(2 / (1 + (THROWN - 0.2) ** 2)).toFixed(3)} && min(length(offFirst), length(offSecond)) > least)) &&
        max(max(max(parts.x, parts.y), max(parts.z, parts.w)), wayParts) < ${BAR.toFixed(2)} * u_pairGrid_pixel) {
        texel = pairPack(seen.xy, first > 1.5 ? first : seen.z < 0.0 ? 1.0 : 0.0, moved);
        return;
      }
    }
    vec3 from;
    vec3 about1;
    vec3 about2;
    float fell = pairRay(look, coarse ? ${steps.far.toFixed(1)} : ${steps.farOwn.toFixed(1)}, from, about1, about2, steps);
    vec4 moves = vec4(pairMoved(look, about1, u_holeAhead, u_holeRight, u_holeDown, u_pairSines_first),
      pairMoved(look, about2, u_companionAhead, u_companionRight, u_companionDown, u_pairSines_second));
texel = pairPack(coarse ? pairThrown(from) - pairThrown(look) : from.xy, fell > 0.0 ? 1.0 + fell : !coarse && from.z < 0.0 ? 1.0 : 0.0, moves);
  }
`

const VERTEX = `#version 300 es
  in vec2 a_position;
  void main () {
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`

/** What the pass reads of a frame, with the composite's own numbers of the camera */
export interface PairRaysView extends FreeLensSettings {
  pairRays: Float32Array
  pairRaysOn: number
  pairSines: ArrayLike<number>
  cameraZoom: number
  zoomX: number
  zoomY: number
  shakeX: number
  shakeY: number
  holeX: number
  holeY: number
  companionX: number
  companionY: number
  skyVanishX: number
  skyVanishY: number
  cameraMotion: ArrayLike<number>
  motionEye: ArrayLike<number>
  cameraWave: Float32Array
}

export interface PairRaysPass {
  /** Hands the driver the program of the `kind` a frame asks (PairRaysLaid's pairRaysOn, from 1); a second call does nothing */
  start: (kind: number) => void
  waiting: () => number
  /** Whether that program is there; built at once where the frame is drawn whole */
  ready: (kind: number, whole: boolean) => boolean
  /** Whether it does not build */
  failed: (kind: number) => boolean
  /** Lays the tables of a frame, `width` by `height` device pixels; `sky` the sky's middle and focal length, CSS pixels; `second`: whether it is the second view's. Leaves its framebuffer bound and the blending off */
  draw: (view: PairRaysView, width: number, height: number, ratio: number, sky: ArrayLike<number>, ring: Uint8Array, second: boolean) => void
  dispose: () => void
}

export function createPairRays (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null, vertices: number): PairRaysPass {
  const builds: (ProgramBuild | null)[] = [null, null, null, null]
  const programs: (ReturnType<typeof uniformsOf> | null)[] = [null, null, null, null]
  const broken = [false, false, false, false]
  // The coarse table and every pixel's, their framebuffers and the picture's size they were made for
  const views = createViewSets(
    () => ({ tables: [null, null] as (WebGLTexture | null)[], targets: [null, null] as (WebGLFramebuffer | null)[], width: 0, height: 0 }),
    ({ tables }) => {
      tables.forEach((table, at) => {
        gl.activeTexture(gl.TEXTURE0 + UNITS[at])
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, table)
      })
      gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    })
  let kept = views.sets[0]
  const looks = new Float64Array(9)

  const uniformsOf = (program: WebGLProgram) => ({
    program,
    ...getUniforms(gl, program, ['resolution', 'pixelRatio', 'cameraZoom', 'zoomCenter', 'shake', 'holeAhead', 'holeRight', 'holeDown', 'companionAhead',
      'companionRight', 'companionDown'] as const),
    ...rowUniforms(gl, program, PASS_ROWS),
    ...rowUniforms(gl, program, MOTION_ROWS),
    ...rowUniforms(gl, program, MOTION_EYE_ROWS),
    ...rowUniforms(gl, program, FREE_LENS_ROWS),
    cameraWave: getUniform(gl, program, 'u_cameraWave'),
    pairRays: gl.getUniformLocation(program, 'u_pairRays'),
    pairCoarse: gl.getUniformLocation(program, 'u_pairCoarse')
  })

  // The light left round the main hole's ring, a byte a bin, which the composite reads in the row under the table
  const ringWords = new Uint32Array(RING_WORDS)
  const ringBytes = new Uint8Array(ringWords.buffer)

  function start (kind: number) {
    const at = kind - 1
    if (!builds[at] && !programs[at] && !broken[at]) builds[at] = startProgram(gl, VERTEX, pairRaysFragment((at & 1) > 0, (at & 2) > 0), { a_position: ATTRIBUTE_LOCATIONS.position })
  }
  function ready (kind: number, whole: boolean) {
    const at = kind - 1
    if (programs[at]) return true
    if (broken[at]) return false
    start(kind)
    if (!whole && !programDone(gl, builds[at], parallel)) return false
    const program = finishProgram(gl, builds[at])
    builds[at] = null
    if (!program) {
      broken[at] = true
      return false
    }
    programs[at] = uniformsOf(program)
    return true
  }

  // A table of whole words, read a texel at a time, on its own unit for good
  function layTable (at: number, width: number, height: number) {
    gl.deleteTexture(kept.tables[at])
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + UNITS[at])
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, side, gl.CLAMP_TO_EDGE)
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, filter, gl.NEAREST)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA32UI, width, height, 1)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    kept.targets[at] ??= gl.createFramebuffer()
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.targets[at])
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, texture, 0, 0)
    kept.tables[at] = texture
  }

  function draw (view: PairRaysView, width: number, height: number, ratio: number, sky: ArrayLike<number>, ring: Uint8Array, second: boolean) {
    const u = programs[view.pairRaysOn - 1]
    if (!u) return
    const across = Math.floor((width - 1) / PAIR_PITCH) + 4
    const down = Math.floor((height - 1) / PAIR_PITCH) + 4
    kept = views.take(second)
    if (width !== kept.width || height !== kept.height) {
      layTable(0, across, down)
      layTable(1, Math.max(width, RING_WORDS / 4), height + 1)
      kept.width = width
      kept.height = height
    }
    // (written in every frame drawn: 256 bytes, less than what would tell whether they changed)
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.pairRays)
    ringBytes.set(ring)
    gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, height, 0, RING_WORDS / 4, 1, 1, gl.RGBA_INTEGER, gl.UNSIGNED_INT, ringWords)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    gl.useProgram(u.program)
    const zoom = Math.max(view.cameraZoom, 0.05)
    setUniform2f(gl, u.resolution, width, height)
    setUniform1f(gl, u.pixelRatio, ratio)
    setUniform1f(gl, u.cameraZoom, zoom)
    setUniform2f(gl, u.zoomCenter, view.zoomX * ratio, view.zoomY * ratio)
    setUniform2f(gl, u.shake, view.shakeX * ratio, view.shakeY * ratio)
    // Each hole's direction from the camera its matter is drawn by, and the right and down square to it
    holeFrame(view.holeX - view.skyVanishX, view.holeY - view.skyVanishY, sky[2], looks)
    setUniform3f(gl, u.holeAhead, looks[0], looks[1], looks[2])
    setUniform3f(gl, u.holeRight, looks[3], looks[4], looks[5])
    setUniform3f(gl, u.holeDown, looks[6], looks[7], looks[8])
    holeFrame(view.companionX - view.skyVanishX, view.companionY - view.skyVanishY, sky[2], looks)
    setUniform3f(gl, u.companionAhead, looks[0], looks[1], looks[2])
    setUniform3f(gl, u.companionRight, looks[3], looks[4], looks[5])
    setUniform3f(gl, u.companionDown, looks[6], looks[7], looks[8])
    put4(gl, u.skyLens, 'centre.x', sky[0], 'centre.y', sky[1], 'focal', sky[2], 'radius', 0)
    put2(gl, u.pairSines, 'first', view.pairSines[0], 'second', view.pairSines[1])
    sendMotion(gl, u, view.cameraMotion, view.motionEye[0], view.motionEye[1], view.motionEye[2], 0)
    sendFreeLens(gl, u, view, width, height)
    const inWave = view.cameraWave[4 * CAMERA_WAVE_VECTORS - 1] > 0
    if (inWave || u.cameraWave.x !== 0) {
      gl.uniform4fv(u.cameraWave.location, view.cameraWave)
      u.cameraWave.x = inWave ? 1 : 0
    }
    gl.uniform4fv(u.pairRays, view.pairRays, 0, 4 * PAIR_RAYS.length)
    gl.disable(gl.BLEND)
    const pixel = 1 / (sky[2] * ratio * zoom)
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.targets[0])
    gl.viewport(0, 0, across, down)
    put4(gl, u.pairGrid, 'coarse', 1, 'pixel', pixel, 'eye.x', view.skyVanishX, 'eye.y', view.skyVanishY)
    // (each draw's sampler points at the other's table, which a draw may name and not write)
    gl.uniform1i(u.pairCoarse, ARRAY_UNITS.pairRays)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertices)
    gl.uniform1i(u.pairCoarse, ARRAY_UNITS.pairCoarse)
    gl.bindFramebuffer(gl.FRAMEBUFFER, kept.targets[1])
    gl.viewport(0, 0, width, height)
    put4(gl, u.pairGrid, 'coarse', 0, 'pixel', pixel, 'eye.x', view.skyVanishX, 'eye.y', view.skyVanishY)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, vertices)
  }

  return {
    start,
    waiting: () => builds.filter(build => build !== null && !programDone(gl, build, parallel)).length,
    ready,
    failed: kind => broken[kind - 1],
    draw,
    dispose () {
      for (const build of builds) dropProgram(gl, build)
      for (const made of programs) if (made) gl.deleteProgram(made.program)
      for (const { tables, targets } of views.sets) {
        for (const table of tables) gl.deleteTexture(table)
        for (const target of targets) gl.deleteFramebuffer(target)
      }
    }
  }
}
