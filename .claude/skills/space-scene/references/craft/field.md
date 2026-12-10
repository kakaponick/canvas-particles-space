# The particle field: a look for every shot

The particles are the vectors (SKILL.md): they show what a shot says is moving, and grids, shapes and
captions name it. Every shot gets a **look**: a handful of particle settings chosen for what the shot says, in place of the default
flight. The laws are knobs/particles.md and knobs/black-hole.md; each row below gives the look's law as cause -> stroke, so
the stroke is known before the frame is drawn and a look can be changed by its cause.

1. Say in one sentence what the particles do in the shot: "matter falls straight in", "matter circles the
   hole", "space turns with the spinning hole", "nothing moves". "They fly past as usual" is a shot with no
   look yet.
2. Take the row whose first column is that sentence, or build a look from knobs.md by its law.
3. Tracer (SKILL.md) of the look alone, the warm-up its row names; several looks go through one
   `preview` call, one film and one jpg each. Done when the still shows
   what the row's last column says. A row is trusted without its tracer only where its matter moves (a
   flight, matter in orbit, on the sheet), or for a look that is said (flows, grids, bodies): the rows with
   `baseSpeed` 0 were written before a particle's light began to add (09.12.2026).
4. Lay the looks along the film: the first in `film()`, each next one a `to()` over 2 to 3 s where its
   shot begins, under a comment that says what the particles now show. A grown look forms over seconds:
   start its `to()` under the line before the one it belongs to.
5. Preview one frame of every shot at full size. The particles are done when each frame shows its
   sentence with the captions covered.

Field looks, each seen in a tracer at 720p from the settings in its row (everything else at its default,
3D off unless the row sets `threeD`; the rows with 3D off seen again with the camera at rest, after G1 and
E3, on 2026-12-08):

