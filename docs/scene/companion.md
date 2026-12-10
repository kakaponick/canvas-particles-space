# A second black hole

`stepPair` (`src/lib/companion.ts`) is a few numbers per frame, the pair's motion in its own plane on the pair's clock, the main hole's r_s / c before it grew that pass in a second of the world's light (`holeTime`, halved), Orbit Speed times, and the gap between the two is its state (`pair.gap`): Distance itself at Inspiral 0, else the pair's own, which follows every change of the knob by that change and, while the knob stands still, closes by Peters' law on the pair's clock (the fourth power of the gap falls evenly, so a step of any length closes it alike).

- `advance` sets the two in the scene with that plane's directions (`pairPlane` in `scene.ts`, from Orbit Tilt and Tilt Toward), and the camera at rest sees them as they stand.

Changes with it:

- Whatever places or measures the pair reads `pair.gap`, never the knob; it is copied with the pair for a film's seek.

Checked:

- `pnpm test` holds the pair's clock (`scripts/laws/pair.mjs`): at Inspiral 1 the gap closes from a0 to a1 in (a0^4 - a1^4) / (6.4 Size (1 + Size)) Schwarzschild radii of light's run, the same in frames of 1/30 and of 1/240 s, and the pair turns at omega^2 a^3 = (1 + Size) / 2.

Gated:

- The field's step takes the companion's capture and pull in one block behind `s_companionRadius`; its lens, shadow and ring sit behind `u_companion_radius`, and the sheet takes its second well and its spiral wave from uniforms (`u_sheetPairWave_height`).

## The field of two still holes

Where both holes pull a body, at Pull Falloff 2, Relativity 1 and Gravity 1 with neither spinning, the field's
step moves it on the geodesic of a static metric of the two (`pairPull`, `pairPace` and `pairClosed` in
`step_pair.ts`, written again in `pair_metric.ts`): its space is each hole's Schwarzschild space laid
together, δ + Σ r_s / (r − r_s) n nᵀ, and its lapse squared is the product of the holes' own, (1 − r_s1 /
r1)(1 − r_s2 / r2), with Einstein, Infeld and Hoffmann's static interaction of a test body with two masses,
r_s1 r_s2 / (2 r12) (1 / r1 + 1 / r2). No static solution of two holes exists without a strut between them:
this is exact near either hole alone, where it is the step's own law (Schwarzschild's geodesic by the body's
own clock, `wellPull`), and first post-Newtonian in what the two share. Each hole's size is 2 G M / c^2 as its
pull gives it, and a distance from a hole is taken no nearer than its capture radius. Its far camera's clock
is the metric's, lapse / sqrt(1 + v h v / c^2).

