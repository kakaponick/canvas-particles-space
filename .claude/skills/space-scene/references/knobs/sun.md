# A star seen near

A body of `starSystem` whose `face` is `sun` (star-system.md). Its place, size, heat and light are its row's: `radius`, `heat` (0: the Sun's
5772 K), `light`. The look, one for every such body, is these keys: what it is seen in `sunSeen`; whose colours `sunTint`; which side
faces the camera `sunLongitude`, `sunTilt`, `sunRoll`; its time `sunPace`, `sunClock`, `sunLife`, `sunAge`; its surface `sunLimb`,
`sunGranules`, `sunCells`, `sunSeed`; its field `sunActivity`, `sunSpots`, `sunPenumbra`, `sunFlow`, `sunWaves`, `sunShed`, `sunFaculae`,
`sunFieldLines`, `sunFieldCount`, `sunFieldWaves`, `sunFieldReflection`, `sunFieldSway`, `sunFieldUnder`, `sunPolarity`,
`sunSource`; the gas on the field `sunLoops`, `sunLoopWaves`, `sunStrands`, `sunNetwork`, `sunStir`, `sunSparks`, `sunHoles`,
`sunFilaments`, `sunCorona`, `sunCoronaHeight`; the picture `sunRange`, `sunRays`, `sunSoft`; a giant `sunUneven`, `sunAir`, `sunBands`.
A said look: a warm-up of 0, since `sunPace` turns the star through one and off its aim. Start from the preset nearest the shot: `Sun`, `Sunspot`, `Sunspot Field`, `Sun in Ultraviolet`, `Eclipse`, `Red Giant`.

| The shot | Set over its preset |
|---|---|
| The Sun as the eye sees it, white | `Sun` with `sunTint` 0 |
| From a point down to a spot, one take | below, "From a point to its granules" |
| A planet crossing its face | a second body of the list, `mass` 0 (the default outweighs the presets' star and swings it), `tilt` 90, `phase` near 90, `closest` a few of the star's `radius` or more |
| A total eclipse, the corona out | `Eclipse`; the Moon's `phase` some tenths of a degree off 90 is the crescent before it |
| The hot corona, its coronal holes black | `Sun in Ultraviolet` with `sunSeen` 2 |
| The red network, prominences | `Sun in Ultraviolet` with `sunSeen` 3 |
| Betelgeuse, sharper than any telescope | `Red Giant` with `sunSoft` 2, `sunAir` 1 |
| The magnetic field of a group of spots, drawn over it | `Sunspot Field`; from near, `Sunspot` with `sunFieldLines` 1, `sunFieldCount` 2 |
| The Sun in a quiet year | `sunActivity` 0 to 0.2: long streamers at an eclipse, wide holes at the poles |
| An observatory's photograph | `photoNoise` 0.005 to 0.012 with `photoReadNoise` 0, its dark sky being cleaned; `Eclipse`: `photoNoise` 0.01 with `photoReadNoise` 4 (film.md) |

- **How large it is**: with no hole its disc is about 200 × `radius` × `gridLatticeUnit` × `cameraZoom` percent of the short side (round
  a hole `blackHoleSize` / 100 for `gridLatticeUnit`), larger once it stands near. A long lens (`gridLatticeUnit` 0.01, a high
  `cameraZoom`) shows it as a telescope does; a near camera sees less than half of it and a horizon.
- **From a point to its granules**: `Sunspot` with its star's `radius` 2 and `cameraZoom` 1 (a preset's long lens spoils both
  ends), its aim (`sunLongitude` 7.75, `sunTilt` 20.9) and `sunPace` 0 kept, and a track of `cameraMoveIn` alone. The camera at
  rest stands 0.8889 / `gridLatticeUnit` radii off on a
  16:9 frame, 88.89 at 0.01 (count the height left from this, not from 89); from there `cameraMoveIn` -991 leaves a star of `radius` 2 a point, 86.8 stands a twentieth of its radius
  over the surface, where a spot fills the frame and granules part. Keys spaced so that the height left falls by one factor a
  second read as an even fall.
- **The corona in white light needs a body over the face**: it comes up as the last half per cent goes, by the list's own discs. A Moon
  is a body of the list nearer the camera, its `radius` a fiftieth over what covers the star: `radius` × 1.02 × the share of the way
  it stands at. `systemFill` is the light of its dark side, `systemSpeed` 0 holds it there.

- **The presets show the star alone**: `blackHoleSize` 0, `ringEnabled`, `lensingEnabled` and `fieldEnabled` false. Beside a hole it goes on
  its orbit, and the hole bends its picture, corona and all.
- **White light and the rest share only `sunSeed` and `sunSoft` of the surface and giant keys**: with `sunSeen` above 0 the
  granules, the limb, the heat and a giant's other keys do nothing; with it 0 the loops, the network and the coronal holes
  do nothing.
- **At an eclipse** (`sunSeen` 0, the face covered) `sunCorona` is the whole corona's light, `sunRays`, `sunRange`, `sunStrands` and
  `sunSource` shape it, and `sunFilaments` only switches the prominences on or off. While the face is bare they do nothing, though
  describe calls them live.
- **`sunSeed` moves every region**, so a view aimed at a spot is aimed anew after it. `sunSpots` and `sunActivity`
  move none: a spot widens, shrinks or goes where it stands.
- **A close view needs `sunPace` 0**: in `Sunspot`, `sunPace` 0.2, the default, moves a spot by the frame's short side
  every second.
- **A spot moves by the granules' clock**, `sunLife` or `sunAge`: near the umbra its grains creep in, farther out they go out, clouds
  of light run out along the fibres, dots come and go in the umbra, round it the granules and bright points of its field
  are borne away, and its outline stands. A life is eight minutes, so the
  motion is seen at 0.2 lives a second or more (`Sunspot` has `sunLife` 0.5); `sunFlow` is its speed over the Sun's, `sunWaves` the light of the clouds, `sunShed` that of the bright points.
- **In the ultraviolet all but the turning goes by the same clock**: threads flow and swing (`sunStir`) and are new every ten minutes of
  the Sun, flashes last up to three (`sunSparks`), waves run up the loops every three to five (`sunLoopWaves`), a bundle of loops
  lights up and drains in half an hour to an hour and a half. `Sun in Ultraviolet` has `sunLife` 0.4, three minutes a second; loops are seen to come and go at 1 or more.
- **A film moves `sunClock` and `sunAge`** and holds `sunPace` and `sunLife` at 0, so a cut comes back to the same star.
  Some thirteen days of `sunClock` carry a region from limb to limb.
- **A giant's `sunSeed` is its picture**, a handful of cells: choose it by eye from a preview with --vary over its values.
- **Over `Eclipse`, `sunSource` shapes the streamers**, how many radii out they come to a point: `sunSource` 2.2 gives
  straight rays past it, `sunSource` 3 broad swells.
- **Beside other things**: the star hides what is behind it and is hidden by what is before it as any body of the list; its corona adds
  its light over what stands behind. A `supernova` stands at the centre: a star of the list there goes under the fireball until it
  clears (`blast` 2.3 at the defaults) and then shows over its gas, so a star that explodes leaves the list before that. While the
  camera falls (`cameraFall`) no body of the list is drawn.
  A neighbour star (neighbour-star.md) is a row of its own, and one whose `round` names the star feeds it.
