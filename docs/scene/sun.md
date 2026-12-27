# A star seen near

A star as a body of the scene, at the main hole's place (Sun above 0, `sun`): its face in white light, three lines of the
far ultraviolet, an eclipse (Seen in, `sunSeen`), and by other numbers a giant whose face interferometers have imaged. The
Sun by the defaults. Its three simplifications, each with its facts and its yes, stand at the head of `src/lib/sun.ts`, the
ultraviolet's at the head of `src/lib/sun_corona.ts`.

## One magnetic field carries it all

`laySunField` (`src/lib/sun.ts`) lays a potential field in closed form: buried charges, over a dipole along the axis.
Spots, fibres, loops, holes, plumes and streamers all read it, so a loop stands on its spots in every light.

- **A region is ten charges**: a leading spot, a smaller one at its side, a small trailing spot, wide patches, one patch
  of the wrong sign, which ties its loops into a tangle, and three pores. Fourteen wide weak charges stand for older
  regions' remains.
- **Past the source surface** (Open Field From) the wind draws every line straight out: each charge has its image there, as
  an earthed ball gives one, so the potential is nought on it and the field meets it square.
- **Every random number of a region is taken whether the region stands or not**, so Activity adds regions and moves none.
- **A spot is where the field says**: umbra where the upright part passes 1867 gauss, penumbra to 900 of the whole. A
  region grows by the size of its spots at one field; grown by its field, it would have a time with no umbra.
- **A region has as many lines as flux** (`stands`, `u_sunStands`): of the bundles of lines meant for it, those it has not
  grown to stand anywhere, on the quiet star. Given all at once, a region of a tenth of its flux shone with the light of
  a whole one.

Changes with it: the charge the feet of the lines are drawn from is picked by its place in the region
(`sunLineFragment`); `REGION_PORES` counts the region's last charges, which the face's text tells from the rest. A new
random number taken for a region moves every later one: aim anew the presets (`preset_scenes.ts`), `scripts/gates.mjs` and
the ledger's spot (`docs/frame_cost.md`).

Checked: `scripts/laws/sun.mjs`: the field against its potential's slope, square at the source surface, a line's ends
against the fall of the potential, a spot's penumbra against its umbra (Hathaway 2013). `sunField`'s row of
`scripts/mirrors/rows.mjs` holds its GLSL and TypeScript.

## The face is a closed form of the place on the star

`sunFaceFragment` (`src/lib/sun_glsl.ts`) reads the face afresh at each pixel, from the whole disc to one spot, with no map:
what is finer than a pixel is left at its mean (`shown`).

- **The limb** is Eddington's grey atmosphere: a slant of cosine mu shows the heat at the depth mu, each colour a black
  body's (`calm`).
- **Granules** are the cells of points strewn in space and cut by the surface (`cellsAt`), each born, grown and gone.
  A point's share falls smoothly and ends a unit out, so cells meet in valleys and no search ends short of one.
- **Fibres** are grains smeared one way outward along the field, in strides finer than a grain: longer ones leave ripples
  across them.
- **An edge is softened by at most two fifths of itself**, however many granules a pixel spans; without that end every
  place near the limb counts as part penumbra and the rim goes dark.
- **Above a Granule Size of 5 it is a giant**: a handful of cells, no spots, each colour a picture taken a little deeper
  or higher (Band Spread). The telescope's blur (`sunBeamFragment`, Softness) goes over the finished picture.

Checked: `scripts/laws/sun.mjs`, the limb against the Sun's at 550 nm. The rest by eye, beside photographs
(`scripts/photo_match.mjs`).

## The far ultraviolet and an eclipse draw the gas on the field's lines

`src/lib/sun_corona.ts`. The field is laid into textures on a change (`laidFrom`, `sun_pass.ts`): whether each place's
line runs out (the reach), 16 384 lines followed from their feet, a place a draw (the lines), and the surface in the
wavelength shown (the skin), all by `sunSeed`, `sunActivity`, `sunSpots` and `sunSource`; the skin alone by `sunSeen`,
`sunNetwork`, `sunHoles` and `sunFilaments`.
Each frame draws the lines as ribbons whose light adds, then the picture (`sunFarFragment`).

- **A ribbon needs a way across the picture.** Where a line runs at the camera its light goes out and its neighbours cover
  the place; a thread shorter than some ten of its widths folds over itself into a comb of pixels.
- **A line is closed unless it has got out**: a long loop may run out of places before it comes down.
- **An eclipse's lines are eased high up** (`eased`): at the source surface the field turns to the radial at once where it
  is weakest, and each would show a corner there.
- **The skin runs on to the limb**: a pixel there is the mean of places across the way it spans, each read as fine as
  the short side. A blend to another texture, or a dimming of the skin against the glow past it, shows as a ring.
- **Coronal holes stand where the field runs out**, read at a coarse level, since a texel says yes or no.
- **The colours are the observatory's own tables**, by the light alone; the brightest loops are held at the plate's white.
- **An eclipse's rays widen as they rise** and past two radii are one with their neighbours: single threads there read as
  drawn. A ripple across them stands there instead, by Rays (`sunRays`).
- **An eclipse's light is electrons'** (Baumbach and Allen's fall with height), brought into one picture as many exposures
  laid together are.

Changes with it: a key the skin's text reads joins `laidFrom` (`layFar`), or a frame shows what was laid before.

Checked: by eye and `scripts/photo_match.mjs`, stills beside the observatories' photographs.

Gated: the reach, the skin and the lines are made and laid by the first frame that shows ultraviolet or an eclipse.

## It is handed to the composite as a supernova's layers are

`createSunHand` (`src/lib/sun_pass.ts`) draws the star into two layers of its own, which the composite reads by
`u_supernovaLayers` in `SUPERNOVA_VARIANT`: the composite's samplers are all taken.

- **A supernova, its dust or a neighbour star drawn takes the layers**, and the star is left out of that frame. In a fall
  into the hole it is not drawn. A traced disc and a planet are left out as beside a supernova (supernova.md, "The blast
  lies in two layers").

Gated: `sun` 0: no program, no texture, no pass.

## Its turn counts from its last aiming

- **It turns by Days** (`sunClock`) and Turning (`sunPace`), and its granules live by the Granule Clock and Boiling; a film
  moves the two clocks and holds the paces at 0. The turn Turning adds counts while the star is drawn, and from its last
  aiming (`aimed`: Longitude, Days, Seed), so a preset shows the spot it names whatever the page showed before.
