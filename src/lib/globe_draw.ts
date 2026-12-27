// Draws a globe on a WebGL canvas of its own: a ball wrapped in a map of a world, lit by a sun, with its air, its clouds, its sea
// and what a photograph tells of its light. A film lays it over its frame (film_globe.ts), and the scene's Earth is painted by it a
// part at a time (earth_painter.ts), each in a context of its own, whose sixteen units the globe's maps all take.
// - The air (air_light.ts) lies over it as light goes through it: the veil that thickens toward the edge, the thin blue line past
//   it, the red of a low Sun. Maps of pieces of the world lie over the whole one where the camera is near enough to want it finer
//   (globe_near.ts), the clouds are a volume (globe_clouds.ts), the sea is its waves (globe_sea.ts); globe_shader.ts lays them together.
// - Nothing here reads a clock or a store: a picture is its numbers, so the same ones draw the same picture every time on one
//   machine.
import { fail } from './agent_values'
import {
  AIR_KM, SKY_FRAGMENT, SKY_SIZE, THROUGH_FRAGMENT, THROUGH_SIZE, THROWN_FRAGMENT, THROWN_SIZE, type AirBands, airBands, whiteBalance
} from './air_light'
import { finishProgram, programDone, startProgram, webgl2Context, type ProgramBuild } from './gl_program'
import type { GlobeClouds } from './globe_clouds'
import { bindClouds, CLOUD_FRAGMENTS, CLOUD_UNITS, type CloudMaps, cloudNumbers, makeClouds } from './globe_clouds_lay'
import { type GlobeNear, NEAR_MOST, type NearMaps, nearOf } from './globe_near'
import { type GlobePhoto, photoNumbers } from './globe_photo'
import type { GlobeSea } from './globe_sea'
import { GLOBE_FRAGMENT, GLOBE_VERTEX, PASS_VERTEX } from './globe_shader'
import type { GlobeView } from './globe_view'
import { EARTH_KM } from './units'

/** How a globe's light becomes a picture */
export interface GlobePrint {
  // The share of the light the night side keeps
  night: number
  // Its air and the ozone in it, multiples of the Earth's own: 0 a world without any
  air: number
  ozone: number
  // Stops the picture is exposed over the one that shows white ground under a high sun as white
  exposure: number
  // The light the camera prints as white, by the kelvin of what glows so
  white: number
  // How much more a picture's lights and shadows part than what the lens saw, as a power of the light over middle grey
  contrast: number
  // The power of a colour's channels over its brightness: 1 the lens's own colour, more a richer print
  saturation: number
  // How many times the veil of the noon air over dark ground, seen straight down, the print takes off: where a photograph sets its
  // black. Seen aslant the ground lies under more air than that, so more than 1 of it is there to take
  clear: number
}

/** The pictures a globe is drawn from: its map and, where it has them, that of its night's lights, the finer ones of what is near,
 *  each over the one before it, its clouds, its water and what a photograph tells over its light */
export interface GlobeMaps {
  picture: ImageBitmap
  lights: ImageBitmap | null
  near: readonly GlobeNear[]
  clouds: GlobeClouds | null
  sea: GlobeSea | null
  photo: GlobePhoto | null
}

// One of the air's maps: the program that draws it, its size, and the two pictures that hold its bands
interface AirMap {
  program: WebGLProgram
  size: readonly [number, number]
  pictures: readonly [WebGLTexture, WebGLTexture]
  target: WebGLFramebuffer
}

export interface GlobeGl {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  program: WebGLProgram
  turn: WebGLUniformLocation | null
  light: WebGLUniformLocation | null
  look: WebGLUniformLocation | null
  window: WebGLUniformLocation | null
  lit: WebGLUniformLocation | null
  print: WebGLUniformLocation | null
  camera: WebGLUniformLocation | null
  nearBox: WebGLUniformLocation | null
  nearWet: WebGLUniformLocation | null
  eye: WebGLUniformLocation | null
  waterBox: WebGLUniformLocation | null
  wind: WebGLUniformLocation | null
  maps: WeakMap<ImageBitmap, WebGLTexture>
  near: NearMaps
  // Builds a program over a whole target with every unit of the globe's maps set in it, or takes the one built beforehand
  programOf: (fragment: string) => WebGLProgram
  // The air's maps in the order they are drawn, each read by those after it, and the air they hold
  air: readonly AirMap[]
  held: string
  // The clouds' programs and maps, made with the first globe that has clouds
  clouds: CloudMaps | null
}

