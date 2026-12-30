# The Earth from a spacecraft

A body of `starSystem` with the `face` of `earth` (star-system.md): the real Earth with its row's size and pull, painted by a film's
globe's laws and flown round as a satellite flies: an Earth that must look real and fills the shot, that the Moon and the Sun rise
over, or that matter falls to and circles. One held among other shapes is a film's globe (craft/shapes.md); one small beside a hole,
its `light`, place, `radius` and `mass` its row's as any body's, is seen by the scene's own camera at `earthFlight` 0.

Keys: whose camera, `earthFlight`; whose maps `earthPlace`; the camera `earthLatitude`, `earthLongitude`, `earthHeight`, `earthLens`,
`earthDown`, `earthHeading`, `earthRoll`; its flight `earthCourse`, `earthTime`, `earthStretch`, `earthDissolve`; the sun
`earthSunAt`, `earthSunUp`; what stands over the ground `earthClouds`, `earthWind`, `earthAir`, `earthOzone`, `earthPhoto`,
`earthNight`; its camera's print `earthExposure`, `earthWhite`, `earthContrast`, `earthColor`, `earthClear`, `earthFalloff`.
Start from the preset nearest the shot: `Nile Delta`, `Pacific Dawn`, `Orbital Sunrise`, `Whole Earth`.

| The shot | Set over its preset |
|---|---|
| Down on the clouds from a window | `Nile Delta` with `earthDown` 80 |
| The Red Sea and Sinai in the station's own photograph | `Nile Delta` with `earthLatitude` 25.44, `earthLongitude` 28.2, `earthHeight` 422, `earthLens` 34, `earthDown` 31, `earthHeading` 29.85, `earthCourse` 43.5, `earthStretch` 150, `earthDissolve` 3, `earthSunAt` 168.19, `earthSunUp` 69.65, `earthClouds` 0 |
| The front close, its shadows long | `Pacific Dawn` with `earthLens` 24, `earthDown` 27 |
| A crescent | `Whole Earth` with `earthSunUp` -40 |
| Another side of the world | `Whole Earth` with `earthLongitude`; `earthTime` 0 holds it there |
| Grains rising over the horizon at a station's height | `Nile Delta` with `fieldEnabled` true |

- **The Moon and the Sun as they are** go round an Earth that is the list's first, `blackHoleSize` 0 (the film below). Their orbits' angles
  are told as the lens stands when the flight starts, so another heading or look down needs others: `cameraLookYaw`,
  `cameraLookPitch` and `cameraZoom` aim closer with the sky kept. A Moon on the line from the ground to the Sun throws its shadow
  there. A star in the list puts out the sun of `earthSunAt` and `earthSunUp`, which else lights the list's other worlds too.
- **The row's `mass` is the scene's light**: under `earthTime` a heavy row has a slow one. 1.45e-10 at a `radius` of 0.04 is nature's,
  for a sky with no matter; matter needs 0.00052 at a `radius` of 1, the presets' own.
- **Matter obeys it as it does a hole**, where it is the list's first body and `blackHoleSize` is 0: the field (`fieldEnabled`), matter in orbit (`fieldOrbit`, over the equator) and the
  orbiting stars fall to it by its real G M, end in its air, go out of sight behind it and dark in its shadow. Lengths told in hole
  radii are the Earth's at a `radius` of 1: `fieldOrbitRadius` 6.6 is a satellite's that stands over one place.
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
- **The photographs' light holds for their sun**: over the Earth's edge from any place, on the ground while it is seen from about the same side.
  The Red Sea's shot and `Pacific Dawn` start short of the photograph's place and end inside its frame: with a wider `earthLens`, another
  `earthHeading` or a longer `earthStretch` the frame sees past it, where its broad tone alone goes on. `earthPhoto` 0 leaves the
  globe's own light.
- **The Red Sea's shot has `earthClouds` 0**: its clouds are the photograph's, which is not laid while the globe draws clouds of its own. With `earthPhoto` 0,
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

Five sixths of a lap (a whole one takes 55 s), looking out to the side, square to the way flown: the Moon's shadow crosses North
Africa at 11 s, the Sun goes behind the edge at 30, red as it sets, and the two come out at 41 and 42:

```json
{ "duration": 46, "warmup": 0, "preset": "Whole Earth", "settings": {
  "earthLatitude": 0, "earthLongitude": -60, "earthHeight": 400, "earthCourse": 45, "earthHeading": 135, "earthDown": 4,
  "earthLens": 62, "earthTime": 100, "earthNight": 0.004,
  "starSystem": [
    { "name": "Earth", "face": "earth", "mass": 1.447e-10, "radius": 0.04 },
    { "name": "Moon", "mass": 1.78e-12, "radius": 0.010908, "closest": 2.41344, "tilt": 69.03, "phase": -109.819, "color": "#9a9590" },
    { "name": "Sun", "face": "sun", "mass": 4.8173e-5, "radius": 4.36792, "closest": 939.243, "tilt": 69.31, "phase": -108.902, "heat": 5772 }
  ] } }
```
