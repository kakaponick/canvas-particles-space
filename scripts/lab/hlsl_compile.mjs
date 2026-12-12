// The Node side of `node scripts/lab.mjs hlsl`: ANGLE's HLSL of a shader (lab/hlsl.js) made whole, compiled by
// the Windows SDK's fxc as Direct3D's compiler compiles it under Chrome, and its assembly counted.
//
// What WEBGL_debug_shaders hands back is the shader before the link: ANGLE writes its inputs, its outputs and
// the first lines of main at the link (`@@ VERTEX ATTRIBUTES @@`, `@@ VERTEX OUTPUT @@`, `@@ PIXEL OUTPUT @@`,
// `@@ PIXEL MAIN PARAMETERS @@`, `@@ MAIN PROLOGUE @@`). fill writes them as the link does in kind: each input
// copied into its static from a semantic, each output copied out, gl_FragCoord from SV_Position. The semantics'
// numbers and the driver's position adjustment differ from the link's, a few moves at the ends of main; the body,
// where a gate is kept or flattened and where the temporaries live, is the shader's own. The text is compiled as
// Chrome's ANGLE compiles it first, with ANGLE_ENABLE_LOOP_FLATTEN defined, by `fxc /T vs_5_0` or `ps_5_0` at /O3.
//
// A result is kept by the hash of what was compiled (the filled text, fxc and its flags) in the temporary folder,
// outside every checkout, so master's side of a comparison is compiled once and read after that.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { createHash } from 'node:crypto'
import { spawn } from 'node:child_process'

export const CACHE = path.join(fs.realpathSync.native(os.tmpdir()), 'space-hlsl-cache')
const FLAGS = ['/O3', '/D', 'ANGLE_ENABLE_LOOP_FLATTEN=1']

// fxc.exe of the newest Windows SDK, or FXC_PATH
function sdkFxc () {
  if (process.env.FXC_PATH) return process.env.FXC_PATH
  const kits = 'C:/Program Files (x86)/Windows Kits/10/bin'
  let versions = []
  try {
    versions = fs.readdirSync(kits).filter(name => /^\d+\.\d+\.\d+\.\d+$/.test(name))
  } catch {
    // No SDK there
  }
  const newest = versions.sort((a, b) => {
    const [x, y] = [a, b].map(text => text.split('.').map(Number))
    return x.reduce((order, part, at) => order || part - y[at], 0)
  }).reverse()
  for (const version of newest) {
    const fxc = path.join(kits, version, 'x64', 'fxc.exe')
    if (fs.existsSync(fxc)) return fxc
  }
  throw new Error('no fxc.exe: install the Windows SDK (its "Windows SDK for Desktop C++ x86 Apps" part), or set FXC_PATH')
}

// fxc with the compiler Chrome links with: the SDK's fxc.exe copied beside Chrome's own d3dcompiler_47.dll, which
// it loads from its own folder before the system's. `browser` is Chrome's executable; the SDK's alone where
// Chrome carries no compiler of its own. On 12.12.2026 Chrome's (10.0.28000) and the SDK's (10.0.26100) gave the
// step the same temporaries and slots, at /O0 to /O3 alike
export function findFxc (browser) {
  const fxc = sdkFxc()
  if (process.env.FXC_PATH || !browser) return fxc
  const folder = path.dirname(browser)
  const version = fs.existsSync(folder) ? fs.readdirSync(folder).filter(name => /^\d+\.\d+\.\d+\.\d+$/.test(name) && fs.existsSync(path.join(folder, name, 'd3dcompiler_47.dll'))).sort().pop() : undefined
  if (!version) return fxc
  const own = path.join(CACHE, `fxc-chrome-${version}`)
  if (!fs.existsSync(path.join(own, 'd3dcompiler_47.dll'))) {
    fs.mkdirSync(own, { recursive: true })
    fs.copyFileSync(fxc, path.join(own, 'fxc.exe'))
    fs.copyFileSync(path.join(folder, version, 'd3dcompiler_47.dll'), path.join(own, 'd3dcompiler_47.dll'))
  }
  return path.join(own, 'fxc.exe')
}

const TYPE = '((?:float|int|uint|bool)(?:[234](?:x[234])?)?)'

