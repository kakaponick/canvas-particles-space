# Matter in orbit

## Matter in orbit is a gas, whose collisions are its viscosity

A disc's viscosity is a torque between its rings: the inner gas falls, the outer takes its angular momentum out, the sum holds, and the shear's heat is lost. The gas's collisions are that torque, on by default (Collisions 0.6, alpha 0.1, E4); Orbit Drag, a drag that takes angular momentum to nowhere, is no law of nature's and stands at 0.

With Collisions or Pressure above 0, matter born in orbit and a torn star's debris (speed shares 0 and -1) meet the matter round them while the main hole holds them ("A disc's gas is what its hole holds"). The jets' field, the sheet, a shape and what is nearer a second hole lie outside the map, which is laid round the main hole.

- The map is made before the step from the records as they stand (`takeGas` in `field_feedback.ts`), anew each frame, so a film's seek needs no copy: the main hole's equator (`gasPlane`, across the swirl's axis) by angle and log distance, `GAS_SIDE` cells each way, a cell a twentieth of its distance wide (a thin disc's height), 0.3 to 160 radii.
- The census draws each particle as a point two cells across over the four cells round it, and adds its mass and, weighed by this frame's share of the way to the mean (`gasShare` = 1 - e^(-Collisions Omega t)), its radial speed, its turn and one, times r^2; a spare column at each end of the angle takes the seam. A second pass writes each cell's means: radial speed, the turn its angular momentum gives it, the change of mass per e-fold and per radian, and the mass.
- The step reads the map once a frame (`gasMeet`, in `main` before the loops) with the census's four weights.
- **Collisions** move the speed in the equator that share of the way to the mean. The census weighed by that same share, so the changes of angular momentum sum to nothing at any Collisions and frame rate: collisions stay before the loop's pieces, with the census's share. In a disc that turns faster inside this is viscosity, Collisions / 6 times a cell squared times the orbit's turn, carrying angular momentum out.
- **Pressure** pushes by -c_s^2 grad(Sigma) / Sigma, c_s Pressure times the circular speed: the frame's gradient is kept (`gasGrade`) and every piece adds the push to `force` (`gasPush`), in the particle's own time. The gradient is of the mass, divided by the mass, both read with the census's weights, so a particle's own share of the cells cancels (a log taken cell by cell drew teeth round a thin ring).

Checked: `node scripts/lab.mjs step` runs the step with the gas on made-up records and reads them back; at Collisions 0.6, the default (E4, 13.12.2026):

- `--radius 8 --frames 3000 --every 500`: a ring 7.85 to 8.15 radii spreads both ways to 5.7 to 10.6, its angular momentum within 0.0001%; at `--set '{"frameScale":6}' --frames 500` the same edges at a sixth of the steps.
- A ring 4 radii out spreads to 3.2 to 5.0 in 500 steps, about a turn, as a viscosity of Collisions / 6 times a cell squared times the turn spreads it (3.2 to 4.8); from 2 500 steps its inner edge meets the last stable orbit, and what the horizon takes is made anew in the band.

Gated:

- Both knobs at 0: one comparison a particle, no pass, no map (a texel stands in for the sampler). No map either while the field has held no matter in orbit since it was emptied (`gasMatter`, set the first frame a share is born in orbit or a star is torn, kept by a copy of the scene).
- Pressure 0: the means pass makes only the map's first half and reads no neighbours; the equator is laid once a frame (`gasRight`, `gasUp`).

## Matter in orbit is lit as a disc's gas

With Orbit Heat above 0, matter born in orbit and a torn star's debris while the nearer hole holds them, and what lives on the sheet, take a thin disc's heat at their distance from the nearer hole (`discHeat`, in doublings of Disc Temperature, the traced disc's law of `disc_glsl.ts`): Novikov and Thorne's, black at the last stable orbit of the hole's spin along the swirl and none inside it, hottest at 9.55 M round no spin (`disc_heat.ts`, the hottest ring's flux worked out by the main thread when the orbit changes, `s_heatPeak`): a black body, its fourth power in brightness (`heated`) and its colour Planck's at the heat seen, its heat times the shift of the well (`climbed`) and of Doppler (docs/scene/light.md, "One shift of light"). A stroke off the picture (`offPicture`) is dropped before any of this.

