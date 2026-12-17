# The camera that moves with the growth

In a growing space round a lone still hole the frame's camera moves with the growth (McVittie's comoving observer,
dR / dtau = H R), worked out in `src/lib/lens_trace.ts` and held by laws (its unrun checks: F41 under "Not run" in
`docs/physics_plan.md`), a neutron star in the hole's stead too; in a shrinking space it moves in with the space (below). A
spin, a pair and a planet keep the static camera (`docs/scene/lens.md`): `comovingAt` in `advance` says which scenes
take it, read before a task of it.

## Its rays, sky and shadow

- `comovingRay`, `comovingSweep`, `comovingShadow`, `comovingCamera`, `comovingRing`: its rays, its sky at the
  growth's horizon, its shadow, r_s from Size's shadow and its Einstein ring.
- **In the frame** (`advance`): r_s from the shadow Size draws seen from the pivot's distance, "lighter" of Size's
  (0.523, 0.306, 0.117 and 0.0103 at Expansion 1.2, 3, 10 and 128 round the default hole), so the step's mass
  (`holeMass`, `s_lensMass`), its growth (H r_s / c of that r_s) and what the hole takes are that hole's, and the
  field grows at Expansion: `GROWN_MOST` holds precision alone there. The lens's camera stands where the scene's does,
  as many of the lighter r_s off.
- **The composite's lens** sweeps each pixel's ray by `comovingSweep`'s card text (`composite_lens.ts`): over the
  roots of the path of b', Carlson's R_F from the camera and from the horizon, the ray's fall left there from the
  orbit's equation, (u2 - h)(h - u1)(u3 - h) = (E / L)^2; below the photon sphere's b' four Gauss-Legendre points.
- **The field's images** (`imageShift` of `behind_glsl.ts`): the static ray of the image's b, solved in the lighter
  hole's r_s (`imageMass`), seen where the comoving camera sees that path (`comovingTan`, `comovingSeen`'s closed form
  and its slope by b). A path past the comoving camera's cone, g b' at or past 1 (past asin(s / (g D)) of the hole once
  the camera stands past the growth's horizon), carries none of its light. The lines' images (the orbiting stars'
  traces, the flows) take the same camera, the step's lensMass and lensGrowth sent as `u_sideLens` (`sideCamera` of
  `line_shaders.ts`).
- **Each image's area** is the static map's times `imageSpread`, sqrt(1 - (g b)^2): the map takes the body across its
  ray in Schwarzschild's observer's lengths, and Kottler's observer at rest there sees the ray at sin = b sqrt(f) / R
  with Kottler's own b, so the body spans that share of it; the lines' widths take it too. Without it a far body was
  drawn up to 37% larger than FLRW's at Expansion -1, 7% at 10 (laws of `scripts/laws/rays.mjs`).
- **The traced disc, the Horizon Grid and a ringing hole's bend** follow each pixel's path as the static camera's of
  the direction the path leaves the camera at, `comovingStill` (`composite_lens.ts`): s sin(theta), g D + s cos(theta);
  the grid seen from the comoving camera (`u_horizonGrowth`).
- **Its climb** (`cameraClimb` in `advance`): its own clock against the step's far clock, `shellPace` of its distance
  in the lighter hole's r_s, so all it sees comes in 1 / pace bluer, whichever way it comes; the Doppler of its carry
  against the static frame is the light's stretch over its way (docs/scene/flight.md, "The light is stretched", `stretched`), which no term of the
  direction joins. A body carried with the growth climbs by its comoving frame's pace too (`step_space_light.ts`), so
  one carried beside the camera is seen unshifted.
- **The orbiting stars** circle the lighter hole the step pulls with: their mass, well, lift and push are its.
- **The blast's echo** (`docs/scene/echo_hole.md`, `echoGrain` and `echoLine` of `blast_echo.ts`): each pixel's ray to the
  dust is the path of the static direction this camera's carries to, its light's time and the blast's radial light's
  McVittie's, the carry of the camera's own line back to where it saw the blast's light added, and the delay handed
  as the step's far clock's run along that line. A pair keeps the static camera, so its echoes, still or moving, are
  the static camera's. Its fades (the front's and the echo's strength, the glow's fall with distance) take the grain's
  distance where the blast's light lit it (`echoLit`): dust carried with the growth was lit nearer, where
  its comoving line met the blast's radial light, found by three secant steps from the time since the front passed
  (dustLit, read from the far clock's run along the camera's line by one secant through `echoCarried`). A
  simplification with its three facts over `echoLit`: the pixel's ray taken the same when the front passed as now.
