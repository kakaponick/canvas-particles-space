// Обратная сторона. Где она у звезды, которую гнёт её собственное тяготение.
//
// - Image kept: a white-hot ball with both hot poles in view at once, a spot at its middle, the other pole a ring round
//   its rim.
// - Question: where is the far side of a star twenty-five kilometres across? Turn: as a plain ball its hot spot sets
//   behind the limb; with its own gravity bending its light the spot no longer sets, it rides round the back and stays
//   on the face, near the rim.
// - Climax: the same mass squeezed smaller until all the surface is in the frame at once, held two turns; then its
//   light goes out and a hole stands where the star did.
// - Ending: the eye gets used to the dark, the sky comes out, the camera draws back from a black disc that bends the
//   stars round it and shows no side at all.
//
// One picture a shot: the bend coming on with the spot behind is the quietest, the one that turns the film; the
// squeeze, the only event, the longest with the fewest words; the hole the widest and stillest.
//
// The law is the scene's Neutron Star (knobs/neutron-star.md, docs/scene/neutron_star.md). Nature's: a black body at a
// million kelvin under its dipole's heat (Cap Contrast, Hot Spot), Limb Darkening 0.6, Surface Bend 1 from the turn on,
// a turn in ten seconds (inside a magnetar's two to twelve), its lens with no absorption, Black Hole Spin 0 (it spins
// far too slowly to shift its light). The camera stands where it is drawn from, so it sees less of the star than a far
// one (70% at Star Surface 1.4, not 75%); Black Hole Size moves it through one long lens that only frames, so the sky
// stays put as the star grows; Sky Size 3120, 3.25 times the focal length, keeps the stars as close as at Zoom 1.
// The film's, each said where it stands:
// - Surface Bend 0 and Lens Formed 0 until the turn: a ball no star is, named as one on screen.
// - The squeeze is a hand on Star Surface: a row of still stars of one mass, no law of collapse. A real one runs on the
//   dynamical time, milliseconds, as the last caption says.
// - The light goes out by a hand on Neutron Star; once it is dark the rim comes in to the shadow's: the scene's climb
//   stops at the photon sphere, and a collapse's redshift runs on past it. At a million kelvin the climb dims the face
//   and leaves its colour, all its visible light one blue white.
// - Star Brightness rises as the star goes out, as an eye opens in the dark: a camera's, no law.
// Numbers: 25 km is twice 2.96 r_s for 1.4 solar masses (r_s 4.13 km), beside NICER's 12.7 and 13.0 km for PSR
// J0030+0451; the ring is the Moscow ring road, 108.9 km round, at the plain ball's own scale (its 12.24 km radius at
// the rim); the share of the surface in frame is SEEN below, what the grazing ray from the camera shows.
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

// The share of the surface seen at a rim that wide, in shadow radii, from 33 Schwarzschild radii: the grazing ray followed from the
// camera (u'' + u = 1.5 u^2) to where it comes nearest, 0.5 (1 - cos of how far round it has swept); 1.03 shows 99.9%,
// the last speck straight behind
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

// The rim seen, in shadow radii: as found, and as squeezed, where it first shows all of itself (a surface 1.76
// Schwarzschild radii out). Nearer the photon sphere rays wind round the star and show it again, which the scene does
// not draw: no lit frame goes further in
const SURFACE = 1.4
const SQUEEZED = 1.03
// The star's row at a true radius, in shadow radii, and the rim its own gravity shows: 1.4 at 1.139, 1.03 at 0.676
const FOUND_AT = 1.139
const SQUEEZED_AT = 0.676
const star = (radius, light = 1) => [{ name: 'Star', face: 'neutron', stead: 'main', radius, light }]
const rim = radius => radius / Math.sqrt(1 - 1 / (2.598 * radius))
// Black Hole Size sets the camera's distance (231 / size Schwarzschild radii on a 16:9 frame): 62 as found, 33 at the
// portrait (the rim 32% of the frame's height from its middle), 77 at the end
const ZOOM = 3.25
const FOUND = 3.7
const PORTRAIT = 7
const LEFT = 3
// A turn in ten seconds, still on black until FIRST. The spot is farthest round the back 0.26 of a turn after that, and
// every turn, mid-face half a turn later: at FAR the plain ball hides it, at BENT, a turn on, the bend has come on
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
// The ring road's 17.33 km as far out as the ball's 12.24 km radius drawn at its rim, 1.4 shadow radii
const ROAD = SURFACE * 17.33 / 12.24

film({
  size: '1080p', seed: 3, warmup: 0,
  settings: {
    // No ring: a star has none
    fieldEnabled: false, ringEnabled: false, blackHoleFollowing: false, blackHoleSpin: 0,
    blackHoleSize: FOUND, lensingAbsorption: 0,
    // A million kelvin at the poles, the magnetic equator 4.5 times cooler, five million at the north pole's spot. The
    // magnetic axis is 52 degrees off the spin's, the spin's 52 off the line to the camera: once a turn the spot
    // crosses mid-face with the other pole straight behind, and half a turn on it is 104 degrees round, behind a plain
    // ball's limb, inside the bent star's 113
    starSystem: star(FOUND_AT), neutronHeat: 1000000, neutronCaps: 4.5, neutronTilt: 52,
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
  // The spot is behind the limb 1.8 s either side of farthest round: the words come as it nears the limb and go as it
  // rises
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
  meanwhile(() => { to({ starSystem: star(SQUEEZED_AT) }, SQUEEZE_TAKES) })
  wait(0.3)
  say('squeeze', 4.2)
  wait(4.6)
  const from = now()
  caption('в кадре *{#{share:0}%} поверхности', WHOLE + 0.6 - from, {
    at: [0.5, 0.925], font: 'noto', size: 0.036, plate: 'auto', fade: 0.5, accent: '#ffffff',
    values: { share: s => 100 * seen(rim(FOUND_AT + (SQUEEZED_AT - FOUND_AT) * smooth(Math.min(1, (from + s - SQUEEZE) / SQUEEZE_TAKES)))) }
  })
  until(WHOLE)
})

shot('all of the star in the frame at once, twice round', () => {
  // The spot mid-face, the other pole straight behind, at WHOLE + 0.5 and a turn later: the line to it stands while the
  // pole is near there, turning 36 degrees a second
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
  // The rim comes in to the shadow's once the face is dark: the dark disc is the hole's, and no lit frame stands
  // inside 1.03
  to({ starSystem: star(SQUEEZED_AT, 0) }, 1.55, 'out')
  to({ starSystem: star(0.58, 0) }, HOLE - OUT - 1.55)
})

shot('a hole stands where the star did', () => {
  set({ starSystem: '' })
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
