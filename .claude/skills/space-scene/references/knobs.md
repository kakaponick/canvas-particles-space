# Every knob, by the law it belongs to

A file to each pane of the Settings panel, in knobs/. Open the effect's file before setting a
key or writing a tracer; here is what all panes share.

A pane's file says what describe cannot: what a law **needs** that no setting says (something behind the hole
to bend, matter that reaches the horizon, seconds of warm-up), its **keys** grouped by what they do, and how
they act together, each trap told as cause -> what the frame shows. A key's range, default, unit, nature's
value ("real"; "none" for a stand-in), gate and meaning at length are describe's: describe({ keys }), a
filter word, or describe({ category }) with the pane's id. A tracer that shows nothing
has a shut gate: open it first.

Editing these files: a name in backticks is a key, an option of a choice, a word of a film's script,
a preset, a font, a film size, a caption place, a field of a star system's body or a file, and the audit (`scripts/audit.mjs`) fails one that
does not exist and a key no file names. A number right after a key is held to its slider: on its range, and to
its default, nature's value or its end where the words say so.

| The pane | Its file | What it holds |
|---|---|---|
| Presets | [presets.md](knobs/presets.md) | the presets; fonts, film sizes, caption places |
| Playback | (below) | the page's own settings; sliders led round by themselves, on the page and in a film |
| Camera | [three-d.md](knobs/three-d.md), [camera.md](knobs/camera.md) | its circle, head, moves and hand, the sheet as it sees it; zoom, pan, cuts, the pair it holds |
| Particles | [particles.md](knobs/particles.md) | the flight; expansion; matter in orbit and its gas |
| Shape | [shape.md](knobs/shape.md) | the field as words, a path, a picture or a star map |
| Particle Lighting | [lighting.md](knobs/lighting.md) | a particle's light (the gate most often missed), its redshift, Doppler and tint |
| Black Hole | [black-hole.md](knobs/black-hole.md) | gravity on the particles and what makes a ring or a disc; capture; spin (Kerr); a white hole; where the hole rests; what stands in front of the holes |
| Neutron Star | [neutron-star.md](knobs/neutron-star.md) | a body of the star system, in a hole's stead or on an orbit: its face, beams and field |
| Planet | [planet.md](knobs/planet.md) | a body of the star system that wears the Earth's map, alone, on an orbit or in a hole's stead: its turn, its own sun and air |
| Earth | [earth.md](knobs/earth.md) | the real Earth, a body of the star system, from a spacecraft, pulling, hiding and shading matter: the Nile, a front at dawn, the edge of the air, the whole disc; the Moon and the Sun rising and setting over it, the Moon's shadow on the ground |
| Sun | [sun.md](knobs/sun.md) | a star seen near: the Sun, its far ultraviolet, an eclipse; a red giant |
| Second Black Hole | [companion.md](knobs/companion.md) | its orbit, waves and merger |
| Photon Ring | [photon-ring.md](knobs/photon-ring.md) | the ring round the shadow |
| Gravitational Lensing, Free Lens | [lensing.md](knobs/lensing.md) | the Einstein ring; matter where the rays show it (Ray Image) |
| Orbiting Stars | [orbiting-stars.md](knobs/orbiting-stars.md) | stars on orbits; a star torn into the field |
| Star System | [star-system.md](knobs/star-system.md) | stars, planets and moons you place one by one: stable orbits, a flyby, a list changed along a film |
| Neighbour Star | [neighbour-star.md](knobs/neighbour-star.md) | an X-ray binary: Roche lobe, accretion disc |
| Flows | [flows.md](knobs/flows.md) | bands of matter told where to go; the traced disc |
| Supernova | [supernova.md](knobs/supernova.md) | the blast: star, glare, light front, echo, dust, remnant, the Veil |
| Ringdown | [ringdown.md](knobs/ringdown.md) | a struck horizon on its clock |
| Title | [title.md](knobs/title.md) | the title's words, arrival, light, fall and leaving |
| Space Grid | [space-grid.md](knobs/space-grid.md) | the sheet's well; matter on the sheet; the lensed grid; the lattice; the horizon grid |
| Sheet Light | [sheet-light.md](knobs/sheet-light.md) | a flash running over the sheet, its photons, two beams |
| Sheet Marks | [sheet-marks.md](knobs/sheet-marks.md) | the path of light, the spin's axis, the drag's rings, the field's lines |
| Background Stars | [stars.md](knobs/stars.md) | the eye's stars; the stars as Hubble, Webb or a ground telescope photographs them; the sky's colour |
| Galaxies Meet | [galaxies-meet.md](knobs/galaxies-meet.md) | the Milky Way and Andromeda, star by star, until they are one |
| Galaxy, Star Cluster, Nebula, Cosmic Web, Primordial Plasma | [galaxy.md](knobs/galaxy.md), [star-cluster.md](knobs/star-cluster.md), [nebula.md](knobs/nebula.md), [web.md](knobs/web.md), [plasma.md](knobs/plasma.md) | a spiral galaxy, its core's flare and echo; a globular or open cluster; the sky's three layers |
| Bloom, Grade, Film Look | [bloom.md](knobs/bloom.md), [grade.md](knobs/grade.md), [film.md](knobs/film.md) | the finish, a telescope's noise |

