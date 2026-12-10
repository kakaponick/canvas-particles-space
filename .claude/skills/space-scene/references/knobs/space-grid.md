# Space Grid: curved space made visible

Each subsection below gives what its picture needs beyond its brightness. All four share `gridColor`, and the sheet and the
lensed grid share `gridCell`.

| What | Keys |
|---|---|
| Cell size, shared by the sheet and the lensed grid | `gridCell` |
| The colour of all four, and how many times brighter the lattice draws it | `gridColor`, `gridLatticeGain` |

- `gridColor` is one colour for all four grids. The lattice draws it `gridLatticeGain` times brighter, each
  channel stopping at full, so a high gain turns the lattice white while the sheet keeps the colour.

## The sheet

Its well shows with `gridDepth` above 0 and, with 3D off, `gridTilt` 60 or
more, or `gridRings` above 0, which read the depth from straight above too; in 3D, from a camera off
straight-on (three-d.md, "The sheet seen by the 3D camera").

| What | Keys |
|---|---|
| The sheet: brightness (0 is off), the angle 3D off sees it at, depth of the well, a multiple of nature's | `gridSheet`, `gridTilt`, `gridDepth` |
| The sheet as rings and spokes: how many rings stand at equal steps of the well's depth (0 keeps the square cells), and the spokes across them | `gridRings`, `gridSpokes` |
| The sheet's lines: their width, the most they widen near its camera, and where they stop round a hole | `gridLine`, `gridLineNear`, `gridClearing`, `gridClearingEdge` |
| How far the sheet reaches and the share of that it fades over | `gridSpan`, `gridFade` |
| How high a gravitational wave lifts the sheet | `gridWaveLift` |
| What a pair's spiral wave turns with: 0 the line between the wells, 1 the orbit laid flat | `gridWaveOrbit` |
| The sheet's shape: what its depth draws (slowed time to curved space), where its rings stand (equal steps of depth to equal radii), the share of the well's depth it is lifted by, how much wider than the real one the main well is drawn, a star's round-bottomed well in place of the hole's throat, how far a second well reaches toward its own hole | `gridWellShape`, `gridRingSpacing`, `gridLift`, `gridWellWidth`, `neutronSurface`, `gridWell2Bottom` |
| The sheet in the picture: the share of it behind the holes drawn through the lens | `gridLensed` |
| The sheet's throat: how many times brighter a line is there, and how close to it that glow keeps | `gridThroatGlow`, `gridThroatCurve` |

- The sheet is a surface of the scene: a piece of the main hole's equator (the plane matter, the flows and
  the orbiting stars follow; across the line of flight while the hole does not spin), dented where the
  hole sits and rippled by gravitational waves. The well's bottom is the hole, as a textbook draws it: the
  plane is lifted toward a camera looking down the flight by the well's depth (`gridLift` of it), and the
  funnel runs down to the shadow, its throat the shadow's edge, where the sheet ends from any side. Its
  lines stay put while the hole moves across it. With 3D off the camera at rest sees it turned about the
  hole by `gridTilt`; in 3D the scene's camera sees it (three-d.md, "The sheet seen by the 3D camera"). That camera stands half the frame's
  long side from the hole (its focal length), so the flat of a deep well, the well's depth nearer it, is
  drawn larger than the hole's own radii: at `blackHoleSize` 8 and `gridDepth` 2.4 on a 16:9 frame, seen
  from above, a ring of the sheet 4 radii out stands 7.6 hole radii from the hole's middle, and one 2.5
  radii out 4.4. A drawing laid on the
  sheet by a film's sheet or space places is sized by the sheet's radii and checked in a still at the shot's
  depth.
- The dent is gravitational time dilation, and a caption can say so: a place is lowered by how much time
  is slowed where the light seen at that distance passed closest to the hole. Far away the sheet is flat;
  at the shadow's edge it is 2.5 radii deep for each `gridDepth` and ends. Nature gives this well no length,
  so that depth is the scene's unit; the well of space (`gridWellShape` 1) has nature's own.
