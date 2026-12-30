// The real Earth, a row of the star system's list (Face "earth" of star_system.ts): how the camera flies round it, how it is turned
// and where the sun stands, each frame. Its place, its radius and its mass are its row's. earth_painter.ts paints its picture on a
// canvas of its own, by the globe's laws a film draws by (globe_draw.ts), and earth_pass.ts lays it into the scene. The painter is
// one, so of several such rows the one the camera is nearest is painted and the others wear a planet's map (chooseGlobe of
// system_light.ts).
//
// - The flight (Camera, `earthFlight`) is a camera that goes round the row. The scene's resting camera is the spacecraft as the flight starts, so
//   the field comes on from where it looks. The Earth's middle stands Black Hole Depth from it, below its sight, which makes Earth
//   Height a length of the scene and gives every other length its size through the row's Radius. The lens is Earth's Lens (focalOf in
//   camera_pose.ts). The flight carries the camera round that middle under the viewer's own turns and moves (carryCamera), and goes
//   with the row wherever its orbit takes it (rideRow).
// - With no hole the list's first row is the centre: an Earth there is the main body, by its own mass, for the field's matter too
//   (layStead of hole_stead.ts). On an orbit it is a body like any other.
// - The camera flies free: round the Earth's middle on a circle, a whole turn in the time gravity gives its height (92.7
//   minutes at 419 km), while the Earth turns under it once in a sidereal day. The lens keeps its angle to the way it flies, as a
//   station's window does, and the sun stands still among the stars.
// - The field's matter falls to it by the same G M on the same clock, so what circles at the camera's height keeps beside it. The
//   air takes what falls EARTH_BURNS up. What passes behind the Earth is hidden and what enters its shadow goes dark
//   (step_ball.ts).
// - While the camera flies, Earth's Time is the clock of all the scene: the world's light is laid so that the row's own mass turns
//   what circles it as many times faster than in life (1 as in life, 0 a camera that stands still over its place, and nothing
//   pulled). So a row as light as the Earth is beside its size has nature's light, 38 000 times what skims the ground, and a heavier
//   one a slower light. With no flight the clock is the scene's, and the Earth turns by what its mass makes of it.
// - The list's stars light it: the one that throws the most on it is the painter's sun, where it stands. With none the sun is told
//   by two angles over the ground the flight starts from, and it lights the other worlds of the list too.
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
//
// And by the same word on 28.12.2026:
// - a picture has one sun, a point, seen from the ground under the camera. It leaves out a second star's light and how the way to the
//   star changes over the ground. It holds while one star gives nearly all the light from farther than some 60 of the Earth's radii,
//   where the way changes by a degree. Nature's would be the air's and the clouds' march once more a star, a picture's whole time;
// - the ball is painted by rays its own mass does not bend. It holds while its Schwarzschild radius is under a thousandth of its
//   radius: past it the edge stands a tenth of a degree wide of its place. Nature's would be the turn of each ray in the painter
//   (faceTurn of system_shaders.ts), some 2 % of a picture's time.
import type { SimulationSettings } from './simulation_presets'
import { cameraPose, focalOf, type CameraLaid } from './camera_pose'
import { starLight } from './black_body'
import { createSceneColor } from './scene_color'
import { SYSTEM_MOST, flownEarth, readStarSystem, type SystemBody } from './star_system'
import { DEGREE, EARTH_DAY, EARTH_GM, EARTH_KM, LIGHT_KM_S, LIGHT_SPEED, SHADOW_RADII, SUN_KELVIN, lifeSizeBy, type World } from './units'

const FULL_TURN = 2 * Math.PI

/** What the camera flies over: the maps the Earth wears there (earth_places.ts), in the order of the setting */
export const EARTH_PLACES = ['whole Earth', 'Nile', 'Pacific'] as const
/** Whose camera sees it, in the order of the setting: the scene's own, or the spacecraft's that flies round it */
export const EARTH_CAMERAS = ['the scene\'s', 'a spacecraft\'s'] as const
/** How finely a ray goes through the clouds' volume; the first leaves them out */
export const EARTH_CLOUDS = ['none', 'quick', 'fine', 'finest'] as const

/** The lowest the camera flies, kilometres: the air's law follows a ray from outside the air, which is 110 thick */
export const EARTH_LOWEST = 120
/** How high the air takes what falls in, kilometres: grains and stones that come in at orbital speeds and past them end between 100
 *  and 70 (Ceplecha and others 1998) */
