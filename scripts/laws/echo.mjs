// A blast's light echo round a pair that moves or spins (src/lib/blast_echo_moving.ts): light on the null geodesic of
// the pair's whole metric (pair_metric.ts), the holes where they stand at the light's own time.
//
// Held here:
// - the march's flow of place and momentum against the metric's own slopes worked out in differences;
// - the echo's rays against light followed through the same metric to the sheet, and against the sky's;
// - the camera's ray, followed back against light, against the same light followed forward;
// - a still pair without spin against blast_echo.ts's light, which shares no line with it;
// - the holes' places along the light's time against the step's (pairHoleAt);
// - the light the search takes for a place against every image of the blast there;
// - the turn `advance` hands the composite pass against the pair as the picture shows it turn (stand_in.mjs).
// The mirrors hold the card's text to these against the same light followed finely (mirrors/rows.mjs: echoMovingLeg,
// echoMovingGrain).
import { AT_REST, sceneOf } from './stand_in.mjs'
import { CARD, readGlsl, table as glslTable } from '../mirrors/glsl_run.mjs'
import { cutFunction } from '../mirrors/cut.mjs'
import { lightPair, skyFirst } from './echo_first.mjs'
import { heardField, lightFrom, pairSeen } from './pair_direct.mjs'

// The frame the renderer lays the echo by (prepareEcho and prepareMovingEcho of particle_renderer.ts) for the scene of
// `settings`, three steps in: the sky's camera at the picture's middle moved toward its vanishing point, the holes along
// their directions through it. `look` the way a pixel is seen along, x across and y up
export function echoSeen (m, settings, { width = 1920, height = 1080 } = {}) {
  const B = m.blast_echo
  const E = m.blast_echo_moving
  const { scene, input } = sceneOf(m, settings, { width, height })
  for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
  const c = scene.frame.composite
  const sky = [width / 2 + (c.skyVanishX - width / 2) * c.skyCenter, height / 2 + (c.skyVanishY - height / 2) * c.skyCenter, Math.max(width, height) / 2]
  const toward = (x, y) => {
    const length = Math.hypot(x - sky[0], y - sky[1], sky[2])
    return [(x - sky[0]) / length, (y - sky[1]) / length, sky[2] / length]
  }
  const frame = new Float64Array(B.ECHO_PAIR_FRAME.length)
  B.echoPairFrame(frame, ...toward(c.echoMainX, c.echoMainY), c.echoMainFar, c.echoMainSize, ...toward(c.echoSecondX, c.echoSecondY), c.echoSecondFar, c.echoSecondSize, c.echoDepth)
  const lay = here => E.echoMovingFrame(frame, c.echoTurnX, c.echoTurnY, c.echoTurnZ, c.lightCrossTime, c.echoFirstSpinX, c.echoFirstSpinY, c.echoFirstSpinZ,
    c.echoSecondSpinX, c.echoSecondSpinY, c.echoSecondSpinZ, here, c.echoClock, c.pairRays[4 * m.pair_rays_glsl.PAIR_RAYS.centre + 3])
  lay(0)
  const here = E.sheetBlast(new Float64Array(E.ECHO_SHEET.length), frame, c.echoDepth, c.echoSince)
  lay(here)
  const pair = E.frameLightPair(new Float64Array(E.LIGHT_PAIR.length), frame)
  return { composite: c, sky, frame, here, pair, width, height, look: (x, y) => [x + 0.5 - sky[0], height - y - 0.5 - sky[1], sky[2]] }
}

