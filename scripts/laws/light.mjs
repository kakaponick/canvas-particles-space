// A particle's light adds (docs/scene.md, "A particle's light adds"): the stamp lays the light a particle
// gives off over a frame on the pixels its disc sweeps, and the trails hold it the same at any frame rate.
//
// The stamp's share of a pixel is strokeLight of the particle's fragment shader (stroke_shaders.ts), cut out
// by name (cut.mjs) and worked out in Node (glsl_run.mjs), in doubles and as a card rounds it: summed over
// the pixels it is the disc's area, wherever the stroke stands on them and however long it is, and two
// strokes of half a frame lay on every pixel what the stroke of the whole frame lays. The pixels here lie
// square to the stroke, which is where a sum over them is the integral itself; on a stroke at a slant the
// sum is the integral's on a slanted grid. A particle's disc by its depth is footprint of the field's step
// (step_disc.ts), cut out the same way: its light, each pixel's times the area drawn, falls as the inverse
// square of its distance, under Min Size too. What the trails hold is read off the scene itself on the stand-in
// (stand_in.mjs): the light a frame's stroke is given and the share of the trails a frame's fade takes, as
// the renderer sends them (u_energy, u_fade), at frame rates from 30 to 240 a second. The light on the card,
// stamped, faded and read back, is `node scripts/light.mjs`.
// A trail drawn anew while the camera moves (steady_trails.ts) is held to the strokes of the frames it stands for.
// What the composite draws adds in light (docs/scene/light.md): its whole main, cut out of the pass's text and
// run for one pixel, gives the screen's numbers of a ring over the particles' light, of each alone, and of both;
// and what it draws with no shift of its own comes in g^Beaming brighter by the camera's own climb, read with
// the number advance hands it from cameras 29, 12 and 3 r_s off, as the sheet's light it sends. Round two holes a
// body's climb (the step's pairLapse) and the camera's together are the pair's metric's (F34).
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl, table } from '../mirrors/glsl_run.mjs'
import { frameOf, sceneOf, standIn } from './stand_in.mjs'

// Radii of a disc in device pixels: the least the stamp draws (a particle under a pixel wide), one of the
// field's near particles at the default size, and a wide one
const RADII = [0.5, 1.2, 3]
// Lengths of a stroke in device pixels: a particle that stands still, one that moves less than the hundredth
// of a pixel the stamp draws as its disc, a slow one, and fast ones
const LENGTHS = [0, 0.004, 0.37, 5, 41.3]
// Where the stroke's line and its start stand on the pixels: shares of a pixel across it and along it
const PLACES = [[0, 0], [0.5, 0.5], [0.23, 0.71]]

