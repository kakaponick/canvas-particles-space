// Lays the Earth (earth.ts) into the scene: its pictures come from earth_painter.ts, each of them is kept as a layer of one
// texture, and a pass draws the frame from them into the bodies' layer before the centre (body_layer.ts): light and, in alpha, the
// share of what lies behind that passes.
//
// - A picture takes many frames to paint, and the camera flies and turns meanwhile. So each is drawn from where the camera is now:
//   a pixel's ray is followed down to the clouds, the place it meets is looked up where the picture's camera saw it. What a camera
//   that has gone on for a second sees otherwise is the height of a cloud against the ground, a hundredth of a pixel.
// - The next picture comes over the last one through the frames the one after it is painted in, so none of them jumps. A camera
//   turned past the edge of what was painted gets a picture of a third of the sharpness first, in a few frames.
// - Asked for a whole frame (a film's render) it has the picture painted from the frame's own camera there and then, pixel for
//   pixel, so nothing of an earlier frame is in it: what is kept here is the page's alone, and no copy of the scene takes it.
import { LAID, LEFT, NEVER, WAITS, type BodyLayers, type BodyPass } from './body_layer'
import type { EarthFrame, EarthView } from './earth'
import type { EarthPainter } from './earth_painter'
import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put4, rowUniforms, setUniform2f, setUniform3f } from './gl_uniforms'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'
import { declareRows, type UniformRows } from './uniform_rows'
import { EARTH_KM } from './units'

const EARTH_ROWS = {
  // The tangents of half the frame, how high over the ground most of the picture's light comes from, km, and its brightness
  earthLens: ['wide', 'tall', 'lift', 'light'],
  // Of each picture: the tangents of half of it, and the share of its layer's sides it fills
  earthNewer: ['wide', 'tall', 'across', 'down'],
  earthOlder: ['wide', 'tall', 'across', 'down']
} as const satisfies UniformRows

const VERTEX = `#version 300 es
in vec2 a_position;
void main () { gl_Position = vec4(a_position, 0.0, 1.0); }
`

