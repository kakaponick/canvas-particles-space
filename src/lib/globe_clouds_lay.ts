// The maps a film's clouds are drawn from (globe_clouds.ts), laid on the graphics card from their two pictures:
//
// - the noise under the pictures' own pixel, once for the page (globe_clouds_noise.ts);
// - the two layers a column is held as, once for a pair of pictures: how thick each is round a place and how rough (`weighFragment`,
//   whose smaller levels are the means), and its even top and foot (`layFragment`). The pictures hold heights in steps of 63 metres,
//   which a sun 2 degrees up would show as terraces, so they are read as their mean over some ten kilometres: what stands out of
//   that is in the other picture, whose steps are the finer the smaller it is;
// - how high the clouds reach round a place, over which a ray need not look for them;
// - the shadows of the lower layer (globe_clouds_shade.ts), laid anew when the sun or the clouds have changed.
import { fail } from './agent_values'
import type { GlobeClouds } from './globe_clouds'
import { CLOUD_KM, FIELD_GLSL, UNDER_PIXEL } from './globe_clouds_field'
import { FINE_MOST } from './globe_clouds_low'
import { NOISE_FRAGMENT, NOISE_SIZE } from './globe_clouds_noise'
import { doubleFragment, SHADE_PASSES, tallFragment } from './globe_clouds_shade'
import { EARTH_KM } from './units'

/** The units the clouds' maps are bound to: their picture, the two layers, the shadows, the noise, the ceiling; the last is for what
 *  the layers are laid from */
export const CLOUD_UNITS = { u_cloud: 9, u_cloudLaid: 10, u_cloudShade: 12, u_cloudNoise: 13, u_cloudCeil: 14, u_heights: 15 } as const
// The longest side of the layers' maps and of the shadows', texels
const LAID_MOST = 2048
const SHADE_MOST = 3072
// Texels of the layers' maps a texel of the clouds' ceiling stands for, each way
const CEIL = 8

const HEAD = `#version 300 es
precision highp float;
const float PI = 3.14159265358979;
const float GROUND = ${EARTH_KM.toFixed(6)};
uniform vec2 u_size;`
const float = (value: number) => value.toFixed(6)

const weighFragment = `${HEAD}${FIELD_GLSL}
layout(location = 0) out vec4 outThick;  // how thick the lower layer is and the higher one, and how much of each is there
layout(location = 1) out vec4 outRough;  // how the lift of the lower one's tops spreads within a texel, km squared, then the higher one's; and what tells it
void main () {
  vec2 at = gl_FragCoord.xy / u_size;
  vec2 pixel = 1.0 / vec2(textureSize(u_cloud, 0));
  // The picture's own pixels within the texel
  vec2 many = clamp(round(1.0 / u_size / pixel), 1.0, 4.0);
  vec4 thick = vec4(0.0);
  vec3 low = vec3(0.0), high = vec3(0.0);
  for (int i = 0; i < int(many.x * many.y); i++) {
    vec2 cell = vec2(float(i % int(many.x)), float(i / int(many.x))) + 0.5 - 0.5 * many;
    vec3 map = cloudRead(at + cell * pixel, 0.0);
    vec2 each_ = map.x * vec2(1.0 - map.y, map.y);
    thick += vec4(each_, smoothstep(0.1, 0.6, each_));
    low += (1.0 - map.y) * smoothstep(0.1, 0.6, map.x) * vec3(1.0, map.z, map.z * map.z);
    high += map.y * smoothstep(0.1, 0.6, map.x) * vec3(1.0, map.z, map.z * map.z);
  }
  float all = many.x * many.y;
  outThick = thick / all;
  outRough = vec4(max(low.z - low.y * low.y / max(low.x, 1e-3), 0.0), max(high.z - high.y * high.y / max(high.x, 1e-3), 0.0), low.x, high.x) / all;
}`