export default function light ({ law }, m) {
  const text = cutFunction(m.webgl_shaders.particleFragmentShaderSource, 'strokeLight').text
  const runs = { exact: readGlsl(text), card: readGlsl(text, CARD) }
  const share = (how, across, from, len, r) => runs[how]({ across, from, len, r }, '', ['strokeLight(across, from, len, r)'])[0]
  // The light of a stroke summed over the pixels square to it whose middles lie `across` and `from` past a
  // pixel's: every pixel the light can reach, a pixel past the disc's edge and the stroke's ends
  const summed = (how, len, r, [across, from]) => {
    const reach = Math.ceil(r) + 2
    let total = 0
    for (let row = -reach; row <= reach; row++) {
      for (let column = -reach; column <= Math.ceil(len) + reach; column++) total += share(how, row + across, column + from, len, r)
    }
    return total
  }

  law('A stroke lays its disc\'s area of light on the pixels at any length, wherever it stands on them', t => {
    for (const r of RADII) {
      for (const len of LENGTHS) {
        for (const place of PLACES) {
          const where = `a disc ${r} px wide${len > 0 ? `, ${len} px long` : ', still'}, ${place[0]} and ${place[1]} of a pixel off`
          t.within(`${where}, the light summed over the pixels against pi r^2`, summed('exact', len, r, place), Math.PI * r * r, 1e-9)
          // A card rounds each pixel's share to a float, and a share is a difference of two areas
          t.within('and as a card rounds it', summed('card', len, r, place), Math.PI * r * r, 1e-4)
        }
      }
    }
  })

  // A disc past WIDE_DISC takes its rows by Gauss and Legendre (rowChord): a body near the camera is
  // hundreds to thousands of device pixels across (footprint, step_disc.ts). Its pixels are too many to sum
  // whole, so its rows are summed across and one row's pixels along, which multiply to the sum over all
  const rowText = cutFunction(m.webgl_shaders.particleFragmentShaderSource, 'rowChord').text
  const rows = { exact: readGlsl(rowText), card: readGlsl(rowText, CARD) }
  const rowChord = (how, across, r) => rows[how]({ across, r }, '', ['rowChord(across, r)'])[0]
  law('A wide disc lays its area of light too: its rows add to half its area, and each row\'s pixels to twice its chord at any length', t => {
    for (const how of ['exact', 'card']) {
      // Gauss and Legendre's three points miss the chord's integral by under a millionth where it bends
      // least, and a card's float rounds each row
      const tolerance = how === 'exact' ? 1e-6 : 1e-4
      for (const r of [4.5, 12, 100, 1000, 3000]) {
        for (const off of [0, 0.5, 0.23]) {
          let total = 0
          for (let row = -Math.ceil(r) - 2; row <= Math.ceil(r) + 2; row++) total += rowChord(how, row + off, r)
          t.within(`${how}: a disc of radius ${r} px, its rows ${off} of a pixel off, summed against pi r^2 / 2`, total, Math.PI * r * r / 2, tolerance)
        }
        // One row, a third of the way out, its pixels along the stroke
        const across = r / 3 + 0.23
        const chord = rowChord(how, across, r)
        for (const len of [0.004, 0.37, 5, 41.3]) {
          let total = 0
          for (let column = -Math.ceil(r) - 3; column <= Math.ceil(r + len) + 3; column++) total += share(how, across, column + 0.71, len, r)
          t.within(`${how}: radius ${r}, ${len} px long: a row's pixels against twice its chord`, total, 2 * chord, tolerance)
        }
      }
    }
  })

  // Camera Trails off: a trail drawn anew is chords between the places kept (steady_trails.ts), each laying its time's light
  // faded along its way (steadyKept). Against the frames' own strokes, each faded by its age, along a straight way, where a
  // chord leaves nothing out but the light's step from frame to frame
  const kept = readGlsl(cutFunction(m.webgl_shaders.steadyFragmentShaderSource, 'steadyKept').text)
  law('A trail drawn anew holds the light the frames it stands for laid', t => {
    const FRAMES = 30
    for (const fade of [0.15, 0.04]) {
      const rate = m.particle_renderer.trailRate(fade)
      // The places as the pass keeps them after some seconds of 60 Hz frames, one joining a frame, from the newest back
      const order = Array.from({ length: 13 }, (_, slot) => slot)
      const ages = new Float64Array(13)
      let count = 0
      for (let frame = 0; frame < 400; frame++) {
        const slot = count < 12 ? count + 1 : m.steady_trails.leastKnot(order, ages, count, rate)
        order.unshift(...order.splice(slot, 1))
        count = Math.min(count + 1, 12)
        ages[order[0]] = 0
        for (let k = 1; k <= count; k++) ages[order[k]] += 1
      }
      const knots = order.slice(0, count + 1).map(slot => ages[slot])
      t.is(`Trail Fade ${fade}: the places kept lie from the newest to the oldest`, knots.every((age, k) => k === 0 || age > knots[k - 1]), true)
      t.below(`Trail Fade ${fade}: the light the trail's end drops past its oldest place`, Math.exp(-rate * knots.at(-1)), 0.003)
      // A chord misses its arc by the square of its time, and holds light by its time and the fade: summed, against as
      // many chords of one length
      const bent = chords => chords.reduce((sum, [length, age]) => sum + length ** 3 * Math.exp(-rate * age), 0)
      const even = knots.at(-1) / count
      t.below(`Trail Fade ${fade}: the light its chords leave off the way's bend, of what as many even ones leave`,
        bent(knots.slice(1).map((age, k) => [age - knots[k], knots[k]])) / bent(knots.slice(1).map((_, k) => [even, even * k])), 1.1)
      for (const pace of [0, 0.3, 4]) {
        for (const r of [0.5, 3]) {
          const reach = Math.ceil(r) + 2
          let laid = 0
          let drawn = 0
          let widest = 0
          let brightest = 0
          for (let row = -reach; row <= reach; row++) {
            for (let column = -Math.ceil(pace * FRAMES * 6) - reach; column <= reach; column++) {
              const across = row + 0.23
              const at = column + 0.71
              let frames = 0
              for (let ago = 0; ago < 400; ago++) {
                if (pace > 0 && (at < -pace * (ago + 1) - reach || at > -pace * ago + reach)) continue
                frames += share('exact', across, at + pace * (ago + 1), pace, r) * (1 - Math.exp(-rate)) / rate * Math.exp(-rate * ago)
              }
              let chords = 0
              for (let k = 0; k < count; k++) {
                const len = pace * (knots[k + 1] - knots[k])
                const from = at + pace * knots[k + 1]
                if (from < -reach || from > len + reach) continue
                chords += share('exact', across, from, len, r) * (knots[k + 1] - knots[k]) *
                  kept({ across, from, len, r, older: knots[k + 1], newer: knots[k], rate }, '', ['steadyKept(across, from, len, r, vec3(older, newer, rate))'])[0]
              }
              laid += frames
              drawn += chords
              widest = Math.max(widest, Math.abs(frames - chords))
              brightest = Math.max(brightest, frames)
            }
          }
          const where = `Trail Fade ${fade}, ${pace} px a frame, a disc ${r} px in radius`
          t.within(`${where}: the whole trail's light`, drawn, laid, 0.005)
          t.below(`${where}: the widest gap on a pixel, as a share of the brightest`, widest / brightest, 0.06)
        }
      }
    }
  })

  law('Two strokes of half a frame, each at half the light, lay on every pixel what the stroke of the whole frame lays', t => {
    for (const r of RADII) {
      for (const len of [0.37, 5, 41.3]) {
        let widest = 0
        const reach = Math.ceil(r) + 2
        for (let row = -reach; row <= reach; row++) {
          for (let column = -reach; column <= Math.ceil(len) + reach; column++) {
            const across = row + 0.23
            const from = column + 0.71
            const whole = share('exact', across, from, len, r)
            const halves = 0.5 * share('exact', across, from, len / 2, r) + 0.5 * share('exact', across, from - len / 2, len / 2, r)
            widest = Math.max(widest, Math.abs(halves - whole))
          }
        }
        t.below(`a disc ${r} px wide, ${len} px long: the widest gap on a pixel between the halves and the whole`, widest, 1e-12)
      }
    }
  })

  // A particle's disc by its depth: footprint of the field's step (step_disc.ts), cut out by name and worked
  // out as the stamp lays it. The light a particle lays on the frame is each pixel's light (its brightness by
  // depth times the spread of a disc drawn wider than it is) times the area drawn, which the law above holds
  // the stamp to; a disc the step draws under a device pixel the stamp draws a pixel wide, its light spread
  // by its width squared (particleVertexShaderSource), which keeps the same product
  const stepText = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
  const footprintText = cutFunction(stepText, 'footprint').text
  const footprints = { exact: readGlsl(footprintText), card: readGlsl(footprintText, CARD) }
  // The light on the frame of a particle `size` wide at the hole's depth whose move runs from z0 to z1 (shares
  // of the hole's depth), seen `seen` focal lengths off the middle, under Min Size `least` and Depth Fade `fade`
  const laidLight = (how, z0, z1, seen, size, least, fade) => {
    const [drawn, bright, spread] = footprints[how]({ z0, z1, sx: seen[0], sy: seen[1], size, least, fade }, '',
      ['footprint(vec2(z0, z1), vec2(sx, sy), size, least, fade).x', 'footprint(vec2(z0, z1), vec2(sx, sy), size, least, fade).y',
        'footprint(vec2(z0, z1), vec2(sx, sy), size, least, fade).z'])
    return { drawn, light: bright * spread * Math.PI * drawn * drawn / 4 }
  }
  // Depths in shares of the hole's: a particle near the camera, at the hole and past it; and the multiples of
  // each the law asks for
  const DEPTHS = [0.05, 0.3, 1, 2.5]
  const TIMES = [2, 4, 8]

  law('A particle\'s light falls as the inverse square of its distance, and under the least footprint its light is kept', t => {
    for (const how of ['exact', 'card']) {
      const share = 0.01
      for (const z of DEPTHS) {
        // Size 3 and Min Size 0: the footprint above the floor at every depth; Min Size 40: under it from the
        // nearest depths out
        for (const least of [0, 40]) {
          const near = laidLight(how, z, z, [0, 0], 3, least, 1)
          for (const k of TIMES) {
            const far = laidLight(how, k * z, k * z, [0, 0], 3, least, 1)
            const floor = far.drawn > 3 / (k * z) * 1.0000001 ? `, under the floor (${far.drawn.toFixed(1)} px drawn)` : ''
            t.within(`${how}: at ${k} times ${z} of the hole's depth${floor}, its light against 1/${k}^2 of it`, far.light / near.light, 1 / (k * k), share)
          }
        }
        // Over a move at a steady pace from z to 2z, the mean of the inverse square along it
        const steps = 100000
        let mean = 0
        for (let i = 0; i < steps; i++) mean += 1 / (z * (1 + (i + 0.5) / steps)) ** 2 / steps
        t.within(`${how}: a move from ${z} to twice it lays the inverse square's mean over it`, laidLight(how, z, 2 * z, [0, 0], 3, 0, 1).light, mean * Math.PI * 9 / 4, share)
        // Off the middle a flat picture's image of a body is an ellipse D / z long along the line from the
        // middle, as wide across: its area D / z times the one straight ahead
        for (const seen of [[0.4, 0], [0.7, 0.4], [1, 0.5625]]) {
          const stretch = Math.hypot(1, seen[0], seen[1])
          t.within(`${how}: ${seen.join(', ')} focal lengths off the middle at ${z}, its light against the ellipse's area`, laidLight(how, z, z, seen, 3, 0, 1).light / laidLight(how, z, z, [0, 0], 3, 0, 1).light, stretch, share)
        }
        // Depth Fade is the inverse square's power in multiples of nature's
        for (const fade of [0, 0.5, 2]) {
          const at = laidLight(how, z, z, [0, 0], 3, 0, fade).light
          t.within(`${how}: Depth Fade ${fade}, at twice ${z} its light against 1/2^${2 * fade} of it`, laidLight(how, 2 * z, 2 * z, [0, 0], 3, 0, fade).light / at, 2 ** (-2 * fade), share)
        }
      }
    }
  })

  // A pixel of the layer behind the holes that a particle of light 1 covers whole every frame, followed through
  // the calls the scene makes on the stand-in, in their order, over `frames` frames of `frameScale` 60ths of a
  // second each: a draw of the stamp adds the light it was handed to the frame's layer, a draw of the fade
  // takes its share of what the pixel holds and its floor and adds the frame's layer, which the next frame
  // starts empty, and the composite pass reads what the pixel holds times the trails' scale. A program is
  // known by the uniform first sent while it was in use. The light the composite pass read at each frame, and
  // the shares the fades took (a frame's draw of the fade that takes none adds the frame's light alone)
  const followed = (settings, frameScale, frames) => {
    const calls = []
    const { scene, input } = sceneOf(m, settings, { calls })
    const sent = new Map()
    const programOf = new Map()
    let program = null
    let held = 0
    let fresh = 0
    let next = 0
    const seen = []
    const shares = []
    for (let frame = 0; frame < frames; frame++) {
      scene.advance(frameScale / 60, input)
      for (; next < calls.length; next++) {
        const [name, args] = calls[next]
        if (name === 'useProgram') {
          program = args[0]
        } else if (name.startsWith('uniform') && args[0]?.name) {
          sent.set(args[0].name, args.slice(1))
          if (!programOf.has(args[0].name)) programOf.set(args[0].name, program)
        } else if (name === 'drawArrays' && program === programOf.get('u_fade')) {
          const [share, floor] = sent.get('u_fade')
          held = held * (1 - share) - floor + fresh
          fresh = 0
          if (share > 0) shares.push(share)
        } else if (name === 'drawArraysInstanced' && program === programOf.get('u_energy') && (sent.get('u_side')?.[0] ?? 0) === 0 && (sent.get('u_second')?.[0] ?? 0) === 0) {
          // The particles' strokes; the stamp of their second images (u_second 1, Ray Image) is other light
          fresh += sent.get('u_energy')[0]
        } else if (name === 'drawArrays' && program === programOf.get('u_trailScale')) {
          seen.push(Math.max(held, 0) * sent.get('u_trailScale')[0])
        }
      }
    }
    return { seen, shares }
  }
  const RATES = [30, 60, 144, 240]
  // Frames followed: at least 120 (two seconds at 30 a second, some twenty fades at the defaults), and enough
  // for three fades at the slowest Trail Fade, each taken the frame the fade owed passes a halving
  const framesFor = (trailIntensity, frameScale) =>
    Math.max(120, 3 * (Math.floor(Math.LN2 / (-Math.log(Math.max(1 - trailIntensity, 0.01)) * frameScale)) + 1) + 1)
  // What the floor the fades take besides their share (2^-24 a fade) makes of a pixel's light, against the
  // least light followed, an eighth of a 60 Hz frame's at Light Energy 0.7
  const FLOOR_SHARE = 1e-6

  law('The trails hold a light given off steadily at Light Energy / -ln(1 - Trail Fade) at any frame rate, Trail Fade 1 as 0.99', t => {
    for (const [trailIntensity, lightEnergy] of [[0.15, 2], [0.03, 2], [0.01, 2], [0.5, 0.7], [1, 3]]) {
      const rate = -Math.log(Math.max(1 - trailIntensity, 0.01))
      const held = lightEnergy / rate
      for (const perSecond of RATES) {
        const frameScale = 60 / perSecond
        const kept = Math.exp(-rate * frameScale)
        const frames = framesFor(trailIntensity, frameScale)
        const { seen, shares } = followed({ trailIntensity, lightEnergy }, frameScale, frames)
        // A light laid every frame and faded by e^(-rate t) holds Light Energy / rate (1 - kept^n) after n
        // frames, whose end is Light Energy / rate: the widest gap from that over every frame followed
        let widest = 0
        seen.forEach((light, at) => {
          widest = Math.max(widest, Math.abs(light / (held * (1 - Math.pow(kept, at + 1))) - 1))
        })
        const where = `Trail Fade ${trailIntensity}, Light Energy ${lightEnergy}, at ${perSecond} a second`
        t.is(`${where}: frames read`, seen.length, frames)
        t.above(`${where}: fades drawn over them, more than two`, shares.length, 2)
        t.below(`${where}: the widest gap from Light Energy / rate (1 - kept^n) over them`, widest, FLOOR_SHARE)
      }
    }
  })

  law('A fade takes half the trails\' light or more, so none of it rounds back to itself in half floats', t => {
    for (const trailIntensity of [0.15, 0.03, 0.01, 0.5, 1]) {
      for (const perSecond of RATES) {
        const { shares } = followed({ trailIntensity, lightEnergy: 2 }, 60 / perSecond, framesFor(trailIntensity, 60 / perSecond))
        const where = `Trail Fade ${trailIntensity} at ${perSecond} a second`
        t.above(`${where}: fades drawn, more than two`, shares.length, 2)
        t.above(`${where}: the least share a fade took, over half`, Math.min(...shares), 0.5)
      }
    }
  })

  law('With Trail Fade 0 nothing fades, and a second gives the trails Light Energy sixty times at any frame rate', t => {
    for (const perSecond of RATES) {
      const { seen, shares } = followed({ trailIntensity: 0, lightEnergy: 2 }, 60 / perSecond, perSecond)
      t.is(`at ${perSecond} a second, fades drawn`, shares.length, 0)
      t.within(`at ${perSecond} a second, the light a second lays`, seen[perSecond - 1], 2 * 60, 1e-12)
    }
  })

  // The composite's main for the pixel at u_fragCoord, its gl_FragCoord, which hands back the screen's numbers
  // in fragColor. The functions of effects a run leaves off are never read (glsl_run.mjs)
  const composite = 'uniform vec4 u_fragCoord;\nvec4 fragColor;\n' + cutFunction(m.webgl_shaders.compositeFragmentShaderSource, 'main').text
    .replaceAll('gl_FragCoord', 'u_fragCoord').replaceAll('gl_FragColor', 'fragColor')
  const pass = { exact: readGlsl(composite), card: readGlsl(composite, CARD) }
  // A still hole straight ahead of the camera, the lens off, its ring of 40 device pixels at the line's
  // defaults lit by its Base Light alone; every other effect 0, the camera's exposure 1 and the knee above all
  // the light drawn. Width and height of the picture, the focal length, the shadow's radius, device pixels
  const [W, H, F, R] = [640, 360, 320, 40]
  const ringLine = { floor: 1.5, offset: 0.6, reach: 1.6, soft: 0.7, width: 0.04 }
  const still = {
    u_resolution: [W, H], u_pixelRatio: 1, u_cameraZoom: 1, u_zoomCenter: [W / 2, H / 2], u_layerZoom: [W / 2, H / 2, 1, 0],
    u_trailScale: 1, u_background: [0, 0, 0], u_exposure: 1, u_knee: [1000, 1, -1, 0],
    u_skyLens: [W / 2, H / 2, F, F], u_turnRight: [1, 0, 0], u_turnDown: [0, 1, 0], u_turnAhead: [0, 0, 1],
    u_hole: [W / 2, H / 2], u_holeAhead: [0, 0, 1], u_holeRight: [1, 0, 0], u_holeDown: [0, 1, 0], u_horizon: R,
    u_ringWidth: ringLine.width, u_ringColor: [1, 0.8, 0.6], u_ringLine: [ringLine.floor, ringLine.offset, ringLine.reach, ringLine.soft],
    u_ringBase: 1, u_particleBeam: 4, u_mergerTable: table(1, 1, [0, 0, 0, 0], { channels: 4 })
  }
  const { SCREEN_GAMMA } = m.shift_light
  const light = screen => screen.map(number => number ** SCREEN_GAMMA)

  law('What the composite draws adds in light: a ring\'s pixel over the particles\' light shows the sum of the two lights, and each alone shows as its look gives it', t => {
    // The pixel on the middle of the ring's line, to the hole's right
    const middle = R + ringLine.offset * (ringLine.floor + ringLine.width * R)
    const at = [W / 2 + middle, H / 2, 0, 1]
    const color = [1, 0.8, 0.6]
    for (const [name, run] of Object.entries(pass)) {
      const shot = (sky, ring) => run({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'], { ...still, u_fragCoord: at, u_image: table(1, 1, sky, { channels: 3 }), u_ring: ring })
      for (const [sky, ring] of [[[0.25, 0.1, 0.04], 0.5], [[0.02, 0.05, 0.3], 0.9], [[1.5, 1.2, 0.8], 0.2]]) {
        const alone = { sky: shot(sky, 0), ring: shot([0, 0, 0], ring) }
        const both = light(shot(sky, ring))
        const sum = [0, 1, 2].map(i => light(alone.sky)[i] + light(alone.ring)[i])
        const where = `${name}: a ring of ${ring} over a light of ${sky.join(', ')}`
        for (const [i, channel] of ['r', 'g', 'b'].entries()) {
          t.within(`${where}, the light of ${channel} over the sum of the two alone`, both[i], sum[i], 1e-5)
          t.within(`${where}, the particles' light alone in ${channel}, the screen's numbers made light`, light(alone.sky)[i], sky[i], 1e-5)
          t.within(`${where}, the ring alone in ${channel}, the screen's numbers its colour and Ring Light give the line's middle`, alone.ring[i], ring * color[i], 1e-5)
        }
      }
    }
  })

  // F32: the camera stands at rest D r_s from the hole, where all light reaches it 1 / sqrt(1 - r_s / D) bluer.
  // Each part the composite draws with no shift of its own is read for one pixel with the camera's climb advance
  // hands the composite (u_cameraClimb), against the same pixel with none, a far camera's: the sky's light (the
  // primordial plasma, which fills the frame at its hottest with no wall; the stars, the nebula, the cosmic web,
  // the title, the Lensed Grid and the blast's light on its dust are added with it, emitted, and take the same
  // climbed), a white hole's surface and the blast's glare. The sheet's light is sent in the screen's
  // numbers, g^(Beaming / gamma) of its colour at its brightness
  law('What the composite draws with no shift of its own comes in bluer by the camera\'s own climb: the sky, a white hole and the blast\'s glare seen from cameras 29, 12 and 3 r_s off g^Beaming as bright as a far camera sees them, g = 1 / sqrt(1 - r_s / D), within 1e-5 and as a card rounds it, and the sheet\'s light sent g^(Beaming / gamma) of its colour', t => {
    const { SHADOW_RADII } = m.units
    const scene = { fieldEnabled: false, cameraFloat: 0, gravityRedshift: 1, particleBeam: 4, gridSheet: 1 }
    const start = 1 / frameOf(m, scene).composite.traceU
    // The white hole's surface the shadow's light; the glare 2 R from the hole, which is where it is read
    const parts = {
      sky: { at: [W / 2 + 3 * R, H / 2, 0, 1], set: { u_plasma: 1, u_plasmaHot: [0.3, 0.22, 0.4] } },
      'white hole': { at: [W / 2, H / 2, 0, 1], set: { u_whiteHole: 1, u_whiteColor: [0.6, 0.5, 0.45] } },
      glare: { at: [W / 2 + 3 * R, H / 2, 0, 1], set: { u_sourcePower: 0.5, u_glareRadius: 60, u_center: [W / 2 + 2 * R, H / 2], u_colorFlash: [1, 0.9, 0.7] } }
    }
    // A uniform handed stays for the runs after (glsl_run.mjs), so each part is read with every other's off
    const off = {}
    for (const { set } of Object.values(parts)) {
      for (const [key, value] of Object.entries(set)) off[key] = Array.isArray(value) ? value.map(() => 0) : 0
    }
    for (const D of [29, 12, 3]) {
      const calls = []
      const { scene: made, input } = sceneOf(m, { ...scene, cameraMoveIn: (start - D) / SHADOW_RADII }, { calls })
      for (let frame = 0; frame < 2; frame++) made.advance(1 / 60, input)
      const { composite, grid } = made.frame
      const u = composite.traceU
      t.near(`the camera moved in to ${D} r_s: its distance as the lens's camera has it, r_s`, 1 / u, D, 0.01 * D)
      const g = 1 / Math.sqrt(1 - u)
      const want = g ** composite.particleBeam
      for (const [name, run] of Object.entries(pass)) {
        for (const [part, { at, set }] of Object.entries(parts)) {
          const shot = climb => light(run({}, 'main();', ['fragColor.r', 'fragColor.g', 'fragColor.b'],
            { ...still, ...off, u_fragCoord: at, u_image: table(1, 1, [0, 0, 0], { channels: 3 }), u_ring: 0, ...set, u_cameraClimb: climb }))
          const far = shot(0)
          const seen = shot(composite.cameraClimb)
          for (const [i, channel] of ['r', 'g', 'b'].entries()) {
            t.above(`${name}: from ${D} r_s, ${part}'s light in ${channel}, seen from far away`, far[i], 0)
            t.within(`and seen from the camera, over it, against g^Beaming = ${want.toFixed(5)}`, seen[i] / far[i], want, 1e-5)
          }
        }
      }
      // The sheet's colour at its brightness as the renderer sends it (the row's fourth number 1, the lines' 0)
      const sent = calls.filter(([key, args]) => key === 'uniform4f' && args[0]?.name === 'u_color' && args[4] === 1).map(([, args]) => args[1])
      t.above('the sheet\'s colour, sent', sent.length, 0)
      const share = sent[sent.length - 1] / (composite.gridColor.r * grid.brightness)
      t.within(`from ${D} r_s, the sheet's light in the screen's numbers made light, against g^Beaming`, share ** m.shift_light.SCREEN_GAMMA, want, 1e-5)
    }
  })

  // F34: round two holes light climbs out of the pair's metric, g = sqrt(-g_00 at the source / -g_00 at the camera).
  // Two equal still holes 10 r_s apart (Distance 10 r_s in hole radii, Orbit Speed 0), the camera moved in to 29 r_s
  // from the main one; it circles the pair's centre at the default Orbit Angle and Pitch (cameraPose of
  // camera_pose.ts: c - A^T b, c the point (0, 0, depth) it circles, b's depth that less the move in), so it stands
  // off the main hole's line of sight, nearer the second hole or farther as the angle puts it: the law written on
  // 13.12.2026 stood it on that line, 31 r_s from the second hole where the scene's camera stood 35.7, and read the
  // engine 6% off a camera that was not there (14.12.2026). The camera's climb is the number advance hands the composite
  // (cameraClimb), the source's the step's own text (pairLapse and climbedBy of step_light.ts, cut out and run in
  // doubles and as a card rounds it) for a body at rest 10 r_s from each hole, handed the product of the holes' wells
  // as the step lays it. The two together against the pair's metric (pairMetric of pair_metric.ts) at both places;
  // F29's product of the wells stood 0.11% off it at the camera alone
  law('Round two holes a body at rest is seen shifted as the pair\'s metric says, by the step and the camera together: two equal still holes 10 r_s apart, a body 10 r_s from each, a camera 29 r_s off, g = sqrt(-g_00 at the body / -g_00 at the camera) within 0.1%, and the camera\'s climb the metric\'s own within 1e-9', t => {
    const { SHADOW_RADII } = m.units
    const { STEP_SLOTS, STEP_VECTOR_COUNT } = m.field_step
    const { pairRow, pairMetric } = m.pair_metric
    const stepText = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    const climbText = cutFunction(stepText, 'pairLapse', ['climbedBy']).text
    const readers = [['', readGlsl(climbText)], [' as a card rounds it', readGlsl(climbText, CARD)]]
    const D = 29
    const settings = { fieldEnabled: false, cameraFloat: 0, gravityRedshift: 1, particleBeam: 4, companionSize: 1, companionDistance: 10 / SHADOW_RADII, companionSpeed: 0 }
    const start = 1 / frameOf(m, settings).composite.traceU
    const { scene: made, input } = sceneOf(m, { ...settings, cameraMoveIn: (start - D) / SHADOW_RADII })
    for (let frame = 0; frame < 2; frame++) made.advance(1 / 60, input)
    const { composite, step } = made.frame
    t.near(`the camera moved in to ${D} r_s: its distance as the lens's camera has it, r_s`, 1 / composite.traceU, D, 0.01 * D)
    // The holes in the scene's units: r_s of each the shadow's over SHADOW_RADII, as the step's climb takes it
    const unit = step.holeDepth / step.focal
    const rs = step.holeRadius * step.holeMass * unit / SHADOW_RADII
    const first = [step.holeWorldX, step.holeWorldY, step.holeWorldZ]
    const second = [step.companionWorldX, step.companionWorldY, step.companionWorldZ]
    t.within('the second hole\'s r_s over the main one\'s', step.companionRadius * unit / SHADOW_RADII, rs, 1e-9)
    const line = [0, 1, 2].map(c => second[c] - first[c])
    const gap = Math.hypot(...line)
    t.near('the gap between the holes, r_s', gap / rs, 10, 0.01)
    t.is('the holes stand still', Math.hypot(step.holeVelX, step.holeVelY, step.holeVelZ, step.companionVelX, step.companionVelY, step.companionVelZ), 0)
    const e = line.map(c => c / gap)
    // The camera on its circle round (0, 0, depth), the scene's z running away from it, turned by Orbit Angle (yaw)
    // and raised by Pitch: back from that point by the depth less the move in, along the third row of the circle's
    // turn (cos pitch sin yaw, sin pitch, cos pitch cos yaw); no roll, head turn or sideways move at these settings.
    // The body 10 r_s from each hole, off the middle of the line square to it, toward the camera's side
    t.is('the camera neither rolls, turns its head nor moves sideways', Math.hypot(step.cameraRoll, step.cameraLookYaw, step.cameraLookPitch, step.cameraMoveRight, step.cameraMoveUp), 0)
    const back = step.holeDepth - step.cameraMoveIn
    const yaw = step.cameraYaw
    const pitch = step.cameraPitch
    const camera = [-back * Math.cos(pitch) * Math.sin(yaw), -back * Math.sin(pitch), step.holeDepth - back * Math.cos(pitch) * Math.cos(yaw)]
    t.near('the camera\'s distance from the main hole on its circle, r_s', Math.hypot(...[0, 1, 2].map(c => camera[c] - first[c])) / rs, 1 / composite.traceU, 1e-6)
    const middle = [0, 1, 2].map(c => 0.5 * (first[c] + second[c]))
    const fromMiddle = [0, 1, 2].map(c => camera[c] - middle[c])
    const toCamera = fromMiddle.map(c => c / Math.hypot(...fromMiddle))
    const along = toCamera[0] * e[0] + toCamera[1] * e[1] + toCamera[2] * e[2]
    let square = toCamera.map((c, i) => c - along * e[i])
    if (Math.hypot(...square) < 1e-6) square = [e[1], -e[0], 0]
    const squareLength = Math.hypot(...square)
    const reach = Math.sqrt(100 - 0.25 * (gap / rs) * (gap / rs)) * rs
    const body = [0, 1, 2].map(c => middle[c] + reach * square[c] / squareLength)
    const row = pairRow({ first, second, sizes: [rs, rs], floors: [m.units.PAIR_FLOOR * rs, m.units.PAIR_FLOOR * rs] }, m.particle_simulation.fieldLight(step) * unit)
    const metric = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    pairMetric(row, camera, metric)
    const atCamera = -metric[0]
    pairMetric(row, body, metric)
    const atBody = -metric[0]
    t.within('the camera\'s climb against the metric\'s, -log2(-g_00) / 2 at Redshift 1', composite.cameraClimb, -0.5 * Math.log2(atCamera), 1e-9)
    const numbers = new Float32Array(STEP_VECTOR_COUNT * 4)
    numbers[STEP_SLOTS.gravityRedshift] = step.gravityRedshift
    numbers[STEP_SLOTS.particleBeam] = step.particleBeam
    const from1 = [0, 1, 2].map(c => (body[c] - first[c]) / rs)
    const from2 = [0, 1, 2].map(c => (body[c] - second[c]) / rs)
    const own = (1 - 1 / Math.hypot(...from1)) * (1 - 1 / Math.hypot(...from2))
    const want = Math.sqrt(atBody / atCamera)
    // The reader takes each input as a float: the vectors are built in the lines from their parts
    const parts = (name, vector) => Object.fromEntries(vector.map((part, c) => [`${name}${'xyz'[c]}`, part]))
    const inputs = { own, gap: gap / rs, ...parts('a', from1), ...parts('b', from2), ...parts('e', e) }
    for (const [how, run] of readers) {
      const [shifted] = run(inputs, 'vec3 from1 = vec3(ax, ay, az); vec3 from2 = vec3(bx, by, bz); vec3 line = vec3(ex, ey, ez); float shifted = 0.0; float kept = climbedBy(pairLapse(own, 0.0, from1, from2, line, gap, vec2(1.0)), shifted);', ['shifted'],
        { u_step: numbers })
      t.within(`the body's light seen from the camera, g, against the pair's metric's${how}`, 2 ** (shifted + composite.cameraClimb), want, 0.001)
    }
  })

  // F41: in a growing space round a lone still hole the camera moves with the growth, McVittie's comoving observer,
  // whose clock runs shellPace of the step's far clock (units.ts), against which every particle's climb is counted
  // (wellOf of step_laws.ts; a body carried with the growth by its comoving frame's pace, comoving of
  // step_expansion.ts): all it sees comes in 1 / pace bluer, whichever way it comes, the Doppler of its carry against
  // the static frame being the light's stretch over its way (E9). The camera on the hole's line, D read off the lens's
  // camera in the lighter hole's r_s; Expansion 0.15 stands it within the turnaround radius, 3 past it. A shrinking
  // space takes the same camera, moving in (F41's remainder, 14.12.2026: the step's far clock the growing one's with
  // time turned), so at Expansion -1 its climb is the same law, D in the heavier hole's r_s. The step's text takes a
  // carried body's clock so, a body carried beside the camera seen unshifted
  law('The camera that moves with the growth climbs by its own clock against the far one: at Expansion 0.15, 3 and -1 round the default hole its climb is -log2(shellPace(D)) at Redshift 1 within 1e-5, D its distance in the comoving camera\'s hole\'s r_s, lighter in a growing space and heavier in a shrinking one, and the step climbs a body carried with the growth by its comoving frame\'s pace', t => {
    const { shellPace } = m.units
    for (const expansion of [0.15, 3, -1]) {
      const { composite, step } = frameOf(m, { fieldEnabled: false, cameraFloat: 0, gravityRedshift: 1, expansion })
      const D = 1 / composite.traceU
      t.above(`Expansion ${expansion}: the hole's turnaround radius stands past the photon sphere, r_s`, step.holeLift, 0)
      if (expansion > 0) t.above(`Expansion ${expansion}: the camera moves with the growth, the lens's growth`, step.lensGrowth, 0)
      else t.below(`Expansion ${expansion}: the camera moves in with the shrinking, the lens's growth`, step.lensGrowth, 0)
      t.within(`Expansion ${expansion}, the camera ${D.toFixed(1)} r_s off (the turnaround radius ${(1.5 + step.holeLift).toFixed(1)}): its climb against -log2(shellPace(D)), doublings`,
        composite.cameraClimb, -Math.log2(shellPace(D, step.holeLift)), 1e-5)
    }
    const stepText = m.field_step.fieldStepVertexShaderSource(m.webgl_shaders.RIDE_GLSL, m.webgl_shaders.BEHIND_GLSL)
    t.is('the step\'s climb of a body carried with the growth is its comoving frame\'s pace squared, and where its past is stepped of one the past carried where its light left', /k == 0 && \(pastClimbs \? pastGrown && !pastWithin\(from\) : pushed < 0\.0\)\) \{[^}]*float pace = comoving\(from\)\.x;\s*climb \*= pace \* pace;/.test(stepText), true)
  })

  // A driver may read a layer cleared to 0 by the colour another texture was cleared to (FRESH_EMPTY of
  // stroke_shaders.ts), and what it gives there stands in the empty sky, in one run of a film and not in the next. Read
  // off the scene's own calls: the format each texture was made in, the texture each framebuffer draws into, the colour
  // each clear laid; and the fade's text takes that colour back off
  law('A layer of the frame\'s strokes is cleared to a colour that is not 0, which the fade takes back off: in the field, behind holes and beside a blast', t => {
    const { fadeFragmentShaderSource: text } = m.webgl_shaders
    const taken = Number(/const float FRESH_EMPTY = ([0-9.]+);/.exec(text)?.[1])
    t.is('the fade\'s reads of the two layers, each less the colour they are cleared to', text.match(/texelFetch\(u_fresh(Front)?, at, 0\)\.rgb - FRESH_EMPTY\b/g)?.length, 2)
    for (const [name, settings] of [['the defaults', {}], ['a blast', { supernova: 1, blast: 1, fieldEnabled: false }], ['no hole', { blackHoleFormed: 0, lensingFormed: 0 }]]) {
      const calls = []
      const gl = standIn(640, 360, calls)
      const input = { settings: { ...m.particle_store.useParticleStore.getState(), ...settings }, reducedMotion: false, tilt: { x: 0, y: 0 }, unsettled: true }
      const scene = m.scene.createScene(gl, 1, input)
      scene.resize(640, 360, 1, true)
      scene.ready(true)
      scene.placeHole(input)
      for (let frame = 0; frame < 2; frame++) scene.advance(1 / 60, input)
      const bound = new Map()
      const strokes = new Set()
      const drawnInto = new Map()
      const cleared = []
      let unit = null
      let target = null
      let colour = null
      for (const [call, args] of calls) {
        if (call === 'activeTexture') unit = args[0]
        else if (call === 'bindTexture' && args[0] === gl.TEXTURE_2D) bound.set(unit, args[1])
        else if (call === 'texImage2D' && args[2] === gl.R11F_G11F_B10F) strokes.add(bound.get(unit))
        else if (call === 'bindFramebuffer') target = args[1]
        else if (call === 'framebufferTexture2D') drawnInto.set(target, [...drawnInto.get(target) ?? [], args[3]])
        else if (call === 'clearColor') colour = args
        else if (call === 'clear' && drawnInto.get(target)?.some(texture => strokes.has(texture))) cleared.push(...colour.slice(0, 3))
      }
      t.is(`${name}: layers of strokes made`, strokes.size, 2)
      t.above(`${name}: colours they were cleared to`, cleared.length, 0)
      t.above(`${name}: the least of them`, Math.min(...cleared), 0)
      t.within(`${name}: the widest gap from what the fade takes off`, Math.max(...cleared.map(light => Math.abs(light - taken))), 0, 0)
    }
  })
}
