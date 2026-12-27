# What a frame costs the main thread

The main thread's part of a frame, cut from `docs/frame_cost.md` (11.12.2026) for those who change `advance` or
what it calls: what `advance` costs in Node by scene, and what sets it. The ledger's rules (a change's numbers
replace **Now**, its before and after go into its commit) and the machine's turn are `docs/frame_cost.md`'s.

## The main thread's part, `advance`

**Now.** `bench.mjs advance` on the laws' stand-in, Node 24 on the AMD Ryzen 7 5700X3D (E24, 11.12.2026, against
master `f292879d`, medians of three runs, a busy machine), µs a frame: the defaults 102 (master 117). The orbiting
stars, 128 of them, in steps as long as their error allows (27.12.2026, a pod's processor, against `f5c2bd56`,
`--frames 200-400 --rounds 3 --runs 3`), beside the defaults' 107 (108): 397 (540) round the default hole and 919
(1 645) round one of Size 0.5; 1 188 (1 700) round Spin 0.9 and 3 205 (5 708) at Size 0.5; Suns round Sagittarius A*,
torn at r_t, 390 (576); round a close pair (Size 0.5, Distance 4, Orbit Size 8), on its own metric, 3 731 (6 753), and
3 993 (9 115) where both holes spin (0.9 and 0.7). F6's (10.12.2026): the defaults 46 to 84; a merger's wave out as the camera sways (Orbit Speed 0.15, Sheet
1) 260 to 288; a struck hole's wave out 47 to 66. B4's (11.12.2026, against master `f292879d`, medians of three runs, a
busy machine): the defaults 101 (master 111); Light Front, Photons and Light Path on 89 (136): the light's medium made
each frame (`grid.medium`) costs nothing the clock tells. E27's (11.12.2026, against master `ea602ddb`, medians of
three runs, a busy machine): the defaults 98 (master 105); two equal holes of spin 0.9 merged 389 (381), each
build's runs within the other's, the kick kept while its inputs stand. E29's (11.12.2026, against master `b52f2438`, medians of
three runs, a busy machine): the defaults 68 (master 76); two equal holes of spin 0.9 merged 265 (278); the same two
a radius and a half apart, their shadows overlapping, 381 (423), each build's runs touching the other's: the hole a
merger leaves is worked out when its inputs move, as its kick was. E26's (11.12.2026, against master `f7ff3ec9`, medians of
three runs, a busy machine): the defaults 93.5 (92.5). Each body's horizon is laid when its spin changes
(`layHorizon`): `horizonRadius` called each frame for the pair's floors boxed some 160 bytes a frame.

E42's (measured with E50, 12.12.2026, master `3e4c6190` against `3aee7849` before it, medians of three runs, a
busy machine), the second before the closest pair merges (Size 1, 5.7 r_s apart at its Orbit Floor, the main hole of
Spin 0.9 at 100 degrees, Precession 1; frames 60 to 118): at Inspiral 1 372 (before 390), at Inspiral 300 from
Distance 9 367 (353), each build's runs within the other's: the closing's top, the clock's checkpoints and the
precession's pieces it laid near a merger cost nothing the clock tells.

```
node scripts/bench.mjs advance <before> <after> --set '{}' --set '<the scene>' --frames 2-600
```

**What sets it.**
- **What a merger's ringing keeps from one frame to the next**: a plane's weights (Wigner's matrix, with the
  harmonics at a right angle) kept while the plane stands, the shape's modes once a frame, Wigner's small d from
  coefficients laid once (`smallDAt`): 0.38 of the frame without them with the camera still and 0.74 swaying, and
  the sky's rows of the merger's table taken away, 0.72 of that swaying (F6). Building the merged hole takes 2.8 ms
  once a merger (`fitMerger`, `buildMergerRing`).
- **A struck hole's oval** with its l = 4 part (`ringOval`, F17): its l = 2 and 4 harmonics about the spin in
  closed form at five angles of the picture's plane, some 1 µs a frame whether the camera moves or not, as the
  l = 2 forms it took the place of (0.5 to 1.2 µs). The merger's fold by Wigner's rotation, tried first, took 37
  to 58 µs each frame the plane moved: a fold is timed with its plane moving.
- **A magnetar's loops laid from its magnetosphere** again whenever what a shell is made from changes, so a film
  that moves Field Twist lays every shell each frame: four shells 130 to 140 µs a frame (`node
  scripts/magnetosphere/lay_bench.mjs [<checkout>]`), where forty halvings of the flat dipole took 1 700. The
  star's lean table is refilled while the twist moves, 17 to 22 µs a frame, and not while it holds (**A neutron
  star's caps from its twisted field**).
