# A star system

Stars, planets and moons you place one by one in one list, `starSystem`: they pull each other, the holes, the field and
the stars of `orbitCount` (a swarm by number and spread is orbiting-stars.md). Start from the preset
`Planetary System`. A said look: the bodies fly through a warm-up too, so a tracer is one still
with a warm-up of 0, and a film that is to open on its list's phases has none either.

| What | Keys |
|---|---|
| The list | `starSystem` |
| All the bodies at once | `systemSpeed`, `systemBrightness`, `systemFill`, `systemDetail` |

A body is written as the fields that differ from their defaults (describe's entry for `starSystem` gives each one's
range and meaning): what it is (`name`, `mass`, `radius`), its orbit (`round`, `closest`, `eccentricity`, `tilt`, `node`,
`turn`, `phase`), its look (`heat`, `color`, `light`, `face`), and `stead`, for one that stands in a hole's place and not
on an orbit.

- **Dry-run the list before you draw it**: node on `.claude/skills/space-scene/scripts/system.mjs` with the film's file or
  a preset's name tells what becomes of every body, with no picture; with --at 0,4,8, where each stands on the frame at
  those seconds as if no hole bent its light. A body behind a hole is drawn farther out than that, so its caption is
  placed by a still. Done when every body the shot means to keep is taken by nothing, keeps its orbit (told within a
  sixth of its `closest` and its far end, below) and stands in the frame at a radius of 0.1% of the short side or more, a
  pixel at 1080p.
- **A star is a body with `heat`**, the one light the others are seen by: a list with none shows its bodies by
  `systemFill` alone, near black, but for one with a mapped planet or the real Earth (below), lit by
  that body's own sun.
- **A `face` of `neutron` draws a neutron star** by the `neutron` keys (neutron-star.md): its colour and the light it
  throws on the others go by `neutronHeat`, and its `heat` is not read.
- **A `face` of `donor` is a neighbour star**, drawn out into a drop by what it goes round and feeding it where its `radius` fills its lobe
  (neighbour-star.md): no larger than that lobe whatever its `radius` says.
- **A `face` of `planet` wears the Earth's map** by the `planet` keys (planet.md); its `heat` and `color` are not read. A list
  with one and no star is lit by the planet's own sun, every world of it.
- **A `face` of `earth` is the real Earth** by the `earth` keys (earth.md), which also fly the camera round it. One is
  painted: the list's first, which the camera flies round (`earthFlight` 1), or at `earthFlight` 0 the camera's nearest. Any
  other, one in a hole's place, and at 0 one behind the hole wear the planet's map.
- **A `face` of `sun` draws a star seen near** by the `sun` keys (sun.md): granules, spots, loops and a corona on a star of the
  list, whose `radius`, `heat` and `light` are its own. A body nearer the camera crosses its face, and one that covers it
  shows the corona.
- **A `stead` of `main` or `second` puts a body in the main or the second hole's place**: the hole's mass, spin and place
  are then the body's, its `radius` is where its surface takes matter in place of the horizon, no nearer than 0.58
  (× `companionSize` in `second`), and its `mass` and orbit are not read. One body a stead; with no hole there (`blackHoleSize`, `companionSize` 0) it goes
  on its orbit as any other.
- **Light falls with the square of the distance**, and a star's grows with its heat: a world five times as far out as the
  nearest one is near black, and a star at 9000 K is burnt white. The body's `light` brings each back: 6 and 0.16 in the
  presets.
- **The centre** is the hole or what stands in its stead, or a pair's centre of mass. With none (`blackHoleSize` 0) it is
  the list's first body, whose own orbit is then not read.
- **They fly by the field's gravity, its knobs and all** (`gravityStrength`, `gravityFalloff`, `gravityRelativity`,
  `frameDrag`), with no hole too: at `gravityStrength` 0 every body leaves its orbit in a straight line, back at 1 it
  falls into another, and no check says so.
