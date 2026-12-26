// A film's journey through the powers of ten ("powers"): the frame's short side in metres moves along a track
// (Frame Size, frameMetres, which glides as a camera's key does), and the things of the world are met on the
// way, each at its true size for the frame: the atom, a cell, a man, the Earth, the Sun, the Sun's neighbours,
// the Milky Way, the real galaxies round it, the cosmic web and the wall of the microwave background. A body
// comes in as it grows out of a point and leaves as it fills the frame (or the other way round, pulling back),
// by its own size on the frame, so a film writes the frame's size alone and never a body's.
// What it draws is made of the film's own parts: shapes placed in metres ({ metres }, film_graphics.ts) with a
// window of sizes they are seen in, the ruler's words, and the scene's settings it moves each step after the
// tracks (applyPowers): the lensed grid as a ruler in powers of ten, the stars, the web, the plasma, the flows
// that are the Milky Way and the atom's cloud, measured in metres (their Metres), and the hole carried to the
// galaxy's middle while its flows turn round it. A key the film moves itself on a track is the film's.
// film.ts reads the section (readPowers) and plans it (planPowers) with the frame's size as the film plays it;
// nothing here imports film.ts, which hands over what it needs.
import { SLIDERS, asNumber, clamp, fail, unknownKey, type Patch } from './agent_values'
import { FLOW_KEYS } from './flows'
import { note, type PlanNote } from './plan_notes'
import { EARTH_KM } from './units'

const POWERS_KEYS = ['keys', 'at', 'bodies', 'ruler', 'flows']
export const POWERS_BODIES = ['plasma', 'web', 'galaxies', 'milkyWay', 'neighbours', 'stars', 'sun', 'earth', 'man', 'cell', 'atom'] as const
type PowersBody = typeof POWERS_BODIES[number]
// The flows the bodies are made of, each taking one of the three flows: the Milky Way's old disc, its bulge
// and its young arms, and the atom's electron cloud
export const POWERS_ROLES = ['disc', 'bulge', 'arms', 'cloud'] as const
type PowersRole = typeof POWERS_ROLES[number]
const RULER_KEYS = ['at', 'from', 'to', 'unit', 'label']

// What each body is called in the timeline and the notes
const BODY_NAMES: Record<PowersBody, string> = {
  plasma: 'the wall of the microwave background and the young universe\'s plasma past it',
  web: 'the cosmic web',
  galaxies: 'the real galaxies (UNGC and 2MRS, films/pictures/map_*.png)',
  milkyWay: 'the Milky Way (its old disc, bulge and young arms as flows)',
  neighbours: 'the Sun\'s eleven nearest stars',
  stars: 'the background stars',
  sun: 'the Sun (NASA SDO)',
  earth: 'the Earth (films/pictures/earth_map.jpg)',
  man: 'a man, 1.7 m',
  cell: 'a red blood cell, 7.8 µm',
  atom: 'a hydrogen atom: its nucleus and its electron\'s cloud'
}

// --- Lengths, in metres --------------------------------------------------------------------------------------
const MPC = 3.086e22
const LY = 9.461e15
const SUN = 6.957e8
const EARTH = EARTH_KM * 1000
const MAN = 0.85
const CELL = 3.9e-6
const BOHR = 5.29e-11
const PROTON = 0.84e-15
// The Milky Way's disc (50 000 light years) and the Sun's place in it (26 000 light years from the middle)
const GALAXY = 4.73e20
const SUN_FROM_CENTRE = 2.46e20
// The gap between two voids' middles, the catalogues' reach the web is cleared within, the wall of the
// microwave background (45.7 billion light years) and the Big Bang's horizon (46.5)
const VOID = 50 * MPC
const MAP_REACH = 250 * MPC
const LAST_SCATTERING = 4.32e26
const OBSERVABLE = 4.40e26

// --- How things are drawn -------------------------------------------------------------------------------------
// A thing smaller than a point is drawn as one this many shares of the short side in radius: two pixels at 1080
const POINT = 0.0018
// Degrees from the middle at which the Galaxy's centre stands, and so the neighbours' galactic longitude 0
const GALAXY_ANGLE = 200
// The galaxy's pace: turns a second at the Sun's orbit, on circular orbits at a flat rotation curve
const GALAXY_PACE = 0.03
// The Sun's orbit and the bulge's edge, in the disc's radii
const SUN_ORBIT = SUN_FROM_CENTRE / GALAXY
const BULGE = 0.07
// Seconds a flow of a body takes to come up as its body comes into the frame and to go as it leaves, at most
// half its time there; the hole glides to the galaxy's middle over the first before it, and back over the second after
const FLOW_RISE = 0.8
const FLOW_FALL = 0.6
const GLIDE_IN = 0.6
const GLIDE_OUT = 1.2
// The ruler: the lensed grid's cell is a power of ten of metres, Grid Spacing 40% of the short side folded back
// to 4% each power (gridSkyZoom is the frame's own log, offset so the slider holds it); its counter fades in
// and out over these seconds
const RULER_CELL = 0.4
const RULER_ZOOM_OFFSET = 40
const RULER_IN = 0.8
const RULER_OUT = 0.6
// A power of ten the frame passes in less than this is not counted: its number and its bar would stand too
// briefly to read, and a quick dive made the counter flicker through them (the operator, of meditation_4d).
// The counter stands where the journey slows; a flight between two stops shows the grid alone
const RULER_HOLD = 0.45
const LOG2 = Math.log10(2)
// The background stars are at infinity, right from a man's size (10^0.5 m) to the Solar System's, faded out
// over the powers of ten before the Sun's neighbours (gone at 10^17.5 m), as bright as films/scale had them;
// the cosmic web comes in over the power of ten past 10^24.4 m, where the catalogues' map thins out
const STARS_PEAK = 1.3
const STARS_FROM = 0.5
const STARS_TO = 17.5
const WEB_PEAK = 1.6
const WEB_FROM = 24.4
// The plasma is lit while its wall is nearer the middle than this many short sides (the frame's corner and some),
// and while the cosmic web is lit, whose depth its wall tells
const PLASMA_SEEN = 1.5
// The frame's size is read this often when the plan looks for when things are seen: at least every 1/240 s
// (a power of ten crossed in a fast dive), and no more than this many times in a film of an hour
const SCAN_STEP = 1 / 240
const SCAN_MOST = 200000

