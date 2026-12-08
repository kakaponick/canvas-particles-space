// What stands in the main hole's stead (src/lib/hole_stead.ts): a planet with a mass of its own and a
// neutron star with a surface. The numbers advance hands the lens, the sheet and the step, each against the
// law it stands for: the lens against the ray followed directly (direct.mjs), the well against the slowing
// of time, the surface against its grazing ray. Lengths are in shadow radii unless a line says otherwise.
//
// What the graphics card does with these numbers (the step's pull by the mass it is handed, the composite's
// lens, the star's face) is shader text, which Node does not run: not held here.
import { sweepFrom } from './direct.mjs'
import { frameOf } from './stand_in.mjs'

export default function bodies ({ law }, m) {
  const { SHADOW_RADII, LEAST_CAPTURE } = m.units
  const { surfaceDepth, surfaceEdge } = m.ray_image
  const {
    LEAST_MASS, LEAST_WELL, bodyMass, captureCircle, captureSphere, massCamera, massEinstein, massWell, planetRadius, starRadius, starRim,
    stepMass
  } = m.hole_stead
  const { traceSweep, ringRatio, shadowAngle, cameraFor } = m.lens_trace
  const { sheetDent } = m.space_grid

  // How far a ray is bent on its whole way past a body: what it sweeps round it beyond the straight line's
  // half turn less the angle it left the camera at
  const bend = (theta, u) => traceSweep(theta, u) - (Math.PI - theta)
  // The angle from the direction of the body at which a camera at 1 / u sees a ray of the impact parameter b
  const aimed = (b, u) => Math.asin(b * u * Math.sqrt(1 - u))

  law('Planet Mass 0 hands the lens no bend: no Einstein ring, no camera for the rays, and the whole mass hands it the hole\'s own', t => {
    const planetAt = planetRadius(1, 1.5)
    t.is('a planet\'s surface at Planet Surface 1.5, shadow radii', planetAt, 1.5)
    t.is('the share of the mass at Planet Mass 0', bodyMass(planetAt, 0), 0)
    t.is('the Einstein radius handed the composite, which is its gate (u_einstein)', massEinstein(1.7, bodyMass(planetAt, 0), 0.1), 0)
    t.is('1 / the camera\'s distance handed the Ray Traced lens', massCamera(0.1, bodyMass(planetAt, 0)), 0)
    t.is('the Einstein radius at Planet Mass 1, where a hole has 1.7', massEinstein(1.7, bodyMass(planetAt, 1), 0.1), 1.7)
    t.is('1 / the camera\'s distance at Planet Mass 1, where a hole has 0.1', massCamera(0.1, bodyMass(planetAt, 1)), 0.1)
    // With no planet the knob is nothing's: a hole and a neutron star have the whole mass
    t.is('the share with no planet, at Planet Mass 0', bodyMass(planetRadius(0, 1.5), 0), 1)
    t.is('the share a planet has at Planet Mass 0.3', bodyMass(planetAt, 0.3), 0.3)
  })

  law('Light passing a planet of a quarter of the mass is bent as round a hole that light, a quarter as far where the field is weak', t => {
    // The camera 1000 r_s of the hole away, a ray passing 50 r_s of the hole from the middle: the same camera
    // and the same ray, counted in the Schwarzschild radius of the lighter body
    const camera = 1 / 1000
    const share = 0.25
    const theta = aimed(50, camera)
    const own = massCamera(camera, share)
    t.within('radians the ray sweeps, against the ray followed directly past a body that light', traceSweep(theta, own), sweepFrom(own, theta), 1e-6)
    // The weak field bends by 2 r_s / b, so by the share; the next order, 15 pi / 16 (r_s / b)^2, is the 2%
    t.within('its bend, in the bend the hole gives the same ray', bend(theta, own) / bend(theta, camera), share, 0.03)
    // A tenth of the mass, a ray 20 r_s out: the same law nearer in
    t.within('the bend of a tenth of the mass 20 r_s out, in the bend of the hole', bend(aimed(20, camera), massCamera(camera, 0.1)) / bend(aimed(20, camera), camera), 0.1, 0.07)
  })

  law('The Einstein radius of a lighter planet is where its own rays close: the ray aimed there comes out straight behind it', t => {
    // The camera's picture is in tan(angle / 2), and its scale is the hole's: the shadow a hole casts from
    // there stands 1 shadow radius from the middle. So a radius on the picture, in shadow radii, is this angle
    const angleAt = (radius, camera) => 2 * Math.atan(radius * Math.tan(0.5 * shadowAngle(camera)))
    // From where Einstein Radius 1.7 puts the camera, the default, which is near, and from far away
    for (const [camera, name] of [[cameraFor(1.7), 'the default camera'], [1e-3, 'a camera 1000 r_s away']]) {
      const ring = ringRatio(camera)
      for (const share of [0.5, 0.25, 0.04]) {
        const theta = angleAt(massEinstein(ring, share, camera), camera)
        t.near(`radians swept by the ray aimed at the ring of ${share} of the mass, from ${name}`, traceSweep(theta, massCamera(camera, share)), Math.PI, 1e-6)
      }
    }
    // A point mass's ring goes as the root of its mass, from far away
    const far = ringRatio(1e-3)
    for (const share of [0.5, 0.25, 0.04]) {
      t.within(`the ring of ${share} of the mass from 1000 r_s away, in the ring of the hole`, massEinstein(far, share, 1e-3) / far, Math.sqrt(share), 0.02)
    }
  })

  law('A neutron star takes matter at its surface: 3 r_s out where its rim is seen sqrt(2) shadow radii out, and the title\'s dust at the rim', t => {
    const rim = starRim(Math.SQRT2, 0)
    t.is('the rim of Star Surface sqrt(2) with no ball drawn, shadow radii', rim, Math.SQRT2)
    t.within('the radius of its surface, r_s', starRadius(rim) * SHADOW_RADII, 3, 1e-12)
    // The horizon's own sphere at Event Horizon 1, the least a horizon takes at
    const horizon = LEAST_CAPTURE / SHADOW_RADII
    t.within('the sphere the field is taken at in 3D, r_s', captureSphere(horizon, 0, starRadius(rim)) * SHADOW_RADII, 3, 1e-12)
    t.is('the circle on the picture the title\'s dust is taken at, shadow radii', captureCircle(1, 0, rim), Math.SQRT2)
    // A star that is drawn is as wide as the shadow at least: its surface on the photon sphere
    t.is('the rim of a drawn star with Star Surface 0', starRim(0, 1), 1)
    t.within('the radius of that surface, r_s', starRadius(starRim(0, 1)) * SHADOW_RADII, 1.5, 1e-12)
    // A surface counts from 1, the sheet's rule, and none is no star
    t.is('the rim of Star Surface 0.5 with no ball', starRim(0.5, 0), 0)
    t.is('the radius of no star', starRadius(0), 0)
    t.within('the sphere with no star and no planet, r_s', captureSphere(horizon, 0, starRadius(0)) * SHADOW_RADII, LEAST_CAPTURE, 1e-12)
    // A planet's surface is its own radius, in space and on the picture
    t.is('the sphere a planet of Planet Surface 1.5 takes at, shadow radii', captureSphere(horizon, planetRadius(1, 1.5), 0), 1.5)
    t.is('the circle the title\'s dust is taken at', captureCircle(1, planetRadius(1, 1.5), 0), 1.5)
  })

  law('The sheet under a planet is the well of its mass: as deep as that mass slows time there, and flat at none', t => {
    // The sheet tells a place by where it is seen. A ray seen b from a body grazes the radius R with
    // R / sqrt(1 - r_s / R) = b, found here by halving, and there time runs slow by 1 - sqrt(1 - r_s / R),
    // which the sheet counts in a hole's at its shadow's edge, the photon sphere, 1.5 r_s. In the body's own
    // Schwarzschild radius, which is the share of the hole's
    const slowed = (seen, share) => {
      const b = seen * SHADOW_RADII / share
      let low = 1.5
      let high = b
      for (let i = 0; i < 200; i++) {
        const R = 0.5 * (low + high)
        if (R / Math.sqrt(1 - 1 / R) < b) low = R
        else high = R
      }
      return (1 - Math.sqrt(1 - 2 / (low + high))) / (1 - Math.sqrt(1 / 3))
    }
    for (const [share, seen] of [[1, 3], [0.5, 3], [0.5, 1.5], [0.1, 2], [0.01, 5]]) {
      // The sheet is laid with a throat Well Width times the share wide, in the hole's shadow radii
      const throat = massWell(1, share)
      t.within(`the well's depth seen ${seen} radii from a planet of ${share} of the mass, in a hole's at its edge`, sheetDent(seen, throat, 0), slowed(seen, share), 1e-6)
    }
    // Far out the well is the mass's share of the hole's
    t.within('the well of a quarter of the mass 20 radii out, in the well of the hole there', sheetDent(20, massWell(1, 0.25), 0) / sheetDent(20, 1, 0), 0.25, 0.02)
    t.is('the Well Width the sheet of a hole is laid with, at the knob\'s 1', massWell(1, 1), 1)
    t.is('the Well Width under a planet of no mass, its floor', massWell(1, 0), LEAST_WELL)
    // Under a planet of no mass, Planet Surface 1.5: its surface told in the throat's radii, as advance tells it
    const flat = massWell(1, 0)
    t.below('the depth of the sheet at its surface, in a hole\'s at its edge', sheetDent(1.5, flat, 1.5 / flat), 1e-4)
    t.below('the depth of the sheet at its middle', sheetDent(0, flat, 1.5 / flat), 1e-4)
  })

  law('The step is handed a planet\'s share of the mass, held above nothing', t => {
    t.is('the share handed at Planet Mass 0.3', stepMass(0.3), 0.3)
    t.is('the share handed at Planet Mass 1', stepMass(1), 1)
    t.is('the share handed at Planet Mass 0, the floor against a division', stepMass(0), LEAST_MASS)
    t.below('that floor, as a share of the pull of the hole', stepMass(0), 1e-5)
  })

  // The scene itself, run in Node (stand_in.mjs): what advance hands the composite pass, the step and the
  // sheet for a frame. The 3D camera straight on, the Lensed Grid behind, the sheet laid, so that every
  // number a body's mass goes into is worked out
  const STRAIGHT = { cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, gridSky: 0.6, gridSkyPull: 1, gridSheet: 1 }
  const PLANET = { ...STRAIGHT, planet: 1, planetSurface: 1.5 }

  law('At Planet Mass 0 advance hands the composite no lens and the Lensed Grid no pull: the grid stands straight behind the planet', t => {
    const none = frameOf(m, { ...PLANET, planetMass: 0 })
    t.is('the Einstein radius the composite is handed, which gates its lens (u_einstein)', none.composite.einstein, 0)
    t.is('the Ray Traced lens\'s camera (u_trace_camera), 0 for no trace', none.composite.traceU, 0)
    t.is('the Lensed Grid\'s own pull at Grid Pull 1', none.composite.gridPull, 0)
    t.is('Ray Image\'s share in the step', none.step.rayImage, 0)
    t.is('the planet is drawn', none.composite.planet, 1)
    t.is('the share of the mass the step is handed, its floor', none.step.holeMass, LEAST_MASS)
    t.is('the Well Width the sheet is laid with, its floor', none.grid.wellWidth, LEAST_WELL)
    // The same scene with the planet as heavy as the hole, and with the hole itself: one lens
    const whole = frameOf(m, { ...PLANET, planetMass: 1 })
    const hole = frameOf(m, STRAIGHT)
    t.above('the Einstein radius at Planet Mass 1, pixels', whole.composite.einstein, 1)
    t.is('the Einstein radius at Planet Mass 1 is the one a hole has', whole.composite.einstein, hole.composite.einstein)
    t.is('the lens\'s camera at Planet Mass 1 is the one a hole has', whole.composite.traceU, hole.composite.traceU)
    t.is('the Lensed Grid\'s pull at Planet Mass 1', whole.composite.gridPull, 1)
    t.is('the share of the mass the step is handed at Planet Mass 1', whole.step.holeMass, 1)
    t.is('the share of the mass the step is handed with no planet', hole.step.holeMass, 1)
    t.is('the Well Width under a hole', hole.grid.wellWidth, 1)
  })

  law('At Planet Mass 0.25 advance hands the Ray Traced lens the rays of a quarter of the mass, and the ray aimed at the ring it hands comes out straight behind the planet', t => {
    const hole = frameOf(m, STRAIGHT).composite
    for (const share of [0.5, 0.25, 0.04]) {
      const seen = frameOf(m, { ...PLANET, planetMass: share }).composite
      t.within(`the lens's camera at Planet Mass ${share}, in the one a hole has`, seen.traceU / hole.traceU, share, 1e-12)
      t.is(`the picture's scale at Planet Mass ${share} is the one a hole has`, seen.traceScale, hole.traceScale)
      // A place einstein pixels from the middle is seen this far from the direction of the planet (u_trace.y)
      const theta = 2 * Math.atan(seen.einstein / seen.traceScale)
      t.near(`radians swept by the ray aimed at the ring handed at Planet Mass ${share}`, traceSweep(theta, seen.traceU), Math.PI, 1e-6)
      t.below(`that ring, in the ring a hole has`, seen.einstein / hole.einstein, 1)
    }
    // A second hole keeps its own lens beside a planet of any mass
    const beside = share => frameOf(m, { ...PLANET, planetMass: share, companionSize: 0.5, companionDistance: 8 }).composite.companionEinstein
    t.above('a second hole\'s ring beside a planet as heavy as the hole, pixels', beside(1), 1)
    t.is('a second hole\'s ring beside a planet of no mass is the same', beside(0), beside(1))
  })

  law('A neutron star hands the step its surface to take matter at, and the composite the depth its face is bent by', t => {
    // Star Surface 1.4 on the slider, a rim seen 1.4 shadow radii out: the surface 2.96 r_s out, the radius
    // whose grazing ray, R / sqrt(1 - r_s / R), is seen there
    const STAR = { ...STRAIGHT, neutronStar: 1, neutronSurface: 1.4 }
    const radius = starRadius(1.4)
    const deep = radius * SHADOW_RADII
    t.near('the radius of that surface, r_s', deep, 2.96, 0.005)
    t.within('where the ray that grazes it is seen, shadow radii', deep / Math.sqrt(1 - 1 / deep) / SHADOW_RADII, 1.4, 1e-12)
    const space = frameOf(m, STAR)
    t.within('the sphere the step takes matter at in 3D, in the shadow\'s radii', space.step.captureRadius / space.step.holeRadius, radius, 1e-12)
    const atRest = frameOf(m, { ...STAR, threeD: false }, { frames: 120 })
    t.within('the sphere it takes matter at with 3D off, the same', atRest.step.captureRadius / atRest.step.holeRadius, radius, 1e-12)
    // With no star the horizon's own sphere, which matter flew on to through the star before
    const hole = frameOf(m, STRAIGHT)
    t.within('the sphere with no star, r_s', hole.step.captureRadius / hole.step.holeRadius * SHADOW_RADII, LEAST_CAPTURE, 1e-12)
    // The surface alone, with no ball drawn, takes matter too
    const bare = frameOf(m, { ...STRAIGHT, neutronSurface: 1.4 })
    t.within('the sphere of Star Surface 1.4 with no ball drawn', bare.step.captureRadius / bare.step.holeRadius, radius, 1e-12)
    // The face: Surface Bend of the depth, and how far round the star the rim's ray leaves it
    t.is('the depth the composite is handed (u_neutronBend_depth)', space.composite.neutronDepth, surfaceDepth(1.4))
    t.is('how far round the star its rim shows (u_neutronBend_edge), radians', space.composite.neutronEdge, surfaceEdge(surfaceDepth(1.4)))
    t.above('degrees round the star its rim shows', space.composite.neutronEdge * 180 / Math.PI, 115)
    t.is('the depth at Surface Bend 0, a flat ball', frameOf(m, { ...STAR, neutronBend: 0 }).composite.neutronDepth, 0)
    t.within('the depth at Surface Bend 0.5', frameOf(m, { ...STAR, neutronBend: 0.5 }).composite.neutronDepth, 0.5 * surfaceDepth(1.4), 1e-12)
    t.is('the mass the step is handed under a star, the whole', space.step.holeMass, 1)
  })
}