const layFragment = `${HEAD}${FIELD_GLSL}
uniform sampler2D u_heights;
uniform sampler2D u_thick;
uniform sampler2D u_rough;
layout(location = 0) out vec4 outLow;
layout(location = 1) out vec4 outHigh;
// A level read with a cubic's weights, so its texels leave no facets
vec4 soft (sampler2D map, vec2 at, float level) {
  vec2 size = vec2(textureSize(map, int(level)));
  vec2 p = at * size - 0.5;
  vec2 f = fract(p);
  p -= f;
  vec2 a = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0;
  vec2 b = (4.0 - 6.0 * f * f + 3.0 * f * f * f) / 6.0;
  vec2 d = f * f * f / 6.0;
  vec2 g0 = a + b, g1 = 1.0 - g0;
  vec2 p0 = (p - 0.5 + b / g0) / size, p1 = (p + 1.5 + d / g1) / size;
  return g0.y * (g0.x * textureLod(map, p0, level) + g1.x * textureLod(map, vec2(p1.x, p0.y), level))
    + g1.y * (g0.x * textureLod(map, vec2(p0.x, p1.y), level) + g1.x * textureLod(map, p1, level));
}
void main () {
  vec2 at = gl_FragCoord.xy / u_size;
  float level = log2(${float(6)} / u_cloudGrid.y);
  vec3 stands = soft(u_heights, at, round(level + log2(float(textureSize(u_heights, 0).x) / u_size.x))).rgb * ${float(CLOUD_KM)};
  vec4 thick = soft(u_thick, at, round(level));
  vec4 rough = soft(u_rough, at, round(level)) + 0.01 * soft(u_rough, at, round(level) + 3.0);
  // What a pixel is too wide to hold moves a top as the picture's own finest waves do, the less the evener the sheet
  vec2 fine = ${float(UNDER_PIXEL)} * sqrt(rough.xy / max(rough.zw, 1e-4));
  float low = clamp(stands.b, 0.3, LAYERS_PART - 0.3);
  // A field of heaps is deeper than its water tells, for dry air is mixed into it; thick, it is a sheet
  float deep = mix(0.7, 0.4, smoothstep(4.0, 18.0, thick.x)) + 1.5 * fine.x;
  outLow = vec4(low, max(low - deep, 0.1), log(1.0 + thick.x), fine.x);
  float high = clamp(stands.r, LAYERS_PART + 0.8, 13.0);
  outHigh = vec4(high, clamp(stands.g, LAYERS_PART, high - 0.5), log(1.0 + thick.y), fine.y);
}`

// How high the clouds reach within a block of CEIL texels and the blocks beside it, km: over it a ray meets none
const ceilFragment = `${HEAD}${FIELD_GLSL}
out vec4 outColor;
void main () {
  float most = 0.0;
  ivec2 last = textureSize(u_cloudLaid, 0).xy - 1;
  ivec2 first = (ivec2(gl_FragCoord.xy) - 1) * ${CEIL};
  for (int i = 0; i < ${9 * CEIL * CEIL / 4}; i++) {
    ivec2 at = clamp(first + 2 * ivec2(i % ${3 * CEIL / 2}, i / ${3 * CEIL / 2}), ivec2(0), last);
    vec3 map = cloudRead((vec2(at) + 0.5) / vec2(last + 1), u_cloudGrid.y);
    for (int layer = 0; layer < 2; layer++) {
      vec4 laid = texelFetch(u_cloudLaid, ivec3(at, layer), 0);
      // Past the mean of a texel its own columns stand out by some spreads of them
      if (laid.z > 0.01) most = max(most, laid.x + max(map.z, 0.0) + 0.1 + 4.0 * laid.w * (1.0 + u_cloudGrid.w));
    }
  }
  outColor = vec4(most, 0.0, 0.0, 1.0);
}`

