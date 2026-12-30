// What a photograph of a place tells of its light over what the globe's own laws do (film_globe.ts): the fine shades of its
// clouds, its haze and its ground, laid on the world from the place the photograph was taken from.
//
// - The picture holds no light of its own. In the photograph's own view it holds how many times brighter than the globe drawn from
//   there the photograph is, colour by colour, and the globe's light at each place is multiplied by it. So the sun, the air, the
//   shapes and their shadows stay the globe's, and where nothing was told, all of it is.
// - A place is a point in space: the ground's, a cloud's at the height most of its light comes from, or past the Earth's edge the
//   lowest place of the ray. The point is looked up where the photograph's camera saw it, so what is told lies on the clouds and
//   slides with them as the globe's camera flies on.
// - A colour of the picture is the root of its share of PHOTO_STOPS to either side of 127, which is none: the smaller a difference
//   is, the finer its steps, or a smooth veil would show them.
// - A ray that passes over the Earth's edge meets air alone, and a camera sees the same light along it wherever on it it stands. So
//   what is told of the edge is looked up by how near the middle the ray passes, never by the camera's place, and holds while the sun
//   stands to the ray as it did to the photograph's (photoEdge, photoEdgeHolds). The ground is seen from a side: what is told of it
//   holds while it is seen from about the same one, by the angle at the place itself (photoGroundHolds).
//
// Two simplifications of a camera that goes where it likes (holds), taken by the operator's standing word of 09.12.2026 on 30.12.2026:
// - Over the edge the air lies in even shells: what the photograph shows of clouds there keeps its height and its place along the edge, however
//   near them the camera flies. It leaves out how they slide against the air behind; it holds within some hundred kilometers of flight, where that is under
//   two kilometers of height. Nature's would be those clouds on the maps, which end short of there.
// - Past the photograph's sides its broad tone goes on over ground nobody photographed. It holds as far as the ground beside it is alike, and so gives
//   way as the camera leaves. Nature's would be another photograph there, a picture of 5 MB and a second one read a pixel.
//
// Taken as a simplification by the operator's standing word of 09.12.2026 on 27.12.2026: what light does in a cloud finer than
// globe_clouds_light.ts follows it (hundreds of throws from droplet to droplet) is not worked out but read off a photograph of that
// cloud. It holds for the sun the photograph was taken by and for a camera near its place: as either leaves it, `share` takes it off.
import { globeView, placeAxes } from './globe_view'
import { DEGREE, EARTH_KM } from './units'

/** The most a photograph brightens or darkens the globe's light by, stops */
export const PHOTO_STOPS = 6

/** Where a photograph was taken from: the place under the camera, degrees, its height, km, the degrees its lens takes in from the
 *  picture's foot to its head, where it pointed (degrees under the level, the compass's direction) and its roll */
export interface GlobePhotoPlace {
  latitude: number
  longitude: number
  height: number
  angle: number
  down: number
  heading: number
  turn: number
}

/** Where what a photograph tells holds, for a camera that goes where it likes: the sun over the photograph's place then, the compass's direction
 *  and the height over the horizon, degrees; how much of what it tells of the ground is laid, a multiple of its share; between which places across its
 *  picture it tells anything, halves of its width from its middle; and, for one of the Earth's edge alone, the degrees of the compass to either side of its
 *  middle past which it goes on along the edge as in a mirror, 0 none */
export interface PhotoHolds {
  sun: readonly [number, number]
  ground: number
  tells: readonly [number, number]
  round: number
}

/** What a photograph tells, where it was taken from and how much of it is laid, 0 none. With no `holds` it is laid whole wherever the camera is */
export interface GlobePhoto extends GlobePhotoPlace {
  picture: ImageBitmap
  share: number
  holds?: PhotoHolds
}

// Between which of these what a photograph tells gives way to the globe's own light: the chord between the two suns, and between the two
// ways a place of the ground is seen from
const PHOTO_SUN = [0.02, 0.1, 0.15] as const
const PHOTO_ASIDE = [0.15, 0.9] as const
// How far the camera goes from the photograph's place, multiples of the way from there to the ground in its middle, while all it tells of the
// ground gives way, and one of colour alone comes in after it: evenly by the times the way has doubled, as a wheel backs a camera off
const PHOTO_LEAVES = [1, 8, 12] as const
// Over which part of the half of its picture the fine shades of the ground end toward its sides, and how many texels across the picture its broad tone has,
// which goes on past them: with nothing there a camera that backs off would see the photograph's border on the ground
const PHOTO_ENDS = 0.3
const PHOTO_BROAD = 8

