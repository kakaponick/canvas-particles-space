// The real Earth (Earth's Light above 0), a body of the scene in the hole's stead: its size, mass and pull on the field, how the
// camera flies round it and where the sun stands, each frame. earth_painter.ts paints its picture on a canvas of its own, by the
// globe's laws a film draws by (globe_draw.ts), and earth_pass.ts lays it into the scene.
//
// - The scene's resting camera is the spacecraft as the flight starts, so the field comes on from where it looks. The Earth's middle
//   stands Black Hole Depth from it, below its sight, which makes the Earth Height a length of the scene, and the Earth is the unit
//   of every length counted in the hole's radii. The lens is Earth's Lens (focalOf in camera_pose.ts), and the flight carries the
//   camera round that middle under the viewer's own turns and moves (carryCamera).
// - The camera flies free: round the Earth's middle on a circle, a whole turn in the time gravity gives its height (92.7
//   minutes at 419 km), while the Earth turns under it once in a sidereal day. The lens keeps its angle to the way it flies, as a
//   station's window does, and the sun stands still among the stars.
// - The field's matter falls to it by the same G M on the same clock, so what circles at the camera's height keeps beside it. The
//   air takes what falls EARTH_BURNS up. What passes behind the Earth is hidden and what enters its shadow goes dark
//   (step_earth.ts).
// - Earth's Time runs all of that: 1 as in life, 0 a camera that stands still over its place, and nothing pulled.
// - Past Stretch kilometres the ground is back where the flight started, its last picture giving way to the first: a place's fine
//   maps end some way on. A lap's picture flies on along its own way while it goes, and so do the camera and the matter: the Earth
//   alone is turned back under them.
//
// Taken as simplifications by the operator's standing word of 09.12.2026 on 27.12.2026:
// - the Earth is a ball and its pull a point's. Its flattening moves the ground by up to 14 km to or from the camera, 3 hundredths
//   of a station's height, and turns the plane of the flight by 5 degrees a day: with it a stretch of ten minutes ends 2 km aside.
//   It would cost a few numbers a frame, but every map and photograph's place is told over a ball;
// - the sun stands still among the stars, where it goes a degree a day: over a day of flight it is a degree off;
// - the air takes matter whole at one height and leaves no light of it, where a grain burns over the last 30 km as a meteor, and it
//   does not dim matter seen through its edge. It holds outside the lowest 100 km: 7 pixels at the limb from a station's height.
//   Nature's would be a law of a meteor's heat for each falling grain, and the air's thickness along each stroke's line of sight.
import type { SimulationSettings } from './simulation_presets'
import { cameraPose, focalOf, type CameraLaid } from './camera_pose'
import { DEGREE, EARTH_DAY, EARTH_GM, EARTH_KM, SHADOW_RADII, type World } from './units'

const FULL_TURN = 2 * Math.PI

/** What the camera flies over: the maps the Earth wears there (earth_places.ts), in the order of the setting */
export const EARTH_PLACES = ['whole Earth', 'Nile', 'Pacific'] as const
/** How finely a ray goes through the clouds' volume; the first leaves them out */
export const EARTH_CLOUDS = ['none', 'quick', 'fine', 'finest'] as const

/** The lowest the camera flies, kilometres: the air's law follows a ray from outside the air, which is 110 thick */
export const EARTH_LOWEST = 120
/** How high the air takes what falls in, kilometres: grains and stones that come in at orbital speeds and past them end between 100
 *  and 70 (Ceplecha and others 1998) */
export const EARTH_BURNS = 80

// The world's light is no slower than this many times what skims the ground, on the picture's clock: matter falls by Newton's law to
// a ten-thousandth. In life it is 38 000 times, whose energies a card's 32-bit numbers would not tell from rest (boundTo in
// step_laws.ts)
const LIGHT_LEAST = 100
// The camera of a flight that starts over goes back in the scene too once it is past this many radians, or it would leave the field,
// which is made ahead of where it started
const CARRIED_MOST = 0.35
// The least share of a hole's mass its pull is told as, against a division by none: Earth's Time 0
const MASS_LEAST = 1e-12

