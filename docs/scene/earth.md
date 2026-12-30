# The Earth from a spacecraft

The real Earth, a face of the star system's list ([star_system.md](star_system.md), "wears a face"): a body whose `face` is `earth`, flown over at a station's height, from a satellite's or seen whole. What it looks like is the film's globe (`film_globe.ts`, `docs/film_rules/frame.md`): both are painted by
`globe_draw.ts`, its air, sea, clouds and photographs' light by the `globe_*.ts` that text names, so a law of the Earth's look is
settled there. Its look is the scene's (the Earth category), one look for the one that is painted.

## Its place, its radius and its mass are its row's

`standEarth` (`src/lib/earth.ts`), the first stage of `advance` after its clocks, since the pair, the world's light and the step
all go by what it lays.

- **One row is painted** (`chooseGlobe` of `system_light.ts`): the flight's, or with none the one the camera is nearest. Every other wears a planet's map turned as the Earth is, and so does one in a hole's stead, which has the hole's mass, and one behind the hole: the painter's rays are straight.
- **With no hole the list's first row is the centre.** An Earth there is the main body by its own Mass (`earth.central`, `STANDS_FIRST` of `system_motion.ts`, `layStead`): the field's step, matter born in orbit over its equator, lit by the sun and not by a disc's heat, and the orbiting stars pull by the laws they have, and its air takes matter `EARTH_BURNS` up. On an orbit it pulls and takes matter as any body of the list does, at its ground.
- **It hides and shades** (`step_ball.ts`) wherever it stands: a stroke ends at the ball's edge as the camera sees it, by the law of any ball there
  ([bodies.md](bodies.md), "An opaque ball at the centre hides matter"), and in the Earth's shadow its light fades as the sun's disc
  goes behind the edge, down to Earth Night Light (`STEP_EARTH`).
- **Nothing of a hole is drawn at an Earth in the centre**: from `moveSystem` on the frame's `horizon` is 0, so no shadow, ring or lens is.

Changes with it: a new stage that reads `horizon` before `moveSystem` reads such an Earth's radius, one after it none.

Checked: `scripts/laws/earth.mjs`, by the step's own text: the station's and a navigation satellite's periods at five heights,
lenses and Times, the hidden and the shaded against rays tried point by point, which of two rows is painted; `scripts/laws/gates.mjs`.

## The flight is a camera that goes round a row

Camera (`earthFlight`): the scene's own, or the spacecraft's, which goes round the first such row.

- **Earth Height gives the scene its size**: the camera rests Black Hole Depth from the Earth's middle, so the row's radius on the picture follows from the height and Earth's Lens (`focalOf` in `camera_pose.ts`), and by its Radius every other length. Black Hole Size then says only whether a hole is there.
- **It goes with its row** (`rideRow`): once the list has moved, the camera moves by as much as the row has, in the scene's axes, and sees the row where it stood. The matter, the holes and the others keep their places. The lengths of a step stay round the centre, so matter is for an Earth that stands there.
- **Earth's Time is the clock of the whole list.** The world's light is laid so that the row's own Mass turns what skims its ground as fast as in life, that many times quicker. With no flight the light is the scene's and the Earth turns by what its Mass makes of it (`earthClock`).
- **The row's Mass is how fast that light goes.** A row as light as nature's (`EARTH_DEEP`: 1.39e-9 of its radius is its Schwarzschild radius) has nature's light, by which the Moon's month, the year, the light's delay and the aberration come out; no row is lighter. Matter needs `EARTH_MATTER_MASS`, whose light is 100 times what skims the ground: the card's 32-bit numbers would not tell a grain's energy from rest under nature's.
- **It goes round the Earth's middle on a circle** at the pace gravity gives its height, while the Earth turns under it once a
  sidereal day. Its lens keeps its angle to the way flown, as a station's window does.
- **The scene's camera is that camera.** At rest it is the spacecraft as the flight starts: its sight is the scene's line of flight,
  so the field comes on from where it looks, and the Earth's middle stands below it, Black Hole Depth off. So a body's orbit is told in the axes of the lens as the flight starts: another heading, or another look down, is another sky.