const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1)
  return t * t * (3 - 2 * t)
}

/** Where a photograph was taken, kilometres from the Earth's middle on the world, its sun there, and how far off the ground in its middle lies, the
 *  Earth's edge where that looks past it */
export function photoStands (photo: GlobePhotoPlace & { sun: readonly [number, number] }) {
  const [east, north, up] = placeAxes(photo.latitude, photo.longitude)
  const far = EARTH_KM + photo.height
  const [azimuth, height] = photo.sun.map(angle => angle * DEGREE)
  const falls = far * Math.sin(photo.down * DEGREE)
  const edge = far * far - EARTH_KM * EARTH_KM
  return {
    at: up.map(v => v * far),
    sun: [0, 1, 2].map(k => Math.cos(height) * (Math.cos(azimuth) * north[k] + Math.sin(azimuth) * east[k]) + Math.sin(height) * up[k]),
    shows: falls * falls > edge ? falls - Math.sqrt(falls * falls - edge) : Math.sqrt(edge)
  }
}

/** Of a place's photographs, each told by how far the camera is from where it was taken, km, how far off what it shows lies, the chord between
 *  its sun and the one now, and its `colour` where it tells colour alone: which is laid, -1 none, how much of it, and of its ground */
export function photoLaid (photos: readonly { away: number, shows: number, parted: number, colour?: number }[]) {
  const doubled = (times: number) => Math.log2(Math.max(times, 1))
  const leaves = ({ away, shows }: typeof photos[number], from: 0 | 1) => 1 - smooth(doubled(PHOTO_LEAVES[from]), doubled(PHOTO_LEAVES[from + 1]), doubled(away / shows))
  const lit = ({ parted }: typeof photos[number], from: 0 | 1) => 1 - smooth(PHOTO_SUN[from], PHOTO_SUN[from + 1], parted)
  const coloured = photos.findIndex(({ colour }) => colour)
  let best = -1
  for (let at = 0; at < photos.length; at++) if (!photos[at].colour && (best < 0 || photos[at].parted < photos[best].parted)) best = at
  // With none of colour to come after it, what it tells of the Earth's edge has no end: each ray asks its own sun
  if (coloured < 0) return { at: best, share: best < 0 ? 0 : 1, ground: best < 0 ? 0 : leaves(photos[best], 0) }
  const colour = (photos[coloured].colour ?? 0) * (1 - (best < 0 ? 0 : leaves(photos[best], 1) * lit(photos[best], 1)))
  const share = best < 0 ? 0 : leaves(photos[best], 0) * lit(photos[best], 0)
  return colour > share ? { at: coloured, share: colour, ground: 1 } : { at: best, share, ground: 1 }
}

/** How the photograph's camera saw the world: its turn from the world's directions to its own, row after row, its place along its own directions, km, and the
 *  tangents of half its picture's width and height and of one of its pixels */
export function photoView (photo: GlobePhotoPlace, wide: number, tall: number) {
  const { turn, eye } = globeView({
    ...photo, lightX: 0, lightY: 0, swingX: 0, swingY: 0, orbit: { ...photo, falloff: 0, sunAzimuth: 0, sunHeight: 0 }
  })
  const half = Math.tan(photo.angle * Math.PI / 360)
  // globeView's goes from the camera's directions to the world's: the turn back is its columns
  return { turn: [0, 1, 2].flatMap(row => [turn[row], turn[3 + row], turn[6 + row]]), eye: eye ?? [0, 0, 0] as const, lens: [half * wide / tall, half, 2 * half / tall] as const }
}

/** What a photograph's camera saw a ray over the Earth's edge by, and how far what it tells holds: `photoEdge(side, near)` is the place of its own
 *  picture where a ray passes as near the middle, km, as one that passes on the side `side` does, a unit; the two of `Holds` are shares. All along that camera's directions.
 *  `photoAt(from, half)`: where the photograph holds a place, told from its camera along its own directions, km: across and up from its middle in halves of its sides, and how far
 *  before the camera it lay. `photoTells(place, wide)`: what the light of the place is multiplied by, seen by a pixel so wide, km */
