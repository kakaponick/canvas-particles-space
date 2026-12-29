// The scenes that come with the page beside its reference presets (preset_store.ts): one setup
// to a thing the engine draws, so that the list of presets reads as what the scene can do. Each is the
// Default preset with the settings written here over it and the hole held at its place (no following of the
// cursor), so a scene says only what it turns.
//
// Where a scene's numbers come from is said over it: a recipe of the film guide (FILM_GUIDE in film.ts), a
// row of .claude/skills/space-scene/references/craft/ or knobs/, or a film of films/ whose frames an
// operator saw. A preset holds no track, so what plays on a clock (a blast, a flash on the sheet) stands at
// one second of it, which the Settings panel scrubs.
//
// What a scene shows is its still, public/presets/<id>.webp, which the Presets card shows and
// scripts/preset_stills.mjs draws on the page itself: it is drawn again, and looked at, when what the scene
// sets or a law it leans on changes.
import type { SimulationSettings } from './simulation_presets'
import { EARTH_MATTER_MASS } from './earth'
import { loopsText } from './knob_loops'
import { starSystemText, type SystemBody } from './star_system'

// The headings the Presets pane sets the built-in presets under, in their order
export const PRESET_GROUPS = ['Reference', 'Matter', 'Light', 'Space', 'Bodies', 'Earth', 'Show'] as const
export type PresetGroup = typeof PRESET_GROUPS[number]

export interface ScenePreset {
  id: string
  name: string
  group: PresetGroup
  // One line, shown on the pointer over the name
  description: string
  // What it sets apart from Default
  sets: Partial<SimulationSettings>
}

// A four-pointed star and a ring, as SVG path data a shape of the field is written in (shape_spec.ts). The
// ring's inner circle runs the other way round, so it is a hole in the fill
const STAR_PATH = 'path:M50 0 Q56 44 100 50 Q56 56 50 100 Q44 56 0 50 Q44 44 50 0 Z'
const RING_PATH = 'path:M0 50 A50 50 0 1 1 100 50 A50 50 0 1 1 0 50 Z M10 50 A40 40 0 1 0 90 50 A40 40 0 1 0 10 50 Z'

// A disc of flowing matter drawn as light sees it, bent over the shadow and under it
const TRACED_FLOW = {
  flowA: 1,
  flowACount: 30000,
  flowAFrom: 4.5,
  flowATo: 1.2,
  flowASpread: 2,
  flowASwirl: 0.6,
  flowALife: 40,
  flowATrail: 3,
  flowASize: 1,
  flowAThick: 0,
  flowTrace: 1,
  flowTraceHeat: 0.25,
  bloom: 2,
  bloomThreshold: 0.22
} as const

// The sky a near star is photographed against: nothing else of the scene, the camera still
const STAR_ALONE = {
  fieldEnabled: false,
  lensingEnabled: false,
  ringEnabled: false,
  blackHoleSize: 0,
  starsBrightness: 0,
  cameraYaw: 0,
  cameraPitch: 0,
  cameraFloat: 0
} as const

// A star seen near by itself, through a telescope's lens from far off: the camera stands 89 radii of the list from it, 44 of the
// star's own, and Zoom makes it as large as the picture asks. Its mass is too light for its size to bend its light, as the Sun's is
const NEAR_STAR = { ...STAR_ALONE, gridLatticeUnit: 0.01 } as const
const nearSun = (row: Partial<SystemBody> = {}) => ({ name: 'Sun', face: 'sun', mass: 0.0001, radius: 2, heat: 5772, ...row })

// A neutron star in the hole's place, what goes on around it the hole's own. Its radius counts in the radii of the
// shadow the hole would cast: of 1.4 Suns, 12 km and 14.5 km
const NEUTRON_STAR = starSystemText([{ name: 'Neutron star', face: 'neutron', stead: 'main', radius: 1.14 }])
const WIDER_STAR = starSystemText([{ name: 'Neutron star', face: 'neutron', stead: 'main', radius: 1.35 }])

// The Earth from a spacecraft and nothing else of the scene. Its picture is a finished print, which Highlight Knee
// would roll off once more
const EARTH_ALONE = { ...STAR_ALONE, starDensity: 0, filmKnee: 0.99, starSystem: starSystemText([{ name: 'Earth', face: 'earth', mass: EARTH_MATTER_MASS, radius: 1 }]) } as const

// The bodies of a star system and nothing else that moves: no field, the camera still. Each is a small system seen
// through a long lens (Zoom) with its time slowed to match (Orbit Speed), as from afar: at Zoom 1 the camera stands so
// near that a wide orbit passes it by. Every orbit but the flyby's lasted five minutes of the scene (knobs/star-system.md).
// Light other than 1 is for the eye: a world far from its star is near black by nature, and a star hotter than the Sun is
// burnt white
const SYSTEM_ALONE = {
  fieldEnabled: false,
  cameraYaw: 0,
  cameraPitch: 0,
  cameraFloat: 0,
  starsBrightness: 1
} as const

// A blast with none of its show: no field, no flash, light front, dust flare or wave, and the camera still
const BLAST_ALONE = {
  fieldEnabled: false,
  ringFormed: 0,
  skyLight: 0.8,
  glarePeak: 0,
  lightPower: 0,
  echoPower: 0,
  dustShock: 0,
  waveRefraction: 0,
  burstPeak: 0,
  cameraKick: 0,
  shakeAmount: 0
}

