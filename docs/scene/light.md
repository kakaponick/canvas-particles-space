# A particle's light

## One shift of light

Light seen g times bluer is g^Beaming times brighter, 4 nature's (I / nu^3 is the same for every observer), and a black body at T is seen as one at g T. One GLSL text, `SHIFT_GLSL` (`shift_light.ts`), turns a shift into light and colour for every program that draws one: the step, the stroke, the composite.

- A shift is its doublings, log2 g, so a particle's Doppler (`motionShift`), its climb out of a well (`climbedBy`) and Expansion's stretch (`stretched`) add. Each lights it by `shiftLight`.
- A particle's Doppler is its motion as the observer at rest beside it counts it, the one the climb is taken by (`heldStill`): the part of the step's u along a hole's radius, dr / dtau, is 1 / sqrt(1 - r_s / r) times as large to that observer, the well Kottler's in a growing space. Then g = 1 / (gamma - u . n) (`motionShift`, with no difference of near numbers either way), n the way its light leaves it: with Ray Image each image's own ray (the stroke takes it anew for each), else the straight line to the camera.
- With the climb that is (1 - r_s / r) / (E - u_r n_r - sqrt(1 - r_s / r) u_t . n_t) for a body of energy E, which near a horizon is (1 - r_s / r) / (2 E) whichever way it falls; no speed is held short of light's, and the climb's doublings only at `LEAST_CLIMB`, where a horizon takes what climbs less. Round a hole that spins the observer turns with space, and the motion is taken as it is kept (F28 of `docs/physics_plan.md`).
- What has a heat is a black body: a disc's gas under Orbit Heat and Disc Heat at its share of Disc Temperature, the step handing the stroke the heat seen (`v_heat`, kelvin), which it colours by `heatColor`; a neutron star's surface by `shiftedHeat`.
- What has none, a colour of the palette, a ring's or the grid's, turns toward the ring's two side colours by `shiftTint`, a look: Doppler Tint for a particle (`v_style.w`), Disc Tint, the ring's contrast squared, Horizon Shift. The blast's show turns its colours toward the ember's by it too.
- The composite adds the rings, the Horizon Grid and the traced disc in the screen's numbers, so they take `shiftScreen`, whose light is still g^Beaming; heat's light is worked out in light and then made the screen's numbers.

Reads: Beaming (`particleBeam`, `s_beam`, `u_beam`), Disc Temperature (`discKelvin`, `s_discKelvin`, the stroke's `u_heatScale`, `u_discLook_kelvin` and `_scale`).

Changes with it: a new light that is shifted reads these functions; a colour turned by a shift anywhere else is a second writing. A new loop that shifts a particle by its motion hands the stroke that motion (`Stepped`'s `motion` and `doppler`), so each image takes its own ray. The camera's own well shifts nothing yet (F29), the orbiting stars and the flows drawn as strokes are not shifted yet (F20), and what the composite draws adds in the screen's numbers, not in light (F22).

Checked: `pnpm test`, the law "One shift of light" (`scripts/laws/heat.mjs`: g^4 at g = 0.5, 1 and 2 in every program at the defaults, the climb's g^4, a disc's gas Planck's at g T), and the mirror rows `shiftLight`, `shiftTint`, `heatColor` and `neutronLight`. The law "A particle's light is shifted along the ray that reaches the eye" (`scripts/laws/rays.mjs`) holds the step's shift, as a card rounds it, against null geodesics followed directly from cameras 29 and 12 r_s off: matter on a circular orbit at 6 r_s seen edge on and a fall from rest far away, by both images, within 0.00015 of g, the fall down to `LEAST_CLIMB`; the mirror `imageLeaving` holds each image's way against the ray's own.

Gated: `u_heatScale` costs a branch on `a_heat`; Disc Heat's black body only under `u_discLook_heat > 0`.

## A particle's light adds

A particle gives off its light whatever its speed: the stamp lays it over the capsule its disc sweeps in the frame, added in linear light (`particleFragmentShaderSource`, blend `ONE, ONE`), Light Energy times its light on each device pixel of its disc over a 60 Hz frame. A hundred particles in one place are a hundred times as bright, a fast one spreads its light along a longer stroke, and the frame rate changes nothing.

- Across the capsule each pixel row takes the area of the disc's strip on it (`discArea`), swept along the stroke (`chordSum`), so a stroke lays its disc's area times its light at any length. A particle under a pixel wide is drawn a pixel wide, its light spread by its width squared.
- A stroke cut at the near plane (`kept` in `seenStroke`), the sheet camera's (`rideCut`) or the picture's margin lays only the share of its move left in view.
- Trails are half floats of linear light (`RGBA16F`) that keep e^(-rate frameScale) a frame, rate = -ln(1 - Trail Fade) (`trailRate`, Trail Fade 1 taken as 0.99); a stroke is weighted by the fade's mean over its frame, (1 - kept) / rate, so a steady light holds at Light Energy / rate at any frame rate.
- A frame's strokes go into layers cleared for the frame (`freshTexture`, `freshFrontTexture`; R11F_G11F_B10F), and the fade's one full-screen draw adds them into the trails, src + dst (1 - share) (`fadeFragmentShaderSource`): stamping straight into the half floats made the card read back every covered pixel, the stamp's main cost (`docs/frame_cost.md`, "The stamp's time, part by part"). One rounding to the layer keeps the steady light within 1.3%.
- The fade is owed until it comes to a halving (`OWED_MOST`, ln 2): meanwhile the fade adds the frame's light alone, the layers carry light at e^owed / 2 (`trailCarried`), and the composite takes it back (`u_trailScale`). A fade each frame stalled under half a half-float step at low Trail Fade and high frame rates.
- A fade takes 2^-24 besides its share (`FADE_FLOOR`), so no light that rounds to itself stays; the composite reads below 0 as none and past a half float's most (65 504, where the card clamps the blend) as that most, so the trails hold twice that at most (`TRAIL_MOST`).
- The composite adds the layer to the background in linear light and takes the gamma after (`scene` in `composite_shader.ts`), the front layer likewise; Highlight Knee rolls off what passes white.
- The orbits' traces, the lattice and the flows are lines (`lineFragmentShaderSource`), drawn anew each frame, the brighter of two in their layer.

Reads: Light Energy and Trail Fade, handed by `advance` (`frame.lightEnergy`, `frame.fadeRate`); each stroke's light is a share of Light Energy (`style.y`).

Changes with it:

- A new thing drawn as matter goes through the same stamp, its light a share of Light Energy; a diagram's line goes through the line shader.
- `fadeFrames` (`film_render.ts`), the frames a paused film's tail holds, reads the same rate: ln(light / `TRAIL_DARK`) / rate frames, the light the trails' brightest (`brightest`) or `TRAIL_MOST` where unread.
- What reads the trails' light reads it through `trailCarried` (`u_trailScale`, `readLight`), and a film's copy keeps what the trails owe (`save`), so a seek's frame is the render's.
- A NaN in a trail stays for good and shows black: a ratio the stamp hands asin or acos is clamped to [-1, 1], since Direct3D's division can make r / r exceed 1.

Checked:

- `pnpm test` (`scripts/laws/light.mjs`): `strokeLight` sums to pi r^2 over the pixels, two half-frame strokes lay what one whole-frame stroke does, and the fade holds a steady light at Light Energy / -ln(1 - Trail Fade) at 30 to 240 frames a second.
- On the card, `node scripts/light.mjs`: the light per particle from 3 000 to 100 000 particles within 5% of itself, and 240 against 60 frames a second within 2% from 10 000 up (a thousand particles swing up to 8% by seed, the few near the camera carrying most of the light).
