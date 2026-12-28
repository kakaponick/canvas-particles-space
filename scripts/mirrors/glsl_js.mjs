// GLSL as JavaScript: the trees glsl_run.mjs parses, written out as one JavaScript function a run, which Node compiles
// to machine code. Compiled, not walked: a walk looking each name up in a Map and making an object of each vector took
// a sixth of a fresh `pnpm test` in the mirrors' rows, and most of echo.mjs.
// - Every value has the type GLSL gives it, told as the text is written out, so a sum of an int and a float, a float
//   handed to an int and a name nothing declares stop the run by name, as the driver would refuse them.
// - A vector is its parts, a JavaScript number each, never an object; an array is a Float64Array of its parts one after
//   another. The text's top level stands in the reader's stores: G its numbers, A its arrays, T the tables its samplers
//   read, R what a function hands back beside its first number.
// - The arithmetic keeps the text's order: each operation is rounded where `single` rounds, a sum of products from its
//   first part on, a call's arguments before the call and its `out`s after it. What cannot be written out (a struct, a
//   function neither the text nor the reader has) throws where it stands and only when reached: a whole program's main
//   runs with the effects it leaves off unread.

class Unread extends Error {}

const TYPES = { void: null }
for (const [base, prefix] of [['float', 'vec'], ['int', 'ivec'], ['uint', 'uvec']]) {
  TYPES[base] = { base, n: 1 }
  for (const n of [2, 3, 4]) TYPES[`${prefix}${n}`] = { base, n }
}
TYPES.bool = { base: 'bool', n: 1 }
for (const name of ['sampler2D', 'sampler3D', 'samplerCube']) TYPES[name] = { base: 'sampler', n: 1 }
TYPES.usampler2D = { base: 'sampler', n: 1, words: true }
TYPES.usampler2DArray = TYPES.usampler2D

const FLOAT = TYPES.float
const INT = TYPES.int
const BOOL = TYPES.bool
const of = (base, n) => ({ base, n })
const named = ({ base, n, count }) => `${n === 1 ? base : `${{ float: 'vec', int: 'ivec', uint: 'uvec' }[base]}${n}`}${count === undefined ? '' : `[${count}]`}`

const PLACES = { x: 0, y: 1, z: 2, w: 3, r: 0, g: 1, b: 2, a: 3, s: 0, t: 1, p: 2, q: 3 }
const COMPARES = { '==': '===', '!=': '!==', '<': '<', '>': '>', '<=': '<=', '>=': '>=' }
const BITWISE = new Set(['|', '^', '&', '<<', '>>'])
// Operators on two uints, wrapped at 32 bits
const WHOLE = {
  '+': (a, b) => `(${a} + ${b}) >>> 0`, '-': (a, b) => `(${a} - ${b}) >>> 0`, '*': (a, b) => `Math.imul(${a}, ${b}) >>> 0`,
  '/': (a, b) => `Math.trunc(${a} / ${b}) >>> 0`, '%': (a, b) => `(${a} % ${b}) >>> 0`, '^': (a, b) => `(${a} ^ ${b}) >>> 0`,
  '&': (a, b) => `(${a} & ${b}) >>> 0`, '|': (a, b) => `(${a} | ${b}) >>> 0`, '<<': (a, b) => `(${a} << ${b}) >>> 0`, '>>': (a, b) => `${a} >>> ${b}`
}

// A number as JavaScript reads it back, bit for bit
const literal = value => (typeof value === 'boolean' ? String(value) : Object.is(value, -0) ? '(-0)' : value < 0 ? `(${value})` : String(value))

/**
 * A run written out: `body` (statements) and `gives` (expressions) of the lines a law runs, over `inputs` ([name,
 * whether it is a bool]), with every function of `functions` they reach; `top` the names of the text's top level, as
 * topOf lays them. Returns the text of a function of (G, A, T, R, H) that gives the run, a function of the inputs'
 * numbers. `single` rounds every result to a 32-bit float; H holds the reader's own functions (its sines, its tables).
 */
