# Every knob, by the law it belongs to

The map from an effect to the knobs that make it, a file to each pane of the Settings panel in
knobs/. Open the file of the effect's pane (the table below) before setting a key or writing a tracer;
this file holds what every pane shares: the unit and nature's values.

Each section of a pane's file is one law, built the same way:

- **What it needs** first, where no setting can say it: something behind the hole to bend, matter that
  reaches the horizon, seconds of warm-up. What a key needs of the other settings is its gate and mode
  in describe, each held to the picture by scripts/gates.mjs: set() answers "inert" for a key whose gate
  or mode is shut as the scene stands, and a film's plan for one shut at every second. A tracer that shows
  nothing has a shut gate; open it before tuning anything else.
- A table of the law's keys, grouped by what they do.
- What goes with what: how the keys act on each other and on other laws, and the traps, each told as
  cause -> what the frame shows.

A key's range, step, default, unit, nature's value (real; "none" for a stand-in), gate, mode and meaning
at length are describe's: describe({ keys }), a filter word, or describe({ category }) with the pane's id for
its whole list.

A name in backticks in these files is a key, an option of a choice, a word of a film's script, a preset, a
font, a film size, a caption place or a file, and the audit (`scripts/audit.mjs`) fails one that does not exist and a key no
file names. A number given a key stands right after the key, and the audit holds it to the slider: on its
range, and to its default, nature's value or its end where the words call it that (`trailIntensity` 0.15,
the default). Write the key beside a default, or leave the number to describe.

| The pane | Its file | What it holds |
|---|---|---|
| Presets | [presets.md](knobs/presets.md) | the reference presets and the scene presets; fonts, film sizes, caption places |
| Playback | (below) | the page's own settings |
| Camera | [camera.md](knobs/camera.md) | zoom, pan, cuts, the pair the camera holds |
| 3D View | [three-d.md](knobs/three-d.md) | the 3D camera's circle, head, moves and hand; the sheet as it sees it |
| Particles | [particles.md](knobs/particles.md) | the flight; expansion; matter in orbit and its gas; the magnetic field's jets |
| Shape | [shape.md](knobs/shape.md) | the field gathered into words, a path or a picture |
| Particle Lighting | [lighting.md](knobs/lighting.md) | a particle's light (the gate most often missed), its redshift, Doppler and tint |
| Black Hole | [black-hole.md](knobs/black-hole.md) | gravity on the particles; capture; spin (Kerr); a white hole; where the hole rests; what stands in front of the holes |
| Neutron Star | [neutron-star.md](knobs/neutron-star.md) | a neutron star in the hole's stead, its face, field and magnetosphere |
| Planet | [planet.md](knobs/planet.md) | a mapped planet in the hole's stead |
| Second Black Hole | [companion.md](knobs/companion.md) | a second hole, its orbit, waves and merger |
| Photon Ring | [photon-ring.md](knobs/photon-ring.md) | the ring round the shadow |
| Gravitational Lensing | [lensing.md](knobs/lensing.md) | the lens; matter drawn where the rays show it (Ray Image) |
| Orbiting Stars | [orbiting-stars.md](knobs/orbiting-stars.md) | stars on orbits; a star torn into the field |
| Flows | [flows.md](knobs/flows.md) | bands of matter told where to go; the traced disc |
| Supernova | [supernova.md](knobs/supernova.md) | the blast on its clock: star, glare, light front, echo, dust, remnant |
| Ringdown | [ringdown.md](knobs/ringdown.md) | a struck horizon on its clock |
| Title | [title.md](knobs/title.md) | the title's words, arrival, light, fall and leaving |
| Space Grid | [space-grid.md](knobs/space-grid.md) | the sheet's well; matter on the sheet; the lensed grid; the lattice; the horizon grid |
| Sheet Light | [sheet-light.md](knobs/sheet-light.md) | a flash running over the sheet, its photons, two beams |
| Sheet Marks | [sheet-marks.md](knobs/sheet-marks.md) | the path of light, the spin's axis, the drag's rings, the field's lines |
| Background Stars | [stars.md](knobs/stars.md) | the stars and the sky's colour |
| Nebula, Cosmic Web, Primordial Plasma | [nebula.md](knobs/nebula.md), [web.md](knobs/web.md), [plasma.md](knobs/plasma.md) | the sky's three layers |
| Bloom, Grade, Film Look | [bloom.md](knobs/bloom.md), [grade.md](knobs/grade.md), [film.md](knobs/film.md) | the finish of the whole frame |

**Playback.** `frameRateCap`, `fpsCounter` and `scrollSpeedStep` belong to a device or to a hand on the
wheel. They act on the live page alone, and the first two are in no preset.

## The unit everything is measured in

At `blackHoleSize` 0 there is no black hole: no shadow, lens, ring, capture or pull, and the lattice and the
flows measure their cells and radii in `gridLatticeUnit` instead.

`blackHoleSize` is the radius of the shadow, as a percent of the frame's short side. Every other length
around the hole is in **radii**, black hole radii: `gravityReach`, the Einstein ring (`einsteinRadius`),
`orbitSize`, `companionSize`, `companionDistance`, `ringWidth`, a flow's radii, the
lattice's cell, the 3D camera's moves (`horizonScale` too, but for the field in 3D and the orbiting
stars, knobs/black-hole.md, "Capture"). So one key scales the whole black hole and nothing has to be kept in step. The size is
the hole's mass as well: at a fixed place on the screen the pull grows with the size, at the shadow's
edge it falls with it, and matter a given number of radii out turns as many times slower (knobs/black-hole.md).

A real shadow is 2.6 Schwarzschild radii, so n radii are 2.6 n Schwarzschild radii: that is the one
conversion a caption or a description needs. The orbiting stars' own distances (`orbitClosest`,
`orbitEscape`) are counted in Schwarzschild radii, the unit of their physics, and still follow the size.

