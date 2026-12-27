# The Earth from a spacecraft

The real Earth as a body of the scene (Earth's Light above 0, `earth`): flown over at a station's height, from a satellite's
or seen whole. What it looks like is the film's globe (`film_globe.ts`, `docs/film_rules/frame.md`): both are painted by
`globe_draw.ts`, its air, sea, clouds and photographs' light by the `globe_*.ts` that text names, so a law of the Earth's look is
settled there. The planet in the hole's stead ([planet.md](planet.md)) is another body with another drawing.

## It stands in the hole's stead with its own size and mass

`standEarth` (`src/lib/earth.ts`), the first stage of `advance` after its clocks, since the pair, the world's light and the step
all go by what it lays.

- **Its radius is the main body's shadow radius**, the unit of every length counted in the hole's radii: its size on the picture
  follows from Earth Height and Earth's Lens (`focalOf` in `camera_pose.ts`), and Black Hole Size is not read.
- **Its mass is the Earth's own G M on the clock of Earth's Time**, handed on as the share a planet's is (`layStead` in
  `hole_stead.ts`). So the field's step, matter born in orbit and the orbiting stars pull by the laws they have. The world's light
  is quickened to `LIGHT_LEAST` times what skims the ground, so matter falls as Newton has it at any Time.
- **It takes what reaches the air that burns it** (`EARTH_BURNS`), or the ground at Earth's Air 0; matter in orbit goes round its
  equator, and is lit by the sun, not by a disc's heat.
- **It hides and shades** (`step_earth.ts`, behind the gate `STEP_EARTH`): a stroke ends at the ball's edge as the camera sees it,
  and in the Earth's shadow its light fades as the sun's disc goes behind the edge, down to Earth Night Light. The stars' traces
  and the flows are parted before it and behind it (`sortByEarth`).
- **Nothing of a hole is drawn there**: from `moveSystem` on the frame's `horizon` is 0, so no shadow, ring or lens is.

Changes with it: a new stage that reads `horizon` before `moveSystem` reads the Earth's radius, one after it none; a new law of the
step that draws a stroke past `seenStroke` hides it by `earthOver`.

Checked: `scripts/laws/earth.mjs`, by the step's own text: the station's and a navigation satellite's periods at five heights,
lenses and Times, the hidden and the shaded against rays tried point by point; `scripts/laws/gates.mjs`.

## Its camera is a free body, the sun fixed among the stars

- **It goes round the Earth's middle on a circle** at the pace gravity gives its height, while the Earth turns under it once a
  sidereal day. Its lens keeps its angle to the way flown, as a station's window does. Earth's Time runs all of it.
- **The scene's camera is that camera.** At rest it is the spacecraft as the flight starts: its sight is the scene's line of flight,
  so the field comes on from where it looks, and the Earth's middle stands below it, Black Hole Depth off.
- **The viewer's own turns and moves go over the flight** (`carryCamera`): Move In flies toward what it looks at, Look and Roll turn
  its head, Zoom narrows its lens. Orbit Angle and Elevation turn its head too over a place, whose fine maps end some 20 degrees
  off, and carry it round the whole Earth (`earthPlace` 0). The painter's camera is read back off the pose (`layEarth`).
- **Latitude, longitude, heading and the sun are told for the flight's start**; aimed anew, it starts over.
- **Past Stretch the ground starts over**: the first view comes in over the last one, which flies on meanwhile. A place's fine maps
  end some way on, and a photograph's frame sooner. The camera and the matter go on: the Earth alone is turned back. Past
  `CARRIED_MOST` the camera goes back too, with a cut, or it would leave the field.

Its simplifications, each with its facts and its yes, stand at the head of `src/lib/earth.ts` and over `sortByEarth`.

Changes with it: the presets that start before a photograph's place are aimed anew when the pace changes.

Checked: `scripts/laws/earth.mjs`, against `globeView`, the station's and two satellites' periods, and a sidereal day; the painter's
camera against the scene's pose under the viewer's turns, a lap and a long lens.

## A picture is painted over many frames and laid from where the camera is now

The globe reads sixteen maps, every unit a shader has, so `earth_painter.ts` paints it in a WebGL context of its own and
`earth_pass.ts` takes the canvas into a layer of `ARRAY_UNITS.earthPictures`.

- **A strip of rows a frame** (`PIXELS_CLOUDED`, `PIXELS_CLEAR`), so a picture that takes a tenth of a second costs a frame a
  millisecond. Clouds gone through more finely come less often and cost a frame no more.
- **Each pixel is looked up by its ray**: down to the clouds' height, and that place in the picture's own camera. So a picture a
  second old shows no lag, and the next one comes in through the time it was painted in.
- **A camera that turns past what is painted** gets a rough picture first (`TURNING_SHARE`). It is told by the places in the
  frame's corners: over a world that turns, the directions alone pass a long lens's edge in a frame.
- **A frame drawn whole** (a film's render) has its picture painted from its own camera there and then, so nothing of an earlier
  frame is in it, and a film draws the same bytes.
- **It takes the supernova's place in the composite** (`showLayers`), unbent: over the sky, the hole and its lens, under the light of the strokes, which
  adds. A blast, its dust, a
  neighbour star, a near star and a fall into the hole each leave it out.

Changes with it: `EARTH_LOOK`, what a picture takes from the settings as it is; `by` in `earth_pass.ts`, what a new picture is told by.

Gated: at `earth` 0 nothing of it is fetched, built or drawn. What it costs: `docs/frame_cost.md`, "The Earth".

## Its maps are the films', worn a place at a time

`src/lib/earth_places.ts` lists each place's maps, photographs and the size the live page keeps of each (`live`); a film's render
takes them whole.

- **The page hands the painter over** (`scene.setEarth`), once it wears the place shown: `earth_load.ts` keeps one, has it wear the
  next place, and lets it go once the Earth has been off for `KEPT_MS`. A film makes one for each place it shows.
- **A worker reads them** (`earth_reader.ts`) and the page sends the card a strip a frame: sent from a bitmap, each strip cost a
  frame a tenth of a second.
- **A photograph's light holds near its place and sun** (`PHOTO_NEAR`, `PHOTO_SUN` in `earth_painter.ts`). One of colour alone comes in after
  it, since a globe wears one at a time: a gap between the two keeps the change from jumping.
- **A photograph drawn over clouds in the round lights them twice** if it was read off a globe without them: `nile_light.jpg`
  was, so a preset under it sets Clouds to none.

Changes with it: a new place is a line of `EARTH_PLACES`, its entry in `PLACES`, its presets and their stills. A frame wider
than a photograph shows the photograph's edge: `wanted` in `films/pictures/photos/<name>.json` is the columns it tells.