const smooth = (value: number) => {
  const u = clamp(value, 0, 1)
  return u * u * (3 - 2 * u)
}
const radians = (degrees: number) => degrees * Math.PI / 180

/**
 * How much a thing shows whose length is `share` of the short side, seen while that lies between `lo` and
 * `hi`: it comes in over the octave above `lo` and leaves over the octave below `hi`, smoothly in the log of
 * its size, so two things a power of two apart hand over evenly (the galaxy map's levels). `lo` 0 has no floor.
 */
export function seenShare (share: number, lo: number, hi: number) {
  if (!(share > 0)) return 0
  const rise = lo > 0 ? smooth(Math.log10(share / lo) / LOG2) : 1
  return rise * (1 - smooth(Math.log10(share / (hi / 2)) / LOG2))
}

// --- The section as a film writes it -------------------------------------------------------------------------

interface PowersRuler {
  at: readonly [number, number] | null
  from: number
  to: number | null
  unit: string
  label: string | null
}

interface PowersSource {
  keys: unknown
  at: readonly [number, number]
  bodies: readonly PowersBody[]
  ruler: PowersRuler | null
  // Which flow (an index of FLOW_KEYS) each role takes; null leaves the role out
  roles: Record<PowersRole, number | null>
}

const DEFAULT_ROLES: Record<PowersRole, number> = { disc: 0, bulge: 1, arms: 2, cloud: 1 }

export function readPowers (source: unknown): PowersSource {
  if (typeof source !== 'object' || source === null || Array.isArray(source)) {
    fail('powers takes an object: { keys: [[seconds, log10 of metres], ...], at, bodies, ruler, flows }')
  }
  const patch = source as Patch
  for (const key of Object.keys(patch)) if (!POWERS_KEYS.includes(key)) unknownKey(`powers.${key}`, POWERS_KEYS)
  const pair = (where: string, value: unknown) => {
    if (!Array.isArray(value) || value.length !== 2) fail(`${where} takes [x, y] in shares of the frame`)
    return [clamp(asNumber(`${where}[0]`, value[0]), 0, 1), clamp(asNumber(`${where}[1]`, value[1]), 0, 1)] as const
  }
  const at = patch.at === undefined ? [0.5, 0.5] as const : pair('powers.at', patch.at)
  let bodies: readonly PowersBody[] = POWERS_BODIES
  if (patch.bodies !== undefined && patch.bodies !== true) {
    if (!Array.isArray(patch.bodies)) fail(`powers.bodies takes true (all of them) or a list of: ${POWERS_BODIES.join(', ')}`)
    bodies = patch.bodies.map((name, index) => {
      if (!(POWERS_BODIES as readonly string[]).includes(String(name))) unknownKey(`powers.bodies[${index}]`, POWERS_BODIES)
      return name as PowersBody
    })
  }
  let ruler: PowersRuler | null = { at: null, from: 0, to: null, unit: 'm', label: null }
  if (patch.ruler === false) ruler = null
  else if (patch.ruler !== undefined && patch.ruler !== true) {
    const given = patch.ruler
    if (typeof given !== 'object' || given === null || Array.isArray(given)) fail('powers.ruler takes true, false or { at, from, to, unit, label }')
    const own = given as Patch
    for (const key of Object.keys(own)) if (!RULER_KEYS.includes(key)) unknownKey(`powers.ruler.${key}`, RULER_KEYS)
    const words = (key: string, fallback: string | null) => {
      if (own[key] === undefined) return fallback
      if (typeof own[key] !== 'string' || (own[key] as string).includes('\n')) fail(`powers.ruler.${key} takes one line of words`)
      return own[key] as string
    }
    ruler = {
      at: own.at === undefined ? null : pair('powers.ruler.at', own.at),
      from: own.from === undefined ? 0 : Math.max(asNumber('powers.ruler.from', own.from), 0),
      to: own.to === undefined ? null : asNumber('powers.ruler.to', own.to),
      unit: words('unit', 'm') as string,
      label: words('label', null)
    }
  }
  const roles: Record<PowersRole, number | null> = { ...DEFAULT_ROLES }
  if (patch.flows !== undefined) {
    if (typeof patch.flows !== 'object' || patch.flows === null || Array.isArray(patch.flows)) {
      fail(`powers.flows takes { ${POWERS_ROLES.map(role => `${role}: "A" | "B" | "C" | null`).join(', ')} }`)
    }
    for (const [role, slot] of Object.entries(patch.flows as Patch)) {
      if (!(POWERS_ROLES as readonly string[]).includes(role)) unknownKey(`powers.flows.${role}`, POWERS_ROLES)
      if (slot === null || slot === false) {
        roles[role as PowersRole] = null
        continue
      }
      const index = FLOW_KEYS.findIndex(keys => keys.slot === String(slot).toUpperCase())
      if (index < 0) fail(`powers.flows.${role} takes the flow it is drawn with, "A", "B" or "C", or null to leave it out`)
      roles[role as PowersRole] = index
    }
  }
  return { keys: patch.keys, at, bodies, ruler, roles }
}

// --- The plan ------------------------------------------------------------------------------------------------

