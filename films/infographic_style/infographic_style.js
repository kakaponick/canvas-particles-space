// The infographic look on one frame, after the operator's reference: a glowing neutron star sitting in a
// deep, lit well of space, light from a distant source bent down into the well and under the star to an
// observatory on a rock, the path it would take without the star dashed beside it, the spin axis with its
// turn and the rings frame dragging turns, a title and a legend on a quiet plate. The scene is cold blue, the
// light the one warm thing that glows. The recipe is in .claude/skills/space-scene/references/films.md, "An
// infographic look".
// What physics places is the scene's own (Sheet Marks): the light's path is the ray the scene traces through
// the star's field from the source to the observer, its straight twin beside it, the axis and its turn come
// from the spin's knobs, the rings turn at the scene's law of frame dragging. The film sets their knobs and
// lays only words, leaders, the legend's plate and the observatory's picture over the frame, each standing at
// the thing it names ({ light }, { axis }, { hole }, { sheet } places), so they follow the well and the camera.
//   node .claude/skills/space-scene/scripts/space.mjs still films/infographic_style/infographic_style.js out.jpg 8
/* global film, set, wait, caption, draw, to, meanwhile */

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
    // The neutron star the scene draws in the hole's stead, its surface 1.4 shadow radii out, as a typical
    // one of three Schwarzschild radii is seen; streaks and swirls of current that turn with it, white-hot
    // in their middles, a lit limb and a glow a radius wide. It spins fast, its axis square to its equator's
    // sheet (Spin Tilt 0), which the axis, its turn and the drag's rings are drawn from
    blackHoleSize: 8.4, neutronStar: 1, neutronSurface: 1.4, blackHoleSpin: 0.9, spinTilt: 0,
    neutronVeinLight: 1, neutronLimb: 1.4, neutronGlow: 1, neutronGlowLight: 0.6,
    // A sheet of large square cells seen at 66 degrees, the textbook's rubber sheet: the well drawn 2.5 times
    // wider than the real one (whose wall stands vertical round a compact star, a narrow tube), 4 radii deep
    // and lifted 62% of the way, so the star rests on the round bottom of a star's well (no throat: inside its
    // surface the sheet closes) and the bowl opens wide and smooth round it. A deeper well lifted further
    // raises the sheet past its camera. The lines keep off the star's face. The well is lit by the slowing of
    // time and by the star's own light, and the frame's bloom spreads it
    gridSheet: 0.4, gridColor: '#8fb0ff', gridRings: 0, gridCell: 6, gridTilt: 66, gridDistance: 4, gridNear: 0.02, gridSpan: 0.8, gridFade: 0.6,
    gridDepth: 4, gridLift: 0.62, gridWellWidth: 2.5, gridClearing: 1.4, gridClearingEdge: 1.45,
    gridThroatGlow: 2.5, gridThroatCurve: 1, gridLight: 3, gridLightReach: 3, gridLightColor: '#8fc6ff',
    bloom: 2, bloomThreshold: 0.55, bloomReach: 0.05,
    // The light: from a source high on the left of the sheet to the observer low on its right, the ray the
    // scene traces through the star's real field (Path Field 1), the way that passes the star on the near
    // side, the right of the light's way seen from above: the straight way there passes the star on that
    // side too, so this is the brighter of the two images, and the far one is the one the star's surface
    // takes. Drawn in on the light's own clock (Path Drawn, a track below), the straight path on the same clock
    lightPath: 1, lightPathRun: 0, lightPathSide: -1, lightPathWidth: 5.5, lightPathArrow: 16, lightPathColor: '#ffb35c',
    lightPathSourceX: -3.75, lightPathSourceY: 1.75, lightPathObserverX: 3.35, lightPathObserverY: -4.2,
    lightPathStraight: 0.6, lightPathStraightWidth: 1.7, lightPathDash: 0.12, lightPathStraightColor: '#ffffff',
    // The spin axis through the star, dashed, and the arrow of its turn above the star
    spinAxisLine: 0.85, spinAxisLength: 4.4, spinAxisDash: 0.2, spinAxisWidth: 1.7,
    spinAxisTurn: 1.06, spinAxisTurnAt: 3.3, spinAxisTurnArc: 0.89, spinAxisHead: 10,
    // Frame dragging: three rings round the star whose arrowed arcs turn at the scene's law of the drag, the
    // inner faster; the real rate a few radii out is a turn in hours at this size, so it is sped up alike for
    // all three (Ring Pace, a stand-in that keeps their ratios)
    dragRings: 0.75, dragRingCount: RINGS, dragRingInner: RING, dragRingGap: RING_GAP, dragRingPace: 3000,
    dragRingArcs: 2, dragRingArc: 0.45, dragRingWidth: 1.6, dragRingHead: 8, dragRingColor: '#6fc3ff'
  }
})
set({ fade: 1 })

