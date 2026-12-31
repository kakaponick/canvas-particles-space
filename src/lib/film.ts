// A film: the scene as a short video, described by one JSON object. It names its length, frame, seed and
// starting settings, and is a timeline: values that move along keyframes (tracks) and the pace of the scene's
// own time (speed), with a fade to black, shapes (graphics) and captions laid over the picture and names for
// its stretches (shots). What plays out in time (a supernova, a horizon ringing, a title) is a value too, a
// clock or a share that a track moves. A script (film_script.ts) is a shorter way to write this same object.
// planFilm checks it against the registry the Settings panel is built from and
// turns it into a plan the renderer (film_render.ts) plays frame by frame. A film starts from the page's
// defaults, never from what this browser happens to have set, so the same film is the same video anywhere.
import { BODY_SHAPES, MAX_PIECES, type BodyShape } from './film_body'
import { DEFAULT_PRESET, BUILT_IN_PRESETS, usePresetStore } from '../store/preset_store'
import { pickSimulationSettings, type SimulationSettings } from './simulation_presets'
import { LONGEST_FILM } from './simulation_specs'
import { einsteinRadius } from './lens_trace'
import { LIFE_READINGS, hasLife, lifeOf, lifeReading, readingLife } from './life_size'
import { readShapeSpec, shapePictures } from './shape_spec'
import { colorToCss, cssToColor } from './scene_color'
import { EASES, trackValue, trackText, type Ease, type FilmTrack } from './film_track'
import { TITLE_DRAWN_KEYS, TITLE_FONT_KEYS } from './title_life'
import { TITLE_FONTS, type TitleFontKey } from './title_sprite'
import { captionKeys, captionLetters, parseCaption, strangeLetters, type CaptionRun } from './caption_text'
import { POWERS_BODIES, POWERS_ROLES, applyPowers, planPowers, readPowers, type PowersPlan } from './film_powers'
import { CHUNK_TIMING, PLATFORM_ROOM, chunkSpeech, timeChunks, type SpokenWord, type SubtitleChunk } from './speech_chunks'
import { PLATFORM_NAMES, PLATFORMS, freeMiddle, type PlatformName } from './platform_zones'
import {
  COLORS, FILMED_KEYS, NO_CURSOR, SETTING_KEYS, SHAPES, SLIDERS, SYSTEMS, TEXTS, TOGGLES, asBoolean, asChoice, asColor, asNumber, asShape, asSystem, asText, clamp, fail, findPreset,
  parseSettings, refuseCursor, unknownKey, type Clamped, type Patch
} from './agent_values'
import { note, type PlanNote } from './plan_notes'
import { namesEvents, settleEvents, withoutHung, type FilmEvent } from './film_events'
import { readInset, type FilmInset } from './film_inset'
import { systemWords } from './system_words'
import { hasFace, readStarSystem } from './star_system'
import { HOLE_SPRING, gateKeysOf, inertThroughout, needsOf, type Inert } from './setting_gates'
import { noteDescent } from './film_descent'
import { SUN_KELVIN } from './units'
import { formulaFault, loopTracks, readLoops } from './knob_loops'
import { NEAR_MOST } from './globe_near'
import type { GlobePhotoPlace } from './globe_photo'
import { ORBIT_LEAST } from './globe_view'
import { noteWording } from './film_wording'

export const FILM_SIZES: Record<string, readonly [number, number]> = {
  '1080p': [1920, 1080],
  '720p': [1280, 720],
  '4k': [3840, 2160],
  vertical: [1080, 1920],
  square: [1080, 1080]
}
const FILM_SCALES = [0.5, 1, 1.5, 2]
export const MIN_DURATION = 0.5
// An hour: long enough for a meditation, whose motion repeats ("every") rather than baking an hour of keys
export const MAX_DURATION = LONGEST_FILM
// Reading a caption: seconds for the eye to find it, then letters a second at a quick reader's pace (about
// 200 words a minute)
export const READ_FIND = 0.8
export const READ_PACE = 17
export const MIN_FPS = 12
// Up to 60 for the web; above it for a fast display, or to slow the film down afterwards
export const MAX_FPS = 240
export const MIN_SIDE = 240
export const MAX_SIDE = 3840
// Device pixels of one frame: 4K
const MAX_PIXELS = 3840 * 2160
// Seconds a film runs before its first frame, so the trails are already drawn
const DEFAULT_WARMUP = 2
const MAX_WARMUP = 10
// Seconds a looping film's end dissolves into its start over, when "loop" is true
const DEFAULT_LOOP_BLEND = 2
const CAPTION_FADE = 0.35
// The colour a stressed term is drawn in unless the caption names its own
const CAPTION_ACCENT = '#ffd27a'
const BACKGROUND_KEYS = ['backgroundR', 'backgroundG', 'backgroundB']
// The most scene seconds one film second may hold: time-lapse; 0 is a still frame
export const MAX_SPEED = 4

export { EASES, trackValue, type Ease, type FilmTrack } from './film_track'

export const CAPTION_PLACES = ['bottom', 'top', 'center', 'hole', 'einstein', 'companion'] as const
export type CaptionPlace = typeof CAPTION_PLACES[number]
// A caption takes the title's display faces, a plain text face with Greek and mathematics, or the machine's own
export type CaptionFont = TitleFontKey | 'noto' | 'system'
export const CAPTION_FONTS: readonly CaptionFont[] = [...(Object.keys(TITLE_FONTS) as TitleFontKey[]), 'noto', 'system']
export const CAPTION_REVEALS = ['letters', 'words', 'lines'] as const
export const CAPTION_ALIGNS = ['left', 'center', 'right'] as const
// How a stressed term, or the word the voice is saying, takes the eye: its colour alone, a word that swells
// and settles, a line drawn under it, the colour running across it, or a box laid behind it
export const CAPTION_EMPHASES = ['color', 'grow', 'underline', 'sweep', 'box'] as const
export type CaptionEmphasis = typeof CAPTION_EMPHASES[number]
// Seconds an emphasis takes to play when the caption names none
const EMPHASIS_OVER = 0.3
// The contrast of words with the picture under them below which they are told as faint (WCAG's least for
// large text), and the contrast an automatic plate darkens the picture to (its least for running text)
export const MIN_CONTRAST = 3
export const PLATE_CONTRAST = 4.5
// A subtitle's letters as a share of the frame's short side, in an upright frame of 9:16 or taller and in a
// wide one of 16:9 or wider; a frame between the two takes a share between them by its shape (uprightness),
// so a stage that turns or resizes through the square moves its subtitles by degrees, never by a step
const SUBTITLE_SIZE = 0.05
const SUBTITLE_WIDE_SIZE = 0.042
// The average width of a letter as a share of its height, face by face (the display faces are wide, Unbounded
// and Orbitron most), and how much wider capitals are: what counts the letters a subtitle's line holds, so the
// drawing never has to break a piece into a third line
const LETTER_WIDTH: Record<CaptionFont, number> = { noto: 0.58, system: 0.58, geistMono: 0.62, unbounded: 0.8, orbitron: 0.82 }
const CAPITALS = 1.2
// Letters a second a subtitle may ask of a reader before the plan says the voice outpaces it (the broadcasters' 20)
const SUBTITLE_PACE = 20
// Where a subtitle's last line sits: in an upright frame at the top of its lowest fifth, clear of a phone's
// own controls, in a wide one on the bottom margin, in a frame between at a height between by its shape;
// with platforms, no lower than this much above the middle they leave free
const SUBTITLE_UPRIGHT_BOTTOM = 0.8
const SUBTITLE_CLEARANCE = 0.03
// The most letters a subtitle's line holds however wide the frame: the broadcasters' 42 (the room of the SRT
// the narration writes, PLATFORM_ROOM), past which the eye runs too far along a line and back to the next
const SUBTITLE_MEASURE = PLATFORM_ROOM.chars

/**
 * How upright a frame is: 0 for 16:9 and wider, 1 for 9:16 and taller, and between them by the logarithm of
 * its shape, so the square is halfway and a frame turned on its side is as far from it the other way.
 */
function uprightness (width: number, height: number) {
  return clamp(0.5 + Math.log(height / width) / (2 * Math.log(16 / 9)), 0, 1)
}

// The room captions keep from the frame's edges, a share of its short side (SAFE_MARGIN in film_captions.ts)
const CAPTION_KEEP_MARGIN = 0.06

// What a film draws over its picture besides words: lines and arrows, circles, boxes, small charts, pictures,
// and a globe, a ball wrapped in a map that the viewer's tilt of a phone turns
export const GRAPHIC_KINDS = ['line', 'circle', 'rect', 'plot', 'image', 'globe', 'body'] as const
export type GraphicKind = typeof GRAPHIC_KINDS[number]
export const GRAPHIC_ARROWS = ['end', 'start', 'both', 'middle'] as const
// What a place rides with: the frame, one of the two black holes, or the space sheet
export const GRAPHIC_ANCHORS = ['hole', 'companion', 'sheet'] as const
// What a place rides along, given by one number: a share of the way along Sheet Marks' traced path of light
// (`light`, 0 the source and 1 the observer, in the light's own time) or its straight twin (`straight`), or the
// hole's radii along the drawn spin axis from the body's centre, the way the spin points (`axis`)
export const MARK_ANCHORS = ['light', 'straight', 'axis'] as const

// A number of a shape: written, or the name of a value read at each second (the shape's own "values", the
// film's "seconds", or a number of the scene as the tracks left it)
export type FilmNumber = number | string

// A point of a shape. On the frame it is shares of the frame's width and height; at a black hole it is that
// hole's radii from its centre, x to the right and y up, and rides with the hole, the zoom and the camera.
// On the sheet it is the main well's radii from the well's middle, x to the right and y away from the flat
// camera, and it lies on the surface, down into the wells, however the sheet is turned and seen; in the
// space round the hole it is those radii from the hole's middle, x and y as on the sheet and `z` up off the
// hole's equator, seen by the sheet's camera, so a body falls into the hole in three dimensions
export interface FilmPoint {
  anchor: 'frame' | typeof GRAPHIC_ANCHORS[number] | typeof MARK_ANCHORS[number] | 'metres' | 'space'
  // For a place along a mark, x is its one number and y is 0
  x: FilmNumber
  y: FilmNumber
  // The height off the hole's equator of a place in the space round it
  z?: FilmNumber
  // A place in metres: the point of the frame (shares of its width and height) they are counted from, x to the
  // right and y up, at the frame's size in metres as it stands (Frame Size, frameMetres); the "powers" middle,
  // or the frame's, when the film gives none
  origin?: readonly [number, number]
  // Moved from there on the frame, in the place's unit (the hole's radii, or shares of the short side), x to the
  // right and y up: a small drawing standing at a point of the scene, such as a device on the sheet
  shift?: readonly [FilmNumber, FilmNumber]
}

// A place `share` of the way on the frame from one point to another, so that a shape can leave the scene
// for the frame: a ruler lifted off the sheet and laid out straight
export interface FilmBetween {
  anchor: 'between'
  from: FilmPoint
  to: FilmPoint
  share: FilmNumber
}

export type FilmPlace = FilmPoint | FilmBetween

// The points a place is made of
export const placePoints = (place: FilmPlace): FilmPoint[] => place.anchor === 'between' ? [place.from, place.to] : [place]

export interface PlotSeries {
  // In the plot's own units, in the order they are joined
  points: (readonly [number, number])[]
  color: string
}

export interface FilmGraphic {
  kind: GraphicKind
  from: number
  to: number
  // Seconds it takes to appear and to leave
  fade: number
  color: string
  opacity: FilmNumber
  // Thickness of its stroke as a share of the frame's short side, so a zoom does not thicken it
  width: number
  // Lengths of a dash and of the gap after it, shares of the short side; null is a solid stroke
  dash: readonly [number, number] | null
  // Reach of the soft light it spreads round itself in its own colour, a share of the short side; 0 is none
  glow: FilmNumber
  fill: string | null
  fillOpacity: FilmNumber
  // The colour the fill turns to: across a circle from the point fillAt to its edge, a sphere lit there; down
  // any other outline from its top to its bottom. null keeps one colour
  fillTo: string | null
  fillAt: readonly [FilmNumber, FilmNumber]
  // Numbers of its own, each along keyframes
  values: Record<string, FilmTrack>
  // Seconds over which the stroke draws itself from "from"; 0 is there at once
  draw: number
  // A line: the places it joins
  points: FilmPlace[]
  smooth: boolean
  close: boolean
  arrow: typeof GRAPHIC_ARROWS[number] | null
  // A circle, a box and a picture stand around a place. Their lengths are in the unit of that place: the
  // hole's radii, or shares of the frame's short side
  center: FilmPlace | null
  radius: FilmNumber
  radiusY: FilmNumber | null
  // Seen only while its size lies between these shares of the frame's short side, coming in over the octave above
  // the first and leaving over the octave below the second: its own (a circle's radius, half a picture's or a
  // box's width) or the length the third names, in the unit of its place. null is always
  seen: readonly [number, number, FilmNumber | null] | null
  // The least it is drawn: a radius, or half a picture's or a box's width, in shares of the short side, so a
  // body smaller than a point stays one
  least: number
  // How the notes and the crowd's lines name it: its place in "graphics", or what of "powers" it draws
  told: string
  // Degrees an arc runs between, 0 to the right and 90 up; null is the whole circle
  arc: readonly [FilmNumber, FilmNumber] | null
  // Degrees an ellipse is turned by, the way the clock does not go
  turn: FilmNumber
  size: readonly [FilmNumber, FilmNumber]
  round: FilmNumber
  // A plot: its place on the frame as [left, top, width, height] in shares of it, the numbers its sides
  // stand for, and its curves
  box: readonly [number, number, number, number]
  xRange: readonly [number, number]
  yRange: readonly [number, number]
  series: PlotSeries[]
  xLabel: CaptionRun[] | null
  yLabel: CaptionRun[] | null
  // Height of a plot's letters as a share of the frame's short side
  labelSize: number
  // A dark plate behind a plot, 0 (none) to 1 (solid)
  plate: number
  // The curve is drawn only up to this x, and a dot stands on it at this one
  upTo: FilmNumber | null
  marker: FilmNumber | null
  // A picture: where it is read from, and how wide it is drawn; a globe's map, and the ball's width
  src: string
  imageWidth: FilmNumber
  // A picture that holds the frames of a moving thing: how many lie across and down it (1 by 1 is a plain
  // picture), and the one drawn, counted from 0 left to right and down; between two it is their dissolve, and
  // past the last it starts over
  grid: readonly [number, number]
  frame: FilmNumber
  // A globe: the place of its world that faces the camera, degrees north and east; where its sun stands, in
  // shares of its radius from its middle (x right, y up; 1 out the terminator crosses the middle, 2 is behind
  // it); the share of light its night side keeps, and the map of the lights that shine there, '' for none; the finer
  // maps of pieces of its world, each over the one before it, with its sides in degrees and '' or its own water; its air and the ozone in it, multiples of the Earth's
  // own (air_light.ts); the stops it is
  // exposed by, the kelvin of the light it prints as white, the contrast and the saturation it is printed with and how many times the noon veil the print takes off; and the degrees the camera swings round it when the viewer tilts the phone fully (film_globe.ts)
  face: readonly [FilmNumber, FilmNumber]
  light: readonly [FilmNumber, FilmNumber]
  night: FilmNumber
  lights: string
  near: readonly { src: string, water: string, box: GlobeBox }[]
  // The camera on an orbit over it, in place of one far off: its height in kilometres, the degrees its lens takes in from
  // the frame's foot to its head and how its light falls off the axis (1 as the cosine to the fourth), where it points (degrees under the level, the compass's direction) and where the sun stands
  // over the ground under it (the compass's direction, degrees over the horizon) (globe_view.ts)
  orbit: { height: FilmNumber, angle: FilmNumber, falloff: FilmNumber, look: readonly [FilmNumber, FilmNumber], sun: readonly [FilmNumber, FilmNumber] } | null
  // Its clouds, how thick and how high they stand (globe_clouds.ts), and its water with the wind over it, m/s (globe_sea.ts)
  clouds: { src: string, heights: string, box: GlobeBox, detail: FilmNumber, fine: FilmNumber } | null
  sea: { src: string, box: GlobeBox, wind: FilmNumber } | null
  // What a photograph of the place tells over the model's light, where it was taken from and how much of it is laid (globe_photo.ts)
  photo: { src: string, share: FilmNumber } & GlobePhotoPlace | null
  air: FilmNumber
  ozone: FilmNumber
  exposure: FilmNumber
  white: FilmNumber
  contrast: FilmNumber
  saturation: FilmNumber
  clear: FilmNumber
  parallax: number
  // A body: a regular solid in the space round the main hole that falls into it from rest as the shape
  // appears, drawn lit and in depth (film_body.ts): its solid, where its middle starts (x, y as a sheet
  // place's, z up off the hole's equator, in the hole's radii), how far its corners reach from its middle, the
  // degrees it is turned about its own three directions, the r_s / c of the camera's clock its fall runs
  // through in a second of the film, the pieces each side of its faces' triangles is cut into, and how far
  // the hole bends its pictures and shifts its light (1 the real thing)
  body: BodyShape
  middle: readonly [number, number, number]
  reach: number
  spin: readonly [number, number, number]
  pace: number
  pieces: number
  lens: number
  redshift: number
}

export interface FilmCaption {
  text: string
  // The text as it is drawn: its lines, each cut into runs at its marks (caption_text.ts)
  lines: CaptionRun[][]
  from: number
  to: number
  // A place on the frame, something in the scene the caption points at, shares of the frame's width and
  // height, or a point of the scene the words are centred on and ride with
  at: CaptionPlace | readonly [number, number] | FilmPlace
  // Direction of a pointing caption from the black hole, degrees: 0 is right, 90 is up
  angle: number
  // Height of the letters as a share of the frame's short side
  size: number
  color: string
  font: CaptionFont
  // Seconds it takes to appear and to leave
  fade: number
  // Colour of the stressed terms, *{...}
  accent: string
  // How the lines stand in their block; null leaves it to the place (centred, or beside a pointer)
  align: typeof CAPTION_ALIGNS[number] | null
  // Which point of the block stands at the x of a place on the frame or in the scene: its left edge, its
  // middle or its right edge; null is its middle
  anchor: typeof CAPTION_ALIGNS[number] | null
  // The widest a line may be, as a share of the frame's width
  width: number
  // A dark plate behind the words, 0 (none) to 1 (solid), for words over a bright picture; 'auto' makes it as
  // dark as the picture under the words needs at each frame, and none over a dark one
  plate: number | 'auto'
  // Weight of the letters, 100 (thin) to 900 (black), and whether they lean
  weight: number
  italic: boolean
  // The words arrive a letter, a word or a line at a time over revealOver seconds; null shows them at once
  reveal: typeof CAPTION_REVEALS[number] | null
  revealOver: number
  // Seconds after `from` each line (reveal 'lines', the lines as written) or word (reveal 'words') arrives
  // at; null spreads them evenly, unit k of n at k / n of revealOver
  revealAt: number[] | null
  // Seconds after `from` each word is said, from and to: the word being said is stressed as `emphasis` says
  spoken: (readonly [number, number])[] | null
  // How a stressed term and the word being said take the eye, and the seconds it takes to play
  emphasis: CaptionEmphasis
  emphasisOver: number
  // Seconds after `from` each stressed term is stressed at, in the order they are written; null stresses each
  // as it arrives, or from the start
  emphasisAt: number[] | null
  // A subtitle: a piece of a line of the film's speech (planSubtitles), its block standing on its y by its last line
  subtitle: boolean
  // Numbers of its own that #{name} reads, each along keyframes
  values: Record<string, FilmTrack>
  // Where a pointing caption's line starts, in radii of what it points at (black hole radii, as orbitSize
  // is); null is its edge
  radius: number | null
  // How much of it shows, 0 to 1, on top of its fades: a number, or a value read at each second, so words can
  // come and go with what they name (a body that has shrunk to a dot)
  opacity: FilmNumber
}

// A line of the narration: its words, the second it starts at and the second it ends at, and when each word
// is said, all in the film's seconds
export interface FilmSpeech {
  text: string
  from: number
  to: number
  words: SpokenWord[]
  // How many subtitles it was cut into; 0 while the film draws none
  subtitles: number
}


// The keys that move the camera. Their "ease" is a camera operator's: a move starts and lands with no jolt
// (no step in acceleration), and moves that follow one another the same way flow through the key between
// them instead of stopping on it; the camera rests only where it holds or turns back
export const CAMERA_KEYS = new Set([
  'cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch', 'cameraMoveRight', 'cameraMoveUp',
  'cameraMoveIn', 'cameraFall', 'cameraFallFree', 'cameraFallLook', 'cameraFallTurn', 'cameraZoom', 'cameraX', 'cameraY', 'cameraPair', 'frameMetres'
])

// How fast a key leaves the end of a segment whose ease is not "ease", in units a second: its own slope there
function edgeSlope (ease: Ease, slope: number, end: 'start' | 'end') {
  if (ease === 'linear') return slope
  if (ease === 'in') return end === 'end' ? 2 * slope : 0
  if (ease === 'out') return end === 'start' ? 2 * slope : 0
  return 0
}

/**
 * The speeds a camera's track passes its keys at. Between two "ease" segments that go the same way the speed
 * is the weighted harmonic mean of their slopes (Fritsch and Butland), which never overshoots a key; where
 * they turn back, or one of them holds, it is 0. Next to a segment of another ease it takes that segment's
 * own speed at the key, held to three times the "ease" segment's slope so that one does not overshoot
 * either. The track starts and ends at rest.
 */
export function glideSlopes (times: number[], values: number[], eases: Ease[], every?: number) {
  const count = times.length
  const slopes = new Array<number>(count).fill(0)
  const slope = (k: number) => (values[k + 1] - values[k]) / Math.max(times[k + 1] - times[k], 1e-9)
  // The speed at a key between the segment before it (ending at key `k0 + 1`) and the one after it
  // (starting at key `k1`); the two are one key apart except where a repeating track joins its round's end
  // to its start
  const through = (k0: number, k1: number) => {
    const before = slope(k0)
    const after = slope(k1)
    const easeBefore = eases[k0 + 1]
    const easeAfter = eases[k1 + 1]
    if (easeBefore === 'ease' && easeAfter === 'ease') {
      if (before * after <= 0) return 0
      const h0 = times[k0 + 1] - times[k0]
      const h1 = times[k1 + 1] - times[k1]
      return 3 * (h0 + h1) / ((2 * h1 + h0) / before + (h1 + 2 * h0) / after)
    }
    if (easeBefore === 'ease' || easeAfter === 'ease') {
      const own = easeBefore === 'ease' ? edgeSlope(easeAfter, after, 'start') : edgeSlope(easeBefore, before, 'end')
      const eased = easeBefore === 'ease' ? before : after
      if (own * eased > 0) return Math.sign(own) * Math.min(Math.abs(own), 3 * Math.abs(eased))
    }
    return 0
  }
  for (let k = 1; k < count - 1; k++) slopes[k] = through(k - 1, k)
  // A repeating track whose round starts on a key and ends on that key's value flows through the joint at
  // one speed, as through any key, instead of resting at the end of every round. A round that starts on the
  // track's first key after second 0 starts from rest, since the value stood still before it
  if (every !== undefined && count > 2) {
    const last = count - 1
    const start = roundStart(times, every)
    if (start < last && (start > 0 || times[0] <= 0) && Math.abs(times[start] - (times[last] - every)) < ROUND_SLACK && values[start] === values[last]) {
      slopes[start] = slopes[last] = through(last - 1, start)
    }
  }
  return slopes
}

// Seconds by which a repeating track's round may miss its keys' own seconds: a script writes its keys'
// seconds to a ten-thousandth
const ROUND_SLACK = 1e-3

