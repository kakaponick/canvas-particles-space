// Клубок. Одна звезда наматывает клубок вокруг вращающейся чёрной дыры.
//
// The image the viewer keeps: one star's long trace wound into a ball of thread round a black hole.
// The question: a star circles a black hole on a tipped orbit; does the orbit stay where it is?
// The turn: round a hole that does not spin it does, every loop in one plane; spin the hole, and the plane
//   is carried round the spin's axis.
// The climax: the trace closed into a woven shell, seen down the spin's axis, the hole in its eye.
// The ending: the thread goes out, oldest first, and one star with a short tail is left circling; the title
//   on black names the effect.
//
// Written blind (the operator's rule for this film), every number below from its source; then drawn and checked
// (13.12.2026): the pace, the roll's sign and the axis's mark held; the mark was shortened off the captions, and
// one review's findings taken (the edge held through the spin-up, Trail 40, a faint ring following the spin,
// the approach a move, the star alone at the end).
//
// What is nature's here (knobs.md, "Nature and its stand-ins"): the preset Schwarzschild, every knob at
// nature's value, so the star moves by Kerr's law at Frame Drag 1, Drag Falloff 0, Orbit Speed 1 and Far
// Clock 1, and its light is shifted at Redshift 1, Doppler 1, Beaming 4; the ring's bright side follows the
// spin as seen (Follow Spin 1). What is the film's own: the hole spun up from 0 to 0.998 in seven seconds (said
// on screen: "Раскручиваем дыру"); Doppler Tint, a look; and the ring's faint light, Base Light 0.15 where the
// scene's default glow is 0.8: nothing falls in, so nature's ring holds only the light of the sky it bends, and
// at Zoom 4.4 the sky is a few points that outline no shadow (a sweep of Stars per Cell 1 to 4 and Brightness 1.5
// to 5, 13.12.2026), so the faint ring stands in for it to show where the hole is.
//
// The tilt is set by the spin, not by Inclination. A star is born in the equator tipped by a share of
// Inclination drawn from the scene's one seed (spawnOrbiter: tipDraw * inclination), which no reading tells.
// So the star is born at Spin 0 with Inclination 0, in the plane that faces the camera at rest (the
// equator's x and y, scene.ts), its angular momentum along +z, away from that camera; and the spin, which
// scene.ts lays as -chi (sin T sin A, sin T cos A, cos T) for Spin Tilt T and Spin Axis A, stands at T = 120,
// A = 0: (0, -0.866, 0.5) chi, 60 degrees from the star's angular momentum, the star going round with it.
//
// The pace, worked out from the law's text (docs/scene/orbiting_stars.md, "The spin";
// scripts/laws/kerr_matter.mjs, "The node of a tilted orbit turns..."; units.ts):
// - One r_s / c is Size / 311.77 s of film (LIGHT_SPEED 1.2 short sides a second, the shadow 2.598 r_s): at
//   Size 2, 155.9 r_s / c a second, 2.6 a 60 Hz frame, inside the stars' finest step (24 of 0.12).
// - Born (Orbit Size 2.5, Eccentricity 0.35): a = 6.50 r_s, turning points 4.22 and 8.77 r_s, a turn of
//   about a second, its long axis turning some 165 degrees a pass (Schwarzschild's, by the elliptic integral).
// - Spun up slowly, the star keeps its angular momentum and its radial action while the spin's push,
//   2 J L_z / r^3, takes a quarter off relativity's term in its potential: the orbit widens to about 4.84 and
//   9.56 r_s (a = 7.2, e = 0.33). An estimate to first order in the spin.
// - Its node then turns at chi / (2 a^3 (1 - e^2)^1.5) = 1.59e-3 radians for each r_s / c, less the
//   quadrupole's 1.3e-4 to 1.7e-4: 12.8 degrees a second of film, a whole turn of the plane in 28 s, 25
//   loops to a turn. From second 14 to 58.5: about 45 degrees while the hole spins up, then 480: 1.46 turns.
//   A shell closes at one whole turn; the film holds if the pace is a fifth slower (437 degrees).
// - Read off a tracer looking down the axis, Trail 4, the film's spin-up (13.12.2026): the ellipse the plane
//   draws there, its long axis the line of nodes, stood at 0 degrees at 13.9 s, 70 at 24 s and 420 at 50.9 s,
//   12.5 degrees a second at full spin (12.8 reckoned): some 500 degrees, 1.4 turns, by second 58.5.
//
// The camera circles the spin's axis and holds it upright: its place is a longitude and a latitude about
// that axis, turned into Orbit Angle, Elevation and Roll by the pose's own arithmetic (camera_pose.ts).
//   node .claude/skills/space-scene/scripts/space.mjs preview films/yarn/yarn.js out.jpg
//   node .claude/skills/space-scene/scripts/space.mjs render films/yarn/yarn.js films/yarn/out/yarn.mp4
/* global film, set, to, drive, wait, shot, caption, meanwhile */

