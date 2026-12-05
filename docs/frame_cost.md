# What a frame costs the graphics card

The numbers a change to the per-frame path is measured against: what each pass of a frame takes on the card,
by `node scripts/bench.mjs passes` (its header says how to read it). A change that makes a pass cheaper or
dearer puts its own row here, with the commit, the card and the command, so the next one has a before.

## The particles in 3D (2026-11-29)

The audit of the field's path in 3D, commit `0471677` against `9a04521`: a stroke's quad narrowed to its
light's reach (`STROKE_REACH`), a stroke drawn as a strip of four vertices instead of six, the step's numbers
sent four to a vec4. NVIDIA GeForce RTX 3070, Chrome on ANGLE's D3D11, the default scene (3D on); microseconds
a frame, before → after, the range of two runs of each build.

| Scene | The strokes' stamp | The field's step | Frames a second |
|---|---|---|---|
| The defaults, 24 000 particles, 1920×1080 | 23.9–24.1 → 19.8–20.3 (−17%) | 31.7–31.8 → 28.1–28.2 (−11%) | within noise |
| 200 000 particles, 1920×1080 | 188.8–189.9 → 143.6–145.0 (−24%) | 111.1–111.5 → 106.9 (−4%) | 1381 → 1505 (+9%) |
| 200 000 particles, strokes as long as a 60 Hz frame's, 2828×1591 | 270.3–274.0 → 233.8–234.0 (−14%) | 117.6–118.9 → 113.9–115.6 (−3%) | not counted |

The commands, with `<before>` and `<after>` the two builds' `dist` folders, each named twice so that what
repeats shows:

```
node scripts/bench.mjs passes <before> <after> <before> <after>
node scripts/bench.mjs passes <before> <after> <before> <after> --set '{"numParticles":200000}'
node scripts/bench.mjs passes <before> <after> <before> <after> --ratio 2 --set '{"numParticles":200000,"baseSpeed":45}'
```

`node scripts/bench.mjs page <before> <after> --runs 3 --set '{"numParticles":200000}'` gave "VERDICT apart:
dist is 9% faster over 6 runs of each (0.70-0.74, 0.65-0.68 ms/frame main thread)", 1336–1401 against
1459–1518 frames a second.

The passes that change left as they were, at 1920×1080: the ring's light 15.7 us with 24 000 particles and
67 us with 200 000, the composite about 370 us. 3D costs what the flat mode does (200 000 particles: the
step 112 against 138 us, the stamp 193 against 191), and under a 60 Hz cap at 2828×1591 the front layers cost
the stamp's second target (244 against 206 us) and the fade's (about 12 us more).

## Constants that stay constants (2026-12-05)

Nineteen numbers became knobs at master `39f6124`; six more were tried and taken back, since as uniforms
they made the composite pass dearer in a scene that draws none of their effects. NVIDIA GeForce RTX 3070,
Chrome on ANGLE's D3D11, the default scene at 1920×1080; microseconds a frame of the composite pass, single
runs of `node scripts/bench.mjs passes <dist>` for each build in turn, the control being master's code built
in the same worktree.

| The build | The composite, each run | Median |
|---|---|---|
| The control | 2010.5, 1976.7, 1946.4 (a first, cold run 2451.4) | 1977 |
| All 25 as uniforms | 2274.2, 2202.0, 2236.9, 2312.0, 2245.7 | 2246 (+14%) |
| The same without the neutron star's, the planet's and the ring's | 2108.7, 2175.2, 2035.8, 2238.2 | 2142 |
| The control beside that run | 2297.2, 1957.1, 2049.7, 2746.1 | 2173 |
| The nineteen kept, as committed | 2220.7, 2104.7, 2213.7, 2072.1 (one run read 0.0) | 2159 |
| The control beside that run | 2222.3, 2180.2, 2155.3, 2021.8, 2136.4 | 2155 |

What stays a constant in `src/lib/webgl_shaders.ts`, each with a comment that says so: how much finer (2.03)
and fainter (0.6) each layer of the neutron star's veins is and the power of its lit limb (3), the power of
the planet's air toward its rim (2.5), the power of the ring's Doppler factor (3), and the square of a
star's brightness, the hottest loop of the pass. The star's power did not account for the cost by itself in
any of three forms (a pow, a pow behind a test of the uniform, a blend of multiplies); the cause below the
driver was not found. The nineteen kept (the cosmic web's and the plasma's shares, the opening's dust, the
sheet's ghost and field circle, the camera's sway and lean, the cursor's spring, the orbiting stars' light,
the beams' fade) are numbers of gated blocks and of the main thread.

The readings of that day stand several times above this file's earlier ones (the composite about 370 us on
2026-11-29), on the control as on the new build, and single runs of one build differed by a tenth and more.
Whether other work shared the card that day or a pass has grown since was not looked into: they compare
builds of one series, not days.

## The finish pass (2026-12-06)

The bloom's last pass became the finish pass, which grades too, and the frame it reads became a half-float
texture (`docs/scene.md`, "The finish"). A frame that neither blooms nor is graded draws what it drew: the
composite program's text is the same. NVIDIA GeForce RTX 3070, Chrome on ANGLE's D3D11, the default scene
with Bloom 3 at 1920×1080, `node scripts/bench.mjs passes <dist> --set '{"bloom":3}'`, the control being
master `379a8af`; microseconds a frame.

| The build | The composite | The bloom's levels | The last pass |
|---|---|---|---|
| The control, one run | 1885.8 | 1014.6 | 456.4 |
| The finish pass, one run | 1719.0 | 684.5 | 457.7 |
| The finish pass, a run the card was busy in | 2083.8 | 2550.0 | 541.2 |

Single runs, which tell no build from the other: the series of five was not taken, since after these the
bench's browser no longer started on the card (friction.md, "The pass bench lost the card's clock"). The
next change to the finish pass takes the series first, and a run with a grade alone
(`--set '{"gradeSaturation":0.5}'`), which was not timed.
