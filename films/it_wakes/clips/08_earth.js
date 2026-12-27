// Если она проснётся, clip 8 of films/it_wakes/it_wakes.json: what of its light would reach us. The glint in the
// Galaxy's middle sinks and reddens in the dust between; the hard X-rays that come through stand beside the quiet
// Sun's, as bright, over the Earth of today with its cities lit.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/08_earth.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak */
const LINES = {
  danger: 'Опасно ли это для нас? Почти весь её свет застрянет в пыли Галактики. Долетит жёсткий рентген, примерно столько же, сколько идёт от спокойного Солнца.'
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
const START = 0.2
const DUST = START + heard('danger', 'застрянет', 0.3) - 0.3
const LANDS = START + heard('danger', 'Долетит', 0.52)
const END = START + long('danger') + 0.5
const ease = (s, from, seconds) => { const x = Math.min(1, Math.max(0, (s - from) / seconds)); return x * x * (3 - 2 * x) }
// The Galaxy's middle, as the camera turns from it to the Earth: where it stands on the frame at each second
const middle = s => [0.5 + 0.3 * ease(s, LANDS - 0.9, 1.5), 0.36 - 0.16 * ease(s, LANDS - 0.9, 1.5)]
const there = { mx: s => middle(s)[0], my: s => middle(s)[1] }
film({
  size: 'vertical', fps: 60, seed: 4, platforms: 'all', warmup: 0,
  // The sky an X-ray telescope sees, clip 3's: its dust lets the hard rays through
  settings: { ...SKY, ...looking(...middle(0)), gradeSaturation: 0, gradeTint: '#a9d4ff', gradeExposure: -0.7, galaxy: 0.7, galaxyDust: 0.1 }
})
meanwhile(() => { drive({ cameraYaw: s => looking(...middle(s)).cameraYaw, cameraPitch: s => looking(...middle(s)).cameraPitch }, END) })
// Its whole light, blinding and white, reddens in the dust and dims as it does: white, amber, red, out; the X-rays stay
const step = (from, seconds, to, out) => s => ease(s, from, seconds) * (1 - ease(s, to, out))
halo(['mx', 'my'], '#d8240c', 0.34, s => 0.62 * step(DUST + 1.1, 0.8, DUST + 2.1, 1.3)(s), END, there, '#ff7a4a')
halo(['mx', 'my'], '#ff7a2a', 0.55, s => 0.8 * step(DUST + 0.45, 0.7, DUST + 1.2, 0.9)(s), END, there, '#ffc890')
halo(['mx', 'my'], '#fff0d8', 0.95, s => Math.min(1, 0.4 + s) * (1 - ease(s, DUST, 1.25)), END, there)
const xrays = s => 0.8 * ease(s, LANDS - 0.2, 0.8)
halo(['mx', 'my'], XRAY, 0.24, xrays, END, there)
halo([0.2, 0.2], XRAY, 0.24, xrays, END)
// Lit from where the Sun stands in the frame; past the dusk its cities are lit
draw({ kind: 'globe', src: 'films/pictures/earth_map.jpg', near: { src: 'films/pictures/earth_near.jpg', box: [-21, -8, 70, 75] }, lights: 'films/it_wakes/earth_night.jpg',
  // The sands' own colour that day, after EPIC's photograph of the whole Earth
  photo: { src: 'films/pictures/earth_colour.jpg', face: [11.7, 14.25], height: 1490814, angle: 0.655929, look: [90, 0] }, center: [0.5, 'y'], width: 0.86, face: [28, 'east'], light: [-0.72, 0.4], night: 0.01, air: 1, exposure: 0.55, contrast: 1.2, clear: 0.9, fade: 0.01,
  values: { y: s => 1.5 - 1 * ease(s, LANDS - 0.9, 1.7), east: s => 44 - 2.2 * s } }, END)
shot('what gets through', () => {
  at(LANDS + 0.4, () => {
    caption('Солнце', END - now() - 0.1, { at: [0.2, 0.255], font: 'noto', size: 0.034, color: INK, fade: 0.4, plate: 'auto' })
    caption('чёрная дыра', END - now() - 0.1, { at: [0.8, 0.255], font: 'noto', size: 0.034, color: INK, fade: 0.4, plate: 'auto' })
    small('жёсткий рентген у Земли', END - now() - 0.1, { at: [0.5, 0.14], plate: 'auto' })
  })
  wait(START)
  say('danger')
  until(END)
})
