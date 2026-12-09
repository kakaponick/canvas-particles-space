// The jets' table: the magnetic field round a spinning hole that throws its jets, as general-relativistic
// magnetohydrodynamics gives it, read from the public library of Dhruv et al. 2025 (KHARMA; ApJS 277, 16;
// arXiv:2411.12647; data CC BY 4.0, public/jets/CREDIT.md). Each of its ten models (MAD and SANE, spins
// -0.94, -0.5, 0, 0.5 and 0.94) is a file of public/jets, built by scripts/jet_table/build.py from 200
// snapshots of the simulation, 25 r_g / c apart, each averaged round the spin's axis onto a grid even in ln r
// (r_g = G M / c^2) and in theta, the angle from the axis the disc's gas turns about: one grid for every
// model, 1.18 to 1 000 r_g (R_IN and R_OUT in build.py), so the spins' tables are read between one another
// cell for cell. A cell holds:
//
//   the motion (the card's two textures, the field's step reads them): the magnetisation sigma = b^2 / rho;
//     the speed a tracer of the gas moves at by the far camera's clock, dx^i / dt = <rho u^i> / <rho u^t>,
//     along r, theta and round the axis (r, r theta, r sin theta); and the gas's energy at infinity over its
//     rest mass, -u_t weighed by its mass, -g_t_nu <rho u^nu> / <rho> in Kerr's metric, which says whether the
//     gas there leaves the hole for good (unbound, at least 1)
//   the lines (the main thread's, Sheet Marks draw them): the flux function psi, whose level lines are the
//     field's lines, the rate a line turns at, Omega_F, and its pitch, atan(B_phi / B_p) of a line traced away
//     from the hole
//
// The page fetches a kind's five files when Magnetic Field names it and hands them to the scene
// (scene.setJetField), as a planet's map is handed: the scene reads no network. Nothing of it is in the
// page's first script.
//
// A file is gzip's, and inside it a header of HEADER bytes (little-endian: "JETS", the version, cells in ln r,
// cells in theta, snapshots, the spin a/M, ln r of the grid's inner and outer edges, r_g / c between two
// snapshots, the first one's time, the flux a byte of psi is a share of, the kind) and then eight channels
// (sigma, the speed's three parts, the energy, psi, Omega_F, the pitch), each its snapshots in turn, each
// snapshot its rows of theta, each row ln r from the inside out, a byte a cell, each snapshot as the bytes it
// moved by since the one before (mod 256). build.py writes it: the encodings below are written there again,
// and a change to one is a change to both.

// sigma as a byte: its logarithm from 10^-3 (0) to 10^3 (255)
export const JET_SIGMA_LOW = -3
export const JET_SIGMA_HIGH = 3
// A speed's part as a byte: the part it is of u = v / sqrt(1 - v^2) (light's speed 1), as asinh(u / KNEE)
// over asinh(MOST / KNEE), from -1 (0) to 1 (255): a hundredth of light near rest, 3% of a Lorentz factor of
// thirty in a jet
export const JET_SPEED_KNEE = 0.05
export const JET_SPEED_MOST = 30
export const JET_SPEED_SPAN = Math.asinh(JET_SPEED_MOST / JET_SPEED_KNEE)
// The gas's energy over its rest mass, -u_t, as a byte: -u_t - 1 as asinh((-u_t - 1) / KNEE) over
// asinh(MOST / KNEE), from -1 (0) to 1 (255), so unbound is the byte's upper half and a byte's step is 8e-5 of
// the rest mass where unbound starts
export const JET_ENERGY_KNEE = 0.001
export const JET_ENERGY_MOST = 10
export const JET_ENERGY_SPAN = Math.asinh(JET_ENERGY_MOST / JET_ENERGY_KNEE)
// The rate a line turns at, c / r_g, from -0.5 (0) to 0.5 (255): a horizon turns at most at 0.5 (a/M 1)
export const JET_OMEGA_MOST = 0.5
const HEADER = 64
const VERSION = 2
const CHANNELS = 8

// Magnetic Field's options: no field, a disc with a weak field (Standard And Normal Evolution) or one whose
// field has piled up on the hole until it stops the gas (Magnetically Arrested Disc)
export const JET_KINDS = ['none', 'SANE', 'MAD'] as const
// The spins of the library, as its files are named
export const JET_SPINS = ['-0.94', '-0.5', '0', '0.5', '0.94'] as const