- **A star system's bodies** (26.12.2026, a pod's processor, `--frames 300-600 --rounds 5 --runs 1` on the lists `crowd(2)`,
  `crowd(5)` and `crowd(16)` of `scripts/lab/system.js`): they take 30, 67 and 582 µs beside the defaults' 71: every one's
  pull on every other, six times a step, once as the frame begins and once at its middle, and what draws them
  (`docs/frame_cost.md`, "A star system's bodies"); one with no mass pulls none.
- An index written `w[-first]` where `first` is 0 is -0, which V8 takes for no integer: it threw `foldWeights`'s
  compiled code away and boxed every number at a film's low twists (the heap grew 644 bytes a frame against 138).
  Such an index is written as a number.
- **An orbiting star costs its steps** (`flyStar`): each is six slopes (`starRate`), and a frame opens with one more.
  - A frame of the default hole is one step whatever the error allowed, so `STAR_ERROR` sets the cost of small holes
    alone: at Size 0.5 a tenth of it takes 1.5 times the time and ten times it 0.7, for a fifth and ten times the miss.
  - A step takes some 1.2 µs round a lone hole, 3 round a spin (`kerrHeld`, `kerrClock`), 10 to 20 round a pair, where
    `pairMotion` is the most of it.
  - A star's numbers go between its helpers in arrays: handed as arguments to a function V8 does not fold into its
    caller they are boxed, 670 KB a frame for stars in the tides' reach. What a frame of 128 leaves now, by V8's sampling
    heap profiler: 28 KB round the default hole and 59 at Size 0.5; round a spin 320, which `kerrHeld` and `kerrClock`
    take; round a turning pair 105, four tenths of it `pairSeen`'s.
- The second hole's ring (`ringRatio`) is worked out again on each frame its distance moves: 16.6 µs.
- **The hole a merger leaves by the surrogate** (`kickPair`, E15, E27, E34, E29 and E28): the moment the two meet on the model's
  clock, the orbital frequency's fit at twenty-two nodes and where it comes up to the one sought, 15 µs (45 past
  spins of 0.8, read four times: `meetMoment`); the pair's last 100 M run back by NRSur7dq4's dynamics
  (`carryBack`), some 170 nodes' fits and 0.9 million products, 0.8 ms; then its seven fits, the hole's mass,
  its spin and its kick, each summed over the model's 1 528 runs, 0.2 ms (E29; the kick's three alone took 86 µs
  in one pass): 1.0 ms a merger, twice that near equal masses, where the pair is read by both its names, and 3.2 from
  q = 4 to 6, where the pair with the same spins along the orbit is read too, at its q and at 4 (E37); the fit
  alone took 0.07 µs, and the wave's kick past q = 4, a cubic through 64 nodes of its grid (`waveKick`), takes
  0.2 µs, all a merger past q = 6 pays. It is worked out on the frame its masses, spins, axis or line move
  and kept meanwhile (`kickFrom`, `scene.ts`), so a film that moves a spin after the merger pays it each frame.
  One step a node of the dynamics is the same kick as four to 0.1 km/s. The table's base64 is decoded by a loop
  over `charCodeAt` and its dynamics' terms laid out, 2 ms once a page (5 the first time, cold):
  `Uint8Array.from` with a function for each byte took 14 for a table of a third the size.
- **Light on the sheet round a spin** (F18, `sheet_light.ts`), run when its inputs change; the field is held while
  the flash's distance moves and solved the first frame it stands still, as the photons' trace is (`fieldTrace`).
  Node 24 on the Ryzen 7 5700X3D (10.12.2026): Light Front's field from its rays, some 600 to 1 300 of them, 75 to
  103 ms a solve round 0.9 and 0.998 from flashes 3 to 1 556 radii out, where the medium's march takes 3 to 6 (some
  20 times as long); 4 096 photons 171 to 189 ms against the medium's 192 to 227; Light Path 0.7 to 1.1 ms against
  3.0 to 3.8. A solve or a trace is timed with the medium's beside it in one process, medians of five, and the ratio
  given: on a machine other agents fill, one read 100 ms at one minute and 600 at another.
- Ray Image's table is summed while the driver compiles, once a page: 20.6 ms for its multiples alone, and with
  their slopes (F23, 11.12.2026) 1.35 of that: 66.4 ms against 49.2 in Node below normal priority, cold, medians
  of seven in turn, four sweeps more an image.
