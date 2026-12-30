// Lays the Earth (earth.ts) into the scene: its pictures come from earth_painter.ts, each of them is kept as a layer of one
// texture, and a pass draws the frame from them into the bodies' layer before the centre (body_layer.ts): light and, in alpha, the
// share of what lies behind that passes.
//
// - A picture takes many frames to paint, and the camera flies and turns meanwhile. So each is drawn from where the camera is now:
//   a pixel's ray is followed down to the clouds, the place it meets is looked up where the picture's camera saw it. What a camera
//   that has gone on for a second sees otherwise is the height of a cloud against the ground, a hundredth of a pixel.
// - The next picture comes over the last one through the frames the one after it is painted in, so none of them jumps. A camera
//   turned past the edge of what was painted gets a picture of a third of the sharpness first, in a few frames. A flight tells where it
//   will be, so one so fast that it would leave a picture before the next has come gets a wider and a coarser one (beginFor).
// - What stands before the list's star, a moon, throws its shadow here and not in the picture: the shadow crosses the ground at some
//   0.6 km a second of life, so at Earth's Time 300 a picture a second old would hold it 180 km behind, the width of its dark middle.
//   Each pixel's place on the ground asks the list's own light law (starOpen of system_shaders.ts) how much of the star's disc is
//   open there, and the light of the print goes down by as much before its shadows and lights were parted (shaded).
// - A body of the list behind the air is seen through it, each colour by its own share, which the layer's one alpha cannot hold: a second
//   draw multiplies the list's own layer (tints), so a sun goes red as it sets. A body before the Earth keeps its light.
// - Asked for a whole frame (a film's render) it has the picture painted from the frame's own camera there and then, pixel for
//   pixel, so nothing of an earlier frame is in it: what is kept here is the page's alone, and no copy of the scene takes it.
//
// A simplification (the operator's standing word of 09.12.2026, taken 28.12.2026): the shadow falls on the finished print, by the place
// the pixel's ray meets the ground. It leaves out the noon haze the print took off as it stood (Earth Clear), the air before the
// ground lit from places beside it, and the cities' lights, which go down with the day. It holds while the shadow's edge is wide against the
// air's way there: at the horizon, where a ray crosses a thousand kilometers of air, the edge is sharper than nature's 7000 km wide half shade
// by a tenth, and in the dark middle the print is up to a tenth too bright. Nature's would be the shadow in the painter's march through the
// air and the clouds, and a picture as old as a second shows it that far behind.
import { EDGE_KNOTS, layAirEdge } from './air_edge'
import { LAID, LEFT, NEVER, WAITS, createViewSets, type BodyLayers, type BodyPass } from './body_layer'
import type { EarthFrame, EarthView } from './earth'
import { EARTH_LIGHT_GLSL } from './earth_light'
import type { EarthPainter } from './earth_painter'
import { ATTRIBUTE_LOCATIONS, dropProgram, finishProgram, programDone, startProgram, type ProgramBuild } from './gl_program'
import { getUniform, put3, put4, rowUniforms, setUniform2f, setUniform3f, setUniform4f } from './gl_uniforms'
import { QUAD_VERTEX_COUNT } from './stroke_shaders'
import { ARRAY_UNITS, TEXTURE_UNITS } from './texture_units'
import { declareRows, type UniformRows } from './uniform_rows'
import { EARTH_KM } from './units'

