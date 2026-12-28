// What a camera in motion sees (src/lib/camera_motion.ts), held against a photon's four-momentum carried by Lorentz's
// transform, written here as a matrix: where its light comes from, how much bluer and how much brighter. The composite's own
// text is run for one pixel, so the sky, a hole's edge and the field's layer are read as a frame reads them.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table } from '../mirrors/glsl_run.mjs'
import { AT_REST, frameOf, realEarth } from './stand_in.mjs'

const RADIAN = Math.PI / 180
const unit = v => v.map(x => x / Math.hypot(...v))

// The way light that comes from the unit direction n is seen to come from by who goes at beta, and how much bluer: its
// four-momentum is (1, -n), and the boost's matrix takes it into that frame
function boosted (beta, n) {
  const g = 1 / Math.sqrt(1 - beta.reduce((sum, b) => sum + b * b, 0))
  const b2 = beta.reduce((sum, b) => sum + b * b, 0)
  const p = n.map(x => -x)
  const energy = g * (1 - beta.reduce((sum, b, i) => sum + b * p[i], 0))
  const way = p.map((x, i) => x - g * beta[i] + (g - 1) / b2 * beta[i] * beta.reduce((sum, b, j) => sum + b * p[j], 0))
  return { way: way.map(x => -x / energy), bluer: energy }
}
const motionOf = beta => [...beta, Math.sqrt(1 - beta.reduce((sum, b) => sum + b * b, 0))]

