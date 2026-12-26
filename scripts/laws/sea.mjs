// The sea of a film's globe (src/lib/globe_sea.ts): how much of the light that falls on it its waves throw back. The road of
// glitter, its place and its colour are judged by a still beside the space station's photograph.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

const RADIAN = Math.PI / 180
const RISES = 180
const TURNS = 240

export default function sea ({ law }, m) {
  const { text } = cutFunction(m.globe_sea.SEA_GLSL, 'glitter')
  const water = readGlsl(text)
  // Water that takes no light, whose every wave is a whole mirror
  const whole = readGlsl(text.replace(/(float mirrored \(float turn\) \{)[^}]*\}/, '$1 return 1.0; }'))
  // The share of a beam from the height `degrees` that the waves send up into the whole sky: `glitter` is what goes one way for a
  // unit on level water, times pi
  const sentUp = (run, degrees, wind) => {
    const high = Math.sin(degrees * RADIAN)
    let sum = 0
    for (let i = 0; i < RISES; i++) {
      // Closer together near the horizon, where a low sun's light goes
      const root = (i + 0.5) / RISES
      const rise = root * root
      for (let k = 0; k < TURNS; k++) {
        const turn = (k + 0.5) / TURNS * Math.PI
        const flat = Math.sqrt(1 - rise * rise)
        const [sent] = run({ x: flat * Math.cos(turn), y: flat * Math.sin(turn), rise, low: Math.sqrt(1 - high * high), high, wind }, '',
          ['glitter(vec3(0.0, 0.0, 1.0), vec3(x, y, rise), vec3(low, 0.0, high), wind)'])
        sum += sent * rise * 2 * root
      }
    }
    return 2 * sum / RISES / TURNS
  }

  law('A sea of whole mirrors sends back all the light that falls on it, its waves hiding one another or not', t => {
    for (const [degrees, wind] of [[6, 4], [10, 4], [10, 10], [20, 10], [45, 10], [80, 10]]) {
      t.within(`${wind} m/s, the sun ${degrees} degrees up`, sentUp(whole, degrees, wind), 1, 0.01)
    }
  })

  // Two years of measurements at a platform off Virginia, in half hours of clear sky: the formula of Jin, Charlock and Rutledge
  // (2006, "A parameterization of spectral and broadband ocean surface albedo", AMS 5.5) meets them with a scatter of 0.0145, for
  // a clear sky that sends some three tenths of the light. It lets no wave hide another, so a sun lower than these heights is out
  // of its reach: rays followed over the waves give 0.257 there at 10 degrees and 4 m/s, this sea 0.246 and the formula 0.279
  law('The sea throws back what was measured over it, by the sun\'s height and the wind', t => {
    const flat = high => {
      const g = Math.sqrt(1.34 ** 2 - 1 + high * high)
      return 0.5 * ((g - high) / (g + high)) ** 2 * (1 + ((high * (g + high) - 1) / (high * (g - high) + 1)) ** 2)
    }
    const measured = (degrees, wind) => {
      const high = Math.sin(degrees * RADIAN)
      const steep = Math.sqrt(0.003 + 0.00512 * wind)
      return flat(high) - (0.0088445 - 1.03884 * high + 4.008862 * high ** 2 - 4.98572 * high ** 3 + 2.366114 * steep - 4.4432 * high * steep) *
        Math.exp(0.70689245 - 7.840964 * high - 3.5638735 * high ** 2 - 2.358853 * steep + 10.05397 * high * steep)
    }
    const sky = 0.3
    const rest = sky * 0.057 + 0.006
    for (const [degrees, wind] of [[14, 4], [20, 4], [30, 4], [20, 10], [30, 10], [60, 10]]) {
      const [ours, theirs] = [sentUp(water, degrees, wind), measured(degrees, wind)]
      t.near(`${wind} m/s, the sun ${degrees} degrees up, sun and sky`, (1 - sky) * ours + rest, (1 - sky) * theirs + rest, 0.0145)
      if (degrees >= 30) t.within(`${wind} m/s, the sun ${degrees} degrees up, the sun alone`, ours, theirs, 0.08)
    }
  })
}