- A static metric keeps a body's energy, E^2 = lapse^2 (1 + v h v / c^2). Each hole's own term summed did not: it takes the angular momentum about that hole, which the other hole's pull turns, and on the step's model a close pair (Companion Size 1, Distance 2.2, Base Speed 0.148) held bodies that came in unbound for 2.67 crossings' spans; the sum with Einstein, Infeld and Hoffmann's interaction added, 1.49. On the metric the last was made anew at 0.40 of the span, as at Relativity 0 (0.39).
- The pull asks the speed the closing kick leaves, so it is taken at that speed, found by one round from the speed before the kick (`pairClosed`): taken at the speed before it, E^2 moved as the pieces did (4 times less at pieces 4 times finer), and with the round as their square (13 to 15 times less), by up to 0.04 over 40 steps of the close pair at the step's own pieces, as one hole's moves (0.05).
- During the newborn's past the pair stands where the frame that began it puts it, and there this energy is what nature keeps. On live frames the pair moves (Orbit Speed, Inspiral), and the step pulls from where each frame places the holes: nature keeps no energy there, a circular pair E − ΩJ in the frame that turns with it and an inspiral nothing; the moving pair's own field (its holes' velocities, the gravitomagnetic part) is E17 of docs/physics_plan/e_matter.md.
- Elsewhere (Pull Falloff other than 2, Relativity between 0 and 1, Gravity other than 1, either hole spinning) each hole keeps its own term, which round two keeps no energy: those knobs leave nature, and no stand-in is put there (the decision of 10.12.2026); a spinning hole in a pair waits for a stationary metric of the two, E18.

Checked: `pnpm test` holds the metric against the step's one-hole law near either hole alone (5.9e-16 of it), the step's text against `pair_metric.ts` (the mirrors `pairPull` and `pairPace`, 2.6e-15 in doubles), its energy as the square of the pieces on the step's model (14.9 times less at pieces 4 times finer), and the close pairs' first particles made anew within the crossings' span (`scripts/laws/birth.mjs`).

Gated: behind both holes pulling a body of an exact pair (`exactPair`, `paired` in `stepSpace`); elsewhere the step's text runs as before.

## Its ring is the ray's from where it stands

The second hole is seen from where it stands, as the main one is (B1, 10.12.2026): the frame draws its r_s at its own depth, so the camera stands that many focal lengths of its r_s away, farther by the slant of its direction off the camera's axis (`companionU` in `advance`), and its Einstein ring is the ray's from there, the inward ray that comes out straight behind it (`ringRatio` in `src/lib/lens_trace.ts`, the main hole's own law), worked out again only when that distance moves (`createRingRatio`, some 17 microseconds). Its shadow's outline (`updateShadowShape`) and its horizon grid are seen from the same distance. `measure()` reports it beside the first: the camera's distance in its own r_s (`lens.secondCamera`), its shadow as drawn (`lens.secondShadow`) and its ring in that shadow's radii (`lens.secondEinstein`).

- Far off, a ring's angle is sqrt(2 r_s / D), the point mass's, and a hole a quarter as heavy at the same distance has a ring half the first's. Near a hole it is no point mass's: from the scene's 28.9 r_s round the default hole such a hole's ring is 0.468 of the first, from 5.2 r_s 0.375, and from the nearest camera, 2 r_s, 0.097, where the first ring stands 82 degrees off its hole.
- The composite measures the second hole as it measures the first (D6, 10.12.2026): on the plane square to its direction (`seenFromCompanion`, the frame `u_companionAhead`, `u_companionRight`, `u_companionDown` the renderer works out once a frame while there is one), where its shadow is where a static camera there sees it, F tan(asin(`CRITICAL_IMPACT` u sqrt(1 - u))), and its ring the ray's, F tan(angle); its outline, its grid and its ring's light are read there too. Off the camera's axis it is drawn as a perspective camera draws a sphere: 36 degrees off, the shadow and the ring stand 1.24 times as long along the way from the frame's middle as across it. Drawn round as the frame projects it, the shadow was 0.4% wider round a hole a quarter as heavy beside the default one, and short along that way by the slant.
- The composite bends the light round it as a point mass does (`companionBend`): a ray seen r from it on its plane is moved in by E^2 / r, E its ring there, and carried back to the picture through the camera (`companionMoved`), on top of the main hole's lens. That puts the ring where the ray's is; near the shadow, and beyond the ring where the bend's next term counts, it is the point mass's, with no yes: G2 traces each body's lens as the main one's. From 89.4 degrees from it on, where the plane holds no point, it bends nothing.

Changes with it:

- Front Reach counts the nearer hole's own rings: `advance` hands the step the reach in that hole's shadow's radii (`frontReach`), each hole's ring over the shadow its camera sees.

Checked:

- `pnpm test` holds the rings `advance` hands the composite pass against the ray followed directly from where each hole stands (`scripts/laws/pair.mjs`, the scene run on a stand-in for the graphics context), to a hundred-thousandth, and the second shadow against the edge that ray draws to 1e-12 of a pixel, at Size 0.25, 0.5, 1 and 2 at one depth, with 3D off, with the camera nearer, with the lens half formed, round a hole of Size 2 and at two depths; two equal holes either side of the axis have one ring. Front Reach is twice the nearer hole's ring there. `scripts/laws/rays.mjs` holds `ringRatio` against the ray followed directly from 2 r_s to 100 000.
- On tracer stills at 1080p (knobs.md, "The lensed grid"), the main hole on the camera's axis and the second 648 pixels off it, each ring measured along each degree where no other line crosses it, with the other hole's stretch across the line taken out (the second hole's point mass, and the main hole's tan(beta) / tan(psi) from its traced rays): the second ring is 0.5114 of the first at Size 0.25, where the law hands 0.5118 (-0.08%), 0.7430 at Size 0.5 for 0.7420, and 1.0921 at Size 1 round a hole of Size 4% for 1.0901; each ring within 0.2% of what it is handed. Raw, the second ring stands 1.12 times as wide, the main hole's lens stretching the sky across the line there.
- On tracer stills of a square 1080 frame (D6, 10.12.2026), the second hole 36.3 degrees off the camera's axis on the frame's diagonal, a grid line of the Lensed Grid through it each way and the main hole 67 degrees off on the other side, the light read along and across the way from the frame's middle: its shadow, on an evenly lit sky, stands within 0.72 pixels of the edge the ray followed directly from its camera draws, 103.68 pixels along for 103.71 and 83.38 across for 83.38; its ring, the point behind it imaged as one lit line, within 0.57, 416.39 along for 416.06 and 324.70 across for 324.56. Drawn round as before, both were as long along as across, the shadow 19.5 pixels short along and the ring 91.5.
