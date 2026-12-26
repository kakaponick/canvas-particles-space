// Sixty-one orders, the way back: from the edge of the observable universe to the Big Bang. What we see today is held
// at one size on screen while time runs back, so the frame's height reads its real size: a times today's, a = 2.725 K /
// T of the plasma that fills it. The size is the film's "powers" with no bodies (the universe is plasma all the way
// back), its ruler (the lensed grid in powers of ten, as in the first clip) running down: 10^26 metres at the wall of
// the microwave background, 10^18 at the birth of helium, a metre at the end of inflation, smaller than a proton before
// it, down to the Planck length the film began at.
//
// Looking further is looking back: past the galaxies stands the wall where the young universe's light was let go, and
// beyond it hotter plasma to the Big Bang's horizon (the Primordial Plasma layer).
/* global film, drive, wait, caption, draw, meanwhile, at, to, powers */
film({
  size: '1080p', fps: 60, seed: 61, preset: 'Schwarzschild',
  settings: {
    fieldEnabled: false, blackHoleSize: 0, followFrequency: 60, cameraFloat: 0, cameraBank: 0, starsBrightness: 0,
    // As the first clip leaves them: the cosmic web an even glow round the wall
    cosmicWeb: 1.6, cosmicWebGalaxies: 16, cosmicWebSize: 0.14, cosmicWebCell: 0.05,
    plasma: 1, plasmaGrain: 60, plasmaMottle: 0.3, plasmaBoil: 0, plasmaColor: '#ff7a2e', plasmaHotColor: '#ffc88a'
  }
})

// --- Time, back ---------------------------------------------------------------------------------------------

// [second, log10 of the frame's height in metres]: 27.35 is where the first clip ends; each stop below is the
// observable universe's size at that moment, log10(2.24e27 * 2.725 / T)
const KEYS = [
  [0, 27.35], [6, 27.35], // the edge of what we see, today
  [16, 24.6], [20, 24.31], // 380 000 years, 3000 K
  [23.5, 18.5], [28, 18.0], // three minutes, a billion degrees
  [30.5, 15.1], [35, 14.78], // ten microseconds, 2·10^12 K
  [39, 0.4], [46, 0.08], // the end of inflation
  [48.5, 0], [53.5, -26], // inflation, run back: 10^26 times in a blink
  [56.5, -27], [61, -34.5], [70, -34.8] // down to the Planck length
]
const END = 70

// The ruler (counter and one-cell bar) runs from the first frame, as the first clip leaves it, and goes before the
// closing card
powers({ keys: KEYS, bodies: [], ruler: { to: 66.5, unit: 'м', label: 'одна клетка сетки' } })
const W = 1080 / 1920
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const smooth = u => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
const rad = a => a * Math.PI / 180
// On screen, as the first clip leaves them: the observable universe's radius and the wall of the microwave background
// inside it (45.7 of its 46.5 billion light years)
const SEEN = 4.40e26 / Math.pow(10, 27.35)
const WALL = SEEN * 45.7 / 46.5

meanwhile(() => drive({
  fade: s => smooth((s - 66.5) / 2.5),
  // The ruler's grid as the first clip leaves it, then quieter over the bright plasma
  gridSky: s => 0.2 - 0.08 * smooth((s - 6) / 6),
  // The plasma's spots hold still as the first clip leaves them, then stir as the young universe heats
  plasmaBoil: s => 0.3 * smooth((s - 8) / 6),
  // The galaxies go out as time runs back past their birth
  cosmicWeb: s => 1.6 * (1 - smooth((s - 7) / 6)),
  // The wall closes in until, at 380 000 years, the whole universe is plasma; its hottest part, the Big Bang's
  // horizon, comes with it
  plasmaRadius: s => 100 * WALL * (1 - smooth((s - 8) / 10)),
  plasmaDepth: s => 100 * (SEEN - WALL) * (1 - smooth((s - 8) / 10)),
  // Brighter as it heats, and a flash at the Planck era before the dark
  plasma: s => 1 + 0.3 * smooth((s - 18) / 30) + 1.5 * smooth((s - 61) / 2.5)
}, END))
// Black-body colours as it heats: orange 3000 K (as the wall is seen), yellow-white, white 6500 K, blue-white past 20
// 000 K
meanwhile(() => {
  wait(18)
  to({ plasmaColor: '#ffb46b', plasmaHotColor: '#ffb46b' }, 2)
  to({ plasmaColor: '#ffe4c4', plasmaHotColor: '#ffe4c4' }, 6)
  to({ plasmaColor: '#f6f4ff', plasmaHotColor: '#f6f4ff' }, 6)
  to({ plasmaColor: '#b9ccff', plasmaHotColor: '#b9ccff' }, 9)
})

// --- Words ------------------------------------------------------------------------------------------------

const WHITE = '#ffffff'
const SOFT = '#9fb0c8'

const name = { at: [0.955, 0.1], anchor: 'right', align: 'right', font: 'noto', size: 0.032, weight: 600, fade: 0.5, plate: 0.45 }
const note = { at: 'bottom', font: 'noto', size: 0.03, plate: 0.55, fade: 0.5 }
const named = (text, from, to) => at(from, () => caption(text, to - from, name))
const noted = (text, from, to) => at(from, () => caption(text, to - from, note))

// What we see today: a dashed edge, until inflation runs back
at(6, () => {
  draw({ kind: 'circle', center: [0.5, 0.5], radius: SEEN, color: WHITE, width: 0.0016, dash: [0.008, 0.008], opacity: 'o', values: { o: s => 0.8 * smooth(s / 1) * (1 - smooth((s - 42) / 1.5)) } }, 44)
  caption('всё, что мы видим сегодня', 41, {
    at: [0.5 + SEEN * Math.cos(rad(35)) * W + 0.012, 0.5 - SEEN * Math.sin(rad(35))], anchor: 'left', font: 'noto', size: 0.022, color: WHITE, fade: 0.5, plate: 0.45
  })
})

noted('Дальше — стена реликтового излучения: за ней\nВселенная ещё раскалённая плазма', 0.6, 7.6)
named('Время назад\nВселенная сжимается и нагревается', 8.4, 15.6)
named('380 000 лет · 3000 K', 16.6, 23)
noted('Вся Вселенная — светящаяся плазма.\nЕё свет мы видим как реликтовое излучение', 17.4, 23)
named('3 минуты · 10^{9} K', 23.8, 30.2)
noted('Рождаются ядра гелия', 24.6, 30.2)
named('10 микросекунд · 2·10^{12} K', 30.8, 38.8)
noted('Протонов ещё нет: кварки и глюоны свободны', 31.6, 38.8)
named('10^{-32} секунды · конец инфляции', 39.6, 47.8)
noted('Всё, что мы видим сегодня, — размером около метра', 40.4, 47.8)
noted('Инфляция назад: всё в 10^{26} раз меньше —\nнамного меньше протона', 48.6, 54.6)
named('10^{-43} секунды · планковская эпоха', 55, 62.4)
noted('Здесь кончается известная физика —\nу планковской длины, откуда начался наш путь', 55.6, 62.4)
at(63.2, () => caption('61 порядок туда — и обратно', 4.6, { at: [0.5, 0.5], font: 'unbounded', size: 0.045, fade: 0.6, plate: 0.5 }))

wait(END)
