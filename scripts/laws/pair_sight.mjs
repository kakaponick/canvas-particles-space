// How a pair of black holes is seen (src/lib/pair_sight.ts, layHolesSeen of camera_pose.ts): each hole where its light left
// it and where the other's rays show it, and the matter, the gas and the stars beside it with it. pair.mjs holds the pair's
// orbit, rays.mjs one hole's images.
//
// Units: CSS pixels at the focal length, a 1080p frame; the scene's own where a law says so.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table as glslTable } from '../mirrors/glsl_run.mjs'
import { closingSeen, compositeReads, edgeOff, lastRays, pairSeen, sceneBefore, skyOff } from './pair_direct.mjs'
import { AT_REST, frameOf, sceneOf } from './stand_in.mjs'

// The default pair before a camera straight on and still, nothing beside it drawn
const PAIR = { ...AT_REST, fieldEnabled: false, companionWaves: 0, companionSize: 1 }
// Its orbit seen from the edge, the holes at `phase` degrees round it
const edgeOn = phase => ({ companionTilt: 90, companionPhase: phase })

const num = v => Number(v).toExponential(12)
const vec = v => `vec${v.length}(${Array.from(v, num).join(', ')})`
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const sum = (a, b, by = 1) => a.map((x, i) => x + by * b[i])
const unit = v => v.map(x => x / Math.hypot(...v))