const QUIET = '#9aa6b8'
const PLATE = '#070b14'
// Words in a corner or a column stand by their left edge, so a row starts where it is put
const text = (more = {}) => ({ font: 'noto', size: 0.024, anchor: 'left', ...more })
// A plate: a quiet rounded frame on a dark ground; its centre and its size in shares of the frame's short side
const plate = (center, size) => ({ kind: 'rect', center, size, round: 0.014, color: QUIET, width: 0.0014, opacity: 0.85, fill: PLATE, fillOpacity: 0.72 })
// A short leader from a point of the scene, both ends in that point's radii from it on the frame
const leader = (place, from, to) => ({ kind: 'line', points: [{ ...place, shift: from }, { ...place, shift: to }], color: '#ffffff', width: 0.0012, opacity: 0.8 })

// The observatory on its rock, its dome's slit (63% across the picture and 22% down) on the observer: a
// picture 3.8 of the star's radii wide, its slit a third of a radius right of where the light ends, so the
// light's arrowhead stays clear of the dome
draw({ kind: 'image', src: 'films/infographic_style/observatory.png', center: { light: 1, shift: [-0.2, -1.07] }, width: 3.8 })
draw({ kind: 'circle', center: { light: 0 }, radius: 0.08, fill: '#ffd9a0', color: '#ffd9a0', glow: 0.02 })

// The light sets off as the picture comes up and reaches the observer in 3 s, at its own pace
meanwhile(() => { to({ lightPathRun: 1 }, 3, 'linear') })
to({ fade: 0 }, 1)

caption('Ω', { at: { axis: 3.9, shift: [0.3, 0] }, font: 'noto', size: 0.04, anchor: 'left', italic: true })

// Words: the title in the top-left corner, labels beside what they name with a short leader, the legend in
// its corner
wait(0.3)
caption('Gravitational Lensing around a Rotating Neutron Star', text({ at: [0, 0.05], size: 0.036 }))
caption('(Kerr Metric)', text({ at: [0, 0.122], size: 0.028, color: QUIET, weight: 400 }))
draw(leader({ hole: [0, 0] }, [1.0, 1.0], [1.55, 1.85]))
caption('Neutron Star\n(rapid rotation)', text({ at: { hole: [1.6, 2.25] } }))
draw(leader({ light: 0 }, [0, 0.15], [-0.05, 0.4]))
caption('Distant\nlight source', text({ at: { light: 0, shift: [-0.3, 0.85] } }))
draw(leader({ light: 1 }, [0.07, 0.4], [0.13, 0.8]))
caption('Observer', text({ at: { light: 1, shift: [-0.15, 1.05] } }))
caption('Frame dragging:\nspace turns with the star', text({ at: { sheet: [OUTER * 0.72, OUTER * 0.72] }, size: 0.022, italic: true, color: '#dfe6f0' }))

// Once the path has drawn itself in: the legend that names what is drawn
wait(2)
draw(plate([0.152, 0.845], [0.44, 0.22]))
draw({ kind: 'line', points: [[0.05, 0.775], [0.095, 0.775]], color: '#ffb35c', width: 0.005, glow: 0.012 })
draw({ kind: 'line', points: [[0.05, 0.83], [0.095, 0.83]], color: '#ffffff', width: 0.0016, dash: [0.008, 0.007], opacity: 0.8 })
draw({ kind: 'line', points: [[0.05, 0.885], [0.095, 0.885]], color: '#8fb0ff', width: 0.0022 })
caption('Lensed light path', text({ at: [0.11, 0.775] }))
caption('Path without lensing', text({ at: [0.11, 0.83] }))
caption('Spacetime curvature\n(grid)', text({ at: [0.11, 0.9] }))

wait(6)
