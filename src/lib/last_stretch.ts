// A pair's last 100 M before its wave peaks, run back: what carries the pair as the scene has it, at the moment
// the two meet, to the state NRSur7dq4Remnant reads it in, 100 M before the peak (remnant_fit.ts). Over that
// stretch both spins turn about the orbit's axis, the heavier's some 1.2 rad and the lighter's 2.6 (the medians
// over q 1 to 4 and spins to 0.8), and the axis tilts 0.2 rad, so a kick read from the spins as they meet is off
// by about its own size.
//
// The law is the model's own, the dynamics of NRSur7dq4 (Varma et al. 2019, arXiv:1905.09300; gwsurrogate's
// DynamicsSurrogate), the waveform surrogate the remnant's frame is defined by. Its state is the frame that
// follows the orbit's plane (a unit quaternion), the orbital phase in that frame, and both spins in it. At each
// of its time nodes it holds nine fits of the state's rates: the plane's angular velocity along the coorbital x
// and y, the orbital frequency, and each spin's rate along the coorbital x, y and z. A fit is a sum of
// coefficients times a product of powers of seven inputs, [ln q laid on -1 to 1 over the trained range, chiAx,
// chiAy, chiHat, chiBx, chiBy, chi_a] in the coorbital frame (remnant_fit.ts has chiHat and chi_a), to the third
// power in q and the second in each of the rest. Between two nodes the rate is the cubic through the four nodes
// round the moment, as the model takes it where it steps off its nodes.
//
// The table (remnant_table.ts, scripts/remnant/build.py) holds the nodes from the one before -100 M to the second
// after the peak, twenty of them with 16 619 terms, read out of the model's own data, their rates the same as
// gwsurrogate's to 2e-16. `carryBack` steps from the moment the two meet to each node before it in turn and so
// to the node at -100 M, each step Runge and Kutta's of the fourth order; one step a node is the same as four to
// 0.1 km/s of a kick. Run forwards by the model itself, from the state this gives to the moment they meet, a
// pair comes back within 0.016 of each spin's part (scripts/remnant/last_stretch.py). Past q = 4 and spins of
// 0.8 the fits extrapolate as the remnant's do.

// The state: the plane's quaternion, the orbital phase, the heavier's spin and the lighter's
const STATE = 11
const PHASE = 4
const HEAVY = 5
const LIGHT = 8
// A node's fits, in the model's order: the plane's angular velocity along x and y, the orbital frequency, the
// heavier's spin's rate along x, y and z, the lighter's
const RATES = 9
const INPUTS = 7
// The powers a term reads, in one row: 1 to the cube of q's input, then 1 to the square of each of the other six
const RATIO_POWERS = 4
const SPIN_POWERS = 3
const POWERS = RATIO_POWERS + (INPUTS - 1) * SPIN_POWERS

export interface Stretch {
  // The nodes' times, in M from the peak of the wave's whole amplitude; the second is the one 100 M before it
  times: Float64Array
  // q's input: offset + slope ln q
  offset: number
  slope: number
  // Where each node's each fit begins among the terms (nodes x RATES of them and the end), each term's
  // coefficient, and where in the row of powers each of its seven factors stands
  starts: Int32Array
  coefs: Float64Array
  places: Uint8Array
}

/**
 * The dynamics out of the table's numbers from `at` to its end, in build.py's order (stretch.py, `laid`): the
 * nodes, the fits a node, q's offset and slope, the nodes' times, then each node's each fit: its terms, each
 * term's seven powers as one number (the sum of power_j 4^j), its coefficients.
 */
export function decodeStretch (table: Float64Array, at: number): Stretch {
  const nodes = table[at]
  if (table[at + 1] !== RATES) throw new Error('the last stretch\'s dynamics are not nine fits a node')
  const offset = table[at + 2]
  const slope = table[at + 3]
  const times = table.subarray(at + 4, at + 4 + nodes)
  if (Math.abs(times[1] + 100) > 1e-6) throw new Error('the last stretch\'s second node is not 100 M before the peak')
  const first = at + 4 + nodes
  let total = 0
  let place = first
  for (let fit = 0; fit < nodes * RATES; fit++) {
    total += table[place]
    place += 1 + 2 * table[place]
  }
  if (place !== table.length) throw new Error('the last stretch\'s dynamics are not as long as they say')
  const starts = new Int32Array(nodes * RATES + 1)
  const coefs = new Float64Array(total)
  const places = new Uint8Array(total * INPUTS)
  let term = 0
  place = first
  for (let fit = 0; fit < nodes * RATES; fit++) {
    const count = table[place]
    starts[fit] = term
    for (let index = 0; index < count; index++) {
      const code = table[place + 1 + index]
      places[term * INPUTS] = code & 3
      for (let input = 1; input < INPUTS; input++) {
        places[term * INPUTS + input] = RATIO_POWERS + (input - 1) * SPIN_POWERS + ((code >> (2 * input)) & 3)
      }
      coefs[term++] = table[place + 1 + count + index]
    }
    place += 1 + 2 * count
  }
  starts[nodes * RATES] = term
  return { times, offset, slope, starts, coefs, places }
}

