# The camera that goes down into the hole

Descent (`cameraFall`, `cameraFallFree`, `cameraFallLook`; `src/lib/falling_camera.ts`, whose header derives each law): the sky as a camera sees it on its way straight down to a hole that does not spin, hovering at each distance or in free fall from rest far away.

## Its rays, dark and light

- The falling camera's frame is the rain's (Painlevé 1921, Gullstrand 1922), smooth through the horizon; the hovering one's is the static observer's, which ends there. Nothing hovers at the horizon or inside, and its frame is black.
- **One law for both**: a ray seen psi from straight up has far away the energy E and moves in by P, each going straight with cos(psi), which four numbers hold (`fallFrame`). Its light is 1 / E times bluer, its path Schwarzschild's of b = L / E. A camera of another speed is four other numbers.
- **One integral, one text for every depth** (`fallPlunge`): a ray that turned nowhere is one `R_F` with real arguments from far away to 0.01 r_s, no difference of two near numbers in it. A ray past the photon sphere's b, seen from outside 1.5 r_s, takes the static lens's roots.
- **The dark** begins where b is the photon sphere's (`fallEdge`). Hovering, it is half the view at the photon sphere and closes over the camera, the sky a point overhead at the horizon. Falling, it stays under it: 42 degrees round straight down at the horizon, half the view at the middle.
- **A star is a point**: the bend moves it and multiplies its light by its image's size over its own, and leaves its size on the picture. So a sky squeezed into a ring is many faint stars, not specks under a pixel.
- **Colour**: a star's tint and the dust's starlight are black bodies of that colour's heat (`heatOfColor`), seen at g T; the nebula's two lines stand at another wavelength (`shiftedLine`), so overhead at the horizon they have gone into the infrared. What has no heat and no line (the web, the plasma, the grid) takes g^Beaming alone.

`Reads:` Orbit Angle and Elevation as the sky's turn, the head and the roll (`layFall`); Redshift and Beaming; the hole's Size only as whether there is one.

`Changes with it:` a light new to the sky joins `SKY_LIT_MAIN` with a shift of its own, or `SKY_FAR_MAIN`. A thing of the scene drawn from the falling camera joins `fallMain`, along its own rays.

`Checked:` `scripts/laws/fall.mjs` (each ray and the dark's edge against the photon followed back in the rain's coordinates from 20 to 0.02 r_s; the static camera's sky carried by the fall; the hovering camera's against it down to 1.01 r_s; the shift; the colours), the mirror rows `fallSweep` and `lineLight`.

`Gated:` a variant of the composite of its own (`FALLING_VARIANT`), wanted alone, so no other frame carries it. While it compiles the scene's own camera shows.

## What it leaves out

A first version, agreed with the operator (the yes and its facts over the module's code): the hole's spin, and everything but the sky, the field, discs, flows, stars in orbit, a second hole, the sheet, the title and a blast. They are stepped and not drawn.
