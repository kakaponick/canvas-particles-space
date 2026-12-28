# A star seen near

Keys: `sun`, its light; what it is seen in `sunSeen`; whose colours `sunTint`; how large and which side `sunSize`,
`sunLongitude`, `sunTilt`, `sunRoll`; its time `sunPace`, `sunClock`, `sunLife`, `sunAge`; its surface `sunKelvin`,
`sunLimb`, `sunGranules`, `sunCells`, `sunSeed`; its field `sunActivity`, `sunSpots`, `sunPenumbra`, `sunFaculae`,
`sunSource`; the gas on the field `sunLoops`, `sunStrands`, `sunNetwork`, `sunHoles`, `sunFilaments`, `sunCorona`,
`sunCoronaHeight`; the picture `sunRange`, `sunRays`, `sunSky`, `sunSoft`; a giant `sunUneven`, `sunAir`, `sunBands`.
A said look: a warm-up of 0, since `sunPace` turns the star through one and off its aim. It stands at the main hole's
place; start from the preset nearest the shot: `Sun`, `Sunspot`, `Sun in Ultraviolet`, `Eclipse`, `Red Giant`.

| The shot | Set over its preset |
|---|---|
| The Sun as the eye sees it, white | `Sun` with `sunTint` 0 |
| Down to a spot | `Sunspot`, a track of `sunSize` from 88 to 4000 |
| The hot corona, its coronal holes black | `Sun in Ultraviolet` with `sunSeen` 2 |
| The red network, prominences | `Sun in Ultraviolet` with `sunSeen` 3 |
| Betelgeuse, sharper than any telescope | `Red Giant` with `sunSoft` 2, `sunAir` 1 |
| The Sun in a quiet year | `sunActivity` 0 to 0.2: long streamers at an eclipse, wide holes at the poles |
| An observatory's photograph | `photoNoise` 0.005 to 0.012 with `photoReadNoise` 0, its dark sky being cleaned; `Eclipse`: `photoNoise` 0.01 with `photoReadNoise` 4 (film.md) |

- **The star covers the hole, not what shows past its limb** (a wider shadow, the ring, the lens, the field): the presets
  set `blackHoleSize` 0, `ringEnabled`, `lensingEnabled` and `fieldEnabled` false.
- **White light and the rest share only `sunSeed` and `sunSoft` of the surface and giant keys**: with `sunSeen` above 0 the
  granules, the limb, the heat and a giant's other keys do nothing; with it 0 the loops, the coronal holes and the corona
  do nothing.
- **At an eclipse** (`sunSeen` 4) `sunCorona` is the whole corona's light, and `sunRays` and `sunSky` act there alone;
  `sunLoops`, `sunNetwork`, `sunHoles` and `sunCoronaHeight` do nothing, though describe calls them live, and
  `sunFilaments` only switches the prominences on or off.
- **`sunSeed` moves every region**, so a view aimed at a spot is aimed anew after it. `sunSpots` and `sunActivity`
  move none: a spot widens, shrinks or goes where it stands.
- **A close view needs `sunPace` 0**: at `sunSize` 4000, `sunPace` 0.2, the default, moves a spot by the frame's short side
  every second.
- **A film moves `sunClock` and `sunAge`** and holds `sunPace` and `sunLife` at 0, so a cut comes back to the same star.
  Some thirteen days of `sunClock` carry a region from limb to limb.
- **A giant's `sunSeed` is its picture**, a handful of cells: choose it by eye from a preview with --vary over its values.
- **Over `Eclipse`, `sunSource` shapes the streamers**, how many radii out they come to a point: `sunSource` 2.2 gives
  straight rays past it, `sunSource` 3 broad swells.
- A `supernova` stands at the star's own place: the larger hides the smaller until the fireball goes clear (`blast` 2.3 at the
  defaults), and then the star shows through its gas, so a star that explodes takes `sun` to 0 before that. A neighbour star
  (neighbour-star.md) stands beside it by its own row, with something to go round: `blackHoleSize` above 0, or at the
  presets' 0 a body before it in the list, since a first row is then the centre itself, at the star's place, and feeds no one. While the camera falls (`cameraFall`) the
  star is not drawn, and while it is drawn, a traced disc (`flowTrace`) and a planet are not.
