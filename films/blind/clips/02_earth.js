// Blind, clip 2 of films/blind/blind.json: the Earth as a body of the scene, then the sheet of space under it.
// - Image kept: the Earth resting in a round dish of the sheet where a black hole's throat would be.
// - Question: is the Earth a picture laid over the frame, or a thing of the scene? Turn: the camera pulls back and the
//   sheet comes up under it, dented by it.
// - Climax: the dish, with a label whose line starts at the surface, measured in radii. Ending: held, then through
//   black.
// - Made blind, not judged by eye: the Earth's look is films/earth/earth.js's, the dish is the recipe of knobs/planet.md
//   (a planet in the hole's stead, Radius 2.5, gridDepth near 10, the camera low over the sheet).
/* global film, set, to, wait, shot, caption */
const earth = radius => [{ name: 'Earth', face: 'planet', stead: 'main', radius }]

film({
  seed: 1,
  warmup: 0,
  settings: {
    // The camera low over the sheet, 70 degrees off its up
    cameraYaw: 0, cameraPitch: -70, cameraFloat: 0,
    // The Earth in the hole's stead, whose mass it has, nine tenths of the short side across, north up the sheet. Latitude and sun are told as a
    // camera straight on sees them: from 70 degrees lower, 85 north shows Africa and Europe from 15 north, and this sun
    // lights them from the upper left
    blackHoleSize: 24, starSystem: earth(1.6), planetLatitude: 85, planetLongitude: 20, planetSpin: 2,
    planetSunX: -0.55, planetSunY: -0.59, planetNight: 0.04,
    // Earth and stars alone, no lens on the sky
    fieldEnabled: false, lensingEnabled: false, ringEnabled: false, starsBrightness: 1.4, starDensity: 0.22,
    // Laid out from the start, unseen until Sheet rises
    gridSheet: 0, gridDepth: 10
  }
})
set({ fade: 1 })

const says = (text, seconds) => caption(text, seconds, { at: [0.5, 0.9], size: 0.036, color: '#e4ecf6', fade: 0.6, font: 'noto', plate: 0.5, width: 0.8 })

shot('the Earth', () => {
  to({ fade: 0 }, 1.5)
  says('Земля теперь тело сцены, а не картинка поверх кадра', 6)
  wait(6)
})

shot('pull back', () => {
  says('Камера отходит: под Землёй лежит лист пространства', 6)
  to({ blackHoleSize: 7, starSystem: earth(2.5), gridSheet: 0.5 }, 6)
})

shot('the dish', () => {
  says('Лист прогибается чашей: у планеты нет горловины, как у дыры', 7)
  // Its surface lies at 2.5 radii, and its own bend shows its rim at 2.7
  caption('поверхность: 2,5 радиуса', 7, { at: 'hole', angle: 40, radius: 2.7, size: 0.028, font: 'noto', color: '#ffd27a', fade: 0.6 })
  wait(7.5)
})
