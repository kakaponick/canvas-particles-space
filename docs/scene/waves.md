# The merger and the waves

## The merger

The merger is the pair's own motion: `stepPair` gives the pair's last angle and `mergeSpins` the merged hole's spin. Once the two are one, `advance` builds the hole they leave (`fitMerger`, `buildMergerRing`), again only when what it is built from moves (the masses, the spins along the orbit's axis, the spin it leaves, the axis and the line they met on), and hands the composite its horizon's shape (`u_holeOval`, `u_holeOvalTwo` and `u_holeOvalFour`: the mean and h_1 to h_5 round the picture, a struck hole's oval and the pair's folded in) and its wave as a table (`u_mergerTable`, on the texture unit `mergerTable`), which the composite's wave block and the sheet read (`mergerWave`, with `u_mergerWave` and `u_sheetMerger`); a lone hole's ringdown (the Ringdown Clock, `ringing`) stands still.

- The hole a merger leaves has the spin Hofmann, Barausse and Rezzolla (2016) give (`mergeSpins` in `src/lib/companion.ts`, their fit with n_M = 1 and n_J = 2): it keeps both holes' own spins, each by the square of its share of the mass, read at their effective angles to the orbit, and gains what the orbit leaves along its axis, which Merger Spin multiplies. It points the way the two add, and is held to Thorne's 0.998 (`THORNE_SPIN` in `src/lib/units.ts`).
-  It rings as SEOBNRv5HM's merger-ringdown (Pompili et al. 2023, `src/lib/merger_ring.ts`) in the model's
  seven modes about the orbit's axis, (2,2), (2,1), (3,3), (3,2), (4,4), (4,3) and (5,5), and their mirrors.
  Each starts from its amplitude, rate and frequency at the peak of (2,2), the model's fits transcribed from
  pyseobnr 0.3.7 (`src/lib/merger_fits.ts`), and from the phase its inspiral leaves it there, read from the
  tables of the model's own runs over the scene's whole range, q 1 to 1100 and both spins from -0.998 to 0.998
  (`merger_phases.ts`, `attachModel`, by the cubic in ln q and the two spins along the orbit's axis: a main
  table below q 30 and a finer one from it on); (5,5) starts 10 M early, as the model has it, and from its
  inspiral's amplitude and slope there, which the tables give too where the model attaches at the end of its
  dynamics and they leave the fits. Each mode's part that turns as m' about the remnant's spin starts as that
  part (Wigner's D^l_{m'm}) and ends in the fundamental tone of l and m' about the spin, Leaver's (`kerrTone`,
  l = 2 to 5); (3,2) and (4,3) are built from the spheroidal tones in their parts that turn as m or -m, with
  Berti and Klein's mixing. A part's mirror is its conjugate in -m', the model's h_{l,-m} = (-1)^l conj
  h_{lm}.
