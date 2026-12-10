# Shapes over the picture

`graphics` in the JSON, `draw` in a script; the keys are in `space_guide`. `films/graphics/graphics.js` uses every
kind.

- A shape is for what words cannot point at: a radius (a circle), a direction or a cause (an arrow), a
  law (a plot), a thing from outside the scene (an image). One or two on the screen at a time; each one
  is something the viewer has to read.
- A shape that explains the scene rides on it: give its places as `{ hole: [dx, dy] }` in radii, and it
  follows the hole, the zoom and the pan. A shape that belongs to the film (a chart, a framed picture) is
  given in shares of the frame.
- A shape that lies on the space sheet takes `{ sheet: [x, y] }`: the main well's radii from its middle,
  x to the right and y away from the flat camera, sunk into the well as the surface is. It follows the
  sheet through `gridTilt`, the zoom and the 3D camera, so a ruler down a spoke stays on the spoke while the
  camera comes down to it. The spokes are every 360 / `gridSpokes` degrees; the rings are the well's
  contour lines (`gridRingSpacing` 0), ring k of n at `0.3849 / ((1 - c * c) * c)` radii with
  `c = 1 - k / (n + 1) / 2.3660254`. `films/fourth_dimension_pop/clips/11_test.js` lays a ruler on them. A path
  up the well and back (light climbing the wall and falling back) is a smooth run of `{ sheet }` points on
  the near wall, its radius rising and falling along it; the angle about -90 faces the camera.
- A body in the space round the hole (a solid falling in) takes `{ space: [x, y, z] }` for each corner: the
  hole's own space in the hole's radii from its middle, x and y as `{ sheet }` places, z up off its equator,
  seen by the sheet's camera (Sheet above 0, so the sheet is laid; Sheet Depth 0 draws it as the flat
  equator). It falls toward the hole's middle in three dimensions, not down the funnel, which is a diagram
  of the well and no path for a body; the camera can zoom, pan and tilt round it. A script's own copy of the
  sheet's projection in `{ hole }` places holds only while the camera stands still.
- A solid that falls into the hole is the shape `body` (the film guide's "body:"): the scene drops every point
  of it on its own radial line, lit and in depth, and shows it as the camera sees it: by the camera's clock,
  so it slows and freezes flattened against the horizon; its picture bent round the shadow's edge with a thin
  second picture beyond the hole (`lens`); dimmed and reddened as its light climbs out (`redshift`). `pace`
  runs the camera's clock, in r_s / c a second, the hole's radius 2.6 r_s: time a fall with the film's own
  copy of the sum (`seenTimes` in `film_body.ts`), not with Newton's fall, which crosses the horizon. Its
  outline as `line`s through `space` places reads as a flat drawing however its corners move.
  `films/fourth_dimension_pop/clips/10_more.js` drops Kepler's five solids this way. Its last stretch is seen
  from the hole's far side (the camera round past the hole, the line about 8 degrees off its line of sight),
  where the lens pulls it into arcs, with `redshift` lowered to keep it in sight: from behind the line it
  reaches the hole in front of it and turns black on the shadow first. In 3D the hole moves on the frame by
  `blackHoleY`; a pan moves only the point the zoom holds still.
- A device the eye must read (a clock, a pair of mirrors) drawn in the hole's radii shrinks with the scene:
  a light clock on the Earth came out 40 px tall once the 3D camera pulled back. Draw it, and anything too
  small to read at its place, large on the frame's empty side with a dashed lead and a dot to its place,
  lead and dot in the accent colour, width about 0.0024, since a thin pale lead vanishes over a lit field;
  the light clocks of `films/fourth_dimension_pop/clips/11_test.js` point so at the Earth and at the flat.
  Far out on the flat a `{ sheet }` point
  lands away from where a flat guess puts it: probe with a few labelled dots in a throwaway still before
  aiming a lead (`clockBody`, `clockLead`, `inset` in `films/fourth_dimension_pop/clips/11_test.js`).
- A shape leaves the scene for the frame through `{ between: [place, place], share: 'lift' }`: the place
  that share of the way from the first to the second on the frame, the share a value of the shape keyed
  from 0 to 1. Give every point the same two kinds of place and the shape lifts off whole: the ruler of
  `films/fourth_dimension_pop/clips/11_test.js` leaves the sheet and lies straight across the frame. The same
  form with `share` a number holds a shape that part of the way, and a light dot keyed back and forth
  between two mirrors bounces between them.
- `shift: [dx, dy]` on a scene place moves it by that many of the place's own units (y up) without leaving
  it, for a label held off its mark, or a picture at a mark held off so the mark's head stays in the clear
  (the observatory's slit a third of a radius past the light path's end): a picture lies over the scene's
  Sheet Marks.
- Let a shape read the number it shows. `radius: 'einsteinRadius'` keeps a ring on the Einstein ring
  wherever the camera stands; `radius: 'companionDistance'` around the main hole is the second hole's orbit seen
  from it. A plot's `marker` and a caption's `#{...}` given the same value move together, which is what
  ties a chart to the picture.
- A label for a shape is a caption with the same kind of place: `at: { hole: [dx, dy] }` centres the
  words on that point of the scene, with no pointer line. A label for something that moves or shrinks
  rides it: its place's numbers are names of its `values` (`at: ['x', 'y']`, worked out from the same
  function the shape reads), and `opacity` takes it away with its body. A label at a fixed place over
  circles that shrink under it is crossed by every one of them in turn.