| The particles | Law: cause -> stroke | Settings | Grown, warm-up | What the viewer sees |
|---|---|---|---|---|
| fall straight in | No flight and no swirl, so only the pull moves a particle: straight at the hole, faster the nearer (inverse square) -> a radial stroke, brighter toward the hole | `baseSpeed` 0, `orbitalStrength` 0, `gravityInertia` 0, `trailIntensity` 0.03, `gravityStrength` 10, `gravityReach` 12 | 8 s | Short thin radial strokes over the whole frame, crowding and brightening toward the hole within about four radii and running to the shadow's edge: a second voice under a grid on a dark sky. The lens on or off draws them alike, with no dark band at the Einstein ring. `orbitalStrength` 70 leans them into a spiral |
| gather into a ring | Inertia keeps most of the speed the pull and the swirl give -> near passes close into orbits, strokes run round the hole, the field outside thins | the `Accretion Ring` preset, the recipe's one home, seen straight on | 8 s | A bright ring of swirling matter three radii from the hole's centre at any frame size, seen through the default lens about four radii out (3.7 at 720p), where knobs/black-hole.md puts it ("Where that ring stands"; inertia moves it most), streaks winding into it from the whole frame: the picture of a black hole people know. At a zoom keep `baseBrightness` near 1.1; from 1.5 the ring burns out |
| swing past on bent paths | Inertia 1 keeps all of it, free fall: a fast particle swings round the hole on an open path -> long curved strokes that bend at the hole and fly on | `gravityInertia` 1, `orbitalStrength` 40, `baseSpeed` 0.074, `gravityStrength` 5, `gravityReach` 9 | 4 s | Long straight streaks from the whole frame that curl round the shadow in a loose whorl within about four radii, which the swirl of `orbitalStrength` winds. `gravityStrength` moved from 0.5 to 6 along a track is the pull arriving |
| circle in a disc | In 3D the pull follows the true distance and the swirl turns about one axis -> the kept orbits lie in the plane across it: an ellipse of strokes | `threeD`, `gravityInertia` 0.95, `baseSpeed` 0.012, `gravityStrength` 5, `gravityReach` 12, `orbitalStrength` 80, `baseBrightness` 2 | 8 s | A bright tilted ring of streaks circling the hole, seen from the 3D camera's default place, the shadow inside it. With `blackHoleSpin` the turning space carries it round (`frameDrag`) |
| fall in from every side | In 3D the pull reaches every side alike; half the speed kept and no swirl -> straight strokes that hurry inward from all round | `threeD`, `orbitalStrength` 0, `gravityInertia` 0.5, `gravityStrength` 6, `gravityReach` 18, `baseSpeed` 0.009, `baseBrightness` 1.3, `trailIntensity` 0.06 | 6 s | Streaks converging on the hole out of the column of the field; a stronger `gravityStrength` is a harder fall |
| are carried round a spinning hole | A spinning hole turns the space near it at 2GJ / (c^2 r^3) and carries what falls in round with it -> radial strokes that lean into a spiral over the whole frame | the infall's `baseSpeed` 0, `orbitalStrength` 0, `gravityInertia` 0 and `gravityStrength` 10, with `lensingEnabled` false, `cameraZoom` 3, `blackHoleSpin` 0.99, `spinTilt` 2, `gravityReach` 8, `trailIntensity` 0.05 | 8 s | Rays leaning into an open spiral over the whole frame at `frameDrag` 1, the real thing; at `gravityStrength` 1 they lean 55°, in short dim strokes. `frameDrag` 3 winds a wide spiral, and `frameDrag` 5.4, its most, a tight one. `frameDragFalloff` 1 with `frameDrag` 5.4 holds the vortex to the shadow and leaves the outer field falling straight, a stand-in: a caption over it may say that space turns near the hole, not how its turn falls off |
| are pushed out | A negative pull pushes outward and weakens with distance; with no horizon nothing is taken -> the field is driven out to where the push gives out | the infall with `gravityStrength` -10.5 and `horizonScale` 0 | 8 s | The field emptied round the hole out to about four radii, its strokes pointing outward and thickening toward the frame's edges, with no ring heaped beyond it. With a flight (`baseSpeed` 0.089) and the ring's glow filling the shadow (`ringGlow` 3, `ringGlowSkirt` 1, `ringGlowSkirtShare` 3, `ringBase` 3) it is a white hole in a pale ring; for the shadow itself lit as a white hole's surface, with its grid and matter leaving it, use the `White Hole` preset (knobs/black-hole.md, "Capture") |
| stream past one way | No hole, so the flight alone moves the field, along the line the camera is turned to -> parallel strokes | `threeD`, `blackHoleSize` 0, `cameraYaw` 90 runs it across the frame, `cameraPitch` 80 up it, both at 0 straight at the viewer | 2 s (the default) | One direction of space, shown by everything moving along it. A move of 0.7 s from one to the next is a whip that smears the trails |
| stand still | A particle that does not move draws no stroke | `baseSpeed` 0 and `gravityStrength` 0 | none | A dark field: the stars and the nebula alone |
| ride the well | Matter in the hole's equator, moved by its gravity and drawn on the sheet's surface | the setup and the motions of "On the sheet" below | 8 s | A disc circling on the flat of the well, bright on its far half and faint on its near one, its inner edge a ring at the throat's mouth; Viscosity sends it down the throat (below) |
| leave a disc in two jets | The magnetic field takes hold of the gas above a disc's inner edge and throws it out along the spin's axis -> strokes winding up two funnels along the disc's axis (knobs/particles.md, "Magnetic field: jets out of a disc's gas") | the `Relativistic Jets` preset: a thick disc round a hole near its fastest spin, `magnet` MAD, the axis across the frame, `jetLength` under the camera's distance | 12 s | An edge-on disc and, above and below it, two narrow funnels of winding streaks along the axis, with the field's lines drawn over them. Not drawn since the jets' field became the GRMHD library's: draw its tracer before trusting this column |
| gather into a word, a figure or a picture | The field near the shape falls into it as toward a hole, each particle to the place its own spot stands for, and circles its place so it stays lit -> short strokes pointing inward from round the shape, the nearest first, then the shape as an even grain | `shapeA` the words (or path: and an SVG path, or image: and a picture), `baseSpeed` 0, `shape` on a track 0 to 1 over 1 to 3 s; the hole clear of it (`blackHoleX` 0.84, `blackHoleY` 0.72, `blackHoleSize` 5, and `gravityReach` 5, which keeps its pull off the field round the shape) or none | said where it stands; it reads about 1.5 times `shapeGather` (1.5 s) after the ramp | A ring 40% of a 1080p frame high gathered within 2.5 s of a 1 s ramp; a word of five letters at the default Shape Size runs past a 16:9 frame's sides and round that hole, so shorten it or lower `shapeSize`. |

