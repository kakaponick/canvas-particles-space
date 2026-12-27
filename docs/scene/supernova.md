# A supernova, and the shell of dust its flash lights

The star before the blast, the blast and what it leaves, drawn as they are (Exploding Star, `supernova` above 0), and
the dust a flash lights as clouds in space (Dust Volume, `dustVolume` above 0). Either is drawn without the other. The
flash's own light front and the flat sheet's echo are the blast's: before changing either, read `docs/scene/echo.md`.

## The Blast Clock alone tells what is drawn

`sampleSupernova` (`src/lib/supernova.ts`) works every number of a frame out of the clock and the settings, so one
clock value is one picture, forward, back or scrubbed; the passes keep nothing from the frame before.

- **The star's days run ever faster**: days = pace · rush · (e^(clock / rush) - 1) (`supernovaDays`), since a breakout
  lasts hours and a remnant ten thousand years.
- **The size on the picture is the view's**: the star's radius and a power of the clock (Remnant Size, Remnant
  Growth). Nature's grows a millionfold. Every length within one moment keeps nature's proportion, in the forward
  shock's radius.
- **The blast's matter has one radius**, the forward shock's as it is drawn (`supernovaRun`): the field's sweep, the
  births it reveals, the wave, the dust it clears and the echo's flare take it through `matterRun` (`blast.ts`), and
  Matter Speed is not asked. The shock, not the ejecta's edge, is the front: the gas outside meets it first, while the
  free edge runs behind it and later, in the closed form, out past it, where no gas is. Till the shock is through the star
  the front stands at its face.
- **The hand-over** from the star's face to the fireball is one frame: the ball starts at the star's rim, round, with
  the flash's light still on it (`flown`, `lopsided`, `flash`), and each grows or fades from there. The giant's glow
  fades out before that frame, as the shock comes through (`breakout`).

**All of it is seen by the near camera**, as the field is: a ball of the radius R is drawn 1 / sqrt(1 - (R / f)^2) of R wide, f the focal length. The passes follow the picture's own rays, and the wave bends the sky where a ray grazes the front (`FRONT_MISS_GLSL` of `composite_show.ts`).

Reads: the settings and the clock, through `laySupernova`, a stage of `advance`.

Changes with it: a new stage's number is a field of `SupernovaFrame`, sent in a row of `SUPERNOVA_ROWS`.

Checked: `scripts/laws/supernova.mjs`, the hand-over and the clock run both ways; `scripts/laws/blast.mjs`, the one radius:
the laws of an exploding star.

## The blast follows published solutions, in closed form

A simplification: similarity solutions stand in for the gas's own equations (its three facts and its yes are at the
head of `src/lib/supernova.ts`).

- **The shocks** run by Truelove and McKee (1999, uniform ejecta in even gas), both from one time
  (`supernovaCharacter`); between them the held gas piles up toward the contact.
- **The ejecta fly freely**, v = r / t, so their shape is laid once in speeds and only grows. The reverse shock's time
  at each piece (`metAt`) is when it flares.
- **The photosphere** cools as t^-0.45 (Rabinak and Waxman 2011) to the heat hydrogen recombines at (Popov 1993), which
  iron's lines redden (`kelvin`). It stands in gas of the speed measured, v ~ t^-0.464 (Nugent and others 2006), so its
  own radius, v · t, only grows; late in the plateau the picture's grows only where the view's outgrows t^0.464, which the
  default Remnant Growth does not. At the plateau's end it goes clear where it stands (`depth`), and the decays of nickel
  and cobalt light the clear gas (Nadyozhin 1994).
- **Its light is a black body's over one of 5800 K** (`starLight` of `black_body.ts`, which a neighbour's and a star
  system's faces take too), at the square root of that brightness, the picture's exposure (`hotLight`).
- **The envelope is nearly round and the core is not**: a plateau's light is hardly polarised until it ends (Leonard
  and others 2006), so the lopsided shape comes out over the plateau's second half (`lopsided`).

