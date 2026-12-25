// О чём стучат мёртвые звёзды, clip 7 of films/dead_stars/dead_stars.json: the turn of the film. The star does not beat, it
// turns: the Earth stands on the round its beam goes, once a turn the beam passes over it, and the radio telescope's
// record is the beam's light there (pulsar). Each spike is heard (sound.mjs reads the knock marks).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/07_earth.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, input, speak, pulsar */
const LINES = {
  sweep: 'Сама звезда не мигает. Она крутится, и луч раз за разом проходит по Земле. Каждый проход телескоп слышит как удар.'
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
const LEAN = 38
const TURN = 0.55
const FROM = 130
const START = 0.3
const END = START + long('sweep') + 0.6
film({ size: 'vertical', fps: 60, seed: 6, warmup: 0, settings: { ...STAR, ...LOOPS, ...BEAMS, ...AFAR, neutronTilt: LEAN, fieldLines: 1.1, fieldLineLength: 7, blackHoleX: 0.38, blackHoleY: 0.55, cameraZoom: 2, blackHoleSize: 2.5 } })
turning(TURN, FROM)
// The Earth, on the beam's round where it stands farthest to the right (0 degrees round the axis), AWAY radii off: where
// it is, what its telescope takes in and when the beam passes over it
const AWAY = 12
const sky = pulsar({ round: 0, away: AWAY })
const earth = sky.place(0)
const noise = i => 0.035 * (Math.sin(i * 12.9898) * 43758.5453 % 1)
shot('the beam passes over the Earth', () => {
  sky.passes(0, END - 0.05).forEach((second, i) => at(second, () => {
    mark('knock:' + (i + 1))
    // The Earth lit by the beam as it passes
    draw({ kind: 'circle', center: { hole: earth }, radius: 'r', color: RADIO, width: 0.006, glow: 0.03, opacity: 'on', fade: 0, values: { r: s => 2.5 + 0.4 * s / 0.7, on: s => Math.max(0, 1 - s / 0.7) } }, 0.7)
  }))
  draw({ kind: 'image', src: 'films/fourth_dimension/earth.png', center: { hole: earth }, width: 5, fade: 0.2 }, END)
  small('Земля', END - 0.2, { at: { hole: [earth[0] - 0.2, earth[1] - 3.5] }, size: 0.032, color: INK, plate: 'auto' })
  // The record as it is written: the pen at the right, what it has written running left
  const [LEFT, RIGHT, FOOT, HIGH, SPAN, COUNT] = [0.06, 0.86, 0.207, 0.055, 4.6, 160]
  const level = s => FOOT - HIGH * (s < 0 ? 0 : sky.flux(s) + noise(Math.round(s * 50)))
  draw({ kind: 'line', points: Array.from({ length: COUNT + 1 }, (_, i) => [LEFT + (RIGHT - LEFT) * i / COUNT, 'p' + i]), color: RADIO, width: 0.004, fade: 0.1,
    values: Object.fromEntries(Array.from({ length: COUNT + 1 }, (_, i) => ['p' + i, s => level(s - SPAN * (1 - i / COUNT))])) }, END)
  draw({ kind: 'circle', center: [RIGHT, 'y'], radius: 0.009, color: INK, fill: INK, fillOpacity: 1, width: 0.0005, glow: 0.02, fade: 0.1, values: { y: level } }, END)
  small('радиотелескоп', END - 0.2, { at: [LEFT, 0.132], anchor: 'left', size: 0.032, color: RADIO, plate: 'auto' })
  wait(START)
  say('sweep')
  until(END)
})