const ground = EARTH_KM.toFixed(6)
const TALL = tallFragment(ground)
const DOUBLE = doubleFragment(ground)
/** The clouds' programs' texts, as makeClouds asks for them */
export const CLOUD_FRAGMENTS: readonly string[] = [NOISE_FRAGMENT, weighFragment, layFragment, ceilFragment, TALL, DOUBLE]

type Program = (fragment: string) => WebGLProgram
interface Laid {
  layers: WebGLTexture
  ceil: WebGLTexture
  shade: readonly [WebGLTexture, WebGLTexture]
  shadeSize: readonly [number, number]
  // Which of the two shadow maps was drawn last, and the clouds, the sun and the detail it was drawn for
  last: number
  held: string
}
export interface CloudMaps {
  noise: WebGLTexture
  weigh: WebGLProgram
  lay: WebGLProgram
  ceil: WebGLProgram
  tall: WebGLProgram
  double: WebGLProgram
  target: WebGLFramebuffer
  laid: WeakMap<ImageBitmap, Laid>
}

const bind = (gl: WebGL2RenderingContext, unit: number, texture: WebGLTexture | null, kind: number = gl.TEXTURE_2D) => {
  gl.activeTexture(gl.TEXTURE0 + unit)
  gl.bindTexture(kind, texture)
}

function mapTexture (gl: WebGL2RenderingContext, format: number, [wide, tall]: readonly [number, number], levels: number) {
  const texture = gl.createTexture()
  bind(gl, CLOUD_UNITS.u_heights, texture)
  gl.texStorage2D(gl.TEXTURE_2D, levels, format, wide, tall)
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, levels > 1 ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  return texture
}

// Draws one pass over the whole of the textures given, or of the layers of one
function drawInto (gl: WebGL2RenderingContext, target: WebGLFramebuffer, textures: readonly WebGLTexture[], [wide, tall]: readonly [number, number], layers = 0) {
  const places = Array.from({ length: layers || textures.length }, (_, at) => gl.COLOR_ATTACHMENT0 + at)
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  for (let at = 0; at < 2; at++) {
    if (layers && at < layers) gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + at, textures[0], 0, at)
    else gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + at, gl.TEXTURE_2D, layers ? null : textures[at] ?? null, 0)
  }
  gl.drawBuffers(places)
  gl.viewport(0, 0, wide, tall)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}

function noiseBlock (gl: WebGL2RenderingContext, target: WebGLFramebuffer, programOf: Program) {
  const noise = gl.createTexture()
  bind(gl, CLOUD_UNITS.u_cloudNoise, noise, gl.TEXTURE_3D)
  gl.texStorage3D(gl.TEXTURE_3D, Math.log2(NOISE_SIZE) + 1, gl.RGBA8, NOISE_SIZE, NOISE_SIZE, NOISE_SIZE)
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T, gl.TEXTURE_WRAP_R]) gl.texParameteri(gl.TEXTURE_3D, side, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const program = programOf(NOISE_FRAGMENT)
  const layer = gl.getUniformLocation(program, 'u_layer')
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.drawBuffers([gl.COLOR_ATTACHMENT0])
  gl.viewport(0, 0, NOISE_SIZE, NOISE_SIZE)
  for (let z = 0; z < NOISE_SIZE; z++) {
    gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, noise, 0, z)
    gl.uniform1f(layer, z)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.deleteProgram(program)
  gl.generateMipmap(gl.TEXTURE_3D)
  return noise
}

/** Makes the clouds' programs and their noise: with the first globe that has clouds. `programOf` builds a program over the whole
 *  target and sets every unit of the globe's maps in it */