export default function motion ({ law }, m) {
  const { motionRest, motionSeen, motionBluer, motionPlace, layMotionLens } = m.camera_motion
  const [W, H] = [640, 360]
  const F = W / 2
  const R = 40
  const BETAS = [[0.5, 0, 0], [0, 0, 0.5], [0, 0, -0.5], [0.2, -0.3, 0.35], [0.9, 0.1, 0]]

  law('A camera that goes at 0.2 to 0.9 of light\'s speed sees light come from where Lorentz\'s transform of its four-momentum has it, and as much bluer, and the way back is its inverse', t => {
    const out = new Float64Array(3)
    for (const beta of BETAS) {
      const moves = motionOf(beta)
      let off = 0
      let back = 0
      let tone = 0
      for (const n of [[0, 0, 1], [1, 0, 0], [-1, 0, 0], [0.3, 0.6, 1], [-1, 0.5, -0.4], [0.02, 0.01, -1]].map(unit)) {
        const { way, bluer } = boosted(beta, n)
        motionSeen(moves, ...n, out)
        off = Math.max(off, ...way.map((x, i) => Math.abs(x - out[i])))
        tone = Math.max(tone, Math.abs(2 ** motionBluer(moves, ...n) / bluer - 1))
        motionRest(moves, ...way, out)
        back = Math.max(back, ...n.map((x, i) => Math.abs(x - out[i])))
      }
      t.below(`at ${beta.join(', ')}: the direction off, radians`, off, 1e-12)
      t.below('the way back off', back, 1e-12)
      t.below('the shift off, a share', tone, 1e-12)
    }
  })

  const composite = 'uniform vec4 u_fragCoord;\nvec4 fragColor;\n' + cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'main').text
    .replaceAll('gl_FragCoord', 'u_fragCoord').replaceAll('gl_FragColor', 'fragColor')
  const pass = { exact: readGlsl(composite), card: readGlsl(composite, CARD) }
  // The layer of the field: red and green tell the place it holds, blue is one light all over
  const [COLUMNS, ROWS] = [64, 36]
  const placed = table(COLUMNS, ROWS, Array.from({ length: COLUMNS * ROWS }, (_, i) => [(i % COLUMNS + 0.5) / COLUMNS, (Math.floor(i / COLUMNS) + 0.5) / ROWS, 0.25]).flat(), { channels: 3 })
  const still = {
    u_resolution: [W, H], u_pixelRatio: 1, u_cameraZoom: 1, u_zoomCenter: [W / 2, H / 2], u_trailScale: 1, u_background: [0, 0, 0], u_exposure: 1,
    u_knee: [1e9, 1, -1, 0], u_skyLens: [W / 2, H / 2, F, F], u_turnRight: [1, 0, 0], u_turnDown: [0, 1, 0], u_turnAhead: [0, 0, 1], u_horizon: 0,
    u_particleBeam: 4, u_motionEye: [W / 2, H / 2, F, 0], u_mergerTable: table(1, 1, [0, 0, 0, 0], { channels: 4 })
  }
  const { SCREEN_GAMMA } = m.shift_light
  const shot = (run, beta, x, y, set) => {
    const lens = new Float64Array(4)
    layMotionLens(lens, motionOf(beta), W, H, W / 2, H / 2, F, 1, 0, 0)
    return run({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'],
      { ...still, u_fragCoord: [x, H - y, 0, 1], u_layerZoom: [lens[1], lens[2], lens[0], 0], u_cameraMotion: motionOf(beta), ...set }).map(screen => screen ** SCREEN_GAMMA)
  }
  const pixels = [[320, 180], [70, 60], [560, 300], [330, 20]]

  law('At half of light\'s speed the composite reads each pixel where aberration has its light come from, the field\'s layer and the sky alike, and as bright as Beaming has it: D^4', t => {
    const plasma = { u_plasma: 1, u_plasmaHot: [0.3, 0.22, 0.4], u_image: table(1, 1, [0, 0, 0], { channels: 3 }) }
    for (const [name, run] of Object.entries(pass)) {
      let off = 0
      let layer = 0
      let sky = 0
      for (const beta of BETAS.slice(0, 4)) {
        const lens = new Float64Array(4)
        layMotionLens(lens, motionOf(beta), W, H, W / 2, H / 2, F, 1, 0, 0)
        for (const [x, y] of pixels) {
          // The way back is the boost the other way; the ahead of one is the behind of the other
          const { way, bluer } = boosted(beta.map(b => -b), unit([x - W / 2, y - H / 2, F]))
          const bright = bluer ** -4
          const [r, g, b] = shot(run, beta, x, y, { u_image: placed, u_plasma: 0 })
          layer = Math.max(layer, Math.abs(b / 0.25 / bright - 1))
          const at = [r / bright * W, (1 - g / bright) * H]
          const want = [0, 1].map(i => lens[1 + i] * (1 - lens[0]) + ([W, H][i] / 2 + F * way[i] / way[2]) * lens[0])
          off = Math.max(off, Math.abs(at[0] - want[0]), Math.abs(Math.min(at[1], H - at[1]) - Math.min(want[1], H - want[1])))
          const [seen] = shot(run, beta, x, y, plasma)
          // The same light by a camera at rest, read through a picture whose middle is where the light comes from
          const [rest] = run({}, 'main();', ['fragColor.r'], {
            ...still, ...plasma, u_fragCoord: [W / 2 + F * way[0] / way[2], H / 2 - F * way[1] / way[2], 0, 1], u_layerZoom: [0, 0, 1, 0], u_cameraMotion: [0, 0, 0, 0]
          }).map(screen => screen ** SCREEN_GAMMA)
          sky = Math.max(sky, Math.abs(seen / rest / bright - 1))
        }
      }
      t.below(`${name}: the place of the layer read, device pixels off`, off, name === 'card' ? 0.02 : 0.001)
      t.below('the layer\'s light over D^4 of its own, off by a share', layer, 1e-4)
      t.below('the sky\'s light the same', sky, 1e-3)
    }
  })

  law('A particle, a hole\'s edge and a star at one place of the sky stay together at half of light\'s speed: the shadow\'s edge is where the law puts the place it has for a camera at rest, as a mark laid over the picture is, within half a pixel', t => {
    const out = new Float64Array(3)
    const hole = [250, 200]
    const ahead = unit([hole[0] - W / 2, hole[1] - H / 2, F])
    const right = unit([ahead[2], 0, -ahead[0]])
    const down = [ahead[1] * right[2] - ahead[2] * right[1], ahead[2] * right[0] - ahead[0] * right[2], ahead[0] * right[1] - ahead[1] * right[0]]
    const set = { u_hole: hole, u_holeAhead: ahead, u_holeRight: right, u_holeDown: down, u_horizon: R, u_image: table(1, 1, [0.25, 0.25, 0.25], { channels: 3 }), u_plasma: 0 }
    for (const beta of BETAS.slice(0, 4)) {
      const moves = motionOf(beta)
      let off = 0
      for (let turn = 0; turn < 8; turn++) {
        const [c, s] = [Math.cos(turn * Math.PI / 4), Math.sin(turn * Math.PI / 4)]
        // A place of the picture at rest "out" of the shadow's radius from the hole, on the plane square to its way
        const place = out => {
          const way = ahead.map((x, i) => x * F + (right[i] * c + down[i] * s) * R * out)
          return [W / 2 + F * way[0] / way[2], H / 2 + F * way[1] / way[2]]
        }
        const seen = share => {
          motionPlace(moves, ...place(share), W / 2, H / 2, F, out)
          return [out[0], out[1]]
        }
        // From dark to lit along the way the law gives, halved to where it is half lit
        let [dark, lit] = [0.8, 1.2]
        for (let k = 0; k < 14; k++) {
          const middle = (dark + lit) / 2
          const full = shot(pass.exact, beta, ...seen(1.5), set)[1]
          if (shot(pass.exact, beta, ...seen(middle), set)[1] > full / 2) lit = middle
          else dark = middle
        }
        const [edge, wanted] = [seen(dark), seen(1)]
        off = Math.max(off, Math.hypot(edge[0] - wanted[0], edge[1] - wanted[1]))
      }
      t.below(`at ${beta.join(', ')}: the shadow's edge off, pixels`, off, 0.5)
    }
  })

  law('The lens the layers are drawn through holds all of the sky that a camera at up to half of light\'s speed sees in the picture, and turns into the picture\'s own as it comes to rest', t => {
    const lens = new Float64Array(4)
    const out = new Float64Array(3)
    for (const speed of [0.001, 0.05, 0.23, 0.5]) {
      let past = 0
      let least = 1
      for (const way of [[1, 0, 0], [0, 0, 1], [0, 0, -1], [0.5, -0.6, 0.6]].map(unit)) {
        const moves = motionOf(way.map(x => x * speed))
        layMotionLens(lens, moves, 1920, 1080, 960, 540, 960, 1, 0, 0)
        least = Math.min(least, lens[0])
        for (let i = 0; i <= 40; i++) {
          for (const [x, y] of [[48 * i, 0], [48 * i, 1080], [0, 27 * i], [1920, 27 * i], [48 * i, 27 * i]]) {
            motionRest(moves, ...unit([x - 960, y - 540, 960]), out)
            const at = [960 + 960 * out[0] / out[2], 540 + 960 * out[1] / out[2]].map((v, k) => lens[1 + k] + (v - lens[1 + k]) * lens[0])
            past = Math.max(past, -at[0], -at[1], at[0] - 1920, at[1] - 1080)
          }
        }
      }
      t.below(`at ${speed}: how far past the layer the picture reads, pixels of 1920 by 1080`, past, 2)
      if (speed < 0.01) t.within('and the layer\'s zoom', least, 1, 0.005)
    }
  })

  law('advance hands the camera its own speed over the scene\'s light: Auto Orbit across its sight, Move In along it, keyed in a film, none by a hand on the page, none by default, never past light\'s, and a flight round the Earth by its true share', t => {
    const scene = { ...AT_REST, fieldEnabled: false, cameraOwnSpeed: 1 }
    const seen = (settings, options) => Array.from(frameOf(m, { ...scene, ...settings }, options).composite.cameraMotion)
    // Light goes 1.2 of the short side a second at the hole's distance, half the long side from the camera
    const orbits = degrees => degrees * RADIAN * 960 / (1.2 * 1080)
    // The page comes to the pace in some tenths of a second
    const quick = seen({ cameraSpin: 18, blackHoleSize: 0 }, { frames: 300 })
    t.within('Auto Orbit 18 with no hole: its speed, shares of light\'s', Math.hypot(...quick.slice(0, 3)), orbits(18), 0.001)
    t.within('all of it across its sight', Math.abs(quick[0]), orbits(18), 0.001)
    const round = seen({ cameraSpin: 18 }, { frames: 300 })
    const { traceU } = frameOf(m, scene).composite
    t.within('round the default hole, as who stands still in its well counts it: over sqrt(1 - r_s / D)', Math.abs(round[0]), orbits(18) / Math.sqrt(1 - traceU), 0.001)
    t.within('at the slider\'s 180 degrees a second, held under light\'s', Math.hypot(...seen({ cameraSpin: 180 }, { frames: 300 }).slice(0, 3)), 0.99, 1e-6)
    t.is('by default', seen({ cameraSpin: 18, cameraOwnSpeed: m.simulation_specs.SIMULATION_SETTING_SPECS.cameraOwnSpeed.default }).some(x => x !== 0), false)
    t.is('turned by a hand', seen({ cameraYaw: 30 }).some(x => x !== 0), false)
    const flight = seen({ ...realEarth(m), earthHeight: 419 })
    t.within('the station\'s 7.66 km/s, shares of light\'s', Math.hypot(...flight.slice(0, 3)), 7.66 / 299792.458, 0.002)
    // A film's keys: 60 degrees in 4 s on a straight line, a cut at 2 s among them
    const { planFilm } = m.film
    const { layCameraPace } = m.film_play
    const pace = m.camera_motion.createCameraRates()
    const plan = planFilm({ duration: 4, settings: {}, tracks: { cameraYaw: [[0, 0], [1.999, 30, 'linear'], [2, 90, 'linear'], [4, 120, 'linear']], cameraMoveIn: [[0, 0], [4, 8, 'linear']] } })
    for (const second of [0, 1, 2, 3]) {
      layCameraPace(pace, plan, second)
      t.within(`a film's keys at second ${second}: degrees a second`, pace.cameraYaw, 15, 0.002)
      t.within('and radii in', pace.cameraMoveIn, 2, 1e-6)
    }
  })
}
