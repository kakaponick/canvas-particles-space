# What stands in front of the holes

## Sides

`advance` hands the step the nearer hole's distance from the camera (`frontAway`, 0 with no hole or a hole behind the camera), and each end of a stroke takes its side by its own depth: a stroke whose start is nearer writes its opacity below 0, and one whose ends lie on two sides names where it crosses, which the stroke fragment shader cuts it at (`stroke` in `step_stroke.ts`, `v_cut`).

- Something between two holes is behind the nearer alone, and is the lens's only where that hole's lens reaches it on the picture (`frontReach`, `frontLetGo`, each hole's distance in `holeFront`, `companionFront`): the layer behind is read through both lenses and would bend the farther hole's own matter by its own lens.

## The band

The boundary is a band, not a plane: over Front Depth (`frontDepth`) behind the hole the share seen through the lens grows as a thin lens's bend does, raised to Front Curve, and what is seen within a shadow there (a spinning hole's outline read from its texture) is the lens's (`BEHIND_GLSL`, one text for the step and the line shaders).

- A particle of the field or a flow goes wholly to one side past a share of its own (`ownShare`); a trace or a lattice line goes into both layers at their shares, each end at its own.

## The image

The layer behind is read as sky infinitely far away, which is nowhere near where light from matter near a hole comes from. With Ray Image (`rayImage`, 1 the real thing) matter at any distance from a hole is drawn in front whole, whatever its depth, at its primary image, and its second image is drawn beside it: nothing of the field is read through the lens as sky. Below 1 the rest of a particle goes to the band behind the holes, whose settings (Front Depth, Front Curve, the reaches) also decide for the lattice, the sheet and what a Shape holds, which the rays do not move.