- One tensor a mode makes its shape and its wave: the electric modes, even l + m, are shapes of the horizon, H_lm / c_l; the magnetic ones twist it without a shape and sound in the wave alone. (2,2) at the peak is the unit oval, long along the line they met on, from the lighter hole to the heavier; Merger Oval times Wobble Size times the pair's strain at the peak against two equal holes' without spin (`peakStrain`) is how far it is drawn out. Its time is the pair's: an M is the two holes' whole mass, the unit the fits are in, at the pair's speed of light and Orbit Speed (`mergerUnit` in `scene.ts`), and its tones are those of the remnant's mass, the hole drawn after the merger.
- The wave is sampled once a merger, 512 samples of the strain's modes about the spin from 12 M before the peak to where its longest tone has faded, and laid as eleven harmonics of the angle round the hole of the strain it makes across the sheet's equator (`planeRows`, three texels a sample, some 0.96 µs of the main thread a sample, `layMergerRows`): whole and once a merger, and again only when the equator moves, its directions standing while the hole rings. The sky has no rows: a wave moves no picture ("Every gravitational wave"), so a camera that sways lays nothing a frame. The shaders join four samples by Catmull-Rom's cubic (`mergerSum`). The merger's wave takes over from the pair's over a quarter of a wobble either side of the moment they met, and is out until its front has passed the far corner and its table has ended (`mergerEnd`).
- The hole a merger leaves weighs the pair less what its waves carried away: (1 + Size) (1 - E_rad / M) of the main hole, E_rad by Jimenez-Forteza et al.'s fit (2017, UIB2016, `finalMass` in `merger_fits.ts`), the one SEOBNRv5HM's merger-ringdown takes, for the mass ratio and the two spins along the orbit's axis as the ringing reads them (`leaveMass` in `companion.ts`): 4.8% of the pair for two equal holes without spin, 11.4% for two of spin 0.998 along the orbit, 0.6% at q = 100. As the shadows overlap the main hole grows from its own mass toward that one while the second's goes from whole to none (`pair.growth`, `pair.merged`), so the shadow, the lens, the field's and the stars' pull and the ringing have one mass. An M of the merger's clock stays the pair's whole mass, the fits' unit.
-  The waves kick the hole they leave as Lousto, Zlochower, Dotti and Volonteri's fit has it (2012, PRD 85
  084015, eq. 12; `kickPair` in `companion.ts`): the masses' part (Gonzalez et al. 2007), the part of the
  spins along the orbit, in its plane at 145 degrees from the first, and the superkick along the orbit's axis
  from the spins in its plane, with the hangup terms in the spins along the axis: 175 km/s at most without
  spin, near q = 1:3, and 4 915 km/s at most, two holes of spin 1 at 51 degrees to the orbit with their parts
  in its plane opposed. Its frame is turned with the line they met on, from the lighter hole to the heavier
  (e1 along it, the superkick's angle phi_Delta measured from it). From the merger on the hole flies at it by
  the pair's clock, the world's light Orbit Speed times, and the pair's centre with it (`kicked` in
  `scene.ts`), so the second hole it took in, its shadow, lens, the field's and the stars' pull, the sheet's
  well, the flows and the waves' source go along; a superkick of 4 100 km/s carries it some 18 pixels a second
  of a 1080p frame.
- Once the two are one, nothing precesses: the plane and the spins stand where the merger left them (`precessPair`).
- The kerrTone table (`src/lib/ringdown_table.ts`, written by `node scripts/ringdown/build.mjs`) holds the modes of l = 2 to 5 at 40 Chebyshev nodes in sqrt(1 - spin) up to 0.999, read by barycentric interpolation, which holds every mode the solver gives to 3e-9 of itself.

Reads:

- The composite reads the horizon's harmonics in its oval (`u_holeOval_on` gates it), the sheet the table at the time each point's wave left (`u_sheetMerger_on`), the flows, Sheet Marks and the photons the sheet's text; the ring's light flickers with the shape along the line they met on (`mergerShapeAlong`).

Simplifications:

- The modes outside the seven are left out, by a yes of 09.12.2026 over `merger_ring.ts` with its three facts; at q = 10 the strongest of them, (6,6), is some 5% of (2,2), and the memory's (2,0) some 15% at any q.
- A mode's part that turns as an m' other than its own about a leaning spin keeps its spherical shape (the yes over `ring_modes.ts`).
- The kick's direction in the orbit's plane and the superkick's phase against the line they fell along, which the fit leaves open (the paper fits phi_1 family by family, 58 to 342 degrees, and takes it as random), are both taken from the line at the peak, by the yes of 10.12.2026 under the operator's standing word, with its three facts over `kickPair`: the kick's size over all phases is the fit's, its direction in the plane and the superkick's share of its largest can be wrong by any angle in every merger with spin in the plane. E15 of `docs/physics_plan.md` brings NRSur7dq4Remnant's whole vector (Varma et al. 2019) where it holds, q to 4 and spins to 0.8.
- Past q 100 the model runs where its authors' checks do not, and there (with the heavier spinning against the orbit) and in corners below it its attachment changes its rule along q: its t_ISCO is looked for only in its last 250 M of fine dynamics, and where its fit of the delay overshoots the dynamics' end it attaches at the end. The phases keep the model's, with a kink at each change, which the cubic rounds: (4,3) misses the model's phase by up to 0.103 rad and (5,5) by up to 0.461 rad and 0.030 of (2,2)'s strain at the peak, against 0.08, 0.45 and 0.022: a finding, held by a waiting law, whose repair is E19 of `docs/physics_plan.md`, the kinks read by the model's own rule. Every other mode holds within 0.047 rad and 0.019 of the strain.

Changes with it:

