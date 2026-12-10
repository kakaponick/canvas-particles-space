# A second black hole and its waves

Its waves need `companionWaves` above 0 and the sheet to
draw them (`gridSheet`, with `gridWaveLift` above 0): a wave moves no picture across its way, so the sky,
the stars, the nebula, `gridSky` and the particles do not show it. The plane's precession needs a spin on either hole and
`companionPrecession` above 0.

| What | Keys |
|---|---|
| The companion's radius, as a share of the main one (0 is none, above 1 the heavier of the two); its mass is its size | `companionSize` |
| Gap between the centres, in main hole radii | `companionDistance` |
| How fast the pair's own waves close that gap, × nature's rate (0: the gap is the knob's) | `companionInspiral` |
| Rate of the pair's time; the sign is the direction | `companionSpeed` |
| Strength of the spiral gravitational wave of the pair, × the quadrupole formula's | `companionWaves` |
| The plane the two circle in: its tilt from the plane across the line of flight, and the side of the screen it tips away from the camera | `companionTilt`, `companionNode` |
| Where the closing pair stops speeding up, as a share of touching | `companionClosest` |
| What a merger leaves: its spin × the real one, its oval × a ringdown's, the wobbles its ringing takes to take over the wave | `companionSpin`, `companionOval`, `companionHandover` |
| The second hole's own spin and its axis, as the main hole's | `companionOwnSpin`, `companionSpinTilt`, `companionSpinAxis` |
| How fast the spins and the orbit turn each other, × the real precession | `companionPrecession` |
| Its ring: lit by what falls in, × the main ring's feed; its Doppler sides, × the main ring's | `companionRingFeed`, `companionRingSides` |
| Its lens: the core it softens inside, in its shadow's radii | `companionLensCore` |
| Two at different depths: the farther seen through the nearer's lens, × a thin lens's share; the depth gap at which a shadow hides the other's ring, × their radii | `companionLensDepth`, `companionHideDepth` |

| The plane a hole alone rings in: its tilt, and the side it tips away | `loneTilt`, `loneNode` |

- The two turn round their common centre by Kepler's law, so closing `companionDistance` speeds them up by
  itself, and moving it from far to 0 over a film is a merger (the in ease on its last key). Inside
  `companionClosest` of touching they turn no faster: lower it and the last turns whip round. At
  `companionSpeed` 1 a turn takes many seconds, so a short film wants about 2 to show the pair circling.
- As the shadows overlap the main hole grows by the companion's mass less what the waves carry away; at 0
  they are one hole, 4.8% lighter than the two for equal holes without spin and up to 11% with fast spins
  along the orbit, which rings and sends a last wave, and flies off at the kick the waves give it: a pixel
  a second or less without spin, some 18 px/s at 1080p for a superkick (equal holes of spin 0.9 at 51
  degrees to the orbit, their spins in its plane opposed along the line they meet on).
- `companionInspiral` lets the pair merge by itself: above 0 the gap starts at `companionDistance` and
  closes by Peters' law while that knob stands still, slowly far apart and ever faster, the turns
  quickening into the merger (the chirp). The time left grows as the fourth power of the gap: at 1 two
  equal holes of the default size take 6 minutes from 8 radii, 23 s from 4 and 1.5 s from touching, so a
  film picks the gap for the turns it wants and the multiple for its seconds (30 merges equal holes from
  8 radii in 12.5 s, after 1.3 turns; from 4 radii nature's own rate takes 23 s and 6.8 turns). A track on
  `companionDistance` still moves the gap, by its change, and the law waits while it moves. The gap is
  the pair's state, not a setting: with Inspiral above 0 a shape drawn at `companionDistance` no longer
  marks the orbit, and a live film that loops finds the pair as its last round left it. Inspiral 0 for a
  frame (a key with the hold ease at the film's start) puts the gap back at Distance.
- The last turns, the merger and the ringing are one motion. The main hole is drawn out toward the
  companion as the shadows merge, and the oval keeps turning the way the pair did while it dies away. Its
  tones are the merged hole's own and run on the pair's clock, so `companionSpeed` scales them while
  `ringdownPitch` and `ringdownLength` leave them alone.
- A merged hole rings as SEOBNRv5HM has it: the oval, (2,2), and six modes beside it, (2,1), (3,3),
  (3,2), (4,4), (4,3) and (5,5), each fading in a tone of its own. Unequal masses bring out the modes of
  odd m, so the merged hole is no clean oval: one end stands out where the heavier hole was, and its outline
  carries three-, four- and five-fold ripples a few hundredths of its radius deep at Wobble Size 0.1 (q = 3,
  `companionSize` 0.33 or 3, shows them; equal holes with equal spins along their axis leave none of odd
  m). A spin that leans from the pair's axis spreads every mode over the turns about it: the oval wobbles off
  its turn, its mean radius breathes, and the wave on the sky and the sheet goes uneven as the modes beat.
  The lean comes of the holes' own spins laid across the orbit (`spinTilt` and `companionSpinTilt` near
  90): two equal holes spinning 0.8 the same way in the plane they circle leave a spin of 0.79 leaning 30
  degrees; spins along the orbit (`spinTilt` 180 with the pair turning the default way) leave the oval
  turning on.
- What a merger leaves: `ringdownAmplitude` (ringdown.md; it works with the Ringdown Clock at 0) times
  `companionOval` (1 at most, the default) is how far the merged hole is drawn out, less for unequal
  masses. The merged hole keeps both holes' own spins (`blackHoleSpin`, `companionOwnSpin` and their tilts)
  and gains what the orbit leaves; `companionSpin` scales the orbit's part: higher flattens the merged
  shadow and raises and lengthens its tone; 0 leaves the holes' own spins alone. A hole left spinning
  against the way the pair turned (a heavy hole spinning against the orbit, a light one falling in) rings
  mostly in its lower m = -2 tone. `companionHandover` low leaves a seam between the spiral wave and the
  ringing, high a long blend.
- Merger strengths: `companionWaves` sets the strain, the spiral rising to its peak at the merger and
  the ringing after it at the same strength, and `gridWaveLift` how high the sheet draws it. 1 is nature's
  strain, too small to see in most frames; on the sheet `companionWaves` 4.3, the default, sways it through
  a merger of equal holes. Its top, 13.5, is a strain of 1 at the shadow's edge of two equal holes touching,
  where the formula's weak wave ends: a steeper ripple is `gridWaveLift` higher. The wave grows with the
  second hole's mass, as Size over the gap; inside the pair's orbit it is the one at the orbit. A value
  copied from a clip of `films/` (3 in `films/fourth_dimension/clips/03_ripple.js`, 6 in
  `films/fourth_dimension_pop/clips/08_ripple.js`) is of the scale whose 1 was 0.16 radii as equal
  holes touch: multiply it by 8.64 / (1 + `companionSize`), and past 13.5 raise `gridWaveLift` by what
  is left over. A lone hole's ringdown sends a strain its Wobble Size sets (ringdown.md).
- A ripple that reads all through a merger: the wave grows as the pair closes, weak while they are far
  apart and steep at the merger, so move both strengths against the approach: `companionWaves` 13.5 and
  `gridWaveLift` 32 while `companionDistance` leaves 6, down to 7.7 and 11 as it reaches 0 (`companionSize` 0.8). Held high to
  the end, the sheet round the merger breaks into spikes. Frame it wide and plain: `blackHoleSize` 3.5,
  square cells (`gridCell` 3, `gridRings` 0), `gridTilt` 60, no particles
  (`films/fourth_dimension/clips/03_ripple.js`).
- Crests seen while the pair still circles far apart: the crest's spacing follows the orbit's pace, so a
  slow pair sends long, low crests no lift raises without folding the wells first. A pair 4 radii apart on
  wells 1.5 deep, `companionSpeed` 3 and `gridCell` 3 at `gridTilt` 66, `companionSize` 0.8, `companionWaves` 13.5 and
  `gridWaveLift` 7.5, the clearing 1.6 out to 4.2, ripples the whole sheet; on cells of 2 with the orbit at
  2 the same lift showed nothing away from the pair, a wider pair (5.5 or 6) at lift 5 folded white
  creases between the holes, and a lower camera (74 or 76) did not bring the crests out (shot "small" of
  `films/fourth_dimension_pop/clips/08_ripple.js`). Close the clearing to 1.04 while the pair closes, over the
  last 2.5 s before the merger: closed after it, a black pit stands round the merged hole.
- A wave comes from something that moved: run `ringing` (ringdown.md) where a pair has just merged or
  a hole has just formed, and let a ripple in a film come from a pair closing in, ending in the ringing of
  their merger.
- A wave moves no picture: light that crosses it on its way past the pair is not bent by it at the order of
  its strain, and what bends that light in time is the pair's own near field, the two holes' lenses. The
  sheet draws the wave's transverse strain as height, weakening as 1 over the distance from the pair and
  the one at the pair's orbit inside it: along the sheet a two-armed spiral round wells that turn, and the
  merged hole's oval in the pair's plane on the shadow.
- The pair's plane: `companionTilt` 0 is the plane across the line of flight, which the camera at rest looks
  straight at; 90 stands it edge-on, so the two pass in front of each other at every half turn;
  `companionNode` picks the side that tips away (0 the top: at 90 the orbit is a horizontal line). With a
  spin on either hole the plane precesses; without one it stays where it is set.
- A hole alone (`ringing` above 0 with `companionSize` 0) rings in
  the plane `loneTilt` and `loneNode` set. A film that removes the second hole after a merger and keeps the
  ringing in the orbit's plane sets these two to the pair's tilt and node.
- The two holes stand at their own depths, so seen along the orbit's plane one passes in front of the
  other: the nearer one's lens bends the farther, which is seen pushed out round it, and its shadow hides
  the farther ring behind it. `companionLensDepth` is small at 1 unless the orbit stands deep; 5 to 20
  pushes the farther hole and its ring out round the nearer.
  `companionHideDepth` low covers the farther ring as soon as one hole is ahead, high lets both rings show.
- With 3D off the camera at rest sees the orbit in perspective, as 3D straight on does: the nearer hole
  larger and farther from the centre.
- `companionOwnSpin` spins the second hole about the axis `companionSpinTilt` and `companionSpinAxis` set:
  its shadow flattens, its ring follows the outline, `frameDrag` carries the particles near it round. What the merged hole keeps of each spin: black-hole.md, "Spin".
- `companionPrecession` turns the orbit's plane and both spins about their total angular momentum, widest
  at close range. The real rate turns the plane once in tens of orbits, so a short film raises it many
  times over. The plane carries the waves, the oval and the merged hole's spin with it, and the main
  hole's turned spin turns its equator, so the sheet and the flows that follow the spin turn too. 0 stops
  the turn where it stands.
- The second hole's lens is as strong as its mass, its Einstein ring the ray's from where it stands: far
  off, the main one's times the square root of `companionSize`, and less for a lighter hole near the camera
  (0.468 of the main ring at Size 0.25 and one distance round the default hole, where the root gives 0.5).
  In its own shadow's radii a small second hole has a wide ring (6.2 at Size 0.25 round the default hole,
  the main one 3.3), a heavy one a ring nearer its shadow's edge.
- `companionLensCore` lower folds the sky tighter round the second shadow.
- Two horizons take more of the flight than one, so over a long approach the field thins. Lower
  `gravityStrength`, or `horizonScale`, when the picture needs the particles.
- The companion has its own shadow, lens, ring, gravity and well in the sheet.
