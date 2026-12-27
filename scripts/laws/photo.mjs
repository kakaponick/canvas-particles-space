// A photograph laid over the light of a film's globe (src/lib/globe_photo.ts): that each place of the world is looked up where the photograph's camera
// saw it. What it makes of the picture is judged by stills beside the photograph, and beside one that was held out.
import { cutFunction } from '../mirrors/cut.mjs'
import { readGlsl } from '../mirrors/glsl_run.mjs'

const RADIAN = Math.PI / 180
const EARTH = 6371
const [sin, cos] = [degrees => Math.sin(degrees * RADIAN), degrees => Math.cos(degrees * RADIAN)]
const sum = (...parts) => [0, 1, 2].map(i => parts.reduce((all, [share, v]) => all + share * v[i], 0))
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]

export default function photo ({ law }, m) {
  const at = readGlsl(cutFunction(m.globe_photo.PHOTO_GLSL, 'photoAt').text)
  // Three cameras of the space station's crew, and one a million and a half kilometres off
  const CAMERAS = [
    { latitude: 47.69, longitude: -167.18, height: 419, angle: 68.76, down: 22.05, heading: 65.5, turn: 1.37 },
    { latitude: 25.76, longitude: 28.51, height: 422, angle: 50.6, down: 39.28, heading: 30.37, turn: -11.89 },
    { latitude: 47.61, longitude: -166.44, height: 419, angle: 5.71, down: 19.07, heading: 90, turn: 0.37 },
    { latitude: 11.7, longitude: 14.25, height: 1490814, angle: 0.656, down: 90, heading: 0, turn: 0 }
  ]

  law('A photograph over a globe holds each place of the world where its camera saw it', t => {
    for (const camera of CAMERAS) {
      const [wide, tall] = [5568, 3712]
      const view = m.globe_photo.photoView(camera, wide, tall)
      // The camera's own directions on the world, by the compass and the plumb line where it hangs, its roll the way the clock does not go
      const { latitude: lat, longitude: lon, down, heading, turn } = camera
      const east = [-sin(lon), cos(lon), 0]
      const north = [-sin(lat) * cos(lon), -sin(lat) * sin(lon), cos(lat)]
      const up = [cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat)]
      const level = sum([cos(heading), north], [sin(heading), east])
      const ahead = sum([cos(down), level], [-sin(down), up])
      const side = sum([-sin(heading), north], [cos(heading), east])
      const head = sum([sin(down), level], [cos(down), up])
      const right = sum([cos(turn), side], [-sin(turn), head])
      const top = sum([cos(turn), head], [sin(turn), side])
      const half = Math.tan(camera.angle / 2 * RADIAN)
      for (const [x, y] of [[0, 0], [0.9, 0], [0, 0.9], [-0.7, -0.6], [0.5, -0.95]]) {
        const far = camera.height * 1.7
        const place = sum([EARTH + camera.height, up], [far, ahead], [far * x * half * wide / tall, right], [far * y * half, top])
        const from = [0, 1, 2].map(row => dot(view.turn.slice(3 * row, 3 * row + 3), place) - view.eye[row])
        const [across, over, away] = at({ a: from[0], b: from[1], c: from[2], h: view.lens[0], v: view.lens[1] }, 'vec3 found = photoAt(vec3(a, b, c), vec2(h, v));', ['found.x', 'found.y', 'found.z'])
        const told = `${camera.height} km up, ${x} across and ${y} up`
        t.near(`across, ${told}`, across, x, 1e-4)
        t.near(`up, ${told}`, over, y, 1e-4)
        t.within(`kilometres before it, ${told}`, away / far, 1, 1e-4)
      }
    }
  })
}
