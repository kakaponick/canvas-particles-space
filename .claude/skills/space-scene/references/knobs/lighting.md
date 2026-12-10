# Particle Lighting: how each particle shines and shifts colour

**A particle's light adds, whatever its speed.** Over each 60 Hz frame a particle gives off `lightEnergy`
times its own light (its colour, `baseBrightness`, the opacity its depth gives it, its share of
`particleLightSpread`, the shifts of the well and of its motion) on every pixel of its disc, and the
strokes add it in linear light: 1 lays white over a still disc in one frame. This is the gate most often
missed:

- A particle that moves spreads the same light along its stroke, so a fast streak is faint and a slow one
  bright: one that crosses its own width ten times in a frame lays about a tenth of its light on each pixel
  of its path. One that stands still lays it on its disc frame after frame, and the trails hold
  1 / -ln(1 - `trailIntensity`) frames of it, 6 at `trailIntensity` 0.15, the default: a still disc at full opacity is white
  from `lightEnergy` 0.17, so a field slowed or stopped stands in bright dots.
- Light adds: n particles in one place are n times as bright, so a crowd, the knot of a stream, the far
  field gathered toward the point ahead or a disc's dense inner edge shows how much matter it holds, and
  `filmKnee` rolls the top off toward white. `numParticles` is how much light the field gives off: twice the
  particles, twice the light, which `lightEnergy` or `baseBrightness` takes back.
- A particle's light is its disc's: a thin far one gives off less than a wide near one, as its width
  squared, down to `particleSizeMin`.
- A 3D camera that turns or moves streaks every stroke (each starts where the particle was seen last
  frame), spreading its light along the streak.

| What | Keys |
|---|---|
| How much light a particle gives off over a frame, its own brightness | `lightEnergy`, `baseBrightness` |
| How much each particle's own light differs, the mean kept | `particleLightSpread` |
| The light lost climbing out of a hole's well (1 = nature) | `gravityRedshift` |
| The light shifted by the particle's own motion (1 = nature), the power of the shift its brightness goes as, how far its colour turns per doubling | `particleDoppler`, `particleBeam`, `particleDopplerTint` |
| How depth changes it | `depthFade`, `minOpacity`, `maxOpacity` |
| Twinkle | `pulseIntensity`, `pulseSpeedMultiplier` |
| The tint of a fast flight: its colours ahead, at the edges and behind, where one gives way to the other, how much, from what speed | `flightTintAhead`, `flightTintEdge`, `flightTintBehind`, `flightTintGradient`, `flightTintLimit`, `flightTintFrom`, `flightTintFull` |

- `gravityRedshift` 1 dims matter by (1 - r_s / r)^2 as it nears a hole, as redshift and time dilation do:
  infall fades toward the shadow instead of heaping into a white band at its edge. 0 lights every distance
  alike.
- `particleDoppler` 1 shifts a particle's light by nature's Doppler factor g = sqrt(1 - v^2/c^2) /
  (1 - v . n / c) for its own motion as the camera sees it: brightness times g^`particleBeam` (3, a blob
  of matter), colour turned toward the photon ring's `ringColorApproaching` above g = 1 and
  `ringColorReceding` below, wholly at `particleDopplerTint` doublings. The speed of light is the field's
  own, sqrt(`gravityStrength`) × 1.2 short sides of the frame a second (c^2 = 2 GM / r_s, the shadow 2.6
  Schwarzschild radii), and a kept speed is counted by the particle's own clock, u, seen as
  u / sqrt(1 + u^2 / c^2): on the last stable orbit 0.58 c by its own clock, 0.5 c as seen. It shows on
  speed gravity gave and the particle kept, matter in orbit (particles.md), a torn star (orbiting-stars.md), a field
  under `gravityInertia`, on what a spinning hole's turning space carries, and on the flight, which is a
  speed of each particle's own: straight ahead it comes in bluer and brighter, and past half light's speed
  the sides go red and dark (`flightTintAhead`, a look of its own, tints a fast flight besides). An orbit
  needs a hole and `gravityStrength` above 0; one
  seen face on crosses the sight and is only dimmed; seen from its rim (3D, `cameraPitch` near ±80), the
  approaching side is blue-white and bright, the receding side red and dim, the asymmetry of M87*.
  Strokes stop at full, so beaming mostly darkens the receding side.
- The tint of a fast flight is the Doppler shift of light met head-on and from the
  side: `flightTintAhead` round the point the field flies out of, `flightTintEdge` toward the edges. Its
  gate is the flight speed: it begins at `flightTintFrom`, which at the defaults lies above `baseSpeed`,
  so lower `flightTintFrom` to tint a slow flight; it is whole at `flightTintFull`. `flightTintGradient`
  places the turn between the two colours (at 1 and below the whole frame is the colour ahead) and
  `flightTintLimit` how much of a particle's own colour the tint replaces (at 1 a fast flight is two flat
  colours). In 3D the point ahead is where the line of flight is seen: it leaves the frame as the camera
  turns, a column seen from the side takes the edge colour, and past a quarter turn off the flight the
  edge colour turns toward `flightTintBehind`, whole straight behind. Its default is a copy of
  `flightTintEdge`'s, so setting one means setting both: set it apart to mark what the flight leaves
  behind, or set it to the new edge colour to keep the two alike. With 3D off the camera looks ahead. The
  tint colours move along tracks.
