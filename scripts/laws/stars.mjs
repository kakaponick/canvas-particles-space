// The orbiting stars (src/lib/orbiters.ts): Schwarzschild's geodesic, stepped by a leapfrog.
//
// Units are the module's own: Schwarzschild radii and the speed of light, so GM is 1/2 and a time is in
// r_s / c. The laws are those of a star's own clock (Far Clock 0). By the far camera's clock a substep's
// length follows where it begins, and the leapfrog is no longer its own mirror: what it then keeps is the
// law that waits at the end.
const GM = 0.5

export default function stars ({ law, waiting }, m) {
  const { stepOrbiters, createOrbiters, createOrbitTuning } = m.orbiters
  const { SHADOW_RADII, LIGHT_SPEED } = m.units
  const { createRandom } = m.random
  const { createPaletteSampler } = m.particle_simulation

  // The scene's plane of the equator, and the camera looking straight on: what a star is born near and seen through
  const EQUATOR = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const TURN = [1, 0, 0, 0, 1, 0]
  const palette = createPaletteSampler([])

  // One star and the way to fly it. Lengths are handed over so that a Schwarzschild radius is a pixel and
  // light crosses one in a second: `seconds` is then r_s / c, and its sign the way the star's time runs.
  // `size` and `eccentricity` are the orbit the star is born on (shadow radii, and no spread), in the scene's
  // x and y; `farClock` is Far Clock; `mass` is the mass of what stands at the hole as a share of the hole's
  // (a planet's own). No horizon takes it and it is never far enough to be replaced, so the star flown is the
  // star read
  function createStar ({ size = 4, eccentricity = 0.5, farClock = 0, mass = 1 } = {}) {
    const orbiters = createOrbiters(createRandom(1))
    const tuning = { ...createOrbitTuning(), sizeSpread: 0, eccentricitySpread: 0, inclination: 0, escape: Infinity }
    const star = {
      fly (seconds) {
        stepOrbiters(
          orbiters, 1, size, eccentricity, seconds < 0 ? -1 : 1, Math.abs(seconds), SHADOW_RADII, 0, mass, 0, 0, 0, EQUATOR, 1 / LIGHT_SPEED,
          1, 1, palette, null, tuning, TURN, farClock, 0, 0, 0, 0, 0, 0, 0, 0
        )
      },
      // Puts it at a place with a velocity, both in the orbit's plane
      put (x, y, vx, vy) {
        orbiters.x[0] = x
        orbiters.y[0] = y
        orbiters.z[0] = 0
        orbiters.vx[0] = vx
        orbiters.vy[0] = vy
        orbiters.vz[0] = 0
      },
      get x () { return orbiters.x[0] },
      get y () { return orbiters.y[0] },
      get r () { return Math.hypot(orbiters.x[0], orbiters.y[0], orbiters.z[0]) },
      // Its speed along the radius, its angular momentum per mass and the geodesic's energy,
      // u_r^2 / 2 - GM / r + L^2 / (2 r^2) - GM L^2 / r^3, which is u^2 / 2 - GM / r - GM L^2 / r^3
      get along () { return (orbiters.x[0] * orbiters.vx[0] + orbiters.y[0] * orbiters.vy[0]) / star.r },
      get momentum () { return orbiters.x[0] * orbiters.vy[0] - orbiters.y[0] * orbiters.vx[0] },
      get energy () {
        const r = star.r
        const L = star.momentum
        return 0.5 * (orbiters.vx[0] ** 2 + orbiters.vy[0] ** 2) - GM / r - GM * L * L / (r * r * r)
      }
    }
    // A step of no length makes the star
    star.fly(0)
    return star
  }

  // The longest a frame may be for the leapfrog to keep its finest step, 24 of 0.12 r_s / c, and a frame as
  // the scene's is at the defaults
  const LONGEST_FRAME = 2.88
  const FRAME = 0.65

  law('A star\'s orbit of a = 500 r_s, e = 0.5 turns by 6 pi GM / (c^2 a (1 - e^2)) a pass', t => {
    const a = 500
    const e = 0.5
    const star = createStar({ size: a / SHADOW_RADII, eccentricity: e })
    // The angle round the hole at each pericentre: where the speed along the radius turns from inward to
    // outward, between two frames, by the straight line through the two
    const passes = []
    let nearest = Infinity
    let farthest = 0
    let angle = Math.atan2(star.y, star.x)
    let along = star.along
    for (let frame = 0; passes.length < 3 && frame < 2e6; frame++) {
      star.fly(LONGEST_FRAME)
      let next = Math.atan2(star.y, star.x)
      next += 2 * Math.PI * Math.round((angle - next) / (2 * Math.PI))
      const nextAlong = star.along
      if (along < 0 && nextAlong >= 0) passes.push(angle + (next - angle) * along / (along - nextAlong))
      nearest = Math.min(nearest, star.r)
      farthest = Math.max(farthest, star.r)
      angle = next
      along = nextAlong
    }
    t.is('pericentres found', passes.length, 3)
    const turned = Math.abs(passes[2] - passes[0]) / 2 - 2 * Math.PI
    const first = 6 * Math.PI * GM / (a * (1 - e * e))
    t.within('radians a pass', turned, first, 0.01)
    // The geodesic's own next order, (18 + e^2) GM / (4 c^2 a (1 - e^2)) of the first: 0.6% here
    t.within('radians a pass, against the law with its next order', turned, first * (1 + (18 + e * e) * GM / (4 * a * (1 - e * e))), 1e-3)
    t.within('its pericentre, r_s', nearest, a * (1 - e), 1e-3)
    t.within('its apocentre, r_s', farthest, a * (1 + e), 1e-3)
  })

  law('Along a star\'s orbit the geodesic\'s energy stays within 0.1% of itself over 1000 turns, with no drift, and L to rounding', t => {
    // The orbit a star has at the defaults: 4 shadow radii, e 0.5, which passes 5.2 r_s from the hole
    const star = createStar()
    const a = 4 * SHADOW_RADII
    const turn = 2 * Math.PI * Math.sqrt(a * a * a / GM)
    const frames = Math.ceil(1000 * turn / LONGEST_FRAME)
    const energy = star.energy
    const momentum = star.momentum
    let energyOff = 0
    let momentumOff = 0
    // The mean energy of the first and of the last hundred turns: a drift would part them
    const hundred = Math.floor(frames / 10)
    let first = 0
    let last = 0
    for (let frame = 0; frame < frames; frame++) {
      star.fly(LONGEST_FRAME)
      const now = star.energy
      energyOff = Math.max(energyOff, Math.abs(now / energy - 1))
      momentumOff = Math.max(momentumOff, Math.abs(star.momentum / momentum - 1))
      if (frame < hundred) first += now
      if (frame >= frames - hundred) last += now
    }
    t.below('the energy\'s farthest from its start, as a share of it', energyOff, 1e-3)
    // No drift: a thousandth of what the law allows the energy to move by. The far camera's clock, whose
    // drift is real, moves it by 8e-6 over these turns
    t.below('the drift between the first and the last hundred turns, as a share of it', Math.abs(last / first - 1), 1e-6)
    t.below('L\'s farthest from its start, as a share of it', momentumOff, 1e-9)
  })

  law('Round a planet of a quarter of the mass of the hole a star keeps its orbit and takes twice as long over it', t => {
    // Far out, where the orbit is Kepler's: a = 200 r_s, T = 2 pi sqrt(a^3 / GM), and GM a quarter of the hole's
    const a = 200
    const e = 0.5
    const share = 0.25
    const star = createStar({ size: a / SHADOW_RADII, eccentricity: e, mass: share })
    const passes = []
    let nearest = Infinity
    let farthest = 0
    let along = star.along
    let flown = 0
    for (let frame = 0; passes.length < 3 && frame < 2e6; frame++) {
      star.fly(LONGEST_FRAME)
      flown += LONGEST_FRAME
      const nextAlong = star.along
      if (along < 0 && nextAlong >= 0) passes.push(flown - LONGEST_FRAME * nextAlong / (nextAlong - along))
      nearest = Math.min(nearest, star.r)
      farthest = Math.max(farthest, star.r)
      along = nextAlong
    }
    t.is('pericentres found', passes.length, 3)
    const hole = 2 * Math.PI * Math.sqrt(a * a * a / GM)
    t.within('its period, in the period it has round the hole', (passes[2] - passes[0]) / 2 / hole, 1 / Math.sqrt(share), 0.01)
    t.within('its pericentre, r_s', nearest, a * (1 - e), 0.02)
    t.within('its apocentre, r_s', farthest, a * (1 + e), 0.02)
  })

  law('Round a planet of no mass a star flies straight on, at the speed it had', t => {
    const star = createStar({ mass: 0 })
    star.put(10, 0, 0.01, 0.2)
    for (let frame = 0; frame < 1000; frame++) star.fly(FRAME)
    const flown = 1000 * FRAME
    t.below('how far it is from the straight line, r_s', Math.hypot(star.x - (10 + 0.01 * flown), star.y - 0.2 * flown), 1e-9)
  })

  // A circle at r has L^2 = GM r^2 / (r - 1.5 r_s). The star keeps the circle's velocity and stands 1% nearer
  // the hole: it has a hundredth less angular momentum than the circle there. A push along the radius alone
  // does not tell: the leapfrog's own error at 0.12 r_s / c a step acts as a ten-thousandth more angular
  // momentum, and a circle inside 3 r_s left outward is a bound whirl (2.9 swings out to 3.24 and back)
  const nudged = r => {
    const star = createStar()
    star.put(0.99 * r, 0, 0, Math.sqrt(GM / (r - 1.5)))
    return star
  }
  const turnAt = r => 2 * Math.PI * r * r / Math.sqrt(GM * r * r / (r - 1.5))

  law('The last stable orbit stands at 3 r_s: a circle at 2.5 moved 1% inward falls in within 5 turns, one at 4 holds outside 3.3 for 50', t => {
    const inner = nudged(2.5)
    let fell = Infinity
    for (let flown = 0; flown < 5 * turnAt(2.5) && fell === Infinity; flown += FRAME) {
      inner.fly(FRAME)
      if (inner.r < 1) fell = (flown + FRAME) / turnAt(2.5)
    }
    t.below('turns until the circle of 2.5 r_s is inside r = 1 r_s', fell, 5)
    const outer = nudged(4)
    let nearest = Infinity
    for (let flown = 0; flown < 50 * turnAt(4); flown += FRAME) {
      outer.fly(FRAME)
      nearest = Math.min(nearest, outer.r)
    }
    t.above('the nearest the circle of 4 r_s comes in 50 turns, r_s', nearest, 3.3)
  })

  // How far from its place a star of the default orbit is after a thousand frames forward and a thousand back
  const thereAndBack = (t, farClock, margin) => {
    const star = createStar({ farClock })
    const x = star.x
    const y = star.y
    for (let frame = 0; frame < 1000; frame++) star.fly(FRAME)
    t.above('how far it went, r_s', Math.hypot(star.x - x, star.y - y), 1)
    for (let frame = 0; frame < 1000; frame++) star.fly(-FRAME)
    t.below('how far from its place it returns, r_s', Math.hypot(star.x - x, star.y - y), margin)
  }

  law('A thousand frames forward and a thousand back return a star to its place', t => thereAndBack(t, 0, 1e-9))

  waiting('E6', 'By the far camera\'s clock too (Far Clock 1) a thousand frames forward and a thousand back return a star to its place', t => thereAndBack(t, 1, 1e-6))
}
