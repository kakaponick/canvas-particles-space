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
//
// Taken as a simplification by the operator's standing word of 09.12.2026 on 27.12.2026: what light does in a cloud finer than
// globe_clouds_light.ts follows it (hundreds of throws from droplet to droplet) is not worked out but read off a photograph of that
// cloud. It holds for the sun the photograph was taken by and for a camera near its place: as either leaves it, `share` takes it off.
import { globeView } from './globe_view'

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

/** What a photograph tells, where it was taken from and how much of it is laid, 0 none */
export interface GlobePhoto extends GlobePhotoPlace {
  picture: ImageBitmap
  share: number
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

/** `photoAt(from, half)`: where the photograph holds a place, told from its camera along its own directions, km: across and up from its middle in halves of its sides, and how far
 *  before the camera it lay. `photoTells(place, wide)`: what the light of the place is multiplied by, seen by a pixel so wide, km */
export const PHOTO_GLSL = `
uniform mat3 u_photoTurn;  // a direction of the world as the photograph's camera sees it: x right, y up, z toward it
uniform vec3 u_photoEye;   // that camera's place from the globe's middle along those, km
uniform float u_photoUnit; // 0 where the picture lies on the unit of the night's lights, 1 on the water's
uniform vec4 u_photoLens;  // the tangents of half the picture's width and height, that of a pixel of it, and how much of it is laid
vec3 photoAt (vec3 from, vec2 half_) {
  return vec3(from.xy / (-from.z * half_), -from.z);
}
vec3 photoTells (vec3 place, float wide) {
  if (u_photoLens.w <= 0.0) return vec3(1.0);
  vec3 from = u_photoTurn * place - u_photoEye;
  vec3 at = photoAt(from, u_photoLens.xy);
  // Of the ground's far side it tells nothing; a little past its own horizon the edge of the air is still its
  float faces = -dot(from + u_photoEye, from) / (length(from + u_photoEye) * length(from));
  if (at.z <= 0.0 || faces < -0.04) return vec3(1.0);
  vec2 edge = 1.0 - abs(at.xy);
  // It gives way to the globe's own light over the last of its sides
  float share = u_photoLens.w * smoothstep(0.0, 0.04, min(edge.x, edge.y)) * smoothstep(-0.04, -0.015, faces);
  if (share <= 0.0) return vec3(1.0);
  float level = max(log2(wide / (at.z * u_photoLens.z)), 0.0);
  vec2 there = vec2(0.5 + 0.5 * at.x, 0.5 - 0.5 * at.y);
  vec3 told = (u_photoUnit < 0.5 ? textureLod(u_lights, there, level) : textureLod(u_water, there, level)).rgb * (255.0 / 127.0) - 1.0;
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
}