- `gridRings` draws the sheet as a textbook does, in rings and spokes round the main hole: the rings are
  the well's contour lines, so from the side they step down the well evenly and from above they crowd
  toward the hole, where the well is steepest. 40 rings fill a 1080p frame at the default size. Half of
  them stand close round the shadow, where `gridClearing` thins them. Waves read better on square cells.
  `gridRingSpacing` 1 moves the rings to equal steps of radius: from above a target with no depth, from
  the side bunched at the bottom of the well; at 72 rings it fills the frame with fine rings. Keep the
  contour rings (0): each ring is the same step down the well, which is what a ruler on the wall reads.
  Neither lays rings at equal steps along the surface: a film that wants them rules its own as shapes on
  sheet places, from a walked table of radius against length along the surface (its RINGS and WALK in
  `films/fourth_dimension_pop/clips/06_above.js`), the scene's spokes left on with one scene ring, the step
  tuned so one of its rings lies on that one.
- `gridLift` 1 puts the well's bottom on the hole, so a 3D camera nearer the hole than the well's depth along
  the flight stands on the hole's side of the sheet; at 0 the sheet runs through the hole and the funnel
  hangs below it, the textbook's ball resting on a sheet seen from the side.
- `neutronSurface` above 0 makes the main well a star's: outside its surface, `neutronSurface` shadow radii from the
  middle, the well is the hole's; within it the sheet follows the slowing of time inside a ball of even
  density and closes in a round bottom instead of ending at the horizon's ring: the well of a neutron star
  (neutron-star.md, which draws one there), about 1.4 for a typical star. `gridLift` then lifts by a share of the
  round bottom: below 1 the bottom shows under the star, a bowl it sits in.