// A stretch of the film a body's flows show in, with the seconds they come up and go over, and the frame's
// size at its two ends
interface PowersSpan {
  from: number
  to: number
  rise: number
  fall: number
  metresFrom: number
  metresTo: number
}

interface RoleLook {
  body: PowersBody
  peak: number
  numbers: Record<string, number>
  color: string
}

// The flows' looks, as films/scale drew them by hand: radii in the body's own length (Metres), a pace that
// the zoom leaves alone. The disc and the arms circle at the galaxy's flat rotation curve, turning GALAXY_PACE
// a second at the Sun's orbit; the bulge turns as a wheel; the cloud is a quick blur round the nucleus
const ROLE_LOOKS: Record<PowersRole, RoleLook> = {
  disc: {
    body: 'milkyWay', peak: 0.7, color: '#ffe2bd',
    numbers: { Count: 14000, Metres: Math.log10(GALAXY), From: SUN_ORBIT, To: SUN_ORBIT, Spread: 0.85, Swirl: GALAXY_PACE * SUN_ORBIT, Falloff: 1, Life: 40, Trail: 1, Size: 1, Arms: 0 }
  },
  bulge: {
    body: 'milkyWay', peak: 2, color: '#ffd9a0',
    numbers: { Count: 7000, Metres: Math.log10(GALAXY), From: BULGE, To: BULGE, Spread: 2 * BULGE, Swirl: 0.08, Falloff: 0, Life: 14, Trail: 1.2, Size: 1.3, Arms: 0 }
  },
  arms: {
    body: 'milkyWay', peak: 1.1, color: '#cfe0ff',
    numbers: { Count: 12000, Metres: Math.log10(GALAXY), From: SUN_ORBIT, To: SUN_ORBIT, Spread: 0.85, Swirl: GALAXY_PACE * SUN_ORBIT, Falloff: 1, Life: 2.2, Trail: 0.8, Size: 1, Arms: 2, ArmWidth: 0.1, ArmPitch: 13 }
  },
  cloud: {
    body: 'atom', peak: 1.1, color: '#9fd0ff',
    numbers: { Count: 9000, Metres: Math.log10(BOHR), From: 0.9, To: 0.9, Spread: 1.8, Swirl: 1.2, Falloff: 0, Life: 0.5, Trail: 0.02, Size: 1.2, Arms: 0 }
  }
}

// One flow's turn: a role over the stretches its body shows in, and the settings of the flow it writes at every
// step of them, its keys spelled once here
interface SlotTurn {
  role: PowersRole
  spans: PowersSpan[]
  brightness: string
  peak: number
  colorKey: string
  color: string
  keys: string[]
  values: number[]
}

// What a flow does in the section: its turns, and outside them the film's own values of the settings the turns
// write that the film moves on no track (its tracks write the rest themselves)
interface SlotPlan {
  turns: SlotTurn[]
  restKeys: string[]
  restValues: unknown[]
}

// The ruler's seconds, and whether it fades in after the first and out before the last (not at the film's ends)
interface RulerPlan {
  from: number
  to: number
  rise: boolean
  fall: boolean
}

// A stretch the hole is carried over: to the middle of the body whose flows turn round it, `offset` metres
// from the bodies' middle toward the Galaxy's centre (the Milky Way's), or none (the atom's)
interface GlideSpan extends PowersSpan {
  offset: number
}

export interface PowersPlan {
  at: readonly [number, number]
  bodies: ReadonlySet<PowersBody>
  // The scene's settings moved each step; a key the film sets or moves itself is left out
  drives: ReadonlySet<string>
  // Every setting applyPowers writes, the flows' included: what a player that hands the scene only the
  // settings that move hands it besides the tracks' (film_in_scene.ts)
  moves: readonly string[]
  ruler: RulerPlan | null
  // For each flow, the roles it plays one after another while their bodies show, and what the film has it do
  // between them
  slots: SlotPlan[]
  // The hole carried to the middle of the bodies its flows make, from where the film rests it or, on an axis the
  // film moves it along itself, from where its track has it
  glide: { spans: GlideSpan[], x: number, y: number, trackedX: boolean, trackedY: boolean } | null
}

// How strong the ruler is at a second inside its stretch
function rulerStrength (ruler: RulerPlan, time: number) {
  return (ruler.rise ? smooth((time - ruler.from) / RULER_IN) : 1) * (ruler.fall ? 1 - smooth((time - (ruler.to - RULER_OUT)) / RULER_OUT) : 1)
}

// What planning the section gives film.ts: shapes and captions as a film would write them, the settings the
// film starts with that it leaves to the section, a line of the timeline for each body, and notes
interface PowersParts {
  plan: PowersPlan
  graphics: Patch[]
  // What each shape draws, for the notes and the crowd's lines
  names: string[]
  captions: Patch[]
  settings: Record<string, number | string>
  timeline: { at: number, text: string }[]
  notes: PlanNote[]
}

// The settings each body moves at every step, and those it sets at the start (unless the film sets them)
const BODY_DRIVES: Partial<Record<PowersBody, readonly string[]>> = {
  stars: ['starsBrightness'],
  web: ['cosmicWeb', 'cosmicWebHole', 'cosmicWebCell'],
  plasma: ['plasma', 'plasmaRadius', 'plasmaDepth']
}
const RULER_DRIVES = ['gridSky', 'gridSkyZoom']
const BODY_SETTINGS: Partial<Record<PowersBody, Record<string, number | string>>> = {
  stars: { starDensity: 0.25 },
  web: { cosmicWebGalaxies: 16, cosmicWebSize: 0.14 },
  plasma: { plasmaGrain: 60, plasmaMottle: 0.3, plasmaBoil: 0, plasmaColor: '#ff7a2e', plasmaHotColor: '#ffc88a' }
}
const RULER_SETTINGS = { gridCell: 100 * RULER_CELL, gridSkyDecades: 1, gridSkyLine: 1.4 }