**Playback.** `frameRateCap`, `fpsCounter`, `renderScale`, `antialiasing`, `cameraTrails`, `settleField` (a device's, in
no preset) and `scrollSpeedStep` act on the live page alone. `loops`, sliders that move by themselves, by a
formula too (a camera's flights: three-d.md), holds in a film. A whole circle of `cameraPitch` or `cameraYaw` round a body in the middle takes a round of about 20 s, and where the zoomed
body is larger than the frame, as many times longer as it is larger: a hundredth of `cameraZoom` × `blackHoleSize` (a star
cluster's `clusterSize`), where that is above 1. Where the sky is the subject, and for `cameraLookYaw`, about 20 s times
`cameraZoom`: a zoomed camera sees as many times fewer degrees, and on a quicker round the view flies by.

## The unit everything is measured in

`blackHoleSize` is the shadow's radius as a percent of the frame's short side, and the hole's mass. Every
other length round the hole is in black hole **radii** (`gravityReach`, `einsteinRadius`, `orbitSize`,
`companionSize`, `companionDistance`, `ringWidth`, a flow's radii, the lattice's cell, the camera's moves).
`horizonScale` counts Schwarzschild radii for the field and the orbiting
stars (black-hole.md, "Capture"), and so do the orbiting stars' `orbitClosest` and `orbitEscape`. A real
shadow is 2.6 Schwarzschild radii: n radii are 2.6 n Schwarzschild radii, the conversion a caption needs. What they are
in kilometres, and a second of the scene in seconds of life, `blackHoleMass` says, in suns (black-hole.md, "The mass in suns").
At `blackHoleSize` 0 there is no hole (no shadow, lens, ring, capture or pull), and the lattice, the flows and a
star system measure in `gridLatticeUnit`.

Metres are the other unit, for a film across the powers of ten: `frameMetres` is the frame's short side as a
power of ten of metres (0 a metre, 7 the Earth, 21 the Milky Way, 27 the observable universe, -10 an atom). A
flow whose `flowAMetres` is above its lowest (-36) has its radii in 10^that metres and keeps its true size
with or without a hole, where a flow in radii jumps when the hole comes or goes. A film's "powers" moves
`frameMetres`; places in metres ({ metres: [dx, dy] }) put words and shapes on it (craft/recipes.md, "A pull
back over orders of magnitude").

## Nature and its stand-ins

A caption may claim what a knob at nature's value shows; what a stand-in shows is a picture of the idea. Know
which a shot is made of. The `Nature` preset puts every knob below at nature's value.

| Law | Nature's value | Stand-in, and what it replaces |
|---|---|---|
| The pull | `gravityStrength` 1 (GM = c^2 r_s / 2), `gravityFalloff` 2 (Newton), `gravityRelativity` 1, the true distance | `gravityReach` ends gravity, which has no edge |
| Keeping speed | `gravityInertia` 1 (Newton's first law) | below 1 speed is lost every 60th of a second |
| The swirl | `orbitalStrength` 0 | Orbital Force, for the angular momentum infalling gas brings |
| The clock near a hole | `gravityFarClock` 1, a far camera's: matter never crosses the horizon | 0, the falling matter's own clock |
| Frame dragging | `frameDrag` 1, `frameDragFalloff` 0, the field's and the orbiting stars' | `frameDragFalloff` above 0, a vortex held near the shadow |
| Capture | `horizonScale` 1, the horizon's own sphere | |
| The lens | each ray traced, `lensingRing` 1, `lensingFalloff` 1, `lensingAbsorption` 0; matter at its primary image (`threeDImage` 1) | `lensingTwist`, `freeLensTwist` |
| The photon ring | its outline, and its bright side from the spin (`ringSpinFollow` 1) | its light from infall (`ringFeed`): a real ring is hot matter's light squeezed by the lens |
| A pair | `companionInspiral` 1, `companionWaves` 1, `companionSpin` 1, `companionPrecession` 1 | a gap moved by a track (`companionDistance`); waves made to be seen (`companionWaves` above 1, as Default has it); an inspiral sped up to a film's seconds |
| Curved space | Flamm's paraboloid, round a spin along the sheet's normal Kerr's equator: `gridWellShape` 1, `gridDepth` 1, `gridWellWidth` 1 | the well as slowed time (`gridWellShape` 0), whose depth is the scene's unit; the lensed grid's pull (`gridSkyPull`) |
| The path of light on the sheet | `gridFrontStrength` 1 with no `gridFrontField`, its delay against `lightPathStraight` | the drawn scale it bends in (`gridWellWidth`); a stronger field for all the light on the sheet (`gridFrontStrength` above 1, a zone `gridFrontField`) |
| The drag's rings | their sense, ratios and pace (`dragRings`, `dragRingPace` 1) | any other pace |
| A particle's light | the same whatever its speed, spread along its stroke (lighting.md) | |
| A planet's mass | a `starSystem` body of the `mass` it has beside a hole its size, near 0 | its `stead` in the hole's place, for a lens, a pull or a well that shows; `gridDepth` for a dish under it |
| A neutron star | a black body: `neutronBend` 1, `neutronShade` 0.6, `neutronDoppler` 1; its beams: `neutronBeamHeight` 1 | `neutronBend` 0, a flat ball; `neutronBeam`, radio as light; `neutronTurn` slowed; `neutronPeriod` past its own |

The default field stands on nature's values and a flight: the streams bend toward the hole, the near ones swing
round it, and behind it they cross into a narrow wake, gravitational focusing (a tracer at `gravityStrength` 5,
8 s of warm-up), and no disc forms (black-hole.md, "Gravity on the particles", says why and what brings one).