A shape further on: `shapeB` with `shapeMorph` melts it into another shape (`shapeShuffle` 1 swarms), and
`shape` back to 0 lets it go where it stands (knobs/shape.md, "A shape").

## Flows: a look that is said

A look of the field is grown and answers to a dozen settings at once; a flow (knobs/flows.md) is said in the terms of the shot, where the matter is, where it goes, which way it
turns, with `"warmup": 0`. Each row was seen in a tracer in 3D at `cameraYaw` 0, `cameraPitch` 62,
with the field off, as `films/flows/flows.json` films them:

| The matter | Law: cause -> stroke | Settings | Grown, warm-up | What the viewer sees |
|---|---|---|---|---|
| circles the hole | To equal to From keeps every particle on its circle, and Swirl turns it by Kepler's law -> strokes along the circle | the guide's recipe "Matter told where to go", with `flowASize` 1.3 | said, 0 | A ring of streaks round the shadow and its mirrored copy inside the lens. At 8000 particles in a band 0.8 wide it is one flat band |
| falls in and winds as it goes | To below From is a fall from rest, slow far out and hurried at the end; the swirl's rate grows inward -> strokes that lean into a spiral and tighten toward the hole | `flowB` 1.6, `flowBCount` 9000, `flowBFrom` 11, `flowBTo` 0.6, `flowBSpread` 8, `flowBSwirl` 0.8, `flowBLife` 6, `flowBTrail` 0.6, `flowBSize` 1.2 | said, 0 | Streaks over the whole frame wound into a spiral round the shadow. `flowBSwirl` 0 is the straight fall |
| is thrown out | To above From is an outflow, and a short life keeps each ray short -> radial strokes leaving the hole | `flowC` 2, `flowCCount` 1500, `flowCFrom` 1.2, `flowCTo` 16, `flowCSpread` 0.6, `flowCSwirl` 0, `flowCLife` 2.5, `flowCTrail` 0.25, `flowCSize` 1.6 | said, 0 | Short bright rays leaving the shadow's edge in every direction |
| is an accretion disc as light sees it, NASA's picture (Schnittman, 2019) | Traced Disc reads the flows of the equator where each ray of the Ray Traced lens crosses it, nearest first, and shifts their light by the orbit's speed -> the far side arched over the shadow, the near side before it, the underside's arc under it | the guide's recipe "A disc as light sees it" | said, 0 | A thin streaked disc seen 10 degrees off its plane: its far side lifted into an arch over the shadow, its near side across the lower half of the shadow, under it the smaller arc of the disc's underside, a thin ring on the shadow's edge, the side turning toward the camera (the left) bright and the other dim |

