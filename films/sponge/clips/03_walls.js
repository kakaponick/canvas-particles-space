// Губка Менгера, clip 3 of films/sponge/sponge.json: the same steps, the walls counted and not the matter. Every particle
// stays, and the light of the surface grows as its area does: 1.3, 2.2, 4.1, 8.6 times the cube's.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/sponge/clips/03_walls.js out.jpg -
/* global film, set, to, wait, shot, caption, mark, now, at, meanwhile, input, speak */
const LINES = {
  strange: 'Но тут происходит странное. Каждый вырез открывает новые стенки. В них дыры поменьше, а в дырах снова стенки.'
}

// ---- the film's kit: what a clip of films/sponge/sponge.json shares with the others ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// One colour for one thing in every clip: what the cube is made of is warm, its surface is cold, paint is gold
const INK = '#eef2f7'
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
// The share of the cube left after n steps, and how many times its surface has grown
const area = n => (2 * (20 / 9) ** n + 4 * (8 / 9) ** n) / 6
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
const NEW = START + heard('strange', 'открывает', 0.42)
const LESS = START + heard('strange', 'поменьше', 0.7)
const AGAIN = START + heard('strange', 'снова', 0.88)
const END = START + long('strange') + 0.5
const LIGHT = 0.16
film({ size: 'vertical', fps: 60, seed: 3, warmup: 0, settings: { ...SPONGE, gradeTint: surface, shapeA: places('whole1'), shapeB: places('whole2'), baseBrightness: LIGHT * area(1) } })
shot('new walls in every hole', () => {
  enter(-8, END)
  at(START, () => say('strange'))
  at(NEW, () => { mark('wall:2'); to({ shapeMorph: 1, baseBrightness: LIGHT * area(2) }, 0.9) })
  at(LESS, () => { mark('wall:3'); set({ shapeA: places('whole3') }); to({ shapeMorph: 0, baseBrightness: LIGHT * area(3) }, 0.8) })
  at(AGAIN, () => { mark('wall:4'); set({ shapeB: places('whole4') }); to({ shapeMorph: 1, baseBrightness: LIGHT * area(4) }, 0.8) })
  // After the clip before it has dissolved, its number with it
  at(0.45, () => caption('площадь *{×#{times:1}}', END - 0.85, { at: [0.5, 0.15], font: 'unbounded', size: 0.05, weight: 700, color: INK, accent: SURFACE, align: 'center', fade: 0.3,
    values: { times: s => [[NEW, 1, 2], [LESS, 2, 3], [AGAIN, 3, 4]].reduce((sum, [when, from, next]) => sum + (area(next) - area(from)) * Math.min(1, Math.max(0, (s + 0.45 - when) / 0.8)), area(1)) } }))
  until(END)
})
