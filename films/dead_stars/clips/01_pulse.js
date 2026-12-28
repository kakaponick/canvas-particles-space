// О чём стучат мёртвые звёзды, clip 1 of films/dead_stars/dead_stars.json: the beat, and the star that makes it. A
// pulsar turning, its two radio beams going round with it; then the number of its turns.
//
// - Image kept: a white-hot ball sweeping two beams round like a lighthouse.
// - Question: what beats so evenly? Turn: the star does not beat, it turns, and we stand where its beam goes by (clip
//   7).
// - Climax: a neighbour's gas spins it up to the very number the film opened on (clip 9). Ending: fourteen such
//   rhythms, and the Sun in their middle.
// - No sound (the operator, 26.12.2026): the lines are subtitles.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/01_pulse.js out.jpg -
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input, speak */
const LINES = {
  hook: 'Посмотрите. Это не машина и не шум в эфире. Это бьётся мёртвая звезда.',
  spin: 'Её радиосигнал выдаёт и скорость: 716 оборотов в секунду. Быстрее не крутится ни один известный пульсар.'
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
// PSR J1748-2446ad turns 716.36 times a second (Hessels et al., 2006, Science 311, 1901); here half a time, 1430 times
// slower, so the eye can follow it
const TURN = 0.5
film({ size: 'vertical', fps: 60, seed: 4, warmup: 0, settings: { ...STAR, ...LOOPS, ...BEAMS, ...AFAR, cameraZoom: 4.6 } })
const HEAR = 1.1
const SPIN = HEAR + long('hook') + 0.45
const END = SPIN + long('spin') + 0.35
turning(TURN, 305)
meanwhile(() => { to({ cameraZoom: 2.5 }, SPIN + 1, 'out'); to({ cameraZoom: 3 }, END - SPIN - 1) })

shot('the star, before a word', () => {
  at(0.1, () => { small('радиолучи, невидимые глазу', SPIN - 0.3, { at: [0.5, 0.135], color: RADIO, plate: 'auto' }) })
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
