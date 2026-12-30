# A star seen near

A face a body of the star system's list wears (Face, `sun`; [star_system.md](star_system.md)): a star in white light or in three
lines of the far ultraviolet (Seen in, `sunSeen`), with the white corona once a body covers it, and by other numbers a giant whose
face interferometers have imaged. The Sun by the defaults. Where it stands, its size, its mass, its heat and its Light are its
row's; the look is the scene's, one for every body with the face. Its simplifications, each with its facts and its yes, stand at
the heads of `src/lib/sun.ts` and `src/lib/sun_corona.ts`.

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

`sunFaceFragment` (`src/lib/sun_glsl.ts`) reads the face afresh at each pixel, from a point of a few pixels to one spot, with no
map: what is finer than a pixel is left at its mean (`shown`). So one take goes from the star far off to its granules.

- **The limb** is Eddington's grey atmosphere: a slant of cosine mu shows the heat at the depth mu, each colour a black
  body's (`calm`), as bright by the row's Temperature and as shifted as any star's of the list.
- **Granules** are the cells of points strewn in space and cut by the surface (`cellsAt`), each born, grown and gone.
  A point's share falls smoothly and ends a unit out, so cells meet in valleys and no search ends short of one.
- **Fibres** are grains smeared one way outward along the field, in strides finer than a grain: longer ones leave ripples
  across them.
- **A spot moves by the granules' clock** (`SPOT_MOTION` of `sun.ts`, times Spot Flow): grains in toward the umbra over the inner
  part of the fringe and out over the rest, clouds of light out along the fibres, dots that come and go. The field stands, and so
  does the outline.
- **What is carried is noise in two generations**, each unseen as it is born and as it goes (`kinAt`): one pattern carried on would
  be sheared to nothing.
- **The clouds are a swell in the smear**, a clock to a grain. They chop the fibres where the swell is strong or its clock changes
  along one.
- **Round a spot runs the moat** (`moatAt`), by the spots' own field, since a patch without a spot has none: it bears the granules
  out and, faster, the magnetic elements the spot sheds, bright points in the lanes.
- **The moat's granules are two strewings on moving ground**, one going as the other comes (`strew`), their borders bent where the
  ground came from: bent where they stand, the lanes hold the granules to their places.
- **An edge is softened by at most two fifths of itself**, however many granules a pixel spans; without that end every
  place near the limb counts as part penumbra and the rim goes dark.
- **Above a Granule Size of 5 it is a giant**: a handful of cells, no spots, each colour a picture taken a little deeper
  or higher (Band Spread). The telescope's blur (`sunBeamFragment`, Softness) goes over the finished picture.

Checked: `scripts/laws/sun.mjs`, the limb against the Sun's at 550 nm. A spot's motion by the shift along the radius between two
frames a second apart, which turns from in to out across the fringe and stays out
over the moat. The rest by eye, beside photographs
(`scripts/photo_match.mjs`).

## The field itself is drawn over the white face

`sunFieldLines` above 0: the field's lines as strands of a kind of their own (`FIELD_LINES` of `sun_pass.ts`), over the face put down by Field Backdrop.

- **The lines stand by flux**: a charge takes its share of them by its strength, and each foot lies where that charge's own flux
  through the surface puts it (`sunLineFragment`), so they crowd where the field is strong.
- **They share the lines' textures with the gas's**, laid anew as one takes the other's place: the two are never on one frame, since the
  corona shows once the face is covered.
- **They have no corners**: the step is shorter where a line bends (`followed`), some 7 degrees a place at most but where the
  field all but vanishes, and the ribbon is a cubic through the places (`bentAt`), all its corners given to the part the line takes.
- **Waves run up them by the cutoff's law** (`SPOT_WAVES`): 3 minutes on an upright line, longer by the cosine of its lean; 13 km/s
  up to 2 000 km, sound's 107 km/s over that. A line's two feet both send them.
- **They meet** (`wavesMet`): a foot takes the sum of what the sources under its neighbourhood send, each as late as it is far, so
  crests cross and some feet stay dark. A source's train lasts some ten minutes and the next has a phase of its own: with no such end
  the lines' unequal periods would wind the pattern ever finer.
- **They turn back** (`waveUp`, Wave Reflection) where the gas grows hot at once, by the two speeds (`TURNED_BACK`): under that height the light
  beats in place, dark a quarter of a wave below it. The fragment works a wave out by the way up its line, as one is shorter than the
  way between two of the line's points.
- **The lines swing** (`LINE_SWING`, Line Sway) as loops of the corona do at all times: 170 km, 1.08 s for each 1 000 km of length.
- **The hues are the field's way** (`FIELD_OUT`, `FIELD_IN`), those of Polarity, which tints the face by the upright field and
  leaves its light and dark alone.

Changes with it: a hue or the backdrop's default is judged by the contrast of the lines with what they lie on, 3 to 1 at the middle one.

Checked: by eye, stills with the lines and with next to none compared for that contrast.

## The far ultraviolet and the white corona draw the gas on the field's lines

`src/lib/sun_corona.ts`. The field is laid into textures on a change (`laidFrom`, `sun_pass.ts`): whether each place's
line runs out (the reach), 16 384 lines followed from their feet, a place a draw (the lines), and the surface in the
wavelength shown (the skin), all by `sunSeed`, `sunActivity`, `sunSpots` and `sunSource`; the skin alone by `sunSeen`,
`sunHoles` and `sunFilaments`.
Each frame draws the lines as ribbons whose light adds (`drawStrands`), then the picture (`sunFarFragment`).

