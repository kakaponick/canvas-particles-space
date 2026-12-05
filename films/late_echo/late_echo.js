// Эхо опоздало. Задержка Шапиро.
//
// The image the viewer keeps: a ladder of bright fronts climbing the frame, each one nicked where it passed
//   the black dot, and a thin line ahead of them where they would have been.
// The question: send a signal past a mass and time its echo. Does it come back when the distance says it should?
// The turn: nothing stands in the signal's way and it is late all the same: beside a mass time runs slower
//   and the way is longer.
// The climax: the same flash drawn as rays, which go round the hole on both sides and cross behind it.
// The ending: two numbers: Venus in 1967, Cassini in 2002.
//
// The seed it started from (antialgorithm, visual): photocopy zine; the method's own colours; upside down or
// turned; stacked words; signal; an animal; a night bus; Mongolia; scissors.
// So: toner black and paper white with a copier's grain, the frame turned a quarter so the signal runs up
// it and once turned over, words in stacks, a bat as the one who signals, and the hole as the scissors
// that nick every front. The bus and the steppe gave nothing true to this subject and were left out.
//
// The law is the scene's Light Front (knobs.md, section 9): the first arrival of a flash's light near a
// Schwarzschild hole, at the real strength (1×), and its photons on the same paths. The front runs one way;
// a radar's echo goes there and back, which the last card says.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/late_echo/late_echo.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/late_echo/late_echo.js films/late_echo/out/late_echo.mp4
/* global film, set, to, wait, shot, caption, draw, meanwhile */

film({
  size: '1080p', seed: 1, warmup: 0,
  settings: {
    fieldEnabled: false, starsBrightness: 0,
    // Straight above the sheet, the frame turned a quarter: the signal comes from under the frame and runs up it
    threeD: true, threeDEase: 0, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, cameraMoveIn: -6, cameraRoll: 90,
    // The frame is turned a quarter, so the hole's place turns with it: these stand it right of the middle
    // and a little above it, clear of the words
    blackHoleSize: 3, blackHoleX: 0.55, blackHoleY: 0.71, ringBrightness: 1.4, ringBase: 1,
    gridSheet: 0.3, gridCell: 2, gridRings: 0, gridDepth: 4, gridColor: '#ffffff',
    // A train of five flashes from far off, so the fronts come in nearly straight; the ghost is the first
    // front as it would run with no mass
    gridFront: 4, gridFrontWidth: 1, gridFrontX: -60, gridFrontY: 0, gridFrontRun: 0, gridFrontColor: '#ffffff',
    gridFrontPulses: 5, gridFrontPulseGap: 3.5, gridFrontGhost: 1, gridFrontGhostColor: '#ffffff',
    gridPhotonCount: 3008, gridPhotonTrail: 4, gridPhotonColor: '#ffffff',
    // A photocopy: no colour, hard contrast
    gradeSaturation: 0, gradeContrast: 1.6, gradePivot: 0.2
  }
})
set({ fade: 1, filmGrain: 0.07, filmHold: 1 })

// Words in a stack, heavy, against the left edge
const stack = (words, seconds, more = {}) => caption(words, seconds, {
  at: [0.06, 0.5], anchor: 'left', align: 'left', font: 'unbounded', weight: 800, size: 0.058, fade: 0.25, plate: 0.94, ...more
})
const note = (words, seconds, more = {}) => caption(words, seconds, {
  at: [0.06, 0.9], anchor: 'left', align: 'left', font: 'noto', size: 0.028, color: '#e2e2e2', fade: 0.3, plate: 0.94, ...more
})

shot('bat', () => {
  stack('ЛЕТУЧАЯ МЫШЬ\nКРИЧИТ\nИ ЖДЁТ ЭХО', 3.2, { at: [0.5, 0.5], anchor: 'center', align: 'left', size: 0.07 })
  wait(3.5)
  stack('ЧЕМ ПОЗЖЕ ЭХО,\nТЕМ ДАЛЬШЕ\nСТЕНА', 3.2, { at: [0.5, 0.5], anchor: 'center', align: 'left', size: 0.07 })
  wait(3.5)
})

// The fronts come up the frame evenly: nothing is in their way yet
shot('radar', () => {
  set({ gridFrontRun: 46 })
  meanwhile(() => { to({ gridFrontRun: 58 }, 13, 'linear') })
  to({ fade: 0 }, 1)
  stack('1964.\nИРВИН ШАПИРО:\nПОСЛАТЬ\nРАДАРНЫЙ\nИМПУЛЬС\nМИМО СОЛНЦА', 5.6)
  wait(6)
  stack('И ЗАСЕЧЬ,\nКОГДА\nВЕРНЁТСЯ ЭХО\nОТ ВЕНЕРЫ', 5.6)
  note('здесь вместо Солнца чёрная дыра: у неё опоздание видно глазом', 5.6)
  wait(6)
})

// They pass the mass: each front bends round it and falls behind the thin line of the front with no mass
shot('pass', () => {
  meanwhile(() => { to({ gridFrontRun: 80 }, 17, 'linear') })
  stack('У МАССЫ\nВРЕМЯ ИДЁТ\nМЕДЛЕННЕЕ,\nА ПУТЬ\nДЛИННЕЕ', 6.4)
  wait(7)
  stack('ФРОНТ\nОТСТАЁТ', 9.6)
  note('тонкая линия впереди: так шёл бы первый фронт без массы', 9.6)
  wait(10)
})

// A cut, as a copier enlarges a detail: the frame turned over and pushed in on the hole, and the train sent
// past it once more: every front carries the same nick
shot('nick', () => {
  set({ cameraRoll: -90, cameraZoom: 2.4, blackHoleX: 0.62, blackHoleY: 0.5, gridFrontRun: 62 })
  meanwhile(() => { to({ gridFrontRun: 80 }, 9, 'linear') })
  stack('ДЫРА\nНАДРЕЗАЕТ\nКАЖДЫЙ\nФРОНТ', 8.6)
  note('половины фронта сходятся за ней с опозданием', 8.6)
  wait(9)
})

// The same flash as light itself, from close by: rays round both sides of the hole
shot('rays', () => {
  set({ cameraRoll: 90, cameraZoom: 1, blackHoleX: 0.56, blackHoleY: 0.78, gridFront: 0, gridFrontGhost: 0, gridFrontRun: 0, gridFrontX: -14, gridFrontPhotons: 2 })
  meanwhile(() => { to({ gridFrontRun: 34 }, 13, 'linear') })
  stack('ТОТ ЖЕ\nИМПУЛЬС\nЛУЧАМИ', 4.6)
  wait(5)
  stack('ЛУЧИ ОГИБАЮТ\nДЫРУ С ДВУХ\nСТОРОН\nИ СКРЕЩИВАЮТСЯ', 7.6)
  wait(8)
})

shot('numbers', () => {
  to({ fade: 0.82 }, 1)
  stack('ВЕНЕРА, 1967:\nЭХО ПОЗЖЕ\nНА 200\nМИКРОСЕКУНД\nЗА ПОЛЧАСА ПУТИ', 5.6, { at: [0.5, 0.46], anchor: 'center', size: 0.062 })
  wait(6)
  stack('«КАССИНИ», 2002:\nСОШЛОСЬ\nС ЭЙНШТЕЙНОМ\nДО 0,002 %', 5.6, { at: [0.5, 0.46], anchor: 'center', size: 0.062 })
  note('в кадре путь в одну сторону; радар мерит туда и обратно, и опоздание вдвое больше', 5.6, { at: [0.5, 0.88], anchor: 'center', align: 'center' })
  wait(5.6)
  to({ fade: 1 }, 1.4)
})