export default function echo ({ law }, m) {
  const E = m.blast_echo_moving
  const P = E.LIGHT_PAIR
  const H = E.MOVING_HIT
  const { PAIR_FINE } = m.blast_echo

  // 5.7 r_s is the closest the scene turns two holes of Size 1 (touching at Orbit Floor), a fifth of light's speed each
  const PAIRS = [
    ['two equal holes 5.7 r_s apart', {}],
    ['a second hole of half the size, 6 r_s off', { size: 0.5, gap: 6 }],
    ['two equal holes 5.7 r_s apart, their spins tilted', { spins: [[0.3, 0.2, 0.8], [0, -0.6, 0.5]] }]
  ]

  law('Light round a pair that moves, spins or closes runs on the null geodesic of the pair\'s metric: the flow the march follows against dx / dl = g^-1 p and dp / dl = d(g U U / 2) / dx worked out in differences of pairMetric, each hole heard from its retarded moment solved to the last digit, with light and followed back against it, before a merger and past its news', t => {
    const L = m.pair_light_field
    const g = new Float64Array(10)
    const p = new Float64Array(3)
    const flow = new Float64Array(L.LIGHT_FLOW.length)
    const square = (metric, X, U) => {
      metric(X, g)
      return g[0] * U[0] * U[0] + 2 * U[0] * (g[1] * U[1] + g[2] * U[2] + g[3] * U[3]) + g[4] * U[1] * U[1] + g[7] * U[2] * U[2] + g[9] * U[3] * U[3] +
        2 * (g[5] * U[1] * U[2] + g[6] * U[1] * U[3] + g[8] * U[2] * U[3])
    }
    const closing = closingPair()
    closing[P.clock + m.pair_clock.PAIR_CLOCK.precess] = 0
    for (const [name, pair, times] of [...PAIRS.map(([name, what]) => [name, lightPair(E, what), [7.1]]), ['the closest pair closing at Inspiral 1', closing, [7.1, 70, 200]]]) {
      const { metric } = heardField(m, pair)
      let off = 0
      let lit = 0
      let along = 0
      let asked = 0
      for (const x of [[3, 3, 0.4], [-6, 2, 1], [8, -1, -2], [0.5, 4, 0.2], [-6.4, 0.3, 0.4], [3.6, -0.1, 0.5], [40, 25, -10]]) {
        for (const time of times) {
          for (const v of [[1, 0, 0], [0.3, -0.9, 0.2], [-0.5, 0.4, 0.7]]) {
            const heard = E.hearLight(pair, x, time, 30)
            L.lightMomentum(heard, ...v, p)
            L.lightFlow(heard, p, flow)
            if (flow[L.LIGHT_FLOW.near] <= heard[L.LIGHT_HEARD.floors] || flow[L.LIGHT_FLOW.near + 1] <= heard[L.LIGHT_HEARD.floors + 1]) continue
            asked++
            const U = [flow[3], flow[0], flow[1], flow[2]]
            const push = [1, 2, 3].map(c => {
              const [ahead, behind] = [1e-3, -1e-3].map(step => square(metric, [time, ...x].map((at, k) => at + (k === c ? step : 0)), U))
              return (ahead - behind) / 4e-3
            })
            off = Math.max(off, Math.hypot(...push.map((c, k) => c - flow[L.LIGHT_FLOW.push + k])) / Math.hypot(...push))
            lit = Math.max(lit, Math.abs(square(metric, [time, ...x], U)) / (U[0] * U[0]))
            along = Math.max(along, Math.hypot(...v.map((c, k) => c - flow[k])))
          }
        }
      }
      t.above(`${name}: the places, the moments and the headings asked`, asked, 15)
      t.below(`${name}: the farthest the slope the momentum follows lay from the metric's, as a share of it`, off, 1e-5)
      t.below(`${name}: the most g(U, U) of its light, as a share of its clock squared`, lit, 1e-12)
      t.below(`${name}: the farthest the flow's velocity lay from the one its momentum was taken of`, along, 1e-10)
    }
  })

  law('The camera\'s ray is the light\'s own path followed back: light sent from the blast through a turning pair to a sphere, then followed back from there against it, comes back to the blast, having run as long, and finds the pair as it stood', t => {
    const hit = new Float64Array(H.length)
    const back = new Float64Array(H.length)
    for (const [name, what] of PAIRS) {
      // The ray followed back is met at the plane through the blast square to its launch, which is at the
      // blast for light no hole bends far: a launch bent past a radian is left out. At Light Crossing 3, where
      // the holes sweep three times as far round while the light crosses their circle, the launches lie near
      // the orbit's axis, which they leave be
      for (const [slow, launches] of [[1, [[0.2, 0.9, 0.3], [0.3, -0.4, 0.85], [-0.3, 0.8, 0.5], [0.1, -0.3, 0.95]]], [3, [[0.1, -0.3, 0.95], [-0.2, 0.15, 0.97], [0.15, 0.2, 0.96]]]]) {
        const pair = lightPair(E, { ...what, slow })
        let apart = 0
        let late = 0
        let followed = 0
        for (const v of launches) {
          const state = E.movingMarch(pair, [0, 0, 0], v, 0, 1, [0, 0, 0], 30, E.MOVING_FINE, hit)
          const length = Math.hypot(...v)
          const heading = Math.hypot(hit[H.heading], hit[H.heading + 1], hit[H.heading + 2])
          if (state <= 0 || (v[0] * hit[H.heading] + v[1] * hit[H.heading + 1] + v[2] * hit[H.heading + 2]) / (length * heading) < Math.cos(1)) continue
          followed++
          const reached = E.movingMarch(pair, hit.subarray(H.place, H.place + 3), hit.subarray(H.heading, H.heading + 3).map(c => -c), slow * hit[H.time], -1,
            v.map(c => -c / length), 0, E.MOVING_FINE, back)
          t.is(`${name}, Light Crossing ${slow}, launched along ${v}: the ray followed back reaches the blast's plane`, reached, 1)
          apart = Math.max(apart, Math.hypot(back[H.place], back[H.place + 1], back[H.place + 2]))
          late = Math.max(late, Math.abs(back[H.time] - hit[H.time]))
        }
        t.above(`${name}, Light Crossing ${slow}: the launches followed out and back`, followed, 1)
        t.below(`${name}, Light Crossing ${slow}: the farthest from the blast the ray followed back ends, r_s`, apart, 1e-4)
        t.below(`${name}, Light Crossing ${slow}: the most its light-time back parts from its light-time out, r_s / c`, late, 1e-4)
      }
    }
  })

  law('Round a pair that stands still and does not spin the moving pair\'s light is the still pair\'s (F13): a grain\'s place, its distance from the blast and how late it is seen lit, and the blast\'s light-time to a place, the two references against each other', t => {
    const { ECHO_PAIR_FRAME, echoPairFrame, echoPairTraced, pairLeg } = m.blast_echo
    const { SHADOW_RADII } = m.units
    const F = ECHO_PAIR_FRAME
    let grains = 0
    let widest = 0
    for (const { size, gap, far } of [{ size: 0.7, gap: 8, far: 28.87 }, { size: 0.8, gap: 4, far: 28.87 }, { size: 1, gap: 2.2, far: 60 }]) {
      const apart = gap * SHADOW_RADII
      const first = [-apart * size / (1 + size), 0, far]
      const second = [apart / (1 + size), 0, far]
      for (const depth of [-5, 0, 5]) {
        const frame = new Float64Array(F.length)
        echoPairFrame(frame, ...first.map(c => c / Math.hypot(...first)), Math.hypot(...first), 1, ...second.map(c => c / Math.hypot(...second)), Math.hypot(...second), size,
          depth * SHADOW_RADII)
        const still = new Float64Array(frame)
        E.echoMovingFrame(frame, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0)
        for (let k = 0; k < 9; k++) widest = Math.max(widest, Math.abs(frame[F.look + k] - still[F.look + k]))
        for (const [ex, ey] of [[-0.9, 0.1], [0.4, 0.05], [0.7, 0.4], [0, 0.6]]) {
          const look = [ex * apart, ey * apart, far]
          const plain = echoPairTraced(still, look)
          const moving = E.echoMovingTraced(frame, look, depth * SHADOW_RADII, 12)
          if (!plain || !moving) {
            t.is(`Size ${size} at ${gap} radii, the sheet ${depth} radii toward the camera, the pixel ${ex}, ${ey} gaps off: both see a grain or neither`, Boolean(moving), Boolean(plain))
            continue
          }
          grains++
          for (let c = 0; c < 5; c++) widest = Math.max(widest, Math.abs(moving[c] - plain[c]))
        }
      }
      // The blast's light-time to places of the holes' plane, behind a hole, beside one and far off
      const d1 = apart * size / (1 + size)
      const d2 = apart / (1 + size)
      const pair = lightPair(E, { size, gap: apart, turn: 0 })
      for (const [px, py] of [[1.6 * d2, 0.3 * d2], [-2.5 * d1, 0.4 * d1], [0.3 * d2, 2 * d2], [40, 25]]) {
        const plain = pairLeg(d1, d2, 1, size, size / (2 * apart), px, py, PAIR_FINE, { shots: 60, aimed: 1e-6 })
        const moving = E.movingLegFine(pair, px, py * 0.6, py * 0.8)
        widest = Math.max(widest, Math.abs(moving - plain))
      }
    }
    t.above('the grains both references see', grains, 20)
    t.below('the widest gap between the two, in the camera\'s frame, a grain\'s place, its distance, how late it is seen and a place\'s light-time, r_s', widest, 1e-4)
  })

  law('The holes stand along the light\'s time where the step stands them: layLightPair against pairHoleAt, a circle\'s motion about the centre, with its speed, its acceleration and that one\'s rate', t => {
    const { PAIR_PLACES, PAIR_SPEEDS, PAIR_FALLS, PAIR_JERKS, pairHoleAt } = m.pair_metric
    const pair = lightPair(E, { size: 0.5, gap: 6 })
    // The pair laid off the axes, its centre off the origin
    const turn = [0.3, -0.5, 0.8].map(c => c * 0.07)
    const rate = Math.hypot(...turn)
    const axis = turn.map(c => c / rate)
    const across = [axis[1], -axis[0], 0].map(c => c / Math.hypot(axis[0], axis[1]))
    const centre = [3, -2, 40]
    for (let c = 0; c < 3; c++) {
      pair[P.first + c] = centre[c] - 2 * across[c]
      pair[P.second + c] = centre[c] + 4 * across[c]
      pair[P.centre + c] = centre[c]
      pair[P.turn + c] = turn[c]
    }
    const apart = [0, 1, 2].map(c => pair[P.second + c] - pair[P.first + c])
    const out = new Float64Array(12)
    let widest = 0
    for (const after of [0, 3.3, -8, 40]) {
      const row = E.layLightPair(pair, after, new Float64Array(m.pair_metric.PAIR_ROW))
      for (const [hole, share] of [[0, -1 / 3], [1, 2 / 3]]) {
        pairHoleAt(hole === 0 ? pair.subarray(P.first, P.first + 3) : pair.subarray(P.second, P.second + 3), [0, 0, 0], apart, [...axis, rate], 0, share, -after, out)
        for (let c = 0; c < 3; c++) {
          widest = Math.max(widest, Math.abs(row[PAIR_PLACES + 3 * hole + c] - out[c]), Math.abs(row[PAIR_SPEEDS + 3 * hole + c] - out[3 + c]),
            Math.abs(row[PAIR_FALLS + 3 * hole + c] - out[6 + c]), Math.abs(row[PAIR_JERKS + 3 * hole + c] - out[9 + c]))
        }
      }
    }
    t.below('the widest gap between the two, a hole\'s place, speed, acceleration and its rate', widest, 1e-12)
  })

  // Round the pair that closes, the hole the blast's light meets has come in from where it stood at the blast: a
  // search's frame laid along a pole shorter than 1 is skewed (light up to 0.16 r_s / c off the first image at (30, -4,
  // 2)), so its pole is a unit direction. Round the close spinning pair the first light at (5, 3, 1) comes round the
  // far side of the second hole, 0.87 r_s / c before the light round the place's side
  law('The blast\'s light a place is given is the first of the blast to get there: the search\'s light against every image of the blast at the place, found by Newton\'s method from launches all round the sky, behind a moving hole and beside it, round a pair on its circle, one whose holes spin and one that closes and precesses', [
    ['two equal holes 5.7 r_s apart on their circle', () => lightPair(E), [[30, -4, 2], [72.9, 24.1, 18.1], [-20.9, 3.3, 2.5]]],
    ['two equal holes 5.7 r_s apart, their spins tilted', () => lightPair(E, { spins: [[0.3, 0.2, 0.8], [0, -0.6, 0.5]] }), [[5, 3, 1], [30, -4, 2], [10, 10, 10]]],
    ['the closest equal pair at its Orbit Floor, Inspiral 1, the main hole of Spin 0.9 at 100 degrees to the orbit\'s axis', () => closingPair(), [[5, 3, 1], [30, -4, 2], [10, 10, 10]]]
  ], (t, [name, pairNow, places]) => {
    const pair = pairNow()
    for (const to of places) {
      t.near(`${name}, a place ${to} r_s from the blast: how much later than its distance at c the search's light gets there, against the first of every image's`,
        E.movingLeg(pair, to[0], to[1], to[2]), skyFirst(E, pair, to), 0.01)
    }
  })

  law('A place of the sheet\'s table is where its texel says: sheetCell reads back the column and the row sheetPlace laid a place at', t => {
    const S = E.ECHO_SHEET
    const shape = new Float64Array(S.length)
    const normal = [0.2, -0.1, 0.97].map(c => c / Math.hypot(0.2, 0.1, 0.97))
    const lean = Math.sqrt(1 - normal[0] * normal[0])
    shape.set(normal, S.normal)
    shape.set([(1 - normal[0] * normal[0]) / lean, -normal[0] * normal[1] / lean, -normal[0] * normal[2] / lean], S.axis)
    shape[S.depth] = 7
    shape[S.r0] = 1.4
    shape[S.span] = Math.log(1 + 512 / 1.4)
    let widest = 0
    const at = [0, 0, 0]
    const cell = [0, 0]
    for (const [column, row] of [[0, 5], [3.3, 60.2], [100, 127], [200.7, 31], [255, 90.5], [128, 1]]) {
      E.sheetPlace(at, shape, column, row)
      // From the blast's foot on the sheet as from the blast: the sheet lies depth toward the camera
      E.sheetCell(cell, shape, at[0], at[1], at[2])
      const turned = ((cell[0] - column) % E.ECHO_SHEET_ANGLES + 1.5 * E.ECHO_SHEET_ANGLES) % E.ECHO_SHEET_ANGLES - 0.5 * E.ECHO_SHEET_ANGLES
      widest = Math.max(widest, Math.abs(turned), Math.abs(cell[1] - row))
    }
    t.below('the widest gap, texels', widest, 1e-9)
  })

  law('The turn advance hands the echo is the pair\'s as the picture shows it turn: about the axis handed, by the angle the rate handed gives over the frames between, in r_s / c of the world\'s light; and a hole\'s spin handed is the lens\'s own', t => {
    // Two holes seen straight on, a blast out, the pair turning at Kepler's rate with no inspiral;
    // the line from the main hole to the second on the picture, x right and y down, a frame apart
    const settings = { ...AT_REST, fieldEnabled: false, companionSize: 0.7, companionDistance: 8, companionInspiral: 0, blast: 0.4, dustDepth: 2 }
    const { scene, input } = sceneOf(m, settings)
    const lineOf = () => {
      const seen = scene.frame.composite
      return [seen.companionX - seen.holeX, seen.companionY - seen.holeY]
    }
    for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    const before = lineOf()
    const FRAMES = 12
    for (let frame = 0; frame < FRAMES; frame++) scene.advance(1 / 60, input)
    const after = lineOf()
    const seen = scene.frame.composite
    t.is('the echo is the moving pair\'s', seen.echoMoving, 1)
    // About +z, away from the camera, a turn runs from x toward y, clockwise on a picture whose y runs down
    const turned = Math.atan2(before[0] * after[1] - before[1] * after[0], before[0] * after[0] + before[1] * after[1])
    const rate = Math.hypot(seen.echoTurnX, seen.echoTurnY, seen.echoTurnZ)
    t.above('the pair turns on the picture, radians over the frames', Math.abs(turned), 1e-4)
    t.near('the turn\'s axis handed, along the camera\'s line of sight: its part away from the camera, as a share, by the sign the picture turns with', seen.echoTurnZ / rate, Math.sign(turned), 1e-9)
    // The frames' time in r_s / c of the world's light: the blast's age handed, over the blast's clock
    const elapsed = FRAMES / 60 * seen.echoSince / settings.blast
    t.within('the angle the rate handed turns the pair by over the frames, against the picture\'s', rate * elapsed, Math.abs(turned), 0.002)
    t.near('Light Crossing handed', seen.lightCrossTime, m.particle_store.useParticleStore.getState().lightCrossTime, 0)
    // A spinning main hole, its axis tilted toward the camera's right: the spin handed is the lens's
    const spun = sceneOf(m, { ...settings, blackHoleSpin: 0.6, spinTilt: 90, spinAxis: 90, companionOwnSpin: 0.3, companionSpinTilt: 0 })
    for (let frame = 0; frame < 3; frame++) spun.scene.advance(1 / 60, spun.input)
    const lens = spun.scene.frame.composite
    t.near('the main hole\'s spin handed, chi', Math.hypot(lens.echoFirstSpinX, lens.echoFirstSpinY, lens.echoFirstSpinZ), 0.6, 1e-9)
    t.near('the second hole\'s spin handed, chi', Math.hypot(lens.echoSecondSpinX, lens.echoSecondSpinY, lens.echoSecondSpinZ), 0.3, 1e-9)
    t.near('the second hole\'s spin handed, along the camera\'s line of sight toward the camera (Spin Tilt 0), as a share', -lens.echoSecondSpinZ / 0.3, 1, 1e-6)
  })

  law('The sheet table\'s pass is sent each uniform its text names, by that name, with the pair as it stood at the blast: a uniform sent by another name stays 0 on the card, and the table is traced for no pair and reads 0 everywhere', t => {
    const settings = { ...AT_REST, fieldEnabled: false, companionSize: 0.7, companionDistance: 8, companionInspiral: 0, blast: 0.4, dustDepth: 2 }
    const calls = []
    const { scene, input } = sceneOf(m, settings, { calls })
    for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
    const seen = scene.frame.composite
    t.is('the echo is the moving pair\'s', seen.echoMoving, 1)
    // What the stand-in was sent, by the name each uniform's place was asked with (stand_in.mjs)
    const sent = new Map()
    for (const [name, args] of calls) if (name === 'uniform4f' && args[0]?.name) sent.set(args[0].name, args.slice(1))
    const named = [...E.echoSheetFragmentShaderSource.matchAll(/uniform vec4 (u_sheet\w+);/g)].map(found => found[1])
    // Eight of the pair as it stood, three of the metric its light is launched by, and the rows of its clock
    const owed = 11 + E.SHEET_CLOCK_UNIFORMS.length
    t.is('the uniforms the pass\'s text names', named.length, owed)
    t.is('of them, those sent by their names', named.filter(name => sent.has(name)).length, owed)
    // A pair that neither closes nor turns its plane is laid by its turn alone, its clock sent off: no moments in
    // its table and no merger
    const A = sent.get('u_sheetClockA') ?? [1, 1, 1, 1]
    const B = sent.get('u_sheetClockB') ?? [1, 1, 1, 1]
    t.is('the moments of the clock\'s table sent', A[2] + B[2], 0)
    t.near('the merger sent', (sent.get('u_sheetClockY') ?? [0, 0, 0, 0])[3], 1e30, 1e-6)
    const rate = Math.hypot(seen.echoTurnX, seen.echoTurnY, seen.echoTurnZ)
    const first = sent.get('u_sheetFirst') ?? [0, 0, 0, 0]
    const second = sent.get('u_sheetSecond') ?? [0, 0, 0, 0]
    t.within('the turn\'s rate sent, against the one advance hands', (sent.get('u_sheetTurn') ?? [0, 0, 0, 0])[3], rate, 1e-3)
    t.within('the second hole\'s size sent', (sent.get('u_sheetSizes') ?? [0, 0, 0, 0])[1], seen.echoSecondSize, 1e-3)
    t.within('Light Crossing sent', (sent.get('u_sheetFirstSpin') ?? [0, 0, 0, 0])[3], seen.lightCrossTime, 1e-3)
    t.above('the gap between the holes sent, r_s', Math.hypot(first[0] - second[0], first[1] - second[1], first[2] - second[2]), 1)
    t.within('r0 sent, a quarter of the holes\' distances from the blast', (sent.get('u_sheetAxis') ?? [0, 0, 0, 0])[3], 0.25 * (Math.hypot(first[0], first[1], first[2]) + Math.hypot(second[0], second[1], second[2])), 1e-6)
  })

  // Each pair and line of sight a case of its own, run in any process of the run: the grains lit added, the widest
  // gaps the widest of the cases'
  const ROUNDED = [{ size: 1, gap: 5.7, far: 28.9, depth: 0 }, { size: 0.7, gap: 20.8, far: 31, depth: 13 }]
    .flatMap(shape => [[0.0123, -0.0071], [-0.0317, 0.0229], [0.0541, 0.0387]].map(lean => [shape, lean]))
  law('The sheet\'s table is traced for a shape rounded to a ten-thousandth and read at a grain of the frame\'s own sheet: the rounding moves the blast\'s light-time read at the grain, and the blast\'s own to the camera, by under a tenth of the table\'s bar of 0.02 r_s', ROUNDED, ([{ size, gap, far, depth }, [leanX, leanY]]) => {
    const { ECHO_PAIR_FRAME: F, echoPairFrame } = m.blast_echo
    const S = E.ECHO_SHEET
    const exact = new Float64Array(S.length)
    const held = new Float64Array(S.length)
    const pairExact = new Float64Array(P.length)
    const pairHeld = new Float64Array(P.length)
    const grain = [0, 0, 0]
    const read = [0, 0, 0]
    const cell = [0, 0]
    let widest = 0
    let widestHere = 0
    let lit = 0
    // The closest equal pair seen from the default hole's camera with the sheet at the blast, and the default
    // pair's gap with the sheet 13 r_s in front, each 25 r_s / c after its blast, seen along three lines of sight
    // leaned off the frame's own so the rounding falls where it falls; grains from 3 to 70 r_s round the blast
    const seen = ([x, y, z]) => {
      const length = Math.hypot(x + leanX * z, y + leanY * z, z)
      return [(x + leanX * z) / length, (y + leanY * z) / length, z / length, length]
    }
    const first = seen([-gap * size / (1 + size), 0, far])
    const second = seen([gap / (1 + size), 0, far])
    const frame = new Float64Array(F.length)
    echoPairFrame(frame, first[0], first[1], first[2], first[3], 1, second[0], second[1], second[2], second[3], size, depth)
    E.echoMovingFrame(frame, 0, 0, Math.sqrt((1 + size) / 2) / gap ** 1.5, 1, 0, 0, 0, 0, 0, 0, 0)
    E.echoSheetShape(exact, frame, depth, 25, true)
    E.echoSheetShape(held, frame, depth, 25)
    E.sheetPair(pairExact, exact)
    E.sheetPair(pairHeld, held)
    widestHere = Math.max(widestHere, Math.abs(E.sheetHere(held) - E.sheetHere(exact)))
    for (const column of [10.3, 77.7, 150.2, 230.9]) {
      for (const row of [28, 45, 62, 80, 95]) {
        E.sheetPlace(grain, exact, column, row)
        const own = E.movingLegFine(pairExact, grain[0], grain[1], grain[2])
        E.sheetCell(cell, held, grain[0], grain[1], grain[2])
        E.sheetPlace(read, held, cell[0], cell[1])
        const got = E.movingLegFine(pairHeld, read[0], read[1], read[2])
        if (own < 0 || got < 0) continue
        lit++
        widest = Math.max(widest, Math.abs(got - own))
      }
    }
    return { lit, widest, widestHere }
  }, (t, cases) => {
    t.above('grains lit both ways, of 120', cases.reduce((sum, one) => sum + one.lit, 0), 100)
    t.below('the blast\'s light-time read for a grain, off the grain\'s own, r_s / c', Math.max(0, ...cases.map(one => one.widest)), 0.002)
    t.below('the blast\'s own light-time to the camera, off its own, r_s / c', Math.max(0, ...cases.map(one => one.widestHere)), 0.002)
  })

  // The sheet table's traces in 60 frames of a pair with a blast out, the Blast Clock held, or running with the scene
  // where `runs`. A trace is counted by its clear of the table's colour, four numbers (its depth after, one): the
  // viewport at the table's size is set twice a trace (the blast's light front)
  function sheetTraces (settings, runs = false) {
    const calls = []
    const { scene, input } = sceneOf(m, { companionSize: 0.7, blast: 3, ...settings }, { calls })
    for (let frame = 0; frame < 60; frame++) {
      scene.advance(1 / 60, input)
      if (runs) input.settings.blast += 1 / 60
    }
    if (scene.frame.composite.echoMoving !== 1) return -1
    return calls.filter(([name, args]) => name === 'clearBufferfv' && args[2]?.length === 4).length
  }

  law('The sheet\'s table is traced when its shape moves in the sheet\'s own frame, which a camera turning about itself leaves alone: a pair that stood one way at the blast is traced once under the camera\'s sway, and one whose Blast Clock is held, a blast at another moment each frame, on every frame', t => {
    t.is('traces in 60 frames, a spinning hole\'s pair still (Orbit Speed 0) and the camera still (Hand Float 0)', sheetTraces({ blackHoleSpin: 0.9, companionSpeed: 0, cameraFloat: 0 }), 1)
    t.is('traces in 60 frames, that pair still under the default Hand Float', sheetTraces({ blackHoleSpin: 0.9, companionSpeed: 0 }), 1)
    t.is('traces in 60 frames, a pair turning and the Blast Clock running with the scene, under the default Hand Float', sheetTraces({}, true), 1)
    t.is('traces in 60 frames, that pair turning and the Blast Clock held', sheetTraces({}), 60)
  })

  // The pair at the blast is the clock's: where the main hole's spin turns the orbit's plane (Precession 1, nature's:
  // 5e-5 rad a frame at Spin 0.9), or the waves close the gap (Inspiral 1), every frame's clock takes the pair back to
  // one pair at the blast (the frame's own axis takes it to another each frame)
  law('A pair whose plane its hole\'s spin turns, or whose gap the waves close, stood one way at the blast: with the Blast Clock running with the scene its sheet\'s table is traced once', t => {
    t.is('traces in 60 frames, a pair turning round a main hole of Spin 0.9, the Blast Clock running', sheetTraces({ blackHoleSpin: 0.9 }, true), 1)
    t.is('traces in 60 frames, that pair with the second hole at Spin 0.7 too, the Blast Clock running', sheetTraces({ blackHoleSpin: 0.9, companionOwnSpin: 0.7 }, true), 1)
    t.is('traces in 60 frames, the pair round a main hole of Spin 0.9 at Inspiral 1, the Blast Clock running', sheetTraces({ blackHoleSpin: 0.9, companionInspiral: 1 }, true), 1)
    t.is('traces in 60 frames, a pair without spin at Inspiral 1, the Blast Clock running', sheetTraces({ companionInspiral: 1 }, true), 1)
  })

  // The pair stepped as the scene steps it (stepPair, precessPair, and the plane and each spin carried by its own
  // turn: scene.ts), `perSecond` r_s / c of the world's light a second, the plane as its tilt sets it the scene's
  // own x and y; and the clock (pair_clock.ts) laid from its state after the first step, as advance lays it, in the
  // main hole's r_s and r_s / c
  const C = m.pair_clock.PAIR_CLOCK
  const { SHADOW_RADII } = m.units
  function steppedPair ({ size, distance, closest, inspiral, share, spin1, spin2, speed = 1, perSecond = 39, frames, dt = 1 / 60 }) {
    const { CARRIED, closingSpan, createPair, stepPair, precessPair, carry } = m.companion
    const pair = createPair()
    const plane = new Float64Array(9)
    const spins = new Float64Array(6)
    const states = []
    for (let frame = 0; frame <= frames; frame++) {
      stepPair(pair, size, distance, speed, 0, perSecond, dt, (frame + 1) * dt, closest, inspiral, 0, 0, Math.hypot(...spin1), Math.hypot(...spin2))
      if (share > 0) precessPair(pair, size, speed, perSecond, dt, share, 0, 0, 1, ...spin1, ...spin2)
      carry(pair.carried, CARRIED.plane, 1, 0, 0, plane, 0)
      carry(pair.carried, CARRIED.plane, 0, 1, 0, plane, 3)
      carry(pair.carried, CARRIED.plane, 0, 0, 1, plane, 6)
      carry(pair.carried, CARRIED.first, spin1[0], spin1[1], spin1[2], spins, 0)
      carry(pair.carried, CARRIED.second, spin2[0], spin2[1], spin2[2], spins, 3)
      const at = (x, y) => [0, 1, 2].map(c => (x * plane[c] + y * plane[3 + c]) * SHADOW_RADII)
      states.push({ first: at(pair.mainX, pair.mainY), second: at(pair.companionX, pair.companionY), spins: Array.from(spins), since: pair.since })
      if (frame === 0) {
        const clock = new Float64Array(C.length)
        const gap = pair.gap * SHADOW_RADII
        const closing = pair.closing / perSecond
        clock[C.kepler] = speed * Math.sqrt((1 + size) / 2)
        clock[C.closing] = closing
        clock[C.floor] = pair.floor
        clock[C.top] = pair.top / perSecond
        clock[C.meet] = pair.meet
        clock[C.merger] = closing > 0 ? closingSpan(gap, pair.meet, closing, clock[C.top]) : Infinity
        clock[C.gap] = gap
        const turn = pair.omega < 0 ? -1 : 1
        clock[C.precess] = share > 0 ? 2 * speed * share / 8 : 0
        clock[C.lean] = turn * size * Math.sqrt(2 / (1 + size))
        clock[C.ratio] = size
        clock[C.share] = 1
        for (let c = 0; c < 3; c++) {
          clock[C.own + c] = spins[c]
          clock[C.own + 3 + c] = size * size * spins[3 + c]
          clock[C.base + c] = plane[6 + c]
          clock[C.line + c] = Math.cos(pair.phase) * plane[c] + Math.sin(pair.phase) * plane[3 + c]
        }
        clock.set(spins, C.spins)
        clock[C.mergedSize] = 1 + size
        states.clock = clock
      }
    }
    return states
  }
  // The Orbit Floor that holds two equal holes, their spins none along the orbit, 5.7 r_s apart (orbitFloor)
  const CLOSEST_PAIR = 5.7 / m.companion.orbitFloor(1, 1, 0, 0)
  const CLOCK_PAIRS = [
    ['the closest equal pair at its Orbit Floor, Inspiral 1, the main hole of Spin 0.9 at 100 degrees to the orbit\'s axis', { size: 1, distance: 5.7 / SHADOW_RADII, closest: CLOSEST_PAIR, inspiral: 1, share: 1, spin1: [0.9 * Math.sin(1.745), 0, 0.9 * Math.cos(1.745)], spin2: [0, 0, 0], frames: 150 }],
    ['Size 0.7 at Distance 8 above its floor, Inspiral 300, both holes spinning off the axis', { size: 0.7, distance: 8, closest: 1.1, inspiral: 300, share: 1, spin1: [0.5, -0.6, 0.3], spin2: [0, 0.7, 0], frames: 120 }],
    ['the same pair at Inspiral 0 and Precession 40', { size: 0.7, distance: 8, closest: 1.1, inspiral: 0, share: 40, spin1: [0.5, -0.6, 0.3], spin2: [0, 0.7, 0], frames: 120 }],
    ['the closest equal pair at Inspiral 1 without spin, through its merger', { size: 1, distance: 5.7 / SHADOW_RADII, closest: CLOSEST_PAIR, inspiral: 1, share: 0, spin1: [0, 0, 0], spin2: [0, 0, 0], frames: 240 }]
  ]

  // The first of CLOCK_PAIRS as light meets it: its holes as the scene's first step lays them and its clock
  function closingPair () {
    const states = steppedPair({ ...CLOCK_PAIRS[0][1], frames: 0 })
    const pair = lightPair(E, { spins: [states[0].spins.slice(0, 3), states[0].spins.slice(3)] })
    pair.set(states[0].first, P.first)
    pair.set(states[0].second, P.second)
    pair.set(states.clock, P.clock)
    return pair
  }

  law('The pair\'s clock that light keeps lays the holes where the scene\'s own steps lay them: Peters\' closing with the phase it turns and the Orbit Floor, the plane carried by the spins\' precession and the spins with it, one hole once the two have merged', CLOCK_PAIRS, (t, [name, pair]) => {
    const states = steppedPair(pair)
    const out = new Float64Array(m.pair_clock.CLOCK_HOLES.length)
    const H = m.pair_clock.CLOCK_HOLES
    let place = 0
    let spin = 0
    let merged = 0
    let one = 0
    for (let frame = 1; frame < states.length; frame++) {
      m.pair_clock.clockHoles(states.clock, 0, 0, 0, 0, 1, pair.size, frame / 60 * 39, out)
      const state = states[frame]
      if (state.since >= 0) {
        merged++
        if (out[H.sizes + 1] === 0) one++
        continue
      }
      for (let h = 0; h < 2; h++) {
        const want = h === 0 ? state.first : state.second
        place = Math.max(place, Math.hypot(out[H.places + 3 * h] - want[0], out[H.places + 3 * h + 1] - want[1], out[H.places + 3 * h + 2] - want[2]))
        spin = Math.max(spin, Math.hypot(...[0, 1, 2].map(c => out[H.spins + 3 * h + c] - state.spins[3 * h + c])))
      }
    }
    t.below(`${name}: a hole's place off the scene's, r_s`, place, 1e-6)
    t.below(`${name}: a hole's spin off the scene's`, spin, 1e-7)
    if (merged > 0) t.is(`${name}: frames past the merger with one hole, of ${merged}`, one, merged)
  })

  law('The holes\' velocity, acceleration and its rate the clock hands light are the rates of the places it lays: against differences of them', CLOCK_PAIRS, (t, [name, pair]) => {
    const states = steppedPair({ ...pair, frames: 0 })
    const { clockHoles, CLOCK_HOLES: H } = m.pair_clock
    const at = tau => Array.from(clockHoles(states.clock, 0, 0, 0, 0, 1, pair.size, tau, new Float64Array(H.length)))
    // Each rate by central differences over a step that leaves the doubles' rounding under a millionth of it
    const steps = [1e-3, 1e-2, 5e-2]
    const worst = [0, 0, 0]
    const scale = [0, 0, 0]
    for (const tau of [0, 7.3, 31]) {
      if (at(tau + 0.2)[H.sizes + 1] === 0) continue
      const near = r => [-2, -1, 0, 1, 2].map(k => at(tau + k * steps[r]))
      const p = [near(0), near(1), near(2)]
      for (let c = 0; c < 6; c++) {
        const rates = [
          (p[0][3][c] - p[0][1][c]) / (2 * steps[0]),
          (p[1][3][c] - 2 * p[1][2][c] + p[1][1][c]) / steps[1] ** 2,
          (p[2][4][c] - 2 * p[2][3][c] + 2 * p[2][1][c] - p[2][0][c]) / (2 * steps[2] ** 3)
        ]
        for (let r = 0; r < 3; r++) {
          const given = p[0][2][[H.speeds, H.falls, H.jerks][r] + c]
          worst[r] = Math.max(worst[r], Math.abs(given - rates[r]))
          scale[r] = Math.max(scale[r], Math.abs(given))
        }
      }
    }
    t.below(`${name}: the velocity off its places' rate, of its largest`, worst[0] / scale[0], 1e-6)
    t.below(`${name}: the acceleration off the velocity's rate, of its largest`, worst[1] / scale[1], 1e-5)
    t.below(`${name}: the acceleration's rate off its rate, of its largest`, worst[2] / scale[2], 1e-4)
  })

  // Both holes at Spin 0.998 along the axis have their horizons meet nearest: at Inspiral 300 Peters' law alone closes
  // such a gap at 5.2 c and 800 c where the horizons meet. Each at both ends of Orbit Speed, read off its slider, whose
  // time runs the pair against the world's light
  const { min: speedLeast, max: speedMost } = m.simulation_specs.SIMULATION_SETTING_SPECS.companionSpeed
  const LAST_SECONDS = [speedLeast, speedMost].flatMap(speed => [
    [`the closest pair at Inspiral 1, Spin 0.9 100 degrees off the axis, Orbit Speed ${speed}`, { ...CLOCK_PAIRS[0][1], speed }],
    [`the closest pair at Inspiral 300, Spin 0.9 100 degrees off the axis, Orbit Speed ${speed}`, { ...CLOCK_PAIRS[0][1], inspiral: 300, speed }],
    [`the closest pair at Inspiral 300, both holes at Spin 0.998 along the axis, Orbit Speed ${speed}`, { ...CLOCK_PAIRS[3][1], inspiral: 300, share: 1, spin1: [0, 0, 0.998], spin2: [0, 0, 0.998], speed }]
  ])

  law('No hole of a pair moves at or past light (E42, E50): every hole speed the clock hands light over the last second before the closest pair merges, at Inspiral 1 and 300 and at both ends of Orbit Speed, a hundred thousand moments of it, below light\'s', LAST_SECONDS, (t, [name, pair]) => {
    const states = steppedPair({ ...pair, frames: 0 })
    const { clockHoles, clockMerger, CLOCK_HOLES: H } = m.pair_clock
    const out = new Float64Array(H.length)
    const merger = clockMerger(states.clock, 0)
    // A second of the scene is 39 r_s / c of the world's light
    const from = Math.max(merger - 39, 0)
    let fastest = 0
    for (let k = 0; k < 1e5; k++) {
      clockHoles(states.clock, 0, 0, 0, 0, 1, pair.size, from + (merger - from) * k / 1e5, out)
      fastest = Math.max(fastest, Math.hypot(out[H.speeds], out[H.speeds + 1], out[H.speeds + 2]), Math.hypot(out[H.speeds + 3], out[H.speeds + 4], out[H.speeds + 5]))
    }
    t.above(`${name}: r_s / c to the merger`, merger, 0)
    t.below(`${name}: the fastest hole, in light's speed`, fastest, 1)
  })

  // The clock's table (clockTable of pair_clock.ts), which the card reads where it would work the clock out, against
  // the clock in doubles: its text read by the GLSL model in doubles, the table's own error, and as a card under
  // Direct3D, with a card's floats. The clocks:
  // - the scenes the composite is timed in (docs/composite_cost.md; the turning pair's clock is off, its holes on their
  //   circle), each over the light its composite's rays follow back;
  // - the stepped pairs above, over a run to half an r_s / c before their merger, closer than which a card's float of
  //   t_c - t holds the gap's rates no better than the clock worked out on the card did.
  // Each number of a hole against its largest over the run. Read in doubles the table holds the place, the velocity and
  // the acceleration within one of a float's roundings, 2^-24 of themselves, the acceleration's rate within two and the
  // spins within 1.6 (bars of two and four); a card's floats make 1.6 to 144 times that of it
  const CLOCK_SCENES = [
    ['the pair round a main hole of Spin 0.9', { blackHoleSpin: 0.9 }],
    ['that pair with the second hole at Spin 0.7 too', { blackHoleSpin: 0.9, companionOwnSpin: 0.7 }],
    ['the pair at Inspiral 1', { companionInspiral: 1 }]
  ]
  const tableCases = () => [
    ...CLOCK_SCENES.map(([name, settings]) => {
      const { scene, input } = sceneOf(m, { companionSize: 0.7, blast: 3, ...settings })
      for (let frame = 0; frame < 3; frame++) scene.advance(1 / 60, input)
      const c = scene.frame.composite
      return [name, { clock: Float64Array.from(c.echoClock), size: 0.7, from: -c.echoSince, to: c.lightCrossTime * c.echoSince + 100 }]
    }),
    ...CLOCK_PAIRS.map(([name, pair]) => [name, { clock: steppedPair({ ...pair, frames: 0 }).clock, size: pair.size, from: -30, to: 400 }])
  ]
  law('The clock\'s table lays the holes where the pair\'s clock does: read between its moments by Hermite\'s quintic, a hole\'s place, velocity and acceleration within two of a float\'s roundings of their own, that one\'s rate and the spins within four, each under what a card\'s floats make of the table', t => {
    const { CLOCK_HOLES: H, CLOCK_SPAN, CLOCK_TABLE, CLOCK_TEXTURE_ROWS, PAIR_CLOCK_GLSL, clockHoles, clockTable, clockTableRows } = m.pair_clock
    const text = ['X', 'Y', 'Z', 'A', 'B'].map(name => `uniform vec4 u_clock${name};`).join('\n') + '\n' + cutFunction(PAIR_CLOCK_GLSL, 'clockHoles').text
    const readers = [['read in doubles', readGlsl(text)], ['in a card\'s floats', readGlsl(text, CARD)]]
    const run = 'vec3 p1; vec3 p2; vec3 v1; vec3 v2; vec3 w1; vec3 w2; vec3 j1; vec3 j2; vec3 s1; vec3 s2; vec2 sizes; ' +
      'clockHoles(u_clockX, u_clockY, u_clockZ, u_clockA, u_clockB, vec3(0.0), vec2(1.0, size), tau, p1, p2, v1, v2, w1, w2, j1, j2, s1, s2, sizes);'
    const gives = ['p1', 'p2', 'v1', 'v2', 'w1', 'w2', 'j1', 'j2', 's1', 's2'].flatMap(name => ['x', 'y', 'z'].map(c => `${name}.${c}`))
    const groups = [['place', H.places], ['velocity', H.speeds], ['acceleration', H.falls], ['acceleration\'s rate', H.jerks], ['spin', H.spins]]
    const block = new Float32Array(CLOCK_TABLE.rows * CLOCK_TABLE.columns * 4)
    const span = new Float64Array(CLOCK_SPAN.length)
    const worst = readers.map(() => groups.map(() => 0))
    let columns = 0
    for (const [name, { clock, size, from, to }] of tableCases()) {
      const used = clockTable(clock, 0, from, to, 0, block, span)
      columns = Math.max(columns, used)
      const whole = new Float32Array(CLOCK_TEXTURE_ROWS * CLOCK_TABLE.columns * 4)
      whole.set(block)
      const sent = clockTableRows(span, new Float64Array(20))
      const uniforms = Object.fromEntries(['X', 'Y', 'Z', 'A', 'B'].map((part, k) => [`u_clock${part}`, Array.from(sent.subarray(4 * k, 4 * k + 4))]))
      uniforms.u_clockTable = glslTable(CLOCK_TABLE.columns, CLOCK_TEXTURE_ROWS, whole, { channels: 4 })
      const merger = span[CLOCK_SPAN.merger]
      const end = Math.min(to, merger - 0.5)
      const taus = Array.from({ length: 160 }, (_, i) => from + (end - from) * (i + 0.37) / 160)
      const want = taus.map(tau => Array.from(clockHoles(clock, 0, 0, 0, 0, 1, size, tau, new Float64Array(H.length))))
      const largest = groups.map(([, at]) => Math.max(...want.flatMap(one => one.slice(at, at + 6).map(Math.abs))))
      readers.forEach(([, read], r) => {
        taus.forEach((tau, i) => {
          const got = read({ size, tau }, run, gives, uniforms)
          groups.forEach(([, at], g) => {
            for (let c = 0; c < 6; c++) {
              const off = Math.abs(got[at + c] - want[i][at + c])
              worst[r][g] = Math.max(worst[r][g], largest[g] > 0 ? off / largest[g] : 0)
            }
          })
        })
      })
      t.above(`${name}: the table's columns`, used, 1)
    }
    const rounding = 2 ** -24
    groups.forEach(([group], g) => {
      t.below(`read in doubles: a hole's ${group} off the clock's, of its largest over the run`, worst[0][g], (g < 3 ? 2 : 4) * rounding)
      t.below(`in a card's floats: a hole's ${group} off the clock's, of its largest over the run`, worst[1][g], [1e-6, 6e-6, 1.3e-5, 2e-5, 7e-7][g])
      t.above(`in a card's floats against read in doubles: the ${group}'s error, how many times over`, worst[1][g] / worst[0][g], 1)
    })
    t.below('the columns the longest table took', columns, CLOCK_TABLE.columns)
  })

  // The echo and the sky it stands on: the march's light at a pixel, in the card's steps, against light followed through the
  // metric's differences to the sheet, by the echo's own pair (heardField) and by the one the sky's rays are held to
  // (pairSeen's turning pair, its clock its own)
  const SKY_SCENES = [
    ['two equal holes at Distance 2.2, the closest their Orbit Floor lets them turn', { companionSize: 1, companionDistance: 2.2 }],
    ['the same with the main hole at Spin 0.9 and the second at 0.7', { companionSize: 1, companionDistance: 2.2, blackHoleSpin: 0.9, companionOwnSpin: 0.7 }],
    ['a second hole of a third the size at Distance 2.2, edge on', { companionSize: 0.33, companionDistance: 2.2, companionTilt: 90 }],
    ['a pair of Size 0.7 at Distance 8', { companionSize: 0.7, companionDistance: 8 }]
  ]
  law('The echo of a blast round a moving pair and the sky it stands on are bent by one field: where a pixel\'s light met the dust\'s sheet, by the march in the card\'s steps, against the same light followed through the pair\'s metric in differences, each hole heard from its retarded moment, and against the light the sky is held to there', SKY_SCENES, (t, [name, settings]) => {
    const F = m.blast_echo.ECHO_PAIR_FRAME
    const scene = { blast: 3, fieldEnabled: false, cameraYaw: 0, cameraPitch: 0, cameraFloat: 0, companionWaves: 0, gridSheet: 0, ...settings }
    const { composite, frame, pair, width, height, look } = echoSeen(m, scene)
    t.is(`${name}: the echo is the moving pair's`, composite.echoMoving, 1)
    const light = lightFrom(heardField(m, pair), frame[F.sight])
    const seen = pairSeen(m, scene)
    const sheet = frame.subarray(F.sheet, F.sheet + 3)
    const level = frame[F.sheet + 3]
    const hit = new Float64Array(H.length)
    const off = []
    const late = []
    const sky = []
    let parted = 0
    const pixel = p => [seen.focal * p[0] / p[2], seen.focal * p[1] / p[2]]
    for (let y = 67; y < height; y += 135) {
      for (let x = 60; x < width; x += 120) {
        const way = look(x, y)
        const length = Math.hypot(...way)
        const v = [0, 1, 2].map(r => (way[0] * frame[F.look + 3 * r] + way[1] * frame[F.look + 3 * r + 1] + way[2] * frame[F.look + 3 * r + 2]) / length)
        const state = E.movingMarch(pair, [0, 0, 0], v, frame[F.slow] * frame[F.sight], -1, sheet, level, E.MOVING_CAMERA_CARD, hit)
        const own = light.toPlane(way, sheet, level, 1e-7)
        if (!own || state !== 1) {
          if (Boolean(own) !== (state === 1)) parted++
          continue
        }
        const place = [hit[H.place], hit[H.place + 1], hit[H.place + 2]]
        off.push(Math.hypot(...place.map((c, i) => c - own.place[i])))
        late.push(Math.abs(hit[H.time] - own.time))
        const under = seen.turning.toPlane(way, sheet, level, 1e-7)
        if (under) sky.push(Math.hypot(...pixel(place).map((c, i) => c - pixel(under.place)[i])))
      }
    }
    const at = (list, share) => [...list].sort((a, b) => a - b)[Math.floor(share * list.length)]
    t.above(`${name}: pixels whose light met the sheet`, off.length, 50)
    t.below(`${name}: pixels lit in one of the two alone`, parted, 2)
    t.below(`${name}: how far off the light's place on the sheet, nineteen in twenty of them, r_s`, at(off, 0.95), 0.02)
    t.below(`${name}: nineteen in twenty of their light-times, r_s / c`, at(late, 0.95), 0.02)
    t.below(`${name}: how far off the sky's light there, on the median, pixels`, at(sky, 0.5), 1)
    t.below(`${name}: nineteen in twenty of them, pixels`, at(sky, 0.95), 1)
  })

  // The coarse grid of the camera's rays (echoMovingSeen): the bench's two frames round a pair that moves or spins,
  // laid as the renderer lays them from what `advance` hands it. Each pixel of windows over the picture is read as the
  // composite reads it (the card's text of the read, echoGridBlend, run here on the grid's rays) against its own ray
  // followed by the march's twin at the card's share
  const GRID_SCENES = [
    ['round the pair of Size 0.7 at Distance 8 that turns', { blast: 3, companionSize: 0.7 }],
    ['round it with the main hole at Spin 0.9 and the second at 0.7', { blast: 3, companionSize: 0.7, blackHoleSpin: 0.9, companionOwnSpin: 0.7 }]
  ]
  law('The coarse grid of the camera\'s rays round a pair that moves or spins reads a pixel between its rays within the bar of the pixel\'s own ray (0.02 r_s of its place on the sheet and r_s / c of its light-time, echoMovingGrain\'s), and reads dark under a thousandth of the pixels whose own ray meets the sheet', GRID_SCENES, (t, [name, settings]) => {
    const B = m.blast_echo
    const F = B.ECHO_PAIR_FRAME
    const { composite: c, frame, pair, width, height, look: lookAt } = echoSeen(m, settings)
    t.is(`${name}: the echo is the moving pair's`, c.echoMoving, 1)
    const hit = new Float64Array(H.length)
    const way = new Float64Array(3)
    // A pixel's ray (echoMovingRay): its place on the sheet and light-time, the time -1 where it meets none, or
    // null where it does not face the sheet
    const ray = (x, y) => {
      const look = lookAt(x, y)
      const length = Math.hypot(...look)
      const facing = (look[0] * frame[F.sheet] + look[1] * frame[F.sheet + 1] + look[2] * frame[F.sheet + 2]) / length
      if (facing <= 0) return null
      for (let r = 0; r < 3; r++) way[r] = (look[0] * frame[F.look + r] + look[1] * frame[F.look + 3 + r] + look[2] * frame[F.look + 6 + r]) / length
      const state = E.movingMarch(pair, [0, 0, 0], way, frame[F.slow] * frame[F.sight], -1, frame.subarray(F.sheet, F.sheet + 3), frame[F.sheet + 3],
        E.MOVING_CAMERA_CARD, hit)
      return state > 0 ? [hit[H.place], hit[H.place + 1], hit[H.place + 2], hit[H.time]] : [0, 0, 0, -1]
    }
    const read = readGlsl(cutFunction(E.ECHO_MOVING_READ_GLSL, 'echoGridBlend', ['echoGridBend']).text)
    const names = Array.from({ length: 12 }, (_, k) => `vec4(r${4 * k}, r${4 * k + 1}, r${4 * k + 2}, r${4 * k + 3})`)
    const run = `vec4 got = echoGridBlend(${names.join(', ')}, vec2(sx, sy));`
    const gives = ['got.x', 'got.y', 'got.z', 'got.w']
    // 80 windows of 16 by 16 pixels over the picture, placed by a fixed sequence, the grid's rays round each
    let seed = 7
    const next = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    let facing = 0
    let between = 0
    let darkLit = 0
    let place = 0
    let time = 0
    for (let w = 0; w < 80; w++) {
      const x0 = 2 * Math.floor(next() * (width / 2 - 8))
      const y0 = 2 * Math.floor(next() * (height / 2 - 8))
      const grid = new Map()
      // Texel k of the grid, the ray of the pixel 2 (k - 1) each way
      const texel = (kx, ky) => {
        const key = `${kx},${ky}`
        if (!grid.has(key)) grid.set(key, ray(2 * (kx - 1), 2 * (ky - 1)) ?? [0, 0, 0, -1])
        return grid.get(key)
      }
      for (let y = y0; y < y0 + 16; y++) {
        for (let x = x0; x < x0 + 16; x++) {
          const own = ray(x, y)
          if (!own) continue
          facing++
          const kx = Math.floor(x / 2) + 1
          const ky = Math.floor(y / 2) + 1
          const sx = 0.5 * (x - 2 * (kx - 1))
          const sy = 0.5 * (y - 2 * (ky - 1))
          if (sx + sy === 0) continue
          const stencil = [[-1, 0], [0, 0], [1, 0], [2, 0], [-1, 1], [0, 1], [1, 1], [2, 1], [0, -1], [0, 2], [1, -1], [1, 2]].map(([dx, dy]) => texel(kx + dx, ky + dy))
          const inputs = { sx, sy }
          stencil.forEach((one, k) => one.forEach((value, i) => { inputs[`r${4 * k + i}`] = value }))
          const got = read(inputs, run, gives)
          if (got[3] < -1.5) continue
          if (got[3] < 0) {
            if (own[3] >= 0) darkLit++
            continue
          }
          between++
          if (own[3] < 0) {
            place = Infinity
            continue
          }
          place = Math.max(place, Math.hypot(got[0] - own[0], got[1] - own[1], got[2] - own[2]))
          time = Math.max(time, Math.abs(got[3] - own[3]))
        }
      }
    }
    t.above(`${name}: of the pixels facing the sheet, the share read between the grid's rays`, between / facing, 0.6)
    t.below(`${name}: the farthest a pixel read between the grid's rays stands from its own ray's place, r_s`, place, 0.02)
    t.below(`${name}: and from its own ray's light-time, r_s / c`, time, 0.02)
    t.below(`${name}: the share read dark whose own ray meets the sheet`, darkLit / facing, 0.001)
  })

  law('Light hears each hole of a turning pair from where it stood at the light\'s retarded moment, |x - X(t - delay)| = delay, beside it and far off alike: the start of a march, four rounds, against the moment solved to the last digit, and the hole heard at its place then carried on at its velocity then', t => {
    const R = m.pair_metric
    const K = m.pair_light_field.LIGHT_HEARD
    const pair = lightPair(E)
    const time = 7.1
    let solved = 0
    let rounds = 0
    for (const x of [[40, 25, -10], [-300, 120, 60], [5, 900, -200], [14, -9, 3], [2, 1, 0.4], [-3, 2, 1], [1, -2, -2]]) {
      const fine = Float64Array.from(E.hearLight(pair, x, time, 30))
      const start = Float64Array.from(E.hearLight(pair, x, time))
      for (let a = 0; a < 2; a++) {
        const delay = fine[K.delays + a]
        const then = E.layLightPair(pair, time - delay, new Float64Array(R.PAIR_ROW))
        const place = [0, 1, 2].map(c => then[R.PAIR_PLACES + 3 * a + c])
        solved = Math.max(solved, Math.abs(Math.hypot(x[0] - place[0], x[1] - place[1], x[2] - place[2]) - delay))
        solved = Math.max(solved, ...[0, 1, 2].map(c => Math.abs(x[c] - fine[K.from + 3 * a + c] - place[c] - delay * then[R.PAIR_SPEEDS + 3 * a + c])))
        rounds = Math.max(rounds, Math.abs(start[K.delays + a] - delay))
      }
    }
    t.below('the farthest the moment solved stands off its equation, r_s', solved, 1e-9)
    t.below('the farthest a march\'s start leaves the retarded moment off the one solved, r_s / c', rounds, 1e-9)
  })
}