- **The skin is laid once and moves all the same** (`skinNow`, `skinAt`): the cube keeps apart what stands for hours, two patterns of
  threads and the bright points. A pixel reads two generations of threads, half a life apart, each borne along the field from its birth
  to its end, and each a new turn between the two patterns, a little over a right angle from the last: opposite ones would undo each
  other and the skin would go blank for a moment. A generation is shifted as one piece: a shift that follows the threads' way tears where they turn.
- **What sets a place's clock or its flow is read off the noise's coarse levels**: a step of a fine one parts two neighbours by half a
  life along a straight edge.
- **Flashes** (`sparksAt`, Flashes) stand a chance to a cube of space the surface cuts, so a pixel asks one cube alone; `deep` of
  `SKIN_MOTION` holds them to a hundred a second on the whole Sun.
- **A bundle of loops fills, shines, drains and is heated again** (`LOOP_MOTION`): lit from its feet up, dark first at its top. Waves of
  sound run up it from both feet (Loop Waves).
- **Prominences lie where the field turns from out to in** at the height they are held at (`laySpines`, `heldField`), and so do the
  skin's dark channels. Chance picks which such line and how long. A body is short threads, each across the spine by a third of a right angle,
  to the right in the north and to the left in the south; long ones along it read as scratches.
- **A ribbon needs a way across the picture.** Where a line runs at the camera its light goes out and its neighbours cover
  the place; a thread shorter than some ten of its widths folds over itself into a comb of pixels.
- **A line is closed unless it has got out**: a long loop may run out of places before it comes down.
- **The white corona's lines are eased high up** (`eased`): at the source surface the field turns to the radial at once where it
  is weakest, and each would show a corner there.
- **The skin runs on to the limb**: a pixel there is the mean of places across the way it spans, each read as fine as
  the short side. A blend to another texture, or a dimming of the skin against the glow past it, shows as a ring.
- **Coronal holes stand where the field runs out**, read at a coarse level, since a texel says yes or no.
- **The colours are the observatory's own tables**, by the light alone; the brightest loops are held at the plate's white.
- **The white corona's rays widen as they rise** and past two radii are one with their neighbours: single threads there read as
  drawn. A ripple across them stands there instead, by Rays (`sunRays`).
- **The white corona's light is electrons'** (Baumbach and Allen's fall with height), brought into one picture as many exposures
  laid together are.

Changes with it: a key the skin's text reads joins `laidFrom` (`layFar`), or a frame shows what was laid before.

Checked: `scripts/laws/sun.mjs`, "A star's prominences lie along the lines where its field turns from out to in"; the mirror row
`heldField`. The rest by eye and `scripts/photo_match.mjs`, stills beside the observatories' photographs, and what moves by a row of
frames of one place.

Gated: the reach, the skin and the lines are made and laid by the first frame that shows ultraviolet or the white corona.

## Its rays are the camera's own

The face, the ultraviolet's skin and the glow are drawn on the lattice of the star's body ([system_light.md](system_light.md)), whose
pixels hold the camera's ray as the holes bend it. So a camera near the surface sees less than half of the star and its limb as a
horizon, and one behind a hole sees it drawn out into a ring.

- **With gas round it the lattice is a flat disc across the star's middle**, `swell` of its radii wide (`u_bodyBentRoom_flat`):
  beside a hole a ray bends within a ball that size, and only where it passes the middle tells how far off. A shape that keeps the
  ball tears the second image.
- **The strands are drawn as the camera sees the star with no hole near**, in its perspective, into a layer of their own. A ray reads
  that layer where it would be with no hole (`strandsAt`).
- **A star before the holes whose gas the camera's plane cuts is drawn by straight rays** (`straight`); one behind them is drawn no
  wider than there is room for (`room`), and its gas fades to nothing at the lattice's edge.
- **Softness blurs the star alone**: it is drawn into a plate, and the blurred plate laid at its turn among the bodies.

Checked: `scripts/laws/sun.mjs`, "A ray past a near star reads its loops where the camera sees them"; stills beside a hole, before it,
behind it and on the line through it, and from low over the surface.

## The corona shows once a body covers the face

In white light the corona is a millionth of the face's light. `coronaShown` brings it up as the last half per cent of the face goes
behind nearer bodies, counted by their discs (`bare`, laid by `layCovers` of `system_light.ts`). So a moon of the list makes an
eclipse, and the corona, the red line of the chromosphere and the prominences show where the moon's edge falls short of them. It is the
face's own light, scattered, so it is shifted as the face is (`v_seen`), by the camera's motion too.

Checked: `scripts/laws/sun.mjs`, "A body of the list that covers a near star's face lays its white corona bare"; the mirror row
`discsOver`.

## How it lies among the bodies

At its turn among the list's bodies, the farthest first (`sun_pass.ts`, called by `system_pass.ts`): [bodies.md](bodies.md), "The list's
bodies carry their own gas".

Changes with it: a program of its own that is drawn on the lattice joins `ON_LATTICE`, and reads none of the units the bodies' rays
are read from (`faceUniforms`).

Gated: with no body of the list wearing the face no program, no texture, no pass; while the white corona is hidden its lines are not
laid.

## Its turn counts from its last aiming

- **It turns by Days** (`sunClock`) and Turning (`sunPace`), and its granules and spots live by the Granule Clock and Time Speed; a film
  moves the two clocks and holds the paces at 0. The turn Turning adds counts while the star is drawn, and from its last
  aiming (`aimed`: Longitude, Days, Seed), so a preset shows the spot it names whatever the page showed before.
- **It is aimed in the scene's axes** (`laySunAxes`), so the place named faces the camera at rest and a camera that circles sees the
  other side. A second star with the face is turned on from there by a way of its own, so the two are no twins.
