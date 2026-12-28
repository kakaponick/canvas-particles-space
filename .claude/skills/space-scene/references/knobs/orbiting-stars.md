# Orbiting stars

A trace longer than the star's own tail needs `orbitTrail` above 0: at 0 a star still drags 0.05 s of the
scene's time behind it, which slow motion stretches (25 times slower, a 1.25 s tail, and near the line through
the hole, where the pictures sweep round the ring, some 30° of the ring past the picture's own 20°). The
spin's swing needs `blackHoleSpin` and `frameDrag` above 0. They move by the
field's gravity, its knobs and all (`gravityStrength`, `gravityFalloff`, `gravityRelativity`, `frameDrag`,
`frameDragFalloff`): at the defaults exact Schwarzschild geodesics round the main hole, and round a second hole
by the same law about it (companion.md). A `frameDrag` that swings their planes visibly swirls the field as hard.

| What | Keys |
|---|---|
| How many; the orbits' size, stretch and pace | `orbitCount`, `orbitSize`, `orbitEccentricity`, `orbitSpeed` |
| Look | `orbitTrail`, `orbitStarSize`, `orbitBrightness`, `orbitFadeIn` |
| How the orbits differ, tilt and turn | `orbitSizeSpread`, `orbitEccentricitySpread`, `orbitInclination`, `orbitTiltSky`, `orbitNodeSpread`, `orbitRetrograde` |
| Closest pass, escape | `orbitClosest`, `orbitEscape` |

- The orbit keys and `orbitCount` make every orbit anew when they change: set them at the start, or step
  them along a track with the hold ease on each key.
- `orbitSpeed` ends at 1, nature's: past it a star would outrun the world's light (E52), and a film's value above
  it is clamped to 1; below it the stars move in slow motion. For more turns in a film's seconds bring the orbits
  in (`orbitSize`: a turn takes its size to the 1.5) or make the hole smaller (`blackHoleSize` 2 runs every clock
  round it four times as fast as `blackHoleSize` 8, the default, the field's too).
- A star's nearest pass and its tear are events a film hangs its seconds on: `closest` of "black hole" and "star"
  ("star 2" by number), and `torn` ("events" in the film guide, topic tracks). No tool says where else a star is along its
  orbit (of one placed as a body of a list, star-system.md's dry run does); a film that times another place (behind the
  hole, at the far end of its orbit) reckons it from the seed's draws and Kepler's period by the far camera's clock, as
  `films/no_hiding` does, and reads it back on stills drawn at `orbitTrail` 0: a star straight behind the hole
  stands as two arcs whose middles sit at the shadow's top and bottom (their angles round the shadow's middle,
  read off the JPEG; the tail lies behind each arc's bright part). Seen 3° above the plane of a circle 4 radii
  out, a degree of the orbit moves the arcs some 20° round the ring there, so a still tells the place to a
  quarter of a degree.
- After its birth a star is moved by its motion alone: an equator that turns later leaves the orbits where
  they are. Seen straight on a tipped orbit is only a narrower ellipse; `orbitInclination`
  0 is seen edge-on from the side (`cameraYaw` 90 with a still hole).
- Both spreads at 0 put every star on the same ellipse, turned differently: a clean rosette, drawn by a
  long `orbitTrail` over several turns.
- A low `orbitClosest` with a high `orbitEccentricity` feeds stars to the ring; a high one keeps them all
  clear. A low `orbitEscape` replaces a flung star while it is still in the frame.
- A star falling in, at `gravityFarClock` 1, fades and freezes above the horizon instead of crossing it.
- Beside a close pair a wide `orbitSize` is torn open: stars cross to the second hole or are flung out.
- With `orbitRetrograde` above 0 the stars going against a spin feed the ring sooner.

## Tidal disruption: a star torn into the field

A hole's tides reach a star at `orbitTidal` times its tidal radius r_t = R (M_hole / M_star)^(1/3), R and
M_star its `orbitStarRadius` and `orbitStarMass` (powers of ten of the main hole's r_s and mass; nature's value of both in
describe() is the Sun's round a hole of `blackHoleMass`). A pass takes
as much of it as its depth r_t / r_p and `orbitStarIndex` say: at 3 (the Sun) the outer layers go from a
pericentre of r_t / 0.6 and the star is torn whole only within r_t / 1.85 (at r_t / 1.5 it loses half and flies
on as its core); at 1.5 from 2 r_t, whole within r_t / 0.9. The debris is particles of the field, so it needs
the field on and `gravityStrength` above 0. Keys:
`orbitTidal`, `orbitStarRadius`, `orbitStarMass`, `orbitStarIndex`, `orbitTidalShare`, `orbitTidalSpread`.

- **Under the presets `Nature`, `Schwarzschild`, `Kerr` and `White Hole` the stars have the Sun's radius and mass** round
  Sagittarius A*, but the default `orbitStarIndex` 1.5: a pass within 17.8 r_s takes some of one, within 9.9 r_s all of
  it (`orbitStarIndex` 3 makes it the Sun, below). Stars that are to circle nearer than 17.8 r_s unharmed (`orbitSize`
  below some 7) take the default star's two values, or a heavier hole's `blackHoleMass` with nature's two values at it.
- At the default star, a white dwarf round Sagittarius A* (`orbitStarRadius` -3.16, `orbitStarMass` -6.86),
  r_t is 0.13 r_s, inside the horizon: every star is swallowed whole. The Sun round Sagittarius A*
  (`orbitStarRadius` -1.26, `orbitStarMass` -6.63, `orbitStarIndex` 3) has r_t 8.9 r_s: a pass within 14.8 r_s
  takes some of it and one within 4.8 r_s tears it whole, so an orbit must dip that deep (`orbitClosest` below
  it, `orbitEccentricity` high enough); round a hole of a million Suns (`blackHoleMass` 1000000,
  `orbitStarRadius` -0.63, `orbitStarMass` -6) r_t is 24 r_s.
- One star a frame leaves debris, `orbitTidalShare` times the share the pass took. It stands through the
  star's outer layers that pass took, as its mass lies (`orbitStarIndex`),
  with the star's velocity: its energy spreads by G M R / r_t^2 each way at `orbitTidalSpread` 1, nature's,
  and keeps the star's own on average, so of a star on a parabola half comes back and half leaves, while of
  one on a tight ellipse all of it comes back in a thin stream. It flies at the field's pace (the stars' own
  at `gravityStrength` 1 and `orbitSpeed` 1), keeping all its speed whatever `gravityInertia` says, until a
  horizon takes it; `gravityRelativity` 1 makes its orbits precess.
- One star torn once, settling into a disc: `orbitCount` 1, `orbitSize` 5, `orbitEccentricity` 0.6, both
  spreads and `orbitInclination` 0, the Sun round Sagittarius A* as above, `orbitTidalShare` 0.5, and
  `orbitTidal` 7 (62 r_s, past the orbit's far end) for a tenth of a second, then 0, so the star is torn
  where it stands and no second star is. At `fieldCollisions` 0 the debris draws a rosette of loops that
  pass through each other; at 2 it is one compact eccentric disc within 15 s (particles.md, "Matter in
  orbit").
