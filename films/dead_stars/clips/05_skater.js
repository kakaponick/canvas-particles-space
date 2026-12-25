// О чём стучат мёртвые звёзды, clip 5 of films/dead_stars/dead_stars.json: why it spins. The core shrinks and its turns
// follow the law that sets a skater's: a ball of one mass keeps its spin's momentum, so its turns grow as 1 / R^2, and
// the picture's turns, the readouts and the skater's are that one sum. Then the Crab's pulsar in what its star threw out.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/05_skater.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  skater: 'Сжимаясь, ядро раскрутилось, как фигуристка, которая прижала руки к груди. Молодой пульсар делает десятки оборотов в секунду.'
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
// frame. Its radio beams are light no eye sees, drawn as matter told where to go (Flow A): two cones along the
// magnetic axis, laid in the plane that holds both axes. That plane turns with the star, so the beams stand on its
// hot poles at every second (turning)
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
const BEAMS = {
  flowACount: 14000, flowAFrom: 1.6, flowATo: 60, flowASpread: 0.5, flowASwirl: 0, flowALife: 1.2, flowAFall: 1, flowATrail: 0.1, flowASize: 2.2,
  flowATilt: 90, flowAThick: 0.09, flowABell: 1, flowAArms: 2, flowAArmWidth: 0.06, flowAArmPitch: 90, flowAColor: RADIO, flowDimmest: 0.2,
  // Light, not gas: nothing in it is shifted by its own speed, and it goes by a near camera whole
  flowTraceDoppler: 0, flowNearFade: 0.12, flowNearGone: 0.03
}
// The same star through a lens twice as long, from twice as far: the camera stands farther off than a beam is seen to
// reach, so one that swings toward it still runs out of the frame. Zooms beside it are doubled
const AFAR = { blackHoleSize: 3, skySize: 1920, fieldLineWidth: 1, flowASize: 1.1 }
// An angle that grows evenly, held in -180..180 by a step back
const glide = (key, from, rate, seconds) => meanwhile(() => {
  let angle = ((from + 180) % 360 + 360) % 360 - 180
  set({ [key]: angle })
  for (let left = seconds; left > 1e-4;) {
    const run = Math.min((180 - angle) / rate, left)
    to({ [key]: angle + run * rate }, run, 'linear')
    left -= run
    angle += run * rate
    if (left > 1e-4) { set({ [key]: -180 }); angle = -180 }
  }
})
// The star turning `rate` times a second for `seconds` from the film's first frame, its magnetic north pole at `from`
// degrees round the axis (0 right, 90 away from the camera, 180 left, 270 toward it), and the beams with it. The scene
// counts the turn from its first frame, so that frame alone turns the star to `from`
const turning = (rate, seconds, from = 0, tilt = TILT) => {
  const first = (((from + 180) % 360 + 360) % 360 - 180) / 6
  set({ neutronTurn: Math.abs(first) < 0.01 ? rate : first })
  meanwhile(() => { wait(1 / 60); set({ neutronTurn: rate }) })
  glide('flowANode', from - 90, 360 * rate, seconds)
  glide('flowArmTurn', from - 90 + tilt, 360 * rate, seconds)
}
// ---- end of the kit ----
const START = 0.25
const FROM = START + heard('skater', 'ядро', 0.09)
const TILL = START + heard('skater', 'груди', 0.52) + 0.2
const CRAB = START + heard('skater', 'Молодой', 0.6) - 0.15
const END = START + long('skater') + 0.5
// The core's radius, in the picture's radii, and its turns a second there: 4.4 times smaller, 19 times faster
const WIDE = 7
const TIGHT = 1.6
const SLOW = 0.08
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
const share = s => smooth((s - FROM) / (TILL - FROM))
const radius = s => WIDE * (TIGHT / WIDE) ** share(s)
const rate = s => SLOW * (WIDE / radius(s)) ** 2
// How far the star has turned by a second, in turns
const STEP = 1 / 240
const turned = [0]
for (let i = 1; i <= Math.ceil(END / STEP) + 2; i++) turned.push(turned[i - 1] + rate((i - 0.5) * STEP) * STEP)
const phase = s => 2 * Math.PI * turned[Math.min(turned.length - 1, Math.round(s / STEP))]
film({
  size: 'vertical', fps: 60, seed: 4, warmup: 0,
  settings: { ...STAR, blackHoleSize: 3.4, blackHoleY: 0.36, neutronSurface: WIDE, neutronHeat: 6000, neutronSpot: 0, neutronSpotSize: 12, neutronCaps: 2, neutronTilt: 60, spinAxisLine: 1.2, spinAxisLength: 8, spinAxisWidth: 2, spinAxisTurn: 0, spinAxisColor: '#c3cede', lensingEnabled: false,
    nebula: 0, nebulaSize: 26, nebulaHydrogen: '#ff6a2c', nebulaOxygen: '#3fb8a6', nebulaStarlight: '#8fb8ff', nebulaFilaments: 1, nebulaSparseness: 0.6, nebulaLit: 1, nebulaDust: 1, nebulaDrift: 0 }
})
const closer = s => 1 + 0.9 * smooth((s - FROM) / (TILL - FROM + 0.5))
meanwhile(() => { drive({ neutronSurface: radius, neutronTurn: rate, neutronHeat: s => 6000 * (1e6 / 6000) ** share(s), cameraZoom: closer, spinAxisLength: s => 8 / closer(s) }, END) })

