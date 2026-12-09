// Отжим. Откуда у чёрной дыры струи.
//
// The image the viewer keeps: a hollow funnel woven of streaks, rising out of a disc like a cone of twisted paper.
// The question: nothing comes back out of a black hole, so what throws gas away from it at nearly the speed of light?
// The turn: the gas was never inside. It sits on magnetic field lines that turn with the hole, and is flung
//   off as water is in a spin-dry.
// The climax: the camera rises toward the axis and looks down the barrel; the near jet turns white, its twin goes out.
// The ending: the hole's turn is slowed; the lines now lag behind the gas, brake it, and the hole takes it all.
//
// The seed it started from (antialgorithm, visual): folded paper; colours taken from the subject's material;
// subject huge and cropped by the edges; type on a curve; follow; a street; a laundromat; Kerala; pump.
// So: the jet as a paper cone, the gas's own Doppler colours and no palette laid over them, the disc cut by the
// frame's bottom, a sentence that climbs the funnel's wall, one line of field followed from its foot to its
// end, the drum's speed in the corner, and the word "насос" where the pump stops.
//
// The law is the scene's Magnetic Field (knobs.md, "Magnetic field: jets out of a disc's gas"): no jet is told.
// Nature's: the field and the gas's speed of a GRMHD simulation of a magnetically arrested disc round a hole of
// this spin (Dhruv et al. 2025), its lines turning at the field's own rate, the Doppler beaming of the jets.
// The film's: Beaming 2 (a continuous jet's power) so a jet seen from the side stays in sight.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/spin_cycle/spin_cycle.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/spin_cycle/spin_cycle.js films/spin_cycle/out/spin_cycle.mp4
/* global film, set, to, wait, shot, caption, meanwhile, at, now */

// The narration, one line a caption, written to be spoken later
const LINES = {
  circles: 'Газ кружит вокруг чёрной дыры и виток за витком уходит в неё.',
  nothing: 'Обратно оттуда не выходит ничего.',
  bead: 'Газ сидит на линии, как бусина на проволоке. Проволока крутится быстрее него — и бусину сносит наружу и вверх.',
  drum: 'Так барабан отжимает бельё.',
  speed: 'К концу струи газ идёт почти на девяти десятых скорости света.',
  barrel: 'Посмотрим вдоль струи.',
  beam: 'Свет газа, летящего на нас, собирается в узкий пучок. Встречная струя гаснет.',
  m87: 'У галактики M87 по той же причине видна одна струя из двух.',
  slower: 'Теперь сбавим обороты дыры.',
  brake: 'Линии поля отстают от газа и уже не бросают его, а тормозят.',
  stop: 'Насос встал. Всё уходит в дыру.'
}

film({
  size: '1080p', seed: 3, warmup: 10,
  settings: {
    // A disc of matter in orbit in the equator of a hole spinning at 0.9 of the most, seen from just above its plane
    blackHoleSpin: 0.9, spinTilt: 90, spinAxis: 0, orbitalSpinFollowCurve: 0,
    // A hot, thick disc, as the simulation's is: its gas reaches the field above the disc's body
    fieldOrbit: 1, fieldOrbitRadius: 3, fieldOrbitSpread: 3, fieldOrbitThick: 1, fieldViscosity: 0.02, fieldOrbitHeat: 0.25,
    baseSpeed: 0, gravityReach: 30, numParticles: 60000, trailIntensity: 0.08, speedGlow: 0.2,
    particleBeam: 2, particleLightSpread: 0.8, baseBrightness: 0.9,
    // The field comes on in the second shot
    magnet: 'none', jetLength: 30,
    // The lens is on and seen from where the camera stands, so the disc's far side is drawn where the hole's
    // rays show it, arched over the shadow (Ray Image)
    blackHoleSize: 2, lensingFromCamera: 1, starsBrightness: 0.35,
    // The camera's head is turned up 18 degrees, so the hole stands low in the frame at any distance
    cameraYaw: 0, cameraPitch: 10, cameraFloat: 0.25, cameraMoveIn: 34, cameraLookPitch: 18,
    // The field's own lines, drawn where its law puts them (Field Lines), in the colour of paper
    fieldLines: 0, fieldLineFeet: 2, fieldLineCount: 3, fieldLineLength: 30, fieldLineColor: '#e9dcc3', fieldLineWidth: 1.5,
    // The gas's own colours, a little firmer; no tint of the film's
    gradeContrast: 1.12, gradePivot: 0.3, bloom: 1.2, bloomThreshold: 0.72, bloomReach: 0.05
  }
})
set({ fade: 1 })

