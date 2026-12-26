// Слишком быстро. Кривая вращения галактики.
//
// - Image kept: one galaxy played twice. Its middle whirls and its edge crawls in short strokes; then, as measured,
//   every star flies at one speed.
// - Question: how fast should a galaxy's edge turn? Turn: by the mass that shines, slower farther out, as the planets
//   round the Sun; measured, as fast as the middle.
// - Climax: the measured galaxy, from low over its plane, turning whole, beside the two laws as curves of speed against
//   distance: the gap between them is mass that gives no light.
// - Ending: its stars are put out, young ones first and the middle last, the light's curve with them; the measured
//   speed and the gap stay, and with them nearly all of the galaxy's mass.
//
// The law is a flow's Turn Falloff (knobs/flows.md, "A spiral galaxy is three flows"; docs/scene/flows.md): matter is
// told where to go, on circles here (From equal to To). So a take is a picture of its law, never a simulation of a
// galaxy's stars, and its corner says "drawn by". A stroke is the path its star has just come along (Trail): its
// length, the star's speed, is the film's ruler. A flow keeps no star from one frame to the next and has no cohort to
// wind, so the arms, where the young stars are born to live two seconds, stand in both takes and no word is said of
// them.
//
//   node .claude/skills/space-scene/scripts/space.mjs preview films/too_fast/too_fast.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/too_fast/too_fast.js films/too_fast/out/too_fast.mp4
/* global film, set, to, wait, shot, caption, draw, meanwhile, now */

// A star r radii out moves 2 pi Swirl r^(1 - falloff) radii a second. Falloff 1.5, Kepler's (the slider's nature, all
// the mass in the middle), slows it as 1 / sqrt(r); 1 is the flat rotation curve galaxies are measured to have. Both
// give one speed at the disc's inner edge, where the bright middle ends: they agree where the light is
const INNER = 4
const OUTER = 40
// Turns a second at one radius under the flat curve: 3.8 radii a second everywhere, a turn in 7 s at the inner edge and
// 67 s at the outer. Under Kepler's the outer edge moves at a third of that
const PACE = 0.6
const KEPLER = { falloff: 1.5, swirl: PACE * Math.sqrt(INNER) }
const MEASURED = { falloff: 1, swirl: PACE }
// The old disc and the young stars; the bulge is a wheel in both takes
const drawnBy = ({ falloff, swirl }) => ({ flowAFalloff: falloff, flowASwirl: swirl, flowBFalloff: falloff, flowBSwirl: swirl })
// The ruler: every flow's stroke is the path of its last 1.4 s, 5.3 radii at the disc's inner edge under either law,
// 1.7 at its outer one under Kepler's. One for all, as the words compare strokes: with the young stars at 0.8 s and the
// bulge at 0.6 the middle draws the frame's shortest
const TRAIL = 1.4

// One slow push, 8 of the camera's 89 radii in, a tenth nearer. A move, not a zoom: a longer lens widens every stroke
// with the rest (knobs/camera.md)
const TAKE = 18
const FIRST_FRAME = { cameraPitch: -44, cameraMoveIn: 0 }
const LAST_FRAME = { cameraPitch: -40, cameraMoveIn: 8 }
// Sharp points of one light, none over the glow's threshold; swept at the last shot's framing with the flows out. At
// Star Size 1.2, Brightness 0.6 to 1 leaves a black frame, 1.2 and 2 swell the brightest stars into blobs over the
// threshold; 1.3 at Size 1.6 blobs too, 1 at 2 and 2.8 still haloes a few
const SKY = { starsBrightness: 0.8, starsSize: 3.2, starsFaintest: 0.85 }
// Swept at the first take's framing, at one Trail with the disc: a flow keeps the brighter of two strokes, so 2 500 and
// 1 200 lay a flat plate; 600 is a whirl whose light climbs to the middle, 300 a few loose arcs
const BULGE_COUNT = 600
// Radii in of the camera's 89: 24 leaves the disc three quarters of the frame's width, 28 about nine tenths, a margin
// each side for the hand's sway (the engine's own, 0.3); 32 lays its tips on the frame's edges, 40 past them
const WHOLE_IN = 28
const HAND = 0.3

