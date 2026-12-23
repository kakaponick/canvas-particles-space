// A GLSL function run in Node: a reader of the part of GLSL the scene's laws are written in, so a law's
// text in a shader is worked out with no graphics card and held against its twin (rows.mjs, the mirrors
// of `pnpm test`). It reads the text cut.mjs cuts out: functions, constants, uniforms (0 unless handed
// over), floats, ints, bools, vectors of two to four floats or ints, arrays of floats or vectors and their constructors, `out` parameters, if, for,
// while, the arithmetic and the built-in functions, and a 2D or 3D sampler a uniform is handed as a table (table
// below), read by texture2D or texture as a card reads a texture of linear filtering clamped at its edges; a table
// of words (a usampler2D's, the lines' table) is read a texel at a time by texelFetch at an ivec2, as the words it
// holds, which uintBitsToFloat takes back to the floats whose bits they are. A uint and a uvec wrap at 32 bits as a
// card's do, with ^, &, |, << and >> (the nebula's hash, nebulaCorner of nebula.ts). What it
// does not read (a struct, a matrix, a built-in
// function of ints, as min of two) it says by name and stops: a law that needs one is read once the reader has it,
// or is written with what it reads (a float's floor for an int's min, a division for a shift). A function's
// body is read when it is first called, so a whole program's main runs with the effects it leaves off unread
// (the composite's, laws/light.mjs: gl_FragCoord and gl_FragColor renamed to a uniform and a global). A loop of the
// step takes the `Stepped` struct, so its motion is read as a function of plain values the loop calls once
// (`sheetFall` in step_sheet.ts: a place, a speed, which took it), run here frame after frame: 2 000 frames in
// under a second (laws/sheet_matter.mjs).
// So a new law of the step is written as such a function from the first, a struct only the loop's glue
// (`pairPull` and `pairHoleAt` of step_pair.ts, which `pairClosed` and `pairAt` hand a `Pair`); a state of many
// numbers goes as plain vectors (the pair's clock, five vec4s: clockParams of pair_clock.ts). It takes any name,
// and the driver refuses those GLSL ES reserves (flat, smooth, layout, sample, input, output, filter): a local
// so named passes here and fails `node scripts/lab.mjs shaders`.
//
// It works a number out two ways:
//   readGlsl(text)                 in doubles with JavaScript's own functions: what the text says
//   readGlsl(text, CARD)           as a card under Direct3D does: every result rounded to a 32-bit float,
//                                  and asin, acos and atan the short polynomials the shader compiler writes
//                                  out in their stead (Abramowitz and Stegun 4.4.45 and 4.4.47), good to
//                                  0.00007 and 0.00001, so that asin(0) is 0.0000675, atan of two arguments
//                                  the same polynomial, 0.00013 short of a small angle; sin and cos good to
//                                  an absolute 2^-23, not to a share of the number, cut toward 0 (sinCos
//                                  below), so that sin(1e-7) is 0; a table sent as half floats holds each
//                                  number to a half float's 11 bits, and a read between its points weighs
//                                  them in 256ths, the least Direct3D 11 filters with
// The second is a model of the card, not the card: its logarithm is a log2 good to an absolute 2^-23 (below), its
// power JavaScript's rounded to a float, where a card's own differ in the last digit, and its sine and cosine part from a card's by as much
// as they part from nature's, by a different number. `node scripts/lab.mjs mirrors` runs the rows on
// the card itself, which a change to a mirror's text or to this model owes (CLAUDE.md, "Checking a change").
// Where a row's float gap comes from: cut its function from the shader's text with the intermediate you
// suspect put in place of its result (`return vec4(q);`, a part's sum), and read it both ways at the row's
// widest input: the part whose share of itself the card loses most is the one to write otherwise (E36 found
// so a float's last digit of a unit vector times terms that cancel, and summed them as numbers first).
// A built-in the model takes otherwise than the card is read off the card: a function of one line that calls
// it, run through floatProgram of scripts/lab/glsl.js on a sweep of inputs (every quadrant, sizes from 1e-6
// to 1e6, the ends), its floats handed back as their bits, and the compiler's expansion fitted to them here
// until it gives those bits (atan2 below: its multiply-adds in one rounding, its ratio by the inverse).
// Its speed: the mirrors' rows took 2 380 s of a fresh `pnpm test`'s 19 300 (16.12.2026), echoOutrunSky's 12 to 78 s
// a row alone, all of it this reader. Each expression made into a function of its own instead of the switch, a
// loop for Float64Array.map and no copy of a vector made fresh gained nothing, before and after run in turn (one
// row 11.6 to 12.6 s, 11.9 to 12.0 s after): what a read costs is its names, a Map a block and a call looked up by
// name at each read. A change to the reader for speed is timed so, every number of every row hashed both ways
// before and after, the same bits.

export const CARD = { single: true, direct3d: true }

/**
 * What a sampler of the text is handed: `width` x `height` points of `channels` numbers each (1 to 4), row
 * after row from the texture's first, as texImage2D takes them, and with `half` sent as half floats (R16F).
 * A 3D sampler's table has `depth` such layers one after another, as texImage3D takes them; bytes of a texture
 * of normalized bytes (RGBA8) are handed as the numbers the card reads them as, each byte over 255. With `words`
 * the numbers are 32-bit unsigned words (a Uint32Array, sent as RGBA32UI and its kin), a usampler2D's, which only
 * texelFetch reads. A cube's table has a `depth` of 6, its faces in GL's order (+x, -x, +y, -y, +z, -z), square, which
 * textureCube reads inside the face a direction meets, its edges clamped where a card reads on into the next.
 */
export const table = (width, height, data, { channels = 1, half = false, depth = 0, words = false } = {}) => ({ table: true, width, height, depth, data, channels, half, words })

class Int {
  constructor (value) {
    this.value = value
  }
}
// A uint, 0 to 2^32 - 1; a uvec is a Uint32Array of them
class Uint {
  constructor (value) {
    this.value = value >>> 0
  }
}