export const EARTH_BURNS = 80

// The Earth's own Schwarzschild radius over its radius: no row is lighter for its size, or light would outrun nature's
const EARTH_DEEP = 2 * EARTH_GM / (LIGHT_KM_S * LIGHT_KM_S * EARTH_KM)
/** The Mass of a row a Radius of 1 wide under whose flight light goes 100 times as fast as what skims the ground, on the picture's clock:
 *  matter falls by Newton's law to a ten-thousandth. In life it is 38 000 times, whose energies a card's 32-bit numbers would not
 *  tell from rest (boundTo in step_laws.ts) */
export const EARTH_MATTER_MASS = 0.00052
// The camera of a flight that starts over goes back in the scene too once it is past this many radians, or it would leave the field,
// which is made ahead of where it started
const CARRIED_MOST = 0.35
// The least share of a hole's mass its pull is told as, against a division by none: Earth's Time 0; and the least Radius
const MASS_LEAST = 1e-12
const RADIUS_LEAST = 1e-6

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
  /** Its row in the list, -1 while the scene has no real Earth to paint: the flight's, or the one the camera is nearest */
  row: number
  /** Whether the scene's camera flies round it; whether it is the main body, in the place of a hole that is not there */
  flies: boolean
  central: boolean
  /** Radians a second of life the flight goes round the Earth's middle */
  rate: number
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
  /** As it stands in the scene: its radius, CSS pixels at the pivot's distance, and in Schwarzschild radii of the hole; the shadow's
   *  radius its row's Radius counts in, the same pixels; kilometres a unit of the scene; its share of the hole's mass; how far
   *  from its middle it takes matter, in shadow radii */
  radius: number
  size: number
  shadow: number
  unit: number
  /** Kilometres a Schwarzschild radius of the hole is (lifeSizeBy), worked out for a row `measured` of them wide */
  km: number
  measured: number
  mass: number
  takes: number
  /** Seconds of life a second of the scene is, and the share of its light's speed that is the same speed in life's */
  clock: number
  slower: number
  /** Where its middle is seen, from the camera, right, down and ahead, scene units (chooseGlobe of system_light.ts) */
  middle: Float64Array
  /** What the list's light law tells of it (layOthers of system_light.ts): the others from its middle in the camera's frame and their
   *  radii, four numbers each, in Schwarzschild radii of the hole; how many; a bit for each that may stand before the star; and the
   *  star's place among them, -1 while the sun is told by its angles */
  others: Float32Array
  count: number
  shades: number
  star: number
  /** Whether any of them is seen behind the Earth, and a bit for each that is seen before it */
  behind: boolean
  before: number
  /** How bright and of what colour its light is there, over the Sun's at its worlds' own distance */
  sunlit: Float32Array
  /** How far the flight has carried the camera round it, radians, and how many times the camera went back */
  carried: number
  returns: number
  /** How the lens is held: its right, down and ahead, the scene's x, y and z, row after row, along the way flown, to its right and
   *  down to the ground; as the flight starts, and now, the viewer's turns with it */
  head: Float64Array
  held: Float64Array
  /** Its own directions along the scene's axes, three numbers each: 0 degrees east on the equator, 90 degrees east, the north pole;
   *  and the way to the sun told by its angles */
  axes: Float64Array
  north: Float64Array
  sun: Float64Array
  work: Float64Array
}

const createView = (): EarthView => ({ turn: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), eye: new Float64Array(3), sun: new Float64Array([0, 0, 1]) })

