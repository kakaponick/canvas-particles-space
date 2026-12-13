# Space Grid: curved space made visible

All four grids share `gridColor` (the lattice draws it `gridLatticeGain` times brighter, so a high gain turns
the lattice white while the sheet keeps the colour); the sheet and the lensed grid share `gridCell`.

## The sheet

Its well shows with `gridDepth` above 0 and, with 3D off, `gridTilt` 60 or more or `gridRings` above 0; in 3D
from a camera off straight-on (three-d.md, "The sheet seen by the 3D camera").

Keys: the sheet `gridSheet`, `gridTilt`, `gridDepth`; rings and spokes `gridRings`, `gridSpokes`,
`gridRingSpacing`; lines `gridLine`, `gridLineNear`, `gridClearing`, `gridClearingEdge`; reach `gridSpan`,
`gridFade`; the well's shape `gridWellShape`, `gridLift`, `gridWellWidth`, `neutronSurface`,
`gridWell2Bottom`; through the lens `gridLensed`; the throat's light `gridThroatGlow`, `gridThroatCurve`,
`gridLight`, `gridLightReach`, `gridLightColor`; waves `gridWaveLift`, `gridWaveOrbit`.

- The sheet is the main hole's equator (the plane matter, the flows and the orbiting stars follow), its well's
  bottom the hole. In 3D the camera stands half the frame's long side from the hole, so a deep well's flat,
  nearer it, is drawn larger than the hole's own radii: at `blackHoleSize` 8 and `gridDepth` 2.4 on a 16:9
  frame seen from above, a ring 4 radii out stands 7.6 hole radii from the middle, one 2.5 out 4.4. A drawing
  a film lays on sheet or space places is sized by the sheet's radii: check it in a still at the shot's depth.
- Rings: 40 fill a 1080p frame at the default size, half of them close round the shadow, where `gridClearing`
  thins them; waves read better on square cells. Keep the contour rings (`gridRingSpacing` 0): each is the
  same step down the well, what a ruler on the wall reads; at 1, 72 rings fill the frame with fine ones.
  Neither lays rings at equal steps along the surface: a film rules its own as shapes on sheet places (RINGS
  and WALK in `films/fourth_dimension_pop/clips/06_above.js`), one scene ring and the spokes left on.
- At `gridWellShape` 1 the well's height at the sheet's edge is taken off, so changing `gridSpan` reshapes it:
  about 8 radii deep at the shadow's edge round the default hole on a 1080p frame, 3.8 with the edge 13 radii
  out. Seen at `gridTilt` 66, a wide funnel; 6 radii deep at `gridSpan` 0.6 shows its short vertical lip at
  the shadow.
- The textbook's wide bowl with a star on its bottom: `gridWellWidth` 2.5, `gridDepth` 1.6, `gridLift` 0.62 at
  `gridTilt` 66 (`films/infographic_style/infographic_style.js`); `gridWellWidth` 1 is a narrow tube at any
  depth. A deep well lifted far (`gridLift` above about 0.7 with `gridDepth` 3.2 or more) raises the sheet
  past the flat camera, which then sees its near half from below: make the bowl wider, not deeper.
- `gridLensed` 1 bends the lines twice (the dent already places them where light is seen): use it for a sheet
  that is matter in the scene, with `gridDepth` lowered.
