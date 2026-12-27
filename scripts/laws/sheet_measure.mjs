// The sheet's measure (src/lib/light_front.ts, "The sheet's measure"): the sheet draws what is r from the hole where
// light of nearest approach r is seen, b = r / sqrt(1 - r_s / r), so light and matter as far from the hole stand at one
// radius: matter by sheetSpot in the step (step_sheet.ts; its inverse on the main thread, sheetDistance of
// sheet_marks.ts), light by sheetRadius, rho n(rho) of the medium it runs in. Lengths are in throat radii (the shadow's
// radius), a time is the way light runs in it far from the hole.
//
// The photons (photons.ts) and the light's path (sheet_marks.ts) are held against the ray followed directly through the
// medium (mediumLeg and mediumAt of direct.mjs), whose impact parameter is its nearest approach on the sheet: near the
// hole and from as far as their knobs set them, read as far as their runs reach. Light Front's field is read as the
// grid's shader reads it, at the medium's place a sheet's place stands for; the shader's own lines run on the card and
// are not held here.
import { mediumAt, mediumLeg, mediumTurn } from './direct.mjs'
import { frameOf } from './stand_in.mjs'

export default function sheetMeasure ({ law }, m) {
  const { PHOTON_SPHERE, SHADOW_RADII } = m.units
  const { createFrontField, createLightMedium, frontIndex, sheetRadius, mediumRadius, FRONT_RS, SPHERE_RHO } = m.light_front
  // The real hole's medium (LightMedium)
  const real = createLightMedium()
  const { tracePhoton, photonAt, photonCore, setClock, layTicks, tickTime, createPhotonClock, LONGEST_RUN, PHOTON_SAMPLES, PHOTON_COLUMNS, PHOTON_MEDIUM } = m.photons
  const { traceLightPath, lightPoint, createSheetMarks, sheetDistance, MARK_POINTS } = m.sheet_marks
  const { SIMULATION_SETTING_SPECS: specs } = m.simulation_specs
  // The farthest a knob sets a place on the sheet from the hole: the corner of its reach, x and y at their ends
  const corner = Math.hypot(specs.gridFrontX.max, specs.gridFrontY.max)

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

  // A table of one row on the clock tracePhotons sets for a flash `rho` from the hole in the medium, and the
  // runs of its samples
  const table = new Float32Array(PHOTON_COLUMNS * 2)
  const clock = createPhotonClock()
  const ticks = new Float64Array(PHOTON_SAMPLES)
  const place = new Float64Array(2)
  const clockFor = rho => {
    setClock(clock, photonCore(rho), LONGEST_RUN)
    layTicks(clock, ticks)
  }
  // Where the sheet shows a place of the medium
  const laid = (x, y) => {
    const rho = Math.hypot(x, y)
    return [x * sheetRadius(rho) / rho, y * sheetRadius(rho) / rho]
  }

  law('A photon sent at the critical impact parameter circles on the throat\'s rim, and one aimed inside it is taken there', t => {
    // A flash 5 radii out on the sheet sends 3136 photons evenly: number 1668 leaves at the critical impact
    // parameter to three parts in a million and winds round the photon sphere from 9 to 15 radii of run
    const flash = mediumRadius(5)
    clockFor(flash)
    const aim = row => (row + 0.5) / 3136 * 2 * Math.PI
    const laidAt = run => {
      photonAt(table, 0, run, clock, place)
      return sheetRadius(Math.hypot(place[0], place[1]))
    }
    t.is('the photon at the critical impact parameter is not taken', tracePhoton(table, 0, flash, 0, aim(1668), ticks), -1)
    for (const run of [9, 10.5, 12, 13.5, 15]) {
      t.within(`where the sheet shows it after ${run} radii of run, read as the photon program reads it, against the rim`, laidAt(run), 1, 1e-3)
    }
    t.is('its row says its places are the medium\'s', table[2 * PHOTON_SAMPLES + 3], PHOTON_MEDIUM)
    // The photon sent one step nearer the hole passes inside the photon sphere
    const taken = tracePhoton(table, 0, flash, 0, aim(1667), ticks)
    t.above('the photon aimed a step inside it is taken, radii of run', taken, 0)
    const last = Math.hypot(table[2 * (PHOTON_SAMPLES - 1)], table[2 * (PHOTON_SAMPLES - 1) + 1])
    t.within('where it was taken in the medium, against the photon sphere', last, SPHERE_RHO, 0.02)
    t.within('where the sheet shows it from then on, against the rim', laidAt(LONGEST_RUN), 1, 1e-12)
  })

  law('The photons\' table holds a flash\'s light to the end of Front Run from any place Front Place sets, and from the far corner of that reach the light has crossed every frame round the smallest hole', t => {
    t.is('Front Run\'s end, against the run a table reaches (LONGEST_RUN)', specs.gridFrontRun.max, LONGEST_RUN)
    // A frame round the smallest hole reaches 1 020 radii from it; a run that crosses its far corner from the
    // corner of Front Place's reach is the way there and its delay
    t.above(`the run from a flash ${corner.toFixed(0)} radii out across the hole to 1 020 radii past it, against Front Run's end`, LONGEST_RUN, corner + 1020 + 10)
    for (const seen of [1.02, 2, 5, 10, 60, 100, 300, 1000, corner]) {
      clockFor(mediumRadius(seen))
      t.within(`the run at the last sample of a table for a flash ${seen.toFixed(0)} radii out, against Front Run's end`, ticks[PHOTON_SAMPLES - 1], LONGEST_RUN, 1e-9)
    }
  })

  law('A photon read from its table as the photon program reads it stands where the ray followed directly does, from a flash 100, 1 000 and 1 556 radii out to the end of Front Run', t => {
    // Within 0.004 radii on the sheet (photons.ts: chords between samples bow under 0.002 radii from the path, 0.003
    // round the photon sphere). The impact parameter is read before the photon passes the hole, as it passes, as it
    // leaves and at the run's end
    const index = frontIndex
    for (const seen of [100, 1000, corner]) {
      const flash = mediumRadius(seen)
      clockFor(flash)
      const core = clock.core
      for (const impact of [1.2, 3, 30, 300].filter(impact => impact < 0.9 * flash)) {
        // Bouguer's invariant: rho n sin(angle to the radius) = b
        const aim = Math.PI - Math.asin(impact / (flash * index(flash)))
        t.is(`the photon from ${seen.toFixed(0)} radii out passing the hole at ${impact} is not taken`, tracePhoton(table, 0, flash, 0, aim, ticks), -1)
        const turn = mediumTurn(index, impact, SPHERE_RHO)
        let worst = 0
        let where = 0
        for (const run of [core * 0.5, core - impact, core + impact, core + 5 * impact, core + 0.5 * (LONGEST_RUN - core), LONGEST_RUN]) {
          if (!(run > 0 && run <= LONGEST_RUN)) continue
          const [radius, angle] = mediumAt(index, impact, turn, flash, run)
          photonAt(table, 0, run, clock, place)
          const [x, y] = laid(place[0], place[1])
          const [rx, ry] = laid(radius * Math.cos(angle), radius * Math.sin(angle))
          const gap = Math.hypot(x - rx, y - ry)
          if (gap > worst) {
            worst = gap
            where = run
          }
        }
        t.below(`the farthest it stands on the sheet from the ray's place, radii (at a run of ${where.toFixed(0)})`, worst, 0.004)
      }
    }
  })

  law('The light\'s path passes the hole on the sheet at its impact parameter and takes the time of the ray followed directly, between ends near the hole and at the corner of their reach', t => {
    const marks = createSheetMarks()
    const path = new Float32Array(MARK_POINTS * 4)
    // Rays followed directly from source to observer: the angle swept round the hole and the time taken. `far`: as far
    // as Source and Observer reach, the corner of their places
    const far = mediumRadius(Math.hypot(specs.lightPathSourceX.max, specs.lightPathSourceY.max))
    for (const [near, out] of [[8, 10], [100, 1000], [far, far]]) {
      for (const impact of [1.2, 2, 4]) {
        const turn = mediumTurn(frontIndex, impact, SPHERE_RHO)
        const from = mediumLeg(frontIndex, impact, turn, near)
        const to = mediumLeg(frontIndex, impact, turn, out)
        const swept = from.sweep + to.sweep
        // On the sheet the source stands on the first axis and the observer that angle round, the hole on the
        // light's left
        const source = sheetRadius(near)
        const observer = sheetRadius(out)
        const ox = observer * Math.cos(-swept)
        const oy = observer * Math.sin(-swept)
        const time = traceLightPath(path, 0, source, 0, ox, oy, 1, real, marks.lightClock)
        let nearest = Infinity
        for (let point = 0; point < MARK_POINTS; point++) nearest = Math.min(nearest, Math.hypot(path[4 * point], path[4 * point + 1]))
        const length = path[4 * (MARK_POINTS - 1) + 3]
        const ends = `from ${source.toFixed(0)} to ${observer.toFixed(0)} radii out`
        t.within(`the time of the path ${ends} whose ray passes ${impact} radii from the hole, against the ray's`, time, from.time + to.time, 1e-3)
        t.within('its nearest to the hole on the sheet, against its impact parameter', nearest, impact, 2e-3)
        t.above('its time, against its length across the sheet', time, length)
        t.above('its length across the sheet, against the straight way', length, Math.hypot(ox - source, oy))
        t.is('it starts at the source', Math.fround(source) === path[0] && path[1] === 0, true)
        t.is('and ends at the observer', Math.fround(ox) === path[4 * (MARK_POINTS - 1)] && Math.fround(oy) === path[4 * (MARK_POINTS - 1) + 1], true)
        // Halfway in the light's time it stands where the ray does: the clock the points stand on read back
        marks.lightTime = time
        const half = lightPoint(marks, 0.5)
        const i = Math.min(Math.floor(half), MARK_POINTS - 2)
        const share = half - i
        const hx = path[4 * i] + (path[4 * i + 4] - path[4 * i]) * share
        const hy = path[4 * i + 1] + (path[4 * i + 5] - path[4 * i + 1]) * share
        const [radius, angle] = mediumAt(frontIndex, impact, turn, near, 0.5 * time)
        const rx = sheetRadius(radius) * Math.cos(-angle)
        const ry = sheetRadius(radius) * Math.sin(-angle)
        t.below('where the path stands at half its time, from where the ray does on the sheet, radii', Math.hypot(hx - rx, hy - ry), 0.001)
      }
    }
    // The throat has no place for light: a path to an observer within it is none
    t.is('a path to an observer half a radius from the middle', traceLightPath(path, 0, -8, 0, 0.5, 0, 1, real, marks.lightClock), -1)
  })

  // The drawer traces the table again only as `version` or the count moves (photon_program.ts), so Fill raised after the
  // trace reads the table there is. A table no longer than the dash it was traced for passes round a common field, whose
  // clock runs on to 64 radii, and leaves the widest dashes short
  law('A dash of the circle round the field for light is as long as Field Line Fill asks, Fill raised with the table standing', t => {
    const { createFieldRingSettings, layFieldRing, traceFieldRing } = m.field_ring
    for (const [radius, dashes] of [[6, 56], [specs.gridFrontField.max, specs.gridFrontFieldDashes.min]]) {
      const ring = createFieldRingSettings()
      const rows = new Float32Array(dashes * PHOTON_COLUMNS * 2)
      const state = { gridFrontField: radius, gridFrontFieldLine: 1, gridFrontFieldDashes: dashes, gridFrontFieldDash: specs.gridFrontFieldDash.min, gridFrontFieldWidth: 2, gridFrontFieldColor: '#ffffff' }
      layFieldRing(ring, state, 1)
      let traced = ring.version
      traceFieldRing(rows, ring.count, ring, clock)
      for (const fill of [0.3, 1]) {
        layFieldRing(ring, { ...state, gridFrontFieldDash: fill }, 1)
        if (ring.version !== traced) traceFieldRing(rows, ring.count, ring, clock)
        traced = ring.version
        photonAt(rows, 0, ring.run, clock, place)
        const turned = (Math.atan2(place[1], place[0]) + 2 * Math.PI) % (2 * Math.PI)
        t.within(`the share of its place a dash of ${dashes} fills ${radius} radii out, Fill raised to ${fill}`, turned * dashes / (2 * Math.PI), fill, 0.001)
      }
    }
  })

  law('A beam of Sheet Beams has run the surface\'s own length along its lane, as far as Beam Run reaches from any start Beam Start sets', t => {
    // The textbook's picture (beams.ts): a beam's run is the dented surface's length along its lane, here summed by
    // Simpson's rule, finely where it bends, and read back within 0.002 radii where it has run as far as the table's
    // place. The well 4 radii deep at the throat, of slowed time and of curved space cut 200 radii out, the near beam
    // 1.3 radii off the hole's line
    const { createBeamTrace, createBeamSettings } = m.beams
    const traceBeams = createBeamTrace()
    const { sheetDent } = m.space_grid
    t.is('Beam Run\'s end, against the run a table reaches (LONGEST_RUN)', specs.gridBeamRun.max <= LONGEST_RUN, true)
    const beams = createBeamSettings()
    const rows = new Float32Array(2 * PHOTON_COLUMNS * 2)
    for (const shape of [0, 1]) {
      for (const start of [-12, specs.gridBeamX.min]) {
        Object.assign(beams, { start, near: 1.3, far: 8, depth: 4, star: 0, shape, rim: 200 })
        traceBeams(rows, 2, beams, clock)
        const lane = beams.near
        const depth = x => beams.depth * sheetDent(Math.hypot(x, lane), 1, 0, shape, 200)
        const lengthTo = x => {
          let length = 0
          let at = start
          while (at < x) {
            const h = Math.min(Math.max(1e-3 * Math.hypot(at, lane), 1e-3), x - at)
            const slope = u => (depth(u + 1e-6) - depth(u - 1e-6)) / 2e-6
            const arc = u => Math.sqrt(1 + slope(u) ** 2)
            length += h / 6 * (arc(at) + 4 * arc(at + 0.5 * h) + arc(at + h))
            at += h
          }
          return length
        }
        let worst = 0
        let where = 0
        for (const run of [-start - 2, -start, -start + 2, -start + 40, specs.gridBeamRun.max]) {
          if (!(run > 0)) continue
          photonAt(rows, 0, run, clock, place)
          const gap = Math.abs(lengthTo(place[0]) - run)
          if (gap > worst) {
            worst = gap
            where = run
          }
        }
        t.below(`from a start ${start} radii along, the well of ${shape ? 'curved space' : 'slowed time'}: the farthest a beam's run stands from the surface's length to its place, radii (at a run of ${where.toFixed(0)})`, worst, 0.002)
      }
    }
  })

  // flashAt of grid_shaders.ts: the field at the sheet's place `seen` radii from the hole and `degrees` round from the
  // flash's side, found in the medium. `across`: the straight way to it on the sheet from a flash `flash` radii out
  const radians = degrees => degrees * Math.PI / 180
  const readAt = (field, seen, degrees) => {
    const rho = mediumRadius(seen)
    return field.arrival(rho * Math.cos(radians(degrees)), rho * Math.sin(radians(degrees)))
  }
  const across = (flash, seen, degrees) => Math.hypot(seen * Math.cos(radians(degrees)) - flash, seen * Math.sin(radians(degrees)))

  law('Light Front\'s first light reaches a place of the sheet no sooner than the straight way across the sheet is long, and a flash at the throat lights nothing', t => {
    const field = createFrontField()
    t.is('a flash at the throat is solved', field.solveSheet(1, 60, real), false)
    t.is('a flash 10 radii out on the sheet is solved', field.solveSheet(10, 60, real), true)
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
    // The textbook's drawing
    const onSheet = createFrontField()
    const plane = createFrontField()
    const zoned = { ...real, strength: 12, zone: 3.5, even: 1 }
    t.is('the field on the sheet is solved', onSheet.solveSheet(8, 60, zoned), true)
    // The plane's own in the same medium, taken at its floor, the throat's rim at its own radius
    plane.solve(8, 60, m.light_front.mediumFloor(zoned), 12, 3.5, 1)
    for (const [seen, degrees] of [[8, 60], [12, 90], [5, 30], [3.45, 60], [3, 20], [2, 120], [6, 180], [20, 170], [1.02, 180]]) {
      t.near(`the arrival ${seen} radii out, ${degrees} degrees round, against the plane's own there`, readAt(onSheet, seen, degrees),
        plane.arrival(seen * Math.cos(radians(degrees)), seen * Math.sin(radians(degrees))), 0.02)
    }
    // The straight way to each of these keeps clear of the zone
    for (const [seen, degrees] of [[8, 60], [12, 40], [20, 30], [5, 30]]) {
      t.near(`the arrival ${seen} radii out, ${degrees} degrees round, against the straight way across the sheet`, readAt(onSheet, seen, degrees), across(8, seen, degrees), 0.04)
    }
  })

  // Photons are read where the medium lays them (mediumOut), only until they cross the axis behind the hole, so each
  // place is first reached along its own ray. Light Path to an observer behind the hole takes the front's time there by
  // its sooner side
  law('One medium for all the light on the sheet: a photon reaches each place of the sheet at Light Front\'s time there within 2%, and so does Light Path its observer, at Light Strength 1 and 3, in a zone and round a star', t => {
    const { mediumIn, mediumOut } = m.light_front
    const field = createFrontField()
    const path = new Float32Array(MARK_POINTS * 4)
    const marks = createSheetMarks()
    const flash = 10
    const media = [
      ['the real hole', real],
      ['Light Strength 3', { ...real, strength: 3 }],
      ['Light Strength 3 in a zone of 4 radii, half even', { ...real, strength: 3, zone: 4, even: 0.5 }],
      ['Light Strength 3 round a star 2 radii out', { ...real, strength: 3, star: 2 }]
    ]
    for (const [name, medium] of media) {
      t.is(`${name}: the front is solved`, field.solveSheet(flash, 60, medium), true)
      const from = mediumIn(medium, flash)
      setClock(clock, photonCore(from, medium), LONGEST_RUN)
      layTicks(clock, ticks)
      let worst = 0
      let where = ''
      let count = 0
      for (let k = 0; k < 64; k++) {
        tracePhoton(table, 0, from, 0, (k + 0.5) / 64 * Math.PI, ticks, medium)
        const taken = table[2 * PHOTON_SAMPLES + 2]
        for (const run of [2, 3, 5, 8, 12, 20, 30, 40]) {
          if (taken >= 0 && run >= taken) break
          photonAt(table, 0, run, clock, place)
          if (!(place[1] > 0)) break
          const rho = Math.hypot(place[0], place[1])
          const seen = mediumOut(medium, rho)
          if (seen < 1.05 || seen > 50) continue
          const angle = Math.atan2(place[1], place[0])
          const lag = Math.abs(readAt(field, seen, angle * 180 / Math.PI) - run) / run
          count++
          if (lag > worst) {
            worst = lag
            where = `photon ${k} at run ${run}, ${seen.toFixed(2)} radii out, ${(angle * 180 / Math.PI).toFixed(0)} degrees round`
          }
        }
      }
      t.above(`${name}: places read`, count, 200)
      t.below(`${name}: the photons' worst gap from the front's time, a share of the run, over ${count} places (${where})`, worst, 0.02)
      const observer = [-8, 6]
      let soonest = Infinity
      for (const side of [1, -1]) {
        const time = traceLightPath(path, 0, flash, 0, observer[0], observer[1], side, medium, marks.lightClock)
        if (time > 0) soonest = Math.min(soonest, time)
      }
      const seen = Math.hypot(...observer)
      const front = readAt(field, seen, Math.atan2(observer[1], observer[0]) * 180 / Math.PI)
      t.within(`${name}: Light Path's sooner time to the observer, against the front's there`, soonest, front, 0.02)
    }
  })

  // The scene's own sheet (stand_in.mjs), 1080p, default hole, read by sheetDepthAt as SHEET_GLSL's sheetDepth reads it
  // (the mirror sheetDepth holds it to the shader)
  const laidSheet = settings => frameOf(m, { gridSheet: 1, ...settings }).grid
  // r in r_s: where the sheet draws it and Flamm's height there, b = r / sqrt(1 - r_s / r), w = 2 sqrt(r_s (r - r_s)),
  // in throat radii (the throat the shadow's edge of the well's hole)
  const seenAt = r => r / Math.sqrt(1 - 1 / r) / SHADOW_RADII
  const flamm = r => 2 * Math.sqrt(r - 1) / SHADOW_RADII
  // The nearest approach r of light seen at b, the largest root of r^3 = b^2 (r - r_s), by halving
  const nearestAt = seen => {
    let low = PHOTON_SPHERE
    let high = seen * SHADOW_RADII
    for (let halving = 0; halving < 200; halving++) {
      const middle = 0.5 * (low + high)
      if (seenAt(middle) > seen) high = middle
      else low = middle
    }
    return 0.5 * (low + high)
  }

  law('At Well Shape 1, Well Width 1 and Well Depth 1 the sheet is Flamm\'s paraboloid, 2 sqrt(r_s (r - r_s)) over the sheet\'s measure, its height at the sheet\'s edge taken off', t => {
    const { sheetDepthAt, TIME_WELL } = m.space_grid
    const grid = laidSheet({ gridWellShape: 1, gridWellWidth: 1, gridDepth: 1 })
    const throat = grid.throat
    const edge = flamm(nearestAt(grid.span / throat))
    // The closed form against the closed form in doubles: no step between them but the arccosine's root
    for (const r of [2, 5, 10, PHOTON_SPHERE]) {
      t.within(`the depth ${r} r_s from the hole, in throat radii`, sheetDepthAt(grid, seenAt(r) * throat, 0) / throat, edge - flamm(r), 1e-9)
    }
    t.within('the depth at the shadow\'s edge, in the hole\'s radii, round the default hole on a 1080p frame', sheetDepthAt(grid, throat, 0) / throat, 8.1, 0.01)
    t.within('the depth at the sheet\'s edge', 1 + sheetDepthAt(grid, grid.span, 0) / throat, 1, 1e-12)
    // Well Depth scales it; Well Width draws the Flamm surface of a hole that many times larger
    const twice = laidSheet({ gridWellShape: 1, gridWellWidth: 1, gridDepth: 2 })
    t.within('at Well Depth 2, the depth 5 r_s out against twice Flamm\'s', sheetDepthAt(twice, seenAt(5) * throat, 0) / throat, 2 * (edge - flamm(5)), 1e-9)
    const wide = laidSheet({ gridWellShape: 1, gridWellWidth: 2.5, gridDepth: 1 })
    t.within('at Well Width 2.5, the throat 2.5 times the shadow', wide.throat / throat, 2.5, 1e-12)
    const wideEdge = flamm(nearestAt(wide.span / wide.throat))
    t.within('at Well Width 2.5, the depth 5 r_s of the larger hole out, against its Flamm surface, in its throat radii', sheetDepthAt(wide, seenAt(5) * wide.throat, 0) / wide.throat, wideEdge - flamm(5), 1e-9)
    // The well of time, which nature gives no length, keeps the scene's unit at any Well Width: to the eight
    // digits dent() writes its share at the shadow's edge in (2.3660254)
    for (const width of [1, 2.5]) {
      const time = laidSheet({ gridWellShape: 0, gridWellWidth: width, gridDepth: 1 })
      t.within(`the well of time at Well Width ${width}: its depth at the throat, in the hole's own radii`, sheetDepthAt(time, time.throat, 0) / (time.throat / width), TIME_WELL, 1e-7)
    }
  })

  // Kerr's equator (M = 1, a = chi) from the metric, not read from sheet_kerr.ts: b of light going round with the spin
  // at nearest approach r, its circle's radius (Bardeen, Press and Teukolsky 1972), and the equator's surface in one
  // more direction, dz^2 = (r^2 / Delta - (dR / dr)^2) dr^2, R^2 = r^2 + a^2 + 2 a^2 / r, height from the horizon by
  // midpoints over 400 000 steps of v = sqrt(r - r+), in which it has no singularity
  const kerrSeenAt = (r, a) => {
    const root = Math.sqrt(r * r - 2 * r + a * a)
    return (r * r + a * a + a * root) / (root + a)
  }
  const kerrCircle = a => 2 * (1 + Math.cos(2 * Math.acos(-a) / 3))
  const kerrHeight = (r, a) => {
    const outer = 1 + Math.sqrt(1 - a * a)
    const slope = x => {
      const delta = x * x - 2 * x + a * a
      const grows = (x - a * a / (x * x)) / Math.sqrt(x * x + a * a + 2 * a * a / x)
      return Math.sqrt(Math.max(x * x / delta - grows * grows, 0))
    }
    const top = Math.sqrt(r - outer)
    const steps = 400000
    let height = 0
    for (let i = 0; i < steps; i++) {
      const v = (i + 0.5) * top / steps
      height += slope(outer + v * v) * 2 * v
    }
    return height * top / steps
  }
  // The nearest approach of light going round with the spin seen at b, by halving outside its circle
  const kerrNearestAt = (b, a) => {
    let low = kerrCircle(a)
    let high = b + 2
    for (let halving = 0; halving < 200; halving++) {
      const middle = 0.5 * (low + high)
      if (kerrSeenAt(middle, a) > b) high = middle
      else low = middle
    }
    return 0.5 * (low + high)
  }
  // The round throat's radius, SHADOW_RADII r_s, in the hole's mass
  const THROAT_M = 2 * SHADOW_RADII

  law('Round a spinning hole the sheet is Kerr\'s equator: at Well Shape 1, Well Width 1 and Well Depth 1 round a spin of 0.9 it is the equator\'s surface over the measure of light going round with the spin, its throat that light\'s circle, and light and matter as far from the hole stand at one place', t => {
    const { sheetDepthAt } = m.space_grid
    const a = 0.9
    const grid = laidSheet({ gridWellShape: 1, gridWellWidth: 1, gridDepth: 1, blackHoleSpin: a, spinTilt: 0 })
    t.near('the spin along the sheet\'s normal the scene lays the sheet for', grid.spin, a, 1e-12)
    const throat = grid.throat
    const edge = kerrHeight(kerrNearestAt(grid.span / throat * THROAT_M, a), a)
    // Radii inside the last stable orbit with the spin (1.16 r_s), beside the photon sphere without spin, and where
    // spin hardly shows
    for (const r of [0.9, 1.5, 6]) {
      const x = 2 * r
      t.within(`the depth ${r} r_s from the hole, in throat radii, against the equator's surface there`, sheetDepthAt(grid, kerrSeenAt(x, a) / THROAT_M * throat, 0) / throat, (edge - kerrHeight(x, a)) / THROAT_M, 0.01)
    }
    // The throat: the circle light runs round with the spin, which nothing of the sheet lies inside
    const rim = kerrSeenAt(kerrCircle(a), a) / THROAT_M
    t.within('the throat\'s rim the scene draws (kerrSheetThroat), r_s, against Bardeen\'s 1.422', m.sheet_kerr.kerrSheetThroat(a) * SHADOW_RADII, rim * SHADOW_RADII, 1e-9)
    t.within('  and that circle light runs round, r_s, against Bardeen\'s 0.779', kerrCircle(a) / 2, 0.7789, 1e-4)
    t.within('the depth inside the throat, against the depth at its rim', sheetDepthAt(grid, 0.5 * rim * throat, 0), sheetDepthAt(grid, rim * throat, 0), 1e-12)
    // Light at a place of the medium is laid where matter at its areal radius is drawn
    const areal = rho => rho * (1 + FRONT_RS / (4 * rho)) ** 2
    for (const spin of [0.9, 0.998]) {
      for (const rho of [0.5, 1, 3, 10, 60]) {
        t.within(`round ${spin}: light ${rho} radii from the hole in the medium, against matter at its r`, sheetRadius(rho, spin), kerrSeenAt(areal(rho) * THROAT_M, spin) / THROAT_M, 1e-9)
        t.within('  and that place of the medium, found again from the sheet\'s', mediumRadius(sheetRadius(rho, spin), spin), rho, 1e-9)
      }
      for (const seen of [1.2, 2, 5, 20]) {
        t.within(`round ${spin}: a ring ${seen} radii out on the sheet, matter's r there (sheetDistance), against light's`, sheetDistance(seen, 1, spin), areal(mediumRadius(seen, spin)), 1e-9)
      }
    }
  })

  law('Sheet Rings are the well\'s contour lines: ring k of n stands where the well lies k / (n + 1) of its depth at the throat\'s rim, against Flamm\'s surface and Kerr\'s equator written here, and is laid again only when what it stands on changed', t => {
    const { createRingTable, layRings, sheetDepthAt } = m.space_grid
    const { kerrSheetThroat } = m.sheet_kerr
    const table = createRingTable()
    const count = 24
    // Well Shape: 0 the well of time, 1 curved space, 0.5 half way
    for (const [shape, spin] of [[0, 0], [0.5, 0], [1, 0], [0, 0.9], [1, 0.9], [1, 0.998]]) {
      const grid = laidSheet({ gridWellShape: shape, gridWellWidth: 1, gridDepth: 1, blackHoleSpin: spin, spinTilt: 0 })
      layRings(table, grid, count)
      const bottom = sheetDepthAt(grid, (spin > 0 ? kerrSheetThroat(spin) : 1) * grid.throat, 0)
      for (const k of [1, 12, 24]) {
        t.within(`Well Shape ${shape}, spin ${spin}: the depth at ring ${k} of ${count}, as a share of the depth at the rim`, sheetDepthAt(grid, table.radii[k - 1] * grid.throat, 0) / bottom, k / (count + 1), 1e-5)
      }
    }
    // The well of curved space against the surfaces written here: Flamm's round a hole that does not spin,
    // Kerr's equator round 0.9, the rim at light's circle
    const flat = laidSheet({ gridWellShape: 1, gridWellWidth: 1, gridDepth: 1 })
    layRings(table, flat, count)
    const flatEdge = flamm(nearestAt(flat.span / flat.throat))
    for (const k of [1, 12, 24]) {
      t.within(`Flamm's surface: its fall to ring ${k} of ${count}, as a share of its fall to the photon sphere`, (flatEdge - flamm(nearestAt(table.radii[k - 1]))) / (flatEdge - flamm(PHOTON_SPHERE)), k / (count + 1), 1e-5)
    }
    const a = 0.9
    const spun = laidSheet({ gridWellShape: 1, gridWellWidth: 1, gridDepth: 1, blackHoleSpin: a, spinTilt: 0 })
    layRings(table, spun, count)
    const spunEdge = kerrHeight(kerrNearestAt(spun.span / spun.throat * THROAT_M, a), a)
    const spunRim = spunEdge - kerrHeight(kerrCircle(a), a)
    for (const k of [1, 24]) {
      t.within(`Kerr's equator round ${a}: its fall to ring ${k} of ${count}, as a share of its fall to light's circle`, (spunEdge - kerrHeight(kerrNearestAt(table.radii[k - 1] * THROAT_M, a), a)) / spunRim, k / (count + 1), 1e-5)
    }
    // Laid once: again only for another count, Well Shape, sheet, Well Width or spin
    t.is('the same sheet, laid again', layRings(table, spun, count), false)
    t.is('another count', layRings(table, spun, count + 1), true)
    t.is('another spin', layRings(table, laidSheet({ gridWellShape: 1, gridWellWidth: 1, gridDepth: 1, blackHoleSpin: 0.5, spinTilt: 0 }), count + 1), true)
  })
}