// The step's scratch: the state, a trial state, Runge and Kutta's four rates, the four nodes' rates a cubic
// reads, the row of powers and a node's nine fits
const state = new Float64Array(STATE)
const trial = new Float64Array(STATE)
const rates = new Float64Array(4 * STATE)
const around = new Float64Array(4 * STATE)
const powers = new Float64Array(POWERS)
const fitted = new Float64Array(RATES)

// The state's rate by a node's fits, for the heavier's mass over the lighter's `q` and the state `y`, into `out`
// from `to` (gwsurrogate's get_time_deriv_from_index)
function nodeRate (stretch: Stretch, node: number, q: number, y: Float64Array, out: Float64Array, to: number) {
  const cos = Math.cos(y[PHASE])
  const sin = Math.sin(y[PHASE])
  // The spins in the coorbital frame, and the fits' inputs
  const ax = y[HEAVY] * cos + y[HEAVY + 1] * sin
  const ay = -y[HEAVY] * sin + y[HEAVY + 1] * cos
  const az = y[HEAVY + 2]
  const bx = y[LIGHT] * cos + y[LIGHT + 1] * sin
  const by = -y[LIGHT] * sin + y[LIGHT + 1] * cos
  const bz = y[LIGHT + 2]
  const eta = q / ((1 + q) * (1 + q))
  const weighted = (q * az + bz) / (1 + q)
  const ratio = stretch.offset + stretch.slope * Math.log(q)
  powers[0] = 1
  for (let power = 1; power < RATIO_POWERS; power++) powers[power] = powers[power - 1] * ratio
  for (let input = 1; input < INPUTS; input++) {
    const value = input === 1 ? ax : input === 2 ? ay : input === 3 ? (weighted - 38 * eta / 113 * (az + bz)) / (1 - 76 * eta / 113)
      : input === 4 ? bx : input === 5 ? by : (az - bz) / 2
    const from = RATIO_POWERS + (input - 1) * SPIN_POWERS
    powers[from] = 1
    for (let power = 1; power < SPIN_POWERS; power++) powers[from + power] = powers[from + power - 1] * value
  }
  const { starts, coefs, places } = stretch
  for (let fit = 0; fit < RATES; fit++) {
    let total = 0
    const end = starts[node * RATES + fit + 1]
    for (let term = starts[node * RATES + fit]; term < end; term++) {
      const at = term * INPUTS
      total += coefs[term] * powers[places[at]] * powers[places[at + 1]] * powers[places[at + 2]] * powers[places[at + 3]] *
        powers[places[at + 4]] * powers[places[at + 5]] * powers[places[at + 6]]
    }
    fitted[fit] = total
  }
  // The plane's angular velocity in the plane's own frame turns its quaternion: q' = q (0, w_x, w_y, 0) / 2
  const planeX = fitted[0] * cos - fitted[1] * sin
  const planeY = fitted[0] * sin + fitted[1] * cos
  out[to] = -0.5 * y[1] * planeX - 0.5 * y[2] * planeY
  out[to + 1] = -0.5 * y[3] * planeY + 0.5 * y[0] * planeX
  out[to + 2] = 0.5 * y[3] * planeX + 0.5 * y[0] * planeY
  out[to + 3] = 0.5 * y[1] * planeY - 0.5 * y[2] * planeX
  out[to + PHASE] = fitted[2]
  out[to + HEAVY] = fitted[3] * cos - fitted[4] * sin
  out[to + HEAVY + 1] = fitted[3] * sin + fitted[4] * cos
  out[to + HEAVY + 2] = fitted[5]
  out[to + LIGHT] = fitted[6] * cos - fitted[7] * sin
  out[to + LIGHT + 1] = fitted[6] * sin + fitted[7] * cos
  out[to + LIGHT + 2] = fitted[8]
}

// The state's rate at the moment `t` between two nodes: Lagrange's cubic through the four nodes round it
function rateBetween (stretch: Stretch, t: number, q: number, y: Float64Array, out: Float64Array, to: number) {
  const { times } = stretch
  let cell = 0
  while (cell < times.length - 2 && times[cell + 1] <= t) cell++
  const first = Math.min(Math.max(cell - 1, 0), times.length - 4)
  for (let node = 0; node < 4; node++) nodeRate(stretch, first + node, q, y, around, node * STATE)
  for (let part = 0; part < STATE; part++) out[to + part] = 0
  for (let node = 0; node < 4; node++) {
    let share = 1
    for (let other = 0; other < 4; other++) {
      if (other !== node) share *= (t - times[first + other]) / (times[first + node] - times[first + other])
    }
    for (let part = 0; part < STATE; part++) out[to + part] += share * around[node * STATE + part]
  }
}

