// The Earth alone, filling the screen: the scene's planet in NASA's Blue Marble with its clouds, lit from the upper
// left so its night side curls round the right, turning eastward. In the film mode on a phone a tilt swings the camera
// round the ball and slides the stars the other way, near and far parting as through a window; a finger circles the
// camera, the sun staying, so the night side comes round. A render has no tilt: the turning Earth alone.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/earth/earth.js out.jpg -
/* global film, to, wait */
// Seconds of the film; the film mode loops it
const LENGTH = 60
const earth = light => [{ name: 'Earth', face: 'planet', radius: 5, light }]

film({
  fps: 60,
  seed: 1,
  // The film mode gives the frame the screen's shape (an upright phone plays it upright); the ball, sized by the short
  // side and centred, fills any shape
  fitScreen: true,
  warmup: 0,
  settings: {
    // The Earth alone, a planet of the list at the centre, 0.4 of the short side in radius (5 of the 8% Lattice Unit counts with
    // no hole), so its whole limb shows, nine tenths of a 16:9 frame's height across; Africa and Europe from 15 degrees north.
    // 0.5 degrees a second reads as the Earth's own turn: 30 degrees over the film. Up from black over a second
    blackHoleSize: 0,
    starSystem: earth(0),
    planetLatitude: 15,
    planetLongitude: 20,
    planetSpin: 0.5,
    planetSunX: -0.55,
    planetSunY: 0.35,
    planetNight: 0.04,
    planetParallax: 20,
    cameraYaw: 0,
    cameraPitch: 0,
    cameraFloat: 0,
    fieldEnabled: false,
    starsBrightness: 1.4,
    starDensity: 0.22,
    // planetParallax: the far sky slides the other way to the Earth as a phone tilts, 8% of the short side at the
    // fullest tilt
  }
})

to({ starSystem: earth(1) }, 1)
wait(LENGTH - 1)
