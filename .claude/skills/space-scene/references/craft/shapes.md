# Shapes over the picture

`graphics` in the JSON, `draw` in a script; the kinds, places and keys are FILM_GUIDE's ("graphics"), and
`films/graphics/graphics.js` uses every kind. This is what each is for.

- A shape is for what words cannot point at: a radius (a circle), a direction or a cause (an arrow), a law
  (a plot), a thing from outside the scene (an image). One or two on the screen at a time; each is
  something the viewer has to read.
- A shape that explains the scene rides it (`{ hole: [dx, dy] }`, `{ sheet }`, `{ space }`); a shape that
  belongs to the film (a chart, a framed picture) is placed in shares of the frame.
- On the sheet the spokes are every 360 / `gridSpokes` degrees and the rings are the well's contour lines
  (`gridRingSpacing` 0): ring k of n at `0.3849 / ((1 - c * c) * c)` radii with `c = 1 - k / (n + 1) /
  2.3660254`; `films/fourth_dimension_pop/clips/11_test.js` lays a ruler on them. A path up the well and back
  (light climbing the wall and falling back) is a smooth run of `{ sheet }` points on the near wall, its
  radius rising and falling; the angle about -90 faces the camera. Far out on the flat a `{ sheet }` point
  lands away from where a flat guess puts it: probe with a few labelled dots in a throwaway still before
  aiming at it.
- A body in the space round the hole takes `{ space }` places and falls toward the hole's middle in three
  dimensions: the funnel is a diagram of the well, no path for a body. A script's own copy of the sheet's
  projection in `{ hole }` places holds only while the camera stands still.
- A solid that falls into the hole is the shape `body`, which the scene drops, lights, lenses and redshifts
  as the camera sees it, freezing against the horizon. Time its fall with the film's own copy of the sum
  (`seenTimes` in `film_body.ts`), never Newton's fall, which crosses the horizon. Its outline as `line`s
  through `space` places reads as a flat drawing however its corners move.
  `films/fourth_dimension_pop/clips/10_more.js` drops Kepler's five solids so; its last stretch is seen from
  the hole's far side (the camera round past the hole, the line about 8 degrees off its line of sight),
  where the lens pulls it into arcs, `redshift` lowered to keep it in sight: from behind the line it reaches
  the hole in front of it and turns black on the shadow first. The hole moves on the frame by
  `blackHoleY`; a pan moves only the point the zoom holds still. `films/falling_cube` follows one cube from
  rest to the rim at `redshift` 1 with a closed form of the sum (`seenTime`, within 3e-7 of it) and frames
  it from the body's own seen places. Its key light is fixed in the space round the hole, from above the
  sheet's near side: seen face on (`cameraPitch` 0) it comes from below the frame, and `cameraRoll` 180
  with the body on the hole's +x side lights it from above. No exposure reaches it, since it lies over the
  graded frame and a white body is already at its brightest: at `redshift` 1 its end goes brown and out,
  which a nearer camera shows, not `gradeExposure`.
- A device the eye must read (a clock, a pair of mirrors) drawn in the hole's radii shrinks with the scene
  (a light clock on the Earth came out 40 px tall once the camera pulled back). Draw it, and anything too
  small to read at its place, large on the frame's empty side with a dashed lead and a dot to its place,
  lead and dot in the accent colour, width about 0.0024, since a thin pale lead vanishes over a lit field
  (`clockBody`, `clockLead`, `inset` in `films/fourth_dimension_pop/clips/11_test.js`).
- A shape leaves the scene for the frame through `{ between: [place, place], share: 'lift' }`, the share a
  value keyed from 0 to 1: give every point the same two kinds of place and the shape lifts off whole (the
  ruler of `11_test.js` leaves the sheet and lies straight across the frame). With `share` a number it holds
  a shape part of the way, and a light dot keyed back and forth bounces between two mirrors.