// One model: a kind and a spin
export interface JetTable {
  kind: number
  spin: number
  radii: number
  angles: number
  times: number
  // ln r (r_g) of the grid's inner and outer edges
  inner: number
  outer: number
  // r_g / c between two snapshots, and the first one's time
  cadence: number
  start: number
  psiScale: number
  // The motion as the card's textures take it, RGBA bytes (sigma and the speed's three parts) and one byte
  // (the energy) a cell, of `times` + 1 snapshots, the last the first again, so the snapshots read round and
  // round with no seam
  motion: Uint8Array
  energy: Uint8Array
  // The lines, channel by channel (psi, Omega_F, pitch), each `times` snapshots of rows of theta
  lines: Uint8Array
}

// A kind's tables, one to a spin from the least, which share one grid and one count of snapshots: what the
// scene is handed
export interface JetField {
  kind: number
  tables: readonly JetTable[]
  radii: number
  angles: number
  times: number
  inner: number
  outer: number
  cadence: number
}

/** The file's name of a kind's table at one of the library's spins: MAD_0.94.jet */
export const jetFileName = (kind: number, spin: string) => `${JET_KINDS[kind]}_${spin}.jet`

/**
 * A table from its file's bytes, once unzipped: its header read, its snapshots added up from the bytes they
 * moved by, and laid out as the card and Sheet Marks read them.
 */
export function readJetTable (bytes: Uint8Array): JetTable {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const magic = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3])
  if (magic !== 'JETS' || view.getUint32(4, true) !== VERSION) throw new Error(`not a jets' table of version ${VERSION}`)
  const radii = view.getUint32(8, true)
  const angles = view.getUint32(12, true)
  const times = view.getUint32(16, true)
  const cells = radii * angles
  if (bytes.length < HEADER + CHANNELS * times * cells) throw new Error('a jets\' table cut short')
  const motion = new Uint8Array((times + 1) * cells * 4)
  const energy = new Uint8Array((times + 1) * cells)
  const lines = new Uint8Array(3 * times * cells)
  for (let channel = 0; channel < CHANNELS; channel++) {
    const base = HEADER + channel * times * cells
    for (let cell = 0; cell < cells; cell++) {
      let value = 0
      for (let t = 0; t < times; t++) {
        value = (value + bytes[base + t * cells + cell]) & 255
        if (channel < 4) motion[(t * cells + cell) * 4 + channel] = value
        else if (channel === 4) energy[t * cells + cell] = value
        else lines[((channel - 5) * times + t) * cells + cell] = value
      }
    }
  }
  motion.copyWithin(times * cells * 4, 0, cells * 4)
  energy.copyWithin(times * cells, 0, cells)
  return {
    kind: view.getUint32(44, true),
    spin: view.getFloat32(20, true),
    radii,
    angles,
    times,
    inner: view.getFloat32(24, true),
    outer: view.getFloat32(28, true),
    cadence: view.getFloat32(32, true),
    start: view.getFloat32(36, true),
    psiScale: view.getFloat32(40, true),
    motion,
    energy,
    lines
  }
}

/**
 * A kind's tables as the scene takes them, from the least spin: each cut to the snapshots all of them have,
 * the last read as the first again. Null when they are none or are not of one grid and one kind.
 */
export function jetField (tables: readonly JetTable[]): JetField | null {
  if (tables.length === 0) return null
  const sorted = [...tables].sort((a, b) => a.spin - b.spin)
  const [first] = sorted
  // The spins' tables are read cell for cell between one another: they must stand on one grid and one clock (a
  // float's noise in the clock aside)
  const apart = (a: number, b: number) => Math.abs(a - b) > 1e-4 * Math.max(Math.abs(a), Math.abs(b), 1)
  if (sorted.some(t => t.kind !== first.kind || t.radii !== first.radii || t.angles !== first.angles || apart(t.inner, first.inner) || apart(t.outer, first.outer) ||
    apart(t.cadence, first.cadence))) return null
  const times = Math.min(...sorted.map(t => t.times))
  const cells = first.radii * first.angles
  const cut = sorted.map(t => {
    if (t.times === times) return t
    const motion = t.motion.slice(0, (times + 1) * cells * 4)
    motion.copyWithin(times * cells * 4, 0, cells * 4)
    const energy = t.energy.slice(0, (times + 1) * cells)
    energy.copyWithin(times * cells, 0, cells)
    const lines = new Uint8Array(3 * times * cells)
    for (let channel = 0; channel < 3; channel++) lines.set(t.lines.subarray(channel * t.times * cells, (channel * t.times + times) * cells), channel * times * cells)
    return { ...t, times, motion, energy, lines }
  })
  return { kind: first.kind, tables: cut, radii: first.radii, angles: first.angles, times, inner: first.inner, outer: first.outer, cadence: first.cadence }
}

