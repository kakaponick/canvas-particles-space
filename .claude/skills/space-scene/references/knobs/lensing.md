# The lens: how light bends

Needs something behind the hole to bend: `gridSky`, the stars, the nebula, the field. A said look: a film's
warmup 0. The bodies of `starSystem` bend the sky by their own mass, a hole or none (star-system.md).

Keys: `lensingEnabled` on; `lensingAbsorption`, its one knob (the dark zone round the shadow, 0 nature's);
`lensingFormed` fades it in. `Nature` and `Schwarzschild` (presets.md) are the faithful setups.

- The lens bends the finished picture (particles, stars, grids), not the particles' paths, so the particles
  are seen as if they lay behind the hole: matter falling to the shadow is drawn pushed out to the Einstein
  ring and mirrored inside it, with a dark band between ring and shadow. A fall or a ring that must reach the
  shadow's edge is drawn with `lensingEnabled` false, or near a hole by `threeDImage` (below); with the lens
  on, the band is the lens's own picture and reads as one.
- The ring is not set: the lens sees the hole from where the camera stands, as far off as the frame draws it,
  so `blackHoleSize` sets it: at `blackHoleSize` 8%, the default, 3.34 shadow radii (28.9 Schwarzschild radii
  away on a 16:9 frame), 2.09 at 30% (7.7), 6.19 at 2% (115). `cameraMoveIn` brings the camera nearer (a
  smaller ring, a wider warp); `cameraZoom` is a longer lens and leaves the ring alone. measure() reports it
  (lens.einstein, lens.camera, and lens.secondEinstein, lens.secondCamera for a second hole); a film reads the
  main ring as `einsteinRadius`.
- A shape behind the hole is drawn twice, pushed out past the Einstein ring and mirrored inside it, and a
  point exactly behind the hole's middle as the whole ring. A letter makes one joined ring only where a stroke
  lies behind that middle (a stem, a bar): a round letter centred on it, an О, draws two thin rings with black
  between, one outside the Einstein ring and one inside, and reads as the letter's own shape (`films/bent_line`).
- A ring wider than the frame puts the whole frame inside it, the sky shrunk and mirrored. From some 3 000
  Schwarzschild radii (`blackHoleSize` about 0.08%) the card's precision breaks the sky's far lines into dots.
- The shadow is the one a camera there sees: a little inside the size set (1.4% at 8%, 1.7% at 30%), and an
  ellipse stretched away from the middle when the hole is off it.
- A dark sky shows little, and point stars alone read as a swirled field. `gridSky` (space-grid.md, "The
  lensed grid") shows exactly what the lens does; for the ring and its mirrored image in the sky itself, a
  nebula (`nebula` about 0.6) behind denser, larger stars (`starCell` about 14, `starsSize` about 2,
  `starsBrightness` about 2.5).
- A hole on black, shown by stars alone: a sky as dense as `starCell` 8 with `starDensity` 0.25, at
  `starsBrightness` 3 with no absorption, draws the shadow as a black disc inside a band of small mirrored
  stars and the Einstein ring's arcs (`films/far_side/far_side.js`, its last shot); the default sky leaves
  the frame empty there. A long lens magnifies the sky and thins it with the star: `skySize` the focal length
  times `cameraZoom` (3120 at 3.25) keeps its stars as close on the frame as at Zoom 1. A contact sheet's
  tiles lose the points: judge it in a still at the film's size, and keep Bloom off the sky, which swells
  every star into a blot.
- The thin photon rings inside are the whole sky squeezed: only a bright thing near the hole survives. Grid
  and stars turn to speckle there; orbiting stars with long traces (`orbitCount` 40, `orbitSize` 2.5,
  `orbitTrail` 20) give every ring a copy of their loops. The drawn photon ring sits on top: turn it off to
  see them.
- Particles next to the hole look dim: lower `lensingAbsorption` first, before any brightness.
- The equator's flows can be traced (`flowTrace`, flows.md): the lens reads them where each ray crosses the
  equator.

## Matter where the rays show it

Takes matter at any distance from a hole. Key: `threeDImage` (Ray Image, 1 the real
thing). What stands in front and the band behind, which decides for Ray Image's share below 1, the lattice, the
sheet and what a Shape holds: black-hole.md, "What stands in front of the holes".

- At 1 a disc's far side arches over the shadow as the traced disc's does (its camera is the scene's). At 0
  it is thrown out to the sky's Einstein ring, far too high; a track from 0 to 1 lifts it into place.
- Every image holds the light its area does: the field's particles are brighter on the arch, a flow's strokes
  and a star's trace wider there. Each is drawn a second time, the light that went round the hole the other
  way: an arc under the shadow for a disc seen from above its rim, a thin line round the shadow's edge for
  what stands in front of the hole.
