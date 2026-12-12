# A particle's light

## One shift of light

Light seen g times bluer is g^Beaming times brighter, 4 nature's (I / nu^3 is the same for every observer), and a black body at T is seen as one at g T. One GLSL text, `SHIFT_GLSL` (`shift_light.ts`), turns a shift into light and colour for every program that draws one: the step, the stroke, the composite.

- A shift is its doublings, log2 g, so a particle's Doppler (`motionShift`), its climb out of a well (`climbedBy`) and Expansion's stretch (`stretched`) add. Each lights it by `shiftLight`.
- A particle's Doppler is its motion as the observer at rest beside it counts it, the one the climb is taken by (`heldStill`): the part of the step's u along a hole's radius, dr / dtau, is 1 / sqrt(1 - r_s / r) times as large to that observer, the well Kottler's in a growing space. Then g = 1 / (gamma - u . n) (`motionShift`, with no difference of near numbers either way), n the way its light leaves it: with Ray Image each image's own ray (the stroke takes it anew for each), else the straight line to the camera.
- With the climb that is (1 - r_s / r) / (E - u_r n_r - sqrt(1 - r_s / r) u_t . n_t) for a body of energy E, which near a horizon is (1 - r_s / r) / (2 E) whichever way it falls; no speed is held short of light's, and the climb's doublings only at `LEAST_CLIMB`, where a horizon takes what climbs less. Round a hole that spins the observer turns with space, and the motion is taken as it is kept (F28 of `docs/physics_plan.md`).
- The camera stands at rest in the holes' wells, where its clock runs slower than a far one's, so all it sees comes in bluer, whichever way the light comes: by 1 / sqrt(-g_tt) of each well, 1 - r_s / D round a still hole (Kottler's in a growing space), 1 - r_s r / Sigma round a spin (whose lens draws the sky this camera sees, F33, "The lens"), the doublings to the power of Redshift, held at `LEAST_CLIMB` and added over two holes (`restWell`, `climbSeen`): 1.018 times from the default 28.9 r_s at Redshift 1, 1.22 from 3 r_s.
- `advance` works the camera's climb out once a frame from where its pose stands it, c - A^T b, by its true distance from each hole (`cameraClimb`), and every program that shifts light adds it: the stroke (`seenClimbing`), the lines (`u_seen`, in the screen's numbers), and the composite's traced disc (`discSeen`), Horizon Grid (the second hole's too), rings' light and neutron star's heat (`u_cameraClimb`). What the composite draws with no shift of its own takes its light, g^Beaming (`climbed` in `composite_shader.ts`): the sky, the title, the Lensed Grid and the blast's light on its dust and its core (all added in `emitted`), the progenitor and the glare, a white hole and a planet. The sheet's programs, drawn in the screen's numbers, are sent their colour at its brightness g^(Beaming / gamma) times (`drawGrid` in `particle_renderer.ts`; the flash's photons, the beams, the field's ring and Sheet Marks by their drawers' `seen`), as the lines are.
- A colour with no heat turns by the climb only where its turn has a rate a doubling: the Horizon Grid's, a whole turn a doubling. Every other stays as a far camera sees it, its light alone brighter: the sky's, the title's, the blast's, a planet's map, a white hole's, the sheet's, and the rings', which turn by their contrast squared, a look with no rate a doubling to add the climb's doublings to (F32, 12.12.2026). The background colour is the page's ground, shown with no scene too, and takes none.
- What has a heat is a black body: a disc's gas under Orbit Heat and Disc Heat at its share of Disc Temperature, the step handing the stroke the heat seen (`v_heat`, kelvin), which it colours by `heatColor`; a neutron star's surface by `shiftedHeat`.
- What has none, a colour of the palette, a ring's or the grid's, turns toward the ring's two side colours by `shiftTint`, a look: Doppler Tint for a particle (`v_style.w`), Disc Tint, the ring's contrast squared, Horizon Shift. The blast's show turns its colours toward the ember's by it too.
- The composite adds all it draws in light ("What the composite draws adds in light"), so the rings, the Horizon Grid, the traced disc and a neutron star's heat take `shiftLight` on that light.

