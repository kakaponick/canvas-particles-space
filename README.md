# The Universe from Its Equations: Fly It, Bend Its Laws, Script It, Film It

In a browser tab, live. A black hole bends the light behind it, stars explode, galaxies turn, the Sun boils and the Earth
passes below, each by the equations of physics, and any number in them can be moved while the scene runs.

**[Open the scene](https://space.xn--c6t.net/)** in a desktop browser. It starts with a star exploding.

<p><a href="https://space.xn--c6t.net/">
<picture>
  <source type="image/avif" media="(prefers-color-scheme: dark) and (prefers-reduced-motion: no-preference)" srcset="docs/readme/page-dark.avif" />
  <source type="image/avif" media="(prefers-color-scheme: light) and (prefers-reduced-motion: no-preference)" srcset="docs/readme/page-light.avif" />
  <source media="(prefers-color-scheme: dark)" srcset="docs/readme/page-dark.webp" />
  <img src="docs/readme/page-light.webp" width="100%" alt="Lines of code-style labels, each the name of a setting, bend round a black disc: near it they stretch into arcs, and inside the ring they form they stand again, upside down and tiny." />
</picture>
</a>
</p>

The labels are names of the scene's own settings, some 900 of them. The hole passing over them spins at 99% of the
limit, which flattens its shadow on one side. Every ray is followed by [`kerrRay`](src/lib/kerr_trace.ts), the function
the scene's own lens repeats line by line on the graphics card.

## One of each pair is a photograph

Three objects, two pictures of each, one above the other. Click to find out: a photograph opens its telescope's page,
and the other picture opens as a live scene.

<p><a href="https://space.xn--c6t.net/?preset=veil-nebula"
  ><img src="docs/readme/veil-engine.webp" width="33.33%" alt="Render: the Veil Nebula, threads of violet and gold gas" /></a><a href="https://sdo.gsfc.nasa.gov/"
  ><img src="docs/readme/sun-photo.webp" width="33.33%" alt="Photograph: the Sun in extreme ultraviolet, by the Solar Dynamics Observatory" /></a><a href="https://space.xn--c6t.net/?preset=light-echo"
  ><img src="docs/readme/echo-engine.webp" width="33.33%" alt="Render: the light echo round V838 Monocerotis, a red star in a shell of lit dust" /></a><a href="https://esahubble.org/images/heic1520a/"
  ><img src="docs/readme/veil-photo.webp" width="33.33%" alt="Photograph: the Veil Nebula, by the Hubble Space Telescope" /></a><a href="https://space.xn--c6t.net/?preset=sun-ultraviolet"
  ><img src="docs/readme/sun-engine.webp" width="33.33%" alt="Render: the Sun in extreme ultraviolet, with loops at its edge and dark threads on its face" /></a><a href="https://esahubble.org/images/heic0503a/"
  ><img src="docs/readme/echo-photo.webp" width="33.33%" alt="Photograph: the light echo round V838 Monocerotis, by the Hubble Space Telescope" /></a>
</p>

<sub>Photographs, cropped: Veil Nebula, NASA, ESA, Hubble Heritage Team; V838 Monocerotis, NASA, ESA, and The Hubble
Heritage Team (AURA/STScI); both <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. The Sun,
courtesy of NASA/SDO and the AIA, EVE, and HMI science teams.</sub>

## Every picture here is a way in

Click one and the scene opens in that state, running.

<p><a href="https://space.xn--c6t.net/?preset=orbital-sunrise"
  ><img src="docs/readme/orbital-sunrise.webp" width="100%" alt="Orbital Sunrise: the thin blue and orange line of the air, seen from orbit" /></a><a href="https://space.xn--c6t.net/?preset=spiral-galaxy"
  ><img src="docs/readme/spiral-galaxy.webp" width="50%" alt="Spiral Galaxy: blue arms with pink knots round a yellow middle" /></a><a href="https://space.xn--c6t.net/?preset=nile-delta"
  ><img src="docs/readme/nile-delta.webp" width="50%" alt="Nile Delta: the Mediterranean, Egypt and the Red Sea from orbit" /></a><a href="https://space.xn--c6t.net/?preset=supernova-remnant"
  ><img src="docs/readme/supernova-remnant.webp" width="33.33%" alt="Supernova Remnant: a torn ring of pink lace in a grey cloud" /></a><a href="https://space.xn--c6t.net/?preset=pleiades"
  ><img src="docs/readme/pleiades.webp" width="33.33%" alt="Pleiades: blue stars wrapped in combed blue dust" /></a><a href="https://space.xn--c6t.net/?preset=eclipse"
  ><img src="docs/readme/eclipse.webp" width="33.33%" alt="Eclipse: the corona streaming from behind a black Moon" /></a>
</p>

The address is `?preset=` and a name, and **Copy link** in the scene makes one for a setup of your own.

<details>
<summary>All the scenes that come with the page</summary>

| | |
|---|---|
| **Reference** | [Nature](https://space.xn--c6t.net/?preset=nature) · [Schwarzschild](https://space.xn--c6t.net/?preset=schwarzschild) · [Kerr](https://space.xn--c6t.net/?preset=kerr) · [White Hole](https://space.xn--c6t.net/?preset=white-hole) |
| **Matter** | [Accretion Ring](https://space.xn--c6t.net/?preset=accretion-ring) · [Gas Disc](https://space.xn--c6t.net/?preset=gas-disc) · [Tidal Disruption](https://space.xn--c6t.net/?preset=tidal-disruption) · [Star Rosette](https://space.xn--c6t.net/?preset=star-rosette) · [Traced Disc](https://space.xn--c6t.net/?preset=traced-disc) · [Spiral Galaxy](https://space.xn--c6t.net/?preset=spiral-galaxy) · [Globular Cluster](https://space.xn--c6t.net/?preset=globular-cluster) · [Open Cluster](https://space.xn--c6t.net/?preset=open-cluster) · [Pleiades](https://space.xn--c6t.net/?preset=pleiades) |
| **Light** | [Einstein Ring](https://space.xn--c6t.net/?preset=einstein-ring) · [Reflection Nebula](https://space.xn--c6t.net/?preset=reflection-nebula) · [Star Cloud](https://space.xn--c6t.net/?preset=star-cloud) · [Webb Field](https://space.xn--c6t.net/?preset=webb-field) · [Above the Horizon](https://space.xn--c6t.net/?preset=above-the-horizon) · [Inside the Horizon](https://space.xn--c6t.net/?preset=inside-the-horizon) · [Rainbow inside the Horizon](https://space.xn--c6t.net/?preset=rainbow-inside-the-horizon) · [Photon Ring](https://space.xn--c6t.net/?preset=photon-ring) · [Light Front](https://space.xn--c6t.net/?preset=light-front) · [Bent Light](https://space.xn--c6t.net/?preset=bent-light) · [Warp Flight](https://space.xn--c6t.net/?preset=warp-flight) |
| **Space** | [Gravity Well](https://space.xn--c6t.net/?preset=gravity-well) · [Curved Space](https://space.xn--c6t.net/?preset=curved-space) · [Space Lattice](https://space.xn--c6t.net/?preset=space-lattice) · [Spinning Horizon](https://space.xn--c6t.net/?preset=spinning-horizon) · [Hubble Flow](https://space.xn--c6t.net/?preset=hubble-flow) · [Observable Universe](https://space.xn--c6t.net/?preset=observable-universe) |
| **Bodies** | [Magnetar](https://space.xn--c6t.net/?preset=magnetar) · [Pulsar](https://space.xn--c6t.net/?preset=pulsar) · [Earth](https://space.xn--c6t.net/?preset=earth) · [Sun](https://space.xn--c6t.net/?preset=sun) · [Sunspot](https://space.xn--c6t.net/?preset=sunspot) · [Sunspot Field](https://space.xn--c6t.net/?preset=sunspot-field) · [Red Giant](https://space.xn--c6t.net/?preset=red-giant) · [Sun in Ultraviolet](https://space.xn--c6t.net/?preset=sun-ultraviolet) · [Eclipse](https://space.xn--c6t.net/?preset=eclipse) · [Planetary System](https://space.xn--c6t.net/?preset=planetary-system) · [Binary](https://space.xn--c6t.net/?preset=binary) · [Merger](https://space.xn--c6t.net/?preset=merger) · [Supernova](https://space.xn--c6t.net/?preset=supernova) · [Supernova Remnant](https://space.xn--c6t.net/?preset=supernova-remnant) · [Veil Nebula](https://space.xn--c6t.net/?preset=veil-nebula) · [Light Echo](https://space.xn--c6t.net/?preset=light-echo) |
| **Earth** | [Nile Delta](https://space.xn--c6t.net/?preset=nile-delta) · [Pacific Dawn](https://space.xn--c6t.net/?preset=pacific-dawn) · [Orbital Sunrise](https://space.xn--c6t.net/?preset=orbital-sunrise) · [Whole Earth](https://space.xn--c6t.net/?preset=whole-earth) |
| **Show** | [Barrel Roll](https://space.xn--c6t.net/?preset=barrel-roll) |

</details>

## Fly it

| | Mouse | Keys | Touch |
|---|---|---|---|
| Circle the hole | drag | arrows | swipe |
| Zoom | wheel | <kbd>+</kbd> <kbd>−</kbd> | pinch |
| Move the hole | click to anchor it, then drag | <kbd>W</kbd> <kbd>A</kbd> <kbd>S</kbd> <kbd>D</kbd> | drag |
| Go down into it | — | <kbd>G</kbd> | — |
| Find any setting | the field in the bar | <kbd>/</kbd> | the field in the bar |
| Undo | the back side button | <kbd>Ctrl</kbd> <kbd>Z</kbd> | back arrow in the bar |
| Everything else | the … menu of the bar | <kbd>?</kbd> | the … menu of the bar |

## Bend its laws

Where physics gives a number, the slider is marked with it. Many count in multiples of it, so 1 is the real thing, and
nothing holds you there.

| Setting | Nature | Its range | What it moves |
|---|---:|---:|---|
| **Gravity** `gravityStrength` | 1 | −20 to 35 | The pull on matter and stars. Below 0 the hole pushes |
| **Frame Drag** `frameDrag` | 1 | 0 to 5.2 | How hard a spinning hole carries matter round with it |
| **Wobble Pitch** `ringdownPitch` | 1 | 0.01 to 2.57 | How fast a struck hole wobbles as it rings down |
| **Nickel** `supernovaNickel` | 0.07 suns | 0 to 1 | The radioactive metal whose decay lights a supernova |
| **Cosmic Background** `cosmicBackground` | 2.725 K | 0 to 330 000 K | The Big Bang's afterglow, for a camera over the horizon |

The code is held to the same numbers: `pnpm test` checks some 700 statements of physics, each a sentence such as
"A spinning hole's ray comes from the direction the ray followed directly does". What each part of the scene keeps is
written in [docs/scene.md](docs/scene.md).

## Script it

Open the page with `?agent` and the whole scene answers in the console, to you or to an AI agent:

```js
space.help()                                    // every command
space.describe({ category: 'black-hole' })      // its settings: range, unit, default, nature's value
space.set({ gravityStrength: 5 })
space.preset.apply('Schwarzschild')
await space.film.render({ duration: 10 }, { download: 'film.mp4' })
```

An agent that knows only the address reads the rest [from the page itself](public/index.md). In this repository it
also has the `space` MCP server, which checks, previews and renders films ([.mcp.json](.mcp.json)), and a manual, the
[`space-scene`](.claude/skills/space-scene/SKILL.md) skill.

## Film it

A film is a script that plays the scene forward. This one closes in on a black hole and slows time at the end.

```js
film({ preset: 'Schwarzschild', settings: { gridSheet: 0.6, orbitCount: 12 } })
set({ fade: 1 })
shot('arrival', () => {
  caption('A black hole, from a distance')
  to({ fade: 0 }, 2)
  wait(3)
})
shot('approach', () => {
  caption('Event horizon', { at: 'hole', plate: 'auto' })
  to({ cameraZoom: 2.5 }, 6, 'spring')
  slow(0.15, () => { wait(3) })
})
to({ fade: 1 }, 1.5)
```

```bash
pnpm build
node .claude/skills/space-scene/scripts/space.mjs render film.js film.mp4
```

And this is the film the script makes:

<p><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-script.avif" /><img src="docs/readme/film-script.webp" width="100%" alt="The film of the script above: the camera closes in on a black hole on a bent grid, streams of gas wind round it, and time slows down" /></picture></p>

The file is H.264, up to 4K and 240 frames a second, and a film can last an hour.

### Nine films made this way

Click one to play it live on the site. There is no sound: the words are captions, in the language named here.
Whichever you open first can take a minute to start.

<table>
<tr>
<td width="50%" valign="top"><a href="https://space.xn--c6t.net/?film=fourth_dimension"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-fourth_dimension.avif" /><img src="docs/readme/film-fourth_dimension.webp" width="100%" alt="A cube of coloured edges among streaming particles, with the words 3D, a cube" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=fourth_dimension">The Fourth Dimension</a></b><br />7:33,&nbsp;in&nbsp;English<br />Length, width and height are taken. Where would a fourth direction point?</td>
<td width="50%" valign="top"><a href="https://space.xn--c6t.net/?film=fourth_dimension_pop"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-fourth_dimension_pop.avif" /><img src="docs/readme/film-fourth_dimension_pop.webp" width="100%" alt="A funnel of thin blue lines with a white neutron star at its bottom" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=fourth_dimension_pop">The Fourth Dimension, popular science</a></b><br />9:39,&nbsp;in&nbsp;English<br />The same question for a newcomer, in thirteen chapters</td>
</tr>
<tr>
<td width="50%" valign="top"><a href="https://space.xn--c6t.net/?film=engine_tour"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-engine_tour.avif" /><img src="docs/readme/film-engine_tour.webp" width="100%" alt="The Sun passes behind a black hole and closes into a ring of fire" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=engine_tour">A Tour of the Engine</a></b><br />3:11,&nbsp;in&nbsp;Russian<br />Twenty scenes: a star feeding a black hole, an eclipse, two holes merging, a supernova</td>
<td width="50%" valign="top"><a href="https://space.xn--c6t.net/?film=scale"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-scale.avif" /><img src="docs/readme/film-scale.webp" width="100%" alt="The Milky Way shrinks away under a counter of powers of ten" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=scale">Sixty-one Orders</a></b><br />4:10,&nbsp;in&nbsp;Russian<br />Sixty-one powers of ten in one pull back, from the Planck length to the edge of the observable universe</td>
</tr>
</table>

<table>
<tr>
<td width="20%" valign="top"><a href="https://space.xn--c6t.net/?film=it_wakes"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-it_wakes.avif" /><img src="docs/readme/film-it_wakes.webp" width="140" alt="A disc of glowing gas turns round a black hole" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=it_wakes">If It Wakes Up</a></b><br />1:34,&nbsp;in&nbsp;Russian<br />The black hole in the middle of our Galaxy, asleep for now</td>
<td width="20%" valign="top"><a href="https://space.xn--c6t.net/?film=dead_stars"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-dead_stars.avif" /><img src="docs/readme/film-dead_stars.webp" width="140" alt="A blue-white neutron star turns in the loops of its magnetic field" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=dead_stars">What Dead Stars Tap Out</a></b><br />1:55,&nbsp;in&nbsp;Russian<br />A pulsar, from its birth to 716 turns a second</td>
<td width="20%" valign="top"><a href="https://space.xn--c6t.net/?film=sponge"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-sponge.avif" /><img src="docs/readme/film-sponge.webp" width="140" alt="A golden cube is cut into 400 cubes, then 8 000" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=sponge">The Menger Sponge</a></b><br />1:05,&nbsp;in&nbsp;Russian<br />A cube cut without end: no volume left, endless surface</td>
<td width="20%" valign="top"><a href="https://space.xn--c6t.net/?film=flat_galaxy"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-flat_galaxy.avif" /><img src="docs/readme/film-flat_galaxy.webp" width="140" alt="A spiral galaxy turns over to its edge" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=flat_galaxy">Why the Galaxy Is Flat</a></b><br />1:43,&nbsp;in&nbsp;Russian<br />Two equal clouds of particles. Only the one where they collide goes flat</td>
<td width="20%" valign="top"><a href="https://space.xn--c6t.net/?film=tenfold"><picture><source type="image/avif" media="(prefers-reduced-motion: no-preference)" srcset="docs/readme/film-tenfold.avif" /><img src="docs/readme/film-tenfold.webp" width="140" alt="The camera leaves the arms of the Milky Way" /></picture></a><br />
<b><a href="https://space.xn--c6t.net/?film=tenfold">Ten Times Farther Every Three Seconds</a></b><br />1:25,&nbsp;in&nbsp;Russian<br />From the Earth past Andromeda to 65 thousand real galaxies</td>
</tr>
</table>

## Run it here

Node 22.12 or newer and pnpm. Films also need Chrome, Chromium or Edge.

```bash
git clone https://github.com/kakaponick/canvas-particles-space.git
cd canvas-particles-space
pnpm install
pnpm dev
```

`pnpm build` makes the production page in `dist/`, `pnpm preview` serves it, `pnpm lint` and `pnpm test` check it. The
scene needs WebGL2 and has no fallback.

| To change | Start at |
|---|---|
| a law, a body, the light | [docs/scene.md](docs/scene.md), then `src/lib/` |
| how a frame is drawn | [docs/render.md](docs/render.md) |
| a setting | [docs/settings.md](docs/settings.md), `src/lib/simulation_specs.ts` |
| the panels | [docs/ux.md](docs/ux.md), `src/components/` |
| a film | [docs/films.md](docs/films.md), `films/` |
| the moving pictures of this page | [docs/readme/](docs/readme/) |

React draws the panels and never the frame: the scene is WebGL2 alone, in one animation loop.

## License

MIT. The fonts in `public/fonts` are under the SIL Open Font License, its copies beside them. The Earth is drawn from
NASA's maps and the space station crew's photographs: NASA; NASA/JSC, Earth Science and Remote Sensing Unit.