- `shift: [dx, dy]` moves a scene place by its own units (y up) and keeps it there: a label held off its
  mark, or a picture held off so the mark's head stays clear (the observatory's slit a third of a radius
  past the light path's end), since a picture lies over the scene's Sheet Marks.
- Let a shape read the number it shows: `radius: 'einsteinRadius'` keeps a ring on the Einstein ring
  wherever the camera stands; `radius: 'companionDistance'` round the main hole is the second hole's orbit.
  A plot's `marker` and a caption's `#{...}` given the same value move together, which ties a chart to the
  picture.
- A label for a shape is a caption with the same kind of place. A label for something that moves or shrinks
  rides it: its place's numbers are names of its `values`, worked out from the function the shape reads, and
  `opacity` takes it away with its body. A label at a fixed place over shrinking circles is crossed by each.
- `draw` (seconds) makes a stroke draw itself: use it when the shape arrives with the sentence that names
  it.
- A plot wants few points where the curve is flat and many where it bends; a script writes them in a loop.
  A live number goes in a caption beside it.
- A plot dashes all its series or none and fills nothing: a curve dashed beside a solid one, or the gap
  between two filled, is a `line` laid on the plot's box at `[left + x * width, top + (1 - y) * height]` of
  the frame (ranges 0 to 1), the fill drawn before the plot so the curves lie over its edges, and a label at a
  curve's end a caption there (`onChart` in `films/too_fast/too_fast.js`).
- Pictures the films already have, cut out on a clear ground: `films/fourth_dimension/earth.png`, the Earth
  from Apollo 17 (NASA), its disc 0.78 of the half side; `films/pictures/sun.png`, the Sun in white light
  from SDO (NASA, 28.11.2026), its disc the whole picture; `films/infographic_style/observatory.png`, a
  generated observatory; `films/graphics/ring.png`, a framed picture of the photon ring;
  `films/pictures/probe.png`, a space probe that turns (craft/props.md). Use one of these before
  drawing a body as a shaded circle, which reads as a sticker. Say in a caption what a picture is when it is
  not the scene's own: a diagram, an observation, a simulation.
- **The Earth as a `globe`**: `src` `films/pictures/earth_map.jpg`, one real day with its clouds; `lights`
  `films/it_wakes/earth_night.jpg`; `air: 1`, with the guide's `exposure`, `contrast` and `clear`. Facing Europe, the Near
  East or Africa north of 8 degrees south and over 2600 pixels wide in the render, where that map runs out, it takes
  `near`: `films/pictures/earth_near.jpg`, `box` [-21, -8, 70, 75]. `films/pictures/earth_map.py` draws both anew from the
  day it is given, for every film that wraps them. Its air is shown by the globe's own keys, never by shapes over it: more
  of it by a larger `width`, from an `orbit` by a smaller `angle`, brighter by `exposure`; the blue of its edge at a low sun is the ozone's and fades as `ozone`
  falls (`films/it_wakes/clips/09_air.js`). Facing Africa its sands take their real colour from `photo` `films/pictures/earth_colour.jpg`, colour alone, so it
  stays on under any sun and as the globe turns (the call of `08_earth.js`; credit "NASA EPIC").
- **An Earth that fills the shot is the scene's own** (a body with the `face` of `earth`, knobs/earth.md): the same laws and maps, flown by gravity, with a preset for each photograph
  below; `earthTime` 0 holds its camera still. A `globe` is for one among other shapes, or for Sinai's finer piece below, which the scene does not wear.
