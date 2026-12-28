# Two galaxies that meet

A body of the scene with the middle of both at the main hole's place: the Milky Way and Andromeda from today until they are one, star by star. `src/lib/galaxies_meet.ts` lays the way of the two and a frame's numbers (`layWay`, `layMeeting`), `galaxies_meet_shaders.ts` holds the programs, `galaxies_meet_pass.ts` steps and draws the stars. Lengths are kiloparsecs, times millions of years from today, x, y and z the Milky Way's own. The header of `galaxies_meet.ts` lists its measured numbers and its simplifications.

## The way of the two is laid once, the stars are stepped along it

- **The way** is two middles that fall by each other's halo, bulge and disc, braked by Chandrasekhar's friction: 5 000 steps of 2 million years on the main thread, some milliseconds, laid anew as Sideways or Mass moves. Nothing in it is fitted to the date they meet at.
- **A star** is a texel of two layers, its place and its speed half a step on. The card moves each by one leapfrog step in the pull of both (`pullOf`); it feels no other star.
- **A middle is no body in free fall**: friction slows it, and the pulls of two unlike galaxies do not even out. What is over the other's pull there goes to its own stars too (`meetBrakeA`, `meetBrakeB`), out to `TAKEN` kiloparsecs, or they are left behind.
- **As the two become one** (`one`, the way's last number, from their second fall together on) a disc's mass is rounded into a ball: a disc's pull left turning in the heap would keep a flat galaxy in it.

The stars at a clock are what the steps from today make of them, so nothing of them is saved with a copy of the scene. A clock that goes back begins them anew.

Checked: `scripts/laws/galaxies_meet.mjs`: the passage, its distance and the merger against van der Marel and others (2012), the pull against energy; the mirror row `roundPull`.

## Its light is a crowd's

- **A star's light is told over the sky it covers**, so neither their count, nor the distance, nor the zoom changes how bright a galaxy is. A spot is as wide as the crowd it stands for, and no narrower than a pixel.
- **The arms are the wave of galaxy.ts**, two of them, a weight on the light of the young where they go round in their disc (`held`): what has been torn out of it shows its own path alone.
- **The curve keeps the colour** (Lupton's) below half of white: each colour by itself, the whole disc turns grey.
- Where a hole stands at the centre they lie behind it whole.

Changes with it: a setting the programs read joins `MEETING_COPIES`, a row of `MEET_ROWS` and the pass's `sendLook`; one the way is laid by, `layWay` and what `advance` compares.

Gated: at Brightness 0 `layMeeting` returns after its clock and the pass draws nothing; its textures are made by the first frame that shows them, 26 MB at the defaults.