// The first key at or after the second a repeating track's round starts at
function roundStart (times: number[], every: number) {
  const from = times[times.length - 1] - every - ROUND_SLACK
  let low = 0
  let high = times.length - 1
  while (low < high) {
    const middle = (low + high) >> 1
    if (times[middle] < from) low = middle + 1
    else high = middle
  }
  return low
}

// A stretch of the film with a name: it changes no frame, and is what a preview shows one frame of
interface FilmShot {
  name: string
  from: number
  to: number
}

export interface FilmPlan {
  duration: number
  fps: number
  frames: number
  // Size of the frame in the scene's own pixels, and video pixels per scene pixel
  width: number
  height: number
  scale: number
  // The film mode gives the frame the shape of the screen it plays on, turning with the phone; a render keeps
  // width and height
  fitScreen: boolean
  seed: number
  // Scene seconds that pass in one film second, along keyframes; null is 1 throughout
  speed: FilmTrack | null
  // Share of black laid over the picture and under the captions, along keyframes; null is none
  fade: FilmTrack | null
  shots: FilmShot[]
  warmup: number
  // The field is carried through its past before the first step; false starts it as it is born
  settle: boolean
  // Seconds of the blend a looping film's end dissolves into its start over; 0 when the film does not loop
  loop: number
  // The scene's input; tracks write into it as the film plays
  settings: SimulationSettings
  tracks: FilmTrack[]
  // The film's own captions, then the counter's of "powers", then its subtitles (`subtitle`), drawn over all of them
  captions: FilmCaption[]
  // Shapes drawn over the picture and under the captions, in this order
  graphics: FilmGraphic[]
  // The journey through the powers of ten ("powers"), whose settings applyTracks moves after the tracks; null
  // for a film without one
  powers: PowersPlan | null
  // A second camera on the same matter, in a window over the picture (film_inset.ts); null for a film without one
  inset: FilmInset | null
  // What the narration says and when, word by word, in the film's seconds; its subtitles are among the captions
  speech: FilmSpeech[]
  // The vertical platforms the film is made for, whose interface its words keep out of
  platforms: PlatformName[]
  // What of the scene the film's keys hang on, or "events" lists, each with its second, in their order (film_events.ts)
  events: FilmEvent[]
  // What happens when, in the order it happens: the film as the plan understood it
  timeline: string[]
  // What the plan changed in the film it was given, and what it found wrong with it, each with its code and key
  notes: PlanNote[]
  // The sliders its settings gave that were moved onto their sliders (a note each besides)
  clamped: Clamped[]
  // The settings it sets or moves that change nothing in it, their gate or their mode shut at every second of
  // it (setting_gates.ts; a note each besides)
  inert: Inert[]
}

export const isObject = (value: unknown): value is Patch => typeof value === 'object' && value !== null && !Array.isArray(value)

// A part of a film that cannot be read is written down and the reading goes on with `fallback`, so
// everything wrong with a film is told at once instead of one thing a try
export type Attempt = <T>(work: () => T, fallback: T) => T

function takeKnown (source: Patch, known: readonly string[], where: string, attempt: Attempt) {
  for (const key of Object.keys(source)) {
    if (!known.includes(key)) attempt(() => unknownKey(`${where}${key}`, known), undefined)
  }
}

// What the bundled faces can draw: the Latin file all three have, and the Cyrillic one only Unbounded has
const LATIN_LETTERS = /^[\u0304\u0308\u0329\n\u0020-\u00ff\u0131\u0152\u0153\u02bb\u02bc\u02c6\u02da\u02dc\u2000-\u206f\u20ac\u2122\u2191\u2193\u2212\u2215]*$/
const CYRILLIC_LETTERS = /[\u0301\u0400-\u045f\u0490\u0491\u04b0\u04b1\u2116]/g

// The face these words are drawn in. A face that lacks their letters would hand them to whatever the
// machine has, and the same film would no longer be the same video: Cyrillic goes to the one face that
// holds it, and letters no bundled face holds are named
function faceFor<Face extends string> (text: string, face: Face, where: string, notes: PlanNote[], caption = false): Face | 'unbounded' {
  if (face === 'system') return face
  const withoutCyrillic = text.replace(CYRILLIC_LETTERS, '')
  // A caption falls back on the text and mathematics faces for what its own face lacks; a title has its face alone
  const strange = caption ? strangeLetters(text) : LATIN_LETTERS.test(withoutCyrillic) ? [] : ['']
  if (strange.length > 0) {
    notes.push(note('face', where, `${where} has letters that none of the bundled faces hold${strange[0] === '' ? '' : ` (${strange.slice(0, 8).join(' ')})`}; they are drawn in the machine's own face, which differs between machines`))
  }
  if (withoutCyrillic.length === text.length || face === 'unbounded' || face === 'noto') return face
  notes.push(note('face', where, `${where}: ${face} has no Cyrillic letters, so it is drawn in unbounded, the face that has them`))
  return 'unbounded'
}

// A shape's words are drawn in the film's title face (shape_table.ts), which has no other face to fall back
// on: letters it lacks are drawn in whatever the machine has, which the plan tells, as it tells a title's
function noteShapeFaces (plan: FilmPlan) {
  const face = TITLE_FONT_KEYS[Math.round(plan.settings.titleFont)] ?? TITLE_FONT_KEYS[0]
  for (const [written, where] of filmShapes(plan)) {
    const spec = readShapeSpec(written)
    if (spec?.kind !== 'text') continue
    const withoutCyrillic = spec.text.replace(CYRILLIC_LETTERS, '')
    if (!LATIN_LETTERS.test(withoutCyrillic)) {
      plan.notes.push(note('face', where, `${where}: the shape ${JSON.stringify(shapeWords(written))} has letters that none of the bundled faces hold; they are drawn in the machine's own face, which differs between machines`))
    } else if (withoutCyrillic.length !== spec.text.length && face !== 'unbounded') {
      plan.notes.push(note('face', where, `${where}: the shape ${JSON.stringify(shapeWords(written))} is drawn in the title's face, ${face}, which has no Cyrillic letters, so they fall to the machine's own face; set titleFont to Unbounded`))
    }
  }
}

const FILM_KEYS = ['events', 'duration', 'fps', 'size', 'width', 'height', 'scale', 'fitScreen', 'seed', 'preset', 'settings', 'warmup', 'settle', 'speed', 'fade', 'tracks', 'captions', 'graphics', 'shots',
  'calm', 'powers', 'inset']
// A film whose end runs into its start (readLoop)
FILM_KEYS.push('loop')
// The narration as subtitles, and the platforms a vertical film is made for (readSpeech, readSubtitles, readPlatforms)
FILM_KEYS.push('speech', 'subtitles', 'platforms')
const SPEECH_KEYS = ['text', 'from', 'to', 'words']
export const SUBTITLE_KEYS = ['at', 'size', 'font', 'weight', 'color', 'accent', 'emphasis', 'emphasisOver', 'plate', 'width', 'lines', 'chars', 'uppercase']
// What every shape takes, and what each kind takes besides
export const GRAPHIC_COMMON = ['kind', 'from', 'to', 'fade', 'color', 'opacity', 'width', 'dash', 'glow', 'fill', 'fillOpacity', 'fillTo', 'values', 'draw', 'seen', 'least']
export const GRAPHIC_KEYS: Record<GraphicKind, readonly string[]> = {
  line: ['points', 'smooth', 'close', 'arrow'],
  circle: ['center', 'radius', 'radiusY', 'arc', 'turn', 'arrow', 'fillAt'],
  rect: ['center', 'size', 'round'],
  plot: ['box', 'x', 'y', 'points', 'series', 'xLabel', 'yLabel', 'labelSize', 'plate', 'upTo', 'marker'],
  image: ['src', 'center', 'grid', 'frame'],
  globe: ['src', 'center', 'face', 'turn', 'light', 'night', 'lights', 'near', 'orbit', 'clouds', 'sea', 'photo', 'air', 'ozone', 'exposure', 'white', 'contrast', 'saturation', 'clear', 'parallax'],
  body: ['shape', 'middle', 'reach', 'spin', 'pace', 'pieces', 'lens', 'redshift']
}
// A piece of a globe's world, degrees: its west, south, east and north sides
export type GlobeBox = readonly [number, number, number, number]
// The kinds read from a picture before the first frame
export const PICTURE_KINDS: readonly GraphicKind[] = ['image', 'globe']
// The pictures one shape is drawn from: its own, a globe's of its lights, its finer one, its clouds' and its water's
export const graphicPictures = (graphic: FilmGraphic) => PICTURE_KINDS.includes(graphic.kind)
  ? [graphic.src, graphic.lights, ...graphic.near.flatMap(piece => [piece.src, piece.water]), graphic.clouds?.src, graphic.clouds?.heights, graphic.sea?.src, graphic.photo?.src].filter(src => src !== undefined && src !== '') as string[]
  : []
// A globe's defaults: its sun high on the left, a night that keeps a trace of light, no air (its map may be of any
// world), and the degrees its camera swings round it at the viewer's fullest tilt, of at
// most MAX_PARALLAX
const GLOBE_LIGHT = [-0.4, 0.35] as const
const GLOBE_NIGHT = 0.06
const GLOBE_AIR = 0
// The keys of a shape that mean nothing to a globe: its edge glows by its air
export const GLOBE_REFUSED = ['glow', 'color']
// Those that mean nothing to one seen from an orbit: its size is its distance, its sun stands over the ground
export const ORBIT_REFUSED = ['width', 'light']
const GLOBE_PARALLAX = 20
// Those of one seen from an orbit: the space station's height, a wide lens's angle, a look at the horizon to the north, the sun
// halfway up behind it; and the wind over a globe's sea, the world's mean (Archer and Jacobson 2005), metres a second
const STATION_KM = 410
const ORBIT_ANGLE = 50
const ORBIT_LOOK = [20, 0] as const
const ORBIT_SUN = [180, 45] as const
const SEA_WIND = 6.6
// The pieces each side of a body's face triangles is cut into, unless a film says
const BODY_PIECES = 5
// The keys every other shape takes that mean nothing to a body, which is drawn by its lit faces alone
export const BODY_REFUSED = ['width', 'dash', 'glow', 'fill', 'fillOpacity', 'fillTo', 'draw', 'seen', 'least']
export const MAX_PARALLAX = 60
const GRAPHIC_WIDTH = 0.004
const GRAPHIC_DASH = [0.012, 0.009] as const
// The weight a caption's letters are drawn at when it names none
export const CAPTION_WEIGHT = 500
// The type of the film's words, three steps of one scale: a display face (a heading, a number that is the shot's
// subject) from DISPLAY_FROM of the frame's short side up; under it the text face, Noto, at TEXT_WEIGHT at least where
// a display face was asked for, since a wide display face's letters run together at a label's size; and nothing under
// LEAST_SIZE, 12.5 points on a phone that shows a 9:16 frame 390 points wide (0.032 × 390). How they are drawn:
// film_captions.ts.
export const LEAST_SIZE = 0.032
export const DISPLAY_FROM = 0.05
export const TEXT_WEIGHT = 600
// The text face's lightest: thinner letters fade into the stars at a label's size
export const TEXT_LEAST_WEIGHT = 500
export const CAPTION_KEYS = ['text', 'from', 'to', 'at', 'angle', 'size', 'color', 'font', 'fade', 'accent', 'align', 'anchor', 'width', 'plate', 'weight', 'italic', 'reveal', 'revealOver', 'values', 'radius', 'opacity',
  'revealAt', 'spoken', 'emphasis', 'emphasisOver', 'emphasisAt']
// The switches a film can flip along its tracks
export const TRACK_SWITCHES = FILMED_KEYS.filter(key => key in TOGGLES)

export function inRange (key: string, value: unknown, min: number, max: number, notes: PlanNote[]) {
  const number = asNumber(key, value)
  const kept = clamp(number, min, max)
  if (kept !== number) notes.push(note('range', key, `${key} ${number} is outside ${min}..${max}, used ${kept}`))
  return kept
}

export function readFrame (film: Patch, notes: PlanNote[]) {
  let width = 1920
  let height = 1080
  if (film.size !== undefined) {
    const size = FILM_SIZES[String(film.size).toLowerCase()]
    if (!size) fail(`size takes one of: ${Object.keys(FILM_SIZES).join(', ')}; or give width and height`)
    width = size[0]
    height = size[1]
  }
  if (film.width !== undefined) width = asNumber('width', film.width)
  if (film.height !== undefined) height = asNumber('height', film.height)
  // A video encoder takes even sides; multiples of 4 stay even at every scale
  const side = (key: string, value: number) => {
    const kept = clamp(Math.round(value / 4) * 4, MIN_SIDE, MAX_SIDE)
    if (kept !== value) notes.push(note('frame', key, `${key} ${value} is not a multiple of 4 within ${MIN_SIDE}..${MAX_SIDE}, used ${kept}`))
    return kept
  }
  width = side('width', width)
  height = side('height', height)

  let scale = film.scale === undefined ? 1 : asNumber('scale', film.scale)
  const nearest = FILM_SCALES.reduce((best, option) => Math.abs(option - scale) < Math.abs(best - scale) ? option : best)
  if (nearest !== scale) notes.push(note('frame', 'scale', `scale ${scale} is not one of ${FILM_SCALES.join(', ')}, used ${nearest}`))
  scale = nearest
  while (scale > FILM_SCALES[0] && width * height * scale * scale > MAX_PIXELS) {
    scale = FILM_SCALES[FILM_SCALES.indexOf(scale) - 1]
    notes.push(note('frame', 'scale', `the frame is larger than 4K, scale lowered to ${scale}`))
  }
  return { width, height, scale }
}

export const REPEAT_KEYS = ['keys', 'every']

// What a film's keys lie within: its seconds, and its frames, which its end is known to
export type FilmLength = Pick<FilmPlan, 'duration' | 'fps'>

// Seconds by which a key's own may miss where it was meant, the rounding of a sum and of a script's written second
const KEY_SLACK = 1e-4

// Keyframes, or keyframes that repeat: { "keys": [...], "every": seconds } plays its last `every` seconds
// again and again after its last key. A key outside the film is refused, as a script that plays longer than it says is:
// pulled in to the end, its move would run faster than written. A film plays whole frames, so one up to half a frame
// past its duration, where the film mode's timeline puts a key at the last of them, stands at its end. A repeating
// track's keys are not held to the film's length, since a round may end after a short film does
function readKeyframes (where: string, source: unknown, { duration, fps }: FilmLength, read: (value: unknown) => number): { times: number[], values: number[], eases: Ease[], every?: number } {
  let list = source
  let every: number | undefined
  if (isObject(source)) {
    for (const key of Object.keys(source)) if (!REPEAT_KEYS.includes(key)) unknownKey(`${where}.${key}`, REPEAT_KEYS)
    if (source.every === undefined) fail(`${where}: a track given as an object repeats, and takes "every": the seconds of its round`)
    every = asNumber(`${where}.every`, source.every)
    if (!(every > 0)) fail(`${where}.every takes the seconds of the round it repeats, more than 0`)
    list = source.keys
    where = `${where}.keys`
  }
  if (!Array.isArray(list) || list.length === 0) fail(`${where} takes keyframes: [[seconds, value], [seconds, value, "ease"], ...], or { "keys": [...], "every": seconds } for a track that repeats`)
  const keys = list.map((entry, index) => {
    if (!Array.isArray(entry) || entry.length < 2 || entry.length > 3) fail(`${where}[${index}] takes [seconds, value] or [seconds, value, ease]`)
    const ease = entry[2] === undefined ? 'ease' : String(entry[2])
    if (!(EASES as readonly string[]).includes(ease)) fail(`${where}[${index}]: ease takes one of ${EASES.join(', ')}`)
    return { time: asNumber(`${where}[${index}] time`, entry[0]), value: read(entry[1]), ease: ease as Ease }
  })
  const early = keys.findIndex(({ time }) => time < -KEY_SLACK)
  if (early >= 0) fail(`${where}[${early}]: a key at ${keySecond(keys[early].time)} s, before the film begins; a key takes its seconds, 0 or more`)
  const late = every === undefined ? keys.findIndex(({ time }) => time > duration + 0.5 / fps + KEY_SLACK) : -1
  if (late >= 0) {
    const farthest = keys.reduce((most, { time }) => Math.max(most, time), 0)
    fail(`${where}[${late}]: a key at ${keySecond(keys[late].time)} s, more than the film's duration of ${keySecond(duration)} s; give the film a duration of ${keySecond(farthest)} s and it is as long as these keys, ` +
      `or end the move at ${keySecond(duration)} s on the value it has there`)
  }
  keys.sort((a, b) => a.time - b.time)
  const latest = every === undefined ? duration : Infinity
  const times = keys.map(({ time }) => clamp(time, 0, latest))
  if (every !== undefined) {
    // The round is the keys' own last seconds: it starts no earlier than the first key
    const span = times[times.length - 1] - times[0]
    if (every > span + ROUND_SLACK) fail(`${where.slice(0, -5)}.every: the round of ${seconds(every)} s is longer than its keys, which span ${seconds(span)} s; it repeats the keys' own last seconds`)
    return { times, values: keys.map(entry => entry.value), eases: keys.map(entry => entry.ease), every: Math.min(every, Math.max(span, 1e-6)) }
  }
  return { times, values: keys.map(entry => entry.value), eases: keys.map(entry => entry.ease) }
}

export function readTracks (source: unknown, length: FilmLength, notes: PlanNote[], attempt: Attempt, where = 'tracks'): FilmTrack[] {
  if (source === undefined) return []
  if (!isObject(source)) fail(`${where} take an object: { settingKey: [[seconds, value], ...] }`)
  const known = [...Object.keys(SLIDERS), ...TRACK_SWITCHES, ...Object.keys(COLORS), ...Object.keys(SHAPES), ...Object.keys(SYSTEMS), ...Object.keys(TEXTS), 'backgroundR', 'backgroundG', 'backgroundB']
  const readTrack = (key: string, keyframes: unknown): FilmTrack => {
    const slider = SLIDERS[key]
    // A choice switches at a key's second to the option named there
    if (slider?.options) {
      const options = slider.options
      return { key, target: 'settings' as const, color: false, toggle: true, choice: true, ...readKeyframes(`${where}.${key}`, keyframes, length, value => asChoice(`${where}.${key}`, value, options)) }
    }
    if (slider) {
      const read = (value: unknown) => inRange(`${where}.${key}`, value, slider.min, slider.max, notes)
      const keys = readKeyframes(`${where}.${key}`, keyframes, length, read)
      return { key, target: 'settings' as const, color: false, toggle: false, ...keys, ...(CAMERA_KEYS.has(key) ? { slopes: glideSlopes(keys.times, keys.values, keys.eases, keys.every) } : {}) }
    }
    if (TRACK_SWITCHES.includes(key)) {
      return { key, target: 'settings' as const, color: false, toggle: true, ...readKeyframes(`${where}.${key}`, keyframes, length, value => asBoolean(`${where}.${key}`, value) ? 1 : 0) }
    }
    if (key === 'backgroundR' || key === 'backgroundG' || key === 'backgroundB') {
      return { key, target: 'settings' as const, color: false, toggle: false, ...readKeyframes(`${where}.${key}`, keyframes, length, value => inRange(`${where}.${key}`, value, 0, 255, notes)) }
    }
    // A colour setting moves as 0xRRGGBB, channel by channel, and is written back as the text the store keeps
    if (key in COLORS) {
      return { key, target: 'settings' as const, color: true, toggle: false, ...readKeyframes(`${where}.${key}`, keyframes, length, value => cssToColor(asColor(`${where}.${key}`, value))) }
    }
    // A shape switches at a key's second to the shape written there; Shape Morph is what moves between two
    if (key in SHAPES) {
      const words: string[] = []
      const keys = readKeyframes(`${where}.${key}`, keyframes, length, value => {
        const shape = asShape(`${where}.${key}`, value)
        const at = words.indexOf(shape)
        if (at >= 0) return at
        words.push(shape)
        return words.length - 1
      })
      return { key, target: 'settings' as const, color: false, toggle: true, words, ...keys }
    }
    // Words, and a list of bodies, switch at a key's second to those written there
    if (key in TEXTS || key in SYSTEMS) {
      const words: string[] = []
      const keys = readKeyframes(`${where}.${key}`, keyframes, length, value => {
        const text = key in SYSTEMS ? asSystem(`${where}.${key}`, value) : asText(key, value, `${where}.${key}`)
        const at = words.indexOf(text)
        if (at >= 0) return at
        words.push(text)
        return words.length - 1
      })
      return { key, target: 'settings' as const, color: false, toggle: true, words, ...keys }
    }
    if (key === 'colorPalette') fail('tracks.colorPalette: the palette cannot move along keyframes; set it in settings')
    if (key === 'loops') fail('tracks.loops: the loops of the sliders hold for the whole film; set them in settings, or give the setting a track that repeats ("every"), which a script writes with loop()')
    refuseCursor(key, `${where}.${key}`)
    return unknownKey(key, known)
  }
  return Object.entries(source).flatMap(([key, keyframes]) => attempt<FilmTrack[]>(() => [readTrack(key, keyframes)], []))
}

// A value of the film itself: one number for the whole film, or keyframes. A film that keeps it at `rest`
// throughout has no track. Speed is how fast the scene's time runs, fade the dark over the picture
function readPace (key: 'speed' | 'fade', source: unknown, length: FilmLength, max: number, rest: number, notes: PlanNote[]): FilmTrack | null {
  if (source === undefined) return null
  const read = (value: unknown) => inRange(key, value, 0, max, notes)
  const keys = typeof source === 'number' ? { times: [0], values: [read(source)], eases: ['ease' as Ease] } : readKeyframes(key, source, length, read)
  if (keys.values.every(value => value === rest)) return null
  return { key, target: key, color: false, toggle: false, ...keys }
}

function readShots (source: unknown, duration: number, attempt: Attempt): FilmShot[] {
  if (source === undefined) return []
  if (!Array.isArray(source)) fail('shots take an array: [{ name, from, to }]')
  return source.flatMap((entry, index) => attempt<FilmShot[]>(() => {
    const where = `shots[${index}]`
    if (!isObject(entry)) fail(`${where} is not an object`)
    takeKnown(entry, ['name', 'from', 'to'], `${where}.`, attempt)
    if (typeof entry.name !== 'string' || entry.name.trim() === '') fail(`${where}.name takes what the shot is called`)
    const from = clamp(asNumber(`${where}.from`, entry.from ?? 0), 0, duration)
    const to = clamp(asNumber(`${where}.to`, entry.to ?? duration), 0, duration)
    if (to <= from) fail(`${where}: to (${to}) must be later than from (${from})`)
    return [{ name: entry.name.trim(), from, to }]
  }, [])).sort((a, b) => a.from - b.from)
}

// Numbers a film reads off the frame the scene drew, at each second, which no setting holds: the Einstein ring
// the lens draws, in the shadow's radii (measure()'s lens.einstein), which the camera's distance gives; and what the
// shadow's radius and a second of the scene are in life at the hole's mass (life_size.ts)
export const SCENE_READINGS = ['einsteinRadius', ...LIFE_READINGS] as const

// Whether a name can be read as a number at a second of the film: one of the caption's or shape's own, the
// film's second, a number of the scene or one read off its frame
const isValueKey = (key: string, values: Record<string, FilmTrack>) => key in values || key === 'seconds' || (key in SLIDERS && !SLIDERS[key].options) || BACKGROUND_KEYS.includes(key) ||
  (SCENE_READINGS as readonly string[]).includes(key)

function readValues (where: string, source: unknown, length: FilmLength) {
  const values: Record<string, FilmTrack> = {}
  if (source === undefined) return values
  if (!isObject(source)) fail(`${where}.values takes an object of keyframes: { years: [[2, 0], [8, 13.8]] }`)
  for (const [key, keyframes] of Object.entries(source)) {
    values[key] = { key, target: 'caption', color: false, toggle: false, ...readKeyframes(`${where}.values.${key}`, keyframes, length, value => asNumber(`${where}.values.${key}`, value)) }
  }
  return values
}

