// Переход в 4D, clip 3 of films/meditation_4d/meditation_4d.json: what attention is not for. The ring, your
// attention, melts into the banknote clip 2 offered and turns to face the viewer; a drain opens under it, and on
// "водопада" the note is let go and pours into it, while the line itself, standing where the subtitles stand,
// falls up into the same throat: the hole takes the thought-form and its words. The waterfall is not drawn: it
// falls.
// The image kept: a banknote of light emptying into a black funnel, its own words sucked in from below.
// The question: what is meditation's attention on, if not on these?
// The turn: the attention itself becomes the thought-form; the thought is let go, and the hole takes it.
// The climax: the fall, every particle lit by the speed it gathers, the photon ring lit by what it swallows.
// The ending: the drain closes as the reel dissolves into clip 4's breath.
//   node .claude/skills/space-scene/scripts/plan.mjs films/meditation_4d/clips/03_not.js
/* global film, to, wait, title, mark, now, at, meanwhile, input */
const LINES = {
  not: 'Не на денежную купюру и не на звуки водопада,'
}

// ---- the film's kit: the same text in every clip of films/meditation_4d/meditation_4d.json ----
const lines = input.lines ?? {}
const cues = input.cues ?? {}
// The colours: the ink, a quieter ink, and the warm gold of "you"
const INK = '#eef2ff'
const SOFT = '#9fb0c4'
const GOLD = '#ffc46b'
// The field's colour in every clip: starlight, white with a little blue
const PALE = [{ r: 232, g: 238, b: 252, enabled: true, percent: 80 }, { r: 190, g: 214, b: 255, enabled: true, percent: 20 }]
// Until the voice has spoken a line it takes what its words would at 125 a minute, the author's calm pace
const long = name => lines[name] ?? +(LINES[name].split(/\s+/).length * 60 / 125).toFixed(1)
// Marks where a line starts, which is where the voice is laid and its subtitles shown, and tells its length
const say = name => { mark('say:' + name); return long(name) }
// The second of a line a word falls at: heard in the voice, or this share of the line until it is spoken
const heard = (name, word, share) => cues[name]?.[word] ?? +(long(name) * share).toFixed(2)
// The second a word of a line is said at, as the voice's own words give it, or this share of the line
const spokenAt = (name, word, share) => {
  const found = (input.words?.[name] ?? []).find(each => each[0].toLowerCase().replace(/[^a-zа-яё-]/g, '') === word)
  return found ? found[1] : +(long(name) * share).toFixed(2)
}
const until = second => wait(Math.max(0, second - now()))
// A breath between two lines
const GAP = 0.7
// The field in every clip: no flight (Base Speed 0, Scale Flight 0) and no pull, so it stands still and dark
// until a shape moves it, and a particle is lit only while something moves it; all of it goes to the shape.
// The 3D camera is held still in the hand (no float, no bank): "you" is drawn over the frame, and a sway or a
// lean would turn the picture under it. The forms stand in space (Face Camera 0), so a turn shows them as bodies
const FIELD = {
  baseSpeed: 0,
  scaleFlight: 0,
  gravityStrength: 0,
  horizonScale: 0,
  lensingEnabled: false,
  ringEnabled: false,
  blackHoleSize: 0,
  numParticles: 24000,
  trailIntensity: 0.1,
  baseBrightness: 3,
  colorPalette: PALE,
  shapeShare: 1,
  shapeStirRate: 2.5,
  cameraFloat: 0,
  cameraBank: 0,
  shapeFace: 0
}
// The drain, the reel's only hole, opened once (clip 3) to take a thought and its words: its shadow drawn round
// by its photon ring's own glow on black; no lens (it would mirror the frame's edge and bend the forms), no
// swirl (in 3D a turning particle orbits instead of falling), no Doppler (the fall is a picture, not a body
// near the speed of light)
const DRAIN = { horizonScale: 1, ringEnabled: true, ringBase: 0.8, ringGlow: 0.35, ringDoppler: 0, orbitalStrength: 0, particleDoppler: 0 }
// The two states: the ring round "you", a band whose inner edge is 0.8 of its outer, and the doorway, an arch
// open at the foot
const RING = 'path:M0 50 A50 50 0 1 1 100 50 A50 50 0 1 1 0 50 Z M10 50 A40 40 0 1 0 90 50 A40 40 0 1 0 10 50 Z'
const DOOR = 'path:M0 100 V30 A30 30 0 0 1 60 30 V100 Z M52 100 V30 A22 22 0 0 0 8 30 V100 Z'
// The banknote, the author's own example of an offer from outside: a frame, an oval medallion and a mark in two
// corners, in a square box as the ring's (two specks above and below it), so the two share one size and the
// note stands inside the ring with its medallion on "you"
const NOTE = 'path:M0 0 H220 V100 H0 Z M10 10 V90 H210 V10 Z M110 22 A28 28 0 0 1 110 78 A28 28 0 0 1 110 22 Z ' +
  'M27 30 A8 8 0 1 1 43 30 A8 8 0 1 1 27 30 Z M177 70 A8 8 0 1 1 193 70 A8 8 0 1 1 177 70 Z ' +
  'M110 -60 h1 v1 h-1 Z M110 159 h1 v1 h-1 Z'
