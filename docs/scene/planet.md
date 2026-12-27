# A planet in the hole's stead

A body of the scene, not a shape over the frame. With Planet (`planet`) above 0 the composite draws a ball at the hole (`planetBody` of `composite_planet.ts`, a show module beside `planet_turn.ts` that declares its own uniforms, gated by `u_planet_light`) after the lens, shadows and rings and before the front layers, so it hides what is behind it and what stands in front is laid over it.

Gated: one gated call in the pass, nothing measurable at the defaults.

## Its own mass, the hole's unit

The shadow stays under it, so Black Hole Size stays the unit of every place and radius: the planet is Planet Surface of those radii (`planetAt` in `advance`) and Planet Mass of the hole's mass (`bodyMass` in `src/lib/hole_stead.ts`: 1 for a hole or a neutron star), which its pull, lens and well go by. At 0 it bends and pulls nothing, as a planet beside a hole its size does.

- **The pull.** The step takes the share (`s_holeMass`, above `LEAST_MASS`), and the main body's laws take the shadow radius of a hole that heavy (`heavy` in `stepSpace` and `orbitBirth`; the sheet's pull and the gas's turn alike). Light's speed stays the world's (`lightIn`); a second hole keeps its own pull.
- **The light.** The climb (`climbed`) and a disc's heat (`discHeat`) take `heavy` too: near a lighter planet the field reddens less, and matter in orbit has the heat of a disc round that mass, whose hottest ring (49/36 of its last stable orbit) lies deep inside the planet. So round a light planet a disc is cool and dim, and with no mass black.
- **The stars and the flows.** `stepOrbiters` takes the share (`mass`) for pull, clock, kept light and the spin's field (as its square); a star is made at its orbit's speed round that mass. A flow under Gravity Pace turns by it.
- **The lens.** The Ray Traced lens follows that mass's rays through the same camera: `u_trace_camera` is the camera's distance in the body's own r_s (`lensU`), the scale stays the hole's. The Einstein radius, which absorption and the front's reach go by, is those rays' ring (`massEinstein`); at 0 there is no lens. The hole's own ring still gives the lens its length, so a second hole keeps its lens.
- **The image and the grid.** Ray Image moves matter by the share of what the hole's would (the weak field's law, exact at 0 and 1), and the Lensed Grid's pull goes by the share.
- **The well.** The sheet is laid with Well Width times the share (`wellWidth`, above `LEAST_WELL`): the well of a hole that many times smaller, in slowed time and curved space alike; the planet's surface and body are told in that throat's radii.
- Its surface takes what reaches it, as a horizon does (`captureReach`), and the sheet takes it as a star's surface (`wellStar`), cuts what lies inside (`u_body`, `outsideThroats`) and clears round its rim (`drawnAtHole`); the sheet nearer its camera than the planet's middle passes in front (`sheetFront`).

Changes with it:

- The Earth ([earth.md](earth.md)) stands in the same stead by its own size and share (`layStead`), with no shadow drawn under it.
- A new thing that clears round the main shadow clears round `drawnAtHole`.
- A new law of the main body that goes by its mass takes `heavy` in the step and `bodyMass` in `advance`; `s_holeRadius` and `horizon` are the unit of length.
- Still the hole's under a lighter planet: the photon ring (hidden under it), the traced disc (drawn at the whole mass only), the planet's face (drawn unbent), and the light on the sheet and Sheet Marks.
- Ray Image's share is one number for both holes, so beside a second hole it stays whole.

Checked:

- `pnpm test` (`scripts/laws/bodies.mjs`): at Planet Mass 0 no lens, no rays' camera, no grid pull and no Ray Image; at 1 a hole's numbers; at 0.5, 0.25 and 0.04 the camera, the ring (by the ray followed directly), the well's depth and a star's orbit go by the share.
- On the card (`lab.mjs step --records`): a quarter mass's climb and disc heat to 3e-7; `step_pair.mjs same` against the mass written as 1 writes the same bytes with no planet.

## It stands in the scene

`turnPlanet` (`src/lib/planet_turn.ts`) is a few numbers a frame: the planet's own turn (its map's place at the middle for the rest camera, its roll, Spin run up on the scene's clock) through the turn onto the line from the camera to it (`composite.holeTurn`), so aside of the middle it shows the side it has toward the camera, and the viewer's tilt into one turn from camera to map, the sun the other way, and the map's u facing the camera.

## Its map is handed over

The scene reads no network: the page reads `public/maps/earth.jpg` the first time a planet shows (`readPlanetMap` in `particle_canvas.tsx`), a film's render before its first frame, and each gives it to `scene.setPlanetMap`, which keeps it for a rebuilt renderer.

- The pass reads it twice in uniform control flow, the longitude cut once on the far meridian and once on the near, each read blended out at its cut: GLSL ES 1.00 under WebGL2 has no derivatives nor `textureGrad`, and a read across a cut takes the smallest level (a dark pole-to-rim line).

Reads:

- Unit 13, mipmapped, wrapping in longitude.
