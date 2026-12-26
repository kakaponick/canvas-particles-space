// Breath: a few calm minutes at a black hole, paced for a 4-7-8 breath (in for 4 s, held for 7, out for 8).
// - Image kept: a ring of matter round a dark shadow, swelling as the viewer breathes in, full while they hold,
//   settling as they breathe out.
// - Question: can a black hole keep your pace? Turn: after two rounds named in words the words leave, and the hole
//   keeps the rhythm alone.
// - No climax is wanted: the quietest stretch, eight rounds without a word, is the longest. Ending: the breath goes on
//   while the picture sinks into black over a last round.
// - Every shot is whole rounds, so a word always lands on its part of the breath.
/* global film, set, to, wait, shot, caption, breathe */
film({
  calm: true,
  seed: 3,
  warmup: 8,
  // A ring of matter (the guide's recipe): inertia keeps the speed gravity gives, the swirl turns it
  settings: { gravityInertia: 0.92, orbitalStrength: 90, gravityStrength: 5, gravityReach: 8, baseSpeed: 0.03, trailIntensity: 0.08 }
})
set({ fade: 1 })

const IN = 4
const HOLD = 7
const OUT = 8
// Camera in and photon ring brighter on the in-breath: one track each, repeating to the film's end however long
const round = breathe({ cameraZoom: [1, 1.12], ringBrightness: [1, 1.6] }, { in: IN, hold: HOLD, out: OUT })

const word = (text, seconds) => caption(text, seconds, { at: [0.5, 0.92], size: 0.045, color: '#e4ecf6', fade: 1, font: 'noto', weight: 400, plate: 0.35 })

shot('arrival', () => {
  to({ fade: 0 }, round)
})

shot('guided', () => {
  for (let breath = 0; breath < 2; breath++) {
    word('вдох', IN)
    wait(IN)
    word('задержка', HOLD)
    wait(HOLD)
    word('выдох', OUT)
    wait(OUT)
  }
})

shot('alone', () => {
  wait(8 * round)
})

shot('departure', () => {
  to({ fade: 1 }, round)
})
