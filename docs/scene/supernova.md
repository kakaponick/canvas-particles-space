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
- **The hand-over** from the star's face to the fireball is one frame: the ball starts at the star's rim, round, with
  the flash's light still on it (`flown`, `lopsided`, `flash`), and each grows or fades from there.

Reads: the settings and the clock, through `laySupernova`, a stage of `advance`.

Changes with it: a new stage's number is a field of `SupernovaFrame`, sent in a row of `SUPERNOVA_ROWS`.

Checked: `scripts/laws/supernova.mjs`, the hand-over and the clock run both ways.

## The blast follows published solutions, in closed form

A simplification: similarity solutions stand in for the gas's own equations (its three facts and its yes are at the
head of `src/lib/supernova.ts`).

- **The shocks** run by Truelove and McKee (1999, uniform ejecta in even gas), both from one time
  (`supernovaCharacter`); between them the held gas piles up toward the contact.
- **The ejecta fly freely**, v = r / t, so their shape is laid once in speeds and only grows. The reverse shock's time
  at each piece (`metAt`) is when it flares.
- **The photosphere** cools as t^-0.45 (Rabinak and Waxman 2011), stands where hydrogen recombines through the plateau
  (Popov 1993) and runs inward to the middle at its end; then the decays of nickel and cobalt light the clear gas
  (Nadyozhin 1994).
- **The envelope is nearly round and the core is not**: a plateau's light is hardly polarised until it ends (Leonard
  and others 2006), so the lopsided shape comes out as the photosphere runs in.

Checked: `scripts/laws/supernova.mjs`: the forward shock against Sedov and Taylor, the glow against the decay chain;
`metAt` against the shock's place (`scripts/mirrors/rows.mjs`).

## The blast lies in two layers, past its middle and before it

`supernova_pass.ts` draws all into two layers, each light and the share let through: what lies past the blast's
middle, which the composite reads through the holes' lens, and what lies before it, read straight.

- **The star's face and the march** (`supernovaMarchFragment`): the fireball as opaque gas whose surface is found
  within a step, the glow, the haze and a pulsar's wind, 48 steps, 24 once only the haze or a pulsar's wind is left.
- **The shocks' sheets**, thinner than a step: each step takes the sheet's light between its ends whole, so a sheet
  seen along itself is a thread.
- **An old remnant's sheets** are four, one in another, each oxygen's teal with hydrogen's red a little within; what
  shines evenly over the face is held down, as a photograph takes it off with its sky. One thinner than a pixel is
  drawn a pixel wide with the same light, or it breaks into dots.
- **The knots** (`supernova_knots.ts`): a million places in speed, brought once by Newton's steps to the walls and
  threads of noise, and drawn as quads.
- **Gas beside a hole is hardly bent by it**: what lies behind the middle by less than `BESIDE` of its distance from
  it is drawn with the near layer.
- **While the fireball is opaque all of it is the near layer** (`unparted`): at the defaults the picture's ball is little
  wider than the hole's shadow where nature's is a billion holes wide, and the lens would lift the light of its hidden
  side round it as a ring.
- **The flash's colour is held at 12 000 K** (`FLASH_KELVIN`), the breakout and the first days alike: hotter light
  over the orange star reads lilac.
- **What a frame leaves out beside it** (the supernova or Dust Volume drawn): a traced disc and a planet are not drawn,
  and a pair that moves or spins has its echo on straight light, since no variant of the composite holds them together.
  In a fall into the hole neither the supernova nor its dust is drawn.

Changes with it: the composite's variants 32, 34, 36 and 38 (`SUPERNOVA_VARIANT`: alone, with a neutron star, with the
echo, with both).

Checked: by eye, no script, stills beside photographs: Blast Clock 6.4 with Old Ring 1 (SN 1987A), 10.3 (Cassiopeia A),
11.2 with Pulsar Wind 1 (the Crab), 13.6 (the Veil).

Gated: with `dustVolume` 0, `supernova` 0 or no star and no blast draws no pass and lays no map. The first of the two to
draw, the star or the dust, makes the programs and maps of both; a film's render starts the programs whatever its
settings (`startLarge`).

## The flash crosses a shell of dust as a ring

`blast_dust.ts` marches the dust of a lumpy shell round the blast (Dust Shell Size, Dust Shell Depth). Light that
turns at P is seen |P| + |P - E| - |E| after the blast's own, so what is lit at one moment is an ellipsoid; where it
cuts a shell it draws a ring, which opens as the root of the time, comes to the shell's rim and closes over its far
side, as V838 Monocerotis' did.

- **Dust filling all space would show no ring**: every ray would meet the front somewhere.
- **The front is thinner than a step**, so a step holds the glow by its integral (`glowing`). On the line from the
  blast to the camera all dust is struck at one moment, and there it is the glow itself.
- **A lookup of the turbulence is averaged over its step** (`eddies`, the volume's coarser levels). Near the middle a
  ray runs along the shell's radius, and an eddy a step skips is skipped by all pixels as far from the middle: they
  would draw rings like a record's grooves.
- **The dust is thin** (`dims` in `layBlastDust`): a lit cloud's light comes from its whole depth, which is what shows
  its folds. At Dust Dims Behind's end it is an even sheet. A step dims its own light too, as its integral has it, or a
  picture would grow brighter with fewer steps.
- **The dust is there before the flash**, dark: starlight lights it (Dust Starlight) and it dims what lies behind it
  (Dust Dims Behind).

Two simplifications: the light's way is straight, and a grain throws it once, undimmed on its way to it (their three
facts and their yes are at the head of `src/lib/blast_dust.ts`).

Reads: the echo's own numbers (`echoPower`, `echoPowerDecay`, `echoDecay`, `echoSwell`, `echoSwellMin`, `echoFloor`,
`echoReach`), the fronts' pace (`lightCrossTime`, `matterSpeed`), the light's colours (`colorLight`, `colorDust`) and the
sheet's clouds (`dustScale`, `dustThreshold`, `dustEdge`, `dustWarp`, `dustSweep`).

Checked: `scripts/laws/supernova.mjs`, a step's glow; the grooves on a still against the same march of 256
steps, against its 96.

Gated: `dustVolume` 0: no pass.
