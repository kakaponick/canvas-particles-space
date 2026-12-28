# A neighbour star that feeds what it goes round

A star of the star system's list so near what it goes round that the two pulls draw it out into a drop, with the stream, the disc and what
falls on the magnetic poles (Face `donor`, "neighbour star"): `src/lib/donor.ts` gives the numbers, `donor_glsl.ts`
the text of its march, `donor_pass.ts` the pass, `donor_ground.ts` its ground among the bodies; the gas is `donor_gas.ts` (its equations'
numbers), `donor_gas_glsl.ts` (their programs) and `donor_gas_pass.ts` (what keeps and steps it).

## It is a row of the list, and its lobe holds it in

Its place, its motion, its mass, its Radius, its Temperature and its Light are the row's, so it pulls the field, the orbiting stars and the other
bodies and bends the sky as every row does (`system_motion.ts`, `system_lens.ts`). The Neighbour Star settings are the look of the gas and of
its face, one for every such row.

- **Whom it feeds** is what it goes round (`fedBy`): the hole or what stands in its stead, two holes together, a body of the list, or
  with no hole the list's first. With no one to feed, or where either weighs nothing, it is drawn as a plain star.
- **It is as large as the smaller of its Radius and its lobe** (`layLobes`, each frame): `lobeShare`, Eggleton's formula, times the distance between the
  two as it stands. A Radius past the lobe fills it, and what is past runs over; one within it is drawn out by the tide and
  loses nothing (`feeding`: the stream begins at 0.98 of the lobe). On an ellipse the lobe goes with the distance, so the gas runs near the
  closest approach.
- **Its Radius moves nothing else**, so a list that differs in it alone lays nothing anew, and a film's track swells a star until it feeds.
- **The pair is laid from what is seen** (`layDonors`): the body fed and the neighbour where their light left them (`SystemFrame.seen`), the disc's axis the
  orbit's, so the drop and its stream are one pair at one time.

Checked: `scripts/laws/donor.mjs`: the size and whom it feeds, the pair against the list's own images round a hole, a star in its stead,
a first body and a far one, an orbiting star against three bodies followed by Newton's law; `node scripts/lab.mjs system`, the field on the card.

## The pair's shape is Roche's, in the pair's own frame

Lengths are in the distance between the two, the body fed at 0, the neighbour's middle at 1 along x,
the orbit's axis z. The mass ratio and the share of its lobe it fills set the shape.

- **The neighbour** is the potential's surface that holds a ball of its radius (`layDonorShape`, `levelAt`), cooler where the pull is weak (von
  Zeipel's law, Lucy's 0.08). One that feeds is seen a little past its lobe's surface (`GasLaid.skin`): as far as its air, which thins by e as
  the potential falls by a sound's speed squared, lets no light through.
- **At its tip nothing is cut across or has a rim**: by Lagrange's first point that surface sinks to the lobe's own
  (`faceAt`), a cone's point inside the gas, and the gas, ended by the same potential, is the face there (`u_dnTip_over`). A neck
  cut at the point is drawn as a volcano's mouth. Its cells and spots fade toward the tip.
- **What the body fed throws on it** passes over the disc and comes only once gas has reached the body.
- **The poles** take the gas along a dipole's lines, r = L sin^2, off the neutron star's magnetic axis as its face has it.
- **The light** is a black body's over one of 5800 K (`starLight` of `black_body.ts`) at the fourth root of its
  brightness (`hotLight`), since no exposure holds a red star and the disc's inner edge both; `warm` then takes the blue
  of what is cool.

Reads: `SystemFrame` as `layStarSystem` leaves it, `StarSystem.full` and `mass`, the holes' masses and places; Gas Pace runs the one clock of
every eddy (`own.donorFlown`).

Changes with it: a new number of the frame is a field of `DonorLaid`, sent in a row of `DONOR_ROWS`; a slider the pass takes
unchanged is its key in `DONOR_LOOK` and a field of a row, which `draw` (`donor_pass.ts`) sends.

Checked: `scripts/laws/donor.mjs`: the drop against Eggleton's lobe and its tip against the first point, from 0.02 of the fed body's mass to 20 times it, the slope against the potential, the gas's clock against the pair's turn; the mirror row `well`.

## The gas is solved on a grid

From the first point on nothing is laid by hand: Euler's equations of a sheet of gas, with friction and light, run on the card, 512 cells
round the body fed by up to 256 rings, each e^-cell of the last. The head of `donor_gas.ts` holds the equations and every simplification with its
three facts.

