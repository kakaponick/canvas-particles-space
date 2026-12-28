# Looks to start a stage from

Each is a stage's `pre` and `to`, the numbers of shows that played, framed by `see`; `Away` is what the
stage after it eases to. Turn them: another heat, tilt, reach or count makes another event. A second flow
takes a letter (A, B, C) that stands at 0, since a lit one cannot change its look.

## Matter round the hole

```js
// Disc: a hot disc turning round the shadow. Away: flowA: 0
pre: { ...flow('A', { kelvin: 8000, Count: 34000, Spread: 4 }) },
to: { flowA: 2.6, blackHoleSize: 4, ...cam(8, -62, 9, 6) }

// Disc bent by the lens: its far side arched over the shadow. Away: flowA: 0, flowTrace: 0, flowTraceHeat: 0
pre: { ...flow('A', { kelvin: 8000, From: 4.5, To: 1.2, Spread: 2, Life: 40, Trail: 3, Size: 1, Thick: 0 }) },
to: { flowA: 1.2, flowTrace: 1, flowTraceHeat: 0.25, discKelvin: 9000, ...cam(5, -80, 8) }

// Crossed discs: two discs that meet at the hole. Away: flowA: 0, flowC: 0
pre: { ...flow('A', { kelvin: 12000, From: 7, Spread: 2 }), ...flow('C', { kelvin: 4500, From: 7, Spread: 2, Swirl: -0.7 }) },
to: { flowA: 2.4, flowC: 2.4, flowCTilt: 65, flowATilt: 20, ...cam(7, -45, 11, -10) }

// Arms: gas drawn in along three arms. Away: flowB: 0
pre: { ...flow('B', { kelvin: 6000, Count: 32000, From: 20, To: 2, Spread: 5, Swirl: 0.5, Life: 16, Arms: 3, ArmWidth: 0.18, ArmPitch: 16 }) },
to: { flowB: 2.8, ...cam(14, -40, 10, 8) }

// Torn star: one thin stream wound into the hole. Away: flowC: 0
pre: { ...flow('C', { kelvin: 9000, Count: 24000, From: 17, Spread: 0.5, Life: 12, Trail: 1, Arms: 1, ArmWidth: 0.06, ArmPitch: 16 }) },
to: { flowC: 2.6, ...cam(10, -55, 10, -8) }

// Collapse: gas falling in from every side. Away: flowB: 0
pre: { ...flow('B', { kelvin: 5000, From: 22, To: 1.5, Swirl: 0.35, Life: 8, Trail: 0.9, Thick: 1 }) },
to: { flowB: 2, ...cam(12, -30, 9, 8) }

// Wind: matter blown off in a shell. Away: flowB: 0
pre: { ...flow('B', { kelvin: 9000, From: 1.6, To: 28, Spread: 0.5, Swirl: 0.15, Life: 8, Trail: 0.8, Thick: 1 }) },
to: { flowB: 1.8, ...cam(14, -20, 9, -8) }
```

## Orbiting stars

```js
// Star swarm: stars on long orbits, each drawing its trace. Away: orbitBrightness: 0
pre: { orbitBrightness: 0, orbitCount: 40, orbitSize: 7, orbitSizeSpread: 1, orbitEccentricity: 0.65, orbitEccentricitySpread: 0.4, orbitInclination: 60, orbitRetrograde: 0.3, orbitTrail: 6, orbitStarSize: 4 },
to: { orbitBrightness: 1.1, ...cam(9, -40, 9, 8) }

// Rosette: orbits that turn, their traces weaving a flower. Away: orbitBrightness: 0
pre: { orbitBrightness: 0, orbitCount: 14, orbitSize: 7, orbitSizeSpread: 0.3, orbitEccentricity: 0.76, orbitEccentricitySpread: 0.05, orbitInclination: 4, orbitRetrograde: 0, orbitTrail: 45, orbitStarSize: 2.4 },
to: { orbitBrightness: 1, ...cam(10, -10, 7) }
```

## Space made visible