Checked: `scripts/laws/supernova.mjs`: the forward shock against Sedov and Taylor, the fireball's own radius
(v · t, not the picture's) never falling while it is opaque, the glow against the decay chain; `metAt` against the shock's
place (`scripts/mirrors/rows.mjs`).

## The blast lies in two layers, past its middle and before it

`supernova_pass.ts` lays all into the bodies' layers ([bodies.md](bodies.md)): what lies past the blast's
middle, which the composite reads through a share of the holes' lens, and what lies before it, read straight.

- **The star's face and the march** (`supernovaMarchFragment`): the fireball as opaque gas whose surface is found
  within a step, the glow and a pulsar's wind, 48 steps, 24 once only a pulsar's wind is left.
- **Every part is a body**: what a place holds is told by the place, in the shell's own axes, never by the pixel or the
  ray, so the layers turn as one when the camera goes round. A pattern laid along the line of sight (streaks read off a
  bowl before the eye, a hue read at the ray's nearest point) looks right on a still and slides over the lace at every
  turn. A change to a layer is judged on a film that turns the camera, its frames a few degrees apart side by side.
- **The haze between the shocks** (`supernova_haze.ts`) is a volume laid once a seed, how much gas shines at each place
  and whose hue it has, marched at `THREAD_SHARE` of the picture's size into the old threads' two layers. What a
  photograph shows of it is sheets, a bright wisp where the eye looks along one, round hollows that stay dark. Its hue
  goes from dust-brown to the haze's own colour paled; the wind's bubble takes the colour plain.
- **An old remnant's threads** are a pass of their own (`supernova_threads.ts`), below.
- **The knots, drawn as lace** (`supernova_knots.ts`): a texel is a needle the shock drew out along the radius, a stretch
  of a thread that runs along a crest, a blot of mist, a needle of a sheaf a lopsided blast threw out
  (`supernovaLopsided` over 0.55, in full at 1), or a bead of the old ring. Crests are where the walls of the bubbles in
  the ejecta cut the shell the reverse shock has just met.
- **What is lit is a thin shell**: a needle fades within a tenth or two of the remnant's age, as Cassiopeia A's knots do,
  and its colours stand in order across the shell: the shock's own light at the inner edge, oxygen's, then sulphur's at
  the tips. Needles that shine longer fill a wide even belt.
- **The widest walls are one wall**, along the plane the ejecta lie about (`POLE`, `LEVEL`) and bent by its noise: from
  near its poles, where the preset looks from, a thin torn ring round a dark middle. The two finer kinds are the arcs
  within it.
- **A needle alone reads as confetti**: its light falls off where few stand (`beside`) and gathers in tufts with dark
  between.
- **A pulsar's wind** (`supernovaWind`; `flownTo`, "deep") sweeps the gas it has overtaken into a shell round its
  bubble, where a wall that leaned with the speed folds onto one thread. Flames hang inward, but those in the shell's
  outer skin blow outward, longer; gas neither a shock nor the wind has met has none.
- **The wind's light** tears the atoms by layers: oxygen's lines toward the pulsar, sulphur's behind them, hydrogen's
  outside. It fades over the shocked gas beyond the shell, so that the cage has no hard edge. The bubble shines in the
  haze's colour.
- **Whose eye** (`supernovaFilter`) is laid in `laySupernova`: a filter puts its colours in the stead of the four colour
  settings, and no shader knows of it.
- **The lens gives the far layer its share of the sky's bend** (`bentShare`): gas d behind a hole seen from D strays only
  d / (D + d) as far, so its Einstein ring's square is that share of the sky's. One depth stands for the layer: 0.8 of
  the way out to the contact between the ejecta and the swept gas, or the dust shell's radius where only the dust is
  drawn. A simplification: its three facts and its yes are over `bentShare`.
- **Gas beside a hole is hardly bent by it**: the march's gas and the lace that lie behind the middle by less than
  `BESIDE` of their distance from it are drawn with the near layer. The haze and an old shock's threads part at the ray's nearest
  point.
- **While the fireball is opaque all of it is the near layer** (`unparted`): at the defaults the picture's ball is little
  wider than the hole's shadow where nature's is a billion holes wide, and the lens would lift the light of its hidden
  side round it as a ring.
- **The flash's colour is held at 12 000 K** (`FLASH_KELVIN`), the breakout and the first days alike: hotter light
  over the orange star reads lilac.
- **What a frame leaves out beside it** (the supernova or Dust Volume drawn, or any other body of those layers): a traced disc and a
  planet are not drawn, and a pair that moves or spins has its echo on straight light, since no variant of the composite holds them
  together.
  In a fall into the hole neither the supernova nor its dust is drawn.

Changes with it: the composite's variants 32, 34, 36 and 38 (`SUPERNOVA_VARIANT`: alone, with a neutron star, with the
echo, with both).

Checked: `scripts/laws/supernova.mjs`, the far layer's bend against a ray followed directly; `scripts/photo_match.mjs`
and by eye, the Supernova Remnant preset beside Webb's Cassiopeia A and the Crab of the `space-scene` skill's
`knobs/supernova.md` beside Hubble's; by eye alone, Blast Clock 6.4 with Old Ring 1 (SN 1987A).

Gated: with `dustVolume` 0, `supernova` 0 or no star and no blast draws no pass and lays no map. The first of the two to
draw, the star or the dust, hands the driver the programs of both; the haze's volume, the old shock's waves and the
dust's volumes wait for the first frame that draws them (`PARTS`, `supernova_pass.ts`); a film's render starts
each part's programs where a frame of it shows one (`film_programs.ts`).

**On the page a blast comes in one frame**, its gas, its haze and its sky together: the page shows it once the driver has
the programs that frame draws (`supernovaReady`) and the composite's variant for it, which is started with them
(`bodiesDue` in `particle_renderer.ts`). A part a later moment of the clock turns on is left out until it is ready.

## An old shock is ribbons, and a net of cooled gas behind them

`supernova_threads.ts` marches the ray past the forward shock's folded front and adds its light to the two layers, while
the shock is old (`u_snShock_aged`). What the Veil's photographs show, and what holds it here:

- **A thread is a fold of a thin sheet**: light goes as the ray's length in it, so where the ray turns along the sheet it
  shines as a line. Between two steps the depth under the front is two arcs, known by their ends and slopes, and an
  arc's light through a thin sheet has a closed form (`sheetStep`). A thread is as fine as the sheet at any step length,
  down to a pixel; a thinner sheet is drawn a pixel wide with its own light, or it breaks into dots.
- **The front draws ribbons and cannot draw a loop**: at the limb it is seen at some 14 degrees, so whatever lies on it is
  squeezed four times one way. It is three sheets, one that ran ahead through thin gas, faint, and two bright ones.
- **The loops, cells and arcs are the net** (Net Mesh, Net Depth, Net Light): a film folded as much one way as any
  other, where the waves pass one height, in a thin layer behind the front, where nature's gas has cooled and crumpled.
- **The net is torn at several sizes**: crumpled again at a third of its mesh, by patches, its light broken along each
  thread (`runs`), torn finer still, and gathered in bunches with dark between (`bunched`). Of one size and evenly lit its
  loops read as worms, evenly spread as moss.
- **A mesh under some 15 of the picture's pixels across is not drawn**, and it is whole from 35 (`shown`): a remnant seen
  whole has the ribbons alone, or it is strewn with sand.
- **Colour stands in clumps in the net, in the ribbons by patches and across a thread**: oxygen's light at the front,
  hydrogen's behind it, sulphur's behind that (Cooling Depth). A shift of the lines as wide as a thread reads as a
  prism's fringe.
- **A photograph's own part**: what shines evenly over the face goes with the sky (Sheet Veil), the brightest is held
  down with its hue mostly kept, and oxygen's spills into the other plates, so a ribbon's middle is white (Photo Stretch).

How the march keeps a thread whole:

- **The waves hold their slope beside their value** (`threadWavesFragment`): the slope of a value read between texels
  jumps at each texel, and every jump shows as a kink in a thread. The broad waves' texels lie wide enough apart to be
  seen as facets, a comb of straight lines, so a second volume holds how the value bends between them.
- **A step reads what the next one may come to** (`soon`), or a sheet clear of both its ends is lost and the front shows
  in stripes. It is no longer than a third of the net's mesh, whatever the ripples' own, or the net falls between two.
- **All rays stand at the same depths** (`stride`): from first places of their own, the waves' rounding shifts a fold from
  pixel to pixel and its edge is fur.
- **A ray leaps to the next light** by how far each sheet's light is, how fast the ray nears it and how sharply the waves
  can bend (`BEND`); bounded by their usual slope it cuts light off in hard edges.
- **A factor that follows the front's height** (`lifts`, `much`) brings its derivative into the slope (`lifting`, `more`),
  or the threads kink.
- **The pass is drawn at a share of the picture's size** (`THREAD_SHARE`) and laid over the march's layers by a spline that
  keeps a thread as narrow as it was drawn.

A simplification: surfaces laid by noise, and zones of set depths, stand in for the gas's own equations (its three facts
and its yes are at the head of `src/lib/supernova_threads.ts`).

