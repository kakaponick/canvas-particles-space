// What scripts/lab.mjs puts into its browser's page: its commands, each on a WebGL2 context of its
// own, and the name of the card that context draws on. lab.mjs bundles this file with the scene's modules
// it imports (esbuild) and reads each command's answer as JSON.
import { readDisc } from './disc'
import { readGas } from './gas'
import { seekField } from './seek'
import { resumeScene } from './resume'
import { viewsCost, viewsField } from './views'
import { CONTEXT_ATTRIBUTES } from '../../src/lib/particle_renderer'
import { mirrorNames, mirrors } from './mirrors'
import { shaders } from './shaders'
import { stepField } from './step'
import { costSystem, readSystem } from './system'
import { readUnits } from './units'

function context () {
  const gl = document.createElement('canvas').getContext('webgl2', CONTEXT_ATTRIBUTES)
  if (!gl) throw new Error('this browser gives no WebGL2 context')
  return gl
}

export function card () {
  const gl = context()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'a card it does not name'
}

// The mirrors are asked for a row at a time, all on one context: a browser keeps sixteen
let mirrorContext = null
const mirrorsContext = () => {
  if (!mirrorContext || mirrorContext.isContextLost()) mirrorContext = context()
  return mirrorContext
}

export { mirrorNames }
export const run = {
  shaders: async known => JSON.stringify(await shaders(context(), known)),
  mirrors: (names, options) => JSON.stringify(mirrors(mirrorsContext(), names, options)),
  step: opts => JSON.stringify(stepField(context(), opts)),
  disc: opts => JSON.stringify(readDisc(context(), opts)),
  gas: cases => JSON.stringify(readGas(context(), cases)),
  units: opts => JSON.stringify(readUnits(context(), opts)),
  system: opts => JSON.stringify(opts.counts ? costSystem(context(), opts) : readSystem(context(), opts)),
  seek: opts => JSON.stringify(seekField(context(), opts)),
  views: opts => JSON.stringify(viewsField(context(), opts)),
  viewsCost: opts => JSON.stringify(viewsCost(context(), opts)),
  resume: async opts => JSON.stringify(await resumeScene(opts))
}
