// Light on the sheet (src/lib/light_front.ts): the hole as a medium for light, and the field of the first
// light's arrival that Light Front marches through it. Lengths are in throat radii (the shadow's radius),
// and a time is the way light runs in it far from the hole.
//
// A ray is traced through the medium directly (mediumLeg in direct.mjs): from the flash, rF from the hole,
// past the hole at the impact parameter b, out to a place rP from it. Its delay is its time less the straight
// way D between the two. Far from the hole that is Shapiro's, one way: r_s ln((rF + rP + D) / (rF + rP - D)),
// which is r_s ln(4 rF rP / b^2) once both stand far beyond b. scripts/light_front_check.mjs prints the same
// numbers for any flash and ray.
import { mediumLeg, mediumTurn } from './direct.mjs'

export default function lightFront ({ law, waiting }, m) {
  const { createFrontField, frontIndex, FRONT_RS } = m.light_front
  // The photon sphere's radius in the medium's own measure: no ray turns inside it
  const SPHERE = FRONT_RS * (2 + Math.sqrt(3)) / 4

  // The ray from a flash `flash` from the hole that passes it at `impact` and is followed out to `out`: where
  // it is then (the flash on the first axis), its time and the straight way from the flash
  function traced (flash, impact, out) {
    const turn = mediumTurn(frontIndex, impact, SPHERE)
    const from = mediumLeg(frontIndex, impact, turn, flash)
    const to = mediumLeg(frontIndex, impact, turn, out)
    const angle = from.sweep + to.sweep
    const x = out * Math.cos(angle)
    const y = out * Math.sin(angle)
    return { x, y, time: from.time + to.time, straight: Math.hypot(x - flash, y) }
  }
  const shapiro = (flash, out, straight) => FRONT_RS * Math.log((flash + out + straight) / (flash + out - straight))

  law('Light through the hole\'s medium runs late by Shapiro\'s delay, one way: r_s ln(4 rF rP / b^2) far beyond b', t => {
    // A ray 20 radii from the hole, where the next order of the delay, r_s / b, is 1.9% of it
    const impact = 20
    for (const far of [60, 100]) {
      const ray = traced(far, impact, far)
      t.within(`the delay between two places ${far} radii from the hole, against r_s ln((rF + rP + D) / (rF + rP - D))`, ray.time - ray.straight, shapiro(far, far, ray.straight), 0.02)
    }
    // b is the straight way's nearest to the hole: the ray itself, bent by 2 r_s / b, passes farther out
    const ray = traced(100, impact, 100)
    const nearest = 100 * Math.abs(ray.y) / ray.straight
    t.within(`the same at 100 radii, against r_s ln(4 rF rP / b^2), the straight way passing ${nearest.toFixed(1)} radii from the hole`, ray.time - ray.straight, FRONT_RS * Math.log(4 * 100 * 100 / (nearest * nearest)), 0.02)
    t.within('r_s, in the shadow\'s radius sqrt(27) / 2 r_s', FRONT_RS, 2 / Math.sqrt(27), 1e-12)
  })

  // The field of a flash, read where a traced ray ends: the delay it holds there against the ray's
  const field = createFrontField()
  function delays (flash, reach, impact, out) {
    if (field.flash !== flash) field.solve(flash, reach, 0)
    const ray = traced(flash, impact, out)
    return { ray, held: field.arrival(ray.x, ray.y) - ray.straight, traced: ray.time - ray.straight }
  }

  law('Light Front\'s first light reaches a place past the hole as late as the ray through the medium does, where the ray passes near the hole', t => {
    // A flash 10 radii from the hole, as the lag is shown: rays that pass 1.5 and 3 radii from the hole, each
    // read short of the line through the hole, past which the ray from the other side is the first
    for (const [impact, out] of [[1.5, 1.2], [1.5, 1.9], [3, 3.3], [3, 10], [3, 20]]) {
      const { held, traced: delay } = delays(10, 60, impact, out)
      t.within(`the field's delay ${out} radii past the hole on the ray ${impact} radii from it, against the ray's`, held, delay, 0.02)
    }
  })

  waiting('B8', 'Light Front\'s first light is as late as Shapiro\'s delay where the ray passes far from the hole', t => {
    // A flash 30 radii from the hole and a ray 20 radii from it
    for (const out of [30, 60]) {
      const { ray, held } = delays(30, 60, 20, out)
      t.within(`the field's delay ${out} radii past the hole on the ray 20 radii from it, against r_s ln((rF + rP + D) / (rF + rP - D))`, held, shapiro(30, out, ray.straight), 0.02)
    }
  })
}
