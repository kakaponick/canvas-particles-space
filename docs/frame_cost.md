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