- The throat's light: `gridThroatGlow` and `gridLight` both add to `gridColor`, so high values turn the throat
  white; `gridLight` is the light of the matter round a hole or of a body drawn over it (craft/recipes.md, "A
  body over a hole").
- At the default `gridCell` 4 a `gridSpan` above about 2.5 adds nothing (the sheet has 112 lines a side).
- Waves: a pair's read at `gridWaveLift` 4, the default; a struck hole's only from 60 up; high values fold a
  merger's wells into steep hills (companion.md).

## Particles on the sheet: matter that lives in the equator

Needs `lensingEnabled` false (the lens bends the sky round the hole, not the sheet) and the sheet's setup of
craft/field.md, "On the sheet".

Keys: `gridRide`, `gridRideOrbit`, `gridRideReach`; what moves it `gravityStrength`, `gravityRelativity`,
`fieldViscosity`, `fieldOrbitScatter`, the sign of `orbitalStrength`; its light `lightEnergy`,
`gravityRedshift`, `particleDoppler`, `particleBeam`; `gridRideWave`, `gridRideCut`; the flows' slab
`gridRideDepth`, `gridRideSoft`, `gridRideFar`.

- `gridRideOrbit` is the sentence of the shot: 1 a circling disc that `fieldViscosity` winds in (at
  `fieldViscosity` 0, the default, not at all, since the gas does not reach the sheet;
  `fieldViscosity` 0.01 so slowly the wall below the disc's inner edge stays nearly bare; 0.15 to 0.2 crowds the matter
  bright at the throat's mouth and pours a stream over its rim); 0.8 ellipses whose low ends dip in; 0.4
  matter swinging in from every side; 0 a fall from rest down the spokes.
- The disc turns by `gravityStrength`'s clock: at 1 an orbit five radii out takes 11 s, so a shot that must
  show the whole disc turning takes a stronger pull.
- Near the last stable orbit matter moves at half light's speed: at the default Doppler and Beaming the
  approaching side of the mouth is bright and the other nearly dark, and Redshift and Far Clock dim and slow
  the plunge, as an image of a real disc. `particleDoppler` 0 and `gravityRedshift` 0 light the tube alike,
  the diagram's look. Seen from above, the foreshortened wall gathers its matter's light into a bright ring.
- The count is the shot's: the disc covers the sheet out to `gridRideReach`, and from the side the flat part's
  strokes crowd. Sweep `numParticles` and `baseBrightness` at the shot's framing until the sheet's lines show
  through.
- With 3D off a change of `gridTilt` streaks the trails as a camera move does (`trailIntensity` 0.5 for the
  move).
- A spinning hole tips its equator and the sheet toward its axis (`orbitalSpinFollow`), and with 3D off
  `gridTilt` tilts one way only: at the defaults (`spinAxis` 0, `spinTilt` 80, `blackHoleSpin` 0.9) `gridTilt`
  65 sees the sheet from the side its well hangs on. With the line of flight in the disc's plane (`spinAxis`
  180, `spinTilt` 80, `gridTilt` 45), a jump of `baseSpeed` from 0.044 to 0.178 throws the orbits off their
  circles and spills the disc's edge within two seconds.

## The lensed grid

The lens on to see it bent; `gridSkyPull` above 0 for the pull drawn in.

Keys: `gridSky`, `gridSkyPull`, `gridSkyLine`, `gridCell`; the haze `gridSkyHaze`, `gridSkyHazeSpan`; box or
sphere `gridSkySphere`, `gridSkySlant` (placed and scaled by `skyCenter` and `skySize`, stars.md); powers of
ten `gridSkyDecades`, `gridSkyZoom`.

- A measuring tool: it shows the Einstein ring, the mirrored image, the twist and the waves. Lower
  `baseBrightness` to read it.
- With `lensingEnabled` false the pull shows alone, a well seen from above. It is the grid for a well's reach
  across the frame: a sheet dented that far would lay lines over the shadow.
- A `gridSkyHaze` near a cell's size on the screen dissolves the grid round the shadow into a glow; at or
  above it the whole grid hazes.
- An Einstein ring's radius read off a still: stand the hole on a line of the grid, which the lens images as
  the whole ring. Lines run through the frame's middle, 40% of the short side apart at `gridCell` 40, so a
  hole at `blackHoleY` 0.5 seen straight on (`cameraYaw` 0, `cameraPitch` 0) has one behind it, and a pair at
  `companionTilt` 0 and `companionSpeed` 0 behind both. Light nothing else (`gridSkyLine` 3, `cameraFloat` 0,
  `fieldEnabled` false, `starsBrightness` 0, `ringEnabled` false, `lensingAbsorption` 0) and fit a circle to
  the lit pixels off the line: a fifth of a pixel. A line across passing beside a hole draws a second loop on
  its ring; the default ring (285 px) is wider than half a cell, so stand that hole on the middle line
  (`blackHoleX`) and read its ring by azimuth. Two holes stretch each other's rings (the second 1.12 times,
  the first a little): read each ring along every degree of azimuth near one lit line and take the other
  hole's stretch out (the second's point mass E^2 / r^2, the main hole's tan(beta) / tan(psi) from its traced
  rays); so read, each ring stands within 0.2% of its number. A second hole's ring is the ray's from where it
  stands, no point mass's: a quarter-mass hole beside the default one has a ring 0.468 of the first's at one
  distance, not 0.5.