const EARTH_ROWS = {
  // The tangents of half the frame, how high over the ground most of the picture's light comes from, km, and its brightness
  earthLens: ['wide', 'tall', 'lift', 'light'],
  // Of each picture: the tangents of half of it, and the share of its layer's sides it fills
  earthNewer: ['wide', 'tall', 'across', 'down'],
  earthOlder: ['wide', 'tall', 'across', 'down'],
  // Schwarzschild radii of the hole a kilometer is, the contrast the picture was printed at, and 1 in the draw that tints
  // the bodies behind the air
  earthDay: ['unit', 'contrast', 'tints']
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
uniform vec4 u_earthMiddles;        // and the middle of each picture, the newer's and the older's, tangents to the right and up
uniform vec2 u_earthShares;         // how much of the newer picture is laid, and of the older
uniform sampler2DArray u_earthPictures;
uniform vec2 u_earthAt;             // the layer of each
uniform mat3 u_earthTurnNewer;      // a direction seen from the camera now as each picture's camera sees it
uniform mat3 u_earthTurnOlder;
uniform vec3 u_earthNowNewer;       // where the camera is now, from the Earth's middle along its own directions, km: an older lap's has flown on
uniform vec3 u_earthNowOlder;
uniform vec3 u_earthThenNewer;      // where the picture's stood, along its own
uniform vec3 u_earthThenOlder;
uniform vec3 u_earthSunlit;         // the star's light there over the Sun's at its worlds' own distance
uniform int u_earthStar;            // the star's place among the bodies
uniform int u_earthBefore;          // a bit for each body that stands before the Earth
out vec4 outColor;
${EARTH_LIGHT_GLSL}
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
vec4 seenIn (vec2 p, float layer, vec4 picture, vec2 middle, mat3 turn, vec3 now, vec3 then, float share, inout float laid) {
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
  vec2 at = (from.xy / -from.z - middle) / picture.xy;
  vec2 left = 1.0 - abs(at);
  if (min(left.x, left.y) < 0.0) return vec4(0.0);
  share *= smoothstep(0.0, 0.01, min(left.x, left.y)) + 1e-4;
  laid += share;
  vec2 there = (0.5 + 0.5 * at) * picture.zw;
  vec4 print = sharp(vec2(there.x, 1.0 - there.y), layer);
  return vec4(pow(print.rgb, vec3(2.2)), print.a) * share;
}

void main () {
  // (the list's layer holds its rows from the picture's foot down)
  vec2 at = u_earthDay_tints > 0.0 ? vec2(gl_FragCoord.x, u_earthTarget.y - gl_FragCoord.y) : gl_FragCoord.xy;
  vec2 p = (2.0 * at / u_earthTarget - 1.0) * u_earthLens.xy + u_earthAside;
  float laid = 0.0;
  vec4 seen = seenIn(p, u_earthAt.x, u_earthNewer, u_earthMiddles.xy, u_earthTurnNewer, u_earthNowNewer, u_earthThenNewer, u_earthShares.x, laid)
    + seenIn(p, u_earthAt.y, u_earthOlder, u_earthMiddles.zw, u_earthTurnOlder, u_earthNowOlder, u_earthThenOlder, u_earthShares.y, laid);
  seen /= max(laid, 1e-6);
  vec3 lit = u_earthSunlit;
  if (u_bodyShades != 0) lit *= openAt(p);
  if (lit != vec3(1.0)) seen.rgb = shaded(seen.rgb, lit);
  outColor = vec4(seen.rgb * u_earthLens_light, 1.0 - seen.a * min(u_earthLens_light, 1.0));
  if (u_earthDay_tints > 0.0) outColor = vec4(tintAt(p, outColor.a), 1.0);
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
// Of a flight so fast that it leaves such a picture before the next has come: a step wider at a time, as much coarser, up to the widest;
// then half the pixels at a time, whose picture comes in half the time. One is looked at for as many of the times it is painted in,
// that one among them
const WIDER_STEP = 1.15
const WIDEST = 2.6
const LOOKED_AT = 2.2
// Radians a second the Earth's middle goes round the camera at from which it is a hand that turns it
const HAND_TURNS = 0.12
// Seconds the camera's pace is a mean over: a mouse tells its way in jumps, some frames none and the next one two
const PACE_SECONDS = 0.05
const WIDER_TURNING = 1.4
const TURNING_SHARE = 1 / 3
// Seconds a picture painted while the camera turns comes in through at the most: the next one waits for it, and the camera goes on meanwhile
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
  // How far its middle stands off the lens's axis, tangents to the right and up: with the frame's own, so a frame carried far off
  // the axis (a zoom to the pointer) is painted as sharp as one about it
  asideX: number
  asideY: number
  // The tangent of half the frame's height it was painted for
  lens: number
  aim: number
  lap: number
  // Painted coarser than the frame, while the camera turned or flew fast
  rough: boolean
}
const createPicture = (): Picture => ({
  held: false, turn: new Float64Array(9), eye: new Float64Array(3), wide: 1, tall: 1, across: 1, down: 1, asideX: 0, asideY: 0, lens: 1, aim: -1, lap: 0, rough: false
})

// What one view keeps of the globe: its pictures, a layer each of one texture, and how far the next has come
const createGlobe = (gl: WebGL2RenderingContext) => ({
  pictures: null as WebGLTexture | null,
  picturesBuffer: gl.createFramebuffer(),
  width: 0,
  height: 0,
  // A layer's size, which holds the widest picture
  canvasWide: 0,
  canvasTall: 0,
  held: [createPicture(), createPicture()],
  // The newer of the two; how far it has come in over the older, and how long that takes
  newer: 0,
  come: 1,
  comes: 0,
  // The picture being painted: its number at the painter's (-1 none), whether it is done and waits, and how long it has taken to paint
  next: createPicture(),
  number: -1,
  done: false,
  taken: 0,
  // Whether it is one of a camera that has turned past the last, and whether a hand turns that one
  turning: false,
  byHand: false,
  // What the last picture was painted by, so a scene that stands still paints none
  by: new Float64Array(24).fill(NaN),
  // The camera a frame ago, the flight it was on, and how fast it goes, a second: its turn, its place and the frame's middle
  last: { turn: new Float64Array(9), eye: new Float64Array(3), asideX: 0, asideY: 0, aim: -1, lap: -1 },
  pace: { turn: new Float64Array(9), eye: new Float64Array(3), asideX: 0, asideY: 0 }
})

type Globe = ReturnType<typeof createGlobe>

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
    middles: getUniform(gl, program, 'u_earthMiddles'),
    shares: getUniform(gl, program, 'u_earthShares'),
    at: getUniform(gl, program, 'u_earthAt'),
    turns: [gl.getUniformLocation(program, 'u_earthTurnNewer'), gl.getUniformLocation(program, 'u_earthTurnOlder')],
    now: [getUniform(gl, program, 'u_earthNowNewer'), getUniform(gl, program, 'u_earthNowOlder')],
    then: [getUniform(gl, program, 'u_earthThenNewer'), getUniform(gl, program, 'u_earthThenOlder')],
    sunlit: getUniform(gl, program, 'u_earthSunlit'),
    star: gl.getUniformLocation(program, 'u_earthStar'),
    count: gl.getUniformLocation(program, 'u_bodyCount'),
    shades: gl.getUniformLocation(program, 'u_bodyShades'),
    others: gl.getUniformLocation(program, 'u_bodyOthers'),
    before: gl.getUniformLocation(program, 'u_earthBefore'),
    edge: gl.getUniformLocation(program, 'u_airEdge')
  }
  const rows = [u.earthNewer, u.earthOlder] as const
  // What the air leaves at its edge, and of which air it was laid
  const edge = new Float32Array(4 * EDGE_KNOTS)
  let edgeAir = NaN
  let edgeOzone = NaN
  // A set of pictures for each view (docs/render.md, "A view"), and the one of the view being drawn
  const views = createViewSets(() => createGlobe(gl), ({ pictures }) => {
    gl.activeTexture(gl.TEXTURE0 + ARRAY_UNITS.earthPictures)
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, pictures)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
  })
  let globe: Globe = views.sets[0]
  const sentBuffer = gl.createFramebuffer()
  const sent = gl.createTexture()
  const asked = new Float64Array(24)
  const matrix = new Float32Array(9)
  // A picture that is asked how wide it has to be, and the camera it is asked for
  const tried = createPicture()
  const ahead = { turn: new Float64Array(9), eye: new Float64Array(3) }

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

  // Takes the pictures of the view being drawn, for a frame so large
  function open (second: boolean, wide: number, tall: number) {
    globe = views.take(second)
    if (wide === globe.width && tall === globe.height) return
    globe.width = wide
    globe.height = tall
    globe.canvasWide = Math.ceil(wide * WIDER)
    globe.canvasTall = Math.ceil(tall * WIDER)
    gl.deleteTexture(globe.pictures)
    globe.pictures = layered(ARRAY_UNITS.earthPictures, gl.RGBA8, globe.canvasWide, globe.canvasTall)
    for (const picture of globe.held) picture.held = false
    globe.number = -1
    globe.by.fill(NaN)
  }

  // Has the painter begin a picture `scale` as fine as the frame and `wider` than it, about its middle, for this lap's camera or the last one's
  function begin (painter: EarthPainter, frame: EarthFrame, view: EarthView, lap: number, lens: number, asideX: number, asideY: number, wider: number, scale: number) {
    const { next } = globe
    // A canvas for the larger of the views, which is then made once
    let canvasWide = 0
    let canvasTall = 0
    for (const set of views.sets) {
      canvasWide = Math.max(canvasWide, set.canvasWide)
      canvasTall = Math.max(canvasTall, set.canvasTall)
    }
    painter.resize(canvasWide, canvasTall)
    const wide = Math.min(Math.ceil(globe.width * wider * scale), globe.canvasWide)
    const tall = Math.min(Math.ceil(globe.height * wider * scale), globe.canvasTall)
    next.turn.set(view.turn)
    next.eye.set(view.eye)
    next.lens = lens
    next.asideX = asideX
    next.asideY = asideY
    next.tall = lens * wider
    next.wide = next.tall * wide / tall
    next.across = wide / globe.canvasWide
    next.down = tall / globe.canvasTall
    next.aim = frame.aim
    next.lap = lap
    next.rough = scale < 1
    globe.number = painter.begin(frame, view, next.tall, asideX, asideY, wide, tall)
    globe.done = false
    globe.taken = 0
  }

  // Takes the painter's canvas into a layer
  function take (painter: EarthPainter, at: number) {
    const { next } = globe
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.make)
    gl.bindTexture(gl.TEXTURE_2D, sent)
    // As the canvas holds it: its colours already times what they hide, its top row first
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, painter.canvas)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, sentBuffer)
    gl.framebufferTexture2D(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sent, 0)
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, globe.picturesBuffer)
    gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, globe.pictures, 0, at)
    // From the lower corner of the canvas to the layer's
    const wide = Math.round(next.across * globe.canvasWide)
    const tall = Math.round(next.down * globe.canvasTall)
    const from = painter.canvas.height
    gl.blitFramebuffer(0, from - tall, wide, from, 0, globe.canvasTall - tall, wide, globe.canvasTall, gl.COLOR_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.bindTexture(gl.TEXTURE_2D, null)
    gl.activeTexture(gl.TEXTURE0 + TEXTURE_UNITS.scene)
    const kept = globe.held[at]
    kept.turn.set(next.turn)
    kept.eye.set(next.eye)
    kept.wide = next.wide
    kept.tall = next.tall
    kept.across = next.across
    kept.down = next.down
    kept.asideX = next.asideX
    kept.asideY = next.asideY
    kept.lens = next.lens
    kept.aim = next.aim
    kept.lap = next.lap
    kept.rough = next.rough
    kept.held = true
  }

  // Whether a picture holds what stands in the corners of the frame now, each looked up as the shader does (seenIn)
  function covers (picture: Picture, view: Pick<EarthView, 'turn' | 'eye'>, lens: number, asideX: number, asideY: number, lift: number) {
    if (!picture.held) return false
    const { turn, eye } = view
    const reach = (EARTH_KM + lift) ** 2
    for (let corner = 0; corner < 4; corner++) {
      const x = ((corner & 1) === 0 ? -1 : 1) * lens * globe.width / globe.height + asideX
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
      if (away <= 0 || Math.abs(across - away * picture.asideX) > away * picture.wide || Math.abs(up - away * picture.asideY) > away * picture.tall) return false
    }
    return true
  }

  // Begins a picture that the camera, going on at its pace, is still within until the next has come: at least `wider` than the
  // lens and with at most `share` of a layer's pixels, `pixels` of them painted a frame
  function beginFor (painter: EarthPainter, frame: EarthFrame, view: EarthView, lens: number, asideX: number, asideY: number, pixels: number, wider: number, share: number) {
    const { pace } = globe
    const { eye } = view
    globe.byHand = Math.hypot(pace.eye[0], pace.eye[1], pace.eye[2]) >= HAND_TURNS * Math.hypot(eye[0], eye[1], eye[2])
    const all = globe.canvasWide * globe.canvasTall
    tried.held = true
    tried.turn.set(view.turn)
    tried.eye.set(eye)
    tried.asideX = asideX
    tried.asideY = asideY
    for (;;) {
      const seconds = (LOOKED_AT * Math.ceil(share * all / pixels) + 1) * frame.dt
      for (let k = 0; k < 9; k++) ahead.turn[k] = view.turn[k] + seconds * pace.turn[k]
      for (let k = 0; k < 3; k++) ahead.eye[k] = eye[k] + seconds * pace.eye[k]
      tried.tall = lens * wider
      tried.wide = tried.tall * globe.width / globe.height
      if (covers(tried, ahead, lens, asideX + seconds * pace.asideX, asideY + seconds * pace.asideY, liftOf(frame))) break
      if (wider < WIDEST) wider = Math.min(wider * WIDER_STEP, WIDEST)
      else if (share * all > pixels) share /= 2
      else break
    }
    begin(painter, frame, view, frame.lap, lens, asideX, asideY, wider, WIDER / wider * Math.sqrt(share))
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
    for (let k = 0; k < globe.by.length; k++) if (!(Math.abs(globe.by[k] - asked[k]) <= 1e-9 * Math.abs(asked[k]))) same = false
    if (!same) globe.by.set(asked)
    return !same
  }

  /** The page's: goes on with the picture being painted, and begins the next */
  function follow (painter: EarthPainter, frame: EarthFrame, lens: number, asideX: number, asideY: number) {
    const { look } = frame
    const view = frame.views[0]
    const older = 1 - globe.newer
    const turnedAway = globe.held[globe.newer].held && globe.held[globe.newer].aim === frame.aim && !covers(globe.held[globe.newer], view, lens, asideX, asideY, liftOf(frame))
    // The camera has turned past what is being painted too, or been aimed elsewhere: that picture is let go
    if (globe.number >= 0 && ((turnedAway && !globe.turning) || globe.next.aim !== frame.aim)) globe.number = -1
    const clouds = Math.min(Math.max(Math.round(look.earthClouds), 0), 3)
    const pixels = liftOf(frame) > 0 ? PIXELS_CLOUDED * CLOUDED_SHARE[clouds] : PIXELS_CLEAR
    if (globe.number >= 0) {
      const done = painter.paint(globe.number, pixels)
      // Its wait is no part of that, or one slow picture would hand its slowness on to all after it
      if (!globe.done) globe.taken += frame.dt
      globe.done = done > 0
      if (done < 0) globe.number = -1
      // It waits for the last one to have come in, whose layer is not free before; not where the frame stands past the last one's edge
      else if (done > 0 && (globe.come >= 1 || turnedAway)) {
        const first = !globe.held[globe.newer].held
        take(painter, first ? globe.newer : older)
        globe.number = -1
        if (first) return
        const again = globe.held[older].lap !== globe.held[globe.newer].lap && globe.held[older].aim === globe.held[globe.newer].aim
        globe.newer = older
        globe.come = 0
        globe.comes = again ? Math.max(frame.dissolve, globe.taken) : globe.turning && globe.byHand ? Math.min(TURNING_SECONDS, globe.taken) : globe.taken
      }
    }
    if (globe.number < 0) {
      globe.turning = turnedAway
      if (turnedAway) {
        globe.by.fill(NaN)
        beginFor(painter, frame, view, lens, asideX, asideY, pixels, WIDER_TURNING, (TURNING_SHARE * WIDER_TURNING / WIDER) ** 2)
      } else if (changed(frame, view, lens, painter.place) || globe.held[globe.newer].rough) beginFor(painter, frame, view, lens, asideX, asideY, pixels, WIDER, 1)
    }
  }

  // Notes the camera and how fast it goes; one aimed anew, or a lap that starts over, has come there by no way
  function noteView ({ last, pace }: Globe, frame: EarthFrame, asideX: number, asideY: number) {
    const { aim, lap, dt } = frame
    const view = frame.views[0]
    const goes = last.aim === aim && last.lap === lap
    const share = goes ? Math.min(dt / PACE_SECONDS, 1) : 1
    const over = goes && dt > 0 ? 1 / dt : 0
    for (let k = 0; k < 9; k++) pace.turn[k] += share * ((view.turn[k] - last.turn[k]) * over - pace.turn[k])
    for (let k = 0; k < 3; k++) pace.eye[k] += share * ((view.eye[k] - last.eye[k]) * over - pace.eye[k])
    pace.asideX += share * ((asideX - last.asideX) * over - pace.asideX)
    pace.asideY += share * ((asideY - last.asideY) * over - pace.asideY)
    last.turn.set(view.turn)
    last.eye.set(view.eye)
    last.asideX = asideX
    last.asideY = asideY
    last.aim = aim
    last.lap = lap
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
    const ready = painter !== null && !painter.lost && painter.ready(whole)
    let share = 1
    if (whole) {
      if (!ready) return false
      // This lap's picture, and while it comes in the last one's
      for (let at = 0; at < (frame.arrived < 1 ? 2 : 1); at++) {
        begin(painter, frame, frame.views[at], frame.lap - at, lens, asideX, asideY, 1, 1)
        painter.paint(globe.number, Infinity)
        take(painter, at)
      }
      globe.number = -1
      globe.newer = 0
      share = frame.arrived
      globe.come = 1
      globe.by.fill(NaN)
    } else {
      noteView(globe, frame, asideX, asideY)
      if (ready) follow(painter, frame, lens, asideX, asideY)
      if (!globe.held[globe.newer].held) return false
      if (globe.come < 1) globe.come = globe.comes > 0 ? Math.min(globe.come + frame.dt / globe.comes, 1) : 1
      share = globe.come
    }
    const { look } = frame
    layers.openNear()
    gl.useProgram(program)
    setUniform2f(gl, u.target, globe.width, globe.height)
    setUniform2f(gl, u.shares, share, 1 - share)
    setUniform2f(gl, u.at, globe.newer, 1 - globe.newer)
    setUniform2f(gl, u.aside, asideX, asideY)
    put4(gl, u.earthLens, 'wide', lens * globe.width / globe.height, 'tall', lens, 'lift', liftOf(frame), 'light', frame.light)
    put3(gl, u.earthDay, 'unit', 1 / frame.km, 'contrast', frame.look.earthContrast, 'tints', 0)
    setUniform3f(gl, u.sunlit, frame.sunlit[0], frame.sunlit[1], frame.sunlit[2])
    gl.uniform1i(u.shades, frame.shades)
    if (frame.shades !== 0) gl.uniform1i(u.star, frame.star)
    if (frame.count > 0) {
      gl.uniform1i(u.count, frame.count)
      gl.uniform4fv(u.others, frame.others)
    }
    const newer = globe.held[globe.newer]
    const older = globe.held[1 - globe.newer]
    lay(0, newer, frame, lens)
    if (share < 1) lay(1, older, frame, lens)
    // One of another aim stands on the frame as it was painted, wherever the frame's middle has gone since
    const newerAims = newer.aim === frame.aim
    const olderAims = older.aim === frame.aim
    setUniform4f(gl, u.middles, newerAims ? newer.asideX : asideX, newerAims ? newer.asideY : asideY, olderAims ? older.asideX : asideX, olderAims ? older.asideY : asideY)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    // Over the whole layer of the bodies, whatever part of the picture they take
    if (frame.behind && look.earthAir > 0 && layers.openTint()) {
      if (edgeAir !== look.earthAir || edgeOzone !== look.earthOzone) {
        edgeAir = look.earthAir
        edgeOzone = look.earthOzone
        layAirEdge(edge, edgeAir, edgeOzone)
        gl.uniform4fv(u.edge, edge)
      }
      gl.uniform1i(u.before, frame.before)
      put3(gl, u.earthDay, 'unit', 1 / frame.km, 'contrast', look.earthContrast, 'tints', 1)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, QUAD_VERTEX_COUNT)
    }
    layers.close()
    return true
  }

  /** The Earth is off: its pictures are of no use to the next one shown */
  function rest () {
    for (const set of views.sets) {
      for (const picture of set.held) picture.held = false
      set.number = -1
      set.come = 1
      set.by.fill(NaN)
    }
  }

  function dispose () {
    gl.deleteProgram(program)
    for (const { pictures, picturesBuffer } of views.sets) {
      gl.deleteTexture(pictures)
      gl.deleteFramebuffer(picturesBuffer)
    }
    gl.deleteTexture(sent)
    gl.deleteFramebuffer(sentBuffer)
  }

  return { open, draw, rest, dispose }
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
      pass.open(camera.second, camera.width, camera.height)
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