- **A heavy body bends the sky behind it** (the stars, the nebula, `gridSky`, and a title, which lies there too; by
  `lensingEnabled`, with no hole too) and nothing nearer: straight behind it they stand in a ring some
  8.3 √(`mass` / `blackHoleSize`) hole radii round its middle on a 16:9 frame (with no hole `gridLatticeUnit` × 100 for the
  size; one as heavy as the hole draws it a twentieth wider at size 2, a seventh at 8, over a third at 30), which shows
  where its `radius` is smaller. A body so dense is drawn larger than its `radius` too (1.2 times at
  1.15 of its `mass`) and shows some of its far side; no `radius` goes under 0.43 of the `mass`, however small it is written.
- **Bodies whose surfaces touch become one** until a list lays them anew. Two that leave `closest` and `phase` at their
  defaults touch in the first frame: give each its own.
- **A caption claims** an orbit's shape and how many times longer one turn is than another; a body's size, its mass and
  the seconds of a turn are chosen for the shot (at nature's a planet is under a pixel).

## Where an orbit lasts

M is the mass of what a body goes round (the hole 1, a pair 1 + `companionSize`), m its own, e its `eccentricity`. An
orbit runs from `closest` out to its far end, `closest` × (1 + e) / (1 - e): the far end is what a limit from outside
holds, and what the next orbit has to clear.

- **A moon keeps to its planet** within 0.36 of the planet's Hill radius, `closest` × (m / 3M)^(1/3) with the planet's
  `closest` and m and its star's M, and clear of their two `radius` together. A planet too light or too near its star
  leaves no room between the two: raise its `mass` or its `closest`.
- **A star that goes round a hole keeps worlds of its own** nearer than that: one of `mass` 0.3 within 0.12 of its
  `closest`.
- **Two planets of one star** stand 2√3 of their mutual Hill radii apart, or they throw each other out within some tens
  of turns: the outer's `closest` is 1.4 times the inner's far end at m 0.001 M each, 1.7 at 0.005 M, 2 at 0.01 M.
- **Beside a heavy star** (`mass` 0.3 round a hole) another body lasts within a quarter of the star's `closest` or beyond
  two and a half times it; round a pair of holes, beyond three times `companionDistance`.
- **Near a hole or a star** no orbit lasts inside 1.15 M radii (particles.md, "Matter in orbit", says how a spin moves
  that); beside other bodies give it 1.8 (M + m).
- **The heavy one moves the hole**: the common centre of mass rests at `blackHoleX`, `blackHoleY`, and the hole goes round
  it with all that rides the hole (the ring, a caption at `hole`).

## The frame and the seconds

- **A turn takes** 0.12 × `blackHoleSize` × (`closest` / (1 - e))^1.5 / √(M + m) seconds (for the size,
  `gridLatticeUnit` × 100 with no hole), divided by `systemSpeed`.
- **The camera stands half the frame's long side from the hole** (89% of the short side at 16:9, 50% in a `square` film),
  and a tilted orbit comes its far end × `blackHoleSize` percent of the short side toward it. Past half of the way the
  near side swells twofold, and the body soon swings out of the frame or past the camera. Draw such a system small
  through a long lens: raise `cameraZoom` and divide by the same number `blackHoleSize` and every clock round it
  (`systemSpeed`, beside a pair `companionSpeed`, beside orbiting stars `orbitSpeed`), and its size and its seconds stay.
  The field has no such clock and runs that much faster. With no hole choose `gridLatticeUnit` first, on its steps of
  0.01, and take the zoom from it. The four presets are drawn so.
- Seen straight on (`cameraYaw` and `cameraPitch` 0), a `tilt` of 60 to 72 reads as orbits in depth, 0 as circles on the
  page, 90 as lines.

## A flyby

`eccentricity` from 1 up. A `phase` below 0 starts it on its way in, short of the angle its passage reaches,
acos(-1 / e): 140 at 1.3. The hole is left with a drift that never ends, toward where the two were nearest: anchor it on
the other side (`blackHoleX`, `blackHoleY`, by the passage's `turn`), and end the shot while it is in the frame.

## Along a film

A track of `starSystem` whose two lists differ in `light` or `heat` alone, or in the `radius` of a body in a hole's place or of a
neighbour star (`face` `donor`),
moves them from key to key as numbers move, by the key's ease (a hold switches, and so does a `heat` that starts or ends
at 0: a star lights up or goes out by its `light`). Two that differ in `color` or a name too switch at the key and repaint the bodies where they fly; any other difference, or a hole that comes or goes, lays
every body anew from its `phase`, which the viewer reads as a cut, so put it on one. What all of them do together glides on tracks of its own: `systemSpeed` to 0 stops them where
they stand, `systemBrightness` to 0 puts the stars out.

## What it costs and leaves out

- The cost is the card's, for every particle times every body (sixteen at `numParticles` 200000 take some 6 ms a frame on
  an RTX A4000; `fieldEnabled` false takes that away), and the main thread's, by the square of the count and by how tight the
  tightest orbit is. A film played live pays it in frames, a render only in time. In a close pass of heavy bodies the system falls behind the
  film's seconds, then hurries to make them up, so hang a cut or a word there on its event (`closest`, `taken`: "events"
  in the film guide, topic tracks).
