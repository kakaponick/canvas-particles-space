// The finish works in light (docs/scene/finish.md, F35): the bright pass and the finish, their mains cut out of
// the programs' text and run for each pixel in doubles and as a card rounds them. A stop of Grade Exposure
// doubles a pixel's light, Bloom Threshold is a level of light, the bright pass keeps the light of the frame's
// area, and the halo of two sources over one another is the sum of their halos. The film's grain is laid after
// the halo (F36): the halo is the same whatever the grain, and the grain the finish lays is the composite's. A
// photograph's detector counts the light, so its noise is the count's root and the amplifier's error, and filters that
// stand aside move red and blue and keep their light.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table } from '../mirrors/glsl_run.mjs'

// A program's main for the pixel at u_fragCoord, its gl_FragCoord, which hands back what it writes in fragColor.
// The finish's dither, half an 8-bit step of noise fixed to the pixel, is left out: it is no light
const mainOf = text => 'uniform vec4 u_fragCoord;\nvec4 fragColor;\nuniform vec3 u_light;\nuniform vec2 u_at;\n' + cutFunction(text, 'main').text
  .replaceAll('gl_FragCoord', 'u_fragCoord').replaceAll('gl_FragColor', 'fragColor').replace('color + dither', 'color').replace(/^.*float dither = .*$/m, '')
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
  // The halo's first level a texture of its own size here, the whole of its mip level (u_fill 1)
  const OFF = { u_tint: [0, 0, 0, 0], u_grade: [0, 1, 1, 1], u_gain: [1, 1, 1], u_lift: [0, 0, 0], u_letterbox: 0, u_fill: [1, 1] }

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
  // The bright pass's level of the frame of `sources`, or of the frame of the screen's numbers handed
  const halved = (run, sources, threshold, knee, frame = table(FRAME, FRAME, frameOf(sources).map(part => part ** (1 / SCREEN_GAMMA)), { channels: 3 })) => {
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

  // The composite's grain at a pixel of its screen (y down) and second: its hash, cut from the composite's text,
  // and the expression of the grain both programs are written with
  const { compositeFragmentShaderSource, finishGrainFragmentShaderSource } = m.webgl_shaders
  // The finish the renderer draws while Film Grain is above 0, and the one it draws at 0
  const grainedFinish = both(mainOf(finishGrainFragmentShaderSource))
  const { GRAIN_GLSL } = m.composite_film
  const grainText = 'uniform vec2 u_screen;\nuniform float u_time;\nuniform float u_filmGrain;\n' + cutFunction(compositeFragmentShaderSource, 'hash12').text +
    `\nfloat grainAt (vec2 screen) { return ${GRAIN_GLSL}; }`
  const grains = both(grainText)
  // A frame of light 0.1 (a screen's number of 0.35, which no grain to 0.5 takes below black) with B's sources on it
  const BASE = 0.1
  const lit = frameOf(B).map(part => part + BASE)
  const PIXELS = []
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) if ((x + 2 * y) % 3 === 0) PIXELS.push([x, y])

  law('The film\'s grain is laid after the lens\'s halo: the halo of a pixel is the same at Film Grain 0 and 0.5, and the grain the finish lays is the composite\'s at that pixel and second', t => {
    t.is('the composite\'s text lays the grain\'s expression', compositeFragmentShaderSource.includes(`color + ${GRAIN_GLSL}`), true)
    t.is('only while its knee\'s grain is on, 0 on a finished frame', compositeFragmentShaderSource.includes('if (u_filmGrain > 0.0 && u_knee_grain > 0.0)'), true)
    for (const how of Object.keys(finished)) {
      const grainAt = (x, y, grain, time) => grains[how]({}, '', ['grainAt(u_screen)'], { u_screen: [x + 0.5, FRAME - y - 0.5], u_time: time, u_filmGrain: grain })[0]
      for (const time of [0.37, 41.9]) {
        // The finish's numbers at each pixel, Film Grain `grain`, with the halo or without, graded by `stops` or not.
        // The frame is the composite's, which lays no grain on a finished frame (its knee's grain 0, held above)
        const finish = (grain, halo, stops) => {
          const numbers = []
          for (let y = 0; y < FRAME; y++) {
            for (let x = 0; x < FRAME; x++) {
              for (let i = 0; i < 3; i++) numbers.push(Math.max(lit[(y * FRAME + x) * 3 + i] ** (1 / SCREEN_GAMMA), 0))
            }
          }
          const frame = table(FRAME, FRAME, numbers, { channels: 3 })
          const level = halved(bright[how], [], 0, 0, frame)
          const grade = m.grade.createGrade()
          m.grade.readGrade(grade, { ...defaults, gradeExposure: stops, gradeContrast: 1, gradeSaturation: 1, gradeTemperature: m.grade.NEUTRAL_KELVIN, gradeTint: '#ffffff', gradeShadows: '#000000' })
          const run = grain > 0 ? grainedFinish[how] : finished[how]
          return PIXELS.map(([x, y]) => run({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'], {
            ...OFF,
            u_fragCoord: [x + 0.5, y + 0.5, 0, 1],
            u_resolution: [FRAME, FRAME],
            u_texel: [0.5 / LEVEL, 0.5 / LEVEL],
            u_frame: frame,
            u_bloom: table(LEVEL, LEVEL, level, { channels: 3 }),
            u_tint: halo ? [1, 1, 1, 1] : [0, 0, 0, 0],
            u_grade: grade.on ? [1, grade.contrast, grade.pivot, grade.saturation] : [0, 1, 1, 1],
            u_gain: [grade.gain.r, grade.gain.g, grade.gain.b],
            u_knee: KNEES.none,
            ...grain > 0 ? { u_filmGrain: grain, u_time: time } : {}
          }))
        }
        // The halo in the screen's numbers: what it adds to a pixel over the same pixel with none
        const haloOf = grain => {
          const [on, off] = [finish(grain, true, 0), finish(grain, false, 0)]
          return on.map((pixel, at) => pixel.map((number, i) => number - off[at][i]))
        }
        const [clean, grained] = [haloOf(0), haloOf(0.5)]
        let widest = 0
        let least = Infinity
        for (let at = 0; at < PIXELS.length; at++) {
          for (let i = 0; i < 3; i++) {
            widest = Math.max(widest, Math.abs(grained[at][i] - clean[at][i]))
            least = Math.min(least, clean[at][i])
          }
        }
        t.above(`${how}, second ${time}: the least halo of a pixel read, in the screen's numbers`, least, 1e-3)
        t.below(`${how}, second ${time}: the widest gap of a pixel's halo at Film Grain 0.5 from its halo at 0, in the screen's numbers`, widest, 1e-6)
        // The grain laid on the finished pixel, graded or not: the pixel at Film Grain 0.5 less the pixel at 0
        for (const stops of [0, 1]) {
          const [bare, laid] = [finish(0, true, stops), finish(0.5, true, stops)]
          let gap = 0
          let swing = 0
          for (const [at, [x, y]] of PIXELS.entries()) {
            const own = grainAt(x, y, 0.5, time)
            swing = Math.max(swing, Math.abs(own))
            for (let i = 0; i < 3; i++) gap = Math.max(gap, Math.abs(laid[at][i] - bare[at][i] - own))
          }
          t.above(`${how}, second ${time}, ${stops} stops: the widest grain of a pixel read`, swing, 0.1)
          t.below(`${how}, second ${time}, ${stops} stops: the widest gap of the grain laid on a finished pixel from the composite's there`, gap, 1e-6)
        }
      }
    }
  })

  // The finish with a photograph's detector and filters, handed what layPhoto makes of the settings at a seed
  const photographed = both(mainOf(m.webgl_shaders.finishPhotoFragmentShaderSource))
  const laid = (settings, seed) => {
    const photo = m.film_look.createPhoto()
    m.film_look.layPhoto(photo, { photoNoise: 0, photoReadNoise: 0, photoFringe: 0, ...settings }, seed)
    return { photo, handed: { u_photo: [photo.full, photo.read, photo.seedX, photo.seedY], u_aside: [photo.redX, photo.redY, photo.blueX, photo.blueY] } }
  }
  const numbersOf = lights => lights.map(part => part ** (1 / SCREEN_GAMMA))

  law('A detector\'s noise is its count\'s root and its amplifier\'s error: a pixel\'s mean light stays, each color by itself, and no other noise is in it', t => {
    const NOISE = 0.02
    const READ = 4
    const full = 1 / NOISE ** 2
    for (const [how, run] of Object.entries(photographed)) {
      const { handed } = laid({ photoNoise: NOISE, photoReadNoise: READ }, 7)
      // Even fields from a dim sky to white, bright enough that none of the noise is cut off at black. The function that
      // counts is read at 64 x 64 pixels, whose means lie within 4 of their own errors of the light
      for (const level of [0.02, 0.2, 1]) {
        const sums = [[0, 0], [0, 0], [0, 0]]
        let together = 0
        const count = 64 * 64
        const spread = Math.sqrt(level / full + (READ / full) ** 2)
        for (let y = 0; y < 64; y++) {
          for (let x = 0; x < 64; x++) {
            const got = run({}, '', ['detected(u_light, u_at).r', 'detected(u_light, u_at).g', 'detected(u_light, u_at).b'], { ...handed, u_light: [level, level, level], u_at: [x + 0.5, y + 0.5] })
            for (let i = 0; i < 3; i++) {
              sums[i][0] += got[i] - level
              sums[i][1] += (got[i] - level) ** 2
            }
            together += (got[0] - level) * (got[1] - level)
          }
        }
        for (const [i, [sum, square]] of sums.entries()) {
          t.below(`${how}, light ${level}, channel ${'rgb'[i]}: how far the mean stands from the light, over its own error`, Math.abs(sum / count) / (spread / Math.sqrt(count)), 4)
          t.within(`${how}, light ${level}, channel ${'rgb'[i]}: the noise over the root of the count and the amplifier's error together`, Math.sqrt(square / count) / spread, 1, 0.05)
        }
        t.below(`${how}, light ${level}: how far red's noise goes with green's`, Math.abs(together / count) / spread ** 2, 4 / Math.sqrt(count))
      }
    }
    t.is('with Detector Noise and Filter Offset at 0 the finish is another program', laid({ photoReadNoise: READ }, 7).photo.on, false)
  })

  law('Filters that stand aside move red and blue and keep their light: each by Filter Offset at the most, green not at all, one way over the frame and another for another seed', t => {
    const SIZE = 9
    const spot = new Array(SIZE * SIZE * 3).fill(0)
    for (let i = 0; i < 3; i++) spot[(4 * SIZE + 4) * 3 + i] = 0.6
    const frame = table(SIZE, SIZE, numbersOf(spot), { channels: 3 })
    for (const [how, run] of Object.entries(photographed)) {
      for (const seed of [5, 6]) {
        for (const offset of [0.3, 1.4]) {
          const { photo, handed } = laid({ photoFringe: offset }, seed)
          const [light, across, down] = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
          for (let y = 0; y < SIZE; y++) {
            for (let x = 0; x < SIZE; x++) {
              const got = run({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'], {
                ...OFF, ...handed, u_fragCoord: [x + 0.5, y + 0.5, 0, 1], u_resolution: [SIZE, SIZE], u_texel: [0.5, 0.5], u_frame: frame,
                u_bloom: table(1, 1, [0, 0, 0], { channels: 3 }), u_knee: KNEES.none, u_filmGrain: 0, u_time: 0
              }).map(number => lightOf(number, KNEES.none))
              for (let i = 0; i < 3; i++) {
                light[i] += got[i]
                across[i] += got[i] * (x - 4)
                down[i] += got[i] * (y - 4)
              }
            }
          }
          const where = `${how}, seed ${seed}, Filter Offset ${offset}`
          const asked = [[-photo.redX, -photo.redY], [0, 0], [-photo.blueX, -photo.blueY]]
          for (let i = 0; i < 3; i++) {
            t.within(`${where}, channel ${'rgb'[i]}: the spot's light over what it was`, light[i] / 0.6, 1, ROUNDING)
            t.below(`${where}, channel ${'rgb'[i]}: how far the spot's middle is from where its filter lays it, pixels`, Math.hypot(across[i] / light[i] - asked[i][0], down[i] / light[i] - asked[i][1]), 1e-4)
            t.below(`${where}, channel ${'rgb'[i]}: how far the filter stands aside, over Filter Offset`, Math.hypot(...asked[i]) / offset, 1 + ROUNDING)
          }
        }
      }
    }
    t.above('how far apart two seeds\' red filters stand, over Filter Offset', Math.hypot(laid({ photoFringe: 1 }, 5).photo.redX - laid({ photoFringe: 1 }, 6).photo.redX, laid({ photoFringe: 1 }, 5).photo.redY - laid({ photoFringe: 1 }, 6).photo.redY), 0.1)
  })

  law('A picture drawn finer than the screen is brought down with its light: each pixel of the screen the mean of the light over it', t => {
    // The pass's main, its read of a texel's light a table's
    const text = `uniform sampler2D u_picture;
      uniform vec2 u_size;
      vec3 smoothAt (ivec2 at) { return texture2D(u_picture, (vec2(at) + 0.5) / u_size).rgb; }
      uniform vec4 u_fragCoord;
      ` + cutFunction(m.screen_shaders.screenFragmentShaderSource.replace('#define smoothAt lightAt', ''), 'main').text.replaceAll('gl_FragCoord', 'u_fragCoord')
    const SCREEN = 4
    for (const [how, run] of Object.entries(both(text))) {
      for (const finer of [1, 1.25, 1.5, 1.75, 2]) {
        const across = SCREEN * finer
        // A light of its own in every texel, from black to past half of white
        const lights = Array.from({ length: across * across * 3 }, (_, i) => (i * 7919 % 101) / 101)
        const picture = table(across, across, lights, { channels: 3 })
        let widest = 0
        for (let y = 0; y < SCREEN; y++) {
          for (let x = 0; x < SCREEN; x++) {
            const got = run({}, 'main();', ['color.r', 'color.g', 'color.b'], { u_fragCoord: [x + 0.5, y + 0.5, 0, 1], u_finer: [finer, finer], u_picture: picture, u_size: [across, across] })
            for (let i = 0; i < 3; i++) {
              // The texels under the pixel, each by the part of it that lies there
              let mean = 0
              for (let v = 0; v < across; v++) {
                for (let u = 0; u < across; u++) {
                  const part = Math.max(Math.min((x + 1) * finer, u + 1) - Math.max(x * finer, u), 0) * Math.max(Math.min((y + 1) * finer, v + 1) - Math.max(y * finer, v), 0)
                  mean += part * lights[(v * across + u) * 3 + i] / finer ** 2
                }
              }
              widest = Math.max(widest, Math.abs(got[i] ** SCREEN_GAMMA - mean))
            }
          }
        }
        t.below(`${how}, Render Scale ${finer}: the widest gap of a pixel's light from the mean of its texels'`, widest, ROUNDING)
      }
    }
  })
}