- **Whether a disc forms is the pair's own**: the stream misses a body narrower than some 4.5 % of the distance (a neighbour of 0.7 of its
  mass), comes round into itself and winds up; round one wider than 7 % it falls straight in, and between the two the first loop decides, stirred or calm. For a
  hole of no spin 4.5 % is a `closest` of 26 radii.
- **The scheme** is Godunov's of second order (van Leer's slopes, steeper round a ring than across the rings, HLLC), conserving mass, turning and energy; every ring is
  first carried round by its own circular orbit (FARGO), so a step is as long as the gas's own motion asks. A step holds the fastest gas to `FASTEST` of a cell.
- **Past the first point the star's air is told, not stepped** (`airAt`, the nozzle's own solution, `NECK_RINGS` rings on the finest grid alone): it
  thins by e in less than a cell there, and stepped it slips aside and starves the stream.
- **Eddies stir what goes round, never what falls**: they need turns to grow. Stirred, the first loop breaks into teeth.
- **Its past is run on coarse grids** (`SETTLES`), then the finest; a film has it behind it at its first frame, the page runs it over some seconds.
  A grid just laid rings for some turns: a mean of what passes a ring is taken after them.
- **It runs by the pair's own turn** (`own.donorRun`), 2 400 steps a second of the scene at the most, so a pair that turns faster than once in some 17
  seconds lags. It is state: a copy of the scene takes it (`save`, `load`).
- **What the march reads** is `gasLookFragment`'s: depth, light and height of a place, its speeds, and for gas that falls when and where it left
  the star. The light is spread as far as the gas is high.
- **Its height follows its heat by a swing's time**: a mean of what the heat holds up along the way the gas came, over the last radian of the pull across
  the plane. The balance of the moment stands the hot spot up as a wall.
- **It is lit as well as hot**: the star and the gas about keep it warm (`warmed`; the map's coarse levels sum the gas's light by the distance squared), and the
  stream carries the warmth of the face's cells, drawn out into threads by its fall.

The gas on the magnetic field's lines alone is laid (the head of `donor.ts`).

Checked: `node scripts/lab.mjs gas`: mass, the stream's way against a thing falling by Newton's law, a full disc's light against the energy its gas
loses, no disc round a wide body, the same bytes twice; `lab.mjs resume`, a hole a neighbour's disc fills.

## The pass bends its own rays

The composite's lens is a far sky's and would tear the disc's far half off the near one. So the march follows light's path
itself (`turned`: a kick a step, a step at most 0.14 of the ray's distance from the body), Schwarzschild's whatever Black Hole
Spin, its bend scaled by `lensingFormed`, and the composite reads both layers straight. The far side of
the disc stands up behind the body, and the neighbour is moved a little outward.

- What lies past the ray's nearest point to the body goes into the far layer, under the star's face and its beams; the rest
  into the near one.
- The neighbour's rim is kept as the ray passes and laid when the ray is done, since by the neck between the two the
  distance to its surface is a rough one.
- The gas is summed by the trapezoid rule, a step a quarter of its height, under half its depth and under two cells of its map: a hot place that
  stands high is as narrow as any other, and a longer step draws it as slats. Over the gas a step is told by the highest near, read off the map's coarse levels.

Checked: `scripts/laws/donor.mjs`, the march's sweep against light's own integral.

## Where it feeds the centre it lies in the bodies' layers, elsewhere among the list's bodies

- **At the centre** (the hole, what stands in its stead, two holes) the gas past the body fed and before it goes into the layers every such body
  shares, by the neighbour's own place under a blast or over it ([bodies.md](bodies.md)). A traced disc and an echo stand
  beside it. A camera falling into the hole sees neither.
- **Elsewhere** (a body of the list, the first with no hole) the pair goes whole over the bodies' own layer (`openGas` of `system_pass.ts`), each ray up to the nearest
  body in its way by their depth (`u_systemDepth`), so the body fed and a world before the disc stand in the gas where they are. That layer keeps
  its rows from the top, and tells the centre's two sides by its sign.
- **Its ground is one of the bodies**: the drop on their lattice, into their depth with no light, so the field's strokes, the lines and the bodies
  behind it do not show there. The pass's own march passes it by.
- **The neighbour's surface is sought within its own reach**: far out the turning frame lifts the potential past the surface's again,
  close behind a light neighbour (`outside`, `DonorFrame.reach`).

Gated: nothing is made, bound or drawn while no row feeds; a film's render starts its programs where a list
of it has a neighbour star (`scene_programs.ts`). Costs: `docs/frame_cost.md`, "A neighbour star".