The heat is a law of the disc's place, what a steady thin disc radiates there (Novikov and Thorne's), and no measure of the gas: what the collisions take from the shear and from streams that cross is lost, not shone, so a ring the gas has not yet spread shines where it stands as the steady disc would (E4).

Changes with it:

- A new thing that shifts a particle's light adds its doublings to the step's `did.shift`; one that heats it, to `did.heat`.
- `discHeat` is one text, `DISC_HEAT_GLSL` of `disc_glsl.ts`, which the step and the traced disc both run; a law of `scripts/laws/heat.mjs` holds it, as each calls it, to `disc_heat.ts`, and that to Page and Thorne's integral (`pnpm test`).

## Matter in orbit is born at its age

A share of the field is born in orbit (Orbit Birth, `orbitBirth` in `step_birth.ts`): in its band round the main hole, at the speed of the circle through its place (`circularSpeed`) scattered by Orbit Scatter, lifted off the swirl's equator by Orbit Thickness. A stream gives birth all along, so what the camera finds has lived every age; born all at once it goes round in step for good (a ring of tilted circles, `scripts/laws/step_model.mjs`). So its past is its own (`orbit_age.ts`; no past is cut, the decision of 10.12.2026 in `docs/physics_plan.md`), of one kind a class (`orbitKind`):