- A body keeps its shape whatever tears at it, a neighbour star (neighbour-star.md) aside, and a hole gains nothing by a body it takes: a star torn into a stream is
  orbiting-stars.md, "Tidal disruption"; a hole that grows is a track of `blackHoleSize`, which swells and slows the
  whole system with it.
- The bodies do not move two holes about each other, and only the holes spin.
- The sheet (`gridSheet`) has a well for a body in a hole's place alone, the hole's own. It has none for those on orbits and
  lies over them, and what lives on it (`gridRide`) feels none of those. The falling camera's picture (`cameraFall`) shows no
  body of the list.
- Bodies as heavy as the hole, close to each other or to a pair, go by a law short of nature's: the head of
  `src/lib/system_motion.ts` says how close, and by which terms.

## Recipes

A planet with its moon, no hole:

```json
{ "duration": 12, "warmup": 0, "settings": {
  "fieldEnabled": false, "lensingEnabled": false, "blackHoleSize": 0, "cameraYaw": 0, "cameraPitch": 0,
  "starSystem": [
    { "name": "Sun", "mass": 1, "radius": 0.8, "heat": 5800 },
    { "name": "Earth", "mass": 0.005, "radius": 0.1, "closest": 4.1, "tilt": 60, "color": "#5b86b5" },
    { "name": "Moon", "round": "Earth", "mass": 0, "radius": 0.03, "closest": 0.17, "tilt": 60 }
  ] } }
```

A star with a world of its own round the hole, in the field they pull:

```json
{ "duration": 12, "warmup": 6, "settings": { "cameraYaw": 0, "cameraPitch": 0, "starSystem": [
  { "name": "Sun", "mass": 0.3, "radius": 0.35, "closest": 6, "tilt": 60, "heat": 5800 },
  { "name": "Earth", "round": "Sun", "mass": 0.0015, "radius": 0.1, "closest": 0.7, "tilt": 60, "color": "#5b86b5" }
] } }
```

A heavy star that passes the hole once and drags it along, its words hung on its nearest pass:

```json
{ "duration": 14, "warmup": 0, "settings": { "fieldEnabled": false, "blackHoleSize": 2, "blackHoleX": 0.4, "cameraZoom": 2.5, "systemSpeed": 0.5, "starSystem": [
  { "name": "Star", "mass": 0.3, "radius": 1.2, "closest": 8, "eccentricity": 1.3, "tilt": 70, "phase": -115, "heat": 4200 }
] }, "captions": [{ "text": "One pass, and the hole is on its way",
  "from": { "event": "closest", "of": ["black hole", "Star"], "after": 0.5 },
  "to": { "event": "closest", "of": ["black hole", "Star"], "after": 4.5 } }] }
```

A star that cools through six seconds, its world flying on:

```json
{ "duration": 12, "warmup": 0, "settings": {
  "fieldEnabled": false, "lensingEnabled": false, "blackHoleSize": 0, "cameraYaw": 0, "cameraPitch": 0 },
  "tracks": { "starSystem": [
    [0, [{ "name": "Sun", "mass": 1, "radius": 0.8, "heat": 9000 }, { "name": "Earth", "mass": 0.005, "radius": 0.1, "closest": 4.1, "tilt": 60 }]],
    [6, [{ "name": "Sun", "mass": 1, "radius": 0.8, "heat": 3000 }, { "name": "Earth", "mass": 0.005, "radius": 0.1, "closest": 4.1, "tilt": 60 }]]
  ] } }
```
