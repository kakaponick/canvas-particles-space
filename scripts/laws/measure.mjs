// scene.measure (src/lib/scene_measure.ts) of the pair, the stars and the field's records, and a particle's kind read
// off its record (src/lib/step_record.ts).
//
// The records are written here by hand as the step's shader writes them (a place, a share of the flight speed, a kept
// speed, a shape's claim), so only the measure's arithmetic is held: whether the step keeps what the measure reads (the
// angular momentum of matter in orbit over many frames) needs the card. What it says of the lens, which advance works
// out, is read off the scene on the stand-in for the graphics context (stand_in.mjs).

import { AT_REST, sceneOf } from './stand_in.mjs'
import { ringThrough, shadowThrough } from './direct.mjs'

export default function measure ({ law }, m) {
  const { measureScene, DISTANCE_BINS } = m.scene_measure
  const { FIELD_FLOATS, FIELD_PLACE_FLOAT, FIELD_SHARE_FLOAT, FIELD_DRIFT_FLOAT, FIELD_CLAIM_FLOAT, FIELD_RUSHED_FLOAT, FIELD_KINDS, fieldKind } = m.step_record
  const { SHADOW_RADII, LIGHT_SPEED, REFERENCE_FPS, createWorld, layWorld } = m.units
  const { createStepSettings } = m.particle_simulation
  const { createOrbiters } = m.orbiters
  const { createPair, mergeSpins, stepPair } = m.companion
  const { createRandom } = m.random

  // The scene's defaults, in CSS pixels: the shadow 8% of the short side, the camera straight on the hole 1500 scene
  // units away
  const WIDTH = 1920
  const HEIGHT = 1080
  const SHADOW = 0.08 * HEIGHT
  const RS = SHADOW / SHADOW_RADII
  // c in CSS pixels a 60 Hz frame; a record's kept speed is in scene units, x PER_PIXEL
  const LIGHT = LIGHT_SPEED * HEIGHT / REFERENCE_FPS
  const DEPTH = 1500
  const FOCAL = WIDTH / 2
  const PER_PIXEL = DEPTH / FOCAL

  // The step's numbers a measure reads: the hole in space at `at`, moving by `moving` scene units a frame,
  // the swirl about `swirl`
  function stepOf ({ at = [100, -50, DEPTH], moving = [0, 0, 0], swirl = [0, 0, -1], shadow = SHADOW } = {}) {
    const step = createStepSettings(m.particle_store.useParticleStore.getState())
    step.holeRadius = shadow
    step.holeDepth = DEPTH
    step.focal = FOCAL
    step.vanishX = WIDTH / 2
    step.vanishY = HEIGHT / 2
    ;[step.holeWorldX, step.holeWorldY, step.holeWorldZ] = at
    ;[step.holeVelX, step.holeVelY, step.holeVelZ] = moving
    ;[step.swirlX, step.swirlY, step.swirlZ] = swirl
    return step
  }

  function recordsOf (particles) {
    const records = new Float32Array(particles.length * FIELD_FLOATS)
    particles.forEach(({ place = [0, 0, DEPTH], share = 1, speed = [0, 0, 0], claim = 0, rushed = 0 }, i) => {
      const o = i * FIELD_FLOATS
      records.set(place, o + FIELD_PLACE_FLOAT)
      records[o + FIELD_SHARE_FLOAT] = share
      records.set(speed, o + FIELD_DRIFT_FLOAT)
      records[o + FIELD_CLAIM_FLOAT] = claim
      records[o + FIELD_RUSHED_FLOAT] = rushed
    })
    return records
  }

  // The world a frame of this view lays round the step's hole (layWorld), which a measure copies
  const worldOf = step => layWorld(createWorld(), Math.min(WIDTH, HEIGHT), step.holeRadius)
  const measured = (step, records, from, to) => measureScene(0, worldOf(step), step, createPair(), createOrbiters(createRandom(1)), 0, records, from, to)
  const sum = values => values.reduce((total, value) => total + value, 0)
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const unit = v => v.map(x => x / Math.hypot(...v))

  law('A particle\'s kind is read off its record, and the kinds add up to the particles', t => {
    // The step's share: above 0 of the flight speed; 0 born in orbit; -1 torn from a star; -2 on the sheet. A claim of
    // 1 and over is a shape's, whatever the share
    const written = [
      ['flight', 1, 0], ['flight', 1.7, 0], ['flight', 99, 0], ['flight', 0.001, 0.5],
      ['orbit', 0, 0], ['orbit', 0, 0.9999],
      ['debris', -1, 0],
      ['sheet', -2, 0],
      ['shape', 1.3, 1], ['shape', 0, 1.5], ['shape', -1, 1.9999]
    ]
    for (const [kind, share, claim] of written) t.is(`a share of ${share} with a claim of ${claim} is ${kind}`, fieldKind(share, claim), kind)
    const { field } = measured(stepOf(), recordsOf(written.map(([, share, claim]) => ({ share, claim }))))
    for (const kind of FIELD_KINDS) t.is(`particles counted as ${kind}`, field.kinds[kind], written.filter(([name]) => name === kind).length)
    t.is('the kinds\' sum', sum(Object.values(field.kinds)), written.length)
    t.is('the particles', field.particles, written.length)
  })

  law('The share of the field whose step ran out of pieces is the share of records that took time past them', t => {
    // `rushed`: the 60 Hz frames past the step's last piece's bound, 0 for most, a hair to whole frames for a fast
    // pass, of any kind
    const left = [0, 0, 0.25, 0, 0.000001, 5, 0, 0]
    const { field } = measured(stepOf(), recordsOf(left.map((rushed, i) => ({ share: i % 2, rushed }))))
    t.is('the share that ran out', field.rushed, 3 / 8)
    t.is('of a field none of whose steps ran out', measured(stepOf(), recordsOf([{}, { share: 0 }])).field.rushed, 0)
    t.is('of a field with no particle', measured(stepOf(), recordsOf([])).field.rushed, 0)
  })

  law('The field\'s distances from the main hole are counted in 32 bins by the logarithm, each kind\'s adding up to its number', t => {
    const hole = [100, -50, DEPTH]
    const step = stepOf({ at: hole })
    const radius = RS * PER_PIXEL
    // r_s from the hole. None on a bin's edge: records are single floats, and 100 r_s read back is a hair under 100
    const far = [0.5, 1.5, 3, 7.8, 10.4, 33, 120, 2000, 20000]
    const along = [[1, 0, 0], [0, -0.6, 0.8], unit([1, 2, -2])]
    const particles = far.map((r, i) => ({ share: 0, place: hole.map((x, axis) => x + along[i % 3][axis] * r * radius) }))
    // A sheet record's place is in the equator, in shadow radii: 2 are 5.196 r_s
    particles.push({ share: -2, place: [2, 0, 0] })
    const { field } = measured(step, recordsOf(particles))
    const { distances } = field
    t.is('the bins of a kind', distances.counts.orbit.length, DISTANCE_BINS)
    t.is('the bins\' first end, r_s', distances.from, 1)
    t.is('their last end, r_s', distances.to, 10000)
    // 8 bins a decade: bin k starts at 10^(k / 8) r_s
    const binOf = r => Math.floor(Math.log10(r) * 8)
    for (const r of far.filter(r => r >= 1 && r < 10000)) t.is(`matter at ${r} r_s in bin ${binOf(r)}`, distances.counts.orbit[binOf(r)] > 0, true)
    t.is('matter nearer than the first end', distances.nearer.orbit, 1)
    t.is('matter past the last end', distances.farther.orbit, 1)
    t.is('matter in orbit in the bins and beside them', sum(distances.counts.orbit) + distances.nearer.orbit + distances.farther.orbit, field.kinds.orbit)
    t.is(`the sheet's particle, 2 shadow radii out, in bin ${binOf(2 * SHADOW_RADII)}`, distances.counts.sheet[binOf(2 * SHADOW_RADII)], 1)
    const close = measured(step, recordsOf(particles), 5, 20).field.distances
    t.is('matter at 7.8 r_s in bin 10 of 5 to 20 r_s', close.counts.orbit[Math.floor(Math.log(7.8 / 5) / Math.log(4) * DISTANCE_BINS)], 1)
    t.is('matter nearer than 5 r_s', close.nearer.orbit, 3)
    t.is('matter at 20 r_s and past it', close.farther.orbit, 4)
    t.is('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(particles)).field.distances, null)
  })

  law('The angular momentum of matter in orbit is summed about the swirl\'s axis, in the hole\'s own frame', t => {
    const COUNT = 360
    const R = 10
    const SPEED = 0.2
    // A ring as orbitBirth lays it in space: round the hole across the swirl's axis, at SPEED of c the way Orbital
    // Force turns (`sense`), plus the hole's speed
    const ring = (hole, moving, swirl, sense) => {
      const first = unit(cross(swirl, Math.abs(swirl[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]))
      const across = cross(swirl, first)
      return Array.from({ length: COUNT }, (_, i) => {
        const angle = i / COUNT * 2 * Math.PI
        const offset = first.map((x, axis) => (x * Math.cos(angle) + across[axis] * Math.sin(angle)) * R * RS * PER_PIXEL)
        const turning = unit(cross(offset.map(x => -x), swirl))
        return { share: 0, place: hole.map((x, axis) => x + offset[axis]), speed: turning.map((x, axis) => x * SPEED * LIGHT * PER_PIXEL * sense + moving[axis]) }
      })
    }
    const hole = [100, -50, DEPTH]
    const whole = COUNT * R * SPEED
    // A record is single floats round a hole 1500 units away: the sum is good to a few parts in a million
    const share = 1e-5
    const still = measured(stepOf({ at: hole }), recordsOf(ring(hole, [0, 0, 0], [0, 0, -1], 1))).field
    t.within('a ring of 360 at 10 r_s and 0.2 c about the line of flight, r_s c', still.momentum, whole, share)
    t.within('the same ring turning the other way', measured(stepOf({ at: hole }), recordsOf(ring(hole, [0, 0, 0], [0, 0, -1], -1))).field.momentum, -whole, share)
    const moving = [0.4, -0.3, 0.2]
    const swirl = unit([0.3, -0.2, -0.93])
    const carried = measured(stepOf({ at: hole, moving, swirl }), recordsOf(ring(hole, moving, swirl, 1))).field
    t.within('a ring about a tilted axis, round a hole that moves', carried.momentum, whole, share)
    // Only matter born in orbit is summed
    const others = [-1, 1.5, -3].map(kind => ({ share: kind, place: [hole[0] + 300, hole[1], hole[2]], speed: [0, 5, 0] }))
    others.push({ share: 0, claim: 1.2, place: [hole[0] + 300, hole[1], hole[2]], speed: [0, 5, 0] })
    t.within('with debris, a flight, a line\'s and a shape\'s particle beside it', measured(stepOf({ at: hole }), recordsOf([...ring(hole, [0, 0, 0], [0, 0, -1], 1), ...others])).field.momentum, whole, share)
    t.is('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(ring(hole, [0, 0, 0], [0, 0, -1], 1))).field.momentum, null)
  })

  law('The fastest speed a particle keeps in space is read in the hole\'s own frame, in the speed of light', t => {
    const hole = [100, -50, DEPTH]
    const moving = [0.4, -0.3, 0.2]
    const at = (c, direction) => unit(direction).map((x, axis) => x * c * LIGHT * PER_PIXEL + moving[axis])
    const near = [hole[0] + 300, hole[1], hole[2]]
    const kept = [
      { share: 1.3, place: near, speed: at(0.5, [0, 0, -1]) },
      { share: 0, place: near, speed: at(0.8, [0, 1, 0]) },
      { share: -1, place: near, speed: at(1.2, [1, -2, 2]) },
      { share: -3, place: near, speed: at(0.3, [1, 0, 0]) }
    ]
    const step = stepOf({ at: hole, moving })
    const share = 1e-5
    t.within('of a flight, matter in orbit, debris and a line\'s, c', measured(step, recordsOf(kept)).field.fastest, 1.2, share)
    // A shape's record keeps its spring's speed, the sheet's one in the hole's radii: neither is a speed in space
    const others = [{ share: 1.3, claim: 1.2, place: near, speed: at(5, [0, 1, 0]) }, { share: -2, place: [2, 0, 0], speed: [9, 0, 0] }]
    t.within('with a shape\'s and the sheet\'s beside them', measured(step, recordsOf([...kept, ...others])).field.fastest, 1.2, share)
    t.is('of a field with no particle', measured(step, recordsOf([])).field.fastest, 0)
    t.is('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(kept)).field.fastest, null)
  })

  // A NaN or Infinity speed crosses JSON as null, which scripts/measure.mjs reads as no hole, and its record would
  // count as nearer the hole than any bin
  law('A record whose place or speed is no number is counted apart, and the fastest, the distances, the momentum and the flight read the others alone', t => {
    const hole = [100, -50, DEPTH]
    const near = [hole[0] + 300, hole[1], hole[2]]
    const c = LIGHT * PER_PIXEL
    const fine = [
      { share: 1.3, place: near, speed: [0, 0, -0.5 * c] },
      { share: 0, place: near, speed: [0, 0.8 * c, 0] }
    ]
    const wild = [
      { share: 1.3, place: near, speed: [Infinity, 0, 0] },
      { share: 1.3, place: [NaN, hole[1], hole[2]], speed: [0, 0, 0] },
      { share: 0, place: near, speed: [0, -Infinity, 0] },
      { share: -1, place: near, speed: [NaN, 0, 0] }
    ]
    const step = stepOf({ at: hole })
    const alone = measured(step, recordsOf(fine)).field
    const among = measured(step, recordsOf([...fine, ...wild])).field
    t.is('the records that are no number', among.unfinite, 4)
    t.is('those of a field with none', alone.unfinite, 0)
    t.within('the fastest of the others, c', among.fastest, 0.8, 1e-5)
    t.within('the flight\'s mean speed of the others, c', among.flight, 0.5, 1e-5)
    t.within('the momentum of the others, r_s c', among.momentum, alone.momentum, 1e-9)
    t.is('the others nearer than the first bin, which hold no record that is no number', FIELD_KINDS.reduce((total, kind) => total + among.distances.nearer[kind], 0), 0)
    t.is('the kinds, which count every record', FIELD_KINDS.reduce((total, kind) => total + among.kinds[kind], 0), 6)
  })

  law('The flight\'s speed is the mean speed toward the camera of the flight\'s matter, in the speed of light, in the camera\'s frame whatever the hole\'s own speed', t => {
    const toward = c => [0, 0, -c * LIGHT * PER_PIXEL]
    const flying = [{ share: 1.3, speed: toward(0.05) }, { share: 1.6, speed: toward(0.08) }, { share: 16, speed: [0.3, 0.2, toward(0.6)[2]] }]
    const others = [{ share: 0, speed: toward(0.9) }, { share: -1, speed: toward(2) }, { share: -3, speed: toward(1) }, { share: 1.3, claim: 1.2, speed: toward(5) }, { share: -2, place: [2, 0, 0], speed: [0, 0, -9] }]
    const step = stepOf({ moving: [0.4, -0.3, 0.2] })
    t.within('of three particles of the flight among the other kinds, c', measured(step, recordsOf([...flying, ...others])).field.flight, (0.05 + 0.08 + 0.6) / 3, 1e-5)
    t.within('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(flying)).field.flight, (0.05 + 0.08 + 0.6) / 3, 1e-5)
    t.is('with nothing flying', measured(step, recordsOf(others)).field.flight, null)
  })

  law('Within a blast\'s matter front the field\'s mean speed out from the blast is read by the particles\' own clocks, in the speed of light, those on its surface counted', t => {
    const { FRONT_SURFACE } = m.scene_measure
    const step = stepOf()
    // The blast is where the hole shows, at the hole's depth
    step.revealX = WIDTH / 2 + 300
    step.revealY = HEIGHT / 2
    const centre = [300 * PER_PIXEL, 0, DEPTH]
    const front = 400 * PER_PIXEL
    step.blastFront = front
    const c = LIGHT * PER_PIXEL
    const at = (way, distance) => centre.map((x, i) => x + way[i] * distance)
    const particles = [
      { place: at([1, 0, 0], front * (1 + FRONT_SURFACE / 2)), speed: [0.4 * c, 0, 0] },
      { place: at([0, 1, 0], front / 2), speed: [0, -0.1 * c, 0] },
      { place: at([0, 0, 1], front / 3), speed: [0.3 * c, 0, 0] },
      { place: at([1, 0, 0], front * 1.01), speed: [5 * c, 0, 0] },
      // Not counted: the sheet's and a shape's
      { share: -2, place: [0, 0, 0], speed: [9, 0, 0] },
      { share: 1.3, claim: 1.2, place: at([1, 0, 0], 1), speed: [9 * c, 0, 0] }
    ]
    const blast = measured(step, recordsOf(particles)).field.blast
    t.is('particles within it', blast.within, 3)
    t.within('their mean speed out, c', blast.outward, (0.4 - 0.1 + 0) / 3, 1e-5)
    t.within('its radius, r_s', blast.front, 400 * PER_PIXEL / (RS * PER_PIXEL), 1e-9)
    t.is('with no front out', measured(stepOf(), recordsOf(particles)).field.blast, null)
  })

  law('A star\'s measure is its orbit\'s: energy, angular momentum and the two turning points', t => {
    // The geodesic's potential, GM = 1/2: energy = u_r^2 / 2 + potential
    const potential = (r, momentumSq) => -0.5 / r + momentumSq * (r - 1) / (2 * r * r * r)
    // a = 500 r_s, e = 0.5: L^2 from the potential being equal at both turns
    const NEAR = 250
    const FAR = 750
    const momentumSq = (0.5 / NEAR - 0.5 / FAR) / ((NEAR - 1) / (2 * NEAR ** 3) - (FAR - 1) / (2 * FAR ** 3))
    const energy = potential(FAR, momentumSq)
    const orbiters = createOrbiters(createRandom(1))
    const put = (i, place, velocity) => {
      ;[orbiters.x[i], orbiters.y[i], orbiters.z[i]] = place
      ;[orbiters.vx[i], orbiters.vy[i], orbiters.vz[i]] = velocity
    }
    put(0, [NEAR, 0, 0], [0, Math.sqrt(momentumSq) / NEAR, 0])
    const middle = 400
    const outward = Math.sqrt(2 * (energy - potential(middle, momentumSq)))
    const around = Math.sqrt(momentumSq) / middle
    put(1, [0, 0.6 * middle, 0.8 * middle], [around, 0.6 * outward, 0.8 * outward])
    // A circle at 10 r_s (L^2 = GM r^2 / (r - 1.5)), a fall from rest at 20, a pass at 50 at half c
    put(2, [10, 0, 0], [0, Math.sqrt(0.5 * 100 / 8.5) / 10, 0])
    put(3, [0, 20, 0], [0, 0, 0])
    put(4, [0, 0, 50], [0.5, 0, 0])
    orbiters.count = 5
    const { stars } = measureScene(0, worldOf(stepOf()), stepOf(), createPair(), orbiters, 0, new Float32Array(0))
    t.is('the stars measured', stars.length, 5)
    stars.slice(0, 2).forEach((star, i) => {
      const where = i === 0 ? 'at its pericentre' : 'on its way out'
      t.within(`${where}, its energy per mass, c^2`, star.energy, energy, 1e-12)
      t.within(`${where}, its angular momentum per mass, r_s c`, star.momentum, Math.sqrt(momentumSq), 1e-12)
      t.within(`${where}, its nearest turning point, r_s`, star.nearest, NEAR, 1e-9)
      t.within(`${where}, its farthest, r_s`, star.farthest, FAR, 1e-9)
    })
    t.within('on its way out, its distance, r_s', stars[1].distance, middle, 1e-12)
    t.within('on its way out, its speed, c', stars[1].speed, Math.hypot(outward, around), 1e-12)
    t.within('a circle at 10 r_s: its nearest turning point', stars[2].nearest, 10, 1e-6)
    t.within('a circle at 10 r_s: its farthest', stars[2].farthest, 10, 1e-6)
    t.is('a fall from rest: its nearest turning point', stars[3].nearest, null)
    t.within('a fall from rest at 20 r_s: its farthest', stars[3].farthest, 20, 1e-9)
    t.within('a pass at 50 r_s: its nearest turning point', stars[4].nearest, 50, 1e-9)
    t.is('a pass that leaves: its farthest', stars[4].farthest, null)
    t.above('a pass that leaves: its energy', stars[4].energy, 0)
  })

  law('A torn star\'s debris is measured by its energy about the main hole, as a star\'s: its mean, deviation, half-width and the share of it bound', t => {
    const hole = [100, -50, DEPTH]
    const moving = [0.4, -0.3, 0.2]
    // The geodesic's energy, GM = 1/2: `place` in r_s from the hole, `velocity` in c
    const energyOf = (place, velocity) => {
      const r = Math.hypot(...place)
      const along = place.reduce((sum, x, axis) => sum + x * velocity[axis], 0) / r
      const momentumSq = cross(place, velocity).reduce((sum, x) => sum + x * x, 0)
      return 0.5 * along * along - 0.5 / r + momentumSq * (r - 1) / (2 * r * r * r)
    }
    // Torn 20 r_s out at the parabolic speed (0.2236 c), one piece slowed, one sped well past it
    const pieces = [
      [[20, 0, 0], [0, 0.2236, 0]], [[20.3, 0.1, 0], [0, 0.2236, 0]], [[19.7, -0.1, 0.05], [0.01, 0.2236, 0]], [[20, 0, 0], [0, 0.1, 0]], [[20, 0, 0], [0, 0.4, 0.1]]
    ]
    const records = pieces.map(([place, velocity]) => ({
      share: -1,
      place: place.map((x, axis) => hole[axis] + x * RS * PER_PIXEL),
      speed: velocity.map((v, axis) => v * LIGHT * PER_PIXEL + moving[axis])
    }))
    const others = [{ share: 0, place: records[0].place, speed: records[4].speed }, { share: 1.2, place: records[0].place }, { share: -2, place: [2, 0, 0] }]
    const step = stepOf({ at: hole, moving })
    const { debris } = measured(step, recordsOf([...records, ...others])).field
    const energies = pieces.map(([place, velocity]) => energyOf(place, velocity))
    const mean = sum(energies) / energies.length
    // Single floats round a hole 1500 units away: a place's millionth of 20 r_s is some 1e-6 of the energy
    const margin = 2e-6
    t.is('the particles measured', debris.particles, 5)
    t.near('their mean energy, c^2', debris.mean, mean, margin)
    t.near('its standard deviation, c^2', debris.deviation, Math.sqrt(sum(energies.map(e => (e - mean) ** 2)) / energies.length), margin)
    t.near('half the distance from the least to the most, c^2', debris.halfWidth, 0.5 * (Math.max(...energies) - Math.min(...energies)), margin)
    t.is('the share bound', debris.bound, energies.filter(e => e < 0).length / energies.length)
    t.is('with no debris', measured(step, recordsOf(others)).field.debris, null)
    t.is('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(records)).field.debris, null)
  })

  law('Round a spinning hole a star\'s measure is Kerr\'s: the turning points, the energy and the angular momentum of the orbit it was laid on', t => {
    const { orbitHeld, orbitMotion } = m.kerr_orbit
    const SPIN = 0.9
    // The spin as scene.ts hands it to the stars, (spinRight, -spinUp, -spinToward): about z here
    const step = stepOf()
    step.spinRight = 0
    step.spinUp = 0
    step.spinToward = -SPIN
    const orbiters = createOrbiters(createRandom(1))
    const put = (i, place, velocity) => {
      ;[orbiters.x[i], orbiters.y[i], orbiters.z[i]] = place
      ;[orbiters.vx[i], orbiters.vy[i], orbiters.vz[i]] = velocity
    }
    // Each met in the equator at `at`, the first on its way out; the second leans past 90, against the spin. orbitHeld
    // lays Kerr's constants from Schwarzschild's L^2 of the same turning points
    const orbits = [{ near: 6, far: 12, lean: 40, at: 9 }, { near: 8, far: 8, lean: 120, at: 8 }]
    const helds = orbits.map(({ near, far, lean, at }, i) => {
      const momentumSq = near === far
        ? 0.5 * near * near / (near - 1.5)
        : (0.5 / near - 0.5 / far) / ((near - 1) / (2 * near ** 3) - (far - 1) / (2 * far ** 3))
      const held = new Float64Array(4)
      t.is(`an orbit between ${near} and ${far} r_s is laid`, orbitHeld(near, far, Math.cos(lean * Math.PI / 180), SPIN, momentumSq, held), true)
      const motion = new Float64Array(3)
      orbitMotion(at, 0, 0, 0, 0, 1, SPIN, held, 1, 1, motion)
      put(i, [at, 0, 0], motion)
      return held
    })
    // At rest inside every ISCO: it falls in
    put(2, [0, 2, 0], [0, 0, 0])
    orbiters.count = 3
    const { stars } = measureScene(0, worldOf(step), step, createPair(), orbiters, 0, new Float32Array(0))
    orbits.forEach(({ near, far }, i) => {
      const [E, L, , Q] = helds[i]
      const which = near === far ? `the spherical orbit at ${near} r_s` : `the orbit between ${near} and ${far} r_s`
      t.within(`${which}: its energy (E^2 - 1) / 2, c^2`, stars[i].energy, 0.5 * (E * E - 1), 1e-12)
      t.within(`${which}: its angular momentum sqrt(L^2 + Q), r_s c`, stars[i].momentum, Math.sqrt(L * L + Q), 1e-9)
      t.within(`${which}: its nearest turning point, r_s`, stars[i].nearest, near, 1e-6)
      t.within(`${which}: its farthest, r_s`, stars[i].farthest, far, 1e-6)
    })
    t.is('a fall from rest at 2 r_s: its nearest turning point', stars[2].nearest, null)
    t.within('a fall from rest at 2 r_s: its farthest', stars[2].farthest, 2, 1e-9)
  })

  law('The world is the shadow\'s radius, r_s, G M and the one speed of light, and the pair is the pair\'s own numbers', t => {
    const pair = createPair()
    const alone = measureScene(12.5, worldOf(stepOf()), stepOf(), pair, createOrbiters(createRandom(1)), 77, new Float32Array(0))
    t.is('the scene\'s seconds', alone.time, 12.5)
    t.is('the field\'s steps', alone.field.steps, 77)
    t.is('the shadow\'s radius, CSS pixels', alone.world.shadow, SHADOW)
    t.within('r_s, CSS pixels', alone.world.rs, SHADOW / (Math.sqrt(27) / 2), 1e-12)
    t.within('light, CSS pixels a second', alone.world.light, 1.2 * HEIGHT, 1e-12)
    t.within('G M = c^2 r_s / 2, CSS pixels cubed a second squared', alone.world.gm, 0.5 * (1.2 * HEIGHT) ** 2 * SHADOW / (Math.sqrt(27) / 2), 1e-12)
    t.is('a hole alone: the second hole\'s size', alone.pair.size, 0)
    t.is('a hole alone: the spin a merger would leave', alone.pair.spin, 0)
    // A second hole of half the mass, 6 radii away, stepped once
    stepPair(pair, 0.5, 6, 1, 1, 1.2 * Math.sqrt(27) / 2 / 0.08, 1 / 60, 0, 0.6, 0)
    mergeSpins(pair, 0.5, 1, 0, 0, 0, 0, 0, 0, 0, 0, 1)
    const two = measureScene(0, worldOf(stepOf()), stepOf(), pair, createOrbiters(createRandom(1)), 0, new Float32Array(0)).pair
    t.is('a pair: the second hole\'s size', two.size, 0.5)
    t.is('its gap', two.gap, 6)
    t.is('its angle', two.phase, pair.phase)
    t.is('its rate', two.omega, pair.omega)
    t.is('how far it has merged', two.merged, 0)
    t.is('the main hole\'s growth', two.growth, 1)
    t.is('the spin it would leave', two.spin, pair.spin)
  })
  law('measure().lens reports the second hole\'s ring beside the first: where the camera stands from each in its own r_s, each shadow, and each ring the ray\'s from there, in its shadow\'s radii', t => {
    const { CRITICAL_IMPACT } = m.units
    const measured = settings => {
      const { scene, input } = sceneOf(m, { cameraFloat: 0, companionSpeed: 0, companionWaves: 0, fieldEnabled: false, ...settings })
      for (let frame = 0; frame < 2; frame++) scene.advance(1 / REFERENCE_FPS, input)
      return { lens: scene.measure().lens, composite: scene.frame.composite }
    }
    // lens.camera: the hole's distance in r_s, from the r_s drawn at its depth, farther by the slant off the camera's
    // axis
    const slantOf = (x, y) => Math.hypot(1, (x - WIDTH / 2) / FOCAL, (y - HEIGHT / 2) / FOCAL)
    for (const size of [0.25, 1]) {
      const { lens, composite } = measured({ companionSize: size })
      const first = composite.holeProjected / (CRITICAL_IMPACT * FOCAL * slantOf(composite.holeX, composite.holeY))
      const slant = slantOf(composite.companionX, composite.companionY)
      const second = composite.companionProjected / (CRITICAL_IMPACT * FOCAL * slant)
      t.within(`Size ${size}: the camera from the main hole, its r_s`, lens.camera, 1 / first, 1e-9)
      t.within(`Size ${size}: its ring, in its seen shadow's radii, against the ray's`, lens.einstein, ringThrough(first) / shadowThrough(first), 1e-5)
      t.within(`Size ${size}: the camera from the second hole, its own r_s`, lens.secondCamera, 1 / second, 1e-9)
      t.is(`Size ${size}: the second shadow, CSS pixels, as the composite draws it`, lens.secondShadow, composite.companionRadius)
      t.within(`Size ${size}: the second ring, in that shadow's radii, against the ray's from there`, lens.secondEinstein, ringThrough(second) / shadowThrough(second), 1e-5)
    }
    const alone = measured({}).lens
    t.is('a hole alone: the camera from a second hole', alone.secondCamera, 0)
    t.is('a hole alone: its shadow', alone.secondShadow, 0)
    t.is('a hole alone: its ring', alone.secondEinstein, 0)
  })

  law('A hand on the hole keeps it under the pointer however the camera stands: dragged a quarter of the frame in moves of a few pixels, as a pointer moves, the hole is drawn where the pointer is, within a thousandth of a CSS pixel, straight on, turned and raised, zoomed, and with Field at Hole', t => {
    const poses = [
      ['straight on', AT_REST],
      ['straight on, Zoom 2 and looking aside', { ...AT_REST, cameraZoom: 2, cameraX: 1, cameraY: -0.5 }],
      ['straight on, Field at Hole 1', { ...AT_REST, fieldAtHole: 1 }],
      ['Yaw 40, Pitch 25', { cameraYaw: 40, cameraPitch: 25 }],
      ['Yaw -60, Pitch -30', { cameraYaw: -60, cameraPitch: -30 }],
      ['Yaw 30, Pitch 20, Zoom 1.5', { cameraYaw: 30, cameraPitch: 20, cameraZoom: 1.5 }],
      ['Yaw 150, Pitch 10', { cameraYaw: 150, cameraPitch: 10 }],
      ['Yaw 30, Pitch 20, Field at Hole 0.5', { cameraYaw: 30, cameraPitch: 20, fieldAtHole: 0.5 }]
    ]
    // The poses see the hole's plane well enough to carry the hole a quarter of the frame. Left out: nearly edge on
    // (Yaw 75, Pitch 70), or from behind with Field at Hole moving the field's point of view along (Yaw 150 at 0.5):
    // the plane's horizon is nearer, past it no place is drawn, and the hole stops as near the pointer as the plane
    // goes (holeHeadingFor).
    // The pointer's moves: 40 of them, each some ten CSS pixels
    const MOVES = 40
    const drawn = { x: 0, y: 0, radius: 0 }
    const heading = { x: 0, y: 0 }
    for (const [what, settings] of poses) {
      const { scene, input } = sceneOf(m, { cameraFloat: 0, cameraSpin: 0, cameraBank: 0, fieldEnabled: false, blackHoleFollowing: false, ...settings })
      for (let frame = 0; frame < 2; frame++) scene.advance(1 / REFERENCE_FPS, input)
      scene.seeHole(drawn)
      t.is(`${what}: the hole is seen`, drawn.radius > 0, true)
      const fromX = drawn.x
      const fromY = drawn.y
      for (const [toX, toY] of [[fromX + WIDTH / 4, fromY - HEIGHT / 5], [fromX - WIDTH / 6, fromY + HEIGHT / 4]]) {
        const startX = drawn.x
        const startY = drawn.y
        for (let move = 1; move <= MOVES; move++) {
          const x = startX + (toX - startX) * move / MOVES
          const y = startY + (toY - startY) * move / MOVES
          scene.headHoleFor(x, y, heading)
          // The hole's spring set where it heads, at rest, as it is once it has caught up
          Object.assign(scene.hole, { x: heading.x, y: heading.y, vx: 0, vy: 0 })
          Object.assign(scene.pointer, { x: heading.x, y: heading.y, holding: true })
          scene.advance(1 / REFERENCE_FPS, input)
          scene.seeHole(drawn)
        }
        t.near(`${what}: the hole drawn across, CSS pixels`, drawn.x, toX, 1e-3)
        t.near(`${what}: the hole drawn down, CSS pixels`, drawn.y, toY, 1e-3)
      }
    }
  })

  law('The mark of the flight\'s start stands where the camera shows the birth disc: each point of its rim, taken to the screen by itself, lies on the ellipse layStart gives, the place startPlaceFor finds under its middle and under the rim is the one they stand at, at any pose of the camera, zoomed and off the line of flight; from the camera at rest Spawn X as far as Field Depth stands on the edge of the frame\'s long side', t => {
    const { createStartSeen, offRim } = m.start_sight
    const { lookAt } = m.camera_pose
    const seen = createStartSeen()
    const place = { x: 0, y: 0 }
    const poses = [
      ['at rest', AT_REST],
      ['as the page opens, aside', { spawnX: 1800, spawnY: -900 }],
      ['Yaw 40, Pitch 25, aside', { cameraYaw: 40, cameraPitch: 25, spawnX: -600, spawnY: 1200, spawnRadius: 1500 }],
      ['Yaw 70, Zoom 3', { cameraYaw: 70, cameraZoom: 3, spawnX: 700 }],
      ['Yaw -30, Pitch 60, Roll 20, a deep field', { cameraYaw: -30, cameraPitch: 60, cameraRoll: 20, farZ: 12000, spawnX: 4000, spawnY: 3000 }]
    ]
    for (const [what, settings] of poses) {
      const { scene, input } = sceneOf(m, { cameraFloat: 0, cameraSpin: 0, cameraBank: 0, fieldEnabled: false, blackHoleFollowing: false, ...settings })
      for (let frame = 0; frame < 2; frame++) scene.advance(1 / REFERENCE_FPS, input)
      const start = input.settings
      const { composite, step } = scene.frame
      const pose = new Float64Array(12)
      m.camera_pose.cameraPose(step.cameraYaw, step.cameraPitch, step.cameraRoll, step.cameraLookYaw, step.cameraLookPitch, step.cameraMoveRight, step.cameraMoveUp, step.cameraMoveIn, step.holeDepth, pose)
      scene.seeStart(seen, start)
      t.is(`${what}: the whole disc is seen`, seen.seen && seen.whole, true)
      const point = { x: 0, y: 0, depth: 0 }
      let widest = 0
      let apart = 0
      let found = 0
      for (let k = 0; k < 24; k++) {
        const angle = k * Math.PI / 12
        const x = start.spawnX + start.spawnRadius * Math.cos(angle)
        const up = start.spawnY + start.spawnRadius * Math.sin(angle)
        lookAt(pose, step.vanishX, step.vanishY, x, -up, start.farZ, step.holeDepth, step.focal, point)
        const atX = composite.zoomX + (point.x - composite.shakeX - composite.zoomX) * composite.cameraZoom
        const atY = composite.zoomY + (point.y - composite.shakeY - composite.zoomY) * composite.cameraZoom
        widest = Math.max(widest, offRim(seen, atX, atY))
        if (scene.placeStartFor(atX, atY, start.farZ, place)) found++
        apart = Math.max(apart, Math.hypot(place.x - x, place.y - up))
      }
      t.is(`${what}: the rim's points a place is found under, of 24`, found, 24)
      t.below(`${what}: the rim's points off the ellipse, CSS pixels at the widest`, widest, 1e-6)
      t.below(`${what}: the places found under them off their own, scene units at the widest`, apart, 1e-5)
      scene.placeStartFor(seen.x, seen.y, start.farZ, place)
      t.below(`${what}: the place found under the middle off Spawn X and Spawn Y, scene units`, Math.hypot(place.x - start.spawnX, place.y - start.spawnY), 1e-5)
    }
    const { scene, input } = sceneOf(m, { ...AT_REST, cameraSpin: 0, cameraBank: 0, fieldEnabled: false, spawnX: 5000, farZ: 5000 })
    scene.advance(1 / REFERENCE_FPS, input)
    scene.seeStart(seen, input.settings)
    t.near('Spawn X at Field Depth, CSS pixels across', seen.x, WIDTH, 1e-6)
  })
}