// Which two tables a spin is read between, and how far from the first to the second (mix): between the
// library's spins the tables are mixed, and past its least or most spin the pair nearest it is continued
// along the spin (mix below 0 or above 1), the operator's yes of 09.12.2026 to continuing the table from
// a/M 0.94 to 0.998, where no simulation of the library stands. No table stands in for another: a spin
// whose table, or its neighbour's, the field lacks (a file that was not read or is not in public/jets) is
// not covered, and there the field holds nothing
export interface JetSpinPair {
  low: number
  high: number
  mix: number
  covered: boolean
}

export function createJetSpinPair (): JetSpinPair {
  return { low: 0, high: 0, mix: 0, covered: false }
}

// The library's spins as numbers (its least and most are a/M -0.9375 and 0.9375, named -0.94 and 0.94), and
// how near a table's spin stands to one of them to be it
const LIBRARY_SPINS = JET_SPINS.map(Number)
const SPIN_NEAR = 0.01

// Which of the library's spins a table's is, -1 for none
function librarySlot (spin: number): number {
  for (let slot = 0; slot < LIBRARY_SPINS.length; slot++) if (Math.abs(LIBRARY_SPINS[slot] - spin) < SPIN_NEAR) return slot
  return -1
}

/**
 * The pair of `field`'s tables a spin a/M (against the disc's turn below 0) is read between, into `out`, and
 * whether the field covers it: the two are neighbours among the library's spins, or the spin lies past the
 * library's least or most, or it is a lone table's own
 */
export function jetSpinPair (field: JetField, spin: number, out: JetSpinPair): JetSpinPair {
  const tables = field.tables
  const last = tables.length - 1
  if (last === 0) {
    out.low = 0
    out.high = 0
    out.mix = 0
    out.covered = Math.abs(spin - tables[0].spin) < SPIN_NEAR
    return out
  }
  let low = 0
  while (low < last - 1 && spin > tables[low + 1].spin) low++
  out.low = low
  out.high = low + 1
  out.mix = (spin - tables[low].spin) / (tables[low + 1].spin - tables[low].spin)
  const from = librarySlot(tables[low].spin)
  const to = librarySlot(tables[low + 1].spin)
  out.covered = from >= 0 && to === from + 1 && (out.mix >= 0 || from === 0) && (out.mix <= 1 || to === LIBRARY_SPINS.length - 1)
  return out
}

/** Where a time of the field (r_g / c) stands among `field`'s snapshots: 0 to `times`, round and round */
export function jetSlice (field: JetField, time: number): number {
  const slice = (time / field.cadence) % field.times
  return slice < 0 ? slice + field.times : slice
}

/**
 * The z the card reads a table's snapshot `slice` at in the field's texture: each table a block of `times` + 1
 * layers, from the least spin, read at a layer's middle.
 */
export function jetLayer (field: JetField, table: number, slice: number): number {
  return (table * (field.times + 1) + slice + 0.5) / (field.tables.length * (field.times + 1))
}

// A byte as the card reads a byte of its texture
const unit = (byte: number) => byte / 255

/** sigma from its share of the byte's range */
export const jetSigma = (share: number) => Math.pow(10, share * (JET_SIGMA_HIGH - JET_SIGMA_LOW) + JET_SIGMA_LOW)

/** A part of u = gamma v (light's speed 1) from its share of the byte's range */
export const jetSpeedPart = (share: number) => JET_SPEED_KNEE * Math.sinh((2 * share - 1) * JET_SPEED_SPAN)

/** The gas's energy over its rest mass, -u_t, from its share of the byte's range */
export const jetEnergy = (share: number) => 1 + JET_ENERGY_KNEE * Math.sinh((2 * share - 1) * JET_ENERGY_SPAN)

