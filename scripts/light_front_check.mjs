// Prints the light front's field (src/lib/light_front.ts) beside a ray traced through the hole's medium, for
// any flash and ray:
// node scripts/light_front_check.mjs [flash distance] [impact parameter] [radii] [angles]
// Lengths are in throat radii (the shadow's radius, the critical impact parameter b_c). The ray is
// mediumLeg's (scripts/laws/direct.mjs, which says how it is summed). The field's arrival time along the ray
// is printed beside the ray's own, and its delay over the straight distance D beside the weak-field Shapiro
// delay of one way, rs ln((rF + rP + D) / (rF + rP - D)) (n = 1 + rs / r along the straight line), which is
// rs ln(4 rF rP / b²) once both ends stand far beyond b, the straight line's nearest to the hole, and half
// the radar echo's, the round trip. The ray's own impact parameter is not that b: bent by 2 rs / b, the ray
// passes farther out than the line between its ends. This is the table to read a new grid or a new medium
// by; the laws it shows, with their thresholds, are those of scripts/laws/light_front.mjs (`pnpm test`).
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath, pathToFileURL } from 'node:url'

// The module imports nature's constants (units.ts) without an extension, which Node does not resolve: it is
// bundled with the esbuild Vite carries, as the audit does (audit.mjs of the space-scene skill)
async function load () {
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
  const fromRoot = createRequire(path.join(root, 'package.json'))
  const esbuild = createRequire(fromRoot.resolve('vite'))('esbuild')
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'light-front-')), 'light_front.mjs')
  try {
    await esbuild.build({
      entryPoints: [path.join(root, 'src', 'lib', 'light_front.ts')],
      bundle: true, format: 'esm', platform: 'node', outfile: out, logLevel: 'silent'
    })
    return await import(pathToFileURL(out).href)
  } finally {
    fs.rmSync(path.dirname(out), { recursive: true, force: true })
  }
}

const { createFrontField, frontIndex, FRONT_RS, FRONT_FIELD_ANGLES, FRONT_FIELD_RADII } = await load()
const { mediumLeg, mediumTurn } = await import('./laws/direct.mjs')

const flash = Number(process.argv[2] ?? 10)
const impact = Number(process.argv[3] ?? 1.5)

// The turning radius: outside the photon sphere, where ρ n is least
const turn = mediumTurn(frontIndex, impact, FRONT_RS * (2 + Math.sqrt(3)) / 4)
const leg = (out, steps) => mediumLeg(frontIndex, impact, turn, out, steps)

const sizeR = Number(process.argv[4] ?? FRONT_FIELD_RADII)
const sizeA = Number(process.argv[5] ?? FRONT_FIELD_ANGLES)
const field = createFrontField(sizeR, sizeA)
const reach = 60
const runs = 20
const started = performance.now()
for (let k = 0; k < runs; k++) field.solve(flash * (1 + k * 1e-4), reach, 0)
const perSolve = (performance.now() - started) / runs
field.solve(flash, reach, 0)
console.log(`grid ${sizeR} radii x ${sizeA} angles, reach ${reach}: ${perSolve.toFixed(2)} ms a solve (mean of ${runs})`)
console.log(`flash ${flash} b_c from the hole, ray of impact parameter ${impact} b_c turning at ${turn.toFixed(4)} (rs ${FRONT_RS.toFixed(4)})`)

const from = leg(flash)
// Where the ray crosses the line from the flash through the hole, behind the hole: past it the ray from the
// other side arrives first, and the field, the first light, is that ray's
let inside = turn
let outside = 200
if (from.sweep + leg(outside, 4000).sweep < Math.PI) inside = outside
else {
  for (let k = 0; k < 60; k++) {
    const mid = 0.5 * (inside + outside)
    if (from.sweep + leg(mid, 4000).sweep < Math.PI) inside = mid
    else outside = mid
  }
}
const crossing = inside
console.log(`the ray crosses the axis behind the hole at rP ${crossing.toFixed(4)}`)
console.log('rP      angle    T ray     T field   field-ray   delay ray  delay field  Shapiro, one way  radar (twice)')
const outs = [1.2, 1.6, 2, 2.5, 3, 4, 6, 8, 10, 15, 20, 30].filter((out) => out > turn && out < crossing && out <= reach)
if (crossing <= reach) outs.push(crossing * 0.999)
for (const out of outs) {
  const to = leg(out)
  const angle = from.sweep + to.sweep
  const x = out * Math.cos(angle)
  const y = out * Math.sin(angle)
  const straightWay = Math.hypot(x - flash, y)
  const rayTime = from.time + to.time
  const fieldTime = field.arrival(x, y)
  const shapiro = FRONT_RS * Math.log((flash + out + straightWay) / (flash + out - straightWay))
  console.log(`${out.toFixed(3).padEnd(7)} ${(angle * 180 / Math.PI).toFixed(1).padStart(6)}°  ${rayTime.toFixed(4).padStart(8)}  ${fieldTime.toFixed(4).padStart(8)}  ${(fieldTime - rayTime).toFixed(4).padStart(9)}  ${(rayTime - straightWay).toFixed(4).padStart(9)}  ${(fieldTime - straightWay).toFixed(4).padStart(10)}  ${shapiro.toFixed(4).padStart(10)}  ${(2 * shapiro).toFixed(4).padStart(14)}`)
}