- **The viewer's own turns and moves go over the flight** (`carryCamera`): Move In flies toward what it looks at, Look and Roll turn
  its head, Zoom narrows its lens; the moves are in the Earth's radii. Orbit Angle and Elevation turn its head too over a place, whose fine maps end some 20 degrees
  off, and carry it round the whole Earth (`earthPlace` 0). The painter's camera is read back off the pose (`layEarth`).
- **Latitude, longitude and heading are told for the flight's start**; aimed anew, it starts over. With no flight the place told stands in the middle of what the resting camera sees.
- **Past Stretch the ground starts over**: the first view comes in over the last one, which flies on meanwhile. A place's fine maps
  end some way on, and a photograph's frame sooner. The camera and the matter go on: the Earth alone is turned back. Past
  `CARRIED_MOST` the camera goes back too, with a cut, or it would leave the field.

Its simplifications, each with its facts and its yes, stand at the head of `src/lib/earth.ts` and over `sortByCentre` (`src/lib/centre.ts`).

Changes with it: the presets that start before a photograph's place are aimed anew when the pace changes.

Checked: `scripts/laws/earth.mjs`, against `globeView`, the station's and two satellites' periods, and a sidereal day; the painter's
camera against the scene's pose under the viewer's turns, a lap and a long lens; the month, the year and light's speed on the Earth's own mass; one sky seen from an Earth at the centre and from one on its orbit round the Sun.

## The ground goes with the hand

`layUnderHand` of `earth.ts`, asked by the page through `scene.seeGround`: how fast the ground goes where the hand holds it, at any Zoom, height
and lens.

- **A drag turns the view and a slide moves it** by what keeps the place under the pointer there, a turn never faster than round the
  hole. Over a place the camera turns its head, so the angles go the other way than over the whole Earth, which it circles.
- **A key's step is as much of the frame at any Zoom**: 80 CSS pixels of the ground (`GROUND_KEY_PIXELS`), with Shift 16, a step of the
  cluster's buttons 240. An arrow looks the way it points. Mouse Look slows as the Zoom grows.
- **What is said is finer than the sliders' digits**, which stand still through a long lens: hundredths of a degree, kilometres.

- **A globe with a map that stands at the centre with no hole goes the same way** (`globeAlone`, `layGlobeUnderHand`): the preset Earth. Its pan
  is counted as the camera's moves are, so a zoom comes nearer the place under the pointer there too.

Changes with it: a new way to turn or slide the view asks it too.

Checked: `scripts/laws/earth.mjs`: a place of the ground after a turn and a slide, over a place, the whole Earth and the globe, up to Zoom 40.

## The list's star lights it, and its air colours the list

- **The star that throws the most light on it is its sun** (`sunOfEarth`), where it is drawn: the painter's, and the one matter's shadow goes by. Its strength and its colour over the Sun's go into the print.
- **With no star in the list the sun is told by two angles** (Sun Direction, Sun Height) over the ground the flight starts from, and it lights the other worlds of the list too, before a planet's own.
- **What stands before the star throws its shadow in the pass, not in the picture** (`openAt`, `shaded` of `earth_light.ts`): each pixel asks the list's own light law (`starOpen`) at its place on the ground, and the print is unrolled, brought down and rolled off again. The Moon's shadow crosses the ground at some 0.6 km a second: a picture a second old holds it 60 km behind at Earth's Time 100 and 1800 at 3000, where its dark middle is under 270 km wide.
- **A body behind the edge is seen through the air, each colour by its own share** (`tintAt`, `air_edge.ts`): the layer over it holds one share for all, so a second draw multiplies the list's layer. A sun goes blue through the ozone some 25 km up and red over the ground.

Changes with it: another way of the globe to print light (`developed`) changes `shaded`, which undoes it.

Checked: the same file: the way to the star against the one drawn, the hours it is hidden, its light by distance and heat, the shadow against the star's disc tried point by point, a print brought down against the globe's own at that light, the edge's shares against the ray's own sum and Chapman's depth.