export default function pairSight ({ law }, m) {
  const { SHADOW_RADII } = m.units
  const { rayImageTable, RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, RAY_IMAGE_CHANNELS } = m.ray_image

  // The step's and the lines' images of a place (behind_glsl.ts), their own text
  let read = null
  const texts = () => read ??= {
    images: readGlsl(cutFunction(m.webgl_shaders.BEHIND_GLSL, 'besideMoved', ['imageShift', 'imageGain', 'ownSpace', 'fromHole', 'imageAway']).text,
      { ...CARD, uniforms: { u_rayImage: glslTable(RAY_IMAGE_SIDE, RAY_IMAGE_ROWS, rayImageTable(), { channels: RAY_IMAGE_CHANNELS }) } })
  }

  // How far apart, pixels of its shadow's plane, the composite, which reads that plane by the ray followed round both holes
  // (pair_rays_pass.ts), draws the place at each horizon and the step the matter that stands there: a ring of the horizon
  // round the limb, both images of each
  // (`before`: so many r_s / c short of the pair's merger, not three frames in)
  function apart (settings, before = null) {
    const { images } = texts()
    const calls = []
    const all = { ...PAIR, ...settings }
    const { scene, input } = before === null ? sceneOf(m, all, { calls, phases: false }) : sceneBefore(m, all, before, { calls })
    if (before === null) for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    const { step, composite } = scene.frame
    const outlines = [composite.shadowShape?.table, composite.companionShape?.table]
    const reads = compositeReads(m, lastRays(calls), 1920, 1080, undefined, outlines.every(Boolean) ? outlines : null)
    const eye = [step.vanishX, step.vanishY, step.focal]
    const holes = [[step.holeX, step.holeY, step.holeSeen, step.holeFront], [step.companionX, step.companionY, step.companionSeen, step.companionFront]]
    const bents = [[step.bentMiddle, step.bentLevel, step.bentSlope, step.bentCurve], [step.companionBentMiddle, step.companionBentLevel, step.companionBentSlope, step.companionBentCurve]]
    const rooms = [step.bentRoom, step.companionBentRoom]
    const looks = new Float64Array(9)
    const lone = new Float64Array(9)
    let most = 0
    let farthest = 0
    let mean = 0
    for (const which of [0, 1]) {
      const own = holes[which]
      const other = holes[1 - which]
      const sums = [0, 0, 0, 0]
      const centre = [(own[0] - eye[0]) * own[3] / eye[2], (own[1] - eye[1]) * own[3] / eye[2], own[3]]
      m.camera_pose.holeFrame(own[0] - eye[0], own[1] - eye[1], eye[2], looks)
      lone.set(looks)
      // Just outside the horizon, r_s from the middle, square to the line to the hole
      const r = 1.0001 * Math.hypot(...centre) * (which === 0 ? composite.traceU : composite.companionTraceU)
      for (let k = 0; k < 8; k++) {
        const turn = (k + 0.5) * Math.PI / 4
        const p = centre.map((c, i) => c + r * (Math.cos(turn) * looks[3 + i] + Math.sin(turn) * looks[6 + i]))
        const at = [eye[0] + eye[2] * p[0] / p[2], eye[1] + eye[2] * p[1] / p[2]]
        for (const image of [false, true]) {
          // The matter's image by its own hole alone, then with the other's rays past it, as the stroke takes them
          const [ax, ay, px, py] = images({}, `imagePaired = 1.0; float seed = 0.0; float stretch = 0.0; vec3 leaving = vec3(0.0); vec4 own = ${vec(own)}; vec4 beside = ${vec(other)}; vec3 eye = ${vec(eye)}; ` +
            `vec2 at = ${vec(at)}; float away = ${num(p[2])}; vec2 alone = imageShift(at, away, own, eye, vec2(0.0), ${image}, seed, false, stretch, leaving); seed = 0.0; ` +
            (image
              ? `vec2 map; vec2 past = besideMoved(at + alone, beside, eye, ${vec(bents[which])}, ${num(rooms[which])}, map);`
              : 'vec2 by = ownSpace(fromHole(at, away, own, eye).xyz, own, beside, eye) * alone; ' +
                'vec2 past = imageShift(at + by, imageAway(at, by, away, own, eye), beside, eye, vec2(0.0), false, seed, false, stretch, leaving);'),
          ['at.x + alone.x', 'at.y + alone.y', 'at.x + alone.x + past.x', 'at.y + alone.y + past.y'])
          // The place the composite reads there, against where the hole alone shows the matter
          const [x, y] = reads.placed(px, py).slice(2 * which, 2 * which + 2)
          const way = [ax - eye[0], ay - eye[1], eye[2]]
          const [ahead, right, down] = [0, 1, 2].map(row => dot(way, lone.subarray(3 * row, 3 * row + 3)))
          const [lx, ly] = [eye[2] * right / ahead, eye[2] * down / ahead]
          sums[image ? 2 : 0] += (x - lx) / 8
          sums[image ? 3 : 1] += (y - ly) / 8
          most = Math.max(most, Math.hypot(x - lx, y - ly))
          farthest = Math.max(farthest, Math.hypot(px - ax, py - ay))
        }
      }
      mean = Math.max(mean, Math.hypot(sums[0], sums[1]), Math.hypot(sums[2], sums[3]))
    }
    return { most, mean, farthest }
  }

  // The pairs that close: the Merger preset's, from near enough its end, and two equal holes at Inspiral 1 and 30
  const BARE = { ...AT_REST, fieldEnabled: false, companionWaves: 0, gridSheet: 0 }
  const CLOSING = [
    ['the Merger preset', { ...BARE, cameraPitch: -55, blackHoleSize: 6, companionSize: 0.8, companionDistance: 2.5, companionInspiral: 2 }],
    ['two equal holes, Inspiral 1', { ...BARE, companionSize: 1, companionDistance: 2.2, companionInspiral: 1 }],
    ['two equal holes, Inspiral 30', { ...BARE, companionSize: 1, companionDistance: 3.6, companionInspiral: 30 }]
  ]
  const half = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
  // (the last moments at Inspiral 30 are left out: the news the rays leave out moves their light by a tenth of the frame)
  const MOMENTS = CLOSING.flatMap(([name, settings], k) => (k < 2 ? [12, 6, 3, 1.5] : [12, 6]).map(before => [name, settings, before]))
  law('The light round a pair that closes is the light of its own clock to the end: where the composite shows the sky, against light followed through the pair as its clock closes it and merges it, 12, 6, 3 and 1.5 r_s / c before the merger, within a pixel and what the merger\'s news, which the rays leave out, moves that light by', MOMENTS, (t, [name, settings, before]) => {
    const seen = closingSeen(m, settings, before)
    const { moved, one, doubt, points } = skyOff(seen, seen.clocked, 270, seen.fallen)
    const where = `${name}, ${before} r_s / c before`
    t.within(`${where}: the merger's moment by the clock, r_s / c`, seen.left, before, 0.01)
    t.below(`${where}: points of ${points} dark in one of the two alone`, one, 1)
    t.below(`${where}: pixels off on the median`, half(moved), 1 + half(doubt))
  })

  // (what pair_late.ts says it leaves where the two touch: 18 px. Past it: two equal holes at Inspiral 1 53 px from 6 r_s / c
  // before on, at Inspiral 30 23 and 60, 6 and 3 before)
  const BESIDE = [[CLOSING[0], 12], [CLOSING[0], 6], [CLOSING[0], 3], [CLOSING[1], 12], [CLOSING[2], 12]].map(([[name, settings], before]) => [name, settings, before])
  law('Each hole of a pair that closes is drawn where its matter is, as one on its circle that touches the other: what stands just outside each horizon against that place of its shadow, up to 3 r_s / c before the merger in the Merger preset and 12 round two equal holes', BESIDE, (t, [name, settings, before]) => {
    t.below(`${name}, ${before} r_s / c before: pixels between the two's middles`, apart(settings, before).mean, 18)
  })

  law('A closing pair\'s holes are heard where its clock had them: the place, the velocity and its rate a place hears of each hole in the pass\'s text (pairRayHeard), and the line the camera\'s own light is laid by (closingRun), against the clock\'s, each moment solved to the last digit', CLOSING.flatMap(([name, settings]) => [12, 3].map(before => [name, settings, before])), (t, [name, settings, before]) => {
    const { pair, now, composite } = closingSeen(m, settings, before)
    const E = m.blast_echo_moving
    const P = E.LIGHT_PAIR
    const H = m.pair_light_field.LIGHT_HEARD
    const heard = readGlsl(cutFunction(m.pair_rays_pass.pairRaysFragment(false, true), 'pairRayHeard').text)
    const uniforms = { u_pairRays: Array.from(composite.pairRays) }
    const centre = pair.subarray(P.centre, P.centre + 3)
    const lines = m.pair_rays_glsl.PAIR_RAYS
    let place = 0
    let speed = 0
    let fall = 0
    let line = 0
    for (const back of [0, 4, 15, 60]) {
      const when = Math.min(before - 0.1, 0) - back
      // The line's own place, and how it runs
      const stood = E.layLightPair(pair, when)
      const run = m.pair_rays.closingRun(when)
      const gap = composite.pairRays[4 * lines.holes + 1] - composite.pairRays[4 * lines.holes]
      const R = m.pair_metric
      for (let k = 0; k < 3; k++) {
        const [across, ahead] = [lines.across, lines.ahead].map(row => composite.pairRays[4 * row + k])
        line = Math.max(line, Math.abs(gap * (across * run.x + ahead * run.y) - (stood[R.PAIR_PLACES + 3 + k] - stood[R.PAIR_PLACES + k])),
          Math.abs(gap * (across * run.dx + ahead * run.dy) - (stood[R.PAIR_SPEEDS + 3 + k] - stood[R.PAIR_SPEEDS + k])))
      }
      for (const y of [[2.5, 1, 0.5], [-3, 4, 2], [9, -6, 3], [-20, 10, 15]]) {
        const far = Math.hypot(...y)
        const time = when + far
        const own = E.hearLight(pair, y.map((c, k) => c + centre[k]), time, 30)
        for (const a of [0, 1]) {
          const got = heard({}, `float lag = 0.0; float delay; vec3 from; vec3 speed; vec3 fall; vec3 later; vec3 line; vec3 runs; for (int i = 0; i < 4; i++) pairRayHeard(${vec(y)}, ${num(time)}, ${num(composite.pairRays[4 * lines.holes + a])}, lag, delay, from, speed, fall, later, line, runs);`,
            ['from.x', 'from.y', 'from.z', 'speed.x', 'speed.y', 'speed.z', 'fall.x', 'fall.y', 'fall.z'], uniforms)
          const miss = (from, at) => Math.hypot(...[0, 1, 2].map(k => got[from + k] - own[at + 3 * a + k]))
          place = Math.max(place, miss(0, H.from) / Math.hypot(...own.subarray(H.from + 3 * a, H.from + 3 * a + 3)))
          speed = Math.max(speed, miss(3, H.speeds))
          fall = Math.max(fall, miss(6, H.falls))
        }
      }
    }
    const where = `${name}, ${before} r_s / c before`
    t.above(`${where}: the camera's moment past the frame's, r_s / c`, now - Math.hypot(...centre), 0)
    t.below(`${where}: a hole's place, a share of the way from it`, place, 1e-4)
    t.below(`${where}: its velocity, of light's`, speed, 1e-4)
    t.below(`${where}: that one's rate, c a r_s / c`, fall, 1e-3)
    t.below(`${where}: the line between them and its rate, r_s`, line, 1e-4)
  })

  // (within half a pixel to one and a half of the rays, to the first order in the holes' speeds: pair_late.ts says what is left)
  law('Each hole of a pair is drawn where its matter is: what stands just outside each horizon, on its limb, is shown where the composite, by the light followed round both holes, draws that place of its shadow; two equal holes at the default Distance, standing still and turning, face on and from the edge with one beside, before and almost behind the other, at Inspiral 0 and 30, and a second hole a quarter of the main one', t => {
    const views = [['face on', {}], ['from the edge at 40 degrees', edgeOn(40)], ['at -40', edgeOn(-40)], ['at 75', edgeOn(75)]]
    for (const [name, view] of views) {
      const { most } = apart({ ...view, companionSpeed: 0 })
      t.below(`pixels between the two at most, standing still, ${name}`, most, 4)
    }
    for (const inspiral of [0, 30]) {
      for (const [name, view] of views) {
        const { most, mean } = apart({ ...view, companionInspiral: inspiral })
        t.below(`pixels between the two's middles, turning, ${name}, Inspiral ${inspiral}`, mean, 3)
        t.below(`pixels between the two at most, turning, ${name}, Inspiral ${inspiral}`, most, 5)
      }
    }
    t.below('pixels between the two at most, a second hole of Size 0.25', apart({ companionSize: 0.25 }).most, 3)
    // (the rays do move it: a pair drawn where it stands, its matter by the rays, parted by this much)
    t.above('pixels the other hole\'s rays move the matter by, face on', apart({}).farthest, 20)
  })

  law('An image beside a hole of a pair holds the light of its area, by both holes\' rays: the gains the stroke multiplies (imageGain, besideMoved\'s map) against the area a step of the place either way makes of the image, 1.5 to 4 r_s round each hole, both images, the two beside each other and one almost behind', t => {
    const { images } = texts()
    let farthest = 1
    for (const [name, phase] of [['beside each other', 0], ['one almost behind the other', 75]]) {
      const { step } = frameOf(m, { ...PAIR, ...edgeOn(phase) }, { frames: 3 })
      const eye = [step.vanishX, step.vanishY, step.focal]
      const holes = [[step.holeX, step.holeY, step.holeSeen, step.holeFront], [step.companionX, step.companionY, step.companionSeen, step.companionFront]]
      const bents = [[step.bentMiddle, step.bentLevel, step.bentSlope, step.bentCurve, step.bentRoom],
        [step.companionBentMiddle, step.companionBentLevel, step.companionBentSlope, step.companionBentCurve, step.companionBentRoom]]
      let off = 0
      for (const which of [0, 1]) {
        const own = holes[which]
        const beside = holes[1 - which]
        // r_s of the hole, pixels at its depth over the focal length: its shadow is as wide on the picture
        const size = own[2] * own[3] / eye[2] / SHADOW_RADII
        for (const r of [1.5, 2.5, 4]) {
          for (let k = 0; k < 6; k++) {
            const turn = (k + 0.5) * Math.PI / 3
            const lift = 0.5 * Math.cos(2 * turn)
            const away = own[3] + r * size * lift
            const at = [0, 1].map(i => own[i] + r * size * Math.sqrt(1 - lift * lift) * [Math.cos(turn), Math.sin(turn)][i] * eye[2] / away)
            for (const image of [false, true]) {
              const seen = (x, y) => images({}, `imagePaired = 1.0; float seed = 0.0; float stretch = 0.0; vec3 leaving = vec3(0.0); vec4 own = ${vec(own)}; vec4 beside = ${vec(beside)}; vec3 eye = ${vec(eye)}; ` +
                `vec2 at = ${vec([x, y])}; float away = ${num(away)}; vec2 alone = imageShift(at, away, own, eye, vec2(0.0), ${image}, seed, true, stretch, leaving); ` +
                'float gain = imageGain(at - own.xy, alone, stretch, 0.001); seed = 0.0; ' +
                (image
                  ? `vec2 map; vec2 past = besideMoved(at + alone, beside, eye, ${vec(bents[which].slice(0, 4))}, ${num(bents[which][4])}, map); float more = map.x * map.y;`
                  : 'vec2 by = ownSpace(fromHole(at, away, own, eye).xyz, own, beside, eye) * alone; ' +
                    'vec2 past = imageShift(at + by, imageAway(at, by, away, own, eye), beside, eye, vec2(0.0), false, seed, true, stretch, leaving); ' +
                    'float more = imageGain(at + by - beside.xy, past, stretch, 0.001);'),
              ['at.x + alone.x + past.x', 'at.y + alone.y + past.y', 'gain * more', 'more'])
              const d = 0.5
              const [here, right, left, down, up] = [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]].map(([x, y]) => seen(at[0] + x, at[1] + y))
              const area = Math.abs((right[0] - left[0]) * (down[1] - up[1]) - (right[1] - left[1]) * (down[0] - up[0])) / (4 * d * d)
              off = Math.max(off, Math.abs(here[2] / area - 1))
              farthest = Math.max(farthest, here[3])
            }
          }
        }
      }
      t.below(`the light off its area, a share of it, ${name}`, off, 0.05)
    }
    t.above('the most the other hole\'s rays make of an image\'s area', farthest, 1.5)
  })

  // The composite's whole reading of a pixel round a pair, off the rays' table (pair_rays_pass.ts), against light followed
  // through the pair's metric one ray at a time (pair_direct.mjs); docs/scene/pair_light.md holds the table of it,
  // scripts/pair_light.mjs makes it
  const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
  law('Round a pair as it turns the sky and both shadows\' edges stand within a pixel of light followed one ray at a time: two equal holes at Distance 8 from the edge and at their closest one behind the other, and the middle of a frame seen by a camera above the pair', t => {
    for (const [name, view] of [
      ['at Distance 8', { companionDistance: 8, companionTilt: 90 }], ['touching, one behind the other', { companionDistance: 2, companionTilt: 90, companionPhase: -75 }],
      ['the preset binary', { companionSize: 0.8, companionDistance: 2.2, cameraPitch: -55 }]
    ]) {
      const seen = pairSeen(m, { ...PAIR, ...view })
      t.below(`r_s between each hole as it is drawn and where its light shows it, ${name}`, seen.missed, 1e-3)
      t.below(`pixels the sky stands off, on the median, ${name}`, middle(skyOff(seen, seen.turning, 270).moved), 1)
      for (const hole of [0, 1]) t.below(`pixels the edge of shadow ${hole + 1} stands off, on the median, ${name}`, middle(edgeOff(seen, seen.turning, hole, 4)), 1)
    }
  })
  law('The light round a pair is known to a few pixels itself: two metrics of two holes that stand still, the pair\'s and Brill and Lindquist\'s, read the sky alike round two equal ones at Distance 8', t => {
    const seen = pairSeen(m, { ...PAIR, companionDistance: 8 })
    const { doubt } = skyOff(seen, seen.still, 180, seen.puncture)
    t.below('pixels the two metrics read the sky apart, on the median', middle(doubt), 2.5)
  })

  // A pair stepped a frame at a time: where the frame has each hole and where it draws it, in the camera's frame (the scene's
  // own here, the camera straight on), from the point it circles
  function flown (settings, frames) {
    const { scene, input } = sceneOf(m, { ...PAIR, ...settings })
    const was = []
    for (let frame = 0; frame < frames; frame++) {
      scene.advance(1 / 60, input)
      const { step } = scene.frame
      const perPixel = step.holeDepth / step.focal
      const { vanishX, vanishY, focal } = step
      was.push({
        stands: [[step.holeWorldX, step.holeWorldY, step.holeWorldZ], [step.companionWorldX, step.companionWorldY, step.companionWorldZ]].map(p => p.map(c => c / perPixel)),
        drawn: [[step.holeX, step.holeY, step.holeFront], [step.companionX, step.companionY, step.companionFront]].map(([x, y, away]) =>
          [(x - vanishX) * away / focal, (y - vanishY) * away / focal, away]),
        light: step.light, focal, sizes: [step.holeRadius * step.holeMass, step.companionRadius], step: { ...step }
      })
    }
    return { was, scene }
  }
  // The place, then the speed and the acceleration a frame, of hole `k` at `frame` and a share of one, through four frames
  function along (was, k, frame) {
    const at = Math.min(Math.max(Math.floor(frame) - 1, 0), was.length - 4)
    const s = frame - at
    const out = [[0, 0, 0], [0, 0, 0]]
    for (let i = 0; i < 4; i++) {
      let share = 1
      let slope = 0
      for (let j = 0; j < 4; j++) {
        if (j === i) continue
        slope = (slope * (s - j) + share) / (i - j)
        share *= (s - j) / (i - j)
      }
      for (let c = 0; c < 3; c++) {
        out[0][c] += share * was[at + i].stands[k][c]
        out[1][c] += slope * was[at + i].stands[k][c]
      }
    }
    return out
  }
  law('A stroke starts where the frame before left its end, though its hole goes on: an image of a place that stands still beside a hole of the pair, as the stroke reads its start this frame, against its end the frame before, the pair from the edge and face on, both images', t => {
    const { images } = texts()
    for (const [name, view] of [['from the edge', edgeOn(40)], ['face on', {}]]) {
      const [before, now] = flown(view, 12).was.slice(-2).map(({ step }) => ({
        eye: [step.vanishX, step.vanishY, step.focal],
        holes: [[step.holeX, step.holeY, step.holeSeen, step.holeFront], [step.companionX, step.companionY, step.companionSeen, step.companionFront]],
        went: [[step.holeWentX, step.holeWentY, step.holeWentZ], [step.companionWentX, step.companionWentY, step.companionWentZ]]
      }))
      const move = ({ holes, eye }, k, image, at, away) => images({}, 'imagePaired = 1.0; float seed = 0.0; float stretch = 0.0; vec3 leaving = vec3(0.0); ' +
        `vec2 move = imageShift(${vec(at)}, ${num(away)}, ${vec(holes[k])}, ${vec(eye)}, vec2(0.0), ${image}, seed, false, stretch, leaving);`, ['move.x', 'move.y'])
      let gap = 0
      let alone = 0
      for (const k of [0, 1]) {
        const { eye, holes } = before
        const hole = holes[k]
        const size = hole[2] * hole[3] / eye[2] / SHADOW_RADII
        for (const r of [3, 8, 20]) {
          for (let turn = 0.4; turn < 6; turn += 0.9) {
            const away = hole[3] + 0.6 * r * size
            const at = [0, 1].map(i => hole[i] + 0.8 * r * size * [Math.cos(turn), Math.sin(turn)][i] * eye[2] / away)
            for (const image of [false, true]) {
              const end = move(before, k, image, at, away)
              const starts = [now.went[k], [0, 0, 0]].map(went => move(now, k, image, at.map((x, i) => x + went[i]), away + went[2]))
              const [off, read] = starts.map(start => Math.hypot(start[0] - end[0], start[1] - end[1]))
              gap = Math.max(gap, off)
              alone = Math.max(alone, read)
            }
          }
        }
      }
      // (half a pixel, what an image's own place is held to: docs/scene/front.md, "The image")
      t.below(`pixels from a stroke's start to the end before it, ${name}`, gap, 0.5)
      t.above(`pixels between them read by the hole as it stands, ${name}`, alone, 1)
    }
  })

  // The frame, and a share of one, at which light left what stands at `place(frame)` to reach the camera at frame `now`: the
  // time all light shares, from the point the camera circles, taken off as the scene takes it
  function lightLeft (place, now, { light, focal }) {
    let at = now
    for (let round = 0; round < 60; round++) at = now - (Math.hypot(...place(at)) - focal) / light
    return at
  }

  law('A hole of a pair is drawn where it stood when the light that shows it left it, and matter that keeps its place beside it keeps it beside its shadow: the default pair from the edge, each hole against its own path frame by frame, and bodies at rest 1 to 3 r_s from it, in its frame, through the step\'s own text to where the light left each of them, the lens off, at Inspiral 0 and 30', t => {
    const { gatedText, STEP_ALL } = m.step_gates
    const text = m.webgl_shaders.BEHIND_GLSL + m.light_time.LIGHT_TIME_GLSL + m.step_retarded.RETARDED_GLSL + gatedText(m.step_seen.LINE_SEEN_GLSL, STEP_ALL)
    const line = readGlsl(cutFunction(text, 'ownLine', ['retardedDelay', 'pastCarry']).text, { ...CARD })
    for (const inspiral of [0, 30]) {
      const { was } = flown({ ...edgeOn(40), companionInspiral: inspiral, lensingEnabled: false }, 150)
      const now = 75
      const frame = was[now]
      const c = frame.light
      const seen = p => [frame.focal * p[0] / p[2], frame.focal * p[1] / p[2]]
      let holeOff = 0
      let moved = 0
      let matterOff = 0
      for (const k of [0, 1]) {
        const left = lightLeft(at => along(was, k, at)[0], now, frame)
        const [place] = along(was, k, left)
        holeOff = Math.max(holeOff, Math.hypot(...sum(place, frame.drawn[k], -1)))
        moved = Math.max(moved, Math.hypot(...sum(place, frame.stands[k], -1)))
        // A body at rest in the hole's frame, its way from it shortened along the hole's motion, and that way's turn with it
        const rs = frame.sizes[k] / SHADOW_RADII
        for (const [far, way] of [[1, [1, 0, 0]], [1, [0, 0, 1]], [2, [0, 0, -1]], [3, [0.6, 0.64, 0.48]], [3, [-0.48, 0.6, -0.64]], [3, [0, 0, 1]]]) {
          const from = way.map(part => part * far * rs)
          const body = at => {
            const [centre, speed] = along(was, k, at)
            const beta = speed.map(v => v / c)
            const gamma = 1 / Math.sqrt(1 - dot(beta, beta))
            return centre.map((x, i) => x + from[i] - gamma / (gamma + 1) * dot(beta, from) * beta[i])
          }
          const truly = body(lightLeft(body, now, frame))
          // The step's: the body's line where the frame ends, a third order in time, read in the hole's frame (inHoleFrame's
          // numbers of the pair), and solved back along it
          const h = 0.5
          const [a, b, d, e, f] = [-2, -1, 0, 1, 2].map(i => body(now + i * h))
          const speed = a.map((_, i) => (a[i] - 8 * b[i] + 8 * e[i] - f[i]) / (12 * h))
          const pull = a.map((_, i) => (-a[i] + 16 * b[i] - 30 * d[i] + 16 * e[i] - f[i]) / (12 * h * h))
          const rate = a.map((_, i) => (-a[i] + 2 * b[i] - 2 * e[i] + f[i]) / (2 * h ** 3))
          const [first, second] = frame.stands
          const before = was[now - 1].stands
          const moves = [sum(first, before[0], -1), sum(second, before[1], -1)]
          const gap = sum(second, first, -1)
          const turning = sum(moves[1], moves[0], -1)
          const turn2 = Math.max(dot(turning, turning) - dot(turning, gap) ** 2 / dot(gap, gap), 0) / dot(gap, gap)
          const share = (k === 0 ? frame.sizes[1] : -frame.sizes[0]) / (frame.sizes[0] + frame.sizes[1])
          const [x, y, z] = line({}, `vec3 at = ${vec(d)}; vec3 speed = ${vec(speed)}; vec3 pull = ${vec(pull)}; vec3 rate = ${vec(rate)}; vec3 kept = ${vec(speed)}; ` +
            `vec3 moving = ${vec(moves[k])}; vec3 went = ownLine(at, speed, pull, rate, kept, 1.0, 1.0, ${vec(frame.stands[k])}, ${vec(frame.drawn[k])}, moving, ${vec(gap.map(part => part * turn2 * share))}, ${num(turn2)}, ${num(c)}); ` +
            // (the hole where it is drawn, of no size: the light's time is the straight line's)
            `pastCarry = moving; vec2 solve = vec2(0.0); vec3 from; vec3 to; vec4 hole = ${vec([...seen(frame.drawn[k]), 0, frame.drawn[k][2]])}; ` +
            `vec2 delay = retardedDelay(at, speed, pull, rate, hole, vec3(0.0, 0.0, ${num(frame.focal)}), ${num(c)}, ${num(frame.focal / c)}, 1.0, false, solve, true, -1.0, from, to);`,
          ['to.x', 'to.y', 'to.z'])
          matterOff = Math.max(matterOff, Math.hypot(...sum(seen([x, y, z]), seen(truly), -1)) / (far * rs * frame.focal / truly[2]))
        }
      }
      t.below(`pixels between each hole and where its light left it, Inspiral ${inspiral}`, holeOff, 0.01)
      t.above(`pixels the light's time moves the farther of them, Inspiral ${inspiral}`, moved, 20)
      t.below(`the matter's miss, a share of its way from its hole, Inspiral ${inspiral}`, matterOff, 0.015)
    }
  })
  law('A pair moves through a frame as its own clock has it, its gap closing with it: where pairAt stands the holes of two equal ones and how they move there, at five moments of a frame, against the closing\'s own law, 6 and 3.3 r_s apart at Inspiral 1 and 8 at Inspiral 30', t => {
    const { createPair, stepPair } = m.companion
    const { pairAt } = m.pair_metric
    const clock = m.units.LIGHT_SPEED * SHADOW_RADII / 0.08
    const flat = [1, 0, 0, 0, 1, 0, 0, 0, 1]
    for (const [inspiral, start, stop, placeBar, speedBar, fallBar] of [[1, 6, 5.99, 1e-4, 0.002, 0.02], [1, 4, 3.3, 1e-3, 0.02, 0.05], [30, 8.4, 8, 1e-3, 0.02, 0.1]]) {
      const pair = createPair()
      const stepped = (dt, frame) => stepPair(pair, 1, start / SHADOW_RADII, 1, 0, clock, dt, frame / 60, 1, inspiral)
      stepped(0, 0)
      for (let frame = 1; pair.gap * SHADOW_RADII > stop; frame++) stepped(1 / 60, frame)
      // In r_s and 60 Hz frames
      const stood = (back, second) => {
        const out = new Float64Array(3)
        m.pair_sight.pairStood(pair, flat, back / 60, second, out)
        return Array.from(out, c => c * SHADOW_RADII)
      }
      const now = [stood(0, false), stood(0, true)]
      const mean = [false, true].map((second, k) => sum(now[k], stood(1, second), -1))
      let placeOff = 0
      let speedOff = 0
      let fallOff = 0
      for (const before of [0, 0.25, 0.5, 0.75, 1]) {
        const placed = pairAt(now[0], now[1], mean[0], mean[1], [1, 1], 1, before)
        for (const [k, second] of [[0, false], [1, true]]) {
          const speed = sum(stood(before - 0.01, second), stood(before + 0.01, second), -1).map(c => c / 0.02)
          placeOff = Math.max(placeOff, Math.hypot(...sum(k === 0 ? placed.first : placed.second, stood(before, second), -1)))
          speedOff = Math.max(speedOff, Math.hypot(...sum(placed.speeds[k], speed, -1)) / Math.hypot(...speed))
          const fall = sum(sum(stood(before - 0.01, second), stood(before + 0.01, second)), stood(before, second), -2).map(c => c / 1e-4)
          fallOff = Math.max(fallOff, Math.hypot(...sum(placed.falls[k], fall, -1)) / Math.hypot(...fall))
        }
      }
      const where = `at ${(pair.gap * SHADOW_RADII).toFixed(2)} r_s, Inspiral ${inspiral}`
      const gap = sum(now[1], now[0], -1)
      const apartBy = sum(mean[1], mean[0], -1)
      t.below(`r_s a hole's place misses by, ${where}`, placeOff, placeBar)
      t.below(`the share its speed misses by, ${where}`, speedOff, speedBar)
      t.below(`the share its acceleration misses by, ${where}`, fallOff, fallBar)
      t.above('the closing\'s share of the holes\' speed there', -dot(gap, apartBy) / Math.hypot(...gap) / Math.hypot(...apartBy), 0.01)
    }
  })

  law('The gas of a flow round either hole of a pair shines as that of a hole that moves: its light against the photon\'s own, carried from the hole\'s frame into the camera\'s and out of the other hole\'s well, strokes round each hole and the traced disc round the main one', t => {
    const flowRun = readGlsl(cutFunction(m.webgl_shaders.flowVertexShaderSource, 'flowLight', ['flowBeside', 'flowCamera']).text, CARD)
    const discRun = readGlsl(cutFunction(m.webgl_shaders.compositeDiscFragmentShaderSource, 'discPair').text)
    const looks = new Float64Array(9)
    for (const k of [0, 1]) {
      const flown75 = settings => {
        const { was, scene } = flown({ ...edgeOn(40), flowA: 1, flowAPair: k === 0 ? -1 : 1, flowTrace: k === 0 ? 1 : 0, ...settings }, 76)
        return { was, frame: scene.frame }
      }
      const { was, frame } = flown75({})
      // The flow's directions in the hole's own frame: as a pair that stands still shows them
      const rest = flown75({ companionSpeed: 0 }).frame.flows[0].turn
      const { step, composite } = frame
      const flow = frame.flows[0]
      const at = was[75]
      // How fast the hole moved when its light left it: read off its own path, which the frames after this one go on with
      const path = flown({ ...edgeOn(40) }, 150).was
      const beta = along(path, k, lightLeft(moment => along(path, k, moment)[0], 75, at))[1].map(v => v / at.light)
      const gamma = 1 / Math.sqrt(1 - dot(beta, beta))
      const rs = flow.hole / SHADOW_RADII
      const uniforms = {
        u_turnX: [...flow.turn.slice(0, 3), step.focal], u_turnY: [...flow.turn.slice(3, 6), flow.depth], u_turnZ: [...flow.turn.slice(6, 9), 1],
        u_flowFrom: [flow.x - step.vanishX, flow.y - step.vanishY], u_shift: [rs, 1, 0, 0], u_heat: [0, 0, 0, 4], u_orbit: Array.from(flow.orbit),
        u_carried: Array.from(flow.carried), u_beside: Array.from(flow.beside)
      }
      let flowOff = 0
      let discOff = 0
      let pairs = 0
      for (const r of [3.5, 6, 10]) {
        for (let i = 0; i < 6; i++) {
          const turn = (i + 0.3) * Math.PI / 3
          const place = [r * rs * Math.cos(turn), r * rs * Math.sin(turn), 0]
          const way = [-Math.sin(turn), Math.cos(turn), 0]
          const [shifted, cx, cy, cz] = flowRun({}, `float shifted = 0.0; vec3 place = ${vec(place)}; vec3 seen = flowCamera(place); ` +
            `float kept = flowLight(place, ${vec(way)}, vec4(0.0), shifted); kept *= flowBeside(place, normalize(seen), shifted);`, ['shifted', 'seen.x', 'seen.y', 'seen.z'], uniforms)
          // The photon that reaches the camera from there: n its way in the camera's frame, n' in the hole's (aberration)
          const seen = [cx, cy, cz]
          const n = unit(seen.map(c => -c))
          const coming = dot(beta, n)
          const own = n.map((c, j) => (c / gamma - beta[j] + gamma / (1 + gamma) * coming * beta[j]) / (1 - coming))
          // A circular orbit's u at r as the observer at rest there counts it, and the light's climb to the hole's far frame
          const u = 1 / Math.sqrt(2 * r - 3)
          const motion = [0, 1, 2].map(row => u * (rest[3 * 0 + row] * way[0] + rest[3 * 1 + row] * way[1]))
          const lone = Math.sqrt(1 - 1 / r) / (Math.sqrt(1 + u * u) - dot(motion, own))
          const other = sum(at.drawn[1 - k], seen, -1)
          const carried = Math.sqrt(1 - at.sizes[1 - k] / SHADOW_RADII / Math.hypot(...other)) / (gamma * (1 - coming))
          flowOff = Math.max(flowOff, Math.abs(shifted - Math.log2(lone * carried)))
          pairs = Math.max(pairs, Math.abs(Math.log2(carried)))
          if (k !== 0) continue
          m.camera_pose.holeFrame(flow.x - step.vanishX, flow.y - step.vanishY, step.focal, looks)
          const line = v => [1, 2, 0].map(row => looks[3 * row] * v[0] + looks[3 * row + 1] * v[1] + looks[3 * row + 2] * v[2])
          const [doublings] = discRun({}, `float doublings = discPair(${vec(line(sum(seen, at.drawn[0], -1)).map(c => c / rs))}, ${vec(line(unit(seen)))});`, ['doublings'],
            { u_disc: [1, 1, 1, 1], u_discCarried: Array.from(composite.discCarried), u_discBeside: Array.from(composite.discBeside) })
          discOff = Math.max(discOff, Math.abs(doublings - Math.log2(carried)))
        }
      }
      const whose = k === 0 ? 'the main hole' : 'the second'
      t.below(`doublings a flow's light misses by, round ${whose}`, flowOff, 0.01)
      t.above(`doublings the pair shifts it by, round ${whose}`, pairs, 0.05)
      if (k === 0) t.below('doublings the traced disc\'s misses the pair\'s share by', discOff, 1e-3)
    }
  })

  law('An orbiting star beside a hole of a pair is drawn beside it where that hole is drawn, and one far from both where it is: the pair from the edge, turnedOrbit of the stars\' text', t => {
    const { was, scene } = flown({ ...edgeOn(40), orbitCount: 1 }, 76)
    const { stands, drawn } = was[75]
    const beside = scene.frame.orbitBeside
    const run = readGlsl(cutFunction(m.webgl_shaders.orbitVertexShaderSource, 'turnedOrbit').text)
    const uniforms = {
      u_turnX: [1, 0, 0, 1], u_turnY: [0, 1, 0, 1], u_turnZ: [0, 0, 1], u_mainOff: Array.from(beside.slice(0, 4)), u_secondOff: Array.from(beside.slice(4, 8)),
      u_secondAt: [...beside.slice(8, 11), 0]
    }
    // A star's place from the main hole where the frame has it, and that from where the main hole is drawn
    const placed = from => run({}, `vec3 turned = turnedOrbit(${vec(from)});`, ['turned.x', 'turned.y', 'turned.z'], uniforms)
    const off = [30, -20, 45]
    const gap = sum(stands[1], stands[0], -1)
    const seenGap = sum(drawn[1], drawn[0], -1)
    const far = gap.map(c => 9 * c)
    t.below('pixels a star beside the main hole stands off its place there', Math.hypot(...sum(placed(off), off, -1)), 0.01)
    t.below('pixels one beside the second stands off its place there', Math.hypot(...sum(placed(sum(gap, off)), sum(seenGap, off), -1)), 0.01)
    t.below('pixels one far from both stands off its own', Math.hypot(...sum(placed(far), sum(sum(far, stands[0]), drawn[0], -1), -1)), 0.01)
    t.above('pixels from where the main hole stands to where it is drawn', Math.hypot(...sum(drawn[0], stands[0], -1)), 20)
  })

  law('The traced disc of a hole off the middle of the picture lies where its strokes do: gas 3.5 to 11 r_s out, all round a disc seen from 6 degrees above, its place moved by the rays as a stroke\'s (imageShift), is what the composite\'s ray through that pixel crosses the disc at, a lone hole up and aside by a third of the frame and each way of the turn', t => {
    const { images } = texts()
    const text = m.webgl_shaders.compositeDiscFragmentShaderSource
    const pixel = readGlsl(cutFunction(text, 'discRadii', ['seenFromHole']).text)
    const looks = new Float64Array(9)
    let most = 0
    for (const swirl of [1, -1]) {
      const { step, composite, flows } = frameOf(m, {
        ...AT_REST, fieldEnabled: false, cameraPitch: 6, blackHoleX: 0.62, blackHoleY: 0.17, flowA: 1, flowASwirl: swirl, flowTrace: 1
      })
      const eye = [step.vanishX, step.vanishY, step.focal]
      const own = [step.holeX, step.holeY, step.holeSeen, step.holeFront]
      const centre = [(own[0] - eye[0]) * own[3] / eye[2], (own[1] - eye[1]) * own[3] / eye[2], own[3]]
      const rs = Math.hypot(...centre) * composite.traceU
      m.camera_pose.holeFrame(own[0] - eye[0], own[1] - eye[1], eye[2], looks)
      const rows = [1, 2, 0].map(row => Array.from(looks.slice(3 * row, 3 * row + 3)))
      const uniforms = { u_pixelRatio: 1, u_skyLens: [eye[0], eye[1], eye[2], eye[2]], u_holeRight: rows[0], u_holeDown: rows[1], u_holeAhead: rows[2] }
      const { turn } = flows[0]
      const axis = Array.from(composite.discSeen.slice(6, 9))
      t.is(`Swirl ${swirl}: the disc is traced`, composite.discShare > 0, true)
      for (const r of [3.5, 6, 11]) {
        for (let k = 0; k < 8; k++) {
          const round = (k + 0.4) * Math.PI / 4
          const off = [0, 1, 2].map(i => r * rs * (Math.cos(round) * turn[i] + Math.sin(round) * turn[3 + i]))
          const p = sum(centre, off)
          const at = [eye[0] + eye[2] * p[0] / p[2], eye[1] + eye[2] * p[1] / p[2]]
          const [x, y] = images({}, `float seed = 0.0; float stretch = 0.0; vec3 leaving = vec3(0.0); vec2 at = ${vec(at)}; ` +
            `vec2 moved = at + imageShift(at, ${num(p[2])}, ${vec(own)}, ${vec(eye)}, vec2(0.0), false, seed, false, stretch, leaving);`, ['moved.x', 'moved.y'])
          // discLight's own reading of that pixel: its ray's plane, and where that crosses the disc's first
          const [cx, cy, cz] = pixel({}, `vec2 offset = seenFromHole(${vec([x, y])}); float seen = length(offset) / ${num(composite.traceScale)}; float slope = seen / (1.0 + sqrt(1.0 + seen * seen)); ` +
            `vec2 across = offset / length(offset); vec2 first = -vec2(dot(across, ${vec(axis.slice(0, 2))}), ${num(axis[2])}); if (first.y < 0.0) first = -first; float phi0 = atan(first.y, first.x); ` +
            `if (phi0 <= 0.0) { phi0 += 3.14159265; first = -first; } first /= length(first); float b; vec3 rising; vec3 there; vec3 rs = discRadii(slope, ${num(composite.traceU)}, phi0, b, there, rising); ` +
            'vec3 crossed = rs.x * vec3(first.y * across, -first.x);', ['crossed.x', 'crossed.y', 'crossed.z'], uniforms)
          most = Math.max(most, Math.hypot(...rows.map((row, i) => dot(row, off) / rs - [cx, cy, cz][i])) / r)
        }
      }
    }
    // (the lens draws the shadow as wide as Size says, 1 / sqrt(1 - r_s / D) of what a camera at rest there sees, and its
    // disc with it, 1.7% wider at the default distance than a stroke's place far from the hole)
    t.below('the farthest the two places of one gas stand apart, a share of its radius', most, 0.025)
  })
}