Reads: the shock's numbers and shape (`SUPERNOVA_ROWS`), its own settings (`THREAD_ROWS`), the turbulence's volume.

Changes with it: a new setting is a key of `SUPERNOVA_LOOK`, a field of `THREAD_ROWS`, its `put4` in `drawThreads` and its
scene in `scripts/gates.mjs`, from near if it moves the net.

Checked: `scripts/laws/supernova.mjs`, a thread's light against the ray's length in the sheet and the lines' order;
`scripts/photo_match.mjs`, the Veil Nebula preset beside Hubble's Veil (2015).

Gated: the shock young or Shock Light 0: no pass; Net Light 0: no net read. A step that holds no sheet's light works none
out.

## The flash crosses a shell of dust as a ring

`blast_dust.ts` marches the dust of a shell round the blast (Dust Shell Size, Dust Shell Depth). Light that turns at P is
seen |P| + |P - E| - |E| after the blast's own, so what is lit at one moment is an ellipsoid; where it cuts a shell it
draws a ring, which opens as the root of the time, comes to the shell's rim and closes over its far side, as V838
Monocerotis' did.

- **Dust filling all space would show no ring**: every ray would meet the front somewhere.
- **A ray from the camera meets the front once** (`turnsAt`), so the march has three parts: the dust the flash has left,
  the layer it lights, which takes over half of the steps, and the dark dust past it. A short flash (Echo Afterglow) shows
  the dust as a cut through it, down to its threads; a long one as a thick, soft layer.
