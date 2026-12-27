// The Earth of 3 April 2025, 10:56 UTC, as EPIC saw it from a million and a half kilometres, printed as clip 8 of films/it_wakes is
film({ width: 2048, height: 2048, fps: 60, seed: 4, warmup: 0, settings: { fieldEnabled: false, ringEnabled: false, lensingEnabled: false, blackHoleSize: 0.1, cameraFloat: 0, starsBrightness: 0, starDensity: 0, bloom: 0, filmGrain: 0, gradeContrast: 1 } })
draw({ kind: 'globe', src: 'films/pictures/earth_map.jpg', near: { src: 'films/pictures/earth_near.jpg', box: [-21, -8, 70, 75] }, face: [11.7, 14.25], turn: 0, center: [0.5, 0.5], orbit: { height: 1490814, angle: 0.655929, falloff: 0, look: [90, 0], sun: [158, 83.1] }, night: 0.01, air: 1, exposure: 0.55, contrast: 1.2, clear: 0.9, fade: 0 }, 1)
wait(1)
