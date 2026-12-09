// Blind, clip 4 of films/blind/blind.json: the breathing ring again, beside the list of what the engine gained.
// The image kept: the ring on the right still breathing while the list builds on the left.
// The question: what, in one frame, was added?
// The turn: the list is over and the picture goes dark while the breath runs on.
// The climax: the last line on black, said to the one who watches.
// The ending: black.
// Made blind: the ring is films/breath/breath.js's with the hole moved right for the words; not judged by eye.
/* global film, set, to, wait, shot, caption, breathe */
film({
  calm: true,
  seed: 3,
  warmup: 8,
  settings: { gravityInertia: 0.92, orbitalStrength: 90, gravityStrength: 5, gravityReach: 8, baseSpeed: 0.03, trailIntensity: 0.08, blackHoleX: 0.72 }
})
set({ fade: 1 })
breathe({ cameraZoom: [1, 1.12], ringBrightness: [1, 1.6] }, { in: 4, hold: 7, out: 8 })

const INK = '#e4ecf6'
const LIST = [
  '· повтор дорожек и слово breathe()',
  '· фильмы до часа и бесшовная петля',
  '· проверка спокойного фильма: calm',
  '· Земля как тело сцены',
  '· путь света, ось и увлечение считает сцена'
].join('\n')

shot('the list', () => {
  to({ fade: 0 }, 1.5)
  caption('Что появилось в движке', 13.5, { at: [0.05, 0.22], anchor: 'left', size: 0.04, font: 'unbounded', color: INK, fade: 0.6, plate: 0.55 })
  caption(LIST, 13.5, { at: [0.05, 0.52], anchor: 'left', align: 'left', size: 0.03, font: 'noto', color: INK, fade: 0.6, plate: 0.55, width: 0.5, reveal: 'lines', revealOver: 7 })
  wait(13.5)
})

shot('to black', () => {
  to({ fade: 1 }, 2.5)
  caption('Первый зритель этого фильма — вы', 5, { at: [0.5, 0.5], size: 0.04, font: 'noto', color: INK, fade: 0.8 })
  wait(5)
})
