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
  const { SHADOW_RADII, leastCapture, noReturn } = m.units
  const { surfaceDepth, surfaceEdge } = m.ray_image
  const {
    LEAST_MASS, LEAST_WELL, bodyMass, captureCircle, massCamera, massEinstein, massWell, planetRadius, starRadius, starRim,
    stepMass
  } = m.hole_stead
  const { traceSweep, ringRatio, shadowAngle, cameraAt } = m.lens_trace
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
    // The camera's picture is in tan(angle), and its scale is the hole's: the shadow a hole casts from there
    // stands 1 shadow radius from the middle. So a radius on the picture, in shadow radii, is this angle
    const angleAt = (radius, camera) => Math.atan(radius * Math.tan(shadowAngle(camera)))
    // From where the scene's camera stands round the default hole (Size 8% on a 1920 x 1080 frame, 28.9 r_s
    // away), from 2 r_s, the nearest, and from far away
    const defaultCamera = cameraAt(0.08 * 1080 / SHADOW_RADII, 960)
    for (const [camera, name] of [[defaultCamera, 'the default camera'], [0.5, 'the nearest camera'], [1e-3, 'a camera 1000 r_s away']]) {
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
    // The surface of no return at Event Horizon 1 round a hole that does not spin, or a surface farther out
    t.within('the sphere the field is taken at in 3D, r_s', noReturn(1, 0, starRadius(rim) * SHADOW_RADII), 3, 1e-12)
    t.is('the circle on the picture the title\'s dust is taken at, shadow radii', captureCircle(1, 0, rim), Math.SQRT2)
    // A star that is drawn is as wide as the shadow at least: its surface on the photon sphere
    t.is('the rim of a drawn star with Star Surface 0', starRim(0, 1), 1)
    t.within('the radius of that surface, r_s', starRadius(starRim(0, 1)) * SHADOW_RADII, 1.5, 1e-12)
    // A surface counts from 1, the sheet's rule, and none is no star
    t.is('the rim of Star Surface 0.5 with no ball', starRim(0.5, 0), 0)
    t.is('the radius of no star', starRadius(0), 0)
    t.within('the sphere with no star and no planet, r_s', noReturn(1, 0, starRadius(0) * SHADOW_RADII), leastCapture(0), 1e-12)
    // A planet's surface is its own radius, in space and on the picture
    t.within('the sphere a planet of Planet Surface 1.5 takes at, shadow radii', noReturn(1, 0, planetRadius(1, 1.5) * SHADOW_RADII) / SHADOW_RADII, 1.5, 1e-12)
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
    t.is('the lens\'s camera (u_trace_camera), 0 for none', none.composite.traceU, 0)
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
      // A place einstein pixels from the middle is seen this far from the direction of the planet, through the
      // camera's focal length (u_trace.y)
      const theta = Math.atan(seen.einstein / seen.traceScale)
      t.near(`radians swept by the ray aimed at the ring handed at Planet Mass ${share}`, traceSweep(theta, seen.traceU), Math.PI, 1e-6)
      t.below(`that ring, in the ring a hole has`, seen.einstein / hole.einstein, 1)
    }
    // A second hole keeps its own lens beside a planet of any mass
    const beside = share => frameOf(m, { ...PLANET, planetMass: share, companionSize: 0.5, companionDistance: 8 }).composite.companionEinstein
    t.above('a second hole\'s ring beside a planet as heavy as the hole, pixels', beside(1), 1)
    t.is('a second hole\'s ring beside a planet of no mass is the same', beside(0), beside(1))
  })

  law('A neutron star hands the step its surface to take matter at, and the composite the depth its face is bent by and the camera it is seen from', t => {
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
    t.within('the sphere with no star, r_s', hole.step.captureRadius / hole.step.holeRadius * SHADOW_RADII, leastCapture(0), 1e-12)
    // The surface alone, with no ball drawn, takes matter too
    const bare = frameOf(m, { ...STRAIGHT, neutronSurface: 1.4 })
    t.within('the sphere of Star Surface 1.4 with no ball drawn', bare.step.captureRadius / bare.step.holeRadius, radius, 1e-12)
    // The face: Surface Bend of the depth, and how far round the star the rim's ray leaves it
    t.is('the depth the composite is handed (u_neutronBend_depth)', space.composite.neutronDepth, surfaceDepth(1.4))
    t.is('how far round the star its rim shows (u_neutronBend_edge), radians', space.composite.neutronEdge, surfaceEdge(surfaceDepth(1.4)))
    t.above('degrees round the star its rim shows', space.composite.neutronEdge * 180 / Math.PI, 115)
    t.is('the depth at Surface Bend 0, a flat ball', frameOf(m, { ...STAR, neutronBend: 0 }).composite.neutronDepth, 0)
    t.within('the depth at Surface Bend 0.5', frameOf(m, { ...STAR, neutronBend: 0.5 }).composite.neutronDepth, 0.5 * surfaceDepth(1.4), 1e-12)
    // The camera it is seen from, the lens's (1 / traceU r_s off): the rim's ray reaches it at the sine
    // b sqrt(1 - r_s / D) / D, so the rim stands at tan of that angle on the picture, as the shadow does at its own
    const camera = space.composite.traceU
    t.above('1 / the camera\'s distance the lens is handed, r_s', camera, 0)
    const rimSine = 1.4 * SHADOW_RADII * camera * Math.sqrt(1 - camera)
    t.within('tan of the angle the camera sees the rim at (u_neutronCamera_rim)', space.composite.neutronRim, Math.tan(Math.asin(rimSine)), 1e-12)
    t.within('the rim\'s impact parameter over the camera\'s distance (u_neutronCamera_reach)', space.composite.neutronReach, 1.4 * SHADOW_RADII * camera, 1e-12)
    t.within('the rim on the picture over the shadow there', space.composite.neutronRadius / space.composite.horizon, Math.tan(Math.asin(rimSine)) / Math.tan(shadowAngle(camera)), 1e-12)
    t.is('the mass the step is handed under a star, the whole', space.step.holeMass, 1)
  })

  law('In a growing space a neutron star in the hole\'s stead is seen from the camera that moves with the growth, as the hole is (F41): at Expansion 3 advance hands the step the lighter hole\'s mass, the lens its growth, the face the camera as many of that hole\'s r_s off, its rim where comovingSeen carries the static sine of Star Surface\'s path, the camera\'s g D / s and that sine, and the surface\'s climb by the far clock with its (H R / c)^2; with no growth none of it', t => {
    const { holeWell } = m.units
    const { comovingSeen } = m.lens_trace
    const STAR = { ...STRAIGHT, neutronStar: 1, neutronSurface: 1.4, neutronHeat: 1e6 }
    const grown = frameOf(m, { ...STAR, expansion: 3 })
    const lighter = grown.step.holeMass
    const g = grown.step.lensGrowth
    t.above('the growth the lens is handed, H r_s / c', g, 0)
    t.below('the mass the step is handed, a share of Size\'s', lighter, 1)
    t.above('the mass the step is handed, above none', lighter, 0)
    // The lens's camera, in the lighter hole's r_s, as the hole's is (seenU of advance)
    const u = grown.composite.traceU
    const s = Math.sqrt(1 - u)
    const sine = 1.4 * SHADOW_RADII * u * s
    t.within('the rim\'s impact parameter over the camera\'s distance, in that hole\'s r_s', grown.composite.neutronReach, 1.4 * SHADOW_RADII * u, 1e-12)
    t.within('the static camera\'s sine of the rim\'s path (u_neutronCamera_sine)', grown.composite.neutronSine, sine, 1e-12)
    const seen = comovingSeen(sine, Math.sqrt(1 - sine * sine), u, g)
    t.within('tan of the angle the comoving camera sees the rim at (u_neutronCamera_rim)', grown.composite.neutronRim, seen.sine / seen.cosine, 1e-12)
    t.within('the camera\'s g D / s (u_neutronCamera_carry)', grown.composite.neutronCarry, g / (u * s), 1e-12)
    const depth = surfaceDepth(1.4)
    t.within('the surface\'s (H R / c)^2 (u_neutronBend_growth)', grown.composite.neutronGrowth, (g / depth) ** 2, 1e-12)
    t.within('the pole\'s heat seen from the far clock, by the surface\'s well in the growth', grown.composite.neutronKelvin, 1e6 * Math.sqrt(holeWell(1 / depth, grown.step.holeLift)), 1e-6)
    t.within('the sphere the step takes matter at, the surface Star Surface puts in that hole\'s r_s, in Size\'s shadow radii', grown.step.captureRadius / grown.step.holeRadius, lighter * starRadius(1.4), 1e-12)
    const still = frameOf(m, STAR)
    t.is('with no growth: the step\'s mass, the whole', still.step.holeMass, 1)
    t.is('with no growth: the camera\'s g D / s', still.composite.neutronCarry, 0)
    t.is('with no growth: the surface\'s (H R / c)^2', still.composite.neutronGrowth, 0)
  })

  // A neutron star's surface (star_surface.ts): its heat under its dipole, its light's climb, its limb and its
  // turn, each against the law it stands for
  const { GREY_LIMB, LEAN_CELLS, dipoleLean, equatorSpeed, inertiaShare, limbLight, poleScale, starFrame, starRedshift, surfaceHeat, surfaceLight } = m.star_surface
  const { blackBodyLight, lightLuma } = m.black_body
  // A star whose rim is seen sqrt(2) shadow radii out, its surface 3 r_s out
  const DEEP = { ...STRAIGHT, neutronStar: 1, neutronSurface: Math.SQRT2 }
  // The table of the untwisted dipole's lean at the surface of a star `depth` deep (fillSurfaceLean), which the
  // heat reads: (G / F)^2 at every point; flat space's, 1 everywhere, at no depth
  const dipoleLeans = depth => {
    const field = m.magnetosphere.createMagnetoField()
    m.magnetosphere.fillDipole(field, depth)
    return m.magnetosphere.fillSurfaceLean(field, new Float64Array(2 * LEAN_CELLS))
  }
  const flatLeans = dipoleLeans(0)

  law('Light leaving a neutron star 3 r_s out reaches a far camera 1.2247 times redder, and its pole is handed that much cooler', t => {
    t.within('1 + z at R = 3 r_s', starRedshift(1 / 3), 1.2247449, 1e-7)
    t.within('the depth of the surface seen sqrt(2) shadow radii out, r_s / R', surfaceDepth(Math.SQRT2), 1 / 3, 1e-9)
    const frame = frameOf(m, { ...DEEP, neutronHeat: 3000000 })
    t.within('the pole\'s heat a far camera sees, kelvin (u_neutronHeat_kelvin)', frame.composite.neutronKelvin, 3000000 / 1.2247449, 1e-7)
    t.within('what its light is multiplied by: 1 / the luminance of the pole\'s own black body (u_neutronHeat_scale)',
      frame.composite.neutronScale * lightLuma(blackBodyLight(3000000, { source: '', r: 0, g: 0, b: 0 })), 1, 1e-12)
    // Surface Bend draws that share of the star's gravity on its light: none at 0
    t.is('the heat handed at Surface Bend 0, kelvin', frameOf(m, { ...DEEP, neutronHeat: 3000000, neutronBend: 0 }).composite.neutronKelvin, 3000000)
  })

  law('Greenstein and Hartke: the magnetic poles are Cap Contrast times as hot as the equator, and between them as the dipole\'s field stands in the star\'s gravity', t => {
    // The field of a static dipole round a star of mass M, in a static observer's frame (Wasserman and Shapiro
    // 1983, as Rezzolla, Ahmedov and Miller 2001 write it), its moment 1
    const field = (r, theta, M) => {
      const N2 = 1 - 2 * M / r
      const radial = -3 * Math.cos(theta) / (4 * M ** 3) * (Math.log(N2) + 2 * M / r * (1 + M / r))
      const meridian = 3 * Math.sqrt(N2) * Math.sin(theta) / (4 * M * M * r) * (r / M * Math.log(N2) + 1 / N2 + 1)
      return [radial, meridian]
    }
    // Far from the star it is flat space's dipole, 2 cos(theta) / r^3 and sin(theta) / r^3
    const [farRadial, farMeridian] = field(1000, 0.7, 0.5)
    t.within('its radial part 1000 r_s out, in flat space\'s', farRadial / (2 * Math.cos(0.7) / 1e9), 1, 0.003)
    t.within('its part along the meridian 1000 r_s out, in flat space\'s', farMeridian / (Math.sin(0.7) / 1e9), 1, 0.003)
    const lean = dipoleLean(1 / 3)
    t.near('how far a surface 3 r_s out leans the field from flat space\'s, G / F', lean, 1.1035, 0.0005)
    t.within('the same with no depth', dipoleLean(1e-6), 1, 1e-6)
    const leans = dipoleLeans(1 / 3)
    for (const contrast of [2, 3.5]) {
      const chi = contrast ** -4
      const heat = c => surfaceHeat(c, chi, leans, 1, 0, 0) ** 0.25
      t.within(`the pole's heat over the equator's at Cap Contrast ${contrast}`, heat(1) / heat(0), contrast, 1e-12)
      t.within(`the south pole's over the north's at ${contrast}`, heat(-1) / heat(1), 1, 1e-12)
      for (const degrees of [20, 45, 70]) {
        const theta = degrees * Math.PI / 180
        // The field's angle to the normal from its own two parts, with the star's mass, R = 3 r_s = 6 M
        const [radial, meridian] = field(6, theta, 1)
        const upright = radial * radial / (radial * radial + meridian * meridian)
        t.within(`(T / T_pole)^4 ${degrees} degrees from the magnetic pole at Contrast ${contrast}, the law's for the field there`,
          surfaceHeat(Math.cos(theta), chi, leans, 1, 0, 0), upright + chi * (1 - upright), 1e-9)
      }
    }
    const frame = frameOf(m, { ...DEEP, neutronCaps: 2.5 })
    t.within('the conduction ratio handed for Cap Contrast 2.5 (u_neutronHeat_chi)', frame.composite.neutronChi, 2.5 ** -4, 1e-12)
    // The untwisted star's table of its field's lean: (G / F)^2 at every point, no step between them
    const handed = frame.composite.neutronLean.table
    const points = Array.from({ length: LEAN_CELLS }, (_, k) => handed[2 * k])
    t.within('the least of the field\'s lean handed, squared (the merger table\'s last row)', Math.min(...points), lean * lean, 1e-9)
    t.within('the most of it', Math.max(...points), lean * lean, 1e-9)
    t.is('the most a cell of it steps', Math.max(...Array.from({ length: LEAN_CELLS }, (_, k) => Math.abs(handed[2 * k + 1]))), 0)
    // The hot spot sets the heat round the north pole: whole to half its size, gone past it
    const spot = surfaceHeat(1, 1 / 16, flatLeans, Math.cos(0.1), Math.cos(0.2), 625)
    t.within('the heat at the middle of a spot five times the pole\'s', spot ** 0.25, 5, 1e-12)
    t.within('just past its edge, the cap\'s', surfaceHeat(Math.cos(0.21), 1 / 16, flatLeans, Math.cos(0.1), Math.cos(0.2), 625), surfaceHeat(Math.cos(0.21), 1 / 16, flatLeans, 1, 0, 0), 1e-12)
  })

  law('The limb: at Limb Darkening 60%, nature\'s, the face sends (2 + 3 mu) / 5 of its middle\'s light, Eddington\'s grey atmosphere', t => {
    for (const mu of [0, 0.25, 0.5, 1]) t.within(`the light at mu = ${mu}`, limbLight(mu, GREY_LIMB), (2 + 3 * mu) / 5, 1e-12)
    t.is('the darkening the composite is handed at the defaults (u_neutronFace_darkening)', frameOf(m, DEEP).composite.neutronDarkening, GREY_LIMB)
    // The light a place sends goes by that law alone where its heat is the same: a flat ball, the magnetic
    // axis toward the camera, the places on a ring round it, so the same angle from the pole
    const numbers = {
      kelvin: 1e6, chi: 1 / 16, leans: flatLeans, scale: 1, spotInside: 1, spotOutside: 0, spotHeat: 0, speed: 0, doppler: 1, beam: 4, darkening: GREY_LIMB, seen: 0,
      spin: [0, 1, 0], magnet: [0, 0, 1]
    }
    const middle = surfaceLight([0, 0, 1], 1, 1, numbers, { source: '', r: 0, g: 0, b: 0 }).g
    const ringLight = (mu, side) => surfaceLight([side * Math.sqrt(1 - mu * mu), 0, mu], mu, 1, { ...numbers, magnet: [0, 0, 1] }, { source: '', r: 0, g: 0, b: 0 }).g
    // The magnetic pole faces the camera, so a place mu from the middle is mu from the pole: its heat's
    // share of the pole's comes in as well, by Greenstein and Hartke
    for (const mu of [0.3, 0.7]) {
      const heat = surfaceHeat(mu, 1 / 16, flatLeans, 1, 0, 0) ** 0.25
      const own = blackBodyLight(1e6 * heat, { source: '', r: 0, g: 0, b: 0 }).g / blackBodyLight(1e6, { source: '', r: 0, g: 0, b: 0 }).g
      t.within(`the light at mu = ${mu} over the middle's, over its heat's own`, ringLight(mu, 1) / middle / own, (2 + 3 * mu) / 5, 1e-12)
      t.within(`the same on the other side at mu = ${mu}`, ringLight(mu, -1), ringLight(mu, 1), 1e-12)
    }
  })

  law('A star of spin 0.5 three Schwarzschild radii out turns its equator at 0.289 c, and its approaching limb is seen 1.347 times as hot', t => {
    t.within('its moment of inertia in M R^2 (Lattimer and Schutz)', inertiaShare(1 / 3), 0.237 * (1 + 2.844 / 6 + 18.91 / 6 ** 4), 1e-12)
    const speed = equatorSpeed(0.5, 1 / 3)
    t.near('its equator\'s speed past a static observer, c', speed, 0.2893, 0.0005)
    t.is('a star with no spin does not move', equatorSpeed(0, 1 / 3), 0)
    // The spin's axis up, the camera on its equator, a flat ball: the place on the left limb comes toward the
    // camera, the right goes away, and the light of each leaves along the line of sight
    const numbers = {
      kelvin: 1e7, chi: 1, leans: flatLeans, scale: 1, spotInside: 1, spotOutside: 0, spotHeat: 0, speed, doppler: 1, beam: 4, darkening: 0, seen: 0,
      spin: [0, 1, 0], magnet: [0, 1, 0]
    }
    const approaching = (1 + speed) / Math.sqrt(1 - speed * speed)
    t.near('the shift of the approaching limb, the law\'s', approaching, 1.347, 0.001)
    const left = surfaceLight([-1, 0, 0], 0, 1, numbers, { source: '', r: 0, g: 0, b: 0 })
    const right = surfaceLight([1, 0, 0], 0, 1, numbers, { source: '', r: 0, g: 0, b: 0 })
    const seen = (kelvin, into) => lightLuma(blackBodyLight(kelvin, into))
    t.within('the left limb\'s light, a black body that many times as hot', lightLuma(left), seen(1e7 * approaching, { source: '', r: 0, g: 0, b: 0 }), 1e-12)
    t.within('the right limb\'s, as many times cooler', lightLuma(right), seen(1e7 / approaching, { source: '', r: 0, g: 0, b: 0 }), 1e-12)
    // Above 100 000 kelvin the light goes as the heat: the approaching limb is the shift's square brighter
    // than the receding one
    t.within('the two limbs\' light, over the square of the shift', lightLuma(left) / lightLuma(right) / approaching ** 2, 1, 0.002)
    const frame = frameOf(m, { ...DEEP, blackHoleSpin: 0.5 })
    t.within('the speed advance hands the composite at Black Hole Spin 0.5 (u_neutronFace_speed)', frame.composite.neutronSpeed, speed, 1e-9)
    t.is('and with no spin', frameOf(m, DEEP).composite.neutronSpeed, 0)
  })

  law('A neutron star turns about its spin\'s axis, its magnetic pole Magnetic Tilt from it, and its face is nature\'s at the defaults', t => {
    // 3D off: the camera at rest sees Spin Tilt 80 and Spin Axis 0 as an axis up, leaning 10 degrees toward it
    const frame = frameOf(m, { ...DEEP, threeD: false, spinTilt: 80, spinAxis: 0, neutronTilt: 30 }, { frames: 120 })
    const { neutronSpin: spin, neutronMagnet: magnet } = frame.composite
    const tilt = 80 * Math.PI / 180
    t.within('the spin\'s axis handed, its part up', spin[1], Math.sin(tilt), 1e-9)
    t.within('its part toward the camera', spin[2], Math.cos(tilt), 1e-9)
    t.within('the cosine of the magnetic pole\'s angle from it', magnet[0] * spin[0] + magnet[1] * spin[1] + magnet[2] * spin[2], Math.cos(30 * Math.PI / 180), 1e-9)
    // The meridian the pole leans toward, turned with the star about the axis handed, stays square to it
    const out = new Float64Array(6)
    starFrame(spin[0], spin[1], spin[2], 1, 0, 0, 1, 0.5, out)
    t.near('the meridian square to the axis', out[0] * spin[0] + out[1] * spin[1] + out[2] * spin[2], 0, 1e-9)
    // A turn: the pole goes round the axis and comes back
    starFrame(0, 1, 0, 1, 0, 0, 0, 0.5, out)
    const start = Array.from(out.slice(3))
    starFrame(0, 1, 0, 1, 0, 0, Math.PI / 2, 0.5, out)
    t.within('a quarter turn the right-handed way about the axis up takes the pole from the right toward the camera\'s far side', out[5], -Math.sin(0.5), 1e-12)
    starFrame(0, 1, 0, 1, 0, 0, 2 * Math.PI, 0.5, out)
    t.near('a whole turn brings it back', Math.hypot(out[3] - start[0], out[4] - start[1], out[5] - start[2]), 0, 1e-12)
    const plain = frameOf(m, DEEP).composite
    t.is('the Doppler shift, nature\'s (u_neutronFace_doppler)', plain.neutronDoppler, 1)
    t.within('the light the pole\'s own black body is multiplied by at the default heat', plain.neutronScale, poleScale(1e6), 1e-12)
  })
}
