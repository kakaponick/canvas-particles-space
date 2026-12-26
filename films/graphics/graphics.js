// A popular-science film carried by graphics over the picture: radius rings in the shadow, a labelled arrow riding the
// scene, a ring following a setting, a chart with a walking dot and counting caption, a second hole's orbit with a
// camera panning to it, a framed picture.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/graphics/graphics.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/graphics/graphics.js films/graphics/out/graphics.mp4
// The picture is films/graphics/ring.png, read from the folder the film server runs in (the repository).
/* global film, set, to, wait, shot, caption, draw, meanwhile */
film({ seed: 12, preset: 'Schwarzschild', settings: { blackHoleX: 0.36, baseBrightness: 0.5 } })
set({ fade: 1 })

// The scene's unit is the shadow's edge, 2.6 r_s
const RS = 1 / 2.598
const GOLD = '#ffd27a'
const BLUE = '#8fc7ff'
const column = (y, more = {}) => ({ at: [0.74, y], width: 0.42, align: 'left', font: 'noto', size: 0.04, ...more })
const label = (x, y, more = {}) => ({ at: { hole: [x, y] }, font: 'noto', size: 0.028, ...more })

shot('anatomy', () => {
  to({ fade: 0, cameraZoom: 3 }, 2)
  caption('Что внутри *{тени}', column(0.3, { size: 0.05 }))
  // The shadow hides the horizon and the photon sphere
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: RS, color: BLUE, fill: BLUE, fillOpacity: 0.18, draw: 1.2 })
  caption('горизонт, r_{s}', label(0, 0, { color: BLUE, size: 0.024 }))
  wait(1.5)
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 1.5 * RS, color: GOLD, dash: true, draw: 1.2 })
  caption('фотонная сфера, 1,5 r_{s}', label(0, -0.73, { color: GOLD, size: 0.024 }))
  wait(1.5)
  draw({ kind: 'line', arrow: 'end', points: [{ hole: [1.5, -1.12] }, { hole: [0.78, -0.66] }], draw: 0.8 })
  caption('край тени, 2,6 r_{s}', label(2.1, -1.27))
  caption('Тень в 2,6 раза шире горизонта:\nсвет, прошедший ближе, уже не выходит', column(0.48, { reveal: 'lines', revealOver: 2 }))
  wait(3)
})

shot('einstein', () => {
  set({ gridSky: 0.35 })
  to({ cameraZoom: 1.3 }, 1.5)
  // 'einsteinRadius' is read from the lens, so the ring stays on the Einstein ring while the hole grows
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 'einsteinRadius', color: GOLD, dash: [0.02, 0.012], width: 0.003 })
  caption('Кольцо Эйнштейна:\n*{#{einsteinRadius:1,}} радиуса тени', column(0.36))
  caption('Чем тяжелее линза,\nтем шире кольцо', column(0.56, { size: 0.034, color: '#b8c4d6' }))
  to({ blackHoleSize: 12 }, 3.5)
  wait(1)
})

// One number moves the falling dot, the chart's dot and the caption's count
shot('fall', () => {
  set({ gridSky: 0 })
  const distance = u => 10 - 8.9 * u
  const slowed = r => Math.sqrt(1 - 1 / r)
  const curve = []
  // More points where the curve is steep, close to the horizon
  for (let step = 0; step <= 80; step++) {
    const r = 1 + 9 * (step / 80) ** 3
    curve.push([+r.toFixed(4), +slowed(r).toFixed(4)])
  }
  draw({
    kind: 'circle', center: { hole: ['x', 'y'] }, radius: 0.07, fill: '#ffffff',
    values: { x: (s, u) => distance(u) * RS * 0.8, y: (s, u) => distance(u) * RS * 0.6 }
  })
  draw({
    kind: 'plot', box: [0.64, 0.5, 0.29, 0.3], x: [1, 10], y: [0, 1], points: curve, color: GOLD, plate: 0.55,
    xLabel: 'r / r_{s}', yLabel: 'ход часов, dτ / dt', marker: 'r', draw: 1.5,
    values: { r: (s, u) => distance(u) }
  })
  caption('До центра: *{#{r:1,} r_{s}}\nЧасы идут в *{#{slower:2,}} раза медленнее', column(0.26, {
    values: { r: (s, u) => distance(u), slower: (s, u) => 1 / slowed(distance(u)) }
  }))
  meanwhile(() => { to({ cameraZoom: 1.6 }, 8, 'in') })
  wait(8)
})

shot('pair', () => {
  set({ companionSize: 0.6, companionDistance: 6, companionSpeed: 2.5, cameraZoom: 1 })
  // Seen from the main hole the second circles at their distance, so the ring stays on the main hole and reads the
  // distance as the track closes it
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: 'companionDistance', dash: true, color: BLUE, width: 0.003 })
  draw({ kind: 'line', points: [{ hole: [0, 0] }, { companion: [0, 0] }], color: BLUE, width: 0.0025, opacity: 0.7 })
  caption('вторая чёрная дыра', { at: { companion: [0, 1.9] }, font: 'noto', size: 0.028 })
  caption('Расстояние: *{#{companionDistance:1,}} радиуса\nЧем ближе, тем быстрее оборот', column(0.2, { at: [0.72, 0.16] }))
  wait(2)
  // The camera leaves the pair's centre for the second hole and rides round its orbit with it
  meanwhile(() => { to({ cameraZoom: 2.2, cameraPair: 1 }, 3) })
  to({ companionDistance: 3.2 }, 5)
})

shot('telescope', () => {
  set({ companionSize: 0, cameraZoom: 1, cameraPair: 0 })
  draw({ kind: 'rect', center: [0.76, 0.42], size: [0.5, 0.5], round: 0.02, fill: '#000000', fillOpacity: 0.7, color: '#b8c4d6', width: 0.002 })
  draw({ kind: 'image', src: 'films/graphics/ring.png', center: [0.76, 0.42], width: 0.44 })
  caption('Так тень видит телескоп:\nразмытое кольцо (схема)', column(0.78, { at: [0.76, 0.8], align: 'center', size: 0.034 }))
  wait(3.5)
  to({ fade: 1 }, 1.5)
})