const say = (line, seconds, more = {}) => caption(LINES[line], seconds, { at: [0.5, 0.94], font: 'noto', size: 0.034, width: 0.8, plate: 'auto', ...more })

// The drum's speed, in the corner for the whole film: the one number that changes, and only at the end
const drum = seconds => caption('обороты дыры\n*{#{blackHoleSpin:2,}} от предела', seconds, {
  at: [0.045, 0.085], anchor: 'left', align: 'left', font: 'noto', size: 0.024, color: '#9aa3ad', accent: '#f2ede4', fade: 0.8, plate: 'auto'
})

shot('title', () => {
  caption('ОТЖИМ', 3.2, { at: [0.5, 0.46], font: 'unbounded', weight: 800, size: 0.12, fade: 0.6 })
  caption('откуда у чёрной дыры струи', 3.2, { at: [0.5, 0.6], font: 'noto', size: 0.034, color: '#9aa3ad', fade: 0.6 })
  wait(3.6)
})

shot('disc', () => {
  to({ fade: 0 }, 1.6)
  drum(74.6)
  say('circles', 4.6)
  wait(5.2)
  say('nothing', 3.2)
  wait(3.4)
})

// The field takes hold: the jets grow from the disc's inner edge, and the sentence climbs the funnel's wall
shot('field', () => {
  meanwhile(() => { to({ fieldLines: 1.2 }, 3) })
  set({ magnet: 'MAD' })
  wait(2)
  const climb = [
    ['В газ вморожено', [0.56, 0.70]],
    ['магнитное поле.', [0.575, 0.585]],
    ['Его линии', [0.59, 0.47]],
    ['выходят из диска', [0.605, 0.355]],
    ['и вращаются', [0.62, 0.24]],
    ['вместе с дырой.', [0.635, 0.125]]
  ]
  const begun = now()
  climb.forEach(([words, place], k) => {
    const start = 0.4 + k * 0.75
    at(begun + start, () => { caption(words, 9.2 - start, { at: place, anchor: 'left', align: 'left', font: 'noto', size: 0.036, fade: 0.5 }) })
  })
  wait(7.6)
  say('bead', 7.2)
  wait(7.8)
})

// One line of field followed from its foot to its end: the camera backs away along it
shot('follow', () => {
  meanwhile(() => { to({ cameraMoveIn: 0 }, 11) })
  wait(1)
  say('drum', 3)
  wait(6.5)
  say('speed', 5)
  wait(6.5)
})

// Down the barrel: the near jet's light is beamed toward the camera, its twin's away
shot('barrel', () => {
  meanwhile(() => { to({ cameraPitch: 64, cameraLookPitch: 7, cameraMoveIn: 12, fieldLines: 0 }, 7) })
  say('barrel', 2.4)
  wait(4)
  say('beam', 6)
  wait(6.8)
  say('m87', 4.4)
  wait(5.2)
})

// The drum stops: round a hole that does not spin the field's lines stand still and the funnel's gas falls in
shot('slow', () => {
  meanwhile(() => { to({ cameraPitch: 10, cameraLookPitch: 18, cameraMoveIn: 0 }, 5) })
  say('slower', 3)
  wait(2.4)
  meanwhile(() => { to({ blackHoleSpin: 0 }, 4) })
  wait(2.6)
  // Back down to the disc while the jets thin out above it
  meanwhile(() => { to({ cameraMoveIn: 30 }, 9) })
  say('brake', 5)
  wait(6.4)
  say('stop', 4)
  wait(4.2)
  to({ fade: 1 }, 2)
})
