# The lens

The Ray Traced lens (`u_trace_camera`) is the one effect that works every pixel (`traceSweep`): the scene's one lens, seeing through the scene's one camera.

- **The camera is the scene's.** The hole stands as far away as the frame draws it: r_s is the shadow's flat radius over `SHADOW_RADII`, so the hole is that many focal lengths of r_s away along the camera's axis, farther by its direction's slant (`cameraAt` in `src/lib/lens_trace.ts`, in `advance`): 28.9 r_s round the default hole (Size 8%, 1920 × 1080, focal length half the long side), 7.7 at Size 30%, nearer as the camera moves in, never nearer than 2 (`CLOSEST_CAMERA`). Zoom is a longer lens and moves nothing.
- **Its picture is the camera's perspective, the sky's** (`skyRay`, `u_skyLens`). A pixel is measured from the hole on the plane square to the hole's direction (`seenFromHole`; `u_holeAhead`, `u_holeRight`, `u_holeDown`, once a frame): a direction theta from the hole lies F tan(theta) from it, so a hole off the middle is an ellipse, as a perspective camera draws a sphere. The shadow, its oval, the ring, the Horizon Grid, the traced disc and a planet or neutron star in the hole's stead are all measured there.
- **What stands at the hole shows the side it has along that direction**: its spin's axis, the grid, and the disc are handed in the frame whose axis runs from the camera through the hole (`spinsAtHoles`, `layTracedDisc`), so off the middle of the picture they turn by the angle they stand off it.
- That plane holds no direction 90 degrees or more from the hole, so the sweep takes a pixel's angle from the hole from its ray itself, 0 to pi, as a sine and cosine of lengths (`bodyAngle`); a ray bent as if it stood at 90 draws a kink across the sky.
- **The bent ray is read back through the same camera** (`cameraPoint`): its direction, at Lens Formed's share of the bend, is where the layers and the sky are read. A ray from 90 degrees or more off the camera's axis has no place on the picture: the layers read nothing there, and the stars, the nebula and the Lensed Grid are read along the ray itself (`lensBehind`, `bentRay` in `composite_sky.ts`), round the default hole within some 1.2 shadow radii of the shadow.
- **While a star system's bodies bend the sky** the layers are read there, and the sky where their turn then puts the ray (`SYSTEM_LENS_MAIN`): a new thing of the sky is read after it, one among the layers before it ([star_system.md](star_system.md), "The sky is seen bent by their mass").
- **The shadow is where a static camera there sees it**: F tan(asin(`SHADOW_RADII` u sqrt(1 - u))) at u = r_s over the camera's distance (`shadowSeen`), 1.4% under the projection of `SHADOW_RADII` r_s round the default hole. `composite.horizon` is that shadow, and `holeProjected` the projection, the hole's mass over its distance, which the Einstein rings go by.
- **In a growing space round a lone still hole the lens's camera moves with the growth** (a neutron star's too): r_s worked out from Size's shadow, its sky the growth's horizon (`comovingSweep`, `u_traceGrowth`), its shadow, ring and the field's images that camera's; [comoving_camera.md](comoving_camera.md) holds its laws and what it leaves. In a shrinking space it moves in with the space: within the growth's horizon a heavier hole's r_s, the same laws at a growth below 0; past it the sky alone, no shadow and no lens. A spin, a pair and a planet keep the static camera, the shadow `SHADOW_RADII` r_s of Size's r_s.
- **The Einstein ring is worked out, not set**: the inward ray that comes out straight behind the hole (`ringRatio`, in the seen shadow's radii), 3.34 round the default hole, 2.09 at Size 30%, 6.19 at Size 2%. `measure()` reports it (`lens.einstein`) with the camera's distance (`lens.camera`) and the seen shadow (`lens.shadow`); a film reads it as `einsteinRadius`. `lensingEnabled` is the lens's switch.
- **Each hole's lens is one text** (`tracedLook`): the sweep or the Kerr ray from the hole's own camera, its direction, side and spin handed in; round two holes the light is followed through both instead, off a table laid before the composite ([pair_light.md](pair_light.md)). Each hole's shadow and photon ring are one text too (`shadowEdgeOf`, `shadowBeside`, `ringLight` in `composite_bodies.ts`). The frame's exposure (`u_exposure`) scales the rings, the grids and the white hole as all other light.
- A spinning hole (`u_spin_a` above 0) takes the Kerr ray (`kerrRay`, or `kerrRayFrom` where the sines and cosines are at hand, in `src/lib/kerr_glsl.ts`; its reference `src/lib/kerr_trace.ts`); its shadow and ring follow the outline `updateShadowShape` works out when spin, tilt or the camera change.
- **Round a spin the lens's camera stands at rest**, the camera whose clock shifts all it sees ("A particle's light", `restWell`): its frame is the static observer's, u along d/dt, and every ray of a spinning hole leaves it by `kerrAim`, the lens's, the shadow's outline (`shadowCurve`), the Horizon Grid's, the traced disc's and the echo's.
- Against the observer who turns with space there the camera at rest moves against the spin at 2 a r sin(incl) / (Sigma sqrt(Delta)), 0.060 of light's speed 3 r_s off in the equator of spin 0.9 and 5.5e-4 at 28.9 r_s, and sees that motion's aberration of its sky, the shadow moved toward the side turning toward the camera: 3 r_s off in the equator of spin 0.9 its edge stands 26.2 degrees from the hole's direction on that side and 58.7 on the other, where the turning observer's stood at 23.0 and 60.4; 28.9 r_s off, 2.80 and 6.64 where it stood at 2.77 and 6.67. Nothing stays at rest inside the ergosphere, which reaches 1 r_s from the hole in the equator; the lens's camera never stands there, held 2 r_s off at the nearest (`CLOSEST_CAMERA`), where it moves at 0.17 of light's speed against that observer round spin 0.998. The scene's own camera, which nothing holds out of an ergosphere, takes the climb `LEAST_CLIMB` leaves there (`restWell`).
- The Horizon Grid (`u_horizonGrid_light`) follows the shadow's rays back to the horizon (`kerrHorizonFrom`, three rays a pixel there, for its lines' width).
- The horizon turns at Omega_H = a / (2 r+) per unit M of the hole's own time, which runs by the world's light (`holeTime` in `units.ts`; the second hole's by its own r_s). Horizon Pace is its multiple, 1 the real thing; its default is in the spec's comment.
- **Every angle of a ray's path is built on the lens's own series**: the sweep's roots (`traceRoots`, which the traced disc's `discRadii` takes too) and the Kerr ray take `kerrAtan`, `kerrSin` and `kerrCos` (`kerr_glsl.ts`), good to a float's last digits.
- The GPU's `asin`, `acos`, `atan`, `sin` and `cos` stay out of it: under Direct3D they are short polynomials good to 0.00007 (`asin(0)` is 0.0000675), and a card's `sin` and `cos` (some 1e-7) is 0.36% of the angle a ray just outside the shadow leaves at from 100 000 r_s. A near-equal difference (the ray's remaining fall) comes from an identity, never by subtracting.

Changes with it:

- `traceSweep` and `kerrRayFrom` are each written twice: a change to `traceSweep` in the shader goes into `traceSweep` of `lens_trace.ts`, one to `kerrRayFrom` into `kerr_trace.ts`, and the mirror rows `traceSweep` and `kerrRay` hold each pair (`pnpm test`). So are `comovingSweep` and `comovingTan` (`comovingSeen`), by rows of their names. The shader's roots and its ray's angle as a sine and cosine are the card's alone: `lens_trace.ts` takes the same roots from `2 asin(b_c / b)` in doubles.

Checked (`pnpm test`):

- `scripts/laws/rays.mjs`, the scene run on a stand-in for the graphics context: the camera `advance` hands the lens against the frame's distance, and the shadow against the edge the ray followed directly draws, within a pixel, at Size 30%, 8% (and the camera 6 radii nearer), 2% and 0.3%; `traceSweep` against the ray followed directly to a millionth.
- `scripts/laws/rays.mjs`, "In a growing space a ray round a still hole keeps the path the Ray Traced lens sweeps": Kottler's null geodesic followed directly, every term of the growth in it, against `traceSweep` of its nearest point, at the growth Expansion 1.2 and 10 give the default hole and at `GROWN_MOST`, within 1e-6 (5.5e-8 at most).
- `scripts/laws/kerr.mjs`: the Kerr ray against Kerr's own stepped in Mino time to a millionth of a radian (ten rays round spin 0.9, two within 1% of the shadow's edge), the camera's frame built there from the metric's components (`kerrSky`); and from the camera at rest 3 and 29 r_s off in the equator of spin 0.9, eight rays each from 1.02 of the shadow's edge out and facing away, within 2.7e-8 radians (the bar 1e-4, where the turning observer's sky stood 0.033 to 0.25 radians off at 3 r_s and 4.4e-4 to 8.4e-3 at 29); at spin 0 the outline is a circle of sqrt(27) / 2 r_s. A ray through the spin's axis has lambda 0, held a millionth off it (`ELL_FLOOR`), which leaves its direction within 1e-4 radians.
- The shader's own texts, read in Node (`scripts/mirrors/glsl_run.mjs`) in a card's 32-bit floats, and on the machine's card (`node scripts/lab.mjs mirrors`), say what their twins say: the sweep for a camera 2 to 100 000 r_s away, the Kerr ray, and the traced disc's crossings, each within its mirror row's bound.

