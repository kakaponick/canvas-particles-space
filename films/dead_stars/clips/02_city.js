// О чём стучат мёртвые звёзды, clip 2 of films/dead_stars/dead_stars.json: how big it is. The star of clip 1 without
// its beams, over Moscow at night to one scale: 24 km across inside a ring road 109 km round.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/02_city.js out.jpg -
/* global film, to, wait, shot, caption, draw, mark, now, at, meanwhile, set, input, speak */
const LINES = {
  city: 'Это нейтронная звезда. Она тяжелее Солнца, но уместилась бы внутри МКАД.'
}

// ---- the film's kit: the same text in every clip of films/dead_stars/dead_stars.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour a thing in every clip: radio light and what carries it cold blue, gas and living stars warm, the record
// and its map gold
const RADIO = '#8fc6ff'
const INK = '#eef2f7'
const WARM = '#ffb46b'
const GOLD = '#ecc874'
// At 135 words a minute until a voice has spoken the line
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 135).toFixed(1)
// Marks where the voice is laid and returns the line's length. A line not yet spoken is still drawn as subtitles, its
// words spread by their letters
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
// The second of the line a word falls at: heard in the voice, else this share of it
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
// A shot's one number, and a quiet word under it or beside what it names
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.135], font: 'unbounded', size: 0.062, weight: 700, color: INK, accent: RADIO, fade: 0.3, ...more })
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.19], font: 'noto', size: 0.033, color: '#c3cede', fade: 0.3, ...more })
// The star: a neutron star's face under its dipole's heat, its magnetic axis TILT degrees from the spin's, which stands
// up the frame. It stands in the hole's place, its radius in the radii of the shadow that hole would cast
const TILT = 45
const star = (radius = 1.35, light = 1) => [{ name: 'Star', face: 'neutron', stead: 'main', radius, light }]
const STAR = {
  fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0, blackHoleSize: 6, blackHoleY: 0.42,
  // Too slow to shift any light; lays the flows' equator across the axis
  blackHoleSpin: 0.01, orbitalSpinFollow: 1, orbitalSpinFollowCurve: 0,
  cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, spinTilt: 75, spinAxis: 0,
  starSystem: star(), neutronHeat: 1000000, neutronCaps: 3, neutronTilt: TILT, neutronSpot: 5000000, neutronSpotSize: 14, neutronTurn: 0,
  starsBrightness: 1.4, starDensity: 0.3, starsTwinkle: 0, bloom: 2, bloomThreshold: 0.4, filmGrain: 0.03
}
const LOOPS = { fieldLines: 1.3, fieldLineLength: 9, fieldLineFeet: 3, fieldLineCount: 8, fieldLineColor: '#86a8e8' }
// Beams as wide as a young pulsar's of ten turns a second, whatever turn is shown: the record holder's, at 716, would
// wind round it in a spiral
const BEAMS = { neutronBeam: 0.8, neutronPeriod: 0.1, neutronField: 12, neutronBeamColor: RADIO }
// The same star through a lens twice as long, from twice as far, beyond a beam's seen reach: one that swings toward the
// camera still runs out of the frame. Zooms beside it are doubled
const AFAR = { blackHoleSize: 3, skySize: 1920, fieldLineWidth: 1 }
// `rate`: turns a second. `from`: the magnetic north pole's degrees round the axis at the start, 0 right, 90 away from
// the camera, 180 left, 270 toward it
const turning = (rate, from = 0) => set({ neutronTurn: rate, neutronPhase: (from + 180) % 360 - 180 })
// ---- end of the kit ----
// The star's rim is 270 pixels of the 1080, as moscow.png is cut (moscow.py): 22.5 pixels a kilometre
const ZOOM = 270 / (1080 * 0.06 * 1.6)
const RIM = 1.6
const KM = RIM / 12
film({ size: 'vertical', fps: 60, seed: 4, warmup: 0, settings: { ...STAR, cameraZoom: ZOOM, bloom: 1.2, starsBrightness: 0.6 } })
const START = 0.35
const END = START + long('city') + 0.5
turning(0.25, 200)
shot('a star the size of a city', () => {
  draw({ kind: 'image', src: 'films/dead_stars/moscow.png', center: { hole: [0, -RIM * 80 / 270] }, width: RIM * 1080 / 270, opacity: 'on', fade: 0, values: { on: s => 0.95 * Math.min(1, Math.max(0, (s - 0.1) / 1.1)) } }, END)
  wait(START)
  const start = now()
  at(start + heard('city', 'тяжелее', 0.36) - 0.2, () => { fact('≈ *{1,4} массы Солнца', END - now() - 0.1, { size: 0.05 }) })
  const road = start + heard('city', 'уместилась', 0.62)
  at(road, () => {
    // The ring road: 39.4 km north to south by 29.6; north is up and to the left on the photograph
    draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 19.7 * KM, radiusY: 14.8 * KM, turn: 135, color: WARM, width: 0.004, dash: [0.014, 0.01], draw: 0.8, fade: 0.2 }, END - now())
    caption('МКАД', END - now() - 0.3, { at: { hole: [-15.4 * KM, 19.2 * KM] }, font: 'unbounded', size: 0.034, weight: 600, color: WARM, fade: 0.3 })
    draw({ kind: 'line', arrow: 'both', points: [{ hole: [-RIM, 0] }, { hole: [RIM, 0] }], color: '#16244d', width: 0.005, draw: 0.5, fade: 0.2 }, END - now())
    caption('24 км', END - now() - 0.3, { at: { hole: [0, RIM * 0.17] }, font: 'unbounded', size: 0.05, weight: 700, color: '#16244d', fade: 0.3 })
  })
  small('Москва ночью, снимок с МКС. Фото: NASA', END - now() - 0.2, { at: [0.5, 0.735], size: 0.022, color: '#9aa6b8' })
  say('city')
  until(END)
})
