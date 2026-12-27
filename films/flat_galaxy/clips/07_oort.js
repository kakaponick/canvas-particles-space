// Почему Галактика плоская, clip 7: the Sun's own ball. One pull back from the planets to the Oort cloud at its true size,
// the planets' disc gone to a point in its middle, then orbits of its bodies turned every way.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flat_galaxy/clips/07_oort.js out.jpg -
/* global film, set, to, wait, shot, caption, draw, drive, mark, now, at, meanwhile, input, speak, random */
const LINES = {
  oort: 'Свой шар, по расчётам, есть и у Солнца: облако Оорта.',
  why: 'Планеты-гиганты забросили туда ледяные глыбы, а притяжение звёзд и Галактики развернуло их орбиты во все стороны.'
}
// ---- the film's kit: the same text in every clip of films/flat_galaxy/flat_galaxy.json ----
// One colour a thing in every clip: words and light cold white, what is measured or named gold
const INK = '#eef2f7'
const SOFT = '#b4c0d0'
const GOLD = '#ffd98a'
const lines = input.lines ?? {}
// A line lasts its words at 150 a minute: it is read, no voice says it
const long = name => lines[name] ?? +Math.max(1.6, LINES[name].split(/\s+/).length * 60 / 150).toFixed(2)
// Marks where a line starts, draws it as subtitles and tells its length
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
const until = second => wait(Math.max(0, second - now()))
const smooth = u => { const v = Math.min(1, Math.max(0, u)); return v * v * (3 - 2 * v) }
const DEG = Math.PI / 180
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.15], font: 'unbounded', size: 0.062, weight: 700, color: INK, accent: GOLD, fade: 0.25, ...more })
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.2], font: 'noto', size: 0.034, color: SOFT, fade: 0.25, ...more })
const BARE = { fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, nebula: 0, starsTwinkle: 0, starsBrightness: 0.7, filmGrain: 0.02 }
// Lifts the scene's middle by a share of the frame's height, at any zoom, in a frame rolled by `roll` degrees: the head
// turned down and aside
const lift = (share, roll) => ({ cameraLookPitch: s => -Math.atan(2 * share * Math.cos(roll(s) * DEG)) / DEG, cameraLookYaw: s => -Math.atan(2 * share * Math.sin(roll(s) * DEG)) / DEG })
// ---- end of the kit ----
const START = 0.3
const WHY = START + long('oort') + 0.5
const END = WHY + long('why') + 0.7
const AU = 1.496e11
const PLANETS = [[5.203, '#e8c39a'], [9.54, '#efd9a0'], [19.19, '#a8e6ea'], [30.07, '#7f9dff']]
const HEIGHT = 24 // degrees the camera stands above the planets' plane
const FROM = 13.02
const TO = 16.6
const size = s => FROM + (TO - FROM) * smooth((s - 0.3) / (WHY + 0.8))
film({
  size: 'vertical', fps: 60, seed: 12, platforms: 'all', warmup: 0,
  settings: {
    ...BARE, fieldEnabled: true, numParticles: 40000, baseSpeed: 0, gravityStrength: 0, minOpacity: 0, depthFade: 1, cameraPitch: HEIGHT - 90, starsBrightness: 0.5,
    shape: 1, shapeShare: 1, shapeFace: 0, shapeReach: 110, shapeGather: 0.001, shapeBounce: 0, shapeStir: 0, shapeSpread: 0, shapeX: 0.5, shapeY: 0.5, cameraLookPitch: -9.1, // the head down lifts the Sun's place to 0.42 of the frame
    shapeA: 'points:films/flat_galaxy/oort.f32', shapeMetres: 16, frameMetres: FROM, particleSize: 1.2, particleSizeMin: 0.8, baseBrightness: 0,
    colorPalette: [{ r: 205, g: 226, b: 255, enabled: true, percent: 100 }]
  }
})
shot('from a disc to a ball', () => {
  meanwhile(() => drive({ frameMetres: size, baseBrightness: s => 0.55 * smooth((size(s) - 14.4) / 1.2) * (1 - 0.7 * smooth((size(s) - 15.4) / 1.1)) }, END))
  for (const [au, color] of PLANETS) {
    draw({ kind: 'circle', center: { metres: [0, 0], at: [0.5, 0.42] }, radius: au * AU, radiusY: au * AU * Math.sin(HEIGHT * DEG), color, width: 0.0026, opacity: 0.8, fade: 0, seen: [0, 9] }, WHY + 1)
  }
  draw({ kind: 'circle', center: [0.5, 0.42], radius: 0.006, color: '#ffe3a6', fill: '#ffe3a6', fillOpacity: 1, width: 0.0005, glow: 0.02, fade: 0 }, END)
  at(START, () => say('oort'))
  at(START + long('oort') * 0.75, () => { fact('облако Оорта', WHY - now() + 1.2); small('его ещё никто не видел', WHY - now() + 1.2) })
  at(WHY, () => {
    say('why')
    // Long orbits with the Sun at their focus: their near ends spread evenly over the sky, their planes at random
    for (let k = 0; k < 13; k++) {
      const a = random(3e4, 6e4) * AU
      const e = random(0.3, 0.7)
      const axis = () => { const z = random(-1, 1); const w = random(0, 2 * Math.PI); const r = Math.sqrt(1 - z * z); return [r * Math.cos(w), r * Math.sin(w), z] }
      const z = 1 - 2 * (k + 0.5) / 13
      const p = [Math.sqrt(1 - z * z) * Math.cos(k * 2.4), Math.sqrt(1 - z * z) * Math.sin(k * 2.4), z]
      const n = axis()
      const dot = p[0] * n[0] + p[1] * n[1] + p[2] * n[2]
      const across = n.map((v, i) => v - dot * p[i])
      const l = Math.hypot(...across)
      const q = across.map(v => v / l)
      const flat = v => [v[0], v[1] * Math.sin(HEIGHT * DEG) + v[2] * Math.cos(HEIGHT * DEG)]
      const [P, Q] = [flat(p), flat(q)]
      const points = Array.from({ length: 40 }, (_, i) => { const w = i / 40 * 2 * Math.PI; const [c, s] = [a * (Math.cos(w) - e), a * Math.sqrt(1 - e * e) * Math.sin(w)]; return { metres: [P[0] * c + Q[0] * s, P[1] * c + Q[1] * s], at: [0.5, 0.42] } })
      at(WHY + 1 + k * 0.28, () => draw({ kind: 'line', points, smooth: true, close: true, color: '#cfe2ff', width: 0.0022, opacity: 0.7, draw: 1.6, fade: 0.2 }, END - now()))
    }
  })
  until(END)
})