- A point r from a Schwarzschild hole, at the angle psi from the hole-to-camera direction, is seen by the null geodesics through it, u'' + u = 1.5 u^2 with u = r_s / r: the primary image the ray that sweeps psi round the hole to it, on its own side, and the second image the ray that goes the other way round, sweeping 2 pi - psi, on the far side of the hole's centre. Each reaches a far camera at an impact parameter b; the shadow's edge is b = sqrt(27) / 2 r_s. From 1.61 r_s out the second image stands outside the shadow's edge; nearer, a ray just inside the edge passes the point as it winds down onto the photon sphere.
- `src/lib/ray_image.ts` finds b in closed form (Carlson's R_F above the photon sphere's b, a sum for rays that fall) and tabulates two numbers over sqrt(r_s / r) and psi: what the lens adds to the straight projection r sin(psi) as a multiple of the weak field's closed form, K / (2 (b0 + sqrt(b0^2 + K))) with K = 2 r r_s (1 - cos psi)^2 (1 far away, 1.58 at most), and the second image's b as a multiple of sqrt(b2w^2 + b_c^2), b2w the thin lens's other root, which is that same closed form (near 1 everywhere, b2 / b_c in front of the hole, where the weak field has no second image). So the table needs no far edge and becomes the thin lens by itself. Past a whole turn b closes on b_c as e^-sweep (Darwin's strong deflection).
- The camera is the 3D camera's own, D from the hole: past the camera a ray sweeps on round the hole until it leaves for ever, the integral of du / sqrt(1 / b^2 - u^2 + u^3) from 0 to 1 / D (`cameraLeg`, four Gauss-Legendre points in t, u = sin(t) / b, smooth even where the camera stands at the ray's nearest point), so it is the far camera's ray of that sweep and the image's together, b = B(r, sweep + leg(b)), which six steps of a secant solve from the thin lens's b of that image (`imageImpact` in `BEHIND_GLSL`). The line's own sweep, asin(b / D), put a point beside a camera 12 r_s off 13% wrong, and a secant from the far camera's b went astray far behind the hole.
- The camera sees an image at sin = b sqrt(1 - r_s / D) / D from the hole's direction, as the lens draws the shadow (`shadowSeen`): the second image stands there, on the far side of the centre; the primary stands where the scene draws the straight line, moved by the turn of its ray from that line's, so what stands in front of the hole stays where it is (both seen by the static camera). Against rays followed directly from the camera this holds to 0.05% of the image's distance, from the default camera's 29 r_s and from 12 r_s, for every point a frame shows from 1.8 r_s to 10 000.
- `imageShift` in `BEHIND_GLSL` reads the table (unit 20, two 32-bit floats a point, sent before the step the first time it is needed) and moves an end along the line on the picture from the hole's centre through its straight projection, from the end's place on the picture and its depth (`fromHole`): the step and every line shader read one text.
- Each image carries the light its area holds, the image's area over the area the point would cover unbent, since light keeps its brightness along a ray (I / nu^3, the shift aside): b / b0 across the line from the centre times db / db0 along it (`imageGain`, a step of a twentieth of the shadow's radius). A particle is a disc of its stroke's width, so straight behind the hole its two images carry 2 b / radius of its light, as a disc's do, and not a point's light without end. The primary's light is that multiple in front of the holes; behind them the lens's own reading holds it.
- The second image is a stroke of its own in the particle's record (`secondStroke`, `secondLight`, step_record.ts), drawn in front of the holes by a second stamp of the field while Ray Image draws (`drawParticles`), with the particle's width, colour and shift; a particle with none has no light there and its quad is dropped. It is the image of the hole the particle stands nearer in that hole's own radii (`imagedBy`).
- A spinning hole takes the same table in the measure of its own outline (`shadowToward`); with two holes an end is moved by both to its primary image.
- What passes straight behind a hole sweeps round its ring: a stroke whose ends the rays move more than a sixth of a turn apart is not drawn (`rayTorn`), since a straight stroke would cross the shadow, and the same of a second image's ends round the centre.
- The rays leave alone what a shape holds (its places are laid on the screen) and what lives on the sheet or the lattice (diagrams, the lattice bent by its own law). The lines (the orbits' traces, the flows) are moved to their primary image and keep their light; they draw no second image.
- It is light bent by the hole: `advance` gates it by the lens and scales it by Lens Formed (`lensingFormed`).

Checked: `pnpm test` holds `rayImpact` against rays integrated directly, both images at sixteen points and more from 1.05 to 50 r_s; the table as the card reads it over 20 000 points; `imageShift` and `imageGain`, run from `BEHIND_GLSL` as a card rounds it, against rays followed directly from a camera 29 and 12 r_s off, at points from 1.8 r_s to 10 000 no more than 55 degrees off the camera's axis (`scripts/laws/rays.mjs`).

## One draw for both layers

The renderer binds the scene texture and the front scene texture side by side (`sceneBoth`) and fades and stamps both in one draw each: the stroke fragment shader writes two targets, a stroke into the one its vertex shader names (`v_front`), nothing into the other.

- The orbit, lattice and flow vertex shaders take their side from their own depth (`SIDE_GLSL`, `u_side`) and are drawn once into the two layers of lines (`linesBoth`).

Changes with it: a new thing drawn in strokes goes through the same fragment shaders (matter's or a line's), names its side and, when it is matter of the scene, takes its ends' places from `sideOf`. One draw serves both sides: a draw per side pays the vertex work twice (13% to 28% of the frame rate with the stars, 200 000 particles or the flows on).

## The composite

The pass reads the front layers where the pixel is (`layerPoint(frag)`), not along the bent ray, after the shadows, the lenses and the rings, behind `u_front`.

- The camera's zoom, jolt, lens fringe, exposure and the film act on them; the holes' absorption and bends do not. The matter front slides them by Front Waves (`u_front_waves`, its slide of the bent ray, `waveMoved`); a gravitational wave slides nothing ("Every gravitational wave"). The light in front adds to the rest in linear light, and the lines in front are kept as the brighter of two.
- When the front ends the front scene texture stays bound and fades with the scene's until it is dark (`frontLeft`), and is read until then.
- The sheet keeps a piece nearer than the holes uncleared (`v_front`).
