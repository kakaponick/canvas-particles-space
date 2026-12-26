// The clouds of a film's globe (src/lib/globe_clouds.ts): the light a cloud throws back, and how far one shades at a low sun. What
// they look like is judged by stills beside the space station's photographs.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

const THICK = [1, 1.5, 2, 3, 5, 8, 12, 20, 35, 60, 100]
const SUNS = [2, 4, 7, 12, 20, 30, 45, 60, 75, 88]
// The share of the sunlight that comes back from a level cloud, a row to a thickness and a column to the sun's height in degrees: light
// followed throw by throw by Mie's law, 4 million photons a number (scripts/cloud_slab/slab.py)
const BACK = [
  [0.6164, 0.5646, 0.4938, 0.3823, 0.2475, 0.1495, 0.0811, 0.0537, 0.0432, 0.0403],
  [0.6495, 0.6027, 0.5423, 0.4479, 0.3191, 0.2089, 0.1212, 0.0827, 0.0663, 0.0623],
  [0.6731, 0.6301, 0.5751, 0.4907, 0.3718, 0.2583, 0.1592, 0.1112, 0.0905, 0.0843],
  [0.7075, 0.6692, 0.6212, 0.5489, 0.4449, 0.3367, 0.2270, 0.1670, 0.1378, 0.1297],
  [0.7533, 0.7211, 0.6807, 0.6201, 0.5343, 0.4418, 0.3347, 0.2653, 0.2284, 0.2171],
  [0.7963, 0.7697, 0.7367, 0.6869, 0.6162, 0.5402, 0.4472, 0.3811, 0.3424, 0.3302],
  [0.8329, 0.8115, 0.7842, 0.7433, 0.6860, 0.6234, 0.5467, 0.4906, 0.4558, 0.4449],
  [0.8770, 0.8611, 0.8406, 0.8104, 0.7686, 0.7224, 0.6660, 0.6238, 0.5981, 0.5895],
  [0.9176, 0.9067, 0.8933, 0.8733, 0.8449, 0.8140, 0.7757, 0.7477, 0.7308, 0.7250],
  [0.9468, 0.9399, 0.9311, 0.9182, 0.8999, 0.8796, 0.8552, 0.8371, 0.8261, 0.8222],
  [0.9661, 0.9615, 0.9559, 0.9477, 0.9360, 0.9234, 0.9074, 0.8961, 0.8890, 0.8864]
]
const RADIAN = Math.PI / 180

export default function clouds ({ law }, m) {
  // A function of the shader's by its name, of plain numbers
  const called = (text, name, ...takes) => {
    const run = readGlsl(cutFunction(text, name).text)
    const line = `float found = ${name}(${takes.join(', ')});`
    return (...numbers) => run(Object.fromEntries(takes.map((take, i) => [take, numbers[i]])), line, ['found'])[0]
  }
  const light = (name, ...takes) => called(m.globe_clouds_light.CLOUD_LIGHT_GLSL, name, ...takes)

  law('A level cloud throws back what light followed throw by throw does', t => {
    const back = light('cloudBack', 'a', 'b')
    const sends = light('cloudSends', 'a', 'b', 'c', 'd')
    THICK.forEach((thick, row) => SUNS.forEach((height, column) => {
      const sun = Math.sin(height * RADIAN)
      const told = `${thick} thick, the sun ${height} degrees up`
      t.within(`all of it, ${told}`, back(thick, sun), BACK[row][column], 0.05)
      // And way by way, over every way out: even in the sine of its height, and round, fine enough for the glory and the bow
      let sum = 0
      for (let i = 0; i < 64; i++) {
        const out = (i + 0.5) / 64
        for (let k = 0; k < 128; k++) {
          const around = Math.cos((k + 0.5) / 128 * Math.PI)
          sum += 2 * out / 64 / 128 * sends(thick, sun, out, -sun * out + Math.sqrt((1 - sun * sun) * (1 - out * out)) * around)
        }
      }
      t.within(`way by way, ${told}`, sum, BACK[row][column], 0.05)
    }))
  })

  // Droplets take none of the light: what comes evenly from under a cloud and is not thrown back down leaves over it, straight on or
  // scattered. What is thrown back down of the light that would leave one way is what comes back of sunlight that falls in along it
  law('Of the light from under a level cloud all that is not thrown back down comes through', t => {
    const aside = light('cloudAside', 'a', 'b')
    const { CLOUD_TURNS } = m.globe_clouds_light
    THICK.forEach((thick, row) => SUNS.forEach((height, column) => {
      const out = Math.sin(height * RADIAN)
      const straight = Math.exp(-CLOUD_TURNS * thick / out)
      t.within(`${thick} thick, seen ${height} degrees up`, straight + (1 - straight) * aside(thick, out), 1 - BACK[row][column], 0.05)
    }))
  })

  // A ray gathers a cloud's light over steps far longer than the metres a low sun lights: the mean of the sun's light over a step
  // is its integral, however thick the step, and with no hole where what the sun crosses grows as fast as the step is left
  law('A step through a cloud holds the sun\'s light as if it were cut fine', t => {
    const left = light('cloudLeft', 'a', 'b', 'c')
    const { CLOUD_TURNS } = m.globe_clouds_light
    for (const gone of [0.01, 0.5, 4, 30]) {
      for (const [from, to] of [[0, 0], [0, 40], [3, 0], [2, 2.5], [gone, 0], [60, 90]]) {
        let sum = 0
        let whole = 0
        const CUTS = 20000
        for (let i = 0; i < CUTS; i++) {
          const at = (i + 0.5) / CUTS
          const seen = Math.exp(-CLOUD_TURNS * gone * at)
          sum += seen * Math.exp(-CLOUD_TURNS * (from + (to - from) * at))
          whole += seen
        }
        t.near(`${gone} thick, from ${from} to ${to} before the sun`, left(gone, from, to), sum / whole, 1e-4)
      }
    }
  })

  // The sun's way over the round Earth to the height of a cloud's top: at 2 degrees one a kilometre high shades 27 kilometres, 28.6
  // on level ground
  law('A cloud shades as far as the sun\'s way goes under its top', t => {
    const ground = m.units.EARTH_KM
    const climbsTo = called(`const float GROUND = ${ground.toFixed(6)};\n${m.globe_clouds_shade.CLIMB_GLSL}`, 'climbsTo', 'a', 'b', 'c')
    for (const [top, height] of [[1, 2], [1, 0.5], [3, 5], [9, 0], [9, 12]]) {
      const sun = Math.sin(height * RADIAN)
      const way = Math.sqrt((ground * sun) ** 2 + top * (2 * ground + top)) - ground * sun
      const over = ground * Math.atan2(way * Math.cos(height * RADIAN), ground + way * sun)
      t.within(`a top ${top} km high, the sun ${height} degrees up, km`, climbsTo(0, top, Math.tan(height * RADIAN)), over, 0.01)
    }
  })
}
