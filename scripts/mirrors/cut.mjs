// A GLSL function cut out of a shader's text by its name, with all it reads: what a mirror runs by itself
// (rows.mjs), in Node (glsl_run.mjs, `pnpm test`); a page can hand the same text to the graphics card.
//
// cutFunction finds the function in the text the driver is given (a whole program's source, so a law is
// found wherever its part lives), and takes with it what it names, and what those name: the functions it
// calls, the constants, the uniforms, the structs, the #defines. Nothing is found by a line or a place,
// only by a name, so a cut that moves or renames what is round the function leaves a mirror standing.
// A parameter's name is the function's own and is not followed; a local's is followed: a function cut out names its
// locals apart from the program's functions (a local `drawn` in the step takes in `drawn` of step_chance.ts, whose
// bitwise hash the reader stops at).
// A law that hands a uniform the function no longer reads (the text as it was before a change, run once to
// see the law fail) names in the third argument the functions that declare it (`['d', 'dustLeft']` in
// scripts/laws/blast.mjs): readGlsl refuses a uniform its text does not declare.

const IDENTIFIER = /[A-Za-z_]\w*/g
// What a shader is handed from its stage's neighbours. A cut function is run in a fragment shader of its
// own whatever stage it was written for, where these have nobody to fill them: they become plain globals
const HANDED = /^(?:(?:flat|smooth|centroid)\s+)*(?:in|out|attribute|varying)\s+/

const withoutComments = text => text.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')

// The text with its #ifdef blocks settled, by the names its own #defines give and the version its #version
// gives (100 with none, as GLSL ES 1.00 has it)
function settle (text) {
  const defined = new Set()
  // Each open block: whether its lines are kept, and whether one of its branches has been
  const open = []
  const kept = () => open.every(block => block.on)
  const out = []
  let version = ''
  for (const line of text.replace(/\\\r?\n/g, ' ').split(/\r?\n/)) {
    const directive = /^\s*#\s*(\w+)\s*(.*?)\s*$/.exec(line)
    if (!directive) {
      if (kept()) out.push(line)
      continue
    }
    const [, word, rest] = directive
    const test = () => {
      if (word === 'ifdef') return defined.has(rest)
      if (word === 'ifndef') return !defined.has(rest)
      const asked = /^(!?)\s*defined\s*\(?\s*(\w+)\s*\)?$/.exec(rest)
      if (asked) return defined.has(asked[2]) !== (asked[1] === '!')
      if (/^[01]$/.test(rest)) return rest === '1'
      const versioned = /^__VERSION__\s*(>=|<=|==|!=|>|<)\s*(\d+)$/.exec(rest)
      if (versioned) {
        const have = Number.parseInt(version, 10) || 100
        const want = Number(versioned[2])
        return { '>=': have >= want, '<=': have <= want, '==': have === want, '!=': have !== want, '>': have > want, '<': have < want }[versioned[1]]
      }
      throw new Error(`the cut cannot settle "#${word} ${rest}": it reads #ifdef, #ifndef, #if defined(NAME) and #if __VERSION__ against a number`)
    }
    if (word === 'ifdef' || word === 'ifndef' || word === 'if') {
      const on = kept() && test()
      open.push({ on, taken: on })
    } else if (word === 'elif' || word === 'else') {
      const block = open.pop()
      if (!block) throw new Error(`#${word} with no #if before it`)
      const on = kept() && !block.taken && (word === 'else' || test())
      open.push({ on, taken: block.taken || on })
    } else if (word === 'endif') {
      open.pop()
    } else if (word === 'version') {
      version = rest
    } else if (kept()) {
      const named = /^(\w+)/.exec(rest)
      if (word === 'define' && named) defined.add(named[1])
      if (word === 'undef' && named) defined.delete(named[1])
      out.push(line)
    }
  }
  return { version, text: out.join('\n') }
}

