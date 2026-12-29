# Presets, fonts, sizes, caption places

preset.list() on the page gives every preset's line and what it sets; describe with a name lists one's.

- The reference presets (`src/store/preset_store.ts`): `Default`, every spec's default; `Nature`, every slider
  whose real value describe gives as a number at it and the rest as in `Default`, so it keeps the stand-ins
  (`.claude/skills/space-scene/scripts/audit.mjs` with --nature lists what it changes and the stand-ins left);
  `Schwarzschild`, `Nature` with `blackHoleSpin` 0; `Kerr`, `Nature` with `blackHoleSpin` 0.99 seen side-on
  (`spinTilt` 80, `spinAxis` 0), Follow Spin putting the ring's bright side on the flat side, so `ringSide`
  does nothing; `White Hole`, `Schwarzschild` with `whiteHole` 1 (`whiteHoleColor` its light), `gridHorizon`
  0.8 with 12 `gridHorizonCells`, `gridSky` 0.5, the field off and the outflow `flowC` (black-hole.md, "A
  white hole").
- The scene presets (`src/lib/preset_scenes.ts`, each under a comment naming the recipe or film its numbers
  come from): `Default` with one thing of the engine set up over it, the hole held at its place
  (`blackHoleFollowing` off). A scene is a law's starting point, written with no frame drawn: sweep its
  amounts at your framing before a film stands on it.
  - Matter: `Accretion Ring` (Inertia and Orbital Force close a ring, black-hole.md; seconds of warm-up),
    `Gas Disc` (matter in orbit as a gas, with its heat), `Tidal Disruption`, `Star Rosette` (the orbiting stars'
    precession), `Traced Disc` (`flowTrace`), `Spiral Galaxy` (the Milky Way from outside, galaxy.md),
    `Globular Cluster`, `Open Cluster` and `Pleiades` (star-cluster.md).
  - Light: `Einstein Ring` (the lens over a nebula, the camera circling), `Above the Horizon`, `Sky over a Spinning Hole`,
    `Inside the Horizon` and `Rainbow inside the Horizon` (the sky from a camera hovering over the horizon and from one falling
    inside it, over dust and over glowing gas, camera.md), `Reflection Nebula` (dust lit by the
    stars inside it, alone), `Star Cloud` and `Webb Field` (the sky alone as a telescope photographs it, stars.md), `Photon Ring` (close up, fed by infall),
    `Light Front` (a train of flashes and their photons), `Bent Light` (the traced path, the spin's axis and the
    drag's rings round a neutron star in its well), `Warp Flight` (a flight near light's speed).
  - Space: `Gravity Well` (matter on the sheet), `Curved Space` (the lensed grid, drawn in), `Space Lattice`,
    `Spinning Horizon`, `Hubble Flow` (`expansion` with no hole), `Observable Universe` (the cosmic web inside
    the plasma's wall).
  - Bodies: `Magnetar`, `Pulsar` (its two radio beams), `Earth` (a planet of the list alone), `Binary` (a pair and its wave on the
    sheet), `Merger` (`companionInspiral`: the pair closes, merges and rings once, and stays one hole until another
    preset is applied), `Supernova` (half a year after the blast), `Supernova Remnant` (some 650 years, as Webb
    photographs one), `Veil Nebula` (some 12 000 years, the shock's edge close up; its pan fits `blast` 14) and `Light Echo` (a flash crossing the dust its star shed, as Hubble saw V838 Monocerotis), a track on `blast` runs each; `Sun`,
    `Sunspot`, `Sun in Ultraviolet`, `Eclipse` and `Red Giant` (sun.md); `Planetary System`, `Worlds Round a Hole`,
    `Triple` (a star round two holes) and `Flyby` (a heavy star passes once and drags the hole along), star-system.md.
  - Earth: `Nile Delta`, `Red Sea`, `Pacific Dawn`, `Orbital Sunrise` and `Whole Earth`, the real Earth from a spacecraft (earth.md);
    `Earth` under Bodies is a planet of the list with a map.
  - Show: `Title Card` (the title, the film look and the grade), `Barrel Roll` (the camera flown by formulas, three-d.md),
    `Particle Figure` (a shape of the field).
- Title fonts: `unbounded`, `orbitron` (no Cyrillic: Russian falls to `system`), `geistMono`; the first and the
  last follow `titleWeight`.
- Caption fonts: those three, `noto` (plain, for sentences and formulas) and `system` (the machine's own, so it
  differs). Every bundled one has Greek, mathematics and the planets' signs.
- Ways a caption arrives: `letters`, `words`, `lines`.
- Film sizes: `1080p`, `720p`, `4k`, `vertical`, `square`.
- Caption places: `bottom`, `top`, `center`, and three that point a line at the scene: `hole` (the shadow's
  edge), `einstein` (the Einstein ring), `companion` (the second black hole).
