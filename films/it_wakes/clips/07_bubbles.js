// Если она проснётся, clip 7 of films/it_wakes/it_wakes.json: two bubbles blown out of the Galaxy's middle, the
// field gathered into their walls. To scale: a radius is 1% of the short side and a third of a kiloparsec, the disc
// 45 radii (15 kpc), a bubble 24 high (8 kpc, 26 000 light years) and 18 wide.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/07_bubbles.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  bubbles: 'А над диском Галактики и под ним висят два пузыря, каждый в десятки тысяч световых лет. Возможно, их надула та же вспышка.'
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
// The Galaxy's middle, old warm stars, as a soft light: discs one in another, each a share of the light, so it has
// no rim. `swell` is its size at each second, 1 the size given in the hole's radii
const core = (radius, seconds, swell = () => 1) => [[1, 0.03], [0.88, 0.05], [0.77, 0.07], [0.67, 0.09], [0.57, 0.12], [0.48, 0.16], [0.4, 0.2], [0.32, 0.28], [0.24, 0.4], [0.16, 0.8]].forEach(([share, light], i) => {
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 'r', radiusY: 'ry', color: '#ffe9c8', fill: '#ffe9c8', fillOpacity: 1, width: 0.0002, opacity: light, fade: 0.01, ...(i === 9 ? { glow: 0.03 } : {}),
    values: { r: s => radius * share * swell(s), ry: s => radius * share * 0.8 * swell(s) } }, seconds)
})
const bump = (s, from, rise, fall) => s < from ? 0 : s < from + rise ? (s - from) / rise : Math.exp(-(s - from - rise) / fall)
// ---- end of the kit ----
const START = 0.3
const GROW = START + 0.2
const GROWN = START + heard('bubbles', 'пузыря', 0.42) + 0.6
const END = START + long('bubbles') + 0.5
// Two lobes bright at the limb, as a thin shell is; the field takes a place by the picture's light
const lobe = y => `<ellipse cx="110" cy="${y}" rx="76" ry="98" fill="url(#g)"/>`
const LOBES = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 400"><defs><radialGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity="0.2"/><stop offset="0.7" stop-color="#fff" stop-opacity="0.3"/><stop offset="0.93" stop-color="#fff" stop-opacity="0.7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>${lobe(100)}${lobe(300)}</svg>`
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 10,
  settings: {
    ringEnabled: false, lensingEnabled: false, blackHoleSize: 0, gridLatticeUnit: 0.01, blackHoleY: 0.5, cameraLookPitch: -9,
    cameraYaw: 0, cameraPitch: -83, cameraFloat: 0.2, starsBrightness: 1.2, starDensity: 0.2, starsTwinkle: 0, flowDimmest: 0.12,
    baseSpeed: 0, gravityStrength: 0, numParticles: 40000, baseBrightness: 0, particleSize: 1.2, trailIntensity: 0.3,
    colorPalette: [{ r: 159, g: 216, b: 255, enabled: true, percent: 100 }],
    shapeA: 'image:data:image/svg+xml,' + encodeURIComponent(LOBES), shape: 1, shapeX: 0.5, shapeY: 0.42, shapeSize: 0.03, shapeReach: 110, shapeShare: 1, shapeGather: 0.4, shapeBounce: 0,
    flowA: 2, flowACount: 15000, flowAFrom: 24, flowATo: 24, flowASpread: 42, flowALife: 60, flowATrail: 0.6, flowASize: 1.5, flowAThick: 0.03, flowAFalloff: 1, flowASwirl: 0.3, flowAColor: '#ffe2b8',
    flowB: 2.4, flowBCount: 12000, flowBFrom: 25.5, flowBTo: 25.5, flowBSpread: 38, flowBArms: 4, flowBArmWidth: 0.22, flowBArmPitch: 13, flowBLife: 4, flowBTrail: 0.6, flowBSize: 1.6, flowBThick: 0.03, flowBFalloff: 1, flowBSwirl: 0.3, flowBColor: '#cfe0ff',
    flowC: 1.8, flowCCount: 600, flowCFrom: 3.2, flowCTo: 3.2, flowCSpread: 6, flowCSwirl: 0.06, flowCFalloff: 0, flowCLife: 30, flowCTrail: 1.2, flowCSize: 1.8, flowCThick: 0.5, flowCFlare: 0, flowCBell: 1, flowCColor: '#ffd9a0',
    bloom: 4, bloomThreshold: 0.35, filmGrain: 0.04
  }
})
meanwhile(() => { to({ cameraPitch: -76 }, END) })
shot('two bubbles', () => {
  at(GROW, () => { meanwhile(() => { to({ baseBrightness: 0.1 }, 0.6) }); to({ shapeSize: 0.27 }, GROWN - GROW, 'out') })
  at(START + heard('bubbles', 'десятки', 0.52), () => { fact('*{≈ 25 000 световых лет}', END - now() - 0.2); small('высота каждого', END - now() - 0.2) })
  wait(START)
  say('bubbles')
  until(END)
})
