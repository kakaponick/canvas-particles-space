// The bodies of a star system (src/lib/star_system.ts, src/lib/system_motion.ts): the list as it is written, the orbits it
// lays, the pulls of the holes and of each other, and the centre that moves by theirs.
//
// Units are the module's own: the main hole's Schwarzschild radii and the speed of light, masses in that hole's, so G M is
// 1/2 and a time is in r_s / c. A frame's `seconds` in stepStarSystem only bound its steps.
import { AT_REST, sceneOf } from './stand_in.mjs'
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table } from '../mirrors/glsl_run.mjs'
const GM = 0.5

export default function system ({ law }, m) {
  const { TAKEN_BODY, TAKEN_NONE, createStarDraw, createStarSystem, createSystemHoles, drawAt, stepStarSystem } = m.system_motion
  const { createStepSystem, fillStepSystem, settleStepSystem } = m.step_system_rows
  const { SYSTEM_FIELDS, SYSTEM_KEYS, SYSTEM_MOST, isStarSystem, readStarSystem, sameOrbits, starSystemText, writeStarSystem } = m.star_system
  const { createOrbiters, createOrbitTuning, createStarBodies, stepOrbiters } = m.orbiters
  const { LEAST_BODY, SHADOW_RADII, turnaroundLift } = m.units
  const { createRandom } = m.random
  const { createPaletteSampler } = m.particle_simulation
  const NONE = [0, 0, 0]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  const length = a => Math.hypot(a[0], a[1], a[2])

  const tuningOf = knobs => ({ ...createOrbitTuning(m.particle_store.useParticleStore.getState()), orbitSizeSpread: 0, orbitEccentricitySpread: 0, orbitInclination: 0, orbitEscape: Infinity, ...knobs })

  /**
   * A system of `bodies` (as a list writes them) and the way to fly it. `mass` is the main hole's (0: no hole), `spin` its
   * chi along its axis, `second` a second hole on a circle about the first: its mass, their `gap` and the rate they turn
   * at, its spin; `growth` H r_s / c of a growing space; `knobs` what differs of the field's.
   */
  function createSky (bodies, { mass = 1, spin = NONE, second = null, farClock = 0, growth = 0, knobs = {}, taken = 0 } = {}) {
    const flown = createStarSystem()
    const holes = createSystemHoles()
    const tuning = tuningOf(knobs)
    const written = starSystemText(bodies)
    holes.masses[0] = mass
    holes.masses[1] = second?.mass ?? 0
    holes.spins.set(spin)
    holes.spins.set(second?.spin ?? NONE, 3)
    holes.taken.fill(taken)
    holes.push = growth * growth
    holes.lift = turnaroundLift(growth)
    const sky = {
      flown,
      holes,
      tuning,
      time: 0,
      kick: [0, 0, 0],
      // Flies it `elapsed` in one frame
      fly (elapsed, list = written) {
        sky.time += elapsed
        if (second) {
          const angle = (second.rate ?? 0) * sky.time
          const line = [second.gap * Math.cos(angle), second.gap * Math.sin(angle), 0]
          const share = mass / (mass + second.mass)
          for (let c = 0; c < 3; c++) {
            holes.places[c] = (share - 1) * line[c]
            holes.places[3 + c] = share * line[c]
          }
        }
        stepStarSystem(flown, list, elapsed, Math.abs(elapsed), farClock, holes, tuning, sky.kick)
      },
      // Sets body `i` at a place and a speed of its own from the centre
      put (i, place, speed) {
        flown.place.set(place, 3 * i)
        flown.speed.set(speed, 3 * i)
      },
      place: i => [...flown.place.subarray(3 * i, 3 * i + 3)],
      speed: i => [...flown.speed.subarray(3 * i, 3 * i + 3)],
      moving: i => [...flown.moving.subarray(3 * i, 3 * i + 3)]
    }
    sky.fly(0)
    return sky
  }

  law('A star system is written one way: the array and its text give the same list, defaults left out, and a list that is none says what to write', t => {
    const list = [{ name: 'Sun', mass: 1, radius: 1.2, heat: 5800 }, { name: 'Earth', closest: 6, color: '#4F7FB0' }, { name: 'Moon', round: 'Earth', closest: 0.5, mass: 0, tilt: 0 }]
    const text = starSystemText(list)
    t.is('the text of an array', text, '[{"name":"Sun","mass":1,"radius":1.2,"heat":5800},{"name":"Earth","closest":6,"color":"#4f7fb0"},{"name":"Moon","mass":0,"round":"Earth","closest":0.5}]')
    t.is('the text of that text', starSystemText(text), text)
    t.is('every field told', Object.keys(readStarSystem(text)[0]).join(' '), SYSTEM_KEYS.join(' '))
    t.is('an empty list and none', `${starSystemText([])}|${starSystemText('')}|${writeStarSystem([])}`, '||')
    const said = value => { try { starSystemText(value); return 'taken' } catch (error) { return error.message } }
    const wrong = [
      ['a field that is none', [{ name: 'A', size: 3 }], 'no field "size"'],
      ['a number out of its range', [{ name: 'A', mass: -1 }], `from ${SYSTEM_FIELDS.mass.min} to ${SYSTEM_FIELDS.mass.max}`],
      ['two of one name', [{ name: 'A' }, { name: 'A' }], 'two bodies are named "A"'],
      ['round no one', [{ name: 'A', round: 'B' }], 'no body of the list is named'],
      ['round itself', [{ name: 'A', round: 'B' }, { name: 'B', round: 'A' }], 'goes round itself'],
      ['a passage from past its widest', [{ name: 'A', eccentricity: 2, phase: 130 }], 'its phase lies between'],
      ['a face that is none', [{ name: 'A', face: 'moon' }], 'one of "plain", "neutron"'],
      ['two in one hole\'s stead', [{ name: 'A', stead: 'main' }, { name: 'B', stead: 'main' }], 'both stand in the main hole\'s stead'],
      ['too many', Array.from({ length: SYSTEM_MOST + 1 }, () => ({})), `at most ${SYSTEM_MOST} bodies`],
      ['no JSON', 'Sun', 'written as JSON']
    ]
    for (const [what, value, part] of wrong) t.is(what, said(value).includes(part), true)
    t.is('a text the store may hold, and one it may not', `${isStarSystem(text)} ${isStarSystem('Sun')}`, 'true false')
    const other = starSystemText(list.map(body => ({ ...body, name: `${body.name} B`, round: body.round ? `${body.round} B` : '', heat: 0, light: 3 })))
    t.is('two lists of the same orbits under other names and light', sameOrbits(readStarSystem(text), readStarSystem(other)), true)
    t.is('and of another orbit', sameOrbits(readStarSystem(text), readStarSystem(starSystemText(list.map(body => ({ ...body, tilt: 5 }))))), false)
  })

  law('A film moves a list\'s light, its heat and the size of a body in a hole\'s stead from key to key, and switches any other change', t => {
    const { betweenSystems } = m.star_system
    const star = { name: 'Star', face: 'neutron', stead: 'main', radius: 2, light: 1 }
    const world = { name: 'World', closest: 6, radius: 0.3 }
    const text = (...list) => starSystemText(list)
    const half = betweenSystems(text(star, world), text({ ...star, radius: 1, light: 0 }, { ...world, light: 3 }), 0.25)
    t.is('a quarter of the way', half, text({ ...star, radius: 1.75, light: 0.75 }, { ...world, light: 1.5 }))
    for (const [what, other] of [
      ['a world grown on its orbit', [star, { ...world, radius: 0.6 }]], ['one on another orbit', [star, { ...world, closest: 7 }]], ['a star of another name', [{ ...star, name: 'Other' }, world]],
      ['a star that leaves the stead', [{ ...star, stead: 'orbit' }, world]], ['one body fewer', [star]], ['a dark one that lights up', [star, { ...world, heat: 5000 }]]
    ]) t.is(`${what}: switched`, betweenSystems(text(star, world), text(...other), 0.25), null)
    // The same on a film's track, eased as its key says
    const { trackText } = m.film_track
    const track = { key: 'starSystem', toggle: true, times: [0, 2, 4], values: [0, 1, 2], eases: ['linear', 'linear', 'hold'], words: [text(star), text({ ...star, radius: 1 }), text({ ...star, radius: 3 })] }
    t.is('a track half way to its second key', trackText(track, 1), text({ ...star, radius: 1.5 }))
    t.is('and on its way to a key that holds', trackText(track, 3), text({ ...star, radius: 1 }))
  })

  law('A body in a hole\'s stead is that hole: its row moves nothing, what goes round it goes round the centre, and with no hole there it flies as any other', t => {
    const star = { name: 'Star', face: 'neutron', stead: 'main', radius: 1.14, mass: 0.7, closest: 9 }
    const world = { name: 'World', mass: 0.05, closest: 6, phase: 30, radius: 0.1 }
    const flownOf = (list, steads) => {
      const sky = createSky(list)
      sky.holes.steads.set(steads)
      for (let i = 0; i < 40; i++) sky.fly(2)
      return sky
    }
    const alone = flownOf([world], [1, 0])
    const beside = flownOf([world, star], [1, 0])
    t.is('a world\'s place beside the row, as beside the hole alone', beside.place(0).join(), alone.place(0).join())
    t.is('the centre\'s', [...beside.flown.centre].join(), [...alone.flown.centre].join())
    t.is('a world written round the star, as round the centre', flownOf([{ ...world, round: 'Star' }, star], [1, 0]).place(0).join(), alone.place(0).join())
    t.above('with no hole for it to stand in, how far the same row moves the world, r_s', length(flownOf([world, star], [0, 0]).place(0).map((value, c) => value - alone.place(0)[c])), 0.1)
  })

  // The laws a star moves by, each by its knobs: a lone hole at nature's, by the far camera's clock and off nature's; one that
  // spins at nature's and off them; a growing space; a pair that stands, that turns and that spins, and one off nature's
  const LAWS = [
    ['a lone hole', {}], ['the far camera\'s clock', { farClock: 1 }],
    ['Gravity 0.5, Pull Falloff 3, Relativity 0.4', { farClock: 1, knobs: { gravity: 0.5, gravityFalloff: 3, gravityRelativity: 0.4 } }],
    ['Spin 0.9', { farClock: 1, spin: [0, 0.4, -0.8] }], ['Spin 0.9, Frame Drag 3', { farClock: 0.5, spin: [0, 0.4, -0.8], knobs: { frameDrag: 3, frameDragFalloff: 1 } }],
    ['a growing space', { farClock: 1, growth: 0.01 }],
    ['a pair that stands', { farClock: 1, second: { mass: 0.5, gap: 9 } }],
    ['a pair that turns', { farClock: 1, second: { mass: 0.5, gap: 9, rate: Math.sqrt(GM * 1.5 / 9 ** 3) } }],
    ['a pair that turns, both spinning', { farClock: 1, spin: [0, 0, -0.7], second: { mass: 0.5, gap: 9, rate: Math.sqrt(GM * 1.5 / 9 ** 3), spin: [0, 0.5, 0] } }],
    ['a pair at Gravity 2', { farClock: 1, second: { mass: 0.5, gap: 9 }, knobs: { gravity: 2 } }],
    // and beside bodies that pull both, round each kind of centre: the pulls added, the pair's metric and a spinning pair's
    ['a lone hole and two bodies', { farClock: 1, others: true }], ['Spin 0.9 and two bodies', { farClock: 1, spin: [0, 0.4, -0.8], others: true }],
    ['a pair that turns and two bodies', { farClock: 1, second: { mass: 0.5, gap: 9, rate: Math.sqrt(GM * 1.5 / 9 ** 3) }, others: true }],
    ['a pair that turns and spins and two bodies', { farClock: 1, spin: [0, 0, -0.7], second: { mass: 0.5, gap: 9, rate: Math.sqrt(GM * 1.5 / 9 ** 3) }, others: true }]
  ]
  // One light enough to be passed close by and one as heavy as the hole's half, farther out
  const OTHERS = [{ name: 'B', mass: 0.02, closest: 5.4, phase: 40, radius: 0 }, { name: 'C', mass: 0.5, closest: 12, phase: 150, radius: 0 }]

  // The star is stepped in frames of 0.02 r_s / c, which its leapfrog's own error (the substep's square) leaves the body
  // by under the bar; the bar is a hundredth of what the least of the laws' differences moves it by: Frame Drag left out,
  // a clock left at 1, the second hole's motion left out
  law('A body of no mass flies as an orbiting star set off beside it, to 1e-4 of its distance over a third of a turn, whatever law moves the star', LAWS, (t, [what, scene]) => {
    const start = [11, 3, 2]
    const speed = [-0.05, 0.19, 0.04]
    const frame = 0.02
    const frames = 1500
    const sky = createSky([{ name: 'A', mass: 0, closest: 5, radius: 0 }, ...scene.others ? OTHERS : []], scene)
    const draw = createStarDraw(sky.flown)
    const orbiters = createOrbiters(createRandom(1))
    const bodies = createStarBodies()
    const { spin = NONE, second = null, farClock = 0, growth = 0, knobs = {} } = scene
    const tuning = tuningOf(knobs)
    Object.assign(bodies[0], { mass: 1, radius: 1, taken: 0, spinX: spin[0], spinY: spin[1], spinZ: spin[2] })
    const [sx, sy, sz] = second?.spin ?? NONE
    const lay = time => {
      if (!second) return
      const angle = (second.rate ?? 0) * time
      Object.assign(bodies[1], { mass: second.mass, radius: second.mass, taken: 0, x: second.gap * Math.cos(angle), y: second.gap * Math.sin(angle), z: 0, spinX: sx, spinY: sy, spinZ: sz })
    }
    const flyStar = elapsed => stepOrbiters(
      orbiters, 1, 4, 0.5, 1, elapsed, SHADOW_RADII, bodies, [1, 0, 0, 0, 1, 0, 0, 0, 1], 1, 1, 1, createPaletteSampler([]), null, tuning, [1, 0, 0, 0, 1, 0], farClock,
      turnaroundLift(growth), growth * growth, scene.others ? draw : null
    )
    // Both have a frame behind them, so the holes' motion is known, and set off from one place at one speed: the star's
    // counted from the main hole, which moves, its own by the pair's clock there
    lay(0)
    flyStar(0)
    lay(frame)
    sky.fly(frame)
    flyStar(frame)
    const main = () => [...sky.holes.places.subarray(0, 3)]
    const at = main()
    const share = second ? second.mass / (1 + second.mass) : 0
    const rate = second?.rate ?? 0
    // The main hole's velocity, and dt / dtau of the body there
    const carried = [share * second?.gap * rate * Math.sin(rate * frame) || 0, -share * second?.gap * rate * Math.cos(rate * frame) || 0, 0]
    let time = 0
    if (rate) {
      const share2 = 1 - share
      const line = [second.gap * Math.cos(rate * frame), second.gap * Math.sin(rate * frame), 0]
      const row = m.pair_metric.pairRow({
        first: line.map(value => -share * value), second: line.map(value => share2 * value), sizes: [1, second.mass], floors: [1.05, 1.05 * second.mass], spins: [spin, second.spin ?? NONE],
        speeds: [carried, carried.map(value => -value * share2 / share)],
        falls: [line.map(value => share * rate * rate * value), line.map(value => -share2 * rate * rate * value)]
      }, 1)
      const out = [0, 0, 0, 0]
      m.pair_metric.pairMotion(row, [...start, ...speed], out)
      time = 1 / out[3]
    }
    sky.put(0, start, speed)
    ;['x', 'y', 'z'].forEach((axis, c) => {
      orbiters[axis][0] = start[c] - at[c]
      orbiters[`v${axis}`][0] = speed[c] - carried[c] * time
    })
    orbiters.clockKept[0] = 0
    for (let step = 2; step < frames + 2; step++) {
      lay(step * frame)
      sky.fly(frame)
      flyStar(frame)
    }
    const from = main()
    const star = [orbiters.x[0], orbiters.y[0], orbiters.z[0]].map((value, c) => value + from[c])
    const body = sky.place(0)
    const gap = length(star.map((value, c) => value - body[c]))
    t.below(`the body from the star, as a share of its distance, ${what}`, gap / length(body), 1e-4)
    t.above(`how far it flew, in its first distance, ${what}`, length(body.map((value, c) => value - start[c])) / length(start), 0.3)
    if (!scene.others) return
    // What the bodies do to it: where it goes without them
    const alone = createSky([{ name: 'A', mass: 0, closest: 5, radius: 0 }], scene)
    alone.fly(frame)
    alone.put(0, start, speed)
    for (let step = 2; step < frames + 2; step++) alone.fly(frame)
    t.above(`how far the bodies pulled it off its way, as a share of its distance, ${what}`, length(alone.place(0).map((value, c) => value - body[c])) / length(body), 0.003)
  })

  // The angles the line `body()` tells (its place, its speed) turns by to each closest approach, where its speed along
  // itself turns from inward to outward, between two frames by the straight line through the two; and how near and far it comes
  function passes (sky, body, count, frame) {
    const angles = []
    let nearest = Infinity
    let farthest = 0
    let { place, speed } = body()
    let angle = Math.atan2(place[1], place[0])
    let along = dot(place, speed) / length(place)
    for (let step = 0; angles.length < count && step < 1e6; step++) {
      sky.fly(frame)
      ;({ place, speed } = body())
      let next = Math.atan2(place[1], place[0])
      next += 2 * Math.PI * Math.round((angle - next) / (2 * Math.PI))
      const nextAlong = dot(place, speed) / length(place)
      if (along < 0 && nextAlong >= 0) angles.push(angle + (next - angle) * along / (along - nextAlong))
      nearest = Math.min(nearest, length(place))
      farthest = Math.max(farthest, length(place))
      angle = next
      along = nextAlong
    }
    return { angles, nearest, farthest }
  }

  law('Two bodies\' closest approach turns by 6 pi G (M + m) / (c^2 a (1 - e^2)) a round whatever the two weigh, the hole and a body or a body and its moon', t => {
    const a = 500
    const e = 0.5
    const closest = a * (1 - e) / SHADOW_RADII
    for (const [what, bodies, scene, whole, i] of [
      ['a body of 0.7 of the hole', [{ name: 'A', mass: 0.7, closest, eccentricity: e }], {}, 1.7, 0],
      ['a body three times the hole', [{ name: 'A', mass: 3, closest, eccentricity: e }], {}, 4, 0],
      ['with no hole, 1 and 0.4', [{ name: 'A', mass: 1 }, { name: 'B', mass: 0.4, closest, eccentricity: e }], { mass: 0 }, 1.4, 1]
    ]) {
      const sky = createSky(bodies, scene)
      const turn = 2 * Math.PI * Math.sqrt(a ** 3 / (GM * whole))
      const { angles, nearest, farthest } = passes(sky, () => ({ place: sky.place(i), speed: sky.speed(i) }), 3, turn / 4000)
      const first = 6 * Math.PI * GM * whole / (a * (1 - e * e))
      // The geodesic's own next order, (18 + e^2) G M / (4 c^2 a (1 - e^2)) of the first
      t.within(`radians a round, ${what}`, Math.abs(angles[2] - angles[0]) / 2 - 2 * Math.PI, first * (1 + (18 + e * e) * GM * whole / (4 * a * (1 - e * e))), 2e-3)
      t.within(`its closest, r_s, ${what}`, nearest, a * (1 - e), 1e-5)
      t.within(`its farthest, r_s, ${what}`, farthest, a * (1 + e), 1e-5)
    }
  })

  law('The hole and its bodies pull each other alike: their centre of mass rests at the pivot, and the hole is moved by the sum of the bodies\' pulls on it, by Newton\'s law', t => {
    const bodies = [{ name: 'A', mass: 0.4, closest: 6, eccentricity: 0.3, tilt: 40 }, { name: 'B', mass: 0.1, closest: 15, phase: 120 }, { name: 'C', mass: 0.02, round: 'A', closest: 0.8, phase: 50 }]
    const sky = createSky(bodies, { knobs: { gravityRelativity: 0 } })
    const { flown } = sky
    const frame = 0.05
    const middle = () => [0, 1, 2].map(c => (flown.centre[c] + bodies.reduce((sum, body, i) => sum + body.mass * (flown.centre[c] + flown.place[3 * i + c]), 0)) / 1.52)
    let off = 0
    let worst = 0
    let largest = 0
    let was = [...flown.centreMoving]
    for (let step = 0; step < 4000; step++) {
      // The bodies' pulls on the hole as the frame begins and as it ends, their mean what its velocity gains by
      const pull = () => [0, 1, 2].map(c => bodies.reduce((sum, body, i) => sum + GM * body.mass * flown.place[3 * i + c] / length(sky.place(i)) ** 3, 0))
      const before = pull()
      sky.fly(frame)
      const after = pull()
      off = Math.max(off, length(middle()))
      const gained = [0, 1, 2].map(c => (flown.centreMoving[c] - was[c]) / frame)
      worst = Math.max(worst, length(gained.map((value, c) => value - 0.5 * (before[c] + after[c]))))
      largest = Math.max(largest, length(gained))
      was = [...flown.centreMoving]
    }
    t.below('their centre of mass from the pivot, r_s', off, 1e-9)
    t.above('the hole\'s largest acceleration, c^2 / r_s', largest, 1e-4)
    t.below('what it gains less the pulls on it, as a share of that', worst / largest, 1e-4)
  })

  law('Three bodies at the corners of an equal triangle turn as one (Lagrange 1772), at the rate of all their mass, by Newton\'s law', t => {
    const side = 40
    const masses = [1, 0.3, 0.2]
    const whole = 1.5
    const rate = Math.sqrt(GM * whole / side ** 3)
    for (const [what, scene, bodies] of [
      ['the hole at one of them', {}, masses.slice(1)],
      ['with no hole', { mass: 0 }, masses]
    ]) {
      const list = bodies.map((mass, i) => ({ name: `B${i}`, mass, radius: 0, closest: 10 + 5 * i }))
      const sky = createSky(list, { ...scene, knobs: { gravityRelativity: 0 } })
      const from = bodies.length - 2
      const corner = (k, angle) => [side * Math.cos(angle + k * Math.PI / 3), side * Math.sin(angle + k * Math.PI / 3), 0]
      for (let k = 0; k < 2; k++) sky.put(from + k, corner(k, 0), cross([0, 0, rate], corner(k, 0)))
      const turn = 2 * Math.PI / rate
      for (let step = 0; step < 300; step++) sky.fly(turn / 300)
      for (let k = 0; k < 2; k++) {
        t.below(`corner ${k + 2} after one turn, from where it began, as a share of the side, ${what}`, length(sky.place(from + k).map((value, c) => value - corner(k, 0)[c])) / side, 1e-6)
      }
    }
  })

  // The moon's own turns are counted against the stars, which its planet's frame turns against by 1 - sqrt(1 - 1.5 r_s / r) of
  // a turn each round of the hole (de Sitter's precession): the count it adds is taken away. The bar is a tenth of what the
  // moon's turns part from the clock's by with the planet's frame left the coordinates'
  law('A planet deep in the hole\'s well keeps its moon as it would far from it: the far camera sees the moon\'s orbit as slow as the planet\'s own clock, sqrt(1 - 1.5 r_s / r) on its circle (the equivalence principle)', t => {
    const apart = 0.3
    const turnsAt = r => {
      const sky = createSky([
        { name: 'P', mass: 0.01, radius: 0, closest: r / SHADOW_RADII }, { name: 'M', mass: 0, radius: 0, round: 'P', closest: apart / SHADOW_RADII }
      ], { farClock: 1 })
      const own = 2 * Math.PI * Math.sqrt(apart ** 3 / (GM * 0.01))
      const line = () => sky.place(1).map((value, c) => value - sky.place(0)[c])
      let angle = Math.atan2(line()[1], line()[0])
      let turned = 0
      let farthest = 0
      for (let step = 0; step < 1600; step++) {
        sky.fly(own / 40)
        const [x, y] = line()
        const next = Math.atan2(y, x)
        turned += next - angle - 2 * Math.PI * Math.round((next - angle) / (2 * Math.PI))
        angle = next
        farthest = Math.max(farthest, Math.hypot(x, y))
      }
      const pace = Math.sqrt(1 - 1.5 / r)
      const rounds = Math.sqrt(GM / r ** 3) * 40 * own / (2 * Math.PI)
      return { turns: turned / (2 * Math.PI) - rounds * (1 - pace), pace, farthest }
    }
    const far = turnsAt(2500)
    for (const r of [200, 40, 20, 14]) {
      const { turns, pace, farthest } = turnsAt(r)
      t.within(`the moon's turns ${r} r_s from the hole over those far from it`, turns / far.turns, pace / Math.sqrt(1 - 1.5 / 2500), 0.002)
      t.below(`how far it goes from its planet there, as a share of its orbit`, farthest / apart, 1.005)
    }
  })

  // A body beside the hole falls with it, so of a far one's pull the tide alone is left, 2 r / d of it: what is left over of the
  // pull itself (the speed the two do not share, a clock) grows an ellipse 30 times as long at 800 r_s. The bar is two and a
  // half times the ellipse the tide's own drawing out of the circle leaves over five turns
  law('A far body moves what goes round the hole by its tide alone, 2 G m r / d^3: beside one of 64 times the hole 800 r_s off a circle of 10 r_s stays a circle, whose ellipse grows as its tide does', t => {
    const ellipse = (r, d, mass) => {
      const sky = createSky([{ name: 'P', mass: 0, radius: 0, closest: r / SHADOW_RADII }, { name: 'Far', mass, closest: d / SHADOW_RADII, phase: 90 }], { farClock: 1 })
      const turn = 2 * Math.PI * Math.sqrt(r ** 3 / GM)
      let least = Infinity
      let most = 0
      for (let step = 0; step < 300; step++) {
        sky.fly(turn / 60)
        const away = length(sky.place(0))
        least = Math.min(least, away)
        most = Math.max(most, away)
      }
      return { grown: (most - least) / (most + least), tide: 2 * mass * (r / d) ** 3, pull: mass * (r / d) ** 2 }
    }
    for (const [what, r, d, mass] of [['64 of its mass 800 r_s off', 10, 800, 64], ['4 of its mass 200 r_s off', 10, 200, 4]]) {
      const { grown, tide, pull } = ellipse(r, d, mass)
      t.below(`the eccentricity over five turns, over the tide's share of the hole's pull, beside ${what}`, grown / tide, 5)
      t.above(`and what the pull itself is of the tide, beside ${what}`, pull / tide, 9)
    }
  })

  law('A star\'s light among the bodies climbs out of their wells beside the hole\'s, and its motion is the scene\'s, the holes\' centre\'s velocity with it', t => {
    const heavy = [{ name: 'B', mass: 0.7, closest: 6, radius: 0.5 }, { name: 'C', mass: 0.05, closest: 5, phase: 120, radius: 0.2 }]
    const sky = createSky(heavy, { farClock: 1 })
    const draw = createStarDraw(sky.flown)
    const orbiters = createOrbiters(createRandom(1))
    const bodies = createStarBodies()
    Object.assign(bodies[0], { mass: 1, radius: 1, taken: 0 })
    const fly = elapsed => {
      sky.fly(elapsed)
      stepOrbiters(orbiters, 1, 4, 0, 1, elapsed, SHADOW_RADII, bodies, [1, 0, 0, 0, 1, 0, 0, 0, 1], 1, 1, 1, createPaletteSampler([]), null, tuningOf({}), [1, 0, 0, 0, 1, 0], 1, 0, 0, draw)
    }
    fly(0)
    for (let step = 0; step < 40; step++) fly(0.5)
    const place = [orbiters.x[0], orbiters.y[0], orbiters.z[0]]
    const speed = [orbiters.vx[0], orbiters.vy[0], orbiters.vz[0]]
    const away = length(place)
    // Its climb by the wells where it stands, and what each of the two bodies takes
    const doublings = wells => 0.5 * Math.log2(wells)
    const wells = heavy.map((body, i) => 1 - body.mass / length(place.map((value, c) => value - sky.place(i)[c])))
    const light = [...orbiters.drawnLight.subarray(0, 4)]
    t.near('its climb, in doublings', light[3], doublings((1 - 1 / away) * wells[0] * wells[1]), 1e-9)
    t.above('of which the bodies take', -doublings(wells[0] * wells[1]), 0.02)
    // Its motion: as who stands still beside the hole counts it, a length along the radius longer there, then carried by the centre
    const n = place.map(value => value / away)
    const along = dot(speed, n) * (1 / Math.sqrt(1 - 1 / away) - 1)
    const beside = speed.map((value, c) => value + along * n[c])
    const goes = [...sky.flown.goes]
    const gamma = 1 / Math.sqrt(1 - dot(goes, goes))
    const time = gamma * (Math.sqrt(1 + dot(beside, beside)) + dot(goes, beside) * gamma / (gamma + 1))
    t.below('its motion off the sum of the two by Einstein\'s law, c', length(beside.map((value, c) => value + goes[c] * time - light[c])), 1e-9)
    t.above('the centre\'s velocity in it, c', length(goes), 0.05)
  })

  law('A frame\'s length moves no body: the same time in frames of 0.6 and of 7.3 r_s / c ends in one place, and back again where it began', t => {
    const bodies = [{ name: 'A', mass: 0.3, closest: 5, eccentricity: 0.4 }, { name: 'B', mass: 0.05, closest: 12, tilt: 30 }, { name: 'C', mass: 0.001, round: 'B', closest: 0.7 }]
    const fine = createSky(bodies, { farClock: 1, spin: [0, 0, -0.6] })
    const coarse = createSky(bodies, { farClock: 1, spin: [0, 0, -0.6] })
    const start = [0, 1, 2].map(i => fine.place(i))
    const time = 438
    for (let step = 0; step < 730; step++) fine.fly(time / 730)
    for (let step = 0; step < 60; step++) coarse.fly(time / 60)
    for (let i = 0; i < 3; i++) t.below(`body ${i + 1} between the two, r_s`, length(fine.place(i).map((value, c) => value - coarse.place(i)[c])), 2e-6)
    t.below('the centre between the two, r_s', length([0, 1, 2].map(c => fine.flown.centre[c] - coarse.flown.centre[c])), 2e-6)
    for (let step = 0; step < 60; step++) coarse.fly(-time / 60)
    for (let i = 0; i < 3; i++) t.below(`body ${i + 1} back again, r_s`, length(start[i].map((value, c) => value - coarse.place(i)[c])), 2e-6)
  })

  law('A body that passes once comes as near as its Closest, on the hyperbola of its Eccentricity, and leaves the hole the momentum it lost', t => {
    const mass = 0.5
    const e = 3
    const sky = createSky([{ name: 'A', mass, closest: 10, eccentricity: e, phase: -100 }], { knobs: { gravityRelativity: 0 } })
    const { flown } = sky
    t.near('the hole at the pivot before it, r_s', length([...flown.centre]), 0, 1e-9)
    t.near('and at rest, c', length([...flown.centreMoving]), 0, 1e-9)
    const first = sky.moving(0)
    let nearest = Infinity
    // The eccentricity vector of the relative motion, which Newton's law keeps: from the closest approach away
    const vectorOf = () => {
      const r = sky.place(0)
      const v = sky.speed(0)
      const h = cross(r, v)
      return cross(v, h).map((value, c) => value / (GM * (1 + mass)) - r[c] / length(r))
    }
    const before = vectorOf()
    for (let step = 0; step < 3000; step++) {
      sky.fly(0.5)
      nearest = Math.min(nearest, length(sky.place(0)))
    }
    t.within('its eccentricity', length(vectorOf()), e, 1e-7)
    t.below('its vector turned', length(vectorOf().map((value, c) => value - before[c])), 1e-6)
    t.within('its closest, r_s', nearest, 10 * SHADOW_RADII, 1e-5)
    // M V = -m (V + v - v0) of the hole's velocity V, v the body's from it
    const last = sky.moving(0)
    const share = mass / (1 + mass)
    t.below('the hole\'s velocity less what momentum leaves it, c', length([0, 1, 2].map(c => flown.centreMoving[c] + share * (last[c] - first[c]))), 1e-9)
    t.above('that velocity, c', length([...flown.centreMoving]), 0.02)
  })

  law('Two bodies that touch are one, of both masses, both volumes and their common motion, and a hole that takes a body goes on with theirs', t => {
    // Two that fall together far from the hole
    const pair = createSky([{ name: 'A', mass: 0.3, radius: 1, closest: 300 }, { name: 'B', mass: 0.1, radius: 0.5, round: 'A', closest: 3, eccentricity: 0.5, phase: 180 }], { knobs: { gravityRelativity: 0 } })
    const { flown } = pair
    pair.put(1, pair.place(1), pair.speed(0))
    const momentum = () => [0, 1, 2].map(c => flown.centreMoving[c] + [0, 1].reduce((sum, i) => sum + flown.mass[i] * (flown.centreMoving[c] + flown.moving[3 * i + c]), 0))
    pair.fly(0.01)
    const before = momentum()
    let steps = 0
    while (flown.taken[1] === TAKEN_NONE && steps++ < 4000) pair.fly(1)
    t.is('what took the lighter', flown.taken[1], TAKEN_BODY)
    t.is('the mass left', flown.mass[0], 0.3 + 0.1)
    t.within('its radius, r_s', flown.radius[0], Math.cbrt(1 + 0.125) * SHADOW_RADII, 1e-12)
    t.below('their momentum and the hole\'s, before less after', length(momentum().map((value, c) => value - before[c])), 1e-9)
    // One that would be a hole of its own is laid as the least body that holds itself up, and so are two that become one
    const dense = createSky([{ name: 'A', mass: 0.4, radius: 0, closest: 300 }, { name: 'B', mass: 0.4, radius: 0.01, round: 'A', closest: 0.5 }], { knobs: { gravityRelativity: 0 } })
    t.within('the radius of a body of 0.4 of the hole written as a point, r_s', dense.flown.radius[0], LEAST_BODY * 0.4, 1e-12)
    dense.put(1, dense.place(1), dense.speed(0))
    for (let step = 0; step < 4000 && dense.flown.taken[1] === TAKEN_NONE; step++) dense.fly(0.1)
    t.is('what took the lighter of two such', dense.flown.taken[1], TAKEN_BODY)
    t.within('the radius of the one they are, r_s', dense.flown.radius[0], LEAST_BODY * 0.8, 1e-12)
    // A body dropped into the hole
    const fall = createSky([{ name: 'A', mass: 0.3, radius: 0.1, closest: 8 }], { knobs: { gravityRelativity: 0 }, taken: 1.001 })
    fall.put(0, fall.place(0), [0, 0, 0])
    fall.fly(0.01)
    const centre = fall.flown
    const speed = () => [...centre.centreMoving]
    let last = null
    for (let step = 0; step < 4000 && centre.taken[0] === TAKEN_NONE; step++) {
      last = { hole: speed(), body: fall.moving(0) }
      fall.fly(0.05)
    }
    t.is('what took it: the main hole', centre.taken[0], 1)
    t.is('and its mass gone from the pulls', centre.mass[0], 0)
    // The two's common velocity, which their fall leaves as it was
    t.below('the hole\'s velocity after, less the common one before, c', length(speed().map((value, c) => value - (last.hole[c] + 0.3 / 1.3 * last.body[c]))), 1e-6)
  })

  law('The scene steps its star system: the bodies stand from the pivot as the module puts them, the hole is carried by the heavy one\'s pull into the step\'s, the lens\'s and the flows\' places alike, a list of another look lays nothing anew, and a restart lays it from its phases', t => {
    const list = [{ name: 'Star', mass: 0.5, radius: 0.5, closest: 6, heat: 6000 }, { name: 'World', mass: 0.001, closest: 14, phase: 90 }]
    const written = starSystemText(list)
    const { scene, input } = sceneOf(m, { ...AT_REST, blackHoleFollowing: false, starSystem: written })
    scene.advance(1 / 60, input)
    const first = scene.measure()
    t.is('its bodies', first.system.bodies.map(body => body.name).join(' '), 'Star World')
    t.within('the heavy one\'s distance from the hole, r_s', first.system.bodies[0].distance, 6 * SHADOW_RADII, 1e-3)
    // The hole stands off the pivot by the bodies' share, and the step reads it there
    const unit = first.world.rs * scene.frame.step.holeDepth / scene.frame.step.focal
    const rest = sceneOf(m, { ...AT_REST, blackHoleFollowing: false })
    rest.scene.advance(1 / 60, rest.input)
    const moved = (scene.frame.step.holeWorldX - rest.scene.frame.step.holeWorldX) / unit
    t.within('the hole off the pivot, r_s', moved, first.system.centre[0], 1e-4)
    t.within('which is the bodies\' share of their distance', first.system.centre[0], -(0.5 * 6 * SHADOW_RADII + 0.001 * 0) / 1.501, 2e-2)
    for (let step = 0; step < 90; step++) scene.advance(1 / 60, input)
    const later = scene.measure().system
    t.above('how far the heavy one has gone in a second and a half, r_s', length(later.bodies[0].place.map((value, c) => value - first.system.bodies[0].place[c])), 5)
    const repainted = { ...input, settings: { ...input.settings, starSystem: starSystemText(list.map(body => ({ ...body, color: '#ff0000' }))) } }
    scene.advance(0, repainted)
    t.below('where a new colour puts it, from where it was, r_s', length(scene.measure().system.bodies[0].place.map((value, c) => value - later.bodies[0].place[c])), 1e-9)
    scene.restart(input)
    scene.advance(1 / 60, input)
    t.below('after a restart, from its first place, r_s', length(scene.measure().system.bodies[0].place.map((value, c) => value - first.system.bodies[0].place[c])), 1e-9)
    const none = sceneOf(m, { ...AT_REST, blackHoleSize: 0, starSystem: written })
    for (let step = 0; step < 30; step++) none.scene.advance(1 / 60, none.input)
    const bare = none.scene.measure().system
    t.is('with no hole the first body stands at the centre', bare.bodies[0].distance, 0)
    t.within('and the other goes round it', bare.bodies[1].distance, 14 * SHADOW_RADII, 1e-3)
    t.is('and a scene without a list has none', rest.scene.measure().system, null)
    t.is('nor a frame that draws one', rest.scene.frame.system.shown, 0)
    // What it hands the pass that draws them, its time stopped so that no light is late: each where the module has it from
    // the pivot, the camera as many r_s off as the focal length holds
    const stopped = sceneOf(m, { ...AT_REST, blackHoleFollowing: false, systemSpeed: 0, starSystem: written })
    stopped.scene.advance(1 / 60, stopped.input)
    const { centre, bodies } = stopped.scene.measure().system
    const { frame } = stopped.scene
    const depth = frame.step.focal / frame.system.unit
    for (let i = 0; i < 2; i++) t.below(`where body ${i + 1} is drawn from there, r_s`, length(bodies[i].place.map((value, c) => value + (c === 2 ? depth : 0) - frame.system.images[0].place[i][c])), 1e-4)
    t.above('the hole off the pivot meanwhile, r_s', length(centre), 5)
  })

  law('The hole two leave flies off by its merger\'s kick from under its bodies, which keep the velocity they had', t => {
    const sky = createSky([{ name: 'A', mass: 0, closest: 40 }, { name: 'B', mass: 0.1, closest: 20, phase: 90 }], { knobs: { gravityRelativity: 0 } })
    sky.fly(1)
    const kick = [0.01, -0.004, 0.002]
    // The velocities in the scene: the centre's is the kick's own (layKick lays it) and what the system gives it
    const inScene = i => sky.moving(i).map((value, c) => value + sky.flown.centreMoving[c] + sky.kick[c])
    const before = [inScene(0), inScene(1)]
    const centre = [...sky.flown.centreMoving]
    sky.kick = kick
    sky.fly(1e-6)
    for (let i = 0; i < 2; i++) t.below(`body ${i + 1}'s velocity in the scene, before less after, c`, length(inScene(i).map((value, c) => value - before[i][c])), 1e-7)
    t.below('the centre\'s own, before less after, c', length([...sky.flown.centreMoving].map((value, c) => value - centre[c])), 1e-7)
    t.is('nothing of the kick is taken twice', dot(kick, kick) > 0 && sky.flown.kick.join() === kick.join(), true)
  })

  // ---- What the field's step takes of them (step_system.ts) ----
  // Its text run in Node on the numbers a frame hands it, in the scene's units: 88 of them a Schwarzschild radius, light 57
  // a 60 Hz frame, some of the scene's own at the defaults
  const LENGTH = 88
  const LIGHT = 57
  const FAR = 1e4
  const stepPush = () => {
    const step = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    return cutFunction(step, 'systemPush').text
  }
  const PUSH = `float nearest = 1.0e18; float room = 1.0e18; float wide = 1.0e18; vec3 toward = vec3(0.0); float changes = 0.0; bool took;
    vec3 push = systemPush(vec3(fx, fy, fz), vec3(x, y, z), vec3(u, v, w), gone, gone, freely > 0.5, ${LIGHT.toFixed(1)}, nearest, room, wide, toward, changes, took);`
  const numbersOf = (tuning, farClock) => {
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const numbers = new Float32Array(4 * STEP_VECTOR_COUNT)
    numbers[STEP_SLOTS.gravityFalloff] = tuning.gravityFalloff
    numbers[STEP_SLOTS.gravityRelativity] = tuning.gravityRelativity
    numbers[STEP_SLOTS.gravityFarClock] = farClock
    return numbers
  }
  // A hole and three bodies: one within, one as heavy as half the hole and one far heavier farther off
  const THREE = [{ name: 'A', mass: 0.03, closest: 4, phase: -160, radius: 0.1 }, { name: 'B', mass: 0.5, closest: 9, phase: 70, tilt: 25, radius: 0.4 }, { name: 'C', mass: 3, closest: 60, phase: -60, tilt: 60, radius: 1 }]

  law('The field\'s step moves matter among the bodies as the module does: what the card adds to it, read from the numbers a frame hands it, is drawAt\'s at any place, speed and share of the frame, and in a newborn\'s past that of bodies that stand still', [
    ['a lone hole', {}], ['the far camera\'s clock', { farClock: 1 }], ['Spin 0.9', { farClock: 1, spin: [0, 0.4, -0.8] }],
    ['a pair that turns', { farClock: 1, second: { mass: 0.5, gap: 6, rate: Math.sqrt(GM * 1.5 / 6 ** 3) } }],
    ['Gravity 0.5, Pull Falloff 3, Relativity 0.4', { farClock: 0.5, knobs: { gravity: 0.5, gravityFalloff: 3, gravityRelativity: 0.4 } }],
    ['no hole, the first body at the centre', { farClock: 1, mass: 0 }]
  ], (t, [what, scene]) => {
    const sky = createSky(THREE, scene)
    for (let step = 0; step < 12; step++) sky.fly(LIGHT / LENGTH)
    const { flown, tuning } = sky
    const laid = createStepSystem()
    const centre = [310, -120, 6000]
    const text = stepPush()
    const random = createRandom(7)
    const next = () => m.random.nextRandom(random)
    const places = []
    for (const away of [3, 8, 20, 70, 400]) for (let n = 0; n < 6; n++) places.push([(2 * next() - 1) * away, (2 * next() - 1) * away, (2 * next() - 1) * away])
    // beside each body, a radius of it and a half off
    for (let j = 0; j < flown.pulls.count; j++) places.push([0, 1, 2].map(c => flown.pulls.from[3 * j + c] + flown.pulls.radius[j] * [1.2, -0.8, 0.4][c]))
    for (const [how, pace, still] of [['the frame\'s', 1, false], ['at half the field\'s clock', 0.5, false], ['a past\'s', 1, true]]) {
      fillStepSystem(laid, flown, LENGTH, LIGHT, pace, FAR, tuning, ...centre)
      let handed = laid
      if (still) {
        handed = createStepSystem()
        settleStepSystem(handed, laid)
      }
      // A past's bodies stand where the frame begins
      const pulls = still ? { ...flown.pulls, move: flown.pulls.move.map(() => 0) } : flown.pulls
      // The matter's place, the centre's and the body's each stand some 6 000 units off to a float's 4e-4 of one, and the
      // nearest place is 34 from a body: half that thrice on each axis, 8e-5 of its pull
      for (const [read, options, bar] of [['in doubles', {}, 8e-5], ['as a card rounds', CARD, 1.2e-4]]) {
        const run = readGlsl(text, { ...options, uniforms: { u_step: numbersOf(tuning, scene.farClock ?? 0), u_systemHead: handed.head, u_systemBodies: handed.bodies } })
        const out = new Float64Array(3)
        let worst = 0
        let strongest = 0
        for (const place of places) {
          const speed = [0.3 * (2 * next() - 1), 0.3 * (2 * next() - 1), 0.3 * (2 * next() - 1)]
          const gone = next()
          drawAt(pulls, gone, [...place, ...speed], still ? 0 : pace, tuning, out)
          const at = place.map((value, c) => value * LENGTH + centre[c])
          const got = run({ x: at[0], y: at[1], z: at[2], fx: at[0], fy: at[1], fz: at[2], u: speed[0] * LIGHT, v: speed[1] * LIGHT, w: speed[2] * LIGHT, gone, freely: 1 }, PUSH, ['push.x', 'push.y', 'push.z'])
          // As a share of the strongest pull there, one body's or what it pulls the centre with
          let pull = 0
          for (let j = 0; j < pulls.count; j++) {
            const from = [0, 1, 2].map(c => pulls.from[3 * j + c] + pulls.move[3 * j + c] * gone)
            for (const away of [length(place.map((value, c) => value - from[c])), length(from)]) if (away > 0) pull = Math.max(pull, tuning.gravity * GM * pulls.mass[j] / away ** 2)
          }
          strongest = Math.max(strongest, pull)
          worst = Math.max(worst, length(got.map((value, c) => value * LENGTH / LIGHT ** 2 - out[c])) / pull)
        }
        t.below(`${how} push ${read}, off the module's as a share of the strongest pull there, ${what}`, worst, bar)
        if (read === 'in doubles') t.above(`the strongest pull met, c^2 / r_s, ${what}, ${how}`, strongest, 1e-4)
      }
    }
  })

  law('What no body reaches rests in the scene while the holes\' centre goes round, and while a body falls into the hole: the step\'s frame, its velocity and its fall are one motion', t => {
    const drifts = (what, bodies, frames, start, least = 0.03) => {
      const sky = createSky(bodies, { farClock: 1 })
      const { flown, tuning } = sky
      const laid = createStepSystem()
      const numbers = numbersOf(tuning, 1)
      const text = stepPush()
      const seen = cutFunction(m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL), 'systemSeen').text
      const boost = readGlsl(seen)
      const { SYSTEM_SLOTS } = m.step_system_rows
      const vector = (head, name) => ['X', 'Y', 'Z'].map(axis => head[SYSTEM_SLOTS[name + axis]])
      const carried = (u, by) => boost({ a: u[0] / LIGHT, b: u[1] / LIGHT, c: u[2] / LIGHT, d: by[0] / LIGHT, e: by[1] / LIGHT, f: by[2] / LIGHT }, 'vec3 s = systemSeen(vec3(a, b, c), vec3(d, e, f));', ['s.x', 's.y', 's.z']).map(value => value * LIGHT)
      const read = readGlsl(text)
      const at = start.map(value => value * LENGTH)
      let kept = [0, 0, 0]
      let farthest = 0
      let fastest = 0
      let went = [0, 0, 0]
      for (let frame = 0; frame < frames; frame++) {
        sky.fly(LIGHT / LENGTH)
        went = went.map((value, c) => value + flown.moved[c])
        fillStepSystem(laid, flown, LENGTH, LIGHT, 1, 0, tuning, went[0] * LENGTH, went[1] * LENGTH, went[2] * LENGTH)
        const { head } = laid
        const moved = vector(head, 'moved')
        // As stepSpace enters the frame: born beside a centre at rest it takes the centre's velocity whole, then what no pull gave
        const jump = frame === 0 ? moved.map((value, c) => 2 * value - head[SYSTEM_SLOTS.goesX + c]) : vector(head, 'jump')
        kept = carried(kept, jump.map(value => -value))
        for (let c = 0; c < 3; c++) at[c] += moved[c]
        for (const gone of [0, 1]) {
          const push = read({ x: at[0], y: at[1], z: at[2], fx: at[0], fy: at[1], fz: at[2], u: kept[0], v: kept[1], w: kept[2], gone, freely: 0 }, PUSH, ['push.x', 'push.y', 'push.z'],
            { u_step: numbers, u_systemHead: head, u_systemBodies: laid.bodies })
          const time = Math.sqrt(1 + dot(kept, kept) / LIGHT ** 2)
          for (let c = 0; c < 3; c++) kept[c] += 0.5 * push[c] / time
          if (gone === 0) for (let c = 0; c < 3; c++) at[c] += kept[c] / Math.sqrt(1 + dot(kept, kept) / LIGHT ** 2)
        }
        farthest = Math.max(farthest, length(went))
        fastest = Math.max(fastest, length(flown.goes))
      }
      t.above(`how far the centre went from where it began, r_s, ${what}`, farthest, 1)
      t.below(`how far the matter went, as a share of that, ${what}`, length(at.map((value, c) => value / LENGTH - start[c])) / farthest, 5e-3)
      t.above(`the centre's greatest velocity, c, ${what}`, fastest, least)
    }
    drifts('beside a companion of 0.6 on a circle', [{ name: 'A', mass: 0.6, closest: 9 }], 900, [900, -300, 200])
    drifts('beside one on an ellipse', [{ name: 'A', mass: 0.6, closest: 9, eccentricity: 0.4 }], 900, [900, -300, 200])
    drifts('as one falls into the hole', [{ name: 'A', mass: 0.3, closest: 1.2, eccentricity: 0.9, phase: 175 }], 300, [900, -300, 200], 0.01)
  })

  // The closed form's reach is what is held: near its photon sphere, inside which a body takes every ray, the logarithm stands
  // for the elliptic integral. Beside a star of the hole's own mass 8% of the short side across, 0.04 radians is 38 px at
  // 1080p within 0.1 radii of what its face covers, and 1e-4 a tenth of one
  law('A body bends the light of the sky as a hole of its mass does: the turn of a ray past it is that of the ray followed round such a hole from where the camera stands, and the ring its mass draws stands where it is', t => {
    const { createSystemLens, systemBent } = m.system_lens
    const { CRITICAL_IMPACT } = m.units
    const lens = createSystemLens()
    // How far off the ray followed (traceSweep) the sky's light comes from, a body of the hole's mass "far" off straight ahead
    const miss = (far, theta) => {
      lens.set([1, 1, 0, 0, 0, 0, far, 1])
      const out = [0, 0, 0]
      const ray = [Math.sin(theta), 0, Math.cos(theta)]
      systemBent(lens, [0, 0, 1], ray, ray, out)
      const cameFrom = Math.PI - m.lens_trace.traceSweep(theta, 1 / far)
      return Math.abs(Math.atan2(out[0], out[2]) - cameFrom)
    }
    for (const far of [8, 28.9, 300]) {
      const thetaOf = b => Math.asin(b * Math.sqrt(1 - 1 / far) / far)
      for (const [b, bar] of [[2.8, 0.03], [3.2, 0.015], [5, 0.004], [7.5, 0.0015], [14, 5e-4], [28, 1e-4]]) {
        if (b > 0.95 * far) continue
        t.below(`from ${far} r_s off, a ray of the impact parameter ${b}: its turn off the ray's followed, radians`, miss(far, thetaOf(b)), bar)
      }
      for (const degrees of [90, 130, 175]) t.below(`from ${far} r_s off, a ray ${degrees} degrees from the body`, miss(far, degrees * Math.PI / 180), 0.04 / far)
    }
    // The Einstein ring: where the light comes from straight behind the body
    const far = 28.9
    let low = Math.asin(CRITICAL_IMPACT * 1.05 / far)
    let high = 0.9
    const straight = theta => {
      const out = [0, 0, 0]
      const ray = [Math.sin(theta), 0, Math.cos(theta)]
      lens.set([1, 1, 0, 0, 0, 0, far, 1])
      systemBent(lens, [0, 0, 1], ray, ray, out)
      return out[0]
    }
    for (let round = 0; round < 60; round++) {
      const middle = 0.5 * (low + high)
      if (straight(middle) < 0) low = middle
      else high = middle
    }
    t.within('the ring it draws the sky straight behind it into, in the radii of the shadow a hole of its mass would show', Math.tan(low) / m.lens_trace.shadowSeen(1 / far), m.lens_trace.ringRatio(1 / far), 5e-4)
  })

  // ---- What is drawn of it (src/lib/system_light.ts, src/lib/system_shaders.ts) ----

  const { SYSTEM_IMAGES, createSystemFrame, facedRadius, layBodySeen, layStarSystem, shadesOf, shineLevel, starShine } = m.system_light

  // The frame laid of a sky as a still camera sees it that looks straight at its centre from `far` of the hole's
  // Schwarzschild radii, 30 CSS px each, at the page's own knobs: the camera's directions are the scene's
  const UNIT = 30
  const POSE = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1]
  function drawnOf (sky, frame, { far = 60, knobs = {}, light = {} } = {}) {
    const { flown, holes } = sky
    const FOCAL = far * UNIT
    const state = { ...m.particle_store.useParticleStore.getState(), systemSpeed: 1, ...knobs }
    const seen = k => {
      if (!(holes.masses[k] > 0)) return { front: 0, shadow: 0, x: 0, y: 0 }
      const at = [0, 1, 2].map(c => flown.centre[c] + holes.places[3 * k + c])
      const front = (far + at[2]) * UNIT
      return { front, shadow: SHADOW_RADII * holes.masses[k] * UNIT * FOCAL / front, x: at[0] * UNIT * FOCAL / front, y: at[1] * UNIT * FOCAL / front }
    }
    const main = seen(0)
    const second = seen(1)
    flown.unit = UNIT
    layStarSystem(frame, flown, holes, state, {
      focal: FOCAL, holeDepth: 1, pivotAway: FOCAL, vanishX: 0, vanishY: 0, rayImage: 1, ball: new Float32Array(8), holeFront: main.front, holeSeen: main.shadow, holeX: main.x, holeY: main.y,
      companionFront: second.front, companionSeen: second.shadow, companionX: second.x, companionY: second.y, expansion: 0, expansionRedshift: 0, light: UNIT,
      gravityRedshift: 1, cameraClimb: 0, particleDoppler: 1, particleBeam: 4, ...light
    }, { x: 0, y: 0 }, { kickedX: flown.centre[0] * UNIT, kickedY: flown.centre[1] * UNIT, kickedZ: flown.centre[2] * UNIT }, POSE, null)
    return frame
  }

  // Skies, and how far off their bodies may be drawn from where they were, r_s: at the image straight past the hole and at
  // the one the long way round, whose light is older (the simplification of system_light.ts's header, its second fact)
  const MISSES = [
    ['two worlds on round orbits', [{ name: 'A', closest: 5, tilt: 70 }, { name: 'B', closest: 10, tilt: 80, phase: 100 }], {}, [0.01, 0.02]],
    ['a star of a twentieth of the hole, its planet and its moon', [{ name: 'Sun', mass: 0.05, closest: 12, tilt: 70, heat: 5800 }, { name: 'Earth', mass: 0.002, round: 'Sun', closest: 1.6, tilt: 60 }, { name: 'Moon', mass: 0.00001, radius: 0.05, round: 'Earth', closest: 0.2, tilt: 40 }], {}, [0.12, 0.4]],
    ['a star of half the hole and a far world', [{ name: 'Sun', mass: 0.5, closest: 7, tilt: 70, heat: 5800 }, { name: 'Far', closest: 20, tilt: 60, phase: 80 }], {}, [0.012, 0.12]],
    ['two heavy stars and a world', [{ name: 'Sun', mass: 0.3, closest: 6, tilt: 70, heat: 5800 }, { name: 'Red', mass: 0.2, closest: 16, tilt: 60, phase: 80 }, { name: 'Far', closest: 30, tilt: 60, phase: -60 }], {}, [0.2, 0.35]],
    ['no hole: a sun, its planet and its moon', [{ name: 'Sun', mass: 1, heat: 5800 }, { name: 'Earth', mass: 0.01, closest: 5, tilt: 70 }, { name: 'Moon', mass: 0.0001, radius: 0.05, round: 'Earth', closest: 0.5, tilt: 40 }], { mass: 0 }, [0.0003, 0.0003]],
    ['an orbit of the eccentricity 0.6 from 5 out', [{ name: 'A', closest: 5, eccentricity: 0.6, tilt: 70, phase: 40 }], {}, [0.003, 0.025]],
    ['one from 2.5 out', [{ name: 'A', closest: 2.5, eccentricity: 0.6, tilt: 70, phase: 40 }], {}, [0.04, 0.15]],
    ['a round one at 2.5, Spin 0.9', [{ name: 'A', closest: 2.5, tilt: 60 }], { spin: [0, 0.4, -0.8] }, [0.07, 0.2]],
    ['a round one at 5, Spin 0.9', [{ name: 'A', closest: 5, tilt: 60 }], { spin: [0, 0.4, -0.8] }, [0.015, 0.035]],
    ['a pair of holes that turns', [{ name: 'A', closest: 12, tilt: 70 }], { second: { mass: 0.5, gap: 6, rate: Math.sqrt(GM * 1.5 / 6 ** 3) } }, [0.015, 0.06]]
  ]
  law('A body is drawn where its light left it', t => {
    const STEP = 0.25
    const FAR = 60
    for (const [name, list, sky, bars] of MISSES) {
      const flown = createSky(list, { farClock: 1, ...sky })
      const stood = []
      const fly = steps => {
        for (let step = 0; step < steps; step++) {
          flown.fly(STEP)
          stood.push(list.map((_, i) => flown.place(i).map((value, c) => value + flown.flown.centre[c])))
        }
      }
      // Frames over an orbit, each held against the past before it and the way flown after it
      const frames = []
      fly(800)
      for (let k = 0; k < 12; k++) {
        fly(180)
        frames.push([stood.length - 1, drawnOf(flown, createSystemFrame(), { far: FAR })])
      }
      fly(800)
      for (let m = 0; m < SYSTEM_IMAGES; m++) {
        let worst = 0
        let longest = 0
        let drawn = 0
        for (const [now, frame] of frames) {
          const image = frame.images[m]
          for (let slot = 0; slot < image.count; slot++) {
            const i = image.order[slot]
            const row = now - image.speed[i][3] / STEP
            const a = stood[Math.floor(row)][i]
            const b = stood[Math.floor(row) + 1][i]
            const miss = length(a.map((value, c) => value + (b[c] - value) * (row - Math.floor(row)) + (c === 2 ? FAR : 0) - image.place[i][c]))
            worst = Math.max(worst, miss)
            longest = Math.max(longest, Math.abs(image.speed[i][3]))
            drawn++
          }
        }
        t.below(`${name}, image ${m + 1}, ${drawn} drawn, up to ${longest.toFixed(1)} r_s / c off: the miss, r_s`, worst, bars[m])
      }
    }
  })

  law('A body\'s lattice leaves no gap in its face: not on the line from the camera through a hole or, with none, through its own middle, nor where its two images meet on the ring', t => {
    // The vertex shader's own main, a point of the lattice at a time, on a card's floats: where each lands, pixels, and
    // which points of the face lie in none of the triangles the pass joins them by (system_pass.ts)
    const WIDE = 1000
    const [AROUND, ALONG] = [40, 16]
    const { RAY_IMAGE_CHANNELS, RAY_IMAGE_ROWS, RAY_IMAGE_SIDE, rayImageTable } = m.ray_image
    const { LIGHT_TIME_CHANNELS, LIGHT_TIME_COLUMNS, LIGHT_TIME_HEIGHT, lightTimeTable } = m.light_time
    const main = cutFunction(m.system_shaders.systemBodyVertexShaderSource, 'main').text.replaceAll('gl_VertexID', 'u_id').replaceAll('gl_Position', 'placed')
    const run = readGlsl(`uniform int u_id;\nvec4 placed;\n${main}`, {
      ...CARD,
      uniforms: {
        u_resolution: [WIDE, WIDE],
        u_rayImage: table(RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, rayImageTable(), { channels: RAY_IMAGE_CHANNELS }),
        u_behindShape: table(1, 1, [1]),
        u_lightTime: table(LIGHT_TIME_COLUMNS, LIGHT_TIME_HEIGHT, lightTimeTable(), { channels: LIGHT_TIME_CHANNELS })
      }
    })
    // One image of a ball at `place`, `radius` wide, its hole (if any) 60 r_s off in the middle of the picture
    const FAR = 60
    const imageOf = (place, radius, { hole = false, rayImage = 1, second = 0, speed = NONE } = {}) => {
      const handed = {
        u_bodyAt: [...place, radius],
        u_bodyGoes: [...speed, 0],
        u_bodyMain: hole ? [WIDE / 2, WIDE / 2, SHADOW_RADII * WIDE / FAR, FAR] : NONE.concat(0),
        u_bodyEye: [WIDE / 2, WIDE / 2, WIDE, rayImage],
        u_bodyLens: [1, 0, 0, 0.1],
        u_bodyLattice: [AROUND, ALONG, second, 0]
      }
      const points = Array.from({ length: (AROUND + 1) * (ALONG + 1) }, (_, id) => run({}, 'main();', ['placed.x', 'placed.y'], { ...handed, u_id: id }).map(at => (at + 1) * WIDE / 2))
      const triangles = []
      for (let i = 0; i < AROUND; i++) {
        for (let j = 0; j < ALONG; j++) {
          const at = i * (ALONG + 1) + j
          triangles.push([at, at + 1, at + ALONG + 1], [at + ALONG + 1, at + 1, at + ALONG + 2])
        }
      }
      return { points, triangles: triangles.map(corners => corners.map(corner => points[corner])) }
    }
    const side = ([ax, ay], [bx, by], [x, y]) => (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    const holds = ([a, b, c], at) => {
      const sides = [side(a, b, at), side(b, c, at), side(c, a, at)]
      return sides.every(one => one >= 0) || sides.every(one => one <= 0)
    }
    const bare = (points, images) => points.filter(at => !images.some(image => image.triangles.some(triangle => holds(triangle, at)))).length
    // Points strewn evenly over a ring from `inner` to `outer` pixels round `middle`, by the golden angle
    const strewn = (count, [x, y], inner, outer) => Array.from({ length: count }, (_, k) => {
      const r = Math.sqrt(inner * inner + (outer * outer - inner * inner) * (k + 0.5) / count)
      return [x + r * Math.cos(2.39996323 * k), y + r * Math.sin(2.39996323 * k)]
    })
    for (const [what, place, radius, scene] of [
      ['no hole, in the middle of the picture', [0, 0, 60], 2, {}],
      ['no hole, aside', [11, -7, 60], 2, {}],
      ['behind a hole, Ray Image 0', [0, 0, 80], 2, { hole: true, rayImage: 0 }],
      ['right before a hole', [0, 0, 40], 1, { hole: true }],
      ['right before a hole and coming at a tenth of light\'s speed', [0, 0, 40], 1, { hole: true, speed: [0, 0, -0.1] }],
      ['aside of a hole', [9, 4, 66], 2, { hole: true }]
    ]) {
      const image = imageOf(place, radius, scene)
      const middle = [0, 1].map(c => WIDE / 2 + WIDE * place[c] / place[2])
      // Beside a hole its image is moved: the middle of the lattice's own points stands for the face's
      const seen = what === 'aside of a hole' ? [0, 1].map(c => image.points.reduce((sum, point) => sum + point[c], 0) / image.points.length) : middle
      const wide = radius * WIDE / place[2]
      for (const [k, [where, reach]] of [['a hundredth of a pixel of its middle', 0.01], ['half a pixel', 0.5], ['nine tenths of its radius', 0.9 * wide]].entries()) {
        t.is(k === 0 ? `${what}: of 1 000 points within ${where}, in no triangle` : `within ${where}`, bare(strewn(1000, seen, 0, reach), [image]), 0)
      }
    }
    // Behind the hole, on the line: the straight image stands outside the ring and the one the long way round inside it
    const images = [0, 1].map(second => imageOf([0, 0, 90], 2, { hole: true, second }))
    const off = images.map(image => image.points.map(([x, y]) => Math.hypot(x - WIDE / 2, y - WIDE / 2)).sort((a, b) => a - b))
    const [outer, inner] = off.map(all => all[Math.floor(all.length / 2)])
    t.above('behind a hole: the ring its two images meet on, pixels from the middle of the one to that of the other', outer - inner, 1)
    t.is('of 4 000 points between them, in no triangle of either', bare(strewn(4000, [WIDE / 2, WIDE / 2], inner, outer), images), 0)
    // Off the line, the line still through the ball: each image is a ring yet, and the hole's shadow lies in it bare
    const shadow = SHADOW_RADII * WIDE / FAR
    for (const place of [[0.7, 0.3, 74], [-1.2, 0.9, 90], [0.2, -1.6, 66]]) {
      const rings = [0, 1].map(second => imageOf(place, 2, { hole: true, second }))
      const inside = strewn(500, [WIDE / 2, WIDE / 2], 0, 0.95 * shadow)
      t.is(`behind a hole and ${Math.hypot(place[0], place[1]).toFixed(1)} r_s off the line, ${place[2] - FAR} behind: of 500 places of the shadow, in a triangle`, inside.length - bare(inside, rings), 0)
    }
  })

  law('A body turns the way it goes round, about an axis no more than 25 degrees off its orbit\'s', t => {
    for (const [tilt, node] of [[0, 0], [30, 50], [78, 0], [78, 130], [150, -70]]) {
      const sky = createSky([{ name: 'A', mass: 0.5, radius: 1, closest: 6, tilt, node, phase: 50 }, { name: 'B', mass: 0, closest: 9, tilt, node }])
      const first = drawnOf(sky, createSystemFrame(), { knobs: { systemSpeed: 0 } }).images[0].turned.map(turned => [...turned])
      const orbit = cross(sky.place(0), sky.moving(0)).map(value => value / length(cross(sky.place(0), sky.moving(0))))
      sky.fly(1)
      const then = drawnOf(sky, createSystemFrame(), { knobs: { systemSpeed: 0 } }).images[0].turned
      for (let i = 0; i < 2; i++) {
        const axis = first[i].slice(3, 6)
        t.above(`tilt ${tilt}, its side ${node}: the cosine between body ${i + 1}'s axis and its orbit's`, dot(axis, orbit), Math.cos(25 * Math.PI / 180) - 1e-6)
        t.above('and how far it has turned that way', dot(cross(first[i].slice(0, 3), then[i].slice(0, 3)), axis), 1e-4)
      }
    }
  })

  law('A body\'s light is shifted by its own clock and its motion: on a circle round a still hole and one that spins it is the metric\'s', t => {
    // A circle in the equator of a hole whose spin points along z, `turns` 1 with the spin and -1 against it: the rate it
    // turns at by the far clock, and what light of the angular momentum over the energy "lambda" leaves it shifted by,
    // 1 / (u^t (1 - Omega lambda))
    const out = new Float64Array(7)
    for (const [spin, r, turns] of [[0, 3.5, 1], [0, 6, 1], [0, 15, 1], [0.9, 2.5, 1], [0.9, 6, 1], [0.9, 6, -1], [0.998, 1.5, 1]]) {
      const a = 0.5 * spin
      const omega = turns * Math.sqrt(GM) / (r ** 1.5 + turns * a * Math.sqrt(GM))
      const round = r * r + a * a + a * a / r
      const clock = 1 / Math.sqrt(1 - 1 / r + 2 * a * omega / r - round * omega * omega)
      const holes = createSystemHoles()
      holes.masses[0] = 1
      holes.spins[2] = spin
      layBodySeen([r, 0, 0, 0, omega * r, 0], holes, [0, 0, 0, 0, 0, 0], true, 1, out)
      const shift = way => 2 ** out[6] * (1 + dot(out.subarray(3, 6), way)) / (Math.hypot(1, out[0], out[1], out[2]) - dot(out, way))
      const drag = a / (r * Math.sqrt(round))
      const lapse = Math.sqrt((r * r - r + a * a) / round)
      const name = `Spin ${spin}, ${r} r_s off, ${turns > 0 ? 'with' : 'against'} it`
      t.within(`${name}: light that leaves straight up`, shift([0, 0, 1]), 1 / clock, 1e-9)
      t.within(`${name}: straight out from the hole`, shift([1, 0, 0]), 1 / clock, 1e-9)
      for (const way of [1, -1]) t.within(`${name}: ${way * turns > 0 ? 'ahead' : 'behind'}`, shift([0, way, 0]), 1 / (clock * (1 - omega * way * Math.sqrt(round) / (lapse + way * drag))), 1e-9)
    }
    // Beside two holes each one's own law is taken in turn: with a second of next to no mass far off, the first's
    const holes = createSystemHoles()
    holes.masses.set([1, 1e-9])
    holes.places[3] = 1e6
    layBodySeen([12, 0, 0, 0, Math.sqrt(GM / 12), 0], holes, [0, 0, 0, 0, 0, 0], true, 1, out)
    t.within('beside a pair whose second weighs nothing, 12 r_s from the first', 2 ** out[6] / Math.hypot(1, out[0], out[1], out[2]), Math.sqrt(1 - 1.5 / 12), 4e-3)
    // As a frame lays it beside a pair that turns, its time stopped so no light is late: each hole goes as its circle has it
    const [gap, second] = [6, 0.5]
    const rate = Math.sqrt(GM * (1 + second) / gap ** 3)
    const sky = createSky([{ name: 'A', closest: 12, tilt: 70, heat: 5800 }], { farClock: 1, second: { mass: second, gap, rate } })
    sky.fly(0.5)
    const { motion } = drawnOf(sky, createSystemFrame(), { knobs: { systemSpeed: 0 } }).images[0]
    const goes = [-Math.sin(rate * sky.time), Math.cos(rate * sky.time), 0].map(value => value * gap * rate / (1 + second))
    layBodySeen([...sky.place(0), ...sky.moving(0)], sky.holes, [...goes.map(value => -second * value), ...goes], true, 1, out)
    for (const [c, side] of ['across', 'down', 'along'].entries()) t.near(`beside a pair that turns, as a frame lays it: how fast it goes ${side} the line of sight`, motion[0][c], out[c], 1e-7)
    t.near('and the doublings its light gains out of the two wells', motion[0][3], out[6], 1e-6)
  })

  law('A body is seen as large and as far round its limb as its own mass bends the light of its face, and the sky\'s light comes down to there', t => {
    // Light round a ball of the radius 1 and the Schwarzschild radius u, followed: w = 1 / r goes by w'' = -w + 3/2 u w^2 over
    // the angle round the middle. Out from the ground at the sine s from the zenith until it is far; and in from afar at the
    // impact b, how near it comes, 1 / w at the most, or the ground
    const STEP = 1e-3
    const stepped = (u, w, v) => {
      const pull = at => -at + 1.5 * u * at * at
      const [a1, b1] = [v, pull(w)]
      const [a2, b2] = [v + 0.5 * STEP * b1, pull(w + 0.5 * STEP * a1)]
      const [a3, b3] = [v + 0.5 * STEP * b2, pull(w + 0.5 * STEP * a2)]
      const [a4, b4] = [v + STEP * b3, pull(w + STEP * a3)]
      return [w + STEP / 6 * (a1 + 2 * a2 + 2 * a3 + a4), v + STEP / 6 * (b1 + 2 * b2 + 2 * b3 + b4)]
    }
    const roundTo = (u, s) => {
      let [w, v, turn] = [1, -Math.sqrt((1 - u) * (1 / (s * s) - 1)), 0]
      while (turn < 40) {
        const [next, goes] = stepped(u, w, v)
        if (next <= 0) return turn + w / -v
        ;[w, v, turn] = [next, goes, turn + STEP]
      }
      return turn
    }
    const meets = (u, b) => {
      let [w, v] = [0, 1 / b]
      for (let turn = 0; turn < 40 && w < 1 && v > 0; turn += STEP) [w, v] = stepped(u, w, v)
      return w >= 1
    }
    const text = cutFunction(m.system_shaders.systemBodyFragmentShaderSource, 'faceTurn').text
    for (const [name, card, more] of [['in doubles', {}, 0], ['as a card rounds it', CARD, 3e-5]]) {
      const run = readGlsl(text, card)
      for (const [deep, bar] of [[0.01, 1e-5], [0.2, 1e-5], [1 / 3, 1e-5], [0.45, 2e-5], [0.55, 1e-4], [0.62, 6e-4], [0.8, 2e-2]]) {
        const reach = facedRadius(1, deep) * Math.sqrt(1 - deep)
        let worst = 0
        for (let k = 1; k <= 20; k++) {
          const leaves = reach * (deep > 2 / 3 ? 0.97 : 1) * k / 20
          worst = Math.max(worst, Math.abs(run({ leaves, up: Math.sqrt(Math.max(1 - leaves * leaves, 0)), deep }, 'float turn = faceTurn(leaves, up, deep);', ['turn'])[0] - roundTo(deep, leaves)))
        }
        t.below(`${name}, a ball of ${(1 / deep).toFixed(2)} of its Schwarzschild radii: how far round it the face's light left it, radians, the worst of twenty places`, worst, bar + more)
      }
    }
    for (const deep of [0.1, 1 / 3, 0.6, 0.8]) {
      const seen = facedRadius(1, deep)
      t.is(`the sky's ray a thousandth outside the size a ball of ${(1 / deep).toFixed(2)} is seen at passes it`, meets(deep, seen * 1.001), false)
      t.is('and a thousandth inside it ends on its ground', meets(deep, seen * 0.999), true)
    }
    // As a frame lays it: a star alone, twice as wide as its horizon
    const star = createSky([{ name: 'Dense', mass: 1, radius: 2 / SHADOW_RADII, heat: 9000 }], { mass: 0 })
    const image = drawnOf(star, createSystemFrame(), { knobs: { systemSpeed: 0 } }).images[0]
    t.within('a star of two of its Schwarzschild radii is laid as large as it is seen', image.place[0][3], 2 * Math.SQRT2, 1e-6)
    for (const [c, [what, value]] of [['its well', 0.5], ['the sine its limb leaves at', 1], ['its ground', 2]].entries()) t.within(`beside it ${what}`, image.well[0][c], value, 1e-6)
    // What falls on its ground (the fifth simplification of system_shaders.ts's header)
    for (const [deep, bar] of [[0.05, 1e-3], [0.2, 5e-3], [1 / 3, 2e-2]]) {
      let worst = 0
      for (let k = 1; k <= 40; k++) {
        const up = Math.sqrt(1 - (k / 40) ** 2)
        worst = Math.max(worst, Math.abs(deep + (1 - deep) * Math.cos(roundTo(deep, k / 40)) - up))
      }
      t.below(`the light a star throws on a world of ${(1 / deep).toFixed(1)} of its Schwarzschild radii: the cosine it comes down at, off nature's`, worst, bar)
    }
  })

  law('The light on a world is counted from the nearest world of the brightest star, and falls as the square of the distance from there', t => {
    const power = body => facedRadius(body.radius * SHADOW_RADII, body.mass) ** 2 * body.light * starShine(body.heat, { r: 0, g: 0, b: 0 })
    const LISTS = [
      ['a star\'s own worlds before one nearer the hole', [{ name: 'Sun', mass: 0.1, radius: 1.3, closest: 20, heat: 5800, light: 2 }, { name: 'A', mass: 0, round: 'Sun', closest: 4, color: '#4f7fb0' }, { name: 'B', mass: 0, round: 'Sun', closest: 7, color: '#4f7fb0' }, { name: 'C', closest: 3, color: '#4f7fb0' }], true, 0, 4],
      ['the brightest of two, by its size, heat and light', [{ name: 'Cool', radius: 1, closest: 20, heat: 4000, light: 1 }, { name: 'Hot', radius: 0.5, closest: 40, heat: 20000 }, { name: 'A', round: 'Cool', closest: 3 }, { name: 'B', round: 'Hot', closest: 5 }], true, 1, 5],
      ['with no world of its own, the nearest to the hole', [{ name: 'Sun', radius: 0.8, closest: 6, heat: 5000 }, { name: 'A', closest: 9 }, { name: 'B', closest: 5 }], true, 0, 5],
      ['with no hole, those that go round the first', [{ name: 'Sun', radius: 1, heat: 6000 }, { name: 'A', closest: 3.5 }, { name: 'B', closest: 6 }], false, 0, 3.5],
      ['and a world the star itself goes round', [{ name: 'A' }, { name: 'Moon', closest: 3 }, { name: 'Sun', radius: 1, heat: 6000, closest: 9 }], false, 2, 9]
    ]
    for (const [name, list, holes, star, near] of LISTS) {
      const read = readStarSystem(starSystemText(list))
      t.within(`${name}: the light there`, shineLevel(read, holes) * power(read[star]) / (near * SHADOW_RADII) ** 2, 1, 1e-12)
    }
    t.is('and with no star, none', shineLevel(readStarSystem(starSystemText([{ name: 'A' }])), true), 0)
    // As a frame lays it, the time stopped so no light is late, and none shifted: what each world is given at its middle
    const sky = createSky(LISTS[0][1], {})
    const image = drawnOf(sky, createSystemFrame(), { knobs: { systemSpeed: 0 }, light: { gravityRedshift: 0, particleDoppler: 0 } }).images[0]
    // drawn twice: a colour is read once and kept, and a star's between two worlds of one colour leaves theirs alone
    const { ground } = drawnOf(sky, drawnOf(sky, createSystemFrame()))
    for (const [c, value] of [0x4f, 0x7f, 0xb0].entries()) t.within(`the ground it falls on is the world's own Colour, ${'rgb'[c]}`, ground[1][c], (value / 255) ** 2.2, 1e-6)
    for (const [i, light] of [[1, 1], [2, (4 / 7) ** 2]]) {
      const [x, y, z] = image.others[i]
      const [power, kelvin] = image.shine[i]
      t.within(`the frame's light on world ${i} of the star's own`, power * starShine(kelvin, { r: 0, g: 0, b: 0 }) / (x * x + y * y + z * z), light, 1e-5)
    }
  })

  law('A star rises over a world\'s horizon as its disc does, and an eclipse takes what the two discs share', t => {
    const text = cutFunction(m.system_shaders.systemBodyFragmentShaderSource, 'starOver', ['discsOver']).text
    // The disc's light over the horizon, summed over its rings
    const summed = (cosine, sine) => {
      const [most, up] = [Math.asin(sine), Math.sqrt(1 - cosine * cosine)]
      let sum = 0
      for (let i = 0; i < 400; i++) {
        const off = most * (i + 0.5) / 400
        let ring = 0
        for (let k = 0; k < 400; k++) ring += Math.max(cosine * Math.cos(off) + up * Math.sin(off) * Math.cos(Math.PI * (k + 0.5) / 400), 0)
        sum += ring * Math.sin(off)
      }
      return sum * most / 400 * 2 * Math.PI / 400 / (Math.PI * sine * sine)
    }
    // The share of one disc under another, summed over strips square to the line of their middles
    const strips = (star, other, apart) => {
      let sum = 0
      for (let i = 0; i < 20000; i++) {
        const x = star * (2 * (i + 0.5) / 20000 - 1)
        sum += Math.min(Math.sqrt(star * star - x * x), Math.sqrt(Math.max(other * other - (x - apart) ** 2, 0)))
      }
      return sum * 2 * star / 20000 * 2 / (Math.PI * star * star)
    }
    for (const [name, card] of [['in doubles', {}], ['as a card rounds it', CARD]]) {
      const run = readGlsl(text, card)
      const [bar, disc] = card === CARD ? [2e-3, 2e-3] : [2e-5, 1e-5]
      for (const sine of [0.01, 0.049, 0.05, 0.2, 0.7, 0.98]) {
        for (const share of [-1.1, -0.8, -0.3, 0, 0.3, 0.8, 1.01]) {
          const cosine = Math.min(Math.max(share * sine, -0.999), 0.999)
          t.near(`${name}: a star of the sine ${sine}, its middle ${share} of that over the horizon`, run({ cosine, sine }, 'float over = starOver(cosine, sine);', ['over'])[0], summed(cosine, sine), bar)
        }
      }
      for (const [star, other, apart] of [[0.3, 0.1, 0.05], [0.3, 0.1, 0.25], [0.3, 0.3, 0.2], [0.3, 0.5, 0.25], [0.3, 0.5, 0.1], [0.01, 0.012, 0.007], [0.3, 0.2, 0.6]]) {
        t.near(`${name}: a star of ${star} behind a disc of ${other}, ${apart} apart`, run({ star, other, apart }, 'float over = discsOver(star, other, apart);', ['over'])[0], strips(star, other, apart), disc)
      }
    }
  })

  law('A world is told of every body that may stand before its star, and of none that cannot', t => {
    // A star of 2 ten off and a body of 0.4 between them, moved out across the line: the widest it covers of the star's
    // disc from any place of a world of 0.7
    const [star, away, wide, world] = [2, 10, 0.4, 0.7]
    const covers = (along, aside) => {
      for (let i = 0; i <= 720; i++) {
        const angle = Math.PI * i / 720
        const at = [world * Math.cos(angle), world * Math.sin(angle)]
        const [sx, sy, ox, oy] = [away - at[0], -at[1], along - at[0], aside - at[1]]
        const [far, near] = [Math.hypot(sx, sy), Math.hypot(ox, oy)]
        // the star's disc or a part of it over that place's horizon, on the body's side
        const rises = Math.asin(Math.min((sx * at[0] + sy * at[1]) / (far * world), 1)) + Math.asin(star / far)
        const apart = Math.acos(Math.min((sx * ox + sy * oy) / (far * near), 1))
        if (rises > 0 && near < far && apart < Math.asin(star / far) + Math.asin(wide / near)) return true
      }
      return false
    }
    for (const along of [1.5, 4, 7]) {
      let [reached, told] = [0, 0]
      for (let aside = 0; aside < 4; aside += 0.01) {
        if (covers(along, aside)) reached = aside
        if (shadesOf([0, 0, 0, 0, away, 0, 0, star, along, aside, 0, wide], [0, 0, 1, 5800, 0, 0], 3, world) === 4) told = aside
      }
      t.near(`a body ${along} of the ${away} to the star: how far off the line it is told of`, told, reached, 0.03)
    }
  })

  law('A body that was taken is drawn until the light it gave off before has come', t => {
    // One falls into the hole; another meets a third and is it from then on
    const fall = createSky([{ name: 'A', mass: 0.001, radius: 0.1, closest: 8 }], { knobs: { gravityRelativity: 0 }, taken: 1.001 })
    fall.put(0, fall.place(0), [0, 0, 0])
    const frame = createSystemFrame()
    let since = 0
    const drawn = [0, 0]
    for (let step = 0; step < 6000 && since < 60; step++) {
      fall.fly(0.05)
      drawnOf(fall, frame)
      if (fall.flown.taken[0] === TAKEN_NONE) continue
      since += 0.05
      for (let k = 0; k < 2; k++) if (frame.images[k].count > 0) drawn[k] = since
    }
    // Straight past the hole by Shapiro's delay, r_s ln of four times the two distances over the square of how near it passes
    t.near('how long after the hole took it its first image goes, r_s / c', drawn[0], Math.log(120), 1.5)
    t.above('and its second, the way half round the hole later', drawn[1], drawn[0] + 5)
    const meet = createSky([{ name: 'A', mass: 0.1, radius: 1, closest: 10 }, { name: 'B', mass: 0.01, radius: 0.5, closest: 10, phase: 20 }], { knobs: { gravityRelativity: 0 } })
    const place = meet.place(0)
    meet.put(1, place.map((value, c) => value + (c === 2 ? 0 : 1.2 * SHADOW_RADII)), meet.speed(0))
    const other = createSystemFrame()
    let count = 0
    let radius = 0
    since = 0
    for (let step = 0; step < 400 && since < 40; step++) {
      meet.fly(0.05)
      drawnOf(meet, other)
      if (meet.flown.taken[1] === TAKEN_NONE) continue
      since += 0.05
      if (other.images[0].count === 2) count = since
      if (since < 0.06) radius = other.images[0].place[0][3]
    }
    t.is('what took the other', meet.flown.taken[1], TAKEN_BODY)
    t.is('one that met a body behind the pivot is drawn on beside it', count > 0, true)
    t.within('which keeps its own size until then, r_s', radius, facedRadius(SHADOW_RADII, 0.1), 1e-6)
  })
}
