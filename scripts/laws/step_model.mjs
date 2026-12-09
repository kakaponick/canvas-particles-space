// A model of the field's step in Node, for the flight's matter round one hole or two that do not spin: stepSpace
// (src/lib/step_space.ts) and the birth at the far end (rebirth, src/lib/step_birth.ts) written out again in
// doubles, for a law that holds what the step makes of a field over many steps against what the main thread
// makes of it at once (birth.mjs: the newborn's past carried by their fall, newborn_fall.ts).
//
// Here: the pull falling by Pull Falloff out to Gravity Reach (pullAt), relativity's term (wellPull), Far
// Clock's pace where a piece starts and at its middle (ownClock, and the speed's alone beyond the reach),
// Inertia and the flight, the pieces and their leapfrog, the horizon that takes what a move carries within
// its sphere (horizonMet), and what leaves past the camera, past the far end going away or out of the
// column's side going away, made anew at the far end with the step's tries outside the sphere of the horizon
// that took it and a look of its own. A second hole pulls, slows clocks and takes as the main one does, from
// its own place, its shadow its mass and its reach the main one's in the ratio of their shadows (E13b); where
// both pull at Pull Falloff 2, Relativity 1 and Gravity 1 a body moves on their static metric's geodesic. Not
// here, and refused: a spin, Expansion, Orbital Force; matter in
// orbit, on the sheet, in a shape or from a torn star, which a field of the flight alone never holds; and
// the light a particle leaves, which moves nothing.
//
// Its pieces are the step's (FIELD_PIECE and FIELD_STEPS of step_laws.ts) cut `fine` times finer: at 1 the
// model reads the step's own precision, and a law reads the step's law where finer pieces no longer move what
// it holds. Its chances are its own, drawn as the card draws its own from the particle's number, the step's
// and the seed (step_chance.ts): the same laws, other draws.

// A record: place (x, y, z and the speed share) and drift (the speed kept, x, y, z, and alpha)
export const RECORD = 8

// A number in [0, 1) from a word, as the card draws one (drawn in step_chance.ts)
function drawn (word) {
  word >>>= 0
  word = Math.imul(((word >>> (((word >>> 28) + 4) >>> 0)) ^ word) >>> 0, 277803737) >>> 0
  word = ((word >>> 22) ^ word) >>> 0
  return (word >>> 8) / 16777216
}

/**
 * The model for `step` (StepSettings as the scene fills them; `scene.frame.step`) and a birth disc of
 * `spawnRadius`, Speed Variance `speedVariance`. `m` is the laws' bundle.
 */