/** The settings a picture takes as they are, by the store's keys */
export const EARTH_LOOK = [
  'earthClouds', 'earthWind', 'earthPhoto', 'earthAir', 'earthOzone', 'earthNight', 'earthExposure', 'earthWhite', 'earthContrast', 'earthColor', 'earthClear',
  'earthFalloff'
] as const
export type EarthLook = Record<typeof EARTH_LOOK[number], number>

/** Where a camera of the Earth stands and looks */
export interface EarthView {
  /** The turn from the camera's directions (x right, y up, z toward the camera) to the world's (x at 0 degrees east on the equator,
   *  z north), row after row */
  turn: Float64Array
  /** The camera's place from the Earth's middle along its own directions, kilometres */
  eye: Float64Array
  /** The sun's direction, seen from the camera */
  sun: Float64Array
}

export interface EarthFrame {
  /** Its light, a multiple of the picture's own; 0 none, and no Earth */
  light: number
  place: number
  look: EarthLook
  /** The tangent of half the angle the lens takes in from the frame's foot to its head */
  lens: number
  /** Seconds of life flown since the camera was aimed */
  run: number
  /** How many times it was aimed anew: a picture of another aim is of another place */
  aim: number
  /** Whether it was this frame, or the Earth came or went, or the camera went back to where it started: it has cut */
  cut: boolean
  /** How many times it has started over, and how much of the new lap's picture shows over the last one's */
  lap: number
  arrived: number
  /** Seconds that takes */
  dissolve: number
  /** Seconds of life flown in this lap, and those a lap takes */
  flown: number
  lapTakes: number
  /** The camera of this lap, and that of the last one flying on */
  views: readonly [EarthView, EarthView]
  /** What it was aimed by */
  aimed: Float64Array
  /** The frame's seconds */
  dt: number
  /** As it stands in the scene: its radius, CSS pixels at its distance; kilometres a unit of the scene; the share of the mass of a
   *  hole whose shadow is that wide; and how far from its middle it takes matter, in its radii */
  radius: number
  unit: number
  mass: number
  takes: number
  /** How far the flight has carried the camera round it, radians, and how many times the camera went back */
  carried: number
  returns: number
  /** How the lens is held: its right, down and ahead, the scene's x, y and z, row after row, along the way flown, to its right and
   *  down to the ground; as the flight starts, and now, the viewer's turns with it */
  head: Float64Array
  held: Float64Array
  /** Its axis, to the north, and the way to the sun, along the scene's own axes */
  north: Float64Array
  sun: Float64Array
  work: Float64Array
}

const createView = (): EarthView => ({ turn: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), eye: new Float64Array(3), sun: new Float64Array([0, 0, 1]) })

export function createEarthFrame (): EarthFrame {
  const look = {} as EarthLook
  for (const key of EARTH_LOOK) look[key] = 0
  return {
    light: 0, place: 0, look, lens: 1, run: 0, aim: 0, cut: false, lap: 0, arrived: 1, dissolve: 0, flown: 0, lapTakes: Infinity, views: [createView(), createView()],
    aimed: new Float64Array(5).fill(NaN), dt: 0, radius: 0, unit: 1, mass: 0, takes: 1, carried: 0, returns: 0, head: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
    held: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), north: new Float64Array([0, 0, -1]), sun: new Float64Array([0, 0, -1]), work: new Float64Array(42)
  }
}

/** Radians a second of life a free camera goes round the Earth's middle at a height, km */
export const earthRate = (height: number) => Math.sqrt(EARTH_GM / (EARTH_KM + height) ** 3)
const earthHeightOf = (state: SimulationSettings) => Math.max(state.earthHeight, EARTH_LOWEST)
/** Kilometres of ground a second of life it passes over, were the Earth not turning */
export const earthPace = (height: number) => earthRate(height) * EARTH_KM

// Turns the three numbers of `v` at `at` about the world's axis, by the sine and cosine of the angle
function turnAbout (v: Float64Array, at: number, cos: number, sin: number) {
  const x = v[at]
  const y = v[at + 1]
  v[at] = x * cos - y * sin
  v[at + 1] = x * sin + y * cos
}

/**
 * Lays what a flight `life` seconds of life past its start goes by into `work`, along the axes of the Earth, which turns under it: 0
 * up from the ground, 3 the way flown, 6 to its right, 9 the sun.
 */
