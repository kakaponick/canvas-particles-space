// A program's uniforms as the main thread holds and sends them: each looked up once, and sent only when its
// value changed since it was last sent. A plain uniform (a number, or a vector that is one thing: a place,
// a colour) goes through setUniform1f to setUniform4f; a packed one, made from its row of a table
// (uniform_rows.ts, whose rows write the shader's end), through put2 to put4, which ask for its components'
// names. The renderer's programs and the two the sheet's modules build (photon_program.ts,
// marks_program.ts) send theirs here.

import type { UniformParts, UniformRows } from './uniform_rows'

// A uniform and the value it was last sent, which the setters compare
export interface SentUniform {
  location: WebGLUniformLocation | null
  x: number
  y: number
  z: number
  w: number
}

// A plain uniform: a number, or a vector that is one thing (a place, a colour). A packed one, which has
// parts, is not one of these, so tsc refuses it to the plain setters: it is sent by put2, put3 or put4
export interface CachedUniform extends SentUniform {
  parts?: undefined
}

export function getUniform (gl: WebGL2RenderingContext, program: WebGLProgram, name: string): CachedUniform {
  return { location: gl.getUniformLocation(program, name), x: NaN, y: NaN, z: NaN, w: NaN }
}

// A uniform goes to the card only when its value has changed since it was last sent. send2f to send4f do
// it for any uniform; the page's code calls them through setUniform2f to setUniform4f for a plain uniform
// and through put2 to put4 for a packed one, which ask for its components' names
export function setUniform1f (gl: WebGL2RenderingContext, uniform: CachedUniform, x: number) {
  if (uniform.x === x) return
  uniform.x = x
  gl.uniform1f(uniform.location, x)
}

function send2f (gl: WebGL2RenderingContext, uniform: SentUniform, x: number, y: number) {
  if (uniform.x === x && uniform.y === y) return
  uniform.x = x
  uniform.y = y
  gl.uniform2f(uniform.location, x, y)
}

function send3f (gl: WebGL2RenderingContext, uniform: SentUniform, x: number, y: number, z: number) {
  if (uniform.x === x && uniform.y === y && uniform.z === z) return
  uniform.x = x
  uniform.y = y
  uniform.z = z
  gl.uniform3f(uniform.location, x, y, z)
}

function send4f (gl: WebGL2RenderingContext, uniform: SentUniform, x: number, y: number, z: number, w: number) {
  if (uniform.x === x && uniform.y === y && uniform.z === z && uniform.w === w) return
  uniform.x = x
  uniform.y = y
  uniform.z = z
  uniform.w = w
  gl.uniform4f(uniform.location, x, y, z, w)
}

export const setUniform2f: (gl: WebGL2RenderingContext, uniform: CachedUniform, x: number, y: number) => void = send2f
export const setUniform3f: (gl: WebGL2RenderingContext, uniform: CachedUniform, x: number, y: number, z: number) => void = send3f
export const setUniform4f: (gl: WebGL2RenderingContext, uniform: CachedUniform, x: number, y: number, z: number, w: number) => void = send4f

// A program's uniforms by their names without "u_", which this adds. A name handed with its "u_" would ask for
// "u_u_...": no such uniform, a place that is null, and every value sent to it dropped without a word (the sheet
// table of blast_echo_moving.ts was once traced with all eight of its uniforms 0), so tsc refuses one
type Bare<T extends string> = T extends `u_${string}` ? never : T
export function getUniforms<T extends string> (gl: WebGL2RenderingContext, program: WebGLProgram, names: readonly Bare<T>[]) {
  const uniforms = {} as Record<T, CachedUniform>
  for (const name of names) uniforms[name] = getUniform(gl, program, `u_${name}`)
  return uniforms
}

// A packed uniform, made from its row of a table (uniform_rows.ts): its type carries the names of its
// components, which put2, put3 and put4 ask for in the row's order
export interface PackedUniform<Parts extends UniformParts> extends SentUniform {
  readonly parts: Parts
}
export type RowUniforms<Rows extends UniformRows> = { [Row in keyof Rows]: PackedUniform<Rows[Row]> }

// The uniforms of a table's rows, as a program holds them
export function rowUniforms<Rows extends UniformRows> (gl: WebGL2RenderingContext, program: WebGLProgram, rows: Rows) {
  const uniforms = {} as { -readonly [Row in keyof Rows]: PackedUniform<Rows[Row]> }
  for (const row in rows) uniforms[row] = { ...getUniform(gl, program, `u_${row}`), parts: rows[row] }
  return uniforms as RowUniforms<Rows>
}

// Sends a packed uniform: each value after the name of its component. The names are for tsc and the reader
// alone, and the row's order is theirs, so a value in another component's place does not build; nothing is
// done with them here. '' is a component nothing reads
export function put2<Parts extends readonly [string, string]> (
  gl: WebGL2RenderingContext, uniform: PackedUniform<Parts>, _a: Parts[0], x: number, _b: Parts[1], y: number
) {
  send2f(gl, uniform, x, y)
}

export function put3<Parts extends readonly [string, string, string]> (
  gl: WebGL2RenderingContext, uniform: PackedUniform<Parts>, _a: Parts[0], x: number, _b: Parts[1], y: number, _c: Parts[2], z: number
) {
  send3f(gl, uniform, x, y, z)
}

export function put4<Parts extends readonly [string, string, string, string]> (
  gl: WebGL2RenderingContext, uniform: PackedUniform<Parts>,
  _a: Parts[0], x: number, _b: Parts[1], y: number, _c: Parts[2], z: number, _d: Parts[3], w: number
) {
  send4f(gl, uniform, x, y, z, w)
}

// Writes a row's four values into `out`, each after the name of its component, for a uniform sent as an
// array of floats (gl.uniform4fv): the same names, held to the same order, as put4 asks for
export function fill4<Parts extends readonly [string, string, string, string]> (
  out: Float32Array, _row: Parts, _a: Parts[0], x: number, _b: Parts[1], y: number, _c: Parts[2], z: number, _d: Parts[3], w: number
) {
  out[0] = x
  out[1] = y
  out[2] = z
  out[3] = w
}
