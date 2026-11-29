// Blind, clip 3 of films/blind/blind.json: the path of light the scene traces past a neutron star.
// The image kept: a warm ray bending under a blue star on the sheet, its straight twin dashed beside it.
// The question: who places the ray, the author's hand or the scene's law?
// The turn: the source moves, and the ray, its twin and their labels move with it.
// The climax: the ray straightening as the source moves away from the star, and bending back.
// The ending: the source back where it began, the reel going through black.
// Made blind: every setting is films/infographic_style/infographic_style.js's, tested there; the source moves
// only away from the star (lightPathSourceY 1.75 to 0.3), since a ray aimed nearer would end on its surface.
/* global film, set, wait, shot, caption, draw, to, meanwhile, now, at */

// The drag's rings round the star on the sheet, in the well's radii: the label stands by the outermost
const RING = 1.75
const RING_GAP = 1.25
const RINGS = 3
const OUTER = RING * RING_GAP ** (RINGS - 1)

film({
  seed: 3,
  settings: {
    // The flat mode: the sheet's camera is gridTilt, which works only there
    threeD: false,
    fieldEnabled: false, lensingEnabled: false, ringEnabled: false, blackHoleX: 0.5, blackHoleY: 0.47,
    blackHoleSize: 8.4, neutronStar: 1, neutronSurface: 1.4, blackHoleSpin: 0.9, spinTilt: 0,
    neutronVeinLight: 1, neutronLimb: 1.4, neutronGlow: 1, neutronGlowLight: 0.6,
    gridSheet: 0.4, gridColor: '#8fb0ff', gridRings: 0, gridCell: 6, gridTilt: 66, gridDistance: 4, gridNear: 0.02, gridSpan: 0.8, gridFade: 0.6,
    gridDepth: 4, gridLift: 0.62, gridWellWidth: 2.5, gridClearing: 1.4, gridClearingEdge: 1.45,
    gridThroatGlow: 2.5, gridThroatCurve: 1, gridLight: 3, gridLightReach: 3, gridLightColor: '#8fc6ff',
    bloom: 2, bloomThreshold: 0.55, bloomReach: 0.05,
    lightPath: 1, lightPathRun: 0, lightPathSide: -1, lightPathWidth: 5.5, lightPathArrow: 16, lightPathColor: '#ffb35c',
    lightPathSourceX: -3.75, lightPathSourceY: 1.75, lightPathObserverX: 3.35, lightPathObserverY: -4.2,
    lightPathStraight: 0.6, lightPathStraightWidth: 1.7, lightPathDash: 0.12, lightPathStraightColor: '#ffffff',
    spinAxisLine: 0.85, spinAxisLength: 4.4, spinAxisDash: 0.2, spinAxisWidth: 1.7,
    spinAxisTurn: 1.06, spinAxisTurnAt: 3.3, spinAxisTurnArc: 0.89, spinAxisHead: 10,
    dragRings: 0.75, dragRingCount: RINGS, dragRingInner: RING, dragRingGap: RING_GAP, dragRingPace: 3000,
    dragRingArcs: 2, dragRingArc: 0.45, dragRingWidth: 1.6, dragRingHead: 8, dragRingColor: '#6fc3ff'
  }
})
set({ fade: 1 })

const QUIET = '#9aa6b8'
// Words in a corner or a column stand by their left edge, so a row starts where it is put
const text = (more = {}) => ({ font: 'noto', size: 0.024, anchor: 'left', ...more })
// A short leader from a point of the scene, both ends in that point's radii from it on the frame
const leader = (place, from, to) => ({ kind: 'line', points: [{ ...place, shift: from }, { ...place, shift: to }], color: '#ffffff', width: 0.0012, opacity: 0.8 })
// What is happening, low on the left, clear of the ray, which ends low on the right
const says = (words, seconds) => caption(words, seconds, { at: [0.03, 0.9], anchor: 'left', size: 0.032, color: '#e4ecf6', fade: 0.6, font: 'noto', plate: 0.5, width: 0.5 })

// The observatory stands at the observer and the dot at the source: both ride the ray's ends
draw({ kind: 'image', src: 'films/infographic_style/observatory.png', center: { light: 1, shift: [-0.2, -1.07] }, width: 3.8 })
draw({ kind: 'circle', center: { light: 0 }, radius: 0.08, fill: '#ffd9a0', color: '#ffd9a0', glow: 0.02 })

shot('the light sets off', () => {
  // The light reaches the observer in 3 s, at its own pace, as the picture comes up
  meanwhile(() => { to({ lightPathRun: 1 }, 3, 'linear') })
  to({ fade: 0 }, 1)
  wait(2.3)
  says('Пунктир: так свет шёл бы без звезды', 5)
  wait(5.5)
})

shot('the source moves', () => {
  says('Двигаю источник: путь пересчитывается сам', 5)
  to({ lightPathSourceY: 0.3 }, 5)
  says('Подписи стоят на луче и едут вместе с ним', 5)
  to({ lightPathSourceY: 1.75 }, 5)
  wait(1)
})

// The names of things stay to the clip's last second, through both shots (a caption written inside a shot
// ends with it): they are laid from the second the picture is up, each for the rest of the clip
const END = now()
const UP = 1.3
at(UP, () => {
  const rest = END - UP
  caption('Ω', rest, { at: { axis: 3.9, shift: [0.3, 0] }, font: 'noto', size: 0.04, anchor: 'left', italic: true })
  caption('Путь света считает сама сцена', rest, text({ at: [0, 0.05], size: 0.036 }))
  caption('луч, ось вращения и увлечение заданы ручками', rest, text({ at: [0, 0.122], size: 0.026, color: QUIET, weight: 400 }))
  draw(leader({ hole: [0, 0] }, [1.0, 1.0], [1.55, 1.85]), rest)
  caption('Нейтронная звезда', rest, text({ at: { hole: [1.6, 2.1] } }))
  draw(leader({ light: 0 }, [0, 0.15], [-0.05, 0.4]), rest)
  caption('Источник', rest, text({ at: { light: 0, shift: [-0.3, 0.7] } }))
  draw(leader({ light: 1 }, [0.07, 0.4], [0.13, 0.8]), rest)
  caption('Наблюдатель', rest, text({ at: { light: 1, shift: [-0.15, 1.05] } }))
  caption('Увлечение: пространство\nкружит вместе со звездой', rest, text({ at: { sheet: [OUTER * 0.72, OUTER * 0.72] }, size: 0.022, italic: true, color: '#dfe6f0' }))
})