// The Sun's eleven nearest stars, seen from above the Galaxy's plane: name, light years, galactic longitude and
// latitude, colour; longitude 0 points at the Galaxy's centre (GALAXY_ANGLE)
const NEIGHBOURS: readonly [string, number, number, number, string][] = [
  ['Proxima Centauri', 4.24, 313.9, -1.9, '#ffb08a'], ['Alpha Centauri', 4.37, 315.7, -0.7, '#fff1d0'],
  ['Barnard\'s Star', 5.96, 31.0, 14.1, '#ffb08a'], ['Wolf 359', 7.86, 244.1, 56.1, '#ff9a7a'],
  ['Lalande 21185', 8.31, 185.1, 65.4, '#ffb08a'], ['Sirius', 8.6, 227.2, -8.9, '#dfe9ff'],
  ['Epsilon Eridani', 10.47, 195.8, -48.1, '#ffd9a0'], ['Procyon', 11.46, 213.7, 13.0, '#fff4dc'],
  ['61 Cygni', 11.4, 82.3, -5.8, '#ffc890'], ['Epsilon Indi', 11.87, 336.2, -48.0, '#ffc890'],
  ['Tau Ceti', 11.9, 173.1, -73.4, '#fff1d0']
]
// The galaxy map's levels, each E Mpc from us to its edge and 2048 pixels across (films/pictures/galaxy_map.py)
const MAPS = [0.5, 1, 2, 4, 8, 16, 32, 64, 128, 256, 512]
const MAP_PIXELS = 2048
// The finest level comes in as the frame grows past 10^21.7 m, where the galaxy's flows give way to it, and
// the last leaves as it reaches 10^26.3, where the survey ends and the web and the plasma take over
const MAP_FIRST = 21.7
const MAP_LAST = 26.3

// The film the section is planned in: `duration` seconds on a frame `width` by `height` (video pixels `scale`
// times the scene's), the frame's size in metres as it plays (`metresAt`), the setting keys it moves on its own
// tracks (`tracked`) and sets at its start (`set`), where it rests the hole (`holeAt`), and the value its own
// track or start gives a setting at a second (`value`)
interface PowersFilm {
  duration: number
  width: number
  height: number
  scale: number
  metresAt: (time: number) => number
  tracked: ReadonlySet<string>
  set: ReadonlySet<string>
  holeAt: readonly [number, number]
  value: (key: string, time: number) => unknown
}

/**
 * Plans the section for a film: the shapes, captions, starting settings and timeline lines it adds, and the
 * plan applyPowers moves the settings by. A key the film sets or moves itself is the film's. A flow is borrowed
 * only while the body it makes shows, and the film's own values come back after; a role is left out where the
 * film lights that flow itself. The section says so in its notes.
 */
