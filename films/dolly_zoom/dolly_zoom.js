// Транстрав. Камера летит к чёрной дыре и отпускает зум: дыра в кадре стоит, а свет из-за неё смыкается в кольцо.
//
// The image the viewer keeps: a black hole and its disc standing still in the frame while walls of light at
//   the frame's sides close in round them and become one bright ring.
// The question: a camera flies at a black hole and lets its zoom out as much, so the hole keeps its size in
//   the frame. What changes?
// The turn: with any other subject, only the background's perspective. Here the light at the frame's edges
//   comes in: it was a ring all along, the Einstein ring of a cloud that lies right behind the hole, about
//   twelve shadows wide from far off and three from close by.
// The climax: the ring stands round the hole, whole, inside the scope bars.
// The ending: the same rails back to where the film began, faster: the ring opens to the frame's sides while
//   a counter keeps its width; then black, and one real hole's number.
//
// The move is the film's one device and the frame is cinema's for it: scope bars, a camera on rails (no
// hand, no bank, no turn), the words in the bars, nothing drawn over the picture but the ring's name.
//
// The law is the lens seen through the scene's camera (knobs/lensing.md, "The lens") at nature's values: no
// spin, and Light Absorption 0, whose default darkens the sky inside the ring into a black disc no lens makes.
// The Einstein ring is not set: the lens sees the hole from where the 3D camera stands, so cameraMoveIn
// changes it and cameraZoom, a longer lens, leaves it alone. The camera stands half the long side over the
// shadow's radius away (knobs/three-d.md): 11.1 radii at Black Hole Size 8, 29 Schwarzschild radii. Moved
// back to ZOOM times that and zoomed in ZOOM times, the shadow keeps its size while the ring goes as the root
// of the distance.
// The lens keeps a cloud's brightness, so the frame is dark only where the sky it shows is: the sky here is
// thin, with one cloud behind the hole, which the lens draws out into the ring.
// The disc is the traced disc, seen ten degrees above its plane: a band of gas on Kepler's circles (Gravity
// Pace 1) under Novikov and Thorne's heat (Disc Heat 1), white at its hottest ring and redder outward, out to
// 6.2 radii, where that heat's light is 7% of its peak. That ring's 6500 K is the film's choice among the heats a disc
// can have: a heavy hole's cool disc, warm beside the cloud's light.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/dolly_zoom/dolly_zoom.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/dolly_zoom/dolly_zoom.js films/dolly_zoom/out/dolly_zoom.mp4
/* global film, set, to, wait, shot, caption, drive, meanwhile */

// The hole's size in the frame, and the camera's distance at a zoom of 1, in the hole's radii
const SIZE = 8
const NEAR = 960 / (SIZE / 100 * 1080)
// The lens the film opens on
const ZOOM = 16
// A hole's radius, its shadow's edge, is √27/2 Schwarzschild radii; and a number's Russian noun
const schwarzschild = radii => Math.round(radii * Math.sqrt(27) / 2)
const radiusWord = n => n % 10 === 1 && n % 100 !== 11 ? 'радиус'
  : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'радиуса' : 'радиусов'
const said = radii => `${schwarzschild(radii)} ${radiusWord(schwarzschild(radii))} Шварцшильда`

const LINES = {
  far: `Чёрная дыра и диск газа. До них ${said(NEAR * ZOOM)}, объектив длинный.`,
  move: 'Камера летит к дыре и настолько же отпускает зум. Тень в кадре не меняется.',
  near: `До дыры ${said(NEAR)}.`,
  ring: 'Свет облака прямо за ней собран в кольцо в три с лишним раза шире тени.',
  wider: 'Чем дальше камера, тем шире это кольцо рядом с тенью: уже в #{einsteinRadius:0} раз.',
  real: 'У одиночной чёрной дыры OGLE-2011-BLG-0462 радиус Эйнштейна больше тени в двадцать с лишним миллионов раз.'
}
// The disc's stroke in pixels: the slider's thinnest under a long lens, and at the near stop
const FAR_STROKE = 0.3
const NEAR_STROKE = 1.8
const strokeAt = zoom => FAR_STROKE + (NEAR_STROKE - FAR_STROKE) * Math.min(1, Math.max(0, (3 - zoom) / 2)) ** 2
// The picture between the bars is 2.39 to 1
const BAR = (1 - 16 / 9 / 2.39) / 2