film({
  size: '1080p', seed: 1, warmup: 0,
  settings: {
    fieldEnabled: false,
    // No hole: a galaxy's own is far too small to see, and round one the strokes take its orbit's Doppler shift and
    // tint (Disc Doppler, 0.07 to 0.24 of light's speed at these radii), which no galaxy has. A flow's radius is then
    // Lattice Unit, 1% of the short side, that of the Size 1 hole the Spiral Galaxy preset stands its galaxy round: the
    // camera circles 89 of them away
    blackHoleSize: 0, gridLatticeUnit: 0.01,
    // A locked camera, so the two takes are one shot. At a pitch below 0 the galaxy's near side is the frame's lower
    // one, drawn twice as large as the far one at 44 degrees off its face, and the bottom tenth of the frame is the
    // words': the head looks 9 degrees under the galaxy's middle, which stands it 0.36 of the way down
    // (knobs/three-d.md: a place off the middle moves as the camera circles, a turned head holds)
    cameraYaw: 0, cameraFloat: 0, cameraBank: 0, cameraZoom: 1, cameraLookPitch: -9, ...FIRST_FRAME,
    // The same sky in a preview and the render (knobs/stars.md), what the ending is left with. No twinkle: that is
    // air's, and its swing carries the stars over the glow's threshold, where they flicker as blobs
    ...SKY, starDensity: 0.25, starCell: 16, starsTwinkle: 0, skySize: 960,
    // The Spiral Galaxy preset's three flows, 40 radii out, a grain of bright and faint stars. The counts are raised
    // toward those of a film's "powers" Milky Way (film_powers.ts: 14 000, 12 000 and 7 000 at a stroke 1 px wide)
    flowDimmest: 0.15,
    // The old disc, warm, 4 to 40 radii: 8 000 strokes cover it about once over, as that Milky Way's do. Light swept at
    // the first take's framing: at 0.9 the short strokes of Kepler's edge are lost on the black, at 1.8 the gold drowns
    // the arms. The rim is sharp: a band's radii are drawn evenly (placeAt in line_shaders.ts), and no knob thins it
    // outward as a disc's light does
    flowA: 1.3, flowACount: 8000, flowAFrom: 22, flowATo: 22, flowASpread: 36,
    flowALife: 60, flowATrail: TRAIL, flowASize: 1.2, flowAThick: 0.03, flowAColor: '#ffe2b8',
    // The young stars, blue white, born on the arms from 9 to 39 radii. Under the flat curve their two seconds are an
    // eighth of a turn at the arms' inner end, a thirtieth at the outer
    flowB: 1.4, flowBCount: 6000, flowBFrom: 24, flowBTo: 24, flowBSpread: 30,
    flowBArms: 2, flowBArmWidth: 0.15, flowBArmPitch: 13,
    flowBLife: 2, flowBTrail: TRAIL, flowBSize: 1.4, flowBThick: 0.03, flowBColor: '#cfe0ff',
    // The bulge, old and warm: a ball 5 radii out turning as a wheel, at the disc's own speed where they meet (2 pi
    // 0.15 x 4 radii a second). One height at every radius (Flare 0), swept at the last shot's framing, ten degrees
    // over the plane, where it is left alone: heights growing with the radius (the preset's Flare 1, and 0.4) stand it
    // a box, falling ones (-0.4, -0.8) throw a spike up its axis; Thickness 0.65 and 0.9 square it again
    flowC: 1.6, flowCCount: BULGE_COUNT, flowCFrom: 2.5, flowCTo: 2.5, flowCSpread: 5,
    flowCSwirl: PACE / INNER, flowCFalloff: 0, flowCLife: 30, flowCTrail: TRAIL, flowCSize: 1.8,
    flowCThick: 0.5, flowCFlare: 0, flowCBell: 1, flowCColor: '#ffd9a0',
    ...drawnBy(KEPLER),
    // A glow for the brightest stars and the middle alone, swept at the second take's framing: Bloom 1.2 and 2.5 at
    // Threshold 0.5 leave the bulge a flat disc, 4 lights it as a ball and keeps every stroke apart; Threshold 0.12
    // lays a haze over the whole disc (knobs/bloom.md). Grain against that glow's bands in the video (knobs/grade.md)
    bloom: 4, bloomThreshold: 0.5, filmGrain: 0.04
  }
})
set({ fade: 1 })