- The traced disc (`flowTrace`; its law and what it takes, knobs/flows.md) is framed by the equator,
  which faces the line of flight while the hole does not spin: the camera is 10 degrees above it at
  `cameraPitch` -80 (80 puts it below, the arch under the shadow)
  and `cameraYaw` 0 lays it level. A small hole is seen from far, as the picture is: at `blackHoleSize` 2.5
  the camera stands 92 Schwarzschild radii off, and `cameraZoom` 4, a longer lens, frames it; at Size 10 (23
  r_s) the near side spreads over the whole lower half and hides the underside's arc. A fall to `flowATo` 1.2 (just outside the innermost stable
  orbit, 1.15 radii) gathers the matter inward. `flowTraceHide` 0 lets the near side through, which shows
  the underside's whole picture and the photon ring behind it; `flowTraceDoppler` 0 makes the two sides
  alike.
- A flow comes and goes by its brightness on a track; the field is switched (`fieldEnabled` on a track) at
  a cut.
- A flow that ends inside the horizon lights the photon ring (`ringFeedEnabled`), shared round unevenly by `flowRingFlicker` (0 shares it evenly).
- With a second hole, `flowAPair`: a fall into the main hole, a ring round the second and a wide ring
  round both were seen on one frame.
- Matter falling in from every side in 3D is flows, never the field with a drift to refill it: the drift
  moves every particle one way, and a turning camera streaks it into parallel rain. Three flows tipped 0,
  60 and 120 degrees, each `Thick` 0.5 with `Bell` 1 and `Swirl` 0, falling from 4.5 radii (`Spread` 1.5) to
  0.9 with the field off, are a ball of strokes all pointing at the hole, lines of the scene a turn does
  not smear (`FALL` in `films/fourth_dimension_pop/clips/07_creature.js`); from 5.5 wide 3 the outer strokes
  still raked the frame's sides once the camera came in 2 to 3 radii. A camera that moves in through the ball
  of falling matter rakes it into rain again: at 2 to 3 radii in, pitch 32 to 40, light 0.8, grey streaks
  filled the frame; 1 radius in at pitch 26 with the light at 0.45 and `Trail` 0.25 keeps fine strokes. The band matters as much as the
  count: from 9 or 10 radii wide 6 or 7 the near matter carpets the flat or streaks the frame like a
  starburst at any count, so narrow the band to the part of the frame the shot is about, then sweep the
  count.
- A flow's colour is `flowAColor`, orange by default: set it for every flow a film shows.

What decides whether a field look shows:

- The flight comes at the camera out of the field's vanishing point, the middle of the frame where the hole
  usually stands, so the default streaks run away from the hole. A shot that says "falls in" lets gravity carry the motion
  (the ring, bent paths, the infall) or goes to 3D.
- A particle gives off the same light whatever its speed (`lightEnergy`), so a fast streak is faint and a
  slow look bright, and a far particle is a hairline (`particleSizeMin`) that gives off little: judge a look
  at full size.
- With `baseSpeed` 0 the hole uses the field up (knobs/black-hole.md, "Capture"), so the look thins over a long shot;
  judge it at the shot's last second. Every particle alike (`gravityReach` at its default, `depthFade` 0, `particleSizeMin` raised to
  `particleSize`, all three, at `gravityInertia` 0) keeps it full, and heaps the whole depth's fall into a bright band at the
  shadow's edge, on the Einstein ring with the lens on; any two of the three leave no band. Take every particle alike for a shot seen from afar, where the band reads as matter
  gathered at the hole; keep the defaults for a shot about what happens close to the shadow (frame
  dragging, the lens, a ring at a zoom), where the band would cover it.
- Before a 3D shot that follows a long `baseSpeed` 0 look, the field is one cloud at its far end: set
  `numParticles` to 500, its least, and back in two `set()`s a frame apart, while the picture is dark or
  empty, and it is made anew at every depth.
- A lopsided fall (a veil on one wall of the well, a disc with a gap) is a hole off the frame's centre fed
  from the side with more frame: `fieldAtHole` 1 feeds it from every side (knobs/particles.md).
- A hole given more mass along the film (`blackHoleSize` on a track) carries its ring with it.
- A camera that moves, the sheet's tilt and depth included, moves every particle on the screen, and a
  long trail draws that as rain. Shorten the trails for the move (`trailIntensity` 0.5); a switch of
  `threeD` that jumps the camera past `cameraCutTurn` starts them afresh by itself.