Gated: with no body before the star `u_bodyShades` is 0; the second draw is made while a body is behind the edge.

## A picture is painted over many frames and laid from where the camera is now

The globe reads sixteen maps, every unit a shader has, so `earth_painter.ts` paints it in a WebGL context of its own and
`earth_pass.ts` takes the canvas into a layer of `ARRAY_UNITS.earthPictures`.

- **A strip of rows a frame** (`PIXELS_CLOUDED`, `PIXELS_CLEAR`), so a picture that takes a tenth of a second costs a frame a
  millisecond. Clouds gone through more finely come less often and cost a frame no more.
- **Each pixel is looked up by its ray**: down to the clouds' height, and that place in the picture's own camera. So a picture a
  second old shows no lag, and the next one comes in through the time it was painted in.
- **It is painted about the frame's middle**, not about the lens's axis (`asideX`, `asideY` of `Picture`): a zoom to the pointer
  or a pan carries the frame many of its own widths off the axis, and a picture about that is as much wider and coarser. What
  looks a picture up (`seenIn`, `covers`) takes its middle off.
- **A camera that turns past what is painted** gets a rough picture first (`TURNING_SHARE`). It is told by the places in the
  frame's corners: over a world that turns, the directions alone pass a long lens's edge in a frame.
- **A frame drawn whole** (a film's render) has its picture painted from its own camera there and then, so nothing of an earlier
  frame is in it, and a film draws the same bytes.
- **A flight never outruns its picture** (`beginFor`): the page paints one as wide as the camera, going on as in the last frame, will need until
  the next has come, coarser by as much and past `WIDEST` of fewer pixels, so a fast one is blurred and has no bare corner. A hand's turn and slide are
  told ahead alike, by the camera's mean pace (`noteView`); one that starts at once bares a corner for as long as a rough picture takes.
- **It lies in the bodies' layer before the centre** ([bodies.md](bodies.md)), unbent: over the sky and what is farther, under the
  particles before it. A camera falling into the hole sees none of it.

Changes with it: `EARTH_LOOK`, what a picture takes from the settings as it is; `by` in `earth_pass.ts`, what a new picture is told by.

Gated: with no such row nothing of it is fetched, built or drawn. What it costs: `docs/frame_cost.md`, "The Earth".

## Its maps are the films', worn a place at a time

`src/lib/earth_places.ts` lists each place's maps, photographs and the size the live page keeps of each (`live`); a film's render
takes them whole.

- **The page hands the painter over** (`scene.setEarth`), once it wears the place shown: `earth_load.ts` keeps one, has it wear the
  next place, and lets it go once the Earth has been off for `KEPT_MS`. A film makes one for each place it shows.
- **A worker reads them** (`earth_reader.ts`) and the page sends the card a strip a frame: sent from a bitmap, each strip cost a
  frame a tenth of a second.
- **A photograph's light goes by the ray, not by the camera's kilometers** (`globe_photo.ts`): by those a turn of the wheel took it off within a
  tenth of a notch, a render shift (`docs/render.md`).
- **Over the Earth's edge** a ray has one light all along it, so it is looked up by the height it passes at, from any place, and holds
  while the sun stands to it as it did (`photoEdge`, `photoEdgeHolds`). A photograph of the edge alone (`round`) tells nothing of the ground.
- **On the ground** it holds while a place is seen from about the same side (`photoGroundHolds`) and gives way by how many times the way to it
  has doubled (`photoLaid`). Toward its sides its fine shades end and its broad tone goes on past them (`photoGround`), so no
  border of it lies on the ground.
- **One of colour alone comes in after it**, since a globe wears one at a time.
- **A photograph read off a globe without clouds holds its own** (`bare` of `earth_places.ts`), so it is not laid while the globe draws
  any: a preset under it sets Clouds to none.

Changes with it: a new place is a line of `EARTH_PLACES`, its entry in `PLACES`, its presets and their stills. Where a photograph
tells less than its whole width (`wanted` and `hides` in `films/pictures/photos/<name>.json`), its `tells` says so.