// The units the maps are bound to: the world's three, the air's, then the water's and the clouds'
const UNITS = {
  u_map: 0, u_lights: 1, u_near: 2, u_throughA: 3, u_throughB: 4, u_thrownA: 5, u_thrownB: 6, u_skyA: 7, u_skyB: 8, u_water: 11, ...CLOUD_UNITS
} as const
const AIR_UNIT = UNITS.u_throughA

// Programs handed to the driver ahead, by the text of their fragment shader (startGlobe)
export type GlobeBuilds = Map<string, ProgramBuild | null>

const CORNER = { a_corner: 0 }
const start = (gl: WebGL2RenderingContext, fragment: string) => startProgram(gl, fragment === GLOBE_FRAGMENT ? GLOBE_VERTEX : PASS_VERTEX, fragment, CORNER)
const AIR_MAPS = [[THROUGH_FRAGMENT, THROUGH_SIZE], [THROWN_FRAGMENT, THROWN_SIZE], [SKY_FRAGMENT, SKY_SIZE]] as const

function taken (gl: WebGL2RenderingContext, builds: GlobeBuilds, fragment: string) {
  const program = finishProgram(gl, builds.get(fragment) ?? start(gl, fragment))
  builds.delete(fragment)
  if (!program) fail('graphics: the globe\'s program did not build; the console says why')
  gl.useProgram(program)
  for (const [name, unit] of Object.entries(UNITS)) gl.uniform1i(gl.getUniformLocation(program, name), unit)
  return program
}

/** A context for a globe and its programs handed to the driver, none of them asked about yet */
export function startGlobe (canvas: HTMLCanvasElement, clouds: boolean): { gl: WebGL2RenderingContext, builds: GlobeBuilds } {
  const gl = webgl2Context(canvas, { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (typeof gl === 'string') fail(`graphics: a globe needs WebGL 2. ${gl}`)
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) fail('graphics: a globe\'s air needs a graphics card that draws into half floats')
  const texts = [...AIR_MAPS.map(([fragment]) => fragment), GLOBE_FRAGMENT, ...(clouds ? CLOUD_FRAGMENTS : [])]
  return { gl, builds: new Map(texts.map(fragment => [fragment, start(gl, fragment)])) }
}

/** Whether the driver has made every program of these, so finishGlobe would not wait */
export const globeBuilt = (gl: WebGL2RenderingContext, builds: GlobeBuilds, parallel: KHR_parallel_shader_compile | null) => {
  for (const build of builds.values()) if (!programDone(gl, build, parallel)) return false
  return true
}

/** The globe of a context startGlobe began: takes its programs and makes what every globe has */
export function finishGlobe (canvas: HTMLCanvasElement, gl: WebGL2RenderingContext, builds: GlobeBuilds): GlobeGl {
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const programOf = (fragment: string) => taken(gl, builds, fragment)
  const air = AIR_MAPS.map(([fragment, size], index) => airMap(gl, index, programOf(fragment), size))
  const program = programOf(GLOBE_FRAGMENT)
  return {
    canvas,
    gl,
    program,
    turn: gl.getUniformLocation(program, 'u_turn'),
    light: gl.getUniformLocation(program, 'u_light'),
    look: gl.getUniformLocation(program, 'u_look'),
    window: gl.getUniformLocation(program, 'u_window'),
    lit: gl.getUniformLocation(program, 'u_lit'),
    print: gl.getUniformLocation(program, 'u_print'),
    camera: gl.getUniformLocation(program, 'u_camera'),
    nearBox: gl.getUniformLocation(program, 'u_nearBox'),
    nearWet: gl.getUniformLocation(program, 'u_nearWet'),
    eye: gl.getUniformLocation(program, 'u_eye'),
    waterBox: gl.getUniformLocation(program, 'u_waterBox'),
    wind: gl.getUniformLocation(program, 'u_wind'),
    maps: new WeakMap(),
    near: new WeakMap(),
    programOf,
    air,
    held: '',
    clouds: null
  }
}

function airMap (gl: WebGL2RenderingContext, index: number, program: WebGLProgram, size: readonly [number, number]): AirMap {
  const target = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  const pictures = [0, 1].map(half => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + AIR_UNIT + 2 * index + half)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, size[0], size[1])
    for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
    for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR)
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + half, gl.TEXTURE_2D, texture, 0)
    return texture
  }) as [WebGLTexture, WebGLTexture]
  gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  return { program, size, pictures, target }
}