export function planPowers (source: PowersSource, film: PowersFilm): PowersParts {
  const { duration, width, height, scale, metresAt, holeAt } = film
  const own = (key: string) => film.tracked.has(key) || film.set.has(key)
  const whose = (key: string) => film.tracked.has(key) ? `tracks.${key}` : `settings.${key}`
  const notes: PlanNote[] = []
  const timeline: { at: number, text: string }[] = []
  const graphics: Patch[] = []
  const names: string[] = []
  const add = (name: string, graphic: Patch) => {
    graphics.push(graphic)
    names.push(`powers' ${name}`)
  }
  const captions: Patch[] = []
  const settings: Record<string, number | string> = {}
  const bodies = new Set(source.bodies)
  const [atX, atY] = source.at
  const short = Math.min(width, height)
  const seconds = (value: number) => String(+value.toFixed(2))

  // The frame's size along the film, read every `step` seconds
  const step = Math.max(SCAN_STEP, duration / SCAN_MOST)
  const count = Math.ceil(duration / step)
  const samples = new Float64Array(count + 1)
  for (let index = 0; index <= count; index++) samples[index] = metresAt(Math.min(index * step, duration))
  const timeOf = (index: number) => Math.min(index * step, duration)
  // The stretches the frame's size lies inside (lowest, highest) over, in seconds
  const within = (lowest: number, highest: number) => {
    const spans: [number, number][] = []
    let start = -1
    for (let index = 0; index <= count; index++) {
      const inside = samples[index] > lowest && samples[index] < highest
      if (inside && start < 0) start = index
      if (!inside && start >= 0) {
        spans.push([timeOf(Math.max(start - 1, 0)), timeOf(index)])
        start = -1
      }
    }
    if (start >= 0) spans.push([timeOf(Math.max(start - 1, 0)), duration])
    return spans
  }
  // A shape seen while `length` metres lies between lo and hi of the short side: drawn only over the seconds
  // it can show, or not at all
  const seenOver = (length: number, lo: number, hi: number) => within(Math.log10(length / hi), lo > 0 ? Math.log10(length / lo) : Infinity)
  const lifeOf = (spans: [number, number][]) => spans.length === 0 ? null : [spans[0][0], spans[spans.length - 1][1]] as const
  // The stretches each body shows over, which the timeline names it with
  const shown = new Map<PowersBody, [number, number][]>()
  const saw = (body: PowersBody, spans: readonly (readonly [number, number])[]) => {
    if (spans.length > 0) shown.set(body, [...(shown.get(body) ?? []), ...spans.map(([from, to]) => [from, to] as [number, number])])
  }
  const shape = (body: PowersBody, length: number, lo: number, hi: number, graphic: Patch) => {
    const spans = seenOver(length, lo, hi)
    const life = lifeOf(spans)
    if (!life || life[1] - life[0] <= 0) return null
    add(body, { ...graphic, from: life[0], to: life[1], fade: 0, seen: graphic.seen ?? [lo, hi] })
    saw(body, spans)
    return life
  }
  const place = (metres: number, degrees: number) => ({ metres: [metres * Math.cos(radians(degrees)), metres * Math.sin(radians(degrees))] })
  const middle = { metres: [0, 0] }
  // How far the frame's edge lies from the middle at `degrees`, in shares of the short side
  const edgeAt = (degrees: number) => {
    const dx = Math.cos(radians(degrees)) * short / width
    const dy = -Math.sin(radians(degrees)) * short / height
    const tx = dx > 0 ? (1 - atX) / dx : dx < 0 ? -atX / dx : Infinity
    const ty = dy > 0 ? (1 - atY) / dy : dy < 0 ? -atY / dy : Infinity
    return Math.min(tx, ty)
  }

  // The settings it drives, unless the film sets or moves them itself
  const drives = new Set<string>()
  const drive = (keys: readonly string[], body: string) => {
    for (const key of keys) {
      if (own(key)) notes.push(note('powers', key, `${whose(key)}: powers moves it for ${body}, and the film's own value wins, so powers leaves it to the film`))
      else drives.add(key)
    }
  }
  const start = (values: Record<string, number | string>) => {
    for (const [key, value] of Object.entries(values)) if (!own(key)) settings[key] = value
  }

  // The bodies, the largest first
  if (bodies.has('plasma')) {
    const spans = within(Math.log10(LAST_SCATTERING / PLASMA_SEEN), Infinity)
    if (spans.length > 0) {
      drive(BODY_DRIVES.plasma ?? [], 'the plasma')
      start(BODY_SETTINGS.plasma ?? {})
      saw('plasma', spans)
    }
  }
  if (bodies.has('web')) {
    const spans = within(WEB_FROM, Infinity)
    if (spans.length > 0) {
      drive(BODY_DRIVES.web ?? [], 'the cosmic web')
      start(BODY_SETTINGS.web ?? {})
      saw('web', spans)
    }
  }
  if (bodies.has('galaxies')) {
    const pixels = short * scale
    MAPS.forEach((reach, level) => {
      const half = reach * MPC
      // At its own level the map's pixel is the frame's: its half width is then this share of the short side
      const native = MAP_PIXELS / 2 / pixels
      const lo = level === MAPS.length - 1 ? half / Math.pow(10, MAP_LAST) : native / 2
      const hi = level === 0 ? 2 * half / Math.pow(10, MAP_FIRST + LOG2) : 2 * native
      shape('galaxies', half, lo, hi, { kind: 'image', src: `films/pictures/map_${reach}.png`, center: middle, width: 2 * half })
    })
  }

  // The flows: when each role's body shows, and which role each flow plays when
  const roleSpans = (body: PowersBody): PowersSpan[] => {
    const [lowest, highest] = body === 'milkyWay'
      ? [Math.log10(SUN_FROM_CENTRE / Math.min(edgeAt(GALAXY_ANGLE), 0.95)), Math.log10(GALAXY / 0.004)]
      : [Math.log10(BOHR / 1.2), Math.log10(BOHR / 0.004)]
    return within(lowest, highest).map(([from, to]) => {
      const half = (to - from) / 2
      return {
        from,
        to,
        rise: from <= 0 ? 0 : Math.min(FLOW_RISE, half),
        fall: to >= duration ? 0 : Math.min(FLOW_FALL, half),
        metresFrom: metresAt(from),
        metresTo: metresAt(to)
      }
    })
  }
  const spansOf: Partial<Record<PowersBody, PowersSpan[]>> = {}
  if (bodies.has('milkyWay')) spansOf.milkyWay = roleSpans('milkyWay')
  if (bodies.has('atom')) spansOf.atom = roleSpans('atom')
  // A flow is borrowed while the body it makes shows: a role is left out where the film lights that flow itself
  const roleName = (role: PowersRole) => role === 'cloud' ? 'the atom\'s cloud' : `the Milky Way's ${role}`
  const roles = { ...source.roles }
  for (const role of POWERS_ROLES) {
    const slot = roles[role]
    if (slot === null) continue
    const brightness = FLOW_KEYS[slot].brightness
    let litAt: number | null = null
    for (const span of spansOf[ROLE_LOOKS[role].body] ?? []) {
      for (let time = span.from; time <= span.to && litAt === null; time += step) {
        if (Number(film.value(brightness, time)) > 0) litAt = time
      }
    }
    if (litAt === null) continue
    roles[role] = null
    notes.push(note('powers', brightness, `${whose(brightness)}: the film lights flow ${FLOW_KEYS[slot].slot} at ${seconds(litAt)} s, while ${roleName(role)} shows, so powers leaves it out; give it another flow (powers.flows: { "${role}": "A" | "B" | "C" }), or null to say so`))
  }
  // Each flow plays its roles one stretch at a time, in the order their bodies show: a stretch of the same role
  // as the one before joins its turn
  const turnsOf: SlotTurn[][] = FLOW_KEYS.map(() => [])
  const shows = FLOW_KEYS.map((): { role: PowersRole, span: PowersSpan }[] => [])
  for (const role of POWERS_ROLES) {
    const slot = roles[role]
    const spans = spansOf[ROLE_LOOKS[role].body]
    if (slot !== null && spans) for (const span of spans) shows[slot].push({ role, span })
  }
  shows.forEach((list, slot) => {
    list.sort((a, b) => a.span.from - b.span.from)
    const flow = FLOW_KEYS[slot]
    for (const { role, span } of list) {
      const last = turnsOf[slot][turnsOf[slot].length - 1]
      if (last && last.role === role) {
        last.spans.push(span)
        continue
      }
      const look = ROLE_LOOKS[role]
      // The parts a role leaves out take a flow's own defaults, so a role that follows another keeps none of its arms
      const numbers: Record<string, number> = { ArmWidth: 0.35, ArmPitch: 90, ...look.numbers }
      turnsOf[slot].push({
        role, spans: [span], brightness: flow.brightness, peak: look.peak, colorKey: flow.color, color: look.color,
        keys: Object.keys(numbers).map(part => `flow${flow.slot}${part}`), values: Object.values(numbers)
      })
    }
  })
  const slots: SlotPlan[] = turnsOf.map((turns, slot) => {
    // Two roles of one flow take it in turn, never at once
    for (let index = 0; index < turns.length - 1; index++) {
      const ends = turns[index].spans[turns[index].spans.length - 1].to
      const begins = turns[index + 1].spans[0].from
      if (begins < ends) {
        fail(`powers.flows: ${turns[index].role} and ${turns[index + 1].role} both take flow ${FLOW_KEYS[slot].slot} at once (${seconds(begins)}-${seconds(ends)} s); give one of them another flow`)
      }
    }
    // Between its turns the flow is the film's again: what its tracks give it, else what it starts at
    const written = [...new Set(turns.flatMap(turn => [turn.brightness, turn.colorKey, ...turn.keys]))].filter(key => !film.tracked.has(key))
    return { turns, restKeys: written, restValues: written.map(key => film.value(key, 0)) }
  })
  saw('milkyWay', (spansOf.milkyWay ?? []).map(span => [span.from, span.to] as const))
  // The hole carried to the middle of the bodies whose flows turn round it while they show: the galaxy's, off
  // the bodies' middle toward its centre, and the atom's, on it
  let glide: PowersPlan['glide'] = null
  const plays = (body: PowersBody) => slots.some(slot => slot.turns.some(turn => ROLE_LOOKS[turn.role].body === body))
  const carried: GlideSpan[] = [
    ...(plays('milkyWay') ? (spansOf.milkyWay ?? []).map(span => ({ ...span, offset: SUN_FROM_CENTRE })) : []),
    ...(plays('atom') ? (spansOf.atom ?? []).map(span => ({ ...span, offset: 0 })) : [])
  ]
  if (carried.length > 0) {
    glide = { spans: carried, x: holeAt[0], y: holeAt[1], trackedX: film.tracked.has('blackHoleX'), trackedY: film.tracked.has('blackHoleY') }
    drives.add('blackHoleX')
    drives.add('blackHoleY')
    // The hole follows its place on a spring, which at its stiffest keeps up with a dive
    start({ followFrequency: SLIDERS.followFrequency.max })
  }
  // The Milky Way handing over to a point at the middle of the maps that follow
  if (bodies.has('milkyWay')) {
    shape('milkyWay', GALAXY, 1e-6, 0.008, { kind: 'circle', center: middle, radius: GALAXY, least: POINT, fill: '#ffd27a', color: '#ffd27a', glow: 0.006 })
  }

  if (bodies.has('neighbours')) {
    for (const [, years, longitude, latitude, color] of NEIGHBOURS) {
      const far = years * LY * Math.cos(radians(latitude))
      shape('neighbours', far, 0.004, Math.min(edgeAt(GALAXY_ANGLE + longitude), 0.95), {
        kind: 'circle', center: place(far, GALAXY_ANGLE + longitude), radius: SUN, least: POINT, fill: color, color, glow: 0.006,
        seen: [0.004, Math.min(edgeAt(GALAXY_ANGLE + longitude), 0.95), far]
      })
    }
  }
  if (bodies.has('stars')) {
    const spans = within(STARS_FROM, STARS_TO)
    if (spans.length > 0) {
      drive(BODY_DRIVES.stars ?? [], 'the stars')
      start(BODY_SETTINGS.stars ?? {})
      saw('stars', spans)
    }
  }
  if (bodies.has('sun')) {
    // A glow under the picture, which carries the Sun on as a point at the middle once its disc is a few pixels
    // across, through the neighbours and the galaxy, until the galaxy's own point takes it over
    shape('sun', SUN, SUN / Math.pow(10, 22.9), 0.9, { kind: 'circle', center: middle, radius: SUN, least: POINT, fill: '#ffd27a', color: '#ffb347', width: 0.0015, glow: 0.025 })
    shape('sun', SUN, 0.0005, 0.9, { kind: 'image', src: 'films/pictures/sun.png', center: middle, width: 2 * SUN })
  }
  if (bodies.has('earth')) {
    shape('earth', EARTH, 0.002, 0.9, {
      kind: 'globe', src: 'films/pictures/earth_map.jpg', center: middle, width: 2 * EARTH, face: [-3.4, 43], turn: 4.4, light: [-0.45, 0.3], night: 0.01, air: 1, exposure: 0.55, contrast: 1.2, clear: 0.9, parallax: 25
    })
  }
  if (bodies.has('man')) {
    // A scale bar a man tall, with a tick at his head and his feet
    const bar = { kind: 'line', color: '#ffffff', width: 0.003, seen: [0.006, 0.9, MAN] }
    const life = shape('man', MAN, 0.006, 0.9, { ...bar, points: [{ metres: [0, -MAN] }, { metres: [0, MAN] }] })
    if (life) {
      for (const end of [-MAN, MAN]) add('man', { ...bar, points: [{ metres: [-0.08, end] }, { metres: [0.08, end] }], from: life[0], to: life[1], fade: 0 })
    }
  }
  if (bodies.has('cell')) {
    shape('cell', CELL, 0.004, 1.2, { kind: 'circle', center: middle, radius: CELL, color: '#ff7a7a', fill: '#ff5a5a', fillOpacity: 0.2, width: 0.003 })
  }
  if (bodies.has('atom')) {
    shape('atom', BOHR, 0.004, 1.2, { kind: 'circle', center: middle, radius: PROTON, least: POINT, fill: '#ffb38a', color: '#ffb38a', glow: 0.006, seen: [0.004, 1.2, BOHR] })
    saw('atom', (spansOf.atom ?? []).map(span => [span.from, span.to] as const))
  }

  // The ruler: the lensed grid in powers of ten, and a counter of the power one cell is with a bar a cell long
  let ruler: PowersPlan['ruler'] = null
  if (source.ruler) {
    const from = clamp(source.ruler.from, 0, duration)
    const to = clamp(source.ruler.to ?? duration, from, duration)
    if (!(to > from)) notes.push(note('powers', 'powers.ruler', `powers.ruler: from ${seconds(source.ruler.from)} s to ${seconds(source.ruler.to ?? duration)} s holds no second of the film, so no ruler is drawn`))
    else {
      const plan: RulerPlan = { from, to, rise: from > 0, fall: to < duration }
      ruler = plan
      drive(RULER_DRIVES, 'the ruler')
      start(RULER_SETTINGS)
      const wide = width >= height
      // A tall frame's counter stands below the platforms' headers (Instagram's reaches 0.115 of the height)
      const [x, y] = source.ruler.at ?? (wide ? [0.045, 0.09] : [0.07, 0.15])
      const lift = short / height
      const barY = y + 0.07 * lift
      const tick = 0.012 * lift
      const power = (index: number) => Math.floor(samples[index] + Math.log10(RULER_CELL))
      // A piece of the ruler between two seconds of the film: whole, or with its strength as a number of its own
      // over the seconds a fade reaches into it (keys in the film's seconds, as a film writes them)
      const opacity = (a: number, b: number): Patch => {
        if (!(plan.rise && a < from + RULER_IN) && !(plan.fall && b > to - RULER_OUT)) return {}
        const keys: [number, number, string][] = []
        const pieces = Math.max(2, Math.ceil((b - a) * 30))
        for (let piece = 0; piece <= pieces; piece++) {
          const time = a + (b - a) * piece / pieces
          keys.push([time, +rulerStrength(plan, time).toFixed(4), 'linear'])
        }
        return { opacity: 'o', values: { o: keys } }
      }
      const ink = { kind: 'line', color: '#ffffff', width: 0.003 }
      const unit = source.ruler.unit
      // One power of ten from `a` to `b`: its number, and a bar one cell long with a tick at its end, or nothing
      // when the frame passes it too fast to read. Each ends a hair before the next begins, so no frame holds two
      const piece = (n: number, a: number, b: number) => {
        if (b - a < RULER_HOLD) return
        const cell = Math.pow(10, n)
        const fade = opacity(a, b)
        const end = b - 1e-4
        captions.push({ text: `10^{${n}} ${unit}`, from: a, to: end, at: [x, y], anchor: 'left', align: 'left', font: 'unbounded', size: 0.05, fade: 0, plate: 'auto', ...fade })
        add('ruler', { ...ink, points: [[x, barY], { metres: [cell, 0], at: [x, barY] }], from: a, to: end, fade: 0, ...fade })
        add('ruler', { ...ink, points: [{ metres: [cell, 0], at: [x, barY - tick] }, { metres: [cell, 0], at: [x, barY + tick] }], from: a, to: end, fade: 0, ...fade })
      }
      const first = Math.min(Math.round(from / step), count)
      const last = Math.min(Math.round(to / step), count)
      let begun = from
      let current = power(first)
      for (let index = first + 1; index <= last; index++) {
        const n = power(index)
        if (n === current) continue
        const at = Math.min(timeOf(index), to)
        piece(current, begun, at)
        begun = at
        current = n
      }
      piece(current, begun, to)
      const whole = opacity(from, to)
      add('ruler', { ...ink, points: [[x, barY - tick], [x, barY + tick]], from, to, fade: 0, ...whole })
      if (source.ruler.label) {
        captions.push({ text: source.ruler.label, from, to, at: [x, y + 0.11 * lift], anchor: 'left', align: 'left', font: 'noto', size: 0.022, color: '#9fb0c8', fade: 0, plate: 'auto', ...whole })
      }
      timeline.push({ at: from, text: `${seconds(from)}-${seconds(to)} s  powers: the ruler, the lensed grid in powers of ten of metres with its counter` })
    }
  }

  if (bodies.size > 0 && (atX !== 0.5 || atY !== 0.5) && (drives.has('gridSkyZoom') || drives.has('cosmicWeb') || drives.has('plasma'))) {
    notes.push(note('powers', 'powers.at', `powers.at [${atX}, ${atY}]: the bodies stand there, and the lensed grid, the cosmic web and the plasma stand round the sky's centre, the frame's middle, so they are off the bodies by that much`))
  }
  // A line of the timeline for each body, with every stretch it shows over
  for (const body of POWERS_BODIES) {
    const spans = (shown.get(body) ?? []).sort((a, b) => a[0] - b[0])
    const joined: [number, number][] = []
    for (const [from, to] of spans) {
      const last = joined[joined.length - 1]
      if (last && from <= last[1] + 1e-6) last[1] = Math.max(last[1], to)
      else joined.push([from, to])
    }
    if (joined.length > 0) timeline.push({ at: joined[0][0], text: `${joined.map(([from, to]) => `${seconds(from)}-${seconds(to)} s`).join(', ')}  powers: ${BODY_NAMES[body]}` })
  }
  const moves = [...new Set([...drives, ...slots.flatMap(slot => slot.turns.flatMap(turn => [turn.brightness, turn.colorKey, ...turn.keys]))])]
  return { plan: { at: source.at, bodies, drives, moves, ruler, slots, glide }, graphics, names, captions, settings, timeline, notes }
}

