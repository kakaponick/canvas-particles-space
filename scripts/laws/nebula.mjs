// The nebula (src/lib/nebula.ts, its maps nebula_map.ts, its drift and its light in composite_sky.ts): the Milky Way's
// extinction against the published table, the gas's noise and its lognormal density, a star's light spent on the gas
// it crosses against Stromgren's sphere, the stars a ray meets against the loops' room, the drift of the two shells,
// and the maps laid when a setting moves and by no frame else. The GLSL is the passes' own text, cut out by name
// (cut.mjs) and run in Node (glsl_run.mjs); where a law asks the light's path through a gas of its own, that
// gas stands in for nebulaGas.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl, table } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

// Cardelli, Clayton and Mathis (1989), Table 3: the extinction in Johnson's U, V, R and I over that in V at R_V = 3.1. In
// B it is what R_V means, A_V / (A_B - A_V): 1 + 1 / 3.1, which their optical curve keeps, and their table, of an
// earlier fit, prints as 1.337
const BANDS = [['U', 2.78, 1.569], ['B', 2.27, 1 + 1 / 3.1], ['V', 1.82, 1], ['R', 1.43, 0.751], ['I', 1.11, 0.479]]

export default function nebula ({ law }, m) {
  const N = m.nebula
  const { useParticleStore } = m.particle_store
  const defaults = useParticleStore.getState()
  const specs = m.simulation_specs.SIMULATION_SETTING_SPECS
  const sky = N.nebulaSkyFragmentShaderSource
  const reachText = N.nebulaReachFragmentShaderSource
  // Places spread over space, none near another
  const placeOf = i => ({ x: 40 * Math.sin(12.98 * i), y: 40 * Math.cos(7.3 * i), z: 0.137 * i - 30 })
  const gasRow = (width, kept, sheets) => ({ u_nebulaGas: [width, kept, N.nebulaNorm(kept), sheets], u_nebulaCloud: [1, 0.2, 1.8, 0] })

  law('The nebula\'s dust dims each colour as the Milky Way\'s does (Cardelli, Clayton and Mathis 1989, R_V 3.1)', t => {
    for (const [band, inverse, published] of BANDS) t.near(`the extinction in ${band} over that in V, against their Table 3`, N.dustDims(1000 / inverse), published, 0.002)
    t.above('what it leaves of a star\'s red over its blue behind a depth of 1', Math.exp(N.SCREEN_DIMMED[2] - N.SCREEN_DIMMED[0]), 1.4)
  })

  law('The density of the nebula\'s gas is the turbulence\'s: its logarithm swings about 0 by a width of 1, whose Mach number widens it', t => {
    const run = readGlsl(cutFunction(sky, 'nebulaSwing').text)
    let first = true
    for (const [sheets, samples] of [[0, 2500], [defaults.nebulaFilaments, 2500]]) {
      let sum = 0
      let square = 0
      for (let i = 0; i < samples; i++) {
        const v = run(placeOf(i), '', ['nebulaSwing(vec3(x, y, z), 5.0)'], i === 0 || first ? gasRow(1, defaults.nebulaRoughness, sheets) : {})[0]
        first = false
        sum += v
        square += v * v
      }
      const mean = sum / samples
      // Five layers of the nine hold this share of the width, and folding half of each finer one takes some of it
      t.near(`the mean of the swing, Filaments ${sheets}`, mean, 0, 0.06)
      const five = N.nebulaNorm(defaults.nebulaRoughness) * Math.sqrt([0, 1, 2, 3, 4].reduce((all, k) => all + defaults.nebulaRoughness ** (2 * k), 0))
      const folded = (1 - sheets) ** 2 + sheets ** 2
      t.within(`its width over that of its five layers, Filaments ${sheets}`, Math.sqrt(square / samples - mean * mean) / five, Math.sqrt((1 + (folded) * (five ** 2 / N.nebulaNorm(defaults.nebulaRoughness) ** 2 - 1)) / (five ** 2 / N.nebulaNorm(defaults.nebulaRoughness) ** 2)), 0.06)
    }
    t.near('the width of its logarithm at Mach 5, against sqrt(ln(1 + 0.4^2 5^2))', N.gasWidth(5), Math.sqrt(Math.log(5)), 1e-12)
    t.near('Roughness at nature\'s value is Kolmogorov\'s 2^(-1/3) on the slider\'s grid', specs.nebulaRoughness.real, N.KOLMOGOROV_KEPT, 0.006)
  })

  // A star's light followed through a gas of the law's own: `gas` the body of a function of the place x, in clouds of size 1
  const reachThrough = gas => {
    const text = cutFunction(reachText, 'nebulaReach').text.replace(/float nebulaGas \(vec3 x, float layers\) \{[\s\S]*?\n {2}\}/, `float nebulaGas (vec3 x, float layers) { ${gas} }`)
    const run = readGlsl(text)
    return ({ reach = 0.8, dust = 0, light = 1, width = 0, way = [0, 0, 1], steps = 64 }) => run({ light, steps, a: way[0], b: way[1], c: way[2] }, 'vec4 e = nebulaReach(vec3(0.0), vec3(a, b, c), light, steps);', ['e.x', 'e.y', 'e.z', 'e.w'], {
      u_nebulaCloud: [1, 0.2, 1.8, 0], u_nebulaGas: [width, 0.79, 1, 0], u_nebulaDraw: [0, 5, 0.001, 64], u_nebulaLight: [reach, dust, 1, 1], u_nebulaStars: [2, 1, 0, 128]
    })
  }

  law('A star of the nebula ionises even gas out to Stromgren\'s sphere, its hard photons a smaller one, and brighter stars farther by the cube root', t => {
    const even = reachThrough('return 1.0;')
    for (const reach of [0.2, 0.5, 0.8, 1.2]) {
      const [hard, all] = even({ reach })
      t.within(`where its light ends, clouds, Star Reach ${reach}`, all, reach, 0.002)
      t.within(`where its hard photons end, clouds, Star Reach ${reach}`, hard, reach * N.HARD_PHOTONS ** (1 / 3), 0.004)
    }
    t.within('a star of an eighth of the light, clouds', even({ light: 0.125 })[1], 0.4, 0.004)
    // Four times the density takes sixteen times the photons to a volume
    t.within('through gas four times as dense, clouds', reachThrough('return 4.0;')({ width: 0 })[1], 0.8 / (4 ** 1.2) ** (1 / 3), 0.004)
  })

  law('A dense clump stops a star\'s light and the gas behind it stays dark, while beside it the light goes on', t => {
    const clump = reachThrough('return length(x - vec3(0.0, 0.0, 0.4)) < 0.1 ? 40.0 : 1.0;')
    const into = clump({})[1]
    t.above('where the light through the clump ends, clouds: past its near side', into, 0.3)
    t.below('and inside its near half', into, 0.4)
    t.within('beside it, clouds', clump({ way: [Math.sin(0.5), 0, Math.cos(0.5)] })[1], 0.8, 0.002)
  })

  law('Dust dims a star\'s light evenly through even gas: to e^-0.7 and e^-2.5 where the depth comes to 0.7 and 2.5', t => {
    const [, all, some, most] = reachThrough('return 1.0;')({ reach: 0.2, dust: 3 })
    // Ionised gas keeps 0.3 of its dust
    t.within('where the depth is 0.7, clouds', some, all + (0.7 - 0.3 * 3 * all) / 3, 0.02)
    t.within('where it is 2.5, clouds', most, all + (2.5 - 0.3 * 3 * all) / 3, 0.02)
  })

  law('No ray and no star\'s own map meets more of the nebula\'s stars than its loops have room for, at any Cloud Size and Star Reach', t => {
    const shell = N.createNebulaShell()
    let ray = 0
    let own = 0
    let stars = 0
    for (let step = 0; step <= 24; step++) {
      const size = specs.nebulaSize.min * (specs.nebulaSize.max / specs.nebulaSize.min) ** (step / 24)
      for (const reach of [specs.nebulaReach.default, specs.nebulaReach.max]) {
        for (const which of [0, 1]) {
          N.layNebulaShell(shell, { ...defaults, nebulaSize: size, nebulaLit: 1, nebulaReach: reach }, which)
          stars = Math.max(stars, shell.count)
          const at = shell.stars
          const most = Math.max(shell.followed, 3) * shell.size
          for (let i = 0; i < 900; i++) {
            const up = 1 - 2 * (i + 0.5) / 900
            const across = Math.sqrt(1 - up * up)
            const way = [across * Math.cos(2.399963 * i), up, across * Math.sin(2.399963 * i)]
            let met = 0
            for (let j = 0; j < 4 * shell.count; j += 4) {
              const along = Math.min(Math.max(way[0] * at[j] + way[1] * at[j + 1] + way[2] * at[j + 2], shell.near), shell.far)
              if (Math.hypot(at[j] - along * way[0], at[j + 1] - along * way[1], at[j + 2] - along * way[2]) < most) met++
            }
            ray = Math.max(ray, met)
          }
          for (let i = 0; i < 4 * shell.count; i += 4) {
            let met = 0
            for (let j = 0; j < 4 * shell.count; j += 4) if (Math.hypot(at[j] - at[i], at[j + 1] - at[i + 1], at[j + 2] - at[i + 2]) < (shell.followed + 3) * shell.size) met++
            own = Math.max(own, met)
          }
        }
      }
    }
    t.below('the most stars a ray meets', ray, N.NEBULA_NEAR + 1)
    t.below('the most a star\'s own map meets', own, N.NEBULA_NEAR + 1)
    t.below('the most stars of a shell', stars, N.NEBULA_STARS + 1)
  })

  law('The nebula\'s near clouds cross the middle of the view at Drift Speed the way Drift Direction gives, the far ones Depth times slower, at any frame rate', t => {
    const way = readGlsl(cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'nebulaWay').text)
    const focal = 960
    // The camera's right, down and ahead in the scene, turned about both its axes
    const c = Math.cos(0.7)
    const s = Math.sin(0.7)
    const turned = [c, 0, -s, s * 0.6, 0.8, c * 0.6, s * 0.8, -0.6, c * 0.8]
    const still = [1, 0, 0, 0, 1, 0, 0, 0, 1]
    for (const [camera, follow, said] of [[still, 0, 'the camera at rest'], [turned, 1, 'a turned camera, Drift Follows Camera 1']]) {
      for (const angle of [0, 90, -143]) {
        const state = { nebulaDrift: 48, nebulaDriftAngle: angle, nebulaDriftFollow: follow, nebulaDepth: 1.6 }
        const turn = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1)
        const faster = turn.slice()
        for (let i = 0; i < 60; i++) m.composite_sky.nebulaDrifted(turn, state, camera, focal, 1 / 60)
        for (let i = 0; i < 240; i++) m.composite_sky.nebulaDrifted(faster, state, camera, focal, 1 / 240)
        let gap = 0
        for (let i = 0; i < 8; i++) gap = Math.max(gap, Math.abs(turn[i] - faster[i]))
        t.below(`the turn after a second at 60 frames against 240, ${said}, ${angle} degrees`, gap, 1e-12)
        for (const [shell, pace] of [[0, 1], [1, 1 / 1.6]]) {
          // Where the cloud that stood straight ahead is seen after the second: the direction the map reads as it
          const seen = (x, y) => {
            const ray = [0, 1, 2].map(k => x * camera[k] + y * camera[3 + k] + focal * camera[6 + k])
            const [qx, qy, qz, qw] = turn.subarray(4 * shell, 4 * shell + 4)
            const size = Math.hypot(...ray)
            return way({ rx: ray[0] / size, ry: ray[1] / size, rz: ray[2] / size, qx, qy, qz, qw }, 'vec3 w = nebulaWay(vec3(rx, ry, rz), vec4(qx, qy, qz, qw));', ['w.x', 'w.y', 'w.z'])
          }
          const gone = focal * Math.tan(48 * pace / focal)
          const at = seen(gone * Math.cos(angle * Math.PI / 180), -gone * Math.sin(angle * Math.PI / 180))
          t.below(`how far the ${shell === 0 ? 'near' : 'far'} cloud straight ahead is seen from ${gone.toFixed(1)} CSS pixels on, ${said}, ${angle} degrees`, focal * Math.hypot(at[0] - camera[6], at[1] - camera[7], at[2] - camera[8]), 0.001)
        }
      }
    }
  })

  law('The nebula\'s far clouds are seen through its near ones, and all behind it through both, dimmed and reddened by their dust; a blast lights that dust once its front is there', t => {
    const run = readGlsl(cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'nebulaLight').text)
    const { SCREEN_GAMMA } = m.shift_light
    const even = texel => table(1, 1, Array.from({ length: 6 }, () => texel).flat(), { channels: 4, depth: 6 })
    const still = {
      u_nebulaHydrogen: [1, 0, 0], u_nebulaOxygen: [0, 1, 0], u_nebulaStarlight: [0, 0, 1], u_nebulaNearTurn: [0, 0, 0, 1], u_nebulaFarTurn: [0, 0, 0, 1],
      u_colorLight: [1, 1, 1], u_lightPowerNow: 1
    }
    const seen = (near, far, { share = 1, flash = 0, since = -1 } = {}) => run({ since }, 'vec3 through; vec3 c = nebulaLight(vec3(0.3, 0.2, 0.9), since, through);',
      ['c.r', 'c.g', 'c.b', 'through.r', 'through.g', 'through.b'], { ...still, u_nebulaNear: even(near), u_nebulaFar: even(far), u_nebulaDust: [share, flash, -2] })
    const both = seen([0.1, 0.2, 0.3, 1.5], [1, 1, 1, 0.5])
    for (const [i, line] of ['hydrogen', 'oxygen', 'starlight'].entries()) t.near(`${line}: the near clouds' light and the far ones' through their dust`, both[i], [0.1, 0.2, 0.3][i] + Math.exp(-1.5 * N.LINES_DIMMED[i]), 1e-4)
    for (const [i, channel] of ['red', 'green', 'blue'].entries()) t.near(`what both let by of a star's ${channel}`, both[3 + i], Math.exp(-2 * N.SCREEN_DIMMED[i]), 1e-4)
    t.is('with a nebula fading in at none of its dust, a star\'s light let by', seen([0, 0, 0, 5], [0, 0, 0, 5], { share: 0 })[3], 1)
    const lit = seen([0, 0, 0, 1], [0, 0, 0, 0], { flash: 3, since: 0.5 })
    t.near('the light of a blast half a second past, in the dust a depth of 1 holds', lit[1], (1 - Math.exp(-N.SCREEN_DIMMED[1])) * 3 * 2 ** -1 * 1 ** SCREEN_GAMMA, 1e-4)
    t.is('before its front is there', seen([0, 0, 0, 1], [0, 0, 0, 0], { flash: 3, since: -0.1 })[1], 0)
  })

  law('A frame lays the nebula\'s maps when a setting they are laid from moves, and no frame else: not the drift, the camera\'s turn, the colours or the brightness', t => {
    const calls = []
    const { scene, input } = sceneOf(m, { fieldEnabled: false, nebula: 1, cameraSpin: 5 }, { calls })
    const drawsOf = set => {
      Object.assign(input.settings, set)
      calls.length = 0
      scene.advance(1 / 60, input)
      return calls.filter(([name, args]) => name === 'framebufferTexture2D' && args[2] >= 0 && args[4] === 0 || name === 'framebufferTextureLayer').length
    }
    const laid = drawsOf({})
    t.above('the draws of the first frame', laid, 12)
    t.is('of the next, the clouds drifting and the camera turning', drawsOf({}), 0)
    t.is('with other colours, another brightness, drift and flash', drawsOf({ nebula: 0.4, nebulaHydrogen: '#ffaa00', nebulaDrift: 90, nebulaFlash: 5 }), 0)
    t.is('with a denser gas', drawsOf({ nebulaMach: 9 }), laid)
    t.is('and of the frame after', drawsOf({}), 0)
    t.is('with no nebula', drawsOf({ nebula: 0, nebulaMach: 3 }), 0)
  })
}
