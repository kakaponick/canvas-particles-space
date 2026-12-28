# The Earth from a spacecraft

Needs `earth` above 0. The real Earth in the hole's stead, with its own size and pull, painted by a film's globe's laws and flown
over as a satellite flies: an Earth that must look real and fills the shot, or that matter falls to and circles. One held among
other shapes, or beside the hole, is a film's globe (craft/shapes.md).

Keys: `earth`, its light; whose maps `earthPlace`; the camera `earthLatitude`, `earthLongitude`, `earthHeight`, `earthLens`,
`earthDown`, `earthHeading`, `earthRoll`; its flight `earthCourse`, `earthTime`, `earthStretch`, `earthDissolve`; the sun
`earthSunAt`, `earthSunUp`; what stands over the ground `earthClouds`, `earthWind`, `earthAir`, `earthOzone`, `earthPhoto`,
`earthNight`; its camera's print `earthExposure`, `earthWhite`, `earthContrast`, `earthColor`, `earthClear`, `earthFalloff`.
Start from the preset nearest the shot: `Nile Delta`, `Red Sea`, `Pacific Dawn`, `Orbital Sunrise`, `Whole Earth`.

| The shot | Set over its preset |
|---|---|
| Down on the clouds from a window | `Nile Delta` with `earthDown` 80 |
| The front close, its shadows long | `Pacific Dawn` with `earthLens` 24, `earthDown` 27 |
| A crescent | `Whole Earth` with `earthSunUp` -40 |
| Another side of the world | `Whole Earth` with `earthLongitude`; `earthTime` 0 holds it there |
| Grains rising over the horizon at a station's height | `Nile Delta` with `fieldEnabled` true |

- **Matter obeys it as it does a hole**: the field (`fieldEnabled`), matter in orbit (`fieldOrbit`, over the equator) and the
  orbiting stars fall to it by its real G M, end in its air, go out of sight behind it and dark in its shadow. Lengths told in hole
  radii are the Earth's: `fieldOrbitRadius` 6.6 is a satellite's that stands over one place. `blackHoleSize` does nothing.
- **`earthTime` is gravity's clock too**: at 1 a fall takes minutes, so matter seen from afar needs 100 to 600. A stream's own
  speed is `baseSpeed`: seen in life's kilometers a second it is that pace over `earthTime`.
- **The field comes from where the camera looks as the flight starts**, so a camera that looks down sees what passes the Earth's
  far side. The presets set `fieldEnabled` false and `starsBrightness` 0: the sky beside a sunlit Earth is black on every
  photograph.
- **Show round it only what is there in life**: the real Earth has no ring and no dense stream of grains, and with one it reads as
  another planet.
- **Its picture is a finished print**, so the presets set `filmKnee` 0.99; at `filmKnee` 0.8, the default, the clouds go gray.
- **A place's fine maps end** some 20 degrees from its middle: `earthPlace` 1 holds the Nile, Sinai, the Levant and the
  Mediterranean's east, 2 the sea south of Alaska. Elsewhere, and from farther than some 5000 kilometers, `earthPlace` 0.
- **The photographs' light holds within some 60 kilometers of its place** and for its sun, and is gone by 200. `Red Sea`,
  `Pacific Dawn` and `Orbital Sunrise` start short of it and end inside the photograph's frame: a wider `earthLens`, another
  `earthHeading` or a longer `earthStretch` brings the frame's edge in as a seam. `earthPhoto` 0 leaves the globe's own light,
  which has none.
- **`Red Sea` has `earthClouds` 0**: its clouds are the photograph's, and a second set would burn over them. With `earthPhoto` 0,
  or its place or sun moved out of the photograph's hold, the ground is left with no cloud: set `earthClouds` 2 there.
- **The sun and the heading are told where the flight starts.** An hour of life turns the ground by 15 degrees under the sun, and
  at a station's height the sun rises or sets every 46 minutes; `earthTime` is how many times faster than in life both go.
- **`cameraYaw` and `cameraPitch` turn the camera's head over a place, and carry it round the whole Earth at `earthPlace` 0**, its
  lens keeping its angle to the ground; `cameraLookYaw`, `cameraLookPitch` and `cameraRoll` turn its head, `cameraZoom` narrows its lens, and the moves are in the Earth's
  radii: `cameraMoveIn` 0.05 flies 320 kilometers toward what it looks at.
- **A film that flies it takes a warm-up of 0**: a longer one flies the camera too, 7.2 kilometers a second at a station's height.
- A film draws every frame whole, its maps at full size: the clouds at `earthClouds` 3 take some 0.2 s a frame at 1080p.
  A film that shows two places reads both sets of maps before its first frame.
- A near star is a body of `starSystem` (sun.md) and goes before or behind the Earth by its place.
- A `supernova` stands at the Earth's own place, the larger hiding the smaller, the blast only until its fireball goes
  clear (`blast` 2.3 at the defaults): the Earth then shows through the gas. While the
  camera falls (`cameraFall`) the Earth is not drawn.
- Its credit: "NASA; NASA/JSC, Earth Science and Remote Sensing Unit".
