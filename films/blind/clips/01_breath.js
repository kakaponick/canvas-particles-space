// Blind, clip 1 of films/blind/blind.json: the title on black, then a ring of matter that breathes 4-7-8.
// The image kept: a ring round a dark shadow swelling and settling at the pace of a breath.
// The question: can a film be made by an agent that never sees a frame of it?
// The turn: the words name the breath only once it is already running; the picture kept the pace first.
// The climax: the second round, each part of the breath named as it happens.
// The ending: the round closes and the reel goes through black to the next clip.
// Made blind: the setup is films/breath/breath.js's, tested there; nothing here was judged by eye.
/* global film, set, to, wait, shot, caption, breathe */
film({
  calm: true,
  seed: 3,
  warmup: 8,
  // A ring of matter (the guide's recipe), as films/breath/breath.js sets it
  settings: { gravityInertia: 0.92, orbitalStrength: 90, gravityStrength: 5, gravityReach: 8, baseSpeed: 0.03, trailIntensity: 0.08 }
})
set({ fade: 1 })

const IN = 4
const HOLD = 7
const OUT = 8
// One repeating track for each value, running under the whole clip from its first second
const round = breathe({ cameraZoom: [1, 1.12], ringBrightness: [1, 1.6] }, { in: IN, hold: HOLD, out: OUT })

const INK = '#e4ecf6'
const says = (text, seconds) => caption(text, seconds, { at: [0.5, 0.1], size: 0.034, color: INK, fade: 0.6, font: 'noto', plate: 0.45, width: 0.8 })
const word = (text, seconds) => caption(text, seconds, { at: [0.5, 0.92], size: 0.045, color: INK, fade: 1, font: 'noto', weight: 400, plate: 0.35 })

shot('title', () => {
  caption('ВСЛЕПУЮ', 5, { at: [0.5, 0.44], size: 0.09, font: 'unbounded', color: INK, fade: 0.6 })
  caption('Ни одного кадра этого фильма агент не видел', 5, { at: [0.5, 0.6], size: 0.032, font: 'noto', color: '#9aa6b8', fade: 0.6 })
  wait(5)
})

shot('the ring', () => {
  to({ fade: 0 }, 3)
  says('Кольцо материи дышит: вдох 4 секунды, задержка 7, выдох 8', round - 8)
  wait(round - 8)
})

shot('named', () => {
  word('вдох', IN)
  says('Одно слово breathe(): дорожка повторяется сама, хоть целый час', IN + HOLD)
  wait(IN)
  word('задержка', HOLD)
  wait(HOLD)
  word('выдох', OUT)
  says('Проверка calm: ни вспышек, ни рывков камеры', OUT)
  wait(OUT)
})
