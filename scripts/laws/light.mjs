// A particle's light adds (docs/scene.md, "A particle's light adds"): the stamp lays the light a particle
// gives off over a frame on the pixels its disc sweeps, and the trails hold it the same at any frame rate.
//
// The stamp's share of a pixel is strokeLight of the particle's fragment shader (stroke_shaders.ts), cut out
// by name (cut.mjs) and worked out in Node (glsl_run.mjs), in doubles and as a card rounds it: summed over
// the pixels it is the disc's area, wherever the stroke stands on them and however long it is, and two
// strokes of half a frame lay on every pixel what the stroke of the whole frame lays. The pixels here lie
// square to the stroke, which is where a sum over them is the integral itself; on a stroke at a slant the
// sum is the integral's on a slanted grid. What the trails hold is read off the scene itself on the stand-in
// (stand_in.mjs): the light a frame's stroke is given and the share of the trails a frame's fade takes, as
// the renderer sends them (u_energy, u_fade), at frame rates from 30 to 240 a second. The light on the card,
// stamped, faded and read back, is `node scripts/light.mjs`.
import { cutFunction } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { sceneOf } from './stand_in.mjs'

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
      scene.advance(frameScale, frameScale / 60, input)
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
}