- **Echo Brightness is the flash's light as a whole**: a shorter one lights a thinner layer that much brighter, while light
  runs less than a quarter of Dust Shell Size in one Echo Afterglow; past that a longer flash adds light.
- **A step holds the glow by its integral** (`glowing`). On the line from the blast to the camera all dust is struck at
  one moment, and there it is the glow itself.
- **The light reaches a grain through the dust before it**, red before blue, by a volume of how much lies between the star
  and each place: a hollow's lip is lit and what stands behind it is dimmer.
- **The light thins as one over the square of the way** from the blast, a step's by its mean along the ray (`fallen`), so
  nothing softens it near the star; where a pixel holds the star, by the pixel's mean. Echo Dims Over is the distance, in
  short sides, at which it is what Echo Brightness says. The sheet's echo keeps another law, `1 / (1 + r / reach)`.
- **The star left behind lights the dust too** (Core Lights Dust, in Ember Color), by the same law: red
  close in, over the flash's cream, which is what turns the near lips orange. It lights steadily, and only what the flash has
  reached, through the dust the blast's matter has not cleared since; the flash ran ahead of that matter, so all the dust
  dims it. The star's own point and cross, as bright as it lights the dust, are the composite's (`BLAST_GLARE_MAIN`); the
  exploding star puts them out.
- **The dust is there before the flash**, dark: starlight lights it (Dust Starlight) and it dims what lies behind it
  (Dust Dims Behind), each step its own light too.

