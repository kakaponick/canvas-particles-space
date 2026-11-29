// The Earth alone, filling the screen: the scene's planet, wrapped in NASA's Blue Marble with its clouds, lit
// from the upper left so its night side curls round the right, turning eastward as the Earth turns. On a phone
// in the film mode a tilt swings the camera round the ball and slides the stars the other way: the near world
// and the far sky part, as they would through a window; a finger circles the camera round it, the sun staying
// where it is, so the night side comes round. A render has no tilt, so its frames are the turning Earth alone.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/earth/earth.js out.jpg -
/* global film, to, wait */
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
    // The Earth in the hole's stead, 96% of the frame's short side across (2 radii of a hole of 24%), so its
    // whole limb shows. It faces Africa and Europe from 15 degrees north and turns 0.5 degrees a second, slow
    // enough to read as the Earth's own turn: 30 degrees over the film. It comes up from black over a second
    blackHoleSize: 24,
    planet: 0.01,
    planetSurface: 2,
    planetLatitude: 15,
    planetLongitude: 20,
    planetSpin: 0.5,
    planetSunX: -0.55,
    planetSunY: 0.35,
    planetNight: 0.04,
    planetParallax: 20,
    // In 3D, so a finger circles the camera round the Earth; straight on, held still, it is the flat picture
    threeD: true,
    cameraYaw: 0,
    cameraPitch: 0,
    cameraFloat: 0,
    // Nothing but the Earth and the stars: no field, no lens, no ring (a planet bends light a billionth as much)
    fieldEnabled: false,
    lensingEnabled: false,
    ringEnabled: false,
    starsBrightness: 1.4,
    starDensity: 0.22,
    // The far sky slides the other way to the Earth as a phone tilts: 8% of the short side at the fullest tilt
    skyParallax: 0.08
  }
})

to({ planet: 1 }, 1)
wait(LENGTH - 1)
