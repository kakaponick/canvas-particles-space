// Если она проснётся, clip 6 of films/it_wakes/it_wakes.json: the cone of radiation reaches the Magellanic Stream.
// To scale: 1% of the short side is 1.67 kiloparsecs, the Galaxy's disc 9% in radius (15 kpc), the Stream
// 45% out (75 kpc), the cone 60 degrees wide and leaning 15 from the pole (Bland-Hawthorn et al., 2019).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/06_stream.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  stream: 'Её излучение дотянулось до Магелланова Потока. Это хвост газа далеко за краем Галактики, и следы той засветки видны до сих пор.'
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
const START = 0.3
const REACH = START + heard('stream', 'Потока', 0.32)
const END = START + long('stream') + 0.5
// The Stream is gas in space (gas.py), frayed filaments and clouds from the Magellanic Clouds under the pole and up the far
// side: the field holds it, and hydrogen's red light and the cone are laid on it from the same measures, the Galaxy's
// middle in their middle. A kiloparsec is KPC of the short side. The hole is far too small to be seen from here, so there is
// none, and what lies on the Galaxy's middle is laid at its place in the frame, 14 degrees over the camera's line
const KPC = 0.006
const SIDE = 240 * KPC
const MIDDLE = [0.5, 0.5 - Math.tan(14 * Math.PI / 180) / 2]
film({
  size: 'vertical', fps: 60, seed: 4, platforms: 'all', warmup: 2,
  settings: {
    ringEnabled: false, lensingEnabled: false, blackHoleSize: 0, gridLatticeUnit: 0.01, blackHoleY: 0.5, cameraLookPitch: -14, cameraYaw: 0, cameraPitch: -80, cameraFloat: 0,
    starsBrightness: 1, starDensity: 0.25, starsTwinkle: 0,
    galaxy: 1, galaxySize: 18, galaxyPace: 0, galaxyTilt: 180, galaxyTurn: 60,
    baseSpeed: 0, gravityStrength: 0, numParticles: 196500, baseBrightness: 0, particleSize: 2.4, particleSizeMin: 5, trailIntensity: 0.3,
    colorPalette: [{ r: 168, g: 186, b: 224, enabled: true, percent: 100 }],
    shapeA: 'points:films/it_wakes/stream.f32', shape: 1, shapeFace: 1, shapeX: 0.5, shapeY: 0.374, shapeSize: 200 * KPC * 1080 / 1920, shapeSpread: 0.004, shapeReach: 110, shapeCore: 3, shapeShare: 1, shapeGather: 0.001, shapeBounce: 0, shapeStir: 0, minOpacity: 0, particleLightSpread: 0,
    bloom: 1.2, bloomThreshold: 0.5, filmGrain: 0.04
  }
})
// Finer than the slider's step, so by a track
const LIGHT = 0.0075
meanwhile(() => { drive({ baseBrightness: () => LIGHT }, END) })
meanwhile(() => { until(START); to({ galaxyCore: 6000 }, 0.35, 'in'); to({ galaxyCore: 40 }, 3, 'out') })
const ease = (s, from, seconds) => { const x = Math.min(1, Math.max(0, (s - from) / seconds)); return x * x * (3 - 2 * x) }
const OVER = START + heard('stream', 'следы', 0.72)
// The radiation runs out along the axis both ways, and goes out as the flare is over; the gas it fell on still glows
draw({ kind: 'image', src: 'films/it_wakes/cone.webp', center: MIDDLE, width: 'w', opacity: 'o', fade: 0.01,
  values: { w: s => SIDE * (0.06 + 0.94 * ease(s, START, REACH - START + 0.2)), o: s => ease(s, START, 0.3) * (1 - ease(s, OVER, 1.3)) } }, END)
draw({ kind: 'image', src: 'films/it_wakes/stream_lit.webp', center: MIDDLE, width: SIDE, opacity: 'o', fade: 0.01, values: { o: s => ease(s, REACH - 0.2, 1.3) } }, END)
shot('the cone and the Stream', () => {
  at(REACH, () => { caption('Магелланов\nПоток', END - REACH - 0.2, { at: [0.17, 0.6], font: 'unbounded', size: 0.028, weight: 600, color: INK, fade: 0.4 }) })
  at(START + 0.1, () => { caption('Галактика', END - START - 0.3, { at: [0.17, 0.372], font: 'noto', size: 0.032, color: '#d8dfe8', fade: 0.4 }) })
  wait(START)
  say('stream')
  until(END)
})
