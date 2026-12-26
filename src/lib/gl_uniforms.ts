// A program's uniforms on the main thread: each looked up once, and sent only when its value changed. A plain one (a
// number, or a vector that is one thing: a place, a colour) goes through setUniform1f to setUniform4f; a packed one,
// made from its row of a table (uniform_rows.ts, whose rows write the shader's end), through put2 to put4, which ask
// for its components' names. The renderer's programs, photon_program.ts and marks_program.ts send theirs here.

import type { UniformParts, UniformRows } from './uniform_rows'

// x to w: the value last sent
export interface SentUniform {
  location: WebGLUniformLocation | null
  x: number
  y: number
  z: number
  w: number
}

// A plain uniform. parts?: undefined makes tsc refuse a packed one (put2, put3, put4) to the plain setters
export interface CachedUniform extends SentUniform {
  parts?: undefined
}

export function getUniform (gl: WebGL2RenderingContext, program: WebGLProgram, name: string): CachedUniform {
  return { location: gl.getUniformLocation(program, name), x: NaN, y: NaN, z: NaN, w: NaN }
}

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

// Names go without "u_", which this adds. tsc refuses one with it: "u_u_..." names no uniform, its place is null, and
// every value sent to it is dropped silently
type Bare<T extends string> = T extends `u_${string}` ? never : T
export function getUniforms<T extends string> (gl: WebGL2RenderingContext, program: WebGLProgram, names: readonly Bare<T>[]) {
  const uniforms = {} as Record<T, CachedUniform>
  for (const name of names) uniforms[name] = getUniform(gl, program, `u_${name}`)
  return uniforms
}

// A packed uniform, from a table's row (uniform_rows.ts): its type carries the component names that put2, put3 and put4
// ask for, in order
export interface PackedUniform<Parts extends UniformParts> extends SentUniform {
  readonly parts: Parts
}
export type RowUniforms<Rows extends UniformRows> = { [Row in keyof Rows]: PackedUniform<Rows[Row]> }

export function rowUniforms<Rows extends UniformRows> (gl: WebGL2RenderingContext, program: WebGLProgram, rows: Rows) {
  const uniforms = {} as { -readonly [Row in keyof Rows]: PackedUniform<Rows[Row]> }
  for (const row in rows) uniforms[row] = { ...getUniform(gl, program, `u_${row}`), parts: rows[row] }
  return uniforms as RowUniforms<Rows>
}

// Sends a packed uniform, each value after its component's name. The names are for tsc and the reader alone: a value
// out of the row's order does not build. '' is a component nothing reads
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

// put4 for a uniform sent as an array of floats (gl.uniform4fv): writes the row into `out`
export function fill4<Parts extends readonly [string, string, string, string]> (
  out: Float32Array, _row: Parts, _a: Parts[0], x: number, _b: Parts[1], y: number, _c: Parts[2], z: number, _d: Parts[3], w: number
) {
  out[0] = x
  out[1] = y
  out[2] = z
  out[3] = w
}
