// A film's globe: a ball wrapped in a map of a world, lit by a sun and seen in perspective-free 3D, drawn on a
// small WebGL canvas of its own and laid onto the 2D canvas of the shapes (film_graphics.ts). The map is an
// equirectangular picture, longitude -180..180 from its left edge to its right and latitude 90..-90 from its
// top to its bottom, as maps of the Earth are published. A second map, of its lights, shines on the side the sun
// has left, as cities do, and a map of a piece of the world lies over the first where the camera is near enough to
// want it finer. The Earth's air (air_light.ts) lies over it as light goes through it: the veil that thickens toward
// the edge, the thin blue line past it, the red of a low Sun. The viewer's tilt of the phone (device_tilt.ts) swings
// the camera round the ball by the globe's Parallax, so it turns as a near thing does against the far sky.
// Nothing here reads a clock or a store: a frame is its numbers, so one film draws the same globe every time
// on one machine. The canvas and its program are made with the first globe and kept for the page's life.
import { fail } from './agent_values'
import {
  AIR_GLSL, AIR_KM, SKY_FRAGMENT, SKY_SIZE, THROUGH_FRAGMENT, THROUGH_SIZE, THROWN_FRAGMENT, THROWN_SIZE, type AirBands, airBands
} from './air_light'
import { webgl2Context } from './gl_program'
import { EARTH_KM } from './units'

// How the globe stands on this frame: in device pixels on the 2D canvas, and in degrees
export interface GlobePose {
  // The middle of the ball and its radius, device pixels of the frame
  x: number
  y: number
  radius: number
  // The place of the world that faces the camera, degrees north and east
  latitude: number
  longitude: number
  // Degrees the ball is turned about the line of sight, the way the clock does not go: 0 has north up
  turn: number
  // Where the sun stands over the ball, in shares of its radius from the middle, x to the right and y up:
  // [0, 0] lights it full face on, 1 away is the terminator through the middle, 2 lights it from behind
  lightX: number
  lightY: number
  // The share of the light the night side keeps
  night: number
  // Its air and the ozone in it, multiples of the Earth's own: 0 a world without any
  air: number
  ozone: number
  // Stops the picture is exposed over the one that shows white ground under a high sun as white
  exposure: number
  // How much more a picture's lights and shadows part than what the lens saw, as a power of the light over middle grey
  contrast: number
  // How many times the veil of the noon air over dark ground, seen straight down, the print takes off: where a photograph sets its
  // black. Seen aslant the ground lies under more air than that, so more than 1 of it is there to take
  clear: number
  // The camera's swing round the ball, degrees to the right and up
  swingX: number
  swingY: number
}

const VERTEX = `#version 300 es
in vec2 a_corner;
uniform vec4 u_window;   // the piece of the ball drawn, in its radii from its middle, y up: half its sides, then its own middle
out vec2 v_at;
void main () {
  v_at = a_corner * u_window.xy + u_window.zw;
  gl_Position = vec4(a_corner, 0.0, 1.0);
}`

// The globe's own: beside the piece of the ball, the light of the air over black ground straight below, the Sun behind the camera,
// for a unit of the light that falls on the ground there
const SHOWN = `
uniform mat2x4 u_seen[3]; // how much of the screen's red, green and blue each band of the light is
vec3 shown (mat2x4 bands) {
  return vec3(dot(u_seen[0][0], bands[0]) + dot(u_seen[0][1], bands[1]), dot(u_seen[1][0], bands[0]) + dot(u_seen[1][1], bands[1]),
    dot(u_seen[2][0], bands[0]) + dot(u_seen[2][1], bands[1]));
}`
const GLOBE_VERTEX = `#version 300 es
precision highp float;
${AIR_GLSL}${SHOWN}
in vec2 a_corner;
uniform vec4 u_window;
uniform vec2 u_print;    // the contrast, and how many times the noon veil is taken off
out vec2 v_at;
flat out vec3 v_veil;
void main () {
  v_at = a_corner * u_window.xy + u_window.zw;
  v_veil = vec3(0.0);
  if (u_print.y > 0.0) {
    mat2x4 through;
    v_veil = max(shown(airOver(0.0, vec2(0.0, 1.0), vec3(0.0, 0.0, 1.0), through)) * PI, 0.0) * u_print.y / dot(shown(sunLeft(0.0, 1.0) + skyOn(1.0)), vec3(1.0 / 3.0));
  }
  gl_Position = vec4(a_corner, 0.0, 1.0);
}`

