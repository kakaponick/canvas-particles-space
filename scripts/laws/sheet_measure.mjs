// The sheet's measure (src/lib/light_front.ts, "The sheet's measure"): light and matter as far from the hole
// stand at one radius of the sheet. The sheet draws what lies r from the hole where light whose nearest
// approach is r is seen, b = r / sqrt(1 - r_s / r): matter by sheetSpot in the step (step_sheet.ts), whose
// inverse on the main thread is sheetDistance (sheet_marks.ts), and light by sheetRadius, which is rho n(rho)
// in the medium light runs in. Lengths are in throat radii (the shadow's radius), and a time is the way
// light runs in it far from the hole.
//
// The photons (photons.ts) and the light's path (sheet_marks.ts) are held against the ray followed directly
// through the medium (mediumLeg in direct.mjs), whose impact parameter is its nearest approach to the hole
// on the sheet. Light Front's field is read as the grid's shader reads it, at the place of the medium a
// place of the sheet stands for; the shader's own lines run on the card and are not held here.
import { mediumLeg, mediumTurn } from './direct.mjs'

export default function sheetMeasure ({ law }, m) {
  const { PHOTON_SPHERE } = m.units
  const { createFrontField, frontIndex, sheetRadius, mediumRadius, FRONT_RS, SPHERE_RHO } = m.light_front
  const { tracePhoton, PHOTON_SAMPLES, PHOTON_TICK, PHOTON_COLUMNS, PHOTON_MEDIUM } = m.photons
  const { traceLightPath, sheetDistance, MARK_POINTS } = m.sheet_marks

  // The areal radius of a place of the medium, r = rho (1 + r_s / 4 rho)^2, and where the sheet draws matter
  // there, in throat radii
  const areal = rho => rho * (1 + FRONT_RS / (4 * rho)) ** 2
  const matterAt = r => r / Math.sqrt(1 - FRONT_RS / r)

  law('The sheet shows light where it shows matter as far from the hole: at rho n(rho), which is r / sqrt(1 - r_s / r)', t => {
    for (const rho of [0.36, 0.5, 1, 3, 10, 60]) {
      t.within(`light ${rho} radii from the hole in the medium, against matter at its r`, sheetRadius(rho), matterAt(areal(rho)), 1e-12)
      t.within('and that place of the medium, found again from the sheet\'s', mediumRadius(sheetRadius(rho)), rho, 1e-9)
    }
    t.within('the photon sphere on the sheet, against the throat\'s rim', sheetRadius(SPHERE_RHO), 1, 1e-12)
    t.within('the photon sphere\'s r, from its radius in the medium, r_s', areal(SPHERE_RHO) / FRONT_RS, PHOTON_SPHERE, 1e-12)
    t.within('what is within the photon sphere, on the sheet, against the rim', sheetRadius(0.5 * SPHERE_RHO), 1, 1e-12)
    // sheetDistance says what distance a ring of the sheet stands for, for matter, in the hole's radii
    for (const seen of [1.2, 2, 5, 20]) {
      t.within(`a ring ${seen} radii out on the sheet: matter's r there (sheetDistance), against light's`, sheetDistance(seen, 1), areal(mediumRadius(seen)), 1e-9)
    }
  })

  law('A photon sent at the critical impact parameter circles on the throat\'s rim, and one aimed inside it is taken there', t => {
    // A flash 5 radii out on the sheet sends 3136 photons evenly: number 1668 leaves at the critical impact
    // parameter to three parts in a million and winds round the photon sphere from 9 to 15 radii of run
    const table = new Float32Array(PHOTON_COLUMNS * 2)
    const flash = mediumRadius(5)
    const aim = row => (row + 0.5) / 3136 * 2 * Math.PI
    const laidAt = sample => sheetRadius(Math.hypot(table[2 * sample], table[2 * sample + 1]))
    t.is('the photon at the critical impact parameter is not taken', tracePhoton(table, 0, flash, 0, aim(1668)), -1)
    for (const run of [9, 10.5, 12, 13.5, 15]) {
      t.within(`where the sheet shows it after ${run} radii of run, against the rim`, laidAt(run / PHOTON_TICK), 1, 1e-3)
    }
    t.is('its row says its places are the medium\'s', table[2 * PHOTON_SAMPLES + 3], PHOTON_MEDIUM)
    // The photon sent one step nearer the hole passes inside the photon sphere
    const taken = tracePhoton(table, 0, flash, 0, aim(1667))
    t.above('the photon aimed a step inside it is taken, radii of run', taken, 0)
    const last = Math.hypot(table[2 * (PHOTON_SAMPLES - 1)], table[2 * (PHOTON_SAMPLES - 1) + 1])
    t.within('where it was taken in the medium, against the photon sphere', last, SPHERE_RHO, 0.02)
    t.within('where the sheet shows it from then on, against the rim', laidAt(PHOTON_SAMPLES - 1), 1, 1e-12)
  })

  law('The light\'s path passes the hole on the sheet at its impact parameter and takes the time of the ray followed directly', t => {
    const table = new Float32Array(MARK_POINTS * 4)
    // A ray of each impact parameter from a source 8 radii out in the medium to an observer 10 out, followed
    // directly: the angle it sweeps round the hole and the time it takes
    for (const impact of [1.2, 2, 4]) {
      const turn = mediumTurn(frontIndex, impact, SPHERE_RHO)
      const from = mediumLeg(frontIndex, impact, turn, 8)
      const to = mediumLeg(frontIndex, impact, turn, 10)
      const swept = from.sweep + to.sweep
      // On the sheet the source stands on the first axis and the observer that angle round, the hole on the
      // light's left
      const source = sheetRadius(8)
      const observer = sheetRadius(10)
      const ox = observer * Math.cos(-swept)
      const oy = observer * Math.sin(-swept)
      const time = traceLightPath(table, 0, source, 0, ox, oy, 1, 1, 0)
      let nearest = Infinity
      for (let point = 0; point < MARK_POINTS; point++) nearest = Math.min(nearest, Math.hypot(table[4 * point], table[4 * point + 1]))
      const length = table[4 * (MARK_POINTS - 1) + 3]
      t.within(`the time of the path whose ray passes ${impact} radii from the hole, against the ray's`, time, from.time + to.time, 1e-3)
      t.within('its nearest to the hole on the sheet, against its impact parameter', nearest, impact, 2e-3)
      t.above('its time, against its length across the sheet', time, length)
      t.above('its length across the sheet, against the straight way', length, Math.hypot(ox - source, oy))
      t.is('it starts at the source', Math.fround(source) === table[0] && table[1] === 0, true)
      t.is('and ends at the observer', Math.fround(ox) === table[4 * (MARK_POINTS - 1)] && Math.fround(oy) === table[4 * (MARK_POINTS - 1) + 1], true)
    }
    // The throat has no place for light: a path to an observer within it is none
    t.is('a path to an observer half a radius from the middle', traceLightPath(table, 0, -8, 0, 0.5, 0, 1, 1, 0), -1)
  })

  // Light Front's field as the grid's shader reads it (flashAt in grid_shaders.ts): a place of the sheet,
  // `seen` radii from the hole and `degrees` round from the flash's side, is found in the medium and the
  // field read there. And the straight way to it across the sheet from a flash `flash` radii out
  const radians = degrees => degrees * Math.PI / 180
  const readAt = (field, seen, degrees) => {
    const rho = mediumRadius(seen)
    return field.arrival(rho * Math.cos(radians(degrees)), rho * Math.sin(radians(degrees)))
  }
  const across = (flash, seen, degrees) => Math.hypot(seen * Math.cos(radians(degrees)) - flash, seen * Math.sin(radians(degrees)))

  law('Light Front\'s first light reaches a place of the sheet no sooner than the straight way across the sheet is long, and a flash at the throat lights nothing', t => {
    const field = createFrontField()
    t.is('a flash at the throat is solved', field.solveSheet(1, 60, 0), false)
    t.is('a flash 10 radii out on the sheet is solved', field.solveSheet(10, 60, 0), true)
    t.within('from its place of the medium', field.flash, mediumRadius(10), 1e-12)
    // Light crosses the sheet's plane no faster than light far away, so the lit band never leads the ring of
    // light with no hole. The march itself is within 0.04 radii of a traced ray for this flash (light_front.ts)
    let least = Infinity
    let where = ''
    for (let seen = 1.02; seen < 40; seen *= 1.07) {
      for (let degrees = 0; degrees <= 180; degrees += 3) {
        const lead = readAt(field, seen, degrees) - across(10, seen, degrees)
        if (lead < least) {
          least = lead
          where = `${seen.toFixed(1)} radii out, ${degrees} degrees round`
        }
      }
    }
    t.above(`the least of the arrival less the straight way across the sheet, over 3355 places from the rim to 40 radii (${where})`, least, -0.04)
    t.above('the same 5 radii behind the hole, the delay the band shows there', readAt(field, 5, 180) - across(10, 5, 180), 1)
  })

  law('A field that ends at a zone is the plane\'s own, read where the sheet shows each place of the medium, and its light runs free across the sheet beyond the zone', t => {
    // Strength 12 in a zone of 3.5 radii, spread evenly, the flash 8 radii out: the textbook's drawing
    const onSheet = createFrontField()
    const plane = createFrontField()
    t.is('the field on the sheet is solved', onSheet.solveSheet(8, 60, 0, 12, 3.5, 1), true)
    plane.solve(8, 60, 0, 12, 3.5, 1)
    for (const [seen, degrees] of [[8, 60], [12, 90], [5, 30], [3.45, 60], [3, 20], [2, 120], [6, 180], [20, 170], [1.02, 180]]) {
      t.near(`the arrival ${seen} radii out, ${degrees} degrees round, against the plane's own there`, readAt(onSheet, seen, degrees),
        plane.arrival(seen * Math.cos(radians(degrees)), seen * Math.sin(radians(degrees))), 0.02)
    }
    // The straight way to each of these keeps clear of the zone
    for (const [seen, degrees] of [[8, 60], [12, 40], [20, 30], [5, 30]]) {
      t.near(`the arrival ${seen} radii out, ${degrees} degrees round, against the straight way across the sheet`, readAt(onSheet, seen, degrees), across(8, seen, degrees), 0.04)
    }
  })
}
