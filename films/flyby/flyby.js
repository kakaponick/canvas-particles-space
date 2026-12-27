// Пролёт. Что остаётся от звезды, прошедшей слишком близко.
//
// - Image kept: from straight above, a comma of glowing gas where a star was: one tail wound round the hole, the other
//   leaving the frame.
// - Question: a star passes too close to a black hole; does it fall in? Turn: it neither falls in nor flies on: its gas
//   splits into two teams, the side nearer the hole lost energy and is bound, the far side gained it and leaves.
// - Climax: the bound team comes back, closes a ring and falls: the flare a telescope sees. Ending: the other team
//   leaves for good; a hole a hundred times heavier takes such a star whole.
// - Look: as a satellite sees a storm, in false colour, the instrument's margin down the left edge with its words
//   vertical, colours from a kitchen in Lagos, the gas a brigade that splits, the subject's own numbers.
//
// The law is the scene's tidal disruption (knobs.md, "Tidal disruption: a star torn into the field"): the star is gone
// where it crosses the tidal radius (R (M / m)^(1/3) over r_s; 24 r_s for a Sun round a hole of a million Suns, TIDAL
// below), and its debris flies on in the field's gravity, the Schwarzschild geodesic's, at the stars' own clock
// (Gravity 1). The film's, and said on screen: the star's orbit is a long ellipse where nature's is nearly a parabola,
// and the debris's energy is spread 30 times what a real star's width gives (orbitTidalSpread), so both tails stand in
// one frame.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/flyby/flyby.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/flyby/flyby.js films/flyby/out/flyby.mp4
/* global film, set, to, wait, shot, caption, draw, meanwhile, at, now */

const LINES = {
  star: 'Звезда размером с Солнце идёт мимо чёрной дыры в миллион раз тяжелее неё.',
  radius: 'Пунктир — приливный радиус. За ним дыра тянет ближний бок звезды заметно сильнее дальнего.',
  torn: 'Звезда его пересекла. Дальше летит уже не звезда, а газ.',
  teams: 'Газ делится на две команды. Ближний бок отдал энергию — он привязан к дыре.',
  far: 'Дальний её получил. Он уходит.',
  back: 'Привязанный газ возвращается, замыкает кольцо и падает. Такую вспышку телескопы видят месяцами.',
  gone: 'Вторая команда не вернётся. В природе это около половины звезды.',
  heavy: 'А дыра в сто миллионов солнц рвёт такую звезду уже под горизонтом. Снаружи не видно ничего.'
}

// Okra green for the instrument's type; the heat runs from palm oil through pepper and plantain to yam
const OKRA = '#8fbf4a'
const HEAT = ['#7a1f0a', '#b3300f', '#e2581c', '#f6c544', '#f4ecd8']
// The tidal radius: 23.4 Schwarzschild radii, the scene's for the Sun round a hole of a million Suns, in the
// hole's radii (the shadow is 2.6 r_s)
const TIDAL = 23.4
const RADII = TIDAL / 2.6

film({
  size: '1080p', seed: 4, warmup: 10,
  settings: {
    // Straight above the star's orbit, the camera still
    cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, cameraBank: 0, blackHoleSize: 2, fieldAtHole: 1,
    // One star on a long ellipse that dips to 6 r_s
    orbitCount: 1, orbitSize: 30, orbitEccentricity: 0.92, orbitSizeSpread: 0, orbitEccentricitySpread: 0,
    orbitInclination: 0, orbitClosest: 4, orbitTrail: 4, orbitStarSize: 6, orbitFadeIn: 0,
    // The Sun round a hole of a million Suns, torn at its tidal radius
    orbitTidal: 1, orbitStarRadius: -0.63, orbitStarMass: -6, orbitStarIndex: 3, orbitTidalShare: 0.5, orbitTidalSpread: 30,
    // The debris under gravity alone: no flight, no swirl, every speed kept
    baseSpeed: 0, gravityReach: 200, gravityInertia: 1, orbitalStrength: 0,
    numParticles: 40000, trailIntensity: 0.04, baseBrightness: 2.6, fieldOrbitHeat: 0.1,
    particleLightSpread: 0.5,
    colorPalette: [
      { r: 246, g: 197, b: 68, enabled: true, percent: 45 },
      { r: 226, g: 88, b: 28, enabled: true, percent: 40 },
      { r: 244, g: 236, b: 216, enabled: true, percent: 15 }
    ],
    ringColorReceding: '#b3300f', ringColorApproaching: '#f4ecd8', ringColor: '#f6c544',
    starsBrightness: 0.3, starsColorWarm: '#f6c544', starsColorCool: '#f4ecd8',
    // A sensor's frame: a little more colour than the eye would give it, its black a shade warm
    gradeSaturation: 1.45, gradeContrast: 1.1, gradePivot: 0.2, gradeExposure: 0.4, gradeShadows: '#070402'
  }
})
// The long fall in runs 2.75 times faster under the title, so the star comes to its tidal radius as the words on it have
// been read
set({ fade: 1, speed: 2.75, filmGrain: 0.04 })