const line = (words, seconds, more = {}) => caption(words, seconds, { at: 'bottom', font: 'noto', size: 0.036, fade: 0.4, plate: 'auto', ...more })
// Words on black
const card = (words, seconds) => caption(words, seconds, { at: 'center', font: 'unbounded', size: 0.046, weight: 600, fade: 0.4 })
// Upper right: the upper left is a preview's own label. Large enough to be read: it alone tells the two takes apart
const slate = (words, seconds) => caption(words, seconds, { at: [1, 0.075], anchor: 'right', font: 'unbounded', size: 0.028, color: '#d6e0ee', fade: 0.4 })

// `lines` fill the take: the last one leaves as it ends or fades out
function take (name, lines, fadeIn, fadeOut) {
  const start = now()
  meanwhile(() => { to({ fade: 0 }, fadeIn) })
  meanwhile(() => { to(LAST_FRAME, TAKE) })
  meanwhile(() => { wait(0.8); slate(name, TAKE - 1 - fadeOut) })
  // The galaxy alone first
  wait(2.4)
  lines.forEach(([words, seconds, more], index) => {
    line(words, seconds, more)
    wait(index < lines.length - 1 ? seconds + 0.5 : seconds)
  })
  wait(Math.max(0, start + TAKE - fadeOut - now()))
  if (fadeOut > 0) to({ fade: 1 }, fadeOut)
}

shot('question', () => {
  wait(0.4)
  card('Как быстро должен вращаться\nкрай галактики?', 3.8)
  wait(4)
})

shot('by_light', () => {
  take('ДУБЛЬ 1 · нарисован по закону Кеплера', [
    ['Свет галактики собран к середине.', 4],
    ['Будь там же и масса, край отставал бы,\nкак дальние планеты у Солнца.', 6],
    ['Чем дальше от середины, тем медленнее.', 4]
  ], 1.6, 0.6)
})

shot('card', () => {
  wait(0.2)
  card('Дубль второй.\nКак измерено.', 2.8)
  wait(3)
})

// The law and the camera change under the black
shot('measured', () => {
  set({ ...drawnBy(MEASURED), ...FIRST_FRAME })
  take('ДУБЛЬ 2 · нарисован по измерениям', [
    ['1970 год. Вера Рубин и Кент Форд измерили,\nкак вращается Туманность Андромеды.', 6],
    ['Край не отстаёт: он летит так же быстро,\nкак середина.', 5],
    ['*{Слишком быстро} для массы, которая светит.', 3.4]
  ], 1, 0)
})

// The two takes' rotation curve, on the frame's empty upper side: a star's speed against its distance from the middle,
// x a share of the disc's radius, the measured speed at SPEED of the height. Kepler's, from the light, dashed in the
// old stars' gold (what would be, were the mass where the light is); the measured one solid in the young stars' blue
// white; the gap between them, the mass that gives no light, in violet
const CHART = { left: 0.07, top: 0.09, width: 0.25, height: 0.2 }
const SPEED = 0.8
const EDGE = INNER / OUTER
const GOLD = '#ffd9a0'
const BLUE = '#cfe0ff'
const DARK = '#9d8cf0'
const onChart = ([x, y]) => [+(CHART.left + x * CHART.width).toFixed(4), +(CHART.top + CHART.height * (1 - y)).toFixed(4)]
// Both curves rise as the bulge's wheel to the disc's inner edge; Kepler's has more points where it bends
const kepler = x => SPEED * Math.sqrt(EDGE / x)
const keplerCurve = [[0, 0], ...Array.from({ length: 41 }, (_, step) => {
  const x = EDGE + (1 - EDGE) * (step / 40) ** 2
  return [+x.toFixed(4), +kepler(x).toFixed(4)]
})]
const measuredCurve = [[0, 0], [EDGE, SPEED], [1, SPEED]]
const ramp = (s, from, length) => Math.min(Math.max((s - from) / length, 0), 1)
const label = (words, y, color, seconds, fade) =>
  caption(words, seconds, { at: [CHART.left + CHART.width + 0.008, y], anchor: 'left', font: 'noto', size: 0.02, color, fade })

