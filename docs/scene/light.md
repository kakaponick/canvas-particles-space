# A particle's light

## A particle's light is shifted by its own motion

With Doppler above 0 the step works out the Doppler factor of a particle's speed, the flight's with it, seen through this frame's pose (`dopplerShift`), lights it by its power Beaming and writes the doublings times Doppler Tint into the stroke (`v_style.w`), which the stroke shader turns toward the ring's two side colours. A particle that does not move is not shifted.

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
