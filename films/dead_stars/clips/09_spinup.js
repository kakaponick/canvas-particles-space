// О чём стучат мёртвые звёзды, clip 9 of films/dead_stars/dead_stars.json, its climax: where 716 turns come from. A pulsar in
// a pair: the neighbour fills its Roche lobe and spills over, the gas goes round in a disc and lands, and its turning
// adds up. The knocks run together into a note, and it is the note of the first clip (sound.mjs reads the same sum).
// While gas falls the radio is off, as real pulsars have it; when the neighbour is spent the beams come on.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/09_spinup.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  donor: 'Но откуда берутся 716 оборотов? Такой пульсар тянет газ со звезды-соседки.',
  mill: 'Миллионы лет поток падает на него и подкручивает, как вода мельничное колесо. Скорее всего, так разогнался и наш рекордсмен.'
}

// ---- the film's kit: the same text in every clip of films/dead_stars/dead_stars.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: radio light, and what carries it, is the cold blue; gas and a living star
// are warm; the record and its map are gold
const RADIO = '#8fc6ff'
const INK = '#eef2f7'
const WARM = '#ffb46b'
const GOLD = '#ecc874'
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
// The one number of a shot, over the picture, and a quiet word under it or beside what it names
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.135], font: 'unbounded', size: 0.062, weight: 700, color: INK, accent: RADIO, fade: 0.3, ...more })
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.19], font: 'noto', size: 0.033, color: '#c3cede', fade: 0.3, ...more })
// The star: a neutron star's face under its dipole's heat, its magnetic axis TILT from the spin's, which stands up the
// frame
const TILT = 45
const STAR = {
  fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0, blackHoleSize: 6, blackHoleY: 0.42,
  // A spin too slow to shift any light, which lays the flows' equator across the axis
  blackHoleSpin: 0.01, orbitalSpinFollow: 1, orbitalSpinFollowCurve: 0,
  cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, spinTilt: 75, spinAxis: 0,
  neutronStar: 1, neutronSurface: 1.6, neutronHeat: 1000000, neutronCaps: 3, neutronTilt: TILT, neutronSpot: 5000000, neutronSpotSize: 14, neutronTurn: 0,
  starsBrightness: 1.4, starDensity: 0.3, starsTwinkle: 0, bloom: 2, bloomThreshold: 0.4, filmGrain: 0.03
}
const LOOPS = { fieldLines: 1.3, fieldLineLength: 9, fieldLineFeet: 3, fieldLineCount: 8, fieldLineColor: '#86a8e8' }
// Its two radio beams, light no eye sees: as wide as a young pulsar's of ten turns a second, whatever turn is shown. The
// record holder's, at 716, would wind round it in a spiral
const BEAMS = { neutronBeam: 0.8, neutronPeriod: 0.1, neutronField: 12, neutronBeamColor: RADIO }
// The same star through a lens twice as long, from twice as far: the camera stands farther off than a beam is seen to
// reach, so one that swings toward it still runs out of the frame. Zooms beside it are doubled
const AFAR = { blackHoleSize: 3, skySize: 1920, fieldLineWidth: 1 }
// The star turning `rate` times a second, its magnetic north pole at `from` degrees round the axis (0 right, 90 away from
// the camera, 180 left, 270 toward it) as the film starts
const turning = (rate, from = 0) => set({ neutronTurn: rate, neutronPhase: (from + 180) % 360 - 180 })
// ---- end of the kit ----
const START = 0.3
const MILL = START + long('donor') + 0.3
const OURS = MILL + heard('mill', 'Скорее', 0.62) - 0.1
const END = MILL + long('mill') + 1.6
const DEG = Math.PI / 180
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
// The pair seen 62 degrees off its axis, the neighbour going round behind the pulsar from 47 degrees to 61: the distance
// between them and the camera's from the star, in the star's radii as the hole's size counts them
const LEAN = 62
const PLACE = s => 47 + 14 * s / END
const APART = 33
const FAR = 960 / (0.023 * 1080)
// Where a place in the pair's plane is seen, `x` toward the neighbour and `up` along the axis
const see = (x, up, place) => {
  const a = x * Math.cos(place * DEG)
  const b = x * Math.sin(place * DEG)
  const near = FAR / (FAR + b * Math.sin(LEAN * DEG) - up * Math.cos(LEAN * DEG))
  return [a * near, (b * Math.cos(LEAN * DEG) + up * Math.sin(LEAN * DEG)) * near]
}
// The counter, and the note: from a young pulsar's thirty turns to 716, by equal shares of the note's height
const LOW = 30
const HIGH = 716
const RISE = MILL + heard('mill', 'поток', 0.09)
const TOP = OURS + 0.5
const turns = s => LOW * (HIGH / LOW) ** smooth((s - RISE) / (TOP - RISE))
// The star on the picture, slowed so the eye follows it: from a turn in eight seconds to 1.5 a second, and 0.6 once its
// beams are out
const LIT = TOP + 0.25
const pace = s => s < LIT ? 0.12 * (1.5 / 0.12) ** smooth((s - RISE) / (TOP - RISE)) * (1 - 0.6 * smooth((s - TOP) / (LIT - TOP))) : 0.6
film({
  size: 'vertical', fps: 60, seed: 5, warmup: 0,
  settings: {
    ...STAR, blackHoleSize: 2.3, blackHoleX: 0.385, blackHoleY: 0.46, spinTilt: LEAN, neutronTilt: TILT,
    // The neighbour, its stream, the disc and what falls on the poles, which bloom little: the disc's own light is the picture
    donor: 1, donorApart: APART, donorMass: 0.7, donorHeat: 4100, donorHeated: 4500, donorDiscInner: 3.6, donorFlow: 2,
    bloom: 1.2, bloomThreshold: 0.6,
    // At nature's full bend a second image of the neighbour stands at the pulsar's other rim, a stain to who does not know it
    lensingFormed: 0.6
  }
})
meanwhile(() => { drive({ neutronTurn: pace, donorTurn: PLACE }, END) })

