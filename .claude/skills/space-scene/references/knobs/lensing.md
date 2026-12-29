# The lens: how light bends

Needs something behind the hole to bend: `gridSky`, the stars, the nebula, the field. A said look: a film's
warmup 0. The bodies of `starSystem` bend the sky by their own mass, a hole or none (star-system.md).

Keys: `lensingEnabled` on; `lensingRing`, `lensingFalloff` and `lensingTwist` shape it, each 1, 1 and 0 the real thing;
`lensingAbsorption` (the dark zone round the shadow, 0 nature's); `lensingFormed` fades it in. A lens that needs no hole,
anywhere on the frame: "The Free Lens" below. `Nature` and `Schwarzschild` (presets.md) are the faithful setups.

- The lens bends the finished picture (particles, stars, grids), not the particles' paths, so the particles
  are seen as if they lay behind the hole: matter falling to the shadow is drawn pushed out to the Einstein
  ring and mirrored inside it, with a dark band between ring and shadow. A fall or a ring that must reach the
  shadow's edge is drawn with `lensingEnabled` false, or near a hole by `threeDImage` (below); with the lens
  on, the band is the lens's own picture and reads as one.
- The real ring is not set: the lens sees the hole from where the camera stands, as far off as the frame draws it,
  so `blackHoleSize` sets it: at `blackHoleSize` 8%, the default, 3.34 shadow radii (28.9 Schwarzschild radii
  away on a 16:9 frame), 2.09 at 30% (7.7), 6.19 at 2% (115). `cameraMoveIn` brings the camera nearer (a
  smaller ring, a wider warp); `cameraZoom` is a longer lens and leaves the ring alone. measure() reports the
  ring drawn, `lensingRing` counted in (lens.einstein, lens.camera, and lens.secondEinstein, lens.secondCamera for a
  second hole); a film reads the main one as `einsteinRadius`. A caption that claims the real ring reads it at
  `lensingRing` 1.
- `lensingRing` draws it wider or narrower at the same shadow, `lensingFalloff` above 1 ends the bend near the ring and
  below 1 carries it over the frame, `lensingTwist` winds the sky round the hole. They move what is seen as the sky: with
  `threeDImage` at its default the particles keep the real rays, so set it to 0 for the particles to follow the ring. A
  second hole (`companionSize`) makes all three inert.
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

## The Free Lens

An unseen mass before the whole picture (`freeLens` above 0, a category of its own), which bends all the composite draws:
the holes and their shadows, the particles, the sky, the title. No hole and no `lensingEnabled` needed; a said look. The
space sheet with its marks and photons is drawn over it, unbent.

- Its place is `freeLensX`, `freeLensY` (shares of the frame, past 0 and 1 outside it), its ring `freeLensRadius`. A pass
  before a star, a hole or a title is a track of `freeLensX`; `freeLens` itself fades the lens in.
- The mass: `freeLensFalloff` 1 a point, 0 a galaxy's halo; `freeLensCore` its soft middle, 0 a point whose middle shows
  the whole frame squeezed and mirrored; `freeLensStretch` with `freeLensAngle` breaks the ring into arcs and a small
  bright thing right behind the middle into an Einstein cross. `freeLensTwist`, and `freeLensFalloff` above 1 (a compact
  bubble), are looks no mass gives.
- The layers of the particles hold the frame alone, so a ray bent past the frame's edge shows them mirrored there: at
  the default `freeLensCore` a ring wider than some 0.4 of the way to the nearest edge shows it, at 0 a point mass's ring
  of any size does in its middle, and a softer core allows a wider one. The sky, drawn along the ray, does not show it.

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
