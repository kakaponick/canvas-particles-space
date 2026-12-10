# What stands in front of the holes

## Sides

`advance` hands the step the nearer hole's distance from the camera (`frontAway`, 0 with no hole and with a hole behind the camera), and each end of a stroke takes its side by its own depth: a stroke whose start is nearer than that writes its opacity below 0, and one whose ends are on two sides names where along it it crosses, which the stroke fragment shader cuts it at (`stroke` in `step_stroke.ts`, `v_cut`).

- Something between two holes is behind the nearer alone, and is the lens's only where that hole's lens reaches it on the picture (`frontReach`, `frontLetGo`, each hole's own distance in `holeFront`, `companionFront`), since the layer behind is read through both lenses and would bend the farther hole's own matter by its own lens.

## The band

The boundary is a band, not a plane: over Front Depth (`frontDepth`) behind the hole the share seen through the lens grows as a thin lens's bend does, raised to Front Curve, and what is seen within a shadow there, a spinning hole's outline read from its texture, is the lens's (`BEHIND_GLSL`, one text for the step and the line shaders).

- A particle of the field or a flow goes wholly to one side past a share of its own (`ownShare`), a trace or a lattice line into both layers at their shares, each end at its own.

## The image

The layer behind is read as sky infinitely far away, which is nowhere near where light from matter near a hole arrives from. With Ray Image (`rayImage`, 1 the real thing) what stands within Image Reach of a hole by the true distance (`rayReach`, let go over Front Let Go times it) is drawn in front whole, whatever its depth, at its primary image.

- A point r from a Schwarzschild hole, at the angle psi from the direction hole to camera, is seen by the null geodesic through it, u'' + u = 1.5 u^2 with u = r_s / r, which reaches a far camera with an impact parameter b(r, psi): the point stands b from the hole's centre on the picture, on its own side, and the shadow's edge is b = sqrt(27) / 2 r_s.
- `src/lib/ray_image.ts` finds b in closed form (Carlson's R_F above the photon sphere's impact parameter, a sum for the rays that fall) and tabulates what the lens adds to the straight projection r sin(psi) as a multiple of the weak field's closed form, K / (2 (b0 + sqrt(b0^2 + K))) with K = 2 r r_s (1 - cos psi)^2, over sqrt(r_s / r) and psi: 1 far away, 1.58 at most, so the table has no far edge and goes over into the thin lens by itself.
- `rayShift` in `BEHIND_GLSL` reads it (unit 20, 32-bit floats, sent before the step the first time it is needed) and moves an end outward along the line on the picture from the hole's centre through its straight projection, the place and the angle taken from the end's place on the picture and its depth (`fromHole`), so the step and every line shader read one text.
- The camera is the 3D camera's own: the bent ray leaves a camera D away having already turned by what the lens adds over D, so the sum is read a second time that much farther round, from a first guess by the weak lens of a camera at D, and a secant's step gives the place (within 0.01 of a shadow's radius of the ray found directly for a ring 4 radii out seen from 23 radii, 0.08 from 9).
- A spinning hole takes the same table in the measure of its own outline (`shadowToward`); an end within reach of either of two holes is moved by both.
- What passes straight behind a hole sweeps round its ring, and a stroke whose two ends the rays move more than a sixth of a turn apart is not drawn (`rayTorn`), since a straight stroke between them would cross the shadow.
- The rays do not move what a shape holds (its places are laid on the screen), what lives on the sheet or the lattice (diagrams, the lattice bent by its own law).
- It is light bent by the hole: `advance` gates it by the lens and scales it by Lens Formed (`lensingFormed`).

Checked:

- `pnpm test` holds `rayImpact` against rays integrated directly, u'' + u = 1.5 u^2 stepped from the camera, to 0.03% of b at sixteen points from 1.05 to 50 Schwarzschild radii, and the table as the card reads it to 0.05% of b over 20 000 points.

## One draw for both layers

The renderer binds the scene texture and the front scene texture side by side (`sceneBoth`) and fades and stamps both in one draw each: the stroke fragment shader writes two targets, a stroke into the one its vertex shader names (`v_front`) and nothing into the other, which the light added leaves as it was.

- The orbit, lattice and flow vertex shaders take their side from their own depth (`SIDE_GLSL`, `u_side`) and are drawn once into the two layers of lines (`linesBoth`).

Changes with it:

- A new thing drawn in strokes goes through the same fragment shaders (matter's or a line's), names its side and, when it is matter of the scene, takes its ends' places from `sideOf`; drawing a buffer once for each side costs the vertex work twice, which was 13% to 28% of the frame rate with the orbiting stars, 200 000 particles or the flows on.

## The composite

The pass reads the front layers where the pixel is (`layerPoint(frag)`), not along the bent ray, after the shadows, the lenses and the rings, behind `u_front`.

- The camera's zoom, jolt, lens fringe, exposure and the film act on them, the holes' absorption and bends do not, and the matter front slides them by Front Waves (`u_front_waves`, what it slid the bent ray by, `waveMoved`); a gravitational wave slides nothing ("Every gravitational wave"); the light in front is added to the rest in linear light, and the lines in front are kept as the brighter of two with it.
- When the front ends the front scene texture stays bound and fades with the scene's until it is dark (`frontLeft`), and is read until then.
- The sheet keeps a piece nearer than the holes uncleared (`v_front`).