// "You": a gold point, the one thing of the reel no particle draws, over whatever stands at its place. Shapes
// lie over the fade, so it fades with the picture by its own opacity (with no seconds it lasts the shot it is
// in; an opacity is a function of its own seconds). A form round it stays round it while the camera only turns
// about the vertical through it (pitch 0), or while it stands at the camera's pivot, the frame's middle
const you = (center, seconds, opacity) => draw({ kind: 'circle', center, radius: 0.008, fill: GOLD, color: GOLD, glow: 0.02, fade: 0, ...(opacity ? { opacity: 'o', values: { o: opacity } } : {}) }, seconds)
// A chapter's card on black: its number in gold over its name
const card = (number, name, seconds) => {
  caption(`*{${number}}`, seconds, { at: [0.5, 0.4], size: 0.07, font: 'unbounded', accent: GOLD, fade: 0.4 })
  caption(name, seconds, { at: [0.5, 0.5], size: 0.06, font: 'unbounded', color: INK, fade: 0.4, width: 0.74 })
}
const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi)
const smooth = u => {
  const c = clamp(u, 0, 1)
  return c * c * (3 - 2 * c)
}
// ---- end of the kit ----

// The ring stands where clip 2 left it, so the dissolve from it is one picture
const CY = 0.42

film({
  size: 'vertical',
  fps: 30,
  seed: 9,
  warmup: 4,
  calm: true,
  // The clip's one line is the thought the hole takes, so it is drawn as words of the scene's own (the title
  // below) that fall into the drain, not as a subtitle, which the scene cannot move
  subtitles: false,
  settings: {
    ...FIELD,
    ...DRAIN,
    // The camera where clip 2 ends, still for the whole clip: the motion here is the fall
    cameraYaw: 52,
    cameraPitch: 0,
    // No "you" here: attention has gone to the banknote. The drain, shut until the note is let go, stands under
    // it, between the note and its words. Its pull is the same at every distance (Pull Falloff 0), so a let-go
    // particle falls as by weight; inertia 0.92 keeps the speed it gains up to 15 px a 60th of a second (at
    // 0.97 the fall neared the scene's speed of light and the Doppler factor dimmed it out, brown). The reach
    // covers the note, about 20 of the drain's radii, and not the far end of the field, so a particle the
    // horizon takes is made anew there and stands dark instead of raining back out of the depth. What it takes
    // lights its photon ring
    blackHoleY: 0.56,
    gravityInertia: 0.92,
    gravityFalloff: 0,
    gravityReach: 24,
    ringFeed: 1.5,
    ringAfterglow: 0.8,
    // The grain of one swirl, as clip 2 leaves its ring, so the dissolve between the two is one picture
    shapeStirSpread: 0,
    shapeStirRateSpread: 0,
    shapeStirClockwise: 1,
    shape: 1,
    shapeA: RING,
    shapeB: NOTE,
    shapeY: CY,
    shapeSize: 0.3,
    shapeShuffle: 0,
    shapeStagger: 0.4,
    shapeGather: 0.6,
    shapeBounce: 0
  }
})

wait(0.4)
const start = now()
const spoken = say('not')
// The line, where the other clips' subtitles stand (a share of the short side below the middle), in the
// scene's title face: it comes up at once and stands while it is said; on "водопада" it crumbles and falls into
// the drain above it, its near end first, while the note pours in from above
const T_FALL = start + spokenAt('not', 'водопада', 0.73)
title('не на денежную купюру\nи не на звуки водопада', {
  uppercase: false,
  params: {
    titleEntrance: 'Fades in', titleInAt: 0, titleInDuration: 0.25,
    titleExit: 'Falls into the black hole', dissolveAt: T_FALL - start, dissolveDuration: 1.2,
    // As legible as the subtitles it stands in for: solid letters (no dust texture), as wide as their lines
    titleOffset: 0.3, titleSize: 0.7, titleWeight: 600, titleTracking: 0, colorTitle: INK, titleDust: 0,
    titleGlow: 1.5, titleHalo: 0.3, titleFlash: 0, titleFringe: 0, titlePush: 0,
    titleGrain: 1, titleTidal: 2, titleOrder: 1, titleDrift: 1200, titleSwirl: 0, titleHeat: 0.8
  }
})
// The ring melts into the banknote as "денежную купюру" is said, its medallion where "you" was, and turns to
// face the viewer: the thought takes the attention over
at(start + spokenAt('not', 'денежную', 0.06) - 0.1, () => { to({ shapeMorph: 1, shapeY: 0.36, shapeSize: 0.37, shapeFace: 1 }, 0.7) })
// The drain opens under it in the held second before the fall
at(start + spokenAt('not', 'и', 0.42), () => { to({ blackHoleSize: 3.5 }, 0.5) })
// and on "звуки водопада" the note is let go, particle by particle, and falls into it
at(start + spokenAt('not', 'звуки', 0.6), () => {
  meanwhile(() => { to({ gravityStrength: 2 }, 0.3) })
  meanwhile(() => { to({ shape: 0 }, 1.2, 'linear') })
})
// The gulp: the drain swells a little as the bulk of the note and its words go in (a spring overshoots and
// settles), then closes; the two moves of its size follow each other
at(start + 3.4, () => { to({ blackHoleSize: 4 }, 0.4, 'spring') })
at(start + 4.2, () => { to({ blackHoleSize: 0, gravityStrength: 0 }, 0.8) })
until(start + spoken + 1.6)