## The hole's lens has knobs

Einstein Radius, Falloff and Twist change what is seen as the sky through the main hole's lens, never matter (`src/lib/hole_lens.ts`, whose head gives each one's law).

- The ray is followed by the one text the hole has (`tracedLook`): the knobs choose the camera it is followed from and the share of its bend before it (`holeLensAim`, `holeLensAngle`), and carry its way out back to the scene's camera after it (`holeLensBack`).
- Matter's images, the traced disc, the horizon's grid and a struck hole's bend keep the hole's own camera and mass (`einsteinMass`). With a second hole the three do nothing: its light is followed round both.
- In a growing space the camera sought is a static one.

Checked (`pnpm test`): `scripts/laws/rays.mjs`, the ring Einstein Radius asks for against the ray followed directly from the lens's own camera, at the same shadow.

Gated: `u_holeLens_ring` 0, at nature's values.

## The Free Lens

A mass that is not drawn stands before the whole picture and bends it (`src/lib/free_lens.ts`, whose head gives its equation): where a pixel looks is turned once, in `SEEN_MAIN`, before a camera's motion and a hole's lens, so all the composite reads is seen through it.

- It stands on the screen, in shares of the frame, with no depth and no mass in the scene: the camera's zoom does not magnify it, and matter does not feel it.
- `SEEN_MAIN` is the pair's pass's too, which follows a pair's rays from where the pixel looks through the lens; each program that reads it is sent `sendFreeLens`.

