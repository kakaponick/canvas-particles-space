// Если она проснётся, clip 2 of films/it_wakes/it_wakes.json: the light of one flare crosses the Galaxy to us. The
// Galaxy is the scene's own, the flash its middle and a front of light that lights its gas as it goes.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/02_flash.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak */
const LINES = {
  flash: 'И однажды она вздрогнула всерьёз. Лет двести назад до Земли долетел свет её вспышки.'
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
// To scale: the disc, 30 kiloparsecs, is WIDE per cent of the frame's short side; the Sun stands 8.2 out, 26 700 light
// years from the middle. A place in its plane is told in the hole's radii, a tenth of a per cent each
const WIDE = 128
const SUN = 8.2 / 30 * WIDE * 10
const SUN_AT = 236 * Math.PI / 180
// Seen from its north, where it turns clockwise: Tilt 180, at which the bar lies at 180 less Turn; its near end is 27
// degrees from the line to the Sun, on the side the longitudes grow to
const TURN = 27 - 236 + 180
const START = 0.5
const ARRIVE = START + heard('flash', 'Земли', 0.72)
const END = Math.max(ARRIVE + 1.1, START + long('flash') + 0.45)
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingEnabled: false, gridSheet: 0.01, gridDepth: 0, blackHoleSize: 0.1, blackHoleY: 0.42, cameraYaw: -10, cameraPitch: -62, cameraFloat: 0.3,
    starsBrightness: 0.5, starDensity: 0.2, starsTwinkle: 0, skyLight: 1,
    galaxy: 1, galaxySize: WIDE, galaxyPace: 0, galaxyTilt: 180, galaxyTurn: TURN, colorLight: XRAY, galaxyFrontDepth: 3.5, galaxyFrontLight: 3,
    bloom: 1.2, bloomThreshold: 0.5, filmGrain: 0.04
  }
})
const place = (dx, dy) => ({ sheet: [SUN * Math.cos(SUN_AT) + dx * 10, SUN * Math.sin(SUN_AT) + dy * 10] })
const sun = place(0, 0)
meanwhile(() => { to({ cameraPitch: -50, cameraYaw: 6 }, END) })

shot('the flash crosses the Galaxy', () => {
  draw({ kind: 'circle', center: sun, radius: 5, fill: '#ffffff', color: '#ffffff', width: 0.002, glow: 0.012 }, END)
  caption('мы здесь', END, { at: place(0, -5), font: 'unbounded', size: 0.028, weight: 600, color: INK, plate: 'auto', fade: 0.4 })
  const run = ARRIVE - START - 0.6
  meanwhile(() => { until(START + 0.3); to({ galaxyCore: 9000 }, 0.35, 'in'); to({ galaxyCore: 60 }, 2.2, 'out') })
  at(START + 0.6, () => {
    fact('*{#{years:0} 000} лет в пути', END - now(), { values: { years: s => 26 * Math.min(1, s / run) } })
    drive({ galaxyFront: s => 0.5 + 26.2 * s / run }, END - now())
  })
  // The front has reached us
  at(ARRIVE, () => { draw({ kind: 'circle', center: sun, radius: 'r', color: XRAY, width: 0.003, glow: 0.02, opacity: 'o', values: { r: s => 6 + 50 * s, o: s => Math.max(0, 1 - s / 0.9) } }, 0.95) })
  wait(START)
  say('flash')
  until(END)
})