const RAD = Math.PI / 180
// Degrees between the star's orbit and the spinning hole's equator
const TILT = 60
const SIN = Math.sin(TILT * RAD)
const COS = Math.cos(TILT * RAD)

film({
  size: '1080p', fps: 60, seed: 7, preset: 'Schwarzschild', warmup: 2,
  settings: {
    // The thread alone: no field. Size 2 runs the stars' clock four times as fast as the default
    // (knobs/orbiting-stars.md; films/sgr_a's size)
    threeD: true, fieldEnabled: false, blackHoleSize: 2,
    // The spin's axis, 60 degrees from the star's angular momentum (the head of this file)
    blackHoleSpin: 0, spinTilt: 180 - TILT, spinAxis: 0,
    // One star, born in one plane. Trail 6 keeps four loops of the still hole's rosette; Star Size 0.5 is a
    // stroke 2.2 px wide at the zoom of 4.4 (the orbit program widens it by the zoom)
    orbitCount: 1, orbitSize: 2.5, orbitEccentricity: 0.35, orbitSizeSpread: 0, orbitEccentricitySpread: 0,
    orbitInclination: 0, orbitRetrograde: 0, orbitTrail: 6, orbitStarSize: 0.5,
    // The star's own light: the second colour of the default palette, a warm white. One colour, so the seed
    // draws no other; under Doppler Tint it turns toward the ring's pale blue coming and its orange going
    colorPalette: [{ r: 255, g: 222, b: 190, enabled: true, percent: 100 }],
    // A dim sky, so the camera's circle reads (films/rosette, films/tiles)
    starsBrightness: 1.5,
    // A faint ring, the film's own (the head of this file), its bright side the spin's as seen, raised with it
    ringBase: 0.15, ringDoppler: 0, ringSpinFollow: 1,
    // The camera's roll is the film's own, so it leans into no turn. Zoom 4.4 is the lens, held: the approach
    // is a move. The camera stands half the frame's long side over the shadow's radius away, 44.4 radii at
    // Size 2 (knobs/three-d.md), so a move in of m radii magnifies the hole by 44.4 / (44.4 - m). Pan Y lifts
    // the hole half a radius, so the axis's foot ends some 60 px over the bottom words (a still at 25.5 s)
    cameraFloat: 0.2, cameraBank: 0, cameraZoom: 4.4, cameraMoveIn: -5.6, cameraY: -0.5,
    // The scene's own mark of the axis, brought in with the spin: the Bent Light preset's dash, width, arc
    // and head, the arrow set above the ball's cap while the camera stands in the equator
    spinAxisLine: 0, spinAxisLength: 4, spinAxisDash: 0.2, spinAxisWidth: 1.7, spinAxisTurn: 0.6, spinAxisTurnAt: 3.85,
    spinAxisTurnArc: 0.89, spinAxisHead: 10,
    // Grain against bands on black (FILM_GUIDE, "Grain against bands")
    filmGrain: 0.04
  }
})

// The camera's place about the spin's axis: `alpha` its longitude round the axis, 0 where it looks square at
// the star's first plane from the axis's foot side, growing against the way the plane is carried; `beta` its
// latitude above the hole's equator. The film opens at (0, -30), face on to the star's plane; (-81, 0) sees
// that plane 8 degrees off its edge, held there through the spin-up so the loops are seen leaving the plane
// while the old ones stay a line; then it circles, rises, and (100, 78) looks down the axis
const smooth = u => {
  const v = Math.min(Math.max(u, 0), 1)
  return v * v * (3 - 2 * v)
}
const alphaAt = t => -81 * smooth((t - 6) / 7.5) + 181 * smooth((t - 23) / 28) + 14 * smooth((t - 50.5) / 15)
const betaAt = t => -30 + 30 * smooth((t - 6) / 7.5) + 22 * smooth((t - 24) / 20) + 56 * smooth((t - 47) / 9)

// Orbit Angle, Elevation and Roll for that place. The scene's axes are x right, y down, z away; the spin's
// axis is (0, -SIN, COS). The camera looks along (cos p sin y, sin p, cos p cos y) (cameraTurn's third row),
// and the axis falls on its picture COS sin y to the left and SIN cos p + COS sin p cos y up, so a roll of
// minus that lean stands it upright (a positive roll turns the picture anticlockwise)
const poseAt = t => {
  const a = alphaAt(t) * RAD
  const b = betaAt(t) * RAD
  const lookX = Math.cos(b) * Math.sin(a)
  const lookY = Math.cos(b) * Math.cos(a) * COS + Math.sin(b) * SIN
  const lookZ = Math.cos(b) * Math.cos(a) * SIN - Math.sin(b) * COS
  const pitch = Math.asin(Math.min(Math.max(lookY, -1), 1))
  const yaw = Math.atan2(lookX, lookZ)
  const lean = Math.atan2(COS * Math.sin(yaw), SIN * Math.cos(pitch) + COS * Math.sin(pitch) * Math.cos(yaw))
  return { yaw: yaw / RAD, pitch: pitch / RAD, roll: -lean / RAD }
}

