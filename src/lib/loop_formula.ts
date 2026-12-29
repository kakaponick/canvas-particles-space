// The formula of a loop (knob_loops.ts): a line of arithmetic that says where a slider stands at each share of its round, such as
// "from + 40 * sin(turn) + noise(9)". It is read here into functions and never handed to JavaScript, since the text comes
// with a preset, a link or a view someone else wrote. A frame asks for its value, so what is read allocates nothing as it runs

/** The value at a share of the round, 0 to 1, for a slider whose own value is `from` */
export type Formula = (u: number, from: number) => number

/** The longest a formula may be, in letters: what holds a path of some forty places */
export const FORMULA_LONGEST = 400

const TURN = 2 * Math.PI
const NAMES: Record<string, Formula> = {
  u: u => u,
  from: (_, from) => from,
  turn: u => TURN * u,
  pi: () => Math.PI
}

const smooth = (share: number) => {
  const along = Math.min(Math.max(share, 0), 1)
  return along * along * (3 - 2 * along)
}

// A number from -1 to 1 for a place and a seed, the same on every machine: whole numbers alone go into it
function chance (place: number, seed: number) {
  let mixed = Math.imul(place + 1, 374761393) ^ Math.imul(Math.round(seed) + 1, 668265263)
  mixed = Math.imul(mixed ^ mixed >>> 13, 1274126177)
  return ((mixed ^ mixed >>> 16) >>> 0) / 0xffffffff * 2 - 1
}

interface Word {
  // How many numbers it takes, and what to say of a wrong count
  least: number
  most: number
  takes: string
  even?: boolean
  make: (given: readonly Formula[]) => Formula
}

const one = (work: (value: number) => number): Word => ({ least: 1, most: 1, takes: 'one number', make: ([a]) => (u, from) => work(a(u, from)) })
const many = (work: (a: number, b: number) => number): Word => ({
  least: 2,
  most: Infinity,
  takes: 'two numbers or more',
  make: given => (u, from) => {
    let value = given[0](u, from)
    for (let index = 1; index < given.length; index++) value = work(value, given[index](u, from))
    return value
  }
})

const WORDS: Record<string, Word> = {
  sin: one(Math.sin),
  cos: one(Math.cos),
  abs: one(Math.abs),
  sign: one(Math.sign),
  sqrt: one(Math.sqrt),
  exp: one(Math.exp),
  floor: one(Math.floor),
  round: one(Math.round),
  // At rest at 0 and at 1, and between them the way a swing goes
  ease: one(smooth),
  min: many(Math.min),
  max: many(Math.max),
  clamp: { least: 3, most: 3, takes: 'a value and its two ends', make: ([value, low, high]) => (u, from) => Math.min(Math.max(value(u, from), low(u, from)), high(u, from)) },
  mix: {
    least: 3,
    most: 3,
    takes: 'two ends and a share',
    make: ([a, b, share]) => (u, from) => {
      const start = a(u, from)
      return start + (b(u, from) - start) * share(u, from)
    }
  },
  // A hand's tremble: so many bumps in a round, the last of them running into the first
  noise: {
    least: 1,
    most: 2,
    takes: 'how many bumps a round has, and a seed',
    make: ([bumps, seed]) => (u, from) => {
      const count = Math.max(1, Math.round(bumps(u, from)))
      const draw = seed ? seed(u, from) : 0
      const place = (u - Math.floor(u)) * count
      const cell = Math.floor(place)
      const here = chance(cell % count, draw)
      return here + (chance((cell + 1) % count, draw) - here) * smooth(place - cell)
    }
  },
  // Through the values at even times and on to the first again, with no corner at any (a closed Catmull-Rom curve)
  path: {
    least: 2,
    most: Infinity,
    takes: 'two values or more',
    make: given => (u, from) => {
      const count = given.length
      const place = (u - Math.floor(u)) * count
      const cell = Math.min(Math.floor(place), count - 1)
      const along = place - cell
      const before = given[(cell + count - 1) % count](u, from)
      const here = given[cell](u, from)
      const next = given[(cell + 1) % count](u, from)
      const after = given[(cell + 2) % count](u, from)
      return here + along / 2 * (next - before + along * (2 * before - 5 * here + 4 * next - after + along * (3 * (here - next) + after - before)))
    }
  },
  // Each value at its share of the round, at rest there and eased between two; the first before it, the last after it
  keys: {
    least: 4,
    most: Infinity,
    takes: 'pairs of a share of the round and a value there, two pairs or more',
    even: true,
    make: given => (u, from) => {
      let begins = given[0](u, from)
      if (u <= begins) return given[1](u, from)
      for (let index = 2; index < given.length; index += 2) {
        const ends = given[index](u, from)
        if (u < ends) {
          const left = given[index - 1](u, from)
          return left + (given[index + 1](u, from) - left) * smooth((u - begins) / (ends - begins))
        }
        begins = ends
      }
      return given[given.length - 1](u, from)
    }
  }
}

/** What a formula is made of, in a line for a mistake's message */
export const FORMULA_WORDS = `${Object.keys(NAMES).join(', ')}, ${Object.keys(WORDS).map(word => `${word}()`).join(', ')}`

const TOKEN = /\s*(?:(\d+\.?\d*(?:e[+-]?\d+)?|\.\d+(?:e[+-]?\d+)?)|([a-z]\w*)|(\*\*|<=|>=|[-+*/%^(),?:<>]))/iy

