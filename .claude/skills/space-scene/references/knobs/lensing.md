# The lens: how light bends

It bends only what lies behind the hole: `gridSky`, the stars, the nebula, the field.

The lens bends the finished picture (particles, stars, grids), not the particles' paths.

So the particles are seen as if they lay behind the hole. Matter that falls to the shadow is drawn where
the lens shows light from just behind it: pushed out to the Einstein ring and mirrored inside it, with a
dark band between the ring and the shadow where the rays come from far behind. A fall or a ring that
should reach the shadow's edge is drawn with `lensingEnabled` false (or under the 3D front layers, section
11, for what stands in front). With the lens on, the band is the lens's own picture and reads as one.

| What | Keys |
|---|---|
| On or off | `lensingEnabled` |
| Dark zone around the shadow | `lensingAbsorption` |

- The lens follows every pixel's ray round the hole (a Kerr one when it spins) from the scene's own camera:
  the Einstein ring, the mirrored image inside it and the thin photon rings come from the physics, and
  `lensingAbsorption` is its one knob.
- The physically faithful setup is the `Nature` preset, or `Schwarzschild`, the same with no spin (section
  17). `Default` traces the lens too and tunes the rest for the look.
- The ring is not set: it is where the camera stands, and the camera stands as far from the hole as the
  frame draws it. `blackHoleSize` sets it (28.9 Schwarzschild radii at `blackHoleSize` 8%, the default, on a 16:9 frame, a
  ring of 3.34 shadow radii; 7.7 r_s and 2.09 at 30%; 115 r_s and 6.19 at 2%), and in 3D `cameraMoveIn`
  brings it nearer (a smaller ring, a wider warp of the sky). `cameraZoom` is a longer lens and leaves the
  lens as it is. measure() reports the ring (lens.einstein) and the camera's distance (lens.camera), and a
  second hole's beside them (lens.secondEinstein, lens.secondCamera); a film reads the main ring as `einsteinRadius`, a circle's radius or a caption's number.
- A wide ring needs a small hole: a ring wider than the frame puts the whole frame inside it, where the sky
  is seen shrunk and mirrored. From some 3 000 Schwarzschild radii (`blackHoleSize` about 0.08%) the
  graphics card's precision breaks the sky's lines far from the hole into dots.
- The shadow is the one a camera there sees, a little inside `blackHoleSize` near the hole (1.4% at the
  default, 1.7% at 30%), and a hole off the frame's middle is drawn as an ellipse stretched away from it,
  as a perspective camera draws a sphere.
- `lensingEnabled` cuts the lens; `lensingFormed` fades it in.
- On a dark sky the lens shows little, and a sky of point stars alone reads as a swirled field round the
  hole. `gridSky` (space-grid.md) shows exactly what the lens does; for the Einstein ring and its mirrored
  image in the sky itself, a nebula (`nebula` about 0.6) behind denser, larger stars (`starCell` about 14,
  `starsSize` about 2, `starsBrightness` about 2.5) draws its arcs.
- What lights the photon rings is whatever lies right round the hole in the picture behind it: each
  ring is the whole sky squeezed, and only a bright thing near the hole survives the squeeze. The lensed
  grid and the stars turn to an even speckle there; orbiting stars with long traces (`orbitCount` 40,
  `orbitSize` 2.5, `orbitTrail` 20) give every ring a copy of their loops, as a real hole's rings hold its
  disc. The drawn photon ring sits on top of the traced ones, so turn it off for a look at them.
- The flows of the equator can be traced too (`flowTrace`, flows.md): the lens then reads them where
  each ray crosses the equator instead of as a picture behind the hole.
- `lensingAbsorption` takes light away around the shadow. When the particles next to the hole look dim,
  lower it first, before any brightness of the particles themselves.

## Matter where the rays show it

It needs matter within `threeDImageReach` of a hole, with 3D on or off. What stands in front of the holes and the band behind them: black-hole.md, "What stands in front of the holes".

- `threeDImage` (Ray Image, 1 the real thing) draws matter near a hole at its primary image, the place the
  hole's rays show it: the far side of a disc arched over the shadow and never inside its edge, what stands
  beside the hole half a Schwarzschild radius farther out, what stands in front left where it is. It is the
  particles', the flows' and the orbiting stars' traces' counterpart of `flowTrace`: a thin ring of matter
  in orbit 4 radii out (`fieldOrbit` 1, `fieldOrbitRadius` 4, `fieldOrbitSpread` 0), seen 10° above its
  plane, stands within 0.03 radii of the traced disc's over the shadow: the lens's camera is the 3D camera. At 0
  matter is
  drawn at its straight projection, in front unbent and behind through the lens as if it were sky: a disc's
  far side is then thrown out to the sky's Einstein ring, far too high. A track from 0 to 1 lifts the far
  side into place.
- `threeDImageReach` is how far from a hole, in its radii by the true distance, matter is drawn so: 6
  holds a disc and what falls into it. Past it the matter is let go over `threeDFrontLetGo` times the reach.
  Only the primary image is drawn: the second image, the thin arc under the shadow that the traced disc
  shows, is not, and matter beyond the reach behind the hole is the lens's, which shows it twice.
- Not moved by the rays: what a Shape holds (it is laid on the screen), what lives on the sheet and the
  lattice (diagrams).
