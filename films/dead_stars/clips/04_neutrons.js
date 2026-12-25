// О чём стучат мёртвые звёзды, clip 4 of films/dead_stars/dead_stars.json: what it is made of. A diagram of the core's
// matter as it is squeezed: electrons (blue) driven into protons (warm), a neutrino leaving at each, until nearly all of
// it is neutrons touching one another. Then a sugar cube of it beside all the people there are.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dead_stars/clips/04_neutrons.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, random, mark, now, at, meanwhile, input, speak */
const LINES = {
  press: 'Электроны вдавило в протоны, и остались почти одни нейтроны, впритык друг к другу.',
  cube: 'Кубик сахара из такого вещества весил бы сотни миллионов тонн. Примерно столько весят все люди на Земле.'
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
const PROTON = '#ff9552'
const NEUTRON = '#dbe6f7'
const START = 0.25
const CUBE = START + long('press') + 0.45
const END = CUBE + long('cube') + 0.6
// People as the field's own particles, gathered into figures, one path each
const PERSON = 'M12 0a6 6 0 1 1 0 12a6 6 0 1 1 0-12zM7 14h10q5 0 5 5v15q0 2-2 2t-2-2v-13h-1v41q0 2.500-2.500 2.500t-2.500-2.500v-24h-1v24q0 2.500-2.500 2.500t-2.500-2.500v-41h-1v13q0 2-2 2t-2-2v-15q0-5 5-5z'
const crowd = [0, 30, 60, 90].map(x => `<path transform="translate(${x} 26)" d="${PERSON}"/>`)
const PEOPLE = 'image:data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="460" height="260" viewBox="0 24 115 68" fill="#fff">${crowd.join('')}</svg>`)
film({
  size: 'vertical', fps: 60, seed: 12, warmup: 0,
  settings: {
    ringEnabled: false, lensingEnabled: false, blackHoleSize: 3, blackHoleY: 0.4, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, fieldEnabled: false, baseSpeed: 0, gravityStrength: 0,
    // The weight of the star pressing in from every side
    flowA: 0.9, flowACount: 5000, flowAFrom: 34, flowATo: 13, flowASpread: 16, flowASwirl: 0, flowALife: 1.6, flowATrail: 0.12, flowASize: 1.4, flowAColor: '#6f93c9', flowDimmest: 0.1,
    numParticles: 25000, particleSize: 1.3, particleSizeMin: 1, baseBrightness: 0.25, depthFade: 0, fieldAtHole: 1, shapeX: 0.71, shapeY: 0.42, shapeSize: 0.125, shapeShare: 1, shapeReach: 1.2, shapeGather: 0.5,
    colorPalette: [{ r: 255, g: 214, b: 170, enabled: true, percent: 70 }, { r: 200, g: 220, b: 255, enabled: true, percent: 30 }],
    starsBrightness: 0, bloom: 1.4, bloomThreshold: 0.4, filmGrain: 0.03
  }
})
// Nucleons on a hexagonal lattice, three and a half rings, radius R each; loose at first, touching at the end
const R = 1.65
const rings = 4
const places = []
for (let q = -rings; q <= rings; q++) for (let r = -rings; r <= rings; r++) if (Math.abs(q + r) <= rings) places.push([2 * (q + r / 2), Math.sqrt(3) * r])
const SQUEEZE = START + heard('press', 'протоны', 0.2)
const TOUCH = START + heard('press', 'впритык', 0.77) + 0.3
// How loose the lattice stands at second s
const loose = s => 1 + 1.15 * (1 - Math.min(1, Math.max(0, s - 0.1) / TOUCH) ** 1.6)
// The place between the formula and the subtitles, which a ball fades into and out of: from 12 radii under the middle to
// 12.8 over it
const seen = y => Math.min(1, Math.max(0, (y > 0 ? 12.8 - y : 12.2 + y) / 0.7))
const SHOT = CUBE - 0.05
shot('electrons driven into protons', () => {
  const smooth = u => u * u * (3 - 2 * u)
  const ball = (color, x, y, on, radius) => draw({ kind: 'circle', center: { hole: ['x', 'y'] }, radius, color, fill: color, fillTo: '#2c3856', fillAt: [-0.35, -0.35], fillOpacity: 1, width: 0.0004, opacity: 'on', fade: 0, values: { x, y, on: s => on(s) * seen(y(s)) } }, SHOT)
  places.forEach(([px, py], i) => {
    const jx = random(-0.35, 0.35)
    const jy = random(-0.35, 0.35)
    const phase = random(6.28)
    const x = s => R * loose(s) * (px + (loose(s) - 1) * (jx + 0.12 * Math.sin(5 * s + phase)))
    const y = s => R * loose(s) * (py + (loose(s) - 1) * (jy + 0.12 * Math.cos(4.3 * s + phase)))
    const proton = (i * 7) % 15 < 7 && Math.hypot(px, py) < 9
    if (!proton) return ball(NEUTRON, x, y, () => 1, R * 0.97)
    // The second this proton takes an electron: from the middle out, all but two of them
    const taken = SQUEEZE - 0.35 + Math.hypot(px, py) * 0.16 + random(0.5)
    const never = i % 23 === 5
    const left = s => never ? 1 : 1 - Math.min(1, Math.max(0, (s - taken) / 0.18))
    ball(NEUTRON, x, y, s => 1 - left(s), R * 0.97)
    ball(PROTON, x, y, left, R * 0.97)
    // Its electron wanders, then is driven in
    const a = random(6.28)
    const far = random(3.2, 4.6)
    const near = s => never ? 1 : 1 - smooth(Math.min(1, Math.max(0, (s - taken + 0.55) / 0.55)))
    draw({ kind: 'circle', center: { hole: ['x', 'y'] }, radius: 0.5, color: RADIO, fill: RADIO, fillOpacity: 1, width: 0.0004, glow: 0.012, opacity: 'on', fade: 0,
      values: { x: s => x(s) + far * near(s) * Math.cos(a + 5 * s), y: s => y(s) + far * near(s) * Math.sin(a + 5 * s), on: s => never || s < taken + 0.05 ? seen(y(s) + far * near(s) * Math.sin(a + 5 * s)) : 0 } }, SHOT)
    // The neutrino goes straight out and away
    if (!never) at(taken, () => {
      const go = random(6.28)
      draw({ kind: 'line', points: [{ hole: ['ax', 'ay'] }, { hole: ['bx', 'by'] }], color: '#ffffff', width: 0.0016, opacity: 'on', fade: 0, values: {
        on: s => 0.55 * seen(y(taken) + (90 * s + 5) * Math.sin(go)),
        ax: s => x(taken) + 90 * s * Math.cos(go), ay: s => y(taken) + 90 * s * Math.sin(go), bx: s => x(taken) + (90 * s + 5) * Math.cos(go), by: s => y(taken) + (90 * s + 5) * Math.sin(go) } }, 0.6)
    })
  })
  small('протон + электрон → нейтрон + нейтрино', SHOT - 0.5, { at: [0.5, 0.135], size: 0.036, color: INK, plate: 0.7 })
  wait(START)
  say('press')
  until(SHOT)
})
shot('a sugar cube and all the people', () => {
  set({ flowA: 0, blackHoleSize: 0, blackHoleX: 0.71, blackHoleY: 0.42, bloom: 0.8, fieldEnabled: true, shapeA: PEOPLE })
  const start = CUBE
  const weigh = start + heard('cube', 'весил', 0.29)
  const people = start + heard('cube', 'Примерно', 0.66)
  draw({ kind: 'image', src: 'films/dead_stars/props/cube.png', center: ['x', 0.42], width: 0.34, grid: [4, 6], frame: 'turn', fade: 0.3,
    values: { turn: s => 23 * s / (END - SHOT), x: s => 0.5 - 0.27 * smoothstep((s - (people - SHOT) + 0.4) / 0.8) } }, END - SHOT)
  at(weigh, () => {
    fact('*{#{tonnes:0}} млн тонн', END - weigh - 0.05, { size: 0.07, values: { tonnes: s => 390 * Math.min(1, s / 1.7) ** 1.5 } })
    small('1 см³ вещества нейтронной звезды', END - weigh - 0.05, { at: [0.5, 0.185] })
  })
  at(people - 0.25, () => { to({ shape: 1 }, 0.6) })
  at(people + 0.2, () => {
    caption('≈', END - now() - 0.05, { at: [0.452, 0.42], font: 'unbounded', size: 0.075, weight: 600, color: INK, fade: 0.3, plate: 'auto' })
    small('8 млрд человек', END - now() - 0.05, { at: [0.71, 0.53], color: WARM, size: 0.036 })
  })
  until(start)
  say('cube')
  until(END)
})
function smoothstep (u) { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