- `draw` (seconds) makes a stroke draw itself, as `reveal` does for words. Use it when the shape arrives
  with the sentence that names it.
- A plot wants few points where the curve is flat and many where it bends; a script writes them in a
  loop. Its labels take a caption's marks (`r / r_{s}`); a live number goes in a caption beside it.
- Pictures the films already have, each cut out on a clear ground: `films/fourth_dimension/earth.png`, the
  Earth from Apollo 17 (NASA), its disc 0.78 of the half side; `films/pictures/sun.png`, the Sun in white
  light from SDO (NASA, 28.11.2026), its disc the whole picture; `films/infographic_style/observatory.png`, a
  generated observatory; `films/graphics/ring.png`, a framed picture of the photon ring. Look here before
  drawing a body as a shaded circle, which reads as a sticker.
- An image is read before the first frame. Through the film server its `src` may be a path, from the
  folder the server runs in (the repository); in the page it is a URL or a data URL. It is a raster file:
  png, jpeg, webp, gif or avif. Say in a caption what a picture is when it is not the scene's own: a
  diagram, an observation, a simulation.
- A body that is not a black hole (a planet, a star seen as a disc) is a picture over the hole: an image
  centred at `{ hole: [0, 0] }` with `lensingEnabled` and `ringEnabled` false, riding the hole, the zoom
  and the pan, while the hole under it still pulls the particles; its size and what else to turn off: the
  recipe "A body over a hole" (craft/recipes.md). `films/fourth_dimension/clips/04_experiment.js` stands the Earth so: NASA's photograph cut
  out on a clear ground, its disc 0.78 of the half side, drawn 2.62 radii wide.