export const PHOTO_GLSL = `
uniform mat3 u_photoTurn;  // a direction of the world as the photograph's camera sees it: x right, y up, z toward it
uniform vec3 u_photoEye;   // that camera's place from the globe's middle along those, km
uniform float u_photoUnit; // 0 where the picture lies on the unit of the night's lights, 1 on the water's
uniform vec4 u_photoLens;  // the tangents of half the picture's width and height, that of a pixel of it, and how much of it is laid
uniform vec3 u_photoSun;   // the way to the sun then, along its camera's directions
uniform vec4 u_photoHolds; // 1 where it is asked how far it holds, how much of its ground is laid, the level of its picture that holds its broad tone, and the radians PhotoHolds' round tells
uniform vec2 u_photoTells; // from where to where across its picture it tells, halves of its width
vec3 photoAt (vec3 from, vec2 half_) {
  return vec3(from.xy / (-from.z * half_), -from.z);
}
vec3 photoEdge (vec3 side, float near) {
  float far = length(u_photoEye);
  vec3 up = u_photoEye / far;
  vec3 level = side - up * dot(side, up);
  level /= max(length(level), 1e-6);
  float a = u_photoHolds.w;
  if (a > 0.0) {
    vec3 ahead = normalize(up * up.z - vec3(0.0, 0.0, 1.0));
    vec3 right = cross(ahead, up);
    float around = atan(dot(level, right), dot(level, ahead));
    around = a - abs(mod(around + a, 4.0 * a) - 2.0 * a);
    level = ahead * cos(around) + right * sin(around);
  }
  float c = min(near / far, 1.0);
  return near * (up * c + level * sqrt(1.0 - c * c));
}
// By where the sun stands to the ray: over the level where it passes, along it, and to its side, either side alike in an air that lies in shells. One that is
// mirrored along the edge holds as far to the side as it reaches itself
float photoEdgeHolds (vec3 side, vec3 toward, vec3 sun, vec3 its) {
  vec3 up = normalize(its);
  vec3 back = normalize(u_photoEye - its);
  float aside = abs(dot(sun, cross(side, toward)));
  aside = u_photoHolds.w > 0.0 ? max(aside - sin(u_photoHolds.w), 0.0) : aside - abs(dot(u_photoSun, cross(up, back)));
  vec3 apart = vec3(dot(sun, side) - dot(u_photoSun, up), dot(sun, toward) - dot(u_photoSun, back), aside);
  return 1.0 - smoothstep(${PHOTO_SUN[0].toFixed(3)}, ${PHOTO_SUN[1].toFixed(3)}, length(apart));
}
float photoGroundHolds (vec3 from, vec3 toward, vec3 sun) {
  return (1.0 - smoothstep(${PHOTO_SUN[0].toFixed(3)}, ${PHOTO_SUN[1].toFixed(3)}, length(sun - u_photoSun)))
    * (1.0 - smoothstep(${PHOTO_ASIDE[0].toFixed(3)}, ${PHOTO_ASIDE[1].toFixed(3)}, length(toward + normalize(from)))) * u_photoHolds.y;
}
vec3 photoRead (vec2 there, float level) {
  return (u_photoUnit < 0.5 ? textureLod(u_lights, there, level) : textureLod(u_water, there, level)).rgb * (255.0 / 127.0) - 1.0;
}
// The ground's: its fine shades inside the picture, and its broad tone past its sides and behind its camera
vec3 photoGround (vec3 from, float wide, float share) {
  vec2 at = from.xy / (max(-from.z, 1.0) * u_photoLens.xy);
  vec2 low = vec2(u_photoTells.x, -1.0);
  vec2 high = vec2(u_photoTells.y, 1.0);
  vec2 inside = min(at - low, high - at);
  float fine = from.z < 0.0 ? smoothstep(0.0, ${PHOTO_ENDS.toFixed(2)}, min(inside.x, inside.y)) : 0.0;
  vec2 kept = clamp(at, low + ${PHOTO_ENDS.toFixed(2)}, high - ${PHOTO_ENDS.toFixed(2)});
  vec3 told = photoRead(vec2(0.5 + 0.5 * kept.x, 0.5 - 0.5 * kept.y), u_photoHolds.z);
  if (fine > 0.0) told = mix(told, photoRead(vec2(0.5 + 0.5 * at.x, 0.5 - 0.5 * at.y), max(log2(wide / (-from.z * u_photoLens.z)), 0.0)), fine);
  return exp2(${PHOTO_STOPS.toFixed(1)} * share * told * abs(told));
}
// Of a place of the world, on a ray toward the camera that passes near km from the middle on that side of it, a unit, under a sun that way
vec3 photoTells (vec3 place, vec3 side, vec3 toward, float near, vec3 sun, float wide) {
  if (u_photoLens.w <= 0.0) return vec3(1.0);
  vec3 from = u_photoTurn * place - u_photoEye;
  float holds = 1.0;
  if (u_photoHolds.x > 0.0) {
    vec3 passes = u_photoTurn * side;
    vec3 back = u_photoTurn * toward;
    vec3 lit = u_photoTurn * sun;
    if (near > ${EARTH_KM.toFixed(1)}) {
      vec3 its = photoEdge(passes, near);
      from = its - u_photoEye;
      holds = photoEdgeHolds(passes, back, lit, its);
    } else holds = photoGroundHolds(from, back, lit);
    if (holds <= 0.0) return vec3(1.0);
    if (near <= ${EARTH_KM.toFixed(1)}) return photoGround(from, wide, u_photoLens.w * holds);
  }
  vec3 at = photoAt(from, u_photoLens.xy);
  // Of the ground's far side it tells nothing; a little past its own horizon the edge of the air is still its
  float faces = -dot(from + u_photoEye, from) / (length(from + u_photoEye) * length(from));
  if (at.z <= 0.0 || faces < -0.04) return vec3(1.0);
  vec2 edge = 1.0 - abs(at.xy);
  // It gives way to the globe's own light over the last of its sides
  float share = u_photoLens.w * holds * smoothstep(0.0, 0.04, min(edge.x, edge.y)) * smoothstep(-0.04, -0.015, faces);
  if (share <= 0.0) return vec3(1.0);
  float level = max(log2(wide / (at.z * u_photoLens.z)), 0.0);
  vec2 there = vec2(0.5 + 0.5 * at.x, 0.5 - 0.5 * at.y);
  vec3 told = photoRead(there, level);
  return exp2(${PHOTO_STOPS.toFixed(1)} * share * told * abs(told));
}
`

