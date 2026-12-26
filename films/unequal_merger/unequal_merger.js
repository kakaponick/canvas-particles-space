// Unequal merger: two holes of three to one in mass, their spins leaning from the orbit, merge, and the hole they leave
// rings as SEOBNRv5HM's merger-ringdown has it, in (2,2) and six modes beside it about its own spin
// (docs/scene/waves.md, "The merger"). The sheet carries the wave out.
//
// - Unequal masses bring out the modes of odd m: the merged shadow is lopsided, one end standing out where the heavier
//   hole was, and its outline ripples three-, four- and five-fold as the modes fade, each at its own tone. The spin's
//   lean spreads each mode about the spin, and the outline breathes.
// - Pair Speed 0.15 slows the pair's clock, an M of the pair some 0.2 s, so the ringing lasts seconds.
// - Wobble Size and Merger Oval at their tops draw the shape as far as the scene draws it.
//
//   node .claude/skills/space-scene/scripts/space.mjs preview films/unequal_merger/unequal_merger.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/unequal_merger/unequal_merger.js films/unequal_merger/out/unequal_merger.mp4
/* global film, set, to, wait, caption, meanwhile */
film({
  size: '1080p', fps: 60, seed: 12,
  settings: {
    // Turned over so that the sheet's wells hang down, the outline ringing clear of it
    cameraYaw: 0, cameraPitch: 10, cameraRoll: 180, cameraFloat: 0, fieldEnabled: false,
    blackHoleSize: 14, blackHoleSpin: 0.8, spinTilt: 120, spinAxis: 0,
    companionSize: 0.33, companionDistance: 3.4, companionSpeed: 0.15, companionWaves: 13,
    companionOwnSpin: 0.6, companionSpinTilt: 90, companionSpinAxis: 90,
    ringdownAmplitude: 0.1, companionOval: 1,
    gridSheet: 0.6
  }
})

const note = { at: 'bottom', font: 'noto', size: 0.032, plate: 0.5 }

// As the pair's own waves would close the gap, slow and then fast
set({ fade: 1 })
meanwhile(() => { to({ companionDistance: 0 }, 8, u => 1 - Math.pow(1 - u, 0.25)) })
to({ fade: 0 }, 1.5)
caption('Массы три к одному, спины наклонены к орбите', 5, note)
wait(6.5)
caption('Остаток звенит неровно: семь мод вокруг своего спина', 6, note)
wait(12)
to({ fade: 1 }, 1.5)
