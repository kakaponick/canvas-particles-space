# A star cluster

A body of the scene at the main hole's place, drawn star by star: a globular cluster by its defaults, an open one or the Pleiades by its knobs. `src/lib/star_cluster.ts` lays a frame's numbers (`layCluster`) and the population (`layPopulation`), `star_cluster_shaders.ts` holds the programs, `star_cluster_pass.ts` draws them. Lengths are in the radius that holds half its stars as they are seen, times in millions of years. The header of `star_cluster.ts` lists its simplifications.

## A star is its rank by brightness

The main thread turns an age, a share of metals, a count and a depth into a population: Kroupa's count of births, Hurley's lifetimes, the measured main sequence, a closed form for each stage past it. It is handed to the card as two tables of 64 points, even in the logarithm of the rank: the light, the heat on the cool side and on the hot side of the diagram, the mass, and King's way out by the share of stars it holds.

- **The vertex shader deals each star from its number**: number 0 is the brightest. What a star is goes by its rank over Stars, so fewer stars at one Depth are a poorer cluster with the same share of giants, not the brightest of the same one; a number keeps its place, but for what Heavy Stars Sink makes of its mass.
- **Every star the cluster was born with has its number**, down to the least that burns hydrogen: Stars counts those down to Depth, `count` all of them (600 000 at most). A frame draws the numbers that can be seen from where the camera is (`seenCount`), so a nearer camera or a longer exposure shows fainter ones.
- **What is too faint to be seen by itself** lies under the stars as King's law along the ray (`CLUSTER_GLOW_GLSL`). A star passes from the glow into a point of its own as its light goes from the least seen to three times that (`shownOf`), and the glow holds the rest by a table (`layFades`), so the light of both is one sum at any distance. With dust the march lays the glow, each piece dimmed by the dust before it alone, and the join none.
- **The table of ways out is fine at both ends** (`shareWithin`, undone by `kingRadius`): even in the cube root of the share alone, the last twentieth of the stars would spread evenly out to the edge.
- **The clumps** take their share of the stars, each clump King's law 0.14 to 0.42 as wide: nine, a third of the share in the first.

Reads: `CLUSTER_COPIES`, the settings taken as they are; the camera's pose through the galaxy's `layGalaxyView`.

Changes with it: a setting the programs read joins `CLUSTER_COPIES`, a row of `CLUSTER_ROWS` and the pass's `send`; one the population is laid from joins `laid` in `layCluster`, its length in `createClusterFrame` one more, or the population is laid anew every frame.

Checked: `scripts/laws/star_cluster.mjs` runs the shader's text in Node and holds the stars against King's law ring by ring, their count at each brightness against Kroupa's and the measured sequence, the horizontal branch against the giants above it, and the size on the screen.

## Its light is the camera's exposure

A star shines by the square of its distance, dimmed and reddened by the dust before it. The exposure is set by the mean of one over that square over all the stars (`clusterNearness`), so the cluster stays as bright on the picture from afar and from within, and one star near by outshines the rest; Exposure Follows 0 holds one exposure. The join puts each colour on the screen's scale by its arc sine (Range).

- **A star is the sky's own telescope**: the programs join `TELESCOPE_GLSL` (scene/sky.md, "The telescope's star") and send what `TELESCOPE_READS` names, so Telescope, Halo, Needles and Spikes draw a cluster's stars and the sky's alike; what sets one star's rays apart from the next's (`starOwn`) comes off the star's own draw. Its quad is as wide as `telescopeReach` says, wider by its faded edge where a ghost's rim ends it, and both programs set `frameAt`, the star's place from the picture's middle, which the ghost is thrown by.
- **The halo goes through the curve**: `starHalo` is sent rescaled by the hyperbolic sine, so Hubble's and Webb's halo reads the same at any Range; the eye's and the ground's change with it.

## Its layer is the bodies'

The stars and the dust are drawn into a light of their own and joined into the bodies' layers, whole under the field's trails or in the two halves the centre parts it into ([bodies.md](bodies.md), "A galaxy and a cluster are parted by what stands at the centre"). So a cluster takes no sampler of the composite's sixteen. Its alpha is the share of the sky's light the bodies' dust lets by (`skyThrough`); the camera falling into the hole reads none. Of a galaxy and a cluster the farther is laid first, and the trails over the last.

Gated: at Brightness 0 `layCluster` returns at once and nothing is drawn; the programs are started by the
first frame that shows a cluster, or by a film's render where a frame of it shows one (`film_programs.ts`),
and the volume of turbulence, 10 MB, by the first with dust in it.

## Its dust is lit by its brightest stars

A share of the dust, by Streaks, lies in thin folded sheets, the rest in soft veils.

- **The veils** are marched in 28 steps; each lamp's light over a step is exact (an arc tangent), so no step shows however near a star it runs. The cloud is read where two steps meet and is even between, for the veils and the sheets alike.
- **The sheets** are the levels of a field of swells alone (`sheetAt`), so they face every way alike: one direction in it, however folded, shows threads from one side and none from another. Each has a thickness, and the dust a half step meets in it is an exact difference (`sheeted`), whole at any slant, so a sheet seen edge-on is a bright band.
- **The threads of a sheet are read where the ray meets its middle**, one place for every step inside it: threads summed over a march's steps average out to a haze. Where the ray runs along the sheet that place comes smoothly to the step's own middle, by a slope the step's length does not change. They are read only where the dust there can show, the pass's dearest reads.
- **The cloud goes by the stars** at 11 km/s, by Clock and Pace (`drift`): what is the cloud's (`inCloud`: the turbulence, the sheets, the threads' own ways) moves whole, what is the stars' (the light, the parting of the threads) stays. It is a chain of thicker and thinner places along its way, winding, its rim torn (`cloudAt`), so there is always some and the cluster is never its middle. Only a longish ball of it is drawn (`cloudSpan`, a simplification at the head of `star_cluster.ts`).
- **The threads run ways of their own** round eight places of the cloud (`aimThreads`), at Clock 0 where the lamps stand, weighed by the square of the lamp's light over the distance squared. They go by with the cloud: tied to the stars, threads between two would be drawn out without end. One that has left comes back at the other end, out of sight, with other threads.
- **Each star bends the threads** as a stream about a ball as wide as the root of its light (`combed`). One frame for the whole cloud draws parallel rays across the picture. A sheet holds two weaves of fine threads a little aslant of each other and one of broader threads under them, each read as fine as a pixel shows.
- **The lamps** are the eight brightest stars, dealt by the same text as the stars, so each stands in its own glow.
- The swells are sines, not a read of the volume: from close by, a volume's cells show in a fold as kinks.

Changes with it: another count of `CLUSTER_LAMPS` also rewrites the dust's fragment shader, which holds each number of the eight as two `vec4` (`near1`, `near2`).
