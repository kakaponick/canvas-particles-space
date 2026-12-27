// Where ISS064-E-53173 was taken from, by some two thousand places it shares with the bare ground, half within 0.6 of a pixel of 1840 across; printed as clip 3 of films/it_wakes is
film({ width: 4908, height: 3276, fps: 60, seed: 4, warmup: 0, settings: { fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0.1, cameraFloat: 0, starsBrightness: 0, starDensity: 0, bloom: 0, filmGrain: 0, gradeContrast: 1 } })
draw({ kind: 'globe', src: 'films/pictures/earth_map.jpg', near: [{ src: 'films/pictures/nile_ground.jpg', box: [12, 14, 46, 46] }, { src: 'films/pictures/sinai_ground.jpg', water: 'films/pictures/sinai_water.png', box: [28.5, 23.5, 37.5, 31.5] }],
  sea: { src: 'films/pictures/nile_water.png', box: [12, 14, 46, 46], wind: 25 }, face: [25.764039, 28.510426], turn: -11.89363, center: [0.5, 0.5], orbit: { height: 422.1871, angle: 50.59787, falloff: 0.3, look: [39.27671, 30.36972], sun: [169.321, 69.392] },
  night: 0, air: 1, exposure: 0.22, white: 5760, contrast: 1.3, saturation: 1.45, clear: 0.7, fade: 0 }, 1)
wait(1)
