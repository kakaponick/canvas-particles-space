// Blind, clip 2 of films/blind/blind.json: the Earth as a body of the scene, then the sheet of space under it.
// The image kept: the Earth resting in a round dish of the sheet where the black hole's throat would be.
// The question: is the Earth here a picture laid over the frame, or a thing of the scene?
// The turn: the camera pulls back and the sheet comes up under it, dented by it.
// The climax: the dish, with a label whose line starts at the surface, measured in radii.
// The ending: held, then the reel goes through black.
// Made blind: the Earth's look is films/earth/earth.js's, the dish is the recipe of knobs.md, "A planet in the
// hole's stead" (planetSurface 2.5, gridDepth near 10, the camera low over the sheet); nothing here was judged by eye.
/* global film, set, to, wait, shot, caption */
film({
  seed: 1,
  warmup: 0,
  settings: {
    // The camera low over the sheet, 70 degrees off its up
    cameraYaw: 0, cameraPitch: -70, cameraFloat: 0,
    // The Earth in the hole's stead, 96% of the short side across, its north up the sheet. A latitude and a sun are
    // told as a camera straight on sees them, so from 70 degrees lower 85 north shows Africa and Europe from 15
    // north, and this sun lights them from the upper left
    blackHoleSize: 24, planet: 1, planetSurface: 2, planetLatitude: 85, planetLongitude: 20, planetSpin: 2,
    planetSunX: -0.55, planetSunY: -0.59, planetNight: 0.04,
    // Nothing but the Earth and the stars: no field, no lens, no ring (a planet bends light a billionth as much)
    fieldEnabled: false, lensingEnabled: false, ringEnabled: false, starsBrightness: 1.4, starDensity: 0.22,
    // The sheet, laid out from the start and unseen until Sheet rises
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
  to({ blackHoleSize: 7, planetSurface: 2.5, gridSheet: 0.5 }, 6)
})

shot('the dish', () => {
  says('Лист прогибается чашей: у планеты нет горловины, как у дыры', 7)
  caption('поверхность: 2,5 радиуса', 7, { at: 'hole', angle: 40, radius: 2.5, size: 0.028, font: 'noto', color: '#ffd27a', fade: 0.6 })
  wait(7.5)
})