const TYPES = new Set(['void', 'float', 'int', 'uint', 'bool', 'vec2', 'vec3', 'vec4', 'ivec2', 'ivec3', 'ivec4', 'uvec2', 'uvec3', 'uvec4'])
// A sampler is a uniform's type alone: a table handed over, which texture2D and texture read; the lines' table is
// words (usampler2D, TABLE_GLSL in line_shaders.ts), a table of `words` texelFetch reads (Gravity Pace's paths, pathRead)
const SAMPLERS = new Set(['sampler2D', 'sampler3D', 'usampler2D', 'samplerCube'])
const QUALIFIERS = new Set(['const', 'uniform', 'in', 'out', 'inout', 'attribute', 'varying', 'highp', 'mediump', 'lowp', 'flat', 'smooth', 'centroid'])
const UNREAD = new Set(['struct', 'mat2', 'mat3', 'mat4', 'bvec2', 'bvec3', 'bvec4', 'switch', 'do'])
// A vector of ints is kept as a vector of whole numbers, made whole where it is made (ivec2 of floats cuts them
// toward 0, as GLSL does)
const INT_SIZES = { ivec2: 2, ivec3: 3, ivec4: 4 }
const UINT_SIZES = { uvec2: 2, uvec3: 3, uvec4: 4 }
const SIZES = { vec2: 2, vec3: 3, vec4: 4, ...INT_SIZES }
const PLACES = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3, s: 0, t: 1, p: 2, q: 3 }
const BINARY = { '||': 1, '&&': 2, '|': 3, '^': 4, '&': 5, '==': 6, '!=': 6, '<': 7, '>': 7, '<=': 7, '>=': 7, '<<': 8, '>>': 8, '+': 9, '-': 9, '*': 10, '/': 10, '%': 10 }
const COMPARES = new Set(['==', '!=', '<', '>', '<=', '>='])
const BITWISE = new Set(['|', '^', '&', '<<', '>>'])
const ASSIGNS = new Set(['=', '+=', '-=', '*=', '/=', '^='])
const TOKEN = /\s*(?:(\d+\.\d*(?:[eE][-+]?\d+)?|\.\d+(?:[eE][-+]?\d+)?|\d+[eE][-+]?\d+)|(\d+u?)|([A-Za-z_]\w*)|(\+\+|--|<<|>>|<=|>=|==|!=|&&|\|\||\+=|-=|\*=|\/=|\^=|[-+*/%<>=!?:;,.(){}[\]^&|]))/y

// A text as its tokens, no #define put in
function lex (source) {
  const found = []
  TOKEN.lastIndex = 0
  while (TOKEN.lastIndex < source.length) {
    const at = TOKEN.lastIndex
    const match = TOKEN.exec(source)
    if (!match) {
      if (source.slice(at).trim() === '') break
      throw new Error(`the reader does not read "${source.slice(at).trim().slice(0, 24)}"`)
    }
    const [, float, int, word, mark] = match
    if (float !== undefined) found.push({ kind: 'float', value: Number(float) })
    else if (int !== undefined) found.push(int.endsWith('u') ? { kind: 'uint', value: Number(int.slice(0, -1)) } : { kind: 'int', value: Number(int) })
    else if (mark !== undefined) found.push({ kind: 'mark', text: mark })
    else found.push({ kind: 'word', text: word })
  }
  return found
}