const FRAGMENT = `#version 300 es
precision highp float;
precision highp sampler2DArray;
${declareRows(EARTH_ROWS)}
uniform vec2 u_earthTarget;
uniform vec2 u_earthAside;          // how far the lens's axis stands off the layer's middle, tangents to the left and down
uniform vec2 u_earthShares;         // how much of the newer picture is laid, and of the older
uniform sampler2DArray u_earthPictures;
uniform vec2 u_earthAt;             // the layer of each
uniform mat3 u_earthTurnNewer;      // a direction seen from the camera now as each picture's camera sees it
uniform mat3 u_earthTurnOlder;
uniform vec3 u_earthNowNewer;       // where the camera is now, from the Earth's middle along its own directions, km: an older lap's has flown on
uniform vec3 u_earthNowOlder;
uniform vec3 u_earthThenNewer;      // where the picture's stood, along its own
uniform vec3 u_earthThenOlder;
out vec4 outColor;

// A picture between its pixels, by a cubic's weights through them (Catmull and Rom 1974), which keeps it as sharp as it was painted
vec4 sharp (vec2 at, float layer) {
  vec2 size = vec2(textureSize(u_earthPictures, 0).xy);
  vec2 p = at * size - 0.5;
  vec2 f = fract(p);
  p = floor(p) + 0.5;
  vec2 a = f * (-0.5 + f * (1.0 - 0.5 * f));
  vec2 b = 1.0 + f * f * (-2.5 + 1.5 * f);
  vec2 c = f * (0.5 + f * (2.0 - 1.5 * f));
  vec2 d = f * f * (-0.5 + 0.5 * f);
  vec2 middle = b + c;
  vec2 one = (p - 1.0) / size, two = (p + c / middle) / size, three = (p + 2.0) / size;
  vec4 sum = textureLod(u_earthPictures, vec3(two.x, one.y, layer), 0.0) * (middle.x * a.y)
    + textureLod(u_earthPictures, vec3(one.x, two.y, layer), 0.0) * (a.x * middle.y)
    + textureLod(u_earthPictures, vec3(two, layer), 0.0) * (middle.x * middle.y)
    + textureLod(u_earthPictures, vec3(three.x, two.y, layer), 0.0) * (d.x * middle.y)
    + textureLod(u_earthPictures, vec3(two.x, three.y, layer), 0.0) * (middle.x * d.y);
  return clamp(sum / (middle.x * a.y + a.x * middle.y + middle.x * middle.y + d.x * middle.y + middle.x * d.y), 0.0, 1.0);
}

// The light a picture holds where the camera looks now by p, tangents from the lens's axis, and what of the sky it hides, times
// \`share\`; and in \`laid\` that share, none where the picture ends
vec4 seenIn (vec2 p, float layer, vec4 picture, mat3 turn, vec3 now, vec3 then, float share, inout float laid) {
  if (share <= 0.0) return vec4(0.0);
  vec3 toward = vec3(-p, 1.0) * inversesqrt(1.0 + dot(p, p));
  float back = dot(now, toward);
  vec3 lowest = now - toward * back;
  float r = ${EARTH_KM.toFixed(1)} + u_earthLens_lift;
  float over = r * r - dot(lowest, lowest);
  vec3 from = turn * (lowest + toward * sqrt(max(over, 0.0))) - then;
  // The sky behind the camera is as far as can be
  if (back <= 0.0) from = turn * -toward;
  if (from.z >= 0.0) return vec4(0.0);
  vec2 at = from.xy / (-from.z * picture.xy);
  vec2 left = 1.0 - abs(at);
  if (min(left.x, left.y) < 0.0) return vec4(0.0);
  share *= smoothstep(0.0, 0.01, min(left.x, left.y)) + 1e-4;
  laid += share;
  vec2 there = (0.5 + 0.5 * at) * picture.zw;
  vec4 print = sharp(vec2(there.x, 1.0 - there.y), layer);
  return vec4(pow(print.rgb, vec3(2.2)), print.a) * share;
}

void main () {
  vec2 p = (2.0 * gl_FragCoord.xy / u_earthTarget - 1.0) * u_earthLens.xy + u_earthAside;
  float laid = 0.0;
  vec4 seen = seenIn(p, u_earthAt.x, u_earthNewer, u_earthTurnNewer, u_earthNowNewer, u_earthThenNewer, u_earthShares.x, laid)
    + seenIn(p, u_earthAt.y, u_earthOlder, u_earthTurnOlder, u_earthNowOlder, u_earthThenOlder, u_earthShares.y, laid);
  seen /= max(laid, 1e-6);
  outColor = vec4(seen.rgb * u_earthLens_light, 1.0 - seen.a * min(u_earthLens_light, 1.0));
}
`

// Pixels painted a frame: a picture without clouds is some 2 ms of a desktop card at 1920 by 1080, one with them many times that
// (docs/frame_cost.md, "The Earth"), so a frame of the page gives either about as much of its time
const PIXELS_CLEAR = 1 << 19
const PIXELS_CLOUDED = 1 << 16
// How finely a ray goes through the clouds by the setting, each step half the pixels a frame of the last
const CLOUDED_SHARE = [1, 2, 1, 0.5] as const
// How much wider than the frame a picture is, for what the camera flies into meanwhile, and one painted while it turns, which is
// this share as fine
const WIDER = 1.06
const WIDER_TURNING = 1.4
const TURNING_SHARE = 1 / 3
// Seconds a picture painted while the camera turns comes in through
const TURNING_SECONDS = 0.12
// How high the clouds stand that most of the light comes from, kilometres
const CLOUDS_STAND = 4
const liftOf = ({ place, look }: EarthFrame) => (place > 0 && look.earthClouds > 0 && look.earthAir > 0 ? CLOUDS_STAND : 0)

