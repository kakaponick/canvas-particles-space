// The Ray Traced lens on a flight in. The lens sees the hole from the scene's camera, as far off as the frame
// draws it, so one value, Black Hole Size, flies the camera from 190 to 2.5 Schwarzschild radii: the shadow
// grows as it nears and the sky behind is drawn ever wider round it. The numbers on screen are worked out
// from the same distance the scene is given.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/ray_closer/ray_closer.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/ray_closer/ray_closer.js films/ray_closer/out/ray_closer.mp4
/* global film, set, to, drive, wait, shot, caption, meanwhile */
film({ fps: 60, seed: 12, preset: 'Schwarzschild', settings: { gridSky: 0.3, starsBrightness: 2.5, starDensity: 0.5 } })

// The hole's size on a 1920 x 1080 frame for a camera r Schwarzschild radii away: its shadow's radius as the
// frame projects it, sqrt(27) / 2 r_s over r, at the focal length half the long side, in % of the short side
const sizeAt = r => 100 * Math.sqrt(27) / 2 * 960 / (r * 1080)
const FAR = 190
const NEAR = 2.5
const FLIGHT = 21
// The distance along the flight: even in its logarithm, easing out of the start and into the stop
const distance = s => {
  const u = Math.min(Math.max(s / FLIGHT, 0), 1)
  return FAR * Math.pow(NEAR / FAR, u * u * (3 - 2 * u))
}
// The shadow's angular size from there
const shadowHalf = r => Math.asin(Math.sqrt(27) / 2 / r * Math.sqrt(1 - 1 / r))
const degrees = a => a * 180 / Math.PI

set({ fade: 1, blackHoleSize: sizeAt(FAR) })

shot('far', () => {
  to({ fade: 0 }, 1.5)
  wait(1.5)
})

shot('flight', () => {
  caption('Камера летит к дыре.\nКольцо Эйнштейна — #{einsteinRadius:1,} радиуса тени.', 6, { at: [0.06, 0.12], align: 'left', font: 'noto', size: 0.034 })
  caption('расстояние   #{r:0} r_{s}\nтень закрывает   #{shadow:0}°', FLIGHT + 4.5, {
    at: [0.06, 0.84], align: 'left', font: 'noto', size: 0.03, color: '#c9d4e6',
    values: { r: s => distance(s), shadow: s => degrees(2 * shadowHalf(distance(s))) }
  })
  drive({ blackHoleSize: s => sizeAt(distance(s)) }, FLIGHT)
})

shot('near', () => {
  caption('Ближе — фотонная сфера, 1,5 r_{s}:\nтам свет ходит по кругу.', 5, { at: [0.94, 0.12], align: 'right', font: 'noto', size: 0.034 })
  wait(4.5)
  to({ fade: 1 }, 1.5)
})

