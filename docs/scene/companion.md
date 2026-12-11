# A second black hole

`stepPair` (`src/lib/companion.ts`) moves the pair in its own plane on the pair's clock (the main hole's r_s / c in a second of the world's light, `holeTime`, halved, times Orbit Speed). Its state is the gap (`pair.gap`): Distance itself at Inspiral 0, else the pair's own, which follows every change of the knob and closes by Peters' law over every step (the gap's fourth power falls evenly, so any step length closes it alike). The phase a step turns is Kepler's omega integrated over that closing (`closedPhase`), and the merger falls at the moment within the step the fourth power is spent, at the phase turned by then, so the pair's place and its merger are the same at any frame rate.

- Its angle (`pair.phase`) starts at Orbit Phase and turns with every change of that knob, as the gap with Distance's; once the two are one it stands at the angle they met at, which the knob turns too (`mergedPhase`), so a film opens on any place of the orbit and on any line a merger met on.
- `advance` sets the two in the scene by that plane's directions (`pairPlane` in `scene.ts`, from Orbit Tilt and Tilt Toward).

Changes with it:

- Whatever places or measures the pair reads `pair.gap` and `pair.phase`, never the knobs; they are copied with the pair for a film's seek, and `measure().pair` gives both.

Checked:

- `pnpm test` (`scripts/laws/pair.mjs`): the gap closes by Peters' law alike at 1/30 and 1/240 s frames, and the pair turns at omega^2 a^3 = (1 + Size) / 2.
- `pnpm test` (`scripts/laws/world.mjs`): `closedPhase` against omega summed in a million steps, within 1e-9, through Orbit Floor; a second of a scene with a closing, precessing pair in 60 and 240 frames leaves both holes in the same place, within 1e-6 of their distance; a merger within a second falls at the same moment and phase in one step as in 10 000.

Gated:

- The step's capture and pull of the companion sit in one block behind `s_companionRadius`; its lens, shadow and ring behind `u_companion_radius`; the sheet's second well and spiral wave behind uniforms (`u_sheetPairWave_height`).

## The field of two holes

Where both holes pull a body at Pull Falloff 2, Relativity 1 and Gravity 1, and where a hole spins at Frame Drag 1 and Drag Falloff 0 too, the step moves it on the geodesic of the metric of the two, still or moving (`pairPull`, `pairPace`, `pairClosed` in `step_pair.ts`; where a hole spins `pairSpun`, `pairSpunPace` in `step_pair_kerr.ts`, which `pairClosed` and `pairClock` pick; twin `pair_metric.ts`), and the orbiting stars move on the same where neither spins (`pairMotion`, docs/scene/orbiting_stars.md, "Round a pair, the pair's own metric"; round a spinning pair, E26).

- Its space is each hole's Schwarzschild space laid together, δ + Σ r_s / (r − r_s) n nᵀ. Its lapse squared is the product of the holes' own, with Einstein, Infeld and Hoffmann's interaction of a test body with two masses, r_s1 r_s2 / (2 r12) (1 / r1 + 1 / r2), and the term the space's gauge asks of the two, −r_s1 r_s2 / 2 ((n1 − e) · n2 / r2² + (n2 + e) · n1 / r1²), e the line from the main hole to the second: each hole's space laid on the other's potential, less the part that would only move that hole off its place. Without it Einstein's equations failed at first post-Newtonian order (R_00 falling as c^-4); laid whole, it moved a light hole's lapse by the heavy one's r_s / 2 off its space, so near it the two parted.
- Where a hole spins, each hole's own field is Kerr's in Boyer and Lindquist's coordinates, r the distance and theta the angle from its axis, as the step's Kerr law has it: its space (Sigma / Delta) n n + (Sigma / r²)(1 − n n) + (Sigma + r_s r) / (Sigma r⁴) m m, m = a × r n with a Kerr's a along the axis (chi r_s / 2), laid together as Schwarzschild's are; its −g_00, 1 − r_s r / Sigma, in the product of the lapses; its turn of space, the shift −c r_s m / (Sigma r). At no spin these are Schwarzschild's.
  - Near either hole alone, still, it is Kerr's metric, and the step's Kerr law there; what the two share stays Einstein, Infeld and Hoffmann's interaction and the gauge's term, which a spin moves only at higher orders.
  - A spinning hole that moves carries its field and adds its turn of space boosted, 2 v · B / c² in −g_00: spin and orbit's term, of the order the turn of space pulls at (without it the spin's part of a moving hole's g_00 parted from the Lorentz-boosted Kerr metric's at first order in v; with it, at second).
