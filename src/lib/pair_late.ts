// How much later the light of a pair of black holes comes than along straight lines, and where it shows each hole for that
// (docs/scene/pair_light.md).
//
// A lone hole that moves evenly is seen, its shadow and what goes with it, where it stood when straight light would have
// left it: in its own frame it stands still, and what its well does to the light it does alike on every side. Beside
// another hole that moves, its light is held in that one's well and carried along with it. In that one's frame the lens
// stands still, so there the image is the one its rays make of the place the light left (imageShift of behind_glsl.ts), T
// later than along a straight line, and that place has moved on by the holes' whole speed past each other over T. All the
// light by the holes comes `late` (pairLateness), which is a frame of a moment later and is taken off.
//
// The step, the lines, the bodies and the bends of pair_sight.ts each move a place by the rays of a hole that stands where
// it is drawn. So each hole is drawn where those still rays show it as the moving pair's light does, to the first order in
// the holes' speeds: its matter then stands on its shadow, which the composite reads off the rays themselves
// (pair_rays_pass.ts).
//
// A simplification, the operator's yes under the standing word of 09.12.2026, taken 28.12.2026. What it leaves out: the
// second order in the holes' speeds, and the twist the bending hole's motion gives a hole's near space across it. Where it
// stops holding: a hole's matter stands within 3 px of its shadow on the mean at Distance 8 (2% of the shadow's radius; 21
// without it), 6 at 4 and at 13, and 18 touching, one behind the other at 0.44 c past each other. What nature's law would
// cost: the ray from each particle's two images to the camera solved through both holes, some hundred looks at each hole
// for every end of a stroke, against one read of a table.

/**
 * How much later than along straight lines the light of a pair comes from `far` off, r_s / c: `gap` apart, r_s of the main
 * hole, the second's `size`, the two going past each other at `speed` of light's. All the light by the holes comes as
 * late, so the picture is one of a moment later, which nobody sees; but what is drawn by straight light, the holes' matter,
 * would part from the shadows by it along the orbit. Fitted to latenessOf of scripts/laws/pair_direct.mjs over sizes 0.1
 * to 1, gaps 3 to 52 and cameras 12 to 70 off: 0.2 px off on the median, 1.6 at most
 */
export function pairLateness (size: number, gap: number, far: number, speed: number) {
  const whole = 1 + size
  const apart = (1 - size) / whole
  return whole * (Math.log(far / gap) + 0.31 + 0.428 * whole / far + 0.139 * (gap / far) ** 2 + 0.284 * speed * speed + 0.334 * apart * apart)
}

// What a hole's rays make of the other's place: `held` how much later its light comes, r_s, and by how much a step of the
// place across the line to the camera has to be longer than the image's, along the way from the lens and across it
const seen = { held: 0, along: 1, across: 1 }
const ROUNDS = 8
// The hole of the r_s `size` stands `lens` off the camera; the place `behind` it along that way and `aside` of it
function layHeld (size: number, lens: number, behind: number, aside: number) {
  const narrows = behind > 0 ? lens / (lens + behind) : 1
  // The weak field's image of a place beside a lens or behind it (pair_sight.ts), by Newton's rounds from outside
  let image = aside + Math.sqrt(2 * size * (Math.max(behind, 0) + aside))
  let slope = 0
  for (let round = 0; round < ROUNDS; round++) {
    const by = Math.max(image * narrows, size)
    const long = Math.sqrt(behind * behind + by * by)
    slope = size * narrows * (1 / long - (long + behind) / (by * by))
    image -= (image - aside - size * (long + behind) / by) / (1 - slope)
  }
  const by = Math.max(image * narrows, size)
  const long = Math.sqrt(behind * behind + by * by)
  seen.held = size * Math.log((long + behind) * (Math.sqrt(lens * lens + by * by) + lens) / (by * by)) + (image - aside) ** 2 * narrows / (2 * long)
  seen.along = 1 - slope
  seen.across = Math.min(aside / image, 1)
}

const ends = [{ line: new Float64Array(3), off: new Float64Array(3), far: 0, away: new Float64Array(3), held: 0, along: 1, across: 1 },
  { line: new Float64Array(3), off: new Float64Array(3), far: 0, away: new Float64Array(3), held: 0, along: 1, across: 1 }]
