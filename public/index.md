# The Universe from Its Equations: Fly It, Bend Its Laws, Script It, Film It

A WebGL2 scene that runs in the browser: particles fly through space, a black hole pulls them in and bends the light behind it (shadow, photon ring, Einstein ring), with orbiting stars, a second black hole and gravitational waves, supernovas, nebulas, galaxies, the Sun and the Earth, grids that show curved space, and a camera that zooms. Everything is computed in the visitor's browser. This server only sends files, so there is no HTTP API to call.

## For AI agents

Open the page in a browser you control, with `?agent` in the address:

    https://space.xn--c6t.net/?agent

The page then has `window.space`, and everything is done by running JavaScript in it:

- `space.help()` lists every command.
- `space.describe()` lists every setting with its range, unit, default and meaning, and nature's value where a law gives one; `space.describe({ category: 'black-hole', fields: ['key', 'unit', 'real', 'default'] })` gives one part of the list, a few hundred tokens of it.
- `space.set({ gravityStrength: 5 })`, `space.reset()` and `space.preset.apply('Schwarzschild')` change the scene. `space.preset.list()` gives the presets, and `?preset=<id>` in the address opens one, for a person too: https://space.xn--c6t.net/?preset=nile-delta
- `space.measure()` is the scene's state in numbers, for checking a law without reading pixels: the black hole's radius and the speed of light in pixels, what the scene's lengths and seconds are in kilometers and seconds of life at the hole's mass in suns (`blackHoleMass`), the pair of black holes, a pulsar's radio beams and their light at the camera, each orbiting star's orbit, and how many particles are in flight, in orbit and of each other kind, with their distances from the hole and the angular momentum of the matter in orbit.
- `space.film.guide()` is the first page of the format of a film, and names its topics (`space.film.guide('tracks')`; `'all'` is the whole of it): the scene as an mp4 on a timeline. Every setting moves along keyframes, a supernova, a ringing horizon and a title play on clocks the film moves, time slows or stops, and captions lie over the picture. `space.film.check(film)` answers with the timeline it understood. A film is one JSON object, or a script: JavaScript text that plays the film forward (`wait`, `to`, `shot`, `caption`), given as a string wherever a film is taken; `space.film.script(text)` returns the JSON it writes.

With no browser of your own, write the calls for the person you work for: they open that address and paste them into the browser's console.

Calls return plain JSON, and a wrong name fails with the closest ones. No key and no sign-in. What you change stays in that browser: other visitors never see it.

The scene needs WebGL2; a film also needs WebCodecs (Chrome or Edge).

## Render a film

In the page it is one call, and everything but `duration` is optional:

    await space.film.render({ duration: 10 }, { download: 'film.mp4' })

The film is put together in the page's memory and saved through the browser's download, so this suits a short film, and an automated browser has to allow downloads.

With a terminal, render on your own machine: it is faster and the file is written straight to the disk. It needs Node 22+, pnpm and Chrome, Chromium or Edge:

    git clone https://github.com/kakaponick/canvas-particles-space.git
    cd canvas-particles-space && pnpm install && pnpm build
    node .claude/skills/space-scene/scripts/space.mjs render film.json out.mp4

`film.json` holds the same object as the call above, and a script in a `.js` file is taken in its place; `space.mjs guide` prints a page of the format and names its topics, the script language among them.

The repository also has a manual for agents and the same tools as an MCP server: https://github.com/kakaponick/canvas-particles-space
