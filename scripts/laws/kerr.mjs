// Light past a hole that spins (src/lib/kerr_trace.ts): the Kerr ray against the same ray followed directly
// (kerrSky in direct.mjs), the shadow's outline, and the light echo's Kerr reference (blast_echo.ts) at spin 0.
import { kerrSky } from './direct.mjs'

const DEGREE = Math.PI / 180

export default function kerr ({ law }, m) {
  const { kerrRay, shadowCurve } = m.kerr_trace
  const { SHADOW_RADII } = m.units

  // The shadow's edge as a camera sees it, the angle from its forward at `samples` directions round it
  const SAMPLES = 360
  const edgeOf = (spin, incl, u) => {
    const edge = new Float32Array(SAMPLES)
    shadowCurve(spin, incl, u, SAMPLES, edge)
    return degrees => edge[Math.round(degrees) % SAMPLES]
  }
  // The angle between two directions, by their cross product: an arccosine loses a small angle to rounding
  const between = (a, b) => Math.atan2(
    Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]),
    a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  )

  law('A spinning hole\'s ray comes from the direction the ray followed directly does', t => {
    // A hole of spin 0.9 seen from 30 r_s, 60 degrees off its axis. Ten rays by how far from the camera's
    // forward they leave, in the shadow's edge that way, and the angle round forward from the way the hole
    // turns: two within 1% of the edge, on the side that turns toward the camera and the side that turns
    // away, six farther out, and two that leave facing away from the hole. None is aimed straight above or
    // below the hole's centre (90 or 270 degrees round): a ray through the spin's axis has lambda 0, which
    // the engine holds a millionth off it (ELL_FLOOR), and within 1% of the edge that moves the direction
    // by up to 1e-4 radians
    const SPIN = 0.9
    const INCL = 60 * DEGREE
    const CAMERA = 1 / 30
    const edge = edgeOf(SPIN, INCL, CAMERA)
    const RAYS = [
      [1.01, 0], [1.01, 180], [1.1, 250], [1.3, 30], [1.5, 135], [2, 100], [4, 200], [8, 300]
    ].map(([share, chi]) => [`${share} of the shadow's edge, ${chi} degrees round`, share * edge(chi), chi * DEGREE])
    RAYS.push(['150 degrees from forward, 40 round', 150 * DEGREE, 40 * DEGREE], ['100 degrees from forward, 220 round', 100 * DEGREE, 220 * DEGREE])
    const out = [0, 0, 0]
    const held = (name, psi, chi, camera) => {
      const direct = kerrSky(psi, chi, SPIN, INCL, camera)
      const came = kerrRay(psi, chi, SPIN, INCL, camera, out)
      t.is(`the ray ${name} comes from the sky for both`, came && direct !== null, true)
      t.below(`radians between the two directions of the ray ${name}`, between(out, direct), 1e-6)
    }
    for (const [name, psi, chi] of RAYS) held(name, psi, chi, CAMERA)
    // From 3 r_s the shadow is 25 to 58 degrees wide, and a ray that leaves inside its mirror image has no
    // turning point: the engine steps it, where the ten above are closed forms
    held('170 degrees from forward, 300 round, from 3 r_s', 170 * DEGREE, 300 * DEGREE, 1 / 3)
    held('160 degrees from forward, 45 round, from 3 r_s', 160 * DEGREE, 45 * DEGREE, 1 / 3)
    // Inside the edge a ray came out of the hole
    for (const chi of [0, 90, 180, 270]) {
      const psi = 0.99 * edge(chi)
      t.is(`the ray 0.99 of the edge, ${chi} degrees round, came out of the hole for both`, !kerrRay(psi, chi * DEGREE, SPIN, INCL, CAMERA, out) && kerrSky(psi, chi * DEGREE, SPIN, INCL, CAMERA) === null, true)
    }
  })

  law('Round a spinning hole the lens\'s camera stands at rest, as the scene\'s does', t => {
    // F33: the camera at rest in the equator of spin 0.9, 3 and 29 r_s off, where a camera that turned with space
    // (a ZAMO) would move round the axis at 0.060 and 5.5e-4 of light's speed against it and see its sky
    // aberrated by as much. kerrSky builds the static observer's frame from the metric's own components; the
    // engine has it in closed form (kerrAim). Rays from just outside the shadow's edge on either side of the spin
    // to far out, and two that leave facing away from the hole
    const SPIN = 0.9
    const INCL = 90 * DEGREE
    const out = [0, 0, 0]
    for (const far of [3, 29]) {
      const camera = 1 / far
      const edge = edgeOf(SPIN, INCL, camera)
      const rays = [[1.02, 0], [1.02, 180], [1.05, 90], [1.2, 40], [1.5, 230], [3, 320]].map(([share, chi]) => [share * edge(chi), chi])
      rays.push([150 * DEGREE, 60], [110 * DEGREE, 200])
      let widest = 0
      let seen = 0
      for (const [psi, chi] of rays) {
        const direct = kerrSky(psi, chi * DEGREE, SPIN, INCL, camera)
        if (!kerrRay(psi, chi * DEGREE, SPIN, INCL, camera, out) || direct === null) continue
        seen++
        widest = Math.max(widest, between(out, direct))
      }
      t.is(`rays both follow to the sky from ${far} r_s, of ${rays.length}`, seen, rays.length)
      t.below(`radians between the engine's ray and the one followed directly from the camera at rest ${far} r_s off, the widest`, widest, 1e-4)
    }
    // Inside the ergosphere nothing stands at rest: the direct ray has no camera there
    t.is('a camera 0.9 r_s off in the equator of spin 0.9, inside the ergosphere, has no frame at rest', kerrSky(1, 0, SPIN, INCL, 1 / 0.9), null)
  })

  law('A Kerr shadow at spin 0 is a circle of sqrt(27) / 2 Schwarzschild radii', t => {
    // A far camera sees a length b at the angle b / distance, a near one at asin(b u sqrt(1 - u))
    const CAMERA = 1 / 30
    const radius = angle => Math.sin(angle) / (CAMERA * Math.sqrt(1 - CAMERA))
    const still = edgeOf(0, 60 * DEGREE, CAMERA)
    let least = Infinity
    let most = 0
    for (let chi = 0; chi < SAMPLES; chi++) {
      least = Math.min(least, radius(still(chi)))
      most = Math.max(most, radius(still(chi)))
    }
    t.within('the outline\'s least radius at spin 0, r_s', least, Math.sqrt(27) / 2, 1e-6)
    t.within('its most', most, Math.sqrt(27) / 2, 1e-6)
    t.within('SHADOW_RADII, the engine\'s name for it', SHADOW_RADII, Math.sqrt(27) / 2, 1e-12)
    // The outline a spinning hole's orbits of light give, as the spin goes to nothing: the same circle, moved
    // across by 2 a sin(incl) G M / c^2, which is a sin(incl) Schwarzschild radii
    const spin = 1e-3
    const slow = edgeOf(spin, 60 * DEGREE, CAMERA)
    const shift = spin * Math.sin(60 * DEGREE)
    let off = 0
    for (let chi = 0; chi < SAMPLES; chi++) {
      const b = radius(slow(chi))
      const x = b * Math.cos(chi * DEGREE) - shift
      const y = b * Math.sin(chi * DEGREE)
      off = Math.max(off, Math.abs(Math.hypot(x, y) - Math.sqrt(27) / 2))
    }
    t.below('the farthest the outline at spin 0.001 stands from that circle moved by the spin, r_s', off, 1e-4)
    // And the rays agree: just outside the circle a ray comes from the sky, just inside it out of the hole
    const out = [0, 0, 0]
    let wrong = 0
    for (let chi = 0; chi < 360; chi += 45) {
      const at = share => Math.asin(share * Math.sqrt(27) / 2 * CAMERA * Math.sqrt(1 - CAMERA))
      if (!kerrRay(at(1.001), chi * DEGREE, 0, 60 * DEGREE, CAMERA, out)) wrong++
      if (kerrRay(at(0.999), chi * DEGREE, 0, 60 * DEGREE, CAMERA, out)) wrong++
    }
    t.is('rays of spin 0 on the wrong side of the circle, of 16 a thousandth either side of it', wrong, 0)
  })

  law('The echo\'s Kerr reference at spin 0 meets the sheet where Schwarzschild\'s ray does, as late', t => {
    // echoKerrTraced, Hamilton's equations of Kerr's metric from the lens's camera (blast_echo.ts), shares no
    // line with echoTraced, Schwarzschild's orbit equation in the angle round the hole: at a spin of 1e-7 the
    // two give one grain. The default hole's camera and one of 0.3%, the sheet 190 and 5 radii behind the blast,
    // at it and 5 in front, pixels from 1.05 of the shadow's angle to eight times it
    const { echoKerrTraced, echoTraced } = m.blast_echo
    const { shadowAngle } = m.lens_trace
    let widest = 0
    let grains = 0
    for (const u of [1 / 28.87, 1 / 769.8]) {
      for (const depth of [-190, -5, 0, 5].map(radii => radii * SHADOW_RADII)) {
        for (const off of [1.05, 1.5, 3, 8]) {
          const psi = off * shadowAngle(u)
          const kerrGrain = echoKerrTraced(psi, 0, 1e-7, 90 * DEGREE, u, depth)
          const plain = echoTraced(Math.tan(psi), u, depth, 0.00001)
          if (!kerrGrain || plain[1] < 0) continue
          grains++
          const seen = [[kerrGrain[0], plain[0]], [kerrGrain[1], 0], [kerrGrain[2], plain[1]], [kerrGrain[3], plain[2]]]
          for (const [kerrValue, plainValue] of seen) widest = Math.max(widest, Math.abs(kerrValue - plainValue) / Math.max(1, Math.abs(plainValue)))
        }
      }
    }
    t.above('grains both rays meet, of 32 pixels', grains, 20)
    t.below('the widest gap in the grain\'s place, distance and seen light-time, in r_s or a share of them past one', widest, 1e-6)
  })
}
