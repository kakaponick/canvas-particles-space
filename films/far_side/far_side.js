// Обратная сторона. Где она у звезды, которую гнёт её собственное тяготение.
//
// The image the viewer keeps: a white-hot ball with both its hot poles in view at once, a spot at its
//   middle and the other pole a ring round its rim.
// The question: where is the far side of a star twenty-five kilometres across?
// The turn: drawn as a plain ball its hot spot sets behind the limb, as on any ball. With its own gravity
//   bending its light the spot no longer sets: it rides round the back and stays on the face, near the rim.
// The climax: the same mass squeezed smaller, the far side opening until all of the surface stands in the
//   frame at once, held for two turns; then its light goes out, and a hole stands where the star did.
// The ending: the eye gets used to the dark, the sky comes out, and the camera draws back from a black disc
//   that bends the stars round it and shows no side at all.
//
// The shots, each one picture: the question on black; the star far off inside the ring of a city's road, the
// camera closing in; the plain ball, slow, its spot setting; the bend coming on while the spot is
// behind (the quietest shot, the one that turns the film); the squeeze, the only event, the longest shot and
// the one with fewest words; the whole star, its other pole named where it stands; the light going out; the
// hole, the widest and stillest.
//
// The law is the scene's Neutron Star (knobs/neutron-star.md, docs/scene/neutron_star.md). Nature's: a black
// body at a million kelvin under its dipole's heat (Cap Contrast, Hot Spot), Limb Darkening 0.6, Surface Bend
// 1 from the turn on, a turn in ten seconds, inside a magnetar's two to twelve, and the lens round it with no
// absorption. The star spins far too slowly for its turn to shift its light (Black Hole Spin 0). The camera
// stands where it is drawn from, 33 Schwarzschild radii off at the portrait (Black Hole Size 7), and sees
// less of the star than a far one would (70% at Star Surface 1.4, not 75%); it closes in and draws back by
// Black Hole Size, which moves it, through one long lens (Zoom 3.25, which only frames), so the sky stays
// where it is as the star grows. The sky's sphere is 3.25 times the focal length (Sky Size 3120), so its
// stars stand as close on the frame as at Zoom 1.
// The film's, each said where it stands:
//   - Surface Bend 0 and Lens Formed 0 until the turn: a ball no star is, named as one on screen.
//   - The squeeze is a hand on Star Surface, from 1.4 (a surface 2.96 Schwarzschild radii out) to 1.03
//     (1.76): a row of still stars of one mass, no law of collapse. A real one runs on the dynamical time,
//     milliseconds, as the last caption says.
//   - The light goes out by a hand on Neutron Star; the rim comes in to the shadow's once it is dark: the
//     scene's climb stops at the photon sphere, and a collapse's redshift runs on past it. At a million kelvin
//     the climb dims the face and leaves its colour, all of its visible light being one blue white.
//   - Star Brightness rises as the star goes out, as an eye opens in the dark: a camera's, no law.
// Its numbers: 25 km is twice 2.96 r_s for 1.4 solar masses (r_s 4.13 km), beside NICER's 12.7 and 13.0 km
// for PSR J0030+0451; the ring is the Moscow ring road, 108.9 km round, drawn round the plain ball at the
// ball's own scale (its 12.24 km radius drawn at the rim); the share of the surface in the frame is that the
// grazing ray from the camera shows, SEEN below.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/far_side/far_side.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/far_side/far_side.js films/far_side/out/far_side.mp4
/* global film, set, to, wait, shot, caption, draw, meanwhile, at, now */

const LINES = {
  question: 'Где обратная сторона\nу звезды поперечником 25 километров?',
  star: 'Нейтронная звезда: 1,4 массы Солнца — и поместилась бы внутри МКАД',
  road: 'МКАД · 109 км',
  ball: 'Нарисуем её сначала как обычный шар',
  sets: 'Горячее пятно у полюса уходит за край — на обратную сторону',
  bends: 'А теперь — как есть: её тяготение гнёт её собственный свет',
  squeeze: 'Сожмём ту же массу сильнее',
  pole: 'второй полюс — прямо за звездой',
  whole: 'Обратной стороны не осталось',
  hole: 'Чёрная дыра: теперь нет и лицевой',
  real: 'В природе звезда сжимается в дыру за тысячные доли секунды.\nЗдесь сжатие вела рука.'
}