function layFlight (work: Float64Array, state: SimulationSettings, life: number) {
  const lat = state.earthLatitude * DEGREE
  const lon = state.earthLongitude * DEGREE
  const course = state.earthCourse * DEGREE
  // Up at the start, along the way flown and to its right, in the axes of the stars, which are the Earth's as it starts
  const upX = Math.cos(lat) * Math.cos(lon)
  const upY = Math.cos(lat) * Math.sin(lon)
  const upZ = Math.sin(lat)
  const eastX = -Math.sin(lon)
  const eastY = Math.cos(lon)
  const northX = -Math.sin(lat) * Math.cos(lon)
  const northY = -Math.sin(lat) * Math.sin(lon)
  const northZ = Math.cos(lat)
  const cc = Math.cos(course)
  const sc = Math.sin(course)
  const wayX = northX * cc + eastX * sc
  const wayY = northY * cc + eastY * sc
  const wayZ = northZ * cc
  // The sun over the ground the camera starts from
  const azimuth = state.earthSunAt * DEGREE
  const level = Math.cos(state.earthSunUp * DEGREE)
  const climbs = Math.sin(state.earthSunUp * DEGREE)
  const toNorth = level * Math.cos(azimuth)
  const toEast = level * Math.sin(azimuth)
  const angle = earthRate(earthHeightOf(state)) * life
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  work[0] = upX * c + wayX * s
  work[1] = upY * c + wayY * s
  work[2] = upZ * c + wayZ * s
  work[3] = wayX * c - upX * s
  work[4] = wayY * c - upY * s
  work[5] = wayZ * c - upZ * s
  work[6] = eastX * cc - northX * sc
  work[7] = eastY * cc - northY * sc
  work[8] = -northZ * sc
  work[9] = northX * toNorth + eastX * toEast + upX * climbs
  work[10] = northY * toNorth + eastY * toEast + upY * climbs
  work[11] = northZ * toNorth + upZ * climbs
  // The Earth turns east under it all
  const spun = -life * FULL_TURN / EARTH_DAY
  const cosSpun = Math.cos(spun)
  const sinSpun = Math.sin(spun)
  for (let at = 0; at < 12; at += 3) turnAbout(work, at, cosSpun, sinSpun)
}

/**
 * How the lens is held over the ground, into `head`: its right, down and ahead, row after row, each along the way flown, to its right
 * and down.
 */
export function layEarthHead (head: Float64Array, state: SimulationSettings) {
  const aside = (state.earthHeading - state.earthCourse) * DEGREE
  const ca = Math.cos(aside)
  const sa = Math.sin(aside)
  const cd = Math.cos(state.earthDown * DEGREE)
  const sd = Math.sin(state.earthDown * DEGREE)
  // Rolled the way the clock does not go, as a film's globe is
  const cr = Math.cos(-state.earthRoll * DEGREE)
  const sr = Math.sin(-state.earthRoll * DEGREE)
  // Level to the right, and up along the picture
  const upWay = ca * sd
  const upSide = sa * sd
  head[0] = -sa * cr + upWay * sr
  head[1] = ca * cr + upSide * sr
  head[2] = -cd * sr
  head[3] = -sa * sr - upWay * cr
  head[4] = ca * sr - upSide * cr
  head[5] = cd * cr
  head[6] = cd * ca
  head[7] = cd * sa
  head[8] = sd
}

/**
 * Lays where the camera is `life` seconds of life past its start into `view`. `held`: how it is held, as layEarthHead tells it, and
 * `middleX`, `middleY`, `middleZ` where the Earth's middle stands from it, right, down and ahead, kilometres.
 */
export function layEarthView (
  view: EarthView, work: Float64Array, state: SimulationSettings, held: ArrayLike<number>, middleX: number, middleY: number, middleZ: number, life: number
) {
  layFlight(work, state, life)
  const { turn, eye, sun } = view
  for (let column = 0; column < 3; column++) {
    // The camera's right, up and toward it along the way flown, to its right and up from the ground there
    const flip = column === 0 ? 1 : -1
    const way = flip * held[3 * column]
    const side = flip * held[3 * column + 1]
    const up = -flip * held[3 * column + 2]
    for (let row = 0; row < 3; row++) turn[3 * row + column] = way * work[3 + row] + side * work[6 + row] + up * work[row]
    sun[column] = turn[column] * work[9] + turn[3 + column] * work[10] + turn[6 + column] * work[11]
  }
  // No lower than the painter's air lets it
  const far = Math.sqrt(middleX * middleX + middleY * middleY + middleZ * middleZ)
  const raised = far > 0 ? Math.max((EARTH_KM + EARTH_LOWEST) / far, 1) : 1
  eye[0] = -middleX * raised
  eye[1] = middleY * raised
  eye[2] = middleZ * raised
}

