// Если она проснётся, clip 4 of films/it_wakes/it_wakes.json: the echo. The scene's light echo on dust, its light
// the X-ray blue: clouds near the Galaxy's centre lit as the old flash reaches them.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/it_wakes/clips/04_echo.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, drive, input, speak */
const LINES = {
  echo: 'Осталось эхо. Облака газа у центра Галактики до сих пор светятся отражённым рентгеном той вспышки.'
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
const START = 0.35
const END = START + long('echo') + 0.5
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0.6, blackHoleY: 0.42,
    cameraYaw: 0, cameraPitch: 0, cameraFloat: 0.3, starsBrightness: 1.6, starDensity: 0.4, starsTwinkle: 0, starFlare: 0,
    lightCrossTime: 5, lightPower: 0, lightDustContrast: 1, echoPower: 3, echoDecay: 1.1, dustDepth: -5, dustScale: 120, dustThreshold: 0.63,
    dustDrift: 0, colorDust: XRAY, colorLight: '#ffffff', glareRadius: 0.05, burstPeak: 0, shakeAmount: 0, cameraKick: 0,
    matterPush: 0, matterSpeed: 0.02, waveRefraction: 0, remnantRadius: 0, filmGrain: 0.04
  }
})
// The clock slows as the ring opens, so the clouds stay lit under the line's end
meanwhile(() => { drive({ blast: s => 4.2 * (1 - Math.exp(-s / 3)) }, END) })
meanwhile(() => { to({ cameraMoveIn: 25 }, END) })
core(3.4, END)
shot('the echo', () => {
  wait(START)
  at(START + heard('echo', 'Облака', 0.18), () => { fact('*{эхо вспышки}', END - now() - 0.2, { plate: 'auto' }); small('рентген, отражённый облаками', END - now() - 0.2, { plate: 'auto' }) })
  say('echo')
  until(END)
})
