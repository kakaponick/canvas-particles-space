// The temporaries' components live through a shader's loops, read off fxc's assembly: the side of
// `node scripts/lab.mjs hlsl --loops` that walks it (F37, 12.12.2026). A program whose values stand live through a
// long loop holds the card's registers the whole loop: the moving echo's sheet table, 125 temporaries with the pair
// turned into its aim's frame carried through every shot's march, read 5.1 ms a trace where its lanes are 1.4.
//
// Each instruction's reads and writes by component: a write mask's components are written (a partial write keeps
// the rest), a source's swizzle read at the components the write mask names (dp2, dp3 and dp4 read two, three and
// four; a texture's coordinates three), an index inside brackets read too. The control flow is the assembly's own,
// structured: if, else, loop, break, breakc, continue, continuec, ret. Liveness is the usual backward fixed point
// over it, by component, path-blind (a value read on any path from here is live here), so what it counts is what
// the compiler must keep, a register allocator's lower bound: fxc's temporaries times four is its upper one.
//
// loopsOf(text) hands back each loop, outermost first in the order written: its first and last line, its slots,
// the components live into it (at its `loop`, which the round's back edge joins) and the most live at any of its
// instructions, with that instruction's line. Proven on F37's sheet table (12.12.2026): the march's loop 204 live
// into it and 387 at the most at master, 171 and 354 with the march in the pair's frame, fxc's temporaries 125 and
// 108; the composite's moving march 107 and 289.
const ALL = 'xyzw'
const NO_DEST = /^(if_nz|if_z|breakc_nz|breakc_z|continuec_nz|continuec_z|retc_nz|retc_z|discard_nz|discard_z|discard)$/
const TWO_DEST = new Set(['sincos', 'udiv', 'imul', 'umul', 'swapc'])

// An instruction's operands, split at the commas outside brackets and parentheses
function operands (rest) {
  const out = []
  let depth = 0
  let part = ''
  for (const ch of rest) {
    if (ch === '(' || ch === '[') depth++
    if (ch === ')' || ch === ']') depth--
    if (ch === ',' && depth === 0) {
      out.push(part.trim())
      part = ''
    } else part += ch
  }
  if (part.trim()) out.push(part.trim())
  return out
}

const register = operand => {
  const match = operand.replace(/^[-|]+/, '').match(/^r(\d+)(?:\.([xyzw]+))?/)
  return match ? { reg: match[1], comps: match[2] ?? ALL } : null
}
const indices = operand => [...operand.matchAll(/\[\s*r(\d+)\.([xyzw])/g)].map(match => match[1] + match[2])

// The instructions after the declarations, each with its line, opcode, reads and writes
function instructions (text) {
  const list = []
  let started = false
  text.split(/\r?\n/).forEach((raw, at) => {
    const line = raw.trim()
    if (!line || line.startsWith('//')) return
    if (/^(dcl_|ps_|vs_)/.test(line)) {
      started = true
      return
    }
    if (!started) return
    const [word, ...rest] = line.split(/\s+/)
    const op = word.replace(/_sat$/, '')
    const parts = operands(rest.join(' '))
    const use = new Set()
    const def = new Set()
    const dests = NO_DEST.test(op) ? [] : parts.slice(0, TWO_DEST.has(op) ? 2 : 1)
    const sources = parts.slice(dests.length)
    let mask = ''
    for (const dest of dests) {
      for (const index of indices(dest)) use.add(index)
      const r = register(dest)
      if (!r) continue
      mask = r.comps
      for (const c of r.comps) def.add(r.reg + c)
    }
    mask ||= 'x'
    const width = { dp2: 2, dp3: 3, dp4: 4 }[op] ?? 0
    sources.forEach((source, k) => {
      for (const index of indices(source)) use.add(index)
      const r = register(source)
      if (!r) return
      let read
      if (width) read = r.comps.length === 1 ? r.comps : r.comps.slice(0, width)
      else if (/^(sample|ld|resinfo|gather)/.test(op)) read = k === 0 ? r.comps.slice(0, 3) : r.comps
      else if (r.comps.length === 1) read = r.comps
      else read = [...mask].map(c => r.comps[ALL.indexOf(c)] ?? r.comps[r.comps.length - 1]).join('')
      for (const c of read) use.add(r.reg + c)
    })
    list.push({ line: at + 1, op, use, def })
  })
  return list
}

export function loopsOf (text) {
  const list = instructions(text)
  // Each opening's else and end, each end's opening, and the loop each instruction stands in
  const match = new Map()
  const open = []
  const loops = []
  const inLoop = []
  list.forEach((one, at) => {
    if (one.op === 'endloop') loops.pop()
    inLoop[at] = loops[loops.length - 1]
    if (one.op === 'loop') loops.push(at)
    if (one.op === 'loop' || one.op.startsWith('if_')) open.push(at)
    else if (one.op === 'else') match.set(open[open.length - 1], { ...match.get(open[open.length - 1]), else: at })
    else if (one.op === 'endif' || one.op === 'endloop') {
      const from = open.pop()
      match.set(from, { ...match.get(from), end: at })
      match.set(at, { open: from })
    }
  })
  const elseOf = new Map([...match].filter(([, m]) => m.else !== undefined).map(([from, m]) => [m.else, from]))
  const next = list.map((one, at) => {
    const op = one.op
    if (op.startsWith('if_')) return [at + 1, (match.get(at).else ?? match.get(at).end) + 1]
    if (op === 'else') return [match.get(elseOf.get(at)).end + 1]
    if (op === 'endloop') return [match.get(at).open + 1]
    if (op === 'break') return [match.get(inLoop[at]).end + 1]
    if (op.startsWith('breakc')) return [at + 1, match.get(inLoop[at]).end + 1]
    if (op === 'continue') return [inLoop[at] + 1]
    if (op.startsWith('continuec')) return [at + 1, inLoop[at] + 1]
    if (op === 'ret') return []
    return [at + 1]
  })
  const live = list.map(() => new Set())
  for (let changed = true; changed;) {
    changed = false
    for (let at = list.length - 1; at >= 0; at--) {
      const here = new Set(list[at].use)
      for (const to of next[at]) {
        if (to >= list.length) continue
        for (const value of live[to]) if (!list[at].def.has(value)) here.add(value)
      }
      if (here.size !== live[at].size) {
        live[at] = here
        changed = true
      }
    }
  }
  const found = []
  list.forEach((one, at) => {
    if (one.op !== 'loop') return
    const end = match.get(at).end
    let most = 0
    let mostAt = one.line
    for (let k = at; k <= end; k++) {
      if (live[k].size > most) {
        most = live[k].size
        mostAt = list[k].line
      }
    }
    found.push({ from: one.line, to: list[end].line, slots: end - at + 1, into: live[at].size, most, mostAt })
  })
  return found
}