- The tables are made by `scripts/ringdown/v5_attach.py` on a rented machine, in three runs (`v5_job.sh`, the main grid; `v5_near_job.sh`, the near one, `--near`; `v5_fill_job.sh`, check points for the main table's steps, `--fill`), and turned by `v5_table.mjs` into `merger_phases.ts` and the laws' checks (`v5_checks.json`); each row of a run records how the model attached there (`branch`), and the main run halves the steps of q where its way of attaching changes. The fits' own checks are `v5_fits.py`'s (`v5_fits.json`). A run waits for the operator's yes.
- `mergerSum` is written twice, in `MERGER_GLSL` and in TypeScript: the mirror row `mergerSum` holds the two together.
- What a frame works out of the hole is kept while what it comes of stands (`merger_ring.ts`): a plane's weights, the shape's and the wave's apart, each with its plane and the ring's `version`, which `buildMergerRing` moves, and the shape's modes at a moment, which a frame asks for three times; whatever else comes to read the ring reads it through them or moves the version. A law of `scripts/laws/merger.mjs` holds what is kept to the same worked out afresh, to 0.

Checked:

- `pnpm test` holds the merged spin to Healy, Lousto and Zlochower's 37 runs with spins along the orbit (2014), among those the fit was made from: none further than 0.0040 from its run, the mean 0.00048 and the rms 0.00158 against the fit's 0.00198; two equal holes without spin leave 0.68646, Scheel et al.'s; a second hole of 1e-4 of the mass leaves what a test body's last stable orbit holds within 0.06% at spins -0.9 to 0.9; spins at a slant add as the paper's magnitude has them (`scripts/laws/pair.mjs`).
-  It holds the merger to pyseobnr (`scripts/laws/merger.mjs`): the fits at ten points from equal holes to q =
  99 and spins of 0.95, to 1e-13; at 300 points between the table's, of q 1 to 30, the phases leave at most
  0.022 of (2,2)'s strain at the peak (0.08 rad where a mode holds a tenth of its largest, 0.45 for (5,5));
  the ringing from the peak to 50 M after at 40 of them, about a spin along the orbit's axis mode by mode
  within 0.006 of (2,2)'s peak ((2,2) 1.3e-5, (5,5) 5.1e-3, the model's own edge 10 M before the peak) and
  about a spin against it as the stretch along any direction within 0.003 of the unit oval's. Wigner's
  rotation leaves the stretch along any direction the same in either frame at each mode's start, to 1e-12 of
  it; equal holes with equal spins along their axis ring in no mode of odd m; at the peak the hole is drawn
  out along the line they met on and in across it, by more than 2/3 of its radius, and as tall as it was along
  the axis; the table's cubic gives the slide to 1e-4 of the unit oval's. The tones of l = 3 to 5 are Berti,
  Cardoso and Starinets' to 1e-7 (`scripts/laws/ringing.mjs`).
- `pnpm test` holds the kick to the paper (`scripts/laws/pair.mjs`): the most two equal holes of spin a are kicked, and the angle to the orbit it comes at in whole degrees, are its Table VII's to the printed digit at a = 0.1, 0.5, 0.707, 0.91 and 1 (369 to 4 915 km/s); holes without spin reach 175.2 km/s at q = 0.362; a hole of 1/1100 of the main one's mass is kicked under 1 km/s; the kick is the paper's formula, transcribed again in the law, to 1e-9 for four pairs of masses and spins, and turns with the line and the spins about the axis. Through `advance` the hole flies 2 s at the fit's velocity to 1e-13, a superkick of 4 120 km/s and q = 0.4 without spin, the second hole, the pair's centre and the waves' source with it.
-  Through `advance` (the scene on a stand-in, `scripts/laws/pair.mjs`), the hole two leave has one mass: its
  shadow, the radius the field's step pulls by and its Einstein ring are (1 + q) times the mass its ringing is
  worked out for, to 1e-9, for equal holes without spin and of spin 0.8 and for a second hole of Size 0.25;
  without spin that is (1 + q) (1 - E / M) by Barausse, Morozova and Rezzolla's fit (2012) to 0.015% and
  0.098% of the 0.1% allowed. An M of the pair is 0.02566 s at the defaults; the composite's eleven harmonics
  are the model's shape to 4e-8 of Merger Oval's as they meet and 0.5 s on; equal holes leave no harmonic of
  odd order however their spin leans, and spins along their axis no mean, while spins in their plane leave a
  spin leaning 30.1 degrees whose outline gains a mean of 2.4% of Merger Oval's in 0.5 s; and
  `scripts/laws/merger.mjs` follows every frame of a whole merger, the camera still at Orbit Speed 1 and
  swaying in 3D at 0.05, 0.15, 1 and 4 (3 803 frames of its wave at 0.05): the table the card was last sent is
  the whole table's rows to 1e-15 of each sample's largest texel over every sample the frame's sky can read,
  the sheet's whole to 1.2e-7, and the law fails a window one sample short at either end, a far corner taken a
  tenth nearer, rows not laid again when the camera turns and a widening not sent. The mirror row `mergerSum`
  holds the GLSL's sum to the TypeScript's to 3e-16 in doubles and 5e-7 on the card.