export function stepModel (m, step, { spawnRadius, speedVariance }, { fine = 1, seed = 1 } = {}) {
  const { SHADOW_RADII } = m.units
  const { FIELD_PIECE, FIELD_STEPS } = m.step_laws
  const { RESPAWN_TRIES } = m.step_birth
  if (step.orbitalStrength !== 0) throw new Error('the step\'s model has no Orbital Force')
  if (step.expansion !== 0) throw new Error('the step\'s model has no Expansion')
  if (Math.hypot(step.spinRight, step.spinUp, step.spinToward, step.companionSpinRight, step.companionSpinUp, step.companionSpinToward) > 0) {
    throw new Error('the step\'s model has no spin')
  }
  if (step.orbitShare > 0 || step.ride > 0 || step.shape.held > 0) throw new Error('the step\'s model holds the flight\'s matter alone')
  const piece = FIELD_PIECE / fine
  const most = FIELD_STEPS * fine
  const unit = step.holeDepth / step.focal
  const hole = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
  const hasHole = step.holeRadius > 0 && hole.every(Number.isFinite)
  const radius = step.holeRadius * unit
  const heavy = radius * step.holeMass
  const reach = step.gravityReach * unit
  const light = m.particle_simulation.fieldLight(step) * unit
  const edge = m.particle_simulation.edgePull(step)
  const capture = step.captureRadius * unit
  // The holes, the main one first: each one's place, the shadow of a hole as heavy as what stands there, its
  // reach and the sphere it takes what reaches (stepSpace's centres, shadows, reaches and captures)
  const second = [step.companionWorldX, step.companionWorldY, step.companionWorldZ]
  const holes = [{ at: hole, shadow: heavy, reach, capture }]
  if (hasHole && step.companionRadius > 0 && second.every(Number.isFinite)) {
    holes.push({
      at: second, shadow: step.companionRadius * unit, reach: reach * step.companionRadius / Math.max(step.holeRadius, 1e-6),
      capture: step.companionCapture * unit
    })
  }
  const n = step.gravityFalloff
  // Two holes at Pull Falloff 2, Relativity 1 and Gravity 1 (none spins here): within both reaches a body moves
  // on the geodesic of their static metric (pairMotion of pair_metric.ts, the step's pairPull and pairPace)
  const exactPair = holes.length === 2 && n === 2 && step.relativity === 1 && step.gravityStrength === 1 && light > 0
  const pair = exactPair
    ? { first: holes[0].at, second: holes[1].at, sizes: holes.map(h => 2 * edge * unit * (radius / h.shadow) * h.shadow * h.shadow / (light * light)), floors: holes.map(h => h.capture) }
    : null
  const pairOut = new Float64Array(4)
  const { pairMotion } = m.pair_metric
  const farZ = step.farZ
  const flight = step.speed
  const inertia = step.inertia
  // The column's farthest place from the hole, past which what goes away leaves
  const edgeSq = (Math.hypot(hole[0], hole[1]) + spawnRadius) ** 2 + Math.max(hole[2], farZ - hole[2]) ** 2

  // pullAt, wellPull and ownClock of step_laws.ts, for a hole whose shadow is `shadow` across
  const pullAt = (dist, shadow) => {
    const ratioSq = shadow * shadow / Math.max(dist * dist, 1e-6)
    return edge * unit * (radius / shadow) * Math.pow(ratioSq, 0.5 * n)
  }
  const wellPull = (momentumSq, dist) => step.relativity <= 0 || light <= 0 ? 1 : 1 + 3 * step.relativity * momentumSq / Math.max(light * light * dist * dist, 1e-6)
  function ownClock (ox, oy, oz, dist, vx, vy, vz, shadow) {
    const lapse = Math.max(1 - shadow / (SHADOW_RADII * Math.max(dist, 1e-6)), 0)
    let along = 0
    let aroundSq = 0
    if (light > 0) {
      const ux = vx / light
      const uy = vy / light
      const uz = vz / light
      along = (ux * ox + uy * oy + uz * oz) / Math.max(dist, 1e-6)
      aroundSq = Math.max(ux * ux + uy * uy + uz * uz - along * along, 0)
    }
    return lapse / Math.sqrt(Math.max(lapse * (1 + aroundSq) + along * along, 1e-6))
  }
  // The pace of its clock at x, y, z moving at vx, vy, vz (Far Clock's share of it): each hole's that pulls the
  // piece (`by`, a flag to a hole), taken no nearer than the sphere that takes what reaches it, and the speed's
  // alone beyond every hole's reach
  function paceAt (x, y, z, vx, vy, vz, by) {
    if (step.farClock <= 0) return 1
    if (exactPair && by[0] && by[1]) {
      pairMotion(pair, x, y, z, vx, vy, vz, light, pairOut)
      return 1 + (pairOut[3] - 1) * step.farClock
    }
    let pace = 1
    let pulled = false
    for (let k = 0; k < holes.length; k++) {
      if (!by[k]) continue
      pulled = true
      const ox = x - holes[k].at[0]
      const oy = y - holes[k].at[1]
      const oz = z - holes[k].at[2]
      const away = Math.max(Math.sqrt(Math.max(ox * ox + oy * oy + oz * oz, 1)), holes[k].capture)
      pace *= 1 + (ownClock(ox, oy, oz, away, vx, vy, vz, holes[k].shadow) - 1) * step.farClock
    }
    const moving = light > 0 ? 1 + (1 / Math.sqrt(1 + (vx * vx + vy * vy + vz * vz) / (light * light)) - 1) * step.farClock : 1
    // Each hole's clock counts the slowing the speed alone gives: where both pull, it is taken once
    if (pulled) return by[0] && by[1] && light > 0 ? pace / moving : pace
    return moving
  }
  // How far along the move from a to b it first comes within hole k's capture radius, or -1 (horizonMet)
  function horizonMet (ax, ay, az, bx, by, bz, k) {
    const { at: centre, capture } = holes[k]
    const mx = bx - ax
    const my = by - ay
    const mz = bz - az
    const ox = centre[0] - ax
    const oy = centre[1] - ay
    const oz = centre[2] - az
    const moveSq = mx * mx + my * my + mz * mz
    const along = moveSq > 0 ? Math.min(Math.max((ox * mx + oy * my + oz * mz) / moveSq, 0), 1) : 0
    const inside = capture * capture - ((ox - mx * along) ** 2 + (oy - my * along) ** 2 + (oz - mz * along) ** 2)
    if (inside <= 0) return -1
    return moveSq > 0 ? Math.max(along - Math.sqrt(inside / moveSq), 0) : 0
  }
  // inertiaOver of step_laws.ts: the share of its own speed a kick of `span` frames keeps, and the push's
  const keptOver = span => inertia >= 1 ? 1 : inertia <= 0 ? 0 : Math.pow(inertia, span)
  const pushOver = span => inertia >= 1 ? span : inertia <= 0 ? 1 : (1 - Math.pow(inertia, span)) / (1 - inertia)

  // The hole that took the record last stepped, for its rebirth
  let takenBy = 0
  const byHole = [false, false]
  // Steps the record at `o` by a frame of `scale`: 0, or 1 where it left the field, 2 where a horizon took it
  // (the one takenBy names)
  function stepOne (records, o, scale) {
    const flowZ = -flight * Math.max(records[o + 3], 0)
    const inertial = inertia > 0
    let x = records[o]
    let y = records[o + 1]
    let z = records[o + 2]
    let kx = inertial ? records[o + 4] : 0
    let ky = inertial ? records[o + 5] : 0
    let kz = inertial ? records[o + 6] : flowZ
    let fromX = x
    let fromY = y
    let fromZ = z
    let closeKeep = 1
    let closePush = 0
    let left = scale
    const pieces = Math.ceil(most * Math.max(scale, 1))
    for (let i = 0; i <= pieces; i++) {
      if (hasHole) {
        // The horizon the move met first takes it
        let met = -1
        for (let k = 0; k < holes.length; k++) {
          const along = horizonMet(fromX, fromY, fromZ, x, y, z, k)
          if (along >= 0 && (met < 0 || along < met)) {
            met = along
            takenBy = k
          }
        }
        if (met >= 0) return 2
      }
      let fx = 0
      let fy = 0
      let fz = 0
      let nearest = 1e18
      byHole[0] = false
      byHole[1] = false
      const paired = exactPair && holes.every(h => (x - h.at[0]) ** 2 + (y - h.at[1]) ** 2 + (z - h.at[2]) ** 2 < h.reach * h.reach)
      for (let k = 0; hasHole && k < holes.length; k++) {
        const ox = x - holes[k].at[0]
        const oy = y - holes[k].at[1]
        const oz = z - holes[k].at[2]
        const distSq = ox * ox + oy * oy + oz * oz
        if (distSq >= holes[k].reach * holes[k].reach) continue
        const away = Math.sqrt(Math.max(distSq, 1))
        byHole[k] = true
        nearest = Math.min(nearest, away)
        const momentumSq = (oy * kz - oz * ky) ** 2 + (oz * kx - ox * kz) ** 2 + (ox * ky - oy * kx) ** 2
        if (paired) continue
        const pull = pullAt(away, holes[k].shadow) * wellPull(momentumSq, away) / away
        fx -= ox * pull
        fy -= oy * pull
        fz -= oz * pull
      }
      if (paired) {
        // The pull asks the speed the closing kick leaves: taken at that speed, found by one round from the speed
        // before it (pairClosed of step_pair.ts)
        for (let round = 0; round < 2; round++) {
          const gx = round === 0 ? kx : kx * closeKeep + fx * closePush
          const gy = round === 0 ? ky : ky * closeKeep + fy * closePush
          const gz = round === 0 ? kz : kz * closeKeep + flowZ * (1 - closeKeep) + fz * closePush
          pairMotion(pair, x, y, z, gx, gy, gz, light, pairOut)
          fx = pairOut[0]
          fy = pairOut[1]
          fz = pairOut[2]
        }
      }
      if (left <= 0 && !inertial) break
      kx = kx * closeKeep + fx * closePush
      ky = ky * closeKeep + fy * closePush
      kz = kz * closeKeep + flowZ * (1 - closeKeep) + fz * closePush
      if (left <= 0) break
      // The piece's far time, and its own time in it at the pace of its clock where the move at the speed the
      // opening kick leaves is halfway, found in rounds as the step finds it: where the piece starts, whose pace
      // bounds the piece, then twice at its middle while Far Clock is on, each from the own time the round
      // before gave
      let span = left
      let lived = 0
      for (let round = 0; round <= (step.farClock > 0 ? 2 : 0); round++) {
        const keep = keptOver(0.5 * lived)
        const push = pushOver(0.5 * lived)
        const mx = kx * keep + fx * push
        const my = ky * keep + fy * push
        const mz = kz * keep + flowZ * (1 - keep) + fz * push
        const pace = paceAt(x + mx * 0.5 * lived, y + my * 0.5 * lived, z + mz * 0.5 * lived, mx, my, mz, byHole)
        if (round === 0 && inertial && nearest < 1e17) {
          const fast = Math.max(Math.hypot(kx, ky, kz), Math.sqrt(Math.hypot(fx, fy, fz) * nearest))
          const bound = piece * nearest / Math.max(fast * pace, 1e-6)
          if (i < pieces - 1) span = Math.min(left, bound)
        }
        lived = span * pace
      }
      const keep = keptOver(0.5 * lived)
      const push = pushOver(0.5 * lived)
      const mx = kx * keep + fx * push
      const my = ky * keep + fy * push
      const mz = kz * keep + flowZ * (1 - keep) + fz * push
      fromX = x
      fromY = y
      fromZ = z
      x += mx * lived
      y += my * lived
      z += mz * lived
      if (inertial) {
        kx = mx
        ky = my
        kz = mz
      }
      closeKeep = keep
      closePush = push
      left -= span
    }
    let outside = z <= 0 || (z > farZ && kz > 0)
    if (hasHole) {
      const ox = x - hole[0]
      const oy = y - hole[1]
      const oz = z - hole[2]
      if (ox * ox + oy * oy + oz * oz > edgeSq && ox * kx + oy * ky + oz * kz > 0) outside = true
    }
    if (outside) return 1
    records[o] = x
    records[o + 1] = y
    records[o + 2] = z
    if (inertial) {
      records[o + 4] = kx
      records[o + 5] = ky
      records[o + 6] = kz
    }
    return 0
  }

  // Makes the record at `o` anew at the far end (rebirth), `how` 2 where a horizon took it (hole `k`'s), with the
  // chances of particle `i` at step `tick`
  function rebirth (records, o, how, i, tick, k) {
    const { at: centre, capture } = holes[k]
    let word = (Math.imul(i + 1, 2654435761) ^ (Math.imul(tick + 1, 2246822519) + 3266489917 + seed)) >>> 0
    const chance = () => {
      word = (Math.imul(word, 747796405) + 2891336453) >>> 0
      return drawn(word)
    }
    const bornZ = flight < 0 ? Math.max(chance() * -flight * 6, 1) : farZ
    const deep = bornZ - centre[2]
    let ax = 0
    let ay = 0
    let placed = false
    for (let attempt = 0; attempt < RESPAWN_TRIES; attempt++) {
      const angle = chance() * 2 * Math.PI
      const r = spawnRadius * Math.sqrt(chance())
      ax = Math.cos(angle) * r
      ay = Math.sin(angle) * r
      if (how < 2 || (ax - centre[0]) ** 2 + (ay - centre[1]) ** 2 + deep * deep >= capture * capture) {
        placed = true
        break
      }
    }
    if (!placed) {
      const angle = chance() * 2 * Math.PI
      const outer = Math.max(spawnRadius, capture * 2)
      const r = Math.sqrt(capture * capture + (outer * outer - capture * capture) * chance())
      ax = centre[0] + Math.cos(angle) * r
      ay = centre[1] + Math.sin(angle) * r
    }
    // its colour
    chance()
    const alpha = 0.3 + chance() * 0.7
    // its phase
    chance()
    const u = chance()
    const share = 1 + speedVariance * (2 + u * u * u * u * u * 98)
    records[o] = ax
    records[o + 1] = ay
    records[o + 2] = bornZ
    records[o + 3] = share
    records[o + 4] = 0
    records[o + 5] = 0
    records[o + 6] = -flight * share
    records[o + 7] = alpha
  }

  return {
    // Runs `steps` steps of `scale` frames over the first `count` records, their numbers from `tick` on
    run (records, count, steps, scale, tick = 0) {
      for (let s = 0; s < steps; s++) {
        for (let i = 0, o = 0; i < count; i++, o += RECORD) {
          const how = stepOne(records, o, scale)
          if (how > 0) rebirth(records, o, how, i, tick + s, how === 2 ? takenBy : 0)
        }
      }
    }
  }
}