Changes with it: a new pass that finds a pixel's way by `SEEN_MAIN` declares `FREE_LENS_ROWS` and sends them. What is drawn over the composite (the sheet, its marks, the photons) is not bent.

Checked (`pnpm test`): `scripts/laws/rays.mjs`, the lens's text read in Node: its ring, its two images and its cross.

Gated: `u_freeLens_share` 0.

## How a lens joins

Light passes the lenses in one order, each a stage of the composite that takes where the light is seen and gives where it comes from:

1. the screen's, `SEEN_MAIN`: the Free Lens, then the camera's motion and wave. It turns the pixel, so all that is read after it goes through it.
2. the hole's, `LENS_MAIN`: the ray followed past the hole or the pair, with its knobs. It gives the sky's way and leaves the pixel to what stands in front.
3. the sky's, `SYSTEM_LENS_MAIN`: the bodies of a star system, for the sky alone.

A new lens is a module of its own that joins one stage:

- its uniforms are a table, `<NAME>_ROWS`, one component of which is 0 while it is off, and its call stands under that one;
- its GLSL is functions of their arguments; uniforms are read in the one that joins the stage, or at the call. A shape two lenses share (a turn, a thin lens's equation) stands in `src/lib/lens_shape.ts`;
- `lay<Name>` works its numbers out of the settings where they need the scene, and `send<Name>` is the one place that sends its rows, called for every program that declares them;
- its settings are knobs of one category, each 1 or 0 at nature's, and a law of `scripts/laws/rays.mjs` reads its text for the ring it promises.

To draw several of one kind, its thin lens is summed over an array in its own function: the bend of each is taken at the point the pixel is at, not after the one before.

## The White Hole

The White Hole (`u_whiteHole`, its colour `u_whiteColor`) lights the shadow instead of blacking it.

- The composite's shadow block multiplies the colour by `besideHole` (0 inside the shadow) and adds the surface's light where it is 0, weighted by the second hole's shadow (`besideCompanion`) and darkened by the horizon grid's lines (`gridShade`, the same `horizonLines` as a black hole's grid, lensed the same way). The surface is the show's (`whiteHoleLight`, `composite_show.ts`): the grid's own light, a law's, gives way by the share the renderer hands it as a number of its own (`u_horizonGrowth_given`, White Hole), and reads no uniform of the show.
- At 0 the shadow stays black; the shadow's edge, the lens and the photon ring do not change with it.
- The surface is the shadow itself, so it needs one (`horizon` above 0), and the field's laws are untouched: a white hole's matter is a flow told to leave (knobs.md, section 4).

Gated: the comoving camera's sweep and images while `u_traceGrowth_growth` and `s_lensGrowth` are above 0 (a growing space round a lone still hole); the Kerr ray while the hole spins and the lens bends.
