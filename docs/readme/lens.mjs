// What page.py needs of the engine: the way a spinning hole bends a flat page of text behind it, by the engine's own
// rays (kerrRay, src/lib/kerr_trace.ts), and the names of its settings.
//
//   node docs/readme/lens.mjs <folder>    writes lens.f32 and page.json there
//
// lens.f32 is a square of points round the hole, two floats each: where on the page the ray through that point comes
// from, both in Einstein radii of the hole. The shadow's edge is in page.json, a radius to a degree round the hole.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..')
const folder = path.resolve(process.argv[2] ?? path.join(root, 'scratch', 'readme'))
fs.mkdirSync(folder, { recursive: true })

const esbuild = createRequire(createRequire(path.join(root, 'package.json')).resolve('vite'))('esbuild')
const bundle = path.join(folder, 'engine.mjs')
await esbuild.build({
  stdin: {
    contents: "export { kerrRay, shadowCurve } from './src/lib/kerr_trace'\nexport * from './src/lib/simulation_specs'",
    resolveDir: root,
    loader: 'ts'
  },
  bundle: true, format: 'esm', platform: 'node', outfile: bundle, logLevel: 'silent'
})
const engine = await import(pathToFileURL(bundle).href)

// The hole of the picture: nearly the fastest there is, seen from its equator, so its shadow is flat on one side
const SPIN = 0.99
const INCLINATION = Math.PI / 2
// The camera's distance in Schwarzschild radii sets how wide the ring is beside the shadow: far away both are small on
// the sky, and the page is flat over them
const DISTANCE = Number(process.env.DISTANCE ?? 14)
const HALF = 4.2
const POINTS = 1601

const ring = Math.sqrt(2 / DISTANCE)
const out = [0, 0, 0]
const map = new Float32Array(POINTS * POINTS * 2)
for (let row = 0; row < POINTS; row++) {
  for (let column = 0; column < POINTS; column++) {
    const x = (column / (POINTS - 1) * 2 - 1) * HALF * ring
    const y = (1 - row / (POINTS - 1) * 2) * HALF * ring
    const at = (row * POINTS + column) * 2
    // Within a radian of straight ahead the page is flat. Past it the page goes on by the ray's angle, where a flat one
    // ends at a quarter turn and leaves a bare band round the shadow; page.py slides this one map with the hole, as a
    // camera that looks at it would see it. Both for the picture's sake, by the operator's standing word (CLAUDE.md)
    const came = engine.kerrRay(Math.atan(Math.hypot(x, y)), Math.atan2(y, x), SPIN, INCLINATION, 1 / DISTANCE, out)
    const across = Math.hypot(out[0], out[1])
    const turned = Math.atan2(across, out[2])
    const reach = came ? (turned < 1 ? Math.tan(turned) : Math.tan(1) + (turned - 1) * (1 + Math.tan(1) ** 2)) / ring / (across || 1) : 0
    map[at] = out[0] * reach
    map[at + 1] = -out[1] * reach
  }
}
fs.writeFileSync(path.join(folder, 'lens.f32'), Buffer.from(map.buffer))
const edge = new Float32Array(360)
engine.shadowCurve(SPIN, INCLINATION, 1 / DISTANCE, 360, edge)
fs.writeFileSync(path.join(folder, 'page.json'), JSON.stringify({
  half: HALF, points: POINTS, edge: Array.from(edge, angle => Math.tan(angle) / ring),
  settings: Object.entries(engine.SIMULATION_SETTING_SPECS).map(([key, spec]) => ({ key, category: spec.category, value: spec.default }))
}))
console.log(Object.keys(engine.SIMULATION_SETTING_SPECS).length, 'sliders', Object.keys(engine.SIMULATION_SWITCHES).length, 'switches', Object.keys(engine.SIMULATION_COLOR_SPECS).length, 'colours')