- **A neutron star in the hole's stead** (`docs/scene/neutron_star.md`): Size is the shadow its mass would cast and Star
  Surface its rim in that lighter hole's shadow radii, so it lies as deep in its well whatever the growth, and the step
  takes matter at that surface. Its face (`neutronPlace`) sees each pixel's path as the comoving camera does: at tan t
  on the picture the static camera's sine t / sqrt(t^2 + (1 + carry sqrt(1 + t^2))^2), carry = g D / s
  (`u_neutronCamera_carry`), over the static sine of the rim's path (`u_neutronCamera_sine`), the rim where
  `comovingSeen` carries that sine. The surface stands at rest in Kottler's well: its heat is seen from the far clock
  by sqrt(`holeWell`) of its depth, and its light leaves at the sine x sqrt((w - (H R / c)^2) / (w - (H R / c)^2
  x^2)), w = 1 - r_s / R, x the path's b' over the rim's (`u_neutronBend_growth`), x at no growth.
- **Each image's place** is where the place stood when its light left, by McVittie's clock (`step_retarded.ts`):
  - its light's time, `mcVittieTime` of `LIGHT_TIME_GLSL` (`comovingLightTime` of `light_time.ts` its law): along the
    light's way dt / dR = 1 / (s S (e s +- g R S)), + out and - in, e = sqrt(1 - (g b')^2); (e s u - g S)(e s u + g S)
    = u^2 f, so e times it is Schwarzschild's less g / (u^2 s^2 (e s u +- g S)), with no 1 / S where the ray
    turns: t = (T - K+ of the legs out + K- of the legs in) / e, T Schwarzschild's off the light time's table, each K
    at eight Gauss-Legendre points in ln(u / (1 - u)), a leg that ends at the ray's nearest point in the square root
    of its distance from it. Light moves in only within the growth's horizon; a path no light of the camera's runs
    gives 10 000 r_s / c (`MCVITTIE_LOST`), and the solve moves back along the place's line;
  - the slice: the step keeps each place on its far clock's slice of the frame's end, which stands `sliceLead` later by
    McVittie's clock than the camera's moment there (`lens_trace.ts`, its card twin in `step_retarded.ts`): the far clock
    is e t + k(R) on McVittie's t, so the lead is the integral from the place to the camera of g R / (s f) within the
    turnaround radius, Kottler's static time there, and (s^2 - e^2) / (e s (e g R + s sqrt(e^2 - f))) past it, the
    free fall's from there at rest, e = sqrt(1 - 3 / (2 R_t)); the place is taken back by its light's time and that
    lead (`sliceFrames`), and the line's reach is its horizon's less the lead;
  - the place's past, `pastPlace`: its own move beside the growth's carry (H pace R a frame of the step's far clock,
    `comoving` of `step_expansion.ts`) to the line's third order, over s sqrt(1 - r_s / R) / pace frames of that
    clock, then carried back along McVittie's comoving line by the delay (`comovingPast`), its reach where that line
    leaves the hole's horizon (`growthReach`). A simplification with its three facts over `pastPlace`: the own move
    to third order, carried back whole, where the past is not stepped;
  - the stepped past (`step_past.ts`): where `seeLine` (`step_seen.ts`) opens it (within 6 r_s, past half the line's
    reach, the line's next term half a pixel) the body's geodesic is stepped back as the step steps it: within the
    turnaround radius the static frame, the pull less H^2 r; past it McVittie's comoving pull, the frame's clock, the
    move as the scene sees it, Hubble's drag and the carry along the comoving line, half before and half after each
    piece; handed over where it crosses that radius. The pieces run on the far clock, the delay on McVittie's: a place
    s of McVittie's before the camera's moment is e (s + `sliceFrames`) of the far clock's before the frame's end, e =
    sqrt(lift / turn), the lead read where the place stands: the cursor reads it again where it reached its goal,
    five times at most, and steps on; a piece takes no more than a tenth of 1 / H. McVittie's pieces stand in
    `step_mcvittie.ts`;
  - the camera's moment a frame before (`cameraSpan`): span / e of McVittie's clock earlier, the far clock's slice
    at the camera's distance, which the scene holds; the stroke's start takes it, so a body's start stands where its
    stroke of the frame before ended;
  - a place past the cone, its light time `MCVITTIE_LOST`, enters no secant (`pastCone`): the solve goes halfway on
    toward the line's reach, and from a found time beside a lost one by its own time or no nearer the lost one than
    halfway; a solve that ends past the cone, or at its line's reach, keeps its time and no b, so the next frame's
    starts there and goes on;
  - the solve brackets its root and closes on it by false position (Illinois, `bracketRound`), eight rounds in a
    shrinking space and for an unseeded image, four from a seed in a growing one, halving toward a lost place, and
    ends at the place nearest its root, whose b seeds the next frame; the mirror row `retardedDelay` holds every
    root within 1% of the law's;
  - a secant there ended a shrinking space's strokes up to 900 frames off a root, left a growing space's newborn up to
    20% of its time off, and, one round from a seed that took the frame before's end for a root, 93% of the strokes at
    Expansion 0.3 a third to all of their time off;
  - an image whose solve met no root is not drawn that frame (`imagePastCone`, `seenStroke`): one that ends past the
    cone, at its line's reach or on a step toward the cone's edge; there the next frame's solve starts afresh.
    Drawn, such images took the 7 000 to 100 000 frames the solve was held at, and a shrinking space blued them past
    what a float holds (Expansion -0.1 to -1);
  - one whose bracket's nearest place's light time is not its own within a quarter of the frame's span and half a
    percent: light that never reaches the camera (`comovingLightTime`'s horizon).

## It sees a place carried with the growth where the place stood when its light left

- `comovingImage`: the ray of its sky whose light passed where the place's comoving line stood when the light left
  it, the primary and the second image.
- The line is McVittie's comoving observer, dR / dt = g R s by McVittie's cosmic time t, whose clock it carries, so
  artanh(s) moves by g t / 2 (`comovingPast`); the place is named by where it stands on McVittie's slice of the
  camera's moment.
- The ray's path is Schwarzschild's of b' (`comovingRay`), and its light's McVittie time along it dt / dsigma = 1 /
  (u^2 b'^2 s (e s + g u' / u)), e = E / L, sigma the angle swept back from the camera (`comovingBack`): in
  McVittie's coordinates, -f dt^2 - 2 g R / s dt dR + dR^2 / s^2 + R^2 dphi^2, Kottler's E and L are held, and the
  time is finite through the growth's horizon.
- Past the growth's horizon light moves only away from the hole, so a camera standing past it sees each place where
  it stood nearer the hole. Round the default hole at Expansion 3, with r_s from the shadow, a place 20 r_s off and
  90 degrees round is seen 226.0 px from the hole's centre: its light left 6.2 r_s from the hole, 52.1 r_s / c
  before. The same place at rest would be seen 829.4 px off.
- A place whose comoving line, taken back, leaves the hole's horizon later than its light would have had to leave
  sends the camera no light: at Expansion 128 every place 26 r_s off or nearer.

## In a shrinking space

McVittie's comoving observer stands there too, and the frame takes it. McVittie's metric at a steady H
below 0 is Kottler's sliced the other way in time, the observer moving in at dR / dtau = H R; a ray's E, L and path
keep through the turn, so within the growth's horizon (`growthHorizon` of |g|) the same laws with g below 0: it sees
the ray of b' where `comovingRay` carries the static camera's direction, a boost toward the hole that shows the shadow
smaller, every ray's E above 0 and its sky at the growth's horizon past the hole (`comovingSweep`, the composite's
too), its shadow, ring and the field's images (`comovingShadow`, `comovingRing`, `comovingTan`). The boost draws the
picture in toward the hole, so a place the straight line puts past the frame's edge is seen inside it: a stroke is cut
to the picture where the rays put it (`seenStroke`, `stroke`). Cut where the straight line put it, the field stood in
a rectangle 0.46 of the frame at Expansion -1, with straight edges. Size's shadow asks a
heavier hole: along k above 1 the camera stands nearer, 1 / (k u0) of its r_s off, toward a horizon, u0^2 (1 - k u0) =
g0^2, and no nearer than `CLOSEST_CAMERA`; the shadow it sees grows to a largest and, where that horizon is the
growth's, shrinks to nothing on it, the boost toward the hole reaching light's speed. `comovingCamera` finds the largest
by golden sections and halves k below it for Size's shadow; past Expansion -1.01 round the default hole even the
largest is smaller than Size's (15.5 px against 85.2 at -1.2), and the camera takes the hole that shows it
largest, the picture as near Size's as nature lets it be, without a jump. So `lighter` is above 1 and the growth stays
under sqrt(4 / 27). The field's light time is McVittie's with g below 0, each leg's K of its sign, and past the growth's
horizon light moves only in, so none leaves a place there moving out (`mcVittieTime`, `comovingLightTime`); the
step's far clock is the growing one's with time turned, so its slice leads the other way (`sliceLead` of |g|, less);
a place's comoving line taken back moves out and leaves no horizon (`comovingPast`; the solve's reach four of the
growth's times, `growthReach`); `comovingImage` takes it so.
Past the horizon the shrinking space is the past region, where everything moves in: no light that has passed the hole
reaches the camera, which sees the sky alone (`skyOnly` in `advance`, `pastHorizon`): no shadow, no lens, the sky in
its own direction, and the field's images straight, as with no hole in front of the camera. That is a simplification
with its three facts over `comovingAt` in `scene.ts`: it leaves out the hole's bend of the light that comes in from
farther out and the loss of all light from places nearer the hole than the camera. `GROWN_MOST`'s hold stays there alone.
The blast's echo takes the same camera (`grownEcho` takes the growth of either sign, `docs/scene/echo_hole.md`):
each pixel's ray leaves the camera at the static direction `comovingRay` carries it to, past a quarter turn from the
hole for some, a ray that left the camera outward, its light come in from farther (one leg, in); each leg's K of its
sign; no grain past the growth's horizon lit, since the blast's light, moving out, never gets there; the camera saw the
blast's own light where its line stood then, farther out, so the carry is below 0 (`echoLine` walks the line out to
the growth's horizon); the fades take the grain where the blast's light met its line on its way in (`echoLit`); and the
frame's bound on the farthest grain's delay adds how much the radial light slows toward that horizon (`echoOutward`).
A camera past the horizon sees no echo and no flare on the dust (`layEcho`): neither the blast's light nor its dust's
gets to the past region.

## Checked

`scripts/laws/rays.mjs` (`pnpm test`):

- "A camera that moves with the growth ...": its rays, sky, shadow and a body at rest against Kottler's null
  geodesic followed from McVittie's comoving observer, at Expansion 1.2 to 128.
- "... sees a place carried with the growth where the light it sent from where it stood arrives": `comovingImage`
  against light followed finely in McVittie's own isotropic coordinates, where such a place stands still
  (Hamilton's equations of the null geodesic, nothing of `lens_trace.ts`). At Expansion 3 round the default hole
  the camera stands 94.4 r_s off and the growth's horizon 42.0: places 50.4 and 141.7 r_s off at 30, 90 and 150
  degrees, by both images, within 7.3e-8 px (the bar half a pixel).
- Every one holding (the mirror rows on the card too): "The light of an image takes by McVittie's clock
  ...", `comovingLightTime` against `comovingBack`'s time stepped along the ray at Expansion 1.2, 3 and 10, within
  0.05 r_s / c; "The step draws a place carried with the growth where comovingImage sees it", the step's chain in
  doubles (that light time, `comovingPast`, the static path's b' seen by `comovingSeen`) against `comovingImage` at
  Expansion 3 and 10, within half a pixel, the place on the step's slice; "The camera that moves with the growth
  climbs by its own clock against the far one" (`scripts/laws/light.mjs`); "In a growing space the orbiting stars
  circle the comoving camera's lighter hole" (`scripts/laws/stars.mjs`); "A camera that moves with the growth sees a
  grain of the blast's dust lit when the blast's light gets there" (the card's `echoGrain` against the ray
  `comovingBack` follows to the sheet, the radial light by McVittie's clock summed finely and the far clock e (t +
  `sliceLead`) along the camera's line, at Expansion 1.2, 3 and 10, and `echoLine` against the same); "A camera that
  moves with the growth sees a
  neutron star's face where its rays followed directly meet the surface" (the card's `neutronPlace` against Kottler's
  null geodesic from the comoving observer, and the sine its light leaves at against the observer at rest on the
  surface, at Expansion 1.2, 10 and 128) and "In a growing space a neutron star in the hole's stead is seen from the
  camera that moves with the growth" (`scripts/laws/bodies.mjs`, what `advance` hands); the mirror rows
  `comovingPast`, `mcVittieTime` and `sliceLead`; "A camera that moves in with a shrinking space sees a still hole's shadow where
  its rays followed directly fall in" (`scripts/laws/rays.mjs`: at Expansion -0.6 round the default hole the
  shadow Size draws from a heavier hole's r_s, at -1.2 the largest any hole the camera can stand beside shows, and each ray's sky against Kottler's null geodesic followed directly, and
  at -3 the camera past the growth's horizon with no shadow). Nothing checks the stepped past under the growth, the
  camera's span, the solve past the cone, the echo's fades, the shrinking space's images or its echo.
- F41's simplifications, its yes of 14.12.2026, each with its three facts over its code: the own move to third order where the past is not stepped (`pastPlace`), the straight images
  past a shrinking space's horizon (`comovingAt`), a neutron star's surface past the growth's horizon drawn dark, its
  light leaving at sine 0 (`holeWell` 0, over `surfaceGrown` in `scene.ts`), the echo's fades read off the pixel's ray
  as it is now (`echoLit`).
