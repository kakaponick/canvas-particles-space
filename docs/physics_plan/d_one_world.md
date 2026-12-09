# D. One world: one light, one camera, one clock

A hole has one speed of light and is seen by one camera. The light is one already, the world's
(`world.light`, which `advance` lays once a frame and hands on by name), and so is the camera, which the lens
sees through (D2, 09.12.2026); the scene still has more than one clock, because each subsystem worked its numbers out for itself. These
packages make `advance` work the rest of the world out once and hand it on.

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