// A number of a shape or a place: written, or the name of a value that is read at each second
function readNumber (where: string, value: unknown, values: Record<string, FilmTrack>): FilmNumber {
  if (typeof value !== 'string' || (value.trim() !== '' && Number.isFinite(Number(value)))) return asNumber(where, value)
  if (!isValueKey(value, values)) {
    try {
      unknownKey(value, [...Object.keys(values), 'seconds', ...SCENE_READINGS, ...Object.keys(SLIDERS)])
    } catch (error) {
      // Said with the place the name was written at
      fail(`${where}: ${error instanceof Error ? error.message : String(error)}`)
    }
  }
  return value
}

const PLACE_FORMS = '[x, y] in shares of the frame, { "hole": [dx, dy] } or { "companion": [dx, dy] } in that hole\'s radii, { "metres": [dx, dy] } in metres at the frame\'s size (frameMetres) from the "powers" middle or "at": [x, y], { "sheet": [x, y] } on the space sheet in its well\'s radii, { "space": [x, y, z] } in the space round the hole in the hole\'s radii from its middle, z up off its equator, { "light": share } or { "straight": share } along the traced path of light or its straight twin (0 the source, 1 the observer), or { "axis": radii } along the drawn spin axis, any of these with "shift": [dx, dy] on the frame in its unit; or { "between": [place, place], "share": 0..1 }, that share of the way from the first to the second'

function readPlace (where: string, source: unknown, values: Record<string, FilmTrack>): FilmPlace {
  if (isObject(source) && 'between' in source) {
    const ends = source.between
    if (Array.isArray(ends) && ends.length === 2 && Object.keys(source).every(key => key === 'between' || key === 'share')) {
      const [from, to] = ends.map((end, index) => readPlace(`${where}.between[${index}]`, end, values))
      if (from.anchor === 'between' || to.anchor === 'between') fail(`${where}.between takes two places that are not between others`)
      return { anchor: 'between', from, to, share: readNumber(`${where}.share`, source.share ?? 0, values) }
    }
  }
  if (Array.isArray(source) && source.length === 2) {
    return { anchor: 'frame', x: readNumber(`${where}[0]`, source[0], values), y: readNumber(`${where}[1]`, source[1], values) }
  }
  if (isObject(source)) {
    const keys = Object.keys(source).filter(key => key !== 'shift')
    const shift = source.shift
    const mark = MARK_ANCHORS.find(name => name === keys[0])
    const one = mark ? source[mark] : undefined
    if (keys.length === 1 && mark && (typeof one === 'number' || typeof one === 'string') && (shift === undefined || (Array.isArray(shift) && shift.length === 2))) {
      const point: FilmPoint = { anchor: mark, x: readNumber(`${where}.${mark}`, one, values), y: 0 }
      if (Array.isArray(shift)) point.shift = [readNumber(`${where}.shift[0]`, shift[0], values), readNumber(`${where}.shift[1]`, shift[1], values)]
      return point
    }
    // Metres from the "powers" middle, or from a point of the frame of its own
    const metres = source.metres
    if ('metres' in source && Array.isArray(metres) && metres.length === 2 && keys.every(key => key === 'metres' || key === 'at') && (shift === undefined || (Array.isArray(shift) && shift.length === 2))) {
      const point: FilmPoint = { anchor: 'metres', x: readNumber(`${where}.metres[0]`, metres[0], values), y: readNumber(`${where}.metres[1]`, metres[1], values) }
      if (source.at !== undefined) {
        const origin = source.at
        if (!Array.isArray(origin) || origin.length !== 2) fail(`${where}.at takes [x, y], the point of the frame the metres are counted from`)
        point.origin = [asNumber(`${where}.at[0]`, origin[0]), asNumber(`${where}.at[1]`, origin[1])]
      }
      if (Array.isArray(shift)) point.shift = [readNumber(`${where}.shift[0]`, shift[0], values), readNumber(`${where}.shift[1]`, shift[1], values)]
      return point
    }
    // In the space round the hole: three numbers
    const space = source.space
    if (keys.length === 1 && keys[0] === 'space' && Array.isArray(space) && space.length === 3 && (shift === undefined || (Array.isArray(shift) && shift.length === 2))) {
      const point: FilmPoint = { anchor: 'space', x: readNumber(`${where}.space[0]`, space[0], values), y: readNumber(`${where}.space[1]`, space[1], values), z: readNumber(`${where}.space[2]`, space[2], values) }
      if (Array.isArray(shift)) point.shift = [readNumber(`${where}.shift[0]`, shift[0], values), readNumber(`${where}.shift[1]`, shift[1], values)]
      return point
    }
    const anchor = GRAPHIC_ANCHORS.find(name => name === keys[0])
    const pair = anchor ? source[anchor] : undefined
    if (keys.length === 1 && anchor && Array.isArray(pair) && pair.length === 2 && (shift === undefined || (Array.isArray(shift) && shift.length === 2))) {
      const point: FilmPoint = { anchor, x: readNumber(`${where}.${anchor}[0]`, pair[0], values), y: readNumber(`${where}.${anchor}[1]`, pair[1], values) }
      if (Array.isArray(shift)) point.shift = [readNumber(`${where}.shift[0]`, shift[0], values), readNumber(`${where}.shift[1]`, shift[1], values)]
      return point
    }
  }
  fail(`${where} takes a place: ${PLACE_FORMS}; got ${JSON.stringify(source)}`)
}

// The words of a caption as its drawing counts them: what stands between spaces (a no-break space joins two
// words into one), a live number one word
export const captionWords = (lines: CaptionRun[][]) => captionLetters(lines).split(/[ \n]+/).filter(Boolean).length

// The stressed terms of a caption: each stretch of stressed runs, which a line's end or plain words close
export function stressedTerms (lines: CaptionRun[][]) {
  let count = 0
  for (const line of lines) {
    let inside = false
    for (const run of line) {
      if (run.accent && !inside) count++
      inside = run.accent
    }
  }
  return count
}

