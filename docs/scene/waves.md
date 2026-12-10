# The merger and the waves

## The merger

The merger is the pair's own motion: `stepPair` gives the pair's last angle and `mergeSpins` the merged hole's spin. Once the two are one, `advance` builds the hole they leave (`fitMerger`, `buildMergerRing`), again only when its inputs move (the masses, the spins, the axis, the line they met on). The composite gets its horizon's shape (`u_holeOval`, `u_holeOvalTwo`, `u_holeOvalFour`: the mean and h_1 to h_5 round the picture) and its wave as a table (`u_mergerTable`, unit `mergerTable`), which the wave block and the sheet read (`mergerWave`, `u_mergerWave`, `u_sheetMerger`).

- **Its spin** is Hofmann, Barausse and Rezzolla's (2016; `mergeSpins` in `src/lib/companion.ts`, their fit with n_M = 1 and n_J = 2): both holes' own spins, each by the square of its share of the mass at their effective angles to the orbit, plus what the orbit leaves along its axis, which Merger Spin multiplies. It points the way the two add, held to Thorne's 0.998 (`THORNE_SPIN` in `src/lib/units.ts`).
- **It rings** as SEOBNRv5HM's merger-ringdown (Pompili et al. 2023, `src/lib/merger_ring.ts`) in the model's seven modes about the orbit's axis, (2,2), (2,1), (3,3), (3,2), (4,4), (4,3), (5,5), and their mirrors. Each starts from its amplitude, rate and frequency at (2,2)'s peak, the model's fits from pyseobnr 0.3.7 (`src/lib/merger_fits.ts`), and the phase its inspiral leaves there.
- The phases are read from tables of the model's own runs over the scene's range, q 1 to 1100 and spins -0.998 to 0.998 (`merger_phases.ts`, `attachModel`: a cubic in ln q and the two spins, a main table below q 30 and one from it, coarser in the lighter's spin; through the model's rule of attachment where it changes within the cubic's reach). (5,5) starts 10 M early, as the model has it, from its inspiral's amplitude and slope, which the tables give where the model attaches at its dynamics' end.
- **The attachment** follows the model's rule (`attachBefore`, SEOBNRv5HM._evaluate_model): u = max(0, min(D, 249.9) + NR_deltaT) M before its dynamics' end, D the plunge from the remnant's ISCO to that end, NR_deltaT its fit of the delay (`attachDelay`, transcribed as the fits are). Past q 100 with the heavier spinning against the orbit, and in corners at small q, the rule changes branch and every phase has a kink, which a cubic alone rounds ((4,3) by 0.103 rad, (5,5) by 0.461, E12's tables).
- **Through the rule**: where every point the cubic reads lies within three steps of a change, the tables keep each point's plunge and its phases attached elsewhere (`attachPlace`): from q 30 each point moves in u to where the model would attach it by the query's branch (from q 150, to the query's own u); below q 30 the dynamics' end jumps between stop conditions (the plunge read by the cubic misses by up to 2.8 M), so (5,5) alone is read through the rule, in its strip (its corrections b = p + 10 before the end, by each point's quadratic in b).
- A mode's part that turns as m' about the remnant's spin starts as that part (Wigner's D^l_{m'm}) and ends in the fundamental tone of l and m' about the spin, Leaver's (`kerrTone`, l = 2 to 5); (3,2) and (4,3) take the spheroidal tones with Berti and Klein's mixing. A part's mirror is the model's h_{l,-m} = (-1)^l conj h_{lm}.
- **One tensor makes its shape and its wave**: the electric modes (even l + m) shape the horizon, H_lm / c_l; the magnetic ones sound in the wave alone. (2,2) at the peak is the unit oval, long along the line they met on, lighter to heavier, drawn out by Merger Oval × Wobble Size × the pair's peak strain over two equal holes' without spin (`peakStrain`). An M is the pair's whole mass at the pair's light and Orbit Speed (`mergerUnit` in `scene.ts`); its tones are the remnant's.
- **The wave** is sampled once a merger, 512 samples from 12 M before the peak until its longest tone fades, laid as eleven harmonics of the angle of the strain across the sheet's equator (`planeRows`, `layMergerRows`, three texels a sample), again only when the equator moves. The sky has no rows ("Every gravitational wave"). The shaders join four samples by Catmull-Rom (`mergerSum`). It takes over from the pair's wave a quarter of a wobble either side of the meeting, and is out once its front has passed the far corner and its table ended (`mergerEnd`).
- **Its mass** is the pair's less what the waves carried: (1 + Size) (1 - E_rad / M) of the main hole, E_rad by Jimenez-Forteza et al.'s fit (2017, UIB2016, `finalMass` in `merger_fits.ts`), the one SEOBNRv5HM takes (`leaveMass` in `companion.ts`). As the shadows overlap the main hole grows to it while the second's goes to none (`pair.growth`, `pair.merged`), so shadow, lens, the field's and stars' pull and the ringing share one mass. An M stays the pair's whole mass.
- **The kick** is Lousto, Zlochower, Dotti and Volonteri's fit (2012, PRD 85 084015, eq. 12; `kickPair` in `companion.ts`): the masses' part (Gonzalez et al. 2007), the aligned spins' part at 145 degrees from it in the plane, and the superkick along the axis from the spins in the plane, with the hangup terms. Its frame turns with the line they met on (e1 lighter to heavier, phi_Delta from it).
- From the merger on the hole flies at the kick by the pair's clock (the world's light, Orbit Speed times), the pair's centre with it (`kicked` in `scene.ts`): the second hole it took in, shadow, lens, pull, the sheet's well, the flows and the waves' source go along.
- Once the two are one nothing precesses: the plane and the spins stand where the merger left them (`precessPair`).
- The `kerrTone` table (`src/lib/ringdown_table.ts`, written by `node scripts/ringdown/build.mjs`) holds l = 2 to 5 at 40 Chebyshev nodes in sqrt(1 - spin) up to 0.999, read by barycentric interpolation, to 3e-9 of the solver.

Reads: the composite reads the horizon's harmonics in its oval (`u_holeOval_on` gates it), the sheet the table at the time each point's wave left (`u_sheetMerger_on`), the flows, Sheet Marks and the photons the sheet's text; the ring's light flickers with the shape along the line they met on (`mergerShapeAlong`).

Simplifications, each with its yes and three facts over its code:

- The modes outside the seven (09.12.2026, `merger_ring.ts`): at q = 10 the strongest, (6,6), is some 5% of (2,2), and the memory's (2,0) some 15% at any q.
- A part that turns as an m' other than its own about a leaning spin keeps its spherical shape (`ring_modes.ts`).
- The kick's direction in the plane and the superkick's phase, which the fit leaves open (the paper takes phi_1 as random), are taken from the line at the peak (10.12.2026, the standing word, over `kickPair`): the size over all phases is the fit's, the direction can be wrong by any angle when spins lie in the plane. E15 of `docs/physics_plan.md` brings NRSur7dq4Remnant's vector (q to 4, spins to 0.8).
- Three misses at the run's 2324 check points remain, findings held by waiting laws whose repair is E20 of `docs/physics_plan.md`: where the model's own (5,5) jumps between neighbouring spins (q some 15, the heavier at some 0.97: up to 0.39 rad for 0.001 of its spin), the cubic through points 0.01 apart leaves 0.026 of (2,2)'s strain against 0.022; (4,3) misses by 0.100 rad against 0.08 at q 50.3 with the heavier near 0.998, between the near table's points; the attachment's place from q 30 to 150 misses the model's by up to 0.305 M against 0.1.

Changes with it:

- The tables come from `scripts/ringdown/v5_attach.py` (on this machine under WSL, or on a rented one by `v5_job.sh`, which waits for the operator's yes), each point run at its own attachment and at others by the model's `dTpeak`, turned by `v5_table.mjs` into `merger_phases.ts` and `v5_checks.json` from one run or several whose points make both grids; each row records how the model attached (`branch`). The fits' checks, the delay's among them, are `v5_fits.py`'s (`v5_fits.json`).
- `mergerSum` is written twice, `MERGER_GLSL` and TypeScript: the mirror row `mergerSum` holds them.
- What a frame works out of the hole is kept while its inputs stand (`merger_ring.ts`: a plane's weights, the shape's and the wave's, each with its plane and the ring's `version`, which `buildMergerRing` moves; the shape's modes at a moment). Whatever else reads the ring reads it through them or moves the version; `scripts/laws/merger.mjs` holds what is kept to the same worked out afresh.

Checked (`pnpm test`):

- `scripts/laws/pair.mjs`: the merged spin against Healy, Lousto and Zlochower's 37 aligned runs (2014), Scheel et al.'s 0.68646 for equal holes without spin, a test body's last stable orbit for a tiny second hole, slanted spins as the paper adds them; the kick against the paper's Table VII (369 to 4 915 km/s), 175.2 km/s at q = 0.362 without spin, its formula transcribed again, and through `advance` the hole's flight; the remnant's one mass through `advance`, against Barausse, Morozova and Rezzolla's fit (2012).
- `scripts/laws/merger.mjs`: the fits and the attachment's delay against pyseobnr at twelve points, q 1 to 1100; the tables' phases at the run's 2324 check points ((3,3) 0.051 rad, (5,5) 0.341, the others 0.046 at most; (4,3)'s 0.100 and (5,5)'s strain, 0.026, wait for E20); the attachment's place from q 150 within 0.1 M (0.045; from q 30, 0.305, waits for E20); the tables' reach, q 1100 and spins of 0.998, with a check point in every step of their grids; the ringing from the peak to 50 M after, mode by mode; Wigner's rotation; the oval at the peak; the composite's harmonics against the model's shape; and every frame of a whole merger, the table sent to the card against the whole one. `scripts/laws/ringing.mjs`: the tones of l = 3 to 5 against Berti, Cardoso and Starinets. The mirror row `mergerSum` holds the GLSL to the TypeScript.

## A struck hole rings in its tones

A hole struck by the Ringdown Clock rings in the five l = 2 modes about its spin's axis (`src/lib/ring_modes.ts`): the strike pushes the horizon toward an oval in the ring's plane (the pair's while there is one, Lone Ring Tilt's otherwise), and each m = 0, 1, 2 part rings in that m's prograde and retrograde tones, started so the horizon starts round and moves along the strike. Without spin the five are one and the oval swings as a bell does.

- `advance` reads the terms two ways: the oval on the picture (the mean and h_2 of the horizon's harmonics, `u_holeOval`, `u_holeOvalTwo`, beside the merger's), and along the sheet's two directions (`ringForms`, rows `u_sheetRing0` to `u_sheetRingForm4`), which the sheet sums by `ringTone` at the time each point's wave left.
- Its wave's size is the one tensor of horizon and wave (`RING_STRAIN`): h D / 2 = c_2 S r_s / 4 for Wobble Size S, a strain of S/4 at the shadow's edge, a stand-in for each tone's own shape-to-strain ratio (its yes of 10.12.2026 over the constant; F14 of `docs/physics_plan.md`).
- Wobble Pitch and Wobble Length are multiples of the hole's own tones, 1 nature's for its spin by the world's light (`world.light`), the light the pair, the blast's front at Light Crossing 1 and a photon on the sheet keep (`scripts/laws/world.mjs`). The wave runs at it too, and is off once its last ripples pass the far corner (`waveLife`).
- Simplifications with a yes of 09.12.2026 under the standing word, each with its three facts over its code: each mode keeps a hole without spin's shape (spherical, `ring_modes.ts`); a struck hole rings in its fundamentals alone (`ring_modes.ts`); the lens and the photon ring take the oval's stretch at every distance (`composite_shader.ts`) until F9 of `docs/physics_plan.md`.
- The oval is first order in the squash, within 1% of the radius up to Wobble Size's top, 0.1, and Merger Oval's, 1.

Changes with it:

- A new thing that rings joins its terms, or reads them as `ringShape` with `shapeForm` and `ringForms` do. The hole two leave rings in modes up to l = 5 that no quadratic form holds ("The merger"): its shape goes out as harmonics, its wave as its table.
- The oval's stretch is a share of the radius in each direction, whatever rings it: a struck hole's is the mean and h_2 the composite reads, (xx + yy) / 2 and (xx - yy - i xy) / 2.
- `ringTone` is written twice, `RING_GLSL` and TypeScript: the mirror row `ringTone` holds them.

Checked (`pnpm test`, `scripts/laws/ringing.mjs`): `kerrTone` against Berti, Cardoso and Starinets' five l = 2 modes at eleven spins, and past their tables' reach against the solver run to convergence; a lone horizon at Wobble Pitch and Length 1 against omega M = 0.37367 - 0.08896i without spin; the strike starting round and moving along it at spins 0.3 to 0.998 about four axes, its m by the strike's direction, the sheet's wave a bell's without spin.

## The spiral wave

The spiral wave's size is the quadrupole formula's at Waves 1: a pair a apart sends a stretch h D / 2 at the distance D of (2 / 27) Size over the gap in main hole radii (`WAVE_SHARE`), 1 / 27 of a radius as two equal holes touch. Waves' top, 13.5, is a strain of 1 at the shadow's edge of two equal holes touching, where the formula's weak field ends.

- It trails the pair on the sheet: a crest at a distance stands where the line between the two stood when it left. The sheet counts angles along the equator's two directions, so where the equator faces away from the pair's plane the pair and its arms run the other way round (`pairTurn` in `space_grid.ts`); `scripts/laws/pair.mjs` holds it straight on, turning either way and tilted.

## Every gravitational wave

A gravitational wave moves no picture. Light that crosses a wave on its way past the source is not bent by it at the order of the strain there: the wave zone's 1/r parts cancel along the ray, and what bends the light in time is the source's near field, its changing quadrupole (Damour and Esposito-Farèse 1998, PRD 58 044003, gr-qc/9802019; Kopeikin and Schäfer 1999, gr-qc/9811003).

- The scene draws that near field already: the pair's moving lenses and a ringing horizon's oval (its bend at its own distance is F9 of `docs/physics_plan.md`). So no pixel slides by a wave: the composite, the light in front of the holes, the sky, the Lensed Grid, the stars and the particles.

The sheet draws the wave as a diagram of space (`sheetWave` in `sheet_glsl.ts`, its twin `sheetWaveAt` in `space_grid.ts`):

- Its height is Wave Lift times h R / 2, R the shadow's radius: the stretch the wave gives one shadow radius across its way, a diagram with no value of nature's (`real: 'none'`).
- It draws the transverse strain, -2 h_tt for t across the way the wave goes: the pair's quadrupole, long along the line the two stood on when it left; a struck hole's tones, its shape read along the direction from the hole; the merger's table along the equator.
- The strain falls as 1 over the distance from its source, the leading term the source's stress sends, 2 G d2I/dt2 / (c^4 r) at the time it left (Lorenz's gauge), down to the source's size: the farther hole's orbit (`pairSource`) or the ringing horizon (`gravityWaveRadius`, r_s). Within the source it is the edge's, in size and time, as a slow shell's leading field is the same inside it.
- Every wave runs at the world's light (`world.light`).

Changes with it: a new wave is drawn on the sheet alone, transverse, 1 over the distance outside its source and the edge's inside, and joins `sheetWave`, its twin and the mirror row `sheetWave`.

Checked (`pnpm test`, `scripts/laws/waves.mjs`): the lift times the distance is the same wave farther out for the pair, a struck hole and the merger's table; inside the source it is the edge's, whole across the edge; the pair's lift is -2 h_tt of its quadrupole by the transverse traceless projector; through `advance` a struck hole's reach and source and a pair's. The mirror row `sheetWave` holds the GLSL to its twin (`lab.mjs mirrors` on the card).
