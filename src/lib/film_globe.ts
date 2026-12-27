// A film's globe: a ball wrapped in a map of a world, lit by a sun and seen in perspective-free 3D, drawn on a
// small WebGL canvas of its own and laid onto the 2D canvas of the shapes (film_graphics.ts). The map is an
// equirectangular picture, longitude -180..180 from its left edge to its right and latitude 90..-90 from its
// top to its bottom, as maps of the Earth are published. A second map, of its lights, shines on the side the sun
// has left, as cities do, and maps of pieces of the world lie over the first where the camera is near enough to
// want it finer (globe_near.ts). The Earth's air (air_light.ts) lies over it as light goes through it: the veil that thickens toward
// the edge, the thin blue line past it, the red of a low Sun. It is seen from far off or from an orbit over it (globe_view.ts),
// with its clouds in a volume (globe_clouds.ts) and its sea's waves (globe_sea.ts); globe_shader.ts lays them together.
// The viewer's tilt of the phone (device_tilt.ts) swings
// the camera round the ball by the globe's Parallax, so it turns as a near thing does against the far sky.
// Nothing here reads a clock or a store: a frame is its numbers, so one film draws the same globe every time
// on one machine. The canvas and its program are made with the first globe and kept for the page's life.
import { fail } from './agent_values'
import {
  AIR_KM, SKY_FRAGMENT, SKY_SIZE, THROUGH_FRAGMENT, THROUGH_SIZE, THROWN_FRAGMENT, THROWN_SIZE, type AirBands, airBands, whiteBalance
} from './air_light'
import { webgl2Context } from './gl_program'
import type { GlobeClouds } from './globe_clouds'
import { bindClouds, CLOUD_UNITS, type CloudMaps, cloudNumbers, makeClouds } from './globe_clouds_lay'
import { type GlobeNear, NEAR_MOST, type NearMaps, nearOf } from './globe_near'
import { type GlobePhoto, photoNumbers } from './globe_photo'
import type { GlobeSea } from './globe_sea'
import { GLOBE_FRAGMENT, GLOBE_VERTEX, PASS_VERTEX } from './globe_shader'
import { type GlobeAim, globeView } from './globe_view'
import { EARTH_KM } from './units'

// How the globe stands on this frame: in device pixels on the 2D canvas, and in degrees
export interface GlobePose extends GlobeAim {
  // The middle of the ball and its radius, device pixels of the frame; from an orbit the place the lens points at, and no radius
  x: number
  y: number
  radius: number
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

interface GlobeGl {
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

let made: GlobeGl | null = null

function compile (gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) fail('graphics: the globe\'s shader could not be made')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) fail(`graphics: the globe's shader did not build: ${gl.getShaderInfoLog(shader)}`)
  return shader
}

function programOf (gl: WebGL2RenderingContext, fragment: string, vertex = PASS_VERTEX) {
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, vertex))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, fragment))
  gl.bindAttribLocation(program, 0, 'a_corner')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) fail(`graphics: the globe's program did not link: ${gl.getProgramInfoLog(program)}`)
  gl.useProgram(program)
  for (const [name, unit] of Object.entries(UNITS)) gl.uniform1i(gl.getUniformLocation(program, name), unit)
  return program
}