// Along the scene's axes, what is told along the way flown, to its right and down where the flight stands
function toScene ({ head, carried }: EarthFrame, out: Float64Array, way: number, side: number, down: number) {
  // Along those the flight started by, then along the lens's then
  const c = Math.cos(carried)
  const s = Math.sin(carried)
  const wayFirst = way * c - down * s
  const downFirst = down * c + way * s
  for (let row = 0; row < 3; row++) out[row] = head[3 * row] * wayFirst + head[3 * row + 1] * side + head[3 * row + 2] * downFirst
}

// The product of two turns, rows of `work` from `a` and `b` on, into those from `to` on
function join (work: Float64Array, a: number, b: number, to: number) {
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      work[to + 3 * row + column] = work[a + 3 * row] * work[b + column] + work[a + 3 * row + 1] * work[b + 3 + column] + work[a + 3 * row + 2] * work[b + 6 + column]
    }
  }
}

/**
 * The first stage of advance (scene.ts) after its clocks: flies the camera on by the frame's `dt` seconds and lays how the Earth
 * stands in the scene, its middle `pivot` units from the resting camera, for a frame `width` by `height` CSS pixels. Quickens the world's light
 * where matter would near it.
 */
export function standEarth (frame: EarthFrame, state: SimulationSettings, world: World, dt: number, width: number, height: number, pivot: number) {
  const stood = frame.light > 0
  frame.light = state.earth
  frame.dt = dt
  const { aimed, work } = frame
  if (frame.light <= 0) {
    aimed[0] = NaN
    frame.cut = stood
    return
  }
  // Aimed anew, or coming on, it starts over the place named
  frame.cut = aimed[0] !== state.earthLatitude || aimed[1] !== state.earthLongitude || aimed[2] !== state.earthHeight || aimed[3] !== state.earthCourse || aimed[4] !== state.earthPlace
  if (frame.cut) {
    aimed[0] = state.earthLatitude
    aimed[1] = state.earthLongitude
    aimed[2] = state.earthHeight
    aimed[3] = state.earthCourse
    aimed[4] = state.earthPlace
    frame.run = 0
    frame.returns = 0
    frame.aim++
  } else {
    frame.run += dt * state.earthTime
  }
  frame.place = Math.round(state.earthPlace)
  for (let i = 0; i < EARTH_LOOK.length; i++) frame.look[EARTH_LOOK[i]] = state[EARTH_LOOK[i]]
  frame.dissolve = state.earthDissolve
  frame.lens = Math.tan(state.earthLens * DEGREE / 2)
  const above = earthHeightOf(state)
  const lap = state.earthStretch > 0 ? state.earthStretch / earthPace(above) : Infinity
  frame.lapTakes = lap
  frame.lap = Math.floor(frame.run / lap)
  frame.flown = frame.lap > 0 ? frame.run - frame.lap * lap : frame.run
  frame.arrived = frame.lap > 0 && state.earthTime > 0 && state.earthDissolve > 0 ? Math.min(frame.flown / (state.earthTime * state.earthDissolve), 1) : 1
  // The body: what skims its ground goes `skims` CSS pixels a second on its clock, which with its radius is its G M
  const far = EARTH_KM + above
  frame.unit = far / pivot
  frame.radius = focalOf(state, width, height) * EARTH_KM / far
  const skims = earthRate(0) * state.earthTime * frame.radius
  world.light = Math.max(world.light, LIGHT_LEAST * skims)
  frame.mass = Math.max(2 * SHADOW_RADII * (skims / world.light) ** 2, MASS_LEAST)
  frame.takes = state.earthAir > 0 ? 1 + EARTH_BURNS / EARTH_KM : 1
  // Round the Earth, the camera comes back to where it started after as many laps as take it past CARRIED_MOST
  const laps = lap < Infinity ? Math.max(Math.ceil(CARRIED_MOST / (earthRate(above) * lap)), 1) : 1
  const returns = Math.floor(frame.lap / laps)
  if (returns !== frame.returns) frame.cut = true
  frame.returns = returns
  frame.carried = (earthRate(above) * (lap < Infinity ? frame.run - returns * laps * lap : frame.run)) % FULL_TURN
  layEarthHead(frame.head, state)
  layFlight(work, state, frame.flown)
  toScene(frame, frame.north, work[5], work[8], -work[2])
  toScene(
    frame, frame.sun, work[9] * work[3] + work[10] * work[4] + work[11] * work[5], work[9] * work[6] + work[10] * work[7] + work[11] * work[8],
    -(work[9] * work[0] + work[10] * work[1] + work[11] * work[2])
  )
}