/**
 * Moves the scene's settings for this second of the film, after its tracks: what the frame's size, as the
 * tracks left it, says each body shows, on a frame `width` by `height` (the page's, when the film plays in it).
 * Writes numbers into `settings` and makes nothing.
 */
export function applyPowers (powers: PowersPlan, settings: Record<string, unknown>, time: number, width: number, height: number) {
  const metres = Number(settings.frameMetres)
  const span = Math.pow(10, metres)
  const { drives } = powers
  if (powers.ruler) {
    const up = time < powers.ruler.from || time > powers.ruler.to ? 0 : rulerStrength(powers.ruler, time)
    // The cell is 40% of the short side at a power of ten of metres and folds back to 4% at the next; the grid
    // is brighter in the small, where there are no stars
    if (drives.has('gridSkyZoom')) settings.gridSkyZoom = clamp(metres + Math.log10(RULER_CELL) + RULER_ZOOM_OFFSET, SLIDERS.gridSkyZoom.min, SLIDERS.gridSkyZoom.max)
    if (drives.has('gridSky')) settings.gridSky = (0.2 + 0.1 * (1 - smooth((metres + 0.5) / 2))) * up
  }
  // The background stars are at infinity: right from a man's size to the Solar System's, gone among the stars
  if (drives.has('starsBrightness')) settings.starsBrightness = STARS_PEAK * smooth((metres - STARS_FROM) / 2) * (1 - smooth((metres - (STARS_TO - 2.5)) / 2.5))
  if (drives.has('cosmicWeb')) {
    // Past the catalogues' reach, its voids at their true width until they merge into an even glow
    settings.cosmicWeb = WEB_PEAK * smooth(metres - WEB_FROM)
    settings.cosmicWebHole = Math.min(100 * MAP_REACH / span, SLIDERS.cosmicWebHole.max)
    settings.cosmicWebCell = clamp(100 * VOID / span, SLIDERS.cosmicWebCell.min, SLIDERS.cosmicWebCell.max)
  }
  if (drives.has('plasma')) {
    // Lit while its wall is inside the frame's corners, and while the web is lit: the wall tells the web how far
    // back each point of it is seen (docs/scene/sky.md, "The cosmic web"), and the web lit before it would turn
    // dark round the frame's edge at a stroke as it came on. Past the corners nothing of it is on the frame, and
    // its block of the composite pass costs a pixel inside the wall a comparison
    const webLit = drives.has('cosmicWeb') && Number(settings.cosmicWeb) > 0
    settings.plasma = LAST_SCATTERING / span < PLASMA_SEEN || webLit ? 1 : 0
    settings.plasmaRadius = Math.min(100 * LAST_SCATTERING / span, SLIDERS.plasmaRadius.max)
    settings.plasmaDepth = Math.min(100 * (OBSERVABLE - LAST_SCATTERING) / span, SLIDERS.plasmaDepth.max)
  }
  for (let slot = 0; slot < powers.slots.length; slot++) {
    const plan = powers.slots[slot]
    if (plan.turns.length === 0) continue
    // The turn whose body shows at this second, and how lit its flow is
    let turn: SlotTurn | null = null
    let lit = 0
    for (let index = 0; index < plan.turns.length && turn === null; index++) {
      const spans = plan.turns[index].spans
      for (let at = 0; at < spans.length; at++) {
        if (time < spans[at].from || time > spans[at].to) continue
        turn = plan.turns[index]
        lit = spanWeight(spans[at], time)
        break
      }
    }
    if (turn) {
      settings[turn.brightness] = turn.peak * lit
      settings[turn.colorKey] = turn.color
      for (let index = 0; index < turn.keys.length; index++) settings[turn.keys[index]] = turn.values[index]
    } else {
      for (let index = 0; index < plan.restKeys.length; index++) settings[plan.restKeys[index]] = plan.restValues[index]
    }
  }
  const glide = powers.glide
  if (glide) {
    // The middle the flows turn round, as it stands at this second, or where it stood when the flows came up or
    // went, while the hole glides there or back
    let carried = 0
    let at = metres
    let offset = 0
    for (let index = 0; index < glide.spans.length; index++) {
      const one = glide.spans[index]
      const toward = smooth((time - (one.from - GLIDE_IN)) / GLIDE_IN) * (1 - smooth((time - one.to) / GLIDE_OUT))
      if (toward > carried) {
        carried = toward
        at = time < one.from ? one.metresFrom : time > one.to ? one.metresTo : metres
        offset = one.offset
      }
    }
    const short = Math.min(width, height)
    const share = offset / Math.pow(10, at)
    const x = clamp(powers.at[0] + share * Math.cos(radians(GALAXY_ANGLE)) * short / width, 0, 1)
    const y = clamp(powers.at[1] - share * Math.sin(radians(GALAXY_ANGLE)) * short / height, 0, 1)
    // From where the film has the hole: its track's place, as the tracks left it this step, or its resting one
    const fromX = glide.trackedX ? Number(settings.blackHoleX) : glide.x
    const fromY = glide.trackedY ? Number(settings.blackHoleY) : glide.y
    settings.blackHoleX = fromX + (x - fromX) * carried
    settings.blackHoleY = fromY + (y - fromY) * carried
  }
}

// How lit a body's flows are at a second inside one of its stretches: up over its rise, down over its fall
function spanWeight (span: PowersSpan, time: number) {
  const up = span.rise > 0 ? smooth((time - span.from) / span.rise) : 1
  const down = span.fall > 0 ? 1 - smooth((time - (span.to - span.fall)) / span.fall) : 1
  return up * down
}