## On the sheet: matter in the equator

A sheet shows how space lies; the matter on it (knobs/space-grid.md, "Particles on the sheet") shows where it goes.
So a shot with a tilted sheet has its particles on the sheet, and its sentence says how they move: a disc
circling the throat, a stream draining down it, matter swinging in from every side. This is the one home of
the setup; the guide's recipe "Matter on the sheet" and knobs/space-grid.md point here.

The setup, framed as in `films/fourth_dimension/clips/02_well.js` and `03_ripple.js`, at `gridTilt` 66 with
`gridDepth` 2 to 4 and the hole at `blackHoleY` 0.6 to 0.78, and from above at `gridTilt` 0 with the hole
at 0.5:

- The surface: `gridSheet` 0.85, `gridRings` 40 with `gridSpokes` 24 and `gridCell` 4, the textbook's
  drawing; `gridSpan` 0.6 with `gridFade` 0.3 ends the sheet before its near side runs under the hole.
- The gate: `gridRide` 1 and `lensingEnabled` false (the lens bends the sky round the hole, not the sheet).
  The flight's knobs (`baseSpeed`, `gravityInertia`, `orbitalStrength` beyond its sign,
  `fieldAtHole`) do not move matter on the sheet.
- The disc reaches `gridRideReach` radii: 9 keeps it on a sheet of `gridSpan` 0.6 at `blackHoleSize` 8.
  `particleSize` and `particleSizeMin` both 2 and `depthFade` 0 draw every particle alike.
- **The count is the shot's, never this page's**: how many read as matter on the sheet depends on how much
  of the frame the well fills and how bright each stroke is. At 720p, `gridTilt` 66, `gridDepth` 2.4, 20000
  particles at `baseBrightness` 0.6 and `trailIntensity` 0.15 streak the flat part densely and hide the
  lines under it: sweep the count and `baseBrightness` at the shot's framing until the lines show through.
- The disc is born full at once; the stream into the throat needs Viscosity's seconds to form, so a
  `warmup` of 8 before a shot that opens on it. Orbits hold, so only `fieldViscosity` (or a `gridRideOrbit`
  below 1) brings matter to the throat, and the disc turns by `gravityStrength`'s clock: at 1 an orbit
  five radii out takes 11 s.
- The setup has 3D off (`threeD` false): `gridTilt` turns the camera at rest round the hole for the sheet
  and does nothing in 3D, where the 3D camera sees the sheet (below).

