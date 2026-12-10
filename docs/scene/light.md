# A particle's light

## A particle's light is shifted by its own motion

With Doppler above 0 the step works out the Doppler factor of the speed a particle has, the flight's with it, seen through this frame's pose (`dopplerShift`), lights it by its power Beaming and writes the doublings times Doppler Tint into the stroke (the fourth number of `v_style`), which the stroke shader turns toward the ring's two side colours.

- A particle that does not move (Base Speed 0 at Inertia 0) is not shifted, and costs nothing beyond the gate.

## A particle's light adds

A particle gives off its light whatever its speed, and the stamp lays it over the capsule its disc sweeps in the frame, added to what is there in linear light (`particleFragmentShaderSource`, blended `ONE, ONE`): Light Energy times its own light on each device pixel of its disc over a 60 Hz frame. A hundred particles in one place are a hundred times as bright as one, a fast one spreads its light along a longer stroke, and the frame rate changes nothing.

- Across the capsule each row of pixels takes the area of the disc's strip on it (`discArea`), and along it that strip swept over the stroke's length, a box of the frame's motion (`chordSum`): the light a stroke lays sums to its disc's area times its light at any length, and a particle that stands still lays it on its disc.
- A particle under a pixel wide is drawn a pixel wide, its light spread by its width squared, so a particle's light goes as its disc's area at any width.
- A stroke cut at the camera's near plane (`kept` in `seenStroke`), at the sheet camera's (`rideCut`) or at the picture's margin lays only the share of the light of the part of its move left, so the picture gets the light of what stands in front of the camera and in its view.
- The trails are half floats of linear light (`RGBA16F`), and both layers keep kept = e^(-rate frameScale) of their light over a frame, rate = -ln(1 - Trail Fade) (`trailRate`), Trail Fade 1 taken as 0.99. A stroke's light is weighted by the mean of that fade over its frame, (1 - kept) / rate, so a light given off steadily is held at Light Energy / rate at any frame rate.
-  A frame's strokes go into layers of their own, cleared for the frame (`freshTexture`, and
  `freshFrontTexture` in front of the holes), and the fade's one draw over the screen adds them into the
  trails with the frame's fade, src + dst (1 - share) (`fadeFragmentShaderSource`), every frame. Stamped
  straight into the trails, a stroke had the card read back from the lit half floats every pixel it covered,
  in the order the particles come, and the stamp took 1.4 to 1.8 times one of master's kind (8 bits, the
  brighter of two); into a cleared layer, the fade's draw with it, 0.5 to 0.7 of F2's, and a whole step 1.28
  times master's kind at the defaults and 1.04 at 100 000 particles, where F2's took 2.39 and 1.46
  (docs/frame_cost.md, "The stamp's time, part by part"). The layers are R11F_G11F_B10F, 7 significant bits in
  red and green and 6 in blue: a frame's light rounded once to them keeps the trails' steady light within 0.6%
  in red and green and 1.3% in blue at every Trail Fade and frame rate, the most where faint strokes fall in
  one frame on a pixel others lit a thousand times brighter, and within 0.05% where a few strokes of like
  light do (a model of the card's rounding); the trails' half floats round the sum.
- The fade is owed, and taken once it comes to a halving (`OWED_MOST`, ln 2): until then the fade's draw adds the frame's light alone (share and step 0), and the layers hold their light carried at e^owed / 2 of it (`trailCarried`), the stamp is handed its light so and the composite pass takes it back (`u_trailScale`). Faded every frame by that frame's share, a light near its steady level stood still where the share fell under half a step of a half float's 10 bits, short of the steady light by 0.3% at the defaults, up to 7% at Trail Fade 0.03 and 6 to 27% at 0.01 on a 240 or 360 Hz display (a model of the card's rounding); a fade of a half moves whatever a half float holds, and the trails come within 0.35% of the steady light at every Trail Fade from 0.03 (1.6% at 0.01 at 240 Hz).
- A fade takes 2^-24 besides its share (`FADE_FLOOR`), so no light that rounds back to itself stays; what goes below 0 the composite reads as none, and what is past a half float's most (65 504, where the development machine's card clamps the blend) as that most before the share it is carried at is taken back, so the trails hold twice that at most (`TRAIL_MOST`).
- The composite adds the layer to the background in linear light and takes the gamma after (`scene` in `composite_shader.ts`), and adds the light in front of the holes the same way; Highlight Knee rolls off what passes white.
- The orbits' traces, the lattice and the flows are lines (`lineFragmentShaderSource`), drawn anew each frame and kept as the brighter of two in their layer.

Reads: Light Energy and Trail Fade, which `advance` hands the renderer (`frame.lightEnergy`, `frame.fadeRate`); the step gives each stroke its light as a share of Light Energy (`style.y`).

Changes with it:

- A new thing drawn as matter goes through the same stamp, its light a share of Light Energy; a diagram's line goes through the line shader.
- `fadeFrames` in `film_render.ts`, the frames a paused film's tail holds, reads the same rate: a light fades under half an 8-bit step (`TRAIL_DARK`) in ln(light / TRAIL_DARK) / rate frames, the light the brightest the trails hold where the tail begins, which a pass over them reads (`brightest` in the renderer), or the most they can hold (`TRAIL_MOST`) where it is not read; the front layer is let go by the most and the dark.
- What reads the trails' light reads it through `trailCarried` (the composite's `u_trailScale`, `readLight`), and a film's copy keeps what the trails owe (`save`), so a seek's frame is the render's.
- A NaN in a trail stays there for good (a fade keeps a share of it), and the composite shows it black: a ratio the stamp hands asin or acos is held within [-1, 1], since Direct3D divides by a reciprocal and r / r can come out over 1.

Checked:

- `pnpm test` (`scripts/laws/light.mjs`): `strokeLight`, cut out of the stamp's text, summed over the pixels is pi r^2 to 3e-15 in doubles and 7e-7 as a card rounds it, for discs 0.5 to 3 px in radius, still or 0.004 to 41.3 px long, wherever they stand on the pixels; two strokes of half a frame at half the light lay on each pixel what the whole frame's stroke lays, to 2e-14; and what the renderer hands the stamp and the fade holds a steady light at Light Energy / -ln(1 - Trail Fade) to 3e-16 at 30, 60, 144 and 240 frames a second.
- On the card, `node scripts/light.mjs` (AMD Radeon, ANGLE on D3D11, 1920×1080, 4 s warm, 2 s read eight times), the default flight: the light per particle from 3 000 to 30 000 lies within 3.2% of 100 000's at 60 frames a second and within 4.7% at 240, and a thousand particles' within 3.6% and 3.3% over seeds 11 to 14, each seed up to 8% off, since the few particles near the camera carry most of the light. 240 against 60 is 0.985 to 0.988 from 10 000 up, and 0.929 to 1.019 for a thousand.
- A disc in orbit (Orbit Radius 5, Spread 4, Pitch 62, Base Speed 0): the light per particle within 3.7% from 1 000 to 100 000 at both rates, 240 against 60 0.981 to 0.988.
- The frame's layer and the fade owed against F2's fade every frame (`26d837e`), `node scripts/light.mjs` on the same card, 24 000 and 100 000 particles, seed 11: at the defaults (4 s warm) 240 frames a second against 60 is 0.983 and 0.994, F2's 0.975 and 0.982, the light within 0.8% of F2's at either rate; at Trail Fade 0.02 (14 s warm) 0.990 and 0.984, where F2's was 0.938 and 0.927, its trails short of their steady light at 240 Hz by more than the 5% the light holds to.
