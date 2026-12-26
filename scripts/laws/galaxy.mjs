// The galaxy (src/lib/galaxy.ts, its programs galaxy_shaders.ts, its passes galaxy_pass.ts): the dust between its middle
// and a place, as the shade holds it and the march reads it, against the dust's own density summed along the way; its
// size and its plane on the screen; what a frame lays anew. The GLSL is the passes' own text, cut out by name (cut.mjs)
// and run in Node (glsl_run.mjs), a gas of the law's own in the map's stead. The turn's two texts are the row
// `galaxyTurning` of scripts/mirrors/rows.mjs, the dust's extinction and the gas's width the nebula's (nebula.mjs).
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl, table } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

export default function galaxy ({ law }, m) {
  const S = m.galaxy_shaders
  const G = m.galaxy
  const shadeText = S.galaxyShadeFragmentShaderSource
  const constant = name => Number(new RegExp(`const float ${name} = ([\\d.]+);`).exec(shadeText)[1])

  // The dust over a place and how high its sheet stands there, in rings with bare gaps between them
  const depthOver = r => 3 * Math.exp(-r / 6.2) * (1 + 0.6 * Math.sin(3 * r))
  const sheetAt = r => 0.05 * Math.sin(2 * r)
  const OVER = `vec4 lawOver (float row) {
    float r = RINGS * sinh(row * RING_SPAN);
    return vec4(3.0 * exp(-r / 6.2) * (1.0 + 0.6 * sin(3.0 * r)), 0.0, 0.0, 0.05 * sin(2.0 * r));
  }`

  law('The dust the light of a galaxy\'s middle meets on its way to a place is the disc\'s own, summed along the way, at any height, radius and Thickness', t => {
    // The shade laid whole, a texel of each row, its layers side by side in a table the march's reading takes for the array
    const main = cutFunction(shadeText, 'main').text
      .replaceAll('gl_FragCoord', 'u_fragCoord')
      .replace(/textureLod\(u_galaxyMap, vec3\(round, (.+?) \/ RING_SPAN, 0\.0\), 3\.0\)/g, 'lawOver($1 / RING_SPAN)')
      .replace(/layout\(location = \d\) out/g, '')
      .replace(/uniform (?:highp )?sampler2DArray \w+;/g, '')
      .replace('void main ()', `${OVER}\n  void main ()`)
    const lay = readGlsl(`uniform vec4 u_fragCoord;\n${main}`)
    const rows = S.GALAXY_SHADE_HEIGHT
    const layers = S.GALAXY_SHADE_LAYERS
    const held = new Float64Array(rows * layers * 4)
    const gives = Array.from({ length: layers }, (_, k) => ['r', 'g', 'b', 'a'].map(part => `shade${k}.${part}`)).flat()
    for (let row = 0; row < rows; row++) held.set(lay({}, 'main();', gives, { u_fragCoord: [0.5, row + 0.5, 0, 1] }), row * layers * 4)
    const read = readGlsl(cutFunction(S.galaxyMarchFragmentShaderSource, 'shaded').text
      .replace(/uniform (?:highp )?sampler2DArray u_galaxyShade;/, 'uniform sampler2D u_shadeLaid;')
      .replace(/textureLod\(u_galaxyShade, (.+?), 0\.0\)/g, 'shadeLaid($1)')
      .replace('float shaded (vec3 at)', `vec4 shadeLaid (vec3 where) {
        return texture(u_shadeLaid, vec2((where.z + 0.5) / ${layers}.0, where.y));
      }
      float shaded (vec3 at)`))
    const laid = table(layers, rows, held, { channels: 4 })

    const [SHEET, THROWN_HEIGHT, THROWN, SOURCE] = ['DUST_SHEET', 'THROWN_HEIGHT', 'THROWN', 'SOURCE'].map(constant)
    const layer = (z, h) => 0.5 / (h * Math.cosh(Math.min(Math.abs(z) / h, 300)) ** 2)
    const summed = (r, z, thick) => {
      const steps = 6000
      let sum = 0
      for (let k = 0; k < steps; k++) {
        const at = SOURCE + (k + 0.5) / steps * (r - SOURCE)
        const height = z * at / r / thick
        sum += depthOver(at) * ((1 - THROWN) * layer(height - sheetAt(at), SHEET) + THROWN * layer(height, THROWN_HEIGHT)) / thick
      }
      return sum * (r - SOURCE) / steps * Math.hypot(1, z / r)
    }
    let first = true
    for (const thick of [1, 4]) {
      let widest = 0
      for (const r of [0.12, 0.4, 1, 3, 8, 16]) {
        for (const slope of [0, 0.01, -0.03, 0.1, -0.3, 1, -2.6]) {
          const z = slope * r * thick
          const depth = read({ x: r, z }, '', ['shaded(vec3(x, 0.0, z))'], first ? { u_shadeLaid: laid, u_galaxyBody: [thick, 0, 0, 1], u_galaxyLight: [1, 1, 1, 1] } : {})[0]
          first = false
          widest = Math.max(widest, Math.abs(Math.exp(-depth) - Math.exp(-summed(r, z, thick))))
        }
      }
      first = true
      // The shade is held along sixteen ways and in 128 rings, and read between them
      t.below(`Thickness ${thick}: the widest gap in the share of the light let by`, widest, 0.03)
    }
    const along = summed(8.2, 0, 1)
    t.above('along the plane to the Sun\'s distance, the depth', along, 10)
    // The front meets a share of it, a hard X-ray's (Front Dimming's real value), which comes through
    const met = read({ x: 8.2, z: 0 }, '', ['shaded(vec3(x, 0.0, z))'], { u_shadeLaid: laid, u_galaxyBody: [1, 0, 0, 1], u_galaxyLight: [1, 1, 1, 1] })[0]
    const share = m.simulation_specs.SIMULATION_SETTING_SPECS.galaxyFrontDim.real
    t.near('the share of a hard X-ray\'s light let by there', Math.exp(-share * met), Math.exp(-share * along), 0.03)
  })

  law('A galaxy is as wide on the screen as Size says at the hole\'s distance, its middle as far off the hole as Across, Down and Away say, a line at Tilt 90, and stands still in the scene as the camera goes round it', t => {
    const place = (frame, [x, y, z]) => {
      const { view, focal, middleX, middleY } = frame
      const off = [x - view[0], y - view[1], z - view[2]]
      const along = row => off[0] * view[row] + off[1] * view[row + 1] + off[2] * view[row + 2]
      return [middleX + focal * along(3) / along(9), middleY + focal * along(6) / along(9), along(9)]
    }
    const still = { fieldEnabled: false, galaxy: 1, galaxyPace: 0, galaxySize: 40, blackHoleFollowing: false, cameraFloat: 0, cameraYaw: 0, cameraPitch: 0 }
    const frameWith = set => {
      const { scene, input } = sceneOf(m, { ...still, ...set })
      scene.advance(1 / 60, input)
      return { galaxy: scene.frame.galaxy, composite: scene.frame.composite }
    }
    const edge = G.GALAXY_ACROSS / 2
    const { galaxy: face, composite } = frameWith({})
    const [left, right] = [place(face, [-edge, 0, 0]), place(face, [edge, 0, 0])]
    t.near('Size 40, facing the camera: its width, CSS pixels of a 1080p frame', Math.hypot(right[0] - left[0], right[1] - left[1]), 0.4 * 1080, 0.01)
    t.near('its middle from the hole\'s, CSS pixels', Math.hypot(place(face, [0, 0, 0])[0] - composite.holeX, place(face, [0, 0, 0])[1] - composite.holeY), 0, 0.01)
    // Across and Down in its own light years, 3.26156 to the parsec
    const { galaxy: aside, composite: under } = frameWith({ galaxyAcross: 30, galaxyDown: -20 })
    const [asideX, asideY] = place(aside, [0, 0, 0])
    t.near('Across 30: its middle right of the hole, CSS pixels', asideX - under.holeX, 30 / 3.26156 / 30 * 0.4 * 1080, 0.01)
    t.near('Down -20: its middle below the hole', asideY - under.holeY, -20 / 3.26156 / 30 * 0.4 * 1080, 0.01)
    // Away as far as the camera stands from the hole halves its size, to the five figures the parsec is given in
    const depth = place(face, [0, 0, 0])[2]
    const { galaxy: behind } = frameWith({ galaxyAway: depth * 3.26156 })
    t.near('Away by the camera\'s own distance: twice as far', place(behind, [0, 0, 0])[2] / depth, 2, 2e-5)
    const [near_, far_] = [place(behind, [-edge, 0, 0]), place(behind, [edge, 0, 0])]
    t.near('and half as wide, CSS pixels', Math.hypot(far_[0] - near_[0], far_[1] - near_[1]), 0.2 * 1080, 0.01)
    const { galaxy: tipped } = frameWith({ galaxyTilt: 90 })
    const spots = [0, 1, 2, 3, 4, 5].map(k => place(tipped, [edge * Math.cos(k), edge * Math.sin(k), 0]))
    t.near('Tilt 90: how far its rim stands off a line, CSS pixels', Math.max(...spots.map(spot => Math.abs(spot[1] - place(tipped, [0, 0, 0])[1]))), 0, 0.01)
    // Elevation carries the camera round the galaxy as Tilt tips the galaxy before it
    const { galaxy: above } = frameWith({ cameraPitch: 55 })
    t.near('from Elevation 55, its north off the line of sight, degrees', Math.acos(Math.abs(above.view[11])) * 180 / Math.PI, 55, 0.01)
    t.near('and its distance, over that straight on', place(above, [0, 0, 0])[2] / place(face, [0, 0, 0])[2], 1, 1e-6)
  })

  law('A frame lays the galaxy\'s map and its shade when its clock or its shape moves or a seek puts the clock back, its gas\'s tiles when the gas does, and none of them else: not the camera, the light or the front', t => {
    const calls = []
    const { scene, input } = sceneOf(m, { fieldEnabled: false, galaxy: 1, galaxyPace: 0, cameraSpin: 5 }, { calls })
    // A pass is told by the size of what it draws into
    const laidBy = set => {
      Object.assign(input.settings, set)
      calls.length = 0
      scene.advance(1 / 60, input)
      const into = (width, height) => calls.filter(([name, args]) => name === 'viewport' && args[2] === width && args[3] === height).length
      return [into(S.GALAXY_TILE, S.GALAXY_TILE), into(S.GALAXY_MAP_WIDTH, S.GALAXY_MAP_HEIGHT), into(S.GALAXY_SHADE_WIDTH, S.GALAXY_SHADE_HEIGHT)].join(' ')
    }
    t.is('the first frame: tiles, map, shade', laidBy({}), '1 1 1')
    t.is('the next, the camera turning', laidBy({}), '0 0 0')
    t.is('with other lights, dust, height and a front', laidBy({ galaxy: 0.6, galaxyCore: 500, galaxyDust: 2, galaxyThick: 2, galaxyYoungLight: 3, galaxyFront: 20, galaxyOld: '#ffaa00' }), '0 0 0')
    t.is('with a clock moved', laidBy({ galaxyClock: 5 }), '0 1 1')
    t.is('with another count of arms', laidBy({ galaxyArms: 2 }), '0 1 1')
    t.is('with a rougher gas', laidBy({ galaxyRoughness: 0.9 }), '1 1 1')
    t.is('with the clock moved and no light in the middle', laidBy({ galaxyClock: 9, galaxyCore: 0, galaxyFront: 0 }), '0 1 0')
    t.is('and the light back', laidBy({ galaxyCore: 1 }), '0 0 1')
    t.is('with its own pace', laidBy({ galaxyPace: 2 }), '0 1 1')
    // A film's seek goes on from the clock its copy was taken at, over the map a later frame laid
    const copy = scene.save()
    const played = [laidBy({}), scene.frame.galaxy.clock].join(' at ')
    for (let i = 0; i < 20; i++) scene.advance(1 / 60, input)
    t.is('a copy put back', copy !== null && scene.load(copy), true)
    t.is('the frame after it: what it lays, and its clock', [laidBy({}), scene.frame.galaxy.clock].join(' at '), played)
    t.is('with no galaxy', laidBy({ galaxy: 0, galaxyArms: 6 }), '0 0 0')
  })
}
