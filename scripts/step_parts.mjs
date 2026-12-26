#!/usr/bin/env node
// No part of the field's step is over 400 lines (CLAUDE.md, "The step is its parts"): field_step.ts, its door and its
// join, and every step_*.ts of src/lib. `pnpm lint` runs this.
// - A part past the bound is cut by what its functions do, moving no number: step_hash.mjs prints the same lines before
//   and after
// - Lines are counted as `wc -l` counts them, but for a gate's marks (`#if STEP_<GATE>`, `#else`, `#endif`:
//   src/lib/step_gates.ts), which hold no law
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const MOST = 400
const lib = path.join(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), 'src', 'lib')
const parts = fs.readdirSync(lib)
  .filter(name => name === 'field_step.ts' || /^step_.+\.ts$/.test(name))
  .map(name => {
    const text = fs.readFileSync(path.join(lib, name), 'utf8')
    const gates = (text.match(/^(#if !?STEP_[A-Z]+|#else|#endif)\r?$/gm) ?? []).length
    return { name, lines: (text.match(/\n/g) ?? []).length - gates }
  })
  .sort((a, b) => b.lines - a.lines)
const over = parts.filter(part => part.lines > MOST)
if (over.length > 0) {
  for (const part of over) console.error(`step parts: src/lib/${part.name} is ${part.lines} lines, past the ${MOST} a part of the step may hold; cut it by what its functions do (CLAUDE.md, "The step is its parts")`)
  process.exit(1)
}
console.log(`step parts: ${parts.length} parts, the longest ${parts[0].name} at ${parts[0].lines} lines, none past ${MOST}`)
