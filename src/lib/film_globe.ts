// A film's globe: a ball wrapped in a map of a world, lit by a sun and seen in perspective-free 3D, drawn on a
// small WebGL canvas of its own and laid onto the 2D canvas of the shapes (film_graphics.ts). The map is an
// equirectangular picture, longitude -180..180 from its left edge to its right and latitude 90..-90 from its
// top to its bottom, as maps of the Earth are published. A second map, of its lights, shines on the side the sun
// has left, as cities do. The viewer's tilt of the phone (device_tilt.ts) swings
// the camera round the ball by the globe's Parallax, so it turns as a near thing does against the far sky.
// Nothing here reads a clock or a store: a frame is its numbers, so one film draws the same globe every time
// on one machine. The canvas and its program are made with the first globe and kept for the page's life.
import { fail } from './agent_values'
import { webgl2Context } from './gl_program'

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
  // The share of the light the night side keeps, and how much of its edge the air hazes, 0..1
  night: number
  haze: number
  // The air's colour, '#rrggbb' read into 0..1
  hazeColor: readonly [number, number, number]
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

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D u_map;
uniform sampler2D u_lights; // what gives light of its own by night, where u_lit is 1
uniform float u_lit;
uniform mat3 u_turn;     // a direction seen from the camera (x right, y up, z toward it) as one on the world (z north)
uniform vec3 u_light;    // the sun's direction, seen from the camera
uniform vec3 u_look;     // the night's light, the haze, the half width of the edge in radii
uniform vec3 u_hazeColor;
in vec2 v_at;
out vec4 outColor;
const float PI = 3.14159265358979;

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
  vec3 ground = pow(textureGrad(u_map, vec2(u, v), alongX, alongY).rgb, vec3(2.2));
  // The sun lights the ground as a matte surface does, the night keeps a share of it
  float sun = dot(normal, u_light);
  vec3 light = ground * (u_look.x + (1.0 - u_look.x) * max(sun, 0.0));
  // The lights of its night: a night map paints the ground a dark blue under them, so only what is lit warm or
  // white in it shines. They come on through the dusk, from the sun on the horizon to 12 degrees under it, the end
  // of nautical twilight
  if (u_lit > 0.5) {
    vec3 lamps = textureGrad(u_lights, vec2(u, v), alongX, alongY).rgb;
    float lamp = smoothstep(0.12, 0.6, lamps.r);
    light += pow(lamps, vec3(2.2)) * lamp * (1.0 - smoothstep(-0.208, 0.0, sun));
  }
  // The air is seen through more of itself toward the edge, and glows where the sun reaches it
  float slant = pow(1.0 - normal.z, 2.5);
  vec3 air = pow(u_hazeColor, vec3(2.2)) * smoothstep(-0.3, 0.6, sun);
  light = mix(light, air, clamp(u_look.y * slant, 0.0, 1.0));
  outColor = vec4(pow(light, vec3(1.0 / 2.2)) * inside, inside);
}`

interface GlobeGl {
  canvas: HTMLCanvasElement
  gl: WebGL2RenderingContext
  turn: WebGLUniformLocation | null
  light: WebGLUniformLocation | null
  look: WebGLUniformLocation | null
  window: WebGLUniformLocation | null
  hazeColor: WebGLUniformLocation | null
  lit: WebGLUniformLocation | null
  maps: WeakMap<ImageBitmap, WebGLTexture>
}

let made: GlobeGl | null = null

function compile (gl: WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) fail('graphics: the globe\'s shader could not be made')
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) fail(`graphics: the globe's shader did not build: ${gl.getShaderInfoLog(shader)}`)
  return shader
}

function makeGl (): GlobeGl {
  const canvas = document.createElement('canvas')
  const gl = webgl2Context(canvas, { premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true })
  if (typeof gl === 'string') fail(`graphics: a globe needs WebGL 2. ${gl}`)
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
  gl.bindAttribLocation(program, 0, 'a_corner')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) fail(`graphics: the globe's program did not link: ${gl.getProgramInfoLog(program)}`)
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.uniform1i(gl.getUniformLocation(program, 'u_map'), 0)
  gl.uniform1i(gl.getUniformLocation(program, 'u_lights'), 1)
  return {
    canvas,
    gl,
    turn: gl.getUniformLocation(program, 'u_turn'),
    light: gl.getUniformLocation(program, 'u_light'),
    look: gl.getUniformLocation(program, 'u_look'),
    window: gl.getUniformLocation(program, 'u_window'),
    hazeColor: gl.getUniformLocation(program, 'u_hazeColor'),
    lit: gl.getUniformLocation(program, 'u_lit'),
    maps: new WeakMap()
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

/** Draws the globe's ball onto `ctx` at its pose, from the map `picture` and, if it has one, that of its `lights`. */
export function drawGlobe (ctx: CanvasRenderingContext2D, picture: ImageBitmap, lights: ImageBitmap | null, pose: GlobePose) {
  if (pose.radius < 0.5) return
  if (!made || made.gl.isContextLost()) made = makeGl()
  const globe = made
  const { gl, canvas } = globe
  // The ball and a pixel round it for its smoothed edge, and of that what the frame holds: a planet that fills the
  // foot of a 4K frame is wider than a canvas may be, and one cut to that limit would be drawn stretched and cut flat.
  // The air's glow is this piece's shadow, so the piece goes as far past the frame as the blur of it reaches back in
  const half = pose.radius + 2
  const past = Math.ceil(ctx.shadowBlur * 1.5)
  const left = Math.max(Math.floor(pose.x - half), -past)
  const top = Math.max(Math.floor(pose.y - half), -past)
  const wide = Math.min(Math.ceil(pose.x + half), ctx.canvas.width + past) - left
  const tall = Math.min(Math.ceil(pose.y + half), ctx.canvas.height + past) - top
  if (wide <= 0 || tall <= 0) return
  if (canvas.width !== wide || canvas.height !== tall) {
    canvas.width = wide
    canvas.height = tall
  }
  gl.viewport(0, 0, wide, tall)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  // The lights' map stays bound to its unit when the globe has none: u_lit keeps it from being read
  gl.activeTexture(gl.TEXTURE1)
  gl.bindTexture(gl.TEXTURE_2D, mapOf(globe, lights ?? picture))
  gl.uniform1f(globe.lit, lights ? 1 : 0)
  gl.activeTexture(gl.TEXTURE0)
  gl.bindTexture(gl.TEXTURE_2D, mapOf(globe, picture))
  const { turn, sun } = globeTurn(pose)
  gl.uniformMatrix3fv(globe.turn, true, turn)
  gl.uniform3f(globe.light, sun[0], sun[1], sun[2])
  gl.uniform3f(globe.look, Math.min(Math.max(pose.night, 0), 1), Math.min(Math.max(pose.haze, 0), 1), 0.5 / pose.radius)
  gl.uniform4f(globe.window, wide / 2 / pose.radius, tall / 2 / pose.radius, (left + wide / 2 - pose.x) / pose.radius, (pose.y - top - tall / 2) / pose.radius)
  gl.uniform3f(globe.hazeColor, pose.hazeColor[0], pose.hazeColor[1], pose.hazeColor[2])
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
  ctx.drawImage(canvas, left, top)
}
