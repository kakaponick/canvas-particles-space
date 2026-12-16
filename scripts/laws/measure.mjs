// The scene's state in numbers (src/lib/scene_measure.ts) and the reading of a particle's kind off its
// record (src/lib/step_record.ts): what scene.measure makes of the pair, the stars and the field's records.
//
// The records are written here by hand, as the step's shader writes them on the card: a place and a share of
// the flight speed, a kept speed, the claim of a shape. So these laws hold the measure's arithmetic and no
// more: whether the step keeps what the measure reads (the angular momentum of matter in orbit over many
// frames) needs the card, and is not held here.
// What it says of the lens, which advance works out, is read off the scene itself on the laws' stand-in for
// the graphics context (stand_in.mjs).

import { sceneOf } from './stand_in.mjs'
import { ringThrough, shadowThrough } from './direct.mjs'

export default function measure ({ law }, m) {
  const { measureScene, DISTANCE_BINS } = m.scene_measure
  const { FIELD_FLOATS, FIELD_PLACE_FLOAT, FIELD_SHARE_FLOAT, FIELD_DRIFT_FLOAT, FIELD_CLAIM_FLOAT, FIELD_RUSHED_FLOAT, FIELD_KINDS, fieldKind } = m.step_record
  const { SHADOW_RADII, LIGHT_SPEED, REFERENCE_FPS, createWorld, layWorld } = m.units
  const { createStepSettings } = m.particle_simulation
  const { createOrbiters } = m.orbiters
  const { createPair, mergeSpins, stepPair } = m.companion
  const { createRandom } = m.random

  // A frame of 1920 by 1080 CSS pixels, a main hole whose shadow is 8% of its short side, and the 3D camera
  // straight on a hole 1500 scene units away: the scene's defaults
  const WIDTH = 1920
  const HEIGHT = 1080
  const SHADOW = 0.08 * HEIGHT
  const RS = SHADOW / SHADOW_RADII
  // The speed of light in CSS pixels per 60 Hz frame, which a record's kept speed is counted in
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

  // Records as the card holds them, from a list of particles: { place, share, speed, claim, rushed }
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
    // What the step writes for each: a share of the flight speed above 0; 0 born in orbit; -1 torn from a
    // star; -2 on the sheet; lowered by 3 while the magnetic field holds it, from orbit and from debris; a
    // shape's claim of 1 and over, whatever the share it keeps
    const written = [
      ['flight', 1, 0], ['flight', 1.7, 0], ['flight', 99, 0], ['flight', 0.001, 0.5],
      ['orbit', 0, 0], ['orbit', 0, 0.9999],
      ['debris', -1, 0],
      ['sheet', -2, 0],
      ['line', -3, 0], ['line', -4, 0],
      ['shape', 1.3, 1], ['shape', 0, 1.5], ['shape', -1, 1.9999]
    ]
    for (const [kind, share, claim] of written) t.is(`a share of ${share} with a claim of ${claim} is ${kind}`, fieldKind(share, claim), kind)
    const { field } = measured(stepOf(), recordsOf(written.map(([, share, claim]) => ({ share, claim }))))
    for (const kind of FIELD_KINDS) t.is(`particles counted as ${kind}`, field.kinds[kind], written.filter(([name]) => name === kind).length)
    t.is('the kinds\' sum', sum(Object.values(field.kinds)), written.length)
    t.is('the particles', field.particles, written.length)
  })

  law('The share of the field whose step ran out of pieces is the share of records that took time past them', t => {
    // What the step writes past its last piece's bound, in 60 Hz frames: nothing for most, a hair or whole
    // frames for a fast pass, whatever its kind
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
    // Matter in orbit at these Schwarzschild radii from the hole, along three directions of the scene. None
    // stands on a bin's edge: a record is single floats, and 100 r_s read back is a hair under 100
    const far = [0.5, 1.5, 3, 7.8, 10.4, 33, 120, 2000, 20000]
    const along = [[1, 0, 0], [0, -0.6, 0.8], unit([1, 2, -2])]
    const particles = far.map((r, i) => ({ share: 0, place: hole.map((x, axis) => x + along[i % 3][axis] * r * radius) }))
    // What lives on the sheet has its place in the equator in the hole's shadow radii: 2 of them is 5.196 r_s
    particles.push({ share: -2, place: [2, 0, 0] })
    const { field } = measured(step, recordsOf(particles))
    const { distances } = field
    t.is('the bins of a kind', distances.counts.orbit.length, DISTANCE_BINS)
    t.is('the bins\' first end, r_s', distances.from, 1)
    t.is('their last end, r_s', distances.to, 10000)
    // 8 bins to a power of ten: bin k runs from 10^(k / 8) r_s
    const binOf = r => Math.floor(Math.log10(r) * 8)
    for (const r of far.filter(r => r >= 1 && r < 10000)) t.is(`matter at ${r} r_s in bin ${binOf(r)}`, distances.counts.orbit[binOf(r)] > 0, true)
    t.is('matter nearer than the first end', distances.nearer.orbit, 1)
    t.is('matter past the last end', distances.farther.orbit, 1)
    t.is('matter in orbit in the bins and beside them', sum(distances.counts.orbit) + distances.nearer.orbit + distances.farther.orbit, field.kinds.orbit)
    t.is(`the sheet's particle, 2 shadow radii out, in bin ${binOf(2 * SHADOW_RADII)}`, distances.counts.sheet[binOf(2 * SHADOW_RADII)], 1)
    // Bins asked for between two other ends: 32 from 5 to 20 r_s
    const close = measured(step, recordsOf(particles), 5, 20).field.distances
    t.is('matter at 7.8 r_s in bin 10 of 5 to 20 r_s', close.counts.orbit[Math.floor(Math.log(7.8 / 5) / Math.log(4) * DISTANCE_BINS)], 1)
    t.is('matter nearer than 5 r_s', close.nearer.orbit, 3)
    t.is('matter at 20 r_s and past it', close.farther.orbit, 4)
    // No hole, no distances
    t.is('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(particles)).field.distances, null)
  })

  law('The angular momentum of matter in orbit is summed about the swirl\'s axis, in the hole\'s own frame', t => {
    const COUNT = 360
    const R = 10
    const SPEED = 0.2
    // A ring as orbitBirth makes it in space: round the hole across the swirl's axis, each particle moving
    // the way Orbital Force turns (`sense`) at SPEED of light, plus the hole's own speed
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
    // Only matter born in orbit is summed: debris, the flight and what a shape holds are not
    const others = [-1, 1.5, -3].map(kind => ({ share: kind, place: [hole[0] + 300, hole[1], hole[2]], speed: [0, 5, 0] }))
    others.push({ share: 0, claim: 1.2, place: [hole[0] + 300, hole[1], hole[2]], speed: [0, 5, 0] })
    t.within('with debris, a flight, a line\'s and a shape\'s particle beside it', measured(stepOf({ at: hole }), recordsOf([...ring(hole, [0, 0, 0], [0, 0, -1], 1), ...others])).field.momentum, whole, share)
    t.is('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(ring(hole, [0, 0, 0], [0, 0, -1], 1))).field.momentum, null)
  })

  law('The fastest speed a particle keeps in space is read in the hole\'s own frame, in the speed of light', t => {
    const hole = [100, -50, DEPTH]
    const moving = [0.4, -0.3, 0.2]
    // A speed of so many times light's, along a direction, in scene units a frame, plus the hole's own
    const at = (c, direction) => unit(direction).map((x, axis) => x * c * LIGHT * PER_PIXEL + moving[axis])
    const near = [hole[0] + 300, hole[1], hole[2]]
    const kept = [
      { share: 1.3, place: near, speed: at(0.5, [0, 0, -1]) },
      { share: 0, place: near, speed: at(0.8, [0, 1, 0]) },
      { share: -1, place: near, speed: at(1.2, [1, -2, 2]) },
      { share: -3, place: near, speed: at(0.3, [1, 0, 0]) }
    ]
    const step = stepOf({ at: hole, moving })
    // A record is single floats round a hole 1500 units away
    const share = 1e-5
    t.within('of a flight, matter in orbit, debris and a line\'s, c', measured(step, recordsOf(kept)).field.fastest, 1.2, share)
    // What a shape holds keeps its spring's speed and what lives on the sheet keeps one in the hole's radii:
    // neither is a speed of its own in space
    const others = [{ share: 1.3, claim: 1.2, place: near, speed: at(5, [0, 1, 0]) }, { share: -2, place: [2, 0, 0], speed: [9, 0, 0] }]
    t.within('with a shape\'s and the sheet\'s beside them', measured(step, recordsOf([...kept, ...others])).field.fastest, 1.2, share)
    t.is('of a field with no particle', measured(step, recordsOf([])).field.fastest, 0)
    t.is('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(kept)).field.fastest, null)
  })

  // Round a moving pair the step wrote speeds past a float's range (11.12.2026, until E36 laid each hole's field boosted):
  // the fastest read NaN or Infinity, which crosses JSON as null and read as no hole in scripts/measure.mjs, and
  // such a record counted as nearer the hole than any bin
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
    // Matter in orbit, debris, a line's, a shape's and the sheet's are not the flight's
    const others = [{ share: 0, speed: toward(0.9) }, { share: -1, speed: toward(2) }, { share: -3, speed: toward(1) }, { share: 1.3, claim: 1.2, speed: toward(5) }, { share: -2, place: [2, 0, 0], speed: [0, 0, -9] }]
    const step = stepOf({ moving: [0.4, -0.3, 0.2] })
    t.within('of three particles of the flight among the other kinds, c', measured(step, recordsOf([...flying, ...others])).field.flight, (0.05 + 0.08 + 0.6) / 3, 1e-5)
    t.within('with no hole', measured(stepOf({ shadow: 0 }), recordsOf(flying)).field.flight, (0.05 + 0.08 + 0.6) / 3, 1e-5)
    t.is('with nothing flying', measured(step, recordsOf(others)).field.flight, null)
  })

  law('Within a blast\'s matter front the field\'s mean speed out from the blast is read by the particles\' own clocks, in the speed of light, those on its surface counted', t => {
    const { FRONT_SURFACE } = m.scene_measure
    const step = stepOf()
    // The blast where the hole shows, at the hole's depth: 300 CSS pixels to the right of the frame's middle
    step.revealX = WIDTH / 2 + 300
    step.revealY = HEIGHT / 2
    const centre = [300 * PER_PIXEL, 0, DEPTH]
    const front = 400 * PER_PIXEL
    step.blastFront = front
    const c = LIGHT * PER_PIXEL
    const at = (way, distance) => centre.map((x, i) => x + way[i] * distance)
    const particles = [
      // out along x at 0.4 c, on the surface; in along y at 0.1 c, inside; across at 0.3 c, inside; and one past it
      { place: at([1, 0, 0], front * (1 + FRONT_SURFACE / 2)), speed: [0.4 * c, 0, 0] },
      { place: at([0, 1, 0], front / 2), speed: [0, -0.1 * c, 0] },
      { place: at([0, 0, 1], front / 3), speed: [0.3 * c, 0, 0] },
      { place: at([1, 0, 0], front * 1.01), speed: [5 * c, 0, 0] },
      // what lives on the sheet and what a shape holds are not counted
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
    // The geodesic's potential, with GM a half: energy = u_r^2 / 2 + potential
    const potential = (r, momentumSq) => -0.5 / r + momentumSq * (r - 1) / (2 * r * r * r)
    // The orbit of a = 500 r_s and e = 0.5, between 250 and 750: its L^2 from the potential being equal at both
    const NEAR = 250
    const FAR = 750
    const momentumSq = (0.5 / NEAR - 0.5 / FAR) / ((NEAR - 1) / (2 * NEAR ** 3) - (FAR - 1) / (2 * FAR ** 3))
    const energy = potential(FAR, momentumSq)
    const orbiters = createOrbiters(createRandom(1))
    const put = (i, place, velocity) => {
      ;[orbiters.x[i], orbiters.y[i], orbiters.z[i]] = place
      ;[orbiters.vx[i], orbiters.vy[i], orbiters.vz[i]] = velocity
    }
    // At its pericentre, then part of the way out, in a plane tipped out of the scene's
    put(0, [NEAR, 0, 0], [0, Math.sqrt(momentumSq) / NEAR, 0])
    const middle = 400
    const outward = Math.sqrt(2 * (energy - potential(middle, momentumSq)))
    const around = Math.sqrt(momentumSq) / middle
    put(1, [0, 0.6 * middle, 0.8 * middle], [around, 0.6 * outward, 0.8 * outward])
    // A circle at 10 r_s, L^2 = GM r^2 / (r - 1.5); a fall from rest at 20; a pass at 50 r_s at half the speed of light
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
    // The geodesic's energy, with GM a half, of a body `place` r_s from the hole moving at `velocity` c
    const energyOf = (place, velocity) => {
      const r = Math.hypot(...place)
      const along = place.reduce((sum, x, axis) => sum + x * velocity[axis], 0) / r
      const momentumSq = cross(place, velocity).reduce((sum, x) => sum + x * x, 0)
      return 0.5 * along * along - 0.5 / r + momentumSq * (r - 1) / (2 * r * r * r)
    }
    // Pieces of a star torn 20 r_s out on a parabola's speed, one of them slowed and one sped well past it
    const pieces = [
      [[20, 0, 0], [0, 0.2236, 0]], [[20.3, 0.1, 0], [0, 0.2236, 0]], [[19.7, -0.1, 0.05], [0.01, 0.2236, 0]], [[20, 0, 0], [0, 0.1, 0]], [[20, 0, 0], [0, 0.4, 0.1]]
    ]
    const records = pieces.map(([place, velocity]) => ({
      share: -1,
      place: place.map((x, axis) => hole[axis] + x * RS * PER_PIXEL),
      speed: velocity.map((v, axis) => v * LIGHT * PER_PIXEL + moving[axis])
    }))
    // Matter in orbit, the flight and a line's beside them are not the debris
    const others = [{ share: 0, place: records[0].place, speed: records[4].speed }, { share: 1.2, place: records[0].place }, { share: -3, place: records[0].place }]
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
    // An orbit between 6 and 12 r_s whose angular momentum leans 40 degrees from the spin's axis, met in the
    // equator on its way out at 9; a spherical orbit at 8 r_s leaning 120 degrees, against the spin; Kerr's
    // constants laid by orbitHeld from Schwarzschild's orbit of the same turning points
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
    // At rest 2 r_s out, inside every last stable orbit: it falls in from there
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
    // A hole's camera, 1 / r_s from it: the r_s the frame draws at its depth, farther by the slant of its
    // direction off the camera's axis, the frame's middle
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

  law('A hand on the hole keeps it under the pointer however the camera stands: dragged a quarter of the frame in moves of a few pixels, as a pointer moves, the hole is drawn where the pointer is, within a thousandth of a CSS pixel, in 2D, turned and raised in 3D, zoomed, and with Field at Hole', t => {
    const poses = [
      ['2D', { threeD: false }],
      ['2D, Zoom 2 and looking aside', { threeD: false, cameraZoom: 2, cameraX: 1, cameraY: -0.5 }],
      ['2D, Field at Hole 1', { threeD: false, fieldAtHole: 1 }],
      ['3D straight on', { threeD: true, cameraYaw: 0, cameraPitch: 0 }],
      ['3D, Yaw 40, Pitch 25', { threeD: true, cameraYaw: 40, cameraPitch: 25 }],
      ['3D, Yaw -60, Pitch -30', { threeD: true, cameraYaw: -60, cameraPitch: -30 }],
      ['3D, Yaw 30, Pitch 20, Zoom 1.5', { threeD: true, cameraYaw: 30, cameraPitch: 20, cameraZoom: 1.5 }],
      ['3D, Yaw 150, Pitch 10', { threeD: true, cameraYaw: 150, cameraPitch: 10 }], ['3D, Yaw 30, Pitch 20, Field at Hole 0.5', { threeD: true, cameraYaw: 30, cameraPitch: 20, fieldAtHole: 0.5 }]
    ]
    // The poses see the hole's plane well enough to carry it a quarter of the frame. One seen nearly edge on
    // (Yaw 75, Pitch 70), or from behind with Field at Hole moving the field's point of view along (Yaw 150 at
    // 0.5), has its horizon nearer than that: past it no place in the plane is drawn, and the hole stops as near
    // the pointer as the plane goes (holeHeadingFor)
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
}