const FRAGMENT = `#version 300 es
precision highp float;
${AIR_GLSL}${SHOWN}
uniform sampler2D u_map;
uniform sampler2D u_lights; // what gives light of its own by night, where u_lit is 1
uniform float u_lit;
uniform sampler2D u_near;   // the finer map of a piece of the world, and that piece on the whole map, its corners' u and v
uniform vec4 u_nearBox;
uniform mat3 u_turn;     // a direction seen from the camera (x right, y up, z toward it) as one on the world (z north)
uniform vec3 u_light;    // the sun's direction, seen from the camera
uniform vec4 u_look;     // the night's light, whether it has air, half a pixel's width in radii, the exposure's light
uniform vec2 u_print;
in vec2 v_at;
flat in vec3 v_veil;
out vec4 outColor;

// The light as the picture holds it, where the ground gets \`falls\` of light: its black set on the veil a dark sea would wear
// there, white left white; exposed; its shadows and lights parted over middle grey, 18 hundredths; what is over half of white
// rolled off toward it, as film and a camera do, so a bright cloud keeps its shape; and for a screen
vec3 developed (vec3 light, float falls) {
  vec3 veil = min(v_veil * falls, 0.9);
  vec3 print = 0.18 * pow(max(light - veil, 0.0) / (1.0 - veil) * u_look.w / 0.18, vec3(u_print.x));
  return pow(mix(print, 1.0 - 0.5 * exp(1.0 - 2.0 * print), step(0.5, print)), vec3(1.0 / 2.2));
}

void main () {
  vec2 p = v_at;
  float away = length(p);
  // The ball's edge, smoothed over a pixel
  float inside = 1.0 - smoothstep(1.0 - u_look.z, 1.0 + u_look.z, away);
  vec3 normal = vec3(p, sqrt(max(1.0 - away * away, 0.0)));
  normal = normalize(normal);
  vec3 onWorld = u_turn * normal;
  float east = atan(onWorld.y, onWorld.x);
  float north = asin(clamp(onWorld.z, -1.0, 1.0));
  // Read across the map's seam at 180 degrees without a line of its smallest level: the longitude's steps
  // are taken from whichever of two readings does not jump there
  float u = east / (2.0 * PI) + 0.5;
  float shifted = fract(u + 0.5);
  float v = 0.5 - north / PI;
  vec2 alongX = vec2(dFdx(u), dFdx(v));
  vec2 alongY = vec2(dFdy(u), dFdy(v));
  vec2 shiftedX = vec2(dFdx(shifted), dFdx(v));
  vec2 shiftedY = vec2(dFdy(shifted), dFdy(v));
  if (abs(shiftedX.x) + abs(shiftedY.x) < abs(alongX.x) + abs(alongY.x)) {
    alongX = shiftedX;
    alongY = shiftedY;
  }
  vec3 painted = textureGrad(u_map, vec2(u, v), alongX, alongY).rgb;
  // The finer map, which gives way to the whole one over a thirtieth of its side
  vec2 across = u_nearBox.zw - u_nearBox.xy;
  if (across.x > 0.0) {
    vec2 at = (vec2(u, v) - u_nearBox.xy) / across;
    vec2 edge = min(at, 1.0 - at);
    float share = smoothstep(0.0, 0.033, min(edge.x, edge.y));
    if (share > 0.0) painted = mix(painted, textureGrad(u_near, at, alongX / across, alongY / across).rgb, share);
  }
  vec3 ground = pow(painted, vec3(2.2));
  float sun = dot(normal, u_light);
  // The lights of its night: a night map paints the ground a dark blue under them, so only what is lit warm or
  // white in it shines. They come on through the dusk, from the sun on the horizon to 12 degrees under it, the end
  // of nautical twilight
  vec3 lamps = vec3(0.0);
  if (u_lit > 0.5) {
    lamps = textureGrad(u_lights, vec2(u, v), alongX, alongY).rgb;
    lamps = pow(lamps, vec3(2.2)) * smoothstep(0.12, 0.6, lamps.r) * (1.0 - smoothstep(-0.208, 0.0, sun));
  }
  if (u_look.y < 0.5) {
    // The sun lights the ground as a matte surface does, the night keeps a share of it
    vec3 bare = ground * (u_look.x + (1.0 - u_look.x) * max(sun, 0.0));
    outColor = vec4(max(developed(bare, 0.0), pow(min(lamps, 1.0), vec3(1.0 / 2.2))) * inside, inside);
    return;
  }
  // The air changes over a kilometre or two at the edge, less than a pixel of a small globe: there a pixel is the mean of
  // several rays side by side, those that meet the ground and those that pass over it
  float kilometres = 2.0 * u_look.z * GROUND;
  float off = (away - 1.0) * GROUND;
  int rays = off > -2.0 * kilometres && off < HIGH + kilometres ? int(clamp(ceil(kilometres / 1.5), 1.0, 12.0)) : 1;
  vec2 side = away > 0.0 ? p / away : vec2(0.0, 1.0);
  mat2x4 falls = sunLeft(0.0, sun) * max(sun, 0.0) + skyOn(sun);
  vec3 light = vec3(0.0);
  vec3 glows = vec3(0.0);
  float hidden = 0.0;
  for (int i = 0; i < rays; i++) {
    float near = max(away * GROUND + ((float(i) + 0.5) / float(rays) - 0.5) * kilometres, 0.0);
    mat2x4 through;
    // A matte surface of all the light's colours sends back what falls on it over pi, so the air's light goes times pi beside it
    light += max(shown(airOver(near, side, u_light, through)) * PI, 0.0);
    vec3 clear = clamp(shown(through), 0.0, 1.0);
    if (near < GROUND) {
      light += ground * max(shown(each(falls, through)) + u_look.x * clear, 0.0);
      glows += lamps * clear;
      hidden += 1.0;
    } else {
      hidden += 1.0 - pow(dot(clear, vec3(1.0 / 3.0)), 1.0 / 2.2);
    }
  }
  vec3 color = max(developed(light / float(rays), max(dot(shown(falls), vec3(1.0 / 3.0)), 0.0)), pow(min(glows / float(rays), 1.0), vec3(1.0 / 2.2)));
  // The air's light goes to nothing over many pixels, in steps an eye sees on a dark sky: each is broken by half of itself
  float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
  color = max(color + step(0.002, color) * grain / 255.0, 0.0);
  float cover = max(hidden / float(rays), max(color.r, max(color.g, color.b)));
  outColor = vec4(color, min(cover, 1.0));
}`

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
  nearBox: WebGLUniformLocation | null
  maps: WeakMap<ImageBitmap, WebGLTexture>
  // The air's maps in the order they are drawn, each read by those after it, and the air they hold
  air: readonly AirMap[]
  held: string
}