// One channel of one table's motion at a place, as the card reads its textures: linear between the eight
// cells round it, clamped at the grid's edges in ln r and theta. `bytes` holds `channels` a cell (the motion's
// four, the energy's one)
function motionAt (field: JetField, bytes: Uint8Array, channels: number, slice: number, x: number, y: number, part: number) {
  const { radii, angles } = field
  const cells = radii * angles
  const column = Math.floor(x)
  const row = Math.floor(y)
  const layer = Math.floor(slice)
  const across = x - column
  const down = y - row
  const deep = slice - layer
  const read = (i: number, j: number, k: number) => {
    const c = Math.min(Math.max(i, 0), radii - 1)
    const r = Math.min(Math.max(j, 0), angles - 1)
    return unit(bytes[(Math.min(k, field.times) * cells + r * radii + c) * channels + part])
  }
  const flat = (k: number) => (read(column, row, k) * (1 - across) + read(column + 1, row, k) * across) * (1 - down) +
    (read(column, row + 1, k) * (1 - across) + read(column + 1, row + 1, k) * across) * down
  return flat(layer) * (1 - deep) + flat(layer + 1) * deep
}

/**
 * The motion's five channels at ln r `lnr` (r in r_g) and `theta` from the axis, a snapshot `slice` of the
 * field, between the spins `pair` names, as shares of a byte's range: sigma, the speed's parts along r, theta
 * and round the axis, and the energy. The card's read (jetTexel and jetEnergy in step_jet.ts), written again.
 */
export function jetTexel (field: JetField, pair: JetSpinPair, slice: number, lnr: number, theta: number, out: Float64Array): Float64Array {
  const x = (lnr - field.inner) / (field.outer - field.inner) * field.radii - 0.5
  const y = theta / Math.PI * field.angles - 0.5
  const first = field.tables[pair.low]
  const second = field.tables[pair.high]
  for (let part = 0; part < 5; part++) {
    const low = part < 4 ? motionAt(field, first.motion, 4, slice, x, y, part) : motionAt(field, first.energy, 1, slice, x, y, 0)
    const high = part < 4 ? motionAt(field, second.motion, 4, slice, x, y, part) : motionAt(field, second.energy, 1, slice, x, y, 0)
    out[part] = low + (high - low) * pair.mix
  }
  return out
}

/**
 * The lines' three numbers at ln r `lnr` and `theta`, a snapshot `slice`, between the spins `pair` names:
 * psi as a share of the field's flux scale, Omega_F in c / r_g, and B_phi / B_p of a line traced away from
 * the hole, into `out`. Linear between the cells round it, as the motion is read.
 */
export function jetLines (field: JetField, pair: JetSpinPair, slice: number, lnr: number, theta: number, out: Float64Array): Float64Array {
  const { radii, angles, times } = field
  const cells = radii * angles
  const x = (lnr - field.inner) / (field.outer - field.inner) * radii - 0.5
  const y = theta / Math.PI * angles - 0.5
  const column = Math.floor(x)
  const row = Math.floor(y)
  const layer = Math.floor(slice)
  const across = x - column
  const down = y - row
  const deep = slice - layer
  const at = (table: JetTable, channel: number) => {
    const read = (i: number, j: number, k: number) => {
      const c = Math.min(Math.max(i, 0), radii - 1)
      const r = Math.min(Math.max(j, 0), angles - 1)
      return unit(table.lines[(channel * times + (k % times)) * cells + r * radii + c])
    }
    const flat = (k: number) => (read(column, row, k) * (1 - across) + read(column + 1, row, k) * across) * (1 - down) +
      (read(column, row + 1, k) * (1 - across) + read(column + 1, row + 1, k) * across) * down
    return flat(layer) * (1 - deep) + flat(layer + 1) * deep
  }
  for (let channel = 0; channel < 3; channel++) {
    const low = at(field.tables[pair.low], channel)
    const high = at(field.tables[pair.high], channel)
    const share = low + (high - low) * pair.mix
    out[channel] = 2 * share - 1
  }
  out[1] *= JET_OMEGA_MOST
  out[2] = Math.tan(Math.min(Math.max(out[2], -0.999), 0.999) * Math.PI / 2)
  return out
}

// What the field's step is told of the jets' field (u_jet in step_jet.ts), filled by advance
export interface JetStep {
  // 1 while Magnetic Field names a kind the scene holds a table of, a hole pulls and has a horizon
  on: number
  // The z of the snapshot in the two spins' blocks of the texture, and the share of the way from the first
  low: number
  high: number
  mix: number
  // ln r (r_g) of the table's edges
  inner: number
  outer: number
  // The most Lorentz factor the jet's matter reaches: its energy over its rest mass, 1 + 1 / Jet Loading
  most: number
  // Past the table's reach, the power its lines go on by: z as the distance from the axis to it (Jet Shape)
  shape: number
}