shot('the core shrinks and spins up', () => {
  const stay = CRAB - 0.2
  small('радиус ÷ #{r:1,}', stay - 0.3, { at: [0.5, 0.137], size: 0.046, color: INK, values: { r: s => WIDE / radius(s + 0.3) } })
  fact('обороты × *{#{n:0}}', stay - 0.3, { at: [0.5, 0.177], size: 0.06, values: { n: s => (WIDE / radius(s + 0.3)) ** 2 } })
  // The skater, turning by the same sum: her arms' reach goes with the core's radius, and a turn carries them across
  const skater = 0.1
  at(skater, () => {
    const seconds = stay - skater
    const X = 0.5
    const Y = 0.586
    const U = 0.078
    const tall = 9 / 16
    const reach = s => 0.12 + 1.05 * Math.log(radius(s + skater) / TIGHT) / Math.log(WIDE / TIGHT)
    const turn = s => Math.cos(phase(s + skater))
    const part = (points, values = {}, more = {}) => draw({ kind: 'line', points: points.map(([x, y]) => [x, y]), color: INK, width: 0.012, fade: 0.25, values, ...more }, seconds)
    draw({ kind: 'circle', center: [X, Y - 1.72 * U * tall], radius: 0.26 * U, color: INK, fill: INK, fillOpacity: 1, width: 0.0005, fade: 0.25 }, seconds)
    part([[X, Y - 1.42 * U * tall], [X, Y - 0.5 * U * tall]], {}, { width: 0.018 })
    part([[X, Y - 0.5 * U * tall], [X, Y + 0.75 * U * tall]])
    part([['kx', 'ky'], [X, Y - 0.5 * U * tall], ['fx', 'fy']], { kx: s => X + 0.32 * U * turn(s), ky: () => Y + 0.05 * U * tall, fx: s => X + 0.3 * U * turn(s), fy: () => Y - 0.02 * U * tall })
    for (const side of [-1, 1]) {
      part([[X, Y - 1.25 * U * tall], ['ex', 'ey'], ['hx', 'hy']], {
        ex: s => X + side * U * 0.62 * Math.max(0.35, reach(s)) * turn(s), ey: s => Y - (1.22 - 0.3 * (1 - reach(s) / 1.17)) * U * tall,
        hx: s => X + side * U * 1.25 * reach(s) * turn(s), hy: s => Y - 1.27 * U * tall
      })
    }
    draw({ kind: 'circle', center: [X, Y + 0.78 * U * tall], radius: 0.9 * U, radiusY: 0.16 * U, color: '#8fa3bd', width: 0.0018, opacity: 0.7, fade: 0.25 }, seconds)
  })
  wait(START)
  say('skater')
  until(CRAB)
})
shot('a young pulsar in what its star threw out', () => {
  mark('crab')
  to({ nebula: 0.4, spinAxisLine: 0, blackHoleY: 0.42 }, 0.9)
  const dozens = START + heard('skater', 'десятки', 0.79) - 0.2
  at(dozens, () => {
    fact('≈ *{30} оборотов в секунду', END - dozens - 0.05, { size: 0.046, plate: 'auto' })
    small('пульсар Крабовидной туманности, вспышка 1054 года', END - dozens - 0.05, { at: [0.5, 0.175], size: 0.03, plate: 'auto' })
  })
  until(END)
})