- **The Earth from an orbit** (`globe` with `orbit`, and `air` 1, without which no cloud and no sea is drawn) keeps `src`
  `earth_map.jpg` and wears a place's maps from `films/pictures/`: `near` `<place>_ground.jpg`, bare of clouds; `clouds`
  `<place>_clouds.jpg` with `heights` `<place>_heights.jpg`; `sea` `<place>_water.png`. Each takes the place's `box`:
  - `nile`, [12, 14, 46, 46]: the Nile, the Sahara, the Red Sea, the eastern Mediterranean, 3 April 2025;
  - `pacific`, [-172, 36.5, -138, 64.5], its `clouds` alone [-172, 36.5, -133.75, 64.5]: a front south of Alaska, 1 November 2020.
    Its clouds break up toward 172 degrees west, where no photograph saw: that side stays out of the frame. Its credit: "NASA /
    JSC, Earth Science and Remote Sensing Unit".

  `wind` is 25 with these maps: their full green is 25 m/s, so the sea has the wind measured that day, and 12.5 halves it
  everywhere. The sun's road is in the frame where `sun`'s compass direction is near `look`'s heading. The sky beside a sunlit
  Earth is black, as every photograph that holds sunlit clouds has it: `starsBrightness` 0 and `galaxy` 0, or, where the film needs the Galaxy there, a dark
  shade round the edge (`EDGE` in `03_unseen.js`). Three shots of the globe's own light, for looking at a change of it and for a place no photograph below
  covers, each with its photograph's camera and print and `night` 0:
  - ISS064-E-52447, the delta by day (`nile`): `face` [28.09, 30.76], `turn` -55.39, `orbit` { height 419, angle 53.57, falloff 0.3,
    look [47.23, 39.84], sun [175, 69] }, `exposure` 0.22, `white` 5760, `contrast` 1.3, `saturation` 1.45, `clear` 0.7;
  - ISS064-E-2941, a low sun (`pacific`): `face` [47.6946, -167.1826], `turn` 1.369, `orbit` { height 419.04, angle 68.757, falloff 0.5,
    look [22.051, 65.5], sun [114.9, 2.39] }, `exposure` 0.2, `white` 4800, `contrast` 1.45;
  - ISS064-E-2938, the same front from 220 kilometres west (`pacific`): `face` [48.48432, -169.88572], `turn` 0.3443, `orbit` { height 417.837,
    angle 68.757, falloff 0.5, look [18.1792, 63.3734], sun [112.789, 0.339] }, `exposure` -0.753, `white` 4800, `contrast` 1.45.

  A new place is a row of `PLACES` and of `SEAMS` in `films/pictures/earth_pieces.py`, whose header gives its run on a pod.
- **A shot from an orbit as real as a photograph wears one's light, `photo`**: haze, small clouds and fine shades no map holds. Start from the
  photograph's own call, `films/pictures/photos/<name>.js`, whose numbers are plain: keep its print, and give `photo` the picture as `src` with that call's
  `face`, `turn` and its `orbit`'s `height`, `angle` and `look`. The clip named here flies it:
  - `nile`, `nile_light.jpg` (`films/it_wakes/clips/03_unseen.js`): the Nile, its delta and Sinai at noon, 4 April 2021. The Levant's clouds are in the
    picture, so the call has no `clouds`;
  - `pacific`, `pacific_light.jpg` (`09_air.js`, its start): the front south of Alaska at dawn;
  - `sunset`, `sunset_light.jpg` (`09_air.js`, its end): the edge of the air just after sunset.

  `nile` tells all of its photograph, 35 degrees to each side of its middle; `pacific` 23 left, where the station's panel stands, to 45 right; past that the
  globe's own light goes on, and the photograph's edge shows as a seam. The camera stays within some 50 kilometres of the photograph's
  place; before it goes farther, or the sun or the print changes, `share` goes to 0, as in `09_air.js`. Credit: "NASA / JSC, Earth Science and Remote Sensing
  Unit". A photograph of a new place: the header of `films/pictures/photo_light.py`; done when it is a line of this list.
