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

  // The light the renderer hands a frame's stroke and the share of the trails its fade takes, after `frames`
  // frames of `frameScale` 60ths of a second each
  const handed = (settings, frameScale, frames = 6) => {
    const calls = []
    const { scene, input } = sceneOf(m, settings, { calls })
    for (let frame = 0; frame < frames; frame++) scene.advance(frameScale, frameScale / 60, input)
    const last = (name, uniform) => calls.findLast(([called, args]) => called === name && args[0]?.name === uniform)?.[1]
    return { energy: last('uniform1f', 'u_energy')?.[1], fade: last('uniform2f', 'u_fade')?.[1] }
  }
  const RATES = [30, 60, 144, 240]

  law('The trails hold a light given off steadily at Light Energy / -ln(1 - Trail Fade) at any frame rate, Trail Fade 1 as 0.99', t => {
    for (const [trailIntensity, lightEnergy] of [[0.15, 2], [0.03, 2], [0.5, 0.7], [1, 3]]) {
      const held = lightEnergy / -Math.log(Math.max(1 - trailIntensity, 0.01))
      for (const rate of RATES) {
        // A light laid every frame and faded by the frame's share holds energy / share once it settles
        const { energy, fade } = handed({ trailIntensity, lightEnergy }, 60 / rate)
        t.within(`Trail Fade ${trailIntensity}, Light Energy ${lightEnergy}, at ${rate} a second`, energy / fade, held, 1e-9)
      }
    }
  })

  law('With Trail Fade 0 nothing fades, and a second gives the trails Light Energy sixty times at any frame rate', t => {
    for (const rate of RATES) {
      const { energy, fade } = handed({ trailIntensity: 0, lightEnergy: 2 }, 60 / rate)
      t.is(`at ${rate} a second, a fade drawn`, fade !== undefined, false)
      t.within(`at ${rate} a second, the light a second lays`, energy * rate, 2 * 60, 1e-12)
    }
  })
}