// Down to ten degrees over the galaxy's plane and in, until the disc lies across the frame and its near edge sweeps
// past in long strokes. The turn leads the travel by a beat; the hand comes onto the camera as it goes
const WHOLE = 15.5
const LIGHTS = 10
shot('whole', () => {
  const start = now()
  const until = second => wait(Math.max(0, start + second - now()))
  meanwhile(() => { to({ cameraPitch: -80, cameraRoll: 10, cameraLookPitch: -3 }, 11) })
  meanwhile(() => { wait(1.5); to({ cameraMoveIn: WHOLE_IN }, 9.5) })
  meanwhile(() => { to({ cameraFloat: HAND }, 4) })
  // The shot's seconds: the axes at 3.5, the light's curve at 4, the measured one at 6.2, the gap with the line at 9;
  // the light's curve goes out with the stars (the next shot's 1.6 to 5), the rest with the picture (its 8.6 to 10)
  const out = WHOLE + 1.6
  const end = WHOLE + LIGHTS - 1.4
  until(3.5)
  // The gap first, so the curves lie over its edges
  draw({
    kind: 'line', close: true, points: [...measuredCurve.slice(1), ...keplerCurve.slice(1).reverse()].map(onChart),
    color: DARK, width: 0.0008, fill: DARK, fillOpacity: 0.32, opacity: 'shown',
    values: { shown: s => ramp(s + 3.5, 9, 1) * (1 - ramp(s + 3.5, end, 1.4)) }
  }, WHOLE + LIGHTS - 3.5)
  draw({
    kind: 'plot', box: [CHART.left, CHART.top, CHART.width, CHART.height], x: [0, 1], y: [0, 1],
    series: [{ points: measuredCurve, color: BLUE }], color: BLUE, width: 0.0026, labelSize: 0.02, plate: 0,
    xLabel: 'расстояние от середины', yLabel: 'скорость звёзд', fade: 0.6, upTo: 'drawn', opacity: 'shown',
    values: { drawn: s => ramp(s + 3.5, 6.2, 1.6), shown: s => 1 - ramp(s + 3.5, end, 1.4) }
  }, WHOLE + LIGHTS - 3.5)
  until(4)
  draw({
    kind: 'line', points: keplerCurve.map(onChart), color: GOLD, width: 0.0026, dash: [0.008, 0.006], draw: 1.6,
    opacity: 'shown', values: { shown: s => 1 - ramp(s + 4, out, 3.4) }
  }, out + 3.4 - 4)
  until(4.8)
  label('по свету', onChart([1, kepler(1)])[1], GOLD, out + 3.4 - 4.8, 1.2)
  until(6.8)
  label('измерено', onChart([1, SPEED])[1], BLUE, WHOLE + LIGHTS - 6.8, 1.4)
  until(9)
  line('Край держит *{масса, которая не светит}.', 5.2, { accent: DARK })
  until(WHOLE)
})

shot('lights_out', () => {
  meanwhile(() => { wait(0.8); to({ flowB: 0 }, 2) })
  meanwhile(() => { wait(1.6); to({ flowA: 0 }, 2.4) })
  meanwhile(() => { wait(2.6); to({ flowC: 0 }, 2.4) })
  wait(0.4)
  line('Погасим её звёзды.', 3.2)
  wait(4.2)
  line('Тёмная материя остаётся:\nэто почти вся масса галактики.', 4.6)
  wait(4)
  to({ fade: 1 }, 1.4)
})
