# A second black hole and its waves

Its waves show only on the sheet: `companionWaves` and `gridWaveLift` above 0 with `gridSheet` on, or with
`gridRide`, whose matter and flows rise and sink with it (`gridRideWave`), its lines off or on. A wave moves
no picture, so the sky, the stars, the nebula, `gridSky` and particles off the sheet do not show it. The
plane's precession needs a spin on either hole and `companionPrecession` above 0.

| What | Keys |
|---|---|
| Size (its mass), gap, the waves' own closing, the pair's clock, the gap the chirp stops at (1 nature's, where it meets the ringing) | `companionSize`, `companionDistance`, `companionInspiral`, `companionSpeed`, `companionClosest` |
| The spiral wave | `companionWaves` |
| Where it starts on the orbit; the orbit's plane; a lone hole's ringing plane | `companionPhase`, `companionTilt`, `companionNode`, `loneTilt`, `loneNode` |
| The seconds since the merger | `merger` |
| What a merger leaves | `companionSpin`, `companionOval`, `companionHandover` |
| Its own spin, and the spins' precession | `companionOwnSpin`, `companionSpinTilt`, `companionSpinAxis`, `companionPrecession` |
| Its ring | `companionRingFeed`, `companionRingSides` |
| How deep behind the other a hole's ring is hidden by its shadow | `companionHideDepth` |

- The two turn by Kepler's law, so closing `companionDistance` speeds them up by itself, and moving it from
  far to 0 over a film is a merger (the in ease on its last key). `companionSpeed` is clamped at 1, nature's:
  past it a closing pair's holes would outrun the world's light (E50). At 1 a turn takes many seconds: its time
  goes as the gap to the 1.5, so a short film that shows the pair circling brings it closer (half the gap, 2.8
  times the turns) or lets `companionInspiral` close it.
- At `companionDistance` 0 they are one hole that rings, sends a last wave and flies off at the kick the waves
  give it: a pixel a second or less without spin, some 16 px/s at 1080p for a superkick (equal holes of spin
  0.9 at 51 degrees to the orbit, their spins' parts in its plane opposed). Its size goes with the angle from
  the line they meet on to those parts, round the way the pair turns: largest near 105 and 275 degrees, down
  the orbit's axis and up it, none near 20 and 200. Under `merger`, `companionPhase` turns the line.
- `companionInspiral` merges the pair by itself. Pick the gap for the turns and the multiple for the
  seconds. At `blackHoleSize` 8, the default, `companionInspiral` 30 merges equal holes from 8 radii in 12.7 s
  after 1.4 turns, and nature's own rate from 4 radii takes 23.5 s and 6.8 turns; the seconds go as
  `blackHoleSize`. A film's warm-up comes off them: with the 2 s it has unless told, the two merge at its
  second 10.7 after 1.2 turns, and at 21.5 after 6.4. With `companionInspiral` above 0 the gap is the pair's
  state: a shape drawn at `companionDistance` no longer marks the orbit.
- Trap: a live film that loops finds the pair as its last round left it, merged. Hold `companionInspiral`
  at 0 for the first tenth of a second (a key at second 0 with the hold ease, its value at 0.1): that puts
  the gap back at Distance.
- A film that opens after the merger runs `merger` (the Merger Clock) from that second, as `ringing` runs:
  the two are one, met at `companionPhase`, and the ringing, the last wave and the kick's flight are those of
  that second. To open on a merger a film played to, read the pair of measure() there, its phase and
  since, and give them to `companionPhase` (in degrees) and `merger`.
- The last turns, the merger and the ringing are one motion: the main hole is drawn out toward the
  companion, and the oval keeps turning the way the pair did while it dies away. Its tones run on the
  pair's clock, so `companionSpeed` scales them while `ringdownPitch` and `ringdownLength` leave them alone.
- Unequal masses ring in odd m too: `companionSize` 0.33 or 3 (q = 3) leaves one end standing out where the
  heavier hole was and three-, four- and five-fold ripples a few hundredths of the radius deep at Wobble
  Size 0.1. Spins laid across the orbit (`spinTilt` and `companionSpinTilt` near 90) lean the merged spin:
  two equal holes spinning 0.8 the same way in the orbit's plane leave some 0.76 leaning 20 to 26 degrees,
  as the line they meet on lies, and the oval wobbles, its radius breathes, the wave goes uneven. Spins along the orbit (`spinTilt` 180, the pair
  turning the default way) keep the oval turning on. A hole left spinning against the pair's turn rings
  mostly in its m = -2 tone.
- How far the merged hole is drawn out is `ringdownAmplitude` (ringdown.md) times `companionOval`. It keeps
  both holes' own spins (black-hole.md, "Spin").
- Trap: a `companionWaves` value copied from a clip of `films/` (3 in
  `films/fourth_dimension/clips/03_ripple.js`, 6 in `films/fourth_dimension_pop/clips/08_ripple.js`) is of
  an older scale: multiply it by 8.64 / (1 + `companionSize`), and past the top raise `gridWaveLift` by
  what is left over.
- A ripple that reads all through a merger: the wave is weak far apart and steep at the merger, so move
  both strengths against the approach: `companionWaves` 13.5 and `gridWaveLift` 32 while
  `companionDistance` leaves 6, down to 7.7 and 11 as it reaches 0 (`companionSize` 0.8). Held high to the
  end, the sheet round the merger breaks into spikes. Frame it wide and plain: `blackHoleSize` 3.5, square
  cells (`gridCell` 3, `gridRings` 0), `cameraPitch` -60, no particles (`films/fourth_dimension/clips/03_ripple.js`).
- A merger deepens the main well by the second hole's mass in a moment, and the sheet, lifted by that depth
  (`gridLift`), rises with it: a camera low over it is under it from then on. At `blackHoleSize` 6 and
  `companionSize` 0.8 `cameraPitch` -55 stays above through the ringing and -65 does not.
- Crests seen while the pair still circles: they stand as far apart as light runs in half a turn, so a wide
  pair sends long, low crests no lift raises without first folding the wells into needles. Bring the pair
  close instead, the Binary preset: `companionDistance` 2.2, a fifth past touching for `companionSize` 0.8 (a
  turn in 2.3 s, crests some 17 radii apart), `companionWaves` 13.5 and `gridWaveLift` 10, `gridCell` 3 at
  `cameraPitch` -55, `companionSpeed` 1, ripples the whole sheet and keeps both shadows in sight. At
  `companionDistance` 4 (43 radii between crests) the sheet past the wells stands flat; at 2 and 1.9 the lines
  over the pair, lifted by the strain held at the orbit's edge, rise into a tent of white needles that hides
  the shadows, and so they do at 2.2 with `gridCell` 2.5 and `gridWaveLift` 12. `cameraPitch` -55 shows the
  spiral's crests across the sheet better than -66. Hole Clearing does not reach the needles at `gridClearing`
  3 or `gridClearingEdge` 7: they are lines outside it. Close the clearing to 1.04 over the last 2.5 s before
  a merger: closed after it, a black pit stands round the merged hole.
- A wave comes from something that moved: let a ripple come from a pair closing in, ending in its ringing,
  or run `ringing` (ringdown.md) where a hole has just formed. A hole alone rings in the plane `loneTilt`
  and `loneNode` set: a film that removes the second hole after a merger sets them to the pair's tilt and
  node.
- Each hole, its ring, its grid and its matter are seen through the other's rays by themselves: a farther
  hole nearly behind the nearer (`companionTilt` 84, `companionPhase` -70) stands drawn round it.
- The main hole's spin, turned by `companionPrecession`, turns its equator, and with it the sheet and the
  flows that follow the spin.
- Two horizons take more of the flight than one, so over a long approach the field thins: lower
  `gravityStrength` or `horizonScale` when the picture needs the particles.