- A waiting law holds the table's reach against the scene's (q 1100, spins of 0.998) and asks for a check point in every step of its grid: today it stops at q 99 and spins of 0.99, and two steps of q, 30 to 50 and 50 to 99, hold none.

## A struck hole rings in its tones

A hole struck by the Ringdown Clock rings in the five l = 2 modes about its spin's axis
(`src/lib/ring_modes.ts`): the strike pushes the horizon toward an oval in the ring's plane (the pair's while
there is one, Lone Ring Tilt's otherwise), and the part of it that turns as m = 0, 1 and 2 about the axis
rings with that m's prograde and retrograde tones, started so that the horizon starts round and moves along
the strike alone. Without spin the five tones are one and the oval swings along the strike as a bell does.
`advance` reads the terms two ways: the oval now, on the picture (the mean and h_2 of the horizon's harmonics,
`u_holeOval` and `u_holeOvalTwo`, with the merger's); and along the sheet's two directions (`ringForms`, rows
`u_sheetRing0` to `u_sheetRingForm4`), which the sheet sums by `ringTone` at the time each point's wave left.
Its wave's size is the one tensor of the horizon and the wave (`RING_STRAIN` in `ring_modes.ts`): h D / 2 =
c_2 S r_s / 4 for Wobble Size S, a strain a quarter of S at the shadow's edge, a stand-in for each tone's own
ratio of its shape to its strain far away, with its yes of 10.12.2026 over the constant and its package, F14
of docs/physics_plan.md.

- Wobble Pitch and Wobble Length are multiples of the hole's own tones: 1 is nature's for its spin, by the world's light (`world.light`), the one the pair, the blast's light front at Light Crossing 1 and a photon on the sheet keep: each crosses 10 radii of the hole in the same time, which `pnpm test` holds to 0.4% (`scripts/laws/world.mjs`; the photon's is Shapiro's delay). The wave a struck hole sends runs at it too, and is off once its last ripples are past the far corner at it (`waveLife` in `advance`).
- Simplifications with a yes of 09.12.2026, by the operator's standing word, each with its three facts over its code: each mode keeps the shape of a hole without spin (spherical, not spheroidal: `ring_modes.ts`), a struck hole rings in its fundamentals alone (`ring_modes.ts`), and the lens and the photon ring take the oval's stretch at every distance (`composite_shader.ts`) until F9 of `docs/physics_plan.md`.
- The oval is first order in the squash, which holds to within 1% of the radius up to Wobble Size's top, 0.1, and Merger Oval's, 1.

Changes with it:

- A new thing that rings joins its terms, or reads them as `ringShape` with `shapeForm` and `ringForms` do. The hole two leave rings otherwise, in modes of l up to 5 that no quadratic form holds ("The merger" above): its shape goes out as the horizon's harmonics and its wave as its table.
- The oval's stretch is a share of the radius in each direction, whatever rings it: a struck hole's oval is the mean and h_2 of the harmonics the composite reads, (xx + yy) / 2 and (xx - yy - i xy) / 2.
- `ringTone` is written twice, in `RING_GLSL` and in TypeScript: the mirror row `ringTone` holds the two together.

Checked:

- `pnpm test` holds `kerrTone` to the five l = 2 modes Berti, Cardoso and Starinets publish, within 1e-7, at eleven spins from 0 to 0.998 for m = 2, to 0.99 for m = 1 and to 0.9 for the others; past that their tables part from Leaver's method run to convergence (3e-3 at 0.998 for m = -2, where their rows swing near 1), and the modes are held to the solver's own there (`scripts/laws/ringing.mjs`).
- It holds a lone horizon's ringing at Wobble Pitch 1 and Wobble Length 1 to the l = 2 mode of a hole without spin, omega M = 0.37367 - 0.08896i, its shadow sqrt(27) M wide.
- It holds the strike: without spin the shape is e^{-g t} sin(w t) times the strike's oval about any axis to 1e-12; at spins 0.3 to 0.998 about four axes it starts round and moves along the strike at a still hole's pace; struck in its equator a hole rings in m = 2 and -2 alone, along its axis in m = 0, 2 and -2; without spin the sheet's wave is the bell's; the composite is handed Wobble Size times the shape on the picture.

## The spiral wave

The spiral wave's size is the quadrupole formula's at Waves 1: a pair a apart sends the strain h to the distance D, a stretch h D / 2 there, (2 / 27) Size over the gap in main hole radii (`WAVE_SHARE`), 1 / 27 of a radius as two equal holes touch. Waves' top, 13.5, is a strain of 1 at the shadow's edge of two equal holes touching, where the formula's weak field ends.

- It trails the pair on the sheet: a crest at a distance stands where the line between the two stood when it left. The sheet counts its angles along the equator's two directions, so where the equator faces the other side from the pair's plane the pair runs the other way round on it (`pairTurn` in `space_grid.ts`), and its arms with it. `pnpm test` holds it straight on, turning either way, and in 3D with the orbit tilted 30 and 150 degrees from the sheet (`scripts/laws/pair.mjs`).

## Every gravitational wave

A gravitational wave moves no picture. Light that crosses a wave on its way past the wave's source is not bent
by it at the order of the strain there: the wave zone's parts, which fall as 1 over the distance, cancel along
the ray, and what bends the light in time is the source's near field, its changing quadrupole, which falls off
faster (Damour and Esposito-Farèse 1998, PRD 58 044003, gr-qc/9802019; Kopeikin and Schäfer 1999,
gr-qc/9811003, the same in a second gauge). The scene draws that near field already: the two holes' lenses,
moving as the pair moves, and a ringing horizon's oval (its bend at its own distance is F9 of
docs/physics_plan.md). So the composite has no wave and slides no pixel by one, the light in front of the
holes included, and the sky, the Lensed Grid, the stars and the particles do not ripple. Until F6 (10.12.2026)
the sky was slid across the wave's way by the source's shape turned an eighth of a turn, its n-t part, a shear
a wave going along n has none of, 45 degrees from the strain the sheet drew.