shot('gas from a neighbour', () => {
  const ask = START + heard('donor', '716', 0.16) - 0.1
  at(ask, () => { fact('*{716} — откуда?', START + heard('donor', 'Такой', 0.45) - ask - 0.1, { size: 0.056 }) })
  const gas = START + heard('donor', 'соседки', 0.82) - 0.5
  at(START + heard('donor', 'Такой', 0.45), () => { small('пульсар', MILL - now() + 0.4, { at: { hole: [-3, -5.2] }, size: 0.036, color: INK, plate: 'auto' }) })
  const [x, y] = see(APART, 0.4 * APART, PLACE(gas))
  at(gas, () => { small('звезда-соседка', MILL - gas - 0.05, { at: { hole: [x - 1, y - 0.6] }, size: 0.036, color: WARM }) })
  wait(START)
  say('donor')
  until(MILL)
})
shot('the stream spins it up', () => {
  mark('spinup')
  meanwhile(() => { wait(0.4); to({ cameraZoom: 3, blackHoleX: 0.46 }, TOP - now() - 0.2) })
  fact('*{#{turns:0}}', END - MILL - 0.05, { size: 0.12, at: [0.5, 0.163], plate: 'auto', values: { turns: s => turns(MILL + s) } })
  small('оборотов в секунду', END - MILL - 0.05, { at: [0.5, 0.218], size: 0.042, color: INK, plate: 'auto' })
  say('mill')
  // The neighbour's gas runs out, nothing heats its near side any more, and the beams come on
  at(TOP - 0.5, () => { to({ donorStream: 0, donorDisc: 0, donorFall: 0, donorHeated: 0 }, 0.7) })
  at(LIT, () => {
    mark('radio')
    set({ ...BEAMS, neutronBeam: 0, fieldLineLength: 9, fieldLineFeet: 3, fieldLineCount: 8, fieldLineColor: '#86a8e8' })
    meanwhile(() => { to({ neutronBeam: BEAMS.neutronBeam, fieldLines: 1.3, bloom: 2, bloomThreshold: 0.4 }, 0.4) })
  })
  until(END)
})