- **Placed** (`ORBIT_PLACED`): where gravity alone moves it round one hole that does not move, or round a spin at nature's knobs (below), with no gas, no jets' field and Orbit Drag 0. The main thread places each newborn at its age as it goes up (`placeOrbit`, in `send`), and the card carries none of its past.
- The placed orbit keeps the step's law (Pull Falloff, relativity's term, Far Clock's pace) in a plane between two turning points, born at one. The far camera's time and the angle swept are a 1D integral (64 cells on the angle the radius runs by, smooth at a turning point); its age is even over its turn, and the turn of its long axis even where the orbit does not close (all but Pull Falloff 2's Newton).
- What a horizon takes or Jet Length makes anew is born again in its band, so a slot of a class whose orbits stay ends on one; where none stays (Pull Falloff 3 and up) a slot holds each orbit for its life, at an age even over it. Every orbit keeps within the field (its plane leans off the equator by no more than its lift). A class whose staying share is under `STAY_LEAST` (0.05) is carried instead: a slot would reach one that stays only after a long run the past must hold (`orbitTime`).
- A newborn's chances are its own (its number and the scene's seed); colour, alpha and phase are those the scene made it with. The placing runs a slice a frame within a budget the page sizes by its clock, the class's kind traced the same way (`ORBIT_PENDING` until it is); the newborn go up in one send after the last slice, and no frame waits (cost: `docs/past_cost.md`, "The newborn's past"). A field grown at the same numbers keeps the class's numbers.
- **Carried** (`ORBIT_CARRIED`) everywhere else but the whole case below: in the past a slot of orbit holding a newborn of the flight waits for its own step (`ownBirth`, `orbitWaits` in `step_birth.ts`, told `u_orbitFrom` and `u_orbitSpan`), so the births spread over the past as a stream spreads them. A frame's own step spreads none: what it hands to orbit is born at once, the bytes the step wrote before.
- The carried past is `ORBIT_SPANS` (1) of the class's longest time (`orbitSpan`), taken where it passes the falls: the longest of 1 024 births' own (a turn between turning points, or the time until a horizon takes it or Jet Length makes it anew, ln 2^24 e-folds for a circle that does not stay), the turn of the band's outer circle, and 1 / (2 pi Orbit Drag) of those turns, Orbit Drag's winding in.
- **Round a spin at nature's knobs** (Pull Falloff 2, Relativity 1, Gravity 1, Frame Drag 1, Drag Falloff 0: `kerrExact`, where the step keeps Kerr's geodesic itself) Kerr's integrals place it or span it (E13e, 10.12.2026). In the step's time s (ds = r^2 dλ, Mino's λ) the radius keeps (dr/ds)^2 = R / r^4, Carter's R = P^2 - Δ (r^2 + K), its turning points the roots of R (`trace`).
  - u = cos θ swings between ±umax, umax^2 the lesser root of β z^2 - (Q + L^2 + β) z + Q (β = a^2 (1 - E^2)), as dλ = dχ / sqrt(C - B sin^2 χ) for u = umax sin χ; a far camera's clock runs dt / dλ = Σ / mix(1, Σ Δ / (A E - a r L), Far Clock), the step's own.
  - Where every birth of the class stays (traced over the band's radii, lifts, scatter's ends and middle, sixteen angles and 1 024 births) and keeps within the field, at Orbit Drag 0, the main thread places it on its torus at an even far time (`kerrPlaced`): radial and polar phases even in λ, kept at dt / dλ of their most, the turn about the spin's axis even; born at the speed that holds R still (`kerrOrbitSpeed`, the step's `orbitSpeed`, a mirror row), moving at the step's speed for those constants (`orbitMotion`).
  - Otherwise the card carries it for its longest time (`kerrOrbitTime`): each birth's radial, polar and plane's turn (2π / ||Ω_φ| - Ω_θ| from Mino's frequencies) or its life, the circle with the spin at the band's edge, Orbit Drag's winding, and the births a slot takes to reach one that stays.
- **Whole** (`ORBIT_WHOLE`, the falls carry it): a spin off nature's knobs (the step mixes Kerr's terms by shares, which keep no Carter's constant), a second hole, the gas and the jets' field.
- The field's past is the longest of the flight's, matter in orbit's and matter on the sheet's (`advance`, `frame.fieldOrbitPlaced`, `frame.fieldSheetPlaced`); where the fall places the flight, the card carries its span after it.

Matter on the sheet (Particles on Sheet, `sheetBorn` in `step_birth.ts`) keeps the same law in the main hole's equator, in the hole's radii (E13d, 10.12.2026): born evenly in radius over its band at Sheet Orbit of the circle's speed scattered by Orbit Scatter, moved by the pull, relativity's term and Far Clock's pace, taken at the well's bottom (`sheetBottom`), made anew past `SHEET_ESCAPE` Disc Reaches.

- **Placed** (`sheetKind` gives `ORBIT_PLACED`): Orbit Drag 0 round one still hole, or a spin at nature's knobs, the hole's own and no star's surface in its stead. The main thread places it at its age (`placeSheet`, in `send`, before a slot of orbit) by the same integrals in the plane, with no lift; an orbit leaves the field only past the escape. A staying share above 0 and under `STAY_LEAST` is carried.
- **Carried** elsewhere (`sheetSpan`, a slot waiting by `orbitWaits`), for `ORBIT_SPANS` of its longest time, Orbit Drag's turn included: 1 699 steps at the defaults.
- **Round the spin's part along the normal** (`sheetSpinOf`) at nature's knobs it moves by Kerr's law in that spin's equator (`sheetFall`), placed or spanned by the Q = 0 case of the integrals: speed from R / r^4 (less R at its birth, the rounding of E), turn (a P / Δ - a E + L) / r^2, Kerr's clock, its birth's constants (`kerrBirth`), born on Kerr's circle with the spin or against it. Off nature's knobs it keeps the falls.
- **With a second hole** it keeps the falls through the whole past: no orbit round two holes is a 1D integral, and E13b's crossings do not bound matter that is bound.

Reads:

- `orbitKind(step)`, asked only as newborn go up: it lays the numbers `placeOrbit` reads and draws the 1 024 births it places from or spans by; `orbitSpan()`; for the sheet `sheetKind(step)` and `sheetSpan()`. The staying share is found over a grid of what a birth is drawn from (`stayShare`), which a sample of 1 024 births misses below 1 / 1 024.

Checked (`pnpm test`):

- `scripts/laws/birth.mjs`, on the step's model at its own pieces: placed matter in orbit and on the sheet against the model's long past with its births spread over it, by distance, height and how many go out and in; carried for `ORBIT_SPANS` against four times that span. Its laws name the scenes (the defaults, the ring of tilted circles, the last stable orbit, Pull Falloff 4 where none stays, Spin 0.9 with and against, the sheet's ellipses) and the bound, `FIELD_BAR`'s 4.75 standard deviations at 1 850 bodies, which two fields that are one read past by chance under once in 1 000 (E65; docs/scene/birth.md).
- The circle's speed is one law in the step and on the main thread (`circularSpeed`), and so is the speed round a spin (`orbitSpeed` against `kerrOrbitSpeed`): rows of `scripts/mirrors/rows.mjs`.

## The jets' field is a GRMHD simulation's

With Magnetic Field SANE or MAD the step moves matter in orbit round the main hole by the flow a general-relativistic MHD simulation of a hot, thick disc left round a hole of that spin (Dhruv et al. 2025, the KHARMA library; `public/jets/`, `jetHolds` in `step_jet.ts`). Nothing is made anew for a jet: it is the disc's own matter, carried off by the simulation's flow.

- **The table** (`scripts/jet_table/build.py`): for each kind and spin (−0.94, −0.5, 0, +0.5, +0.94), 200 snapshots 25 r_g/c apart, averaged round the axis onto 96 cells of ln r by 96 of θ, 1.18 to 1000 r_g. `public/jets/` holds MAD's five and SANE's +0.5 and +0.94; SANE's other three are not fetched (the operator's word of 09.12.2026, `docs/physics_plan.md`, "Left as it is, with the reason").
- A cell holds σ = b²/ρ, the gas's speed (mass flux over density, u = γv along r, θ, φ), its energy at infinity −u_t weighed by mass, and for the lines ψ, Ω_F and the pitch. The energy is −g_tν⟨ρu^ν⟩/⟨ρ⟩ in Kerr's metric, which the axisymmetry makes the mass's mean of −u_t exactly (`check_energy.py`). A number is a byte; a model is 2.6 to 4.9 MB gzipped.
- `advance` runs the field's clock in r_g/c by the far camera's time (`fieldTime`), picks the snapshot and mixes the two tables about the hole's spin along the disc's axis (`jetSpinPair`); from 0.94 to 0.998 it carries the last two on (the operator's yes of 09.12.2026). No table stands in for another: a spin whose table or neighbour the kind lacks has the field off (`jet.on` 0). The snapshots loop every 5 000 r_g/c.
- **What it holds** (rule B, 09.12.2026): where σ > 1, the funnel; below σ 1, the gas that leaves for good, unbound (−u_t ≥ 1) and moving out (the jet's sheath, the disc's wind). It moves that gas at the table's speed by the far camera's clock about the disc's axis, with no pull, turn of space or Far Clock of its own (the simulation's speed has them). Its speed share is lowered by 3 (`LINE_PLACE`), so what it lets go is again what it was.
- What is bound or falls in below σ 1 it holds nothing of: that gas keeps the disc's laws (Collisions, Pressure, Orbit Drag), and what the field lets go keeps its speed. So the disc's gas reaches the field at the funnel's wall, the sheath carries the unbound on as the funnel narrows into two beams some 10° wide each side of the axis, and the bound gas the wall lets go flies on in four sprays some 50° from it.
- **Unbound is −u_t alone**, without the gas's heat and field (the Bernoulli number −h u_t), which the averages do not keep: the operator's yes of 09.12.2026 under the standing word. It leaves out hot gas of the funnel's wall and wind, most of it near the hole (in MAD 0.94 the field's share would hold 17% of the volume within 20 r_g below σ 1 where −u_t holds 4%). Nature's law needs the snapshots fetched again with those sums, some 300 GB, no frame time; not fetched by the operator's word.
- Past the table, 1000 r_g, what it held goes on along z ∝ R^Jet Shape (1.7, M87's far shape), with its speed along the line and round the axis (the operator's yes of 09.12.2026).
- Jet Loading is the matter on the field over its energy at the jet's base: the Lorentz factor reaches 1 + 1 / Jet Loading at most.
- Jet Length is where all matter in orbit is made anew, the jets' and the disc's. Its end, 60 000 radii (`JET_LENGTH_MOST`), is where a float of the scene's place stops telling a move at light's speed in one 60 Hz frame at the default size to a hundredth.
- The simulation's disc is hot and thick, and its core empty as its floors leave it (the operator's yeses of 09.12.2026): a thin disc (Orbit Thickness well under 1) stands where σ < 1 and the gas is bound, and feeds no jets.

