// Если она проснётся, clip 10 of films/it_wakes/it_wakes.json: the Large Magellanic Cloud falls into the Galaxy, its
// gas runs to the centre and the hole wakes. The Cloud rides the scene's second hole (Cautun et al., 2019); the arms
// it stirs light up with new stars, and the middle burns.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/10_cloud.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak */
const LINES = {
  cloud: 'Разбудить её может Большое Магелланово Облако. Через два с лишним миллиарда лет оно врежется в нашу Галактику,',
  gas: 'погонит газ к центру, и дыра, по расчётам, снова начнёт есть.'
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
const CLOUD = long('cloud')
const GAS = long('gas')
const START = 0.25
const HIT = START + heard('cloud', 'врежется', 0.78) + 0.2
const GAS_AT = START + CLOUD + 0.15
const WAKE = GAS_AT + heard('gas', 'снова', 0.72)
const END = GAS_AT + GAS + 1.1
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0.1, blackHoleY: 0.44, cameraYaw: -14, cameraPitch: -64, cameraFloat: 0.3,
    starsBrightness: 0.5, starDensity: 0.2, starsTwinkle: 0, flowDimmest: 0.05, flowTraceDoppler: 0,
    galaxy: 1, galaxySize: 104, galaxyPace: 14, galaxyTilt: 0, galaxyTurn: 0, colorLight: XRAY, galaxyFrontDepth: 7, galaxyFrontLight: 2,
    // The Cloud, a small ragged galaxy: a bar of old stars and young blue ones round it. The disc is seen from its
    // south, the Cloud's side (Tilt 0).
    // It comes down on the disc from over it, as its orbit, nearly polar, does
    companionSize: 0.2, companionDistance: 600, companionPhase: 48, companionTilt: 90, companionNode: 0, flowArmTurn: 0,
    flowA: 4, flowACount: 16000, flowAPair: 1, flowAFrom: 60, flowATo: 60, flowASpread: 118, flowATilt: 38, flowANode: 40, flowASwirl: 0.02, flowAFalloff: 1, flowALife: 60, flowATrail: 0.02, flowASize: 1.2, flowAThick: 0.3, flowABell: 1, flowAColor: '#ffe6c4',
    flowB: 3.2, flowBCount: 40000, flowBPair: 1, flowBFrom: 220, flowBTo: 220, flowBSpread: 430, flowBTilt: 38, flowBNode: 40, flowBSwirl: 0.02, flowBFalloff: 1, flowBLife: 60, flowBTrail: 0.02, flowBSize: 1.2, flowBThick: 0.14, flowBBell: 1, flowBArms: 1, flowBArmWidth: 0.42, flowBArmPitch: 26, flowBColor: '#c4d8ff',
    flowC: 6, flowCCount: 24000, flowCPair: 1, flowCFrom: 290, flowCTo: 290, flowCSpread: 570, flowCTilt: 38, flowCNode: 40, flowCSwirl: 0.02, flowCFalloff: 1, flowCLife: 60, flowCTrail: 0.02, flowCSize: 1.2, flowCThick: 0.16, flowCBell: 1, flowCArms: 2, flowCArmWidth: 0.4, flowCArmPitch: 32, flowCColor: '#9fc2ff',
    bloom: 1.2, bloomThreshold: 0.5, filmGrain: 0.04
  }
})
const rise = (s, from, seconds) => { const x = Math.min(1, Math.max(0, (s - from) / seconds)); return x * x * (3 - 2 * x) }
meanwhile(() => { to({ cameraPitch: -52, cameraYaw: 10 }, END) })
// Struck, the disc is stirred: its arms break up and light with new stars and their hydrogen
meanwhile(() => {
  drive({
    galaxyRagged: s => 1 + 1.4 * rise(s, HIT, 3), galaxyYoungLight: s => 1 + 1.8 * rise(s, HIT, 3), galaxyHydrogenLight: s => 1 + 7 * rise(s, HIT, 3),
    galaxyCore: s => 1 + 300 * rise(s, HIT + 1, WAKE - HIT - 1) + 9000 * rise(s, WAKE, 0.45), galaxyFront: s => s < WAKE ? 0 : 0.5 + 22 * (s - WAKE)
  }, END)
})
shot('the Cloud comes', () => {
  meanwhile(() => { to({ companionDistance: 90 }, HIT, 'in') })
  at(START + heard('cloud', 'Большое', 0.2) - 0.6, () => { caption('Магелланово Облако', START + heard('cloud', 'Через', 0.42) - now() - 0.1, { plate: 'auto', at: 'companion', angle: 90, font: 'noto', size: 0.032, color: '#cfe0ff', fade: 0.4 }) })
  at(START + heard('cloud', 'Через', 0.42), () => { fact('через *{2,4 млрд лет}', WAKE - now()) })
  wait(START)
  say('cloud')
  until(GAS_AT)
})
shot('it wakes', () => {
  // Torn apart, the Cloud's gas falls in along the disc: flow B goes over to a winding fall into the middle
  at(HIT, () => { meanwhile(() => { to({ flowA: 0, flowC: 0 }, 0.9) }); to({ flowB: 0 }, 0.2) })
  at(HIT + 0.95, () => { set({ companionSize: 0 }) })
  at(HIT + 0.2, () => {
    set({ flowBPair: -1, flowBCount: 40000, flowBTilt: 0, flowBNode: 0, flowBFrom: 330, flowBTo: 8, flowBSpread: 140, flowBArms: 1, flowBArmWidth: 0.3, flowBArmPitch: 90, flowBSwirl: 1, flowBFalloff: 1, flowBLife: 3, flowBTrail: 0.24, flowBThick: 0.05 })
    to({ flowB: 2 }, 0.35)
    to({ flowBArmWidth: 1 }, Math.max(0.3, WAKE - now()))
    to({ flowB: 1 }, 0.8)
  })
  say('gas')
  until(END)
})
