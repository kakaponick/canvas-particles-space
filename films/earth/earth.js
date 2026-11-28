// The Earth alone, filling the screen: a globe wrapped in NASA's Blue Marble with its clouds, lit from the
// upper left so its night side curls round the right, turning slowly eastward. On a phone in the film mode a
// tilt swings the camera round the ball and slides the stars the other way: the near world and the far sky
// part, as they would through a window. A render has no tilt, so its frames are the turning globe alone.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/earth/earth.js out.jpg -
/* global film, draw, wait */
// Seconds of the film; the film mode loops it
const LENGTH = 60

film({
  fps: 60,
  seed: 1,
  // The film mode gives the frame the screen's shape, so a phone held upright plays it upright; the ball is
  // sized by the short side and stands in the middle, so it fills any shape
  fitScreen: true,
  warmup: 0,
  settings: {
    // Nothing but the Earth and the stars: no hole, no field, no lens
    blackHoleSize: 0,
    fieldEnabled: false,
    lensingEnabled: false,
    ringEnabled: false,
    starsBrightness: 1.4,
    starDensity: 0.22,
    // The far sky slides the other way to the globe as a phone tilts: 8% of the short side at the fullest tilt
    skyParallax: 0.08
  }
})

// The ball 96% of the frame's short side, so its whole limb shows; it faces Africa and Europe from 15 degrees
// north, and turns 30 degrees east over the film, slow enough to read as the Earth's own turn
draw({
  kind: 'globe',
  src: 'films/earth/earth_map.jpg',
  center: [0.5, 0.5],
  width: 0.96,
  face: [15, 'east'],
  light: [-0.55, 0.35],
  night: 0.04,
  parallax: 20,
  fade: 1,
  values: { east: [[0, 5], [LENGTH, 35, 'linear']] }
}, LENGTH)
wait(LENGTH)