Reads:

- `advance` hands the step `u_jet` (`fillJet`: on, the two tables, their mix, the snapshot's layer, the reach in ln r, the most Lorentz factor, the jet's shape) and one RGBA8 texture on its unit (`u_jetTable`, `jetTable`) of two bands along its depth, each 96 × 96 × tables × 201 snapshots (the first again after the last, so the loop's seam reads): σ and the three speeds in the first, the energy in the second's red, read only below σ 1 where the gas moves out (G18: one texture, so the lines' table has a unit of its own).
- The page reads a kind's five files in a worker the first time a frame names it (`readJetField` in `jet_load.ts`, handed over by `setJetField`), asking again when Magnetic Field next comes to a kind it could not read; a film's render reads them before its first frame (`film_render.ts`). The scene reads no network.

Changes with it:

- `jetHolds` is written twice, `step_jet.ts` and `jet_table.ts`: the mirror row `jetHolds` holds them (`pnpm test`; `lab.mjs mirrors jetHolds` on the card), on a made-up table with inputs where the gas falls in, leaves bound and leaves unbound.
- A table built anew is held against its snapshot by `scripts/laws/jets.mjs` at the points `build.py --points` writes to `jet_points.json`, and its energy's closed form against kharma.py's four-velocity by `scripts/jet_table/check_energy.py`. Sheet Marks lays its lines from the same table ("The field's lines are the step's law").

Checked:

- `scripts/laws/jets.mjs`: the table against its first snapshot at 54 points between cells (MAD +0.94), and rule B read off the table deciding as on the snapshots' own numbers. `check_energy.py`: the closed form to some 1e-15 of kharma.py's energy.
- `node scripts/measure.mjs` on 120 000 particles (MAD, spin 0.94, Orbit Thickness 1, Black Hole Size 0.5, Jet Length 600): the field holds 46 000 to 84 000 at a time, nearly all beyond 100 r_s, in the jets.

Gated: with Magnetic Field none, or before the kind's tables have come, the step makes one comparison, reads no texture and nothing is sent. The textures are one texel each until a kind first comes, and keep it after (some 46 MB on the card for a kind's five spins).

## A disc's gas is what its hole holds

Matter in orbit and a torn star's debris count as a disc's gas only while the nearer hole holds them (`boundTo` in `step_laws.ts`): while their energy per mass is under 1, what they would have at rest infinitely far. What flies off for good (a jet's matter let go, a torn star's that escapes) takes no Orbit Heat and is no part of the gas's census or push.

- The energy is αγ, the lapse times the Lorentz factor beside space as it turns (`energySq`, which Far Clock's rate comes from: (αγ)² = (1 − r_s/r)(1 + u_t²) + u_r²); round a spinning hole Kerr's E (`kerrHeld`), that plus ωL.

Checked: `scripts/laws/jets.mjs` reads `boundTo` out of the step's text: (αγ)² is 8/9 on the last stable orbit, every circular orbit is bound, straight out the energy is 1 at the escape speed; at 2 r_s and 0.85 c a body is bound round no spin and against a spin of 0.9, not with it, and a jet's matter at 0.5 c at 100 r_g is not.
