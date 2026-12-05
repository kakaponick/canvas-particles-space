// Плитка. Игра: угадай, вращается ли чёрная дыра.
//
// The image the viewer keeps: a black hole's horizon tiled like the floor of a pool, the seams wound into a whirl.
// The question: a black hole is black and has no marks on it; can anyone tell whether it turns?
// The turn: the tiles were ours. A real horizon carries no marks and sheds no light, and the answer has to
//   come from what is round the hole.
// The climax: gas dropped straight at the hole comes round it in a spiral; stop the hole and the gas falls straight.
// The ending: the spin's axis drawn through the hole, the one needle this compass has, and M87* read the same way.
//
// The seed it started from (antialgorithm, visual): mosaic tiles; very dark and low key; one detail very
// close; cut out letters; guess; a machine; a public pool; Bavaria; compass.
// So: the horizon's own map as tiles in the green of pool water, a frame that stays black but for them, a
// camera that never leaves the shadow's edge, signs with their letters cut out of a tile as depth marks are
// at a pool's edge, three rounds of a guessing game, and the axis as the compass's needle.
//
// What is nature's here and what is not (knobs.md, "Spin", "The horizon grid"): the shadow's shape, the ring's
// bright side (Follow Spin) and the turn of space that carries the gas (Frame Drag 1) are the real things;
// the tiles are the horizon's own map, which the film says is ours; Gravity 6 makes the gas quick enough to
// see, which leans its spiral less than nature's pull would, not more.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/tiles/tiles.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/tiles/tiles.js films/tiles/out/tiles.mp4
/* global film, set, to, wait, shot, caption, draw, meanwhile */

const LINES = {
  first: 'Перед вами чёрная дыра. Вращается она или стоит?',
  tiles: 'Выложим её горизонт плиткой, как дно бассейна.',
  straight: 'Швы ровные. Эта стоит.',
  poles: 'Сверху её полюс, снизу второй: свет огибает дыру, и горизонт виден весь сразу.',
  second: 'А эта?',
  hint: 'Подсказка: кольцо света с одного бока ярче.',
  wound: 'Швы закручены. Вращается: девять десятых от предела.',
  ours: 'Но плитку положили мы. Настоящий горизонт ничем не размечен и не светит.',
  gas: 'Как угадать без неё? Бросим в дыру газ. Пока она стоит, он падает по прямой.',
  spiral: 'Раскрутим дыру — и газ идёт по спирали. Падать прямо здесь нельзя: вращается само пространство.',
  axis: 'Ось и сторона поворота. Другой стрелки у этого компаса нет.',
  m87: 'В 2019 году так прочли дыру в галактике M87: по яркому боку кольца.'
}

const WATER = '#39c9bd'
const INK = '#04110f'

film({
  size: '1080p', seed: 2, warmup: 0,
  settings: {
    threeD: false, lensingEnabled: false, fieldEnabled: false,
    blackHoleSize: 12, blackHoleSpin: 0, spinTilt: 35, spinAxis: 0, cameraZoom: 2.6,
    // The gas of the third round, dropped straight: no flight, no swirl, the pull alone
    baseSpeed: 0, orbitalStrength: 0, gravityStrength: 6, gravityReach: 9, gravityDepth: 60, trailIntensity: 0.02,
    speedGlow: 0.1, speedGlowKnee: 0.25, baseBrightness: 2.6, numParticles: 50000, particleSize: 2.4, particleSizeMin: 1.2,
    // The ring's bright side from the spin, as the camera sees it
    ringSpinFollow: 1, ringDoppler: 0.9, ringBase: 0.9, ringBrightness: 1.1, ringGlow: 0.5,
    gridHorizon: 0, gridHorizonCells: 14, gridHorizonHaze: 0, gridHorizonLine: 2.6, gridHorizonPace: 1, gridColor: WATER,
    spinAxisColor: WATER, spinAxisLength: 3.2, spinAxisWidth: 2.5, spinAxisTurn: 1.2, spinAxisTurnAt: 1.9,
    // The gas in the water's own colours
    colorPalette: [{ r: 214, g: 242, b: 236, enabled: true, percent: 65 }, { r: 57, g: 201, b: 189, enabled: true, percent: 35 }],
    starsBrightness: 0.5,
    // Low key: a dark, firm frame with its black a shade toward the water
    gradeExposure: -0.25, gradeContrast: 1.15, gradePivot: 0.3, gradeShadows: '#020807'
  }
})
set({ fade: 1, vignette: 0.45, filmGrain: 0.04, filmHold: 1 })