/**
 * Puts the flight under the viewer's own camera (layCamera): `laid` holds the turns and moves the viewer asks for, and takes those of
 * the two together. The viewer turns, rolls and moves the picture the lens has where the flight is. Orbit Angle and Elevation turn it
 * too over a place, whose fine maps end some 20 degrees off; over the whole Earth they carry the camera round its middle, the lens
 * keeping its angle to the ground.
 */
export function carryCamera (frame: EarthFrame, laid: CameraLaid) {
  const { head, work, carried } = frame
  const { pivot } = laid
  // The flight's turn of the scene about the Earth's middle, along the lens's axes (12): the middle stands still for the camera
  const c = Math.cos(carried)
  const s = Math.sin(carried)
  for (let row = 0; row < 3; row++) {
    const way = head[3 * row] * c - head[3 * row + 2] * s
    const down = head[3 * row] * s + head[3 * row + 2] * c
    for (let column = 0; column < 3; column++) work[12 + 3 * row + column] = way * head[3 * column] + head[3 * row + 1] * head[3 * column + 1] + down * head[3 * column + 2]
  }
  // then the viewer's circle after it (21), and the viewer's head and roll after both (33)
  const round = frame.place === 0 ? 1 : 0
  cameraPose(laid.yaw * round, laid.pitch * round, 0, 0, 0, 0, 0, 0, 1, work)
  join(work, 0, 12, 21)
  cameraPose(laid.yaw * (1 - round), laid.pitch * (1 - round), laid.roll, laid.lookYaw, laid.lookPitch, 0, 0, 0, 1, work)
  join(work, 0, 21, 33)
  // Where the point the scene's camera circles, `pivot` ahead of the resting one, is seen before the head turns: beside the Earth's
  // middle, less the viewer's moves
  const fromX = -pivot * head[2]
  const fromY = -pivot * head[5]
  const fromZ = pivot * (1 - head[8])
  const x = work[21] * fromX + work[22] * fromY + work[23] * fromZ - fromX - laid.moveRight
  const y = work[24] * fromX + work[25] * fromY + work[26] * fromZ - fromY + laid.moveUp
  const z = work[27] * fromX + work[28] * fromY + work[29] * fromZ + pivot * head[8] - laid.moveIn
  // As cameraPose is told a pose: the moves of a camera that has not turned, and the one turn right, one up and one roll that give the
  // whole turn. The way it looks is (cos p sin y, -sin p, cos p cos y)
  laid.moveRight = -(work[21] * x + work[24] * y + work[27] * z)
  laid.moveUp = work[22] * x + work[25] * y + work[28] * z
  laid.moveIn = pivot - (work[23] * x + work[26] * y + work[29] * z)
  laid.yaw = 0
  laid.pitch = 0
  const lookPitch = -Math.asin(Math.min(Math.max(work[40], -1), 1))
  const lookYaw = Math.atan2(work[39], work[41])
  const cy = Math.cos(lookYaw)
  const sy = Math.sin(lookYaw)
  const sp = Math.sin(lookPitch)
  laid.lookYaw = lookYaw
  laid.lookPitch = lookPitch
  laid.roll = Math.atan2(work[33] * sp * sy + work[34] * Math.cos(lookPitch) + work[35] * sp * cy, work[33] * cy - work[35] * sy)
}

/** What the lines are sorted by, before the main hole and behind it (StepSettings of particle_simulation.ts, laid by layLensFronts) */
interface Sorted {
  focal: number
  holeDepth: number
  holeRadius: number
  holeWorldX: number
  holeWorldY: number
  holeWorldZ: number
  frontAway: number
  holeFront: number
  holeSeen: number
}