- Inside a spin's ergosphere −g_00 falls below 0 and only what the turn of space carries round moves; a body's dt / dτ is the root of g u u = −c² that runs on from outside, (c² + u h u) / (sqrt(D) − B · u) (`pairTime`). Held at −g_00 of 1e-6, as it was written for two holes that do not spin, it gave a body falling into a companion of spin 0.998 the wrong clock and pull there: its energy rose from 1.03 to 7.7 over two of the past's steps and the step blew it up at 0.56 r_s, where Far Clock froze it for good.
- A hole that moves at v with acceleration w adds −(r_s / r)(v² + (n · v)² / 2) / c² − (r_s / 2)(n · w) / c² to the lapse squared and the shift g_0i = −(r_s / r)(v + (n · v) n) / c, the gravitomagnetic field: the harmonic gauge's −4 G M v / (c³ r) in the space's gauge, a moving hole's Schwarzschild metric boosted. The metric is exact near either hole alone where it stands still and first post-Newtonian in what the two share and in what their motion adds; a body moves on its exact geodesic. A distance is taken no nearer than the hole's capture radius; the far camera's clock is 1 / (dt / dτ), dt / dτ from g u u = −c².
- The pair moves through the frame (`pairTurn`, `pairAt`, twin `pairAt`): each round of a body's step takes the holes where they stand at that moment, the centre drifting at what their momenta give and the line between them turned back about its axis at the angle it turned over the frame, so a circular pair stands where it stood at every moment and a still one stands exactly still. A move is met by a horizon as it ran past the hole that moved meanwhile. Under Inspiral the gap's closing within a frame is left out: Peters' rate, a ten-thousandth of the turn's at the closest gaps.
- What it keeps: a still pair's metric, spinning or not, is stationary and keeps a body's energy, E = −p_t, which each hole's own term summed did not (the other's pull turns the angular momentum about each, and Kerr's constants with it); in the newborn's past the pair stands still, its holes handed no speed (`settleStepNumbers`), and this energy is nature's. Round a circular pair whose spins lie along its axis, or that spins not, the field turns rigidly with it and keeps E − Ω J (the helical symmetry), where nature keeps no energy; under Inspiral nothing. The pull is taken at the speed the closing kick leaves, found by one round (`pairClosed`), so what is kept moves as the pieces' square.
- Each hole's metric is read no nearer than its capture radius, nor than `LEAST_CAPTURE` of its size (of its horizon's radius, `kerrHorizon`, where it spins), inside which its space has no meaning: at Event Horizon 0, where nothing is taken, a body passes through the held sphere at a few c by its own clock (2.1 to 4.3 c let go 4 r_s out), where the metric read inside r_s threw it to 1e14 c or NaN. The stars' floors are the same (`orbiters.ts`). Checked: `scripts/laws/birth.mjs`, "with Event Horizon 0, where no horizon takes"; `node scripts/lab.mjs step --records` on the card at Event Horizon 0, three bodies let go 4 r_s from the holes: finite, within 1e-4 of the step's model, where the step before threw one to 362 592 a frame and two out of the field.
- Off those knobs (and with a spin, at Frame Drag other than 1 or Drag Falloff other than 0) each hole keeps its own term from where it stands: those knobs leave nature and no stand-in is put there (10.12.2026).
- Near a fast spin's horizon a piece is coarse: it moves a body no farther than `FIELD_PIECE` of its distance from the hole's centre, where Kerr's field in Boyer and Lindquist's r changes over its distance from the horizon. A fall into a companion of spin 0.998 read E² 0.59 off its birth's at 0.58 r_s at the step's own pieces, 0.046 and 0.003 at pieces 4 and 16 times finer (the second order), and the capture's sphere took it.
- The blast's echo round a pair keeps the still pair's field (`echoPull`, `pairLight` in `blast_echo.ts`): light in it is `pairMotion` in light's limit.

Checked:

- `pnpm test` holds the metric to Einstein's equations at first post-Newtonian order, spinning or not (`scripts/laws/pair.mjs`: R_00 falling as c^-6 and R_0i as c^-5, round a pair on Kepler's circle, at twice its rate and standing still, its spins none, along its axis and tilted; a still spinning pair's R_0i as c^-6), and the pull to the metric's geodesic worked out in differences (within 7e-11, spinning or not, and inside a spin's ergosphere).
- The metric to the one-hole law near either hole and to Kerr's in Boyer and Lindquist's coordinates near a spinning one (within 1e-9), a moving spinning hole's g_00 to the Lorentz-boosted Kerr metric's to second order in its speed, a still pair standing exactly still, and the step's text to `pair_metric.ts` (mirrors `pairPull`, `pairPace`, `pairSpun`, `pairSpunPace`, `pairHoleAt`).
- On the step's model (`scripts/laws/birth.mjs`): a still pair's energy, spinning or not, and a circular pair's E − Ω J moving as the pieces' square, and a close pair's first particles made anew within the crossings' span, spinning pairs' among them.

Gated: the exact pair's pull behind both holes pulling a body (`exactPair`, `paired` in `stepSpace`), Kerr's terms behind a hole that spins (`pairSpins`), its motion's terms behind a hole that moves; the holes' places through the frame behind a second hole.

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
