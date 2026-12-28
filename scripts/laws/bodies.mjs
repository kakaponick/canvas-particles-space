// What stands in the main hole's stead (src/lib/hole_stead.ts): a planet with a mass of its own, a neutron star with a
// surface.
// - Held: the numbers advance hands the lens, the sheet and the step, the lens against the ray followed directly
//   (direct.mjs), the well against the slowing of time, the surface against its grazing ray.
// - Lengths are in shadow radii unless a line says otherwise.
// - Not held: what the card does with these numbers (the step's pull by the mass it is handed, the composite's lens,
//   the star's face) is shader text, which Node does not run.
import { sweepFrom } from './direct.mjs'
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'
import { AT_REST, frameOf, sceneOf, steadStar } from './stand_in.mjs'

export default function bodies ({ law }, m) {
  const { SHADOW_RADII, leastCapture, noReturn } = m.units
  const { surfaceDepth } = m.ray_image
  // The first image of the first body of a frame's list as a neutron star, its face and its beams
  const faceOf = frame => frame.system.images[0].neutron[0]
  const beamsOf = frame => frame.system.beams[0]
  const {
    LEAST_MASS, LEAST_WELL, bodyMass, captureCircle, massCamera, massEinstein, massWell, planetRadius, steadDepth, steadRim,
    stepMass
  } = m.hole_stead
  const { traceSweep, ringRatio, shadowAngle, cameraAt } = m.lens_trace
  const { sheetDent } = m.space_grid

  // The ray's whole bend: its sweep beyond a straight line's, pi - theta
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
    // With no planet Planet Mass does nothing: a hole and a neutron star have the whole mass
    t.is('the share with no planet, at Planet Mass 0', bodyMass(planetRadius(0, 1.5), 0), 1)
    t.is('the share a planet has at Planet Mass 0.3', bodyMass(planetAt, 0.3), 0.3)
  })

  law('Light passing a planet of a quarter of the mass is bent as round a hole that light, a quarter as far where the field is weak', t => {
    // The same camera and ray, counted in the lighter body's Schwarzschild radius
    const camera = 1 / 1000
    const share = 0.25
    const theta = aimed(50, camera)
    const own = massCamera(camera, share)
    t.within('radians the ray sweeps, against the ray followed directly past a body that light', traceSweep(theta, own), sweepFrom(own, theta), 1e-6)
    // The weak field bends by 2 r_s / b, so by the share; the next order, 15 pi / 16 (r_s / b)^2, is the 2%
    t.within('its bend, in the bend the hole gives the same ray', bend(theta, own) / bend(theta, camera), share, 0.03)
    // The same law nearer in
    t.within('the bend of a tenth of the mass 20 r_s out, in the bend of the hole', bend(aimed(20, camera), massCamera(camera, 0.1)) / bend(aimed(20, camera), camera), 0.1, 0.07)
  })

  law('The Einstein radius of a lighter planet is where its own rays close: the ray aimed there comes out straight behind it', t => {
    // The picture is in tan(angle) at the hole's scale: a hole's shadow seen from there stands 1 shadow radius from the
    // middle
    const angleAt = (radius, camera) => Math.atan(radius * Math.tan(shadowAngle(camera)))
    // The default camera: Size 8% on a 1920 x 1080 frame, 28.9 r_s away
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
    const depth = steadDepth(3 / SHADOW_RADII)
    const rim = steadRim(depth)
    t.within('the depth of a surface 3 r_s out, r_s over its radius', depth, 1 / 3, 1e-12)
    t.within('its rim, shadow radii', rim, Math.SQRT2, 1e-12)
    // The surface of no return at Event Horizon 1 round a hole that does not spin, or a surface farther out
    t.within('the sphere the field is taken at, r_s', noReturn(1, 0, 1 / depth), 3, 1e-12)
    t.within('the circle on the picture the title\'s dust is taken at, shadow radii', captureCircle(1, 0, rim), Math.SQRT2, 1e-12)
    // No surface lies inside the photon sphere, whose rim is the shadow's
    t.within('the depth of a body of no size', steadDepth(0), 2 / 3, 1e-12)
    t.within('its rim, shadow radii', steadRim(steadDepth(0)), 1, 1e-12)
    t.within('a body in the stead of a hole of half the mass lies half as deep', steadDepth(3 / SHADOW_RADII, 0.5), 1 / 6, 1e-12)
    t.is('the rim of none', steadRim(0), 0)
    t.within('the sphere with no star and no planet, r_s', noReturn(1, 0, 0), leastCapture(0), 1e-12)
    // A planet's surface is its own radius, in space and on the picture
    t.within('the sphere a planet of Planet Surface 1.5 takes at, shadow radii', noReturn(1, 0, planetRadius(1, 1.5) * SHADOW_RADII) / SHADOW_RADII, 1.5, 1e-12)
    t.is('the circle the title\'s dust is taken at', captureCircle(1, planetRadius(1, 1.5), 0), 1.5)
  })

  law('The sheet under a planet is the well of its mass: as deep as that mass slows time there, and flat at none', t => {
    // The sheet tells a place by where it is seen: a ray seen b from a body grazes R with R / sqrt(1 - r_s / R) = b
    // (found by halving), where time runs slow by 1 - sqrt(1 - r_s / R), which the sheet counts in a hole's at its
    // shadow's edge, the photon sphere, 1.5 r_s. In the body's own r_s, the share of the hole's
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

  // Camera straight on, Lensed Grid behind, sheet laid, so that advance works out every number a body's mass goes into
  // (run on stand_in.mjs)
  const STRAIGHT = { ...AT_REST, gridSky: 0.6, gridSkyPull: 1, gridSheet: 1 }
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
    // A planet as heavy as the hole, and the hole itself: one lens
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
      // traceScale is the focal length (u_trace.y)
      const theta = Math.atan(seen.einstein / seen.traceScale)
      t.near(`radians swept by the ray aimed at the ring handed at Planet Mass ${share}`, traceSweep(theta, seen.traceU), Math.PI, 1e-6)
      t.below('that ring, in the ring a hole has', seen.einstein / hole.einstein, 1)
    }
    // A second hole keeps its own lens beside a planet of any mass
    const beside = share => frameOf(m, { ...PLANET, planetMass: share, companionSize: 0.5, companionDistance: 8 }).composite.companionEinstein
    t.above('a second hole\'s ring beside a planet as heavy as the hole, pixels', beside(1), 1)
    t.is('a second hole\'s ring beside a planet of no mass is the same', beside(0), beside(1))
  })

  law('A neutron star hands the step its surface to take matter at, and its face the depth it is bent by and the camera it is seen from', t => {
    // A rim seen 1.4 shadow radii out: the surface 2.96 r_s out, the radius whose grazing ray, R / sqrt(1 - r_s / R), is seen there
    const STAR = { ...STRAIGHT, ...steadStar(m, 1.4) }
    const deep = 1 / surfaceDepth(1.4)
    const radius = deep / SHADOW_RADII
    t.near('the radius of that surface, r_s', deep, 2.96, 0.005)
    t.within('where the ray that grazes it is seen, shadow radii', deep / Math.sqrt(1 - 1 / deep) / SHADOW_RADII, 1.4, 1e-12)
    const space = frameOf(m, STAR)
    t.within('the sphere the step takes matter at, in the shadow\'s radii', space.step.captureRadius / space.step.holeRadius, radius, 1e-12)
    const settled = frameOf(m, STAR, { frames: 120 })
    t.within('the sphere it takes matter at two seconds on, the same', settled.step.captureRadius / settled.step.holeRadius, radius, 1e-12)
    const hole = frameOf(m, STRAIGHT)
    t.within('the sphere with no star, r_s', hole.step.captureRadius / hole.step.holeRadius * SHADOW_RADII, leastCapture(0), 1e-12)
    // One that sends no light takes matter too
    const bare = frameOf(m, { ...STRAIGHT, ...steadStar(m, 1.4, { light: 0 }) })
    t.within('the sphere of a star of Light 0', bare.step.captureRadius / bare.step.holeRadius, radius, 1e-12)
    // One in the second hole's stead takes it at a surface of its own, its Radius in the main hole's shadow radii
    const pair = { ...STRAIGHT, companionSize: 0.5, companionDistance: 8 }
    const second = frameOf(m, { ...pair, starSystem: m.star_system.starSystemText([{ name: 'B', face: 'neutron', stead: 'second', radius: 0.8 }]) })
    t.within('the sphere the second hole\'s stead takes matter at, in the main hole\'s shadow radii', second.step.companionCapture / second.step.holeRadius, 0.8, 1e-9)
    t.above('over what the hole there takes it at', second.step.companionCapture / frameOf(m, pair).step.companionCapture, 1.2)
    t.is('and the ring it has no more', [second.composite.companionRingBase, second.composite.companionRingFeed].join(), '0,0')
    t.is('nor the main hole\'s, with a star there', [space.composite.ringBase, space.composite.ringFeed].join(), '0,0')
    // The face: Surface Bend of the depth
    const face = faceOf(space)
    t.within('the depth the face is handed (u_neutronBend_depth)', face.neutronDepth, surfaceDepth(1.4), 1e-12)
    t.is('the depth at Surface Bend 0, a flat ball', faceOf(frameOf(m, { ...STAR, neutronBend: 0 })).neutronDepth, 0)
    t.within('the depth at Surface Bend 0.5', faceOf(frameOf(m, { ...STAR, neutronBend: 0.5 })).neutronDepth, 0.5 * surfaceDepth(1.4), 1e-12)
    // From the lens's camera, D = 1 / traceU r_s away, the rim's ray arrives at sine b sqrt(1 - r_s / D) / D, so the
    // rim stands at tan of that angle on the picture, as the shadow does at its own
    const camera = space.composite.traceU
    t.above('1 / the camera\'s distance the lens is handed, r_s', camera, 0)
    const rimSine = 1.4 * SHADOW_RADII * camera * Math.sqrt(1 - camera)
    t.within('tan of the angle the camera sees the rim at (u_neutronCamera_rim)', face.neutronRim, Math.tan(Math.asin(rimSine)), 1e-12)
    t.within('the rim\'s impact parameter over the camera\'s distance (u_neutronCamera_reach)', face.neutronReach, 1.4 * SHADOW_RADII * camera, 1e-12)
    t.within('the rim on the picture over the shadow there', space.step.focal * face.neutronRim / space.composite.horizon, Math.tan(Math.asin(rimSine)) / Math.tan(shadowAngle(camera)), 1e-9)
    t.is('the mass the step is handed under a star, the whole', space.step.holeMass, 1)
  })

  law('In a growing space a neutron star in the hole\'s stead is seen from the camera that moves with the growth, as the hole is (F41): at Expansion 3 advance hands the step the lighter hole\'s mass, the lens its growth, the face the camera as many of that hole\'s r_s off, its rim where comovingSeen carries the static sine of its path, the camera\'s g D / s and that sine, and the surface\'s climb by the far clock with its (H R / c)^2; with no growth none of it', t => {
    const { holeWell } = m.units
    const { comovingSeen } = m.lens_trace
    const STAR = { ...STRAIGHT, ...steadStar(m, 1.4), neutronHeat: 1e6 }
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
    t.within('the rim\'s impact parameter over the camera\'s distance, in that hole\'s r_s', faceOf(grown).neutronReach, 1.4 * SHADOW_RADII * u, 1e-12)
    t.within('the static camera\'s sine of the rim\'s path (u_neutronCamera_sine)', faceOf(grown).neutronSine, sine, 1e-12)
    const seen = comovingSeen(sine, Math.sqrt(1 - sine * sine), u, g)
    t.within('tan of the angle the comoving camera sees the rim at (u_neutronCamera_rim)', faceOf(grown).neutronRim, seen.sine / seen.cosine, 1e-12)
    t.within('the camera\'s g D / s (u_neutronCamera_carry)', faceOf(grown).neutronCarry, g / (u * s), 1e-12)
    const depth = surfaceDepth(1.4)
    t.within('the surface\'s (H R / c)^2 (u_neutronBend_growth)', faceOf(grown).neutronGrowth, (g / depth) ** 2, 1e-12)
    t.within('the pole\'s heat seen from the far clock, by the surface\'s well in the growth', faceOf(grown).neutronKelvin, 1e6 * Math.sqrt(holeWell(1 / depth, grown.step.holeLift)), 1e-6)
    t.within('the sphere the step takes matter at, the surface its Radius puts in that hole\'s r_s, in Size\'s shadow radii', grown.step.captureRadius / grown.step.holeRadius, lighter / (depth * SHADOW_RADII), 1e-12)
    const still = frameOf(m, STAR)
    t.is('with no growth: the step\'s mass, the whole', still.step.holeMass, 1)
    t.is('with no growth: the camera\'s g D / s', faceOf(still).neutronCarry, 0)
    t.is('with no growth: the surface\'s (H R / c)^2', faceOf(still).neutronGrowth, 0)
  })

  // A neutron star's surface (star_surface.ts): its heat under its dipole, its light's climb, its limb and its
  // turn, each against the law it stands for
  const { GREY_LIMB, LEAN_CELLS, dipoleLean, equatorSpeed, inertiaShare, limbLight, poleScale, starFrame, starRedshift, surfaceHeat, surfaceLight } = m.star_surface
  const { blackBodyLight, lightLuma } = m.black_body
  // A star whose rim is seen sqrt(2) shadow radii out, its surface 3 r_s out
  const DEEP = { ...STRAIGHT, ...steadStar(m, Math.SQRT2) }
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
    t.within('the pole\'s heat a far camera sees, kelvin (u_neutronHeat_kelvin)', faceOf(frame).neutronKelvin, 3000000 / 1.2247449, 1e-7)
    t.within('what its light is multiplied by: 1 / the luminance of the pole\'s own black body (u_neutronHeat_scale)',
      faceOf(frame).neutronScale * lightLuma(blackBodyLight(3000000, { source: '', r: 0, g: 0, b: 0 })), 1, 1e-12)
    // Surface Bend draws that share of the star's gravity on its light: none at 0
    t.is('the heat handed at Surface Bend 0, kelvin', faceOf(frameOf(m, { ...DEEP, neutronHeat: 3000000, neutronBend: 0 })).neutronKelvin, 3000000)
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
    t.within('the conduction ratio handed for Cap Contrast 2.5 (u_neutronHeat_chi)', faceOf(frame).neutronChi, 2.5 ** -4, 1e-12)
    // Pairs of (G / F)^2 and its step to the next, 0 for the untwisted star
    const handed = faceOf(frame).neutronLean.table
    const points = Array.from({ length: LEAN_CELLS }, (_, k) => handed[2 * k])
    t.within('the least of the field\'s lean handed, squared (u_neutronLean)', Math.min(...points), lean * lean, 1e-9)
    t.within('the most of it', Math.max(...points), lean * lean, 1e-9)
    t.is('the most a cell of it steps', Math.max(...Array.from({ length: LEAN_CELLS }, (_, k) => Math.abs(handed[2 * k + 1]))), 0)
    // The hot spot sets the heat round the north pole: whole to half its size, gone past it
    const spot = surfaceHeat(1, 1 / 16, flatLeans, Math.cos(0.1), Math.cos(0.2), 625)
    t.within('the heat at the middle of a spot five times the pole\'s', spot ** 0.25, 5, 1e-12)
    t.within('just past its edge, the cap\'s', surfaceHeat(Math.cos(0.21), 1 / 16, flatLeans, Math.cos(0.1), Math.cos(0.2), 625), surfaceHeat(Math.cos(0.21), 1 / 16, flatLeans, 1, 0, 0), 1e-12)
  })

  law('The limb: at Limb Darkening 60%, nature\'s, the face sends (2 + 3 mu) / 5 of its middle\'s light, Eddington\'s grey atmosphere', t => {
    for (const mu of [0, 0.25, 0.5, 1]) t.within(`the light at mu = ${mu}`, limbLight(mu, GREY_LIMB), (2 + 3 * mu) / 5, 1e-12)
    t.is('the darkening the face is handed at the defaults (u_neutronFace_darkening)', faceOf(frameOf(m, DEEP)).neutronDarkening, GREY_LIMB)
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
    t.within('the speed advance hands the face at Black Hole Spin 0.5 (u_neutronFace_speed)', faceOf(frame).neutronSpeed, speed, 1e-9)
    t.is('and with no spin', faceOf(frameOf(m, DEEP)).neutronSpeed, 0)
  })

  law('A neutron star turns about its spin\'s axis, its magnetic pole Magnetic Tilt from it, and its face is nature\'s at the defaults', t => {
    // The camera at rest sees Spin Tilt 80 and Spin Axis 0 as an axis up, leaning 10 degrees toward it
    const frame = frameOf(m, { ...DEEP, ...AT_REST, spinTilt: 80, spinAxis: 0, neutronTilt: 30 }, { frames: 120 })
    // (the face's own axes run right, down and ahead)
    const [spin, magnet] = [faceOf(frame).neutronSpin, faceOf(frame).neutronTurn.slice(3)].map(([x, y, z]) => [x, -y, -z])
    const tilt = 80 * Math.PI / 180
    t.within('the spin\'s axis handed, its part up', spin[1], Math.sin(tilt), 1e-9)
    t.within('its part toward the camera', spin[2], Math.cos(tilt), 1e-9)
    t.within('the cosine of the magnetic pole\'s angle from it', magnet[0] * spin[0] + magnet[1] * spin[1] + magnet[2] * spin[2], Math.cos(30 * Math.PI / 180), 1e-9)
    // The meridian the pole leans toward, turned with the star about the axis handed, stays square to it
    const out = new Float64Array(6)
    starFrame(spin[0], spin[1], spin[2], 1, 0, 0, 1, 0.5, out)
    t.near('the meridian square to the axis', out[0] * spin[0] + out[1] * spin[1] + out[2] * spin[2], 0, 1e-9)
    starFrame(0, 1, 0, 1, 0, 0, 0, 0.5, out)
    const start = Array.from(out.slice(3))
    starFrame(0, 1, 0, 1, 0, 0, Math.PI / 2, 0.5, out)
    t.within('a quarter turn the right-handed way about the axis up takes the pole from the right toward the camera\'s far side', out[5], -Math.sin(0.5), 1e-12)
    starFrame(0, 1, 0, 1, 0, 0, 2 * Math.PI, 0.5, out)
    t.near('a whole turn brings it back', Math.hypot(out[3] - start[0], out[4] - start[1], out[5] - start[2]), 0, 1e-12)
    const plain = faceOf(frameOf(m, DEEP))
    t.is('the Doppler shift, nature\'s (u_neutronFace_doppler)', plain.neutronDoppler, 1)
    t.within('the light the pole\'s own black body is multiplied by at the default heat', plain.neutronScale, poleScale(1e6), 1e-12)
  })

  // A pulsar's radio beams (pulsar_beam.ts)
  const { beamLight, beamSweep, beamTurn, beamWidth, createBeamShape, emissionHeight, layBeamShape, lightCylinder } = m.pulsar_beam
  const { PULSAR_RS_KM } = m.units
  const angleOf = width => Math.acos(1 - width / 2)

  law('A pulsar\'s beam fills the lines of its field that reach the light cylinder up to the height Kijak and Gil measured, and opens past it to 1.24 degrees sqrt(r / 10 km) for a second', t => {
    // A star of 12 km: r_s over its radius
    const well = PULSAR_RS_KM / 12
    t.within('the light cylinder at a second, km: c P / 2 pi', lightCylinder(1, well) * 12, 47713.45, 1e-6)
    // At a second and Pdot 1e-15, which a dipole of 6.4e19 sqrt(P Pdot) gauss brakes at, the radio leaves 400 km up, 40
    // radii of a 10 km star
    t.within('the height the radio leaves at, km, at a second and Pdot 1e-15', emissionHeight(1, Math.log10(6.4e19 * Math.sqrt(1e-15))), 400, 1e-9)
    t.within('at 0.0014 s it is that times 0.0014^0.30', emissionHeight(0.0014, Math.log10(6.4e19 * Math.sqrt(0.0014 * 1e-15))), 400 * 0.0014 ** 0.3, 1e-9)
    const slow = layBeamShape(1, 12, 1, well, 1, createBeamShape())
    t.within('the angle its edge heads to, degrees, against the narrow cone\'s in flat space', slow.opening * 180 / Math.PI, 1.24 * Math.sqrt(slow.height * 1.2), 0.03)
    // On the surface the bundle is the cap inside which no loop closes under the light cylinder (dipoleFoot)
    t.within('the cap it stands on, radians', angleOf(beamWidth(1, slow)), m.star_surface.dipoleFoot(1 / slow.lag, well), 1e-6)
    t.within('the edge just past the height against just under it', angleOf(beamWidth(slow.height * 1.0001, slow)), angleOf(beamWidth(slow.height, slow)), 1e-3)
    // Emission Height is held between the surface and where the last open line runs level, sin^2 = 2/3 of a dipole's
    t.is('the height at Emission Height 0, star radii', layBeamShape(1, 12, 0, well, 1, createBeamShape()).height, 1)
    const fast = layBeamShape(0.0014, 9, 10, well, 1, createBeamShape())
    t.within('and where ten times the measured lies past that, in light cylinders', fast.height * fast.lag, 2 / 3, 1e-12)
    t.near('where the edge heads square to the axis, degrees', fast.opening * 180 / Math.PI, 90, 4)
  })

  law('The edge of a pulsar\'s beam past its height is the null geodesic that leaves there, at its two ends whole and between them within a five-hundredth of its angle', t => {
    for (const [period, gauss] of [[0.0014, 9], [0.0334, 12.9], [1, 12]]) {
      const well = 0.33
      const shape = layBeamShape(period, gauss, 1, well, 1, createBeamShape())
      const edge = angleOf(beamWidth(shape.height, shape))
      const lean = Math.atan(0.5 * Math.tan(edge) * dipoleLean(well / shape.height))
      // u'' = 1.5 well u^2 - u, by Runge and Kutta's fourth order
      const b = shape.height * Math.sin(lean) / Math.sqrt(1 - well / shape.height)
      let [u, v, phi] = [1 / shape.height, -Math.cos(lean) / b, 0]
      const h = beamSweep(shape.height, lean, well) / 4000
      let widest = 0
      const pull = at => 1.5 * well * at * at - at
      while (u > 0) {
        const [k1, l1] = [v, pull(u)]
        const [k2, l2] = [v + 0.5 * h * l1, pull(u + 0.5 * h * k1)]
        const [k3, l3] = [v + 0.5 * h * l2, pull(u + 0.5 * h * k2)]
        const [k4, l4] = [v + h * l3, pull(u + h * k3)]
        const next = u + h / 6 * (k1 + 2 * k2 + 2 * k3 + k4)
        if (next <= 0) {
          phi += h * u / (u - next)
          break
        }
        u = next
        v += h / 6 * (l1 + 2 * l2 + 2 * l3 + l4)
        phi += h
        widest = Math.max(widest, Math.abs(angleOf(beamWidth(1 / u, shape)) - edge - phi) / (edge + phi))
      }
      t.within(`the angle the ray heads to at ${period} s, radians`, shape.opening, edge + phi, 1e-6)
      t.below(`the edge's widest gap from that ray on its way, a share of its angle, at ${period} s`, widest, 0.002)
    }
  })

  law('A far observer sees a pulsar\'s beam 2 r / R_LC ahead of its pole: its light left the height that much nearer, and was turned on by the height\'s own speed (Blaskiewicz, Cordes and Wasserman 1991)', t => {
    const shape = layBeamShape(1, 12, 1, 0.28, 1, createBeamShape())
    // Against the pole as the face is drawn, whose own light left the surface: 1 / R_LC less
    t.within('radians round the axis', beamTurn(1e7, 1, 1e9, shape), (2 * shape.height - 1) * shape.lag, 1e-3)
    // From the side the far part trails by the light's whole way less the turn it was given
    t.within('seen from the side, a thousand star radii out', beamTurn(1000, 0, 1e9, shape), -((1000 - shape.height) ** 2) / 1000 * shape.lag, 1e-5)
    t.is('a star shown turning against its spin has it the other way', beamTurn(1000, 0, 1e9, { ...shape, lag: -shape.lag }), -beamTurn(1000, 0, 1e9, shape))
  })

  law('The light a ray gathers from a pulsar\'s beams is the sum along the null geodesic, within a hundredth of the screen\'s white', t => {
    const { beamShare } = m.pulsar_beam
    const tilt = 70 * Math.PI / 180
    const spin = [0, Math.sin(tilt), Math.cos(tilt)]
    const frame = new Float64Array(6)
    const camera = 62
    const reach = 40
    const screen = light => Math.min(light, 1) ** (1 / 2.2)
    let widest = 0
    let lit = 0
    for (const [period, gauss, well] of [[0.0014, 9, 0.28], [0.0334, 12.9, 0.28], [1, 12, 0.6]]) {
      const shape = layBeamShape(period, gauss, 1, well, 1, createBeamShape())
      const bright = 10 * Math.sqrt(beamWidth(10, shape) * Math.log(1000) / Math.PI)
      for (const turned of [0.6, 2.4, 4.4]) {
        starFrame(...spin, 1, 0, 0, turned, 50 * Math.PI / 180, frame)
        const magnet = [frame[3], frame[4], frame[5]]
        const toBeam = Math.atan2(magnet[1], magnet[0])
        for (const [theta, aside] of [[0.01, 0], [0.03, 0], [0.1, 0.05], [0.3, 0], [0.04, 2.5], [0.2, Math.PI]]) {
          const side = [Math.cos(toBeam + aside), Math.sin(toBeam + aside)]
          const b = Math.sin(theta) * camera / Math.sqrt(1 - well / camera)
          // The ray by its angle round the star in even steps, the light of each the beams' share there over r^2 and
          // their width, times its length r^2 dphi / b
          let [u, v, phi, sum] = [1 / camera, Math.cos(theta) / b, 0, 0]
          const h = Math.PI / 20000
          while (u > 0 && u < 1) {
            const r = 1 / u
            if (r < 4 * reach) {
              // The nearer beam's: the other's share is under a millionth wherever this one's is not
              const share = Math.abs(beamShare(Math.sin(phi) * side[0], Math.sin(phi) * side[1], Math.cos(phi), r, camera, spin, magnet, shape))
              sum += share / beamWidth(r, shape) * Math.exp(-((r / reach) ** 2)) * (1 - well * u) ** 2 * h / b
            }
            const half = v + 0.5 * h * (1.5 * well * u * u - u)
            u += h * half
            v = half + 0.5 * h * (1.5 * well * u * u - u)
            phi += h
          }
          const got = beamLight(...side, Math.sin(theta), Math.cos(theta), camera, well, reach, 4, 0, spin, magnet, shape)
          widest = Math.max(widest, Math.abs(screen(got * bright) - screen(sum * bright)))
          if (sum * bright > 0.05) lit++
        }
      }
    }
    t.above('the rays of 54 that meet a beam', lit, 20)
    t.below('the widest gap at Radio Beams 1, the screen\'s numbers', widest, 0.01)
  })

  law('A beam is seen as far as the nearest body or shadow in its ray\'s way, and no farther: past a body half way along it the light is what the ray gathers before it, and beside a shadow\'s edge that share of the rest', t => {
    const text = m.neutron_shaders.beamsFragmentShaderSource
    const shape = layBeamShape(1, 12, 1, 0.3, 1, createBeamShape())
    // The ray passes 6 star radii from the star, across a beam that leans toward the camera, so that its two edges stand
    // at different depths
    const magnet = [Math.sin(0.9), 0, Math.cos(0.9)]
    const D = 400
    const uniforms = {
      u_beam: [1, shape.lag, shape.height, 60], u_beamEdge: [shape.cos, shape.sin, shape.bend, shape.open], u_beamStar: [shape.well, D],
      u_beamSight: [0.3, 0, 0, 0], u_particleBeam: [4]
    }
    const run = readGlsl(cutFunction(text, 'beamLight').text, { uniforms })
    // Depths are counted from the camera in star radii, the star's middle D off
    const lit = (ends, holes = 1e9, shade = 1) => run({ ends, holes, shade, D, sine: 6 / D, cosine: Math.sqrt(1 - (6 / D) ** 2), mx: magnet[0], mz: magnet[2] },
      'beamEnds = ends; beamHoles = vec2(holes, 1.0e9); beamShades = vec2(shade, 1.0); beamDeep = vec3(D, 0.0, -1.0); float light = beamLight(vec2(1.0, 0.0), sine, cosine, 0.0, vec3(0.0, 1.0, 0.0), vec3(mx, 0.0, mz));', ['light'])[0]
    const whole = lit(1e9)
    t.above('the light of the whole ray', whole, 0)
    // The beam crosses the ray 6 / tan(0.9) before the star's middle
    const crosses = D - 6 / Math.tan(0.9)
    t.near('with a body before it', lit(crosses - 3) / whole, 0, 1e-12)
    t.within('with one behind it', lit(crosses + 3), whole, 1e-9)
    t.above('with one half way through, the share of it', lit(crosses) / whole, 0.1)
    t.below('and no more than', lit(crosses) / whole, 0.9)
    t.within('behind a hole whose shadow takes half the pixel', lit(1e9, crosses - 3, 0.5), 0.5 * whole, 1e-6)
    t.near('and all of it', lit(1e9, crosses - 3, 0) / whole, 0, 1e-12)
    t.within('before that hole', lit(1e9, crosses + 3, 0), whole, 1e-6)
  })

  law('Radio Beams 1 draws a beam seen from the side as bright as its colour ten star radii out, whatever its width', t => {
    for (const [period, height] of [[0.0334, 1], [1, 1], [1, 5]]) {
      // The axis across the picture, the camera far off, no gravity on the light and no end to the dust
      const frame = frameOf(m, { ...DEEP, ...AT_REST, blackHoleSize: 0.5, spinTilt: 90, spinAxis: 0, neutronTilt: 90, neutronTurn: 0, neutronBend: 0, neutronBeam: 1, neutronPeriod: period, neutronField: 12, neutronBeamHeight: height, neutronBeamReach: 1100 })
      const beams = beamsOf(frame)
      const [spin, magnet] = [faceOf(frame).neutronSpin, faceOf(frame).neutronTurn.slice(3)].map(([x, y, z]) => [x, -y, -z])
      const theta = Math.asin(10 / beams.beamCamera)
      const light = beamLight(1, 0, Math.sin(theta), Math.cos(theta), beams.beamCamera, 0, beams.beamReach, 4, 0, spin, magnet, beams.beamShape)
      t.within(`its middle's light at ${period} s and Emission Height ${height}`, light * beams.beamLight, 1, 0.06)
    }
    t.is('and at 0 none is drawn', frameOf(m, { ...DEEP, neutronBeam: 0 }).system.beaming, 0)
    t.is('nor with no star', frameOf(m, { ...STRAIGHT, neutronBeam: 1 }).system.beaming, 0)
  })

  law('A star off the middle of the picture is seen along its own line: its pole stands across that line and up it where a step along the pole moves the direction the camera sees it in', t => {
    const { onLine } = m.pulsar_beam
    for (const [x, y] of [[0.5, 0.5], [0.2, 0.3], [0.9, 0.95]]) {
      const { system } = frameOf(m, { ...DEEP, ...AT_REST, cameraYaw: 25, cameraPitch: -20, blackHoleX: x, blackHoleY: y, spinTilt: 60, spinAxis: 20, neutronTilt: 40 })
      const image = system.images[0]
      const place = Array.from(image.place[0].slice(0, 3))
      const pole = Array.from(image.neutron[0].neutronTurn.slice(3))
      const seen = new Float64Array(3)
      onLine(place, pole, 0, seen)
      const away = Math.hypot(...place)
      const step = 1e-3 * away
      const moved = place.map((value, c) => value + step * pole[c])
      const far = Math.hypot(...moved)
      const across = new Float64Array(3)
      onLine(place, moved.map((value, c) => (value / far - place[c] / away) * 1e3), 0, across)
      t.near(`the pole across the line, the star at ${x}, ${y}`, across[0], seen[0], 0.002)
      t.near('and up it', across[1], seen[1], 0.002)
      t.within('its length kept', Math.hypot(...seen), 1, 1e-12)
    }
  })

  law('A script\'s pulsar() tells the beam\'s light at the camera as the scene stepped to that second draws it, and its passes stand where that light is most', t => {
    const { writeFilm } = m.film_script
    const { planFilm, applyTracks, filmSpeed } = m.film
    // A star spun up on its way, its axis leaning toward a camera that circles it, the film slowed for a while
    const { film, marks } = writeFilm(`
      film({ size: 'vertical', fps: 30, warmup: 1, settings: { fieldEnabled: false, starSystem: [{ name: 'Star', face: 'neutron', stead: 'main', radius: 1.35 }], neutronBeam: 1, neutronPeriod: 0.2, neutronField: 12, neutronTilt: 42,
        neutronTurn: 0.4, neutronPhase: 60, spinTilt: 50, spinAxis: 15, cameraYaw: 10, cameraPitch: -8, cameraRoll: 25, cameraLookYaw: 6, cameraLookPitch: -4, blackHoleX: 0.35, blackHoleY: 0.6, blackHoleSize: 5, cameraSpin: 3 } })
      meanwhile(() => { wait(1); to({ neutronTurn: 1.5 }, 2) })
      meanwhile(() => { to({ cameraYaw: 40 }, 4) })
      meanwhile(() => { wait(2); slow(0.5, () => { wait(1) }) })
      const radio = pulsar()
      for (let i = 0; i <= 40; i++) mark(i + ':' + radio.flux(i / 10))
      radio.passes(0, 4).forEach(second => mark('pass:' + second))
      wait(4)
    `)
    const plan = planFilm(film)
    const { scene, input } = sceneOf(m, plan.settings, { width: plan.width, height: plan.height })
    input.settings = plan.settings
    applyTracks(plan, 0)
    for (let i = 0; i < 60; i++) scene.advance(1 / 60, input)
    const fluxAt = [scene.measure().pulsar.flux]
    for (let index = 1; index <= 4 * plan.fps; index++) {
      const pace = filmSpeed(plan, index / plan.fps) / plan.fps
      const count = Math.max(1, Math.round(pace * 60))
      for (let step = 1; step <= count; step++) {
        applyTracks(plan, (index - 1 + step / count) / plan.fps)
        scene.advance(pace / count, input)
      }
      fluxAt.push(scene.measure().pulsar.flux)
    }
    const told = Object.keys(marks).filter(name => /^\d+:/.test(name)).map(name => Number(name.split(':')[1]))
    t.is('the seconds it was asked at', told.length, 41)
    let widest = 0
    told.forEach((flux, i) => { widest = Math.max(widest, Math.abs(flux - fluxAt[i * plan.fps / 10])) })
    t.below('the widest gap of its light from the scene\'s, a share of the beam\'s middle', widest, 1e-5)
    const passes = Object.keys(marks).filter(name => name.startsWith('pass:')).map(name => Number(name.slice(5)))
    // Peaks of the scene's own light over its frames
    const peaks = fluxAt.flatMap((flux, i) => flux > 0.01 && flux >= (fluxAt[i - 1] ?? 0) && flux > (fluxAt[i + 1] ?? 0) && i > 0 && i < fluxAt.length - 1 ? [i / plan.fps] : [])
    t.above('the scene\'s own peaks', peaks.length, 1)
    t.is('as many passes as the scene\'s light has peaks', passes.length, peaks.length)
    passes.forEach((second, i) => t.near(`pass ${i + 1}, seconds`, second, peaks[i], 1 / plan.fps))
    // A camera rolled about its line to the star turns the picture round it, an observer's place with it
    const place = roll => Object.keys(writeFilm(`
      film({ size: 'vertical', fps: 30, warmup: 0, settings: { starSystem: [{ name: 'Star', face: 'neutron', stead: 'main', radius: 1.35 }], neutronBeam: 1, neutronTilt: 38, spinTilt: 75, blackHoleX: 0.5, blackHoleY: 0.5, blackHoleSize: 3, cameraFloat: 0, cameraRoll: ${roll} } })
      mark(pulsar({ round: 20, away: 12 }).place(0).join(':'))
      wait(1)
    `).marks)[0].split(':').map(Number)
    const [x, y] = place(0)
    const [rolledX, rolledY] = place(30)
    t.above('the observer off the star, black hole radii', Math.hypot(x, y), 5)
    t.near('its place under a camera rolled 30 degrees, as far off', Math.hypot(rolledX, rolledY), Math.hypot(x, y), 0.01)
    t.near('and turned by as much, degrees', Math.abs(Math.atan2(rolledY * x - rolledX * y, rolledX * x + rolledY * y)) * 180 / Math.PI, 30, 0.05)
  })
}