/** Hands the globe's program a photograph's camera, or that there is none. Its picture lies on the unit of the night's lights, or `onWater` where the
 *  globe has those and no sea: all sixteen are taken */
export function photoNumbers (gl: WebGL2RenderingContext, program: WebGLProgram, photo: GlobePhoto | null, onWater: boolean) {
  const lens = gl.getUniformLocation(program, 'u_photoLens')
  if (!photo) {
    gl.uniform4f(lens, 1, 1, 1, 0)
    return
  }
  const view = photoView(photo, photo.picture.width, photo.picture.height)
  gl.uniformMatrix3fv(gl.getUniformLocation(program, 'u_photoTurn'), true, view.turn)
  gl.uniform3f(gl.getUniformLocation(program, 'u_photoEye'), view.eye[0], view.eye[1], view.eye[2])
  gl.uniform1f(gl.getUniformLocation(program, 'u_photoUnit'), onWater ? 1 : 0)
  gl.uniform4f(lens, view.lens[0], view.lens[1], view.lens[2], photo.share)
  const { holds } = photo
  const { sun } = holds ? photoStands({ ...photo, sun: holds.sun }) : { sun: [0, 0, 0] }
  const seen = [0, 1, 2].map(row => view.turn[3 * row] * sun[0] + view.turn[3 * row + 1] * sun[1] + view.turn[3 * row + 2] * sun[2])
  gl.uniform3f(gl.getUniformLocation(program, 'u_photoSun'), seen[0], seen[1], seen[2])
  gl.uniform4f(gl.getUniformLocation(program, 'u_photoHolds'), holds ? 1 : 0, holds?.ground ?? 1, Math.log2(photo.picture.width / PHOTO_BROAD), (holds?.round ?? 0) * DEGREE)
  gl.uniform2f(gl.getUniformLocation(program, 'u_photoTells'), holds?.tells[0] ?? -1, holds?.tells[1] ?? 1)
}
