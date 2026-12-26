// Губка Менгера, clip 4 of films/sponge/sponge.json: what ten steps leave, and what they make. The matter left is packed
// solid, a cube of 4.97 % of the volume; then the walls are laid flat and the camera draws back until all of them are in the
// frame: 979 tiles, each as much as the whole first cube's faces. One ruler for both: every file is in sides of the cube.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/sponge/clips/04_ten.js out.jpg -
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input, speak */
const LINES = {
  ten: 'После десятого шага от куба остаётся меньше 5%.',
  flat: 'Зато поверхности стало больше в 979 раз.'
}

// ---- the film's kit: what a clip of films/sponge/sponge.json shares with the others ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: what the cube is made of is warm, its surface is cold, paint is gold
const INK = '#eef2f7'
const SOFT = '#b4c0d0'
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
// ---- end of the kit ----
const START = 0.25
const PACK = START + heard('ten', 'остаётся', 0.55) - 0.3
const FLAT = START + long('ten') + 0.7
const NUMBER = FLAT + heard('flat', '979', 0.55)
const END = FLAT + long('flat') + 1.4
// The frame's short side in sides of the cube, as a power of ten: the cube stands as in every clip, then all the tiles fit
const NEAR = Math.log10(1080 / (0.235 * 1920))
const FAR = Math.log10(122)
film({ size: 'vertical', fps: 60, seed: 3, warmup: 0, settings: { ...SPONGE, shapeMetres: 0, frameMetres: NEAR, shapeA: places('whole4'), shapeB: places('packed'), baseBrightness: 0.5 } })
shot('what is left, packed', () => {
  // The matter jumps to its places dark, so no stroke of the jump is drawn
  meanwhile(() => { set({ lightEnergy: 0 }); wait(2 / 60); set({ lightEnergy: SPONGE.lightEnergy }) })
  at(START, () => say('ten'))
  at(PACK, () => { mark('pack'); to({ shapeMorph: 1, baseBrightness: 0.3 }, 1.3) })
  at(PACK + 0.6, () => { fact('4,97 %', FLAT - PACK - 0.75); small('объёма', FLAT - PACK - 0.75) })
  until(FLAT - 0.1)
})
shot('all its walls, laid flat', () => {
  mark('flat')
  set({ shapeA: places('sheet') })
  meanwhile(() => to({ gradeTint: surface }, 1.5))
  at(FLAT, () => say('flat'))
  meanwhile(() => to({ cameraYaw: 0, cameraPitch: 0 }, NUMBER - FLAT + 0.6))
  meanwhile(() => to({ frameMetres: FAR, baseBrightness: 1.6 }, NUMBER - FLAT + 0.9))
  meanwhile(() => { to({ shapeMorph: 0 }, 1.8) })
  at(NUMBER, () => { fact('×979', END - NUMBER - 0.1, { color: SURFACE, plate: 'auto' }); small('клетка — вся поверхность первого куба', END - NUMBER - 0.1, { plate: 'auto' }) })
  until(END)
})