function readCaptions (source: unknown, length: FilmLength, notes: PlanNote[], attempt: Attempt): FilmCaption[] {
  const { duration } = length
  if (source === undefined) return []
  if (!Array.isArray(source)) fail('captions take an array: [{ text, from, to, at }]')
  return source.flatMap((entry, index) => attempt<FilmCaption[]>(() => {
    const where = `captions[${index}]`
    if (!isObject(entry)) fail(`${where} is not an object`)
    takeKnown(entry, CAPTION_KEYS, `${where}.`, attempt)
    if (typeof entry.text !== 'string' || entry.text.trim() === '') fail(`${where}.text takes the words to show`)
    const from = clamp(asNumber(`${where}.from`, entry.from ?? 0), 0, duration)
    const to = clamp(asNumber(`${where}.to`, entry.to ?? duration), 0, duration)
    if (to <= from) fail(`${where}: to (${to}) must be later than from (${from})`)

    const values = readValues(where, entry.values, length)
    let at: FilmCaption['at'] = 'bottom'
    if (Array.isArray(entry.at)) {
      if (entry.at.length !== 2) fail(`${where}.at takes [x, y] as shares of the frame, e.g. [0.5, 0.8]`)
      // Numbers stand still; a value's name moves the words along it, as a shape's place does
      if (entry.at.every(share => typeof share === 'number')) at = [clamp(asNumber(`${where}.at[0]`, entry.at[0]), 0, 1), clamp(asNumber(`${where}.at[1]`, entry.at[1]), 0, 1)]
      else at = readPlace(`${where}.at`, entry.at, values)
    } else if (isObject(entry.at)) {
      // A point of the scene the words are centred on and ride with
      at = readPlace(`${where}.at`, entry.at, values)
    } else if (entry.at !== undefined) {
      if (!(CAPTION_PLACES as readonly string[]).includes(String(entry.at))) fail(`${where}.at takes one of ${CAPTION_PLACES.join(', ')} or [x, y]`)
      at = entry.at as CaptionPlace
    }
    const pointing = at === 'hole' || at === 'einstein' || at === 'companion'
    const font = entry.font === undefined ? 'unbounded' : String(entry.font)
    if (!(CAPTION_FONTS as readonly string[]).includes(font)) fail(`${where}.font takes one of: ${CAPTION_FONTS.join(', ')}`)
    const colorOf = (key: string, value: unknown, fallback: string) => {
      const color = value === undefined ? fallback : String(value)
      if (!/^#[0-9a-f]{6}$/i.test(color)) fail(`${where}.${key} takes '#rrggbb'`)
      return color
    }
    const oneOf = <Choice extends string>(key: string, value: unknown, choices: readonly Choice[]): Choice | null => {
      if (value === undefined) return null
      if (!(choices as readonly string[]).includes(String(value))) fail(`${where}.${key} takes one of: ${choices.join(', ')}`)
      return value as Choice
    }

    const lines = parseCaption(entry.text, `${where}.text`)
    // A number in the text is one of the caption's own, the film's second, or a number of the scene
    for (const key of captionKeys(lines)) {
      if (!isValueKey(key, values)) unknownKey(`${where}.text #{${key}}`, [...Object.keys(values), 'seconds', ...SCENE_READINGS, ...Object.keys(SLIDERS)])
    }
    for (const { value } of lines.flat()) {
      if (value?.life && (value.key in values || !hasLife(value.key, unitRead(value.key)))) {
        fail(`${where}.text #{${value.key}:life}: ${value.key} is no length, mass or speed of the scene. It takes a setting in the hole's radii, in suns, in c or in metres (orbitSize, blackHoleMass, baseSpeed), einsteinRadius, ${LIFE_READINGS.join(' or ')}`)
      }
    }
    const reveal = oneOf('reveal', entry.reveal, CAPTION_REVEALS)
    const life = to - from
    // Seconds after the caption's start, one for each of `count` things, never going back
    const secondsOf = (key: string, source: unknown, count: number, what: string) => {
      if (!Array.isArray(source)) fail(`${where}.${key} takes a list of seconds after the caption's start, one for each ${what}`)
      if (source.length !== count) fail(`${where}.${key} has ${source.length} seconds, and the caption has ${count} ${what}${count === 1 ? '' : 's'}`)
      return source.map((second, index) => {
        const value = asNumber(`${where}.${key}[${index}]`, Array.isArray(second) ? second[0] : second)
        if (value < 0 || value > life + 1e-6) fail(`${where}.${key}[${index}]: ${value} s lies outside the caption's ${seconds(life)} s`)
        if (index > 0 && value < asNumber(`${where}.${key}[${index - 1}]`, Array.isArray(source[index - 1]) ? source[index - 1][0] : source[index - 1])) {
          fail(`${where}.${key}[${index}]: the seconds go in the order of the ${what}s, and ${value} comes before the one ahead of it`)
        }
        return value
      })
    }
    const wordCount = captionWords(lines)
    let revealAt: number[] | null = null
    if (entry.revealAt !== undefined) {
      if (reveal !== 'lines' && reveal !== 'words') fail(`${where}.revealAt gives the seconds of reveal "lines" or "words"; this caption ${reveal ? `arrives by ${reveal}` : 'has no reveal'}`)
      revealAt = reveal === 'lines' ? secondsOf('revealAt', entry.revealAt, lines.length, 'line') : secondsOf('revealAt', entry.revealAt, wordCount, 'word')
    }
    let spoken: FilmCaption['spoken'] = null
    if (entry.spoken !== undefined) {
      const starts = secondsOf('spoken', entry.spoken, wordCount, 'word')
      const given = entry.spoken as unknown[]
      // A word said until the next one starts, the last until the caption ends, unless its end is given
      spoken = starts.map((start, index) => {
        const pair = given[index]
        const end = Array.isArray(pair) && pair.length > 1 ? asNumber(`${where}.spoken[${index}][1]`, pair[1]) : starts[index + 1] ?? life
        return [start, clamp(end, start, life)] as const
      })
    }
    let emphasisAt: number[] | null = null
    if (entry.emphasisAt !== undefined) {
      const terms = stressedTerms(lines)
      if (terms === 0) fail(`${where}.emphasisAt gives the seconds of its stressed terms, and its text has none: *{a term}`)
      emphasisAt = typeof entry.emphasisAt === 'number'
        ? Array.from({ length: terms }, () => clamp(asNumber(`${where}.emphasisAt`, entry.emphasisAt), 0, life))
        : secondsOf('emphasisAt', entry.emphasisAt, terms, 'stressed term')
    }
    const plate = entry.plate === 'auto' ? 'auto' : clamp(entry.plate === undefined ? 0 : asNumber(`${where}.plate`, entry.plate), 0, 1)
    return [{
      text: entry.text,
      lines,
      from,
      to,
      at,
      angle: entry.angle === undefined ? 35 : asNumber(`${where}.angle`, entry.angle),
      size: clamp(entry.size === undefined ? (pointing ? 0.03 : 0.04) : asNumber(`${where}.size`, entry.size), 0.01, 0.2),
      color: colorOf('color', entry.color, '#ffffff'),
      font: faceFor(captionLetters(lines), font as CaptionFont, where, notes, true),
      fade: clamp(entry.fade === undefined ? CAPTION_FADE : asNumber(`${where}.fade`, entry.fade), 0, (to - from) / 2),
      accent: colorOf('accent', entry.accent, CAPTION_ACCENT),
      align: oneOf('align', entry.align, CAPTION_ALIGNS),
      anchor: oneOf('anchor', entry.anchor, CAPTION_ALIGNS),
      width: clamp(entry.width === undefined ? 1 : asNumber(`${where}.width`, entry.width), 0.1, 1),
      plate,
      weight: clamp(entry.weight === undefined ? CAPTION_WEIGHT : Math.round(asNumber(`${where}.weight`, entry.weight)), 100, 900),
      italic: entry.italic === undefined ? false : asBoolean(`${where}.italic`, entry.italic),
      reveal,
      // Left out, the words take the first half of the caption's life to arrive, two seconds at most
      revealOver: clamp(entry.revealOver === undefined ? Math.min(2, (to - from) / 2) : asNumber(`${where}.revealOver`, entry.revealOver), 0.05, to - from),
      values,
      radius: entry.radius === undefined ? null : clamp(asNumber(`${where}.radius`, entry.radius), 0, 40),
      opacity: entry.opacity === undefined ? 1 : readNumber(`${where}.opacity`, entry.opacity, values),
      revealAt,
      spoken,
      emphasis: oneOf('emphasis', entry.emphasis, CAPTION_EMPHASES) ?? 'color',
      emphasisOver: clamp(entry.emphasisOver === undefined ? EMPHASIS_OVER : asNumber(`${where}.emphasisOver`, entry.emphasisOver), 0.05, 3),
      emphasisAt,
      subtitle: false
    }]
  }, []))
}

// The pace a word is given when nothing says how long it is said for: letters a second of calm speech
const SPEAKING_PACE = 14

// The narration as the film says it (speech): each line's words and the seconds they are said at, from the
// voice's own takes (scripts/voice.mjs hands them to a clip as input.words, which a "say:" mark reads) or
// written by hand, in the film's seconds from here on
function readSpeech (source: unknown, duration: number, notes: PlanNote[], attempt: Attempt): FilmSpeech[] {
  if (source === undefined) return []
  if (!Array.isArray(source)) fail('speech takes an array of lines: [{ text, from, to, words }]')
  const speech = source.flatMap((entry, index) => attempt<FilmSpeech[]>(() => {
    const where = `speech[${index}]`
    if (!isObject(entry)) fail(`${where} is not an object: { text, from, to, words }`)
    takeKnown(entry, SPEECH_KEYS, `${where}.`, attempt)
    if (typeof entry.text !== 'string' || entry.text.trim() === '') fail(`${where}.text takes the words said`)
    const written = entry.text.trim().split(/\s+/)
    const from = asNumber(`${where}.from`, entry.from ?? 0)
    if (from < 0) fail(`${where}.from: ${from} s is before the film's start`)
    // A line the film ends before it is said (a say: mark on a clip's last second) is told, and shows nothing
    if (from >= duration) {
      notes.push(note('speech', where, `${where} "${entry.text.slice(0, 32)}" starts at ${seconds(from)} s, when the film of ${seconds(duration)} s is over: it shows no subtitles`))
      return []
    }
    const given = entry.to === undefined ? null : asNumber(`${where}.to`, entry.to)
    if (given !== null && given <= from) fail(`${where}: to (${given}) must be later than from (${from})`)
    let starts: number[]
    let ends: (number | null)[]
    if (entry.words !== undefined) {
      const list = entry.words
      if (!Array.isArray(list) || list.length !== written.length) {
        fail(`${where}.words takes the second each of its ${written.length} words is said at, after "from": [0, 0.4, ...], or [start, end] for each`)
      }
      starts = list.map((word, at) => asNumber(`${where}.words[${at}]`, Array.isArray(word) ? word[0] : word))
      ends = list.map((word, at) => Array.isArray(word) && word.length > 1 ? asNumber(`${where}.words[${at}][1]`, word[1]) : null)
      starts.forEach((start, at) => {
        if (start < 0 || (at > 0 && start < starts[at - 1])) fail(`${where}.words[${at}]: the seconds go in the order the words are said, from 0`)
      })
    } else {
      if (given === null) fail(`${where} takes "words", the second each word is said at, or "to", over which its words are spread by their letters`)
      // Each word takes the share of the line its letters are, a space counting one
      const letters = written.map(word => Array.from(word).length + 1)
      const total = letters.reduce((sum, count) => sum + count, 0)
      let before = 0
      starts = letters.map(count => {
        const start = before / total * (given - from)
        before += count
        return start
      })
      ends = written.map(() => null)
    }
    const last = written.length - 1
    const to = Math.min(duration, given ?? from + (ends[last] ?? starts[last] + Array.from(written[last]).length / SPEAKING_PACE + 0.1))
    if (given !== null && given > duration) notes.push(note('speech', where, `${where} runs past the film's end, at ${seconds(duration)} s, and is cut there`))
    const words = written.map((text, at) => {
      const start = Math.min(from + starts[at], to)
      return { text, start, end: Math.min(Math.max(from + (ends[at] ?? starts[at + 1] ?? to - from), start), to) }
    })
    return [{ text: written.join(' '), from, to, words, subtitles: 0 }]
  }, [])).sort((a, b) => a.from - b.from)
  speech.forEach((line, index) => {
    const next = speech[index + 1]
    if (next && next.from < line.to - 0.05) {
      notes.push(note('speech', 'speech', `speech: "${line.text.slice(0, 32)}" is still said at ${seconds(next.from)} s, where "${next.text.slice(0, 32)}" starts: two voices at once`))
    }
  })
  return speech
}

// How a film's subtitles look: what the film says, else what reads best over the scene
interface SubtitleStyle {
  at: readonly [number, number] | null
  size: number | null
  font: CaptionFont
  weight: number
  color: string
  accent: string
  emphasis: CaptionEmphasis
  emphasisOver: number
  plate: number | 'auto'
  width: number | null
  lines: number
  chars: number | null
  uppercase: boolean
}

function readSubtitles (source: unknown, attempt: Attempt): SubtitleStyle | null {
  if (source === false) return null
  const style: SubtitleStyle = {
    at: null, size: null, font: 'noto', weight: 700, color: '#ffffff', accent: CAPTION_ACCENT, emphasis: 'color',
    emphasisOver: EMPHASIS_OVER, plate: 'auto', width: null, lines: 2, chars: null, uppercase: false
  }
  if (source === undefined || source === true) return style
  if (!isObject(source)) fail('subtitles takes false (none drawn) or an object of how they look: { at, size, font, emphasis, plate, lines }')
  takeKnown(source, SUBTITLE_KEYS, 'subtitles.', attempt)
  const color = (key: 'color' | 'accent') => {
    const value = source[key]
    if (value === undefined) return
    if (typeof value !== 'string' || !/^#[0-9a-f]{6}$/i.test(value)) fail(`subtitles.${key} takes '#rrggbb'`)
    style[key] = value
  }
  attempt(() => color('color'), undefined)
  attempt(() => color('accent'), undefined)
  attempt(() => {
    if (source.at === undefined) return
    if (!Array.isArray(source.at) || source.at.length !== 2) fail('subtitles.at takes [x, y]: the middle of the subtitles and the line their last line sits on, in shares of the frame')
    style.at = [clamp(asNumber('subtitles.at[0]', source.at[0]), 0, 1), clamp(asNumber('subtitles.at[1]', source.at[1]), 0, 1)]
  }, undefined)
  attempt(() => { if (source.size !== undefined) style.size = clamp(asNumber('subtitles.size', source.size), 0.01, 0.2) }, undefined)
  attempt(() => {
    if (source.font === undefined) return
    if (!(CAPTION_FONTS as readonly string[]).includes(String(source.font))) fail(`subtitles.font takes one of: ${CAPTION_FONTS.join(', ')}`)
    style.font = source.font as CaptionFont
  }, undefined)
  attempt(() => { if (source.weight !== undefined) style.weight = clamp(Math.round(asNumber('subtitles.weight', source.weight)), 100, 900) }, undefined)
  attempt(() => {
    if (source.emphasis === undefined) return
    if (!(CAPTION_EMPHASES as readonly string[]).includes(String(source.emphasis))) fail(`subtitles.emphasis takes one of: ${CAPTION_EMPHASES.join(', ')}`)
    style.emphasis = source.emphasis as CaptionEmphasis
  }, undefined)
  attempt(() => { if (source.emphasisOver !== undefined) style.emphasisOver = clamp(asNumber('subtitles.emphasisOver', source.emphasisOver), 0.05, 3) }, undefined)
  attempt(() => { if (source.plate !== undefined) style.plate = source.plate === 'auto' ? 'auto' : clamp(asNumber('subtitles.plate', source.plate), 0, 1) }, undefined)
  attempt(() => { if (source.width !== undefined) style.width = clamp(asNumber('subtitles.width', source.width), 0.1, 1) }, undefined)
  attempt(() => { if (source.lines !== undefined) style.lines = clamp(Math.round(asNumber('subtitles.lines', source.lines)), 1, 3) }, undefined)
  attempt(() => { if (source.chars !== undefined) style.chars = clamp(Math.round(asNumber('subtitles.chars', source.chars)), 8, 80) }, undefined)
  attempt(() => { if (source.uppercase !== undefined) style.uppercase = asBoolean('subtitles.uppercase', source.uppercase) }, undefined)
  return style
}

// The platforms a vertical film is made for: one, several, or all of them
function readPlatforms (source: unknown): PlatformName[] {
  if (source === undefined) return []
  const choices = [...PLATFORM_NAMES, 'all']
  const list = source === 'all' ? PLATFORM_NAMES : typeof source === 'string' ? [source] : source
  if (!Array.isArray(list)) fail(`platforms takes ${choices.join(' | ')}, or a list of them`)
  for (const name of list) if (!(PLATFORM_NAMES as readonly unknown[]).includes(name)) unknownKey(`platforms: ${String(name)}`, choices)
  return [...new Set(list as PlatformName[])]
}

/**
 * The film's speech as subtitles: each line cut into pieces that fit two lines of the frame (speech_chunks.ts),
 * shown while they are said, the word being said stressed as `emphasis` says. Their size and height go by the
 * frame's shape, they stand in the middle the platforms leave free, their last line on one height, so a piece
 * of one line and a piece of two keep their bottom where the eye found it, and a line holds no more letters
 * than a reader takes in at once however wide the frame.
 */
function planSubtitles (speech: FilmSpeech[], style: SubtitleStyle, width: number, height: number, duration: number, platforms: PlatformName[], notes: PlanNote[]): FilmCaption[] {
  const short = Math.min(width, height)
  const upright = uprightness(width, height)
  const size = style.size ?? SUBTITLE_WIDE_SIZE + (SUBTITLE_SIZE - SUBTITLE_WIDE_SIZE) * upright
  const free = freeMiddle(platforms, width, height)
  const margin = CAPTION_KEEP_MARGIN * short
  // A line keeps inside the frame's margins, and clear of the buttons beside the middle
  const room = width - 2 * margin
  const share = style.width ?? clamp(Math.min(room, width * (1 - 2 * free.side)) / room, 0.1, 1)
  const font = faceFor(speech.map(line => line.text).join(' '), style.font, 'subtitles', notes, true)
  const letter = LETTER_WIDTH[font] * (style.uppercase ? CAPITALS : 1)
  const chars = style.chars ?? clamp(Math.floor(room * share / (size * short * letter)), 8, SUBTITLE_MEASURE)
  const bottom = 1 - margin / height
  const own = bottom + (SUBTITLE_UPRIGHT_BOTTOM - bottom) * upright
  const at = style.at ?? [0.5, platforms.length > 0 ? Math.min(own, free.bottom - SUBTITLE_CLEARANCE) : own]
  const cut: SubtitleChunk[] = []
  for (const line of speech) {
    const pieces = chunkSpeech(line.words, { chars, lines: style.lines })
    line.subtitles = pieces.length
    cut.push(...pieces)
  }
  const timed = timeChunks(cut, CHUNK_TIMING)
  // A piece shown for less than its letters take to read: the voice outpaces its words, which the plan says
  // once, with the fastest
  const fast = timed.map(chunk => ({ chunk, pace: Array.from(chunk.lines.join('')).length / Math.max(chunk.to - chunk.from, 0.01) })).filter(entry => entry.pace > SUBTITLE_PACE)
  if (fast.length > 0) {
    const worst = fast.reduce((most, entry) => entry.pace > most.pace ? entry : most)
    notes.push(note('subtitles', 'subtitles', `subtitles: ${fast.length} of ${timed.length} ask more than ${SUBTITLE_PACE} letters a second of a reader, the fastest "${worst.chunk.lines.join(' ').slice(0, 32)}" at ${seconds(worst.chunk.from)} s ` +
      `(${worst.pace.toFixed(0)}): the voice outpaces its words; a pause after the line, or fewer words in it, gives them time`))
  }
  return timed.map(chunk => {
    const lines = chunk.lines.map(line => style.uppercase ? line.toUpperCase() : line)
    // A caption shows through its last second, and the next piece may start on it: this one gives it up
    const to = Math.min(chunk.to, duration) - 1e-4
    const from = Math.min(chunk.from, to - 0.01)
    return {
      text: lines.join('\n'),
      lines: lines.map(line => [{ text: line, shift: 0, accent: false, value: null }]),
      from,
      to,
      at,
      angle: 0,
      size,
      color: style.color,
      font,
      fade: 0,
      accent: style.accent,
      align: null,
      anchor: null,
      width: share,
      plate: style.plate,
      weight: style.weight,
      italic: false,
      reveal: null,
      revealOver: 0.05,
      values: {},
      radius: null,
      opacity: 1,
      revealAt: null,
      spoken: chunk.words.map(word => [Math.max(0, word.start - from), Math.max(0, word.end - from)] as const),
      emphasis: style.emphasis,
      emphasisOver: style.emphasisOver,
      emphasisAt: null,
      subtitle: true
    }
  })
}

function readGraphics (source: unknown, length: FilmLength, notes: PlanNote[], attempt: Attempt, name = 'graphics'): FilmGraphic[] {
  const { duration } = length
  if (source === undefined) return []
  if (!Array.isArray(source)) fail('graphics take an array: [{ kind, from, to, ... }]')
  return source.flatMap((entry, index) => attempt<FilmGraphic[]>(() => {
    const where = `${name}[${index}]`
    if (!isObject(entry)) fail(`${where} is not an object`)
    const kind = String(entry.kind) as GraphicKind
    if (!GRAPHIC_KINDS.includes(kind)) fail(`${where}.kind takes one of: ${GRAPHIC_KINDS.join(', ')}; got ${JSON.stringify(entry.kind)}`)
    // A picture's "width" is how wide it is drawn; every other kind's is its stroke
    takeKnown(entry, [...GRAPHIC_COMMON, ...GRAPHIC_KEYS[kind]], `${where}.`, attempt)
    const from = clamp(asNumber(`${where}.from`, entry.from ?? 0), 0, duration)
    const to = clamp(asNumber(`${where}.to`, entry.to ?? duration), 0, duration)
    if (to <= from) fail(`${where}: to (${to}) must be later than from (${from})`)

    const values = readValues(where, entry.values, length)
    const number = (key: string, fallback: number, source: unknown = entry[key]) => source === undefined ? fallback : readNumber(`${where}.${key}`, source, values)
    const place = (key: string) => {
      if (entry[key] === undefined) fail(`${where}.${key} takes a place: ${PLACE_FORMS}`)
      return readPlace(`${where}.${key}`, entry[key], values)
    }
    const colorOf = (key: string, value: unknown, fallback: string) => {
      const color = value === undefined ? fallback : String(value)
      if (!/^#[0-9a-f]{6}$/i.test(color)) fail(`${where}.${key} takes '#rrggbb'`)
      return color
    }
    const pair = (key: string, source: unknown, what: string) => {
      if (!Array.isArray(source) || source.length !== 2) fail(`${where}.${key} takes ${what}`)
      return [asNumber(`${where}.${key}[0]`, source[0]), asNumber(`${where}.${key}[1]`, source[1])] as const
    }
    // Where an open stroke carries heads: true is its end
    const readArrow = (): FilmGraphic['arrow'] => {
      if (entry.arrow === undefined || entry.arrow === false) return null
      const arrow = entry.arrow === true ? 'end' : String(entry.arrow)
      if (!(GRAPHIC_ARROWS as readonly string[]).includes(arrow)) fail(`${where}.arrow takes one of: ${GRAPHIC_ARROWS.join(', ')}`)
      return arrow as FilmGraphic['arrow']
    }

    let dash: FilmGraphic['dash'] = null
    if (entry.dash === true) dash = GRAPHIC_DASH
    else if (entry.dash !== undefined && entry.dash !== false) {
      const [on, off] = pair('dash', entry.dash, 'true or [dash, gap] in shares of the frame\'s short side')
      dash = [clamp(on, 0.0005, 0.5), clamp(off, 0.0005, 0.5)]
    }
    const color = colorOf('color', entry.color, '#ffffff')
    const graphic: FilmGraphic = {
      kind,
      from,
      to,
      fade: clamp(entry.fade === undefined ? CAPTION_FADE : asNumber(`${where}.fade`, entry.fade), 0, (to - from) / 2),
      color,
      opacity: number('opacity', 1),
      width: PICTURE_KINDS.includes(kind) ? 0 : clamp(entry.width === undefined ? GRAPHIC_WIDTH : asNumber(`${where}.width`, entry.width), 0, 0.1),
      dash,
      glow: number('glow', 0),
      fill: entry.fill === undefined ? null : colorOf('fill', entry.fill, ''),
      fillOpacity: number('fillOpacity', 1),
      fillTo: entry.fillTo === undefined ? null : colorOf('fillTo', entry.fillTo, ''),
      fillAt: [0, 0],
      values,
      draw: clamp(entry.draw === undefined ? 0 : asNumber(`${where}.draw`, entry.draw), 0, to - from),
      points: [],
      smooth: entry.smooth === undefined ? false : asBoolean(`${where}.smooth`, entry.smooth),
      close: entry.close === undefined ? false : asBoolean(`${where}.close`, entry.close),
      arrow: null,
      center: null,
      radius: 1,
      radiusY: null,
      seen: null,
      least: 0,
      told: `${where} (${kind})`,
      arc: null,
      turn: 0,
      size: [1, 1],
      round: 0,
      box: [0, 0, 1, 1],
      xRange: [0, 1],
      yRange: [0, 1],
      series: [],
      xLabel: null,
      yLabel: null,
      labelSize: 0.022,
      plate: 0,
      upTo: null,
      marker: null,
      src: '',
      imageWidth: 1,
      grid: [1, 1],
      frame: 0,
      face: [0, 0],
      light: [0, 0],
      night: 0,
      lights: '',
      near: [],
      orbit: null,
      clouds: null,
      sea: null,
      photo: null,
      air: 0,
      ozone: 1,
      exposure: 0,
      white: SUN_KELVIN,
      contrast: 1,
      saturation: 1,
      clear: 0,
      parallax: 0,
      body: 'cube',
      middle: [0, 0, 0],
      reach: 0.4,
      spin: [0, 0, 0],
      pace: 1,
      pieces: BODY_PIECES,
      lens: 1,
      redshift: 1
    }

    if (entry.seen !== undefined) {
      const seen = entry.seen
      if (!Array.isArray(seen) || seen.length < 2 || seen.length > 3) fail(`${where}.seen takes [smallest, largest] in shares of the frame's short side, and a length to measure by third (in its place's unit) when it is not the shape's own`)
      const lo = Math.max(asNumber(`${where}.seen[0]`, seen[0]), 0)
      const hi = asNumber(`${where}.seen[1]`, seen[1])
      if (!(hi > lo)) fail(`${where}.seen: the largest (${hi}) must be more than the smallest (${lo})`)
      if (kind === 'plot') fail(`${where}.seen: a plot stands in its own axes, with no place on the scene to measure a size at`)
      if (seen.length === 2 && kind === 'line') fail(`${where}.seen: a line has no size of its own; give the length it is measured by third`)
      graphic.seen = [lo, hi, seen.length === 3 ? readNumber(`${where}.seen[2]`, seen[2], values) : null]
    }
    if (entry.least !== undefined) graphic.least = clamp(asNumber(`${where}.least`, entry.least), 0, 0.5)
    if (kind === 'line') {
      if (!Array.isArray(entry.points) || entry.points.length < 2) fail(`${where}.points takes two or more places: ${PLACE_FORMS}`)
      graphic.points = entry.points.map((point, at) => readPlace(`${where}.points[${at}]`, point, values))
      graphic.arrow = readArrow()
    } else if (kind === 'circle') {
      graphic.center = place('center')
      if (entry.radius === undefined) fail(`${where}.radius takes a number, or the name of a value such as "einsteinRadius"`)
      graphic.radius = number('radius', 1)
      if (entry.radiusY !== undefined) graphic.radiusY = number('radiusY', 1)
      if (entry.arc !== undefined) {
        if (!Array.isArray(entry.arc) || entry.arc.length !== 2) fail(`${where}.arc takes [from, to] in degrees, 0 to the right and 90 up`)
        graphic.arc = [number('arc[0]', 0, entry.arc[0]), number('arc[1]', 360, entry.arc[1])]
      }
      if (entry.turn !== undefined) graphic.turn = number('turn', 0)
      graphic.arrow = readArrow()
      if (entry.fillAt !== undefined) {
        if (!Array.isArray(entry.fillAt) || entry.fillAt.length !== 2) fail(`${where}.fillAt takes [dx, dy] in shares of the radius, x to the right and y up`)
        graphic.fillAt = [number('fillAt[0]', 0, entry.fillAt[0]), number('fillAt[1]', 0, entry.fillAt[1])]
      }
    } else if (kind === 'rect') {
      graphic.center = place('center')
      if (!Array.isArray(entry.size) || entry.size.length !== 2) fail(`${where}.size takes [width, height]`)
      graphic.size = [number('size[0]', 1, entry.size[0]), number('size[1]', 1, entry.size[1])]
      graphic.round = number('round', 0)
    } else if (kind === 'image') {
      if (typeof entry.src !== 'string' || entry.src.trim() === '') fail(`${where}.src takes where the picture is read from: a URL, a data URL, or through the film server a path on its machine`)
      graphic.src = entry.src.trim()
      graphic.center = place('center')
      graphic.imageWidth = number('width', 0.3)
      if (entry.grid !== undefined) {
        const what = '[across, down]: how many frames lie across the picture and down it, whole numbers from 1'
        const [across, down] = pair('grid', entry.grid, what)
        if (![across, down].every(count => Number.isInteger(count) && count >= 1)) fail(`${where}.grid takes ${what}`)
        graphic.grid = [across, down]
      }
      if (entry.frame !== undefined && graphic.grid[0] * graphic.grid[1] === 1) fail(`${where}.frame picks one of the frames of a picture that holds several: say how they lie, "grid": [across, down]`)
      graphic.frame = number('frame', 0)
    } else if (kind === 'body') {
      for (const key of BODY_REFUSED) if (entry[key] !== undefined) fail(`${where}.${key}: a body takes no ${key}, which is a stroke's; it is lit by its own faces (${BODY_REFUSED.join(', ')} are refused)`)
      if (!(BODY_SHAPES as readonly string[]).includes(String(entry.shape))) fail(`${where}.shape takes one of: ${BODY_SHAPES.join(', ')}`)
      graphic.body = String(entry.shape) as BodyShape
      const three = (key: string, what: string, fallback: readonly [number, number, number]) => {
        const source = entry[key]
        if (source === undefined) return fallback
        if (!Array.isArray(source) || source.length !== 3) fail(`${where}.${key} takes ${what}`)
        return [0, 1, 2].map(k => asNumber(`${where}.${key}[${k}]`, source[k])) as unknown as readonly [number, number, number]
      }
      if (entry.middle === undefined) fail(`${where}.middle takes [x, y, z]: where the body's middle starts in the space round the hole, in its radii (x, y as a sheet place's, z up off its equator)`)
      graphic.middle = three('middle', '[x, y, z] in the hole\'s radii', [0, 0, 0])
      if (!(Math.hypot(...graphic.middle) > 1)) fail(`${where}.middle: the body's middle must start outside the shadow, more than 1 radius from the hole's middle`)
      graphic.reach = clamp(entry.reach === undefined ? 0.4 : asNumber(`${where}.reach`, entry.reach), 0.01, 50)
      graphic.spin = three('spin', '[across, along, up] in degrees', [0, 0, 0])
      graphic.pace = clamp(entry.pace === undefined ? 1 : asNumber(`${where}.pace`, entry.pace), 0, 1000)
      graphic.pieces = Math.round(clamp(entry.pieces === undefined ? BODY_PIECES : asNumber(`${where}.pieces`, entry.pieces), 1, MAX_PIECES))
      graphic.lens = clamp(entry.lens === undefined ? 1 : asNumber(`${where}.lens`, entry.lens), 0, 1)
      graphic.redshift = clamp(entry.redshift === undefined ? 1 : asNumber(`${where}.redshift`, entry.redshift), 0, 4)
    } else if (kind === 'globe') {
      for (const key of GLOBE_REFUSED) if (entry[key] !== undefined) fail(`${where}.${key}: a globe takes no ${key}; the light at its edge is its air's ("air": 1 is the Earth's)`)
      if (typeof entry.src !== 'string' || entry.src.trim() === '') fail(`${where}.src takes the globe's map: an equirectangular picture, longitude -180..180 left to right and latitude 90..-90 top to bottom`)
      graphic.src = entry.src.trim()
      const orbit = entry.orbit
      if (orbit !== undefined && !isObject(orbit)) fail(`${where}.orbit takes { "height": km, "angle": degrees, "look": [down, heading], "sun": [azimuth, height] }`)
      if (orbit) for (const key of ORBIT_REFUSED) if (entry[key] !== undefined) fail(`${where}.${key}: a globe seen from an orbit takes no ${key}; its "orbit" says how high it is seen from and where its sun stands`)
      graphic.center = orbit && entry.center === undefined ? readPlace(`${where}.center`, [0.5, 0.5], values) : place('center')
      graphic.imageWidth = number('width', 0.3)
      const twoNumbers = (key: string, what: string, fallback: readonly [number, number]) => {
        const two = entry[key]
        if (two === undefined) return fallback
        if (!Array.isArray(two) || two.length !== 2) fail(`${where}.${key} takes ${what}`)
        return [number(`${key}[0]`, fallback[0], two[0]), number(`${key}[1]`, fallback[1], two[1])] as const
      }
      graphic.face = twoNumbers('face', '[north, east] in degrees: the place of the world that faces the camera', [0, 0])
      graphic.light = twoNumbers('light', '[dx, dy] in shares of the radius: where the sun stands over the ball', GLOBE_LIGHT)
      if (entry.turn !== undefined) graphic.turn = number('turn', 0)
      graphic.night = number('night', GLOBE_NIGHT)
      if (entry.lights !== undefined) {
        if (typeof entry.lights !== 'string' || entry.lights.trim() === '') fail(`${where}.lights takes the map of the globe's lights by night, laid as its src is`)
        graphic.lights = entry.lights.trim()
      }
      // A picture of a piece of the world, and its sides
      const pieceOf = (key: string, what: string, given = entry[key]): { from: Record<string, unknown>, src: string, box: GlobeBox } | null => {
        if (given === undefined) return null
        const from = isObject(given) ? given : {}
        const { src, box } = from
        if (typeof src !== 'string' || src.trim() === '' || !Array.isArray(box) || box.length !== 4) fail(`${where}.${key} takes { ${what}, "box": [west, south, east, north] } in degrees`)
        const [west, south, east, north] = box.map((side, at) => asNumber(`${where}.${key}.box[${at}]`, side))
        if (!(west >= -180 && east <= 180 && west < east && south >= -90 && north <= 90 && south < north)) fail(`${where}.${key}.box: west to east within -180..180, south to north within -90..90`)
        return { from, src: src.trim(), box: [west, south, east, north] }
      }
      const nears = entry.near === undefined ? [] : Array.isArray(entry.near) ? entry.near : [entry.near]
      if (nears.length > NEAR_MOST) fail(`${where}.near takes ${NEAR_MOST} pieces at most, the finer inside the wider and after it`)
      graphic.near = nears.map((given, at) => {
        const key = Array.isArray(entry.near) ? `near[${at}]` : 'near'
        const finer = pieceOf(key, '"src": a finer map of a piece of the world', given ?? {})
        if (!finer) fail(`${where}.${key} takes a finer map of a piece of the world`)
        takeKnown(finer.from, ['src', 'box', 'water'], `${where}.${key}.`, attempt)
        const { water } = finer.from
        if (water !== undefined && (typeof water !== 'string' || water.trim() === '')) fail(`${where}.${key}.water takes the map of the piece's water, red where there is any`)
        return { src: finer.src, water: water?.trim() ?? '', box: finer.box }
      })
      if (orbit) {
        takeKnown(orbit, ['height', 'angle', 'falloff', 'look', 'sun'], `${where}.orbit.`, attempt)
        const both = (key: 'look' | 'sun', what: string, fallback: readonly [number, number]) => {
          const two = orbit[key]
          if (two === undefined) return fallback
          if (!Array.isArray(two) || two.length !== 2) fail(`${where}.orbit.${key} takes ${what}`)
          return [number(`orbit.${key}[0]`, 0, two[0]), number(`orbit.${key}[1]`, 0, two[1])] as const
        }
        graphic.orbit = {
          height: number('orbit.height', STATION_KM, orbit.height),
          angle: number('orbit.angle', ORBIT_ANGLE, orbit.angle),
          falloff: number('orbit.falloff', 1, orbit.falloff),
          look: both('look', '[down, heading]: degrees under the level, and the compass\'s direction (0 north, 90 east)', ORBIT_LOOK),
          sun: both('sun', '[azimuth, height]: the compass\'s direction and the degrees over the horizon, at the ground under the camera', ORBIT_SUN)
        }
      }
      const clouds = pieceOf('clouds', '"src": how thick the clouds are to light, "heights": how high they stand')
      if (clouds) {
        takeKnown(clouds.from, ['src', 'heights', 'box', 'detail', 'fine'], `${where}.clouds.`, attempt)
        const { heights } = clouds.from
        if (typeof heights !== 'string' || heights.trim() === '') fail(`${where}.clouds.heights takes the map of the clouds' heights: red the high ones' even tops, green their feet, blue the low ones' even tops, a full colour 16 kilometres`)
        graphic.clouds = { src: clouds.src, heights: heights.trim(), box: clouds.box, detail: number('clouds.detail', 1, clouds.from.detail), fine: number('clouds.fine', 1, clouds.from.fine) }
      }
      const sea = pieceOf('sea', '"src": the map of the water, red where it is, green the share of the wind there, "wind": metres a second')
      if (sea) {
        takeKnown(sea.from, ['src', 'box', 'wind'], `${where}.sea.`, attempt)
        graphic.sea = { src: sea.src, box: sea.box, wind: number('sea.wind', SEA_WIND, sea.from.wind) }
      }
      if (entry.photo !== undefined) {
        const photo = isObject(entry.photo) ? entry.photo : {}
        const { src } = photo
        if (typeof src !== 'string' || src.trim() === '') fail(`${where}.photo takes { "src": what a photograph tells over the model's light, "face": [north, east], "height", "angle", "look": [down, heading], "turn", "share" }`)
        if (graphic.lights && entry.sea !== undefined) fail(`${where}: a globe takes "photo" beside its "lights" or its "sea", not both: leave one of the three out`)
        takeKnown(photo, ['src', 'face', 'height', 'angle', 'look', 'turn', 'share'], `${where}.photo.`, attempt)
        const [latitude, longitude] = pair('photo.face', photo.face, '[north, east] in degrees: the place it was taken over')
        const [down, heading] = pair('photo.look', photo.look, '[down, heading]: degrees under the level, and the compass\'s direction')
        const plain = (key: 'height' | 'angle' | 'turn', fallback?: number) => photo[key] === undefined && fallback !== undefined ? fallback : asNumber(`${where}.photo.${key}`, photo[key])
        graphic.photo = { src: src.trim(), latitude, longitude, down, heading, height: plain('height'), angle: plain('angle'), turn: plain('turn', 0), share: number('photo.share', 1, photo.share) }
      }
      graphic.air = number('air', GLOBE_AIR)
      graphic.ozone = number('ozone', 1)
      graphic.exposure = number('exposure', 0)
      graphic.white = number('white', SUN_KELVIN)
      graphic.contrast = number('contrast', 1)
      graphic.saturation = number('saturation', 1)
      graphic.clear = number('clear', 0)
      graphic.parallax = entry.parallax === undefined ? GLOBE_PARALLAX : inRange(`${where}.parallax`, entry.parallax, -MAX_PARALLAX, MAX_PARALLAX, notes)
    } else {
      const box = entry.box
      if (!Array.isArray(box) || box.length !== 4) fail(`${where}.box takes [left, top, width, height] in shares of the frame, e.g. [0.62, 0.12, 0.3, 0.3]`)
      const side = (at: number, min: number) => clamp(asNumber(`${where}.box[${at}]`, box[at]), min, 1)
      graphic.box = [side(0, 0), side(1, 0), side(2, 0.05), side(3, 0.05)]
      const range = (key: 'x' | 'y') => {
        if (entry[key] === undefined) fail(`${where}.${key} takes [min, max]: the numbers the plot's ${key === 'x' ? 'left and right' : 'bottom and top'} stand for`)
        const [min, max] = pair(key, entry[key], '[min, max]')
        if (max === min) fail(`${where}.${key}: min and max are the same number`)
        return [min, max] as const
      }
      graphic.xRange = range('x')
      graphic.yRange = range('y')
      const pointsOf = (key: string, source: unknown) => {
        if (!Array.isArray(source) || source.length < 2) fail(`${where}.${key} takes two or more points [x, y] in the plot's own numbers`)
        return source.map((point, at) => pair(`${key}[${at}]`, point, '[x, y]'))
      }
      if (entry.series !== undefined) {
        if (!Array.isArray(entry.series) || entry.series.length === 0) fail(`${where}.series takes an array: [{ points, color }]`)
        graphic.series = entry.series.map((one, at) => {
          if (!isObject(one)) fail(`${where}.series[${at}] is not an object`)
          takeKnown(one, ['points', 'color'], `${where}.series[${at}].`, attempt)
          return { points: pointsOf(`series[${at}].points`, one.points), color: colorOf(`series[${at}].color`, one.color, color) }
        })
      }
      if (entry.points !== undefined) graphic.series.unshift({ points: pointsOf('points', entry.points), color })
      if (graphic.series.length === 0) fail(`${where} takes "points": [[x, y], ...], or "series": [{ points, color }] for several curves`)
      const label = (key: string) => {
        const text = entry[key]
        if (text === undefined) return null
        if (typeof text !== 'string' || text.includes('\n')) fail(`${where}.${key} takes one line of words`)
        const line = parseCaption(text, `${where}.${key}`)[0]
        if (line.some(run => run.value)) fail(`${where}.${key}: a plot's label takes no #{number}; a caption beside the plot counts`)
        const strange = strangeLetters(captionLetters([line]))
        if (strange.length > 0) notes.push(note('face', `${where}.${key}`, `${where}.${key} has letters that none of the bundled faces hold (${strange.slice(0, 8).join(' ')}); they are drawn in the machine's own face, which differs between machines`))
        return line
      }
      graphic.xLabel = label('xLabel')
      graphic.yLabel = label('yLabel')
      graphic.labelSize = clamp(entry.labelSize === undefined ? 0.022 : asNumber(`${where}.labelSize`, entry.labelSize), 0.008, 0.1)
      graphic.plate = clamp(entry.plate === undefined ? 0 : asNumber(`${where}.plate`, entry.plate), 0, 1)
      if (entry.upTo !== undefined) graphic.upTo = number('upTo', 0)
      if (entry.marker !== undefined) graphic.marker = number('marker', 0)

      const [xMin, xMax] = [Math.min(...graphic.xRange), Math.max(...graphic.xRange)]
      const [yMin, yMax] = [Math.min(...graphic.yRange), Math.max(...graphic.yRange)]
      const inside = graphic.series.some(one => one.points.some(([x, y]) => x >= xMin && x <= xMax && y >= yMin && y <= yMax))
      if (!inside) notes.push(note('graphic', where, `${where}: none of the plot's points fall inside x ${graphic.xRange.join('..')} and y ${graphic.yRange.join('..')}, so its curve is not seen`))
    }
    return [graphic]
  }, []))
}

// The settings that turn a zoomed-in camera, which do nothing at a zoom of 1
const CAMERA_PAN = ['cameraX', 'cameraY', 'cameraPair'] as const

// Any of these above 0 lays the space sheet, by which a place on it or in the space round the hole is found
const LAYS_SHEET = ['gridSheet', 'gridRide', 'gridFrontPhotons', 'gridBeams', 'lightPath', 'lightPathStraight', 'spinAxisLine', 'dragRings', 'fieldLines', 'neutronLoopLight'] as const

// The settings a film sets or moves that change nothing in it: each one's gate or mode (setting_gates.ts),
// read at every second the film's tracks (and its "powers", a few times a second) could open one at, with
// the moves of the film applied there. A key's second and the middle between two keys are where a track can
// first stand open and where it stays shut, a switch flipping at its key
function inertInFilm (plan: FilmPlan, own: Patch): Inert[] {
  const settingTracks = plan.tracks.filter(track => track.target === 'settings')
  const written = [...new Set([...Object.keys(own), ...settingTracks.map(track => track.key)])].filter(key => needsOf(key).length > 0)
  if (written.length === 0) return []
  const opening = new Set(written.flatMap(key => [...gateKeysOf(key)]))
  const times = new Set([0, plan.duration])
  for (const track of settingTracks) {
    if (!opening.has(track.key)) continue
    track.times.forEach((time, index) => {
      times.add(time)
      if (index > 0) times.add((time + track.times[index - 1]) / 2)
    })
  }
  if (plan.powers) for (let time = 0; time < plan.duration; time += POWERS_LOOK) times.add(time)
  const moments = [...times].filter(time => time >= 0 && time <= plan.duration).sort((a, b) => a - b).map(time => {
    const at = { ...plan, settings: { ...plan.settings } }
    applyTracks(at, time)
    const state = at.settings as unknown as Record<string, unknown>
    return (key: string) => state[key]
  })
  return inertThroughout(written, moments)
}

// The spring of the page's hole, where the film sets it or moves it
const springInFilm = (tracks: FilmTrack[], own: Patch): Inert[] =>
  HOLE_SPRING.filter(key => key in own || tracks.some(track => track.key === key)).map(key => ({
    key, because: 'is the spring of the page\'s hole, and a film\'s stands at blackHoleX and blackHoleY in every frame'
  }))

// How often a film's "powers" is read for a gate it opens, in seconds
const POWERS_LOOK = 0.25

const inertMessage = ({ key, because }: Inert) =>
  `${key} changes nothing in this film: it ${because}${HOLE_SPRING.includes(key) ? '; the hole moves as their keys do' : `, and that stays shut at every second of it; open it in settings or on a track to use ${key}`}`

// A track that leaps between two keys a moment apart while the keys round them barely move: a value that
// falls back carried on the track (a sawtooth from drive, which bakes 60 keys a second). Every frame drawn
// between those two keys, which the live page draws at any time, shows the value on its way back, a pulse the
// eye reads as a fake. A hold key is a step meant and is left alone
const JUMP_SPAN = 0.05

// The lowest and highest of a track's values, in a loop: a spread into Math.min overflows the engine's
// limit on arguments for a track baked over an hour
function extent (values: readonly number[]): [number, number] {
  let lowest = Infinity
  let highest = -Infinity
  for (const value of values) {
    if (value < lowest) lowest = value
    if (value > highest) highest = value
  }
  return [lowest, highest]
}

function noteJumps (tracks: FilmTrack[], notes: PlanNote[]) {
  for (const track of tracks) {
    if (track.toggle || track.color || track.values.length < 4) continue
    const { times, values, eases } = track
    const [lowest, highest] = extent(values)
    const range = highest - lowest
    if (!(range > 0)) continue
    const jumps: number[] = []
    for (let k = 1; k < values.length; k++) {
      const step = Math.abs(values[k] - values[k - 1])
      // Two keys at one second have no frame between them: an angle over its seam, a loop's leap (roundKeys)
      if (eases[k] === 'hold' || times[k] === times[k - 1] || times[k] - times[k - 1] > JUMP_SPAN || step < 0.25 * range) continue
      const before = k > 1 ? Math.abs(values[k - 1] - values[k - 2]) : 0
      const after = k < values.length - 1 ? Math.abs(values[k + 1] - values[k]) : 0
      if (before < 0.1 * step && after < 0.1 * step) jumps.push(k)
    }
    if (jumps.length === 0) continue
    const k = jumps[0]
    const more = jumps.length > 1 ? `, and ${jumps.length - 1} more time${jumps.length > 2 ? 's' : ''}` : ''
    notes.push(note('jump', track.key, `${track.key} leaps from ${+values[k - 1].toFixed(3)} to ${+values[k].toFixed(3)} between ${seconds(times[k - 1])} and ${seconds(times[k])} s${more}: ` +
      'a frame drawn between those two keys (the live page draws at any time) shows the way between them; a value that falls back is ' +
      'one that only rises folded by the scene (gridSkyZoom), a step meant is a hold key, and a change while nothing shows it glides'))
  }
}

// A repeating track whose round ends on another value than it starts with leaps back once a round. A switch
// is left alone: a blink is a step meant
function noteRounds (tracks: [string, FilmTrack][], notes: PlanNote[]) {
  for (const [name, track] of tracks) {
    if (track.every === undefined || track.toggle) continue
    const last = track.times.length - 1
    const begins = trackValue(track, track.times[last] - track.every)
    const ends = track.values[last]
    if (Math.abs(begins - ends) <= 1e-6 * Math.max(1, Math.abs(begins), Math.abs(ends))) continue
    const word = (value: number) => track.color ? '#' + Math.round(value).toString(16).padStart(6, '0') : String(+value.toFixed(3))
    notes.push(note('round', name, `${name} repeats every ${seconds(track.every)} s, and its round ends at ${word(ends)} where it starts at ${word(begins)}: it leaps once a round, ` +
      `first at ${seconds(track.times[last])} s; end the round on the value it starts with`))
  }
}

// What a calm film leaves out (`calm`, for a meditation): every flash and shake, steps of the light and cuts
// of the camera. The clocks that flash, blast or shake the frame once they run: a star exploding, the star
// before it, a horizon struck
export const CALM_REFUSED_KEYS = ['blast', 'star', 'ringing'] as const
// The numbers that set how much light the frame holds, chosen by hand from the registries: the field's own
// light, the sky, the photon ring, the flows, the grids' light, the bloom, the grade, and the blast's and the
// title's light. A key added here must be a slider (the audit holds it); a switch that turns a lit thing on or off is a step the eye sees too, and is the author's
export const CALM_LIGHT_KEYS = [
  'baseBrightness', 'lightEnergy', 'pulseIntensity',
  'starsBrightness', 'nebula', 'cosmicWeb', 'plasma',
  'ringBrightness', 'ringGlow', 'ringBase',
  'flowA', 'flowB', 'flowC',
  'gridSheet', 'gridSky', 'gridLattice', 'gridFront',
  'bloom', 'bloomThreshold', 'gradeExposure', 'gradeContrast',
  'exposureDip', 'cameraFallExposure', 'starPeakGlow', 'titleGlow', 'titleFlash'
]
// The camera's keys a jump of which in one step of the scene is a cut, by the threshold the scene cuts at:
// its turns in degrees against Cut at Turn (radians), its zoom against Cut at Zoom. Its moves and pans are
// cut by Cut at Move in pixels of the screen, which the plan does not know: a step of one of them in one
// step of the scene is taken for a cut unless Cut at Move is at its top, where nothing cuts
const CALM_TURN_KEYS = ['cameraYaw', 'cameraPitch', 'cameraRoll', 'cameraLookYaw', 'cameraLookPitch', 'cameraFallLook', 'cameraFallTurn']
const CALM_SHIFT_KEYS = ['cameraMoveRight', 'cameraMoveUp', 'cameraMoveIn', 'cameraX', 'cameraY', 'cameraPair']
// The hole's place, a step of which carries it across the frame at once
const CALM_PLACE_KEYS = ['blackHoleX', 'blackHoleY']

// Where a track steps: a hold key that changes the value, or a change within less than `span` seconds that
// is a large part of the track's whole way (a baked path is a run of small changes, not a step)
function trackSteps (track: FilmTrack, span: number) {
  const { times, values, eases } = track
  const [lowest, highest] = extent(values)
  const steps: number[] = []
  for (let k = 1; k < values.length; k++) {
    if (values[k] === values[k - 1]) continue
    if (eases[k] === 'hold' || (times[k] - times[k - 1] < span && Math.abs(values[k] - values[k - 1]) > 0.1 * (highest - lowest))) steps.push(k)
  }
  return steps
}

function noteCalm (plan: FilmPlan, notes: PlanNote[]) {
  const where = (track: FilmTrack, steps: number[], what: string) => {
    const k = steps[0]
    const word = (value: number) => String(+value.toFixed(3))
    const more = steps.length > 1 ? `, and ${steps.length - 1} more time${steps.length > 2 ? 's' : ''}` : ''
    return `calm: ${track.key} steps from ${word(track.values[k - 1])} to ${word(track.values[k])} at ${seconds(track.times[k])} s${more}: ${what}`
  }
  const settings = plan.settings as unknown as Record<string, number | boolean>
  for (const key of CALM_REFUSED_KEYS) {
    const track = plan.tracks.find(entry => entry.key === key)
    const from = Number(settings[key]) > 0 ? 0 : track ? track.times[track.values.findIndex(value => value > 0)] ?? -1 : -1
    if (from < 0) continue
    notes.push(note('calm', key, `calm: ${key} is above 0 from ${seconds(Math.max(from, 0))} s, and it ${key === 'ringing' ? 'wobbles the shadow and flickers the ring' : 'is a star exploding, which flashes and shakes the frame'}; a calm film leaves it at 0`))
  }
  const frame = 1 / plan.fps
  for (const track of plan.tracks) {
    if (track.toggle || track.color || !CALM_LIGHT_KEYS.includes(track.key)) continue
    const steps = trackSteps(track, frame)
    if (steps.length > 0) notes.push(note('calm', track.key, where(track, steps, 'a calm film changes its light gradually; give the key an ease and seconds')))
  }
  if (plan.fade) {
    const steps = trackSteps(plan.fade, frame)
    if (steps.length > 0) notes.push(note('calm', 'fade', where(plan.fade, steps, 'a calm film fades over seconds; give the key an ease and seconds')))
  }

  // The camera, step by step as the renderer moves it (film_render.ts): about 60 steps a second
  const perFrame = Math.max(1, Math.round(60 / plan.fps))
  const step = 1 / (plan.fps * perFrame)
  const count = plan.frames * perFrame
  const valueOf = (key: string) => {
    const track = plan.tracks.find(entry => entry.key === key && entry.target === 'settings')
    return (time: number) => track ? trackValue(track, time) : Number(settings[key])
  }
  for (const track of plan.tracks) {
    if (!CALM_PLACE_KEYS.includes(track.key)) continue
    const steps = trackSteps(track, step)
    if (steps.length > 0) notes.push(note('calm', track.key, where(track, steps, 'the hole is there in the next frame, a cut; a calm film moves it over seconds')))
  }
  const cutZoom = valueOf('cameraCutZoom')
  const cutTurn = valueOf('cameraCutTurn')
  const shiftNever = SLIDERS.cameraCutShift.max
  const cutShift = valueOf('cameraCutShift')
  for (const track of plan.tracks) {
    if (track.target !== 'settings' || !CAMERA_KEYS.has(track.key)) continue
    const turn = CALM_TURN_KEYS.includes(track.key)
    if (!(turn || track.key === 'cameraZoom' || CALM_SHIFT_KEYS.includes(track.key))) continue
    const [lowest, highest] = extent(track.values)
    if (!(highest > lowest)) continue
    if (CALM_SHIFT_KEYS.includes(track.key)) {
      const steps = trackSteps(track, step).filter(k => cutShift(track.times[k]) < shiftNever)
      if (steps.length > 0) notes.push(note('calm', track.key, where(track, steps, 'the camera jumps in one step of the scene, a cut that starts the trails afresh; a calm film moves its camera over seconds')))
      continue
    }
    // A run of cutting steps (a move too fast throughout) is one cut, at its first step
    const cuts: number[] = []
    let lastCut = -Infinity
    let before = trackValue(track, 0)
    for (let index = 1; index <= count; index++) {
      const time = index * step
      const value = trackValue(track, time)
      let cut: boolean
      if (turn) {
        let turned = value - before
        if (['cameraYaw', 'cameraPitch', 'cameraFallLook', 'cameraFallTurn'].includes(track.key)) turned -= 360 * Math.round(turned / 360)
        cut = Math.abs(turned) * Math.PI / 180 > cutTurn(time)
      } else {
        cut = value > 0 && before > 0 && Math.max(value / before, before / value) > 1 + cutZoom(time)
      }
      if (cut) {
        if (time - lastCut > step * 1.5) cuts.push(time)
        lastCut = time
      }
      before = value
    }
    if (cuts.length === 0) continue
    const more = cuts.length > 1 ? `, and ${cuts.length - 1} more time${cuts.length > 2 ? 's' : ''}` : ''
    notes.push(note('calm', track.key, `calm: ${track.key} jumps at ${seconds(cuts[0])} s${more}, by more in one step of the scene than ${turn ? 'cameraCutTurn' : 'cameraCutZoom'} lets streak: ` +
      'a cut that starts the trails afresh; a calm film moves its camera over seconds'))
  }
}

const messageOf = (error: unknown) => error instanceof Error ? error.message : String(error)

/**
 * Checks a film and turns it into the plan the renderer plays. Everything it cannot read is told in one
 * error, each thing with its reason, so a film is put right in one go. A second hung on an event of the scene is found
 * first (settleEvents), so whoever reads the plan reads plain seconds.
 */
export function planFilm (source: unknown): FilmPlan {
  if (!isObject(source)) fail('A film is an object: { duration, fps, size, settings, tracks, captions }. See film.guide()')
  if (!namesEvents(source)) return readPlan(source, [])
  let settled: ReturnType<typeof settleEvents>
  let unread = false
  const read = (film: Patch) => {
    unread = true
    const plan = readPlan(film, [])
    unread = false
    return plan
  }
  try {
    settled = settleEvents(source, read)
  } catch (error) {
    // What hangs on no event is read all the same, so its mistakes are told too: with the event's, or in the stead of
    // those the run met of them
    try {
      readPlan(withoutHung(source), [])
    } catch (other) {
      fail(unread ? messageOf(other) : `${messageOf(error)}\n${messageOf(other)}`)
    }
    throw error
  }
  return readPlan(settled.film, settled.events)
}

// A film of plain seconds, `events` those it was written by
function readPlan (source: Patch, events: FilmEvent[]): FilmPlan {
  const problems: string[] = []
  const attempt: Attempt = (work, fallback) => {
    try {
      return work()
    } catch (error) {
      problems.push(error instanceof Error ? error.message : String(error))
      return fallback
    }
  }
  takeKnown(source, FILM_KEYS, '', attempt)
  const notes: PlanNote[] = []
  const clamped: Clamped[] = []

  const duration = attempt(() => inRange('duration', source.duration ?? 10, MIN_DURATION, MAX_DURATION, notes), 10)
  const fps = attempt(() => Math.round(inRange('fps', source.fps ?? 30, MIN_FPS, MAX_FPS, notes)), 30)
  const { width, height, scale } = attempt(() => readFrame(source, notes), { width: 1920, height: 1080, scale: 1 })
  const fitScreen = source.fitScreen === undefined ? false : attempt(() => asBoolean('fitScreen', source.fitScreen), false)
  const seed = attempt(() => source.seed === undefined ? 1 : Math.round(asNumber('seed', source.seed)), 1)

  // The scene's settings: the defaults, then a preset, and the film's own
  let settings = pickSimulationSettings(DEFAULT_PRESET.settings)

  attempt(() => {
    if (source.preset === undefined) return
    const preset = findPreset([...BUILT_IN_PRESETS, ...usePresetStore.getState().presets], String(source.preset))
    settings = pickSimulationSettings(preset.settings)
  }, undefined)
  attempt(() => {
    if (source.settings === undefined) return
    const { next, clamped: moved } = parseSettings(source.settings, SETTING_KEYS)
    Object.assign(settings, next)
    for (const each of moved) {
      clamped.push(each)
      notes.push(note(each.why, each.key, `settings.${each.key} ${each.asked} was moved onto its slider${each.why === 'range' ? '\'s range' : '\'s step'}: ${each.set}`))
    }
  }, undefined)
  // A film has no cursor to follow: the black hole rests at blackHoleX, blackHoleY, which tracks can move, and the
  // camera stands where its own settings put it
  Object.assign(settings, NO_CURSOR)

  const warmup = attempt(() => inRange('warmup', source.warmup ?? DEFAULT_WARMUP, 0, MAX_WARMUP, notes), DEFAULT_WARMUP)
  const settle = source.settle === undefined ? true : attempt(() => asBoolean('settle', source.settle), true)
  const loop = attempt(() => readLoop(source.loop, duration, fps, notes), 0)

  const frames = Math.max(1, Math.round(duration * fps))
  const length = { duration, fps }
  const speed = attempt(() => readPace('speed', source.speed, length, MAX_SPEED, 1, notes), null)
  const fade = attempt(() => readPace('fade', source.fade, length, 1, 0, notes), null)
  const shots = attempt(() => readShots(source.shots, duration, attempt), [])
  const tracks = attempt(() => readTracks(source.tracks, length, notes, attempt), [])
  // The title's face: Cyrillic goes to the one face that holds it, for every title the film shows
  const titleWords = [...(settings.title > 0 || tracks.some(track => track.key === 'title' && track.values.some(value => value > 0)) ? [settings.titleText] : []),
    ...tracks.filter(track => track.key === 'titleText').flatMap(track => track.words ?? [])]
  for (const [index, text] of titleWords.entries()) {
    const face = TITLE_FONT_KEYS[Math.round(settings.titleFont)] ?? TITLE_FONT_KEYS[0]
    const drawn = faceFor(text, face, index === 0 && text === settings.titleText ? 'settings.titleText' : 'tracks.titleText', notes)
    if (drawn !== face) settings.titleFont = TITLE_FONT_KEYS.indexOf(drawn)
  }
  // The journey through the powers of ten: its keys are the frame's size in metres, which glides as a camera does
  const powersSource = source.powers === undefined ? null : attempt(() => readPowers(source.powers), null)
  if (powersSource && powersSource.keys !== undefined) {
    attempt(() => {
      if (tracks.some(track => track.key === 'frameMetres')) fail('powers.keys and tracks.frameMetres are one track, the frame\'s size in metres: give it once')
      tracks.push(frameTrack('powers.keys', powersSource.keys, length, notes))
    }, undefined)
  }
  noteJumps(tracks, notes)
  // The loops of the sliders are tracks that repeat, but for what the film moves itself; the settings then hold none, so a
  // page that plays the film leads nothing twice. After the notes of jumps: a circle's seam is none
  const own = settings as unknown as Record<string, number>
  for (const loop of readLoops(settings.loops)) {
    const fault = tracks.some(track => track.key === loop.key) ? null : formulaFault(loop, own[loop.key])
    if (fault) notes.push(note('range', loop.key, `settings.loops: ${fault}`))
  }
  tracks.push(...loopTracks(settings.loops, own, key => tracks.some(track => track.key === key)))
  settings.loops = ''
  const inset = attempt(() => readInset(source.inset, { width, height }, length, notes, clamped, attempt), null)
  if (inset) noteJumps(inset.tracks, notes)
  const captions = attempt(() => readCaptions(source.captions, length, notes, attempt), [])
  const graphics = attempt(() => readGraphics(source.graphics, length, notes, attempt), [])
  // What "powers" draws and moves, planned with the frame's size as the film plays it
  const metresTrack = tracks.find(track => track.key === 'frameMetres' && track.target === 'settings')
  const powersParts = powersSource === null ? null : attempt(() => planPowers(powersSource, {
    duration, width, height, scale,
    metresAt: time => metresTrack ? trackValue(metresTrack, time) : settings.frameMetres,
    tracked: new Set(tracks.filter(track => track.target === 'settings' && track.key !== 'frameMetres').map(track => track.key)),
    set: new Set(isObject(source.settings) ? Object.keys(source.settings) : []),
    holeAt: [settings.blackHoleX, settings.blackHoleY],
    // What the film's own track, or its start, gives a setting at a second, as applyTracks writes it
    value: (key, time) => {
      const track = tracks.find(one => one.target === 'settings' && one.key === key)
      if (!track) return (settings as unknown as Record<string, unknown>)[key]
      const value = trackValue(track, time)
      return track.words ? trackText(track, time) : track.toggle ? value === 1 : track.color ? colorToCss(value) : value
    }
  }), null)
  const powersGraphics = powersParts ? attempt(() => readGraphics(powersParts.graphics, length, notes, attempt, 'powers.graphics'), []) : []
  const powersCaptions = powersParts ? attempt(() => readCaptions(powersParts.captions, length, notes, attempt), []) : []
  if (powersParts) {
    Object.assign(settings, powersParts.settings)
    notes.push(...powersParts.notes)
    powersGraphics.forEach((graphic, index) => { graphic.told = `${powersParts.names[index] ?? 'powers'} (${graphic.kind})` })
  }
  const platforms = attempt(() => readPlatforms(source.platforms), [])
  if (platforms.length > 0 && height < width * 1.5) {
    notes.push(note('platform', 'platforms', `platforms: ${platforms.map(name => PLATFORMS[name].name).join(', ')} lay their interface over an upright frame of 9:16, and this one is ${width}x${height}: ` +
      'they show it whole between bars, so their places are taken where they fall on it'))
  }
  const speech = attempt(() => readSpeech(source.speech, duration, notes, attempt), [])
  const subtitleStyle = attempt(() => readSubtitles(source.subtitles, attempt), null)
  // The subtitles are drawn last, over every other word of the film
  const subtitles = speech.length > 0 && subtitleStyle ? planSubtitles(speech, subtitleStyle, width, height, duration, platforms, notes) : []
  noteWording([...speech.map((line, index) => ({ where: `speech[${index}]`, text: line.text })), ...captions.map((caption, index) => ({ where: `captions[${index}]`, text: caption.text }))], notes)
  noteRounds([
    ...tracks.map(track => [`tracks.${track.key}`, track] as [string, FilmTrack]),
    ...(inset ? inset.tracks.map(track => [`inset.tracks.${track.key}`, track] as [string, FilmTrack]) : []),
    ...(speed ? [['speed', speed] as [string, FilmTrack]] : []),
    ...(fade ? [['fade', fade] as [string, FilmTrack]] : []),
    ...captions.flatMap((caption, index) => Object.values(caption.values).map(track => [`captions[${index}].values.${track.key}`, track] as [string, FilmTrack])),
    ...graphics.flatMap((graphic, index) => Object.values(graphic.values).map(track => [`graphics[${index}].values.${track.key}`, track] as [string, FilmTrack]))
  ], notes)
  const calm = source.calm === undefined ? false : attempt(() => asBoolean('calm', source.calm), false)

  if (problems.length === 1) fail(problems[0])
  if (problems.length > 1) fail(`${problems.length} things in this film cannot be read:\n${problems.map((problem, index) => `${index + 1}. ${problem}`).join('\n')}`)

  // The title's words are drawn when they are set, at the film's start and at each key of titleText, so a
  // track on what they are drawn from is read at those seconds alone
  const drawn = TITLE_DRAWN_KEYS.filter(key => tracks.some(track => track.key === key))
  if (drawn.length > 0) {
    notes.push(note('title', 'titleText', `${drawn.join(', ')}: the title's words are drawn when they are set, at the film's start and at each key of titleText, so a track on ` +
      `${drawn.length > 1 ? 'these' : 'this one'} is read at those seconds alone; give ${drawn.length > 1 ? 'them' : 'it'} a hold key where the words change`))
  }
  const ownSettings = isObject(source.settings) ? source.settings : {}
  // A track holds its first key's value from the film's first frame (trackValue), so what "settings" gives
  // the same key is never shown: a film that writes another value there, meaning to open on it, is told
  for (const track of tracks) {
    if (track.target !== 'settings' || !(track.key in ownSettings) || !(track.times[0] > 0)) continue
    const start = (settings as unknown as Record<string, unknown>)[track.key]
    const first = track.words ? track.words[track.values[0]] : track.toggle && !track.choice ? track.values[0] === 1 : track.color ? colorToCss(track.values[0]) : track.values[0]
    const same = typeof start === 'number' && typeof first === 'number'
      ? Math.abs(start - first) <= (SLIDERS[track.key]?.step ?? 1) / 2
      : start === first
    if (!same) {
      notes.push(note('never-shown', track.key, `settings.${track.key} is never shown: tracks.${track.key} holds its first key's value from the film's first frame, ` +
        `and that key, at ${track.times[0]} s, is another value; give the track a key at second 0 with the value the film opens on`))
    }
  }

  // The camera pans inside the picture a zoom leaves out of the frame, so a film that pans and never zooms
  // in is told: nothing else would show that the frame stayed where it was
  const pans = CAMERA_PAN.filter(key => (settings as unknown as Record<string, number>)[key] !== 0 ||
    tracks.some(track => track.key === key && track.target === 'settings' && track.values.some(value => value !== 0)))
  const zoomsIn = settings.cameraZoom > 1 ||
    tracks.some(track => track.key === 'cameraZoom' && track.target === 'settings' && track.values.some(value => value > 1))
  if (pans.length > 0 && !zoomsIn) {
    notes.push(note('pan', 'cameraZoom', `${pans.join(', ')}: the camera pans only while it is zoomed in, and cameraZoom never rises above 1 in this film, so the frame stays where it was; ` +
      'raise cameraZoom, or move the picture with blackHoleX and blackHoleY'))
  }

  // A shape that rides with a second black hole no film second has, and a curve that waits on a number
  // that stands still, are drawn as written and show nothing of what was meant
  const moved = (key: string) => tracks.some(track => track.key === key && track.values.some(value => value !== track.values[0]))
  if (settings.companionSize === 0 && !tracks.some(track => track.key === 'companionSize')) {
    graphics.forEach((graphic, index) => {
      if ([...graphic.points, graphic.center].some(place => place && placePoints(place).some(point => point.anchor === 'companion'))) {
        notes.push(note('companion', `graphics[${index}]`, `graphics[${index}] rides with the second black hole, and this film has none (companionSize is 0), so it is not drawn`))
      }
    })
    captions.forEach((caption, index) => {
      if (typeof caption.at === 'object' && 'anchor' in caption.at && placePoints(caption.at).some(point => point.anchor === 'companion')) {
        notes.push(note('companion', `captions[${index}]`, `captions[${index}] rides with the second black hole, and this film has none (companionSize is 0), so it stands at the main one`))
      }
    })
  }
  // A place in the space round the hole is known while the scene lays its sheet (laySheetBeforeStep in space_grid.ts), and a
  // body falls in that space
  if (!LAYS_SHEET.some(key => settings[key] > 0 || tracks.some(track => track.key === key && track.values.some(value => value > 0)))) {
    const lies = (place: FilmPlace | null) => place !== null && placePoints(place).some(point => point.anchor === 'sheet' || point.anchor === 'space')
    const unseen = [
      ...graphics.flatMap((graphic, index) => graphic.kind === 'body' || [...graphic.points, graphic.center].some(lies) ? [`graphics[${index}]`] : []),
      ...captions.flatMap((caption, index) => typeof caption.at === 'object' && 'anchor' in caption.at && lies(caption.at) ? [`captions[${index}]`] : [])
    ]
    if (unseen.length > 0) {
      notes.push(note('sheet', unseen[0], `${unseen.join(', ')}: a place on the sheet or in the space round the hole, and this film lays no sheet, so nothing is drawn there; ` +
        'set gridSheet, 0.01 with gridDepth 0 for a sheet no one sees'))
    }
  }
  // Words a viewer cannot read in the time they are shown: a caption whose whole strength (its time less one
  // fade, each fade counting half) is shorter than a beat to find it and its letters at a quick reader's pace.
  // A caption whose strength is a value is left alone: its author drives it, as a counter's numbers are
  captions.forEach((caption, index) => {
    // Words that arrive or are said keep the pace of what brings them, not a reader's
    if (typeof caption.opacity === 'string' || caption.reveal || caption.subtitle) return
    const letters = caption.lines.flat().map(run => run.text).join('').replace(/[\s^{}_*#]/g, '').length
    const needed = READ_FIND + letters / READ_PACE
    const shown = caption.to - caption.from - caption.fade
    if (letters > 0 && shown < needed - 0.05) {
      notes.push(note('reading', `captions[${index}]`, `captions[${index}] "${caption.text.replace(/\n/g, ' ').slice(0, 32)}" is whole for ${shown.toFixed(1)} s, and its ${letters} letters want ${needed.toFixed(1)} s to read: hold it longer, or slow what it rides with`))
    }
  })
  graphics.forEach((graphic, index) => {
    for (const key of ['upTo', 'marker', 'frame'] as const) {
      const name = graphic[key]
      if (typeof name !== 'string' || name === 'seconds') continue
      const own = graphic.values[name]
      if (own ? own.values.every(value => value === own.values[0]) : !moved(name)) {
        notes.push(note('graphic', `graphics[${index}].${key}`, `graphics[${index}].${key} reads "${name}", which never changes in this film, so it stands still; give it keyframes in the shape's "values" or on a track`))
      }
    }
  })

  const plan: FilmPlan = {
    duration,
    fps,
    frames,
    width,
    height,
    scale,
    fitScreen,
    seed,
    warmup,
    settle,
    loop,
    speed,
    fade,
    shots,
    settings,
    tracks,
    captions,
    graphics,
    powers: powersParts?.plan ?? null,
    inset,
    speech,
    platforms,
    events,
    timeline: [],
    notes,
    clamped,
    inert: []
  }
  plan.inert = [...inertInFilm(plan, ownSettings), ...springInFilm(tracks, ownSettings)]
  for (const each of plan.inert) notes.push(note('inert', each.key, inertMessage(each)))
  if (!settle && (!settings.fieldEnabled || settings.numParticles === 0) && !tracks.some(track => track.key === 'fieldEnabled' || track.key === 'numParticles')) {
    notes.push(note('inert', 'settle', 'settle changes nothing in this film: it has no particles, whose past it leaves out'))
  }
  noteDescent(plan, notes)
  if (calm) noteCalm(plan, notes)
  if (loop > 0) noteSeam(plan, isObject(source.settings) ? source.settings : {})
  noteShapeFaces(plan)
  // The timeline tells what "powers" draws a line a body, not a line a shape or a power of ten
  plan.timeline = describeTimeline(plan, powersParts?.timeline ?? [])
  // Its shapes lie under the film's own, its counter's words over them
  plan.graphics = [...powersGraphics, ...graphics]
  plan.captions = [...captions, ...powersCaptions, ...subtitles]
  // A place in metres the film gives no point of the frame for is counted from the "powers" middle
  const middle = powersParts?.plan.at ?? MIDDLE
  const counted = (place: FilmPlace | null) => {
    if (!place) return
    for (const point of placePoints(place)) if (point.anchor === 'metres' && !point.origin) point.origin = middle
  }
  for (const graphic of plan.graphics) {
    graphic.points.forEach(counted)
    counted(graphic.center)
  }
  for (const caption of plan.captions) if (typeof caption.at === 'object' && 'anchor' in caption.at) counted(caption.at)
  return plan
}

// The point of the frame a place in metres is counted from when nothing names one
const MIDDLE = [0.5, 0.5] as const

// "loop": true, or the seconds of the blend
function readLoop (source: unknown, duration: number, fps: number, notes: PlanNote[]) {
  if (source === undefined || source === false) return 0
  if (source === true) return Math.min(DEFAULT_LOOP_BLEND, duration / 2)
  const blend = inRange('loop', source, 1 / fps, duration / 2, notes)
  return Math.round(blend * fps) / fps
}

// A looping film's second: the film's own seconds round and round, a second before 0 the same second before
// its end. One round is its frames, so the frame after the last is frame 0
export function loopTime (plan: FilmPlan, time: number) {
  if (plan.loop <= 0) return time
  const round = plan.frames / plan.fps
  return time - Math.floor(time / round) * round
}

// What breaks a looping film's seam, each named with its values: what stands otherwise at the end than at
// second 0, what turns on the scene's own clock (which the scene the end dissolves into reads a film-length
// behind the film's own, so sharp geometry shows twice through the blend)
function noteSeam (plan: FilmPlan, own: Patch) {
  const { notes, settings } = plan
  const end = plan.frames / plan.fps
  const at = `${seconds(end)} s`
  const word = (track: FilmTrack, value: number) => track.words
    ? textWords(track.key, track.words[value])
    : track.choice
      ? JSON.stringify(SLIDERS[track.key].options?.[value] ?? String(value))
      : track.toggle
        ? String(value === 1)
        : track.color ? '#' + value.toString(16).padStart(6, '0') : seconds(value)
  const differs = (a: number, b: number) => Math.abs(a - b) > 1e-6 * Math.max(1, Math.abs(a), Math.abs(b))
  for (const track of plan.tracks) {
    const first = trackValue(track, 0)
    const last = trackValue(track, end)
    if (differs(first, last)) {
      notes.push(note('loop', track.key, `loop: ${track.key} is ${word(track, last)} at the film's end (${at}) and ${word(track, first)} at 0, so the seam jumps; key it back to ${word(track, first)} by the end`))
    }
  }
  for (const pace of [plan.speed, plan.fade]) {
    if (!pace) continue
    const first = trackValue(pace, 0)
    const last = trackValue(pace, end)
    if (differs(first, last)) notes.push(note('loop', pace.key, `loop: ${pace.key} is ${seconds(last)} at the film's end (${at}) and ${seconds(first)} at 0, so the seam jumps; key it back to ${seconds(first)} by the end`))
  }
  // A setting at any moment of the film: its starting value or any key of its track
  const ever = (key: string, test: (value: number) => boolean) => {
    const value = (settings as unknown as Record<string, number | boolean>)[key]
    return test(Number(value)) || plan.tracks.some(track => track.key === key && track.target === 'settings' && track.values.some(test))
  }
  const most = (key: string) => {
    const values = [Number((settings as unknown as Record<string, number>)[key]), ...plan.tracks.filter(track => track.key === key).flatMap(track => track.values)]
    return seconds(values.reduce((a, b) => Math.abs(b) > Math.abs(a) ? b : a, 0))
  }
  const clock = 'on the scene\'s own clock, which the scene the end dissolves into reads a film-length behind, so it shows twice through the blend'
  if (ever('cameraFloat', value => value > 0)) {
    notes.push(note('loop', 'cameraFloat', `loop: cameraFloat ${most('cameraFloat')}: the camera's sway runs ${clock}; set cameraFloat 0${'cameraFloat' in own ? '' : ' (its default sways it)'}`))
  }
  if (ever('cameraSpin', value => value !== 0)) {
    const spin = settings.cameraSpin
    const turned = spin * end
    const whole = plan.tracks.every(track => track.key !== 'cameraSpin') && Math.abs(turned / 360 - Math.round(turned / 360)) < 1e-6
    if (!whole) notes.push(note('loop', 'cameraSpin', `loop: cameraSpin ${most('cameraSpin')}: the camera turns on the scene's own clock and stands elsewhere at the end; a spin of ${seconds(360 / end)} degrees a second (or a whole multiple) comes round in ${at}`))
  }
  const turning: [string, boolean, string][] = [
    ['companionSize', ever('companionSize', value => value > 0), 'the second black hole circles'],
    ['orbitCount', ever('orbitCount', value => value > 0), 'the orbiting stars go round'],
    ['gridHorizon', ever('gridHorizon', value => value > 0) && ever('gridHorizonPace', value => value > 0), 'the horizon grid turns'],
    ['nebula', ever('nebula', value => value > 0) && ever('nebulaDrift', value => value !== 0), 'the clouds drift']
  ]
  for (const [key, on, what] of turning) if (on) notes.push(note('loop', key, `loop: ${key} ${most(key)}: ${what} ${clock}`))
  const systems = [settings.starSystem, ...plan.tracks.filter(track => track.key === 'starSystem').flatMap(track => track.words ?? [])]
  const flying = systems.find(list => list !== '')
  if (systems.some(list => hasFace(list, 'neutron')) && ever('neutronTurn', value => value !== 0)) notes.push(note('loop', 'neutronTurn', `loop: neutronTurn ${most('neutronTurn')}: the neutron star turns ${clock}`))
  if (flying !== undefined && readStarSystem(flying).some(body => body.stead === 'orbit') && ever('systemSpeed', value => value !== 0)) notes.push(note('loop', 'starSystem', `loop: starSystem ${systemWords(flying)}: its bodies go round ${clock}`))
  // A shape's particles circle their places on that clock too; at one pace a whole number of turns comes round
  if (ever('shape', value => value > 0) && ever('shapeStir', value => value > 0) && ever('shapeStirRate', value => value > 0)) {
    const rate = settings.shapeStirRate
    const turns = rate * end
    const whole = !ever('shapeStirRateSpread', value => value > 0) && plan.tracks.every(track => track.key !== 'shapeStirRate') &&
      Math.abs(turns - Math.round(turns)) < 1e-6
    if (!whole) notes.push(note('loop', 'shapeStirRate', `loop: shapeStirRate ${most('shapeStirRate')}: the shape's particles circle their places ${clock}; with shapeStirRateSpread 0, a shapeStirRate of ${seconds(1 / end)} turns a second (or a whole multiple) comes round in ${at}`))
  }
}

const seconds = (value: number) => String(+value.toFixed(2))
// As told of a key out of place: a frame of the fastest film told from the next
const keySecond = (value: number) => String(+value.toFixed(3))

// How fast the scene's time runs at this second of the film, and how dark the picture is
export const filmSpeed = (plan: FilmPlan, time: number) => plan.speed ? trackValue(plan.speed, time) : 1
export const filmFade = (plan: FilmPlan, time: number) => plan.fade ? trackValue(plan.fade, time) : 0

// Keys above which a track is taken for a path drawn by a function, not written by hand
const LONG_TRACK = 24
// The most of a shape's text a timeline line shows
const SHAPE_WORDS = 40
// Shapes alike, each drawn within this many seconds of the one before, are one line once they are more than ALIKE_FEW:
// a graph, a grid or a swarm drawn by a loop is hundreds
const ALIKE_GAP = 0.5
const ALIKE_FEW = 3

// A shape as a timeline line names it: quoted, its first characters only, '' for the field
const shapeWords = (shape: string | undefined) => {
  const text = (shape ?? '').replace(/\s+/g, ' ')
  return JSON.stringify(text.length > SHAPE_WORDS ? text.slice(0, SHAPE_WORDS) + '…' : text)
}

// A track's text as a line names it: a shape or a title quoted, a star system by its bodies
const textWords = (key: string, text: string | undefined) => key in SYSTEMS ? systemWords(text ?? '') : shapeWords(text)

function trackWords (track: FilmTrack) {
  const word = (value: number) => track.words
    ? textWords(track.key, track.words[value])
    : track.choice
      ? JSON.stringify(SLIDERS[track.key].options?.[value] ?? String(value))
      : track.toggle
        ? String(value === 1)
        : track.color ? '#' + value.toString(16).padStart(6, '0') : seconds(value)
  // A path drawn by a function is hundreds of keys: its ends and how far it goes say more than its first six
  const drawn = track.values.length > LONG_TRACK && !track.toggle && !track.color
  const [lowest, highest] = drawn ? extent(track.values) : [0, 0]
  const shown = drawn
    ? `${word(track.values[0])} > ... > ${word(track.values[track.values.length - 1])} (${track.values.length} keys between ${word(lowest)} and ${word(highest)})`
    : track.values.slice(0, 6).map(word).join(' > ') + (track.values.length > 6 ? ' > ...' : '')
  return `${track.key}: ${shown}${repeatWords(track)}`
}

// What a repeating track's line adds: how often it repeats, and from which second
const repeatWords = (track: { times: number[], every?: number }) => track.every === undefined
  ? ''
  : `, then repeats every ${seconds(track.every)} s to the end (a round is its ${seconds(track.times[track.times.length - 1] - track.every)}-${seconds(track.times[track.times.length - 1])} s)`

// The second a track's line ends at: its last key, or the film's end for a track that repeats
const trackEnds = (track: { times: number[], every?: number }, duration: number) =>
  track.every === undefined ? track.times[track.times.length - 1] : Math.max(duration, track.times[0])

// The film in the order things happen, one line each, for whoever wrote it to check against what was meant
function describeTimeline (plan: FilmPlan, more: { at: number, text: string }[]) {
  const entries: { at: number, text: string }[] = [...more]
  const span = (from: number, to: number) => from === to ? `${seconds(from)} s` : `${seconds(from)}-${seconds(to)} s`
  entries.push({ at: 0, text: `${span(0, 0)}  the scene is already running: ${seconds(plan.warmup)} s of warm-up before the first frame${plan.loop > 0 ? ', at the film\'s own last seconds' : ''}${plan.settle ? '' : ', from a field as it is born'}` })
  if (plan.loop > 0) {
    const end = plan.frames / plan.fps
    entries.push({ at: end - plan.loop, text: `${span(end - plan.loop, end)}  loops: the last ${seconds(plan.loop)} s dissolve into the scene the first frame continues, so the last frame runs into the first` })
  }
  for (const event of plan.events) entries.push({ at: event.at, text: `${span(event.at, event.at)}  event ${event.event}: ${event.told}` })
  for (const shot of plan.shots) entries.push({ at: shot.from, text: `${span(shot.from, shot.to)}  shot "${shot.name}"` })
  const few = (values: number[], unit: string) => {
    if (values.length <= LONG_TRACK) return values.slice(0, 6).map(value => seconds(value) + unit).join(' > ') + (values.length > 6 ? ' > ...' : '')
    const [lowest, highest] = extent(values)
    return `${seconds(values[0])}${unit} > ... > ${seconds(values[values.length - 1])}${unit} (${values.length} keys between ${seconds(lowest)}${unit} and ${seconds(highest)}${unit})`
  }
  if (plan.speed) {
    const { times, values } = plan.speed
    entries.push({ at: times[0], text: `${span(times[0], trackEnds(plan.speed, plan.duration))}  time runs at ${few(values, 'x')}${repeatWords(plan.speed)}` })
  }
  if (plan.fade) {
    const { times, values } = plan.fade
    entries.push({ at: times[0], text: `${span(times[0], trackEnds(plan.fade, plan.duration))}  the picture is dark by ${few(values, '')}${repeatWords(plan.fade)}` })
  }
  for (const track of plan.tracks) {
    const { times, values } = track
    // A track that only steps (a switch, or keys that all hold) changes at its keys' seconds: each value is a
    // line of its own at its second, since a span "0-17.57 s: 0 > 40" reads as a ramp from second 0. A track
    // that repeats is one line, which says how often
    const steps = times.length > 1 && track.every === undefined && (track.toggle || track.eases.slice(1).every(ease => ease === 'hold'))
    if (!steps) {
      entries.push({ at: times[0], text: `${span(times[0], trackEnds(track, plan.duration))}  ${trackWords(track)}` })
      continue
    }
    for (let key = 0; key < times.length; key++) {
      if (key > 0 && values[key] === values[key - 1]) continue
      entries.push({ at: times[key], text: `${span(times[key], times[key])}  ${trackWords({ ...track, values: [values[key]] })}` })
    }
  }
  if (plan.inset) {
    const { x, y, width, height, from, to, settings, tracks } = plan.inset
    const holds = Object.entries(settings).map(([key, value]) => `${key} ${String(value)}`)
    const share = (value: number) => String(+value.toFixed(3))
    entries.push({
      at: from,
      text: `${span(from, to)}  an inset, ${share(width)} by ${share(height)} of the frame at ${share(x)}, ${share(y)}, by a camera of its own${holds.length > 0 ? `: ${holds.join(', ')}` : ''}`
    })
    for (const track of tracks) entries.push({ at: track.times[0], text: `${span(track.times[0], trackEnds(track, plan.duration))}  inset ${trackWords(track)}` })
  }
  for (const caption of plan.captions) {
    if (caption.subtitle) continue
    const words = caption.text.replace(/\s+/g, ' ')
    entries.push({ at: caption.from, text: `${span(caption.from, caption.to)}  caption "${words.length > 40 ? words.slice(0, 40) + '...' : words}"` })
  }
  // A line of the narration is one line, with the subtitles it was cut into
  for (const line of plan.speech) {
    const shown = line.subtitles > 0 ? `${line.subtitles} subtitle${line.subtitles > 1 ? 's' : ''}` : 'no subtitles'
    entries.push({ at: line.from, text: `${span(line.from, line.to)}  says "${line.text.length > 40 ? line.text.slice(0, 40) + '...' : line.text}" (${shown})` })
  }
  const where = (place: FilmPlace | null | undefined): string => !place || place.anchor === 'frame' ? 'on the frame' : place.anchor === 'metres' ? 'in metres' : place.anchor === 'hole' ? 'at the black hole' : place.anchor === 'sheet' ? 'on the space sheet' : place.anchor === 'space' ? 'in the space round the hole' : place.anchor === 'light' ? 'on the path of light' : place.anchor === 'straight' ? 'on the straight path' : place.anchor === 'axis' ? 'on the spin axis' : place.anchor === 'between' ? `between ${where(place.from)} and ${where(place.to)}` : 'at the second black hole'
  const drawn: { from: number, to: number, what: string, kind: string }[] = []
  for (const graphic of plan.graphics) {
    const amount = (value: FilmNumber) => typeof value === 'number' ? seconds(value) : `"${value}"`
    const what = graphic.kind === 'line'
      ? `${graphic.arrow ? 'an arrow' : graphic.smooth ? 'a curve' : 'a line'} through ${graphic.points.length} places ${where(graphic.points[0])}`
      : graphic.kind === 'plot'
        ? `a plot of ${graphic.series.length === 1 ? `${graphic.series[0].points.length} points` : `${graphic.series.length} curves`}, x ${graphic.xRange.join('..')}, y ${graphic.yRange.join('..')}`
        : graphic.kind === 'body'
          ? `a falling ${graphic.body} of reach ${graphic.reach} from ${graphic.middle.map(value => +value.toFixed(2)).join(', ')} round the hole`
          : graphic.kind === 'globe'
            ? `a globe of ${graphic.src.startsWith('data:') ? 'a map given as data' : graphic.src.length > 40 ? '...' + graphic.src.slice(-37) : graphic.src} ${where(graphic.center)}`
            : graphic.kind === 'image'
              ? `the picture ${graphic.src.startsWith('data:') ? 'given as data' : graphic.src.length > 40 ? '...' + graphic.src.slice(-37) : graphic.src} ${where(graphic.center)}${graphic.grid[0] * graphic.grid[1] > 1 ? `, frame ${amount(graphic.frame)} of its ${graphic.grid[0] * graphic.grid[1]}` : ''}`
              : `${graphic.kind === 'circle' ? (graphic.arc ? 'an arc' : 'a circle') + ` of radius ${amount(graphic.radius)}` : 'a box'} ${where(graphic.center)}`
    // Lines are alike whatever the count of their places
    drawn.push({ from: graphic.from, to: graphic.to, what: `${what}${graphic.draw > 0 ? `, drawn over ${seconds(graphic.draw)} s` : ''}`, kind: graphic.kind === 'line' ? what.replace(/ through \d+ places/, '') : what })
  }
  const alike = new Map<string, { to: number, shapes: typeof drawn }[]>()
  for (const one of drawn.sort((a, b) => a.from - b.from)) {
    const runs = alike.get(one.kind) ?? []
    const last = runs[runs.length - 1]
    if (last && one.from <= last.to + ALIKE_GAP) {
      last.shapes.push(one)
      last.to = Math.max(last.to, one.to)
    } else runs.push({ to: one.to, shapes: [one] })
    alike.set(one.kind, runs)
  }
  for (const { to, shapes } of [...alike.values()].flat()) {
    if (shapes.length > ALIKE_FEW) entries.push({ at: shapes[0].from, text: `${span(shapes[0].from, to)}  draws ${shapes.length} times ${shapes[0].kind}` })
    else for (const one of shapes) entries.push({ at: one.from, text: `${span(one.from, one.to)}  draws ${one.what}` })
  }
  return entries.sort((a, b) => a.at - b.at).map(entry => entry.text)
}

// Every shape of the field a film writes (shapeA, shapeB at its start and along its tracks) that is not the
// field, each once, with where it is first written
export function filmShapes (plan: FilmPlan): Map<string, string> {
  const settings = plan.settings as unknown as Record<string, unknown>
  const written = new Map<string, string>()
  const add = (shape: string, where: string) => {
    if (!written.has(shape) && readShapeSpec(shape) !== null) written.set(shape, where)
  }
  for (const key of Object.keys(SHAPES)) {
    const start = settings[key]
    if (typeof start === 'string') add(start, `settings.${key}`)
  }
  for (const track of plan.tracks) for (const word of track.words ?? []) add(word, `tracks.${track.key}`)
  return written
}

// Every picture a film draws, each once: its graphics' and a journey's (PICTURE_KINDS) and its shapes' of the
// field, which the film mode and a film server find by their paths
export function filmPictures (plan: FilmPlan): string[] {
  return [...new Set([
    ...plan.graphics.flatMap(graphicPictures),
    ...shapePictures(filmShapes(plan).keys())
  ])]
}

// Moves the plan's settings to their values at `time`; `width` and `height` are the
// frame's when the film plays on one of another shape than its own (the page's)
export function applyTracks (plan: FilmPlan, time: number, width = plan.width, height = plan.height) {
  const settings = plan.settings as unknown as Record<string, number | boolean | string>
  for (const track of plan.tracks) {
    const value = trackValue(track, time)
    if (track.words) settings[track.key] = trackText(track, time)
    else if (track.choice) settings[track.key] = value
    else if (track.toggle) settings[track.key] = value === 1
    else settings[track.key] = track.color ? colorToCss(value) : value
  }
  if (plan.powers) applyPowers(plan.powers, settings, time, width, height)
}

/**
 * The track of the frame's size in metres (frameMetres) from its keys, as a film's "powers" gives them and a
 * script's scale reads them: in its slider's range, gliding through its keys as a camera's key does.
 */
export function frameTrack (where: string, keys: unknown, length: FilmLength, notes: PlanNote[]): FilmTrack {
  const { min, max } = SLIDERS.frameMetres
  const read = readKeyframes(where, keys, length, value => inRange(where, value, min, max, notes))
  return { key: 'frameMetres', target: 'settings', color: false, toggle: false, ...read, slopes: glideSlopes(read.times, read.values, read.eases, read.every) }
}

/**
 * Where a film starts a setting before its tracks, as planFilm reads it: its own "settings", else its preset's,
 * else the default. For a script, which reads the film it is writing.
 */
export function startingSetting (film: Patch, key: keyof SimulationSettings): unknown {
  if (isObject(film.settings) && film.settings[key] !== undefined) return film.settings[key]
  if (film.preset !== undefined) return pickSimulationSettings(findPreset([...BUILT_IN_PRESETS, ...usePresetStore.getState().presets], String(film.preset)).settings)[key]
  return pickSimulationSettings(DEFAULT_PRESET.settings)[key]
}

// The number a caption's #{key} shows at this second: its own, the film's second, or the scene's as the tracks left it
export function captionValue (plan: Pick<FilmPlan, 'settings'>, caption: { values: Record<string, FilmTrack> }, key: string, time: number, frame?: { einstein: number, horizon: number }): number {
  const own = caption.values[key]
  if (own) return trackValue(own, time)
  if (key === 'seconds') return time
  if (key === 'einsteinRadius') return frame ? einsteinRadius(frame) : 0
  if (key === 'shadowKm' || key === 'lifePace') return lifeReading(key, plan.settings)
  return (plan.settings as unknown as Record<string, number>)[key]
}

// The unit a caption's value is counted in, as life_size.ts reads it
const unitRead = (key: string) => key === 'einsteinRadius' ? 'radii' : SLIDERS[key]?.unit

/** What a caption's #{key:life} says for a value: "132 million km" */
export const captionLife = (plan: Pick<FilmPlan, 'settings'>, key: string, value: number) => readingLife(key, unitRead(key), value, lifeOf(plan.settings))

// How visible a caption is at this second: 0 before and after it, 1 between its fades
export function captionAlpha (caption: { from: number, to: number, fade: number }, time: number) {
  if (time < caption.from || time > caption.to) return 0
  if (caption.fade <= 0) return 1
  // In fast and settling, out speeding up into its end: a cubic over the fade's seconds either way
  const near = clamp(Math.min(time - caption.from, caption.to - time) / caption.fade, 0, 1)
  return 1 - (1 - near) ** 3
}

export const FILM_GUIDE = `A film is one JSON object; the scene renders it to an mp4, the same video for the same film.
It is a timeline. Values move along keyframes (tracks) and the scene's own time can slow or stop (speed).
What plays out in time (a supernova, a horizon ringing, a title arriving and leaving) is a value too: a
clock or a share that a track moves. check and preview answer with the timeline they understood, one line
for each thing that happens.
A film with more than a few things on its timeline is easier written as a script that plays it forward and
comes to this same object: see "A film as a script" below. Names and ranges are the same in both.

{
  "duration": 12,            seconds, ${MIN_DURATION}-${MAX_DURATION}
  "fps": 30,                 ${MIN_FPS}-${MAX_FPS}; above 60 for a fast display or slow motion, and the file grows with it
  "size": "1080p",           ${Object.keys(FILM_SIZES).join(' | ')}; or "width" and "height"
  "scale": 1,                video pixels per scene pixel: ${FILM_SCALES.join(' | ')} (2 on 1080p gives 4K)
  "fitScreen": true,         in the film mode the frame takes the shape of the screen and turns with a phone:
                             its long side stays the film's, the short one follows the screen; a render keeps
                             width and height. Place things in shares of the frame and size them by its short
                             side, so they stand in any shape
  "seed": 1,                 another seed, another field of stars
  "calm": true,              a film for a meditation: the plan adds a note for each thing that startles, with
                             its second: a clock that flashes or shakes raised above 0
                             (${CALM_REFUSED_KEYS.join(', ')}), a hold key or a step within a frame of a value that
                             sets the frame's light (${CALM_LIGHT_KEYS.slice(0, 6).join(', ')} and the like)
                             or of fade, a jump of the hole's place, and a camera cut (a jump in one step of the
                             scene beyond cameraCutZoom, cameraCutTurn or cameraCutShift). Without it nothing is
                             checked
  "preset": "Schwarzschild", a simulation preset to start from (omit for the default look)
  "settings": { ... },       simulation settings on top of it, as in describe
  "warmup": ${DEFAULT_WARMUP},                seconds the scene runs before the first frame,
                             0-${MAX_WARMUP}. 0 for a said look, drawn from the knobs at once (the lens, the shadow,
                             the ring's glow, the grids, the flows, the camera); seconds for a grown one, which
                             needs the field to fill (trails, capture, rings that inertia closes, a long exposure)
  "settle": false,           starts the field as it is born. Left out, the field is first carried through its past,
                             and its first frame shows matter that has flowed past the hole all along: under a
                             second of waiting for most films, many seconds for slow matter that swirls. With
                             false no time goes on it, and streams, rings and discs gather in the warm-up and
                             the frames
  "loop": true,              a film played round and round, its last frame running on
                             into its first. Its seconds go round (a track read before 0 is read that long
                             before the end), its warm-up runs at its own last seconds, and its last ${DEFAULT_LOOP_BLEND} s (a
                             number: that many seconds, up to half the film) dissolve into a second scene of
                             the same seed whose next step is the first frame. The film mode plays it round.
                             Check names what breaks the seam: a track, layer, speed or fade that ends where
                             it did not start, what turns on the scene's own clock (cameraFloat, cameraSpin, a
                             second hole, orbiting stars, a star system). In a reel a looping clip plays
                             once, unless the reel is that one clip shown whole, which the film mode plays round
  "tracks": { "blackHoleSize": [[0, 6], [4, 14], [9, 14, "linear"]] },
                             keyframes [seconds, value, ease?] for any numeric setting;
                             ease is how the value arrives: ease (default) | linear | in | out | hold.
                             A key lies within the film's seconds, and one past its duration is refused.
                             A track holds its first key's value from the film's first frame, whatever
                             "settings" gives that key, and its last key's value to the end: what a film
                             opens on is a key at second 0 ("titleText": [[0, "ONE"], [6, "TWO"]]), and
                             the plan tells a film whose "settings" give a value its track never shows.
                             A camera key's ease glides: no jolt at either end, and moves that follow
                             each other the same way flow through the key between them. The hole stands where
                             blackHoleX and blackHoleY have it in every frame, so a hold key of them is a cut.
                             A switch takes true or false and flips at its second; a colour (describe lists
                             them) takes '#rrggbb' and moves channel by channel; a shape of the field
                             (shapeA, shapeB) takes its text and switches at its second, and shapeMorph moves
                             between the two; a choice (titleEntrance, titleExit) takes its option's name,
                             the title's words (titleText) their text and a star system (starSystem) its
                             list of bodies, and switch at their seconds; between two lists of the same
                             bodies on the same orbits their light, their heat and the size of one in a
                             hole's place move as numbers do, unless the key is "hold".
                             What plays out in time is a track too, each read off its own number.
                             "blast": the Blast Clock, seconds since a star exploded at the black hole, 0 =
                             none: [[14, 0], [44, 30, "linear"]] plays thirty seconds of it from second 14: the
                             glare, the light and matter fronts, the lit dust, the field the matter front
                             sweeps along, the burst of speed, the reddening core, the camera's jolt, each by
                             its own strength (glarePeak, lightPower, echoPower, waveRefraction, matterPush,
                             burstPeak, shakeAmount; 0 leaves a part out). Keys further apart play it in slow motion, and a hold key back to 0 ends
                             it. "star", 0-1, is the star brightening before it: cut it to 0 with a hold key
                             where the clock starts. "ringing": the Ringdown Clock, seconds since the horizon
                             was struck: the shadow wobbles and the gravitational wave leaves it.
                             "merger": the Merger Clock, seconds since the second hole and the main one
                             became one, 0 = the pair's own merger: above 0 they are one, met at
                             companionPhase, and the hole they leave rings and flies as at that second, so
                             [[0, 5], [10, 15, "linear"]] opens five seconds into the ringing.
                             "title" and "titleLeave", 0-1, are how far the title (its words are titleText,
                             which switches at a key's second) has arrived and left, in the ways
                             titleEntrance and titleExit set; with the entrance "Lit by the light front"
                             it shows where the blast's light front has passed, so move "blast" with it.
                             "blackHoleFormed", "lensingFormed", "ringFormed" and "skyLight", 0-1, bring the
                             hole, its lens, its ring and the sky in from nothing, whatever their own
                             settings are. A script writes these with blast(), ringdown() and title()
                             Any keyframes in a film (tracks, speed, fade, a caption's or a shape's
                             values) may repeat: { "keys": [[0, 1], [4, 1.8], [11, 1.8], [19, 1]], "every": 19 }
                             plays its last "every" seconds again and again after its last key, to the film's
                             end, worked out as the film plays; before the last key it is an ordinary track,
                             so a lead-in comes first. "every" is more than 0 and no longer than the keys
                             span; a repeating track's keys may run past the film's end. A round that ends on
                             another value than it starts with leaps once a round, and the plan says so
  "speed": [[0, 1], [9, 1], [10, 0.1], [14, 0.1], [15, 1]],
                             how fast the scene's time runs, as keyframes or one number: 1 is real time, 0.1
                             slow motion, 0 a still frame, up to ${MAX_SPEED}. Every second written in a film
                             stays a second of the film; a still frame is one picture, which a zoom magnifies
  "fade": [[0, 1], [1.5, 0], [10.5, 0], [12, 1]],
                             how dark the picture is, 0 to 1, as keyframes or one number: a fade in from
                             black and out to it. Captions stay above it, so words can stand on black
  "events": [{ "event": "closest", "of": ["Comet", "Sun"] }],
                             what happens in the scene, for check to tell the second it comes at. Any second may hang
                             on an event instead of being a number, { "event": "merger", "after": 0.5 }: a key's,
                             the "from" or "to" of a caption, a shape, a shot or a line of speech. The plan finds
                             it by running the scene's motion, so a film whose bodies change keeps its timing.
                             "after", seconds, may be below 0 or left out. An event is one the film's own frames
                             see, its first. "merger": the two holes become one. "torn": a hole's tides
                             take an orbiting star's gas, all or part. "taken": a hole or a body it touches takes
                             a body of starSystem; "of" its name, or any. "closest": two bodies pass, their
                             distance at its least; "of" the two, or left out where there are but two. "eclipse",
                             "eclipseEnd": one body of starSystem comes before another as the camera sees them, and
                             has passed; "of" the one in front and the one behind, or any. "of" takes the names of
                             starSystem's list, "black hole", "second black hole" and "star", an orbiting star, its
                             number after a space for one but the first. An event that never comes refuses the film, told how near it came.
                             So does a key that moves its own event: a value moves all the way from the key
                             before, so one the bodies go by gets a "hold" key at the event
  "shots": [{ "name": "approach", "from": 0, "to": 6 }],
                             names for stretches of the film. They change no frame; a preview with no
                             seconds asked for shows one frame from the middle of each: a storyboard
  "captions": [{ "text": "Event horizon", "from": 2, "to": 6, "at": "hole" }]
                             at: bottom (default) | top | center | [x, y] shares of the frame | hole | einstein |
                             companion (a preview labels each frame with its second and shot in the top-left
                             corner, over a caption there; a still and the render have no label); the last three point a line at the shadow's edge, the Einstein ring
                             or the second black hole, from "angle" degrees (0 right, 90 up); "radius" starts
                             the line that many black hole radii out instead, the unit of orbitSize and
                             einsteinRadius (the shadow's edge is 1, 2.6 Schwarzschild radii seen from afar).
                             Marks in the text: r_{s} is lowered, c^{2} raised, *{a term} drawn in the
                             "accent" colour, and #{cameraZoom:1} is the scene's own number as it stands at
                             that second, with one digit after the point (#{key:1,} writes a comma,
                             #{seconds:0} is the film's second) or a number of the caption's own from
                             "values": { "years": [[2, 0], [8, 13.8, "linear"]] }. #{orbitSize:life} says in
                             English what a length, a mass or a speed of the scene is in life at blackHoleMass
                             suns, with its unit ("132 million km"); shadowKm, the kilometres of the shadow's
                             radius, and lifePace, the seconds of life in one of the scene's, are read as any
                             number is, for words in another language. Greek, mathematics and
                             the signs of the sky (λ Δ ∞ ≈ √ → ☉ ⊕ ♃) are the same on every machine.
                             "reveal": ${CAPTION_REVEALS.join(' | ')} brings the words in one at a time over
                             "revealOver" seconds, unit k of n at k / n of it; "revealAt": [0, 0.4, 1.1] gives
                             each line (as written) or word its own second after the caption's start instead,
                             a second a voice's cue gives. "spoken": the second each word is said at after the
                             caption's start ([start, end] pairs, or starts, each said until the next): the word
                             being said is stressed. "emphasis": ${CAPTION_EMPHASES.join(' | ')}, how a stressed term and
                             the word being said take the eye (its colour; it swells and settles; a line drawn
                             under it; the colour running across it, over the seconds it is said; a box behind
                             it), over "emphasisOver" seconds (${EMPHASIS_OVER}); "emphasisAt", the second after the
                             caption's start each *{term} is stressed at (one number for all), else as it
                             arrives. An [x, y] or a place is the middle of the block; "anchor":
                             ${CAPTION_ALIGNS.join(' | ')} stands the block there by its left edge, middle or right
                             edge instead (a legend's rows, words inside a plate), and "align" lines up the
                             lines inside the block (${CAPTION_ALIGNS.join(' | ')}, the anchor's when left out); "width", the share of
                             the frame a line may take; "plate", 0-1, a dark plate behind the words, or
                             "auto": as dark at each frame as the picture under the words needs for them to
                             read at ${PLATE_CONTRAST}:1, none over a dark one (a preview and a render name words that
                             read below ${MIN_CONTRAST}:1 among their Crowded lines);
                             "weight", 100-900 (500 when left out; orbitron has 400 alone), "italic": true; size,
                             color and accent '#rrggbb', fade; font: ${CAPTION_FONTS.join(' | ')}
                             (noto is a plain text face, for sentences and formulas). A display face is
                             drawn from size 0.05 up, under it noto at weight 600 at least; noto no lighter
                             than 500; no letters under size 0.032. A line too long is
                             broken at its spaces; Cyrillic in a display face without it goes to unbounded.
                             "at": { "hole": [3, 0] } centres the words on a point of the scene, with no line.
                             A place's numbers may be names of its "values", as a shape's are, so a label
                             moves with what it names: "at": ["x", 0.4]; "opacity", 0-1 or a value's name,
                             dims it on top of its fades (words that leave as their body shrinks to a dot)
  "speech": [{ "text": "Look closer at the ring", "from": 2, "to": 4.1, "words": [0, 0.4, 0.8, 1.1, 1.5] }]
                             the narration as it is said: each line's words, its seconds, and the second each
                             word is said at after "from" ([start, end] pairs, or starts; spread over from-to
                             by their letters when left out). A voiced film's clips get theirs from
                             scripts/voice.mjs, through a "say:" mark (the script guide). It is drawn as
                             subtitles: each line cut into pieces of at most two lines, broken where speech
                             breaks (a sentence, a comma, a pause, never after a word that leans on the next),
                             each shown while it is said, the word being said stressed
  "subtitles": { "emphasis": "box", "uppercase": true }
                             how they look; false draws none. "at": [x, y], the middle of the subtitles and the
                             height their last line sits on (0.8 in an upright frame, the bottom margin in a wide
                             one, between by the frame's shape; just above the platforms' captions); "size"
                             (0.05 of the short side at 9:16, 0.042 at 16:9, between by the frame's shape),
                             "font" (noto), "weight" (700), "color", "accent" (the word being said), "emphasis"
                             and "emphasisOver" as a caption's (color), "plate" ("auto"), "width" (a share of the
                             frame, clear of the platforms' buttons), "lines" (2, up to 3), "chars" (letters a
                             line holds; worked out from width and size, ${SUBTITLE_MEASURE} at most), "uppercase". A subtitle
                             keeps its lines on any frame: when they are wider, its letters shrink
  "platforms": "all",        ${PLATFORM_NAMES.join(' | ')} | all, or a list: the vertical platforms the film is made
                             for. Their interface (header, buttons, the post's name and caption) lies over
                             parts of the frame; the subtitles stand in the middle they all leave free, and a
                             caption drawn under it is named among the Crowded lines of a preview and a render.
                             A frame of another shape stands whole in their 9:16 screen between bars, and their
                             places count where they fall on it
  "graphics": [{ "kind": "circle", "center": { "hole": [0, 0] }, "radius": "einsteinRadius", "from": 2, "to": 9 }]
                             shapes over the picture and under the captions, in the order written.
                             kind: ${GRAPHIC_KINDS.join(' | ')}.
                             A place is [x, y] in shares of the frame, or { "hole": [dx, dy] } and
                             { "companion": [dx, dy] }: that hole's radii from its centre, x to the right and
                             y up, riding with the hole, the zoom and the camera; { "metres": [dx, dy] }: metres
                             from the "powers" middle (or from "at": [x, y] of the frame) at the frame's size
                             in metres as it stands (frameMetres), so a thing drawn there shrinks as the frame
                             grows and a label at a body's edge rides it; { "sheet": [x, y] } lies on
                             the space sheet in its well's radii; { "space": [x, y, z] } stands in the space
                             round the hole, those radii from its middle (x, y as on the sheet, z up off its
                             equator), seen by the sheet's camera however deep its well is drawn, so a body
                             falls into the hole in three dimensions and rides the zoom and the turns of the
                             camera (the sheet must be laid: Sheet above 0, or Particles on Sheet on); { "light": share } and { "straight": share }
                             ride the scene's traced path of light and its straight twin (0 the source, 1 the
                             observer; lightPath), { "axis": radii } its drawn spin axis (spinAxisLine), so a
                             label stays on what it names however the well, the camera or the source move. A length that belongs to a
                             place at a hole is in its radii, to a place in metres in metres, to a place on
                             the frame in shares of the frame's short side. A number is a number or the name of a value read at each
                             second: one of the shape's own "values" (keyframes, as a caption's), "seconds",
                             any number of the scene, or "einsteinRadius", the Einstein ring the lens draws
                             in the shadow's radii, which the hole's size and the camera's distance give: so
                             "radius": "einsteinRadius" follows the ring wherever the camera takes it.
                             line: "points" (two or more places), "smooth" (a curve through them), "close",
                               "arrow": ${GRAPHIC_ARROWS.join(' | ')} (middle: one head halfway along, the way it runs)
                             circle: "center", "radius", "radiusY" (an ellipse), "arc": [from, to] in degrees,
                               0 to the right and 90 up, "turn" (degrees the ellipse is turned by), "arrow" as a
                               line's (on an arc, or middle on a whole ring), "fillAt": [dx, dy] in shares of the
                               radius, where "fill" lies when "fillTo" shades it out to the edge (a lit sphere)
                             rect: "center", "size": [width, height], "round"
                             plot: "box": [left, top, width, height] in shares of the frame, "x": [min, max],
                               "y": [min, max], "points": [[x, y], ...] in the plot's own numbers (or "series":
                               [{ "points", "color" }] for several curves), "xLabel", "yLabel" (one line, with
                               a caption's marks), "labelSize", "plate"; "upTo" draws the curve only up to
                               that x and "marker" puts a dot on it at that x, each a number or a name
                             image: "src", "center", "width" (its height follows the picture). src is a URL
                               or a data URL; through the film server also a path on its machine, from the
                               folder the server runs in. Read before the first frame. A picture that
                               holds the frames of a turning thing takes "grid" [across, down], how they
                               lie, and "frame", the one drawn: 0 the first, left to right and down, 2.5
                               halfway from the third to the fourth, past the last it starts over; give it
                               a value keyed 'linear' and the thing turns
                             globe: a ball in 3D wrapped in a map, laid over the frame. The Earth in the scene is a
                               body of "starSystem" with "face": "planet" (describe planet), which the stars light
                               and the lens, the field and the camera know. "src" an equirectangular map, read as an
                               image's (longitude -180..180 left to right, latitude 90..-90 top to bottom),
                               "center", "width" (the ball's), "face": [north, east] degrees facing the camera,
                               "turn" (degrees about the line of sight; 0 has north up), "light": [dx, dy]
                               where the sun stands in shares of the radius (default [-0.4, 0.35]; 1 out lights
                               half, 2 lights it from behind), "night" (light its night side keeps, 0.06),
                               "lights": a map laid as src is, of what shines where the sun is down (cities),
                               "near": a finer map of a piece of it, { "src", "box": [west, south, east, north] } in
                               degrees, or a list of two, the second inside the first and finer still; a piece may
                               take "water", a map red where it has water, which gives the "sea" its finer coast there,
                               "orbit": a camera that flies over the place "face" names, in place of one far off:
                               { "height": km (${STATION_KM}, the space station's; ${ORBIT_LEAST} at least), "angle": degrees the lens
                               takes in from the frame's foot to its head (${ORBIT_ANGLE}), "falloff": how the lens darkens off
                               its axis (1, the cosine to the fourth; 0 none), "look": [degrees under the level,
                               compass heading] ([20, 0]), "sun": [compass direction, degrees over the horizon] at
                               the ground under the camera ([180, 45]) }; the globe then fills the frame, "look" aims
                               the lens, whose axis falls at "center" of the frame (the middle), "turn" rolls it, and
                               "width" and "light" are refused,
                               "clouds": its clouds as a volume, { "src", "heights", "box" }, two maps of one piece
                               (places ready to wear, with their boxes and shots: craft/shapes.md, "The Earth from an
                               orbit"; how a new one is made: films/pictures/earth_pieces.py); "detail": how strong
                               their shape finer than the map's pixel is (1, nature's), "fine": how finely a ray goes
                               through them (1; 2 in a film, 3 where a frame stays long on them; the page, which draws
                               as it is watched, goes by 1 at most, a render by yours),
                               "sea": its water, whose waves mirror the sun and the sky, { "src", "box", "wind" }: a
                               map red where there is water and green the share of "wind" that blows there, "wind" in
                               m/s (${SEA_WIND}; all green, 3 is a narrow bright road under the sun, 12 a wide dull one; the
                               ready maps take 25),
                               "photo": a photograph's light laid over the globe's own, { "src", "face", "height",
                               "angle", "look", "turn" }: how many times brighter the photograph is, and its camera, said
                               as the globe's "face", "turn" and "orbit" are, in plain numbers (ready ones, with their
                               calls and credit: craft/shapes.md, "A shot from an orbit"; how a new one is made:
                               films/pictures/photo_light.py), "share": how much of it is laid (1; 0 none), a name to fade
                               it before the shot leaves the photograph's place, some 50 km round, its sun or its print;
                               refused beside "lights" and "sea" together,
                               "air": the Earth's air as light goes through it, a multiple of the real one (0, none, and
                               then no "clouds", "sea" or "photo" is drawn; 1 veils the ground toward the edge, draws the
                               thin blue line past it and reddens a low sun's light), "ozone": the ozone in it (1), seen
                               as the blue of the edge at a low sun, "exposure": stops (0; an Earth in its air 0.55 by day, 1.5 for its
                               edge at sunset), "white": the kelvin the camera prints as white (${SUN_KELVIN}, the Sun
                               above the air; less is a bluer picture), "contrast" (1, what the lens saw; 1.3 what a camera prints),
                               "saturation" (1, the lens's own colours; 1.5 a rich print of a sunlit land), "clear":
                               how many times the noon air's veil the print takes off, white left white (0; 0.9 as
                               photographs from orbit are printed, up to 1.6 where the ground is seen aslant), "parallax":
                               degrees the camera swings round it as a viewer tilts a phone fully in the film mode
                               (20, up to ${MAX_PARALLAX}; from an orbit it turns the lens so far, so keep it well under
                               "angle"; a render has no tilt); "face", "light" and the numbers of "orbit" take names, so
                               a values track spins it or flies the camera. A globe takes no "glow" or "color"
                             body: a solid in the space round the main hole that falls into it, drawn lit and
                               in depth, seen as the sheet is, by the scene's camera (the sheet must be laid: Sheet above
                               0, or Particles on Sheet on). "shape" one of
                               ${BODY_SHAPES.join(', ')}; "middle": [x, y, z] where its middle starts, in the
                               hole's radii (x, y as a sheet place's, z up off its equator); "reach" its corners'
                               distance from its middle (0.4); "spin": [across, along, up] degrees it is turned
                               about its own directions (along points out of the hole); "pace" the r_s / c of
                               the camera's clock its fall runs through in a second of the film (1; 0 holds it
                               still; the hole's radius is 2.6 r_s); "pieces" each face
                               triangle's sides are cut into (${BODY_PIECES}, up to ${MAX_PIECES}), so it bends.
                               From when it appears, every point falls from rest on its own radial line (the
                               radial geodesic of a Schwarzschild hole): it lengthens toward the hole and
                               narrows across. It is seen as the camera sees it: by the camera's clock (the
                               light's way out included), so it slows and freezes against the horizon and never
                               crosses; "lens" (1, 0 to 1) bends its picture round the shadow's edge as the
                               light from it bends, with a thin second picture on the far side of the hole;
                               "redshift" (1, 0 to 4) dims and reddens it as its light climbs out and it falls
                               away. "color" is its lit colour; a stroke's keys (width, dash, glow, fill,
                               fillOpacity, fillTo, draw, seen, least) are refused
                             Every kind: from, to, fade, "color" and "fill" '#rrggbb', "opacity",
                             "fillOpacity", "fillTo" '#rrggbb' (the fill turns to it: from fillAt to the edge
                             of a circle, from the top to the bottom of any other outline), "width" (the stroke, a share of the short side, so a zoom does not
                             thicken it), "dash": true or [dash, gap], "glow": the reach of a soft light in its
                             own colour round it (a share of the short side up to 0.2, 0.01 a halo, 0.03 a wide one; a
                             name, so a glow can shrink with what it lies round),
                             "values", and "draw": seconds over which the stroke draws itself.
                             "seen": [smallest, largest] shows it only while its size on the frame lies
                             between those shares of the short side, coming in over the octave above the
                             first and leaving over the octave below the second (a third number is the length
                             it is measured by, in its place's unit, for a line or a point; a plot has none); "least" is the
                             smallest radius it is drawn at, a share of the short side (0.0018, two pixels,
                             keeps a body smaller than a point as one). A body in metres keeps its glow no
                             wider than half of itself
  "inset": { "at": [0.81, 0.22], "size": 0.34, "from": 2, "to": 10, "settings": { "cameraPitch": 90 } },
                             a second camera on the same scene, in a window over the picture: a pair from above
                             beside its side view. "size" is a share of the frame, one number or [across, down];
                             "at" the window's middle, in shares; "from" and "to" its seconds, the whole film
                             where left out. "settings" and "tracks" are its camera's (cameraYaw, cameraPitch,
                             cameraZoom, cameraMoveIn, cameraFall and every other camera setting); what they leave
                             out is the film's camera's, and every other setting is one for both. The window
                             holds the middle of the frame its camera would fill, drawn that small: one of
                             another shape shows less of it. The title and the letterbox stay the picture's;
                             captions and shapes lie over both, so a "rect" of its "at" and "size" frames it.
                             A film has one inset. A render and the film mode draw it, a film played in the
                             page's own scene leaves it out
  "powers": { "keys": [[0, 27.3], [6, 21], [14, 7.4], [22, -10]], "bodies": true, "ruler": { "unit": "m" } },
                             a journey through the powers of ten. "keys" are the frame's short side in metres
                             as a power of ten, the setting frameMetres, which glides through its keys as a
                             camera's key does (or give tracks.frameMetres instead). The things of the world
                             are met on the way, each at its true size for the frame, coming in as it grows
                             out of a point and leaving as it fills the frame, either way: "bodies", true (all)
                             or a list of ${POWERS_BODIES.join(', ')}. "ruler", true, false or { at, from, to,
                             unit, label }, is the lensed grid in powers of ten of metres and a counter of the
                             power one cell is, with a bar one cell long, standing where the journey slows (a power passed in
                             under 0.45 s is not counted). The Milky Way and the atom's cloud
                             are flows measured in metres (flowAMetres and the like): ${POWERS_ROLES.join(', ')}
                             take flows A, B, C and B, or what "flows": { "arms": "C", "cloud": null } gives
                             (null leaves one out). Each step after the tracks it moves what its bodies need
                             (the grid, the stars, the web, the plasma, those flows, the hole carried to the
                             middle of the galaxy or the atom while their flows show, from where the film has
                             it); a key the film sets or moves itself is the film's. A flow is borrowed only while
                             its body shows and is the film's again after, with its own values; a role is left
                             out where the film lights that flow itself. "at": [x, y] is where the bodies stand, the frame's middle unless
                             given (the grid, the web and the plasma stay at the middle). Its shapes lie under
                             the film's own; the timeline names each body with the seconds it shows, and
                             words stand at a body with { "metres": [dx, dy] }. The field flies with the
                             frame's pace by scaleFlight, in as it shrinks and back as it grows, once
                             gravityInertia is below 1 (at gravityInertia 1, the default, a particle keeps the
                             flight it was born with)
}

Everything but duration is optional. Start from describe to find setting keys.

Recipes
  Zoom into the hole:      "tracks": { "cameraZoom": [[0, 1], [8, 2.5]] }
  Look beside the hole:    "tracks": { "cameraZoom": [[0, 1], [3, 3]], "cameraX": [[3, 0], [7, 4]] }
                           (radii right of the hole; a pan needs the zoom above 1)
  Pan between two holes:   "settings": { "companionSize": 0.7, "cameraZoom": 3 },
                           "tracks": { "cameraPair": [[2, -1], [6, 1]] }   (-1 main, 0 their centre, 1 second)
  Move the hole:           "tracks": { "blackHoleX": [[0, 0.3], [10, 0.7]], "blackHoleY": [[0, 0.5]] }
  Real black hole:         "preset": "Schwarzschild"   (Nature, every knob at nature's value, with no spin;
                           "Kerr" spins fast, seen side-on)
  Curved space sheet:      "settings": { "gridSheet": 0.6, "cameraYaw": 0, "cameraPitch": -65, "gridDepth": 1.2 }
                           (the sheet lies in the hole's equator, which the camera sees face on at cameraYaw 0 and
                           cameraPitch 0; a negative cameraPitch sees it at a slant, the well hanging down the screen:
                           .claude/skills/space-scene/references/knobs/three-d.md, "The sheet seen by the camera")
  A ring of matter:        "warmup": 8, "preset": "Accretion Ring"
                           (a grown look: inertia keeps the speed gravity gives, the swirl turns it, and near passes
                           close into a bright ring three radii from the hole, at any frame size, seen straight on;
                           the warm-up gathers it before the first frame. space_describe with the preset's name
                           lists what it sets; a film's own "settings" go over it)
  Matter on the sheet:     "warmup": 8, "settings": { "gridSheet": 0.85, "cameraYaw": 0, "cameraPitch": -66,
                             "cameraMoveUp": 2.5, "gridDepth": 2.4, "gridRide": 1, "gridRideReach": 9,
                             "fieldViscosity": 0.2, "lensingEnabled": false }
                           (a grown look: matter lives in the hole's equator, a disc circling on the sheet whose
                           inner edge Orbit Drag winds over the rim of the throat, where it fades down the wall; the
                           setup and the motions on it are in
                           .claude/skills/space-scene/references/craft/field.md, "On the sheet")
  Lens made visible:       "settings": { "gridSky": 0.5 }
  Stars on tight orbits:   "settings": { "orbitCount": 12, "orbitEccentricity": 0.7, "orbitTrail": 10 }
                           (eccentric orbits swing fast past the hole and slow far out, as S2 does round Sgr A*)
  A star and its planet:   "settings": { "starSystem": [
                             { "name": "Sun", "mass": 0.3, "radius": 0.35, "closest": 6, "tilt": 60, "heat": 5800 },
                             { "name": "Earth", "round": "Sun", "mass": 0.0015, "radius": 0.1, "closest": 0.7, "tilt": 60 }] }
                           (they pull each other and the hole, so bodies laid too near throw each other out: before
                           you add a planet, a moon or a flyby, or switch the list along the film, read
                           .claude/skills/space-scene/references/knobs/star-system.md, whose dry run tells what
                           becomes of every body with no picture)
  Two black holes merging: "settings": { "companionSize": 0.7, "gridSheet": 0.5 },
                           "tracks": { "companionDistance": [[0, 9], [10, 0, "in"]] }
  Slow motion at a moment: "speed": [[0, 1], [4, 1], [5, 0.15], [8, 0.15], [9, 1]]
  The field gathers into words and back:
                           "settings": { "shapeA": "ТЫ", "baseSpeed": 0, "blackHoleSize": 0 },
                           "tracks": { "shape": [[1, 0], [3, 1, "linear"], [8, 1], [10, 0, "linear"]] }
                           (the standing field round the word falls into it as toward a hole at its own moment of
                           the ramp, the nearest first, each particle to the place its own spot stands for, and
                           stays where it is let go on the way down; shapeB with shapeMorph turns the word into
                           another shape; .claude/skills/space-scene/references/knobs/shape.md, "A shape")
  The flight alone slowed: "settings": { "gravityInertia": 0 },
                           "tracks": { "baseSpeed": [[0, 0.178], [4, 0.178], [5, 0.015], [8, 0.015], [9, 0.178]] }
                           (a particle's light is its own speed on the screen, so the slowed field dims; at Inertia
                           0 the field takes a new flight at once, where at gravityInertia 1, the default, only what
                           is born after)
  A wave from the hole:    "settings": { "gridSheet": 0.5 }, "tracks": { "ringing": [[4, 0], [14, 10, "linear"]] }
  A star explodes:         "tracks": { "star": [[13.5, 0], [14, 1, "linear"], [14, 0, "hold"]],
                             "blast": [[14, 0], [44, 30, "linear"]] }
                           (the star brightens for half a second, then thirty seconds of the blast: give the
                           clock the seconds its light lasts; "settings": { "shakeAmount": 12, "cameraKick": 0.1 }
                           jolts the camera with it, "blastBirth": 1 has the field born behind the matter front)
  A hole forms:            "settings": { "blackHoleFormed": 0, "ringFormed": 0 },
                           "tracks": { "blackHoleFormed": [[2, 0], [2.5, 1, "out"]], "ringFormed": [[2.2, 0], [2.7, 1]],
                             "ringing": [[2.5, 0], [12.5, 10, "linear"]] }
  Gravity cut off and back: "tracks": { "gravityStrength": [[0, 1], [5, 0, "hold"], [9, 1, "hold"]] }
  A breath under the film: "calm": true,
                           "tracks": { "particleSize": { "keys": [[0, 1], [4, 1.8], [11, 1.8, "linear"], [19, 1]], "every": 19 } }
                           (4 s in, 7 held, 8 out, to the film's end, however long; breathe() in a script writes it)
  Letterbox for a whole film:"settings": { "letterbox": 0.12 }
  A film in black and white: "settings": { "gradeSaturation": 0 }
  A film's own colour:     "settings": { "gradeShadows": "#061420", "gradeTint": "#ffd9b0" }
                           (the grade, the last thing done to the frame: its exposure, contrast, saturation, the
                           white it stands under in kelvin, the colours of its light and its black; describe "grade")
  Grain against bands:     "settings": { "filmGrain": 0.04 }
                           (a slow dark gradient shows contours in the video; the encoder keeps grain from 0.04)
  The camera pulls back:   "tracks": { "cameraZoom": [[0, 2], [6, 1]] }   (1 is the whole picture, the widest)
  The field flies away:    "settings": { "flightDirection": -1 }   (the streaks gather at the vanishing point)
  From the universe to an atom: "warmup": 0, "settings": { "scaleFlight": 0.053, "baseSpeed": 0, "gravityInertia": 0 },
                             "powers": { "keys": [[0, 27.3], [8, 21], [16, 7.4], [26, -10]] }
                           (every body at its true size on the way, the ruler's counter, the field streaking as
                           fast as the frame shrinks and dark where it stops, which Inertia 0 lets it take at once)
  A chapter title:         "settings": { "titleEntrance": "Fades in", "titleExit": "Fades out" },
                           "tracks": { "titleText": [[12, "ACT TWO"]], "title": [[12, 0], [13, 1, "linear"], [16, 0, "hold"]],
                             "titleLeave": [[12, 0, "hold"], [15, 0], [16, 1, "linear"]] }
                           (a card that fades in over a second, stands two and fades out over one; the title is the
                           scene's own, lensed by the hole; title('ACT TWO', 4) in a script writes it)
  Words that fall into the hole: "settings": { "titleText": "ALL OF IT", "title": 1, "titleEntrance": "Fades in" },
                           "tracks": { "titleLeave": [[3, 0], [5.4, 1, "linear"]] }
                           (titleExit is "Falls into the black hole" unless set: the letters crumble to dust
                           and the hole's gravity takes them)
  In from black and out:   "fade": [[0, 1], [1.5, 0], [10.5, 0], [12, 1]]
  Words on black:          "fade": [[0, 1], [3, 1], [4.5, 0]], "captions": [{ "text": "Sagittarius A*", "from": 0.5, "to": 3.5, "at": "center" }]
  A formula beside the hole: "captions": [{ "text": "Schwarzschild radius\\nr_{s} = 2GM / c^{2}", "from": 2, "to": 8,
                             "at": [0.75, 0.3], "font": "noto", "size": 0.05, "align": "left" }]
  A counter:               "captions": [{ "text": "*{#{years:1}} billion years", "from": 2, "to": 10, "at": "top",
                             "values": { "years": [[2, 0], [10, 13.8, "linear"]] } }]
  A readout of the scene:  "captions": [{ "text": "Zoom #{cameraZoom:1}×", "from": 0, "to": 8, "at": "top" }]
  A list that builds:      "captions": [{ "text": "1. Shadow\\n2. Photon ring\\n3. Einstein ring", "from": 1, "to": 9,
                             "at": [0.2, 0.3], "align": "left", "reveal": "lines", "revealOver": 4 }]
  A label on an orbit:     "settings": { "orbitCount": 8, "orbitSize": 4 },
                           "captions": [{ "text": "Orbits at 4 radii of the shadow", "from": 2, "to": 8, "at": "hole", "radius": 4 }]
  A ring that marks a radius: "graphics": [{ "kind": "circle", "center": { "hole": [0, 0] }, "radius": 1.5, "dash": true,
                             "color": "#ffd27a", "from": 2, "to": 9, "draw": 1.5 }]
  An arrow with its label: "graphics": [{ "kind": "line", "arrow": "end", "points": [{ "hole": [5, 3] }, { "hole": [1.2, 0.7] }],
                             "from": 2, "to": 8, "draw": 1 }],
                           "captions": [{ "text": "Shadow", "from": 2.5, "to": 8, "at": { "hole": [5.6, 3.5] }, "size": 0.03 }]
  A point that travels:    "graphics": [{ "kind": "circle", "center": { "hole": ["r", 0] }, "radius": 0.15, "fill": "#ffffff",
                             "from": 2, "to": 10, "values": { "r": [[2, 8], [10, 1.5, "in"]] } }]
  A chart that fills in:   "graphics": [{ "kind": "plot", "box": [0.64, 0.14, 0.28, 0.26], "x": [1, 8], "y": [0, 1], "plate": 0.6,
                             "points": [[1, 0], [1.5, 0.58], [2, 0.71], [4, 0.87], [8, 0.94]], "xLabel": "r / r_{s}",
                             "yLabel": "dτ / dt", "marker": "r", "from": 2, "to": 12,
                             "values": { "r": [[2, 8], [12, 1, "linear"]] } }]
  A picture in a corner:   "graphics": [{ "kind": "image", "src": "films/photo.png", "center": [0.82, 0.24], "width": 0.3,
                             "from": 1, "to": 7 }]
  A glowing path, its twin: "graphics": [{ "kind": "line", "points": [[0.1, 0.4], [0.9, 0.55]], "dash": true, "opacity": 0.5 },
                             { "kind": "line", "smooth": true, "arrow": "middle", "glow": 0.012, "color": "#ffb35c",
                             "points": [[0.1, 0.4], [0.5, 0.62], [0.9, 0.55]], "draw": 2 }]
                           (the infographic look, every rule of it: craft/shapes.md, "An infographic look")
  Vertical short:         "size": "vertical", "settings": { "blackHoleY": 0.42 }
  A short for the platforms, read without sound:
                           "size": "vertical", "platforms": "all", "subtitles": { "emphasis": "box" },
                           "speech": [{ "text": "The shadow is not the hole", "from": 1, "to": 2.8 }]
                           (the subtitles stand above the platforms' captions and inside their buttons; a voiced
                           film's speech comes from its voice: scripts/voice.mjs and the film-voice skill)
  A word stressed as it is said: "captions": [{ "text": "the *{event horizon}", "from": 3, "to": 7, "emphasis": "underline",
                             "emphasisAt": 1.2 }]
  Matter told where to go: "warmup": 0, "settings": { "fieldEnabled": false, "flowA": 1.8, "flowACount": 3000,
                             "flowAFrom": 3.2, "flowATo": 3.2, "flowASpread": 1.6, "flowASwirl": 1.2, "flowALife": 10,
                             "flowATrail": 0.9, "flowASize": 1.3 }
                           (a flow, a said look: a ring round the shadow and its mirrored copy inside the lens; flowB and flowC are two more at once, a fall or an outflow by their From and To:
                           describe "flow")
  A disc as light sees it: "warmup": 0, "settings": { "fieldEnabled": false, "starsBrightness": 0, "nebula": 0,
                             "blackHoleSize": 2.5, "cameraZoom": 4, "cameraYaw": 0, "cameraPitch": -80,
                             "flowA": 1, "flowACount": 30000,
                             "flowAFrom": 4.5, "flowATo": 1.2, "flowASpread": 2, "flowASwirl": 0.6, "flowALife": 40,
                             "flowATrail": 3, "flowASize": 1, "flowAThick": 0, "flowTrace": 1 }
                           (the accretion disc of NASA's picture, 10 degrees above its plane: the far side arched over
                           the shadow, the near side across it, the underside's arc below, the approaching side bright)

Check with preview (a contact sheet of frames) before render; both take the same film.`
