# Particle Lighting: how each particle shines and shifts colour

**A particle's light adds, whatever its speed** (`lightEnergy`): the gate most often missed.

- A moving particle spreads its light along its stroke, so a fast streak is faint and a slow one bright:
  one that crosses its own width ten times in a frame lays about a tenth of its light on each pixel. One
  that stands still lays it on its disc frame after frame: a still disc at full opacity is white from
  `lightEnergy` 0.17 at the default trails, so a field slowed or stopped stands in bright dots.
- n particles in one place are n times as bright: a crowd, the knot of a stream, the far field gathered
  toward the point ahead or a disc's dense inner edge shows how much matter it holds, and `filmKnee` rolls
  the top off toward white. Twice `numParticles` is twice the light, which `lightEnergy` or `baseBrightness`
  takes back.
- A 3D camera that turns or moves streaks every stroke, spreading its light along the streak.

| What | Keys |
|---|---|
| A particle's light, its own brightness, how particles differ | `lightEnergy`, `baseBrightness`, `particleLightSpread`, `particleGlowLeast` |
| The well's redshift; the Doppler shift of its own motion; how bright every shifted light is (Beaming, one knob for the field, the traced disc, the rings, the Horizon Grid and a neutron star) | `gravityRedshift`, `particleDoppler`, `particleBeam`, `particleDopplerTint` |
| The heat of a disc's hottest ring, whose black body Orbit Heat and Disc Heat colour its gas by | `discKelvin` |
| Depth and twinkle | `depthFade`, `minOpacity`, `maxOpacity`, `pulseIntensity`, `pulseSpeedMultiplier` |
| The tint of a fast flight | `flightTintAhead`, `flightTintEdge`, `flightTintBehind`, `flightTintGradient`, `flightTintLimit`, `flightTintFrom`, `flightTintFull` |

- Doppler shows on speed gravity gave and the particle kept (matter in orbit, a torn star, a field under
  `gravityInertia`, what a spin's turning space carries) and on the flight. An orbit needs a hole and
  `gravityStrength` above 0. Seen face on it crosses the sight and is only dimmed; seen from its rim (3D,
  `cameraPitch` near ±80) the approaching side is blue-white and bright, the receding side red and dim:
  the asymmetry of M87*.
- The flight tint is a look of its own besides Doppler. Its gate is the flight speed: at the defaults
  `flightTintFrom` lies above `baseSpeed`, so lower it to tint a slow flight. In 3D the point ahead leaves
  the frame as the camera turns, and a column seen from the side takes the edge colour.
- `flightTintBehind`'s default is a copy of `flightTintEdge`'s, so setting one means setting both: set it
  apart to mark what the flight leaves behind, or to the new edge colour to keep them alike. The tint
  colours move along tracks.
