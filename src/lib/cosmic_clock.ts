// The universe's clock, for the sky's map of it (docs/scene/sky.md, "The cosmic web"): how far light has come
// and how old the universe is at each moment, from Friedmann's equation for a flat universe with Planck's numbers
// (units.ts), and the share of today's stars made by then, Madau and Dickinson's history of star formation
// (2014, eq. 15) summed over that clock. The map's lengths are distances as they are today: a point a share of
// the way out to the plasma's wall is seen as it stood when the light we see of it left, that share of the way
// light has come since the plasma let its light go, and the cosmic web's galaxies there hold the share of
// today's stars made by then (fillWebStars).
//
// Everything is summed over x, the root of the scale factor a, from the Big Bang (0) to today (1): the way light
// comes (conformal time) grows by 2x dx / sqrt(radiation + matter x^2 + vacuum x^8), in c / H0, the age by x^2
// of that, in 1 / H0, and the stars by the rate of star formation at a = x^2 times the age's step.
import { COSMIC_MATTER, COSMIC_RADIATION, HUBBLE_GYR, LAST_SCATTERING_Z } from './units'

// Steps of x the clock is summed over, at their middles: precision. The age today is within a hundred-millionth
// of a sum over the log of the scale factor (scripts/laws/sky.mjs)
const STEPS = 4096
// The share of today's stars at even steps of the web's depth, from the sky's centre (the first) to the plasma's
// wall (the last), which the composite reads between, straight: precision. Sixteen hold the share within 0.01
// of today's stars at any depth and age (scripts/laws/sky.mjs)
export const WEB_STARS = 16

const VACUUM = 1 - COSMIC_MATTER - COSMIC_RADIATION
// The way light has come, the age and the stars made, at each step's end: the first entry is the Big Bang's
const WAY = new Float64Array(STEPS + 1)
const AGE = new Float64Array(STEPS + 1)
const STARS = new Float64Array(STEPS + 1)
for (let step = 0; step < STEPS; step++) {
  const x = (step + 0.5) / STEPS
  const way = 2 * x / Math.sqrt(COSMIC_RADIATION + COSMIC_MATTER * x * x + VACUUM * Math.pow(x, 8)) / STEPS
  // Madau and Dickinson's rate at 1 + z = 1 / a, its scale left out: only its share of the sum is read
  const grown = 1 / (x * x)
  const rate = Math.pow(grown, 2.7) / (1 + Math.pow(grown / 2.9, 5.6))
  WAY[step + 1] = WAY[step] + way
  AGE[step + 1] = AGE[step] + way * x * x
  STARS[step + 1] = STARS[step] + rate * way * x * x
}
for (let step = 0; step <= STEPS; step++) STARS[step] /= STARS[STEPS]

// The way light had come when the plasma let its light go, at x = 1 / sqrt(1 + z)
const LET_GO = (() => {
  const place = STEPS / Math.sqrt(1 + LAST_SCATTERING_Z)
  const step = Math.floor(place)
  return WAY[step] + (WAY[step + 1] - WAY[step]) * (place - step)
})()

// The universe's age today, billions of years: the clock's whole sum
export const AGE_TODAY = HUBBLE_GYR * AGE[STEPS]

/**
 * Writes into `out` (WEB_STARS long) the share of today's stars the cosmic web's galaxies held when the light we
 * see of them left, at even steps of the way from the sky's centre to the plasma's wall, seen when the universe
 * is `age` billions of years old; none at an age before the plasma let its light go. Makes nothing: the tables
 * are read in place, every number kept in a local (docs/render.md, "The per-frame path allocates nothing").
 */
export function fillWebStars (out: Float64Array, age: number) {
  // The step of the age table the age falls in, by halving, and the way light had come then
  const seen = Math.min(Math.max(age / HUBBLE_GYR, 0), AGE[STEPS])
  let low = 0
  let high = STEPS
  while (high - low > 1) {
    const middle = (low + high) >> 1
    if (AGE[middle] <= seen) low = middle
    else high = middle
  }
  const now = WAY[low] + (WAY[low + 1] - WAY[low]) * (seen - AGE[low]) / (AGE[low + 1] - AGE[low])
  for (let knot = 0; knot < WEB_STARS; knot++) {
    // A share of the way out to the wall is that share of the way light has come since it left the wall
    const way = now - knot / (WEB_STARS - 1) * (now - LET_GO)
    if (way <= LET_GO) {
      out[knot] = 0
      continue
    }
    let from = 0
    let to = STEPS
    while (to - from > 1) {
      const middle = (from + to) >> 1
      if (WAY[middle] <= way) from = middle
      else to = middle
    }
    out[knot] = STARS[from] + (STARS[from + 1] - STARS[from]) * (way - WAY[from]) / (WAY[from + 1] - WAY[from])
  }
}