- A pull back over powers of ten: `gridSkyDecades` 1, `gridCell` 40, and `gridSkyZoom` the log of the frame's
  height in metres plus a constant (a film's powers ruler: that log plus log10 0.4 plus 40), a number that
  only rises; a viewer reads "one cell is 10^n". The lines cross at `skyCenter`'s point, where bodies compared
  against them stand. A track of `gridCell` from 40 down to 4 and back draws the cell growing back between its
  keys, a pulse a viewer reads as a fake.

## The lattice

`threeD` to see it from any side (3D off sees it straight on).

Keys: `gridLattice`, `gridLatticeCell`, `gridLatticeWarp`; `gridLatticeLine`, `gridLatticeReach`,
`gridLatticeFade`; in depth `gridLatticeNear`, `gridLatticeNearEdge`, `gridLatticeFar`; with no hole
`gridLatticeUnit`.

- To fill the frame with fine cells raise `gridLatticeReach` rather than the cell: 12 at 0.5 is a fine ball as
  wide as the default one; below a cell of 0.5 the ball shrinks into the photon ring.
- Among a bright field lower `baseBrightness` or raise `gridLattice`.
- `gridLatticeNear` low with `gridLatticeFar` 1 is a cage alike near and far.
- Seen straight on, down the line of flight, its rows pile into a thick blurred cross through the hole: bring
  `gridLattice` up once the camera has turned off that line.
- A cube of cells is its own mirror image across yaw 45, so a turn through 45 reads as no change. Turn on one
  side of 45 with the move carried in pitch and a small `cameraMoveIn`, the near half drawn (`gridLatticeNear`
  below 1, `threeDFrontDepth` above 0) and the far half dimmed (`gridLatticeFar` 0.25): the near cells slide
  past the far ones (shots "us" and "chair" of `films/fourth_dimension_pop/clips/07_creature.js`).

## The horizon grid

Its twist, turn and shift need `blackHoleSpin` above 0; the turn `gridHorizonPace` above 0, the shift
`gridHorizonShift` above 0.

Keys: `gridHorizon`, `gridHorizonCells`, `gridHorizonCellsAround`; `gridHorizonPace`, `gridHorizonLine`; the
haze `gridHorizonHaze`, `gridHorizonHazeFrom`, `gridHorizonHazeTo`; `gridHorizonShift`;
`gridHorizonCompanion`.

- The nearest picture of the ergosphere the scene draws (black-hole.md, "Spin"). Caption it as the horizon's
  own map: no light leaves a real horizon.
- Trap: the haze lights crowded cells, so in a shadow a grid crowds (`gridHorizonCells` 12 at `blackHoleSize`
  8) the default `gridHorizonHaze` 0.3 fills the black disc with blue light. Under a black shadow set
  `gridHorizonHaze` 0, as `films/white_hole/white_hole.js` does.
- `gridHorizonHazeFrom` and `gridHorizonHazeTo` raised dissolve more of the rim into a glow; brought together,
  the turn is abrupt.
- A few meridians over many latitudes (`gridHorizonCellsAround` low, `gridHorizonCells` high) read as a
  striped globe; many as a comb the spin twists.
- `gridHorizonShift` 1 burns a fast spinner's approaching rim out to the colour's bluest channel and darkens
  the far side; a share of it keeps the grid readable.
