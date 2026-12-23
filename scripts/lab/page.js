// What scripts/lab.mjs puts into its browser's page: its six commands, each on a WebGL2 context of its
// own, and the name of the card that context draws on. lab.mjs bundles this file with the scene's modules
// it imports (esbuild) and reads each command's answer as JSON.
import { readDisc } from './disc'
import { seekField } from './seek'
import { mirrors } from './mirrors'
import { shaders } from './shaders'
import { stepField } from './step'
import { readUnits } from './units'

function context () {
  const gl = document.createElement('canvas').getContext('webgl2')
  if (!gl) throw new Error('this browser gives no WebGL2 context')
  return gl
}

export function card () {
  const gl = context()
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  return info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'a card it does not name'
}

export const run = {
  shaders: async known => JSON.stringify(await shaders(context(), known)),
  mirrors: (names, options) => JSON.stringify(mirrors(context(), names, options)),
  step: opts => JSON.stringify(stepField(context(), opts)),
  disc: opts => JSON.stringify(readDisc(context(), opts)),
  units: opts => JSON.stringify(readUnits(context(), opts)),
  seek: opts => JSON.stringify(seekField(context(), opts))
}