export const SCENE_PRESETS: readonly ScenePreset[] = [
  // The field's own gravity: inertia keeps the speed the pull and the swirl give, and near passes close into
  // a ring three radii from the hole's middle, seen straight on: from the side the matter trails off behind the
  // hole as a cloud. The one home of the ring's
  // recipe: the film guide's "A ring of matter", the skill's tracer and sweep and craft/field.md's "gather into a
  // ring" name it. Light Energy from a sweep on 10.12.2026 (1.5, 0.6, 0.25, 0.1 after 8 s of warm-up): 1.5
  // burned the band white over the shadow, 0.6 keeps the shadow and the photon ring inside a bright band
  {
    id: 'accretion-ring',
    name: 'Accretion Ring',
    group: 'Matter',
    description: 'A bright ring of matter that inertia and a swirl close round the hole',
    sets: {
      cameraYaw: 0,
      cameraPitch: 0,
      gravityInertia: 0.92,
      orbitalStrength: 90,
      gravityStrength: 4.5,
      gravityReach: 8,
      baseSpeed: 0.03,
      trailIntensity: 0.08,
      lightEnergy: 0.6
    }
  },
  // Matter in orbit as a gas: born on circles five radii out, it takes its neighbours' motion (Collisions),
  // which carries its angular momentum out as its inner matter falls, pushes from dense to thin (Pressure)
  // and glows by a thin disc's heat.
  // The disc of the lab film of 09.12.2026 that showed light adding, seen from the same place
  {
    id: 'gas-disc',
    name: 'Gas Disc',
    group: 'Matter',
    description: 'A disc of gas in orbit: it collides, spreads, glows hotter inward and feeds the hole',
    sets: {
      baseSpeed: 0,
      fieldOrbit: 1,
      fieldOrbitRadius: 5,
      fieldOrbitSpread: 4,
      fieldCollisions: 1,
      fieldPressure: 0.05,
      fieldOrbitHeat: 0.25,
      cameraPitch: 62,
      lightEnergy: 1.2
    }
  },
  // Three stars on long ellipses whose passes lie inside the tidal radius: each is torn into a fifth of the
  // field where it came apart, and the debris, a gas, winds into the disc the hole already holds
  {
    id: 'tidal-disruption',
    name: 'Tidal Disruption',
    group: 'Matter',
    description: 'Stars on long ellipses are torn by the tide and their gas winds into the disc',
    sets: {
      blackHoleSize: 4,
      baseSpeed: 0,
      numParticles: 30000,
      fieldOrbit: 1,
      fieldOrbitRadius: 2.5,
      fieldOrbitSpread: 2,
      fieldViscosity: 0.05,
      fieldCollisions: 2,
      fieldOrbitHeat: 0.5,
      lightEnergy: 0.8,
      orbitCount: 3,
      orbitSize: 9,
      orbitEccentricity: 0.85,
      orbitSizeSpread: 0.3,
      orbitEccentricitySpread: 0.1,
      orbitClosest: 2,
      // The Sun round Sagittarius A*, torn 8.9 r_s out
      orbitTidal: 1,
      orbitStarRadius: -1.26,
      orbitStarMass: -6.63,
      orbitStarIndex: 3,
      orbitTidalShare: 0.2,
      orbitTidalSpread: 1,
      cameraYaw: 0,
      cameraPitch: 55
    }
  },
  // The orbiting stars alone: eccentric orbits whose ellipses turn a little further on every pass, each
  // trace kept for a minute, so the passes lay a rosette (craft/recipes.md, "A rosette of precession")
  {
    id: 'star-rosette',
    name: 'Star Rosette',
    group: 'Matter',
    description: 'Stars on precessing ellipses lay a rosette of traces round the hole, as S2 does',
    sets: {
      fieldEnabled: false,
      orbitCount: 16,
      orbitSize: 5,
      orbitEccentricity: 0.7,
      orbitSizeSpread: 0.4,
      orbitEccentricitySpread: 0.2,
      orbitTrail: 60,
      orbitStarSize: 3,
      cameraYaw: 0,
      cameraPitch: 25,
      bloom: 3
    }
  },
  // A flow in the equator read along the paths of light, ten degrees above its plane from far away: the
  // guide's recipe "A disc as light sees it", with a quarter of a thin disc's heat and a halo
  {
    id: 'traced-disc',
    name: 'Traced Disc',
    group: 'Matter',
    description: 'An accretion disc as light sees it: its far side arched over the shadow',
    sets: {
      fieldEnabled: false,
      starsBrightness: 0.4,
      blackHoleSize: 2.5,
      cameraZoom: 4,
      cameraYaw: 0,
      cameraPitch: -80,
      ...TRACED_FLOW
    }
  },
  // The Milky Way as a telescope far off sees it (knobs/galaxy.md): small in the scene and zoomed, so its near side is
  // no larger than its far one, 52 degrees off its pole, with no hole, since a galaxy's own is far too small to see
  {
    id: 'spiral-galaxy',
    name: 'Spiral Galaxy',
    group: 'Matter',
    description: 'The Milky Way from outside: its arms, dust, bar and brightest stars, turning',
    sets: {
      fieldEnabled: false,
      lensingEnabled: false,
      ringEnabled: false,
      blackHoleSize: 0,
      // The stars before it, few bright ones among many faint, as a telescope's frame holds them, on a sky not quite black
      starsBrightness: 3.3,
      starsFaintest: 0.04,
      starsSize: 2.2,
      starsTwinkle: 0,
      starCell: 5,
      starDensity: 0.4,
      backgroundR: 6,
      backgroundG: 6,
      backgroundB: 8,
      cameraYaw: -14,
      cameraPitch: 52,
      cameraZoom: 6.8,
      galaxy: 1,
      galaxySize: 16
    }
  },
  // Star clusters as telescopes photograph them (knobs/star-cluster.md), each from the search of photo_match.mjs against
  // one photograph and small in a zoomed frame, so its near side is no larger than its far one: M80 by Hubble, NGC 290 by
  // Hubble, the Pleiades by the Digitized Sky Survey
  {
    id: 'globular-cluster',
    name: 'Globular Cluster',
    group: 'Matter',
    description: 'Eighty thousand old stars in a ball, white at its heart, red giants over it all',
    sets: {
      fieldEnabled: false,
      lensingEnabled: false,
      ringEnabled: false,
      blackHoleSize: 0,
      cameraYaw: 5,
      cameraPitch: 0,
      cameraZoom: 4,
      cluster: 1.37,
      starsBrightness: 0,
      clusterSize: 7.5,
      clusterStars: 80500,
      clusterMetals: -0.85,
      clusterConcentration: 2,
      clusterRange: 20.1,
      clusterWhite: 5950,
      clusterColor: 1.4,
      clusterPoint: 0.69,
      starTelescope: 1,
      starSpikes: 0.4,
      starHalo: 0.65,
      starSpikeTurn: 45,
      gradeTint: '#fffaea',
      clusterStragglers: 0.15,
      starNeedles: 0,
      photoNoise: 0.015,
      photoFringe: 0.3
    }
  },
  {
    id: 'open-cluster',
    name: 'Open Cluster',
    group: 'Matter',
    description: 'Blue-white stars forty million years old round a loose heart, orange giants among them',
    sets: {
      fieldEnabled: false,
      lensingEnabled: false,
      ringEnabled: false,
      blackHoleSize: 0,
      cameraYaw: -40,
      cameraPitch: 20,
      cameraZoom: 4,
      cluster: 10.5,
      starsBrightness: 4.6,
      clusterSize: 8.5,
      clusterStars: 9000,
      clusterAge: 40,
      clusterMetals: -0.7,
      clusterDepth: 5.5,
      clusterConcentration: 1.2,
      clusterClumps: 0.12,
      clusterGiants: 2,
      clusterSegregation: 0.2,
      clusterWhite: 7400,
      clusterColor: 0.8,
      clusterRange: 43.1,
      clusterPoint: 0.8,
      starTelescope: 1,
      starSpikes: 0.1,
      starHalo: 0.1,
      starCount: 20000,
      starHeat: 8850,
      starWhite: 6300,
      starTint: 0.7,
      gradeTint: '#fbf0fd',
      backgroundR: 9,
      backgroundG: 10,
      backgroundB: 15,
      starsSize: 1.35,
      clusterSeed: 11,
      starHeatSpread: 2,
      starClumps: 0.35,
      starGiants: 0,
      starGiantLight: 3,
      starSteep: 1.5,
      starNeedles: 0.4,
      photoNoise: 0.015,
      photoFringe: 0.3
    }
  },
  {
    id: 'pleiades',
    name: 'Pleiades',
    group: 'Matter',
    description: 'A few brilliant blue stars in a cloud of dust that throws their light in veils and threads',
    sets: {
      fieldEnabled: false,
      lensingEnabled: false,
      ringEnabled: false,
      blackHoleSize: 0,
      cameraYaw: 8,
      cameraPitch: 0,
      cameraZoom: 4,
      cluster: 15.49,
      clusterSize: 56,
      clusterStars: 260,
      clusterAge: 110,
      clusterMetals: 0,
      clusterDepth: 9.5,
      clusterConcentration: 0.75,
      clusterGiants: 0,
      clusterSegregation: 1,
      clusterRange: 1.3,
      clusterWhite: 10100,
      clusterColor: 1.45,
      clusterPoint: 1.34,
      clusterSeed: 100,
      starTelescope: 3,
      starSpikes: 1.1,
      clusterDust: 0.59,
      clusterStreaks: 0.55,
      clusterDustSize: 1,
      clusterDustColor: 1.8,
      starCount: 2150,
      starHalo: 2.25,
      backgroundR: 5,
      backgroundG: 4,
      backgroundB: 4,
      starWhite: 6200,
      clusterDustLight: 50,
      starHeat: 5200,
      starGiants: 0,
      starSteep: 1.15,
      gradeTint: '#fff0f4',
      starNeedles: 0,
      starsSize: 1.2,
      photoNoise: 0.012,
      photoFringe: 0.3
    }
  },

  // The lens with something behind it to bend (knobs/lensing.md): a nebula in hydrogen's red and
  // oxygen's teal behind dense, large stars, the camera circling so the sky crosses the frame and wraps
  // round the hole
  {
    id: 'einstein-ring',
    name: 'Einstein Ring',
    group: 'Light',
    description: 'A nebula and its stars drift behind the hole and wrap into an Einstein ring',
    sets: {
      fieldEnabled: false,
      blackHoleSize: 6,
      lensingAbsorption: 0,
      cameraYaw: 0,
      cameraPitch: 10,
      cameraSpin: 4,
      nebula: 1,
      nebulaSize: 24,
      starsBrightness: 2.5,
      starDensity: 0.3,
      starCell: 14,
      starsSize: 2,
      vignette: 0.3
    }
  },
  // A reflection nebula (knobs/nebula.md) and nothing before it: no gas glows, dust alone scatters the light of the stars
  // inside it, as round the Pleiades. The nebula the operator took from a live show on 23.12.2026, its bright cloud over
  // the frame's right shoulder and the others' climbing toward it from below
  {
    id: 'reflection-nebula',
    name: 'Reflection Nebula',
    group: 'Light',
    description: 'A blue haze of dust lit by the stars inside it, with nothing before it',
    sets: {
      fieldEnabled: false,
      blackHoleSize: 0,
      cameraYaw: -112,
      cameraPitch: -15,
      nebula: 1,
      nebulaSize: 24,
      nebulaLit: 1,
      nebulaReach: 0,
      nebulaDust: 5,
      nebulaScatter: 2.5
    }
  },
  // The sky alone as Hubble photographs a star cloud toward the middle of the Milky Way: its knobs from the search of
  // photo_match.mjs against Hubble's photograph of M24
  {
    id: 'star-cloud',
    name: 'Star Cloud',
    group: 'Light',
    description: 'A field packed with stars as Hubble photographs one, down to the grain',
    sets: {
      fieldEnabled: false,
      blackHoleSize: 0,
      vignette: 0,
      starsSkyEven: 0,
      starTelescope: 1,
      starCount: 5000,
      starSteep: 1,
      starGiants: 28,
      starGiantLight: 9,
      starClumps: 0.16,
      starClumpSize: 300,
      starHaze: 0.05,
      starHeat: 4450,
      starHeatSpread: 0.9,
      starTint: 1.4,
      starGreen: 1.27,
      starSpikes: 0.55,
      starSpikeTurn: 45,
      starNeedles: 0.35,
      starsSize: 2,
      starHalo: 0.85,
      photoNoise: 0.012,
      photoFringe: 0.3
    }
  },
  // A sparse field through Webb (knobs/stars.md): a few stars bright enough to throw its six rays and two
  {
    id: 'webb-field',
    name: 'Webb Field',
    group: 'Light',
    description: 'A sparse field through Webb: six long rays and two short on its brightest stars',
    sets: {
      fieldEnabled: false,
      blackHoleSize: 0,
      vignette: 0,
      starsBrightness: 1.5,
      starsSkyEven: 0,
      starTelescope: 2,
      starCount: 60,
      starSteep: 0.6,
      starGiants: 0,
      starClumps: 0.25,
      starGalaxies: 0.35,
      starHeat: 5600,
      starHeatSpread: 0.9,
      starTint: 1,
      photoNoise: 0.012,
      photoFringe: 0.3
    }
  },
  // The sky as it closes behind a camera lowered to the horizon (knobs/camera.md, "Down into the hole"): 0.02 r_s over it,
  // looking up, all the sky is a disc 42 degrees across, seven times bluer. No gas glows, whose lines have gone past the
  // violet: dust lit by the stars inside it alone, their warm light turned blue
  {
    id: 'above-the-horizon',
    name: 'Above the Horizon',
    group: 'Light',
    description: 'The whole sky closed to a blue disc over a camera hovering at the horizon',
    sets: {
      fieldEnabled: false,
      cameraFall: 1.02,
      cameraFallLook: 180,
      cameraYaw: 149,
      cameraPitch: -61,
      starsBrightness: 3,
      starDensity: 0.21,
      nebula: 0.7,
      nebulaFilaments: 0.8,
      nebulaRoughness: 0.88,
      nebulaLit: 1,
      nebulaReach: 0,
      nebulaDust: 4,
      nebulaScatter: 2.5,
      nebulaStarlight: '#ffd9b0'
    }
  },
  // The same round a hole that spins at 0.95, lowered beside its equator (knobs/camera.md, `blackHoleSpin`): the sky is an
  // egg off to the side the turn comes from, which the camera looks at, wound round and flat where space comes toward it
  {
    id: 'sky-over-a-spinning-hole',
    name: 'Sky over a Spinning Hole',
    group: 'Light',
    description: 'The sky closing to an egg over a camera hovering beside a fast-spinning hole',
    sets: {
      fieldEnabled: false,
      blackHoleSpin: 0.95,
      spinTilt: 59,
      spinAxis: 90,
      cameraFall: 1.035,
      cameraFallLook: 109,
      cameraRoll: 90,
      cameraYaw: 149,
      cameraPitch: -61,
      starsBrightness: 3,
      starDensity: 0.21,
      nebula: 0.7,
      nebulaFilaments: 0.8,
      nebulaRoughness: 0.88,
      nebulaLit: 1,
      nebulaReach: 0,
      nebulaDust: 4,
      nebulaScatter: 2.5,
      nebulaStarlight: '#ffd9b0'
    }
  },
  // The sky from inside the hole (knobs/camera.md, "Falling into the hole"), 0.3 r_s from its middle: the look a little
  // above level puts the dark's edge at the foot of the frame and the sky squeezed over it, its light redder overhead and
  // bluer beside the dark. The nebula is dust under the starlight of the two presets above: glowing gas shines in lines, which
  // from here stand in bands of every colour (gas_light.ts). Its clouds are of a setup the operator sent on 23.12.2026
  {
    id: 'inside-the-horizon',
    name: 'Inside the Horizon',
    group: 'Light',
    description: 'The sky seen from inside the hole, squeezed over its dark and redder overhead',
    sets: {
      fieldEnabled: false,
      cameraFall: 0.3,
      cameraFallFree: 1,
      cameraFallLook: 88,
      cameraYaw: 149,
      cameraPitch: -61,
      starsBrightness: 2.5,
      starDensity: 0.21,
      starsFaintest: 0.55,
      nebula: 0.7,
      nebulaFilaments: 1,
      nebulaRoughness: 0.91,
      nebulaLit: 1,
      nebulaReach: 0,
      nebulaDust: 4,
      nebulaScatter: 2.5,
      nebulaStarlight: '#ffd9b0'
    }
  },
  // The same place in the same sky, its clouds lit through by the stars inside them: glowing gas shines in lines, and each runs
  // through the spectrum with the shift, so the sky stands in bands of every colour (gas_light.ts). The nebula and the stars
  // of the setup the operator sent on 23.12.2026, whose bands they asked to have beside the dust's sky
  {
    id: 'rainbow-inside-the-horizon',
    name: 'Rainbow inside the Horizon',
    group: 'Light',
    description: 'The same sky of glowing gas: its lines shifted into bands of every colour',
    sets: {
      fieldEnabled: false,
      cameraFall: 0.3,
      cameraFallFree: 1,
      cameraFallLook: 88,
      cameraYaw: 149,
      cameraPitch: -61,
      starsBrightness: 2.5,
      starDensity: 0.21,
      starsFaintest: 0.55,
      nebula: 0.7,
      nebulaFilaments: 1,
      nebulaRoughness: 0.91,
      nebulaLit: 0.65
    }
  },
  // The photon ring close up, where the horizon takes more of the flight: a stronger pull feeds it, the light of
  // what falls in lingers and flows round, and one side is the brighter. Seen from the flight's side: straight
  // on, the matter behind the hole burns the frame white round the ring
  {
    id: 'photon-ring',
    name: 'Photon Ring',
    group: 'Light',
    description: 'The photon ring close up: infall lights it in patches that flow round it',
    sets: {
      cameraYaw: 75,
      cameraPitch: 15,
      blackHoleSize: 14,
      cameraZoom: 2,
      gravityStrength: 6,
      ringFeed: 2,
      ringAfterglow: 1.2,
      ringFlowSpeed: 1.5,
      ringGlow: 1.2,
      ringWidth: 0.02,
      ringDoppler: 0.6,
      bloom: 1.5,
      bloomThreshold: 0.22
    }
  },
  // A train of five flashes from far to the left, stopped as it passes the hole, seen from straight above:
  // the fronts bend round the hole and lag behind the ring of no hole, and the same light as photons on
  // their rays. The frame of films/late_echo, in colour; Front Run scrubs the light on
  {
    id: 'light-front',
    name: 'Light Front',
    group: 'Light',
    description: 'Flashes of light pass the hole: the fronts bend and lag, their photons wind round',
    sets: {
      fieldEnabled: false,
      starsBrightness: 0.3,
      blackHoleSize: 3,
      cameraYaw: 0,
      cameraPitch: 0,
      cameraFloat: 0,
      cameraBank: 0,
      cameraMoveIn: -6,
      ringBrightness: 1.4,
      ringBase: 1,
      gridSheet: 0.3,
      gridCell: 2,
      gridDepth: 1.6,
      gridFront: 4,
      gridFrontWidth: 1,
      gridFrontX: -60,
      gridFrontRun: 66,
      gridFrontColor: '#ffa040',
      gridFrontPulses: 5,
      gridFrontPulseGap: 3.5,
      gridFrontGhost: 0.6,
      gridFrontPhotons: 1.5,
      gridPhotonCount: 3008,
      gridPhotonTrail: 4,
      bloom: 2.5
    }
  },
  // The frame of films/infographic_style: a neutron star resting in a wide bowl of the sheet, the ray the
  // scene traces past it beside its straight dashed twin, the spin's axis with the arrow of its turn, and
  // the rings that frame dragging turns, the inner faster. The sheet faces the camera at Elevation 0, so a
  // sheet preset is seen at a slant from below it, a negative Elevation, its well hanging down the screen
  {
    id: 'bent-light',
    name: 'Bent Light',
    group: 'Light',
    description: 'A ray bent past a neutron star in its well, beside the straight way with no star',
    sets: {
      fieldEnabled: false,
      lensingEnabled: false,
      ringEnabled: false,
      cameraYaw: 0,
      cameraPitch: -66,
      cameraMoveUp: -0.4,
      blackHoleSize: 8.4,
      blackHoleSpin: 0.9,
      spinTilt: 0,
      starSystem: NEUTRON_STAR,
      gridSheet: 0.4,
      gridColor: '#8fb0ff',
      gridCell: 6,
      gridSpan: 0.8,
      gridFade: 0.6,
      gridDepth: 1.6,
      gridLift: 0.62,
      gridWellWidth: 2.5,
      gridClearing: 1.4,
      gridClearingEdge: 1.45,
      gridThroatGlow: 2.5,
      gridThroatCurve: 1,
      gridLight: 3,
      gridLightReach: 3,
      gridLightColor: '#8fc6ff',
      lightPath: 1,
      lightPathSide: -1,
      lightPathWidth: 5.5,
      lightPathArrow: 16,
      lightPathSourceX: -3.75,
      lightPathSourceY: 1.75,
      lightPathObserverX: 3.35,
      lightPathObserverY: -4.2,
      lightPathStraight: 0.6,
      lightPathStraightWidth: 1.7,
      lightPathDash: 0.12,
      spinAxisLine: 0.85,
      spinAxisLength: 4.4,
      spinAxisDash: 0.2,
      spinAxisWidth: 1.7,
      spinAxisTurn: 1.06,
      spinAxisTurnAt: 3.3,
      spinAxisTurnArc: 0.89,
      spinAxisHead: 10,
      dragRings: 0.75,
      dragRingInner: 1.75,
      dragRingGap: 1.25,
      dragRingPace: 900,
      dragRingArc: 0.45,
      dragRingHead: 8,
      bloom: 2,
      bloomThreshold: 0.27,
      bloomReach: 0.05
    }
  },
  // A flight just under the field's speed of light, seen down its line: nature's Doppler shift brightens
  // and blues what comes head on and reddens the sides, and the flight's tint is whole at this speed. Its
  // bodies are small (Size 0.5): at the default 1.5 those passing near the camera, beamed g^4, drowned the
  // frame white round the hole (1080p stills, 11.12.2026)
  {
    id: 'warp-flight',
    name: 'Warp Flight',
    group: 'Light',
    description: 'A flight near the speed of light: blue ahead, red at the edges, the hole dead ahead',
    sets: {
      blackHoleSize: 5,
      particleSize: 0.5,
      baseSpeed: 0.889,
      trailIntensity: 0.06,
      lightEnergy: 1.2,
      flightTintFull: 0.889,
      flightTintLimit: 0.85,
      flightTintGradient: 1.6,
      cameraYaw: 0,
      cameraPitch: 0
    }
  },

  // The textbook's rubber sheet with matter living on it: the setup of craft/field.md, "On the sheet", a disc
  // circling on the flat of the well that Orbit Drag winds over the rim of the throat. The camera stands 2.5
  // radii up, so the hole at the well's bottom is low in the frame and the sheet fills the rest
  {
    id: 'gravity-well',
    name: 'Gravity Well',
    group: 'Space',
    description: 'A disc of matter on the rubber sheet, wound over the rim and down the throat',
    sets: {
      lensingEnabled: false,
      cameraYaw: 0,
      cameraPitch: -66,
      cameraMoveUp: 2.5,
      gravityStrength: 4,
      fieldViscosity: 0.15,
      numParticles: 12000,
      particleSize: 2,
      particleSizeMin: 2,
      depthFade: 0,
      minOpacity: 0.1,
      baseBrightness: 0.6,
      lightEnergy: 1.2,
      gridSheet: 0.85,
      gridDepth: 2.4,
      gridRings: 40,
      gridSpan: 0.6,
      gridFade: 0.3,
      gridRide: 1,
      gridRideReach: 9
    }
  },
  // The lensed grid as a measuring tool, the frame of films/curved_space: a flat grid on the sky drawn in
  // toward the mass and bent outward again by the lens, over a nebula and dense stars
  {
    id: 'curved-space',
    name: 'Curved Space',
    group: 'Space',
    description: 'Graph paper on the sky, drawn in toward the hole and bent by its lens',
    sets: {
      fieldEnabled: false,
      blackHoleSize: 12,
      lensingAbsorption: 0,
      ringBrightness: 0.3,
      ringGlow: 1,
      gridSky: 0.8,
      gridSkyPull: 8,
      gridCell: 6,
      starsBrightness: 2.5,
      starDensity: 0.35,
      starCell: 14,
      nebula: 0.5,
      nebulaReach: 0,
      nebulaScatter: 2.5,
      nebulaStarlight: '#7fd6c0',
      backgroundR: 4,
      backgroundG: 22,
      backgroundB: 30
    }
  },
  // The sheet's law in three dimensions: a ball of cells nine across each way, every node drawn in toward
  // the hole, read through the lens and circled by the camera
  {
    id: 'space-lattice',
    name: 'Space Lattice',
    group: 'Space',
    description: 'A lattice of space drawn in toward the hole, circled by the camera',
    sets: {
      fieldEnabled: false,
      gridLattice: 0.8,
      gridLatticeReach: 9,
      cameraYaw: 30,
      cameraSpin: 4
    }
  },
  // The horizon of a hole of spin 0.9 as a camera would see it, the frame of films/tiles: its grid of
  // latitudes and longitudes twisted by the spin, turning, bluer on the side that comes toward the camera,
  // and the ring's bright side taken from the spin. No haze, which would light the shadow (knobs/space-grid.md,
  // "The horizon grid")
  {
    id: 'spinning-horizon',
    name: 'Spinning Horizon',
    group: 'Space',
    description: 'The horizon of a spinning hole as a turning globe, its grid twisted by the spin',
    sets: {
      fieldEnabled: false,
      cameraYaw: 0,
      cameraPitch: 0,
      blackHoleSize: 12,
      blackHoleSpin: 0.9,
      spinTilt: 35,
      cameraZoom: 3,
      ringSpinFollow: 1,
      ringDoppler: 0.9,
      ringBase: 0.9,
      ringBrightness: 1.1,
      ringGlow: 0.5,
      gridHorizon: 0.9,
      gridHorizonCells: 14,
      gridHorizonHaze: 0,
      gridHorizonLine: 2.6,
      gridHorizonShift: 0.35
    }
  },
  // Expansion alone, the lab film's scene: no hole and no flight, every particle carried from the middle of
  // the field by a share of its distance a second, its light reddening toward the far end
  {
    id: 'hubble-flow',
    name: 'Hubble Flow',
    group: 'Space',
    description: 'Space grows between the matter: the farther a particle, the faster it recedes',
    sets: {
      blackHoleSize: 0,
      baseSpeed: 0,
      expansion: 0.15,
      numParticles: 30000,
      trailIntensity: 0.06,
      lightEnergy: 1,
      starsBrightness: 0
    }
  },
  // The largest thing the scene draws: the cosmic web inside the wall where the young universe's light was
  // let go, and the hotter plasma beyond it. Its voids are drawn some fifty times their true size beside
  // the wall, where the real web would be an even glow
  {
    id: 'observable-universe',
    name: 'Observable Universe',
    group: 'Space',
    description: 'The cosmic web inside the glowing wall of the first light, its voids drawn large',
    sets: {
      fieldEnabled: false,
      blackHoleSize: 0,
      starsBrightness: 0,
      cosmicWeb: 1.2,
      cosmicWebCell: 8,
      plasma: 1.2,
      plasmaRadius: 44,
      plasmaDepth: 6
    }
  },

  // A magnetar seen whole (knobs/neutron-star.md): a black body with hot magnetic
  // caps thirty degrees off its spin, a hot spot at its north pole, turning once in five seconds, and three
  // shells of its dipole's loops twisted by its currents, faintly lit where the field resonates
  {
    id: 'magnetar',
    name: 'Magnetar',
    group: 'Bodies',
    description: 'A neutron star with hot magnetic caps and the twisted loops of its field',
    sets: {
      fieldEnabled: false,
      ringEnabled: false,
      blackHoleSize: 3.5,
      spinTilt: 70,
      starSystem: WIDER_STAR,
      neutronHeat: 3000000,
      neutronCaps: 2.5,
      neutronSpot: 6000000,
      neutronTwist: 0.9,
      neutronLoopLight: 0.6,
      fieldLines: 1,
      fieldLineFeet: 3,
      fieldLineCount: 6,
      fieldLineLength: 16,
      bloom: 2.5,
      bloomThreshold: 0.13
    }
  },
  // A pulsar (knobs/neutron-star.md): its two radio beams along a magnetic axis 45 degrees off its spin, shaped as half a
  // second's period opens them, sweeping round once in four seconds among the loops of its dipole
  {
    id: 'pulsar',
    name: 'Pulsar',
    group: 'Bodies',
    description: 'A neutron star sweeping its two radio beams round like a lighthouse',
    sets: {
      fieldEnabled: false,
      ringEnabled: false,
      blackHoleSize: 4,
      spinTilt: 75,
      cameraFloat: 0,
      starSystem: WIDER_STAR,
      neutronCaps: 3,
      neutronTilt: 45,
      neutronField: 12,
      neutronTurn: 0.25,
      neutronPhase: 30,
      neutronBeam: 0.8,
      neutronPeriod: 0.5,
      fieldLines: 1,
      fieldLineLength: 9,
      fieldLineFeet: 3,
      fieldLineCount: 8,
      fieldLineColor: '#86a8e8',
      starsBrightness: 1.2,
      bloom: 1.5,
      bloomThreshold: 0.4
    }
  },
  // The Earth as films/earth frames it, a little smaller: a planet of the list alone, with no hole, in the Blue Marble, seven
  // tenths of the frame's short side across, turning under a sun at its upper left. The hole's mass its radius is told by makes
  // that radius the Earth's, 6371 km
  {
    id: 'earth',
    name: 'Earth',
    group: 'Bodies',
    description: 'The Earth alone, turning under its sun',
    sets: {
      fieldEnabled: false,
      blackHoleSize: 0,
      blackHoleMass: 202.5,
      starSystem: starSystemText([{ name: 'Earth', face: 'planet', mass: 0, radius: 4.1 }]),
      planetLongitude: 20,
      planetSpin: 2,
      planetSunX: -0.55,
      planetNight: 0.04,
      planetHaze: 0.35,
      cameraYaw: 0,
      cameraPitch: 0,
      cameraFloat: 0,
      starsBrightness: 1.4,
      starDensity: 0.22
    }
  },

  // A star seen near (knobs/sun.md), as the observatories photograph it: the whole disc in a solar telescope's gold, a
  // large spot of it from close by, a red giant as an interferometer sees one, the Sun in the far ultraviolet, and an eclipse.
  // The Sun's own have the hole's mass that makes its Radius 695 700 km (life_size.ts)
  {
    id: 'sun',
    name: 'Sun',
    group: 'Bodies',
    description: 'The Sun in white light through a solar telescope, its spots turning by',
    sets: { ...NEAR_STAR, cameraZoom: 22, blackHoleMass: 45335, starSystem: starSystemText([nearSun({ mass: 0, light: 1.4 })]), sunTint: 1, sunTilt: 6, sunLimb: 0.7 }
  },
  {
    id: 'sunspot',
    name: 'Sunspot',
    group: 'Bodies',
    description: 'A spot from near: black umbra, bright fibers, granules that boil round it',
    sets: { ...NEAR_STAR, cameraZoom: 56, blackHoleMass: 3555.7, starSystem: starSystemText([nearSun({ mass: 0, radius: 25.5 })]), sunTint: 1, sunLongitude: 7.75, sunTilt: 20.9, sunPace: 0 }
  },
  {
    id: 'red-giant',
    name: 'Red Giant',
    group: 'Bodies',
    description: 'A dying star as an interferometer sees it: a few huge cells, an uneven limb',
    sets: { ...NEAR_STAR, cameraZoom: 17.25, starSystem: starSystemText([nearSun({ name: 'Red Giant', heat: 3200, light: 1.25 })]), sunTint: 2, sunCells: 33, sunGranules: 1.5, sunSoft: 7, sunUneven: 1, sunBands: 1.1, sunLife: 0.02, sunSeed: 12, sunActivity: 0 }
  },
  {
    id: 'sun-ultraviolet',
    name: 'Sun in Ultraviolet',
    group: 'Bodies',
    description: 'Iron at a million degrees in gold: loops over active regions, plumes past the limb',
    sets: { ...NEAR_STAR, cameraZoom: 20.5, blackHoleMass: 45335, starSystem: starSystemText([nearSun({ mass: 0 })]), sunSeen: 1, sunLongitude: 73, sunTilt: 5, sunActivity: 0.65 }
  },
  {
    id: 'eclipse',
    name: 'Eclipse',
    group: 'Bodies',
    description: 'The Moon over the Sun: a white corona in rays and long streamers, a rim of red',
    sets: {
      ...NEAR_STAR,
      cameraZoom: 11.1,
      blackHoleMass: 45335,
      systemSpeed: 0,
      systemFill: 0.01,
      starSystem: starSystemText([nearSun(), { name: 'Moon', mass: 0, radius: 1.02, closest: 44.4, tilt: 90.01, phase: 89.99, color: '#a8a49c' }]),
      sunActivity: 0.2,
      sunSource: 2.2,
      sunStrands: 16,
      sunLongitude: 40,
      sunRoll: -12,
      sunRange: 1.15,
      sunCorona: 1.4,
      sunPace: 0,
      starsBrightness: 1
    }
  },
  // A star like the Sun with no hole beside it: its worlds go round it in 3, 8, 18 and 37 seconds, so the inner ones are
  // seen to turn and the outer ones to travel, on planes a few degrees off each other. The outermost is heavy and far
  // enough out to keep a moon
  {
    id: 'planetary-system',
    name: 'Planetary System',
    group: 'Bodies',
    description: 'A star like the Sun and four worlds on tilted orbits, the outermost with a moon',
    sets: {
      ...SYSTEM_ALONE,
      lensingEnabled: false,
      ringEnabled: false,
      blackHoleSize: 0,
      gridLatticeUnit: 0.01,
      cameraZoom: 3.4,
      systemSpeed: 0.33,
      starSystem: starSystemText([
        { name: 'Sun', mass: 1, radius: 1.6, heat: 5800 },
        { name: 'Ember', mass: 0.0005, radius: 0.35, closest: 4.5, tilt: 62, node: 4, phase: 60, color: '#b5694a' },
        { name: 'Haven', mass: 0.002, radius: 0.55, closest: 8, tilt: 68, node: -3, phase: -110, color: '#5b86b5' },
        { name: 'Giant', mass: 0.01, radius: 1.1, closest: 13.5, tilt: 66, node: 2, phase: 150, color: '#d0b083', light: 2 },
        { name: 'Frost', mass: 0.008, radius: 0.7, closest: 22, tilt: 72, node: -6, phase: 20, color: '#9fc7d6', light: 6 },
        { name: 'Moon', mass: 0, radius: 0.2, round: 'Frost', closest: 1.15, tilt: 60, color: '#a8a49c', light: 6 }
      ])
    }
  },
  // Two holes 2.2 radii apart, a fifth past touching, that circle on the pair's own clock (Orbit Speed ends at 1,
  // E50) and never close (Inspiral 1 would merge them in some 3 s): a turn in 2.3 s, crests some 17 radii apart
  // rippling the whole sheet (knobs/companion.md, "Crests seen while the pair still circles far apart")
  {
    id: 'binary',
    name: 'Binary',
    group: 'Bodies',
    description: 'Two holes circle each other and their spiral wave ripples the whole sheet',
    sets: {
      fieldEnabled: false,
      cameraYaw: 0,
      cameraPitch: -55,
      blackHoleSize: 3.5,
      companionSize: 0.8,
      companionDistance: 2.2,
      companionWaves: 13.5,
      gridSheet: 1,
      gridCell: 3,
      gridDepth: 0.6,
      gridSpan: 1.8,
      gridLine: 1.5,
      gridWaveLift: 10,
      gridClearing: 1.6,
      gridClearingEdge: 4.2,
      gridThroatGlow: 2
    }
  },
  // A pair that closes by its own waves at twice nature's rate (Peters' law): slowly at first, then the
  // chirp, the merger and the ringing of the hole it leaves, over the sheet. The gap is the pair's state:
  // once merged it stays one hole until another preset has been applied. The sheet is lifted by the main well's
  // depth, which the merger makes 1.7 times deeper: at 65 degrees of tilt it rose past the camera there, which
  // saw it from below from then on
  {
    id: 'merger',
    name: 'Merger',
    group: 'Bodies',
    description: 'Two holes close by their own waves, faster and faster, merge and ring down',
    sets: {
      fieldEnabled: false,
      cameraYaw: 0,
      cameraPitch: -55,
      blackHoleSize: 6,
      companionSize: 0.8,
      companionDistance: 5,
      companionInspiral: 2,
      companionWaves: 13,
      ringdownAmplitude: 0.1,
      gridSheet: 0.6,
      gridCell: 3
    }
  },
  // A star twelve radii out, three tenths of the hole's mass, holds two worlds within a tenth of its distance from the
  // hole; a third goes round the hole itself, near enough for its image to bend. A turn takes the inner world a second
  // and a half, the third 7 and the star 43
  {
    id: 'worlds-round-a-hole',
    name: 'Worlds Round a Hole',
    group: 'Bodies',
    description: 'A star and its two worlds go round the hole; a third world circles close to the hole',
    sets: {
      ...SYSTEM_ALONE,
      blackHoleSize: 2,
      cameraZoom: 3.4,
      systemSpeed: 0.2,
      starSystem: starSystemText([
        { name: 'Sun', mass: 0.3, radius: 0.5, closest: 12, tilt: 68, node: 5, heat: 5400 },
        { name: 'Cinder', mass: 0.0003, radius: 0.1, round: 'Sun', closest: 0.8, tilt: 68, node: 5, phase: 30, color: '#b5694a' },
        { name: 'Haven', mass: 0.0003, radius: 0.14, round: 'Sun', closest: 1.35, tilt: 68, node: 5, phase: -120, color: '#5b86b5' },
        { name: 'Brink', mass: 0.0003, radius: 0.14, closest: 3.2, tilt: 68, node: 5, phase: 100, color: '#9fc7d6', light: 8 }
      ])
    }
  },
  // Two holes that circle in 4 s and a star round both in 24, far enough out that their turning does not throw it
  {
    id: 'triple',
    name: 'Triple',
    group: 'Bodies',
    description: 'A star goes round two black holes that circle each other',
    sets: {
      ...SYSTEM_ALONE,
      blackHoleSize: 2,
      cameraZoom: 3,
      companionSize: 0.8,
      companionDistance: 4,
      companionTilt: 65,
      companionSpeed: 0.33,
      systemSpeed: 0.33,
      starSystem: starSystemText([
        { name: 'Star', mass: 0.3, radius: 0.8, closest: 13, tilt: 62, node: -10, phase: -60, heat: 9000, light: 0.16 }
      ])
    }
  },
  // A star of three tenths of the hole's mass on a passage: it comes from behind at the upper left, is nearest the hole
  // at 8.5 s and leaves past the camera at the lower left by 13 s. The hole starts left of the middle, for the pull carries
  // it to the right, 3 % of the frame's short side a second from then on
  {
    id: 'flyby',
    name: 'Flyby',
    group: 'Bodies',
    description: 'A heavy star passes once and drags the hole along; Restart in Star System repeats it',
    sets: {
      ...SYSTEM_ALONE,
      blackHoleSize: 2,
      blackHoleX: 0.4,
      cameraZoom: 2.5,
      systemSpeed: 0.5,
      starSystem: starSystemText([
        { name: 'Star', mass: 0.3, radius: 1.2, closest: 8, eccentricity: 1.3, tilt: 70, phase: -115, heat: 4200 }
      ])
    }
  },
  // A star half a year after it exploded, drawn as it is (supernova.ts): the core's gas grown clear, lit by its cobalt,
  // in the threads of the envelope. Its flash, its front and its echo are off, so Blast Clock runs the whole of it, from
  // the breakout at 0.02 to the old remnant at 14; Progenitor Star at 0 s is the giant
  {
    id: 'supernova',
    name: 'Supernova',
    group: 'Bodies',
    description: 'A star half a year after it exploded: Blast Clock runs it from breakout to remnant',
    sets: {
      ...BLAST_ALONE,
      supernova: 1,
      star: 1,
      blast: 2.9,
      starRadiusStart: 0.12,
      starRadiusGrowth: 0,
      supernovaSize: 0.45,
      blackHoleFormed: 0,
      lensingFormed: 0
    }
  },
  // What such a star leaves some centuries on, as Webb photographed Cassiopeia A: the lace of the ejecta where the reverse
  // shock runs in through them, in the smoke of the shocked gas, before a field of blue stars. Seen by a long lens (Zoom),
  // as from afar, for near by its own near side streams at the camera; settings found against the photograph
  // (scripts/photo_match.mjs)
  {
    id: 'supernova-remnant',
    name: 'Supernova Remnant',
    group: 'Bodies',
    description: 'Centuries on, as Webb saw Cassiopeia A: a lace of ejecta in shocked smoke',
    sets: {
      ...BLAST_ALONE,
      supernova: 1,
      supernovaFilter: 2,
      supernovaSize: 0.2,
      supernovaSeed: 21,
      supernovaKnotLight: 1.84,
      supernovaKnotSize: 0.0017,
      supernovaHairs: 1.3,
      supernovaHaze: 3.3,
      blast: 10.8,
      starRadiusStart: 0.004,
      blackHoleFormed: 0,
      lensingFormed: 0,
      cameraZoom: 2,
      cameraYaw: 0,
      cameraPitch: 0,
      cameraFloat: 0,
      skyLight: 1,
      skySize: 1760,
      starsBrightness: 1,
      starTelescope: 2,
      starCount: 1054,
      starSteep: 0.94,
      starGiants: 0,
      starClumps: 0.2,
      starHeat: 16000,
      starHeatSpread: 0.8,
      starTint: 2.35,
      starsSize: 0.95,
      starHalo: 0.6,
      starFlare: 0
    }
  },
  // The same star's remnant some twelve thousand years on, as Hubble photographed the Veil: the shock's folded front and the
  // net of cooled gas behind it at the shell's edge, through a long lens, in Hubble's colours. Zoomed, the sky's stars
  // would stand as far apart as the zoom, so their sphere is wide
  {
    id: 'veil-nebula',
    name: 'Veil Nebula',
    group: 'Bodies',
    description: 'An old supernova\'s shock seen edge on: ribbons and lace in Hubble\'s colors',
    sets: {
      ...BLAST_ALONE,
      supernova: 1,
      blast: 14,
      supernovaSize: 0.31,
      supernovaFilter: 1,
      supernovaSeed: 16,
      supernovaSheets: 1.1,
      supernovaFolds: 0.25,
      supernovaLopsided: 0,
      supernovaKnots: 0,
      supernovaHaze: 0,
      blackHoleSize: 1,
      blackHoleFormed: 0,
      lensingFormed: 0,
      cameraYaw: 0,
      cameraPitch: 0,
      cameraZoom: 13,
      cameraX: -25.7,
      cameraY: 32.2,
      cameraFloat: 0,
      skyLight: 1,
      skySize: 20000,
      starTelescope: 1,
      starsBrightness: 1,
      starsSize: 1.1,
      starCount: 90,
      starSteep: 0.6,
      starGiants: 3,
      starPairs: 0.1,
      starHeatSpread: 0.6,
      starSpikes: 0.5,
      starSpikeTurn: 45,
      starFlare: 0,
      photoNoise: 0.014,
      photoReadNoise: 4,
      photoFringe: 0.3
    }
  },
  // V838 Monocerotis some two years after its outburst, as Hubble saw it: a short flash cuts through the dust the star shed, the
  // star left behind burns red in the hollow it blew, and turns the near lips orange. Blast Clock runs the flash through the shell
  {
    id: 'light-echo',
    name: 'Light Echo',
    group: 'Bodies',
    description: 'A star\'s flash crosses the dust it shed, as V838 Monocerotis\' did: Blast Clock moves it',
    sets: {
      ...BLAST_ALONE,
      skyLight: 1,
      blackHoleFormed: 0,
      lensingFormed: 0,
      blast: 3.2,
      lightCrossTime: 18,
      matterSpeed: 0.02,
      blackHoleSize: 1.2,
      echoPower: 10.3,
      echoPowerDecay: 60,
      echoDecay: 0.104,
      echoSwellMin: 0.005,
      echoFloor: 0,
      echoReach: 0.5,
      echoTintEase: 0.55,
      colorLight: '#dfe8cc',
      colorDust: '#d8642c',
      colorEmber: '#ff2440',
      dustVolume: 1,
      dustSeed: 63,
      dustShell: 0.33,
      dustShellDepth: 0.78,
      dustHollows: 0.7,
      dustThreads: 1.4,
      dustScale: 127,
      dustWarp: 0.7,
      dustRoughness: 0.9,
      dustContrast: 0.56,
      dustThreshold: 0.53,
      dustEdge: 0.3,
      dustDims: 1.28,
      dustStarlight: 0.02,
      dustCore: 0.15,
      dustHaze: 0.0005,
      remnantAt: 1,
      remnantDecay: 3600,
      remnantRadius: 0.004,
      starsBrightness: 2,
      starsSize: 2.05,
      starsSkyEven: 0,
      starTelescope: 1,
      starCount: 60,
      starSteep: 0.6,
      starGiants: 22,
      starGiantLight: 30,
      starClumps: 0.2,
      starHeat: 4300,
      starHeatSpread: 1.2,
      starHeatRise: 0.3,
      starTint: 1.8,
      starHalo: 2,
      starNeedles: 0.3,
      starSpikes: 1.4,
      starSpikeTurn: 22,
      photoNoise: 0.02,
      photoReadNoise: 4,
      photoFringe: 0.25,
      gradeShadows: '#07040c'
    }
  },

  // The Earth from a spacecraft (knobs/earth.md): places the space station's crew photographed, each under the sun of its
  // photograph and flown over as the station flies, and the whole disc from where the Sun and the Earth pull alike. A flight
  // that a photograph lights starts fifty kilometers before its place and ends while the frame still lies in it
  {
    id: 'nile-delta',
    name: 'Nile Delta',
    group: 'Earth',
    description: 'The delta and the sea at noon from the space station, clouds standing over them',
    sets: { ...EARTH_ALONE }
  },
  {
    id: 'red-sea',
    name: 'Red Sea',
    group: 'Earth',
    description: 'The Nile, Sinai and the Red Sea as the space station\'s crew photographed them',
    sets: {
      ...EARTH_ALONE, earthLatitude: 25.44, earthLongitude: 28.2, earthHeight: 422, earthLens: 34, earthDown: 31, earthHeading: 29.85, earthCourse: 43.5, earthStretch: 150, earthDissolve: 3,
      earthSunAt: 168.19, earthSunUp: 69.65, earthClouds: 0
    }
  },
  {
    id: 'pacific-dawn',
    name: 'Pacific Dawn',
    group: 'Earth',
    description: 'A front south of Alaska under a sun just risen, its light on the sea ahead',
    sets: {
      ...EARTH_ALONE, earthPlace: 2, earthLatitude: 47.52, earthLongitude: -167.77, earthLens: 36, earthDown: 23, earthHeading: 76.55, earthCourse: 66.8, earthStretch: 150, earthDissolve: 3,
      earthSunAt: 114.43, earthSunUp: 2.09, earthExposure: 0.2, earthWhite: 4800, earthContrast: 1.45, earthColor: 1, earthClear: 0, earthFalloff: 0.5
    }
  },
  {
    id: 'orbital-sunrise',
    name: 'Orbital Sunrise',
    group: 'Earth',
    description: 'The air edge on through a long lens before the sun is up: black, red, white, blue',
    sets: {
      ...EARTH_ALONE, earthPlace: 2, earthLatitude: 47.33, earthLongitude: -167.37, earthLens: 4.4, earthDown: 19.1, earthHeading: 89.28, earthCourse: 66.6, earthStretch: 160, earthDissolve: 3,
      earthSunAt: 89.39, earthSunUp: -21.86, earthExposure: 2, earthWhite: 5770, earthContrast: 1.15, earthColor: 1, earthClear: 1.6, earthFalloff: 0.5
    }
  },
  {
    id: 'whole-earth',
    name: 'Whole Earth',
    group: 'Earth',
    description: 'The sunlit disc from a million and a half kilometers, its day four minutes long',
    sets: {
      ...EARTH_ALONE, earthPlace: 0, earthLatitude: 11.7, earthLongitude: 14.25, earthHeight: 1490814, earthLens: 0.62, earthDown: 90, earthHeading: 0, earthSunAt: 158, earthSunUp: 83.1,
      earthTime: 360, earthStretch: 0, earthNight: 0.01, earthExposure: 0.55, earthContrast: 1.2, earthColor: 1, earthClear: 0.9, earthFalloff: 0
    }
  },
  // The scene's own title, arrived by fading in, over the default flight: light behind the lens, which the
  // hole bends, in a film's frame (bars, dark corners, grain, a fringe) under the two-colour grade of the
  // guide's recipe "A film's own colour". One line over a hole small enough that the lens bows the words and tears none;
  // Play in the Title card drops them into the hole
  {
    id: 'title-card',
    name: 'Title Card',
    group: 'Show',
    description: 'A film frame: a title the lens bends, bars, grain and a two-colour grade',
    sets: {
      title: 1,
      titleEntrance: 1,
      titleText: 'EVENT HORIZON',
      titleSize: 0.5,
      titleOffset: -0.2,
      titleGlow: 1.6,
      titleDust: 0.2,
      titleFringe: 0,
      blackHoleSize: 5,
      letterbox: 0.11,
      vignette: 0.4,
      filmGrain: 0.04,
      lensFringe: 3,
      gradeShadows: '#061420',
      gradeTint: '#ffd9b0'
    }
  },
  // A flight no hand flies, all of it loops by formulas (loop_formula.ts): the traced disc's own look (Traced Disc above), the
  // camera round it once in 18 seconds, over the disc and under it, rolled right over between two sways, in and out by a
  // path. Every formula closes, so the round has no seam
  {
    id: 'barrel-roll',
    name: 'Barrel Roll',
    group: 'Show',
    description: 'A dizzy flight over and under a glowing disc, the camera led by formulas in one endless round',
    sets: {
      fieldEnabled: false,
      starsBrightness: 1.5,
      blackHoleSize: 2.5,
      cameraZoom: 4,
      cameraYaw: 0,
      cameraPitch: -80,
      cameraFloat: 0,
      ...TRACED_FLOW,
      loops: loopsText([
        { key: 'cameraYaw', formula: 'from + 360 * u - 25 * sin(2 * turn)', seconds: 18 },
        { key: 'cameraPitch', formula: 'from + 60 * sin(turn)', seconds: 18 },
        { key: 'cameraRoll', formula: 'from + 360 * ease(2.5 * u - 1) + 35 * sin(2 * turn)', seconds: 18 },
        { key: 'cameraMoveIn', formula: 'path(-3, 4, 0, 6)', seconds: 18 },
        { key: 'cameraLookYaw', formula: 'from + 12 * sin(3 * turn)', seconds: 18 }
      ])
    }
  },
  // A shape of the field: the matter seen near a four-pointed star falls into it as toward a hole and
  // circles its place, while the rest flies on past a hole held aside with a short reach (the row "gather
  // into a word, a figure or a picture" of craft/field.md). Shape Morph melts the star into a ring, which turns
  // to face the camera (Face Camera) while the flight is seen as the volume it is
  {
    id: 'particle-figure',
    name: 'Particle Figure',
    group: 'Show',
    description: 'The field gathers into a star and circles in place; Shape Morph melts it into a ring',
    sets: {
      cameraYaw: 25,
      cameraPitch: 10,
      blackHoleX: 0.84,
      blackHoleY: 0.72,
      blackHoleSize: 5,
      gravityReach: 5,
      numParticles: 40000,
      shape: 1,
      shapeShare: 0.6,
      shapeSize: 0.45,
      shapeA: STAR_PATH,
      shapeB: RING_PATH
    }
  }
]
