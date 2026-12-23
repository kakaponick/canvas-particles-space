// A bent line: a sentence of type behind a black hole, with nothing else behind it.
// The image kept: a line of type passing behind a black hole: over the hole the line is lifted into an arc,
//   and under the shadow stands a second, small copy of the same words, turned over.
// The question: the sentence says light goes straight. What does a black hole do to the sentence?
// The turn: it shows the sentence twice: once pushed out round the hole, and once more close to the shadow,
//   mirrored, by the light that went round the other side.
// The climax: one letter exactly behind the hole, its two pictures joined in a ring round the shadow.
// The ending: the camera flies back, the line straightens and reads as it did: the light went straight both
//   times, and what was bent is the spacetime it crossed.
//
// Written blind (the operator's rule for this film): no frame was drawn and no check was run, and it was
// stopped on the operator's word before the last reading of keys, ranges and seconds was finished. Where each
// value comes from:
// - Seen drawn by the director on one 720p sheet: fieldEnabled and ringEnabled off, the camera straight on, starsBrightness 0.6,
//   title 1 with "Fades in", these words, titleDust 0, titleGlow 1.5.
// - Nature's value: lensingAbsorption 0 (knobs.md, "Nature and its stand-ins"; the presets Einstein Ring and
//   Curved Space set it with the field off).
// - Worked out by hand from the lens's law (traceSweep in src/lib/lens_trace.ts, the camera of
//   docs/scene/lens.md: focal length 960 px on this frame), then seen on the review's sheets: blackHoleSize
//   11, titleSize 0.6, the hole's path along blackHoleX. At Size 11% the camera stands 21 r_s off, the seen
//   shadow is 117 px and the Einstein ring 343 px on the 1080p frame.
// - Measured on a 1080p still of the line alone (the hole moved off it, bloom 0), by its lit columns: the
//   letters' places (X_LETTER). The blind guess put the O of "ПО" at 0.553, and it stands at 0.551.
// - Moved by the review (2026-12-13): the letter of the ring, from the O, whose own round shape and two thin
//   rings, one outside the Einstein ring and one inside, hid the lens's work, to the stem of the Т of "ИДЁТ",
//   whose middle is behind the hole and draws one joined ring; the line and the hole 32 px lower, the ring's
//   top off the frame's edge; the words name what the frame shows: the hole's point, and the second picture
//   under the hole, not under its shadow, which on this sky is the black round it (Stars 1.2 cut no disc in it).
// The title is narrower than the sheet's (0.6 of the width, the default, against 0.9): the lens pushes all it
// shows away from the hole, and a line as wide as the frame loses its ends past the frame's sides.
//   node .claude/skills/space-scene/scripts/space.mjs preview films/bent_line/bent_line.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/bent_line/bent_line.js films/bent_line/out/bent_line.mp4
/* global film, set, to, drive, wait, shot, caption, meanwhile */

// Black Hole Size is the camera's distance: 230.9 / size Schwarzschild radii on a 16:9 frame (cameraAt). Far,
// 770 r_s off, the ring is 50 px and the line all but straight (a 13 px rise over the hole); near, 21 r_s off
const FAR = 0.3
const NEAR = 11
// The line's height, a share of the frame's: titleOffset -0.05 of the short side above the middle. At -0.08
// the ring's top came within 37 px of the frame's edge, with 290 px of black under it
const LINE_Y = 0.45
// The hole under the line: 151 px below it, 0.46 of the ring's radius, so the line's first picture rises over
// the hole and its second hangs under the shadow, clear of the words
const HOLE_Y = 0.59
// The hole's way along the line, shares of the frame's width: under "ИДЁТ" as the camera flies in, where both
// ends of the line stay inside the frame (the nearer some 90 px from its side), then on to the letter
const X_START = 0.4
// The stem of the Т of "ИДЁТ", columns 886 to 899 of the 1920 (the head of this file): the hole stands behind
// its middle, 6 px from either edge, from the pass to the ring's end
const X_LETTER = 0.4648
const APPROACH = 10
const PASS = 10
const RISE = 6
const RING = 9
const RETREAT = 7