interface Token {
  kind: 'number' | 'name' | 'sign' | 'end'
  text: string
  at: number
}

function cut (text: string): Token[] {
  const tokens: Token[] = []
  let at = 0
  while (text.slice(at).trim() !== '') {
    TOKEN.lastIndex = at
    const found = TOKEN.exec(text)
    if (!found) {
      const stray = at + text.slice(at).search(/\S/)
      throw new Error(`"${text[stray]}" at letter ${stray + 1} is no part of a formula`)
    }
    const [whole, number, name, sign] = found
    const word = number ?? name ?? sign
    tokens.push({ kind: number !== undefined ? 'number' : name !== undefined ? 'name' : 'sign', text: word, at: at + whole.length - word.length })
    at = TOKEN.lastIndex
  }
  return [...tokens, { kind: 'end', text: 'the end', at: text.length }]
}

/** Reads a formula; throws what is wrong with it, and where */
export function readFormula (text: string): Formula {
  if (text.trim() === '') throw new Error('it is empty; "from + 40 * sin(turn)" sways by 40 either way')
  if (text.length > FORMULA_LONGEST) throw new Error(`it has ${text.length} letters, and may have ${FORMULA_LONGEST}`)
  const tokens = cut(text)
  let next = 0
  const lost = (wanted: string): never => {
    const { kind, text: found, at } = tokens[next]
    throw new Error(`${wanted} was expected ${kind === 'end' ? 'at its end' : `at letter ${at + 1}, where "${found}" stands`}`)
  }
  const takes = (sign: string) => {
    if (tokens[next].kind !== 'sign' || tokens[next].text !== sign) return false
    next++
    return true
  }
  const need = (sign: string) => { if (!takes(sign)) lost(`"${sign}"`) }

  const choice = (): Formula => {
    const asked = compared()
    if (!takes('?')) return asked
    const yes = choice()
    need(':')
    const no = choice()
    return (u, from) => asked(u, from) !== 0 ? yes(u, from) : no(u, from)
  }
  const compared = (): Formula => {
    const a = sum()
    const under = takes('<')
    const least = !under && takes('<=')
    const over = !under && !least && takes('>')
    if (!under && !least && !over && !takes('>=')) return a
    const b = sum()
    if (under) return (u, from) => a(u, from) < b(u, from) ? 1 : 0
    if (least) return (u, from) => a(u, from) <= b(u, from) ? 1 : 0
    if (over) return (u, from) => a(u, from) > b(u, from) ? 1 : 0
    return (u, from) => a(u, from) >= b(u, from) ? 1 : 0
  }
  const sum = (): Formula => {
    let value = product()
    for (;;) {
      const a = value
      if (takes('+')) {
        const b = product()
        value = (u, from) => a(u, from) + b(u, from)
      } else if (takes('-')) {
        const b = product()
        value = (u, from) => a(u, from) - b(u, from)
      } else return value
    }
  }
  const product = (): Formula => {
    let value = signed()
    for (;;) {
      const a = value
      if (takes('*')) {
        const b = signed()
        value = (u, from) => a(u, from) * b(u, from)
      } else if (takes('/')) {
        const b = signed()
        value = (u, from) => a(u, from) / b(u, from)
      } else if (takes('%')) {
        // What is left over, never below 0 for a whole above it: a round within a round
        const b = signed()
        value = (u, from) => {
          const whole = b(u, from)
          const given = a(u, from)
          return given - whole * Math.floor(given / whole)
        }
      } else return value
    }
  }
  const signed = (): Formula => {
    if (takes('-')) {
      const value = signed()
      return (u, from) => -value(u, from)
    }
    return takes('+') ? signed() : power()
  }
  const power = (): Formula => {
    const base = atom()
    if (!takes('^') && !takes('**')) return base
    const raised = signed()
    return (u, from) => base(u, from) ** raised(u, from)
  }
  const atom = (): Formula => {
    const token = tokens[next]
    if (takes('(')) {
      const inner = choice()
      need(')')
      return inner
    }
    if (token.kind === 'number') {
      next++
      const value = Number(token.text)
      return () => value
    }
    if (token.kind !== 'name') return lost('A number, a name or "("')
    next++
    const name = token.text
    if (Object.prototype.hasOwnProperty.call(NAMES, name)) return NAMES[name]
    if (!Object.prototype.hasOwnProperty.call(WORDS, name)) throw new Error(`it knows no "${name}"; it has ${FORMULA_WORDS}`)
    const word = WORDS[name]
    need('(')
    const given = [choice()]
    while (takes(',')) given.push(choice())
    need(')')
    if (given.length < word.least || given.length > word.most || (word.even && given.length % 2 !== 0)) throw new Error(`${name}() takes ${word.takes}, and has ${given.length}`)
    return word.make(given)
  }

  const formula = choice()
  if (tokens[next].kind !== 'end') lost('A sign such as "+"')
  return formula
}

// A frame asks for its loops' formulas by their text; the few read last are kept
const KEPT = 64
const read = new Map<string, Formula>()

/** The function of a formula already found right (readFormula); throws for one that is not */
export function formulaOf (text: string): Formula {
  const kept = read.get(text)
  if (kept) return kept
  const formula = readFormula(text)
  if (read.size >= KEPT) read.clear()
  read.set(text, formula)
  return formula
}