- **Sinai, the Red Sea's head and the Nile down to Aswan from an orbit** wear a second, finer piece, 0.11 km a pixel: roads,
  fields and wadis at 4K. `near` is then a list, `nile`'s piece first and after it `{ src: 'films/pictures/sinai_ground.jpg',
  water: 'films/pictures/sinai_water.png', box: [28.5, 23.5, 37.5, 31.5] }`, the rest `nile`'s. Its credit, which its
  licence asks for: "Contains modified Copernicus Sentinel data 2021". A new such place is a row of
  `PLACES` in `films/pictures/fine_ground.py`.
- **A place's credit** stands in the `about` of the film's `meta.json`, which the page shows, and in the description the film is
  published with.
- The Earth at the hole is a body of `starSystem` with the `face` of `planet` and the `stead` of `main`
  (knobs/planet.md): the lens and the sheet follow the hole's mass, `blackHoleSize`, and the camera circles it. Another body that is not a black hole (a star seen as a disc) is a picture over
  the hole: an image centred at `{ hole: [0, 0] }` with `lensingEnabled` and `ringEnabled` false, while the
  hole under it still pulls the particles; its size and what else to turn off: craft/recipes.md, "A body
  over a hole".
- A man-made thing (a spacecraft, a clock, a telescope) is a prop, modelled, lit and turned by its script
  (craft/props.md). What a script models badly (a planet's surface, a landscape) is a generated picture cut
  out on a clear ground. What the simulation is about is drawn by its code: a neutron star is
  a body of `starSystem` (knobs/neutron-star.md), whose well the sheet follows in a hole's place alone; a body the
  scene has no code for yet gets its code before the film, at the operator's word. The ai-service makes a
  picture: `POST https://r.xn--c6t.net/service/v1/images` with `{ prompt, model: "chatgpt", aspect: "1:1" }`,
  then `GET /v1/jobs/<id>` until `done`, `GET /v1/jobs/<id>/result` and the image's `url` (run the script
  under `withsecret AI_SERVICE_TOKEN --`, which hands it `SECRET_AI_SERVICE_TOKEN`, sent as `Authorization:
  Bearer`; the contract is `ai-service.md` under docs/api of the sibling repo ads.ren.net). Asked for "an isolated
  object on a fully transparent background, PNG with alpha", `chatgpt` returns an RGBA PNG with a truly
  clear ground (about 30 s, about 25 a day); check the alpha before use. Light it in the prompt as the scene
  lights it (the star's colour, its side), scale it to about 800 px wide, and where the picture's border cuts
  the object off, fade the alpha over that border or put it off the frame.
- Lay an arrow over a stream the particles already draw: the arrow names the motion, the particles show it.
- Shapes lie over `fade` and under the captions, so a chart can stand on black. A shape that belongs to the
  picture takes an opacity that follows the fade (`1 - dark(s)`, the curve the fade's track is driven by),
  or it stands lit on the black; it does not move with the camera either, so the form round it stays at
  the camera's pivot, or the camera turns only about the vertical through it (pitch 0, no float, no bank).
- A shape's `opacity` dims its fill too, so a body fading in over a hole shows the shadow and the throat
  through it. A planet the scene draws (knobs/planet.md) never lets the hole through and fades with the picture; a
  shape lays an opaque black disc of its size under it for its whole life (same centre and values) and
  ramps only the body. Where the chapter kit fades the picture in under the title, that disc stands alone on
  the lit sheet: a black rect over the frame (`size` [1.9, 1.05]) holds it black, opacity 1 until the title
  is gone, then 0 over 0.6 s, the body ramped over the same 0.6 s.
- A stroke's `width` takes a number, not a value (an image's or a globe's, its size, takes either): a body
  that thins as it stretches is a thick stroke whose `opacity` follows the value over a thin one.
- Two forms of one height side by side at one level read as letters (a ring and an arch as "оп"): set them
  apart down the frame's diagonal, or give one a step, before the first preview.

## An infographic look

A scientific illustration: the scene a quiet stage, the one thing the film is about lit on it, the words at
the edges. `films/infographic_style/infographic_style.js` puts every rule below on one frame.

- **Cold stage, one warm accent.** The grids, the stars and a body stay blue (`gridColor`, a body's
  `fill`); the subject of the sentence (a path, a ring, a term) takes one warm colour, the same in the shape
  (`color`) and in the words (`accent` with `*{term}`). One accent: a second splits the eye.
- **Glow ranks what matters.** The subject glows (`glow` 0.01 on a line, 0.03 to 0.05 on a body), the stage
  does not; the sheet's throat glows by itself (`gridThroatGlow`, `gridLight`, knobs/space-grid.md).
- **What physics places, the scene draws.** The path of light from a source to an observer is the scene's
  traced ray (`lightPath`, its straight twin `lightPathStraight`, knobs/sheet-marks.md), the spin's axis
  and its turn are `spinAxisLine`, the twisting of space is `dragRings`; a film sets where the source and
  the observer stand and how each looks, so a well, a tilt or a camera that changes moves the path with the
  law. A shape drawn by hand is for what no law places: a plate, a leader, a legend's sample.
- **Solid is what happens, dashed is what would without the effect.** The bent path solid in the accent,
  the straight twin dashed in thin white beside it (`lightPathDash`, `lightPathStraight` about 0.6); the gap
  between them is the effect, and the legend says it in words. Both draw in on the light's clock
  (`lightPathRun` on a track from 0 to 1), the straight one first.
- **The physics in the middle, the words in the corners.** A title top-left with a smaller grey subtitle
  (`weight` 400, a grey `color`); a legend bottom-left; labels beside what they name with a leader line
  (`at: 'hole'`, `angle`, `radius`) or at a place of the scene. A caption at `[0, y]` stands against the left
  margin, so a corner needs no measuring.
- **Plates are quiet.** A legend or an inset sits on a `rect` with `round` 0.012, a thin grey edge (`width`
  0.0012) and a dark `fill` at about 0.7 `fillOpacity`; small italic words (`italic: true`) under an inset
  say what it shows.
- **A direction is told once.** The traced path's head carries its arrow (`lightPathArrow`), riding it as it
  draws in; the spin's turn is the arrow round the axis (`spinAxisTurn`), with Ω beside it at `{ axis: radii
  }`. An axis square to the sheet needs `spinTilt` 0: the default tilt lays it nearly along the sheet, short
  on the screen.
- **The engine's path goes where the law says.** Light comes both ways round a body; the side the straight
  way already passes gives the brighter image (`lightPathSide`), and the other may be taken by a star's
  surface, which draws no path. Move the source and the observer until a still shows the light where the
  shot needs it, and keep a picture over the frame clear of the path's head: shapes lie over the scene's
  marks.
- **The body is there from the first frame.** A body drawn over a black hole is drawn before the fade lifts,
  or the bare shadow shows where the star should be. A neutron star the scene draws covers
  the shadow from the first frame; its sheet's clearing and bowl: knobs/neutron-star.md.
- **Words come with what they name and ride with it.** A label takes the place of what it names (`{ sheet }`,
  `{ hole }`, `at: 'hole'`, `{ light: 0 }` the source, `{ light: 1 }` the observer, `{ axis: radii }`), with
  `shift` for the gap, so a change of tilt, lift, camera or source carries the words along; a legend row
  arrives once the thing it names is drawn. A legend, a column or the words in a plate stand by their left
  edge (`anchor: 'left'`).
- **A body is lit.** `fillTo` with `fillAt` shades a circle into a sphere lit from one side; a flat fill
  reads as a disc.
- **Say which part is nature's.** The traced path at `gridFrontStrength` 1 bends as general relativity bends
  light past that mass in the sheet's drawn scale; Well Width, a stronger Light Strength and Ring Pace are a
  diagram's (knobs.md, "Nature and its stand-ins"). Words that claim a number claim it of the real part.
