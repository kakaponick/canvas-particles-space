// Если она проснётся, clip 9 of films/it_wakes/it_wakes.json: the edge of the Earth. The X-rays come down one by one
// and go out high in the air, each in a small flash; the ozone under them thins.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/09_air.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak, random */
const LINES = {
  air: 'До земли он не доберётся: его остановит воздух. А вот озоновому слою, возможно, достанется.'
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
const END = START + long('air') + 0.7
const HIT = START + heard('air', 'озоновому', 0.62)
const OZONE = '#7ff0c8'
// Beside the lit Earth the sky is black, with its few brightest stars, as every photograph from orbit has it
film({ size: 'vertical', fps: 60, seed: 4, platforms: 'all', warmup: 0, settings: { ...SKY, galaxy: 0, starsBrightness: 1.3, starDensity: 0.1, gradeContrast: 1 } })
// The Earth's edge: a ball 3.4 short sides wide whose top stands at 0.6 of the frame's height; heights over it in
// short sides, the air drawn some ten times as thick as it is
const R = 1.7
const TOP = 0.6
const HIGH = 1920 / 1080
const middle = [0.5, TOP + R / HIGH]
const AIR = 0.2
const over = (x, height) => TOP + (R - Math.sqrt((R + height) ** 2 - (x - 0.5) ** 2)) / HIGH
// The air, thinning upward by its own scale height: each layer a whole number of steps wide, so one ends just where
// another begins and they lie as one light
const LAYERS = 60
const OVER = 6
const hex = i => '#' + [63 + 80 * Math.exp(-i / 12), 134 + 62 * Math.exp(-i / 12), 250].map(c => Math.round(c).toString(16).padStart(2, '0')).join('')
for (let i = LAYERS - 1; i >= -OVER; i--) {
  const height = AIR * i / LAYERS
  draw({ kind: 'circle', center: middle, radius: R + height, arc: [55, 125], color: hex(Math.max(i, 0)), width: OVER * AIR / LAYERS, opacity: 0.15 * Math.exp(-Math.max(i, 0) / 16), fade: 0 }, END)
}
// Evening on the Earth of today: the sun stands to the west, and past the dusk the cities are lit
// There from the first frame, as the air is: with any fade they are not in it, and the cut blinks black
draw({ kind: 'globe', src: 'films/pictures/earth_map.jpg', lights: 'films/it_wakes/earth_night.jpg', center: middle, width: 2 * R, face: [-24, 'east'], light: [-0.85, 0.12], night: 0.03, haze: 0.8, color: '#7fb8ff', fade: 0, values: { east: s => 20 + 0.8 * s } }, END)
// The ozone, a soft shell in the air: it holds until the word, then thins, and in some places nearly goes
const thins = (s, start, left) => s < start ? 1 : Math.max(left, 1 - (1 - left) * (s - start) / 1.6)
for (let i = 0; i < 20; i++) {
  const width = 0.066 * (1 - i / 20)
  draw({ kind: 'circle', center: middle, radius: R + 0.062, arc: [55, 125], color: OZONE, width, opacity: 'o', fade: 0, values: { o: s => 0.045 * thins(s, HIT + 0.2, 0.12) } }, END)
}
// The X-rays come from the Galaxy's middle, all one way: thin, many, each ending where the air takes it, in a
// flash that fades
const RAYS = 420
const LEAN = 0.16
for (let i = 0; i < RAYS; i++) {
  const x = -0.05 + 1.1 * random()
  const born = -1.4 + (END + 1.2) * i / RAYS
  const stop = over(x, AIR * (0.5 + 0.45 * random()))
  const speed = 0.8 + 0.5 * random()
  const lands = born + (stop + 0.1) / speed
  if (lands < 0.05 || born > END - 0.1) continue
  // None runs through the words, which stand over the middle from HIT on
  if (lands > HIT - 0.2 && x + LEAN * (stop - 0.142) * HIGH > 0.24 && x + LEAN * (stop - 0.142) * HIGH < 0.76 && born + 0.05 / speed > HIT - 0.6) continue
  const from = Math.max(0, born)
  const light = 0.35 + 0.6 * random()
  const y = s => Math.min(stop, -0.1 + speed * (s + from - born))
  const xAt = height => x + LEAN * (stop - height) * HIGH
  const tail = (s, length) => Math.min(stop - 0.0005, y(s) - length)
  at(from, () => {
    for (const length of [0.07, 0.058, 0.046, 0.034, 0.022, 0.01]) {
      draw({ kind: 'line', points: [['a', 'b'], ['c', 'd']], color: '#cfe9ff', width: 0.0018, opacity: +(0.32 * light).toFixed(3), fade: 0.01,
        values: { a: s => xAt(tail(s, length)), b: s => tail(s, length), c: s => xAt(y(s)), d: y } }, Math.min(lands + 0.05, END) - from)
    }
  })
  if (lands < END - 0.1) {
    at(lands, () => {
      draw({ kind: 'circle', center: [x, stop], radius: 'r', color: XRAY, fill: '#e8f6ff', width: 0.001, glow: 'g', opacity: 'o', fade: 0.01,
        values: { r: s => 0.0035 * Math.max(0.05, 1 - s / 0.6), g: s => 0.05 * Math.max(0.05, 1 - s / 0.6), o: s => Math.min(1, light * 1.6 * Math.max(0, 1 - s / 0.6)) } }, Math.min(0.6, END - lands))
    })
  }
}
shot('the air', () => {
  at(HIT - 0.2, () => { fact('*{озоновый слой}', END - now() - 0.1, { accent: OZONE, plate: 'auto', at: [0.5, 0.142] }) })
  wait(START)
  say('air')
  until(END)
})
