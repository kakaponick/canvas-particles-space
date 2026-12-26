// Губка Менгера, clip 5 of films/sponge/sponge.json: the cut goes on for ever. The camera nears a point of the face that the
// cut comes back to every second step, over one sponge that stands still: no place in the frame moves (dive.py).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/sponge/clips/05_dive.js out.jpg -
/* global film, set, wait, shot, drive, mark, now, at, meanwhile, input, speak */
const LINES = {
  more: 'И это только начало. Представьте, что так можно без конца: дыры всё меньше, и меньше, и ещё меньше.'
}

// ---- the film's kit: what a clip of films/sponge/sponge.json shares with the others ----
const lines = input.lines ?? {}
// One colour for one thing in every clip: what the cube is made of is warm, its surface is cold, paint is gold
// The particles are white and the grade gives them their colour, since it can change along a clip
const matter = '#ffb478'
const surface = '#8cc8ff'
const white = [{ r: 255, g: 255, b: 255, enabled: true, percent: 100 }]
// A line stands as long as the reel says (its `lines`), or what its words take at 150 a minute
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 150).toFixed(1)
// Marks where a line starts, which its subtitles follow, and tells its length
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
// The second of a line a word falls at, as the reel says (its `cues`), or this share of the line
const until = second => wait(Math.max(0, second - now()))
// The sponge is the field itself: each particle stands at one place of it (places.py), three to a place at first. What a step
// takes out is let go and falls; it is less of the particles than of the volume, since the 5 % left of them would draw no wall.
// The camera stands where the places were seen from
const YAW = -48
const PITCH = 24
// The head turned down lifts the sponge clear of the subtitles and moves no wall in front of another, as a step aside would
const LOOK = -9
// The hole pulls the cube's own matter and no farther: what it took is made anew far away, aside of the frame, and stays there
const REACH = 12
// The trails are short: the zoom would draw them out over the walls
const SPONGE = {
  numParticles: 190000, particleSize: 1.4, particleSizeMin: 1, lightEnergy: 1.7, trailIntensity: 0.7, baseBrightness: 0.5, depthFade: 1, baseSpeed: 0, colorPalette: white, gradeTint: matter,
  shape: 1, shapeShare: 1, shapeFace: 0, shapeReach: 110, shapeGather: 0.001, shapeBounce: 0, shapeStir: 0, shapeSpread: 0,
  shapeX: 0.5, shapeY: 0.5, shapeSize: 0.235, shapeStagger: 0.6, shapeShuffle: 0,
  blackHoleX: 0.5, blackHoleY: 0.5, blackHoleSize: 0, gravityReach: REACH, cameraYaw: YAW, cameraPitch: PITCH, cameraLookPitch: LOOK, cameraFloat: 0, cameraBank: 0,
  ringEnabled: false, lensingEnabled: false, nebula: 0, starsBrightness: 0.5, starsTwinkle: 0, bloom: 0.35, bloomThreshold: 0.6, filmGrain: 0.02
}
// ---- end of the kit ----
const START = 0.2
// A dot's light and size at first, when every particle has a place of its own
const LIGHT = 1.05
const SIZE = 1.9
const END = START + long('more') + 0.6
const NEAR = Math.log10(1080 / (0.235 * 1920))
// The camera comes 27 times nearer one point of a face. The sponge stands still: its places are worked out by dive.py, the
// zoom cut into STAGES stages, and only a particle that has left the frame, or that a wall has come before, takes a new
// place, at its own moment of the morph from one stage's file to the next (Stagger 1)
const STAGES = 9
const ZOOM = 27
const RUN = 0.35
// How far the way in has come at a second of the clip, 0 to 1: it sets off gently and holds an even pace, that is an even
// number of times nearer a second
const EASE = 1.2
const run = s => (s <= RUN ? 0 : s < RUN + EASE ? (s - RUN) ** 2 / (2 * EASE) : s - RUN - EASE / 2)
const come = s => Math.min(1, run(s) / run(END))
// The logarithm of the zoom, and how much more each dot stands for there than at first (dive.py prints it)
const nearer = s => come(s) * Math.log(ZOOM)
const THINNER = s => Math.exp(2.1113 * nearer(s) - 0.7476 * nearer(s) ** 2 + 0.1016 * nearer(s) ** 3)
const stage = k => 'points:films/sponge/stage' + k + '.f32#ordered'
film({ size: 'vertical', fps: 60, seed: 3, warmup: 0, settings: { ...SPONGE, numParticles: 65500, gradeTint: surface, shapeMetres: 0, frameMetres: NEAR, shapeStagger: 1, shapeA: stage(0), shapeB: stage(1), baseBrightness: 0.7 } })
shot('smaller holes, and smaller', () => {
  mark('dive')
  meanwhile(() => { set({ lightEnergy: 0 }); wait(2 / 60); drive({ lightEnergy: s => LIGHT * THINNER(s + 2 / 60) ** 0.42 }, END - 2 / 60) })
  at(START, () => say('more'))
  meanwhile(() => drive({ frameMetres: s => NEAR - nearer(s) / Math.LN10, particleSize: s => SIZE * THINNER(s) ** 0.2 }, END))
  // The morph runs to the next stage's file and back in turn; the file it has left changes while nothing stands by it
  meanwhile(() => drive({ shapeMorph: s => { const way = come(s) * STAGES; const k = Math.min(STAGES - 1, Math.floor(way)); return k % 2 ? 1 - (way - k) : way - k } }, END))
  for (let k = 1; k < STAGES; k++) {
    let when = 0
    while (come(when) * STAGES < k) when += 1 / 60
    at(when, () => set(k % 2 ? { shapeA: stage(k + 1) } : { shapeB: stage(k + 1) }))
  }
  until(END)
})