// The text cut into what stands at its top level, in order: a #define, a function, a struct, a
// declaration of one or more variables. Braces are a function's body or a struct's fields
function declarations (text) {
  const found = []
  let start = 0
  let depth = 0
  let lineStart = true
  for (let i = 0; i < text.length; i++) {
    const char = text[i]
    if (depth === 0 && lineStart && char === '#') {
      const end = text.indexOf('\n', i)
      const stop = end < 0 ? text.length : end
      // A directive between two declarations ends nothing: what was begun before it goes on after it
      const before = text.slice(start, i)
      if (before.trim() === '') {
        found.push(text.slice(i, stop))
        start = stop
      }
      i = stop - 1
      continue
    }
    if (char === '\n') lineStart = true
    else if (char !== ' ' && char !== '\t' && char !== '\r') lineStart = false
    if (char === '{') depth++
    if (char === '}') {
      depth--
      // A struct's brace is followed by its semicolon, a function's by nothing of its own
      if (depth === 0 && !/^\s*;/.test(text.slice(i + 1))) {
        found.push(text.slice(start, i + 1))
        start = i + 1
      }
    }
    if (char === ';' && depth === 0) {
      found.push(text.slice(start, i + 1))
      start = i + 1
    }
  }
  return found.map(piece => piece.trim()).filter(Boolean)
}

// A text cut at each `mark` that stands outside every bracket
function apart (text, mark) {
  const parts = ['']
  let depth = 0
  for (const char of text) {
    if (char === '(' || char === '[') depth++
    if (char === ')' || char === ']') depth--
    if (char === mark && depth === 0) parts.push('')
    else parts[parts.length - 1] += char
  }
  return parts
}

// The names a variable's declaration makes: of each one declared, the last word before its size and its value
function declared (text) {
  return apart(text.replace(/;\s*$/, ''), ',')
    .map(one => /(\w+)\s*(?:\[[^\]]*\]\s*)*$/.exec(apart(one, '=')[0].trim()))
    .filter(Boolean)
    .map(name => name[1])
}

// What a piece of the top level is: the names it gives, and its text as the cut carries it
function read (piece) {
  if (piece.startsWith('#')) {
    const define = /^#\s*define\s+(\w+)/.exec(piece)
    return define ? { names: [define[1]], text: piece, line: true } : { names: [], text: piece, line: true, always: true }
  }
  if (/^precision\b/.test(piece)) return { names: [], text: piece, always: true }
  if (piece.endsWith('}')) {
    const name = /(\w+)\s*\(([^)]*)\)/.exec(piece)
    // Its parameters are its own names over the whole body, never the program's: pieceImage's `main` took in
    // the program's main, and with it every function of the flow's shader and its struct
    const own = new Set(name ? apart(name[2], ',').map(one => /(\w+)\s*(?:\[[^\]]*\]\s*)*$/.exec(one.trim())?.[1]).filter(Boolean) : [])
    return { names: name ? [name[1]] : [], text: piece, function: true, own }
  }
  if (/^struct\b/.test(piece)) {
    const name = /^struct\s+(\w+)/.exec(piece)
    return { names: [...(name ? [name[1]] : []), ...declared(piece.slice(piece.lastIndexOf('}') + 1))], text: piece }
  }
  // A function declared ahead of its body
  const ahead = /^[\w\s]+?\b(\w+)\s*\([^)]*\)\s*;$/.exec(piece)
  if (ahead && !piece.includes('=')) return { names: [ahead[1]], text: piece }
  const text = piece.replace(/^layout\s*\([^)]*\)\s*/, '').replace(HANDED, '')
  return { names: declared(text), text }
}

/**
 * The function `name` of the shader `source`, with every function, constant, uniform, struct and #define
 * it reads, and those of `also` (the words of the lines that call it): `{ version, text }`, the text in
 * the source's own order. Throws when the source has no such function.
 */
export function cutFunction (source, name, also = []) {
  const { version, text } = settle(withoutComments(source))
  const pieces = declarations(text).map(read)
  const byName = new Map()
  for (const piece of pieces) {
    for (const given of piece.names) byName.set(given, [...(byName.get(given) ?? []), piece])
  }
  if (!(byName.get(name) ?? []).some(piece => piece.function)) throw new Error(`the shader has no function ${name}`)
  const taken = new Set(pieces.filter(piece => piece.always))
  const wanted = [name, ...also]
  while (wanted.length > 0) {
    for (const piece of byName.get(wanted.pop()) ?? []) {
      if (taken.has(piece)) continue
      taken.add(piece)
      wanted.push(...(piece.text.match(IDENTIFIER) ?? []).filter(word => !piece.own?.has(word)))
    }
  }
  return { version, text: pieces.filter(piece => taken.has(piece)).map(piece => piece.text).join('\n') }
}

// The words of a line of GLSL, which name what the line reads
export const words = text => text.match(IDENTIFIER) ?? []
