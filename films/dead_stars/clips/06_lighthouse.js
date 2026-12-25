// О чём стучат мёртвые звёзды, clip 6 of films/dead_stars/dead_stars.json: its field and its beams. The dipole's loops
// drawn in with the star, a trillion times the Earth's field; then the two radio beams along the magnetic axis, the two
// axes named, and the round the beams go.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/06_lighthouse.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, mark, now, at, meanwhile, input, speak */
const LINES = {
  field: 'Вместе с ядром сжалось и его магнитное поле. Оно в триллионы раз сильнее земного.',
  beams: 'Вдоль магнитной оси бьют два радиолуча. Но эта ось наклонена к оси вращения, и лучи ходят по кругу, как у маяка.'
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
const TURN = 0.22
const START = 0.25
const BEAMS_AT = START + long('field') + 0.4
const END = BEAMS_AT + long('beams') + 0.6
film({ size: 'vertical', fps: 60, seed: 4, warmup: 0, settings: { ...STAR, ...LOOPS, ...BEAMS, ...AFAR, flowA: 0, fieldLines: 0, fieldLineLength: 60, fieldLineCount: 10, cameraZoom: 4, neutronSurface: 2.6, spinAxisLine: 0, spinAxisLength: 5, spinAxisWidth: 1, spinAxisTurn: 0 } })
turning(TURN, END, 20)
// Where a point `out` radii along the north magnetic axis stands on the frame, in the hole's radii, at second s
const DEG = Math.PI / 180
const lean = 75 * DEG
const onAxis = (out, s) => {
  const angle = (20 + 360 * TURN * s) * DEG
  return [out * Math.sin(TILT * DEG) * Math.cos(angle), out * (Math.cos(TILT * DEG) * Math.sin(lean) + Math.sin(TILT * DEG) * Math.sin(angle) * Math.cos(lean))]
}
shot('its field, drawn in with it', () => {
  const squeezed = START + heard('field', 'сжалось', 0.16)
  meanwhile(() => { to({ fieldLines: 2.6 }, 0.8) })
  at(squeezed - 0.2, () => { to({ fieldLineLength: 9, neutronSurface: 1.6 }, 1.7) })
  const strong = START + heard('field', 'триллионы', 0.62) - 0.1
  at(strong, () => {
    fact('× *{10^{12}}', BEAMS_AT - strong - 0.1, { size: 0.11, at: [0.5, 0.165], plate: 'auto' })
    small('сильнее магнитного поля Земли', BEAMS_AT - strong - 0.1, { at: [0.5, 0.222], size: 0.036, plate: 'auto' })
  })
  wait(START)
  say('field')
  until(BEAMS_AT)
})
shot('two beams along a leaning axis', () => {
  const start = now()
  // The camera draws back, and what is drawn along the axis keeps its length on the frame
  const back = s => { const u = Math.min(1, Math.max(0, (s - start) / 5)); return 4 - 1.4 * u * u * (3 - 2 * u) }
  const reach = s => 12 / back(s)
  meanwhile(() => { drive({ cameraZoom: s => back(start + s) }, 5) })
  at(start + heard('beams', 'бьют', 0.18) - 0.1, () => { to({ flowA: 1.8 }, 0.5) })
  at(start + 0.2, () => { to({ fieldLines: 1.1 }, 1) })
  const magnetic = start + heard('beams', 'магнитной', 0.05)
  const round = start + heard('beams', 'лучи', 0.72)
  const axis = (seconds, options) => draw({ kind: 'line', color: GOLD, width: 0.004, fade: 0.3, ...options }, seconds)
  at(magnetic, () => {
    const from = magnetic
    for (const way of [1, -1]) axis(END - from, { points: [{ hole: ['ax', 'ay'] }, { hole: ['bx', 'by'] }], values: {
      ax: s => way * onAxis(1.7, from + s)[0], ay: s => way * onAxis(1.7, from + s)[1], bx: s => way * onAxis(reach(from + s), from + s)[0], by: s => way * onAxis(reach(from + s), from + s)[1] } })
    caption('магнитная ось', round - from, { at: { hole: ['x', 'y'] }, font: 'unbounded', size: 0.03, weight: 600, color: GOLD, fade: 0.3, plate: 'auto',
      values: { x: s => onAxis(1.3 * reach(from + s), from + s)[0], y: s => onAxis(1.3 * reach(from + s), from + s)[1] } })
  })
  const spin = start + heard('beams', 'вращения', 0.62) - 0.4
  at(spin, () => {
    to({ spinAxisLine: 1.6 }, 0.3)
    caption('ось вращения', END - spin - 0.1, { at: { hole: [0, 5.95] }, font: 'unbounded', size: 0.03, weight: 600, color: INK, fade: 0.3, plate: 0.5 })
  })
  // The round each beam goes, a circle about the spin's axis seen from 15 degrees off its side
  at(round, () => {
    for (const way of [1, -1]) draw({ kind: 'circle', center: { hole: [0, way * 4.6 * Math.cos(TILT * DEG) * Math.sin(lean)] }, radius: 4.6 * Math.sin(TILT * DEG), radiusY: 4.6 * Math.sin(TILT * DEG) * Math.cos(lean), color: RADIO, width: 0.003, dash: [0.012, 0.01], draw: 0.9, fade: 0.2 }, END - now())
  })
  say('beams')
  until(END)
})
