# A neutron star in the hole's stead

| What you want | Knobs |
|---|---|
| A neutron star drawn where the hole stands, and the radius its surface is seen at (which the sheet's well and the capture of matter follow too) | `neutronStar`, `neutronSurface` |
| The heat of its crust under its field: its magnetic poles' heat in kelvin, how much hotter they are than its magnetic equator, the magnetic axis's angle from the spin's | `neutronHeat`, `neutronCaps`, `neutronTilt` |
| A magnetar's hot spot round its magnetic north pole: its heat in kelvin (0 none) and its size | `neutronSpot`, `neutronSpotSize` |
| How fast it turns about its spin's axis (`spinTilt`, `spinAxis`), turns a second | `neutronTurn` |
| How its light leaves it: its own gravity bending and reddening it (1 nature's), the limb's darkening (60% nature's), the turn's Doppler shift (1 nature's, its speed from `blackHoleSpin`) | `neutronBend`, `neutronShade`, `neutronDoppler` |
| Its dipole's loops (Sheet Marks' `fieldLines`, which a star draws by default): the field at its pole in powers of ten of gauss, a magnetar's twist of its field (its loops, and its caps' heat with or without them), their faint light where the field resonates with the surface's light, and that light's width | `neutronField`, `neutronTwist`, `neutronLoopLight`, `neutronLoopWidth` |

- `neutronStar` above 0 draws the star in the composite pass at the hole: a ball whose rim is seen
  `neutronSurface` shadow radii out (the shadow's own size below 1), its surface as physics gives it. It
  covers the shadow. It has the hole's mass, so the lens round it is its own: leave `lensingEnabled` on, and
  switch off the photon ring (`ringEnabled`), which a star has not. `neutronStar` is the light of the pole's
  own black body at the middle of the face, not its opacity: at 1 the pole there is the screen's white; as it
  falls the ball darkens toward black and still covers what is behind it; at 0 it is gone.
- Each place of the face is a black body at its heat (src/lib/black_body.ts, Planck's law in the screen's
  primaries). From some 100 000 K up the colour is one blue white and a hotter place is only brighter, as
  its heat: so `neutronHeat` changes the colour only below that (4000 K orange, 6500 K white, 20 000 K
  pale blue), and above it the heat's ratios across the face are what shows.
- The heat (`docs/scene.md`, "Its surface is as hot as its field lets heat out"): heat leaves the crust
  along the field, so the magnetic poles are hot caps and the magnetic equator `neutronCaps` times cooler
  (Greenstein and Hartke; `neutronCaps` 2 by default, a field of 10^12 to 10^13 gauss; a magnetar's more). Above 100 000 K
  the caps are that many times brighter: 2 is a soft cap, 4 a bright one on a dim star. The caps stand
  `neutronTilt` degrees from the spin's axis, so they sweep round it as the star turns and the star brightens
  and dims as a pulsar pulses: 0 keeps them on the axis, steady; 30 to 60 pulses; 90 lays them on the
  equator. A twist (`neutronTwist`, below) widens them, field lines drawn or not: the swollen field stands
  nearer upright at the surface.
- `neutronSpot` (kelvin, 0 none) heats a spot round the magnetic north pole, whole to half `neutronSpotSize`
  degrees, gone at it: the footprint of a magnetar's twisted currents (3 to 8 million K, a few kilometres:
  12 degrees, the default size, is some 2.5 km on a star of 12). Five times the pole's heat is a white spot
  that saturates; twice is a bright cap within the cap.
- `neutronTurn` turns the star about the spin's axis, `spinTilt` and `spinAxis` (and `blackHoleSpin`'s
  vector), the axis Sheet Marks draw: positive the spin's way. A magnetar turns once in 2 to 12 s (0.08 to
  0.5), which the frame shows as it is: `neutronTurn` 0.2, the default, is once in 5 s. A pulsar's hundreds a second
  would blur, so slow it to read it. The camera sees the turn about the axis it sees: `spinTilt` 80, the
  default, stands the axis up with the camera 10 degrees above the equator; 0 looks down the axis, where the
  caps circle the middle.
- `neutronDoppler` shifts the light by the surface's motion: the side turning toward the camera is seen
  hotter, so brighter. Its speed is the one `blackHoleSpin` gives a star that size through its moment of
  inertia (`src/lib/star_surface.ts`), not `neutronTurn`'s: at `blackHoleSpin` 0.5 and
  `neutronSurface` 1.41 the equator moves at 0.29 c, and its approaching limb is 1.35 times as hot and above
  100 000 K 1.8 times as bright as the receding one; at 0.9 it is near the star's breakup. A
  magnetar's spin is under 1e-4 and shows none: leave `blackHoleSpin` 0 for one.
- Its surface lies inside the rim seen, since light grazing it is bent: at `neutronSurface` 1.41 the surface
  is 3 Schwarzschild radii out (1.15 shadow radii), at 1 on the photon sphere (0.58), at 2 4.6 out (1.77).
  What reaches it is taken, as at a horizon: the particles and the orbiting stars at that sphere; a surface
  counts from `neutronSurface` 1, and a drawn star is as wide as the shadow at least. Matter no longer flies
  on through the star to the horizon.
- `neutronBend` 1 draws the face as the star's gravity acts on its light: a pixel shows the place whose ray
  reaches a far camera there, the law `threeDImage` draws matter near a hole by, so what lands on the star is
  drawn on its surface, and the light is seen as a black body sqrt(1 - r_s / R) as hot (1 + z = 1.22 at
  `neutronSurface` 1.41: above 100 000 K its light 0.82 as bright, 0.91 in the screen's numbers). At 1.41 the star shows 74% of its surface, 119
  degrees round from the middle of its face, its spin's poles 0.94 of the way to the rim when the camera is
  over its equator; at 2 it shows 64% (106 degrees), at 1.2 84% (134 degrees), and below 1.03 all of it. The
  rim stays where `neutronSurface` puts it. 0 draws the flat ball, half the star, unreddened. It needs no
  lens: it is the star's own, whatever `lensingEnabled` says.
- `neutronShade` darkens the face toward the rim by the angle its light leaves at: 60%, Eddington's grey
  atmosphere, leaves the rim 2/5 of the middle's light (in the screen's numbers 0.66 of it).
- The face is all of the star the scene draws, as nature does: its crust lies under an atmosphere
  centimetres deep, smooth, with no veins, no lit rim and no glow round it. For a halo, Bloom (bloom.md)
  is the camera's own, round anything bright.
- Its dipole (`docs/scene.md`, "Its dipole's loops"): `fieldLines` above 0 draws closed loops from cap to cap
  about the magnetic axis the caps stand on (`neutronTilt` from the spin's), turning with the star, with
  no gas and no `magnet`: `fieldKind` "by body", the default, gives a star its dipole and a hole the jets'
  field. `fieldLineFeet` shells of `fieldLineCount` loops each, the outermost crossing the magnetic equator
  `fieldLineLength` shadow radii out, the rest inside it at even steps of its logarithm. Each loop is a
  line of the flux in the star's gravity (Wasserman and Shapiro), so it stands a little nearer the star
  than flat space's r = L sin^2 theta and leaves the surface at the edge of its cap, at the angle the cap's
  heat is worked out by. For a magnetar seen whole: `blackHoleSize` 3.5, `neutronSurface` 1.6,
  `fieldLineLength` 16 (ten star radii), `fieldLineFeet` 3, `fieldLineCount` 6, `blackHoleSpin` 0,
  `neutronTurn` 0.2, `fieldEnabled` false and `ringEnabled` false (films/_lab_ is where such a scene
  stays).
- `neutronTwist` (radians, nature's 0 for a plain dipole) twists the loops as a magnetar's currents do, by
  nature's law in the star's gravity (Kojima's force-free field with Thompson, Lyutikov and Kulkarni's
  currents): the twist of the most twisted loop, foot to foot. The currents swell the loops and turn each
  by its own twist, most for loops reaching a few star radii out (at the largest twist round Star Surface
  1.6, 0.96 rad, a loop of reach 2 turns all of it, one of reach 10 0.61, one of reach 50 0.32; the swelling
  moves a loop of reach 10 to leave the star at 21 degrees from the pole instead of 16). A star holds
  no more than about a radian: 1.13 at Star Surface 6, 0.94 near 1.17, 1.06 at 1; past it the field is
  drawn at its largest (no static field holds more). For the most twisted look of a star, set
  `neutronTwist` to the slider's top. The loops wait for the table the page fetches (a frame or two), and
  the caps keep the untwisted dipole's heat till it comes. The twist moves the caps' heat too, with no
  lines drawn: the field leaves the surface nearer upright, so the caps widen (round Star Surface 1.6's
  star at its largest twist the heat is halfway, in T^4, between the pole's and the equator's 67 degrees
  from the pole instead of 62, 60 degrees out 6% hotter); the poles and the magnetic equator keep theirs.
  A still shows it only with `fieldLines` 0 and `neutronLoopLight` 0 (at a twist Loop Light's shells cross
  the face and ring its rim, so a face found by its bright pixels reads larger and darker) and the star a
  quarter of the frame or more (`blackHoleSize` 14 at `neutronSurface` 1.6): twist 0 against the top,
  compared pixel by pixel in linear light at `neutronCaps` 4, leaves 84% of the face brighter, its median
  ×1.054 and the edges of the band between the caps ×1.085.
- `neutronLoopLight` above 0, with a twist, draws each shell again wide (`neutronLoopWidth` pixels) and soft
  in the surface's own colour, as bright as the twist the field holds, where its field is the one whose
  electrons resonate with the surface's light there (resonant cyclotron scattering; the light loses
  energy as it climbs): whole there, a tenth where the field is 8.6 times off. `neutronField` sets where
  that is: at 10^14 gauss and a 3 million K pole round Star Surface 1.6's star, 9.1 star radii out on the
  magnetic equator untwisted and 10.6 at the largest twist, at 10^13 some 4.2, at 10^15 some 19.5,
  outside every loop shorter than that, so a short loop stays dark. Nature's brightness is no number the
  scene has: it is a stand-in, off.
- `neutronSurface` is the star's, not only its body's: above 0 the sheet's well (space-grid.md) closes in a
  round bottom inside that radius, so a star on the sheet sits in a bowl instead of over a throat.
- The sheet is drawn over the finished frame, star included: set `gridClearing` to `neutronSurface` and
  `gridClearingEdge` a little above it to keep the lines off its face.
- A star the camera passes into fades its light before it fills the frame (a lit ball that grew to the
  frame's edges measured a gold flash, mean brightness 30 to 108 and back in half a second), brings
  `neutronSurface` down to 1 as it darkens so the dark disc lands on the shadow's edge, then shrinks Black
  Hole Size to 0 over a few tenths of a second, the shadow closing like an iris (clip 1 of the first cut of
  the film meditation_4d, since removed, before commit 11fdd5f: its YOU light, surface and size).
