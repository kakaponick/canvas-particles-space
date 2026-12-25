// О чём стучат мёртвые звёзды, clip 1 of films/dead_stars/dead_stars.json: the sound, and the star that makes it. A
// pulsar turning, its two radio beams going round with it; then the number of its turns.
//
// The film's idea. The image the viewer keeps: a white-hot ball sweeping two beams round like a lighthouse, a knock
//   each time one passes. The question: what is this sound? The turn: the star does not beat, it turns, and we stand
//   where its beam goes by (clip 7). The climax: a neighbour's gas spins it up until the knocks run together into the
//   very note the film opened on (clip 9). The ending: fourteen such rhythms, and the Sun in the middle of them.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/01_pulse.js out.jpg -
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input, speak */
const LINES = {
  hook: 'Послушайте. Это не машина и не шум в эфире. Это бьётся мёртвая звезда.',
  spin: 'Её радиосигнал перевели в звук: 716 оборотов в секунду. Быстрее не крутится ни один известный пульсар.'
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
// PSR J1748-2446ad turns 716.36 times a second (Hessels et al., 2006, Science 311, 1901); here half a time, 1430 times
// slower, so the eye can follow it
const TURN = 0.5
film({ size: 'vertical', fps: 60, seed: 4, warmup: 0, settings: { ...STAR, ...LOOPS, ...BEAMS, ...AFAR, cameraZoom: 4.6, flowA: 1.7 } })
const HEAR = 1.1
const SPIN = HEAR + long('hook') + 0.45
const END = SPIN + long('spin') + 0.35
turning(TURN, END, 305)
meanwhile(() => { to({ cameraZoom: 2.5 }, SPIN + 1, 'out'); to({ cameraZoom: 3 }, END - SPIN - 1) })

shot('the sound, before a word', () => {
  mark('hum')
  at(0.1, () => { small('радиосигнал, переведённый в звук', SPIN - 0.3, { at: [0.5, 0.135], color: RADIO, plate: 'auto' }) })
  wait(HEAR)
  say('hook')
  until(SPIN)
})
shot('how fast it turns', () => {
  const number = SPIN + heard('spin', '716', 0.4) - 0.35
  at(number, () => {
    fact('*{#{turns:0}}', END - number - 0.05, { size: 0.13, at: [0.5, 0.165], plate: 'auto', values: { turns: s => 716 * Math.min(1, s / 0.7) ** 0.5 } })
    small('оборотов в секунду', END - number - 0.05, { at: [0.5, 0.224], size: 0.042, color: INK, plate: 'auto' })
    small('PSR J1748−2446ad · здесь замедлено в 1400 раз', END - number - 0.05, { at: [0.5, 0.254], size: 0.027, plate: 'auto' })
  })
  say('spin')
  until(END)
})