// The shader made whole: its placeholders written as the link writes them in kind
export function fill (hlsl, stage) {
  const statics = prefix => [...hlsl.matchAll(new RegExp(`^static\\s+(?:nointerpolation\\s+)?${TYPE}\\s+(${prefix}\\w+)\\s*=`, 'gm'))].map(match => ({ type: match[1], name: match[2] }))
  const flat = type => /^(int|uint|bool)/.test(type) ? 'nointerpolation ' : ''
  const has = name => new RegExp(`^static\\s+\\w+\\s+${name}\\b`, 'm').test(hlsl)
  if (stage === 'vertex') {
    const inputs = statics('_ua_')
    const outputs = statics('_uv_')
    const system = [has('gl_VertexID') && ['uint', 'dx_VertexID', 'SV_VertexID', 'gl_VertexID = int(input.dx_VertexID);'],
      has('gl_InstanceID') && ['uint', 'dx_InstanceID', 'SV_InstanceID', 'gl_InstanceID = int(input.dx_InstanceID);']].filter(Boolean)
    const attributes = `struct VS_INPUT\n{\n${inputs.map(({ type, name }, at) => `    ${type} ${name} : TEXCOORD${at};\n`).join('')}` +
      `${system.map(([type, name, semantic]) => `    ${type} ${name} : ${semantic};\n`).join('')}};\n\n` +
      `void initAttributes(VS_INPUT input)\n{\n${inputs.map(({ name }) => `    ${name} = input.${name};\n`).join('')}` +
      `${system.map(([, , , copy]) => `    ${copy}\n`).join('')}}\n`
    const pointSize = has('gl_PointSize')
    const output = 'struct VS_OUTPUT\n{\n    float4 dx_Position : SV_Position;\n' +
      `${outputs.map(({ type, name }, at) => `    ${flat(type)}${type} ${name} : TEXCOORD${at};\n`).join('')}` +
      `${pointSize ? '    float gl_PointSize : PSIZE;\n' : ''}};\n\n` +
      'VS_OUTPUT generateOutput(VS_INPUT input)\n{\n    VS_OUTPUT output;\n    output.dx_Position = gl_Position;\n' +
      `${outputs.map(({ name }) => `    output.${name} = ${name};\n`).join('')}` +
      `${pointSize ? '    output.gl_PointSize = gl_PointSize;\n' : ''}    return output;\n}\n`
    return hlsl.replace('@@ VERTEX ATTRIBUTES @@', attributes).replace('@@ VERTEX OUTPUT @@', output)
      .replace('@@ MAIN PROLOGUE @@', 'initAttributes(input);')
  }
  const inputs = statics('_uv_')
  // A shader's outputs in the order they are declared: `out_<name>` of ESSL 3, gl_Color of gl_FragColor
  const outs = [...hlsl.matchAll(new RegExp(`^static\\s+${TYPE}\\s+(out_\\w+)\\s*=`, 'gm'))].map(match => ({ type: match[1], name: match[2] }))
  if (outs.length === 0 && /^static\s+float4\s+gl_Color\[1\]/m.test(hlsl)) outs.push({ type: 'float4', name: 'gl_Color[0]' })
  const system = [has('gl_FragCoord') && ['float4', 'dx_Position', 'SV_Position', 'gl_FragCoord = input.dx_Position;'],
    has('gl_FrontFacing') && ['bool', 'dx_FrontFacing', 'SV_IsFrontFace', 'gl_FrontFacing = input.dx_FrontFacing;'],
    has('gl_PointCoord') && ['float2', 'dx_PointCoord', `TEXCOORD${inputs.length}`, 'gl_PointCoord = input.dx_PointCoord;']].filter(Boolean)
  const pixelOutput = `struct PS_INPUT\n{\n${inputs.map(({ type, name }, at) => `    ${flat(type)}${type} ${name} : TEXCOORD${at};\n`).join('')}` +
    `${system.map(([type, name, semantic]) => `    ${type} ${name} : ${semantic};\n`).join('')}    float dx_Unused : TEXCOORD${inputs.length + 1};\n};\n\n` +
    `struct PS_OUTPUT\n{\n${outs.map(({ type }, at) => `    ${type} target${at} : SV_TARGET${at};\n`).join('')}};\n\n` +
    `PS_OUTPUT generateOutput()\n{\n    PS_OUTPUT output;\n${outs.map(({ name }, at) => `    output.target${at} = ${name};\n`).join('')}    return output;\n}\n`
  const prologue = `${inputs.map(({ name }) => `${name} = input.${name};\n`).join('')}${system.map(([, , , copy]) => `${copy}\n`).join('')}`
  return hlsl.replace('@@ PIXEL OUTPUT @@', pixelOutput).replace('@@ PIXEL MAIN PARAMETERS @@', 'PS_INPUT input').replace('@@ MAIN PROLOGUE @@', prologue)
}

// Opcodes by kind. Flow is what the card branches on; a select (movc) is a branch the compiler flattened
// into both sides' arithmetic; memory is what a shader reads; math is every other instruction but a move
const FLOW = new Set(['if_nz', 'if_z', 'else', 'endif', 'loop', 'endloop', 'break', 'breakc_nz', 'breakc_z', 'continue', 'continuec_nz', 'continuec_z', 'ret', 'retc_nz', 'retc_z', 'switch', 'case', 'default', 'endswitch', 'discard_nz', 'discard_z', 'call', 'callc_nz', 'callc_z', 'label'])
const MOVES = new Set(['mov', 'movc', 'swapc', 'nop'])
const DIVISIONS = new Set(['div', 'udiv', 'rcp', 'ddiv', 'drcp'])

