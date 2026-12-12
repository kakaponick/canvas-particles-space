// The finish works in light (docs/scene/finish.md, F35): the bright pass and the finish, their mains cut out of
// the programs' text and run for each pixel in doubles and as a card rounds them. A stop of Grade Exposure
// doubles a pixel's light, Bloom Threshold is a level of light, the bright pass keeps the light of the frame's
// area, and the halo of two sources over one another is the sum of their halos.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table } from '../mirrors/glsl_run.mjs'

// A program's main for the pixel at u_fragCoord, its gl_FragCoord, which hands back what it writes in fragColor.
// The finish's dither, half an 8-bit step of noise fixed to the pixel, is left out: it is no light
const mainOf = text => 'uniform vec4 u_fragCoord;\nvec4 fragColor;\n' + cutFunction(text, 'main').text
  .replaceAll('gl_FragCoord', 'u_fragCoord').replaceAll('gl_FragColor', 'fragColor').replace('color + dither', 'color')
const both = text => ({ exact: readGlsl(text), card: readGlsl(text, CARD) })

// The card's float keeps a light to some 1e-7 of itself, and a power is two roundings of it, one each way
const ROUNDING = 1e-5

export default function finish ({ law }, m) {
  const { SCREEN_GAMMA } = m.shift_light
  const { finishFragmentShaderSource, bloomBrightFragmentShaderSource } = m.webgl_shaders
  const finished = both(mainOf(finishFragmentShaderSource))
  const bright = both(mainOf(bloomBrightFragmentShaderSource))

  // Highlight Knee at its default, as the renderer sends it (decayRate in particle_renderer.ts), and a knee above
  // every light drawn, which leaves the finish's numbers the gamma's alone
  const kneeAt = level => [level, 1 - level, -Math.fround(Math.fround(1 / Math.fround(1 - level)) * Math.fround(Math.LOG2E))]
  const defaults = m.particle_store.useParticleStore.getState()
  const KNEES = { default: kneeAt(defaults.filmKnee), none: [1000, 1, -1] }
  // The light a screen's number stands for, the knee undone first
  const lightOf = (number, [level, room, rate]) => {
    const unkneed = number <= level ? number : level + Math.log2(1 - (number - level) / room) / rate
    return unkneed ** SCREEN_GAMMA
  }
  const OFF = { u_tint: [0, 0, 0, 0], u_grade: [0, 1, 1, 1], u_gain: [1, 1, 1], u_lift: [0, 0, 0], u_letterbox: 0 }

  // The finish of one pixel whose light is `light`, the grade read from the settings at Grade Exposure `stops`
  const graded = (run, light, stops, knee) => {
    const grade = m.grade.createGrade()
    m.grade.readGrade(grade, { ...defaults, gradeExposure: stops, gradeContrast: 1, gradeSaturation: 1, gradeTemperature: m.grade.NEUTRAL_KELVIN, gradeTint: '#ffffff', gradeShadows: '#000000' })
    const handed = {
      ...OFF,
      u_fragCoord: [0.5, 0.5, 0, 1],
      u_resolution: [1, 1],
      u_texel: [0.5, 0.5],
      u_frame: table(1, 1, light.map(part => part ** (1 / SCREEN_GAMMA)), { channels: 3 }),
      u_bloom: table(1, 1, [0, 0, 0], { channels: 3 }),
      u_knee: knee,
      u_grade: grade.on ? [1, grade.contrast, grade.pivot, grade.saturation] : [0, 1, 1, 1],
      u_gain: [grade.gain.r, grade.gain.g, grade.gain.b]
    }
    return run({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'], handed).map(number => lightOf(number, knee))
  }

  law('A stop of Grade Exposure doubles a pixel\'s light, under the film\'s knee and through it', t => {
    for (const [how, run] of Object.entries(finished)) {
      for (const [kneeName, knee] of Object.entries(KNEES)) {
        // Lights from the faint sky to past white, each channel apart
        for (const light of [[0.004, 0.01, 0.02], [0.05, 0.1, 0.2], [0.3, 0.25, 0.4], [1.2, 0.9, 1.5]]) {
          for (const stops of [-3, -1, 0, 0.5, 2]) {
            // Light the knee rolls within a twentieth of the room's top is past what a float lets the law undo
            if (kneeName === 'default' && Math.max(...light) * 2 ** (stops + 1) > 2) continue
            const before = graded(run, light, stops, knee)
            const after = graded(run, light, stops + 1, knee)
            for (const [i, channel] of ['r', 'g', 'b'].entries()) {
              const where = `${how}, knee ${kneeName}: a light of ${light[i]} in ${channel}, from ${stops} stops to ${stops + 1}`
              t.within(`${where}: the light after over the light before`, after[i] / before[i], 2, ROUNDING)
            }
          }
        }
      }
    }
  })

  // A frame of 12 x 12 pixels, its light in a few pixels away from the edges, halved by the bright pass into a
  // level of 6 x 6
  const [FRAME, LEVEL] = [12, 6]
  const frameOf = sources => {
    const data = new Array(FRAME * FRAME * 3).fill(0)
    for (const [x, y, light] of sources) {
      for (let i = 0; i < 3; i++) data[(y * FRAME + x) * 3 + i] += light[i]
    }
    return data
  }
  const halved = (run, sources, threshold, knee) => {
    const frame = table(FRAME, FRAME, frameOf(sources).map(part => part ** (1 / SCREEN_GAMMA)), { channels: 3 })
    const level = []
    for (let y = 0; y < LEVEL; y++) {
      for (let x = 0; x < LEVEL; x++) {
        level.push(...run({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'], {
          u_fragCoord: [x + 0.5, y + 0.5, 0, 1],
          u_source: frame,
          u_texel: [1 / FRAME, 1 / FRAME],
          u_target: [LEVEL, LEVEL],
          u_bright: [threshold, knee, 1 / (4 * knee + 0.00001)]
        }))
      }
    }
    return level
  }
  const A = [[5, 5, [0.3, 0.2, 0.1]], [6, 5, [0.8, 0.8, 0.8]]]
  const B = [[5, 5, [0.5, 0.6, 0.9]], [5, 6, [2.5, 1.5, 0.5]], [7, 6, [0.05, 0.02, 0.01]]]

  law('Bloom Threshold is a level of light: the bright pass\'s level holds the light of the frame\'s pixels above it, a quarter in each of its pixels', t => {
    for (const [how, run] of Object.entries(bright)) {
      for (const threshold of [0, 0.07, 0.5, 1]) {
        const level = halved(run, B, threshold, 0)
        for (let i = 0; i < 3; i++) {
          let held = 0
          for (let at = i; at < level.length; at += 3) held += level[at]
          // Each pixel's light less the threshold, its colour kept: the light times its brightest channel's share above
          let above = 0
          for (const [, , light] of B) {
            const peak = Math.max(...light)
            above += light[i] * Math.max(peak - threshold, 0) / peak
          }
          t.within(`${how}, Threshold ${threshold}, channel ${'rgb'[i]}: four times the level's light over the light above the threshold`, 4 * held / above, 1, ROUNDING)
        }
      }
    }
  })

  law('The halo of two sources over one another is the sum of their halos, in the bright pass\'s level and in the light the finish lays', t => {
    for (const [how, run] of Object.entries(bright)) {
      const [a, b, sum] = [halved(run, A, 0, 0), halved(run, B, 0, 0), halved(run, [...A, ...B], 0, 0)]
      let widest = 0
      for (let at = 0; at < sum.length; at++) widest = Math.max(widest, Math.abs(sum[at] - a[at] - b[at]) / Math.max(sum[at], 1e-3))
      t.below(`${how}: the widest gap of the level from the sum of the two levels, over the level`, widest, ROUNDING)
      // The finish lays each level's halo over a black frame at Bloom 1, its knee above all
      const laid = level => {
        const halo = table(LEVEL, LEVEL, level, { channels: 3 })
        const lights = []
        for (const [x, y] of [[5, 5], [6, 5], [4, 7], [8, 8], [2, 3]]) {
          const numbers = finished[how]({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'], {
            ...OFF,
            u_fragCoord: [x + 0.5, y + 0.5, 0, 1],
            u_resolution: [FRAME, FRAME],
            u_texel: [0.5 / LEVEL, 0.5 / LEVEL],
            u_frame: table(1, 1, [0, 0, 0], { channels: 3 }),
            u_bloom: halo,
            u_tint: [1, 1, 1, 1],
            u_knee: KNEES.none
          })
          lights.push(...numbers.map(number => lightOf(number, KNEES.none)))
        }
        return lights
      }
      const [seenA, seenB, seenSum] = [laid(a), laid(b), laid(sum)]
      for (let at = 0; at < seenSum.length; at++) {
        t.within(`${how}: the finish's light at a pixel of the halo, channel ${'rgb'[at % 3]}, over the sum of the two halos' lights`, seenSum[at] / (seenA[at] + seenB[at]), 1, ROUNDING)
      }
    }
  })
}
