// The mirrors: a law the scene writes twice, in GLSL for the graphics card and again in TypeScript or in a
// second shader, says one thing in both. The rows are scripts/mirrors/rows.mjs, whose header gives a row's
// shape. Here the shader's function is cut out of its program's text by its name (cut.mjs) and read in Node
// (glsl_run.mjs), so the two texts are held together with no graphics card:
// - in doubles, where the two say one thing to a millionth (SAID), or a side that reads a table to the
//   table's own reach (the row's `said`): a constant or a step changed on one side shows here first;
// - as a card under Direct3D works it out, in 32-bit floats and with that compiler's polynomials for asin,
//   acos and atan, within the row's own tolerance. This is a model of the card: `node scripts/lab.mjs
//   mirrors` runs the rows on the card itself.
import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import { cutFunction, words } from '../mirrors/cut.mjs'
import { CARD, readGlsl } from '../mirrors/glsl_run.mjs'
import { SAID, gapsOf, mirrorRows, shaderTexts } from '../mirrors/rows.mjs'

const short = value => (typeof value === 'number' && Number.isFinite(value) ? String(Number(value.toPrecision(7))) : String(value))

export default function mirrors ({ law, waiting }, m) {
  const texts = shaderTexts(m)
  for (const row of mirrorRows(m)) {
    // A side as a function of an input: the shader's function read in Node, or the TypeScript one itself, whose numbers
    // are the same however the shader is read and are the most of a row's time: they are worked out once an input
    const twins = row.sides.map(() => [])
    const sides = how => row.sides.map((side, k) => {
      if (!side.glsl) {
        let at = 0
        return input => (twins[k][at] ??= [...side.run(input)]) && twins[k][at++]
      }
      const cut = cutFunction(texts[side.of], side.function, [...words(side.run), ...side.gives.flatMap(words)])
      const run = readGlsl(cut.text, how)
      return input => run(input, side.run, side.gives, side.uniforms ? side.uniforms(input) : {})
    })
    const told = (t, what, how, limit) => {
      const gaps = gapsOf(row, sides(how))
      const widest = gaps[0]
      const at = Object.entries(widest.input).map(([name, value]) => `${name} ${short(value)}`).join(', ')
      t.below(`${what}, the widest gap of ${gaps.length} numbers (${widest.gives}: ${short(widest.values[0])} against ${short(widest.values[1])} at ${at})`, widest.gap, limit)
    }
    const inDoubles = t => told(t, 'in doubles', {}, row.said ?? SAID)
    const onCard = t => told(t, 'in floats with the card\'s arcsines', CARD, row.tolerance)
    const pair = row.sides.map(side => `${side.function} of ${side.of.endsWith('.ts') ? side.of : `the ${side.of}'s text`}`).join(' and ')
    const saying = `mirror ${row.name}: ${pair} say one thing, ${row.law}`
    const holding = `a card under Direct3D keeps the two within ${short(row.tolerance)}`
    const whole = t => {
      inDoubles(t)
      onCard(t)
    }
    // A row a card does not hold yet may say one thing in doubles all the same, which stays a law of its own
    if (!row.waits) law(`${saying}; and ${holding}`, whole)
    else if (row.inDoubles) waiting(row.waits, `${saying}; and ${holding}`, whole)
    else {
      law(saying, inDoubles)
      waiting(row.waits, `mirror ${row.name}: ${holding}`, onCard)
    }
  }

  law('The card\'s lab bundles every module the mirrors\' rows read, so `lab.mjs mirrors` runs each row on the card', t => {
    // The rows read the scene's modules as m.<module>; the card's page hands them its own m, its imports
    // (scripts/lab/mirrors.js). A module a row reads that the page does not bundle fails that row on the card
    // alone, where `pnpm test`, whose m is scripts/laws.mjs's, holds it
    const read = file => fs.readFileSync(fileURLToPath(new URL(file, import.meta.url)), 'utf8')
    const wanted = new Set([...read('../mirrors/rows.mjs').matchAll(/\bm\.(\w+)/g)].map(match => match[1]))
    const page = read('../lab/mirrors.js').match(/const m = \{([^}]*)\}/)
    const bundled = new Set(page ? page[1].split(',').map(name => name.trim()).filter(Boolean) : [])
    const missing = [...wanted].filter(name => !bundled.has(name)).sort()
    t.is(`the modules of ${wanted.size} the rows read that the card's page does not bundle`, missing.join(', ') || 'none', 'none')
  })
}