interface Picture {
  held: boolean
  turn: Float64Array
  eye: Float64Array
  // The tangents of half of it, and the share of its layer's sides it fills
  wide: number
  tall: number
  across: number
  down: number
  // The tangent of half the frame's height it was painted for
  lens: number
  aim: number
  lap: number
  // Painted while the camera turned
  rough: boolean
}
const createPicture = (): Picture => ({
  held: false, turn: new Float64Array(9), eye: new Float64Array(3), wide: 1, tall: 1, across: 1, down: 1, lens: 1, aim: -1, lap: 0, rough: false
})

/** Hands the pass's program to the driver */
export const startEarthProgram = (gl: WebGL2RenderingContext) => startProgram(gl, VERTEX, FRAGMENT, { a_position: ATTRIBUTE_LOCATIONS.position })

function createEarthPass (gl: WebGL2RenderingContext, build: ProgramBuild | null) {
  const program = finishProgram(gl, build)
  if (!program) return null
  gl.useProgram(program)
  gl.uniform1i(gl.getUniformLocation(program, 'u_earthPictures'), ARRAY_UNITS.earthPictures)
  const u = {
    ...rowUniforms(gl, program, EARTH_ROWS),
    target: getUniform(gl, program, 'u_earthTarget'),
    aside: getUniform(gl, program, 'u_earthAside'),
    shares: getUniform(gl, program, 'u_earthShares'),
    at: getUniform(gl, program, 'u_earthAt'),
    turns: [gl.getUniformLocation(program, 'u_earthTurnNewer'), gl.getUniformLocation(program, 'u_earthTurnOlder')],
    now: [getUniform(gl, program, 'u_earthNowNewer'), getUniform(gl, program, 'u_earthNowOlder')],
    then: [getUniform(gl, program, 'u_earthThenNewer'), getUniform(gl, program, 'u_earthThenOlder')]
  }
  const rows = [u.earthNewer, u.earthOlder] as const
  let pictures: WebGLTexture | null = null
  const picturesBuffer = gl.createFramebuffer()
  const sentBuffer = gl.createFramebuffer()
  const sent = gl.createTexture()
  let width = 0
  let height = 0
  // The canvas the painter paints on, as large as the widest picture
  let canvasWide = 0
  let canvasTall = 0
  const held = [createPicture(), createPicture()]
  // The newer of the two; how far it has come in over the older, and how long that takes
  let newer = 0
  let come = 1
  let comes = 0
  // The picture being painted: its number at the painter's (-1 none), and how long it has taken
  const next = createPicture()
  let number = -1
  let taken = 0
  // What the last picture was painted by, so a scene that stands still paints none
  const by = new Float64Array(24).fill(NaN)
  const asked = new Float64Array(24)
  const matrix = new Float32Array(9)

  function layered (unit: number, format: number, wide: number, tall: number) {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, texture)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, format, wide, tall, 2)
    for (const name of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.LINEAR)
    for (const name of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, name, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    return texture
  }

  function resize (wide: number, tall: number) {
    if (wide === width && tall === height) return
    width = wide
    height = tall
    canvasWide = Math.ceil(wide * WIDER)
    canvasTall = Math.ceil(tall * WIDER)
    gl.deleteTexture(pictures)
    pictures = layered(ARRAY_UNITS.earthPictures, gl.RGBA8, canvasWide, canvasTall)
    for (const picture of held) picture.held = false
    number = -1
    by.fill(NaN)
  }

  // Has the painter begin a picture `scale` as fine as the frame and `wider` than it, for this lap's camera or the last one's
  function begin (painter: EarthPainter, frame: EarthFrame, view: EarthView, lap: number, lens: number, wider: number, scale: number) {
    painter.resize(canvasWide, canvasTall)
    const wide = Math.min(Math.ceil(width * wider * scale), canvasWide)
    const tall = Math.min(Math.ceil(height * wider * scale), canvasTall)
    next.turn.set(view.turn)
    next.eye.set(view.eye)
    next.lens = lens
    next.tall = lens * wider
    next.wide = next.tall * wide / tall
    next.across = wide / canvasWide
    next.down = tall / canvasTall
    next.aim = frame.aim
    next.lap = lap
    next.rough = scale < 1
    number = painter.begin(frame, view, next.tall, wide, tall)
    taken = 0
  }

  // Takes the painter's canvas into a layer
  function take (painter: EarthPainter, at: number) {
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.make)
    gl.bindTexture(gl.TEXTURE_2D, sent)
    // As the canvas holds it: its colours already times what they hide, its top row first
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, painter.canvas)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sentBuffer)
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sent, 0)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, picturesBuffer)
    gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, pictures, 0, at)
    const wide = Math.round(next.across * canvasWide)
    const top = canvasTall - Math.round(next.down * canvasTall)
    gl.blitFramebuffer(0, top, wide, canvasTall, 0, top, wide, canvasTall, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    const kept = held[at]
    kept.turn.set(next.turn)
    kept.eye.set(next.eye)
    kept.wide = next.wide
    kept.tall = next.tall
    kept.across = next.across
    kept.down = next.down
    kept.lens = next.lens
    kept.aim = next.aim
    kept.lap = next.lap
    kept.rough = next.rough
    kept.held = true
  }

  // Whether a picture holds what stands in the corners of the frame now, each looked up as the shader does (seenIn)
  function covers (picture: Picture, view: EarthView, lens: number, asideX: number, asideY: number, lift: number) {
    if (!picture.held) return false
    const { turn, eye } = view
    const reach = (EARTH_KM + lift) ** 2
    for (let corner = 0; corner < 4; corner++) {
      const x = ((corner & 1) === 0 ? -1 : 1) * lens * width / height + asideX
      const y = (corner < 2 ? -1 : 1) * lens + asideY
      const one = 1 / Math.sqrt(1 + x * x + y * y)
      const back = (eye[2] - eye[0] * x - eye[1] * y) * one
      // How far along the ray the place is that it meets, or its lowest; a ray away from the Earth meets none
      const over = reach + back * back - eye[0] * eye[0] - eye[1] * eye[1] - eye[2] * eye[2]
      const far = back > 0 ? (back - Math.sqrt(Math.max(over, 0))) * one : 0
      const px = far > 0 ? eye[0] + x * far : x
      const py = far > 0 ? eye[1] + y * far : y
      const pz = far > 0 ? eye[2] - far : -1
      let across = far > 0 ? -picture.eye[0] : 0
      let up = far > 0 ? -picture.eye[1] : 0
      let away = far > 0 ? picture.eye[2] : 0
      for (let k = 0; k < 3; k++) {
        const on = turn[3 * k] * px + turn[3 * k + 1] * py + turn[3 * k + 2] * pz
        across += picture.turn[3 * k] * on
        up += picture.turn[3 * k + 1] * on
        away -= picture.turn[3 * k + 2] * on
      }
      if (away <= 0 || Math.abs(across) > away * picture.wide || Math.abs(up) > away * picture.tall) return false
    }
    return true
  }

  // Whether the picture would come out otherwise than the last one begun, and notes what it is asked by
  function changed (frame: EarthFrame, view: EarthView, lens: number, place: number) {
    asked.fill(0)
    asked[0] = place
    asked[1] = lens
    let at = 2
    for (const key in frame.look) asked[at++] = frame.look[key as keyof EarthFrame['look']]
    for (let k = 0; k < 9; k += 4) asked[at++] = view.turn[k]
    asked[at++] = view.turn[1]
    for (let k = 0; k < 3; k++) asked[at++] = view.sun[k]
    asked[at++] = view.turn[0] * view.eye[0] + view.turn[1] * view.eye[1] + view.turn[2] * view.eye[2]
    asked[at] = view.turn[3] * view.eye[0] + view.turn[4] * view.eye[1] + view.turn[5] * view.eye[2]
    let same = true
    for (let k = 0; k < by.length; k++) if (!(Math.abs(by[k] - asked[k]) <= 1e-9 * Math.abs(asked[k]))) same = false
    if (!same) by.set(asked)
    return !same
  }

  /** The page's: goes on with the picture being painted, and begins the next */
  function follow (painter: EarthPainter, frame: EarthFrame, lens: number, asideX: number, asideY: number, reach: number) {
    const { look } = frame
    const view = frame.views[0]
    const older = 1 - newer
    const turnedAway = held[newer].held && held[newer].aim === frame.aim && !covers(held[newer], view, lens, asideX, asideY, liftOf(frame))
    // The camera has turned past what is being painted too, or been aimed elsewhere: that picture is let go
    if (number >= 0 && ((turnedAway && !next.rough) || next.aim !== frame.aim)) number = -1
    if (number >= 0) {
      const clouds = Math.min(Math.max(Math.round(look.earthClouds), 0), 3)
      const done = painter.paint(number, liftOf(frame) > 0 ? PIXELS_CLOUDED * CLOUDED_SHARE[clouds] : PIXELS_CLEAR)
      taken += frame.dt
      if (done < 0) number = -1
      // It waits for the last one to have come in, whose layer is not free before
      else if (done > 0 && come >= 1) {
        const first = !held[newer].held
        take(painter, first ? newer : older)
        number = -1
        if (first) return
        const again = held[older].lap !== held[newer].lap && held[older].aim === held[newer].aim
        newer = older
        come = 0
        comes = again ? Math.max(frame.dissolve, taken) : next.rough ? TURNING_SECONDS : taken
      }
    }
    if (number < 0) {
      if (turnedAway) {
        by.fill(NaN)
        begin(painter, frame, view, frame.lap, lens, WIDER_TURNING * reach, TURNING_SHARE)
      } else if (changed(frame, view, lens, painter.place) || held[newer].rough) begin(painter, frame, view, frame.lap, lens, WIDER * reach, 1)
    }
  }

  // The camera a picture is seen by now: its own lap's, or, of another aim, the one it was painted by, its lens too
  function lay (at: number, picture: Picture, frame: EarthFrame, lens: number) {
    const view = picture.aim !== frame.aim ? picture : picture.lap === frame.lap ? frame.views[0] : picture.lap === frame.lap - 1 && frame.arrived < 1 ? frame.views[1] : picture
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 3; column++) {
        matrix[3 * row + column] = picture.turn[row] * view.turn[column] + picture.turn[3 + row] * view.turn[3 + column] + picture.turn[6 + row] * view.turn[6 + column]
      }
    }
    gl.uniformMatrix3fv(u.turns[at], true, matrix)
    setUniform3f(gl, u.now[at], view.eye[0], view.eye[1], view.eye[2])
    setUniform3f(gl, u.then[at], picture.eye[0], picture.eye[1], picture.eye[2])
    const lensed = picture.aim !== frame.aim ? lens / picture.lens : 1
    put4(gl, rows[at], 'wide', picture.wide * lensed, 'tall', picture.tall * lensed, 'across', picture.across, 'down', picture.down)
  }

  /**
   * Lays the Earth over what the layers hold; false while there is nothing to show. `asideX`, `asideY`: how far the lens's axis
   * stands off the layer's middle, tangents to the left and down, where the layers reach past the picture for a camera in motion
   * (layMotionLens of camera_motion.ts)
   */
  function draw (painter: EarthPainter | null, frame: EarthFrame, whole: boolean, lens: number, asideX: number, asideY: number, layers: BodyLayers) {
    // How much wider than the lens a picture about its axis has to be
    const reach = 1 + Math.max(Math.abs(asideX) * height / width, Math.abs(asideY)) / lens
    const ready = painter !== null && !painter.lost && painter.ready(whole)
    let share = 1
    if (whole) {
      if (!ready) return false
      // This lap's picture, and while it comes in the last one's
      for (let at = 0; at < (frame.arrived < 1 ? 2 : 1); at++) {
        begin(painter, frame, frame.views[at], frame.lap - at, lens, reach, 1)
        painter.paint(number, Infinity)
        take(painter, at)
      }
      number = -1
      newer = 0
      share = frame.arrived
      come = 1
      by.fill(NaN)
    } else {
      if (ready) follow(painter, frame, lens, asideX, asideY, reach)
      if (!held[newer].held) return false
      if (come < 1) come = comes > 0 ? Math.min(come + frame.dt / comes, 1) : 1
      share = come
    }
    layers.openNear()
    gl.useProgram(program)
    setUniform2f(gl, u.target, width, height)
    setUniform2f(gl, u.shares, share, 1 - share)
    setUniform2f(gl, u.at, newer, 1 - newer)
    setUniform2f(gl, u.aside, asideX, asideY)
    put4(gl, u.earthLens, 'wide', lens * width / height, 'tall', lens, 'lift', liftOf(frame), 'light', frame.light)
    lay(0, held[newer], frame, lens)
    if (share < 1) lay(1, held[1 - newer], frame, lens)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    layers.close()
    return true
  }

  /** The Earth is off: its pictures are of no use to the next one shown */
  function rest () {
    for (const picture of held) picture.held = false
    number = -1
    come = 1
    by.fill(NaN)
  }

  function dispose () {
    gl.deleteProgram(program)
    for (const texture of [pictures, sent]) gl.deleteTexture(texture)
    for (const buffer of [picturesBuffer, sentBuffer]) gl.deleteFramebuffer(buffer)
  }

  return { resize, draw, rest, dispose }
}

