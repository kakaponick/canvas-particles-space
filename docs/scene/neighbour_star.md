# A neighbour star that feeds the body here

A star close beside the hole or the neutron star, swollen until its gas spills over, with the stream, the disc and what
falls on the magnetic poles (Neighbour Star, `donor` above 0): `src/lib/donor.ts` gives the numbers, `donor_glsl.ts`
the text, `donor_pass.ts` the pass.

## The pair's shape is Roche's, in the pair's own frame

Lengths are in the distance between the two (Neighbour Distance), the body fed at 0, the neighbour's middle at 1 along x,
the orbit's axis z: the scene's spin axis, so the disc lies in the hole's equator. The mass ratio alone sets the shape.

- **The neighbour** is the potential's surface through Lagrange's first point (`layDonorShape`), found by the slope of the
  potential, cooler where the pull is weak (von Zeipel's law, Lucy's 0.08).
- **The stream** is what the first point lets go at a sound's speed: `streamPath` steps it by both pulls, the turning
  frame and Coriolis's force, once a ratio, and hands the angle at even radii.
- **The disc** ends at a share of the first point's distance and at Inner Edge; its heat runs as r^-3/4, its turn is
  Kepler's, its light shifted by its speed and clock from the body's true Schwarzschild radius.
- **The poles** take the gas along a dipole's lines, r = L sin^2, off the neutron star's magnetic axis as its face has it.
- **The light** is a black body's over one of 5800 K (`starLight` of `black_body.ts`) at the fourth root of its
  brightness (`hotLight`), since no exposure holds a red star and the disc's inner edge both; `warm` then takes the blue
  of what is cool.

Reads: the spin's axis and the camera's pose, `flown.horizon`, `sights.centreScale` and `composite.neutronMagnet`, which
`layNeutronFace` lays before it, through `layDonor` in `layFaces`; Gas Pace runs the one clock of every eddy
(`own.donorFlown`).

Changes with it: a new number of the frame is a field of `DonorLaid`, sent in a row of `DONOR_ROWS`; a slider the pass takes
unchanged is its key in `DONOR_LOOK` and a field of a row, which `draw` (`donor_pass.ts`) sends.

Checked: `scripts/laws/donor.mjs`: the neighbour against Eggleton's lobe, the stream against the same fall in a frame that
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

## It lies in the bodies' layers

The gas past the body fed and before it goes into the layers every such body shares, by the neighbour's own place under a blast or over it ([bodies.md](bodies.md)). A camera falling into the hole sees neither. A frame with a neighbour leaves out what one with a blast does (supernova.md, "The blast lies in two layers, past its middle and before it").

- **The neighbour's surface is sought within its own reach**, no farther from its middle than the first point is: far out the turning frame lifts the potential past the surface's again, and a camera that stood there saw a flat disc of the star's colour.

Gated: nothing is made, bound or drawn while `donor` is 0; a film's render starts its programs where a frame
of it shows one (`film_programs.ts`). Costs: `docs/frame_cost.md`, "A neighbour star".