/**
 * A pair's state carried back from the moment the two meet, `met` M before the peak of its wave's whole
 * amplitude, to 100 M before that peak. In go the heavier's mass over the lighter's `q` and the heavier's spin
 * `a` and the lighter's `b` in the frame they meet in: its x the line from the lighter hole to the heavier, its
 * z the orbit's axis, y = z cross x. Out come, into `out`: both spins in the coorbital frame 100 M before the
 * peak, which the remnant's surrogate reads (6), then that frame's x, y and z in the frame they meet in (9).
 * Returns the radians the pair's line turned between the two moments. Some 170 nodes' fits, 0.9 million
 * products (docs/advance_cost.md, "The main thread's part": once a merger).
 */
export function carryBack (
  stretch: Stretch, q: number, met: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, out: Float64Array
) {
  const { times } = stretch
  state[0] = 1
  state[1] = 0
  state[2] = 0
  state[3] = 0
  state[PHASE] = 0
  state[HEAVY] = ax
  state[HEAVY + 1] = ay
  state[HEAVY + 2] = az
  state[LIGHT] = bx
  state[LIGHT + 1] = by
  state[LIGHT + 2] = bz
  const heavySize = Math.hypot(ax, ay, az)
  const lightSize = Math.hypot(bx, by, bz)
  // They meet no later than the whole amplitude peaks, and the first stop is the last node before they meet
  let from = -Math.max(met, 0)
  let fromNode = -1
  let node = times.length - 1
  while (node > 1 && times[node] >= from) node--
  for (; node >= 1; node--) {
    const step = times[node] - from
    if (fromNode < 0) rateBetween(stretch, from, q, state, rates, 0)
    else nodeRate(stretch, fromNode, q, state, rates, 0)
    for (let part = 0; part < STATE; part++) trial[part] = state[part] + step / 2 * rates[part]
    rateBetween(stretch, from + step / 2, q, trial, rates, STATE)
    for (let part = 0; part < STATE; part++) trial[part] = state[part] + step / 2 * rates[STATE + part]
    rateBetween(stretch, from + step / 2, q, trial, rates, 2 * STATE)
    for (let part = 0; part < STATE; part++) trial[part] = state[part] + step * rates[2 * STATE + part]
    nodeRate(stretch, node, q, trial, rates, 3 * STATE)
    for (let part = 0; part < STATE; part++) {
      state[part] += step / 6 * (rates[part] + 2 * rates[STATE + part] + 2 * rates[2 * STATE + part] + rates[3 * STATE + part])
    }
    // The quaternion's length and each spin's size are the motion's own: put back after each step, as the model
    // puts them
    const length = Math.hypot(state[0], state[1], state[2], state[3])
    for (let part = 0; part < 4; part++) state[part] /= length
    const heavyNow = Math.hypot(state[HEAVY], state[HEAVY + 1], state[HEAVY + 2])
    const lightNow = Math.hypot(state[LIGHT], state[LIGHT + 1], state[LIGHT + 2])
    for (let part = 0; part < 3; part++) {
      state[HEAVY + part] = heavyNow > 0 ? state[HEAVY + part] * heavySize / heavyNow : 0
      state[LIGHT + part] = lightNow > 0 ? state[LIGHT + part] * lightSize / lightNow : 0
    }
    from = times[node]
    fromNode = node
  }
  // The coorbital frame there is the plane's turned by the orbital phase about its own axis
  const cos = Math.cos(state[PHASE])
  const sin = Math.sin(state[PHASE])
  out[0] = state[HEAVY] * cos + state[HEAVY + 1] * sin
  out[1] = -state[HEAVY] * sin + state[HEAVY + 1] * cos
  out[2] = state[HEAVY + 2]
  out[3] = state[LIGHT] * cos + state[LIGHT + 1] * sin
  out[4] = -state[LIGHT] * sin + state[LIGHT + 1] * cos
  out[5] = state[LIGHT + 2]
  const w = state[0]
  const i = state[1]
  const j = state[2]
  const k = state[3]
  const xx = 1 - 2 * (j * j + k * k)
  const xy = 2 * (i * j - k * w)
  const yx = 2 * (i * j + k * w)
  const yy = 1 - 2 * (i * i + k * k)
  const zx = 2 * (i * k - j * w)
  const zy = 2 * (j * k + i * w)
  out[6] = xx * cos + xy * sin
  out[7] = yx * cos + yy * sin
  out[8] = zx * cos + zy * sin
  out[9] = -xx * sin + xy * cos
  out[10] = -yx * sin + yy * cos
  out[11] = -zx * sin + zy * cos
  out[12] = 2 * (i * k + j * w)
  out[13] = 2 * (j * k - i * w)
  out[14] = 1 - 2 * (i * i + j * j)
  return -state[PHASE]
}
