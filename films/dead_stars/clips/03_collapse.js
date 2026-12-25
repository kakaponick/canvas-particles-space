// О чём стучат мёртвые звёзды, clip 3 of films/dead_stars/dead_stars.json: where it came from. A giant, a black body at a
// red supergiant's 3500 K; its shells and its iron core, a diagram laid on it; the core falling in; the blast, whose
// matter flies straight out.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/03_collapse.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, blast, mark, now, at, meanwhile, input, speak */
const LINES = {
  giant: 'А начиналось всё со звезды-гиганта. Когда в её ядре кончилось топливо, ядро за доли секунды рухнуло внутрь, а всё, что было снаружи, унёс взрыв сверхновой.'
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
// The giant is the scene's star drawn 11 shadow radii out and cool; no true scale: its core is a hundred thousandth of it
const GIANT = 11
const START = 0.3
const CORE = START + heard('giant', 'ядре', 0.32) - 0.5
const FALL = START + heard('giant', 'рухнуло', 0.6) - 0.1
const BURST = START + heard('giant', 'внутрь', 0.62) + 0.7
const END = START + long('giant') + 0.9
// What is thrown out: three flows of matter crossing at the star, a ball of it, every piece
// going straight out at one speed
const ejecta = (slot, tilt, life, color) => ({
  [`flow${slot}`]: 0, [`flow${slot}Count`]: 9000, [`flow${slot}From`]: 1.6, [`flow${slot}To`]: 75, [`flow${slot}Spread`]: 1, [`flow${slot}Swirl`]: 0, [`flow${slot}Life`]: life, [`flow${slot}Fall`]: 1,
  [`flow${slot}Trail`]: 0.07, [`flow${slot}Size`]: 2.4, [`flow${slot}Tilt`]: tilt, [`flow${slot}Thick`]: 0.8, [`flow${slot}Bell`]: 1, [`flow${slot}Color`]: color
})
film({
  size: 'vertical', fps: 60, seed: 9, warmup: 0,
  settings: {
    fieldEnabled: false, ringEnabled: false, lensingAbsorption: 0, blackHoleSize: 3, blackHoleY: 0.42, blackHoleSpin: 0, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0,
    neutronStar: 0.7, gradeSaturation: 1.7, neutronSurface: GIANT, neutronHeat: 4000, neutronCaps: 1, neutronSpot: 0, neutronTurn: 0.05,
    ...ejecta('A', 0, 2.6, '#ff6a30'), ...ejecta('B', 60, 2.1, '#ffc48a'), ...ejecta('C', 120, 3.1, '#ffe6cc'), flowDimmest: 0.05,
    glarePeak: 14, glareRadius: 0.3, glareDecay: 0.2, lightWidth: 0.012,
    starsBrightness: 1.2, starDensity: 0.3, starsTwinkle: 0, bloom: 2.2, bloomThreshold: 0.35, filmGrain: 0.03
  }
})
meanwhile(() => { to({ cameraZoom: 1.12 }, FALL) })
// The heat's own slider steps by a thousand; a track does not
at(1 / 60, () => { set({ neutronHeat: 3500 }) })
// The shells from the outside in, each a circle laid on the star; at the fall the core goes first and each shell after it
const shells = [[7.6, '#e8893a'], [5.6, '#f0b04c'], [4, '#cfd3c0'], [2.7, '#7da3d6'], [1.5, '#fff6e2']]
// Over the scene's star, too pale at this heat for a red giant's picture, its colour and its darker limb
draw({ kind: 'circle', center: { hole: [0, 0.8] }, radius: 11.95, color: '#a8300f', fill: '#ffa552', fillTo: '#a8300f', fillOpacity: 1, width: 0.0004, opacity: 0.88, glow: 0.05, fade: 0 }, BURST)
shot('a giant and its core', () => {
  at(CORE, () => {
    shells.forEach(([radius, color], i) => {
      const core = i === shells.length - 1
      const late = (shells.length - 1 - i) * 0.08
      draw({ kind: 'circle', center: { hole: [0, 0.8] }, radius: 'r', color, fill: color, fillOpacity: 1, width: 0.0004, opacity: 'on', fade: 0, ...(core ? { glow: 0.03 } : {}),
        values: {
          r: s => radius * (1 - (core ? 0.9 : 0.16) * Math.min(1, Math.max(0, (s - (FALL - CORE) - late) / 0.45)) ** 2),
          on: s => Math.min(1, Math.max(0, (s - i * 0.12) / 0.5)) * (s < BURST - CORE ? 1 : 0)
        } }, BURST - CORE + 0.05)
    })
    draw({ kind: 'line', points: [{ hole: [0, -0.9] }, { hole: [0, -8.3] }], color: '#1a1008', width: 0.003, draw: 0.4, fade: 0.3 }, FALL - now() - 0.1)
    caption('железное ядро', FALL - now() - 0.1, { at: { hole: [0, -9.2] }, font: 'unbounded', size: 0.032, weight: 600, color: INK, fade: 0.3, plate: 0.55 })
  })
  at(START, () => { small('звезда-гигант · от 8 масс Солнца', CORE - START + 1.6, { at: [0.5, 0.135], color: WARM, size: 0.038 }) })
  wait(START)
  say('giant')
  until(BURST)
})
shot('the blast', () => {
  mark('blast')
  set({ neutronStar: 0, gradeSaturation: 1, neutronSurface: 1.6, neutronHeat: 1000000, neutronCaps: 3 })
  blast(END - BURST)
  meanwhile(() => { set({ flowA: 3, flowB: 3, flowC: 2.4 }); wait(0.9); to({ flowA: 0.35, flowB: 0.2, flowC: 0.35 }, END - BURST - 0.9, 'out') })
  meanwhile(() => { wait(0.45); to({ neutronStar: 1 }, 0.6) })
  until(END)
})