A length in metres is the other unit, for a film that crosses the powers of ten. `frameMetres` is the
frame's short side in metres, as a power of ten (0 a metre, 7 the Earth, 21 the Milky Way, 27 the observable
universe, -10 an atom); a flow whose `flowAMetres` is above its lowest (-36) has its radii in 10^that metres,
drawn at the size `frameMetres` says, so it keeps its true size with or without a hole, where a flow in radii
jumps when the hole comes or goes (it takes `gridLatticeUnit` then). A film's "powers" moves `frameMetres`
and draws the things of the world at their true sizes along it; places in metres ({ metres: [dx, dy] })
put words and shapes on them (craft/recipes.md, "A pull back over orders of magnitude").

## Nature and its stand-ins

Most laws have a value nature gives, which describe holds for each knob as "real" (and its hint says where
it has the room: "1 = real", "2 = Newton") and the table below lists whole, and the `Nature` preset puts
every one of them there; a few laws the scene does not simulate are drawn by a stand-in, whose real value
describe gives as "none". A caption may claim what a knob at nature's value shows; what a
stand-in shows is a picture of the idea. Know which of the two a shot is made of.

| Law | Nature's value | Stand-in, and what it replaces |
|---|---|---|
| The pull | `gravityStrength` 1 (the gravity the orbiting stars move by, GM = c^2 r_s / 2), `gravityFalloff` 2 (Newton), `gravityRelativity` 1 (the Schwarzschild geodesic's term), the true distance, with 3D on or off | `gravityReach` ends gravity, which has no edge (its most, which is its real value and its default, holds the field's far end round the smallest hole; round the default hole the wake behind it stops changing from about 200) |
| Keeping speed | `gravityInertia` 1 (Newton's first law) | below 1 a share of the speed is lost every 60th of a second; 0 moves a particle only while it is pushed |
| The swirl | none: `orbitalStrength` 0 | Orbital Force, for the angular momentum infalling gas brings with it |
| The clock near a hole | `gravityFarClock` 1, a far camera's: matter slows toward the horizon and never crosses it | 0, the falling matter's own clock: it crosses the horizon in its own short time, which no far camera sees |
| Frame dragging | `frameDrag` 1, `frameDragFalloff` 0 (the turn of space as 1 / r^3); orbits' planes `orbitDrag` 1 | `frameDragFalloff` above 0, a vortex held near the shadow |
| Capture | `horizonScale` 1: the horizon's own sphere (held at 1.05 Schwarzschild radii, where matter has faded from sight) | |
| The lens | every pixel's ray followed round the hole, `lensingAbsorption` 0; matter near a hole at its primary image (`threeDImage` 1) | |
| The photon ring | its outline, and its bright side from the spin (`ringSpinFollow` 1) | its light from infall (`ringFeed`): a real ring is hot matter's light squeezed by the lens |
| A pair | `companionInspiral` 1 (the gap closed by the pair's own waves), `companionWaves` 1 (the quadrupole formula's strain), `companionSpin` 1, `companionPrecession` 1, `companionLensDepth` 1 | a gap moved by a track (`companionDistance`); waves made to be seen (`companionWaves` above 1, as Default has it); an inspiral sped up to a film's seconds (`companionInspiral` above 1) |
| Curved space | the sheet's well as the curving of space itself, Flamm's paraboloid: `gridWellShape` 1, `gridDepth` 1, `gridWellWidth` 1, its height at the sheet's edge taken off; the shape of the grid's pull | the well as the slowing of time (`gridWellShape` 0), which nature gives no depth: 2.5 radii at the shadow's edge for each `gridDepth`, the scene's unit; the grid's pull's size (`gridSkyPull`), a diagram's |
| The path of light on the sheet | `lightPath`'s ray at `lightPathStrength` 1, its delay against `lightPathStraight` | the scale it bends in (`gridWellWidth` widens the well and its field with it), a stronger field (`lightPathStrength` above 1) |
| The drag's rings | their sense, and their ratios as the field's own law of the drag gives them (`dragRings`) | their pace (`dragRingPace`) |
| A particle's light | | its speed on the screen: a drawing rule, so the eye reads motion |
| A planet's mass | `planetMass` 0: beside a hole its own size a planet weighs nothing (the Earth a billionth), so it bends no light, pulls nothing and dents no sheet | `planetMass` above 0, as Default has it: the hole's own mass under the map, a body as compact as a neutron star, for a lens, a pull or a well that shows; `gridDepth` for a dish under a light planet |
| A neutron star's face | a black body at the heat its crust has under its field (`neutronHeat`, `neutronCaps`, `neutronTilt`; a twist's, `neutronTwist`, too); `neutronBend` 1: its own gravity bends and reddens the light of its face, and more than half of it is seen; `neutronShade` 0.6, an atmosphere's limb; `neutronDoppler` 1 | `neutronBend` 0, a flat ball |

The default field stands on nature's values (as in the `Nature` preset): `threeD`, `gravityInertia`,
`gravityFalloff`, `orbitalStrength` and `gravityReach` at their real values, and a flight. It shows what gravity does to a stream of matter flying past a hole: the
streams bend toward it, the near ones swing round it, and behind it they cross into a narrow wake,
gravitational focusing (seen in a tracer at `gravityStrength` 5, 8 s of warm-up). No disc forms, as none
would in nature: a disc needs angular momentum, and a straight flight brings none. A disc in this scene is
matter in orbit (born circling, moved by gravity alone: knobs/particles.md), Orbital Force (the stand-in), a
flow (matter told where to go) or the orbiting stars, which keep their own speed and angular momentum as
bodies do.