- `gridWellShape` says what the depth draws. At 0 the slowing of time, the potential: flat far out, falling
  as 1 / r, vertical at the shadow's edge, so matter on the sheet sits in a tube and the slope is its pull.
  At 1 the curving of space, Flamm's paraboloid, 2 sqrt(rs (r - rs)): the hole's space in its equator laid
  out along one more direction, the textbook's W taken literally. It never flattens, so its height at the
  sheet's edge (`gridSpan`) is taken off and the sheet stands at no depth there. With `gridDepth` 1 and
  `gridWellWidth` 1 it is the real surface, as deep as nature has it: about 8 radii at the shadow's edge
  round the default hole on a 1080p frame, 3.8 with the edge 13 radii out, deeper as the sheet reaches
  farther (`gridSpan`, a smaller hole, a wider frame); `gridDepth` scales it, a diagram's away from 1. From
  the side at `gridTilt` 66 a wide funnel sloping out to the edge, its rings spread evenly over it, a short
  vertical lip at the shadow (seen with the shadow's edge 6 radii deep, `gridSpan` 0.6). 0.5 lies half way,
  a tube flaring into a cone. Changing `gridSpan` reshapes the well of space, since its edge is where its
  height is taken off. The throat glow keeps the slowing of time, the lattice is not touched.
- `gridWellWidth` 1 is the real well: its wall stands vertical at the shadow's edge and the dent falls as
  1 / r, so round a compact star it reads as a narrow tube under the star, whatever `gridDepth` is. The
  textbook's wide bowl with a star resting on its bottom is `gridWellWidth` 2.5, `gridDepth` 1.6 and
  `gridLift` 0.62 at `gridTilt` 66 (`films/infographic_style/infographic_style.js`). A deep well lifted far (`gridLift` above
  about 0.7 with `gridDepth` 3.2 or more) raises the sheet past the flat camera, which then sees its near half
  from below, so make the bowl wider rather than deeper.
- `gridWell2Bottom` 1 sinks a second hole's well exactly to where that hole stands: a hole on the sheet's
  far side digs a deep well, one on the near side none. At 0 each well is as deep as `gridDepth` draws it in its own radii, the
  two add up, and the second well's bottom misses its hole.
- `gridLensed` draws the share of the sheet behind the holes into the layer the lens reads: its lines bend
  into an Einstein ring and the shadow covers them. The dent already places each point where light passing
  the hole is seen, so at 1 the lines are bent twice: use it for a sheet that is matter in the scene
  rather than a diagram over it, with `gridDepth` lowered.
- Two lights make the throat the bright part of the sheet. `gridThroatGlow` brightens a line by the
  slowing of time where it lies, the share the dent is drawn by: whole at the shadow's edge, so it shows on
  a sheet seen from straight above and on one with no depth, and `gridThroatCurve` above 1 holds it to the
  throat's wall. `gridLight` adds `gridLightColor` from the hole as it stands at the well's bottom, falling
  to half `gridLightReach` shadow radii away and as the square of the distance beyond: the light of the
  matter round the hole, or of a body drawn over it (craft/recipes.md, "A body over a hole"), on the
  surface it sits in. A second hole glows and lights the sheet by its own radii. Both add to `gridColor` and each channel stops at full, so
  high values turn the throat white; 0 for both draws the sheet in its one colour.
- `gridSpan` is how far the sheet reaches, fading over `gridFade`; a small `gridCell` ends it sooner,
  since the sheet has 112 lines each side of the hole: below `gridCell` 3.5 the default span is cut short,
  and at the default `gridCell` 4 a span above about 2.5 adds nothing. A small span with a short fade is a
  disc of sheet round the hole.
- `gridLine` is the width where the camera looks; nearer lines widen up to `gridLineNear` times. The lines
  clear round each hole between `gridClearing` and `gridClearingEdge`; both at 0 let the sheet cross the
  shadow. In 3D a piece nearer the camera than the holes passes in front of them, uncleared.
- `gridWaveLift` scales every wave on the sheet at once, a pair's (`companionWaves`) and a struck hole's
  (`ringdownAmplitude`): the sheet stands it times h R / 2 off itself, a diagram's height. A struck hole's
  wave is small, a strain a quarter of its Wobble Size at the shadow's edge, and shows only high on it
  (`gridWaveLift` 60 and up); a pair's reads at `gridWaveLift` 4, the default, and high values raise steep
  hills of a merger (merger strengths: companion.md).
- `gridWaveOrbit` matters while a pair's orbit is tilted to the sheet: at 0 the spiral follows the two
  wells as they land on the sheet and stalls where the orbit is seen edge-on; at 1 it turns at the pair's
  own even pace.

## Particles on the sheet: matter that lives in the equator

Set `lensingEnabled` false (the lens bends the sky round the hole, not the sheet) and the sheet's setup of
craft/field.md, "On the sheet".

| What | Keys |
|---|---|
| The share of the field that lives on the sheet (0 leaves it all in flight), and its speed round the hole at birth, a share of a circular orbit's | `gridRide`, `gridRideOrbit` |
| What moves it: the pull, the last stable orbit, the spiral in, the scatter of its orbits, which way round | `gravityStrength`, `gravityRelativity`, `fieldViscosity`, `fieldOrbitScatter`, the sign of `orbitalStrength` |
| Where it is born, between the last stable orbit and this many radii | `gridRideReach` |
| Its light: what it gives off, its climb out of the well, its own motion | `lightEnergy`, `gravityRedshift`, `particleDoppler`, `particleBeam` |
| The share of the sheet's waves it goes with; the most of a stroke cut at the near plane rather than dropped | `gridRideWave`, `gridRideCut` |
| The slab round the equator whose flows are laid on the sheet: its half thickness in radii, the share it fades over, its depth on the far side | `gridRideDepth`, `gridRideSoft`, `gridRideFar` |

- A particle on the sheet is matter in the main hole's equator, with a place and a speed of its own there,
  moved by the field's gravity: the pull the orbiting stars and matter in orbit feel, with relativity's
  term (black-hole.md), a second hole's pull, the clock `gravityFarClock` sets, and `fieldViscosity`, which
  takes its angular momentum. A spinning hole's turning space does not carry it. It is born evenly in radius
  between the last stable orbit and `gridRideReach` (5 radii by default), so the disc is denser toward the
  hole, and made anew past 1.6 times it; `gravityReach` does not reach it. Base Speed, Inertia and Orbital
  Force do not move it, but a change of the flight pushes it by the part of the push in its plane (section
  1), none with no spin; the sign of `orbitalStrength` says which way round it goes.
- A spinning hole turns its equator, and the sheet with it, toward its axis (`orbitalSpinFollow`), and the
  sheet's camera with 3D off is the camera at rest tilted by `gridTilt` one way only: at the defaults'
  `spinAxis` 0 and `spinTilt` 80 with `blackHoleSpin` 0.9, `gridTilt` 65 sees the sheet from the side its
  well hangs on. `spinAxis` 180, `spinTilt` 80 and `gridTilt` 45 see that disc 29° off face-on with its
  well going away, and 0.96 of the line of flight lies in its plane: there a jump of `baseSpeed` from 0.044
  to 0.178 throws its orbits off their circles and spills its outer edge to one side within two seconds
  (`threeD` false, `gridRide` 0.85, `gridSheet` 0.35, `lensingEnabled` false; 09.12.2026).
- It is drawn on the surface where the sheet's own measure puts it (docs/scene.md, "Particles on the
  sheet"): as deep as its own clock is slowed. So the last stable orbit, three Schwarzschild radii, is a
  ring on the throat's wall about two fifths of the way down, and inside it the plunge runs down the wall
  to the throat's bottom, where the shadow takes it and it is born again.
- `gridRideOrbit` is the sentence of the shot: 1 is a disc, circling, that `fieldViscosity` winds in (at
  `fieldViscosity` 0.01, the default, so slowly that the wall below the disc's inner edge stays nearly bare; 0.15 to 0.2
  crowds the matter bright at the throat's mouth and pours a stream over its rim); 0.8 a disc of ellipses
  whose low ends dip in; 0.4 matter swinging in from every side and pouring into the throat; 0 a fall from
  rest straight down the spokes. The disc turns by `gravityStrength`'s clock: at 1 an orbit five radii out
  takes 11 s, so a shot that must show the whole disc turning takes a stronger pull.
- Matter near the last stable orbit is seen moving at half the speed of light, so at the default Doppler
  and Beaming the side of the mouth coming toward the camera is bright and the side going away nearly
  dark, and Redshift and Far Clock dim and slow the plunge toward the shadow: from the side the stream
  shows on one side of the mouth and fades down the wall, as an image of a real disc does. Doppler 0 and
  Redshift 0 light the whole tube alike, the diagram's look.
- The steep throat is where a small step in the plane is a long fall down the wall, and seen from above
  that wall is foreshortened into a thin ring round the shadow. A stroke lays its particle's light along
  the length the sheet gives it, so the matter fades down the wall where the sheet stretches its strokes,
  and from above the foreshortened wall gathers the light of all the matter on it into a bright ring.
- The count is the shot's: the disc covers the sheet out to `gridRideReach`, and from the side the flat
  part's strokes crowd. Sweep `numParticles` and `baseBrightness` at the shot's framing until the sheet's
  lines show through the streaks.
- With 3D off `gridTilt` turns the camera that sees the sheet and the matter on it: tilting it streaks the
  trails as a camera move does (`trailIntensity` 0.5 for the move). In 3D the matter stands on the sheet
  where it lies, and every move of the camera sees the two together.
- `gridRideWave` 1, the default, lifts the matter on the sheet and the flows with the sheet's waves by
  `gridWaveLift`, and their motion on the moving surface lights them, so a ringdown sweeps a bright ring
  across the matter; 0 holds them on a still sheet while it ripples beneath them.
- `gridRideCut` 1 cuts each stroke on the sheet at the sheet camera's near plane, so the matter runs right
  up to the camera; 0 drops every stroke that crosses it, a ragged edge.
- `gridRideDepth`, `gridRideSoft` and `gridRideFar` are the flows' alone: a flow within the slab is laid on
  the surface, wholly in the plane and fading to none at the slab's edge.

## The lensed grid

The lens on to see it bent; `gridSkyPull` above 0 for the pull drawn in.

| What | Keys |
|---|---|
| A flat grid on the sky read through the lens (0 is off), how far it is drawn in towards the hole (0 is flat), and the width of its lines | `gridSky`, `gridSkyPull`, `gridSkyLine` |
| The size of its cell, shared with the sheet, as a share of the short side | `gridCell` |
| Where the pulled cells turn to haze, and over what share | `gridSkyHaze`, `gridSkyHazeSpan` |
| The lensed grid on the sky's box or on its sphere, and the power of the slant its lines keep their width by | `gridSkySphere`, `gridSkySlant` |
| The grid at every power of ten of its cell, logarithmic paper, and how many powers of ten it has shrunk by | `gridSkyDecades`, `gridSkyZoom` |

- The lensed grid is a measuring tool: it shows the Einstein ring, the mirrored image, the twist and the
  waves. Lower `baseBrightness` when it should be read clearly.
- To read an Einstein ring's radius off a still, stand the hole on a line of the grid: the lens images the
  point of the line straight behind it as the whole ring, one lit circle. The grid has a line through the
  sky's middle, so a hole at `blackHoleY` 0.5 seen straight on (`cameraYaw` 0, `cameraPitch` 0) has one
  behind it, and a pair with `companionTilt` 0 and `companionSpeed` 0 has it behind both; `gridCell` 40,
  `gridSkyLine` 3, `cameraFloat` 0, `fieldEnabled` false, `starsBrightness` 0, `ringEnabled` false and
  `lensingAbsorption` 0 leave nothing else lit. A circle fitted to the lit pixels away from the line gives
  the radius to a fifth of a pixel. Stand each hole in the middle of a cell (the lines across are 40% of
  the short side apart, one through the frame's middle): a line across that passes beside a hole draws a
  second loop on its ring. The default hole's ring (285 pixels) is wider than half a cell (216), so a line
  across always passes near it: stand the hole on the line through the frame's middle (`blackHoleX` moves
  it there), where that line images as the ring itself, and read the ring by azimuth, as below.
- The lens sees the default hole from 28.9 Schwarzschild radii, the scene's own camera; a hole as large
  as the frame from as near as 2, where it magnifies the whole sky round the hole. A second hole is seen
  from where it stands, and its ring is the ray's from there: near a hole no point mass's, so a hole a
  quarter as heavy beside the default one has a ring 0.468 of the first at one distance, not 0.5. Each
  hole's lens stretches the sky across the line behind the other, so on a still the second ring stands
  wider than it is handed (1.12 times, 648 pixels from the default hole on the camera's axis), and the
  first a little: read a ring along each degree of azimuth where one lit line lies near it, and take the
  other hole's stretch out, the second hole's point mass E^2 / r^2 and the main hole's tan(beta) / tan(psi)
  from its traced rays, before comparing a ring with what the scene hands. Done so on
  10.12.2026 (B1), each ring stood within 0.2% of its number.
- `gridSkyPull` draws the grid in towards the hole, the classic picture of space pulled in by a mass:
  lines above the hole sag to it, lines beside it bow in, cells crowd into a haze round the shadow. The lens
  bends the grid outward on top of it, so with `lensingEnabled` false the pull shows alone, the picture of
  a well seen from above. This is the grid for a well's reach across the frame: the sheet's dent is
  short-ranged, and a dent deep enough to bend the frame's edges would lay lines over the shadow.
- Crowded cells merge into a haze below `gridSkyHaze` screen pixels. A value near a cell's size on the
  screen dissolves the grid round the shadow into a glow; at or above it the whole grid hazes, since far
  from the hole a cell is its full size.
- `gridSkySphere` moves the grid from the faces of the sky's box (straight lines that turn a corner where
  two faces meet, which a strongly bent ray, a zoom below 1 or a turning 3D camera shows) onto its sphere
  (no corners, a pole above and below). Between 0 and 1 both are drawn, so a track cross-fades them.
- `gridSkySlant` keeps the lines' width toward the frame's edges; 0 lets them widen with the sky, as a
  wide lens shows a real grid. `skyCenter` and `skySize` (stars.md) place and scale the grid's box and
  sphere.
- `gridSkyDecades` 1 draws the box's grid at a tenth, one, ten and a hundred cells at once, each level lit
  and widened by its own cells' size on the screen: gone below 0.6% of the short side, whole from 6%, twice as
  wide at 60%. With it, `gridSkyZoom` shrinks the grid for ever: give `gridCell` 40, the top of a decade, and
  `gridSkyZoom` the log of the frame's height in metres plus a constant, a number that only rises; the scene
  folds its part after the point into the decade and draws the same picture at every whole number, so the
  grid is a ruler a viewer reads as "one cell is 10^n" (a film's powers ruler: the log of the frame plus
  log10 0.4 plus 40). Never drive `gridCell` itself from 40 down to 4 and back: a track carries the jump,
  and every frame drawn between the two keys around it (the live page draws at any time) shows the cell
  growing back, a pulse a viewer reads as a fake. Its lines cross at `skyCenter`'s point, the frame's middle
  at 0, so bodies compared against it stand there.

## The lattice

`threeD` to see it from any side (3D off sees it straight on, down the line of
flight).

| What | Keys |
|---|---|
| The lattice in three dimensions: brightness (0 is off), its cell in radii, how hard it is drawn in | `gridLattice`, `gridLatticeCell`, `gridLatticeWarp` |
| Its lines and extent: their width, its reach in cells and the share of that it fades over | `gridLatticeLine`, `gridLatticeReach`, `gridLatticeFade` |
| In depth: where it fades near the camera, the share of that where a line is gone, and what it keeps far behind the hole | `gridLatticeNear`, `gridLatticeNearEdge`, `gridLatticeFar` |
| The shadow its cells are measured from while there is no black hole, as a share of the short side | `gridLatticeUnit` |

- The lattice is the sheet's law in three dimensions: lines along the scene's three axes, each node drawn
  in towards the hole by the slowing of time, never folding over. It stands still while the hole moves
  through it, and a second hole pulls it too. At the default cell the whole ball fits the default camera's
  frame; a larger cell reaches farther and passes the camera, and toward 20 of `gridLatticeCell`
  only a few lines cross the frame. To fill the frame with fine cells, raise `gridLatticeReach` (up to 12
  cells) rather than the cell: 12 at the default cell fills the default 3D frame, 12 at 0.5 is a fine ball
  as wide as the default one. Below a cell of 0.5 the ball shrinks into the photon ring.
- It is read through the lens: the lines behind the hole bend into its Einstein ring even at
  `gridLatticeWarp` 0, and the shadow covers them. Among a bright field lower `baseBrightness` or raise
  `gridLattice`.
- A camera inside the ball would have lines across its face: they fade from `gridLatticeNear` and are gone
  at `gridLatticeNearEdge` of that; behind the hole a line dims down to `gridLatticeFar`.
  `gridLatticeNear` low with `gridLatticeFar` 1 is a cage drawn alike near and far; `gridLatticeNear`
  above 1 leaves only the far side.
- Seen straight on, down the line of flight, the lattice's rows pile up into a thick blurred cross through
  the hole (the lens is not the cause): bring `gridLattice` up once the camera has turned off the line of
  flight.
- A cube of cells is its own mirror image across yaw 45, so a turn through 45 reads as no change. Turn on
  one side of 45 and carry the move in pitch and a small `cameraMoveIn` too, the near half drawn
  (`gridLatticeNear` below 1, `threeDFrontDepth` above 0) and the far half dimmed (`gridLatticeFar` 0.25):
  the near cells slide past the far ones (shots "us" and "chair" of
  `films/fourth_dimension_pop/clips/07_creature.js`).
- With `blackHoleSize` 0 the lattice is a plain cage of space, its cells multiples of `gridLatticeUnit`.

## The horizon grid

Its twist, turn and shift need `blackHoleSpin` above 0; the turn
needs `gridHorizonPace` above 0 and the shift `gridHorizonShift` above 0.

| What | Keys |
|---|---|
| A grid of latitudes and longitudes on the event horizon, seen through the shadow (0 is off), and its cells from pole to pole | `gridHorizon`, `gridHorizonCells` |
| Its turn, its lines and where crowded lines turn to haze: its turn as a multiple of the real one (0 holds it still), the width of its lines, the most light the haze gives | `gridHorizonPace`, `gridHorizonLine`, `gridHorizonHaze` |
| The cell sizes on the screen at which its lines start to turn to haze and are wholly haze | `gridHorizonHazeFrom`, `gridHorizonHazeTo` |
| Its cells round the equator (0 keeps them square), the shift its light takes from the horizon's turn, and its brightness on the second hole | `gridHorizonCellsAround`, `gridHorizonShift`, `gridHorizonCompanion` |

- `gridHorizon` paints the event horizon and shows it as a camera would: every ray that falls into the
  shadow is followed back to where it left the horizon, so the whole horizon fills the shadow, its near
  side in the middle and its far side wrapped round toward the edge, where the cells crowd into a haze.
  Without spin it is a globe seen through its own lens; a spinning hole drags the rays and twists the grid
  into spirals round the pole that faces the camera. Its longitudes stand in the scene, so a 3D camera
  circling the hole sees it from all sides. It is seen from the scene's camera, as the lens is, with the
  lens off too. It is the nearest picture of the ergosphere the scene draws
  (black-hole.md, "Spin").
- A spinning horizon turns, the way the particles are dragged, at `gridHorizonPace` times its real pace,
  which runs by the hole's own time: the smaller the hole, the faster. At 1 a hole spinning 0.998 at the
  default size turns its horizon 35° a 60 Hz frame, faster than the eye can follow its meridians; `gridHorizonPace`
  0.2, the default, turns it 7°, a quarter of the default grid's 30° between them, and a slow spin readably too.
  Light from the far side left earlier, which twists the grid at any pace. Caption it as the horizon's own
  map, since no light leaves a real horizon.
- `gridHorizonHazeFrom` and `gridHorizonHazeTo` raised dissolve more of the crowded rim into a glow; brought
  together, the turn is abrupt.
- Trap: the haze lights the crowded cells, and in a shadow that a grid crowds (`gridHorizonCells` 12 at
  `blackHoleSize` 8) the default `gridHorizonHaze` 0.3 fills the black disc with a blue light, so it no longer
  reads black. Under a black shadow set `gridHorizonHaze` 0 (the crowded cells then stay dark between their
  lines), as `films/white_hole/white_hole.js` does; a white hole's shadow is lit anyway (black-hole.md, "A white hole").
- A few meridians over many latitudes (`gridHorizonCellsAround` low, `gridHorizonCells` high) reads as a
  striped globe; many meridians as a comb that the spin twists.
- `gridHorizonShift` gives the lines the shift of the horizon's turn: blue and brighter on the side turning
  toward the camera, red and dimmer on the other. At 1 a fast spinner's approaching rim burns out to the
  colour's bluest channel and the far side goes dark; a share of it keeps the grid readable. It acts on the
  main hole's grid alone.
- `gridHorizonCompanion` paints the same grid on the second hole, about its own spin's axis
  (`companionOwnSpin`, `companionSpinTilt`, `companionSpinAxis`); each shadow covers the other's grid where
  they overlap.