Two simplifications: the light's way is straight, and a grain throws it once (the three facts of each and their yes are at
the head of `src/lib/blast_dust.ts`).

Reads: the echo's own numbers (`echoPower`, `echoPowerDecay`, `echoDecay`, `echoSwell`, `echoSwellMin`, `echoFloor`,
`echoReach`, `echoTintEase`), the fronts' pace (`lightCrossTime`, `matterSpeed`), the light's colours (`colorLight`,
`colorDust`, `colorEmber`), the march's own `dustShell`, `dustDims`, `dustStarlight`, `dustForward`, `dustCore`, `dustHaze`,
`dustSweep`, and the volumes of the next section.

Checked: `scripts/laws/supernova.mjs`, a step's glow, its light's fall and the front's place.

## The dust is a stirred scalar, laid once

Gas that swirls draws every clump of dust out into thin sheets; a flash cuts them into threads. So the dust is one noise,
its folds of every size and the finer the fainter, read where each grain stood before it was stirred, and the shape is laid
into volumes the march reads.

| Volume | Holds | Laid |
|---|---|---|
| `dustMap`, 128 a side | the way back from each place through three flows, one after another, each of eddies of four sizes | once |
| `dustCloud`, 288 | how much dust: shell, hollows, lips, folds, in half floats | when a key of `CLOUD_KEYS` moves |
| `dustShade`, 128 | how much of it lies between the star and the place; how far the eddies carried it | after the cloud |

- **No size of fold is laid by itself.** Bands, threads or grain of one size, laid over the rest, stand out at once: as the
  stripes of an agate, or as fur. A finer fold is the next octave of the one noise, at that octave's strength (`foldsAt`, and
  in the march the same noise three octaves on); a look that lacks threads takes longer folds (Dust Drawn Out).
- **The widest folds hold the look**: shells nested round the star, each a third of the way about (`arcs`), over which the
  finer ones lie. The small eddies are slower for their size, so a fold is drawn out long before it is crumpled, and away from
  a lip all are calmer.
- **A crease of the noise is a bright thread**: where two flows press on one another the dust is thin and dense. The other
  sign draws a dark outline round every fold.
- **The hollows are round and their lips sharp** (Dust Hollows): one the star stands near the rim of, the star's own by
  Dust Shell Depth, and smaller ones opening into them, with one torn clump the wind has left. What the wind drove before it is
  piled up at the lip, here thick and there hardly at all, and there the stirring is strongest. An edge is never thinner than
  two texels of the cloud: thinner, it is read as a string of beads.
- **The stirring is read through a cubic spline** (`stirredAt`): the card's straight lines between texels, drawn out with
  the folds, stand over the dust as even stripes, and an edge cut from them runs straight.
- **A volume's coarser levels are the dust averaged over a step**: near the middle a ray runs along the shell's radius, and
  a fold a step skips is skipped by all pixels as far from the middle, which draws rings like a record's grooves.
- **The stirring's map is laid a few slices a frame** (`STIRRED_A_FRAME`), the dust left out meanwhile and counted among
  what the page waits for; a frame drawn whole lays it at once, the same bytes.
- **A key of the cloud on a film's track lays it anew each frame**, some milliseconds; the clock, the camera and the
  light lay nothing.

A simplification, its three facts and its yes at the head of `src/lib/blast_dust.ts`: the shape is a closed form in the
stead of the gas's equations.

Reads: `dustShellDepth`, `dustHollows`, `dustScale` over `dustShell`, `dustThreshold`, `dustEdge`, `dustWarp`,
`dustThreads`, `dustContrast`, `dustRoughness`, `dustSeed`.

Changes with it: a number the cloud is laid from joins `CLOUD_ROWS` (`blast_dust.ts`) and `CLOUD_KEYS` (`supernova_pass.ts`), and
is sent in `layDust`, to the shade's program too where `SHAPED_GLSL` reads it.

Checked: `scripts/photo_match.mjs` and by eye beside Hubble's V838 Monocerotis, the preset Light Echo.

Gated: `dustVolume` 0: no pass and no volume.
