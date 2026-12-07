import { createWithEqualityFn } from 'zustand/traditional'
import { createFlowState, type FlowState } from '../lib/flows'

export interface ParticleColor {
  r: number
  g: number
  b: number
  enabled: boolean
  percent: number
}

// The flows' settings (flows.ts) are the same numbers and a colour for each of its slots
export interface ParticleState extends FlowState {
  numParticles: number
  // The particle field itself: off, no particle of it is stepped or drawn, and the flows, the grids and
  // the lens are the whole scene
  fieldEnabled: boolean
  baseSpeed: number
  // The way the field flies: 1 toward the camera, -1 away from it, a share of Base Speed between
  flightDirection: number
  // The share of every distance space grows by a second between the flight's matter (below 0 it shrinks),
  // and the redshift of light from the far end of the field while it does
  expansion: number
  expansionRedshift: number
  // The frame's short side in metres, as a power of ten: the measure of a flow given in metres, and what
  // Scale Flight follows. Base Speed a power of ten a second it moves by: the field flies in while the
  // frame shrinks and back while it grows
  frameMetres: number
  scaleFlight: number
  gravityStrength: number
  orbitalStrength: number
  // 3D: how far the orbital force's axis turns from the line of flight to the spin's axis as it stands in
  // the scene, the more the faster the hole spins; 0 keeps the line of flight
  orbitalSpinFollow: number
  // The power of the spin that share grows by: 1 a straight line, higher values only fast spins
  orbitalSpinFollowCurve: number
  // The power of the distance the pull falls by, 2 Newton's inverse square, and the power of the bell of
  // the flat mode's pulled layer, 3 a soft bell and 0 a slab with hard edges
  gravityFalloff: number
  gravityDepthBell: number
  gravityInertia: number
  // The share of relativity's term in the pull: at 1 the particles move on a Schwarzschild hole's geodesics
  gravityRelativity: number
  // How far the matter round a hole moves by a far camera's clock instead of its own: 1 is what such a camera sees
  gravityFarClock: number
  // Matter in orbit: the share of the field born in orbit, its band (middle, width, in hole radii), its
  // height, the scatter of its speed, the share round the second hole, and the viscosity that drains it
  fieldOrbit: number
  fieldOrbitRadius: number
  fieldOrbitSpread: number
  fieldOrbitThick: number
  fieldOrbitScatter: number
  fieldOrbitSecond: number
  fieldViscosity: number
  // Matter in orbit as a gas: the rate its speed relaxes toward the mean of the matter round it, in the
  // orbit's angular speed, and its sound speed as a share of a circular orbit's speed
  fieldCollisions: number
  fieldPressure: number
  // How far matter in orbit glows by the heat of a thin disc at its radius: redder and dimmer outward
  fieldOrbitHeat: number
  // A particle's light shifted by its motion: the power of nature's Doppler factor, of the brightness, and
  // the turn of its colour per doubling
  particleDoppler: number
  particleBeam: number
  particleDopplerTint: number
  // Visible black hole: radius of its shadow, % of the viewport's short side. The photon ring,
  // the lens and the strength and reach of gravity scale with it
  blackHoleSize: number
  // Radius of no return, in multiples of the black hole's size: what crosses it is recycled. 1 is the
  // edge of the shadow, where a real black hole captures light
  horizonScale: number
  // How fast the black hole turns (a/M, 0 to 0.998), the angle between its axis and the line to the camera
  // and the turn of the axis on the screen from up, both in degrees
  blackHoleSpin: number
  spinTilt: number
  spinAxis: number
  frameDrag: number
  // How hard spin that lies in the screen sweeps the particles nearer than the hole and those beyond it
  // apart, as a multiple of how hard spin toward the camera swirls them; the flat mode only
  frameDragSweep: number
  // How many powers of the distance faster than the pull the drag falls, and, in the flat mode, how hard
  // spin lying in the screen carries the particles along the line of sight, 1 the turn of space about it
  frameDragFalloff: number
  frameDragSight: number
  // The magnetic field that throws jets out of a disc's gas: how firmly it holds gas to its lines (0 is no
  // field), how far out in the disc it is ordered, in hole radii, how far from the axis it turns matter,
  // in the line's foot, the power of the lines' shape, the height above the disc where it takes hold, as a
  // share of the distance from the axis, and how far a jet flies, in hole radii
  magnet: number
  magnetReach: number
  magnetLever: number
  magnetShape: number
  magnetHeight: number
  jetLength: number
  // Reach of the black hole's gravity, in multiples of its size
  gravityReach: number
  ringEnabled: boolean
  // Whether particles falling in light the ring; off leaves it burning evenly
  ringFeedEnabled: boolean
  // Photon ring: brightness, line thickness in black hole radii, contrast between its sides,
  // and the direction of its bright side in radians
  ringBrightness: number
  // Strength of the soft light around the ring's line; 0 leaves the bare line
  ringGlow: number
  ringWidth: number
  ringDoppler: number
  ringSide: number
  // Share of the bright side and its contrast taken from the spin as the camera sees it, not from the two
  // settings above
  ringSpinFollow: number
  // Photon ring fed by the simulation: share of its light that always shines, share added by infalling
  // matter, seconds that light lingers, and radians per second the pattern turns
  ringBase: number
  ringFeed: number
  ringAfterglow: number
  ringFlowSpeed: number
  // The ring's own colour and the tints of its approaching and receding sides, '#rrggbb'
  ringColor: string
  ringColorApproaching: string
  ringColorReceding: string
  // The line: its width at Thickness 0 in screen pixels, and how far outside the shadow's edge it stands,
  // in its own widths, and the width of the bell of light that draws it, as a share of its own
  ringWidthMin: number
  ringOffset: number
  ringSoftness: number
  // The glow's shape: how far its tight core and its wide skirt reach, in black hole radii, and the share
  // of Glow each holds at the line
  ringGlowCore: number
  ringGlowCoreShare: number
  ringGlowSkirt: number
  ringGlowSkirtShare: number
  // What feeds the ring: the light a captured particle leaves, the light one passing within Skim Reach
  // black hole radii adds per 60 Hz frame, the light a captured orbiting star leaves, how far round the
  // ring that flare spreads, radians, and the light in each of its sides as a multiple of its middle
  ringFeedCapture: number
  ringFeedSkim: number
  ringFeedReach: number
  ringStarFlare: number
  ringStarSpread: number
  ringStarSides: number
  // How quickly the black hole catches up with its target, radians per second
  followFrequency: number
  followDamping: number
  // Static background stars: brightness, share of grid cells holding a star, grid cell size in CSS pixels
  starsBrightness: number
  starDensity: number
  starCell: number
  // The nebula behind the stars: its brightness (0 turns it off), its three colours ('#rrggbb'), its clouds
  // (CSS pixels across, how sparse, how soft their edges, how curled, how much denser in the middle, how
  // grained), their drift (CSS pixels a second, degrees: 0 right, 90 up), the patches of the second colour
  // (in clouds across, the share of the sky, how soft) and how far the thickest cloud turns to the core
  // colour, from what thickness
  nebula: number
  // The cosmic web: its brightness (0 = off), a void's width as a % of the short side, the filaments' half width
  // as a share of a void, galaxy places across one void, a galaxy's width as a share of the gap between places, and their colour
  cosmicWeb: number
  cosmicWebCell: number
  cosmicWebWidth: number
  cosmicWebGalaxies: number
  cosmicWebSize: number
  cosmicWebHole: number
  cosmicWebFill: number
  cosmicWebClusters: number
  cosmicWebVoids: number
  cosmicWebSuper: number
  cosmicWebSuperContrast: number
  cosmicWebColor: string
  plasma: number
  plasmaRadius: number
  plasmaDepth: number
  plasmaGrain: number
  plasmaMottle: number
  plasmaWall: number
  plasmaBoil: number
  plasmaColor: string
  plasmaHotColor: string
  nebulaColor: string
  nebulaColorDeep: string
  nebulaColorCore: string
  nebulaScale: number
  nebulaSparseness: number
  nebulaEdge: number
  nebulaWarp: number
  nebulaContrast: number
  nebulaGrain: number
  nebulaDrift: number
  nebulaDriftAngle: number
  nebulaPatch: number
  nebulaPatchShare: number
  nebulaPatchSoftness: number
  nebulaCore: number
  nebulaCoreFrom: number
  nebulaDriftFollow: number
  nebulaDetail: number
  nebulaLacunarity: number
  nebulaRoughness: number
  nebulaCurlSize: number
  nebulaGrainSize: number
  // A background star: its width in CSS pixels, the two colours its tint lies between, '#rrggbb', how much
  // of its light the twinkle takes, the twinkle's rate as a multiple of its own, and the brightness of the
  // faintest star as a share of the brightest
  starsSize: number
  starsColorWarm: string
  starsColorCool: string
  starsTwinkle: number
  starsTwinkleSpeed: number
  starsFaintest: number
  starsPlacement: number
  starsPerCell: number
  starsNeighbors: number
  starsCellWarp: number
  starsSkyEven: number
  skyCenter: number
  skySize: number
  skyEaseBend: number
  skyParallax: number
  pulseIntensity: number
  blackHoleFollowing: boolean
  // Where the black hole rests when it does not follow the cursor, as shares of the viewport's width
  // and height
  blackHoleX: number
  blackHoleY: number
  colorPalette: ParticleColor[]
  backgroundR: number
  backgroundG: number
  backgroundB: number
  // Einstein ring radius, in multiples of the black hole radius
  lensingRadius: number
  // Share of the lens's camera taken from where the scene's camera stands, in place of Einstein Radius
  lensingFromCamera: number
  lensingEnabled: boolean
  // The exact light paths of a black hole that does not spin (lens_trace.ts) in place of the stylized lens
  lensingTraced: boolean
  farZ: number
  baseBrightness: number
  depthFade: number
  minOpacity: number
  maxOpacity: number
  pulseSpeedMultiplier: number
  trailIntensity: number
  // How strongly a particle's brightness follows its speed: 0 lights every moving particle in full,
  // 1 is the original canvas, higher values dim slow particles further
  speedGlow: number
  // Speed at which a particle reaches half its brightness, CSS pixels per 60 Hz frame
  speedGlowKnee: number
  // The tint of a fast flight (the doppler layer): its colours ahead and at the edges of the frame,
  // '#rrggbb', how fast it turns from one to the other outward from the vanishing point, the most of a
  // particle's colour it replaces, and the flight speeds at which it begins and is whole
  flightTintAhead: string
  flightTintEdge: string
  // In 3D, the colour the edge colour turns to past a quarter turn off the line of flight, whole behind it
  flightTintBehind: string
  flightTintGradient: number
  flightTintLimit: number
  flightTintFrom: number
  flightTintFull: number
  // Stroke width of the nearest particles and of the farthest, CSS pixels
  particleSize: number
  particleSizeMin: number
  particleSizeSpread: number
  particleLightSpread: number
  gravityRedshift: number
  // Radius of the disc particles spawn in, world units
  spawnRadius: number
  fieldAtHole: number
  // Depth of the black hole's plane and the scale of the depth band its gravity acts in, % of the render depth
  blackHoleDepth: number
  gravityDepth: number
  // Base Speed one wheel notch over the scene adds
  scrollSpeedStep: number
  speedVariance: number
  isPaused: boolean
  lensingRotation: number
  lensingFalloff: number
  // Distance from the black hole at which Falloff leaves the pull unchanged, % of the viewport's short side
  lensingPivot: number
  // Closest a bent ray gets to the point right behind the hole, in Einstein radii
  lensingCore: number
  // Cap on the lens's pull; 1 leaves no nested rings inside the Einstein ring
  lensingMaxBend: number
  // Shape of the lens outside its ring: 0 is the compact bubble of the original canvas, 1 a point mass
  lensingReach: number
  // The power of the pull whose cosine shapes the stylized lens's bubble
  lensingBubble: number
  // Cap on the pull that Twist follows; the pull is 1 at the Einstein ring and grows inward
  lensingTwistLimit: number
  lensingAbsorption: number
  // Space grid: cell size as % of the viewport's short side, shared by both grids; brightness of the
  // sheet dented by the black hole, its tilt in degrees and the depth of its well in black hole radii;
  // brightness of the flat grid seen through the lens. A brightness of 0 turns that grid off
  gridCell: number
  gridSheet: number
  gridTilt: number
  gridDepth: number
  // Rings the sheet is drawn with in place of its square cells, at equal steps of the well's depth (0 keeps
  // the cells), and the spokes drawn across them
  gridRings: number
  gridSpokes: number
  // The share of the way the particles are moved from where they fly onto the sheet's surface, and the half
  // thickness of the slab round the main hole's equator whose particles are, in black hole radii
  gridRide: number
  gridRideOrbit: number
  gridRideDepth: number
  gridSky: number
  // How far the Lensed Grid is drawn in towards the hole (0 leaves it flat), and the colour of every grid
  gridSkyPull: number
  gridColor: string
  // The sheet's look: the flat mode's camera's distance and how far the sheet reaches from the hole, in long
  // screen sides, the share of that reach it fades out over, how many times the stretch a gravitational wave
  // gives the sky lifts it, the width of its lines in CSS pixels and the most they widen near the camera,
  // the share of the flat camera's distance nearer than which it is cut off, and the black hole radii its
  // lines are gone inside and whole beyond
  gridDistance: number
  gridSpan: number
  gridFade: number
  gridWaveLift: number
  // What the sheet's spiral wave turns with: 0 the line between the wells on the sheet, 1 the orbit laid flat
  gridWaveOrbit: number
  gridLine: number
  gridLineNear: number
  gridNear: number
  gridClearing: number
  gridClearingEdge: number
  // The sheet's laws: the rings' spacing from equal steps of depth (0) to equal radii (1); the share of the
  // sheet's waves its riding particles go with; the share of the sheet behind the holes drawn through the
  // lens; the share of the slab over which the ride fades out, and its half thickness on the side the well
  // goes down as a multiple of Ride Depth; the most of a ridden stroke nearer than the near plane that is
  // cut there rather than dropped; the share of the way a second well reaches its own hole; the share of
  // the main well's depth the sheet is lifted by; and the share of the way 3D's ease turns the sheet's pose
  gridRingSpacing: number
  gridRideWave: number
  gridLensed: number
  gridRideSoft: number
  gridRideStretch: number
  gridRideFar: number
  gridRideCut: number
  gridWell2Bottom: number
  gridLift: number
  gridWellWidth: number
  gridWellShape: number
  neutronSurface: number
  neutronStar: number
  neutronBend: number
  neutronGlow: number
  neutronTurn: number
  neutronVeins: number
  neutronVeinSharp: number
  neutronVeinLight: number
  neutronLimb: number
  neutronShade: number
  neutronGlowLight: number
  neutronWarp: number
  neutronLayers: number
  neutronBranch: number
  neutronCore: number
  neutronStir: number
  neutronFlow: number
  neutronCross: number
  neutronCoreColor: string
  neutronColor: string
  neutronVeinColor: string
  gridEaseTurn: number
  // The sheet's light: how many times brighter a line is at a throat and the power of the slowing of time it
  // follows; the light the holes shed on it, the shadow radii it falls to half at, and its colour
  gridThroatGlow: number
  gridThroatCurve: number
  gridLight: number
  gridLightReach: number
  gridLightColor: string
  // A flash of light running across the sheet on its lines: the band's brightness (0: none), where it
  // flashed in the main well's radii, how far it has run along the surface, the band's width and the share
  // of it that is the leading edge, the slope its way is capped at, the radius round a hole that takes a
  // ray, and its colour
  gridFront: number
  gridFrontX: number
  gridFrontY: number
  gridFrontRun: number
  gridFrontWidth: number
  gridFrontLead: number
  gridFrontGhost: number
  gridFrontPulses: number
  gridFrontPulseGap: number
  gridFrontStrength: number
  gridFrontField: number
  gridFrontFieldEven: number
  gridFrontFieldLine: number
  gridFrontFieldWidth: number
  gridFrontColor: string
  gridFrontGhostColor: string
  gridFrontFieldColor: string
  // The flash's photons, light itself on the paths of light past the hole: their brightness (0: none), how
  // many, how far back their trails reach, the strokes' width, the run a taken photon fades over, their colour
  gridFrontPhotons: number
  gridPhotonCount: number
  gridPhotonTrail: number
  gridPhotonWidth: number
  gridPhotonFade: number
  gridPhotonColor: string
  gridBeams: number
  gridBeamX: number
  gridBeamNear: number
  gridBeamFar: number
  gridBeamRun: number
  gridBeamTrail: number
  gridBeamWidth: number
  gridBeamFade: number
  gridBeamColor: string
  // Sheet Marks (sheet_marks.ts): the traced path of light and its straight twin, the spin's axis, the drag's rings
  lightPath: number
  lightPathRun: number
  lightPathSourceX: number
  lightPathSourceY: number
  lightPathObserverX: number
  lightPathObserverY: number
  lightPathStraight: number
  lightPathSide: number
  lightPathStrength: number
  lightPathWidth: number
  lightPathArrow: number
  lightPathStraightWidth: number
  lightPathDash: number
  lightPathColor: string
  lightPathStraightColor: string
  spinAxisLine: number
  spinAxisLength: number
  spinAxisTurn: number
  spinAxisTurnAt: number
  spinAxisTurnArc: number
  spinAxisWidth: number
  spinAxisDash: number
  spinAxisHead: number
  spinAxisColor: string
  dragRings: number
  dragRingCount: number
  dragRingInner: number
  dragRingGap: number
  dragRingPace: number
  dragRingArcs: number
  dragRingArc: number
  dragRingWidth: number
  dragRingHead: number
  dragRingColor: string
  // Field Lines: the magnetic field's lines drawn round the hole (0: none), how many feet they are drawn from
  // and how many round the axis from each, how far they reach, in hole radii, their turn as a multiple of
  // the law's and their winding as a share of it, their stroke, dash and colour
  fieldLines: number
  fieldLineFeet: number
  fieldLineCount: number
  fieldLineLength: number
  fieldLinePace: number
  fieldLineTwist: number
  fieldLineWidth: number
  fieldLineDash: number
  fieldLineColor: string
  bloom: number
  bloomThreshold: number
  bloomKnee: number
  bloomReach: number
  bloomTail: number
  bloomColor: string
  // The grade (grade.ts): the frame's exposure in stops, its contrast and the level that turns about, the
  // colour it keeps, the temperature of its white in kelvin, and the colours its light and its black take
  gradeExposure: number
  gradeContrast: number
  gradePivot: number
  gradeSaturation: number
  gradeTemperature: number
  gradeTint: string
  gradeShadows: string
  // Width of the lensed grid's lines, CSS pixels; the CSS pixels a cell of it pulled in shrinks to before its
  // lines start to merge into a haze, and the share of that by which the haze is whole
  gridSkyLine: number
  gridSkyHaze: number
  gridSkyHazeSpan: number
  gridSkySphere: number
  gridSkySlant: number
  // How far the lensed grid is drawn at every power of ten of its cell, each level as its size on the screen gives
  gridSkyDecades: number
  // Powers of ten the lensed grid has shrunk by, the cell's size on a log scale that a track moves smoothly
  gridSkyZoom: number
  // The grid on the horizon, seen through the shadow: brightness (0 = off), its cells from pole to pole, the
  // hole's own time that passes in a second, in M (0 holds it still), the width of its lines in CSS pixels
  // and the most light lines too dense to draw give
  gridHorizon: number
  gridHorizonCells: number
  gridHorizonPace: number
  gridHorizonLine: number
  gridHorizonHaze: number
  gridHorizonHazeFrom: number
  gridHorizonHazeTo: number
  gridHorizonCellsAround: number
  gridHorizonShift: number
  gridHorizonCompanion: number
  // The white hole: the share of the shadow its surface's light fills (0 = a black hole's shadow), and that light's colour
  whiteHole: number
  whiteHoleColor: string
  // A planet in the hole's stead (planet_map.ts): its light (0 = none), its surface in shadow radii and its
  // mass as a share of the hole's; the
  // place of its map at the picture's middle, its roll and its turn in degrees a second; its sun, in shares of
  // its radius from the middle; the light its night keeps, the air at its rim and its colour, and the degrees
  // the camera swings round it at a phone's fullest tilt
  planet: number
  planetSurface: number
  planetMass: number
  planetLatitude: number
  planetLongitude: number
  planetRoll: number
  planetSpin: number
  planetSunX: number
  planetSunY: number
  planetNight: number
  planetHaze: number
  planetHazeColor: string
  planetParallax: number
  // A shape the field gathers into (shape_spec.ts, shape_table.ts, field_step.ts): how much of its matter it holds
  // (0 = none), the share of the field round it that is and how far round its box that field reaches, in its
  // height; the two shapes as written ('' = the field) and how far it is
  // from A to B, how far its particles take turns at that and how far each keeps its share of the way along
  // the shape; its middle in shares of the frame, its height as a share of the frame's and its turn in degrees;
  // the seconds a particle takes to settle and how far it runs past, and the core of its pull in its height,
  // beyond which the pull falls with distance as a hole's does; its scatter, its particles' own circling
  // and its turns a second, as shares of its height; and in 3D how far it turns to face the camera
  shape: number
  shapeShare: number
  shapeReach: number
  shapeA: string
  shapeB: string
  shapeMorph: number
  shapeStagger: number
  shapeShuffle: number
  shapeX: number
  shapeY: number
  shapeSize: number
  shapeTurn: number
  shapeGather: number
  shapeBounce: number
  shapeCore: number
  shapeSpread: number
  shapeStir: number
  shapeStirRate: number
  shapeStirSpread: number
  shapeStirRateSpread: number
  shapeStirClockwise: number
  shapeDepth: number
  shapeFace: number
  // The space lattice (space_lattice.ts): brightness (0 = off), its cell in black hole radii, and how
  // strongly its nodes are pulled in, in shadow radii of the slowing of time
  gridLattice: number
  gridLatticeCell: number
  gridLatticeWarp: number
  // The lattice's look: the width of its lines in CSS pixels, how many times brighter than the grids'
  // colour they are, how many cells from the hole it reaches and the share of that it fades out over, the
  // share of the way to the point the camera circles nearer than which it fades, and the share of their
  // light lines far behind that point keep; the share of the near fade's distance a line is gone at, and
  // the shadow its cells are measured from with no black hole, as a share of the short side
  gridLatticeLine: number
  gridLatticeGain: number
  gridLatticeReach: number
  gridLatticeFade: number
  gridLatticeNear: number
  gridLatticeFar: number
  gridLatticeNearEdge: number
  gridLatticeUnit: number
  // Stars in orbit around the black hole (orbiters.ts): how many (0 = none), the mean size of their
  // orbits in black hole radii, how stretched the orbits are, the rate of their time (its sign is their
  // direction), seconds an orbit's trace stays lit, and their width in CSS pixels
  orbitCount: number
  orbitSize: number
  orbitEccentricity: number
  orbitSpeed: number
  orbitTrail: number
  orbitStarSize: number
  orbitBrightness: number
  // How the orbits are made and held: how hard the hole's spin swings them, as a multiple of what the spin
  // gives; how much they differ from the size and the eccentricity set; the closest a new orbit comes and
  // the distance at which a star has escaped, both in Schwarzschild radii; seconds a new star takes to light up
  orbitDrag: number
  orbitSizeSpread: number
  orbitEccentricitySpread: number
  // The widest an orbit's plane is tipped out of the hole's equator, in degrees
  orbitInclination: number
  // How the tilts are drawn up to that, 0 evenly in angle and 1 by the sky's share at each; the arc of the
  // equator the nodes are drawn from, in degrees; the share of stars born going round the other way
  orbitTiltSky: number
  orbitNodeSpread: number
  orbitRetrograde: number
  orbitClosest: number
  orbitEscape: number
  orbitFadeIn: number
  // Tidal disruption: the distance a star is torn apart at (Schwarzschild radii, 0 none), the share of the
  // field its debris takes, the spread of the debris's speed as a share of the star's
  orbitTidal: number
  orbitTidalShare: number
  orbitTidalSpread: number
  // The traced disc (disc_trace.ts): the share of the flows in the main hole's equator seen along the Ray
  // Traced lens's paths of light (0 = none, all of them strokes), how much of what is behind it a stroke
  // hides, the Doppler and gravitational shift of its light as a multiple of nature's, the power of the
  // shift its brightness goes as (4 is a surface's light) and the share of its colour a doubling turns
  flowTrace: number
  flowTraceHide: number
  flowTraceDoppler: number
  flowTraceBeam: number
  flowTraceTint: number
  // The power of a thin disc's heat the traced disc's light and colour take: 1 is the law, 0 none
  flowTraceHeat: number
  // A second black hole (companion.ts): its radius in main hole radii (0 = none), the gap between the
  // two centres in main hole radii, the rate of the pair's time (its sign is its direction) and the
  // strength of the gravitational waves the pair sends out
  companionSize: number
  companionDistance: number
  companionInspiral: number
  companionSpeed: number
  companionWaves: number
  // The plane the pair circles in: degrees it tilts from the plane across the line of flight, and the side
  // of the screen it tips away from the camera (0 the top, 90 the left)
  companionTilt: number
  companionNode: number
  // The merger: the share of touching inside which the pair turns no faster, the spin the merged hole
  // keeps as a multiple of what two holes without spin leave, how many times longer its oval is than the one
  // a ringdown draws, and the wobbles over which its ringing takes over from the pair's wave
  companionClosest: number
  companionSpin: number
  companionOval: number
  companionHandover: number
  // The second hole's own spin (a/M) and its axis, as Spin, Spin Tilt and Spin Axis set the main one's, and
  // how fast the spins and the orbit turn each other, a multiple of the lowest order of relativity
  companionOwnSpin: number
  companionSpinTilt: number
  companionSpinAxis: number
  companionPrecession: number
  // Its ring: the light of what falls in, and the Doppler sides, each a multiple of the main ring's
  companionRingFeed: number
  companionRingSides: number
  // Its lens: the core it softens inside, in its shadow's radii, and 0 a point mass .. 1 the stylized lens
  companionLensCore: number
  companionLensStyle: number
  // Two holes at different depths: the share of the nearer one's bend the farther, and the waves, are seen
  // through, each a multiple of a thin lens's; the depth at which a shadow hides the other's ring, a
  // multiple of the sum of their radii; and the share of the depth the flat mode draws
  companionLensDepth: number
  companionHideDepth: number
  companionWaveLens: number
  companionFlatDepth: number
  // The plane a hole alone rings in, as the pair's tilt and the side it tips away
  loneTilt: number
  loneNode: number
  // How much the camera magnifies the scene around the black hole; 1 is no zoom
  cameraZoom: number
  // Where the camera looks while it is zoomed in: black hole radii to the right of the black hole and
  // above it, and in a pair the share of the way from its centre to the second hole (below 0, to the main one)
  cameraX: number
  cameraY: number
  cameraPair: number
  // A camera that in one frame zooms by more than this share, moves the picture by more than this many CSS
  // pixels or, in 3D, turns by more than this many radians has cut: the trails start afresh
  cameraCutZoom: number
  cameraCutShift: number
  cameraCutTurn: number
  // The field as a volume in space (stepSpace in field_step.ts), with a camera that circles the black hole:
  // degrees around it, degrees above it, and degrees a second it turns on its own
  threeD: boolean
  cameraYaw: number
  cameraPitch: number
  cameraSpin: number
  // A hand on the 3D camera: about how many degrees it sways, and degrees it leans for each degree a second it
  // swings round the black hole
  cameraFloat: number
  cameraBank: number
  cameraFloatRate: number
  cameraBankLag: number
  cameraBankMax: number
  // Where the 3D camera stands and looks beyond its circle: degrees it rolls (positive turns the picture
  // anticlockwise), degrees its head turns right and up from the black hole, and black hole radii it moves
  // right, up and in toward what it circles
  cameraRoll: number
  cameraLookYaw: number
  cameraLookPitch: number
  cameraMoveRight: number
  cameraMoveUp: number
  cameraMoveIn: number
  // Share of Field Depth over which the 3D column of particles fades at both its ends, seen from the side
  threeDEndFade: number
  // Black hole radii behind the nearer hole over which what lies there passes from being drawn where it is
  // to being seen through the lens (0: a hard plane at the hole's depth)
  threeDFrontDepth: number
  // The power the thin lens's share across Front Depth is raised to (1: the thin lens's d / (D + d))
  threeDFrontCurve: number
  // Ray Image: the share of the way to its primary image, where a hole's rays show it, that matter near a
  // hole is drawn at in 3D (1: the real thing; 0: its straight projection), and how far from a hole, in the
  // hole's radii, matter is drawn so
  threeDImage: number
  threeDImageReach: number
  // How far the nearer of two holes takes what stands between them on the picture: Einstein rings, shadow
  // radii while there is no lens (the wider of the two), and the multiple of a reach by which it lets go
  // (that one, and Image Reach)
  threeDFrontReach: number
  threeDFrontReachBare: number
  threeDFrontLetGo: number
  // The share of the light in front of the holes added to what is there instead of the brighter of the two,
  // and the share of the waves' and the matter front's slide it takes
  threeDFrontAdd: number
  threeDFrontWaves: number
  // Seconds the 3D camera takes between the flat view and its place, and the nearest point it circles, as
  // a share of Field Depth
  threeDEase: number
  threeDNearest: number
  // What plays on a clock of its own, each a knob a film moves along a track: the supernova at the black
  // hole's place (blast.ts), the ringing of its horizon, the title (title_life.ts) and the film look. The
  // clocks (blast, ringing) are seconds since the thing happened and 0 while it has not; the rest is its look
  blast: number
  star: number
  starPeakGlow: number
  starRadiusStart: number
  starRadiusGrowth: number
  colorFlash: string
  glarePeak: number
  glareRise: number
  glareDecay: number
  glareRadius: number
  exposureDip: number
  lightPower: number
  lightCrossTime: number
  lightPowerDecay: number
  lightWidth: number
  lightDustContrast: number
  colorLight: string
  echoPower: number
  echoPowerDecay: number
  echoDecay: number
  echoFloor: number
  colorDust: string
  dustScale: number
  dustThreshold: number
  dustShock: number
  dustBlow: number
  dustDrift: number
  dustSweep: number
  matterSpeed: number
  waveRefraction: number
  waveWidth: number
  burstPeak: number
  burstCurve: number
  blastBirth: number
  revealFeather: number
  remnantAt: number
  remnantDecay: number
  redshiftDuration: number
  remnantRadius: number
  colorEmber: string
  cameraKick: number
  shakeAmount: number
  shakeDecay: number
  starChargeEase: number
  lightReach: number
  echoHoldThin: number
  echoHoldThick: number
  echoSwell: number
  echoSwellMin: number
  echoReach: number
  echoTintEase: number
  dustBlowTime: number
  dustDriftAngle: number
  dustShockOffset: number
  dustShockSharpness: number
  dustShockTint: number
  dustLayers: number
  dustFineness: number
  dustRoughness: number
  dustWarp: number
  dustWarpScale: number
  dustEdge: number
  dustContrast: number
  dustGrain: number
  dustGrainSize: number
  remnantEmberAt: number
  remnantWhiteness: number
  remnantDeep: number
  remnantDim: number
  cameraKickDecay: number
  shakeRate: number
  shakeSecond: number
  shakeSecondRate: number
  shakeVertical: number
  ringing: number
  ringdownAmplitude: number
  ringdownPitch: number
  ringdownLength: number
  ringFlicker: number
  gravityWaveGain: number
  titleText: string
  titleFont: number
  titleUppercase: number
  title: number
  titleLeave: number
  titleEntrance: number
  titleExit: number
  titleOffset: number
  titleSize: number
  titleWeight: number
  titleTracking: number
  colorTitle: string
  titleGlow: number
  titleFlash: number
  titleCooling: number
  titleDust: number
  titlePush: number
  titleHalo: number
  titleHaloRadius: number
  titleStreak: number
  titleFringe: number
  titleGrain: number
  titleFallEase: number
  titleDrift: number
  titleTidal: number
  titleSwirl: number
  titleSpiral: number
  titleSpread: number
  titleStream: number
  titleOrder: number
  titleTrail: number
  titleHeat: number
  titleRedshift: number
  titleLineHeight: number
  titleMaxWidth: number
  titleMargin: number
  titleInOversize: number
  titleInEase: number
  titleRiseEase: number
  titleRiseLitBy: number
  titleFlyGrowth: number
  titleFlyEase: number
  titleFlyFadeAt: number
  titleOutGrowth: number
  titleOutEase: number
  titleFallFadeAt: number
  titlePullLimit: number
  titleSpeckSize: number
  titleCurrentSize: number
  titleCurrentContrast: number
  titleBeyondSpeed: number
  titleWink: number
  titleOrderReach: number
  titleCaptureEdge: number
  titleReachFade: number
  titleSpiralRadius: number
  titleSpiralMin: number
  titleSpiralMax: number
  titleBurnGrain: number
  titleBurnFine: number
  titleBurnEnds: number
  titleBurnRim: number
  titleBurnRimWidth: number
  titleBurnMix: number
  titleBurnEdge: number
  titleDustSize: number
  titleDustClumps: number
  titleDustLow: number
  titleDustHigh: number
  titleTrailCopies: number
  titleTrailLag: number
  letterbox: number
  vignette: number
  filmGrain: number
  lensFringe: number
  vignetteStart: number
  vignetteEnd: number
  lensFringeEase: number
  filmKnee: number
  starFlare: number
  starFlareDecay: number
  skyLight: number
  blackHoleFormed: number
  lensingFormed: number
  ringFormed: number
  frameRateCap: number
  measuredFps: number
  // Show the measured frame rate in the scene toolbar
  fpsCounter: boolean
  // The opening has handed the scene to the viewer (opening.ts): the hints show
  openingOver: boolean