// The rails: the ring's width in the frame goes as the root of the zoom, so the root falls evenly along the way
// in (a share of it: 0 where the film opens, 1 near, below 0 farther off) and the ring closes at a steady
// pace; the camera stands where that zoom shows the shadow as large as at the start
const zoomAt = share => (Math.sqrt(ZOOM) + (1 - Math.sqrt(ZOOM)) * share) ** 2
// A start from rest and a landing at rest, an even pace between
const RAMP = 0.2
const glide = u => u < RAMP
  ? u * u / (2 * RAMP * (1 - RAMP))
  : u > 1 - RAMP ? 1 - (1 - u) ** 2 / (2 * RAMP * (1 - RAMP)) : (u - RAMP / 2) / (1 - RAMP)
// The zoom magnifies the disc's picture, strokes and all: a stroke a pixel wide or more stands in blocks along
// the rim from a zoom of 3 (seen at 3.7 with strokes of 1.3 and 2.1 px), so the stroke is the thinnest the
// slider gives down to that zoom and widens to NEAR_STROKE only over the last of the way, where a hairline
// would leave the disc pale
const rails = (from, end, seconds) => drive({
  cameraZoom: (s, u) => zoomAt(from + (end - from) * glide(u)),
  cameraMoveIn: (s, u) => NEAR * (1 - zoomAt(from + (end - from) * glide(u))),
  flowASize: (s, u) => strokeAt(zoomAt(from + (end - from) * glide(u)))
}, seconds)

film({
  size: '1080p', fps: 60, seed: 3, warmup: 0,
  settings: {
    blackHoleSize: SIZE, fieldEnabled: false, lensingAbsorption: 0,
    // Ten degrees above the disc's plane, on rails
    threeD: true, cameraYaw: 0, cameraPitch: -80, cameraFloat: 0, cameraBank: 0,
    cameraZoom: ZOOM, cameraMoveIn: NEAR * (1 - ZOOM),
    // The traced disc: a band from 1.2 to 6.2 radii, turning at gravity's pace, lit by its heat, which is 7%
    // of its peak at the outer edge (Novikov and Thorne at 32 M). A band to 7.7 radii, 3%, is drawn as specks,
    // not traced (friction/scene.md)
    flowA: 1, flowACount: 40000, flowAFrom: 3.7, flowATo: 3.7, flowASpread: 5, flowALife: 40, flowATrail: 3,
    flowASize: FAR_STROKE, flowAThick: 0, flowTrace: 1, flowGravity: 1, flowTraceHeat: 1, discKelvin: 6500,
    // A thin sky, standing still, with one cloud behind the hole at this seed and this camera
    nebula: 1.6, nebulaSparseness: 0.8, nebulaScale: 330, nebulaDrift: 0, starCell: 14, starsSize: 2, starsBrightness: 2.5,
    letterbox: BAR, filmGrain: 0.04
  }
})
set({ fade: 1 })

// The words stand in the scope bars, off the picture: the title in the top one, every line in the bottom one
const BOTTOM = [0.5, 1 - BAR / 2]
const say = (line, seconds, more = {}) => caption(LINES[line], seconds, { at: BOTTOM, font: 'noto', size: 0.03, width: 0.92, fade: 0.5, ...more })

shot('far', () => {
  to({ fade: 0 }, 1.4)
  caption('ТРАНСТРАВ', 3.6, { at: [0.5, BAR / 2], font: 'unbounded', weight: 800, size: 0.06, fade: 0.5 })
  caption('камера едет к объекту, зум отъезжает', 3.6, { at: BOTTOM, font: 'noto', size: 0.028, fade: 0.5 })
  wait(4.2)
  say('far', 5.4)
  wait(6)
})

shot('in', () => {
  say('move', 6)
  rails(0, 1, 24)
})

shot('near', () => {
  wait(0.6)
  caption('кольцо Эйнштейна', 9.8, { at: 'einstein', angle: 50, font: 'noto', size: 0.026, fade: 0.5, plate: 'auto' })
  say('near', 4.4)
  wait(5)
  say('ring', 4.8)
  wait(5.6)
})

// Back along the same rails to where the film opened, a counter keeping the ring's width while the ring is
// whole in the picture, up to about seven shadows; then the bookend, the opening's frame again. Past there the cloud's image is wider than the frame and no
// ring is left to see (a held lens tried farther back shows a field of haze round a dark spot), so the rails
// end where they began
shot('out', () => {
  meanwhile(() => {
    wait(1)
    say('wider', 6.4)
  })
  rails(1, 0, 12)
  wait(1)
})

shot('alone', () => {
  to({ fade: 1 }, 1.6)
  wait(0.2)
  say('real', 7, { at: [0.5, 0.5] })
  wait(7.4)
})
