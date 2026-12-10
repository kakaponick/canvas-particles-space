# A planet in the hole's stead

A body of the scene, not a shape over the frame. With Planet (`planet`) above 0 the composite pass draws a ball at the hole (`planetBody`, gated by `u_planet_light`), after the lens, the shadows and the rings and before the front layers, so it hides what is behind it and what stands in front in 3D is laid over it.

Checked:

- It costs the default scene nothing measurable: one gated call in the pass (bench: within noise of master).

Its laws:

## Its own mass, the hole's unit

The shadow is still there under it, so Black Hole Size stays the unit of every place and radius; the planet is Planet Surface of those radii (`planetAt` in `advance`) and Planet Mass of the hole's mass (`bodyMass` in `src/lib/hole_stead.ts`, which holds this arithmetic: 1 for a hole and for a neutron star), which its pull, its lens and its well go by. At 0 it bends nothing and pulls nothing, which is what a planet beside a hole its size does.

- **The pull.** The step is handed the share (`s_holeMass`, held above `LEAST_MASS`, a floor against a division), and the main body's laws take the radius of the shadow a hole that heavy casts (`heavy` in `stepSpace` and `orbitBirth`; the sheet's pull, the gas's turn and the magnetic field's the same way): Newton's pull with relativity's term, the far camera's clock, the turn of space. The speed of light stays the world's (`lightIn`) and a second hole keeps its own pull.
- **The light.** The climb out of the well (`climbed`) and a disc's heat (`discHeat`) take `heavy` too (`s_holeMass` in `stepSheet`, whose unit is the hole's radius): near a lighter planet the field keeps more of its light and reddens less, nothing at 0, and matter in orbit has the heat of a disc round that mass, in doublings of that disc's own hottest ring, which lies at 49/36 of its last stable orbit, deep inside a planet. So round a light planet a disc is cool and dim at the surface, and with no mass it is black: gas that falls into no well turns nothing into heat.
- **The stars and the flows.** `stepOrbiters` takes the share (`mass`): the pull, the clock, the light a star keeps, the spin's field as its square, and a star is made at the speed its orbit has round that mass, slower by the share's root. A flow under Gravity Pace turns by it.
- **The lens.** The Ray Traced lens follows the rays of that mass through the same camera: `u_trace_camera` is the camera's distance in the body's own Schwarzschild radii (`lensU`) and the scale stays the hole's. The Einstein radius, which the absorption and the front's reach go by, is the ring those rays draw (`massEinstein`), narrower by the share's root from far away; at 0 there is no lens. The hole's own ring goes on giving the lens its length, so a second hole keeps its lens.
- **The image and the grid.** Ray Image moves matter by the share of what the hole's would (the weak field's law, exact at 0 and at 1), and the Lensed Grid's own pull goes by the share.
- **The well.** The sheet is laid with Well Width times the share (`wellWidth`, held above `LEAST_WELL`): the well of a hole that many times smaller, which is the well of that mass in slowed time and in curved space alike, its depth at its own throat kept; the planet's surface and its body are told in that throat's radii.
- Its surface takes what reaches it, as a horizon does (`captureReach`: the field's capture and the orbiting stars'), and the sheet takes it as a star's surface (`wellStar`), cuts what lies inside it (`u_body` in the grid vertex shader, `outsideThroats`) and clears round its rim (`drawnAtHole` in the renderer); the sheet nearer its camera than the planet's middle passes in front of it (`sheetFront`).

Changes with it:

- A new thing that clears round the main shadow clears round `drawnAtHole`.
- A new law of the main body that goes by its mass takes `heavy` in the step and `bodyMass` in `advance`; `s_holeRadius` and `horizon` are the unit of length.
- Still the hole's under a lighter planet: the photon ring (hidden under it), the traced disc (drawn only at the whole mass, since its radii and its map are the hole's), the planet's own face, drawn unbent, and the light on the sheet and Sheet Marks, which were not looked at.
- Ray Image's share is one number for both holes: beside a second hole it stays whole, and a lighter planet's matter is then moved as a hole's would be. The list of bodies (G2 of `docs/physics_plan.md`) gives each its own.

Checked:

- `pnpm test` (`scripts/laws/bodies.mjs`, the scene run in Node by `stand_in.mjs`): at Planet Mass 0 `advance` hands the composite an Einstein radius of 0, which gates its lens, no camera for the rays, no pull of the Lensed Grid and no Ray Image; at 1 the same numbers as for a hole.
- At Planet Mass 0.5, 0.25 and 0.04 the camera handed is that share of the hole's, and the ray aimed at the ring handed comes out straight behind the planet to 6e-8 radians; from 1000 r_s the ring is the hole's by the share's root to 1.3%. A ray 50 r_s from a quarter of the mass is bent 0.244 as far as by the hole.
- The well's depth is the slowing of time by that mass to 2e-9 at five places, and under no mass 5e-5 of a hole's depth at its edge. Round a quarter of the mass a star keeps its orbit and takes 2.016 times as long over it; at no mass it flies straight to 1e-11 r_s.
- On the card (`lab.mjs step --records`): two particles in orbit 3 and 6 radii from a planet of a quarter of the mass write the shift a quarter of the mass's climb and disc heat give, -1.655155 and -2.348653 doublings, the law's to 3e-7 (the hole's would be -0.446 and -1.004). `step_pair.mjs same` against the step with the mass written as 1: the same bytes with no planet, at the defaults, at 200 000 particles and with all of them in orbit at Orbit Heat 1.
- Seen, the 3D camera straight on, the planet 1.5 radii across: at Planet Mass 1 the Lensed Grid bends round it and the field (Inertia 1) swirls into it; at 0 the grid stands straight behind it and the field flies straight past.

## It stands in the scene

`turnPlanet` (`src/lib/planet_turn.ts`) is a few numbers a frame: the planet's own turn (its map's place at the middle for the rest camera, its roll, Spin run up on the scene's clock), taken through the pose's turn (`composite.turn`) and the viewer's tilt into one turn from the camera to the map, the sun the other way, and the map's u at the place facing the camera.

## Its map is handed over

The scene reads no network: `public/maps/earth.jpg` is read by the page the first time a planet shows (`readPlanetMap` in `particle_canvas.tsx`) and by a film's render before its first frame, and given to `scene.setPlanetMap`, which keeps it for a rebuilt renderer.

- The pass reads it in uniform control flow, twice, the longitude cut once on the far meridian and once on the near and each read blended out at its cut, since GLSL ES 1.00 under WebGL2 has neither derivatives nor `textureGrad` and a read across a cut takes the smallest level (a dark line from a pole to the rim).

Reads:

- Unit 13, mipmapped, wrapping in longitude.
