# The camera that goes down into the hole

Descent (`cameraFall`, `cameraFallFree`, `cameraFallLook`, `cameraFallTurn`, `cameraFallExposure`, `cosmicBackground`; `src/lib/falling_camera.ts`, whose header derives each law): the sky as a camera sees it on its way straight down to the hole, hovering at each distance or in free fall from rest far away; round a hole that spins by `src/lib/falling_spin.ts`.

## Its rays, dark and light

- The falling camera's frame is the rain's (Painlevé 1921, Gullstrand 1922), smooth through the horizon; the hovering one's is the static observer's, which ends there. Nothing hovers at the horizon or inside, and its frame is black.
- **One law for both**: a ray seen psi from straight up has far away the energy E and moves in by P, each going straight with cos(psi), which four numbers hold (`fallFrame`). Its light is 1 / E times bluer, its path Schwarzschild's of b = L / E. A camera of another speed is four other numbers.
- **One integral, one text for every depth** (`fallPlunge`): a ray that turned nowhere is one `R_F` with real arguments from far away to 0.01 r_s, no difference of two near numbers in it. A ray past the photon sphere's b, seen from outside 1.5 r_s, takes the static lens's roots.
- **The dark** begins where b is the photon sphere's (`fallEdge`). Hovering, it is half the view at the photon sphere and closes over the camera, the sky a point overhead at the horizon. Falling, it stays under it: 42 degrees round straight down at the horizon, half the view at the middle.
- **A star is a point**: the bend moves it and multiplies its light by its image's size over its own, and leaves its size on the picture. So a sky squeezed into a ring is many faint stars, not specks under a pixel. Its glow and rays are laid round where it is seen (`fallFrom`): the way round straight up is taken whole, the way out by the sweep's slope at the pixel. Cells are read by how squeezed the sky is there (`fallNarrow`), up to `BRIGHT_RINGS` of them away, and a glow fades out before the last.
- **Colour**: a star's tint and the dust's starlight are black bodies of that colour's heat (`heatOfColor`), seen at g T. What has no heat and no line (the web, the plasma, the grid) is starlight of the Sun's heat.
- **The nebula's gas is its whole spectrum** (`src/lib/gas_light.ts`): Orion's measured lines and the glow under them, read off a table at every shift, so where one line leaves the violet others come in from the infrared and the gas never goes dark. The settings' colours are what it shows unshifted. The colours still run through the spectrum with the shift: that is a line's own law.
- **A pixel beside the dark** takes in a strip of the sky that grows as the logarithm of what is left to the edge: a sixth of the way round a pixel from it, all of it over and over at it. `fallRead` cuts the lit part of the pixel into pieces and reads each as its strip by `textureGrad`, the way the sky goes by handed over by the ray (`fallDown`, `fallPace`, `fallAside`). From `FALL_EVEN` pixels off the edge the card's own footprint does as well and costs less; nearer, its block of 2 x 2 pixels shares no sky across the edge.
- **The cosmic background** is one black body of 2.725 K from every part of the sky, seen at 2.725 g: under some 1 000 K nothing, then more than all the stars' light on dust, red, orange and white, as the sky over a hovering camera closes under a degree. It lies behind the sky and its dust takes none of it. Its brightness against the nebula's is nature's, a full white of the scene's sky being the heart of Orion's (`FULL_NITS`, `src/lib/fall_light.ts`).
- **The exposure holds the mean brightness of the sky seen** (`meanLevel`), read off the settings alone, never off the picture: each light on by its strength, the gas's lines too, shifted, over the same light unshifted, averaged as the screen's number (light to 1 / 2.2) over every ray out to the dark's edge. Hovering, every ray is shifted alike and one is the mean; falling, the sky overhead stays darker than the rim beside the dark. The light's own mean is the thin rim's alone and leaves the rest black.
- **Look and Turn turn the head, so the sky with the hole**: the pass takes the camera's turn with both in it (`fallTurn`), Turn about the way out of the hole and Look from it, and what is overhead stays so whatever the camera looks at.
- **What a descent shows is read off the settings alone** (`src/lib/descent_camera.ts`): where its view ends, where the dark ends, whether the frame holds any sky. The hand (`docs/ux_scene.md`, "Down in the hole") and the film's check go by it.

`Reads:` Orbit Angle and Elevation as the sky's turn, the head and the roll (`layFall`); the spin and its axis as the camera sees them (`seeSpins`); Redshift and Beaming; the strengths of the sky's lights, for the exposure; the hole's Size only as whether there is one.

`Changes with it:` a light new to the sky joins `SKY_LIT_MAIN` with a shift of its own (`fallHeat`, `gasSeen`), or `SKY_FAR_MAIN`, and the exposure's sum (`FallLight`). A thing of the scene drawn from the falling camera joins `fallMain`, along its own rays, and a map it reads is read by `fallRead`.

`Checked:` `scripts/laws/fall.mjs` (each ray and the dark's edge against the photon followed back in the rain's coordinates from 20 to 0.02 r_s; the static camera's sky carried by the fall; the hovering camera's against it down to 1.01 r_s; the shift; the colours; the exposure against every ray of the sky counted by itself, and a black body's candelas against Planck's; a pixel beside the dark against 128 rays through it), the mirror rows `fallSweep` and `gasSeen`.

`Gated:` a variant of the composite of its own (`FALLING_VARIANT`), wanted alone, so no other frame carries it. While it compiles the scene's own camera shows.

## Round a hole that spins

- **One frame for both ways to be there** (`fallSpunFrame`): a boost along the hole's own two light rays, then one east; Doran's rain (2000) falling, the static observer hovering. It divides by 0 at no horizon. The falling camera's azimuth in the coordinates that run through the horizon is a closed quadrature, so the sky winds as it goes.
- **Where the camera's view ends**: hovering at the ergosphere, which over a pole is the horizon; falling at the second horizon, past which Kerr's inside is unstable. The frame is black from there. The sky over the ergosphere closes round the hole's own ray (up / gamma - beta east), where the ray's text takes 1 + east and 1 - beta by what is not near them, so floats hold it to a sky of a pixel.
- **The dark is a rule, not a table** (`fallSpunAim`): the light that circles for ever with a ray's lambda has one radius and one K, a cubic's root; the ray's own K against it says dark or sky, and its slope on the picture the edge's share of a pixel.
- **The way to the sky** (`fallSpunSky`): sixteen places of the radius's integral in the variable that opens the near double root, then the latitude as a point on the sphere, by the angle it goes. Good to 0.001 radian but within 0.05 r_s of a slow spin's second horizon.
- **Three rays a pixel**: the sky's step along each side of the pixel gives the star's place, its size and its light. The place is a straight line's, true near the star alone, so a bright star's glow ends within a cell of the squeezed sky, and by the ring it is still pinched.

`Checked:` `scripts/laws/fall.mjs` (each ray, its energy and the dark against the photon followed back in Kerr and Schild's coordinates from a camera whose legs are laid from the metric alone; the hovering camera's sky against the lens's Kerr ray; spin 0 against the still hole's), the mirror rows `fallSpunAim` and `fallSpunSky`.

`Gated:` a branch of the same variant, `u_fallHole_spin` above 0.

## What it leaves out

The dust's own heat, which lights the last degrees beside the dark in free fall, and the dust's dimming at each line's own wavelength (the yes and its facts over `src/lib/gas_light.ts`).

A first version, agreed with the operator (the yes and its facts over the module's code): everything but the sky, the field, discs, flows, stars in orbit, a second hole, the sheet, the title and a blast. They are stepped and not drawn.
