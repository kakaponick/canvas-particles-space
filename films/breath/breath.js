// Breath: a few calm minutes at a black hole, paced for a breath of 4-7-8 (in for 4 s, held for 7, out for 8).
// The image kept: a ring of matter round a dark shadow that swells as the viewer breathes in, stays full
//   while they hold, and settles as they breathe out.
// The question: can a black hole keep your pace?
// The turn: after two rounds named in words the words leave, and the hole keeps the rhythm alone.
// The climax: none is wanted; the quietest stretch is the longest, eight rounds without a word.
// The ending: the breath goes on while the picture sinks into black over one last round.
// Shots: arrival (the ring comes out of black over one round, the breath already running), guided (two
// rounds named: вдох, задержка, выдох), alone (eight rounds, nothing but the breath), departure (a last
// round as the picture fades). Every shot is whole rounds, so a word always lands on its part of the breath.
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
// The camera moves in a little on the in-breath and the photon ring brightens with it: one track each,
// repeating to the film's end, however long the film is
const round = breathe({ cameraZoom: [1, 1.12], ringBrightness: [1, 1.6] }, { in: IN, hold: HOLD, out: OUT })

// A word for each part of the breath, low on the frame, coming and going softly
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