const vertical = words => words.split('').join('\n')
const say = (line, seconds, more = {}) => caption(LINES[line], seconds, { at: [0.56, 0.925], font: 'noto', size: 0.034, width: 0.74, plate: 'auto', ...more })
const tag = (words, seconds, more = {}) => caption(words, seconds, { font: 'noto', size: 0.024, color: OKRA, fade: 0.5, ...more })

// The instrument's margin, down the left edge for the whole pass
const margin = seconds => {
  draw({ kind: 'line', points: [[0.085, 0.05], [0.085, 0.95]], color: OKRA, width: 0.0012, opacity: 0.55, fade: 0.8 }, seconds)
  tag(vertical('ПРОЛЁТ'), seconds, { at: [0.045, 0.2], size: 0.03, weight: 700 })
  // 10 r_s is 10 / 2.6 radii, each 2% of the short side
  const bar = 10 / 2.6 * 0.02
  draw({ kind: 'line', points: [[0.045, 0.5 - bar / 2], [0.045, 0.5 + bar / 2]], color: OKRA, width: 0.003, fade: 0.8 }, seconds)
  tag('10 r_{s}', seconds, { at: [0.045, 0.5 + bar / 2 + 0.035] })
  HEAT.forEach((colour, k) => {
    draw({ kind: 'rect', center: [0.045, 0.9 - k * 0.032], size: [0.03, 0.028], fill: colour, color: colour, width: 0.0005, fade: 0.8 }, seconds)
  })
  tag(vertical('ТЕПЛО'), seconds, { at: [0.045, 0.68], color: '#b5e06a' })
}

shot('title', () => {
  caption('ПРОЛЁТ', 4, { at: [0.5, 0.46], font: 'unbounded', weight: 800, size: 0.11, color: '#f4ecd8', fade: 0.6 })
  caption('что остаётся от звезды, прошедшей слишком близко', 4, { at: [0.5, 0.6], font: 'noto', size: 0.032, color: OKRA, fade: 0.6 })
  wait(3.6)
  to({ speed: 1 }, 0.8)
})

shot('approach', () => {
  to({ fade: 0 }, 1.4)
  margin(61)
  say('star', 5)
  wait(5)
  draw({ kind: 'circle', center: { hole: [0, 0] }, radius: RADII, dash: [0.012, 0.01], color: OKRA, width: 0.0016, draw: 1.6, fade: 0.8 }, 14)
  tag('приливный радиус, 24 r_{s}', 7, { at: { hole: [0, -RADII - 1.6] } })
  say('radius', 5.8)
  // On to the moment the scene tears it, wherever its orbit and its law put that
  wait('torn')
})

// The star has crossed the dashed circle and is gone; half the field leaves from where it stood, on its speed
shot('torn', () => {
  // No second star comes in its place
  set({ orbitCount: 0 })
  wait(0.6)
  say('torn', 4.4)
  wait(8)
})

shot('teams', () => {
  say('teams', 6)
  wait(6.6)
  say('far', 3.4)
  wait(7)
})

shot('back', () => {
  tag(vertical('ВЕРНЁТСЯ'), 13, { at: { hole: [-11, 2] }, size: 0.022 })
  tag(vertical('УЙДЁТ'), 13, { at: { hole: [15, 13] }, size: 0.022 })
  say('back', 7)
  wait(8)
  say('gone', 5.4)
  wait(10.4)
})

shot('heavy', () => {
  say('heavy', 6.4)
  tag('в модели орбита звезды — вытянутый эллипс, а разброс скоростей газа увеличен, чтобы оба хвоста уместились в кадр', 7.6, { at: [0.56, 0.06], size: 0.022, width: 0.8 })
  wait(8)
  to({ fade: 1 }, 2)
})
