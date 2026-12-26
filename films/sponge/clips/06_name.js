// Губка Менгера, clip 6 of films/sponge/sponge.json: where both counts go. The matter keeps falling into the hole and the
// light of the walls keeps growing; then its name.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/sponge/clips/06_name.js out.jpg -
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input, speak */
const LINES = {
  limit: 'Объём стремится к нулю, а поверхность — к бесконечности.',
  name: 'Это губка Менгера.'
}

// ---- the film's kit: what a clip of films/sponge/sponge.json shares with the others ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: what the cube is made of is warm, its surface is cold, paint is gold
const INK = '#eef2f7'
const MATTER = '#ffb074'
const SURFACE = '#8fd0ff'
// The particles are white and the grade gives them their colour, since it can change along a clip
const matter = '#ffb478'
const surface = '#8cc8ff'
const white = [{ r: 255, g: 255, b: 255, enabled: true, percent: 100 }]
const places = name => 'points:films/sponge/' + name + '.f32'
// A line stands as long as the reel says (its `lines`), or what its words take at 150 a minute
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 150).toFixed(1)
// Marks where a line starts, which its subtitles follow, and tells its length
const say = name => {
  mark('say:' + name)
  if (!input.words?.[name] && typeof speak === 'function') speak(LINES[name], long(name))
  return long(name)
}
// The second of a line a word falls at, as the reel says (its `cues`), or this share of the line
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
const until = second => wait(Math.max(0, second - now()))
const fact = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.15], font: 'unbounded', size: 0.082, weight: 700, color: INK, accent: MATTER, fade: 0.2, ...more })
// The sponge is the field itself: each particle stands at one place of it (places.py), three to a place at first. What a step
// takes out is let go and falls; it is less of the particles than of the volume, since the 5 % left of them would draw no wall.
// The camera stands where the places were seen from
const YAW = -48
const PITCH = 24
// The head turned down lifts the sponge clear of the subtitles and moves no wall in front of another, as a step aside would
const LOOK = -9
// The hole pulls the cube's own matter and no farther: what it took is made anew far away, aside of the frame, and stays there
const REACH = 12
const SPONGE = {
  numParticles: 190000, particleSize: 1.5, particleSizeMin: 1, lightEnergy: 0.36, baseBrightness: 0.5, depthFade: 1, baseSpeed: 0, colorPalette: white, gradeTint: matter,
  shape: 1, shapeShare: 1, shapeFace: 0, shapeReach: 110, shapeGather: 0.001, shapeBounce: 0, shapeStir: 0, shapeSpread: 0,
  shapeX: 0.5, shapeY: 0.5, shapeSize: 0.235, shapeStagger: 0.6, shapeShuffle: 0,
  blackHoleX: 0.5, blackHoleY: 0.5, blackHoleSize: 0, gravityReach: REACH, cameraYaw: YAW, cameraPitch: PITCH, cameraLookPitch: LOOK, cameraFloat: 0, cameraBank: 0,
  ringEnabled: false, lensingEnabled: false, nebula: 0, starsBrightness: 0.5, starsTwinkle: 0, bloom: 0.35, bloomThreshold: 0.6, filmGrain: 0.02
}
// The matter jumps to its places in the first frames, dark, so no stroke of the jump is drawn; and the camera turns by `by`
// degrees from where the places were seen, until second `end`
const enter = (by, end) => {
  meanwhile(() => { set({ lightEnergy: 0 }); wait(2 / 60); set({ lightEnergy: SPONGE.lightEnergy }) })
  meanwhile(() => to({ cameraYaw: YAW + by }, end, 'linear'))
}
// ---- end of the kit ----
const START = 0.25
const GROWS = START + heard('limit', 'поверхность', 0.6)
const NAME = START + long('limit') + 0.45
const END = NAME + long('name') + 0.9
film({ size: 'vertical', fps: 60, seed: 3, warmup: 0, settings: { ...SPONGE, shapeA: places('whole4'), blackHoleSize: 3.2, particleSize: 1.7, baseBrightness: 0.6 } })
shot('nought and infinity', () => {
  enter(-8, END)
  at(START, () => say('limit'))
  meanwhile(() => to({ shape: 0.5, particleSize: 1.9 }, NAME, 'linear'))
  at(START, () => fact('объём → 0', GROWS - now() - 0.05, { size: 0.062 }))
  at(GROWS, () => { to({ gradeTint: surface, baseBrightness: 0.9 }, 1.4) })
  at(GROWS, () => fact('площадь → ∞', NAME - now() - 0.05, { size: 0.062, color: SURFACE }))
  until(NAME)
})
shot('its name', () => {
  say('name')
  fact('Губка Менгера', END - NAME, { size: 0.066 })
  until(END)
})
