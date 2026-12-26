// Губка Менгера, clip 2 of films/sponge/sponge.json: the cut and its first steps. The cube is marked into 27 parts, seven
// go, and the black hole that opens where the middle one was takes their matter: at each step the sponge lets go some of
// its particles, which fall by the hole's own gravity, and the rest stand at the next step's places.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/sponge/clips/02_cut.js out.jpg -
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input, speak */
const LINES = {
  cut: 'Разделим куб на 27 одинаковых частей. Уберём середину каждой грани и ту, что спряталась в центре.',
  left: 'Семь ушло, двадцать осталось. А теперь сделаем то же самое с каждым оставшимся кубиком.',
  steps: '400 кубиков. Ещё раз: 8 тысяч. Ещё раз: 160 тысяч. Ещё: 3 миллиона 200 тысяч.'
}

// ---- the film's kit: what a clip of films/sponge/sponge.json shares with the others ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: what the cube is made of is warm, its surface is cold, paint is gold
const INK = '#eef2f7'
const SOFT = '#b4c0d0'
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
const small = (text, seconds, more = {}) => caption(text, seconds, { at: [0.5, 0.205], font: 'noto', size: 0.034, color: SOFT, fade: 0.2, ...more })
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
const PARTS = START + heard('cut', '27', 0.18)
const TAKE = START + heard('cut', 'Уберём', 0.46)
const HEART = START + heard('cut', 'спряталась', 0.86)
const LEFT = START + long('cut') + 0.4
const TWO = LEFT + heard('left', 'каждым', 0.75)
const STEPS = LEFT + long('left') + 0.35
const THREE = STEPS + heard('steps', '8', 0.28)
const FOUR = STEPS + heard('steps', '160', 0.5)
const FIVE = STEPS + heard('steps', 'миллиона', 0.82) - 0.2
const END = STEPS + long('steps') + 0.9
film({ size: 'vertical', fps: 60, seed: 3, warmup: 0, settings: { ...SPONGE, shapeA: places('whole0') } })
// A step: what it takes out is let go at rest, so it falls to the hole and not past it. Then the rest are let go for two
// frames and taken again by the next step's places, and go to them in what is left of `seconds`. What is kept
// is Shape Share, which the places are dealt out by: by Shape alone they would be kept for the fallen too, and stand empty
const KEPT = 0.88
const step = (name, n, seconds) => {
  mark('step:' + n)
  meanwhile(() => {
    to({ shape: n > 0 ? KEPT : 1 }, 0.3, 'linear')
    set({ shape: 0, shapeShare: KEPT ** n, shapeGather: 0.3, ...(name && { shapeA: places(name) }) })
    wait(2 / 60)
    set({ shape: 1 })
    to({ particleSize: 1.5 * KEPT ** (-0.25 * n), baseBrightness: 0.5 * KEPT ** (-0.4 * n) }, Math.max(0.5, seconds - 0.3))
    set({ shapeGather: 0.001 })
  })
}
const count = (text, from, to_) => at(from, () => {
  fact(text, to_ - from - 0.08)
  small('кубиков', to_ - from - 0.08)
})
shot('the cube is marked and seven parts go', () => {
  enter(-9, END)
  at(START, () => say('cut'))
  at(PARTS, () => step('cut', 0, 0.5))
  at(TAKE - 0.3, () => to({ blackHoleSize: 3.2 }, 0.6))
  at(TAKE + 0.2, () => step('whole1', 1, HEART - TAKE))
  until(LEFT)
})
shot('and the same with each that is left', () => {
  at(LEFT, () => say('left'))
  at(LEFT + 0.05, () => { fact('27 − 7 = *{20}', TWO - LEFT - 0.2); small('кубиков', TWO - LEFT - 0.2) })
  at(TWO, () => step('whole2', 2, 1.1))
  until(STEPS)
})
shot('four hundred, eight thousand', () => {
  at(STEPS, () => say('steps'))
  count('400', STEPS, THREE)
  at(THREE, () => step('whole3', 3, 0.7))
  count('8 000', THREE, FOUR)
  at(FOUR, () => step('whole4', 4, 0.7))
  count('160 000', FOUR, FIVE)
  at(FIVE, () => step(null, 5, 0.8))
  count('3 200 000', FIVE, END - 0.4)
  until(END)
})
