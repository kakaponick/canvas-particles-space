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

export default function lightFront ({ law }, m) {
  const { createFrontField, frontIndex, mediumRadius, FRONT_RS } = m.light_front
  const { SIMULATION_SETTING_SPECS: specs } = m.simulation_specs
  // The farthest Front Place sets the flash from the hole, in the medium: x and y at their ends
  const corner = mediumRadius(Math.hypot(specs.gridFrontX.max, specs.gridFrontY.max))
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
    return { x, y, angle, time: from.time + to.time, straight: Math.hypot(x - flash, y) }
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

  law('Light Front\'s first light reaches a place past the hole as late as the ray through the medium does, where the ray passes near the hole, from a flash near it or as far as Front Place sets it', t => {
    // A flash 10 radii from the hole, as the lag is shown, and 100, 1 000 and the corner of Front Place's reach
    // away: rays that pass 1.5 and 3 radii from the hole, each read short of the line through the hole, past
    // which the ray from the other side is the first (the farther the flash, the nearer the hole a ray
    // crosses that line: from 1 556 radii out the ray 3 radii off crosses it 12 radii behind the hole)
    for (const flash of [10, 100, 1000, corner]) {
      for (const [impact, out] of [[1.5, 1.2], [1.5, 1.9], [3, 3.3], [3, 10], [3, 20]]) {
        const { ray, held, traced: delay } = delays(flash, 60, impact, out)
        if (ray.angle >= Math.PI) continue
        t.within(`from a flash ${flash.toFixed(0)} radii out, the field's delay ${out} radii past the hole on the ray ${impact} radii from it, against the ray's`, held, delay, 0.02)
      }
    }
  })

  law('Light Front\'s first light is the ray\'s on its way in and out, from a flash as far as Front Place sets it: the march differences only the delay over the straight way', t => {
    // Within 0.05 radii (light_front.ts), along rays of every impact parameter from 1.1 radii to the flash's own
    // distance, read on the way from the flash to the hole and out past it, short of the line through the hole
    for (const flash of [100, 1000, corner]) {
      field.solve(flash, 60, 0)
      let worst = 0
      let where = ''
      for (let impact = 1.1; impact < flash * 0.95; impact *= 2.2) {
        const turn = mediumTurn(frontIndex, impact, SPHERE)
        const inward = mediumLeg(frontIndex, impact, turn, flash, 3000)
        const places = [0.1, 0.5, 0.9].map(share => [turn + (flash - turn) * share, -1]).concat([1.5, 4, 12].map(k => [turn * k, 1]))
        for (const [radius, way] of places) {
          if (radius > flash * 1.2) continue
          const leg = mediumLeg(frontIndex, impact, turn, radius, 3000)
          const angle = inward.sweep + way * leg.sweep
          if (angle > Math.PI) continue
          const gap = Math.abs(field.arrival(radius * Math.cos(angle), radius * Math.sin(angle)) - (inward.time + way * leg.time))
          if (gap > worst) {
            worst = gap
            where = `the ray ${impact.toFixed(1)} radii from the hole, ${radius.toFixed(0)} out on its way ${way < 0 ? 'in' : 'out'}`
          }
        }
      }
      t.below(`from a flash ${flash.toFixed(0)} radii out, the farthest the field's arrival stands from the ray's, radii (${where})`, worst, 0.05)
    }
  })

  law('Light Front\'s first light is as late as Shapiro\'s delay where the ray passes far from the hole', t => {
    // A flash 30 radii from the hole and a ray 20 radii from it
    for (const out of [30, 60]) {
      const { ray, held } = delays(30, 60, 20, out)
      t.within(`the field's delay ${out} radii past the hole on the ray 20 radii from it, against r_s ln((rF + rP + D) / (rF + rP - D))`, held, shapiro(30, out, ray.straight), 0.02)
    }
  })
}