// What an assembly listing of fxc (/Fc) says: its temporaries, slots and opcodes counted
export function count (asm, hlsl) {
  const opcodes = {}
  let instructions = 0
  for (const raw of asm.split('\n')) {
    const line = raw.trim()
    if (line === '' || line.startsWith('//') || line.startsWith('dcl_') || /^[vp]s_\d_\d$/.test(line) || line.startsWith('{') || line.startsWith('}')) continue
    const opcode = line.split(/[\s(]/)[0].replace(/_sat$/, '')
    if (!/^[a-z]/.test(opcode)) continue
    opcodes[opcode] = (opcodes[opcode] ?? 0) + 1
    instructions++
  }
  const sum = test => Object.entries(opcodes).reduce((total, [opcode, n]) => total + (test(opcode) ? n : 0), 0)
  const memory = opcode => /^(sample|ld|gather|resinfo|bufinfo|store|atomic|imm_atomic)/.test(opcode)
  const strip = hlsl.replace(/\/\/.*$/gm, '')
  return {
    temps: Number(asm.match(/^\s*dcl_temps (\d+)/m)?.[1] ?? 0),
    indexed: [...asm.matchAll(/^\s*dcl_indexableTemp x\d+\[(\d+)\], (\d+)/gm)].reduce((total, match) => total + Number(match[1]), 0),
    slots: Number(asm.match(/Approximately (\d+) instruction slots used/)?.[1] ?? 0),
    instructions,
    math: sum(opcode => !FLOW.has(opcode) && !MOVES.has(opcode) && !memory(opcode)),
    divisions: sum(opcode => DIVISIONS.has(opcode)),
    selects: opcodes.movc ?? 0,
    branches: (opcodes.if_nz ?? 0) + (opcodes.if_z ?? 0),
    loops: opcodes.loop ?? 0,
    // The branches and loops the HLSL holds, each written once however often its function is called
    written: { branches: (strip.match(/\bif\s*\(/g) ?? []).length, loops: (strip.match(/\b(for|while)\s*\(/g) ?? []).length },
    opcodes
  }
}

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

// One text through fxc, below normal priority (it runs beside other agents' measurements, which it must not
// move): its counts, its seconds and its assembly's file in the cache
async function compileOne (fxc, text, stage) {
  const key = createHash('sha256').update([fxc, FLAGS.join(' '), stage, text].join('\0')).digest('hex').slice(0, 24)
  const kept = path.join(CACHE, `${key}.json`)
  const asmFile = path.join(CACHE, `${key}.asm`)
  if (fs.existsSync(kept) && fs.existsSync(asmFile)) return { ...JSON.parse(fs.readFileSync(kept, 'utf8')), asm: asmFile, cached: true }
  fs.mkdirSync(CACHE, { recursive: true })
  // Named by this process too: another agent's run may compile the same text at the same moment
  const source = path.join(CACHE, `${key}.${process.pid}.hlsl`)
  const part = `${asmFile}.${process.pid}.part`
  fs.writeFileSync(source, text)
  const began = Date.now()
  const said = await new Promise(resolve => {
    const child = spawn(fxc, ['/nologo', '/T', stage === 'vertex' ? 'vs_5_0' : 'ps_5_0', '/E', 'main', ...FLAGS, '/Fc', part, source], { stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true })
    try {
      os.setPriority(child.pid, os.constants.priority.PRIORITY_BELOW_NORMAL)
    } catch {
      // Gone already, or not ours to lower
    }
    let output = ''
    child.stdout.on('data', chunk => { output += chunk })
    child.stderr.on('data', chunk => { output += chunk })
    child.on('error', error => resolve({ status: -1, output: String(error.message) }))
    child.on('exit', status => resolve({ status, output }))
  })
  const seconds = (Date.now() - began) / 1000
  if (said.status !== 0) {
    fs.rmSync(part, { force: true })
    return { error: said.output.split('\n').filter(line => /error/i.test(line)).slice(0, 5).join('\n') || said.output.slice(0, 1000), hlsl: source }
  }
  // The listing is moved into place once whole, so a run stopped half way leaves nothing it would read as done
  for (let tries = 0; ; tries++) {
    try {
      fs.renameSync(part, asmFile)
      break
    } catch (error) {
      if (tries > 20) throw error
      await sleep(100)
    }
  }
  const result = { ...count(fs.readFileSync(asmFile, 'utf8'), text), seconds }
  fs.writeFileSync(kept, JSON.stringify(result))
  fs.rmSync(source, { force: true })
  return { ...result, asm: asmFile, cached: false }
}

// Every job ({ stage, hlsl }) through fxc, `width` at a time; each job is given its `result`
export async function compileAll (jobs, browser, width = Math.max(1, Math.floor(os.availableParallelism() / 2))) {
  const fxc = findFxc(browser)
  // A text two jobs hold (the composite's variants share a vertex shader) is compiled once
  const once = new Map()
  // The longest texts first, so the run's wall is its longest compile and not one begun last
  const queue = [...jobs].sort((a, b) => b.hlsl.length - a.hlsl.length)
  let next = 0
  const worker = async () => {
    while (next < queue.length) {
      const job = queue[next++]
      job.filled = fill(job.hlsl, job.stage)
      const key = `${job.stage}\0${job.filled}`
      if (!once.has(key)) once.set(key, compileOne(fxc, job.filled, job.stage))
      job.result = await once.get(key)
    }
  }
  await Promise.all(Array.from({ length: Math.min(width, queue.length) }, worker))
  return fxc
}
