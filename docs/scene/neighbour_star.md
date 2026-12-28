# A neighbour star that feeds what it goes round

A star of the star system's list so near what it goes round that the two pulls draw it out into a drop, with the stream, the disc and what
falls on the magnetic poles (Face `donor`, "neighbour star"): `src/lib/donor.ts` gives the numbers, `donor_glsl.ts`
the text, `donor_pass.ts` the pass, `donor_ground.ts` its ground among the bodies.

## It is a row of the list, and its lobe holds it in

Its place, its motion, its mass, its Radius, its Temperature and its Light are the row's, so it pulls the field, the orbiting stars and the other
bodies and bends the sky as every row does (`system_motion.ts`, `system_lens.ts`). The Neighbour Star settings are the look of the gas and of
its face, one for every such row.

- **Whom it feeds** is what it goes round (`fedBy`): the hole or what stands in its stead, two holes together, a body of the list, or
  with no hole the list's first. With no one to feed, or where either weighs nothing, it is drawn as a plain star.
- **It is as large as the smaller of its Radius and its lobe** (`layLobes`, each frame): `lobeShare`, Eggleton's formula, times the distance between the
  two as it stands. A Radius past the lobe fills it, and what is past runs over; one within it is drawn out by the tide and
  loses nothing (`feeding`: the stream begins at 0.98 of the lobe). On an ellipse the lobe goes with the distance, so the gas runs near the
  closest approach, and the disc is as wide and as fed as it is there.
- **Its Radius moves nothing else**, so a list that differs in it alone lays nothing anew, and a film's track swells a star until it feeds.
- **The pair is laid from what is seen** (`layDonors`): the body fed and the neighbour where their light left them (`SystemFrame.seen`), the disc's axis the
  orbit's, so the drop and its stream are one pair at one time.

Checked: `scripts/laws/donor.mjs`: the size and whom it feeds, the pair against the list's own images round a hole, a star in its stead,
a first body and a far one, an orbiting star against three bodies followed by Newton's law; `node scripts/lab.mjs system`, the field on the card.

## The pair's shape is Roche's, in the pair's own frame

Lengths are in the distance between the two, the body fed at 0, the neighbour's middle at 1 along x,
the orbit's axis z. The mass ratio and the share of its lobe it fills set the shape.

- **The neighbour** is the potential's surface that holds a ball of its radius (`layDonorShape`, `levelAt`), through Lagrange's first point where it
  fills the lobe, found by the slope of the
  potential, cooler where the pull is weak (von Zeipel's law, Lucy's 0.08).
- **The stream** is what the first point lets go at a sound's speed: `streamPath` steps it by both pulls, the turning
  frame and Coriolis's force, once a ratio, and hands the angle at even radii.
- **The disc** ends at a share of the first point's distance and at Inner Edge; its heat runs as r^-3/4, its turn is
  Kepler's, its light shifted by its speed and clock from the body's true Schwarzschild radius.
- **The poles** take the gas along a dipole's lines, r = L sin^2, off the neutron star's magnetic axis as its face has it.
- **The light** is a black body's over one of 5800 K (`starLight` of `black_body.ts`) at the fourth root of its
  brightness (`hotLight`), since no exposure holds a red star and the disc's inner edge both; `warm` then takes the blue
  of what is cool.

Reads: `SystemFrame` as `layStarSystem` leaves it, `StarSystem.full` and `mass`, the holes' masses and places; Gas Pace runs the one clock of
every eddy (`own.donorFlown`).

Changes with it: a new number of the frame is a field of `DonorLaid`, sent in a row of `DONOR_ROWS`; a slider the pass takes
unchanged is its key in `DONOR_LOOK` and a field of a row, which `draw` (`donor_pass.ts`) sends.

Checked: `scripts/laws/donor.mjs`: the drop against Eggleton's lobe and its tip against the first point, from 0.02 of the fed body's mass to 20 times it, the stream against the same fall in a frame that
does not turn, the slope against the potential; the mirror row `well`.

## The disc, the stream's width and the gas on the lines are laid

A simplification: closed laws stand in for the gas's own equations (its three facts and its yes are at the head of
`src/lib/donor.ts`). The eddies are noise carried by Kepler's turn, two sets made anew in turn, so none winds up without
end.

## The pass bends its own rays

The composite's lens is a far sky's and would tear the disc's far half off the near one. So the march follows light's path
itself (`turned`: a kick a step, a step at most 0.14 of the ray's distance from the body), Schwarzschild's whatever Black Hole
Spin, its bend scaled by `lensingFormed`, and the composite reads both layers straight. The far side of
the disc stands up behind the body, and the neighbour is moved a little outward.

- What lies past the ray's nearest point to the body goes into the far layer, under the star's face and its beams; the rest
  into the near one.
- The neighbour's rim is kept as the ray passes and laid when the ray is done, since by the neck between the two the
  distance to its surface is a rough one.
- The disc's eddies are read once a ray, where it comes to the disc's shining face: a slanted ray passes many of them in a
  step, and read at each step they show the steps. A ray that runs along the disc reads them, coarser, as it goes.
- The gas is summed by the trapezoid rule, a step a quarter of the disc's height and under half the gas's depth.

Checked: `scripts/laws/donor.mjs`, the march's sweep against light's own integral.

## Where it feeds the centre it lies in the bodies' layers, elsewhere among the list's bodies

- **At the centre** (the hole, what stands in its stead, two holes) the gas past the body fed and before it goes into the layers every such body
  shares, by the neighbour's own place under a blast or over it ([bodies.md](bodies.md)). A frame with a neighbour leaves out what one with a blast does
  (supernova.md, "The blast lies in two layers, past its middle and before it"). A camera falling into the hole sees neither.
- **Elsewhere** (a body of the list, the first with no hole) the pair goes whole over the bodies' own layer (`openGas` of `system_pass.ts`), each ray up to the nearest
  body in its way by their depth (`u_systemDepth`), so the body fed and a world before the disc stand in the gas where they are. That layer keeps
  its rows from the top, and tells the centre's two sides by its sign.
- **Its ground is one of the bodies**: the drop on their lattice, into their depth with no light, so the field's strokes, the lines and the bodies
  behind it do not show there. The pass's own march passes it by.
- **The neighbour's surface is sought within its own reach**: far out the turning frame lifts the potential past the surface's again,
  close behind a light neighbour (`outside`, `DonorFrame.reach`).

Gated: nothing is made, bound or drawn while no row feeds; a film's render starts its programs where a list
of it has a neighbour star (`scene_programs.ts`). Costs: `docs/frame_cost.md`, "A neighbour star".