export function written ({ functions, top, body, gives, inputs, single, init = null }) {
  const round = single ? js => `Math.fround(${js})` : js => js
  let lines = []
  let made = 0
  const fresh = word => `${word}$${++made}`
  const emit = line => { lines.push(line) }
  const temp = js => {
    const name = fresh('t')
    emit(`const ${name} = ${js};`)
    return name
  }
  // What `act` writes, as a block of its own
  const apart = act => {
    const outer = lines
    lines = []
    try {
      const value = act()
      return { value, lines }
    } finally {
      lines = outer
    }
  }
  const refuse = why => { throw new Unread(why) }
  // `act` as a block in which what cannot be written out throws where it is reached
  const guarded = act => {
    const outer = lines
    lines = []
    let done = null
    try {
      done = { value: act() }
    } catch (error) {
      if (!(error instanceof Error)) throw error
      lines = [`throw new Error(${JSON.stringify(error.message)});`]
    }
    const block = { ...done, lines, failed: done === null }
    lines = outer
    return block
  }

  // --- Values: { type, at: its parts as JavaScript }, or { type, ref } for an array and a sampler. `loose` parts name
  // variables, which what runs before they are read may write
  const value = (type, at, loose = false) => ({ type, at, loose })
  const pinned = one => (one.loose && one.at ? value(one.type, one.at.map(part => temp(part))) : one)
  const isFloat = one => one.type.base === 'float' && one.type.count === undefined
  const sized = (type, n) => (type.n === n ? type : of(type.base, n))

  const same = (given, type, what) => {
    if (given.type.base !== type.base || given.type.n !== type.n || given.type.count !== type.count) refuse(`${what} is ${/^[aeiou]/.test(named(type)) ? 'an' : 'a'} ${named(type)} and is given ${named(given.type)}`)
    return given
  }

  // Whether working a tree out may write a variable
  const writes = tree => {
    if (tree === null || typeof tree !== 'object') return false
    if (tree.kind === 'assign' || tree.kind === 'step') return true
    if (tree.kind === 'call' && functions.has(`${tree.name}/${tree.args.length}`)) return true
    return ['of', 'index', 'left', 'right', 'test', 'yes', 'no'].some(key => writes(tree[key])) || (tree.args ?? tree.parts ?? []).some(writes)
  }
  // Trees worked out in their order, each as it stood when it was
  const inOrder = (trees, scopes) => trees.map((tree, i) => {
    const one = expression(tree, scopes)
    return trees.slice(i + 1).some(writes) ? pinned(one) : one
  })

  const find = (scopes, name) => {
    for (let i = scopes.length - 1; i >= 0; i--) {
      const held = scopes[i].get(name)
      if (held !== undefined) return held
    }
    return refuse(`the text names "${name}", which nothing it holds declares`)
  }
  const parts = name => {
    const at = [...name].map(letter => PLACES[letter])
    if (at.some(place => place === undefined) || at.length > 4) refuse(`the reader does not read ".${name}"`)
    return at
  }
  const stored = (type, cell) => (type.base === 'bool' && /\]$/.test(cell) ? `(${cell} !== 0)` : cell)

  // A whole number the text says before it runs: an array's size
  const wholeOf = (tree, scopes) => {
    if (tree.kind === 'number') return Number(tree.value.value ?? tree.value)
    if (tree.kind === 'name') {
      const { fixed } = find(scopes, tree.name)
      if (fixed) return fixed[0]
    }
    if (tree.kind === 'binary') {
      const [a, b] = [wholeOf(tree.left, scopes), wholeOf(tree.right, scopes)]
      if (tree.mark === '+') return a + b
      if (tree.mark === '-') return a - b
      if (tree.mark === '*') return a * b
      if (tree.mark === '/') return Math.trunc(a / b)
    }
    return refuse('the reader takes an array\'s size from whole constants alone')
  }

  // --- Places: { type, cells } or { type, ref }; `among` the cells an index picks one of as the text runs
  function place (tree, scopes) {
    if (tree.kind === 'name') {
      const held = find(scopes, tree.name)
      if (held.fixed || held.uniform) refuse(`the text writes to "${tree.name}", which is no variable`)
      return held
    }
    if (tree.kind === 'part') {
      const whole = place(tree.of, scopes)
      const at = parts(tree.name)
      if (!whole.cells || whole.type.n === 1 || at.some(i => i >= whole.type.n)) refuse(`the text writes ".${tree.name}" of ${named(whole.type)}`)
      return { type: of(whole.type.base, at.length), cells: at.map(i => whole.cells[i]) }
    }
    if (tree.kind === 'index') {
      const whole = place(tree.of, scopes)
      return element(whole, expression(tree.index, scopes))
    }
    return refuse('the text writes to what is no variable')
  }
  // The place `index` of an array, or of a vector's cells
  function element (whole, index) {
    if (index.type.n !== 1 || (index.type.base !== 'int' && index.type.base !== 'uint')) refuse(`the text reads a place by ${named(index.type)}`)
    const [k] = index.at
    const known = /^\d+$/.test(k) ? Number(k) : null
    if (whole.type.count !== undefined) {
      const { base, n } = whole.type
      if (known !== null) return { type: of(base, n), cells: Array.from({ length: n }, (_, i) => `${whole.ref}[${known * n + i}]`) }
      const from = temp(n === 1 ? k : `${k} * ${n}`)
      return { type: of(base, n), cells: Array.from({ length: n }, (_, i) => `${whole.ref}[${i === 0 ? from : `${from} + ${i}`}]`) }
    }
    const cells = whole.cells ?? whole.at
    if (whole.type.n === 1) refuse(`the text reads a place of ${named(whole.type)}`)
    if (known !== null) return known < whole.type.n ? { type: of(whole.type.base, 1), cells: [cells[known]] } : refuse(`the text reads place ${known} of ${named(whole.type)}`)
    return { type: of(whole.type.base, 1), among: cells, k: temp(k) }
  }
  const held = at => {
    if (at.type.count !== undefined || at.type.base === 'sampler') return { type: at.type, ref: at.ref }
    if (at.fixed) return value(at.type, at.fixed.map(literal))
    if (at.among) return value(at.type, [temp(at.among.reduceRight((rest, cell, i) => `${at.k} === ${i} ? ${cell} : ${rest}`, 'undefined'))])
    // A cell of an array is read as it stands now; a variable by its name, as long as nothing writes it
    return value(at.type, at.cells.map(cell => stored(at.type, cell)), !at.uniform)
  }
  const put = (at, given) => {
    if (at.type.count !== undefined) return emit(`${at.ref}.set(${given.ref});`)
    if (at.among) return at.among.forEach((cell, i) => emit(`${i > 0 ? 'else ' : ''}if (${at.k} === ${i}) ${cell} = ${given.at[0]};`))
    at.cells.forEach((cell, i) => emit(`${cell} = ${given.at[i]};`))
  }

  // --- Arithmetic
  const spread = (a, b, op) => {
    const n = Math.max(a.type.n, b.type.n)
    if (a.type.n !== n && a.type.n !== 1 || b.type.n !== n && b.type.n !== 1) refuse(`a sum of ${named(a.type)} and ${named(b.type)}`)
    return Array.from({ length: n }, (_, i) => temp(op(a.at[a.type.n === 1 ? 0 : i], b.at[b.type.n === 1 ? 0 : i])))
  }
  // One built-in over a float or each part of a vector, and two over a pair of which either may be a float
  const each = (a, op) => {
    if (!isFloat(a)) refuse('a built-in function takes a float')
    return value(a.type, a.at.map(part => temp(round(op(part)))))
  }
  const both = (a, b, op) => {
    if (!isFloat(a) || !isFloat(b)) refuse('a built-in function takes a float')
    const at = spread(a, b, (x, y) => round(op(x, y)))
    return value(of('float', at.length), at)
  }
  const add = (a, b) => both(a, b, (x, y) => `${x} + ${y}`)
  const less = (a, b) => both(a, b, (x, y) => `${x} - ${y}`)
  const times = (a, b) => both(a, b, (x, y) => `${x} * ${y}`)
  const over = (a, b) => both(a, b, (x, y) => `${x} / ${y}`)
  const least = (a, b) => both(a, b, (x, y) => `Math.min(${x}, ${y})`)
  const most = (a, b) => both(a, b, (x, y) => `Math.max(${x}, ${y})`)
  const number = x => value(FLOAT, [literal(x)])
  const sumOf = (a, b) => {
    let total = '0'
    for (let i = 0; i < a.type.n; i++) total = temp(round(`${total} + ${round(`${a.at[i]} * ${b.at[i]}`)}`))
    return value(FLOAT, [total])
  }

  function arithmetic (mark, a, b) {
    const bases = [a.type.base, b.type.base]
    if (a.type.count !== undefined || b.type.count !== undefined || bases.includes('sampler')) refuse(`"${mark}" of an array or a sampler`)
    if (bases.includes('bool') || (bases.includes('float') && bases.some(base => base !== 'float'))) refuse(`"${mark}" between an int or a bool and a float: GLSL has no such sum`)
    if (bases.includes('uint')) {
      const at = spread(a, b, WHOLE[mark])
      return value(of('uint', at.length), at)
    }
    if (BITWISE.has(mark)) {
      if (bases[0] !== 'int') refuse(`"${mark}" of what is no int`)
      const at = spread(a, b, (x, y) => (mark === '>>' ? `${x} >> ${y}` : `(${x} ${mark} ${y}) | 0`))
      return value(of('int', at.length), at)
    }
    if (bases[0] === 'int') {
      const at = spread(a, b, (x, y) => (mark === '/' ? `Math.trunc(${x} / ${y})` : `${x} ${mark} ${y}`))
      return value(of('int', at.length), at)
    }
    return mark === '+' ? add(a, b) : mark === '-' ? less(a, b) : mark === '*' ? times(a, b) : mark === '/' ? over(a, b) : refuse(`"${mark}" of floats`)
  }

  // --- The built-in functions
  const EACH = {
    sin: x => `H.sin(${x})`, cos: x => `H.cos(${x})`, tan: x => `Math.tan(${x})`, asin: x => `H.asin(${x})`, acos: x => `H.acos(${x})`,
    sinh: x => `Math.sinh(${x})`, cosh: x => `Math.cosh(${x})`, tanh: x => `Math.tanh(${x})`, asinh: x => `Math.asinh(${x})`,
    sqrt: x => `Math.sqrt(${x})`, inversesqrt: x => `1 / ${round(`Math.sqrt(${x})`)}`,
    exp: x => `H.exp(${x})`, exp2: x => `2 ** ${x}`, log: x => `H.log(${x})`, log2: x => `H.log2(${x})`,
    abs: x => `Math.abs(${x})`, sign: x => `Math.sign(${x})`, floor: x => `Math.floor(${x})`, ceil: x => `Math.ceil(${x})`, fract: x => `${x} - Math.floor(${x})`,
    radians: x => `${x} * Math.PI / 180`, degrees: x => `${x} * 180 / Math.PI`,
    // A pixel run alone has none beside it to take a step to
    dFdx: () => '0', dFdy: () => '0'
  }
  const lengthOf = a => (a.type.n > 1 ? value(FLOAT, [temp(round(`Math.sqrt(${sumOf(a, a).at[0]})`))]) : each(a, x => `Math.abs(${x})`))
  const clamp = (x, low, high) => least(most(x, low), high)
  const read = (call, type) => {
    emit(call)
    return value(type, [0, 1, 2, 3].map(i => temp(`R[${i}]`)))
  }
  const whole = (given, size) => (given.type.base === 'float' && given.type.n >= size ? given.at : refuse('a table is read at a place of floats'))
  const sampled = (given, at) => {
    const place = [...whole(at, 2), '0'].slice(0, 3)
    return read(`H.sample(${given.ref}, ${place.join(', ')});`, of('float', 4))
  }
  const BUILT = {
    atan: (y, x) => {
      if (x === undefined) return each(y, a => `H.atan(${a})`)
      if (!isFloat(y) || !isFloat(x) || y.type.n !== 1 || x.type.n !== 1) refuse('atan takes a float')
      return value(FLOAT, [temp(round(`H.atan2(${y.at[0]}, ${x.at[0]})`))])
    },
    pow: (a, b) => both(a, b, (x, y) => `Math.pow(${x}, ${y})`),
    min: least,
    max: most,
    mod: (a, b) => both(a, b, (x, y) => `${x} - ${y} * Math.floor(${x} / ${y})`),
    step: (edge, x) => both(edge, x, (e, v) => `${v} < ${e} ? 0 : 1`),
    clamp,
    mix: (a, b, share) => {
      const first = times(a, less(number(1), share))
      return add(first, times(b, share))
    },
    smoothstep: (low, high, x) => {
      const above = less(x, low)
      return each(clamp(over(above, less(high, low)), number(0), number(1)), t => `${t} * ${t} * (3 - 2 * ${t})`)
    },
    dot: (a, b) => {
      if (!isFloat(a) || !isFloat(b) || a.type.n !== b.type.n) refuse(`dot of ${named(a.type)} and ${named(b.type)}`)
      return a.type.n > 1 ? sumOf(a, b) : times(a, b)
    },
    length: lengthOf,
    distance: (a, b) => lengthOf(less(a, b)),
    normalize: a => over(a, lengthOf(a)),
    cross: (a, b) => {
      const [p, q] = [a.at, b.at]
      if (!isFloat(a) || !isFloat(b) || p.length !== 3 || q.length !== 3) refuse('cross takes two vec3')
      const part = (i, j) => temp(round(`${round(`${p[i]} * ${q[j]}`)} - ${round(`${p[j]} * ${q[i]}`)}`))
      return value(a.type, [part(1, 2), part(2, 0), part(0, 1)])
    },
    texture2D: sampled,
    texture: sampled,
    textureCube: (given, way) => read(`H.sampleCube(${given.ref}, ${whole(way, 3).slice(0, 3).join(', ')});`, of('float', 4)),
    texelFetch: (given, at, level) => {
      if (at.type.base !== 'int' || at.type.n > 3 || level.type.base !== 'int') refuse('the reader fetches a texel of a 2D table at an ivec2, or of an array of one layer at an ivec3')
      return read(`H.fetchTexel(${given.ref}, ${at.at.slice(0, 2).join(', ')}, ${level.at[0]});`, of(given.type.words ? 'uint' : 'float', 4))
    },
    floatBitsToUint: a => (isFloat(a) ? value(of('uint', a.type.n), a.at.map(part => temp(`H.toBits(${part})`))) : refuse('floatBitsToUint takes a float')),
    packHalf2x16: a => (isFloat(a) && a.type.n === 2 ? value(TYPES.uint, [temp(`H.toHalves(${a.at.join(', ')})`)]) : refuse('packHalf2x16 takes a vec2')),
    unpackHalf2x16: a => (a.type.base === 'uint' && a.type.n === 1 ? value(of('float', 2), [0, 16].map(from => temp(`H.fromHalf(${a.at[0]} >>> ${from})`))) : refuse('unpackHalf2x16 takes a uint')),
    uintBitsToFloat: a => (a.type.base === 'uint' ? value(of('float', a.type.n), a.at.map(word => temp(`H.fromBits(${word})`))) : refuse('uintBitsToFloat takes a uint')),
    float: a => (a.type.n === 1 && a.at ? value(FLOAT, [asFloat(a.type.base, a.at[0])], a.loose) : refuse('float() takes a float')),
    int: a => (a.type.n === 1 && a.at ? value(INT, [asInt(a.type.base, a.at[0])], a.loose) : refuse('int() takes a number')),
    uint: a => (a.type.n === 1 && a.at ? value(TYPES.uint, [asUint(a.type.base, a.at[0])], a.loose) : refuse('uint() takes a number')),
    bool: a => (a.type.n === 1 && a.at ? value(BOOL, [a.type.base === 'bool' ? a.at[0] : temp(`Boolean(${a.at[0]})`)]) : refuse('bool() takes a number'))
  }
  const asFloat = (base, x) => (base === 'bool' ? temp(`${x} ? 1 : 0`) : x)
  const asInt = (base, x) => (base === 'int' ? x : base === 'uint' ? temp(`${x} | 0`) : base === 'bool' ? temp(`${x} ? 1 : 0`) : temp(`Math.trunc(${x})`))
  const asUint = (base, x) => (base === 'uint' ? x : base === 'bool' ? temp(`${x} ? 1 : 0`) : temp(`Math.trunc(${x}) >>> 0`))
  const AS = { float: asFloat, int: asInt, uint: asUint }
  const vector = (name, type, given) => {
    const flat = given.flatMap(one => (one.at ? one.at.map(part => [one.type.base, part]) : refuse(`${name}() of an array`)))
    if (flat.length !== 1 && flat.length < type.n) refuse(`${name}() is given ${flat.length} numbers`)
    const kept = flat.length === 1 ? Array(type.n).fill(AS[type.base](...flat[0])) : flat.slice(0, type.n).map(([base, part]) => AS[type.base](base, part))
    return value(type, kept, given.some(one => one.loose))
  }

  // --- The text's own functions, each written out once
  const reached = new Map()
  const texts = []
  function reach (made) {
    if (reached.has(made)) return reached.get(made)
    const name = fresh(`f_${made.name}`)
    const back = made.type === 'void' ? null : TYPES[made.type]
    if (back === undefined) refuse(`the reader does not read the type "${made.type}"`)
    const params = made.params.map(param => {
      const count = param.size === undefined ? undefined : wholeOf(param.size, [top])
      return { ...param, type: count === undefined ? TYPES[param.type] : { ...TYPES[param.type], count } }
    })
    const about = { name, back, params }
    reached.set(made, about)
    // What it hands back beside a lone number goes by R, its vector first and then its `out`s in their order
    let slot = back && back.n > 1 ? back.n : 0
    for (const param of params) {
      if (!param.out || param.type.count !== undefined) continue
      param.slot = slot
      slot += param.type.n
    }
    const own = new Map()
    const given = []
    for (const param of params) {
      if (param.type.count !== undefined || param.type.base === 'sampler') {
        const ref = fresh(param.name)
        given.push(ref)
        own.set(param.name, { type: param.type, ref })
      } else {
        const cells = Array.from({ length: param.type.n }, () => fresh(param.name))
        given.push(...cells)
        own.set(param.name, { type: param.type, cells })
      }
    }
    const outs = () => {
      for (const param of params) if (param.slot !== undefined) own.get(param.name).cells.forEach((cell, i) => emit(`R[${param.slot + i}] = ${cell};`))
    }
    const outer = ending
    ending = tree => {
      if (tree && back === null) refuse(`${made.name} gives nothing back`)
      let first = ''
      if (tree) {
        const one = same(pinned(expression(tree.tree, tree.scopes)), back, `what ${made.name} gives back`)
        if (back.n > 1) one.at.forEach((part, i) => emit(`R[${i}] = ${part};`))
        else first = ` ${one.at[0]}`
      }
      outs()
      emit(`return${first};`)
    }
    const block = guarded(() => {
      const scopes = [top, own, new Map()]
      for (const tree of made.body) statement(tree, scopes)
      outs()
    })
    ending = outer
    texts.push(`function ${name} (${given.join(', ')}) {\n${block.lines.join('\n')}\n}`)
    return about
  }
  let ending = () => refuse('a run\'s lines give nothing back')

  function call (tree, scopes) {
    const made = functions.get(`${tree.name}/${tree.args.length}`)
    if (!made) {
      const given = inOrder(tree.args, scopes)
      const type = TYPES[tree.name]
      if (type && type.n > 1) return vector(tree.name, type, given)
      if (EACH[tree.name]) return each(given[0], EACH[tree.name])
      if (!Object.hasOwn(BUILT, tree.name)) refuse(`the text calls "${tree.name}", which it does not hold and the reader does not have`)
      return BUILT[tree.name](...given)
    }
    const { name, back, params } = reach(made)
    const given = inOrder(tree.args, scopes)
    const copies = new Map()
    const handed = params.flatMap((param, i) => {
      const one = same(given[i], param.type, `${param.name} of ${tree.name}`)
      if (param.type.count === undefined) return one.at ?? [one.ref]
      const copy = temp(`${one.ref}.slice()`)
      copies.set(param, copy)
      return [copy]
    })
    const said = `${name}(${handed.join(', ')})`
    let result = null
    if (back && back.n === 1) result = value(back, [temp(said)])
    else emit(`${said};`)
    if (back && back.n > 1) result = value(back, Array.from({ length: back.n }, (_, i) => temp(`R[${i}]`)))
    // Every `out` is taken off R before a place among them is worked out, whose index may call again
    const taken = params.map(param => (param.slot === undefined ? null : value(param.type, Array.from({ length: param.type.n }, (_, i) => temp(stored(param.type, `R[${param.slot + i}]`))))))
    params.forEach((param, i) => {
      if (param.out) put(place(tree.args[i], scopes), taken[i] ?? { type: param.type, ref: copies.get(param) })
    })
    return result
  }

  function expression (tree, scopes) {
    switch (tree.kind) {
    case 'number': {
      if (typeof tree.value === 'number') return value(FLOAT, [literal(single ? Math.fround(tree.value) : tree.value)])
      if (typeof tree.value === 'boolean') return value(BOOL, [String(tree.value)])
      return value(tree.value.unsigned ? TYPES.uint : INT, [literal(tree.value.value)])
    }
    case 'name': return held(find(scopes, tree.name))
    case 'part': {
      const whole = expression(tree.of, scopes)
      const at = parts(tree.name)
      if (!whole.at || whole.type.n === 1 || at.some(i => i >= whole.type.n)) refuse(`the text reads ".${tree.name}" of ${named(whole.type)}`)
      return value(sized(whole.type, at.length), at.map(i => whole.at[i]), whole.loose)
    }
    case 'index': {
      const [whole, index] = inOrder([tree.of, tree.index], scopes)
      const one = held(element(whole, index))
      return whole.type.count === undefined ? { ...one, loose: whole.loose } : pinned({ ...one, loose: true })
    }
    case 'call': return call(tree, scopes) ?? refuse(`the text reads what ${tree.name} gives, which is nothing`)
    case 'array': {
      const type = TYPES[tree.type]
      const given = inOrder(tree.parts, scopes).map(one => same(one, type, 'a part of an array'))
      return { type: { ...type, count: given.length }, ref: temp(`Float64Array.of(${given.flatMap(one => one.at).join(', ')})`) }
    }
    case 'negative': {
      const one = expression(tree.of, scopes)
      if (!one.at || one.type.base === 'bool') refuse(`"-" of ${named(one.type)}`)
      return value(one.type, one.at.map(part => temp(one.type.base === 'uint' ? `(-${part}) >>> 0` : `-${part}`)))
    }
    case 'not': return value(BOOL, [temp(`!${same(expression(tree.of, scopes), BOOL, 'what "!" takes').at[0]}`)])
    case 'choice': return choice(tree, scopes)
    case 'binary': {
      if (tree.mark === '&&' || tree.mark === '||') {
        const first = same(expression(tree.left, scopes), BOOL, `what "${tree.mark}" takes`)
        const second = guarded(() => same(expression(tree.right, scopes), BOOL, `what "${tree.mark}" takes`))
        if (!second.failed && second.lines.length === 0) return value(BOOL, [temp(`${first.at[0]} ${tree.mark} ${second.value.at[0]}`)])
        const name = fresh('t')
        emit(`let ${name} = ${first.at[0]};`)
        emit(`if (${tree.mark === '&&' ? '' : '!'}${name}) {`)
        lines.push(...second.lines)
        if (!second.failed) emit(`${name} = ${second.value.at[0]};`)
        emit('}')
        return value(BOOL, [name])
      }
      const [a, b] = inOrder([tree.left, tree.right], scopes)
      if (!COMPARES[tree.mark]) return arithmetic(tree.mark, a, b)
      if (!a.at || !b.at || a.type.base !== b.type.base || a.type.n !== b.type.n) refuse(`"${tree.mark}" between ${named(a.type)} and ${named(b.type)}`)
      if (a.type.n > 1 && tree.mark !== '==' && tree.mark !== '!=') refuse(`"${tree.mark}" of two ${named(a.type)}`)
      return value(BOOL, [temp(a.at.map((part, i) => `${part} ${COMPARES[tree.mark]} ${b.at[i]}`).join(tree.mark === '!=' ? ' || ' : ' && '))])
    }
    case 'assign': {
      const to = place(tree.to, scopes)
      let next = expression(tree.value, scopes)
      if (tree.mark !== '=') next = arithmetic(tree.mark.slice(0, -1), held(to), next)
      same(next, to.type, 'what the text writes to')
      if (next.at && next.at.length > 1) next = pinned(next)
      put(to, next)
      return next
    }
    case 'step': {
      const to = place(tree.of, scopes)
      const was = pinned({ ...held(to), loose: true })
      if (to.type.n !== 1 || to.type.base === 'bool' || !was.at) refuse(`a step of ${named(to.type)}`)
      const next = value(to.type, [temp(to.type.base === 'float' ? round(`${was.at[0]} + ${tree.by}`) : to.type.base === 'uint' ? `(${was.at[0]} + ${tree.by}) >>> 0` : `${was.at[0]} + ${tree.by}`)])
      put(to, next)
      return tree.after ? was : next
    }
    default: return refuse(`the reader does not work out "${tree.kind}"`)
    }
  }

  function choice (tree, scopes) {
    const test = same(expression(tree.test, scopes), BOOL, 'what "?" asks')
    const [yes, no] = [tree.yes, tree.no].map(one => guarded(() => expression(one, scopes)))
    if (yes.failed && no.failed) refuse(JSON.parse(/\((.*)\)/.exec(yes.lines[0])[1]))
    const { type } = (yes.failed ? no : yes).value
    if (type.count !== undefined || type.base === 'sampler') refuse('a choice between arrays or samplers')
    if (!yes.failed && !no.failed) same(no.value, type, 'what stands after ":"')
    if (!yes.failed && !no.failed && yes.lines.length + no.lines.length === 0) {
      return value(type, yes.value.at.map((part, i) => temp(`${test.at[0]} ? ${part} : ${no.value.at[i]}`)))
    }
    const names = Array.from({ length: type.n }, () => fresh('t'))
    emit(`let ${names.map(name => `${name} = ${type.base === 'bool' ? 'false' : '0'}`).join(', ')};`)
    emit(`if (${test.at[0]}) {`)
    for (const [side, block] of [yes, no].entries()) {
      lines.push(...block.lines)
      if (!block.failed) block.value.at.forEach((part, i) => emit(`${names[i]} = ${part};`))
      emit(side === 0 ? '} else {' : '}')
    }
    return value(type, names)
  }

  function declare (tree, scopes) {
    const type = TYPES[tree.type]
    if (!type || type.base === 'sampler') refuse(`the reader does not read a variable of the type "${tree.type}"`)
    for (const { name, size, value: first } of tree.names) {
      const given = first ? expression(first, scopes) : null
      const count = size === undefined ? undefined : size === null ? given?.type.count : wholeOf(size, scopes)
      const its = count === undefined ? type : { ...type, count }
      if (given) same(given, its, name)
      if (count !== undefined) {
        const ref = fresh(name)
        emit(`const ${ref} = ${given ? `${given.ref}.slice()` : `new Float64Array(${count * type.n})`};`)
        scopes.at(-1).set(name, { type: its, ref })
        continue
      }
      const cells = Array.from({ length: type.n }, () => fresh(name))
      emit(`let ${cells.map((cell, i) => `${cell} = ${given ? given.at[i] : type.base === 'bool' ? 'false' : '0'}`).join(', ')};`)
      scopes.at(-1).set(name, { type, cells })
    }
  }

  // The loops a statement stands in, innermost last: what `break` and `continue` leave
  const loops = []
  const block = (trees, scopes) => {
    const inner = [...scopes, new Map()]
    for (const tree of trees) statement(tree, inner)
  }
  const branch = (tree, scopes) => {
    emit('{')
    block([tree], scopes)
    emit('}')
  }

  function statement (tree, scopes) {
    const done = guarded(() => state(tree, scopes))
    lines.push(...done.lines)
  }

  function state (tree, scopes) {
    switch (tree.kind) {
    case 'block': {
      emit('{')
      block(tree.body, scopes)
      return emit('}')
    }
    case 'declare': return declare(tree, scopes)
    case 'do': return tree.tree.kind === 'call' ? call(tree.tree, scopes) : expression(tree.tree, scopes)
    case 'if': {
      emit(`if (${same(expression(tree.test, scopes), BOOL, 'what "if" asks').at[0]})`)
      branch(tree.yes, scopes)
      if (!tree.no) return
      emit('else')
      return branch(tree.no, scopes)
    }
    case 'for': {
      const inner = [...scopes, new Map()]
      const loop = { ends: fresh('ends'), goes: fresh('goes') }
      const turns = fresh('turns')
      emit('{')
      if (tree.first) state(tree.first, inner)
      emit(`${loop.ends}: for (let ${turns} = 0; ; ${turns}++) {`)
      if (tree.test) emit(`if (!${same(expression(tree.test, inner), BOOL, 'what a loop asks').at[0]}) break;`)
      // A loop that does not end is a text misread: the scene's loops are short and bounded
      emit(`if (${turns} > 100000) throw new Error('a loop of the text ran a hundred thousand times');`)
      emit(`${loop.goes}: {`)
      loops.push(loop)
      block([tree.body], inner)
      loops.pop()
      emit('}')
      if (tree.each) expression(tree.each, inner)
      return emit('}\n}')
    }
    case 'return': return ending(tree.value ? { tree: tree.value, scopes } : null)
    case 'discard': return ending(null)
    case 'break': return emit(`break ${loops.at(-1).ends};`)
    case 'continue': return emit(`break ${loops.at(-1).goes};`)
    default: return refuse(`the reader does not run "${tree.kind}"`)
    }
  }

  const main = apart(() => {
    if (init) return init({ declare, expression, emit, same, put })
    const own = new Map()
    inputs.forEach(([name, bool], i) => {
      const cell = fresh(name)
      emit(`let ${cell} = I[${i}];`)
      own.set(name, { type: bool ? BOOL : FLOAT, cells: [cell] })
    })
    const scopes = [top, own]
    for (const tree of body) statement(tree, scopes)
    const back = gives.map(tree => {
      const one = expression(tree, scopes)
      if (!isFloat(one) || one.type.n !== 1) refuse('a mirror reads floats back, and one of its expressions is none')
      return pinned(one).at[0]
    })
    emit(`return [${back.join(', ')}];`)
  })
  return `'use strict';\n${texts.join('\n')}\nreturn function (I) {\n${main.lines.join('\n')}\n}`
}