const say = (line, seconds, more = {}) => caption(LINES[line], seconds, { at: [0.5, 0.925], font: 'noto', size: 0.034, width: 0.8, plate: 'auto', ...more })

// A sign with its letters cut out of a tile, as a depth mark is at a pool's edge
const sign = (words, seconds, x, y, w, size = 0.03) => {
  draw({ kind: 'rect', center: [x, y], size: [w, size * 1.9], round: 0.004, fill: WATER, color: WATER, width: 0.001, fade: 0.4 }, seconds)
  caption(words, seconds, { at: [x, y], font: 'unbounded', weight: 800, size, color: INK, fade: 0.4 })
}

shot('title', () => {
  sign('ПЛИТКА', 3.8, 0.5, 0.45, 0.62, 0.1)
  caption('игра в три раунда: вращается ли чёрная дыра', 3.8, { at: [0.5, 0.63], font: 'noto', size: 0.032, color: '#8fa3a0', fade: 0.6 })
  wait(4.2)
})

shot('round one', () => {
  to({ fade: 0 }, 1.6)
  sign('РАУНД 1', 15, 0.17, 0.1, 0.19)
  say('first', 4.2)
  wait(6.2)
  // The answer is laid on the horizon
  say('tiles', 3.8)
  meanwhile(() => { to({ gridHorizon: 0.9 }, 2.4) })
  meanwhile(() => { to({ cameraZoom: 3.5 }, 13) })
  wait(4)
  sign('СТОИТ', 9.4, 0.83, 0.1, 0.17)
  say('straight', 3)
  wait(3.4)
  say('poles', 5.4)
  wait(6)
})

shot('round two', () => {
  // Another hole: the tiles go, the spin comes while the picture is dark
  to({ fade: 1 }, 0.7)
  set({ gridHorizon: 0, blackHoleSpin: 0.9, cameraZoom: 2.6, gridHorizonShift: 0.35 })
  to({ fade: 0 }, 0.9)
  sign('РАУНД 2', 17.4, 0.17, 0.1, 0.19)
  say('second', 2.4)
  wait(4)
  say('hint', 3.8)
  wait(5)
  meanwhile(() => { to({ gridHorizon: 0.9 }, 2.4) })
  meanwhile(() => { to({ cameraZoom: 3.5 }, 14) })
  wait(2.6)
  sign('ВРАЩАЕТСЯ', 5.8, 0.8, 0.1, 0.27)
  say('wound', 5)
  wait(5.8)
})

shot('ours', () => {
  say('ours', 5.6)
  meanwhile(() => { wait(1.6); to({ gridHorizon: 0 }, 3) })
  wait(6.4)
})

// Round three: no tiles. The camera backs off the shadow and gas is dropped straight at a hole that stands
shot('round three', () => {
  to({ fade: 1 }, 0.7)
  set({ blackHoleSpin: 0, fieldEnabled: true, cameraZoom: 1.7, gradeExposure: 0.3 })
  wait(1.5)
  to({ fade: 0 }, 1.2)
  sign('РАУНД 3', 18, 0.17, 0.1, 0.19)
  say('gas', 6)
  wait(7)
  meanwhile(() => { to({ blackHoleSpin: 0.9 }, 4) })
  say('spiral', 8)
  wait(11)
})

shot('compass', () => {
  meanwhile(() => { to({ spinAxisLine: 2.2 }, 1.5) })
  say('axis', 4.6)
  wait(5.4)
  say('m87', 5)
  wait(5.6)
  to({ fade: 1 }, 2)
})
