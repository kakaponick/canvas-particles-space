# Matter in orbit

## Matter in orbit is a gas when asked

With Collisions or Pressure above 0, matter born in orbit and a torn star's debris round the main hole (speed shares 0 and -1, while the hole holds them, "A disc's gas is what its hole holds": not what the jets' field holds, what lives on the sheet, what a shape holds or what is nearer a second hole, which a map laid round the main hole knows nothing of) meets the matter round it.

- That matter is read from a map made before the step from the records as they stand (`takeGas` in `field_feedback.ts`, as a shape's census is taken): the main hole's equator (`gasPlane`: the plane across the swirl's axis, where matter is born in orbit) by the angle round the hole and the logarithm of the distance, `GAS_SIDE` cells each way, so a cell is a twentieth of its distance from the hole wide and deep, a thin disc's height, from 0.3 to 160 radii.
- The census draws each particle as a point two cells across over the four cells round its place, each by how near its middle the particle stands, and adds its mass and, weighed by the share of the way to the mean its collisions take it this frame (`gasShare`: 1 - e^(-Collisions Omega t), Omega the orbit's angular speed there, by the frame's time) times its distance squared, its speed along the radius, its speed round the hole over its distance, and one; a spare column at each end of the angle takes the points at the seam.
- A second pass writes the means: for each cell the sums' ratios, the mean speed along the radius and the turn the cell's matter would make as one body with its angular momentum, then the change of its mass per e-fold and per radian, and in the map's second half the mass itself.
- The step reads them once a frame where the frame finds the particle (`gasMeet`, called in `main` before the loops) with the same four weights.
- The map is made anew each frame from the records, so a film's seek needs no copy of it.
- **Collisions**: its speed in the equator goes that share of the way to the mean. Since the census weighed it by that very share, the changes of the angular momentum add up to nothing, at any Collisions and any frame rate: so collisions belong before the loop's pieces, with the share the census used, and a law that changed the share inside the pieces would lose the sum. In a disc that turns faster inside this is viscosity, Collisions / 6 times a cell squared times the orbit's turn, and carries the angular momentum outward.
- **Pressure**: -c_s^2 grad(Sigma) / Sigma with c_s Pressure times a circular orbit's speed, which is Pressure squared times the hole's pull times the change of the logarithm of the density per e-fold; the frame's reading of that change is kept (`gasGrade`) and the loops add the push to `force` in every piece (`gasPush`), in the particle's own time.
  - The change is taken of the mass and divided by the mass, both read with the census's weights, and not of the mass's logarithm cell by cell: so a particle's own share of the cells cancels, where the logarithm pushed a ring thinner than a cell by where it stood on the map and drew its teeth round it.

Checked:

- `node scripts/lab.mjs step` runs the step with the gas on made-up records and reads them back.

Gated:

- With both knobs at 0 the step does one comparison a particle, no pass is drawn and no map is kept (a texel stands in for the sampler). Nor is a map made while the field has had no matter in orbit since it was emptied (`gasMatter`, which the scene sets the first frame a share is born in orbit or a star is torn, and a copy of the scene keeps): the census reads every record, and with nothing in orbit nothing would read it.
- With Pressure 0 the means pass makes only the map's first half and reads no cell's neighbours, and the equator the map lies in is laid out once a frame (`gasRight`, `gasUp`), not in each of a loop's pieces.

## Matter in orbit is lit as a disc's gas

With Orbit Heat above 0 the light of matter born in orbit and a torn star's debris while the nearer hole holds them ("A disc's gas is what its hole holds"), and of what lives on the sheet, takes the heat a thin disc has at its distance from the nearer hole (`discHeat`, in doublings of the disc's hottest, the same law the traced disc reads in `disc_glsl.ts`): its fourth power in brightness and the heat itself in the doublings of the stroke's shift (`heated`), beside the well's own reddening (`climbed`, which gives the light kept and adds the shift from one climb) and Doppler's.

- A stroke that lies off the picture past one of its edges (`offPicture`) is dropped before any of this is worked out.

Changes with it:

- A new thing that changes a particle's colour adds its doublings to `strokeShift`.
- A change to `discHeat` in the step goes into `discHeat` of `disc_glsl.ts`: the mirror `discHeat` holds the two texts together (`pnpm test`).

## Matter in orbit is born at its age

A share of the field is born in orbit (Orbit Birth, `orbitBirth` in `step_birth.ts`): in its band round the main hole, at the speed of the circle through its place (`circularSpeed`) scattered by Orbit Scatter, lifted off the swirl's equator by Orbit Thickness. A stream gives birth all along, so what the camera finds of it has lived every age; born all at once it is not the stream, and its past is its own (`orbit_age.ts`, the decision of 10.12.2026 in docs/physics_plan.md: no past cut anywhere).

- Born all at once at the first step of the past, every particle at a turning point of its orbit, it went round in step for good: at Viscosity 0, Orbit Spread 0 and Thickness 0.5 a ring of tilted circles that flattened and tilted again each turn, its counts by height 8 to 18 standard deviations apart between any two times on the step's model; at Orbit Scatter 0.5 and Thickness 0.5 the falls (the defaults' 459 steps, some 6.5 turns of the band's outer circle) left it 14 to 18 apart from where it was going, and at Viscosity 0.001 it took 2.5 to 5 times the falls to settle (10.12.2026, `scripts/laws/step_model.mjs`, which carries matter in orbit round one hole).
-  Where gravity alone moves it, round one hole that neither spins nor moves, with no gas, no jets' field and
  Viscosity 0 (`orbitKind` gives `ORBIT_PLACED`), the main thread places each newborn of it at its age as it
  goes up (`placeOrbit`, in `send`), and the card carries none of its past. Its orbit, by the step's own law
  (the pull falling by Pull Falloff, relativity's term, Far Clock's pace), lies in a plane between two turning
  points it was born at one of; the far camera's time and the angle swept between them are a one-dimensional
  integral (64 cells on the angle the radius runs by, under which the integrand is smooth at a turning point),
  and it stands at an age even over its turn, the turn of its long axis even too where its orbit does not
  close (all but Newton's at Pull Falloff 2). What a horizon takes or Jet Length makes anew is born again in
  its band, so a slot of a class that has orbits that stay ends on one; where none stays (Pull Falloff 3 and
  up, where no circle is stable) a slot holds each orbit for as long as it lasts, at an age even over that
  span. It holds every orbit within the field (its plane leans off the swirl's equator by no more than its
  lift, and reaches no nearer the camera or the far end than that leaves it), and at Orbit Scatter 0 every
  circle of the band stays, since one that does not the card leaves only by its rounding. A class some of
  whose orbits stay, but less than `STAY_LEAST` (0.05) of its births, is carried by the card instead (below):
  a slot reaches one that stays only after a long run of those that do not, which the past then has to hold
  (`orbitTime` adds it).
- Its chances are its own, drawn from its number and the scene's seed; its colour, alpha and phase are those the scene made it with. Some 10 us a newborn once warm (45 us where an orbit's lifetime weighs its draw), placed a slice a frame of the past within a budget of the law's evaluations that the page sizes to some 8 ms by its clock, and the class's kind worked out the same way, an orbit traced at a time (`ORBIT_PENDING` until it is): the newborn go up in one send after the last slice, as one call places them, and no frame waits on the placing (docs/frame_cost.md, "The newborn's past"). A field grown at the same numbers finds the class's numbers kept.
- Elsewhere the card carries it (`ORBIT_CARRIED`): in the past, a slot of orbit holding a newborn of the flight stands until its own step among the past's (`ownBirth`, `orbitWaits` in `step_birth.ts`, told `u_orbitFrom` and `u_orbitSpan`), so the births are spread over the past as the stream spreads them, and the past is `ORBIT_SPANS` (1) of the class's longest time (`orbitSpan`): the longest of 1 024 births' own, each its turn between its turning points or the time it lasts until a horizon takes it or Jet Length makes it anew (a circle that does not stay, ln 2^24 e-folds of its going off), the turn of the circle at the band's outer edge, and 1 / (2 pi Viscosity) of those turns, the time Viscosity takes to wind it in. It is taken where it passes the falls. A frame's own step spreads none: what Orbit Birth hands to orbit there is born at once, the bytes the step wrote before.
- With a spin, a second hole, the gas (Collisions, Pressure) or the jets' field it keeps the falls (`ORBIT_WHOLE`).
- The field's past is the longest of the flight's, matter in orbit's and matter on the sheet's (`advance`, `frame.fieldOrbitPlaced`, `frame.fieldSheetPlaced`); where the fall places the flight, the card carries its span after it.

Matter on the sheet (Particles on Sheet, `sheetBorn` in `step_birth.ts`) is the same law in the main hole's equator, in the hole's radii (the decision of 10.12.2026, E13d): born evenly in radius over its band at Sheet Orbit of the circle's speed scattered by Orbit Scatter, moved by the pull, relativity's term and Far Clock's pace in the plane, taken at the well's bottom (the photon sphere at Well Width's share of the radius, `sheetBottom`) and made anew past `SHEET_ESCAPE` Disc Reaches. Born all at once it was not the stream either: before E13d a sheet share kept the falls.

- Where nothing but that pull moves it, Viscosity 0 round one hole that neither spins nor moves, the hole's own and not a star's surface in its stead (`sheetKind` gives `ORBIT_PLACED`), the main thread places each newborn of it at its age as it goes up (`placeSheet`, in `send`, before a slot of orbit), by matter in orbit's integrals in the plane, with no lift: an orbit that leaves the field leaves it only past the escape, which a turning point gives. A class whose staying share is above 0 and below `STAY_LEAST` (0.05) is carried instead, as matter in orbit is.
- Elsewhere the card carries it with its births spread over the past (`ORBIT_CARRIED`, `sheetSpan`, a slot of the sheet waiting by `orbitWaits` as a slot of orbit does), for `ORBIT_SPANS` of its longest time, Viscosity's turn included, which acts on it a far frame: 1 699 steps at the defaults (Viscosity 0.01), 16 990 at Viscosity 0.001, 8 829 at Pull Falloff 4 and 132 at Viscosity 1.
- With a spin or a second hole it keeps the falls (`ORBIT_WHOLE`): round a spin the step moves it by Kerr's law in the equator (`sheetFall`), whose orbit is E13e's, the Q = 0 case of Kerr's integrals, with the model's spin; a second hole's pull moves it too, and no orbit round two holes is an integral of one dimension, so the card carries it through the whole past, which E13b's crossings do not bound for matter that is bound.

Reads:

- `orbitKind(step)`, asked only as newborn go up, never by a frame that has none: it lays the numbers `placeOrbit` reads, and draws its 1 024 births where it places them or works out its span; `orbitSpan()`. The sheet's are `sheetKind(step)` and `sheetSpan()`, and the share that stays is found over a grid of what a birth is drawn from (`stayShare`), where a sample of births missed a share below 1 / 1 024.

Checked (10.12.2026, `scripts/laws/birth.mjs`, the step's model at its own pieces, 1 000 particles):

- Placed, against the model's past of 8 to 32 turns of the class's longest orbit with its births spread over it, by distance (six bins to a decade of r_s), by height and by how many go out and in (at more than 0.005 of their speed, which a circle of the model's pieces stays under): within 1.58, 1.45, 1.73 and 2.84 standard deviations of the two counts' noise at the defaults, the ring of tilted circles, a band across the last stable orbit at Scatter 0.1, and Pull Falloff 4 with Jet Length 4, where no orbit stays (the law: 3.5).
- Carried for `ORBIT_SPANS` of its longest time, against four times that: within 2.5 standard deviations in twelve scenes (Viscosity 0.001, 0.1 and 1, the defaults, Scatter 0.5 and 1, Thickness 1, the ring, Relativity and Far Clock 0, Orbit Radius 20, Pull Falloff 4, an unstable band at Scatter 0), where half that span left Pull Falloff 4 5.9 apart. Pull Falloff 12's span, 1.3 million steps, is past what the model runs.
- Its circle's speed is one law in the step and on the main thread (`circularSpeed`, a row of `scripts/mirrors/rows.mjs`).
- Matter on the sheet, placed against the model's past with its births spread over it (`stepSheet` in the model, the step's 24 pieces), by distance (eight bins to a decade of its radii) and by how many go out and in: within 1.64 standard deviations at the defaults' circles (1 000 particles, 3 000 steps), 1.83 on ellipses at Sheet Orbit 0.5, whose births the well takes until one stays, and 1.67 at Pull Falloff 4 with Orbit Scatter 0.1, where none stays (2 000 particles, 6 000 steps; at 1 000 particles and 3 000 steps the model's own past had not settled and two of its seeds stood 1.56 apart). Carried for `ORBIT_SPANS` against four times it, 1.49 at Viscosity 1 and 0.96 at Sheet Orbit 0.5; over six scenes the widest was 2.16.

## The jets' field is a GRMHD simulation's

With Magnetic Field SANE or MAD the step in space moves matter in orbit round the main hole by the flow that a general-relativistic MHD simulation of a hot, thick disc left round a hole of that spin (Dhruv et al. 2025, the KHARMA library; `public/jets/`, `jetHolds` in `step_jet.ts`). Nothing is made anew for a jet: it is the disc's own matter, where the simulation's flow carries it away.

- The table: for each kind (SANE, MAD) and spin (−0.94, −0.5, 0, +0.5, +0.94), 200 snapshots 25 r_g/c apart, each averaged round the axis onto 96 cells of ln r by 96 of θ, one grid for every model from 1.18 r_g, inside every horizon of the library, out to 1000 r_g (`scripts/jet_table/build.py`). `public/jets/` holds MAD's five and SANE's +0.5 and +0.94. SANE's other three are not fetched: by the operator's word of 09.12.2026, volumes of that size are not needed (docs/physics_plan.md, "Left as it is, with the reason").
- A cell holds σ = b²/ρ, the gas's speed (its mass flux over its density, as u = γv along r, θ and φ), the gas's energy at infinity over its rest mass, −u_t weighed by its mass, and for the lines the flux ψ, Ω_F and the field's pitch. The energy is −g_tν⟨ρu^ν⟩/⟨ρ⟩ in Kerr's metric, from the averages of the mass flux: the metric is the same all round the axis, so this is the mass's own mean of −u_t to the last digit (`check_energy.py` holds it against each cell's four-velocity). A number is a byte (the energy's step is 8·10⁻⁵ of the rest mass about −u_t = 1, where unbound starts), and a model's file 2.6 to 4.9 MB gzipped.
- `advance` runs the field's clock in r_g/c by the far camera's time (`fieldTime`) and picks the snapshot, and the two tables about the hole's spin along the disc's axis (`jetSpinPair`): between the library's spins it mixes them, and from 0.94 to 0.998 it carries the last two on (the operator's yes of 09.12.2026). No table stands in for another: a spin whose own table or its neighbour's the kind lacks is not covered, and there the field is off (`jet.on` 0). The snapshots run in a loop of 5 000 r_g/c.
- The field holds what the simulation's flow carries away, the operator's rule B of 09.12.2026: where σ > 1, the funnel, where the gas is frozen into the field and goes up it or into the hole; and below σ 1 the gas that leaves for good, unbound (−u_t ≥ 1) and moving out, the jet's sheath and the disc's wind. In a GRMHD flow that gas moves with the flow whatever its σ. What it holds it moves at the table's speed by the far camera's clock, in the hole's frame, about the disc's axis, with no pull, no turn of space and no Far Clock of its own: the simulation's speed has them in it. Its speed share is lowered by 3 (`LINE_PLACE`), so matter in orbit and a torn star's gas each stay what they were when it lets go.
- What is bound or falls in below σ 1 it holds nothing of: the gas lives by the disc's laws (Viscosity, Collisions, Pressure), and what the field let go keeps the speed it had.
- Unbound is the gas's own energy, −u_t, without its heat and its field's share (the Bernoulli number −h u_t and the field's energy flux), which the averages do not keep: the operator's yes of 09.12.2026, under the standing word of that day. It leaves out the hot gas of the funnel's wall and of the wind that its heat or field would carry out, most of it nearest the hole: in MAD 0.94's averages the field's share alone, taken as σ times the gas's energy, would hold 17% of the volume within 20 r_g below σ 1 where −u_t holds 4%, and 6% more from 20 to 200 r_g where −u_t holds 15%. Nature's law would need the snapshots fetched again with those sums, some 300 GB, and no frame time. By the operator's word of 09.12.2026 they are not fetched (docs/physics_plan.md, "Left as it is, with the reason").
- What it makes of a jet: the disc's gas reaches the field at the funnel's wall, and what is unbound there the sheath carries on, narrowing as the funnel does: gas followed through MAD 0.94's snapshots from 12 r_g and 50° from the axis reaches the table's edge, 1000 r_g, in 9 starts of 20, 5° to 11° from the axis, at 0.7 to 0.85 c over the way, and from 20 r_g and 30° in all 20, 1° to 13° from it (where σ alone let all of the first go at once, and the second 300 r_g out at the median, 5 of 20 reaching the edge). Seen from the side the jets are two beams some 10° wide each side of the axis; the gas the wall lets go, bound or falling in, flies on at the speed it had in four sprays about 50° from it.
- Past the table, 1000 r_g, what the field held goes on along a line of the jet's shape, z ∝ R^Jet Shape (1.7, the shape M87's jet keeps far out), with its speed along the line and round the axis (the operator's yes of 09.12.2026).
- Jet Loading is the matter on the field over its energy at the jet's base: a jet's Lorentz factor reaches 1 + 1 / Jet Loading at most, and the field holds none faster.
- Jet Length is where every kind of matter in orbit is made anew, the jets' and the disc's. Its end, 60 000 radii (`JET_LENGTH_MOST`), is where a float of the scene's place stops telling a move at light's speed in one 60 Hz frame at the default size to a hundredth.
- The simulation's disc is hot and thick (the operator's yes of 09.12.2026): a thin one, Orbit Thickness well under 1, stands where σ is below 1 and the gas is bound or falls in, and feeds no jets. The jet's core stays empty, as the simulation's floors leave it (the operator's yes of 09.12.2026).

Reads:

- `advance` hands the step `u_jet` (`fillJet`: on, the two spins' tables, their mix, the snapshot's layer, the table's reach in ln r, the most Lorentz factor, the jet's shape) and two textures on their units, each 96 × 96 × the tables × 201 snapshots, the first again after the last, so the loop is read across its seam: `u_jetField` (`jetField`), RGBA8, σ in red and the three speeds in green, blue and alpha; and `u_jetEnergy` (`jetEnergy`), R8, the gas's energy, which the step reads only below σ 1 where the gas moves out.
- The page reads a kind's five files in a worker the first time a frame names it (`readJetField` in `jet_load.ts`) and hands them to the scene (`setJetField`), and asks again for a kind it could not read when Magnetic Field next comes to it; a film's render reads them before its first frame (`film_render.ts`). The scene reads no network and the page's first script carries none of it.

Changes with it:

- The step's law is written twice, `jetHolds` in `step_jet.ts` and its twin in `jet_table.ts`, held together by the mirror row `jetHolds` (`pnpm test`; `lab.mjs mirrors jetHolds` on the card), whose made-up table puts inputs below σ 1 where the gas falls in, leaves bound and leaves unbound.
- A table built anew is held against its snapshot by `scripts/laws/jets.mjs`, at the points `build.py --points` writes into `jet_points.json`: its numbers, and where it holds the gas. Its energy's closed form is held against kharma.py's four-velocity by `scripts/jet_table/check_energy.py`. Sheet Marks lays its lines from the same table ("The field's lines are the step's law").

Checked:

- The table against its first snapshot at 54 points between cells (MAD +0.94): |log10 σ| off by 0.0072 decades at the median and 0.19 at most, the speed's parts by 0.032 c at most, −u_t by 0.0015 at the median and 6.5% of itself at most (where it is 1.38, 460 r_g out by the axis), ψ by 0.0058 of its scale. Over the seven tables' 378 points, rule B read off the table decides as on the snapshots' own numbers at the 377 a byte's step does not turn; the last stands 4·10⁻⁷ from −u_t = 1.
- The energy's closed form against kharma.py's own four-velocity, lowered cell by cell and weighed by the density round the axis (`check_energy.py`): 9.7·10⁻¹⁶ of it on a made-up snapshot round a hole of spin 0.9375, 2.0·10⁻¹⁵ on SANE 0's dump 5295.
- The mean of the first 40 snapshots (MAD, spin 0.9375): σ = 1 lies 57° from the axis at 10 r_g, 34° at 30, 21° at 100, 10° at 300 and 7° at 900, the gas there leaving at 0.38 c at 30 r_g, 0.64 c at 100, 0.81 c at 300 and 0.90 c at 900; the lines turn at Ω_F ≈ 0.17 c/r_g near the hole (`field.mjs`), half the horizon's 0.348. Below σ 1 the gas is unbound and leaves in a sheath round the funnel, some 45° from the axis at 20 r_g, 35° at 30 to 50, 25° at 80 to 120 and 15° to 25° at 200 to 300; between the sheath and the disc's body it leaves bound, and the disc's body falls in; at 800 r_g it leaves unbound at every angle (the commonest of 10 snapshots, in 10° bins, 2 to 800 r_g).
- `node scripts/measure.mjs` on 120 000 particles (MAD, spin 0.94, Orbit Thickness 1, Black Hole Size 0.5, Jet Length 600; two runs, 4 to 28 s after the field is born): the field holds 46 000 to 84 000 at a time, nearly all beyond 100 r_s, in the jets, and 8 300 to 24 000 of matter in orbit fly between 100 and 3 162 r_s, fewer as the jets fill. Master's law, σ alone, run in turn on the same scene, held 0 to 1 060, all within 100 r_s, while 52 000 to 63 000 flew there.

Gated:

- With Magnetic Field none, or before the kind's tables have come, the step makes one comparison and reads no texture, and nothing is sent. The textures are one texel each until a kind's tables first come, and keep them after (some 46 MB on the card for a kind's five spins, 37 of σ and the speed and 9 of the energy).

## A disc's gas is what its hole holds

Matter in orbit and a torn star's debris count as a disc's gas only while the nearer hole holds them (`boundTo` in `step_laws.ts`): while their energy per mass is under 1, what they would have at rest infinitely far. What flies off for good, a jet's matter the field let go or a torn star's that escapes, takes no heat of a disc (Orbit Heat) and is no part of the gas's census or its push.

- The energy is αγ, the lapse times the Lorentz factor beside space as it turns (`energySq`, which Far Clock's rate is worked out from: (αγ)² = (1 − r_s/r)(1 + u_t²) + u_r²), and round a spinning hole Kerr's E (`kerrHeld`), which is that and the turn of space times the angular momentum about the spin, ωL.

Checked:

- `scripts/laws/jets.mjs` reads `boundTo` out of the step's text: (αγ)² is 8/9 on the last stable orbit, every circular orbit is bound, and straight out the energy is 1 at the escape speed, bound at 0.99 of it and not at 1.01.
- At 2 r_s, going round at 0.85 c by its own clock, a body is bound round a hole of no spin, bound going against a spin of 0.9 (0.836) and not going with it (1.014); a jet's matter at 0.5 c at 100 r_g is not.
