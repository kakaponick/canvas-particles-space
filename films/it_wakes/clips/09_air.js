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
// The blue the ozone gives the edge of the Earth at sunset, for its name
const OZONE = '#8fc0ff'
// Beside the lit Earth the sky is black, without a star: an exposure that holds sunlit clouds shows none, as no photograph by day from orbit does
film({ size: 'vertical', fps: 60, seed: 4, platforms: 'all', warmup: 0, settings: { ...SKY, galaxy: 0, starsBrightness: 0, gradeContrast: 1 } })
// The Earth's edge as the space station's crew photographs it: ISS064-E-2941, the North Pacific at dawn, its clouds measured from
// that flight's own pictures (films/pictures/pacific_clouds.py). The camera starts nine kilometres past the photograph's place and flies on as the
// station does. Then the Sun goes back under the edge, along its own way over that sea, and the lens turns after it and closes in on
// the air. Nothing is thicker than it is
const RADIAN = Math.PI / 180
const GROUND = 6371
const HEIGHT = 419
const FLIES = HIT - 1.3
const ease = (s, from, seconds) => { const x = Math.min(1, Math.max(0, (s - from) / seconds)); return x * x * (3 - 2 * x) }
const flown = s => ease(s, FLIES, 1.6)
const blend = (s, from, to) => from + (to - from) * flown(s)
const LENS = s => 66 * (13.8 / 66) ** flown(s)
const DOWN = s => blend(s, 23.6, 19.4)
const HEADING = s => blend(s, 71, 90)
// The frame's height at which a place `km` over the edge's ground stands, x across: the ray there passes that high over the ground
const over = (s, x, km) => {
  const half = Math.tan(LENS(s) / 2 * RADIAN)
  const across = (x - 0.5) * 2 * half * 9 / 16
  const [level, under] = [Math.cos(DOWN(s) * RADIAN), Math.sin(DOWN(s) * RADIAN)]
  const dip = 1 - ((GROUND + km) / (GROUND + HEIGHT)) ** 2
  const square = level * level - dip
  const up = (level * under - Math.sqrt(Math.max(0, (level * under) ** 2 - square * (under * under - dip * (1 + across * across))))) / square
  return 0.5 - up / (2 * half)
}
// The air is the engine's own law (src/lib/air_light.ts). The blue of its edge at sunset is the ozone's, which takes the orange out
// of the light on its long way in: as the ozone goes, from the word on, the blue goes with it
// The fine shades of the clouds and of the air are the photographs' own (`photo`): the first's while the sun stands as it did there, and as it
// sets those of a sunset, ISS061-E-123466, whose clouds stand dark before the last red. Half way of the turn neither is laid, and there one globe takes
// over from the other
const HALF = FLIES + 0.8
const DAWN = { src: 'films/pictures/pacific_light.jpg', face: [47.6946, -167.1826], height: 419.04, angle: 68.757, look: [22.051, 65.5], turn: 1.369 }
const SUNSET = { src: 'films/pictures/sunset_light.jpg', face: [47.61, -166.44], height: 419, angle: 5.7089, look: [19.0734, 90], turn: 0.3696 }
const earth = (from, seconds, photo, share) => draw({ kind: 'globe', src: 'films/pictures/earth_map.jpg', near: { src: 'films/pictures/pacific_ground.jpg', box: [-172, 36.5, -138, 64.5] },
  sea: { src: 'films/pictures/pacific_water.png', box: [-172, 36.5, -138, 64.5], wind: 25 },
  clouds: { src: 'films/pictures/pacific_clouds.jpg', heights: 'films/pictures/pacific_heights.jpg', box: [-172, 36.5, -133.75, 64.5], fine: 2 },
  photo: { ...photo, share: 'told' },
  face: ['north', 'east'], orbit: { height: HEIGHT, angle: 'lens', falloff: 0.5, look: ['down', 'heading'], sun: ['sunAt', 'sunUp'] },
  night: 0, parallax: 3, air: 1, ozone: 'ozone', exposure: 'stops', white: 'white', contrast: 'print', clear: 'dehaze', fade: 0,
  values: Object.fromEntries(Object.entries({
    told: share, north: s => 47.69 - 0.012 * s, east: s => -167.06 + 0.095 * s, lens: LENS, down: DOWN, heading: HEADING, sunAt: s => blend(s, 114.9, 90), sunUp: s => blend(s, 2.4, -21.2),
    stops: s => blend(s, 0.2, 2), white: s => blend(s, 4800, 5772), print: s => blend(s, 1.45, 1.15), dehaze: s => 1.6 * flown(s), ozone: s => 1 - 0.65 * ease(s, HIT + 0.5, 1.8)
  }).map(([name, value]) => [name, s => value(s + from)])) }, seconds)
earth(0, HALF + 0.05, DAWN, s => 1 - ease(s, FLIES, 0.8))
at(HALF, () => earth(HALF, END - HALF, SUNSET, s => ease(s, FLIES + 1.15, 0.6)))
// The X-rays come from the Galaxy's middle, all one way: thin, many, each ending where the air takes it, 30 to 80
// kilometres up, in a flash that fades
const RAYS = 420
const LEAN = 0.16
for (let i = 0; i < RAYS; i++) {
  const x = -0.05 + 1.1 * random()
  const km = 30 + 50 * random()
  const born = -1.4 + (END + 1.2) * i / RAYS
  const speed = 0.8 + 0.5 * random()
  const light = 0.35 + 0.6 * random()
  const stop = s => over(s, x, km)
  const head = s => -0.1 + speed * (s - born)
  let lands = born
  while (head(lands) < stop(lands)) lands += 1 / 240
  if (lands < 0.05 || born > END - 0.1) continue
  const xAt = (s, height) => x + LEAN * (stop(s) - height) * 16 / 9
  // None runs through the words over the layer, which stand over the middle from HIT on
  if (lands > HIT + 0.1 && xAt(lands, 0.46) > 0.2 && xAt(lands, 0.46) < 0.8) continue
  const from = Math.max(0, born)
  at(from, () => {
    for (const length of [0.07, 0.058, 0.046, 0.034, 0.022, 0.01]) {
      const y = s => Math.min(stop(s), head(s))
      const tail = s => Math.min(stop(s) - 0.0005, y(s) - length)
      draw({ kind: 'line', points: [['a', 'b'], ['c', 'd']], color: '#cfe9ff', width: 0.0018, opacity: +(0.32 * light).toFixed(3), fade: 0.01,
        values: { a: s => xAt(s + from, tail(s + from)), b: s => tail(s + from), c: s => xAt(s + from, y(s + from)), d: s => y(s + from) } }, Math.min(lands + 0.05, END) - from)
    }
  })
  if (lands < END - 0.1) {
    at(lands, () => {
      halo([x, 'y'], XRAY, 0.022, s => light * Math.max(0, 1 - s / 0.6), Math.min(0.6, END - lands), { y: s => stop(s + lands) })
    })
  }
}
shot('the air', () => {
  at(HIT + 0.3, () => { fact('*{озоновый слой}', END - now() - 0.1, { accent: OZONE, plate: 'auto', at: [0.5, 0.462] }) })
  wait(START)
  say('air')
  until(END)
})