```js
// Sheet: space sagging into the hole. Away: gridSheet: 0
pre: { gridCell: 3, gridDepth: 1.2, gridSpan: 1.8, gridThroatGlow: 2 },
to: { gridSheet: 0.55, ...cam(9, -55, 7) }

// Lattice: the grid of space itself pulled in. Away: gridLattice: 0
pre: { gridLatticeCell: 1.6, gridLatticeReach: 9, gridLatticeGain: 2.4, gridLatticeWarp: 0 },
to: { gridLattice: 0.9, gridLatticeWarp: 45, ...cam(8, -20, 9, 10) }

// Bent sky: the lens at work on a ruled sky. Away: gridSky: 0
pre: { gridSkySphere: 1, gridSkyPull: 20 },
to: { gridSky: 0.8, ...cam(5, -8, 9, 8) }

// Shadow over stars: the hole up close, stars drawn into arcs round it. `pre` only where starsBrightness is 0. Away: starsBrightness: 1.4
pre: { starDensity: 0.42, starCell: 13 },
to: { starsBrightness: 6, starsSize: 2.2, ...cam(2.2, 10, 9, -8) }
```

## A body is flown to

Two stages: the camera leaves until what it leaves is a point among the stars, and the point it then flies to is another
body. The change is made in the second stage's `pre`, where all of it is a pixel or two, so the `SEEN AT ONCE` that
`tell` answers there is right. `starsBrightness` 3 keeps the way between them from being black.

```js
const far = { blackHoleSize: 0.3, ...cam(160, -20, 8) }
const sun = radius => JSON.stringify([{ name: 'Star', face: 'sun', stead: 'main', radius, heat: 5800 }])

// The way out, before each of the three
{ T: 8, to: { starsBrightness: 3, ...far } }

// Sun: granules and spots. The way out from it: `starSystem: sun(0.58)` beside `far`
pre: { fieldEnabled: false, starSystem: sun(0.58), sunTint: 1, lensingFormed: 0, ringFormed: 0 },
to: { starSystem: sun(3.8), blackHoleSize: 5, ...cam(8, -25, 8, 6) }

// A neighbour star that feeds the hole. The pair is 65 hole radii wide, which leaves its gas room for a disc: the way out before it, and from it, goes on to
// `cam(600, -20, 8)`, written after `...far`
pre: { fieldEnabled: false, starSystem: [{ name: 'Neighbour', face: 'donor', mass: 0.7, radius: 17, closest: 38, tilt: 60, phase: -20, heat: 4100 }], systemSpeed: 0.36, donorStream: 1, donorDisc: 1, lensingFormed: 1, ringFormed: 1 },
to: { blackHoleSize: 4, bloomThreshold: 0.6, ...cam(42, -40, 8, 5) }

// A galaxy, with no hole. The way out from it: `galaxySize: 1`; then `galaxy: 0, blackHoleFormed: 1` in the next `pre`
pre: { fieldEnabled: false, starSystem: '', blackHoleFormed: 0, lensingFormed: 0, ringFormed: 0, galaxy: 1, galaxySize: 1 },
to: { galaxySize: 80, ...cam(160, -48, 8) }

// The hole again, after any of them: this `pre`, with the `to` of the look it is flown to for
pre: { starSystem: '', galaxy: 0, blackHoleFormed: 1, lensingFormed: 1, ringFormed: 1 }
```

A list in `to` is a string (`star`, `sun`): an array there is read as shares of the stage.

## A star in the hole's stead

`star(radius, light)` is the list with one neutron star in the hole's place, its radius in shadow radii; between two of
them the size and the light glide, to or from any other list it is a cut, made far off as above. These looks need it
there.

```js
// The way in, after the way out above
pre: { fieldEnabled: false, starSystem: star(0.58), neutronHeat: 4500, neutronTurn: 0.05, neutronBend: 0, neutronTwist: 0, neutronSpot: 0, lensingFormed: 0, ringFormed: 0 },
to: { starSystem: star(3.8), neutronHeat: 5800, blackHoleSize: 5, ...cam(10, -25, 8, 6) }

// Magnetic loops: its field standing over it in arches. Away: fieldLines: 0
pre: { fieldLineCount: 9, fieldLineFeet: 2, fieldLineLength: 26, fieldLineColor: '#ffe6c4', neutronTilt: 40 },
to: { fieldLines: 0.8, ...cam(13, -10, 9, 8) }

// Red giant: the star swollen and cooled
to: { starSystem: star(8.8), neutronHeat: 3000, ...cam(17, -30, 8, -6) }

// Star gone under the horizon: the star shrinks, dims and leaves a shadow
to: { starSystem: { keys: [[0, star(8.8)], [4, star(0.8)], [6, star(0.58, 0)], [6.1, '', 'hold']] }, lensingFormed: [0.4, 1, 1], ringFormed: [0.5, 1, 1], ...cam(6, -50, 9, 6) }
```