- A thing the scene cannot draw (an observatory, a spacecraft, a planet's surface) is a generated picture,
  cut out on a clear ground. What the simulation is about is drawn by its code, never a picture: a neutron
  star is `neutronStar` with `neutronSurface` (knobs/neutron-star.md), whose well the sheet follows too; a body
  the scene has no code for yet gets its code before the film, at the operator's word. The ai-service makes one: `POST https://r.xn--c6t.net/service/v1/images`
  with `{ prompt, model: "chatgpt", aspect: "1:1" }`, then `GET /v1/jobs/<id>` until `done`,
  `GET /v1/jobs/<id>/result` and the image's `url` (the key is `AI_SERVICE_TOKEN`: run the script under
  `withsecret AI_SERVICE_TOKEN --`, which hands it over as `SECRET_AI_SERVICE_TOKEN`, sent as
  `Authorization: Bearer`; the full contract is `docs/api/ai-service.md` in the sibling repo ads.ren.net).
  Asked for "an isolated object on a fully transparent background, PNG with alpha", `chatgpt` returns an
  RGBA PNG whose ground is truly clear (about 30 s, a limit of about 25 a day); check the alpha before use.
  Light it in the prompt as the scene lights it (the star's colour, its side), scale it to about 800 px
  wide, and where the picture's border cut the object off (a rock running to its edge), fade the alpha
  over that border, or put that border off the frame. `films/infographic_style/infographic_style.js` stands its observatory
  so, its dome's slit where the light ends.
- Lay an arrow over a stream the particles already draw: the arrow names the motion, the particles show it.
- Shapes lie over `fade` and under the captions, so a chart can stand on black. A shape that belongs to the
  picture gets an opacity that follows the fade (`1 - dark(s)`, the curve the fade's track is driven by), or
  it stands lit on the black; it does not move with the 3D camera either, so the form round it stays at the
  camera's pivot, or the camera turns only about the vertical through it (pitch 0, no float, no bank).
- A shape's `opacity` dims its fill too, so a body fading in over a hole shows the shadow and the throat
  through it. A planet drawn by the scene (`planet`) never lets the hole through and fades with the picture;
  a shape lays an opaque black disc of its size under it for its whole life (same centre and values) and
  ramps only the body. Where the chapter kit fades the picture in under the title, that disc stands alone on
  the lit sheet: a black rect over the frame (`size` [1.9, 1.05]) holds it black, opacity 1 until the title
  is gone, then 0 over 0.6 s, the body ramped over the same 0.6 s.
- A `width` takes a number, not a value: a body that thins as it stretches is a thick stroke whose `opacity`
  follows the value over a thin one.
- Two forms of one height side by side at one level read as letters (a ring and an arch as "оп"): set them
  apart down the frame's diagonal, or give one a step, before the first preview.

## An infographic look

The look of a scientific illustration: the scene a quiet stage, the one thing the film is about lit on it,
the words at the edges. `films/infographic_style/infographic_style.js` puts every rule below on one frame.

- **Cold stage, one warm accent.** The grids, the stars and a body stay blue (`gridColor`, a body's
  `fill`); the subject of the sentence, a path, a ring, a term, takes one warm colour, the same in the shape
  (`color`) and in the words (`accent` with `*{term}`). A second accent splits the eye: keep it one.
- **Glow ranks what matters.** The subject glows (`glow` 0.01 on a line, 0.03 to 0.05 on a body), the stage
  does not; the sheet's throat glows by itself (`gridThroatGlow`, `gridLight`, knobs/space-grid.md). A glow on
  everything is a glow on nothing.
- **What physics places, the scene draws.** The path of light from a source to an observer is the scene's
  traced ray (`lightPath`, its straight twin `lightPathStraight`, knobs/sheet-marks.md), the spin's
  axis and its turn are `spinAxisLine`, the twisting of space is `dragRings`; a film sets where the source and
  the observer stand and how each looks, never the points of a path, so a well, a tilt or a camera that
  changes moves them with the law. A shape drawn by hand is for what no law places: a plate, a leader, a
  legend's sample.
- **Solid is what happens, dashed is what would without the effect.** The bent path solid in the accent,
  the straight twin beside it dashed in thin white (`lightPathDash`, `lightPathStraight` about 0.6); the gap
  between them is the effect, and the legend says it in words. Both draw themselves in on the light's clock
  (`lightPathRun` on a track from 0 to 1), so the straight one arrives first.
- **The physics in the middle, the words in the corners.** A title top-left with a smaller grey subtitle
  (`weight` 400, a grey `color`); a legend bottom-left; labels beside what they name with
  a leader line (`at: 'hole'`, `angle`, `radius`) or at a place of the scene. A caption at `[0, y]` stands
  against the left margin, so a corner needs no measuring; any other `[x, y]` is the middle of the block
  unless `anchor` names the edge that stands there.
- **Plates are quiet.** A legend or an inset sits on a `rect` with `round` 0.012, a thin grey edge (`width`
  0.0012) and a dark `fill` at about 0.7 `fillOpacity`; never a bright frame. Small italic words
  (`italic: true`) under an inset say what it shows.
- **A direction is told once.** The traced path's head carries its arrow (`lightPathArrow`), riding it as it
  draws in; the spin's turn is the arrow round the axis (`spinAxisTurn`), the sense the spin's own, with Ω
  beside it at `{ axis: radii }`. An axis square to the sheet needs `spinTilt` 0: the default `spinTilt` 80° lays it
  nearly along the sheet, short on the screen.
- **The engine's path goes where the law says.** From a source to an observer light comes both ways round a
  body; the side the straight way already passes gives the brighter image (`lightPathSide`), and the other
  may be taken by a star's surface, which draws no path. Move the source and the observer, not the path,
  until a still shows the light where the shot needs it, and keep a picture laid over the frame clear of the
  path's head: shapes lie over the scene's marks.
- **The body is there from the first frame.** A body drawn over a black hole is drawn before the fade lifts,
  or the hole's bare shadow shows where the star should be. A neutron star the scene draws itself
  (`neutronStar`) covers the shadow from the first frame; its sheet's clearing and bowl: knobs/neutron-star.md.
- **Words come with what they name and ride with it.** A label for a place of the scene takes that place
  (`{ sheet: [...] }`, `{ hole: [...] }`, `at: 'hole'`, `{ light: 0 }` for the source and `{ light: 1 }` for
  the observer, `{ axis: radii }`), with `shift` for the gap to the words, so a change of tilt, lift, camera
  or source carries the words with the thing; a legend row arrives once the thing it names is drawn. A legend, a column or the words in
  a plate stand by their left edge (`anchor: 'left'`), so each row starts where it is put.
- **A body is lit.** `fillTo` with `fillAt` shades a circle into a sphere lit from one side; a flat fill
  reads as a disc.
- **Say which part is nature's.** The traced path at `lightPathStrength` 1 bends as general relativity bends
  light past that mass in the sheet's drawn scale; Well Width, a stronger Path Field and Ring Pace are a
  diagram's (knobs.md, "Nature and its stand-ins"). Words that claim a number claim it of the real part.