// The units the maps are bound to: the world's three, then the air's
const UNITS = { u_map: 0, u_lights: 1, u_near: 2, u_throughA: 3, u_throughB: 4, u_thrownA: 5, u_thrownB: 6, u_skyA: 7, u_skyB: 8 } as const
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

function programOf (gl: WebGL2RenderingContext, fragment: string, vertex = VERTEX) {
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
    gl.uniform4f(gl.getUniformLocation(map.program, 'u_window'), 1, 1, 0, 0)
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
  const program = programOf(gl, FRAGMENT, GLOBE_VERTEX)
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
    nearBox: gl.getUniformLocation(program, 'u_nearBox'),
    maps: new WeakMap(),
    air,
    held: ''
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

type Matrix = [number, number, number, number, number, number, number, number, number]
const times = (a: Matrix, b: Matrix): Matrix => {
  const out = new Array(9).fill(0) as Matrix
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      for (let k = 0; k < 3; k++) out[row * 3 + column] += a[row * 3 + k] * b[k * 3 + column]
    }
  }
  return out
}
const RADIAN = Math.PI / 180

/**
 * The turn from the camera's directions (x right, y up, z toward the camera) to the world's (x at 0 degrees
 * east on the equator, z north), and the sun's direction seen from the camera, for a pose.
 */
