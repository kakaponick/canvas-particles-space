// A struck horizon's ringing: the tones of a hole of any spin (src/lib/ringdown.ts, read from the table
// scripts/ringdown/build.mjs solves by Leaver's method), the strike split into them (src/lib/ring_modes.ts),
// each tone's ratio of its wave to its shape (the table scripts/ringdown/strain.mjs solves from Teukolsky's
// equation), and what `advance` hands the composite pass of it (src/lib/scene.ts, read through stand_in.mjs).
import { AT_REST, frameOf } from './stand_in.mjs'
import { COS, swsh, zerilliRatio } from '../ringdown/strain.mjs'
import { C2, SHADOW, contract, farAgainstRay, harmonicTensor, toneQuadrupole } from '../ringdown/bend.mjs'
import { leaningField, tracedBend, vacuumResidual } from '../ringdown/bend_curved.mjs'
import { KAPPA, OMEGA, cameraState, farTurn, lightKick, pixelDirection, screenShift, seenTurn, strikeTensor, struckQuadrupole } from '../ringdown/camera_wave.mjs'

export default function ringing ({ law }, m) {
  const { kerrTone, RINGDOWN_PHYSICAL_FREQUENCY, RINGDOWN_PHYSICAL_DECAY, getRingdownTiming } = m.ringdown
  const { RING_TERM_FLOATS, RING_TONES, createRing, ringBend, ringForms, ringOval, ringQuadrupole, ringShape, ringTone, shapeForm, strikeRing } = m.ring_modes

  // The fundamental l = 2 modes of a hole of spin a, M omega, as Berti, Cardoso and Starinets (2009) publish
  // them: n1l2m<m>.dat and n1l2mm<-m>.dat of their tables of l = 2 (centra.tecnico.ulisboa.pt/grit,
  // Webpagecodes/l2.tar.gz), ten digits, where their tables hold. Toward an extremal hole they part from
  // Leaver's method run to convergence, the more the lower m: by 1e-9 to spin 0.9 for every m, and at 0.998 by
  // 2e-8 for m = 2, 3e-6 for m = 1 and 3e-3 for m = -2, growing smoothly from 0.95, where the solver's modes
  // do not move between 4 000 and 60 000 terms of the radial fraction and theirs swing near 1 (m = -2:
  // 0.2908 at 0.998, 0.2076 at 0.9999). There the modes are the solver's own (scripts/ringdown/leaver.mjs,
  // 4 000 terms)
  const PUBLISHED = [
    [2, [[0, 0.3736716844, -0.08896231569], [0.15, 0.3943329877, -0.08852826817], [0.3, 0.4195266818, -0.08772927189],
      [0.45, 0.4514022072, -0.08632116552], [0.6, 0.4940447818, -0.08376520217], [0.75, 0.5568173913, -0.07860254372],
      [0.9, 0.6716142721, -0.06486923589], [0.95, 0.7463199987, -0.05314900800], [0.99, 0.8708926587, -0.02939042421],
      [0.995, 0.9056636997, -0.02191069875], [0.998, 0.9385235726, -0.01453396591]]],
    [1, [[0.3, 0.3973303974, -0.08799516823], [0.6, 0.4359684716, -0.08456418204], [0.9, 0.5162914042, -0.06980434566],
      [0.99, 0.5727486108, -0.04620837946]]],
    [0, [[0.3, 0.3769850625, -0.08835327799], [0.6, 0.3880539184, -0.08599466937], [0.9, 0.4120044663, -0.07848269543]]],
    [-1, [[0.3, 0.3583663120, -0.08876275895], [0.6, 0.3489106789, -0.08756619697], [0.9, 0.3443587131, -0.08486496024]]],
    [-2, [[0.3, 0.3413329256, -0.08918455000], [0.6, 0.3167839927, -0.08889174478], [0.9, 0.2972442136, -0.08828065907]]]
  ]
  const SOLVED = [
    [1, [[0.95, 0.5426930312, -0.06137210548], [0.998, 0.5797952958, -0.04007760276]]],
    [0, [[0.95, 0.4181592598, -0.07570073729], [0.99, 0.4236845947, -0.07270079157], [0.998, 0.4248507062, -0.07199040762]]],
    [-1, [[0.95, 0.3440493756, -0.08417366491], [0.99, 0.3438896450, -0.08355055704], [0.998, 0.3438668020, -0.08341774383]]],
    [-2, [[0.95, 0.2943541825, -0.08815595591], [0.99, 0.2921066986, -0.08805227616], [0.998, 0.2916638397, -0.08803114132]]]
  ]

  law('A hole of spin a rings in its five l = 2 modes as Berti, Cardoso and Starinets publish them, and toward an extremal hole as Leaver\'s method gives them, to Black Hole Spin\'s top', t => {
    // The table holds Leaver's modes to 6e-8 of themselves between its nodes (scripts/ringdown/build.mjs), and
    // the solver gives the published ten digits to some 1e-9
    const tone = { pitch: 0, fade: 0 }
    for (const [source, list] of [['published', PUBLISHED], ['solved', SOLVED]]) {
      for (const [mode, rows] of list) {
        for (const [spin, pitch, fade] of rows) {
          kerrTone(spin, 2, mode, tone)
          t.within(`m = ${mode}: its pitch M omega at spin ${spin}, ${source}`, tone.pitch, pitch, 1e-7)
          t.within(`m = ${mode}: how fast it fades, M omega's imaginary part, at spin ${spin}, ${source}`, -tone.fade, fade, 1e-7)
        }
      }
    }
  })

  // The fundamental modes of l = 3, 4 and 5, which a merger's ringing reads (merger_ring.ts), as Berti, Cardoso
  // and Starinets publish them (n1l<l>m<m>.dat and n1l<l>mm<-m>.dat of l3.tar.gz, l4.tar.gz and l5.tar.gz):
  // every row of spin 0.3, 0.6, 0.9, 0.95 and 0.99 within 1e-7 of the solver, which leaves out the extremal
  // rows of m below 0, where they part from Leaver's method run to convergence as at l = 2 (by 4e-7 to 2e-5 at
  // 0.99), and (5,2) at 0.9 and past, whose fade their table gives 2.3e-7 off a solver that 8 000 terms do not move
  const PUBLISHED_HIGHER = [
    [3, 3, [[0.3, 0.6720860938, -0.0912665948], [0.6, 0.7862226687, -0.0863848547], [0.9, 1.0446370930, -0.0654629044], [0.95, 1.1499828840, -0.0533881177], [0.99, 1.3230831160, -0.0294026680]]],
    [3, 2, [[0.3, 0.6479580761, -0.0915247948], [0.6, 0.7228019691, -0.0872799594], [0.9, 0.8761828189, -0.0689047305], [0.95, 0.9293747380, -0.0582675127], [0.99, 0.9991403542, -0.0371297747]]],
    [3, 1, [[0.3, 0.6252217513, -0.0917997708], [0.6, 0.6669938340, -0.0884564354], [0.9, 0.7455254794, -0.0757690970], [0.95, 0.7674929706, -0.0698341808], [0.99, 0.7891673831, -0.0618500687]]],
    [3, 0, [[0.3, 0.6038199676, -0.0920761583], [0.6, 0.6182757462, -0.0896910423], [0.9, 0.6486738425, -0.0825493978], [0.95, 0.6563479672, -0.0800762032], [0.99, 0.6632788704, -0.0774934824]]],
    [3, -1, [[0.3, 0.5836864831, -0.0923400751], [0.6, 0.5758405696, -0.0907910743], [0.9, 0.5757959252, -0.0872353114], [0.95, 0.5766407887, -0.0862824163]]],
    [3, -2, [[0.3, 0.5647493640, -0.0925799227], [0.6, 0.5387961177, -0.0916444316], [0.9, 0.5190523175, -0.0899577377], [0.95, 0.5162557011, -0.0895920915]]],
    [3, -3, [[0.3, 0.5469339888, -0.0927867467], [0.6, 0.5062995447, -0.0922136645], [0.9, 0.4734653251, -0.0912867491], [0.95, 0.4685734705, -0.0911099554]]],
    [4, 4, [[0.3, 0.9092416540, -0.0928649575], [0.6, 1.0649813800, -0.0879094193], [0.9, 1.4104161200, -0.0661559808], [0.95, 1.5486232690, -0.0537632941], [0.99, 1.7731362940, -0.0294746608]]],
    [4, 3, [[0.3, 0.8839034153, -0.0930204141], [0.6, 0.9977881029, -0.0885284338], [0.9, 1.2321808550, -0.0684981899], [0.95, 1.3159844620, -0.0568286073], [0.99, 1.4337213070, -0.0332342190]]],
    [4, 2, [[0.3, 0.8597165337, -0.0931868539], [0.6, 0.9368701174, -0.0893375041], [0.9, 1.0835857810, -0.0733050877], [0.95, 1.1281770530, -0.0648501693], [0.99, 1.1770669800, -0.0511433296]]],
    [4, 1, [[0.3, 0.8366445478, -0.0933571315], [0.6, 0.8819704503, -0.0902350047], [0.9, 0.9646703084, -0.0790989140], [0.95, 0.9865542754, -0.0743784571], [0.99, 1.0074372220, -0.0686271827]]],
    [4, 0, [[0.3, 0.8146459136, -0.0935244719], [0.6, 0.8326418054, -0.0911163733], [0.9, 0.8701968417, -0.0841052448], [0.95, 0.8796494269, -0.0817373199], [0.99, 0.8882113117, -0.0792898140]]],
    [4, -1, [[0.3, 0.7936754778, -0.0936827739], [0.6, 0.7883364079, -0.0918997084], [0.9, 0.7940536541, -0.0877356687], [0.95, 0.7963386952, -0.0865848269]]],
    [4, -2, [[0.3, 0.7736858236, -0.0938268025], [0.6, 0.7484819011, -0.0925347348], [0.9, 0.7314421982, -0.0901095741], [0.95, 0.7293322119, -0.0895483050]]],
    [4, -3, [[0.3, 0.7546284404, -0.0939522813], [0.6, 0.7125313093, -0.0929994677], [0.9, 0.6789708546, -0.0915100269], [0.95, 0.6740342200, -0.0912128242]]],
    [4, -4, [[0.3, 0.7364546979, -0.0940559008], [0.6, 0.6799887606, -0.0932920404], [0.9, 0.6342690980, -0.0921955998], [0.95, 0.6274521506, -0.0919931222]]],
    [5, 5, [[0.3, 1.1396823530, -0.0936803815], [0.6, 1.3373388480, -0.0887575273], [0.9, 1.7718795950, -0.0666387687], [0.95, 1.9440291930, -0.0540539751], [0.99, 2.2216752010, -0.0295431275]]],
    [5, 4, [[0.3, 1.1136067550, -0.0937774305], [0.6, 1.2676498960, -0.0891843064], [0.9, 1.5867621350, -0.0682785821], [0.95, 1.7030407850, -0.0560979887], [0.99, 1.8725397720, -0.0316003469]]],
    [5, 3, [[0.3, 1.0885148530, -0.0938841362], [0.6, 1.2033271770, -0.0897573432], [0.9, 1.4258622060, -0.0716642328], [0.95, 1.4975169340, -0.0615588787]]],
    [5, 2, [[0.3, 1.0643803890, -0.0939964122], [0.6, 1.1442182140, -0.0904232621]]],
    [5, 1, [[0.3, 1.0411741710, -0.0941102865], [0.6, 1.0900465880, -0.0911210625], [0.9, 1.1784813620, -0.0809144962], [0.95, 1.2013165000, -0.0768297657], [0.99, 1.2227948270, -0.0720807197]]],
    [5, 0, [[0.3, 1.0188647920, -0.0942220382], [0.6, 1.0404559710, -0.0917949324], [0.9, 1.0853812700, -0.0848353927], [0.95, 1.0966809710, -0.0825143645], [0.99, 1.1069316880, -0.0801270280]]],
    [5, -1, [[0.3, 0.9974192936, -0.0943282975], [0.6, 0.9950515270, -0.0924018279], [0.9, 1.0071998320, -0.0878155904], [0.95, 1.0110838590, -0.0865185994], [0.99, 1.0146810310, -0.0852884199]]],
    [5, -2, [[0.3, 0.9768037572, -0.0944261090], [0.6, 0.9534323917, -0.0929135701], [0.9, 0.9406693311, -0.0899293019], [0.95, 0.9395930414, -0.0892029910], [0.99, 0.9389628257, -0.0885536786]]],
    [5, -3, [[0.3, 0.9569838284, -0.0945129631], [0.6, 0.9152134681, -0.0933153071], [0.9, 0.8833230696, -0.0913317967], [0.95, 0.8788179191, -0.0909101850]]],
    [5, -4, [[0.3, 0.9379251562, -0.0945868016], [0.6, 0.8800378307, -0.0936024207], [0.9, 0.8333196221, -0.0921767059], [0.95, 0.8263832781, -0.0919040417]]],
    [5, -5, [[0.3, 0.9195937569, -0.0946460014], [0.6, 0.8475822409, -0.0937772984], [0.9, 0.7892744089, -0.0925925821], [0.95, 0.7805815764, -0.0923770363]]]
  ]

  law('A hole of spin a rings in its modes of l = 3, 4 and 5 as Berti, Cardoso and Starinets publish them, every m from -l to l', t => {
    const tone = { pitch: 0, fade: 0 }
    let worst = 0
    let where = ''
    for (const [l, mode, rows] of PUBLISHED_HIGHER) {
      for (const [spin, pitch, fade] of rows) {
        kerrTone(spin, l, mode, tone)
        const off = Math.max(Math.abs(tone.pitch - pitch) / pitch, Math.abs(-tone.fade - fade) / Math.abs(fade))
        if (off > worst) {
          worst = off
          where = `l = ${l}, m = ${mode} at spin ${spin}`
        }
      }
    }
    t.below(`the most a pitch or a fade parts from the published one, a share of it (${where}), over ${PUBLISHED_HIGHER.reduce((sum, row) => sum + row[2].length, 0)} rows`, worst, 1e-7)
  })

  law('A horizon rings in the l = 2 mode of a hole without spin, omega M = 0.37367 - 0.08896i, its shadow sqrt(27) M wide', t => {
    // Leaver's five digits; their rounding is 6e-5 of the smaller, which is the precision of the law
    const pitch = 0.37367
    const fade = 0.08896
    const shadow = Math.sqrt(27)
    t.within('wobbles in R / c', RINGDOWN_PHYSICAL_FREQUENCY, pitch * shadow / (2 * Math.PI), 1e-4)
    t.within('R / c for the wobble to fade by e', RINGDOWN_PHYSICAL_DECAY, 1 / (fade * shadow), 1e-4)
    // On a screen: a shadow of 80 px where light runs 600 px a second rings as many radians in one fading,
    // whatever the two lengths
    const timing = getRingdownTiming(1, 1, 80, 600, { frequency: 0, decay: 0 })
    t.within('radians it rings while it fades by e, at Wobble Pitch 1 and Wobble Length 1', 2 * Math.PI * timing.frequency * timing.decay, pitch / fade, 1e-4)
    t.within('seconds it fades by e in, for a shadow of 80 px and light at 600 px / s', timing.decay, 80 / 600 / (fade * shadow), 1e-4)
  })

  // A unit vector, and a plane's two directions at right angles, from angles
  const unit = (tilt, turn) => [Math.sin(tilt) * Math.cos(turn), Math.sin(tilt) * Math.sin(turn), Math.cos(tilt)]
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
  function plane (tilt, turn, roll) {
    const normal = unit(tilt, turn)
    const helper = Math.abs(normal[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]
    const across = cross(helper, normal)
    const length = Math.hypot(...across)
    const e1 = across.map(part => part / length)
    const e2 = cross(normal, e1)
    const first = e1.map((part, axis) => part * Math.cos(roll) + e2[axis] * Math.sin(roll))
    return { first, second: cross(normal, first), normal }
  }
  // The strike's oval P = FF - SS, its six parts
  const struckOval = ({ first: f, second: s }) => [
    f[0] * f[0] - s[0] * s[0], f[0] * f[1] - s[0] * s[1], f[0] * f[2] - s[0] * s[2],
    f[1] * f[1] - s[1] * s[1], f[1] * f[2] - s[1] * s[2], f[2] * f[2] - s[2] * s[2]
  ]
  // A wobble of 1.3 a second that fades by e in 0.7 s, as the default scene's on a 1080p frame
  const PITCH = 2 * Math.PI * 1.3
  const FADE = 1 / 0.7
  function struck (spin, axis, strike, pitch = PITCH, fade = FADE) {
    const ring = createRing()
    strikeRing(ring, spin, ...axis, ...strike.first, ...strike.second, pitch, fade)
    return ring
  }
  const STRIKES = [plane(0, 0, 0), plane(1, 2, 0.4), plane(2.2, -1, 1.3)]
  const AXES = [[0, 0], [0.9, 0.3], [Math.PI / 2, 1.7], [2.6, -2]].map(([tilt, turn]) => unit(tilt, turn))

  law('A hole without spin rings as a bell: its shape is e^{-g t} sin(w t) times the strike\'s oval, about whatever axis it is split', t => {
    const shape = new Float64Array(6)
    for (const strike of STRIKES) {
      const oval = struckOval(strike)
      for (const axis of AXES) {
        const ring = struck(0, axis, strike)
        for (const time of [0.05, 0.31, 1.7]) {
          ringShape(ring, time, shape)
          const swing = Math.exp(-FADE * time) * Math.sin(PITCH * time)
          const worst = Math.max(...oval.map((part, at) => Math.abs(shape[at] - swing * part)))
          t.below(`its shape against the bell's, at ${time} s, axis (${axis.map(part => part.toFixed(2)).join(', ')})`, worst, 1e-12)
        }
      }
    }
  })

  law('A struck hole starts round and moves along the strike alone, at a still hole\'s pace, whatever its spin and its axis', t => {
    // The shape and its speed at the strike from two short steps: Q(h) = Q + h Q' + h^2 Q'' / 2, so Q = 2 Q(h) -
    // Q(2 h) and, with Q = 0, Q' = (4 Q(h) - Q(2 h)) / (2 h), each to h^2 of the next derivative
    const step = 1e-5
    const near = new Float64Array(6)
    const far = new Float64Array(6)
    for (const spin of [0.3, 0.9, 0.998]) {
      for (const axis of AXES) {
        const strike = STRIKES[1]
        const oval = struckOval(strike)
        const ring = struck(spin, axis, strike)
        ringShape(ring, step, near)
        ringShape(ring, 2 * step, far)
        const start = Math.max(...near.map((part, at) => Math.abs(2 * part - far[at])))
        const speed = Math.max(...oval.map((part, at) => Math.abs((4 * near[at] - far[at]) / (2 * step) - PITCH * part)))
        const where = `spin ${spin}, axis (${axis.map(part => part.toFixed(2)).join(', ')})`
        t.below(`its shape at the strike, from two steps, ${where}`, start, 1e-6)
        t.below(`its speed against the pitch times the strike's oval, ${where}`, speed, 1e-6 * PITCH)
      }
    }
  })

  law('Each part of the strike rings in its own tones: struck in its equator a hole rings in m = 2 and -2 alone, struck along its axis in m = 0, 2 and -2', t => {
    const strike = plane(0.8, 0.5, 0.2)
    const norm = (ring, term) => Math.hypot(...ring.shape.slice(term * 12, term * 12 + 12))
    // About the plane's facing every part of the oval turns as m = 2 and -2
    const flat = struck(0.9, strike.normal, strike)
    for (const term of [1, 2, 3]) t.below(`the term of m = ${2 - term} of a hole struck in its equator`, norm(flat, term), 1e-12)
    for (const term of [0, 4]) t.above(`the term of m = ${2 - term} there`, norm(flat, term), 0.1)
    // About its long axis the oval is m = 0 and 2 and -2
    const along = struck(0.9, strike.first, strike)
    for (const term of [1, 3]) t.below(`the term of m = ${2 - term} of a hole struck along its axis`, norm(along, term), 1e-12)
    t.above('the term of m = 0 there', norm(along, 2), 0.1)
    // Each term's tone is the table's, times what Wobble Pitch and Wobble Length make of a still hole's
    const still = kerrTone(0, 2, 2, { pitch: 0, fade: 0 })
    const tone = { pitch: 0, fade: 0 }
    for (let term = 0; term < RING_TONES; term++) {
      kerrTone(0.9, 2, 2 - term, tone)
      t.within(`the pitch of m = ${2 - term} at spin 0.9`, flat.pitch[term], PITCH * tone.pitch / still.pitch, 1e-12)
      t.within('its fade', flat.fade[term], FADE * tone.fade / still.fade, 1e-12)
    }
  })

  law('Without spin the sheet\'s wave is the bell\'s turned by its tone\'s ratio Q: the sheet rises along the oval', t => {
    const terms = new Float32Array(RING_TONES * RING_TERM_FLOATS)
    const sum = (n, time) => {
      let total = 0
      for (let term = 0; term < RING_TONES; term++) {
        const at = term * RING_TERM_FLOATS
        total += ringTone(terms[at], terms[at + 1], terms[at + 2], terms[at + 3], terms[at + 4], terms[at + 5], terms[at + 6], terms[at + 7], n[0], n[1], time)
      }
      return total
    }
    // The sheet at its rest, the equator (1, 0, 0), (0, -1, 0), and a strike in the plane across the line of
    // flight: the bell's shape is Re(i e^{-i omega t}) cos 2 theta, so its wave Re(Q i e^{-i omega t}) cos 2 theta =
    // e^{-g t} (Re Q sin(w t) - Im Q cos(w t)) cos 2 theta
    const rest = { first: [1, 0, 0], second: [0, 1, 0] }
    const ring = struck(0, unit(0.3, 1), rest)
    ringForms(ring, 1, 0, 0, 0, -1, 0, terms, 0)
    const [qRe, qIm] = ring.ratio
    for (const angle of [0, 0.4, 1.9, 3.3]) {
      const time = 0.37
      t.near(`the sheet's rise at ${angle} rad`, sum([Math.cos(angle), Math.sin(angle)], time),
        Math.exp(-FADE * time) * (qRe * Math.sin(PITCH * time) - qIm * Math.cos(PITCH * time)) * Math.cos(2 * angle), 1e-5)
    }
  })

  // Each tone's ratio Q of its strain far away, r h / M in -2Y_2m, to its horizon's shape, the share of the radius
  // its intrinsic curvature stands for in Y_2m, as scripts/ringdown/strain.mjs solves it from Teukolsky's
  // equation, the Teukolsky-Starobinsky identities and the horizon's shear, between the table's nodes (spins
  // 0.5 to 0.998), seven digits. No paper gives it: without spin it is held against Zerilli's function and the
  // metric in Regge and Wheeler's gauge (Hopper and Evans 2010; Martel and Poisson 2005), solved here afresh
  const SOLVED_RATIOS = [
    [2, [[0.5, -3.1015586, -1.8488022], [0.9, 3.2407998, -1.8046579], [0.95, 2.3221149, 2.5671554], [0.99, -0.7546648, -2.3754873], [0.998, -0.4159180, 1.5490516]]],
    [1, [[0.5, -2.8711593, -1.9506468], [0.9, 1.8425309, -2.0667744], [0.95, 2.3459036, -0.0899768], [0.99, 0.1693581, 1.4366172], [0.998, -0.6011597, 0.7183965]]],
    [0, [[0.5, -2.9241488, -1.9514584], [0.9, 0.3570152, -2.7335281], [0.95, 1.2164445, -2.1264793], [0.99, 1.7686642, -0.9034116], [0.998, 1.7416111, -0.3527603]]],
    [-1, [[0.5, -3.2214404, -1.9407631], [0.9, -1.4044785, -3.2779552], [0.95, -0.7936411, -3.3489319], [0.99, 0.0045770, -3.2245611], [0.998, 0.3294784, -3.0922268]]],
    [-2, [[0.5, -3.7717118, -1.9553711], [0.9, -4.3664819, -3.9010903], [0.95, -4.6485955, -4.3952204], [0.99, -5.2106678, -4.9378873], [0.998, -5.5393210, -5.0802198]]]
  ]
  law('A struck hole\'s wave is as strong as its tones make it: each tone\'s strain far away against its horizon\'s shape is Teukolsky\'s, and Zerilli\'s without spin', t => {
    const still = kerrTone(0, 2, 2, { pitch: 0, fade: 0 })
    const zerilli = zerilliRatio([still.pitch, -still.fade]).Q
    const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.hypot(b[0], b[1])
    const terms = [2, 1, 0, -1, -2]
    const still0 = struck(0, unit(0.3, 1), STRIKES[1])
    for (let term = 0; term < 5; term++) {
      t.below(`without spin, m = ${terms[term]}: Q against Zerilli's ${zerilli[0].toFixed(6)} ${zerilli[1].toFixed(6)} i, apart`, apart([still0.ratio[2 * term], still0.ratio[2 * term + 1]], zerilli), 1e-6)
    }
    // Between the nodes the table holds the solver to 2.5e-5 of itself (m = 2 near an extremal hole) and to
    // 1.3e-7 for every other tone
    for (const [mode, rows] of SOLVED_RATIOS) {
      const term = terms.indexOf(mode)
      for (const [spin, qRe, qIm] of rows) {
        const ring = struck(spin, unit(0.3, 1), STRIKES[1])
        t.below(`m = ${mode} at spin ${spin}: Q against the solver's ${qRe} ${qIm} i, apart`, apart([ring.ratio[2 * term], ring.ratio[2 * term + 1]], [qRe, qIm]), mode === 2 ? 5e-5 : 1e-6)
      }
    }
    // Each term's wave is its shape times its Q
    const ring = struck(0.9, AXES[2], STRIKES[2])
    let worst = 0
    for (let term = 0; term < 5; term++) {
      const [qRe, qIm] = [ring.ratio[2 * term], ring.ratio[2 * term + 1]]
      for (let part = 0; part < 6; part++) {
        const at = term * 12 + part
        worst = Math.max(worst, Math.abs(ring.wave[at] - (qRe * ring.shape[at] - qIm * ring.shape[at + 6])),
          Math.abs(ring.wave[at + 6] - (qRe * ring.shape[at + 6] + qIm * ring.shape[at])))
      }
    }
    t.below('at spin 0.9, each term\'s wave against its shape times its Q', worst, 1e-12)
  })

  law('A struck hole\'s oval reaches the composite pass as Wobble Size times its shape on the picture, the bell\'s without spin and its own tones with it', t => {
    // The defaults: a hole 8% of the short side, a 1080p frame, Lone Ring Tilt 0, the world's light 1.2 short sides
    // a second
    const at = 0.4
    const quiet = { ...AT_REST, fieldEnabled: false, ringing: at, ringdownAmplitude: 0.05 }
    // The pass reads the horizon's shape as harmonics of the angle round it, the mean, then h_1 to h_5 (re, im),
    // in 32-bit floats: an oval xx n.x^2 + xy n.x n.y + yy n.y^2 is the mean (xx + yy) / 2 and h_2 = (xx - yy -
    // i xy) / 2, and no other harmonic
    const oval = ({ holeOval: h }) => ({ xx: h[0] + h[3], xy: -2 * h[4], yy: h[0] - h[3], rest: Math.max(...[1, 2, 5, 6, 7, 8, 9, 10].map(at => Math.abs(h[at]))) })
    const still = oval(frameOf(m, { ...quiet, blackHoleSpin: 0 }).composite)
    const timing = getRingdownTiming(0.28, 5.1, 0.08 * 1080, 1.2 * 1080, { frequency: 0, decay: 0 })
    const bell = 0.05 * Math.exp(-at / timing.decay) * Math.sin(2 * Math.PI * timing.frequency * at)
    t.within('without spin: the oval along the picture\'s right', still.xx, bell, 1e-6)
    t.near('across the two', still.xy, 0, 1e-9)
    t.within('along its down', still.yy, -bell, 1e-6)
    t.below('a struck hole draws no harmonic but the oval\'s', still.rest, 1e-12)
    // A hole spinning at 0.9 about an axis in the picture's plane rings off the bell, and its shape holds l = 4
    // (the next law): its harmonics against its own tones' shape on the picture
    const seen = frameOf(m, { ...quiet, blackHoleSpin: 0.9, spinTilt: 90, spinAxis: 0 }).composite
    const spun = oval(seen)
    t.above('with Spin 0.9 its oval parts from the bell\'s by, as a share of the bell', Math.abs(spun.xx - bell) / Math.abs(bell), 0.05)
    // Its own shape, split about its axis, the picture's up (Spin Tilt 90, Spin Axis 0), read round the picture
    const ring = struck(0.9, [0, -1, 0], { first: [1, 0, 0], second: [0, 1, 0] }, 2 * Math.PI * timing.frequency, 1 / timing.decay)
    const want = pictureShape(ring, at, SOLVED_SHARES_AT(0.9), [1, 0, 0], [0, 1, 0]).map(part => 0.05 * part)
    const most = Math.max(...want.map(Math.abs))
    t.below('with Spin 0.9: its harmonics against its tones\' shape round the picture, the most apart, a share of the largest', Math.max(...want.map((part, at) => Math.abs(seen.holeOval[at] - part))) / most, 1e-6)
  })

  // Each tone's share of the radius in Y_4m against its share in Y_2m, as scripts/ringdown/strain.mjs solves
  // them from the curvature the tone moves on the horizon (the same solve as Q), nine digits. Its share in Y_3m
  // is nought: the strike's wave is electric, and the shape the same in the hole's two halves
  const SOLVED_SHARES = [
    [2, [[0.6, -0.030484111, -0.006820699], [0.9, -0.103066967, -0.019494977], [0.998, -0.206600261, -0.044489938]]],
    [1, [[0.6, -0.041667174, -0.011653127], [0.9, -0.129233070, -0.033100845], [0.998, -0.244869959, -0.058302175]]],
    [0, [[0.6, -0.046175310, -0.015245029], [0.9, -0.144163601, -0.042684423], [0.998, -0.273482258, -0.066818972]]],
    [-1, [[0.6, -0.044479651, -0.017205669], [0.9, -0.152685637, -0.052625093], [0.998, -0.319953040, -0.075098282]]],
    [-2, [[0.6, -0.034458934, -0.016000563], [0.9, -0.143357037, -0.064865029], [0.998, -0.391891890, -0.099326760]]]
  ]
  // The five terms' shares at a spin, in the terms' order (m = 2 down to -2)
  function SOLVED_SHARES_AT (spin) {
    return SOLVED_SHARES.map(([, rows]) => rows.find(row => row[0] === spin).slice(1))
  }
  // Y_lm(n) about the frame (e1, e2, k), Condon and Shortley's, complex, from Legendre's functions by their
  // recurrence: of the law's own, not the engine's closed forms
  function harmonic (l, mode, n, [e1, e2, k]) {
    const m = Math.abs(mode)
    const x = dot(n, k)
    const phi = Math.atan2(dot(n, e2), dot(n, e1))
    const s = Math.sqrt(Math.max(1 - x * x, 0))
    let pmm = 1
    for (let i = 1; i <= m; i++) pmm *= -(2 * i - 1) * s
    let p = pmm
    if (l > m) {
      let before = pmm
      p = x * (2 * m + 1) * pmm
      for (let ll = m + 2; ll <= l; ll++) {
        const next = (x * (2 * ll - 1) * p - (ll + m - 1) * before) / (ll - m)
        before = p
        p = next
      }
    }
    let factorial = 1
    for (let i = l - m + 1; i <= l + m; i++) factorial *= i
    const size = Math.sqrt((2 * l + 1) / (4 * Math.PI) / factorial) * p
    const y = [size * Math.cos(m * phi), size * Math.sin(m * phi)]
    // Y_l,-m = (-1)^m conj Y_lm
    return mode >= 0 ? y : [(m % 2 ? -1 : 1) * y[0], -(m % 2 ? -1 : 1) * y[1]]
  }
  const times = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]]
  const over = (a, b) => {
    const size = b[0] * b[0] + b[1] * b[1]
    return [(a[0] * b[0] + a[1] * b[1]) / size, (a[1] * b[0] - a[0] * b[1]) / size]
  }
  // n.E.n of a term's complex tensor (its real six parts, then its imaginary)
  const along = (shape, at, n) => [0, 6].map(part => {
    const e = shape.slice(at + part, at + part + 6)
    return n[0] * (e[0] * n[0] + e[1] * n[1] + e[2] * n[2]) + n[1] * (e[1] * n[0] + e[3] * n[1] + e[4] * n[2]) + n[2] * (e[2] * n[0] + e[4] * n[1] + e[5] * n[2])
  })
  /**
   * The struck hole's shape `time` s after the strike round the plane (a, b), as the composite pass reads it
   * (the mean, then h_1 to h_5, re and im), worked out afresh: each term's l = 2 shape is its tensor, and its
   * l = 4 part its Y_2m part times `shares`, carried to Y_4m about the ring's axis, summed at 16 angles and
   * taken apart by their discrete Fourier transform
   */
  function pictureShape (ring, time, shares, a, b) {
    const k = ring.frame.slice(6, 9)
    const helper = Math.abs(k[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]
    const across = cross(helper, k)
    const e1 = across.map(part => part / Math.hypot(...across))
    const frame = [e1, cross(k, e1), k]
    const probe = [0.3, 0.5, 0.8].map(part => part / Math.hypot(0.3, 0.5, 0.8))
    const ANGLES = 16
    const values = Array.from({ length: ANGLES }, (_, step) => {
      const psi = 2 * Math.PI * step / ANGLES
      const n = a.map((part, axis) => part * Math.cos(psi) + b[axis] * Math.sin(psi))
      let sum = 0
      for (let term = 0; term < RING_TONES; term++) {
        const mode = 2 - term
        const turn = [Math.exp(-ring.fade[term] * time) * Math.cos(ring.pitch[term] * time), -Math.exp(-ring.fade[term] * time) * Math.sin(ring.pitch[term] * time)]
        const level = over(along(ring.shape, term * 12, probe), harmonic(2, mode, probe, frame))
        const four = times(times(level, shares[term]), harmonic(4, mode, n, frame))
        const two = along(ring.shape, term * 12, n)
        sum += times(turn, [two[0] + four[0], two[1] + four[1]])[0]
      }
      return sum
    })
    const out = [values.reduce((total, v) => total + v, 0) / ANGLES]
    for (let order = 1; order <= 5; order++) {
      let re = 0
      let im = 0
      values.forEach((v, step) => {
        re += 2 * v * Math.cos(order * 2 * Math.PI * step / ANGLES) / ANGLES
        im -= 2 * v * Math.sin(order * 2 * Math.PI * step / ANGLES) / ANGLES
      })
      out.push(re, im)
    }
    return out
  }

  law('A struck hole\'s horizon keeps its own shape beyond l = 2: the oval on the picture holds each tone\'s share of l = 4 as Teukolsky\'s equation gives it, and none of l = 3', t => {
    const terms = [2, 1, 0, -1, -2]
    const timing = getRingdownTiming(0.28, 5.1, 0.08 * 1080, 1.2 * 1080, { frequency: 0, decay: 0 })
    const at = 0.4
    for (const spin of [0.6, 0.9, 0.998]) {
      const shares = SOLVED_SHARES_AT(spin)
      // The table, between its nodes, against the solver
      const ring = struck(spin, [0, -1, 0], { first: [1, 0, 0], second: [0, 0, -1] }, 2 * Math.PI * timing.frequency, 1 / timing.decay)
      for (let term = 0; term < RING_TONES; term++) {
        const off = Math.hypot(ring.share[2 * term] - shares[term][0], ring.share[2 * term + 1] - shares[term][1]) / Math.hypot(...shares[term])
        t.below(`spin ${spin}, m = ${terms[term]}: the share of l = 4 against the solver's ${shares[term][0]} ${shares[term][1]} i, apart`, off, 1e-6)
      }
      // Struck in its equator (Lone Ring Tilt 90: the strike's plane across the spin, the picture's up), seen
      // with the spin in the picture's plane, where l = 4 lays h_4 and l = 3 would lay h_1 and h_3
      const seen = frameOf(m, { ...AT_REST, fieldEnabled: false, ringing: at, ringdownAmplitude: 0.05, blackHoleSpin: spin, spinTilt: 90, spinAxis: 0, loneTilt: 90, loneNode: 0 }).composite
      const turn = seen.turn
      const want = pictureShape(ring, at, shares, [turn[0], turn[1], turn[2]], [turn[3], turn[4], turn[5]]).map(part => 0.05 * part)
      const most = Math.max(...want.map(Math.abs))
      const apart = (parts) => Math.max(...parts.map(part => Math.abs(seen.holeOval[part] - want[part]))) / most
      t.below(`spin ${spin}, struck in its equator: h_4 against the tones' shape with the solver's shares, a share of the largest harmonic`, apart([7, 8]), 1e-6)
      t.below('h_0 and h_2, which l = 4 adds to', apart([0, 3, 4]), 1e-6)
      t.below('h_1, h_3 and h_5, which a share of l = 3 or 5 would lay', Math.max(...[1, 2, 5, 6, 9, 10].map(part => Math.abs(seen.holeOval[part]))) / most, 1e-6)
      t.above('h_4, a share of the largest harmonic, that the l = 2 shape alone leaves nought', Math.hypot(seen.holeOval[7], seen.holeOval[8]) / most, spin === 0.6 ? 1e-3 : 1e-2)
    }
    // Struck in a plane at a slant to a leaning spin, every m rings, read round a plane of its own
    const shares = SOLVED_SHARES_AT(0.9)
    const ring = struck(0.9, AXES[1], STRIKES[2])
    const view = plane(1.1, 0.4, 0.7)
    for (const time of [0.05, 0.6]) {
      const want = pictureShape(ring, time, shares, view.first, view.second)
      const got = ringOval(ring, time, ...view.first, ...view.second, 1, new Float64Array(11), 0)
      const most = Math.max(...want.map(Math.abs))
      t.below(`spin 0.9, a slanting strike at ${time} s: the eleven harmonics against the tones' shape, the most apart, a share of the largest`, Math.max(...want.map((part, at) => Math.abs(got[at] - part))) / most, 1e-6)
    }
  })

  // F9's far part (scripts/ringdown/bend.mjs): each tone's mass quadrupole is kappa times its horizon's shape,
  // kappa = -Q / (2 c_2 omega^2) from the engine's own Q and tone, and far out a ray is bent by it as by a still
  // quadrupole at the time the ray passes the hole
  law('Far from a ringing hole light is bent by each tone\'s quadrupole as by a still one at the time the ray passes, the wave\'s own parts cancelling along the ray', t => {
    // Y^{2m}_ij mbar^i mbar^j = c_2 -2Y_2m in Goldberg's signs, every m: the quadrupole kappa E sends the strain Q sets
    for (const mode of [2, 1, 0, -1, -2]) {
      const Y = harmonicTensor(mode)
      let worst = 0
      for (const j of [3, 20, 45, 60, 77, 101, 116]) {
        const c = COS[j]
        const s = Math.sqrt(1 - c * c)
        const n = [[s, 0], [0, 0], [c, 0]]
        const mbar = [[c / Math.SQRT2, 0], [0, -1 / Math.SQRT2], [-s / Math.SQRT2, 0]]
        const y = contract(Y, n, n)
        const y2 = contract(Y, mbar, mbar)
        worst = Math.max(worst, Math.hypot(y[0] - swsh(0, 2, mode, j), y[1]), Math.hypot(y2[0] - C2 * swsh(-2, 2, mode, j), y2[1]))
      }
      t.below(`m = ${mode}: the STF tensor against Y_2m, and its mbar mbar against c_2 -2Y_2m, the most apart`, worst, 1e-14)
    }
    const terms = [2, 1, 0, -1, -2]
    for (const spin of [0, 0.9]) {
      const ring = struck(spin, unit(0.3, 1), STRIKES[1])
      for (let term = 0; term < 5; term++) {
        const tone = kerrTone(spin, 2, terms[term], { pitch: 0, fade: 0 })
        const omega = [tone.pitch, -tone.fade]
        const kappa = toneQuadrupole([ring.ratio[2 * term], ring.ratio[2 * term + 1]], omega)
        for (const radii of [3, 10]) {
          const { apart } = farAgainstRay(kappa, omega, terms[term], radii * SHADOW)
          t.below(`spin ${spin}, m = ${terms[term]}, ${radii} shadow radii out: the bend along the ray through the tone's whole linear field against the closed form, apart`, apart, 0.01)
        }
      }
    }
  })
  law('Near a ringing hole light is bent by each tone\'s quadrupole as by a still one round the hole at the time the ray passes, as the composite reads it from 1.25 shadow radii out', t => {
    // The still l = 2 field of bend_curved.mjs is a vacuum to first order: its Ricci tensor over the field's own
    // scale, by differences of the whole metric's (4.8e-6 to 1.6e-5 between 4.6 and 6.2 M)
    for (const x of [[4, 1, 2], [3, -3, 2], [5, 2, -3]]) {
      t.below(`the still field's first-order Ricci tensor at r = ${Math.hypot(...x).toFixed(2)}, of H / r^2`, vacuumResidual(leaningField(), x), 1e-4)
    }
    // Each tone's kappa, read with Q, is bend.mjs's -Q / (2 c_2 omega^2) at nature's tone, and the quadrupole
    // rings as the shape does, kappa times each term
    const terms = [2, 1, 0, -1, -2]
    for (const spin of [0, 0.9]) {
      const ring = struck(spin, unit(0.3, 1), STRIKES[1])
      const quad = new Float64Array(6)
      for (let term = 0; term < 5; term++) {
        const tone = kerrTone(spin, 2, terms[term], { pitch: 0, fade: 0 })
        const kappa = toneQuadrupole([ring.ratio[2 * term], ring.ratio[2 * term + 1]], [tone.pitch, -tone.fade])
        t.below(`spin ${spin}, m = ${terms[term]}: kappa against bend.mjs's, apart`, Math.hypot(ring.kappa[2 * term] - kappa[0], ring.kappa[2 * term + 1] - kappa[1]) / Math.hypot(...kappa), 1e-12)
      }
      for (const time of [0.05, 0.31, 1.7]) {
        ringQuadrupole(ring, time, quad)
        let worst = 0
        let size = 0
        for (let part = 0; part < 6; part++) {
          let sum = 0
          for (let term = 0; term < 5; term++) {
            const at = term * 12
            const fade = Math.exp(-ring.fade[term] * time)
            const z = [fade * Math.cos(ring.pitch[term] * time), -fade * Math.sin(ring.pitch[term] * time)]
            const kE = [ring.kappa[2 * term] * ring.shape[at + part] - ring.kappa[2 * term + 1] * ring.shape[at + 6 + part],
              ring.kappa[2 * term] * ring.shape[at + 6 + part] + ring.kappa[2 * term + 1] * ring.shape[at + part]]
            sum += kE[0] * z[0] - kE[1] * z[1]
          }
          worst = Math.max(worst, Math.abs(quad[part] - sum))
          size = Math.max(size, Math.abs(sum))
        }
        t.below(`spin ${spin}, ${time} s on: the quadrupole against Re sum kappa E e^{-i w t}, of its largest part`, worst / size, 1e-12)
      }
    }
    // The composite's law (ringBend) against the ray followed through Schwarzschild's metric with a still field,
    // five fields leaning every way: from a camera 10^5 M out the fit's own reach, within 1.3% from 1.25 shadow
    // radii out; from the default camera, 28.87 r_s out, out to the default Einstein ring (3.34 shadow radii),
    // within 2.4%, the camera standing in the field's incoming leg the rest
    const fields = [leaningField(), leaningField(1.2, 2.1, -0.8), leaningField(0.2, -1.0, 1.4), leaningField(2.5, 0.3, 0.9), leaningField(-0.6, 1.7, 2.6)]
    const out = [0, 0]
    for (const [D, reach, bar, where] of [[1e5, [1.25, 1.5, 2, 3, 5, 10], 0.015, 'from 10^5 M'], [57.735026918962575, [1.25, 1.5, 2, 3, 3.34], 0.03, 'from the default camera']]) {
      for (const radii of reach) {
        let worst = 0
        for (const E of fields) {
          const traced = tracedBend(E, D, radii)
          // The engine's quadrupole: right, down and ahead are the trace's x, y and z, I = E (xx, xy, xz, yy, yz, zz)
          ringBend(Math.sin(traced.theta), Math.cos(traced.theta), 2 / D, 1, 0, [E[0], E[1], E[2], E[4], E[5], E[8]], out)
          worst = Math.max(worst, Math.hypot(traced.inward - out[0], traced.across - out[1]) / Math.hypot(traced.inward, traced.across))
        }
        t.below(`${where}, ${radii} shadow radii out: the composite's bend against the traced, the most apart of five fields`, worst, bar)
      }
    }
  })

  // F46: the camera in a ringing hole's own field. The closed form the composite reads a pixel (cameraWaveSeen,
  // camera_wave.ts: the quadrupole at the camera's retarded time and the tones at the time the ray passes the
  // hole) against the light followed through the tone's whole linear field from the sky to a camera that the
  // field moves as a free body and that keeps its gyroscopes' frame (scripts/ringdown/camera_wave.mjs), less F9's
  // far law in both. A tone without spin struck smoothly over 12 M, so that the front's own step, which the scene's
  // strike has and the closed form leaves out, passes no ray read; the default camera, 57.7 M out, Wobble Size
  // 0.035, a 1920 x 1080 frame read in pixels, rays from 1.6 shadow radii of the hole to the frame's corner
  law('A camera in a ringing hole\'s field sees the picture moved as the field moves it and the light it sees by', t => {
    const { cameraWaveSeen } = m.camera_wave
    const D = 57.735026918962575
    const S = 0.035
    const P = strikeTensor([Math.SQRT1_2, 0, Math.SQRT1_2], [0, 1, 0])
    const quad = struckQuadrupole(S, P, { rise: 12 })
    const six = [0, 1, 2, 4, 5, 8]
    const out = [0, 0, 0]
    for (const reached of [16, 22]) {
      const data = new Float64Array(88)
      const rate = [-OMEGA[1], OMEGA[0]]
      const A = [-KAPPA[1] * S, KAPPA[0] * S]
      const fade = Math.exp(-rate[0] * reached)
      const c = fade * Math.cos(rate[1] * reached)
      const s = -fade * Math.sin(rate[1] * reached)
      const Z = [A[0] * c - A[1] * s, A[0] * s + A[1] * c]
      data[0] = rate[0]
      data[1] = rate[1]
      six.forEach((at, k) => { data[4 + k] = Z[0] * P[at]; data[10 + k] = Z[1] * P[at] })
      let J = 0
      for (let u = 0.0005; u < reached; u += 0.001) J += quad(u)[0][0] / P[0] * 0.001
      six.forEach((at, k) => { data[80 + k] = J * P[at] })
      data[86] = D
      data[87] = 1
      const state = cameraState(quad, [0, 0, -D], D + reached, { step: 0.02 })
      let worst = 0
      let most = 0
      for (const [px, py] of [[0, 160], [300, 300], [480, 540], [960, 0], [960, 540], [-700, 200]]) {
        const n = pixelDirection(px, py, 960)
        const k = n.map(x => -x)
        const turn = seenTurn(state, lightKick(quad, [0, 0, -D], k, D + reached), k)
        const far = farTurn(quad, [0, 0, -D], k, D + reached)
        const traced = screenShift(n, [0, 1, 2].map(i => -turn.light[i] - turn.frame[i] + far[i]), 960)
        cameraWaveSeen(data, n, [0, 0, 1], out)
        const closed = screenShift(n, [0, 1, 2].map(i => n[i] - out[i]), 960)
        worst = Math.max(worst, Math.hypot(traced[0] - closed[0], traced[1] - closed[1]))
        most = Math.max(most, Math.hypot(...traced))
      }
      t.below(`${reached} M after the wave reached the camera: the closed form against the traced, px on a 1080p frame, of the most ${most.toFixed(3)} px`, worst, 0.05 * most)
    }
  })
}