## Far wider than the hole

```js
// Cosmic web: galaxies strung along threads. Away: cosmicWeb: 0
pre: { cosmicWebCell: 28, cosmicWebFill: 0.7, cosmicWebGalaxies: 32 },
to: { cosmicWeb: 1.4, bloom: 1, starsBrightness: 0.3, ...cam(50, 20, 8, 8) }

// Nebula: glowing gas, teal round the stars inside it and red beyond them. Away: nebula: 0
pre: { nebulaSize: 20, nebulaSparseness: 0.5, nebulaLit: 0.6, nebulaReach: 0.8, nebulaDust: 3, nebulaScatter: 1 },
to: { nebula: 1, ...cam(6, -20, 9, 8) }

// Blue haze: dust lit by cooler stars. Away: nebula: 0
pre: { nebulaSize: 24, nebulaSparseness: 0.5, nebulaLit: 1, nebulaReach: 0, nebulaDust: 5, nebulaScatter: 2.5 },
to: { nebula: 1, ...cam(7, 15, 9, -8) }

// Dark clouds before glowing gas. Away: nebula: 0
pre: { nebulaSize: 20, nebulaSparseness: 0.35, nebulaLit: 0.6, nebulaReach: 1.2, nebulaDust: 15, nebulaScatter: 1 },
to: { nebula: 1, ...cam(8, -35, 9, 10) }

// Earth: a planet in the hole's place, lit from the side; the way in and out is "A body is flown to"
pre: { starSystem: [{ name: 'Earth', face: 'planet', stead: 'main', radius: 2 }], planetSunX: 1.2, planetSunY: 0.4, planetHaze: 0.8, planetNight: 0.06, planetSpin: 12, planetLatitude: 25 },
to: { blackHoleSize: 9, ...cam(4.5, 0, 8, 8) }

// Flight near light speed: the sky streaming past the ship. Away: lightEnergy: 0
pre: { fieldEnabled: true, fieldOrbit: 0, baseSpeed: 0.05, numParticles: 45000, lightEnergy: 0, trailIntensity: 0.08 },
to: { lightEnergy: 1.4, baseSpeed: 0.9, lensingFormed: 1, ringFormed: 1, blackHoleSize: 3, ...cam(14, -4, 5, 10) }
```

A clock runs a said event by hand keys, linear: a ringing horizon `pre: { ringdownAmplitude: 0.1, ringdownPitch:
0.1, ringdownLength: 300 }, to: { ringing: { keys: [[0, 0.01], [10, 12, 'linear']] } }`, its clock back to 0 in the
next stage's `pre`. A supernova is `blast`, over a star that goes out as it starts: the `space-scene` skill's
`references/knobs/supernova.md`.

## What came out wrong, and what to do

- **A disc nearly black**: `flowTraceHeat` 1 with `discKelvin` under 10 000. Heat 0.25 to 0.5, the flow at 2.5 to
  3, and the warmth from its `kelvin`.
- **A frame burnt white**: `orbitalStrength` of hundreds (130 holds), `cosmicWeb` with `bloom` over 1.
- **A white blot on a star**: `neutronSpot` far hotter than the star. Leave it 0 and move `neutronHeat`.
- **A subject lost in the middle of the page**: `see` of twice what it spans or less.
- **The camera inside the matter**, a dark gap where the disc was: `see` of at least a third of its `From`.
- **The sheet a thin beam**: `gridDepth` over 2 with `gridRings`. Depth 0.8 to 1.4, or the plain cells.
- **A nebula that stays a blur**: a number of its clouds, gas, dust or stars in `to`, which lays its sky anew on every
  frame it moves. Those go in `pre`, while `nebula` is 0; `to` moves `nebula`, its colours, its drift and the camera.
- **A scene that hops**: a flow's `Count`, `starDensity`, `starCell` and the like take effect at once. Change them while
  their brightness is 0.