function airMap (gl: WebGL2RenderingContext, index: number, fragment: string, size: readonly [number, number]): AirMap {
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
  return { program: programOf(gl, fragment), size, pictures, target }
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

function makeGl (): GlobeGl {
  const canvas = document.createElement('canvas')
  const gl = webgl2Context(canvas, { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (typeof gl === 'string') fail(`graphics: a globe needs WebGL 2. ${gl}`)
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) fail('graphics: a globe\'s air needs a graphics card that draws into half floats')
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const air = [
    airMap(gl, 0, THROUGH_FRAGMENT, THROUGH_SIZE), airMap(gl, 1, THROWN_FRAGMENT, THROWN_SIZE), airMap(gl, 2, SKY_FRAGMENT, SKY_SIZE)
  ]
  const program = programOf(gl, GLOBE_FRAGMENT, GLOBE_VERTEX)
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
    air,
    held: '',
    clouds: null
  }
}

// The map on the graphics card, sent once per picture with its smaller levels, wrapping round in longitude
function mapOf (globe: GlobeGl, picture: ImageBitmap) {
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

/**
 * Draws the globe onto `ctx` at its pose, from its maps. A shadow set on `ctx` is not cast: a globe's glow is its air's.
 */
export function drawGlobe (ctx: CanvasRenderingContext2D, maps: GlobeMaps, pose: GlobePose) {
  const { orbit } = pose
  if (!orbit && pose.radius < 0.5) return
  if (!made || made.gl.isContextLost()) made = makeGl()
  const globe = made
  const { gl, canvas } = globe
  const airy = pose.air > 0
  if (airy) layAir(globe, pose.air, Math.max(pose.ozone, 0))
  const { turn, sun, eye } = globeView(pose)
  if (maps.clouds && airy) {
    const { picture: thick, heights } = maps.clouds
    globe.clouds ??= makeClouds(gl, fragment => programOf(gl, fragment))
    gl.activeTexture(gl.TEXTURE0 + CLOUD_UNITS.u_heights)
    const [first, second] = [thick, heights].map(one => mapOf(globe, one))
    bindClouds(gl, globe.clouds, maps.clouds, first, second, [0, 1, 2].map(row => turn[row * 3] * sun[0] + turn[row * 3 + 1] * sun[1] + turn[row * 3 + 2] * sun[2]))
  }
  const near = maps.near.slice(0, NEAR_MOST)
  gl.activeTexture(gl.TEXTURE0 + UNITS.u_near)
  gl.bindTexture(gl.TEXTURE_2D_ARRAY, nearOf(gl, globe.near, near, fragment => programOf(gl, fragment)))
  gl.useProgram(globe.program)
  // Device pixels to a unit of the frame's own measure (rayAt): the ball's radius, or from an orbit a tangent of the lens's half
  const unit = orbit ? ctx.canvas.height / 2 / Math.tan(orbit.angle * Math.PI / 360) : pose.radius
  // The ball with its air and a pixel round it for its smoothed edge, and of that what the frame holds: a planet that fills the
  // foot of a 4K frame is wider than a canvas may be, and one cut to that limit would be drawn stretched and cut flat
  const half = orbit ? Infinity : pose.radius * (airy ? 1 + AIR_KM / EARTH_KM : 1) + 2
  const left = Math.max(Math.floor(pose.x - half), 0)
  const top = Math.max(Math.floor(pose.y - half), 0)
  const wide = Math.min(Math.ceil(pose.x + half), ctx.canvas.width) - left
  const tall = Math.min(Math.ceil(pose.y + half), ctx.canvas.height) - top
  if (wide <= 0 || tall <= 0) return
  if (canvas.width !== wide || canvas.height !== tall) {
    canvas.width = wide
    canvas.height = tall
  }
  gl.viewport(0, 0, wide, tall)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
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
  gl.uniform3f(globe.print, Math.max(pose.contrast, 0.01), airy ? Math.max(pose.clear, 0) : 0, Math.max(pose.saturation, 0))
  const [red, green, blue] = whiteBalance(Math.max(pose.white, 1000))
  gl.uniform4f(globe.camera, red, green, blue, orbit ? 4 * Math.max(orbit.falloff, 0) : 0)
  if (clouds) cloudNumbers(gl, globe.program, clouds)
  else gl.uniform4f(gl.getUniformLocation(globe.program, 'u_cloudBox'), 0, 0, 0, 0)
  gl.uniform4fv(globe.waterBox, boxOnMap(sea?.box))
  gl.uniform1f(globe.wind, sea ? Math.max(sea.wind, 0) : 0)
  photoNumbers(gl, globe.program, photo, maps.lights !== null)
  gl.uniformMatrix3fv(globe.turn, true, turn)
  gl.uniform3f(globe.light, sun[0], sun[1], sun[2])
  if (eye) gl.uniform4f(globe.eye, eye[0], eye[1], eye[2], 1)
  else gl.uniform4f(globe.eye, 0, 0, 0, 0)
  gl.uniform4f(globe.look, Math.min(Math.max(pose.night, 0), 1), airy ? 1 : 0, 0.5 / unit, 2 ** pose.exposure)
  gl.uniform4f(globe.window, wide / 2 / unit, tall / 2 / unit, (left + wide / 2 - pose.x) / unit, (pose.y - top - tall / 2) / unit)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  ctx.save()
  ctx.shadowBlur = 0
  ctx.shadowColor = 'transparent'
  ctx.drawImage(canvas, left, top)
  ctx.restore()
}