Reads: Beaming (`particleBeam`, `s_beam`, `u_beam`), Disc Temperature (`discKelvin`, `s_discKelvin`, the stroke's `u_heatScale`, `u_discLook_kelvin` and `_scale`).

Changes with it:

- A new light that is shifted reads these functions; a colour turned by a shift anywhere else is a second writing. A new loop that shifts a particle by its motion hands the stroke that motion (`Stepped`'s `motion` and `doppler`), so each image takes its own ray. A new program that draws light adds the camera's climb as these do.
- Round a pair the camera's and a particle's climbs add the two wells, not the pair's lapse (F34, the yes over `cameraClimb` in `scene.ts`).
- The orbiting stars and the flows drawn as strokes are not shifted yet (F20).

Checked:

- `pnpm test`, the law "One shift of light" (`scripts/laws/heat.mjs`: g^4 at g = 0.5, 1 and 2 in every program at the defaults, the climb's g^4, a disc's gas Planck's at g T), and the mirror rows `shiftLight`, `shiftTint`, `heatColor` and `neutronLight`.
- The law "A particle's light is shifted along the ray that reaches the eye" (`scripts/laws/rays.mjs`) holds the step's shift, as a card rounds it, against null geodesics followed directly from cameras 29 and 12 r_s off: matter on a circular orbit at 6 r_s seen edge on and a fall from rest far away, by both images, within 0.00015 of g, the fall down to `LEAST_CLIMB`; the mirror `imageLeaving` holds each image's way against the ray's own.
- The law "A camera at rest in a hole's well sees all light bluer by its own climb" (`scripts/laws/rays.mjs`) reads the number `advance` hands each program from cameras 29, 12 and 3 r_s off, a body at rest 10 000 r_s out: the step's g and light, the lines' light and the traced disc's g within 1% of 1 / sqrt(1 - r_s / D); the mirror `neutronLight` holds the star's with it.
- The law "What the composite draws with no shift of its own comes in bluer by the camera's own climb" (`scripts/laws/light.mjs`) runs the composite's whole `main` for one pixel with the climb `advance` hands it from cameras 29, 12 and 3 r_s off, against none: the sky (the plasma, which `emitted` carries with the rest), a white hole, the blast's glare and a planet g^Beaming as bright, within 1e-5 in doubles and as a card rounds it, and the sheet's colour sent g^(Beaming / gamma).

Gated: `u_heatScale` costs a branch on `a_heat`; Disc Heat's black body only under `u_discLook_heat > 0`.

## A particle's light adds

A particle gives off its light whatever its speed: the stamp lays it over the capsule its disc sweeps in the frame, added in linear light (`particleFragmentShaderSource`, blend `ONE, ONE`), Light Energy times its light on each device pixel of its disc over a 60 Hz frame. A hundred particles in one place are a hundred times as bright, a fast one spreads its light along a longer stroke, and the frame rate changes nothing.

- A particle is a body seen from afar (`footprint`, `step_stroke.ts`): its disc's width goes as 1 / z from the camera, Size at the hole's depth straight ahead, and each pixel of it is as bright at any depth, so its light goes as the disc's area, the inverse square of its distance. Over a move at a steady pace from z0 to z1 the disc is 1 / sqrt(z0 z1) wide, the inverse square's mean over the move, so a frame's stroke lays all the light the move gave off. Off the picture's middle a flat picture stretches a body's image by D / z (D its distance) along the line from the middle: the disc is drawn round, of that ellipse's area, the yes over `footprint` saying what the round shape leaves out.
- A disc narrower than Min Size is drawn that wide, its light spread over it, as the stamp does under a device pixel: a body smaller than the least footprint keeps its light, and only its brightness on each pixel falls. Min Size 0, nature's, leaves the floor to the stamp's pixel.
- Depth Fade is the inverse square's power in multiples of nature's: each pixel's light goes as the disc's area to the power Depth Fade - 1, the area taken against the hole's depth, and Min and Max Opacity bound it before the spread. The pulse alone still grows with the share of the field's depth (`farShare`).
- Across the capsule each pixel row takes the area of the disc's strip on it (`rowChord`: the difference of two areas, `discArea`, up to `WIDE_DISC`, and past it three points of Gauss and Legendre, since a body near the camera is thousands of pixels across and two areas r^2 large kept no digits of a row's), swept along the stroke (`swept`, a second difference that never squares a wide disc's numbers), so a stroke lays its disc's area times its light at any length and width. A particle under a pixel wide is drawn a pixel wide, its light spread by its width squared.
- A stroke cut at the near plane (`kept` in `seenStroke`), the sheet camera's (`rideCut`) or the picture's margin lays only the share of its move left in view.
- Trails are half floats of linear light (`RGBA16F`) that keep e^(-rate frameScale) a frame, rate = -ln(1 - Trail Fade) (`trailRate`, Trail Fade 1 taken as 0.99); a stroke is weighted by the fade's mean over its frame, (1 - kept) / rate, so a steady light holds at Light Energy / rate at any frame rate.
- A frame's strokes go into layers cleared for the frame (`freshTexture`, `freshFrontTexture`; R11F_G11F_B10F), and the fade's one full-screen draw adds them into the trails, src + dst (1 - share) (`fadeFragmentShaderSource`): stamping straight into the half floats made the card read back every covered pixel, the stamp's main cost (`docs/frame_cost.md`, "The stamp's time, part by part"). One rounding to the layer keeps the steady light within 1.3%.
- The fade is owed until it comes to a halving (`OWED_MOST`, ln 2): meanwhile the fade adds the frame's light alone, the layers carry light at e^owed / 2 (`trailCarried`), and the composite takes it back (`u_trailScale`). A fade each frame stalled under half a half-float step at low Trail Fade and high frame rates.
- A fade takes 2^-24 besides its share (`FADE_FLOOR`), so no light that rounds to itself stays; the composite reads below 0 as none and past a half float's most (65 504, where the card clamps the blend) as that most, so the trails hold twice that at most (`TRAIL_MOST`).
- The composite adds the layer to the background in light (`scene` in `composite_shader.ts`), the front layer likewise, and all else it draws to them in light ("What the composite draws adds in light"); Highlight Knee rolls off what passes white.
- The orbits' traces, the lattice and the flows are lines (`lineFragmentShaderSource`), drawn anew each frame, the brighter of two in their layer.

Reads: Light Energy and Trail Fade, handed by `advance` (`frame.lightEnergy`, `frame.fadeRate`); each stroke's light is a share of Light Energy (`style.y`), its width `style.x`; Size, Min Size, Depth Fade, Min and Max Opacity (`s_lineWidth`, `s_minLineWidth`, `s_depthFade`, `s_minOpacity`, `s_maxOpacity`).

Changes with it:

- A new thing drawn as matter goes through the same stamp, its light a share of Light Energy; a diagram's line goes through the line shader.
- `fadeFrames` (`film_render.ts`), the frames a paused film's tail holds, reads the same rate: ln(light / `TRAIL_DARK`) / rate frames, the light the trails' brightest (`brightest`) or `TRAIL_MOST` where unread.
- What reads the trails' light reads it through `trailCarried` (`u_trailScale`, `readLight`), and a film's copy keeps what the trails owe (`save`), so a seek's frame is the render's.
- A NaN in a trail stays for good and shows black: a ratio the stamp hands asin or acos is clamped to [-1, 1], since Direct3D's division can make r / r exceed 1.

Checked:

- `pnpm test` (`scripts/laws/light.mjs`): a particle's light at 2, 4 and 8 times a distance is 1/k^2 of it within 1%, under Min Size too, a move from z to 2z lays the inverse square's mean over it, off the middle the light is the ellipse's area, and Depth Fade k makes it 1/z^2k (`footprint`, read in doubles and as a card rounds it); `strokeLight` sums to pi r^2 over the pixels, and a wide disc's rows (radius 4.5 to 3 000 px) to half its area and a row's pixels to twice its chord, within 1e-6 and as a card rounds it 1e-4, two half-frame strokes lay what one whole-frame stroke does, and the fade holds a steady light at Light Energy / -ln(1 - Trail Fade) at 30 to 240 frames a second.
- On the card, `node scripts/light.mjs`, the mean over five seeds: a particle's light falls as the inverse square of its distance, so the few nearest the camera carry much of a small field's light and one seed swings it (at 3 000 particles and 240 frames a second the seeds read 0.87 to 1.02 of 60's). At 60 frames a second the light per particle from 3 000 to 100 000 particles holds within 1.8% of itself, and 240 against 60 within 2% from 10 000 up (0.993, 1.005, 0.999; 12.12.2026, F10's commit).
- Waiting: at 240 frames a second the light per particle against 3 000 particles reads 1.043, 1.053 and 1.057 at 10 000, 30 000 and 100 000, past the 5%, since the five seeds' mean at 3 000 stands 3.8% under 60's; against 10 000 it holds within 1.4%. More seeds at the small count tell the reference's swing from a law out.

## What the composite draws adds in light

Light adds: two sources on one pixel give the sum of their lights. The composite works in light from the layers' read to the film: the trails' light and the background's (`scene`), the lines' layers, the sky, the Lensed Grid, the title, the blast's show, the shadows, the Horizon Grid, a white hole, the rings, the traced disc, a planet, a neutron star and the light in front, each added to the light behind it, and the gamma taken once, before the film's vignette, grain and knee (`composite_shader.ts`).

- A setting gives its colours and brightnesses, and a look its shape, in the screen's numbers: each light drawn is made light where it is read (`screenLight`, the number to `SCREEN_GAMMA`), so alone on black it shows as it did, and where two meet the screen shows (L1 + L2)^(1 / 2.2), not the sum of their numbers. A part a pixel draws many of adds them one by one: each background star's light is made so before the stars are summed.
- A share that hides what lies behind (a shadow's edge, the traced disc's cover, a planet's or a neutron star's rim) takes its share of the light behind; a brightness that dims a body's numbers (Planet, Neutron Star, the disc's share, the blast's exposure) dims its light by that share to the gamma.
- The lines' layers (the orbits' traces, the lattice, the flows) and the traced disc's map hold the screen's numbers, made light where they are read; the brighter of two lines is kept as before.
- Light Absorption is a look taken from the screen's numbers: the light is made them, darkened and made light again.

Reads: the gamma, `SCREEN_GAMMA` (`shift_light.ts`), and the camera's exposure as a multiple of light (`u_exposure`, the blast's exposure to the gamma, sent by the renderer).

Changes with it:

- A new light the composite draws is light when it is added: its look made light by `screenLight`, its shift by `shiftLight`; nothing is added in the screen's numbers before the gamma.
- The film (`FILM_MAIN`: the vignette, the grain, the knee, the letterbox) acts on the screen's numbers after the gamma; while the frame is bloomed or graded, the grain and the knee wait for the finish, which blooms and grades the light first (docs/scene/finish.md, "The finish works in light").

Checked: `pnpm test`, the law "What the composite draws adds in light" (`scripts/laws/light.mjs`): the composite's whole `main`, run for one pixel in doubles and as a card rounds it, shows a ring's line over the particles' light at three lights and three ring brightnesses as the sum of the two lights within 1e-5, and each alone as its screen's numbers give it.

Gated: what each part costs while it is drawn; a part that is off makes no light.