type EarthPass = NonNullable<ReturnType<typeof createEarthPass>>

/** The Earth as the renderer holds it (bodies.ts): its program, its pass and whoever paints it */
export function createEarthBody (gl: WebGL2RenderingContext, parallel: KHR_parallel_shader_compile | null): BodyPass<{ earth: EarthFrame }> {
  let build: ProgramBuild | null = null
  let pass: EarthPass | null = null
  let failed = false
  // Who paints it: the page's one, which wears one place's maps after another, or a film's, one for each place it shows
  const painters: EarthPainter[] = []

  function start () {
    if (!build && !pass && !failed) build = startEarthProgram(gl)
  }
  const waiting = () => (build && !programDone(gl, build, parallel) ? 1 : 0)

  return {
    starts: { earth: start },
    waiting,
    setPainter (given) {
      if (painters.includes(given)) return
      const spent = painters.findIndex(painter => painter.lost)
      if (spent < 0) painters.push(given)
      else painters[spent] = given
    },
    stands (_, camera) {
      if (failed) return NEVER
      if (pass) return 0
      const started = !build
      start()
      if (!camera.whole && (started || waiting() > 0)) return LEFT
      pass = createEarthPass(gl, build)
      build = null
      failed = !pass
      return failed ? NEVER : 0
    },
    nearest ({ earth }) {
      const { eye } = earth.views[0]
      return (Math.hypot(eye[0], eye[1], eye[2]) - EARTH_KM) * earth.radius / EARTH_KM
    },
    // Its first picture is painted over many frames, or its maps are on their way to the card: the frame is without it. Maps not
    // read yet are the page's to tell of
    draw ({ earth }, camera, layers) {
      if (!pass) return LEFT
      let painter: EarthPainter | null = null
      for (let at = 0; at < painters.length; at++) if (painters[at].place === earth.place) painter = painters[at]
      pass.resize(camera.width, camera.height)
      const lens = earth.lens / camera.zoom
      const tangent = 2 * lens / camera.height
      return pass.draw(painter, earth, camera.whole, lens, (camera.width / 2 - camera.axisX) * tangent, (camera.axisY - camera.height / 2) * tangent, layers) ? LAID : painter ? LEFT : WAITS
    },
    rest: () => pass?.rest(),
    dispose () {
      pass?.dispose()
      dropProgram(gl, build)
    }
  }
}
