# D. One world: one light, one camera, one clock

The light is one (`world.light`, laid once a frame by `advance`), and so is the camera the lens sees through;
the scene still has more than one clock. These packages make `advance` work the rest out once and hand it on.

### D5. A stream of random numbers for each subsystem

Sources: bodies 3.6, step 1.8.

- **Now.** One generator (`random` in `createScene`) feeds the field's births, the stars and the palette;
  `orbiters.ts` keeps the order of its draws as a contract, and a star reborn a step sooner shifts every draw
  after it. In the step each `own*` function has its own pair of constants and nothing lists them.
- **Target.** A generator for each subsystem, seeded from the scene's seed and the subsystem's name; in the
  step, one table of the streams (what each number decides, its constants).
- **Done when.** With one seed, a change of Orbit Count leaves the field's first frame of births the same to
  the bit (read through `measure()`), and the step's table is the only place a stream's constants are
  written.