// The text as tokens, its #defines put in where their names stand: an object-like one by its body, one with
// arguments (`b_row(k, r)` of step_numbers.ts, the bodies' table) by its body with each parameter replaced by
// its argument, the arguments put in first, as the C preprocessor GLSL's follows does. A macro's name inside
// its own expansion stays a name. The macros are kept in `macros`, so a law's lines run in the program read the
// program's #defines too (a row of a table, as u_turnX_to of the flow's text is u_turnX.xyz)
function tokens (text, macros = new Map()) {
  const lines = []
  for (const line of text.split('\n')) {
    const define = /^\s*#\s*define\s+(\w+)(\(([^)]*)\))?(.*)$/.exec(line)
    if (define) {
      const params = define[2] === undefined ? null : define[3].split(',').map(one => one.trim()).filter(Boolean)
      macros.set(define[1], { params, body: lex(define[4]) })
    } else if (!/^\s*#/.test(line)) lines.push(line)
  }
  const expand = (list, within) => {
    const found = []
    for (let i = 0; i < list.length; i++) {
      const token = list[i]
      const macro = token.kind === 'word' && !within.includes(token.text) ? macros.get(token.text) : undefined
      if (macro === undefined) {
        found.push(token)
        continue
      }
      if (macro.params === null) {
        found.push(...expand(macro.body, [...within, token.text]))
        continue
      }
      // A macro with arguments not followed by its bracket is a name
      const open = list[i + 1]
      if (open === undefined || open.kind !== 'mark' || open.text !== '(') {
        found.push(token)
        continue
      }
      const args = [[]]
      let depth = 0
      let j = i + 2
      for (; j < list.length; j++) {
        const one = list[j]
        const mark = one.kind === 'mark' ? one.text : ''
        if (depth === 0 && mark === ')') break
        if (mark === '(' || mark === '[') depth++
        if (mark === ')' || mark === ']') depth--
        if (depth === 0 && mark === ',') args.push([])
        else args[args.length - 1].push(one)
      }
      if (j >= list.length) throw new Error(`the macro ${token.text} is not closed`)
      const given = macro.params.length === 0 && args.length === 1 && args[0].length === 0 ? [] : args
      if (given.length !== macro.params.length) throw new Error(`the macro ${token.text} takes ${macro.params.length} arguments and was given ${given.length}`)
      const put = new Map(macro.params.map((name, k) => [name, expand(given[k], within)]))
      const body = macro.body.flatMap(one => (one.kind === 'word' && put.has(one.text) ? put.get(one.text) : [one]))
      found.push(...expand(body, [...within, token.text]))
      i = j
    }
    return found
  }
  return expand(lex(lines.join('\n')), [])
}

// Tokens into trees: the top level's functions and globals, a function's statements, an expression
function parser (list) {
  let at = 0
  const peek = (ahead = 0) => list[at + ahead]
  const is = (text, ahead = 0) => peek(ahead) !== undefined && peek(ahead).text === text
  const accept = text => (is(text) ? (at++, true) : false)
  const said = token => (token === undefined ? 'the end of the text' : token.text ?? String(token.value))
  const expect = text => {
    if (!accept(text)) throw new Error(`the reader wanted "${text}" and found "${said(peek())}"`)
  }
  const word = () => {
    const token = peek()
    if (token === undefined || token.kind !== 'word') throw new Error(`the reader wanted a name and found "${said(token)}"`)
    if (UNREAD.has(token.text)) throw new Error(`the reader does not read "${token.text}"`)
    at++
    return token.text
  }

  function primary () {
    const token = peek()
    if (token === undefined) throw new Error('the text ends in the middle of an expression')
    if (token.kind === 'float') return (at++, { kind: 'number', value: token.value })
    if (token.kind === 'int') return (at++, { kind: 'number', value: new Int(token.value) })
    if (token.kind === 'uint') return (at++, { kind: 'number', value: new Uint(token.value) })
    if (accept('(')) {
      const inside = expression()
      expect(')')
      return inside
    }
    const name = word()
    if (name === 'true' || name === 'false') return { kind: 'number', value: name === 'true' }
    // An array's constructor, `vec3[2](a, b)` (pairSeen of step_light.ts): its values in their order
    if (TYPES.has(name) && is('[')) {
      at++
      if (!is(']')) expression()
      expect(']')
      expect('(')
      const parts = []
      while (!accept(')')) {
        parts.push(assignment())
        if (!is(')')) expect(',')
      }
      return { kind: 'array', parts }
    }
    if (!accept('(')) return { kind: 'name', name }
    const args = []
    while (!accept(')')) {
      args.push(assignment())
      if (!is(')')) expect(',')
    }
    return { kind: 'call', name, args }
  }

  function postfix () {
    let tree = primary()
    for (;;) {
      if (accept('[')) {
        tree = { kind: 'index', of: tree, index: expression() }
        expect(']')
      } else if (accept('.')) tree = { kind: 'part', of: tree, name: word() }
      else if (is('++') || is('--')) tree = { kind: 'step', of: tree, by: peek().text === '++' ? 1 : -1, after: (at++, true) }
      else return tree
    }
  }

  function unary () {
    if (accept('-')) return { kind: 'negative', of: unary() }
    if (accept('+')) return unary()
    if (accept('!')) return { kind: 'not', of: unary() }
    if (is('++') || is('--')) return { kind: 'step', by: list[at++].text === '++' ? 1 : -1, of: unary(), after: false }
    return postfix()
  }

  function binary (least) {
    let left = unary()
    for (;;) {
      const token = peek()
      const rank = token !== undefined && token.kind === 'mark' ? BINARY[token.text] : undefined
      if (rank === undefined || rank < least) return left
      at++
      left = { kind: 'binary', mark: token.text, left, right: binary(rank + 1) }
    }
  }

  function assignment () {
    const left = binary(1)
    if (accept('?')) {
      const yes = assignment()
      expect(':')
      return { kind: 'choice', test: left, yes, no: assignment() }
    }
    const token = peek()
    if (token !== undefined && token.kind === 'mark' && ASSIGNS.has(token.text)) {
      at++
      return { kind: 'assign', mark: token.text, to: left, value: assignment() }
    }
    return left
  }

  function expression () {
    return assignment()
  }

  // The words before a declared name: its qualifiers and its type
  function typed () {
    const qualifiers = []
    while (peek() !== undefined && peek().kind === 'word' && QUALIFIERS.has(peek().text)) qualifiers.push(list[at++].text)
    const type = word()
    if (!TYPES.has(type) && !SAMPLERS.has(type)) throw new Error(`the reader does not read the type "${type}"`)
    return { qualifiers, type }
  }

  const declares = () => {
    let ahead = 0
    while (peek(ahead) !== undefined && peek(ahead).kind === 'word' && QUALIFIERS.has(peek(ahead).text)) ahead++
    return peek(ahead) !== undefined && peek(ahead).kind === 'word' && TYPES.has(peek(ahead).text) && peek(ahead + 1) !== undefined && peek(ahead + 1).kind === 'word'
  }

  // `float a = 1.0, b[3];` after its type: each name with its size as an array and its first value
  function declared (type) {
    const names = []
    do {
      const name = word()
      const size = accept('[') ? (is(']') ? null : expression()) : undefined
      if (size !== undefined) expect(']')
      names.push({ name, size, value: accept('=') ? assignment() : null })
    } while (accept(','))
    expect(';')
    return { kind: 'declare', type, names }
  }

  function statement () {
    if (accept('{')) {
      const body = []
      while (!accept('}')) body.push(statement())
      return { kind: 'block', body }
    }
    if (accept(';')) return { kind: 'block', body: [] }
    if (is('if')) {
      at++
      expect('(')
      const test = expression()
      expect(')')
      const yes = statement()
      return { kind: 'if', test, yes, no: accept('else') ? statement() : null }
    }
    if (is('for')) {
      at++
      expect('(')
      const first = statement()
      const test = is(';') ? null : expression()
      expect(';')
      const each = is(')') ? null : expression()
      expect(')')
      return { kind: 'for', first, test, each, body: statement() }
    }
    if (is('while')) {
      at++
      expect('(')
      const test = expression()
      expect(')')
      return { kind: 'for', first: null, test, each: null, body: statement() }
    }
    if (is('return')) {
      at++
      const value = is(';') ? null : expression()
      expect(';')
      return { kind: 'return', value }
    }
    if (is('break') || is('continue') || is('discard')) {
      const kind = list[at++].text
      expect(';')
      return { kind }
    }
    if (declares()) return declared(typed().type)
    const tree = expression()
    expect(';')
    return { kind: 'do', tree }
  }

  function program () {
    const functions = new Map()
    const globals = []
    while (at < list.length) {
      if (accept(';')) continue
      if (is('precision')) {
        while (!accept(';')) at++
        continue
      }
      const { qualifiers, type } = typed()
      if (peek(1) !== undefined && is('(', 1)) {
        const name = word()
        expect('(')
        const params = []
        while (!accept(')')) {
          if (is('void') && is(')', 1)) {
            at++
            continue
          }
          const param = typed()
          const paramName = word()
          const size = accept('[') ? expression() : undefined
          if (size !== undefined) expect(']')
          params.push({ name: paramName, type: param.type, size, out: param.qualifiers.includes('out') || param.qualifiers.includes('inout') })
          if (!is(')')) expect(',')
        }
        if (accept(';')) continue
        expect('{')
        // A function's body is read when it is first called: a program's whole main calls functions whose
        // effect the run leaves off, and what of them the reader does not read (a struct, a matrix)
        // stops a run only once it is called
        const start = at
        for (let depth = 1; depth > 0; at++) {
          if (peek() === undefined) throw new Error(`the text ends in the middle of ${name}`)
          if (is('{')) depth++
          else if (is('}')) depth--
        }
        const inner = list.slice(start, at - 1)
        let body
        functions.set(`${name}/${params.length}`, {
          name, type, params,
          get body () {
            if (body === undefined) {
              const read = parser(inner)
              const statements = []
              while (!read.done()) statements.push(read.statement())
              body = statements
            }
            return body
          }
        })
      } else {
        if (SAMPLERS.has(type) && !qualifiers.includes('uniform')) throw new Error(`the reader takes a ${type} as a uniform alone`)
        globals.push({ ...declared(type), uniform: qualifiers.includes('uniform') })
      }
    }
    return { functions, globals }
  }

  return { program, statement, expression, done: () => at >= list.length }
}

// A card's sine and cosine (the RTX 3070's under Direct3D, read by lab.mjs mirrors): good to some 1e-7
// whatever the angle, 2.1e-7 at worst from 0 to 3, and not to a share of the number, so that sin(1e-7) is 0,
// sin(1e-6) 9.36e-7 and sin(2.65e-5) 0.36% short. The model cuts the number toward 0 to a whole 2^-23, which
// parts from nature's by as much and the same way, though not by the card's own number: a law that takes the
// sine of a small angle on the card, and keeps it as a share, fails here as there
const SINE_STEP = 2 ** -23
const sinCos = fn => x => Math.trunc(fn(x) / SINE_STEP) * SINE_STEP

// Direct3D's arcsine, arccosine and arctangent, as its shader compiler writes them out
const direct3d = round => {
  const sweep = x => {
    const size = Math.abs(x)
    const series = round(round(round(round(round(round(-0.0187293 * size) + 0.0742610) * size) - 0.2121144) * size) + 1.5707288)
    return round(round(Math.sqrt(round(1 - size))) * series)
  }
  const HALF = round(Math.PI / 2)
  const WHOLE = round(Math.PI)
  // a * b + c in one rounding, as the card works a multiply-add out
  const fused = (a, b, c) => round(a * b + c)
  const TERMS = [0.0208351, -0.085133, 0.180141, -0.3302995, 0.999866].map(round)
  // atan(y, x): the polynomial of the lesser of |y| and |x| times the greater's inverse, taken from pi / 2 where
  // |y| is the greater and from pi where x is below 0, the sign y's; ANGLE hands (0, 0) over as (0, 1). Read
  // off the RTX 3070 on 12 544 pairs of every quadrant and size (11.12.2026): 12 474 give the card's bits, the
  // rest its last digit, where the card's 1 / x is a digit off; 0.0000116 of a radian from nature's at worst,
  // and 0.000134 of the angle where it is small. With every multiply-add rounded twice 11 794 gave them, with
  // the lesser divided by the greater 11 412. atan(x) is atan(x, 1): 1 270 of 1 314 the card's bits
  const atan2 = (y, x) => {
    if (x === 0 && y === 0) x = 1
    const across = Math.abs(x)
    const up = Math.abs(y)
    const t = round(Math.min(across, up) * round(1 / Math.max(across, up)))
    const square = round(t * t)
    const series = fused(square, fused(square, fused(square, fused(square, TERMS[0], TERMS[1]), TERMS[2]), TERMS[3]), TERMS[4])
    const angle = round(fused(t, series, across < up ? fused(round(series * t), -2, HALF) : 0) + (x < 0 ? -WHOLE : 0))
    return Math.min(x, y) < 0 && Math.max(x, y) >= 0 ? -angle : angle
  }
  return {
    asin: x => (x < 0 ? -round(HALF - sweep(x)) : round(HALF - sweep(x))),
    acos: x => (x < 0 ? round(round(Math.PI) - sweep(x)) : sweep(x)),
    atan: x => atan2(x, 1),
    atan2
  }
}

/**
 * Reads a shader's text (as cut.mjs cuts it) and returns `run(inputs, lines, gives, handed)`: the numbers
 * of the float expressions `gives` once the GLSL `lines` have run, with each of `inputs` a float of that
 * name and each of `handed` a uniform's numbers from this run on: a uniform handed stays for the runs after
 * until it is handed again, so a law that reads one part at a time hands every other part's uniforms off
 * (as "What the composite draws with no shift of its own" does in laws/light.mjs). `uniforms` gives a uniform its numbers by
 * name, and a sampler its table (table above); `single` rounds every result to a 32-bit float and
 * `direct3d` takes that compiler's asin, acos and atan, a card's sin and cos and its weights between a
 * table's points (CARD is both).
 */
export function readGlsl (text, { single = false, direct3d: polynomials = false, uniforms = {} } = {}) {
  const round = single ? Math.fround : value => value
  const macros = new Map()
  const { functions, globals } = parser(tokens(text, macros)).program()
  const inverse = polynomials ? direct3d(round) : { asin: Math.asin, acos: Math.acos, atan: Math.atan, atan2: Math.atan2 }
  const sine = polynomials ? sinCos(Math.sin) : Math.sin
  const cosine = polynomials ? sinCos(Math.cos) : Math.cos
  // A card's exponential and logarithm are its exp2 and log2 (exp(x) = exp2(x log2 e), log(x) = log2(x) ln 2), and
  // its log2 is good to an absolute 2^-23, not to a share of the number, so that near 1 the logarithm keeps no digit
  // of a difference under a float's step: on the RTX 3070 (12.12.2026) ln(0.99999988) / (0.99999988 - 1) read 0.683
  // where it is 1, and Kahan's (e^x - 1) / ln(e^x) 1.19 at x = 1e-7, the compiler having taken ln(e^x) for x
  const exponent = polynomials ? x => 2 ** round(x * Math.LOG2E) : Math.exp
  const binaryLog = polynomials ? x => Math.round(Math.log2(x) * 2 ** 23) / 2 ** 23 : Math.log2
  const logarithm = polynomials ? x => round(binaryLog(x)) * Math.LN2 : Math.log

  // A read of a table at the place `at` (0 to 1 across it), as a texture of linear filtering clamped at its
  // edges is read: the four points round the place, weighed by how near it stands to each, and for a 3D
  // table the four of the layer below and the four of the layer above, weighed the same way
  const stored = value => (single ? Math.fround(value) : value)
  const weighed = share => (polynomials ? Math.round(share * 256) / 256 : share)
  function sample (given, at) {
    if (!given || !given.table) throw new Error('the text reads a sampler it was handed no table for')
    if (given.words) throw new Error('the text filters a table of words, which a card reads only by texelFetch')
    const { width, height, depth, data, channels, half } = given
    const x = at[0] * width - 0.5
    const y = at[1] * height - 0.5
    const column = Math.floor(x)
    const row = Math.floor(y)
    const across = weighed(x - column)
    const down = weighed(y - row)
    const z = depth > 0 ? at[2] * depth - 0.5 : 0
    const layer = Math.floor(z)
    const deep = depth > 0 ? weighed(z - layer) : 0
    const point = (i, j, k, part) => {
      const plane = depth > 0 ? Math.min(Math.max(k, 0), depth - 1) * width * height : 0
      const value = data[(plane + Math.min(Math.max(j, 0), height - 1) * width + Math.min(Math.max(i, 0), width - 1)) * channels + part]
      return half && single ? Math.f16round(value) : stored(value)
    }
    const flat = (k, part) => {
      const near = round(round(point(column, row, k, part) * (1 - across)) + round(point(column + 1, row, k, part) * across))
      const far = round(round(point(column, row + 1, k, part) * (1 - across)) + round(point(column + 1, row + 1, k, part) * across))
      return round(round(near * (1 - down)) + round(far * down))
    }
    return Float64Array.from({ length: 4 }, (_, part) => {
      if (part >= channels) return part === 3 ? 1 : 0
      if (depth === 0) return flat(0, part)
      return round(round(flat(layer, part) * (1 - deep)) + round(flat(layer + 1, part) * deep))
    })
  }
  // textureCube: the face of a cube's table a direction meets, and the place on it (table above)
  function sampleCube (given, way) {
    if (!given || !given.table || given.depth !== 6) throw new Error('the text reads a cube it was handed no table of 6 faces for')
    const [x, y, z] = way
    const [ax, ay, az] = [Math.abs(x), Math.abs(y), Math.abs(z)]
    const [face, s, t, along] = ax >= ay && ax >= az ? [x > 0 ? 0 : 1, x > 0 ? -z : z, -y, ax] : ay >= az ? [y > 0 ? 2 : 3, x, y > 0 ? z : -z, ay] : [z > 0 ? 4 : 5, z > 0 ? x : -x, -y, az]
    const size = given.width * given.height * given.channels
    return sample({ ...given, depth: 0, data: given.data.slice(face * size, (face + 1) * size) }, [round(0.5 * (s / along + 1)), round(0.5 * (t / along + 1))])
  }
  // texelFetch: the texel at the whole place `at` (an ivec2, from the table's first point) of a 2D table, as it is
  // held, with no filtering: a table of words gives its words, which only uintBitsToFloat or a comparison reads. A
  // place outside the table, which a card reads as it likes, stops the run
  function fetchTexel (given, at, level) {
    if (!given || !given.table) throw new Error('the text reads a sampler it was handed no table for')
    if (given.depth > 0 || !isVector(at) || at.length !== 2) throw new Error('the reader fetches a texel of a 2D table at an ivec2 alone')
    if (plain(level) !== 0) throw new Error('the reader fetches a texel of a table\'s first level alone')
    const { width, height, data, channels, half, words } = given
    const [column, row] = at
    if (!(column >= 0 && column < width && row >= 0 && row < height)) throw new Error(`the text fetches the texel ${column}, ${row} of a table ${width} by ${height}`)
    return Float64Array.from({ length: 4 }, (_, part) => {
      if (part >= channels) return part === 3 ? 1 : 0
      const value = data[(row * width + column) * channels + part]
      return words ? value : half && single ? Math.f16round(value) : stored(value)
    })
  }
  // uintBitsToFloat: the float whose 32 bits a word holds
  const bits = new DataView(new ArrayBuffer(4))
  const fromBits = word => {
    bits.setUint32(0, word)
    return bits.getFloat32(0)
  }

  const isVector = value => value instanceof Float64Array
  // A uvec, and a uint or a uvec
  const isWords = value => value instanceof Uint32Array
  const isWhole = value => value instanceof Uint || isWords(value)
  const kept = value => (isVector(value) || isWords(value) ? value.slice() : Array.isArray(value) ? value.map(kept) : value)
  const empty = type => (type === 'float' ? 0 : type === 'int' ? new Int(0) : type === 'uint' ? new Uint(0) : type === 'bool' ? false : UINT_SIZES[type] ? new Uint32Array(UINT_SIZES[type]) : new Float64Array(SIZES[type]))
  const float = (value, what) => {
    if (typeof value !== 'number') throw new Error(`${what} takes a float`)
    return value
  }
  // One function over a float or over each part of a vector, and two over a pair of which either may be a float
  const each = fn => value => (isVector(value) ? value.map(part => round(fn(part))) : round(fn(float(value, 'a built-in function'))))
  const both = fn => (a, b) => {
    const wide = isVector(a)
    const other = isVector(b)
    if (!wide && !other) return round(fn(float(a, 'a built-in function'), float(b, 'a built-in function')))
    const out = new Float64Array(wide ? a.length : b.length)
    for (let i = 0; i < out.length; i++) out[i] = round(fn(wide ? a[i] : a, other ? b[i] : b))
    return out
  }
  const sum = (a, b) => {
    let total = 0
    for (let i = 0; i < a.length; i++) total = round(total + round(a[i] * b[i]))
    return total
  }
  const add = both((a, b) => a + b)
  const times = both((a, b) => a * b)
  const less = both((a, b) => a - b)
  const least = both(Math.min)
  const most = both(Math.max)
  const BUILT = {
    sin: each(sine), cos: each(cosine), tan: each(Math.tan), asin: each(inverse.asin), acos: each(inverse.acos),
    sinh: each(Math.sinh), cosh: each(Math.cosh), tanh: each(Math.tanh), sqrt: each(Math.sqrt), inversesqrt: each(x => round(1 / round(Math.sqrt(x)))), exp: each(exponent), exp2: each(x => 2 ** x),
    log: each(logarithm), log2: each(binaryLog), abs: each(Math.abs), sign: each(Math.sign), floor: each(Math.floor), ceil: each(Math.ceil),
    sinh: each(Math.sinh), asinh: each(Math.asinh),
    fract: each(x => x - Math.floor(x)), radians: each(x => x * Math.PI / 180), degrees: each(x => x * 180 / Math.PI),
    atan: (y, x) => (x === undefined ? each(inverse.atan)(y) : round(inverse.atan2(float(y, 'atan'), float(x, 'atan')))),
    pow: both(Math.pow), min: least, max: most, mod: both((a, b) => a - b * Math.floor(a / b)), step: both((edge, x) => (x < edge ? 0 : 1)),
    clamp: (x, low, high) => least(most(x, low), high),
    mix: (a, b, share) => add(times(a, less(1, share)), times(b, share)),
    smoothstep: (low, high, x) => each(t => t * t * (3 - 2 * t))(BUILT.clamp(both((a, b) => a / b)(less(x, low), less(high, low)), 0, 1)),
    dot: (a, b) => (isVector(a) ? sum(a, b) : round(a * b)),
    length: a => (isVector(a) ? round(Math.sqrt(sum(a, a))) : Math.abs(a)),
    distance: (a, b) => BUILT.length(less(a, b)),
    normalize: a => both((part, size) => part / size)(a, BUILT.length(a)),
    cross: (a, b) => Float64Array.from([round(round(a[1] * b[2]) - round(a[2] * b[1])), round(round(a[2] * b[0]) - round(a[0] * b[2])), round(round(a[0] * b[1]) - round(a[1] * b[0]))]),
    texture2D: sample,
    textureCube: sampleCube,
    texture: sample,
    texelFetch: fetchTexel,
    uintBitsToFloat: value => (isVector(value) ? value.map(fromBits) : fromBits(plain(value))),
    float: value => (value instanceof Int || value instanceof Uint ? value.value : value === true ? 1 : value === false ? 0 : float(value, 'float()')),
    int: value => (value instanceof Int ? value : value instanceof Uint ? new Int(value.value | 0) : new Int(Math.trunc(value))),
    uint: value => (value instanceof Uint ? value : new Uint(Math.trunc(plain(value)))),
    bool: value => (value instanceof Int || value instanceof Uint ? value.value !== 0 : Boolean(value))
  }
  for (const [type, size] of Object.entries(SIZES)) {
    BUILT[type] = (...parts) => {
      const flat = []
      for (const part of parts) {
        if (isVector(part) || isWords(part)) for (let i = 0; i < part.length; i++) flat.push(part[i])
        else flat.push(BUILT.float(part))
      }
      if (flat.length === 1) return new Float64Array(size).fill(flat[0])
      if (flat.length < size) throw new Error(`${type}() is given ${flat.length} numbers`)
      const made = new Float64Array(size)
      for (let i = 0; i < size; i++) made[i] = flat[i]
      return made
    }
  }
  for (const type of Object.keys(INT_SIZES)) {
    const made = BUILT[type]
    BUILT[type] = (...parts) => made(...parts).map(Math.trunc)
  }
  // A uvec takes a negative whole number to its 32 bits, as GLSL's does
  for (const type of Object.keys(UINT_SIZES)) {
    const made = BUILT[type.replace('u', 'i')]
    BUILT[type] = (...parts) => Uint32Array.from(made(...parts), part => part >>> 0)
  }
  // Two uints' sign, wrapped at 32 bits; a uint beside a uvec goes to each part
  const WHOLE = {
    '+': (a, b) => a + b, '-': (a, b) => a - b, '*': Math.imul, '/': (a, b) => Math.trunc(a / b), '%': (a, b) => a % b,
    '^': (a, b) => a ^ b, '&': (a, b) => a & b, '|': (a, b) => a | b, '<<': (a, b) => a << b, '>>': (a, b) => a >>> b
  }
  function whole (mark, a, b) {
    const wide = isWords(a)
    const other = isWords(b)
    if (!wide && !other) return new Uint(WHOLE[mark](plain(a), plain(b)))
    const out = new Uint32Array(wide ? a.length : b.length)
    for (let i = 0; i < out.length; i++) out[i] = WHOLE[mark](wide ? a[i] : plain(a), other ? b[i] : plain(b)) >>> 0
    return out
  }

  // The four signs between two values: ints stay ints, a float beside a vector goes to each part
  function arithmetic (mark, a, b) {
    if (isWhole(a) || isWhole(b)) return whole(mark, a, b)
    if (BITWISE.has(mark)) {
      if (!(a instanceof Int && b instanceof Int)) throw new Error(`"${mark}" of what is no int`)
      return new Int(mark === '>>' ? a.value >> b.value : WHOLE[mark](a.value, b.value) | 0)
    }
    if (typeof a === 'number' && typeof b === 'number') return round(mark === '+' ? a + b : mark === '-' ? a - b : mark === '*' ? a * b : a / b)
    if (a instanceof Int && b instanceof Int) {
      const value = mark === '+' ? a.value + b.value : mark === '-' ? a.value - b.value : mark === '*' ? a.value * b.value : mark === '/' ? Math.trunc(a.value / b.value) : a.value % b.value
      return new Int(value)
    }
    if (a instanceof Int || b instanceof Int || typeof a === 'boolean' || typeof b === 'boolean') throw new Error(`"${mark}" between an int or a bool and a float: GLSL has no such sum`)
    return (mark === '+' ? add : mark === '-' ? less : mark === '*' ? times : both((x, y) => x / y))(a, b)
  }
  const plain = value => (value instanceof Int || value instanceof Uint ? value.value : value)
  const compared = (mark, a, b) => {
    const x = plain(a)
    const y = plain(b)
    return mark === '<' ? x < y : mark === '>' ? x > y : mark === '<=' ? x <= y : mark === '>=' ? x >= y : mark === '==' ? x === y : x !== y
  }

  // A name's box in the innermost scope that has it. A name of the text stands at one depth of blocks and means
  // the variable of one of them, the same each time it is read (GLSL declares before it reads, and a block's scope
  // is new each time the block runs), so the scope it was found in is kept on its tree and read first: a constant
  // or a uniform, the outermost, was looked for in every scope inside it at each read
  const box = (scopes, name, tree) => {
    if (tree !== undefined && tree.level < scopes.length) {
      const held = scopes[tree.level].get(name)
      if (held !== undefined) return held
    }
    for (let i = scopes.length - 1; i >= 0; i--) {
      const held = scopes[i].get(name)
      if (held === undefined) continue
      if (tree !== undefined) tree.level = i
      return held
    }
    throw new Error(`the text names "${name}", which nothing it holds declares`)
  }
  const places = name => {
    const at = [...name].map(letter => PLACES[letter])
    if (at.some(place => place === undefined) || at.length > 4) throw new Error(`the reader does not read ".${name}"`)
    return at
  }

  // The parts `at` of a vector: a float or a uint, or a vector of its kind
  const partOf = (of, at) => {
    if (at.length === 1) return isWords(of) ? new Uint(of[at[0]]) : of[at[0]]
    const parts = isWords(of) ? new Uint32Array(at.length) : new Float64Array(at.length)
    for (let i = 0; i < at.length; i++) parts[i] = of[at[i]]
    return parts
  }

  // Where a value is kept, as what reads it and what writes it: a name, a part of a vector, a place of an array
  function place (tree, scopes) {
    if (tree.kind === 'name') {
      const held = box(scopes, tree.name, tree)
      return { get: () => held.value, set: value => { held.value = kept(value) } }
    }
    if (tree.kind === 'part') {
      const of = place(tree.of, scopes)
      const at = tree.at ?? (tree.at = places(tree.name))
      return {
        get: () => partOf(of.get(), at),
        set: value => at.forEach((i, n) => { of.get()[i] = at.length === 1 ? plain(value) : value[n] })
      }
    }
    if (tree.kind === 'index') {
      const of = place(tree.of, scopes)
      const at = plain(value(tree.index, scopes))
      return { get: () => of.get()[at], set: given => { of.get()[at] = kept(given) } }
    }
    throw new Error('the text writes to what is no variable')
  }

  function call (tree, scopes) {
    // The function a call names is found once and kept on its tree
    if (tree.made === undefined) tree.made = functions.get(`${tree.name}/${tree.args.length}`) ?? null
    const made = tree.made
    const args = tree.args
    if (!made) {
      const built = BUILT[tree.name]
      if (!built) throw new Error(`the text calls "${tree.name}", which it does not hold and the reader does not have`)
      if (args.length === 1) return built(value(args[0], scopes))
      if (args.length === 2) return built(value(args[0], scopes), value(args[1], scopes))
      if (args.length === 3) return built(value(args[0], scopes), value(args[1], scopes), value(args[2], scopes))
      return built(...args.map(arg => value(arg, scopes)))
    }
    const own = new Map()
    const params = made.params
    // An `out` parameter starts from what the caller's variable holds, which costs nothing and breaks nothing
    for (let i = 0; i < params.length; i++) own.set(params[i].name, { value: kept(value(args[i], scopes)) })
    const ended = run(made.body, [scopes[0], own])
    for (let i = 0; i < params.length; i++) {
      if (params[i].out) place(args[i], scopes).set(own.get(params[i].name).value)
    }
    return ended && ended.returned !== undefined ? ended.returned : undefined
  }

  function value (tree, scopes) {
    switch (tree.kind) {
      case 'number': return typeof tree.value === 'number' ? round(tree.value) : tree.value
      case 'name': return box(scopes, tree.name, tree).value
      case 'part': {
        const of = value(tree.of, scopes)
        const at = tree.at ?? (tree.at = places(tree.name))
        return partOf(of, at)
      }
      case 'index': return value(tree.of, scopes)[plain(value(tree.index, scopes))]
      case 'call': return call(tree, scopes)
      case 'array': return tree.parts.map(part => kept(value(part, scopes)))
      case 'negative': {
        const of = value(tree.of, scopes)
        return of instanceof Int ? new Int(-of.value) : isVector(of) ? of.map(part => -part) : -of
      }
      case 'not': return !value(tree.of, scopes)
      case 'choice': return value(tree.test, scopes) ? value(tree.yes, scopes) : value(tree.no, scopes)
      case 'binary': {
        if (tree.mark === '&&') return value(tree.left, scopes) && value(tree.right, scopes)
        if (tree.mark === '||') return value(tree.left, scopes) || value(tree.right, scopes)
        const a = value(tree.left, scopes)
        const b = value(tree.right, scopes)
        return COMPARES.has(tree.mark) ? compared(tree.mark, a, b) : arithmetic(tree.mark, a, b)
      }
      case 'assign': {
        const to = place(tree.to, scopes)
        const given = value(tree.value, scopes)
        const next = tree.mark === '=' ? given : arithmetic(tree.mark[0], to.get(), given)
        to.set(next)
        return next
      }
      case 'step': {
        const to = place(tree.of, scopes)
        const was = to.get()
        const next = was instanceof Int ? new Int(was.value + tree.by) : round(was + tree.by)
        to.set(next)
        return tree.after ? was : next
      }
      default: throw new Error(`the reader does not work out "${tree.kind}"`)
    }
  }

  const declare = (tree, scopes) => {
    for (const { name, size, value: first } of tree.names) {
      let held
      if (first) held = kept(value(first, scopes))
      else if (size !== undefined && size !== null) held = Array.from({ length: plain(value(size, scopes)) }, () => empty(tree.type))
      else held = empty(tree.type)
      scopes[scopes.length - 1].set(name, { value: held })
    }
  }

  // Runs statements in a scope of their own, laid on `scopes` while they run and taken off as they end (a
  // text that stops the reader leaves its scopes behind with the run); returns { returned }, 'break' or
  // 'continue' when one ends them
  function run (body, scopes) {
    scopes.push(new Map())
    let ended = null
    for (let i = 0; i < body.length && !ended; i++) ended = step(body[i], scopes) || null
    scopes.pop()
    return ended
  }
  // One statement in a scope of its own
  function within (tree, scopes) {
    scopes.push(new Map())
    const ended = step(tree, scopes)
    scopes.pop()
    return ended
  }

  function step (tree, scopes) {
    switch (tree.kind) {
      case 'block': return run(tree.body, scopes)
      case 'declare': return declare(tree, scopes)
      case 'do': return void value(tree.tree, scopes)
      case 'if': {
        const taken = value(tree.test, scopes) ? tree.yes : tree.no
        return taken ? within(taken, scopes) : null
      }
      case 'for': {
        scopes.push(new Map())
        if (tree.first) step(tree.first, scopes)
        let left = null
        // A loop that does not end is a text misread: the scene's loops are short and bounded
        for (let turns = 0; tree.test === null || value(tree.test, scopes); turns++) {
          if (turns > 100000) throw new Error('a loop of the text ran a hundred thousand times')
          const ended = within(tree.body, scopes)
          if (ended === 'break') break
          if (ended && ended !== 'continue') {
            left = ended
            break
          }
          if (tree.each) value(tree.each, scopes)
        }
        scopes.pop()
        return left
      }
      case 'return': return { returned: tree.value ? kept(value(tree.value, scopes)) : null }
      case 'break': return 'break'
      case 'continue': return 'continue'
      case 'discard': return { returned: null }
      default: throw new Error(`the reader does not run "${tree.kind}"`)
    }
  }

  // The globals in the text's order: a constant by its value, a uniform by what was handed over, or zeros
  // (a sampler by its table, or none)
  const top = new Map()
  const declaredUniforms = new Map()
  const hand = (name, given) => {
    const { type, count } = declaredUniforms.get(name)
    if (SAMPLERS.has(type)) return top.set(name, { value: given ?? null })
    // as many numbers as the uniform holds, or none: a card refuses a vec3 handed four (WebGL's uniform3fv
    // sets nothing and leaves it 0), where a slice would quietly take the first three
    const wants = (SIZES[type] ?? 1) * Math.max(count, 1)
    if (given !== undefined && typeof given !== 'number' && given.length !== wants) {
      throw new Error(`the uniform ${name}, a ${type}${count > 0 ? `[${count}]` : ''}, takes ${wants} numbers and was handed ${given.length}`)
    }
    const one = at => (given === undefined ? empty(type) : SIZES[type] ? Float64Array.from(given.slice(at, at + SIZES[type]), round) : round(given[at] ?? given))
    top.set(name, { value: count > 0 ? Array.from({ length: count }, (_, i) => one(i * (SIZES[type] ?? 1))) : one(0) })
  }
  for (const tree of globals) {
    if (!tree.uniform) {
      declare(tree, [top])
      continue
    }
    for (const { name, size } of tree.names) {
      declaredUniforms.set(name, { type: tree.type, count: size === undefined || size === null ? 0 : plain(value(size, [top])) })
      hand(name, uniforms[name])
    }
  }

  const read = new Map()
  return function evaluate (inputs, lines, gives, handed = {}) {
    for (const [name, given] of Object.entries(handed)) {
      if (!declaredUniforms.has(name)) throw new Error(`the text declares no uniform ${name}`)
      hand(name, given)
    }
    const key = `${lines}\n${gives.join('\n')}`
    if (!read.has(key)) {
      const body = []
      const statements = parser(tokens(lines, macros))
      while (!statements.done()) body.push(statements.statement())
      read.set(key, { body, gives: gives.map(one => parser(tokens(one, macros)).expression()) })
    }
    const { body, gives: trees } = read.get(key)
    const scope = new Map(Object.entries(inputs).map(([name, number]) => [name, { value: round(number) }]))
    const scopes = [top, scope]
    for (const tree of body) step(tree, scopes)
    return trees.map(tree => {
      const given = value(tree, scopes)
      if (typeof given !== 'number') throw new Error('a mirror reads floats back, and one of its expressions is none')
      return given
    })
  }
}
