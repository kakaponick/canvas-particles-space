# D. One world: one light, one camera, one clock

A hole has one speed of light and is seen by one camera. The scene has six paces of light and a lens
with a camera of its own, because each subsystem worked its numbers out for itself. These packages make
`advance` work the world out once and hand it on.

### D1. One speed of light, handed over by name

Sources: bodies 2.1, bodies 1.5, light 3.1, light 2.12.

- **Now.**
  - The stars: `LIGHT_SPEED * orbitSpeed` short sides a second (`stepOrbiters`).
  - The pair: `LIGHT_SPEED * companionSpeed` (`stepPair`).
  - The field: `advance` folds c into `settings.gravityStrength`, and the shader takes it back out as
    `sqrt(2 SHADOW_RADII s_gravityStrength s_holeRadius)` (`lightIn`), so Gravity moves the field's light.
    The floor `Math.max(horizon, 1)` is in the script alone.
  - The blast's fronts and a lone hole's ringdown: `explosionReach / state.lightCrossTime`, which follows
    the frame's shape and the hole's place (about 1.47 short sides a second at 16:9 against 1.2).
  - The merger's wave: `LIGHT_SPEED * shortSide`. The Horizon Grid: Horizon Pace. A flow: Swirl and Life.
- **Target.** `advance` makes one `world` a frame: r_s and the shadow's radius in CSS pixels, GM, `light`
  in pixels a second. The step reads `s_light` (a name in `STEP_KEYS`) and `s_gravityStrength` is the
  pull's multiple alone; the stars, the pair, the fronts, both ringdowns and the Horizon Grid read
  `world.light`. A knob that paces one of them is a multiple, 1 the real thing: Light Cross Time and
  Horizon Pace become such. Base Speed's spec shows the flight's speed as a share of `world.light`, which
  E2 left here: the flight is a speed of each particle's own, u by its clock, which a far camera sees carry
  it u / sqrt(1 + u^2) of light's way (docs/scene.md, "The flight is a particle's own speed").
- **Done when.** `measure().world.light` (A4) is the one number, and in a film at every pace 1 the blast's
  light front, a photon on the sheet and the ringdown's wave cross 10 radii of the hole in the same time,
  within 2%.

### D2. One camera for the lens and the matter

Sources: light 2.2. The camera's distance for a given Einstein Radius is the audit's inference.

- **Now.** `einstein = horizon * einsteinRatio`: Einstein Radius (1.7 radii of the shadow by default) is a
  free knob, and `cameraFor` (`lens_trace.ts`) finds the distance of a camera that would see it. The
  traced lens turns a pixel into a ray stereographically; the sky and the particles are seen in
  perspective (`skyRay`); Ray Image uses the 3D camera itself. From Camera (`lensingFromCamera`) is 0 by
  default; at 1 the distances agree and the projections still do not.
- **Law.** Seen from D_l with the sky far behind, a point mass's Einstein angle is sqrt(2 r_s / D_l), and
  the shadow's is `SHADOW_RADII` r_s / D_l: one distance gives both.
- **Target.** In 3D the lens's camera is the 3D camera: its distance from the hole in r_s, its
  perspective. Einstein Radius is then worked out and shown, not set. The traced disc (`discLight`) and
  Ray Image read the same camera, as their sections of `docs/scene.md` already ask. `einsteinRing`
  (`lens_trace.ts`) already gives both holes' rings by this law from one length, which Einstein Radius
  sets through the main hole (`lensLength` in `advance`): here that length becomes the camera's own,
  2 F / `CRITICAL_IMPACT` at a focal length of F pixels.
- **Keep.** `einsteinRing` is a point mass's law, true far from a hole. What the default lens's camera
  makes of the second hole's ring from 5.2 r_s is what is left of B1, which waits for this package.
- **Done when.** On tracer stills at three distances of the camera the traced shadow's radius is the
  projection of `SHADOW_RADII` r_s at the hole's distance, within a pixel, and a ring of matter drawn by
  Ray Image lies on the traced disc's image of the same ring.

### D3. One time, and motion that does not know the frame rate

Sources: bodies 1.10, 1.11, 3.8.

- **Now.** `advance(frameScale, dt)` is called everywhere with `dt = frameScale / 60`, so the code keeps
  two units of time and divides by `REFERENCE_FPS` in passing. `stepSpring` (`black_hole_motion.ts`) is
  Euler in steps of at most 1/120 s; `view.swing` is a filter by a share a frame; the holes' speeds
  (`holeVelX`..) and `metresPace` are differences of two frames.
- **Target.** `advance(dt)` in seconds, the frames of 60 Hz worked out inside. The spring in closed form,
  as `stepShape` has its own; a filter as `1 - exp(-dt / lag)`.
- **Done when.** A law of A2: one second stepped as 60 frames and as 240 leaves the hole's place, `view`
  and the pair's phase equal within 1e-6 of their size.

### D4. The merger on a clock a film moves

Sources: bodies 3.2.

- **Now.** `stepPair` writes `pair.mergedAt = time` when the two become one, and `advance` rings the
  merged hole by `scene.time - pair.mergedAt`. CLAUDE.md: what plays out in time is a setting on a clock
  (the Blast Clock, the Ringdown Clock). The pair's phase, its gap under Inspiral and the stars' places
  are state no knob sets and nothing reads.
- **Target.** The merged hole rings by a clock that is a setting, started by the merger and moved by a
  film like the Ringdown Clock. The pair's phase at the film's start is a knob. What stays state is in
  `carried` (G10) and in `measure()` (A4).
- **Done when.** A film that seeks into the ringing after a merger has the `measure()` of the same second
  reached by playing.

### D5. A stream of random numbers for each subsystem

Sources: bodies 3.6, step 1.8.

- **Now.** One generator (`random` in `createScene`) feeds the field's births, the stars and the palette;
  `orbiters.ts` keeps the order of its draws as a contract. A star reborn a step sooner shifts every draw
  after it. In the step each `own*` function has its own pair of constants and nothing lists them.
- **Target.** A generator for each subsystem, seeded from the scene's seed and the subsystem's name; in
  the step, one table of the streams (what each number decides, its constants).
- **Done when.** With one seed, a change of Orbit Count leaves the field's first frame of births the same
  to the bit (read through `measure()`), and the step's table is the only place a stream's constants are
  written.