film({
  size: '1080p',
  fps: 60,
  seed: 12,
  warmup: 0,
  settings: {
    fieldEnabled: false,
    // The line and the hole lie on one line of sight: the camera straight on, and no hand to sway it
    cameraYaw: 0,
    cameraPitch: 0,
    cameraFloat: 0,
    ringEnabled: false,
    lensingAbsorption: 0,
    starsBrightness: 0.6,
    blackHoleSize: FAR,
    blackHoleX: X_START,
    blackHoleY: HOLE_Y,
    title: 1,
    titleEntrance: 'Fades in',
    titleText: 'СВЕТ ИДЁТ ПО ПРЯМОЙ',
    titleSize: 0.6,
    titleOffset: -0.05,
    titleDust: 0,
    titleGlow: 1.5,
    // The lens magnifies the letters several times over, and with them a fringe of red and blue and the
    // title's own halo, which it draws out along the arc into a grey band from letter to letter: both off, and
    // the glow is the camera's, laid over the finished frame (knobs/bloom.md: 1 glows softly)
    titleFringe: 0,
    titleHalo: 0,
    bloom: 1
  }
})
set({ fade: 1 })

const smooth = u => u * u * (3 - 2 * u)
// The size along a flight between two distances: even in its logarithm, easing out of the start and into the
// stop (films/ray_closer)
const sizeAlong = (share, from, to) => {
  const u = Math.min(Math.max(share, 0), 1)
  if (u <= 0) return from
  if (u >= 1) return to
  return from * Math.pow(to / from, smooth(u))
}
// What the frame shows, in one line at the bottom, in a text face and a cooler white than the title's: the
// title's own type is the subject. The lowest the second picture comes is some 40 px above these words (29 s)
const says = (words, seconds) => caption(words, seconds, { at: 'bottom', font: 'noto', size: 0.034, color: '#c9d4e6' })

// 0 to 8 s. The sentence alone: the hole is in the frame, 3 px across, under the word "ИДЁТ"
shot('the line', () => {
  to({ fade: 0 }, 2)
  wait(1)
  says('Точка под словом «ИДЁТ» — чёрная дыра. Строка стоит далеко за ней', 4.5)
  wait(5)
})

// 8 to 20 s. The camera flies in: the rise over the hole swells into an arc and the second picture comes out
// from under the shadow
shot('closer', () => {
  meanwhile(() => {
    wait(0.5)
    says('Камера летит к дыре', 4)
  })
  drive({ blackHoleSize: s => sizeAlong(s / APPROACH, FAR, NEAR) }, APPROACH)
  wait(2)
})

// 20 to 33.5 s. The turn: the hole passes under the line the way it is read, from "Д" to the Т, the arc going
// with it along the first picture and the mirrored letters running the other way through the second
shot('twice', () => {
  meanwhile(() => {
    wait(0.5)
    says('Строка видна дважды: дугой над дырой и зеркально под дырой', 6)
  })
  meanwhile(() => {
    wait(7)
    says('Зеркальную рисует свет, обогнувший дыру с другой стороны', 6)
  })
  to({ blackHoleX: X_LETTER }, PASS)
  wait(3.5)
})

// 33.5 to 39.5 s. The quiet before: the hole rises onto the line, the arc closes round it from above and the
// second picture from below. No words
shot('onto the line', () => {
  to({ blackHoleY: LINE_Y }, RISE)
})

// 39.5 to 48.5 s. The climax: a letter exactly behind the hole, both its pictures one ring round a shadow of
// 115 px, from y 118 to 835 px; its neighbours tall arcs outside the ring and mirrored inside it
shot('the ring', () => {
  meanwhile(() => {
    wait(3)
    says('Буква точно за дырой видна кольцом', 5)
  })
  wait(RING)
})

// 48.5 to 60 s. The camera flies back and the hole sinks under the line again: the ring opens, the arc
// settles, the sentence stands as it did
shot('straight again', () => {
  meanwhile(() => { to({ blackHoleY: HOLE_Y }, RETREAT) })
  meanwhile(() => {
    wait(2.5)
    says('Свет оба раза шёл прямо.\nИскривлено пространство-время.', 7)
  })
  drive({ blackHoleSize: s => sizeAlong(s / RETREAT, NEAR, FAR) }, RETREAT)
  wait(2.5)
  to({ fade: 1 }, 2)
})
