// Если она проснётся, clip 3 of films/it_wakes/it_wakes.json: the flash over the Earth, two hundred years ago. In
// X-rays the Galaxy's middle outshines the sky; to the eye the same sky stands as it was, its middle behind the
// dust. No lights of cities on the night side: there were none.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/03_unseen.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak */
const LINES = {
  bright: 'В рентгене дыра стала примерно в миллион раз ярче обычного.',
  unseen: 'Её никто не заметил. Глаз не видит рентген, да и воздух его не пропускает.'
}

// ---- the film's kit: the same text in every clip of films/it_wakes/it_wakes.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: X-rays are the cold blue, whether they fly, echo or fall on the
// Earth; hydrogen they light is its own red; starlight and hot gas are warm
const XRAY = '#9fd8ff'
const INK = '#eef2f7'
// Until a voice has spoken a line it takes what its words would at 135 a minute
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 135).toFixed(1)
// Marks where a line starts, which is where the voice is laid, and tells its length. A line no voice has spoken
// yet is still drawn as subtitles, its words spread by their letters
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
// The one number of a shot, over the picture
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.17], font: 'unbounded', size: 0.044, weight: 600, color: INK, accent: XRAY, fade: 0.35, ...more })
// A quiet word beside what it names, or what a picture is
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.225], font: 'noto', size: 0.037, color: '#c6d1df', fade: 0.35, ...more })
// A light too bright for its size, as an eye or a telescope sees one: a white point whose glare thins evenly to nothing,
// one picture, so it has no rings. `share` is its strength at each second, `reach` the glare's radius in the unit of its place
const halo = (center, color, reach, share, seconds, values = {}, core = '#ffffff') => {
  const stops = Array.from({ length: 41 }, (_, i) => {
    const u = i / 40
    const light = Math.min(1, 0.95 * Math.exp(-((u / 0.03) ** 2)) + 0.7 / (1 + (u / 0.1) ** 1.8)) * (1 - u * u) ** 2
    return `<stop offset="${u}" stop-color="${u < 0.03 ? core : color}" stop-opacity="${light.toFixed(4)}"/>`
  }).join('')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="2048" height="2048" viewBox="0 0 2 2"><defs><radialGradient id="g">${stops}</radialGradient></defs><circle cx="1" cy="1" r="1" fill="url(#g)"/></svg>`
  draw({ kind: 'image', src: 'data:image/svg+xml,' + encodeURIComponent(svg), center, width: 'w', opacity: 'o', fade: 0.01,
    values: { ...values, w: s => 2 * reach * (0.35 + 0.65 * share(s)), o: s => Math.min(1, 1.6 * share(s)) } }, seconds)
}
// The sky the Earth has: the Milky Way from the Sun's place, 26 700 light years from its middle, its bar 27 degrees off the
// line to it (Tilt, Tilt Direction and Turn, worked out from layGalaxyView), leaning as it does over a horizon. Its middle
// is far behind the scene, so where the frame shows it is the camera's turn alone: looking(x, y) puts it at that place
const SKY = {
  fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0.1, cameraFloat: 0,
  galaxy: 0.65, galaxySize: 30000, galaxyAway: 26.7, galaxyTilt: 90, galaxyNode: -145, galaxyTurn: -82, galaxyPace: 0, galaxySeed: 4, galaxyHydrogenLight: 0,
  starsBrightness: 1.6, starDensity: 0.35, starsTwinkle: 0, starsSize: 1.4, gradeContrast: 1.9, gradeExposure: 0, bloom: 1.2, bloomThreshold: 0.5, filmGrain: 0.04
}
const looking = (x, y) => ({ cameraYaw: Math.atan((0.5 - x) / 0.883) * 180 / Math.PI, cameraPitch: Math.atan((0.498 - y) / 0.497) * 180 / Math.PI })
// The hole wherever it stands near: its gas is the field itself, in orbit by the hole's pull alone, colliding, glowing
// by its heat, both its images seen along the bent rays. ASLEEP and AWAKE are how much light it gives and how hot
// its inner ring is: nature's ratio is hundreds of millions, which no screen holds, so the words say it
const HOLE = {
  blackHoleSize: 5, blackHoleY: 0.5, cameraLookPitch: -7, ringEnabled: false, numParticles: 160000, baseSpeed: 0, fieldOrbit: 1, fieldOrbitRadius: 3.4, fieldOrbitSpread: 4.2,
  fieldCollisions: 1, fieldPressure: 0.05, fieldOrbitHeat: 0.6, particleSize: 0.8, particleSizeMin: 0.8,
  starsBrightness: 2, starDensity: 0.4, starsTwinkle: 0, starsSize: 1.4, nebula: 0.7, nebulaReach: 0, nebulaLit: 1, nebulaScatter: 2, nebulaDust: 6, nebulaSize: 24,
  nebulaStarlight: '#d8a071', nebulaDrift: 0, bloom: 1.5, bloomThreshold: 0.4, filmGrain: 0.04
}
const ASLEEP = { lightEnergy: 0.09, discKelvin: 3600 }
const AWAKE = { lightEnergy: 0.5, discKelvin: 8500 }
// A flare: a hot spot on a circle 1.6 radii out, where GRAVITY followed one, seen by the same bent light as the disc,
// its arm carried round with the gas; up in half a second and down in one, before it
// turns away from us
const FLARE = {
  flowTrace: 1, flowTraceHeat: 0, flowTraceHide: 0, flowB: 0, flowBCount: 9000, flowBFrom: 1.6, flowBTo: 1.6, flowBSpread: 0.3, flowBSwirl: 0.6, flowBLife: 0.35, flowBTrail: 0.16,
  flowBSize: 0.8, flowBThick: 0, flowBBell: 1, flowBArms: 1, flowBArmWidth: 0.04, flowBArmPitch: 90, flowBColor: '#ffe6c4'
}
const flare = (peak, start) => { at(start, () => { to({ flowB: peak }, 0.5, 'out'); to({ flowB: 0 }, 0.9, 'in') }) }
const circling = (angle, end, period = 2.6) => {
  while (now() < end - 0.05) {
    const seconds = Math.min((180 - angle) / 360 * period, end - now())
    to({ flowArmTurn: angle + seconds * 360 / period }, seconds, 'linear')
    set({ flowArmTurn: -180 })
    angle = -180
  }
}
// The stars of its cluster, on orbits tipped every way
const STARS = {
  orbitCount: 26, orbitSize: 11, orbitEccentricity: 0.72, orbitSizeSpread: 0.6, orbitEccentricitySpread: 0.3, orbitInclination: 90, orbitTrail: 5, orbitStarSize: 3, orbitClosest: 6
}
// ---- end of the kit ----
const BRIGHT = long('bright')
const UNSEEN = long('unseen')
const START = 0.15
const END = START + BRIGHT + 0.35 + UNSEEN + 0.5
const PEAK = START + heard('bright', 'миллион', 0.55)
const EYE = START + BRIGHT + 0.35 + heard('unseen', 'Глаз', 0.3) - 0.2
// What an X-ray telescope sees, and the eye: one sky, its colours and the glint in its middle
// Hard X-rays go through the dust; the eye's light does not, so to the eye the middle is behind dark clouds
const XRAYS = { gradeSaturation: 0, gradeTint: '#a9d4ff', gradeExposure: -1, galaxy: 0.7, galaxyDust: 0.1 }
const BY_EYE = { gradeSaturation: 1, gradeTint: '#ffffff', gradeExposure: -0.7, galaxy: 0.75, galaxyDust: 1 }
// The Galaxy's middle as the camera leans to it: where it stands on the frame at each second
const middle = s => [0.5 - 0.03 * s / END, 0.29 + 0.012 * s / END]
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: { ...SKY, ...looking(...middle(0)), ...XRAYS }
})
meanwhile(() => { drive({ cameraYaw: s => looking(...middle(s)).cameraYaw, cameraPitch: s => looking(...middle(s)).cameraPitch }, END) })
// The glint: up a millionfold as a screen can say it, gone from the picture as the eye takes over
const glint = s => Math.min(1, 0.05 + 0.95 * Math.max(0, (s - 0.6) / (PEAK - 0.6)) ** 2) * (s < EYE ? 1 : Math.max(0, 1 - (s - EYE) / 0.5))
halo(['mx', 'my'], XRAY, 0.75, glint, END, { mx: s => middle(s)[0], my: s => middle(s)[1] })
// The Earth under it as the space station's crew photographed it: ISS064-E-53173, 4 April 2021, the Nile, its delta and Sinai, clouds over the
// Levant. The camera flies north-east over that place as the station did, 7.2 km of ground a second; its fine shades, its haze and its clouds are
// the photograph's
const flown = s => 7.2 * (s - END * 0.3) / 111.2
// Beside the sunlit Earth a camera shows a black sky, and the higher over it the more of the Galaxy: a shade round the edge's own circle, over the
// sky and under the globe
const EDGE = { x: 1.1917, y: 4.3656, reach: 7.034, over: 0.42 }
const shade = Array.from({ length: 25 }, (_, i) => `<stop offset="${((EDGE.reach + EDGE.over * i / 24) / (EDGE.reach + EDGE.over)).toFixed(5)}" stop-opacity="${(0.94 * (1 - i / 24) ** 1.6).toFixed(4)}"/>`).join('')
draw({ kind: 'image', center: [EDGE.x, EDGE.y], width: 2 * (EDGE.reach + EDGE.over), fade: 0, src: 'data:image/svg+xml,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="4096" height="4096" viewBox="0 0 2 2"><defs><radialGradient id="g">${shade}</radialGradient></defs><circle cx="1" cy="1" r="1" fill="url(#g)"/></svg>`) }, END)
// There from the first frame: with any fade it is not in it, and the cut blinks
draw({ kind: 'globe', src: 'films/pictures/earth_map.jpg', near: [{ src: 'films/pictures/nile_ground.jpg', box: [12, 14, 46, 46] },
    { src: 'films/pictures/sinai_ground.jpg', water: 'films/pictures/sinai_water.png', box: [28.5, 23.5, 37.5, 31.5] }],
  sea: { src: 'films/pictures/nile_water.png', box: [12, 14, 46, 46], wind: 25 },
  photo: { src: 'films/pictures/nile_light.jpg', face: [25.7640, 28.5104], height: 422.19, angle: 50.5979, look: [39.2767, 30.3697], turn: -11.8936 },
  face: ['north', 'east'], turn: 6, orbit: { height: 422.2, angle: 62, falloff: 0.3, look: [25, 38], sun: [169.3, 69.4] },
  night: 0, parallax: 8, air: 1, exposure: 0.22, white: 5760, contrast: 1.3, saturation: 1.45, clear: 0.7, fade: 0,
  values: { north: s => 25.7640 + 0.758 * flown(s), east: s => 28.5104 + 0.652 / 0.9 * flown(s) } }, END)

shot('a glint in X-rays', () => {
  wait(START)
  at(START + 0.1, () => { small('глазами рентгеновского телескопа', START + BRIGHT + 0.2 - now(), { at: [0.5, 0.14], plate: 'auto' }) })
  at(PEAK, () => { fact('*{× 1 000 000}', EYE - now() - 0.1, { plate: 'auto', at: [0.5, 0.178] }) })
  say('bright')
  until(START + BRIGHT + 0.35)
})
shot('nothing to see', () => {
  at(EYE, () => { small('а так это видел глаз', END - EYE - 0.2, { plate: 'auto', at: [0.5, 0.14] }) })
  at(EYE, () => { to(BY_EYE, 0.6) })
  say('unseen')
  until(END)
})
