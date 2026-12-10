# A second black hole

`stepPair` (`src/lib/companion.ts`) moves the pair in its own plane on the pair's clock (the main hole's r_s / c in a second of the world's light, `holeTime`, halved, times Orbit Speed). Its state is the gap (`pair.gap`): Distance itself at Inspiral 0, else the pair's own, which follows every change of the knob and, while the knob stands still, closes by Peters' law (the gap's fourth power falls evenly, so any step length closes it alike).

- `advance` sets the two in the scene by that plane's directions (`pairPlane` in `scene.ts`, from Orbit Tilt and Tilt Toward).

Changes with it:

- Whatever places or measures the pair reads `pair.gap`, never the knob; it is copied with the pair for a film's seek.

Checked:

- `pnpm test` (`scripts/laws/pair.mjs`): the gap closes by Peters' law alike at 1/30 and 1/240 s frames, and the pair turns at omega^2 a^3 = (1 + Size) / 2.

Gated:

- The step's capture and pull of the companion sit in one block behind `s_companionRadius`; its lens, shadow and ring behind `u_companion_radius`; the sheet's second well and spiral wave behind uniforms (`u_sheetPairWave_height`).

## The field of two still holes

Where both holes pull a body at Pull Falloff 2, Relativity 1 and Gravity 1, neither spinning, the step moves it on the geodesic of a static metric of the two (`pairPull`, `pairPace`, `pairClosed` in `step_pair.ts`, twin `pair_metric.ts`).

- Its space is each hole's Schwarzschild space laid together, δ + Σ r_s / (r − r_s) n nᵀ; its lapse squared the product of the holes' own, with Einstein, Infeld and Hoffmann's static interaction of a test body with two masses, r_s1 r_s2 / (2 r12) (1 / r1 + 1 / r2). No static two-hole solution exists without a strut: this is exact near either hole alone (the step's `wellPull`) and first post-Newtonian in what they share. A distance is taken no nearer than the hole's capture radius; the far camera's clock is lapse / sqrt(1 + v h v / c^2).
- It keeps a body's energy, E^2 = lapse^2 (1 + v h v / c^2), which each hole's own term summed did not (the other's pull turns the angular momentum about each). The pull is taken at the speed the closing kick leaves, found by one round (`pairClosed`), so E^2's error goes as the pieces' square.
- In the newborn's past the pair stands still and this energy is nature's; on live frames the pair moves and nature keeps none. The moving pair's own field is E17 (`docs/physics_plan/e_matter.md`).
- Off those knobs, or with a spin, each hole keeps its own term: those knobs leave nature and no stand-in is put there (10.12.2026); a spinning hole in a pair waits for a stationary metric, E18.

Checked: `pnpm test` holds the metric to the one-hole law near either hole, the step's text to `pair_metric.ts` (mirrors `pairPull`, `pairPace`), the energy's error as the pieces' square on the step's model, and a close pair's first particles made anew within the crossings' span (`scripts/laws/birth.mjs`).

Gated: behind both holes pulling a body of an exact pair (`exactPair`, `paired` in `stepSpace`).

## Its ring is the ray's from where it stands

The second hole is seen from where it stands, as the main one is (B1): the frame draws its r_s at its own depth, so the camera stands that many focal lengths of its r_s away, farther by the slant off the camera's axis (`companionU` in `advance`). Its Einstein ring is the ray's from there (`ringRatio` in `lens_trace.ts`, the main hole's law), worked out only when that distance moves (`createRingRatio`); its shadow (`updateShadowShape`) and horizon grid are seen from the same distance. `measure()` reports `lens.secondCamera`, `lens.secondShadow`, `lens.secondEinstein`.

- Far off a ring is the point mass's, sqrt(2 r_s / D); near a hole it is not, so the ring is never scaled from the first.
- The composite measures it as the first (D6): on the plane square to its direction (`seenFromCompanion`; `u_companionAhead`, `u_companionRight`, `u_companionDown`, worked out once a frame), its shadow where a static camera there sees it, F tan(asin(`CRITICAL_IMPACT` u sqrt(1 - u))), its ring F tan(angle), its outline, grid and ring light read there too. Off axis it is drawn as a perspective camera draws a sphere, longer along the way from the frame's middle.
- The composite bends light round it as a point mass does (`companionBend`): a ray r from it on its plane moves in by E^2 / r, E its ring, carried back through the camera (`companionMoved`), atop the main lens. The ring stands right; near the shadow and past the ring's next term it is the point mass's, with no yes: G2 traces each body's lens as the main one's. From 89.4 degrees off it bends nothing.

Changes with it:

- Front Reach counts the nearer hole's own rings: `advance` hands the step the reach in that hole's shadow radii (`frontReach`).

Checked:

- `pnpm test` (`scripts/laws/pair.mjs`, the scene on `stand_in.mjs`) holds the rings `advance` hands against the ray followed directly from where each hole stands, and the second shadow against that ray's edge; `scripts/laws/rays.mjs` holds `ringRatio` from 2 r_s to 100 000.
- Tracer stills at 1080p (knobs.md, "The lensed grid") put each ring within 0.2% of what it is handed, and the off-axis shadow and ring within a pixel of the directly followed ray's.