export function globeTurn (pose: GlobePose) {
  const lat = pose.latitude * RADIAN
  const lon = pose.longitude * RADIAN
  // At rest the camera's right is east at the place it faces, its up is north there, and it looks at it
  const east = [-Math.sin(lon), Math.cos(lon), 0]
  const north = [-Math.sin(lat) * Math.cos(lon), -Math.sin(lat) * Math.sin(lon), Math.cos(lat)]
  const out = [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)]
  const facing: Matrix = [east[0], north[0], out[0], east[1], north[1], out[1], east[2], north[2], out[2]]
  // Turned on the frame the way the clock does not go: the frame's direction at the turn reads as north
  const t = -pose.turn * RADIAN
  const rolled = times(facing, [Math.cos(t), -Math.sin(t), 0, Math.sin(t), Math.cos(t), 0, 0, 0, 1])
  // The camera swung round the ball: to the right about its up, then up about its right
  const a = pose.swingX * RADIAN
  const b = -pose.swingY * RADIAN
  const swing = times([Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)], [1, 0, 0, 0, Math.cos(b), -Math.sin(b), 0, Math.sin(b), Math.cos(b)])
  // The sun stays where it is in the world as the camera swings: seen from the camera it turns the other way
  const reach = Math.min(Math.hypot(pose.lightX, pose.lightY), 2)
  const flat = reach <= 1 ? reach : 2 - reach
  const side = (reach <= 1 ? 1 : -1) * Math.sqrt(1 - flat * flat)
  const across = reach > 0 ? flat / reach : 0
  const sun = [pose.lightX * across, pose.lightY * across, side]
  const seen = [0, 1, 2].map(row => swing[row] * sun[0] + swing[3 + row] * sun[1] + swing[6 + row] * sun[2])
  return { turn: times(rolled, swing), sun: seen as [number, number, number] }
}

/** A finer map of a piece of the world, and its sides, degrees: west, south, east, north */
export interface GlobeNear {
  picture: ImageBitmap
  box: readonly [number, number, number, number]
}

/**
 * Draws the globe onto `ctx` at its pose, from the map `picture` and, if it has them, that of its `lights` and the finer one
 * of what is `near`. A shadow set on `ctx` is not cast: a globe's glow is its air's.
 */
export function drawGlobe (ctx: CanvasRenderingContext2D, picture: ImageBitmap, lights: ImageBitmap | null, near: GlobeNear | null, pose: GlobePose) {
  if (pose.radius < 0.5) return
  if (!made || made.gl.isContextLost()) made = makeGl()
  const globe = made
  const { gl, canvas } = globe
  const airy = pose.air > 0
  if (airy) layAir(globe, pose.air, Math.max(pose.ozone, 0))
  gl.useProgram(globe.program)
  // The ball with its air and a pixel round it for its smoothed edge, and of that what the frame holds: a planet that fills the
  // foot of a 4K frame is wider than a canvas may be, and one cut to that limit would be drawn stretched and cut flat
  const half = pose.radius * (airy ? 1 + AIR_KM / EARTH_KM : 1) + 2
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
  const worlds = [picture, lights ?? picture, near?.picture ?? picture]
  worlds.forEach((world, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, mapOf(globe, world))
  })
  gl.uniform1f(globe.lit, lights ? 1 : 0)
  gl.uniform2f(globe.print, Math.max(pose.contrast, 0.01), airy ? Math.max(pose.clear, 0) : 0)
  if (near) gl.uniform4f(globe.nearBox, near.box[0] / 360 + 0.5, 0.5 - near.box[3] / 180, near.box[2] / 360 + 0.5, 0.5 - near.box[1] / 180)
  else gl.uniform4f(globe.nearBox, 0, 0, 0, 0)
  const { turn, sun } = globeTurn(pose)
  gl.uniformMatrix3fv(globe.turn, true, turn)
  gl.uniform3f(globe.light, sun[0], sun[1], sun[2])
  gl.uniform4f(globe.look, Math.min(Math.max(pose.night, 0), 1), airy ? 1 : 0, 0.5 / pose.radius, 2 ** pose.exposure)
  gl.uniform4f(globe.window, wide / 2 / pose.radius, tall / 2 / pose.radius, (left + wide / 2 - pose.x) / pose.radius, (pose.y - top - tall / 2) / pose.radius)
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  ctx.save()
  ctx.shadowBlur = 0
  ctx.shadowColor = 'transparent'
  ctx.drawImage(canvas, left, top)
  ctx.restore()
}