// Hands a program the air's numbers
function airNumbers (gl: WebGL2RenderingContext, program: WebGLProgram, bands: AirBands) {
  gl.useProgram(program)
  gl.uniformMatrix2x4fv(gl.getUniformLocation(program, 'u_molecules'), false, bands.molecules)
  gl.uniformMatrix2x4fv(gl.getUniformLocation(program, 'u_aerosol'), false, bands.aerosol)
  gl.uniformMatrix2x4fv(gl.getUniformLocation(program, 'u_ozone'), false, bands.ozone)
}

// Draws the air's maps for an air they do not hold. A map being drawn is no picture to read: its units are let go for it
function layAir (globe: GlobeGl, air: number, ozone: number) {
  const { gl } = globe
  const asked = `${air} ${ozone}`
  if (globe.held === asked) return
  globe.held = asked
  const bands = airBands(air, ozone)
  globe.air.forEach((map, index) => {
    airNumbers(gl, map.program, bands)
    map.pictures.forEach((_, half) => {
      gl.activeTexture(gl.TEXTURE0 + AIR_UNIT + 2 * index + half)
      gl.bindTexture(gl.TEXTURE_2D, null)
    })
    gl.bindFramebuffer(gl.FRAMEBUFFER, map.target)
    gl.viewport(0, 0, map.size[0], map.size[1])
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    map.pictures.forEach((picture, half) => {
      gl.activeTexture(gl.TEXTURE0 + AIR_UNIT + 2 * index + half)
      gl.bindTexture(gl.TEXTURE_2D, picture)
    })
  })
  airNumbers(gl, globe.program, bands)
  gl.uniformMatrix2x4fv(gl.getUniformLocation(globe.program, 'u_seen[0]'), false, bands.seen)
}

// The map on the graphics card, sent once per picture with its smaller levels, wrapping round in longitude
export function mapOf (globe: GlobeGl, picture: ImageBitmap) {
  const kept = globe.maps.get(picture)
  if (kept) return kept
  const { gl } = globe
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture)
  gl.generateMipmap(gl.TEXTURE_2D)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
  if (anisotropy) gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(8, gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  globe.maps.set(picture, texture)
  return texture
}

// The piece of the world a finer picture holds as it lies on the whole map, its corners' u and v; none is empty
const boxOnMap = (box: GlobeNear['box'] | undefined) => box ? [box[0] / 360 + 0.5, 0.5 - box[3] / 180, box[2] / 360 + 0.5, 0.5 - box[1] / 180] : [0, 0, 0, 0]

/** What of a globe's own picture is drawn, device pixels: its size, how many of them make a unit of the shader's measure (rayAt of
 *  globe_view.ts) and where the globe's middle, or from an orbit the place the lens points at, stands on it */
export interface GlobeWindow {
  wide: number
  tall: number
  unit: number
  x: number
  y: number
}

/** Lays what the globe's maps ask for and hands its program everything a picture takes: drawArrays draws it then, whole or, with a
 *  scissor, a part at a time. `falloff` is the lens's (GlobeOrbit), 0 from far off; `shadedBy` the sun's direction on the world the
 *  clouds' shadows are laid by, where it is not to be the picture's own to the last digit */