const goal = new Float64Array(3)
const swept = new Float64Array(3)
const SETTLES = 6

/**
 * Into `first` and `second`, how far each hole of a pair is drawn from where its straight light left it, square to nothing
 * but its depth, in the unit of `stands`: the holes there, and going at `moves` of light's speed, along the camera's
 * right, down and ahead (HoleCarried), `rs` the main hole's r_s in that unit, the second's `size` of it, `gap` r_s apart
 * as they stand
 */
export function layPairLate (
  first: Float64Array, second: Float64Array, stands: readonly [ArrayLike<number>, ArrayLike<number>], moves: readonly [ArrayLike<number>, ArrayLike<number>],
  rs: number, size: number, gap: number
) {
  first.fill(0)
  second.fill(0)
  if (!(rs > 0) || !(size > 0) || !(gap > 0) || !(stands[0][2] > 0) || !(stands[1][2] > 0)) return
  let speed = 0
  for (let c = 0; c < 3; c++) speed += (moves[1][c] - moves[0][c]) ** 2
  if (!(speed > 0)) return
  for (let k = 0; k < 2; k++) {
    const end = ends[k]
    end.far = Math.sqrt(stands[k][0] ** 2 + stands[k][1] ** 2 + stands[k][2] ** 2) / rs
    for (let c = 0; c < 3; c++) end.line[c] = stands[k][c] / (rs * end.far)
    end.off.fill(0)
  }
  const mean = (ends[0].far + size * ends[1].far) / (1 + size)
  const late = pairLateness(size, gap, Math.max(mean, gap), Math.sqrt(speed))
  for (let k = 0; k < 2; k++) {
    const own = ends[k]
    const lens = ends[1 - k]
    let cos = 0
    for (let c = 0; c < 3; c++) cos += own.line[c] * lens.line[c]
    let aside = 0
    for (let c = 0; c < 3; c++) {
      own.away[c] = own.line[c] * cos - lens.line[c]
      aside += own.away[c] ** 2
    }
    aside = Math.sqrt(aside)
    for (let c = 0; c < 3; c++) own.away[c] /= Math.max(aside, 1e-9)
    layHeld(k === 0 ? size : 1, lens.far, own.far * cos - lens.far, own.far * aside)
    own.held = seen.held
    own.along = seen.along
    own.across = seen.across
  }
  // Angles. Each hole is a moment `late` on. The camera stands in both wells as they go by, and sees all the way it would
  // moving against them, by half of each one's r_s over its distance
  for (let c = 0; c < 3; c++) swept[c] = -0.5 * (moves[0][c] / ends[0].far + size * moves[1][c] / ends[1].far)
  // A place is then asked for that the still rays of the lens, as it is drawn itself, show where the light does
  for (let round = 0; round < SETTLES; round++) {
    for (let k = 0; k < 2; k++) {
      const own = ends[k]
      const lens = ends[1 - k]
      let toward = 0
      let along = 0
      for (let c = 0; c < 3; c++) {
        goal[c] = moves[1 - k][c] * late / lens.far + swept[c] - lens.off[c]
        toward += goal[c] * own.line[c]
        along += goal[c] * own.away[c]
      }
      let on = 0
      for (let c = 0; c < 3; c++) {
        const across = goal[c] - toward * own.line[c] - along * own.away[c]
        own.off[c] = lens.off[c] + along * own.along * own.away[c] + across * own.across + moves[k][c] * late / own.far - moves[1 - k][c] * late / lens.far -
          (moves[k][c] - moves[1 - k][c]) * own.held / own.far
        on += own.off[c] * own.line[c]
      }
      for (let c = 0; c < 3; c++) own.off[c] -= on * own.line[c]
    }
  }
  for (let k = 0; k < 2; k++) {
    const { off, far } = ends[k]
    const out = k === 0 ? first : second
    // At its own depth
    const slides = off[2] / stands[k][2]
    for (let c = 0; c < 3; c++) out[c] = (off[c] - slides * stands[k][c]) * far * rs
  }
}
