// A GLSL function run by itself on the graphics card: cut out of a shader's text by its name with all it
// reads (scripts/mirrors/cut.mjs) and joined with a main that calls it on uniforms it is handed and writes
// up to four numbers a draw into a float target of one pixel. The page side of `node scripts/lab.mjs
// mirrors`, bundled with it.
import { cutFunction, words } from '../mirrors/cut.mjs'

/**
 * A program that runs lines of GLSL round one function cut out of `source` and gives back numbers.
 *   function  the function's name
 *   inputs    the names of the floats the lines read, each a uniform handed over by `read`
 *   run       the lines that call the function
 *   gives     the float expressions read back, in order
 * `read(values)` sets the inputs (an object by name) and returns the numbers as a Float32Array;
 * `uniform(name, numbers)` sets a uniform of the cut text, and `uniform(name, table)` a sampler's texture
 * (a table of scripts/mirrors/glsl_run.mjs: filtered linearly, clamped at its edges, as half floats where
 * it says so, a 3D sampler's in its layers; a table of words as unsigned integers, unfiltered, which a usampler2D
 * reads by texelFetch). Throws the driver's words when it does not build.
 */
export function floatProgram (gl, source, { function: name, inputs, run, gives }) {
  const cut = cutFunction(source, name, [...words(run), ...gives.flatMap(words)])
  const modern = cut.version.startsWith('300')
  const passes = []
  for (let at = 0; at < gives.length; at += 4) {
    const four = [0, 1, 2, 3].map(i => gives[at + i] ?? '0.0')
    passes.push(`${at === 0 ? '' : 'else '}if (lab_pass == ${at / 4}) lab_wrote = vec4(${four.join(', ')});`)
  }
  const fragment = [
    modern ? '#version 300 es' : '',
    // As startProgram of gl_program.ts builds every program
    'precision highp sampler2D;',
    'precision highp samplerCube;',
    /\bprecision\s+\w+\s+float\b/.test(cut.text) ? '' : 'precision highp float;',
    cut.text,
    ...inputs.map(input => `uniform float ${input};`),
    'uniform int lab_pass;',
    modern ? 'out vec4 lab_color;' : '',
    'void main () {',
    run,
    'vec4 lab_wrote = vec4(0.0);',
    ...passes,
    modern ? 'lab_color = lab_wrote;' : 'gl_FragColor = lab_wrote;',
    '}'
  ].filter(Boolean).join('\n')
  const vertex = modern
    ? '#version 300 es\nin vec2 a_position;\nvoid main () { gl_Position = vec4(a_position, 0.0, 1.0); }'
    : 'attribute vec2 a_position;\nvoid main () { gl_Position = vec4(a_position, 0.0, 1.0); }'

  const program = gl.createProgram()
  const shaders = [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]].map(([type, text]) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, text)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    return shader
  })
  gl.bindAttribLocation(program, 0, 'a_position')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const said = [...shaders.map(shader => gl.getShaderInfoLog(shader)), gl.getProgramInfoLog(program)].filter(Boolean).join('\n').trim()
    throw new Error(`${name}, cut out, does not build:\n${said}\n${numbered(fragment)}`)
  }
  for (const shader of shaders) gl.deleteShader(shader)

  // One pixel of floats to write into, and a triangle that covers it
  if (!gl.getExtension('EXT_color_buffer_float')) throw new Error('this browser draws into no float target (EXT_color_buffer_float)')
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 1, 1)
  const target = gl.createFramebuffer()
  gl.bindFramebuffer(gl.FRAMEBUFFER, target)
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
  const corners = gl.createBuffer()
  const array = gl.createVertexArray()
  gl.bindVertexArray(array)
  gl.bindBuffer(gl.ARRAY_BUFFER, corners)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.bindVertexArray(null)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)

  const at = Object.fromEntries(inputs.map(input => [input, gl.getUniformLocation(program, input)]))
  const pass = gl.getUniformLocation(program, 'lab_pass')
  const pixel = new Float32Array(4)

  function read (values) {
    gl.useProgram(program)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target)
    gl.viewport(0, 0, 1, 1)
    gl.disable(gl.BLEND)
    gl.bindVertexArray(array)
    for (const input of inputs) gl.uniform1f(at[input], values[input])
    const numbers = new Float32Array(gives.length)
    for (let index = 0; index < passes.length; index++) {
      gl.uniform1i(pass, index)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      // A draw WebGL refuses writes nothing and the pixel reads 0: a sampler of the cut text that was handed
      // no table reads unit 0, where the target itself is bound, and a draw that reads its own target is
      // refused
      const refused = gl.getError()
      if (refused !== gl.NO_ERROR) throw new Error(`${name}, cut out, was not drawn (WebGL's error ${refused}): hand every sampler its text declares a table`)
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.FLOAT, pixel)
      for (let i = 0; i < 4 && index * 4 + i < gives.length; i++) numbers[index * 4 + i] = pixel[i]
    }
    gl.bindVertexArray(null)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    return numbers
  }

  // A sampler's table as a texture of its own unit, kept by the sampler's name and sent again only when the
  // sampler is handed another table. Not by its location: getUniformLocation makes a new one at every call,
  // so each read took a unit of its own, and past the card's last unit read the table of the last it bound
  const tables = new Map()
  const FORMATS = [null, ['RED', 'R16F', 'R32F'], ['RG', 'RG16F', 'RG32F'], ['RGB', 'RGB16F', 'RGB32F'], ['RGBA', 'RGBA16F', 'RGBA32F']]
  // A table of words (a usampler2D's): unsigned 32-bit integers, read by texelFetch alone, so no filtering
  const WORDS = [null, ['RED_INTEGER', 'R32UI'], ['RG_INTEGER', 'RG32UI'], ['RGB_INTEGER', 'RGB32UI'], ['RGBA_INTEGER', 'RGBA32UI']]
  function sampler (samplerName, location, given) {
    let held = tables.get(samplerName)
    if (!held) {
      held = { unit: tables.size + 1, texture: gl.createTexture(), given: null }
      tables.set(samplerName, held)
    }
    if (held.given !== given && given.words) {
      const [format, inner] = WORDS[given.channels]
      gl.activeTexture(gl.TEXTURE0 + held.unit)
      gl.bindTexture(gl.TEXTURE_2D, held.texture)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl[inner], given.width, given.height, 0, gl[format], gl.UNSIGNED_INT, Uint32Array.from(given.data))
      gl.activeTexture(gl.TEXTURE0)
      held.given = given
    } else if (held.given !== given) {
      if (!given.half) gl.getExtension('OES_texture_float_linear')
      const [format, half, full] = FORMATS[given.channels]
      // A table of layers (`depth`, glsl_run.mjs) is a 3D sampler's, its layers one after another as
      // texImage3D takes them
      const target = given.depth > 0 ? gl.TEXTURE_3D : gl.TEXTURE_2D
      gl.activeTexture(gl.TEXTURE0 + held.unit)
      gl.bindTexture(target, held.texture)
      gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      if (given.depth > 0) gl.texParameteri(target, gl.TEXTURE_WRAP_R, gl.CLAMP_TO_EDGE)
      gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      const data = Float32Array.from(given.data)
      if (given.depth > 0) gl.texImage3D(target, 0, gl[given.half ? half : full], given.width, given.height, given.depth, 0, gl[format], gl.FLOAT, data)
      else gl.texImage2D(target, 0, gl[given.half ? half : full], given.width, given.height, 0, gl[format], gl.FLOAT, data)
      gl.activeTexture(gl.TEXTURE0)
      held.given = given
    }
    gl.uniform1i(location, held.unit)
  }

  // A uniform of the cut text, a float, a vector or an array of them, from its numbers in order; a sampler
  // from its table
  function uniform (uniformName, numbers) {
    gl.useProgram(program)
    const location = gl.getUniformLocation(program, uniformName)
    if (!location) throw new Error(`${name}, cut out, reads no uniform ${uniformName}`)
    if (numbers && numbers.table) return sampler(uniformName, location, numbers)
    const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS)
    let type = gl.FLOAT
    let array = false
    for (let i = 0; i < count; i++) {
      const info = gl.getActiveUniform(program, i)
      if (info.name === uniformName || info.name === `${uniformName}[0]`) {
        type = info.type
        array = info.name !== uniformName
      }
    }
    const values = new Float32Array(typeof numbers === 'number' ? [numbers] : numbers)
    // WebGL sets nothing, and leaves the uniform 0, for numbers that are not its own: a vec3 handed four, or
    // an array handed part of an element
    const width = type === gl.FLOAT_VEC4 ? 4 : type === gl.FLOAT_VEC3 ? 3 : type === gl.FLOAT_VEC2 ? 2 : 1
    if (array ? values.length % width !== 0 : values.length !== width) {
      throw new Error(`${name}, cut out: its uniform ${uniformName} takes ${width} numbers${array ? ' an element' : ''}, and was handed ${values.length}`)
    }
    if (type === gl.FLOAT_VEC4) gl.uniform4fv(location, values)
    else if (type === gl.FLOAT_VEC3) gl.uniform3fv(location, values)
    else if (type === gl.FLOAT_VEC2) gl.uniform2fv(location, values)
    else gl.uniform1fv(location, values)
  }

  function dispose () {
    for (const { texture } of tables.values()) gl.deleteTexture(texture)
    gl.deleteProgram(program)
    gl.deleteFramebuffer(target)
    gl.deleteTexture(texture)
    gl.deleteBuffer(corners)
    gl.deleteVertexArray(array)
  }

  return { read, uniform, dispose, text: fragment }
}

// A shader's text with its lines numbered as the driver counts them
export function numbered (text) {
  return text.split('\n').map((line, index) => `${String(index + 1).padStart(4)}  ${line}`).join('\n')
}