export function makeClouds (gl: WebGL2RenderingContext, programOf: Program): CloudMaps {
  // In half floats a height of eight kilometres goes by steps of eight metres, which a low sun shows as terraces
  if (!gl.getExtension('EXT_color_buffer_float') || !gl.getExtension('OES_texture_float_linear')) fail('graphics: a globe\'s clouds need a graphics card that draws into floats and reads between them')
  const target = gl.createFramebuffer()
  return {
    noise: noiseBlock(gl, target, programOf),
    weigh: programOf(weighFragment),
    lay: programOf(layFragment),
    ceil: programOf(ceilFragment),
    tall: programOf(TALL),
    double: programOf(DOUBLE),
    target,
    laid: new WeakMap()
  }
}

const fitted = (wide: number, tall: number, most: number): [number, number] => {
  const share = Math.min(1, most / Math.max(wide, tall))
  return [Math.max(Math.round(wide * share), 1), Math.max(Math.round(tall * share), 1)]
}
// Kilometres a texel of a map `tall` texels high is, north to south
const texelKm = ({ box }: GlobeClouds, tall: number) => (box[3] - box[1]) * Math.PI / 180 * EARTH_KM / tall
const grid = (clouds: GlobeClouds): [number, number, number, number] => [
  texelKm(clouds, clouds.picture.height), texelKm(clouds, fitted(clouds.heights.width, clouds.heights.height, LAID_MOST)[1]),
  texelKm(clouds, fitted(clouds.picture.width, clouds.picture.height, SHADE_MOST)[1]), clouds.detail
]
const onWorld = ({ box }: GlobeClouds): [number, number, number, number] => [box[0] / 360 + 0.5, 0.5 - box[3] / 180, box[2] / 360 + 0.5, 0.5 - box[1] / 180]

/** Hands a program where the clouds' maps lie and what a texel of each is */
export function cloudNumbers (gl: WebGL2RenderingContext, program: WebGLProgram, clouds: GlobeClouds) {
  gl.uniform4f(gl.getUniformLocation(program, 'u_cloudBox'), ...onWorld(clouds))
  gl.uniform4f(gl.getUniformLocation(program, 'u_cloudGrid'), ...grid(clouds))
  gl.uniform1f(gl.getUniformLocation(program, 'u_cloudFine'), Math.min(Math.max(clouds.fine, 0.25), FINE_MOST))
}

function layLayers (gl: WebGL2RenderingContext, maps: CloudMaps, clouds: GlobeClouds, heights: WebGLTexture): Laid {
  const size = fitted(clouds.heights.width, clouds.heights.height, LAID_MOST)
  const levels = Math.floor(Math.log2(Math.max(...size))) + 1
  const weighed = [0, 1].map(() => mapTexture(gl, gl.RGBA32F, size, levels))
  gl.useProgram(maps.weigh)
  cloudNumbers(gl, maps.weigh, clouds)
  gl.uniform2f(gl.getUniformLocation(maps.weigh, 'u_size'), ...size)
  drawInto(gl, maps.target, weighed, size)
  const units = [CLOUD_UNITS.u_cloudShade, CLOUD_UNITS.u_cloudCeil]
  weighed.forEach((texture, at) => {
    bind(gl, units[at], texture)
    gl.generateMipmap(gl.TEXTURE_2D)
  })
  const layers = gl.createTexture()
  bind(gl, CLOUD_UNITS.u_cloudLaid, layers, gl.TEXTURE_2D_ARRAY)
  gl.texStorage3D(gl.TEXTURE_2D_ARRAY, levels, gl.RGBA32F, size[0], size[1], 2)
  for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, side, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  bind(gl, CLOUD_UNITS.u_cloudLaid, null, gl.TEXTURE_2D_ARRAY)
  gl.useProgram(maps.lay)
  cloudNumbers(gl, maps.lay, clouds)
  for (const [at, name] of ['u_thick', 'u_rough'].entries()) gl.uniform1i(gl.getUniformLocation(maps.lay, name), units[at])
  gl.uniform2f(gl.getUniformLocation(maps.lay, 'u_size'), ...size)
  bind(gl, CLOUD_UNITS.u_heights, heights)
  drawInto(gl, maps.target, [layers], size, 2)
  bind(gl, CLOUD_UNITS.u_cloudLaid, layers, gl.TEXTURE_2D_ARRAY)
  gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
  for (const texture of weighed) gl.deleteTexture(texture)
  const ceilSize: [number, number] = [Math.ceil(size[0] / CEIL), Math.ceil(size[1] / CEIL)]
  const ceil = mapTexture(gl, gl.R16F, ceilSize, 1)
  gl.useProgram(maps.ceil)
  cloudNumbers(gl, maps.ceil, clouds)
  drawInto(gl, maps.target, [ceil], ceilSize)
  const shadeSize = fitted(clouds.picture.width, clouds.picture.height, SHADE_MOST)
  return { layers, ceil, shade: [mapTexture(gl, gl.RGBA16F, shadeSize, 1), mapTexture(gl, gl.RGBA16F, shadeSize, 1)], shadeSize, last: 0, held: '' }
}

