# A planet that wears a map

A face of the star system's list ([star_system.md](star_system.md), "wears a face"): a body whose `face` is `planet` is drawn by the list's own pass on the list's lattice, before or behind the others, bent by the holes and in the shadow of what stands before its star, wherever it stands: alone at the centre, on an orbit, or in a hole's stead with that hole's mass. Its place, mass, size and light are its row's. Its look is the scene's (the Planet category), one look for every body that wears it.

## Its map lies in the scene

`turnPlanet` (`src/lib/planet_turn.ts`) lays where the map's three directions point: a camera at rest that has the planet in the middle sees Facing Latitude and Facing Longitude there and north Roll to the left of up. Any other place or camera sees the same planet from its own side. Planet Spin is run up on the scene's clock (`planetTurned`) and taken back by the time the body's light was on its way.

- **As much of the world is seen as is seen from there** (`BODY_PLACE_MAIN` of `system_shaders.ts`, every world's and star's): from D off a ball of the radius R the cap out to acos(R / D). A body's own mass shows more of it (`faceTurn`, the whole turn out to a far eye), less what the ray has still to turn past the camera, r_s / b (1 - cos) at first order in the mass.
- **The map is read by how far its place moves from pixel to pixel** (`mapAt`, `textureGrad`), taken before the pixels outside the face are left out, so the seam at 180 degrees and the rim are read as finely as the rest.

Checked: `scripts/laws/planet.mjs`: the directions at three cameras, alone and on an orbit; the turn of a second; the place against the ray followed out to a camera 3, 8 and 40 radii off, down to 3 of the body's Schwarzschild radii, within 1e-3 of a radian; the map's coordinates across the seam.

## The list's stars light it, or a sun of its own

`planetLit` (`planet_shaders.ts`) sums the stars as any world's light is summed ([system_light.md](system_light.md), "A world shows the light of the system's stars alone"), with Night Light in Fill Light's stead.

- **While the list has a planet and no star, the planets' own sun lights every world of it** (`sunOfPlanets`, Sun Across and Sun Up): it stands in each world's own place of the table of stars, 1e5 r_s off and as wide as the Sun is seen from the Earth, so a moon throws its shadow by the same sum. A star in the list puts it out.
- **Its air is a tint of the rim toward Air Color**, a look: each star's light from Twilight From to Twilight Full of its height, over the share pow(1 - cos, 2.5) of the way out.
- Tilt Parallax swings the camera round the planets with their own sun, and not where a star of the list lights them: the star would stand still on the picture.

Checked: the same file: the light by the sun's height, Night Light, the glow, a moon's shadow on it and the moon lit from the same side, a star in the list's own.

## Its map is handed over

The scene reads no network: the page reads `public/maps/earth.jpg` the first time a list has such a body, a film's render before its first frame if any list of the film has one, and each gives it to `scene.setPlanetMap`, which keeps it for a rebuilt renderer. Until it comes the ball is ocean blue.

Reads: unit `planetMap`, mipmapped, wrapping in longitude, by the planet's own program alone.

Changes with it: the real Earth ([earth.md](earth.md)) stands in the hole's stead by its own size and share of a hole's mass (`layStead`), by laws of the main body that take a mass (`massShare`, `s_holeMass`).

Gated: its program is started by the first frame that shows such a body (`looks.planet` of `system_pass.ts`), a part of its own in `PROGRAM_PARTS`.