// The share of the surface the camera sees at a Star Surface, 33 Schwarzschild radii off: the ray from it
// that grazes the surface, followed directly (u'' + u = 1.5 u^2 from the camera) to where it comes nearest,
// 0.5 (1 - cos of how far round it has swept); 1.03 shows 99.9%, the last speck straight behind
const SEEN = [
  [1.03, 0.9989], [1.035, 0.9952], [1.04, 0.9898], [1.05, 0.9768], [1.06, 0.9626], [1.08, 0.9342], [1.1, 0.9078],
  [1.15, 0.8521], [1.2, 0.8085], [1.25, 0.7734], [1.3, 0.7443], [1.35, 0.7196], [1.4, 0.6983]
]
const seen = surface => {
  for (let i = 1; i < SEEN.length; i++) {
    const [from, low] = SEEN[i - 1]
    const [till, high] = SEEN[i]
    if (surface <= till) return low + (high - low) * (surface - from) / (till - from)
  }
  return SEEN[SEEN.length - 1][1]
}

// The star as it is found, and the one the squeeze ends on, the first that shows all of itself (a surface
// 1.76 Schwarzschild radii out): its rim seen, in shadow radii. Nearer the photon sphere the rays wind round
// the star and show it again, which the scene does not draw, so no lit frame goes further in
const SURFACE = 1.4
const SQUEEZED = 1.03
// The camera: one long lens, and the hole's size, which sets how far off it stands (231 / size Schwarzschild
// radii on a 16:9 frame): 62 when the star is found, 33 at the portrait, the rim 32% of the frame's height
// from its middle, 77 at the end
const ZOOM = 3.25
const FOUND = 3.7
const PORTRAIT = 7
const LEFT = 3
// A turn every ten seconds. The spot stands farthest round the back 0.26 of a turn after the turn starts,
// and in the middle of the face half a turn later: the star stands still on black until FIRST, so it is
// farthest at FAR, where the plain ball hides it, and every turn before and after: at BENT, a turn later,
// the bend has come on
const TURN = 0.1
const ROUND = 1 / TURN
const FIRST = 3.9
const FAR = FIRST + 0.26 * ROUND + ROUND
const BENT = FAR + ROUND
// The seconds of the film
const LIT = 4.4
const NEAR = 11
const BEND = FAR + 0.5 * ROUND
const SQUEEZE = BENT + 10.5
const SQUEEZE_TAKES = 14
const WHOLE = SQUEEZE + SQUEEZE_TAKES
const OUT = BENT + 3.5 * ROUND + 1
const HOLE = OUT + 2.2
const END = HOLE + 15.2
// The plain ball's 12.24 km radius drawn at its rim, 1.4 shadow radii: the ring road's 17.33 km as far out
const ROAD = SURFACE * 17.33 / 12.24

film({
  size: '1080p', seed: 3, warmup: 0,
  settings: {
    // One body on black: no field, no ring (a star has none), the hole under it at rest
    fieldEnabled: false, ringEnabled: false, blackHoleFollowing: false, blackHoleSpin: 0,
    blackHoleSize: FOUND, lensingAbsorption: 0,
    // The star: a million kelvin at its poles, its magnetic equator 4.5 times cooler, a spot of five million
    // at its north pole. The magnetic axis leans 52 degrees from the spin's, and the spin's 52 from the line
    // to the camera, so once a turn the spot crosses the middle of the face and the other pole stands
    // straight behind, and half a turn on the spot stands 104 degrees round: behind a plain ball's limb,
    // inside the bent star's 113
    neutronStar: 1, neutronSurface: SURFACE, neutronHeat: 1000000, neutronCaps: 4.5, neutronTilt: 52,
    neutronSpot: 5000000, neutronSpotSize: 16, neutronTurn: 0, spinTilt: 52, spinAxis: 0,
    // A plain ball until the turn
    neutronBend: 0, lensingFormed: 0,
    // A camera on a tripod, straight on
    cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, cameraZoom: ZOOM,
    // A sky dense enough to show a hole by its lens, dim while the star is lit; the render's own sky
    starCell: 8, starDensity: 0.25, starsBrightness: 0.8, starsSize: 1.9, skySize: 3120,
    // The halo of the spot alone, held to the star's size as the camera closes in
    bloom: 0.6, bloomThreshold: 1.8
  }
})
set({ fade: 1 })

const until = second => wait(second - now())
const say = (line, seconds, more = {}) => caption(LINES[line], seconds, {
  at: [0.5, 0.925], font: 'noto', size: 0.036, width: 0.86, plate: 'auto', fade: 0.5, ...more
})
const smooth = u => u * u * (3 - 2 * u)
// The other pole, named where it stands: a ring just inside the rim, a line to it from beside the star
const pole = seconds => caption(LINES.pole, seconds, {
  at: 'hole', angle: -38, radius: 0.97 * SQUEEZED, font: 'noto', size: 0.028, color: '#c9ced6', fade: 0.5
})