/**
 * What a text's top level holds, laid in the stores: `top`, the names a run sees (a constant by its value, a uniform
 * and a variable by its cells of G, an array by its Float64Array in A, a sampler by its place in T), the stores, and
 * the uniforms by name. A constant's value is worked out here, in the text's order, by `compile` of what `written`
 * gives.
 */
export function topOf ({ functions, globals, single, compile }) {
  const top = new Map()
  const uniforms = new Map()
  const stores = { G: new Float64Array(globals.reduce((sum, tree) => sum + tree.names.length * (TYPES[tree.type]?.n ?? 1), 0)), A: [], T: [], R: new Float64Array(64) }
  let next = 0
  // The values waiting to be worked out: a constant's are known once they have been, which an array's size may ask
  let waiting = []
  const settle = () => {
    if (waiting.length === 0) return
    const mine = waiting
    waiting = []
    const text = written({
      functions, top, single, inputs: [], init: ({ expression, same, put }) => {
        for (const { name, held, first } of mine) put(held, same(expression(first, [top]), held.type, name))
      }
    })
    compile(text, stores)([])
    for (const { held, constant } of mine) {
      if (constant && held.cells) held.fixed = held.cells.map(cell => stores.G[Number(/\d+/.exec(cell)[0])]).map(one => (held.type.base === 'bool' ? one !== 0 : one))
    }
  }
  const sizeOf = tree => {
    settle()
    const names = new Map([...top].filter(([, held]) => held.fixed))
    const wholeOf = one => {
      if (one.kind === 'number') return Number(one.value.value ?? one.value)
      if (one.kind === 'name' && names.has(one.name)) return names.get(one.name).fixed[0]
      if (one.kind === 'binary') {
        const [a, b] = [wholeOf(one.left), wholeOf(one.right)]
        return one.mark === '+' ? a + b : one.mark === '-' ? a - b : one.mark === '*' ? a * b : Math.trunc(a / b)
      }
      throw new Error('the reader takes an array\'s size from whole constants alone')
    }
    return wholeOf(tree)
  }
  for (const tree of globals) {
    const type = TYPES[tree.type]
    for (const { name, size, value: first } of tree.names) {
      const count = size === undefined ? undefined : size === null ? first.parts.length : sizeOf(size)
      let held
      if (type.base === 'sampler') {
        held = { type, ref: `T[${stores.T.length}]`, uniform: true }
        stores.T.push(null)
      } else if (count !== undefined) {
        held = { type: { ...type, count }, ref: `A[${stores.A.length}]`, uniform: tree.uniform }
        stores.A.push(new Float64Array(count * type.n))
      } else {
        held = { type, cells: Array.from({ length: type.n }, () => `G[${next++}]`), uniform: tree.uniform }
      }
      top.set(name, held)
      if (tree.uniform) uniforms.set(name, held)
      else if (first) waiting.push({ name, held, first, constant: tree.constant })
    }
  }
  settle()
  return { top, uniforms, stores }
}