export function createJetStep (): JetStep {
  return { on: 0, low: 0, high: 0, mix: 0, inner: 0, outer: 1, most: 1, shape: 1.7 }
}

/**
 * The step's law of the jets' field, written again for the main thread and the laws (jetHolds in
 * step_jet.ts): whether the field holds matter `from` the hole (scene units, x y z), the axis the disc turns
 * about `axis` (a unit vector), a gravitational radius `gravitational` and light's speed `light` (scene units
 * a 60 Hz frame), the motion read off `texel` (jetTexel at its place, its five numbers; unused past the
 * table), `held` whether it held it before, its speed by its own clock `own` (changed in place) and the speed
 * it moves at by the far camera's clock `moving`. Within the table it holds where sigma is above 1, and below
 * it where the table's gas leaves for good: unbound (its energy, -u_t, at least 1) and moving out (the
 * operator's yes of 09.12.2026 to the energy without the gas's heat and its field's share: step_jet.ts). Past
 * the table's reach only what it held stays held, and its speed round the axis and its speed along the line
 * are kept, the line going on as the jet's shape gives (`step.shape`).
 */
export function jetHolds (step: JetStep, texel: Float64Array, from: readonly number[], axis: readonly number[], gravitational: number, light: number,
  held: boolean, own: number[], moving: number[]): boolean {
  const dist = Math.hypot(from[0], from[1], from[2])
  const lift = from[0] * axis[0] + from[1] * axis[1] + from[2] * axis[2]
  let ox = from[0] - axis[0] * lift
  let oy = from[1] - axis[1] * lift
  let oz = from[2] - axis[2] * lift
  const across = Math.hypot(ox, oy, oz)
  if (!(dist > 0) || across <= 0.000001 * dist) return false
  ox /= across
  oy /= across
  oz /= across
  const ax = axis[1] * oz - axis[2] * oy
  const ay = axis[2] * ox - axis[0] * oz
  const az = axis[0] * oy - axis[1] * ox
  const lnr = Math.log(dist / gravitational)
  if (lnr <= step.outer) {
    const ur = jetSpeedPart(texel[1])
    const uq = jetSpeedPart(texel[2])
    const up = jetSpeedPart(texel[3])
    if (texel[0] * (JET_SIGMA_HIGH - JET_SIGMA_LOW) + JET_SIGMA_LOW <= 0 && (ur <= 0 || jetEnergy(texel[4]) < 1)) return false
    const c = lift / dist
    const s = across / dist
    for (let i = 0; i < 3; i++) {
      const radial = from[i] / dist
      const polar = [ox, oy, oz][i] * c - axis[i] * s
      own[i] = (radial * ur + polar * uq + [ax, ay, az][i] * up) * light
    }
  } else {
    if (!held) return false
    const turning = own[0] * ax + own[1] * ay + own[2] * az
    const px = own[0] - ax * turning
    const py = own[1] - ay * turning
    const pz = own[2] - az * turning
    const speed = Math.hypot(px, py, pz)
    const rise = step.shape * lift / across
    let lx = ox + axis[0] * rise
    let ly = oy + axis[1] * rise
    let lz = oz + axis[2] * rise
    const length = Math.hypot(lx, ly, lz)
    const sense = lx * px + ly * py + lz * pz < 0 ? -1 : 1
    lx *= sense / length
    ly *= sense / length
    lz *= sense / length
    own[0] = lx * speed + ax * turning
    own[1] = ly * speed + ay * turning
    own[2] = lz * speed + az * turning
  }
  let uu = (own[0] * own[0] + own[1] * own[1] + own[2] * own[2]) / (light * light)
  const most = step.most * step.most - 1
  if (uu > most) {
    const cut = Math.sqrt(most / uu)
    own[0] *= cut
    own[1] *= cut
    own[2] *= cut
    uu = most
  }
  const gamma = Math.sqrt(1 + uu)
  moving[0] = own[0] / gamma
  moving[1] = own[1] / gamma
  moving[2] = own[2] / gamma
  return true
}

// Jet Length's end, in hole radii: past it a float, the number the card keeps a place in, no longer tells a
// jet's move in a 60 Hz frame from its place to a hundredth at the default size (scripts/laws/jets.mjs)
export const JET_LENGTH_MOST = 60000