at(FIRST, () => { set({ neutronTurn: TURN }) })

shot('the question, on black', () => {
  wait(0.3)
  caption(LINES.question, LIT - 0.1, { at: 'center', font: 'unbounded', weight: 400, size: 0.04, fade: 0.5 })
  until(LIT)
})

shot('a star inside a city\'s ring road', () => {
  meanwhile(() => { to({ fade: 0 }, 2) })
  wait(0.2)
  meanwhile(() => { to({ blackHoleSize: PORTRAIT, bloom: 1.5 }, NEAR - now() - 0.2) })
  wait(0.8)
  say('star', 4.8)
  wait(0.2)
  // The ring road round the plain ball at its own scale, gone before the camera brings it to the words
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: ROAD, dash: [0.012, 0.01], color: '#c9ced6', width: 0.0022, draw: 1.2, fade: 0.5 }, 3.1)
  wait(0.6)
  caption(LINES.road, 2.5, { at: { hole: [1.55, 1.6] }, anchor: 'left', font: 'unbounded', weight: 400, size: 0.022, color: '#c9ced6', fade: 0.5 })
  until(NEAR)
})

shot('drawn as a plain ball, its hot spot sets', () => {
  say('ball', 3.2)
  // The spot's middle is behind the limb from 1.8 s before it stands farthest round to 1.8 s after: the words
  // come as it nears the limb and go as it rises
  until(FAR - 2.3)
  say('sets', 4.6)
  until(BEND)
})

shot('its own gravity bends its light, and the spot stays', () => {
  wait(0.3)
  say('bends', 5)
  until(BENT - 2)
  to({ neutronBend: 1, lensingFormed: 1 }, 2.3)
  until(BENT + 4)
  caption(`Пятно больше не заходит. В кадре — *{${Math.round(100 * seen(SURFACE))}%} поверхности`, 6, {
    at: [0.5, 0.925], font: 'noto', size: 0.036, width: 0.86, plate: 'auto', fade: 0.5, accent: '#ffffff'
  })
  until(SQUEEZE)
})

shot('the same mass squeezed: the far side opens', () => {
  meanwhile(() => { to({ neutronSurface: SQUEEZED }, SQUEEZE_TAKES) })
  wait(0.3)
  say('squeeze', 4.2)
  wait(4.6)
  const from = now()
  caption('в кадре *{#{share:0}%} поверхности', WHOLE + 0.6 - from, {
    at: [0.5, 0.925], font: 'noto', size: 0.036, plate: 'auto', fade: 0.5, accent: '#ffffff',
    values: { share: s => 100 * seen(SURFACE + (SQUEEZED - SURFACE) * smooth(Math.min(1, (from + s - SQUEEZE) / SQUEEZE_TAKES))) }
  })
  until(WHOLE)
})

shot('all of the star in the frame at once, twice round', () => {
  // The spot in the middle of the face and the other pole straight behind, at WHOLE + 0.5 and a turn later:
  // the line to it stands while the pole is near there, a pole turning 36 degrees a second
  pole(3.4)
  wait(0.9)
  say('whole', 5.3)
  until(WHOLE + 0.5 + ROUND - 1.5)
  pole(3)
  until(OUT)
})

shot('its light goes out', () => {
  // The halo goes with the star, and the sky comes out as it goes, staying points
  meanwhile(() => { to({ bloom: 0 }, HOLE - OUT) })
  meanwhile(() => { to({ starsBrightness: 3 }, 4) })
  // The rim comes in to the shadow's once the face is under 3% of its light, so the dark disc is the hole's
  // and no lit frame stands inside 1.03
  meanwhile(() => { wait(1.55); to({ neutronSurface: 1 }, HOLE - OUT - 1.55) })
  to({ neutronStar: 0 }, HOLE - OUT, u => 1 - (1 - u) ** 3)
})

shot('a hole stands where the star did', () => {
  set({ neutronSurface: 0 })
  meanwhile(() => { to({ cameraYaw: 3 }, END - HOLE) })
  wait(0.5)
  meanwhile(() => { to({ blackHoleSize: LEFT }, 12) })
  until(HOLE + 2.6)
  say('hole', 5)
  wait(5.4)
  say('real', END - 0.7 - now())
  until(END - 1.6)
  to({ fade: 1 }, 1.6)
})