  setBaseSpeed: (speed: number) => void
  toggleRing: () => void
  toggleRingFeed: () => void
  toggleBlackHoleFollowing: () => void
  // Moving a position slider anchors the black hole there
  setBlackHoleX: (x: number) => void
  setBlackHoleY: (y: number) => void
  setBlackHolePosition: (x: number, y: number) => void
  // Drops the black hole at a place on the screen, as shares of its width and height, and anchors it
  anchorBlackHoleAt: (x: number, y: number) => void
  addColor: (color: ParticleColor) => void
  removeColor: (index: number) => void
  updateColor: (index: number, updates: Partial<ParticleColor>) => void
  setBackgroundColor: (r: number, g: number, b: number) => void
  toggleLensing: () => void
  toggleLensingTraced: () => void
  togglePause: () => void
  toggleThreeD: () => void
  toggleField: () => void
  setFrameRateCap: (fps: number) => void
  setMeasuredFps: (fps: number) => void
  toggleFpsCounter: () => void
  setOpeningOver: (over: boolean) => void
}

// A position on screen as a share of its size, kept to a tenth of a percent so presets compare equal
const toShare = (value: number) => Math.round(Math.min(Math.max(value, 0), 1) * 1000) / 1000

export const useParticleStore = createWithEqualityFn<ParticleState>((set) => ({
  numParticles: 24000,
  fieldEnabled: true,
  baseSpeed: 1.5,
  flightDirection: 1,
  expansion: 0,
  expansionRedshift: 1,
  frameMetres: 0,
  scaleFlight: 0,
  gravityStrength: 1,
  orbitalStrength: 40,
  orbitalSpinFollow: 1,
  orbitalSpinFollowCurve: 1,
  gravityFalloff: 2,
  gravityDepthBell: 3,
  gravityInertia: 0,
  gravityRelativity: 1,
  gravityFarClock: 1,
  fieldOrbit: 0,
  fieldOrbitRadius: 3,
  fieldOrbitSpread: 2,
  fieldOrbitThick: 0.04,
  fieldOrbitScatter: 0.03,
  fieldOrbitSecond: 0,
  fieldViscosity: 0.01,
  fieldCollisions: 0,
  fieldPressure: 0,
  fieldOrbitHeat: 0,
  particleDoppler: 1,
  particleBeam: 3,
  particleDopplerTint: 1,
  blackHoleSize: 8,
  horizonScale: 1,
  blackHoleSpin: 0,
  spinTilt: 80,
  spinAxis: 0,
  frameDrag: 1,
  frameDragSweep: 1,
  frameDragFalloff: 0,
  frameDragSight: 1,
  magnet: 0,
  magnetReach: 1.15,
  magnetLever: 3,
  magnetShape: 1,
  magnetHeight: 0.02,
  jetLength: 40,
  gravityReach: 5,
  ringEnabled: true,
  ringFeedEnabled: true,
  ringBrightness: 1,
  ringGlow: 0.3,
  ringWidth: 0,
  ringDoppler: 0.2,
  ringSide: 1.9,
  ringSpinFollow: 0,
  ringBase: 0.8,
  ringFeed: 0.9,
  ringAfterglow: 0.6,
  ringFlowSpeed: 0.6,
  ringColor: '#ffffff',
  ringColorApproaching: '#cce6ff',
  ringColorReceding: '#ff6b29',
  ringWidthMin: 1.5,
  ringOffset: 0.7,
  ringSoftness: 0.45,
  ringGlowCore: 0.035,
  ringGlowCoreShare: 0.3,
  ringGlowSkirt: 0.18,
  ringGlowSkirtShare: 0.12,
  ringFeedCapture: 0.9,
  ringFeedSkim: 0.0005,
  ringFeedReach: 1.5,
  ringStarFlare: 6,
  ringStarSpread: 0.2,
  ringStarSides: 0.5,
  followFrequency: 6,
  followDamping: 1,
  starsBrightness: 1,
  starDensity: 0.12,
  starCell: 26,
  nebula: 0,
  cosmicWeb: 0,
  cosmicWebCell: 30,
  cosmicWebWidth: 0.06,
  cosmicWebGalaxies: 24,
  cosmicWebSize: 0.12,
  cosmicWebHole: 0,
  cosmicWebFill: 0.42,
  cosmicWebClusters: 2,
  cosmicWebVoids: 0.03,
  cosmicWebSuper: 3.1,
  cosmicWebSuperContrast: 1,
  cosmicWebColor: '#ffe6c8',
  plasma: 0,
  plasmaRadius: 40,
  plasmaDepth: 3,
  plasmaGrain: 18,
  plasmaMottle: 0.35,
  plasmaWall: 0.55,
  plasmaBoil: 0.3,
  plasmaColor: '#ff9a4a',
  plasmaHotColor: '#fff2e0',
  nebulaColor: '#1c8c78',
  nebulaColorDeep: '#2a4fb0',
  nebulaColorCore: '#d8e88a',
  nebulaScale: 220,
  nebulaSparseness: 0.55,
  nebulaEdge: 0.22,
  nebulaWarp: 0.9,
  nebulaContrast: 0.55,
  nebulaGrain: 0.3,
  nebulaDrift: 10,
  nebulaDriftAngle: -143,
  nebulaPatch: 3,
  nebulaPatchShare: 0.5,
  nebulaPatchSoftness: 0.4,
  nebulaCore: 0,
  nebulaCoreFrom: 0.6,
  nebulaDriftFollow: 0,
  nebulaDetail: 3,
  nebulaLacunarity: 2.1,
  nebulaRoughness: 0.5,
  nebulaCurlSize: 0.8,
  nebulaGrainSize: 1.7,
  starsSize: 1.55,
  starsColorWarm: '#ffd19e',
  starsColorCool: '#bfd9ff',
  starsTwinkle: 0.15,
  starsTwinkleSpeed: 1,
  starsFaintest: 0.25,
  starsPlacement: 0.6,
  starsPerCell: 1,
  starsNeighbors: 0,
  starsCellWarp: 1,
  starsSkyEven: 1,
  skyCenter: 0,
  skySize: 0,
  skyEaseBend: 0,
  skyParallax: 0,
  pulseIntensity: 1,
  blackHoleFollowing: true,
  blackHoleX: 0.5,
  blackHoleY: 0.5,
  backgroundR: 0,
  backgroundG: 0,
  backgroundB: 0,
  lensingRadius: 1.7,
  lensingFromCamera: 0,
  lensingEnabled: true,
  lensingTraced: true,
  farZ: 5000,
  baseBrightness: 1.0,
  depthFade: 1.0,
  minOpacity: 0.02,
  maxOpacity: 1.0,
  pulseSpeedMultiplier: 1.0,
  trailIntensity: 0.15,
  speedGlow: 1,
  speedGlowKnee: 0.15,
  flightTintAhead: '#99c2ff',
  flightTintEdge: '#ff946b',
  flightTintBehind: '#ff946b',
  flightTintGradient: 1.7,
  flightTintLimit: 0.8,
  flightTintFrom: 2,
  flightTintFull: 12,
  particleSize: 3,
  particleSizeMin: 0.3,
  particleSizeSpread: 0.5,
  particleLightSpread: 0.6,
  gravityRedshift: 1,
  spawnRadius: 700,
  fieldAtHole: 0,
  blackHoleDepth: 30,
  gravityDepth: 18,
  scrollSpeedStep: 0.5,
  speedVariance: 0.15,
  isPaused: false,
  lensingRotation: 0.15,
  lensingFalloff: 2.0,
  lensingPivot: 100,
  lensingCore: 0.3,
  lensingMaxBend: 64,
  lensingReach: 0,
  lensingBubble: 1,
  lensingTwistLimit: 3,
  lensingAbsorption: 0.25,
  gridCell: 4,
  gridSheet: 0,
  gridTilt: 65,
  gridDepth: 2.5,
  gridRings: 0,
  gridSpokes: 24,
  gridRide: 0,
  gridRideOrbit: 1,
  gridRideDepth: 40,
  gridSky: 0,
  gridSkyPull: 0,
  gridColor: '#80bdff',
  gridLattice: 0,
  gridLatticeCell: 1,
  gridLatticeWarp: 3,
  gridDistance: 2.5,
  gridSpan: 2.2,
  gridFade: 0.5,
  gridWaveLift: 4,
  gridWaveOrbit: 0,
  gridLine: 1.25,
  gridLineNear: 3,
  gridNear: 0.2,
  gridClearing: 1.04,
  gridClearingEdge: 1.2,
  gridRingSpacing: 0,
  gridRideWave: 1,
  gridLensed: 0,
  gridRideSoft: 1,
  gridRideStretch: 1,
  gridRideFar: 1,
  gridRideCut: 1,
  gridWell2Bottom: 1,
  gridLift: 1,
  gridWellWidth: 1,
  gridWellShape: 0,
  neutronSurface: 0,
  neutronStar: 0,
  neutronBend: 1,
  neutronGlow: 0.35,
  neutronTurn: 0.05,
  neutronVeins: 4.5,
  neutronVeinSharp: 9,
  neutronVeinLight: 1.1,
  neutronLimb: 0.7,
  neutronShade: 0.6,
  neutronGlowLight: 0.4,
  neutronWarp: 1.2,
  neutronLayers: 6,
  neutronBranch: 1.3,
  neutronCore: 1,
  neutronStir: 0.6,
  neutronFlow: 0.4,
  neutronCross: 1,
  neutronColor: '#0a46b0',
  neutronVeinColor: '#8fdcff',
  neutronCoreColor: '#ffffff',
  gridEaseTurn: 1,
  gridThroatGlow: 1.5,
  gridThroatCurve: 2,
  gridLight: 1,
  gridLightReach: 3,
  gridLightColor: '#d6ebff',
  gridFront: 0,
  gridFrontX: -10,
  gridFrontY: 0,
  gridFrontRun: 12,
  gridFrontWidth: 3,
  gridFrontLead: 0.15,
  gridFrontGhost: 0,
  gridFrontPulses: 1,
  gridFrontPulseGap: 2,
  gridFrontStrength: 1,
  gridFrontField: 0,
  gridFrontFieldEven: 0,
  gridFrontFieldLine: 0,
  gridFrontFieldWidth: 2,
  gridFrontColor: '#fff1c8',
  gridFrontGhostColor: '#d9ebff',
  gridFrontFieldColor: '#ffffff',
  gridFrontPhotons: 0,
  gridPhotonCount: 2048,
  gridPhotonTrail: 2,
  gridPhotonWidth: 1.5,
  gridPhotonFade: 2,
  gridPhotonColor: '#fff1c8',
  gridBeams: 0,
  gridBeamX: -12,
  gridBeamNear: 1.3,
  gridBeamFar: 8,
  gridBeamRun: 0,
  gridBeamTrail: 3,
  gridBeamWidth: 3,
  gridBeamFade: 1,
  gridBeamColor: '#ffd27a',
  lightPath: 0,
  lightPathRun: 1,
  lightPathSourceX: -20,
  lightPathSourceY: 4,
  lightPathObserverX: 20,
  lightPathObserverY: -4,
  lightPathStraight: 0,
  lightPathSide: 1,
  lightPathStrength: 1,
  lightPathWidth: 3,
  lightPathArrow: 0,
  lightPathStraightWidth: 1.5,
  lightPathDash: 0.3,
  lightPathColor: '#ffb35c',
  lightPathStraightColor: '#ffffff',
  spinAxisLine: 0,
  spinAxisLength: 4,
  spinAxisTurn: 1.6,
  spinAxisTurnAt: 2.6,
  spinAxisTurnArc: 0.8,
  spinAxisWidth: 1.5,
  spinAxisDash: 0.25,
  spinAxisHead: 9,
  spinAxisColor: '#ffffff',
  dragRings: 0,
  dragRingCount: 3,
  dragRingInner: 2,
  dragRingGap: 1.4,
  dragRingPace: 1,
  dragRingArcs: 2,
  dragRingArc: 0.72,
  dragRingWidth: 1.6,
  dragRingHead: 7,
  dragRingColor: '#6fc3ff',
  fieldLines: 0,
  fieldLineFeet: 2,
  fieldLineCount: 4,
  fieldLineLength: 12,
  fieldLinePace: 0.02,
  fieldLineTwist: 1,
  fieldLineWidth: 1.4,
  fieldLineDash: 0,
  fieldLineColor: '#c79bff',
  bloom: 0,
  bloomThreshold: 0.3,
  bloomKnee: 0.25,
  bloomReach: 0.08,
  bloomTail: 0.85,
  bloomColor: '#ffffff',
  gradeExposure: 0,
  gradeContrast: 1,
  gradePivot: 0.46,
  gradeSaturation: 1,
  gradeTemperature: 6500,
  gradeTint: '#ffffff',
  gradeShadows: '#000000',
  gridSkyLine: 1.5,
  gridSkyHaze: 6,
  gridSkyHazeSpan: 0.5,
  gridSkySphere: 0,
  gridSkySlant: 0.75,
  gridSkyDecades: 0,
  gridSkyZoom: 0,
  gridHorizon: 0,
  gridHorizonCells: 6,
  gridHorizonPace: 1,
  gridHorizonLine: 1.5,
  gridHorizonHaze: 0.3,
  gridHorizonHazeFrom: 4,
  gridHorizonHazeTo: 1.5,
  gridHorizonCellsAround: 0,
  gridHorizonShift: 0,
  gridHorizonCompanion: 1,
  whiteHole: 0,
  whiteHoleColor: '#fff4e6',
  planet: 0,
  planetSurface: 1.5,
  planetMass: 1,
  planetLatitude: 15,
  planetLongitude: 15,
  planetRoll: 0,
  planetSpin: 0.5,
  planetSunX: -0.4,
  planetSunY: 0.35,
  planetNight: 0.06,
  planetHaze: 0,
  planetHazeColor: '#8fb8ff',
  planetParallax: 20,
  shape: 0,
  shapeShare: 1,
  shapeReach: 1,
  shapeA: '',
  shapeB: '',
  shapeMorph: 0,
  shapeStagger: 0.5,
  shapeShuffle: 0,
  shapeX: 0.5,
  shapeY: 0.5,
  shapeSize: 0.5,
  shapeTurn: 0,
  shapeGather: 1.5,
  shapeBounce: 0.15,
  shapeCore: 1,
  shapeSpread: 0.004,
  shapeStir: 0.006,
  shapeStirRate: 1.5,
  shapeStirSpread: 0.5,
  shapeStirRateSpread: 0.4,
  shapeStirClockwise: 0.5,
  shapeDepth: 1,
  shapeFace: 1,
  gridLatticeLine: 1.5,
  gridLatticeGain: 1.6,
  gridLatticeReach: 6,
  gridLatticeFade: 0.5,
  gridLatticeNear: 0.5,
  gridLatticeFar: 0.3,
  gridLatticeNearEdge: 0.25,
  gridLatticeUnit: 0.08,
  cameraZoom: 1,
  cameraX: 0,
  cameraY: 0,
  cameraPair: 0,
  // The field is a volume seen from a camera that circles the hole: the page, every preset that leaves 3D alone
  // and every film start there
  threeD: true,
  cameraYaw: 40,
  cameraPitch: 20,
  cameraSpin: 0,
  cameraFloat: 0.3,
  cameraBank: 0.08,
  cameraFloatRate: 1,
  cameraBankLag: 0.4,
  cameraBankMax: 90,
  cameraRoll: 0,
  cameraLookYaw: 0,
  cameraLookPitch: 0,
  cameraMoveRight: 0,
  cameraMoveUp: 0,
  cameraMoveIn: 0,
  threeDEndFade: 0.12,
  threeDFrontDepth: 2,
  threeDFrontCurve: 1,
  threeDImage: 1,
  threeDImageReach: 6,
  threeDFrontReach: 2,
  threeDFrontReachBare: 1.5,
  threeDFrontLetGo: 2,
  threeDFrontAdd: 0,
  threeDFrontWaves: 0,
  threeDEase: 1.2,
  threeDNearest: 0.05,
  cameraCutZoom: 0.08,
  cameraCutShift: 80,
  cameraCutTurn: 0.35,
  companionSize: 0,
  companionDistance: 8,
  companionInspiral: 0,
  companionSpeed: 1,
  companionWaves: 4.3,
  companionTilt: 0,
  companionNode: 0,
  companionClosest: 0.6,
  companionSpin: 1,
  companionOval: 3,
  companionHandover: 0.25,
  companionOwnSpin: 0,
  companionSpinTilt: 80,
  companionSpinAxis: 0,
  companionPrecession: 1,
  companionRingFeed: 1,
  companionRingSides: 1,
  companionLensCore: 0.5,
  companionLensStyle: 0,
  companionLensDepth: 1,
  companionHideDepth: 1,
  companionWaveLens: 1,
  companionFlatDepth: 0,
  loneTilt: 0,
  loneNode: 0,
  orbitCount: 0,
  orbitSize: 4,
  orbitEccentricity: 0.5,
  orbitSpeed: 1,
  orbitTrail: 8,
  orbitStarSize: 5,
  orbitBrightness: 1,
  orbitDrag: 1,
  orbitSizeSpread: 0.8,
  orbitEccentricitySpread: 0.4,
  orbitInclination: 20,
  orbitTiltSky: 0,
  orbitNodeSpread: 360,
  orbitRetrograde: 0,
  orbitClosest: 1.3,
  orbitEscape: 400,
  orbitFadeIn: 0.6,
  orbitTidal: 0,
  orbitTidalShare: 0.1,
  orbitTidalSpread: 0.1,
  flowTrace: 0,
  flowTraceHide: 1,
  flowTraceDoppler: 1,
  flowTraceBeam: 4,
  flowTraceTint: 1,
  flowTraceHeat: 0,
  blast: 0,
  star: 0,
  starPeakGlow: 1.4,
  starRadiusStart: 0.004,
  starRadiusGrowth: 0.01,
  colorFlash: '#fff7eb',
  glarePeak: 6,
  glareRise: 0.04,
  glareDecay: 0.2,
  glareRadius: 0.025,
  exposureDip: 0.35,
  lightPower: 3,
  lightCrossTime: 0.8,
  lightPowerDecay: 1.2,
  lightWidth: 0.008,
  lightDustContrast: 0.94,
  colorLight: '#dbebff',
  echoPower: 0.9,
  echoPowerDecay: 3.5,
  echoDecay: 0.3,
  echoFloor: 0.35,
  colorDust: '#ffd6a8',
  dustScale: 220,
  dustThreshold: 0.55,
  dustShock: 1.2,
  dustBlow: 90,
  dustDrift: 10,
  dustSweep: 1,
  matterSpeed: 0.4,
  waveRefraction: 24,
  waveWidth: 0.06,
  burstPeak: 5,
  burstCurve: 2,
  blastBirth: 0,
  revealFeather: 80,
  remnantAt: 0.4,
  remnantDecay: 0.35,
  redshiftDuration: 0.7,
  remnantRadius: 0.012,
  colorEmber: '#ff5c1f',
  cameraKick: 0,
  shakeAmount: 0,
  shakeDecay: 0.5,
  starChargeEase: 2,
  lightReach: 1.15,
  echoHoldThin: 0.4,
  echoHoldThick: 1.8,
  echoSwell: 0.15,
  echoSwellMin: 0.02,
  echoReach: 0.5,
  echoTintEase: 2,
  dustBlowTime: 1.2,
  dustDriftAngle: 217,
  dustShockOffset: 0.6,
  dustShockSharpness: 3,
  dustShockTint: 0.5,
  dustLayers: 3,
  dustFineness: 2.1,
  dustRoughness: 0.5,
  dustWarp: 0.9,
  dustWarpScale: 0.8,
  dustEdge: 0.22,
  dustContrast: 0.55,
  dustGrain: 0.3,
  dustGrainSize: 1.7,
  remnantEmberAt: 0.5,
  remnantWhiteness: 0.25,
  remnantDeep: 0.6,
  remnantDim: 0.7,
  cameraKickDecay: 0.16,
  shakeRate: 1,
  shakeSecond: 0.6,
  shakeSecondRate: 1,
  shakeVertical: 1,
  ringing: 0,
  ringdownAmplitude: 0.035,
  ringdownPitch: 0.28,
  ringdownLength: 5.1,
  ringFlicker: 2,
  gravityWaveGain: 5.5,
  titleText: 'Experience\nthe speed of light',
  titleFont: 0,
  titleUppercase: 1,
  title: 0,
  titleLeave: 0,
  titleEntrance: 0,
  titleExit: 0,
  titleOffset: -0.3,
  titleSize: 0.6,
  titleWeight: 500,
  titleTracking: 0.08,
  colorTitle: '#ffe6c7',
  titleGlow: 0.9,
  titleFlash: 1.2,
  titleCooling: 0.45,
  titleDust: 0.45,
  titlePush: 0.05,
  titleHalo: 0.5,
  titleHaloRadius: 10,
  titleStreak: 3,
  titleFringe: 1.5,
  titleGrain: 1,
  titleFallEase: 2,
  titleDrift: 160,
  titleTidal: 2,
  titleSwirl: 1,
  titleSpiral: 1,
  titleSpread: 0.75,
  titleStream: 0.5,
  titleOrder: 0.3,
  titleTrail: 0.8,
  titleHeat: 1.6,
  titleRedshift: 0.7,
  titleLineHeight: 1.3,
  titleMaxWidth: 1400,
  titleMargin: 16,
  titleInOversize: 0.12,
  titleInEase: 4,
  titleRiseEase: 3,
  titleRiseLitBy: 0.4,
  titleFlyGrowth: 9,
  titleFlyEase: 4,
  titleFlyFadeAt: 0.55,
  titleOutGrowth: 0.06,
  titleOutEase: 3,
  titleFallFadeAt: 0.6,
  titlePullLimit: 4,
  titleSpeckSize: 2,
  titleCurrentSize: 11,
  titleCurrentContrast: 1.8,
  titleBeyondSpeed: 0.15,
  titleWink: 0.15,
  titleOrderReach: 0.6,
  titleCaptureEdge: 0.25,
  titleReachFade: 1,
  titleSpiralRadius: 0.3,
  titleSpiralMin: 0.4,
  titleSpiralMax: 3,
  titleBurnGrain: 18,
  titleBurnFine: 5,
  titleBurnEnds: 0.45,
  titleBurnRim: 2.5,
  titleBurnRimWidth: 0.1,
  titleBurnMix: 0.6,
  titleBurnEdge: 0.06,
  titleDustSize: 2.4,
  titleDustClumps: 0.55,
  titleDustLow: 0.15,
  titleDustHigh: 0.8,
  titleTrailCopies: 3,
  titleTrailLag: 0.13,
  letterbox: 0,
  vignette: 0,
  filmGrain: 0,
  lensFringe: 0,
  vignetteStart: 0.45,
  vignetteEnd: 1.45,
  lensFringeEase: 1,
  filmKnee: 0.8,
  starFlare: 3,
  starFlareDecay: 0.18,
  skyLight: 1,
  blackHoleFormed: 1,
  lensingFormed: 1,
  ringFormed: 1,
  ...createFlowState(),
  frameRateCap: 0,
  measuredFps: 0,
  fpsCounter: false,
  openingOver: false,
  // Star colors by temperature, from ~3500 K amber to ~12000 K blue-white
  colorPalette: [
    { r: 255, g: 196, b: 137, enabled: true, percent: 12 },
    { r: 255, g: 222, b: 190, enabled: true, percent: 22 },
    { r: 255, g: 249, b: 251, enabled: true, percent: 32 },
    { r: 222, g: 230, b: 255, enabled: true, percent: 22 },
    { r: 196, g: 213, b: 255, enabled: true, percent: 12 }
  ],

  setBaseSpeed: (speed) => set({ baseSpeed: speed }),
  toggleRing: () => set((state) => ({ ringEnabled: !state.ringEnabled })),
  toggleRingFeed: () => set((state) => ({ ringFeedEnabled: !state.ringFeedEnabled })),
  toggleBlackHoleFollowing: () => set((state) => ({ blackHoleFollowing: !state.blackHoleFollowing })),
  setBlackHoleX: (x) => set({ blackHoleX: toShare(x), blackHoleFollowing: false }),
  setBlackHoleY: (y) => set({ blackHoleY: toShare(y), blackHoleFollowing: false }),
  setBlackHolePosition: (x, y) => set({ blackHoleX: toShare(x), blackHoleY: toShare(y) }),
  anchorBlackHoleAt: (x, y) => set({ blackHoleX: toShare(x), blackHoleY: toShare(y), blackHoleFollowing: false }),
  toggleLensing: () => set((state) => ({ lensingEnabled: !state.lensingEnabled })),
  toggleLensingTraced: () => set((state) => ({ lensingTraced: !state.lensingTraced })),
  togglePause: () => set((state) => ({ isPaused: !state.isPaused })),
  toggleThreeD: () => set((state) => ({ threeD: !state.threeD })),
  toggleField: () => set((state) => ({ fieldEnabled: !state.fieldEnabled })),
  setFrameRateCap: (fps) => set({ frameRateCap: fps }),
  setMeasuredFps: (fps) => set({ measuredFps: fps }),
  toggleFpsCounter: () => set((state) => ({ fpsCounter: !state.fpsCounter })),
  setOpeningOver: (over) => set({ openingOver: over }),

  addColor: (color) => set((state) => ({
    colorPalette: [...state.colorPalette, color]
  })),

  removeColor: (index) => set((state) => ({
    colorPalette: state.colorPalette.filter((_, i) => i !== index)
  })),

  updateColor: (index, updates) => set((state) => ({
    colorPalette: state.colorPalette.map((color, i) =>
      i === index ? { ...color, ...updates } : color
    )
  })),

  setBackgroundColor: (r, g, b) => set({ backgroundR: r, backgroundG: g, backgroundB: b })
}))