/**
 * Sorts the orbiting stars' traces and the flows before the Earth and behind it, for the camera of `pose`: those nearer than its edge
 * are laid over it. The field's strokes are hidden each by itself (step_earth.ts).
 *
 * Taken as a simplification by the operator's standing word of 09.12.2026 on 27.12.2026: the two are parted by a plane across the
 * camera's sight, through the Earth's edge where it is nearest to the middle of the frame. What it leaves out: the plane through that
 * whole edge leans toward the Earth's middle. Where it stops holding: a star within a few hundredths of the edge's distance of it,
 * seen from a low orbit toward the frame's corners, is laid over the ground there or goes behind it a little late; from where the
 * Earth is seen whole it is exact. Nature's would cost each line's corner the test a stroke takes, in every program of lines.
 */
export function sortByEarth (step: Sorted, pose: ArrayLike<number>) {
  const { holeWorldX: x, holeWorldY: y, holeDepth: pivot } = step
  const z = step.holeWorldZ - pivot
  const right = pose[0] * x + pose[1] * y + pose[2] * z + pose[9]
  const down = pose[3] * x + pose[4] * y + pose[5] * z + pose[10]
  const ahead = pose[6] * x + pose[7] * y + pose[8] * z + pose[11]
  const radius = step.holeRadius * pivot / step.focal
  const far = Math.sqrt(right * right + down * down + ahead * ahead)
  const edge = Math.sqrt(Math.max(far * far - radius * radius, 0))
  // The sines and cosines of the ways to its middle and to its edge add up to the edge's from the middle of the frame
  const near = edge * (ahead * edge + Math.sqrt(right * right + down * down) * radius) / Math.max(far * far, 1e-9)
  if (!(near > 0)) return
  step.frontAway = near * step.focal / pivot
  step.holeFront = step.frontAway
  // A hole there of no size to see: it parts what is before it from what is behind, and hides nothing
  step.holeSeen = 1e-6
}

/**
 * A stage of advance (scene.ts), the camera posed: lays what the painter sees the Earth by, and the numbers of the field's step
 * (step_earth.ts) into `step`. `x`, `y`, `z`: the Earth's middle in the scene, whose camera has the pose `pose` and circles a point
 * `pivot` units off.
 */
export function layEarth (frame: EarthFrame, step: Float32Array, state: SimulationSettings, pose: ArrayLike<number>, x: number, y: number, z: number, pivot: number) {
  if (frame.light <= 0) {
    if (step[3] !== 0) step.fill(0)
    return
  }
  const { views, work, unit, head, held, sun, flown } = frame
  const middleX = pose[0] * x + pose[1] * y + pose[2] * (z - pivot) + pose[9]
  const middleY = pose[3] * x + pose[4] * y + pose[5] * (z - pivot) + pose[10]
  const middleZ = pose[6] * x + pose[7] * y + pose[8] * (z - pivot) + pose[11]
  // How the lens is held now: the scene's turn since the flight started has gone with the way flown, so what is left of the pose is the
  // viewer's
  const c = Math.cos(frame.carried)
  const s = Math.sin(frame.carried)
  for (let row = 0; row < 3; row++) {
    const at = 3 * row
    const way = pose[at] * head[0] + pose[at + 1] * head[3] + pose[at + 2] * head[6]
    const down = pose[at] * head[2] + pose[at + 1] * head[5] + pose[at + 2] * head[8]
    held[at] = way * c + down * s
    held[at + 1] = pose[at] * head[1] + pose[at + 1] * head[4] + pose[at + 2] * head[7]
    held[at + 2] = down * c - way * s
  }
  layEarthView(views[0], work, state, held, middleX * unit, middleY * unit, middleZ * unit, flown)
  if (frame.arrived < 1) layEarthView(views[1], work, state, held, middleX * unit, middleY * unit, middleZ * unit, flown + frame.lapTakes)
  step[0] = middleX
  step[1] = middleY
  step[2] = middleZ
  step[3] = EARTH_KM / unit
  for (let row = 0; row < 3; row++) step[4 + row] = pose[3 * row] * sun[0] + pose[3 * row + 1] * sun[1] + pose[3 * row + 2] * sun[2]
  step[7] = state.earthNight
}
