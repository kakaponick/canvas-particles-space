// The universe's clock for the sky's map (docs/scene/sky.md, "The cosmic web"): light's way and the age at each moment,
// Friedmann's equation for a flat universe with Planck's numbers (units.ts), and the share of today's stars made by
// then, Madau and Dickinson's star formation history (2014, eq. 15) summed over that clock.
// The map's lengths are today's distances: a point a share of the way out to the plasma's wall is seen as it stood when
// its light left, that share of light's way since the plasma let its light go, the web's galaxies there holding the
// stars made by then (fillWebStars).
//
// Summed over x = sqrt(a), Big Bang (0) to today (1):
// - conformal time grows by 2x dx / sqrt(radiation + matter x^2 + vacuum x^8), in c / H0
// - age by x^2 of that, in 1 / H0
// - stars by the formation rate at a = x^2 times the age step
import { COSMIC_MATTER, COSMIC_RADIATION, HUBBLE_GYR, LAST_SCATTERING_Z } from './units'

// Midpoint steps in x, precision: today's age within 1e-8 of a sum over ln a (scripts/laws/sky.mjs)
const STEPS = 4096
// Even steps of the web's depth, sky centre to plasma wall, which the composite reads between linearly; precision: 16
// hold the share within 0.01 of today's stars at any depth and age (scripts/laws/sky.mjs)
export const WEB_STARS = 16

const VACUUM = 1 - COSMIC_MATTER - COSMIC_RADIATION
// At each step's end; entry 0 is the Big Bang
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

// Light's way at last scattering, x = 1 / sqrt(1 + z)
const LET_GO = (() => {
  const place = STEPS / Math.sqrt(1 + LAST_SCATTERING_Z)
  const step = Math.floor(place)
  return WAY[step] + (WAY[step + 1] - WAY[step]) * (place - step)
})()

// Billions of years
export const AGE_TODAY = HUBBLE_GYR * AGE[STEPS]

/**
 * Fills out (WEB_STARS long) with the share of today's stars the web's galaxies held when their light left, at even
 * steps from the sky's centre to the plasma's wall, at universe age `age`, billions of years; zeros before the plasma
 * let its light go. Allocates nothing (docs/render.md, "The per-frame path allocates nothing")
 */
export function fillWebStars (out: Float64Array, age: number) {
  // now: light's way at that age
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
