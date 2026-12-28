// The infographic look on one frame, after the operator's reference: a hot neutron star in a deep, lit well of space, a
// distant source's light bent round it to an observatory on a rock. The scene is cold blue, the light the one warm
// thing that glows. The recipe is in .claude/skills/space-scene/references/craft/shapes.md, "An infographic look".
// What physics places is the scene's own (Sheet Marks): the light's path is the ray the scene traces through the star's
// field, the axis and its turn come from the spin's knobs, the rings turn at the scene's law of frame dragging. The
// film lays only words, leaders, the legend's plate and the observatory's picture, each at the thing it names ({ light
// }, { axis }, { hole }, { sheet } places), so they follow the well and the camera.
//   node .claude/skills/space-scene/scripts/space.mjs still films/infographic_style/infographic_style.js out.jpg 8
/* global film, set, wait, caption, draw, to, meanwhile */

// The drag's rings on the sheet, in the well's radii; the label stands by the outermost
const RING = 1.75
const RING_GAP = 1.25
const RINGS = 3
const OUTER = RING * RING_GAP ** (RINGS - 1)

film({
  seed: 3,
  settings: {
    // Low over the sheet, 66 degrees off its up, the star a little above the frame's middle
    cameraYaw: 0, cameraPitch: -66, cameraMoveUp: -0.4, cameraFloat: 0,
    fieldEnabled: false, lensingEnabled: false, ringEnabled: false,
    // The neutron star drawn in the hole's stead, its radius 1.14 of its shadow's, as a typical one of three
    // Schwarzschild radii is seen. Spin Tilt 0: its axis square to the sheet, its equator; the drawn axis, its turn and
    // the drag's rings come from that spin
    blackHoleSize: 8.4, starSystem: [{ name: 'Star', face: 'neutron', stead: 'main', radius: 1.14 }], blackHoleSpin: 0.9, spinTilt: 0,
    // The textbook's rubber sheet seen at 66 degrees, its well drawn 2.5 times wider than the real one, whose wall
    // stands vertical round a compact star, a narrow tube. 4 radii deep, lifted 62% of the way: the star rests on the
    // round bottom of a star's well (no throat: inside its surface the sheet closes); a deeper well lifted further
    // raises the sheet past its camera. The lines keep off the star's face. The well glows by the slowing of time and
    // by the star's own light
    gridSheet: 0.4, gridColor: '#8fb0ff', gridRings: 0, gridCell: 6, gridSpan: 0.8, gridFade: 0.6,
    gridDepth: 4, gridLift: 0.62, gridWellWidth: 2.5, gridClearing: 1.4, gridClearingEdge: 1.45,
    gridThroatGlow: 2.5, gridThroatCurve: 1, gridLight: 3, gridLightReach: 3, gridLightColor: '#8fc6ff',
    bloom: 2, bloomThreshold: 0.55, bloomReach: 0.05,
    // The ray the scene traces through the star's real field (Light Strength 1), from a source high on the left of the
    // sheet to the observer low on its right, passing the star on the near side: the right of the light's way seen from
    // above. The straight way passes on that side too, so this is the brighter of the two images; the star's surface
    // takes the far one. Both paths are drawn in on the light's own clock (Path Drawn, a track below)
    lightPath: 1, lightPathRun: 0, lightPathSide: -1, lightPathWidth: 5.5, lightPathArrow: 16, lightPathColor: '#ffb35c',
    lightPathSourceX: -3.75, lightPathSourceY: 1.75, lightPathObserverX: 3.35, lightPathObserverY: -4.2,
    lightPathStraight: 0.6, lightPathStraightWidth: 1.7, lightPathDash: 0.12, lightPathStraightColor: '#ffffff',
    // The spin axis and the arrow of its turn
    spinAxisLine: 0.85, spinAxisLength: 4.4, spinAxisDash: 0.2, spinAxisWidth: 1.7,
    spinAxisTurn: 1.06, spinAxisTurnAt: 3.3, spinAxisTurnArc: 0.89, spinAxisHead: 10,
    // Frame dragging: the rings' arcs turn at the scene's law of the drag, the inner faster. The real rate a few radii
    // out is a turn in hours at this size, so Ring Pace speeds all three up alike, a stand-in that keeps their ratios
    dragRings: 0.75, dragRingCount: RINGS, dragRingInner: RING, dragRingGap: RING_GAP, dragRingPace: 3000,
    dragRingArcs: 2, dragRingArc: 0.45, dragRingWidth: 1.6, dragRingHead: 8, dragRingColor: '#6fc3ff'
  }
})
set({ fade: 1 })

const QUIET = '#9aa6b8'
const PLATE = '#070b14'
// Anchored by the left edge, so a row starts where it is put
const text = (more = {}) => ({ font: 'noto', size: 0.024, anchor: 'left', ...more })
// Centre and size in shares of the frame's short side
const plate = (center, size) => ({ kind: 'rect', center, size, round: 0.014, color: QUIET, width: 0.0014, opacity: 0.85, fill: PLATE, fillOpacity: 0.72 })
// From a point of the scene, both ends in that point's radii from it on the frame
const leader = (place, from, to) => ({ kind: 'line', points: [{ ...place, shift: from }, { ...place, shift: to }], color: '#ffffff', width: 0.0012, opacity: 0.8 })

// The dome's slit (63% across the picture, 22% down) stands on the observer, a third of a radius right of where the
// light ends, so the arrowhead stays clear of the dome; the picture is 3.8 of the star's radii wide
draw({ kind: 'image', src: 'films/infographic_style/observatory.png', center: { light: 1, shift: [-0.2, -1.07] }, width: 3.8 })
draw({ kind: 'circle', center: { light: 0 }, radius: 0.08, fill: '#ffd9a0', color: '#ffd9a0', glow: 0.02 })

// Linear: the light's own pace
meanwhile(() => { to({ lightPathRun: 1 }, 3, 'linear') })
to({ fade: 0 }, 1)

caption('Ω', { at: { axis: 3.9, shift: [0.3, 0] }, font: 'noto', size: 0.04, anchor: 'left', italic: true })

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

// The legend, once the path has drawn itself in
wait(2)
draw(plate([0.152, 0.845], [0.44, 0.22]))
draw({ kind: 'line', points: [[0.05, 0.775], [0.095, 0.775]], color: '#ffb35c', width: 0.005, glow: 0.012 })
draw({ kind: 'line', points: [[0.05, 0.83], [0.095, 0.83]], color: '#ffffff', width: 0.0016, dash: [0.008, 0.007], opacity: 0.8 })
draw({ kind: 'line', points: [[0.05, 0.885], [0.095, 0.885]], color: '#8fb0ff', width: 0.0022 })
caption('Lensed light path', text({ at: [0.11, 0.775] }))
caption('Path without lensing', text({ at: [0.11, 0.83] }))
caption('Spacetime curvature\n(grid)', text({ at: [0.11, 0.9] }))

wait(6)