The motion is the sentence of the shot. Each row was seen in a tracer of the setup at `gridDepth` 2.4, from
the side at `gridTilt` 66 with `blackHoleY` 0.7 (rows 1 to 3 also with the sheet's lines off), and from above
at `gridTilt` 0 with the hole at 0.5:

| The matter | Law: cause -> stroke | Settings | Grown, warm-up | From the side | From above |
|---|---|---|---|---|---|
| circles, a disc on the sheet | Born on circular orbits, wound in slowly by Viscosity -> strokes round the hole, faster inward | `gridRideOrbit` 1, `fieldViscosity` 0.01 | 8 s | The flat part streaked round, bright on its far half and faint on its near one (seen again with 3D off on 2026-12-08), the disc's inner edge a ring at the throat's mouth (the last stable orbit), the wall below it nearly bare | Rings of streaks round the shadow, closest at the throat |
| drains into the throat | Viscosity takes angular momentum faster, so more matter crosses the last stable orbit and plunges -> matter crowding at the mouth and a stream over its rim | `fieldViscosity` 0.2 (0.15 a thinner one) | 8 s | The mouth lit bright, a stream pouring over its rim on the side coming toward the camera and fading down the wall | |
| swings in from every side | Born slower than circular, every particle falls in on an ellipse -> strokes crossing the disc and pouring into the throat | `gridRideOrbit` 0.4 | 5 s | Streaks cut across the disc and pour into the throat over its whole near side, fading down the wall | |
| lines the wall from mouth to hole | A flow told to fall, laid on the sheet: its path runs down the surface -> strokes down the wall, wound by its swirl | `fieldEnabled` false, `gridTilt` 66, `gridDepth` 2.8, `blackHoleY` 0.7, `flowA` 1.5, `flowACount` 9000, `flowAFrom` 9, `flowATo` 0.8, `flowASpread` 6, `flowASwirl` 0.7, `flowALife` 8, `flowATrail` 0.6, `flowASize` 1.2 | said, 0 | The wall lined from the mouth to the hole, all the way round, turning as it goes | |
| rings the mouth of the well | A flow told to circle at 4 radii, laid on the sheet -> strokes round the mouth | with the row above, `flowB` 1.5, `flowBCount` 3000, `flowBFrom` and `flowBTo` 4, `flowBSpread` 1, `flowBSwirl` 1, `flowBLife` 10, `flowBTrail` 0.9 | said, 0 | A bright ring lying on the sheet round the mouth | |

The stream lies on one side of the mouth because matter near the last stable orbit is seen moving at half
the speed of light: at the default Doppler and Beaming its side coming toward the camera is bright and the
other nearly dark, and it fades down the wall as Redshift takes its light and Far Clock slows it (knobs/space-grid.md,
"Particles on the sheet"). A flow on the sheet needs `gridRide` 1 and `lensingEnabled` false and nothing
else of the setup: it is said, so it has no far end to come back from.

In 3D what each place of the camera shows of the sheet (the familiar view at `cameraPitch` -20 to -50,
the textbook's cut at -89, the far side at `cameraYaw` 180) is knobs/three-d.md, "The sheet seen by the
3D camera":

- `cameraPitch` -66 sees the sheet as `gridTilt` 66 does with 3D off, and the field from there too.
- The matter on the sheet is the same in 3D: it stands where the sheet lies (seen at `cameraYaw` 40,
  `cameraPitch` -42, `fieldViscosity` 0.15). A flow lines the well as with 3D off: `flowA` 1.5,
  `flowAFrom` 8, `flowATo` 1, `flowASpread` 6, `flowALife` 8, `flowASwirl` 0.4, `flowATrail` 0.6,
  `flowASize` 1.2 at `cameraPitch` -40 lines it from its mouth to the hole, all the way round, from the
  first frame (seen in a tracer at `gridDepth` 2.4). `flowACount` is the shot's: sweep it every second (5000,
  10000, 20000, 40000) at the shot's framing and take the count at which the wall reads lined without
  turning into a white sheet. A ring (`flowBFrom` and `flowBTo` 4, `flowBSpread` 1) lies round the mouth.

What keeps the picture on the sheet right:

- Matter down the throat fades in a gradient by itself, since a stroke the sheet stretches spreads its
  light along the wall. Give each particle its own light and width (`particleLightSpread`,
  `particleSizeSpread`) for a grain, and dim it near the hole (`gravityRedshift`).
- Dim the matter on the well (`flowA` 0.6) while something is read on its wall.
- For a shot about something beside the hole, the strokes in the well are few, thin and of the sheet's
  colour, so its rings show through them: fewer and thinner than in a shot about the well itself, with
  `colorPalette` near `gridColor` and `trailIntensity` 0.2. Sweep `numParticles` down from the well shot's
  own count (a half, a quarter) and `particleSize` with `particleSizeMin` (1.2 to 2) at the shot's
  framing, and take the frame where the rings read first and the strokes second.
- A drawing rides the sheet when the script lays it there by the sheet's own sums: `laySheet` in
  `films/fourth_dimension/clips/02_well.js` gives an axis, a line down the well's wall or a dot its place at every
  tilt, depth and place of the hole, so the camera can move while they stay on the surface.
