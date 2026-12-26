// Губка Менгера, clip 7 of films/sponge/sponge.json: the painter. Paint is the field, and it comes out of the dark
// onto the walls; then the sponge, which had no volume, is let go and falls into the hole whole. The film ends where it began, on black.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/sponge/clips/07_paint.js out.jpg -
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input, speak */
const LINES = {
  paint: 'А теперь представьте, что вас наняли её покрасить. Краска нужна на бесконечную площадь.',
  zero: 'А внутри того, что вы красите, нет ничего. Объём — ноль.'
}

// ---- the film's kit: what a clip of films/sponge/sponge.json shares with the others ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: what the cube is made of is warm, its surface is cold, paint is gold
const INK = '#eef2f7'
const MATTER = '#ffb074'
// The particles are white and the grade gives them their colour, since it can change along a clip
const matter = '#ffb478'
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
const START = 0.3
const COAT = START + heard('paint', 'покрасить', 0.5) - 0.5
const ZERO = START + long('paint') + 0.4
const NOTHING = ZERO + heard('zero', 'ничего', 0.6)
const END = ZERO + long('zero') + 2.4
const gold = '#ffb840'
film({ size: 'vertical', fps: 60, seed: 3, warmup: 0, settings: { ...SPONGE, gradeTint: gold, shapeA: places('cloud'), shapeB: places('whole3'), shapeMorph: 0.12, shapeStagger: 0.8, shapeShuffle: 1, baseBrightness: 0.25, blackHoleSize: 0 } })
shot('the paint', () => {
  enter(-8, END)
  at(START, () => say('paint'))
  at(COAT, () => { mark('coat'); to({ shapeMorph: 1, baseBrightness: 0.8 }, ZERO - COAT - 0.2, 'linear') })
  at(START + heard('paint', 'бесконечную', 0.8), () => fact('∞ м²', ZERO - now(), { accent: '#ffc446' }))
  until(ZERO)
})
shot('and nothing under it', () => {
  say('zero')
  at(ZERO + 0.2, () => { to({ blackHoleSize: 3.2 }, NOTHING - ZERO) })
  at(NOTHING, () => { mark('gone'); set({ ringEnabled: true }); to({ shape: 0 }, 0.8, 'linear') })
  at(ZERO + heard('zero', 'Объём', 0.75), () => fact('0 м³', END - now() - 0.5))
  at(END - 0.6, () => to({ fade: 1 }, 0.55))
  until(END)
})