export function createEarthFrame (): EarthFrame {
  const look = {} as EarthLook
  for (const key of EARTH_LOOK) look[key] = 0
  const axes = new Float64Array([1, 0, 0, 0, 0, 1, 0, 0, -1])
  return {
    row: -1, flies: false, central: false, size: 1, shadow: 0, km: 1, measured: NaN, clock: 0, slower: 1, middle: new Float64Array(3), others: new Float32Array(4 * SYSTEM_MOST), count: 0,
    shades: 0, star: -1, behind: false, before: 0, sunlit: new Float32Array([1, 1, 1]), axes,
    light: 0, place: 0, look, lens: 1, run: 0, aim: 0, cut: false, lap: 0, arrived: 1, dissolve: 0, flown: 0, lapTakes: Infinity, views: [createView(), createView()],
    aimed: new Float64Array(6).fill(NaN), dt: 0, radius: 0, unit: 1, mass: 0, takes: 1, carried: 0, rate: 0, returns: 0, head: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
    held: new Float64Array([1, 0, 0, 0, 1, 0, 0, 0, 1]), north: axes.subarray(6), sun: new Float64Array([0, 0, -1]), work: new Float64Array(42)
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
 * up from the ground, 3 the way flown, 6 to its right, 9 the sun its angles tell. `rate`: radians a second of life it goes round.
 */
function layFlight (work: Float64Array, state: SimulationSettings, life: number, rate: number) {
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
  const angle = rate * life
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
 * and down. `down`: degrees under the level it looks; with no flight the resting camera has the place told in its middle, 90.
 */
export function layEarthHead (head: Float64Array, state: SimulationSettings, down = state.earthDown) {
  const aside = (state.earthHeading - state.earthCourse) * DEGREE
  const ca = Math.cos(aside)
  const sa = Math.sin(aside)
  const cd = Math.cos(down * DEGREE)
  const sd = Math.sin(down * DEGREE)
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
 * `middleX`, `middleY`, `middleZ` where the Earth's middle stands from it, right, down and ahead, kilometres. `rate`: layFlight's.
 */
export function layEarthView (
  view: EarthView, work: Float64Array, state: SimulationSettings, held: ArrayLike<number>, middleX: number, middleY: number, middleZ: number, life: number,
  rate = earthRate(earthHeightOf(state))
) {
  layFlight(work, state, life, rate)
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

// Along the scene's axes, into `out` from `o` on, what is told along the way flown, to its right and down where the flight stands
function toScene ({ head, carried }: EarthFrame, out: Float64Array, o: number, way: number, side: number, down: number) {
  // Along those the flight started by, then along the lens's then
  const c = Math.cos(carried)
  const s = Math.sin(carried)
  const wayFirst = way * c - down * s
  const downFirst = down * c + way * s
  for (let row = 0; row < 3; row++) out[o + row] = head[3 * row] * wayFirst + head[3 * row + 1] * side + head[3 * row + 2] * downFirst
}

// The product of two turns, rows of `work` from `a` and `b` on, into those from `to` on
function join (work: Float64Array, a: number, b: number, to: number) {
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      work[to + 3 * row + column] = work[a + 3 * row] * work[b + column] + work[a + 3 * row + 1] * work[b + 3 + column] + work[a + 3 * row + 2] * work[b + 6 + column]
    }
  }
}

/** Lays the measures of the row `body` by the shadow's radius laid before (frame.shadow), `depth` scene units a CSS pixel at the pivot */
export function measureEarth (frame: EarthFrame, body: SystemBody, brightness: number, depth: number) {
  const wide = Math.max(body.radius, RADIUS_LEAST)
  frame.light = body.light * brightness
  frame.size = wide * SHADOW_RADII
  frame.mass = Math.max(body.mass, EARTH_DEEP * frame.size)
  frame.slower = Math.sqrt(EARTH_DEEP * frame.size / frame.mass)
  frame.radius = frame.shadow * wide
  if (frame.size !== frame.measured) {
    frame.measured = frame.size
    frame.km = lifeSizeBy(EARTH_KM, frame.size).km
  }
  frame.unit = frame.km * SHADOW_RADII / (frame.shadow * depth)
}

// How many times a second of the scene what skims the row's ground goes its radius, of light that goes `light` a second and a row `radius`
// wide in the same measure, over how many it does in life
const clockBy = (light: number, radius: number, mass: number, size: number) => light * Math.sqrt(0.5 * mass / size) / radius / earthRate(0)

/** Seconds of life in a second of the scene for the row `body`: Earth's Time while the camera flies round it, else what its mass makes of it */
export function earthClock (state: Pick<SimulationSettings, 'earthFlight' | 'earthTime' | 'blackHoleSize' | 'gridLatticeUnit' | 'systemSpeed'>, body: SystemBody) {
  if (state.earthFlight > 0) return state.earthTime
  const size = Math.max(body.radius, RADIUS_LEAST) * SHADOW_RADII
  // Light and the row's radius both as shares of the frame's short side
  const wide = (state.blackHoleSize > 0 ? state.blackHoleSize / 100 : state.gridLatticeUnit) * size / SHADOW_RADII
  return clockBy(LIGHT_SPEED, wide, Math.max(body.mass, EARTH_DEEP * size), size) * state.systemSpeed
}

/**
 * The first stage of advance (scene.ts) after its clocks: lays which row is the real Earth and flies the camera on round it by the
 * frame's `dt` seconds, its middle `pivot` units from the resting camera, for a frame `width` by `height` CSS pixels. A flight lays the
 * scene's lengths and the world's light by the row; with none the row stands in the scene's own.
 */
export function standEarth (frame: EarthFrame, state: SimulationSettings, world: World, dt: number, width: number, height: number, pivot: number) {
  const stood = frame.row >= 0
  const list = readStarSystem(state.starSystem)
  const first = flownEarth(state)
  const { aimed, work } = frame
  frame.dt = dt
  frame.flies = first >= 0 && state.earthFlight > 0
  // With no hole the list's first row is the centre
  frame.central = first === 0 && !(state.blackHoleSize > 0)
  // With no flight it is the row the camera was nearest a frame ago, which chooseGlobe asks anew
  const row = first >= 0 && !frame.flies && list[frame.row]?.face === 'earth' ? frame.row : first
  frame.row = row
  if (row < 0) {
    frame.light = 0
    aimed[0] = NaN
    frame.cut = stood
    return
  }
  const { flies } = frame
  const above = earthHeightOf(state)
  const focal = focalOf(state, width, height)
  // A flight's height gives the row its size on the picture, and by its Radius every other length. With none the row's Radius counts
  // in the hole's shadow, or in the lattice's stand-in for it (moveStarSystem)
  frame.shadow = flies ? focal * EARTH_KM / (EARTH_KM + above) / Math.max(list[row].radius, RADIUS_LEAST)
    : (state.blackHoleSize > 0 ? state.blackHoleSize / 100 : state.gridLatticeUnit) * Math.min(width, height)
  measureEarth(frame, list[row], state.systemBrightness, pivot / focal)
  frame.takes = (state.earthAir > 0 ? 1 + EARTH_BURNS / EARTH_KM : 1) * list[row].radius
  if (flies) {
    frame.clock = state.earthTime
    // The light by which its mass turns what skims its ground so fast
    if (frame.clock > 0) world.light *= frame.clock / clockBy(world.light, frame.radius, frame.mass, frame.size)
    else frame.mass = MASS_LEAST
  } else frame.clock = clockBy(world.light, frame.radius, frame.mass, frame.size) * state.systemSpeed
  // Aimed anew, or coming on, it starts over the place named
  frame.cut = aimed[0] !== state.earthLatitude || aimed[1] !== state.earthLongitude || aimed[2] !== state.earthHeight || aimed[3] !== state.earthCourse ||
    aimed[4] !== state.earthPlace || aimed[5] !== Number(flies)
  if (frame.cut) {
    aimed[0] = state.earthLatitude
    aimed[1] = state.earthLongitude
    aimed[2] = state.earthHeight
    aimed[3] = state.earthCourse
    aimed[4] = state.earthPlace
    aimed[5] = Number(flies)
    frame.run = 0
    frame.returns = 0
    frame.aim++
  } else {
    frame.run += dt * frame.clock
  }
  frame.place = Math.round(state.earthPlace)
  for (let i = 0; i < EARTH_LOOK.length; i++) frame.look[EARTH_LOOK[i]] = state[EARTH_LOOK[i]]
  frame.dissolve = state.earthDissolve
  frame.lens = height / 2 / focal
  frame.rate = flies ? earthRate(above) : 0
  const lap = flies && state.earthStretch > 0 ? state.earthStretch / earthPace(above) : Infinity
  frame.lapTakes = lap
  frame.lap = Math.floor(frame.run / lap)
  frame.flown = frame.lap > 0 ? frame.run - frame.lap * lap : frame.run
  frame.arrived = frame.lap > 0 && frame.clock > 0 && state.earthDissolve > 0 ? Math.min(frame.flown / (frame.clock * state.earthDissolve), 1) : 1
  // Round the Earth, the camera comes back to where it started after as many laps as take it past CARRIED_MOST
  const laps = lap < Infinity ? Math.max(Math.ceil(CARRIED_MOST / (frame.rate * lap)), 1) : 1
  const returns = Math.floor(frame.lap / laps)
  if (returns !== frame.returns) frame.cut = true
  frame.returns = returns
  frame.carried = (frame.rate * (lap < Infinity ? frame.run - returns * laps * lap : frame.run)) % FULL_TURN
  layEarthHead(frame.head, state, flies ? state.earthDown : 90)
  layFlight(work, state, frame.flown, frame.rate)
  for (let k = 0; k < 3; k++) toScene(frame, frame.axes, 3 * k, work[3 + k], work[6 + k], -work[k])
  toScene(
    frame, frame.sun, 0, work[9] * work[3] + work[10] * work[4] + work[11] * work[5], work[9] * work[6] + work[10] * work[7] + work[11] * work[8],
    -(work[9] * work[0] + work[10] * work[1] + work[11] * work[2])
  )
}

/**
 * Puts the flight under the viewer's own camera (layCamera): `laid` holds the turns and moves the viewer asks for, and takes those of
 * the two together. The viewer turns, rolls and moves the picture the lens has where the flight is. Orbit Angle and Elevation turn it
 * too over a place, whose fine maps end some 20 degrees off; over the whole Earth they carry the camera round its middle, the lens
 * keeping its angle to the ground. `later`: seconds of life the flight is taken on by.
 */
export function carryCamera (frame: EarthFrame, laid: CameraLaid, later = 0) {
  const { head, work } = frame
  const carried = frame.carried + later * frame.rate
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

/** How the picture of the Earth goes under the viewer's hand at one point of it */
export interface GroundUnderHand {
  // Degrees of Orbit Angle or Elevation that carry it right or down by a CSS pixel, below 0 where the camera turns its head, and the CSS pixels a radius of a move across carries it by
  degrees: number
  radius: number
}

/**
 * How far along the lens's axis the ground of a ball stands where the camera looks `across` and `up` of that axis, tangents: its middle
 * `x` right, `y` up and `z` ahead of the camera, its radius `radius`, all of one unit. Past the edge, as far as the edge is.
 */
export function farToGround (x: number, y: number, z: number, radius: number, across: number, up: number) {
  const one = 1 / Math.sqrt(1 + across * across + up * up)
  const along = (x * across + y * up + z) * one
  const over = radius * radius + along * along - x * x - y * y - z * z
  return (along - Math.sqrt(Math.max(over, 0))) * one
}

/**
 * Lays into `out` how fast the ground goes where the camera sees it `across` and `up` of the lens's axis, tangents, by a picture of
 * `focal` CSS pixels to a tangent, its zoom in it: what a hand turns and slides the view by so the ground goes with it, near or far,
 * through whatever lens. Over a place the camera turns its head, over the whole Earth it goes round the middle.
 */
export function layUnderHand (frame: EarthFrame, across: number, up: number, focal: number, out: GroundUnderHand) {
  const { eye } = frame.views[0]
  out.radius = focal * EARTH_KM / Math.max(farToGround(-eye[0], -eye[1], eye[2], EARTH_KM, across, up), 1)
  out.degrees = 1 / DEGREE / (frame.place > 0 ? -focal : out.radius)
}

/**
 * The same over a globe the camera circles, `unit` a radius of the camera's moves: the rest as farToGround takes it, of one unit, and
 * `focal` without the zoom. The zoom holds the globe's middle (layZoom), which goes aside as the camera does: a slide loses as much
 */
export function layGlobeUnderHand (
  x: number, y: number, z: number, radius: number, unit: number, across: number, up: number, focal: number, zoom: number, out: GroundUnderHand
) {
  const far = Math.max(farToGround(x, y, z, radius, across, up), 1e-3 * radius)
  out.radius = focal * unit * (zoom / far - (zoom - 1) / z)
  out.degrees = far / (DEGREE * focal * zoom * radius)
}

/**
 * Takes the flight along with its row, which stands `x`, `y`, `z` CSS pixels at the pivot's distance from where the camera of
 * `laid` and `pose` was laid to have it: the camera moves by as much, in the scene's own axes, and sees the row where it was to be.
 * `focal`: CSS pixels.
 */
export function rideRow (laid: CameraLaid, pose: Float64Array, x: number, y: number, z: number, focal: number) {
  const unit = laid.pivot / focal
  // carryCamera leaves no turn round the pivot, so the camera's own axes before its head turns are the scene's
  laid.moveRight += x * unit
  laid.moveUp -= y * unit
  laid.moveIn += z * unit
  cameraPose(laid.yaw, laid.pitch, laid.roll, laid.lookYaw, laid.lookPitch, laid.moveRight, laid.moveUp, laid.moveIn, laid.pivot, pose)
}

/**
 * Lays the sun of the list for the Earth: the one of the stars of `others` that throws the most light on it (`shine`, two numbers each:
 * SystemImage of system_light.ts), or, where the row itself holds the light, its own told by the angles. `shades`: which of them
 * may stand before it.
 */
export function sunOfEarth (frame: EarthFrame, others: Float32Array, shine: ArrayLike<number>, shades: number, count: number) {
  const { sunlit } = frame
  frame.others = others
  frame.count = count
  frame.shades = shades
  frame.star = frame.row
  sunlit.fill(1)
  if (shine[2 * frame.row] > 0) return
  let most = 0
  for (let k = 0; k < count; k++) {
    if (!(shine[2 * k] > 0)) continue
    const away2 = others[4 * k] ** 2 + others[4 * k + 1] ** 2 + others[4 * k + 2] ** 2
    const thrown = shine[2 * k] / away2
    starLight(shine[2 * k + 1], light)
    const bright = thrown * light.g
    if (bright <= most) continue
    most = bright
    frame.star = k
    starLight(SUN_KELVIN, white)
    sunlit[0] = thrown * light.r / white.r
    sunlit[1] = thrown * light.g / white.g
    sunlit[2] = thrown * light.b / white.b
  }
}
const light = createSceneColor()
const white = createSceneColor()

/**
 * A stage of advance (scene.ts), the camera posed and the list laid: lays what the painter sees the Earth by, and the numbers of the
 * field's step (step_ball.ts) into `step`. `pose`: the camera's.
 */
export function layEarth (frame: EarthFrame, step: Float32Array, state: SimulationSettings, pose: ArrayLike<number>) {
  if (frame.row < 0) return
  const { views, work, head, held, sun, flown, middle, others, star, row: at, rate } = frame
  // Kilometres a unit of the scene, whose middle is told in them
  const { unit } = frame
  // How the lens is held now: the scene's turn since the flight started has gone with the way flown, so what is left of the pose is the
  // viewer's
  const c = Math.cos(frame.carried)
  const s = Math.sin(frame.carried)
  for (let row = 0; row < 3; row++) {
    const from = 3 * row
    const way = pose[from] * head[0] + pose[from + 1] * head[3] + pose[from + 2] * head[6]
    const down = pose[from] * head[2] + pose[from + 1] * head[5] + pose[from + 2] * head[8]
    held[from] = way * c + down * s
    held[from + 1] = pose[from] * head[1] + pose[from + 1] * head[4] + pose[from + 2] * head[7]
    held[from + 2] = down * c - way * s
  }
  layEarthView(views[0], work, state, held, middle[0] * unit, middle[1] * unit, middle[2] * unit, flown, rate)
  if (frame.arrived < 1) layEarthView(views[1], work, state, held, middle[0] * unit, middle[1] * unit, middle[2] * unit, flown + frame.lapTakes, rate)
  const listed = star >= 0 && star !== at
  if (listed) {
    // From the ground under the camera, in the hole's Schwarzschild radii
    const far = Math.max(Math.sqrt(middle[0] ** 2 + middle[1] ** 2 + middle[2] ** 2), 1e-9)
    const x = others[4 * star] + frame.size * middle[0] / far
    const y = others[4 * star + 1] + frame.size * middle[1] / far
    const z = others[4 * star + 2] + frame.size * middle[2] / far
    const away = Math.max(Math.sqrt(x * x + y * y + z * z), 1e-9)
    for (const view of views) {
      view.sun[0] = x / away
      view.sun[1] = -y / away
      view.sun[2] = -z / away
    }
  }
  step[0] = middle[0]
  step[1] = middle[1]
  step[2] = middle[2]
  step[3] = EARTH_KM / unit
  for (let row = 0; row < 3; row++) {
    step[4 + row] = listed ? (row === 0 ? 1 : -1) * views[0].sun[row] : pose[3 * row] * sun[0] + pose[3 * row + 1] * sun[1] + pose[3 * row + 2] * sun[2]
  }
  step[7] = state.earthNight
}
