# Presets, fonts, sizes, caption places

- Simulation presets: the reference ones, `Default`, `Nature`, `Schwarzschild`, `Kerr`, `White Hole`, and
  the scene presets below; preset.list() on the page names them all with a line each and what each sets, and
  the reference ones are defined in `src/store/preset_store.ts`.
  `Default` is the store's defaults. `Nature` is made from the specs: every slider whose real value describe
  gives as a number stands at it, and everything else as in `Default`, so it keeps the stand-ins and the
  picture's own measures (`.claude/skills/space-scene/scripts/audit.mjs` run with --nature lists what it changes
  and the stand-ins that still draw in it). `Schwarzschild` is `Nature` with `blackHoleSpin` 0, and `Kerr` `Nature` with
  `blackHoleSpin` 0.99 seen side-on (`spinTilt` 80, `spinAxis` 0). Their lens sees the hole from the scene's
  camera, as every lens does, and Follow Spin takes the ring's
  bright side from the spin, so `ringSide` does nothing. `White Hole` is `Schwarzschild` with `whiteHole` 1 (the shadow lit
  as its surface, `whiteHoleColor` its light), `gridHorizon` 0.8 with 12 `gridHorizonCells`, `gridSky` 0.5 (the
  sky's grid, bent round it), the field off and the outflow of black-hole.md, "A white hole" (`flowC`).
- Scene presets, twenty-five more, each `Default` with one thing of the engine set up over it and the hole
  held at its place (`blackHoleFollowing` off); `src/lib/preset_scenes.ts` defines them, each under a
  comment that names the recipe or the film its numbers come from, and the Presets pane sets them under
  the headings given here. A scene is a law's starting point: describe with its name lists what it sets.
  They were written with no frame drawn (the file's head says so): sweep a scene's amounts at your
  framing before a film stands on it.
  - Matter: `Accretion Ring` (the ring that Inertia and Orbital Force close, black-hole.md), `Gas Disc` (matter
    in orbit as a gas, with its heat), `Relativistic Jets` (a MAD's jets and the field's lines),
    `Tidal Disruption` (stars torn into the field), `Star Rosette` (the orbiting stars' precession),
    `Traced Disc` (`flowTrace`, the disc as light sees it), `Spiral Galaxy` (three flows, two of them arms).
  - Light: `Einstein Ring` (the lens over a nebula, the camera circling), `Photon Ring` (the ring close up,
    fed by infall), `Light Front` (a train of flashes and their photons, stopped at the hole), `Bent Light`
    (the traced path, the spin's axis and the drag's rings round a neutron star in its well), `Warp Flight`
    (a flight near light's speed, shifted and tinted).
  - Space: `Gravity Well` (matter on the sheet), `Curved Space` (the lensed grid, drawn in), `Space Lattice`
    (the lattice, circled), `Spinning Horizon` (the horizon grid on a spinning hole), `Hubble Flow`
    (`expansion` with no hole), `Observable Universe` (the cosmic web inside the plasma's wall).
  - Bodies: `Magnetar` (a neutron star, its caps and twisted loops), `Earth` (the planet at `planetMass`
    0), `Binary` (a pair that circles, its wave on the sheet), `Merger` (`companionInspiral`: the pair
    closes, merges and rings once, and stays one hole until another preset has been applied), `Supernova`
    (the blast stopped 1.6 s in, light crossing the frame in four).
  - Show: `Title Card` (the title, the film look and the grade), `Particle Figure` (a shape of the field).
- Title fonts: `unbounded`, `orbitron`, `geistMono`. The first and the last follow `titleWeight`.
- Caption fonts: the three above, `noto` (a plain text face for sentences and formulas) and `system` (the
  machine's own, so it differs between machines). Behind every bundled one stand faces with Greek,
  mathematics and the signs of the Sun and the planets.
- Ways a caption arrives: `letters`, `words`, `lines`.
- Film sizes: `1080p`, `720p`, `4k`, `vertical`, `square`.
- Caption places: `bottom`, `top`, `center`, and three that point a line at something in the scene: `hole`
  (the shadow's edge), `einstein` (the Einstein ring), `companion` (the second black hole).