export function dressGlobe (globe: GlobeGl, maps: GlobeMaps, print: GlobePrint, view: GlobeView, falloff: number, window: GlobeWindow, shadedBy?: readonly number[]) {
  const { gl, programOf } = globe
  const { turn, sun, eye } = view
  const airy = print.air > 0
  if (airy) layAir(globe, print.air, Math.max(print.ozone, 0))
  if (maps.clouds && airy) {
    const { picture: thick, heights } = maps.clouds
    globe.clouds ??= makeClouds(gl, programOf)
    gl.activeTexture(gl.TEXTURE0 + CLOUD_UNITS.u_heights)
    const [first, second] = [thick, heights].map(one => mapOf(globe, one))
    bindClouds(gl, globe.clouds, maps.clouds, first, second, shadedBy ?? [0, 1, 2].map(row => turn[row * 3] * sun[0] + turn[row * 3 + 1] * sun[1] + turn[row * 3 + 2] * sun[2]))
  }
  const near = maps.near.slice(0, NEAR_MOST)
  gl.activeTexture(gl.TEXTURE0 + UNITS.u_near)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, nearOf(gl, globe.near, near, programOf))
  gl.useProgram(globe.program)
  // The world's own map stands in for one the globe has none of: u_lit and an empty box keep it from being read
  const { picture, clouds, sea, photo } = maps
  const worlds = [
    [UNITS.u_map, picture], [UNITS.u_lights, maps.lights ?? photo?.picture], [UNITS.u_water, sea?.picture ?? photo?.picture]
  ] as const
  for (const [at, world] of worlds) {
    gl.activeTexture(gl.TEXTURE0 + at)
    gl.bindTexture(gl.TEXTURE_2D, mapOf(globe, world ?? picture))
  }
  gl.uniform4fv(globe.nearBox, [boxOnMap(near[0]?.box), boxOnMap(near[1]?.box)].flat())
  gl.uniform2f(globe.nearWet, near[0]?.water ? 1 : 0, near[1]?.water ? 1 : 0)
  gl.uniform1f(globe.lit, maps.lights ? 1 : 0)
  gl.uniform3f(globe.print, Math.max(print.contrast, 0.01), airy ? Math.max(print.clear, 0) : 0, Math.max(print.saturation, 0))
  const [red, green, blue] = whiteBalance(Math.max(print.white, 1000))
  gl.uniform4f(globe.camera, red, green, blue, eye ? 4 * Math.max(falloff, 0) : 0)
  if (clouds) cloudNumbers(gl, globe.program, clouds)
  else gl.uniform4f(gl.getUniformLocation(globe.program, 'u_cloudBox'), 0, 0, 0, 0)
  gl.uniform4fv(globe.waterBox, boxOnMap(sea?.box))
  gl.uniform1f(globe.wind, sea ? Math.max(sea.wind, 0) : 0)
  photoNumbers(gl, globe.program, photo, maps.lights !== null)
  gl.uniformMatrix3fv(globe.turn, true, turn)
  gl.uniform3f(globe.light, sun[0], sun[1], sun[2])
  if (eye) gl.uniform4f(globe.eye, eye[0], eye[1], eye[2], 1)
  else gl.uniform4f(globe.eye, 0, 0, 0, 0)
  const { wide, tall, unit, x, y } = window
  gl.uniform4f(globe.look, Math.min(Math.max(print.night, 0), 1), airy ? 1 : 0, 0.5 / unit, 2 ** print.exposure)
  gl.uniform4f(globe.window, wide / 2 / unit, tall / 2 / unit, (wide / 2 - x) / unit, (y - tall / 2) / unit)
  gl.viewport(0, 0, wide, tall)
}

/** Kilometres of air over the ground a globe's picture may hold beside the ball */
export const airOver = (air: number) => air > 0 ? AIR_KM / EARTH_KM : 0