const note = { at: 'bottom', font: 'noto', size: 0.032, plate: 0.5 }
const fact = { at: [0.95, 0.08], anchor: 'right', font: 'noto', size: 0.026, color: '#c9d4e6' }

set({ fade: 1 })

// One path of the camera under the whole film, to where the picture has faded
meanwhile(() => {
  drive({
    cameraYaw: t => poseAt(t).yaw,
    cameraPitch: t => poseAt(t).pitch,
    cameraRoll: t => poseAt(t).roll
  }, 67.5)
})

// The approach, as magnifications of Zoom 4.4: 1.13 times nearer in the opening, to 1 while words stand at
// the bottom, 1.09 as the ball grows, 1.18 for the climax, 1.045 for the last star
meanwhile(() => {
  to({ cameraMoveIn: 0 }, 7)
  wait(22)
  to({ cameraMoveIn: 3.66 }, 12)
  wait(9.5)
  to({ cameraMoveIn: 6.77 }, 8)
  to({ cameraMoveIn: 1.9 }, 7)
})

// The hole set back in the middle of the frame while no words stand under it, from the climax to the last line
meanwhile(() => {
  wait(50.5)
  to({ cameraY: 0 }, 2.5)
  wait(5.5)
  to({ cameraY: -0.5 }, 1.5)
})

// 0 to 7 s. Face on: a star loops round a hole, its trace a rosette a few loops long
shot('orbit', () => {
  meanwhile(() => { to({ fade: 0 }, 1.5) })
  wait(1.2)
  caption('Звезда обращается вокруг чёрной дыры.\nОстанется ли её орбита на месте?', 5.5, note)
  wait(5.8)
})

// 7 to 14 s. The camera swings to the plane's edge: the rosette is flat
shot('one plane', () => {
  wait(1.2)
  caption('Дыра не вращается: орбита поворачивается,\nно все её витки лежат в одной плоскости', 5.5, note)
  wait(5.8)
})

// 14 to 21.5 s. The turn: the camera holds at the plane's edge, the hole spins up, its ring takes its bright
// side, the axis is drawn, and new loops leave the flat rosette's line. From here the trace keeps 40 s: the
// newest loops brightest, so the plane they lie in reads against the older ones, and a loop a whole turn of
// the plane old keeps 30% of its light
shot('the spin', () => {
  set({ orbitTrail: 40 })
  meanwhile(() => { to({ blackHoleSpin: 0.998, ringDoppler: 0.9 }, 7) })
  meanwhile(() => {
    wait(0.3)
    to({ spinAxisLine: 0.85 }, 1.5)
  })
  wait(0.3)
  caption('вращение дыры: #{blackHoleSpin:3,} от предела', 14.5, fact)
  wait(0.3)
  caption('Раскручиваем дыру —\nи витки выходят из плоскости', 6.4, note)
  wait(6.9)
})

// 21.5 to 50.5 s. The camera circles the axis while the plane is carried round it; one line, then none. The
// axis's mark goes once the camera starts to rise, before its arrow sinks into the ball's top
shot('winding', () => {
  meanwhile(() => {
    wait(8.5)
    to({ spinAxisLine: 0 }, 3)
  })
  wait(0.8)
  caption('Плоскость орбиты поворачивается\nвокруг оси вращения дыры', 6.5, note)
  wait(28.2)
})

// 50.5 to 58.5 s. The climax, without a word: the camera rises over the ball and looks down the axis
shot('the ball', () => {
  wait(8)
})

// 58.5 to 67.5 s. Trail 5 takes a fifth of every thread's light a second: the old thread is out within 5 s.
// Then the tail shortens to half a loop and widens, and the one star goes on circling before the fade
shot('one star', () => {
  set({ orbitTrail: 5 })
  meanwhile(() => {
    wait(4)
    to({ orbitTrail: 0.5, orbitStarSize: 1 }, 1)
  })
  wait(1.5)
  caption('Весь клубок — след одной звезды', 4.5, note)
  wait(5.5)
  to({ fade: 1 }, 2)
})

// 67.5 to 70.5 s. On black
shot('title', () => {
  wait(0.2)
  caption('КЛУБОК', 2.8, { at: 'center', font: 'unbounded', weight: 700, size: 0.07, color: '#ffdebe' })
  caption('эффект Лензе — Тирринга', 2.8, { at: [0.5, 0.6], font: 'noto', size: 0.03, color: '#c9d4e6' })
  wait(2.8)
})
