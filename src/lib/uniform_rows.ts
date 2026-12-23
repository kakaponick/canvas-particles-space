// A packed uniform is a vector whose components are numbers of their own (a radius, a share, a rate),
// packed because a card keeps a whole vec4 for each uniform. Each is a row of a table: its name and its
// components' names, in the order they are packed. The row writes both ends of the uniform:
//
// - the shader's: declareRows gives the declaration and a name for each component, u_<row>_<part>, so the
//   GLSL reads u_ringLine_floor and never u_ringLine.x;
// - the sender's: a uniform made from the row (rowUniforms in gl_uniforms.ts) is sent by put2, put3 or
//   put4, each value after the name of its component, which tsc checks against the row in order; one sent
//   as an array of floats (the step's u_ride) is filled the same way by fill4.
//
// So a component renamed, moved or taken out stops the build at every place that reads or sends it.
//
// A row is as long as its vector. '' is a component nothing reads, sent as 0. Components that are one true
// vector (a point, a direction, a colour) share a name and end in their letter: 'centre.x', 'centre.y'
// make u_<row>_centre, a vec2, and 'tint.r', 'tint.g', 'tint.b' a vec3. A uniform that is one vector
// throughout (a place, a colour) is no row: it is declared as it is and sent whole.
//
// The names are #defines, which the driver's preprocessor puts back before it compiles: a shader given
// names compiles to what it was with letters (docs/frame_cost.md, "Names for the packed uniforms").

type Part = string
export type UniformParts = readonly [Part, Part] | readonly [Part, Part, Part] | readonly [Part, Part, Part, Part]
export type UniformRows = Readonly<Record<string, UniformParts>>

const LETTERS = 'xyzw'
const MEMBERS = ['xyzw', 'rgba']

// The GLSL of settings a program reads as they are, a float each, u_<key>
export function declareSent (keys: readonly string[]): string {
  return keys.map(key => `  uniform float u_${key};`).join('\n')
}

// The GLSL of a table: every row's declaration, then the names of its components
export function declareRows (rows: UniformRows): string {
  const lines: string[] = []
  for (const [name, parts] of Object.entries(rows)) {
    lines.push(`  uniform vec${parts.length} u_${name};`)
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]
      if (part === '') continue
      const dot = part.indexOf('.')
      if (dot < 0) {
        lines.push(`#define u_${name}_${part} u_${name}.${LETTERS[i]}`)
        continue
      }
      // A vector's members stand side by side, lettered from its first; the vector is named at the first
      const vector = part.slice(0, dot + 1)
      if (i > 0 && parts[i - 1].startsWith(vector)) continue
      let end = i
      while (end + 1 < parts.length && parts[end + 1].startsWith(vector)) end++
      const letters = parts.slice(i, end + 1).map(member => member.slice(dot + 1)).join('')
      if (end === i || !MEMBERS.some(family => family.startsWith(letters))) {
        throw new Error(`u_${name}: the members of "${vector.slice(0, -1)}" are lettered ${letters}`)
      }
      lines.push(`#define u_${name}_${vector.slice(0, -1)} u_${name}.${LETTERS.slice(i, end + 1)}`)
    }
  }
  return lines.join('\n')
}

// A program's text with numbers it is always sent written into it, each a component of a row (u_side_on) or a float of
// its own, so the compiler leaves out what they shut: a variant of the text for the draws they never move in
export function heldText (text: string, held: Readonly<Record<string, number>>): string {
  let out = text
  for (const [name, value] of Object.entries(held)) {
    const row = new RegExp(`#define ${name} .*`)
    const alone = new RegExp(`uniform float ${name};`)
    if (!row.test(out) && !alone.test(out)) throw new Error(`${name} is no number this text is sent`)
    out = out.replace(row, `#define ${name} ${value.toFixed(1)}`).replace(alone, `const float ${name} = ${value.toFixed(1)};`)
  }
  return out
}