The sheet draws the wave as a diagram of space (`sheetWave` in `sheet_glsl.ts`, its twin `sheetWaveAt` in `space_grid.ts`):

- Its height is Wave Lift times h R / 2 where the wave's strain is h, R the shadow's radius: the stretch the wave gives one shadow radius of space across its way, a diagram's height with no value of nature's (`real: 'none'`).
- It draws the transverse strain, -2 h_tt for t across the way the wave goes along the sheet: the pair's quadrupole, long along the line the two stood on when it left; a struck hole's tones, its shape as it left read along the direction from the hole; the merger's table, the strain of its modes along the equator.
- The strain falls as 1 over the distance from its source, the leading term of the field the source's stress sends, 2 G d2I/dt2 / (c^4 r) at the time it left (Lorenz's gauge), which holds down to the source's own size: the orbit of the farther of the two (`pairSource`), or the horizon of the hole that rings (`gravityWaveRadius`, r_s).
- Within the source it is the one at the source's edge, in size and in the time it left: the source's stress lies on its orbit or its horizon, and the leading term of the field a slow shell sends is the same everywhere inside it. So the sheet is whole across the edge, where the shape that stood inside before (the square of the distance, with no law) had none.
- Every wave runs at the world's light (`world.light`).

Changes with it:

- A new wave is drawn on the sheet alone, its strain transverse, 1 over the distance from its source and the one at the edge inside it, and joins `sheetWave`, its twin and the mirror row `sheetWave` of `scripts/mirrors/rows.mjs`.
- `pnpm test` holds it (`scripts/laws/waves.mjs`): the lift times the distance is the same wave met farther out, to 1e-9, for the pair, a struck hole's tones and the merger's table; within the source it is the edge's to 1e-12, and across the edge it steps by under a millionth of itself a billionth of the source either side; the pair's lift is -2 h_tt of its quadrupole worked out by the transverse traceless projector, to 1e-9; through `advance` a struck hole's reach is c_2 S r_s / 4 times R and its source r_s, to 1e-12, and a pair's the quadrupole formula's from the orbit of the farther of the two. The mirror row `sheetWave` holds the GLSL to its twin to 8e-14 in doubles, 6e-5 in the model of a card and 2.4e-5 on the RTX 3070 (`lab.mjs mirrors`).