/** Lets go of the maps laid for these clouds */
export function dropClouds (gl: WebGL2RenderingContext, maps: CloudMaps, heights: ImageBitmap) {
  const laid = maps.laid.get(heights)
  if (!laid) return
  for (const texture of [laid.layers, laid.ceil, ...laid.shade]) gl.deleteTexture(texture)
  maps.laid.delete(heights)
}

function layShade (gl: WebGL2RenderingContext, maps: CloudMaps, laid: Laid, clouds: GlobeClouds, sun: readonly number[]) {
  const step = grid(clouds)[2]
  for (const program of [maps.tall, maps.double]) {
    gl.useProgram(program)
    cloudNumbers(gl, program, clouds)
    gl.uniform2f(gl.getUniformLocation(program, 'u_size'), ...laid.shadeSize)
    gl.uniform3f(gl.getUniformLocation(program, 'u_sun'), sun[0], sun[1], sun[2])
  }
  gl.useProgram(maps.tall)
  bind(gl, CLOUD_UNITS.u_cloudShade, null)
  drawInto(gl, maps.target, [laid.shade[0]], laid.shadeSize)
  laid.last = 0
  gl.useProgram(maps.double)
  const far = gl.getUniformLocation(maps.double, 'u_far')
  for (let pass = 0; pass < SHADE_PASSES; pass++) {
    bind(gl, CLOUD_UNITS.u_cloudShade, laid.shade[laid.last])
    gl.uniform1f(far, step * 2 ** pass)
    drawInto(gl, maps.target, [laid.shade[1 - laid.last]], laid.shadeSize)
    laid.last = 1 - laid.last
  }
}

/**
 * Lays the clouds' maps where they are not laid for these clouds and this sun, a unit of the world's directions, and binds them for
 * the globe's program. `picture` and `heights` are the clouds' two pictures on the graphics card.
 */
export function bindClouds (gl: WebGL2RenderingContext, maps: CloudMaps, clouds: GlobeClouds, picture: WebGLTexture, heights: WebGLTexture, sun: readonly number[]) {
  bind(gl, CLOUD_UNITS.u_cloud, picture)
  bind(gl, CLOUD_UNITS.u_cloudNoise, maps.noise, gl.TEXTURE_3D)
  let laid = maps.laid.get(clouds.heights)
  if (!laid) {
    laid = layLayers(gl, maps, clouds, heights)
    maps.laid.set(clouds.heights, laid)
  }
  bind(gl, CLOUD_UNITS.u_cloudLaid, laid.layers, gl.TEXTURE_2D_ARRAY)
  const asked = [...sun.map(side => side.toFixed(6)), clouds.detail, ...clouds.box].join(' ')
  if (laid.held !== asked) {
    laid.held = asked
    layShade(gl, maps, laid, clouds, sun)
  }
  bind(gl, CLOUD_UNITS.u_cloudShade, laid.shade[laid.last])
  bind(gl, CLOUD_UNITS.u_cloudCeil, laid.ceil)
}
