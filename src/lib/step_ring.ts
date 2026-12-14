// The pass that adds the light the step's particles leave to the photon rings (lightRing in
// field_feedback.ts): the step writes where round a hole a capture or a skim lands and how much (deposit)
import { RING_BINS } from './ring_energy'
import { KINDS_GLSL } from './step_record'

// The light the step's captures leave in the photon rings: each lands in the bin of its direction round the
// hole, the main hole's in the first row and the second hole's (a deposit below 0) in the second. The
// composite pass spreads a bin over its neighbours when it reads a ring
export const ringDepositVertexShaderSource = `#version 300 es
  precision highp float;

  in vec3 a_deposit;      // where round the hole the light lands, how much (0 = none; below 0 round the second hole)
  uniform float u_phase;  // radians the ring's pattern has turned
  out float v_amount;
${KINDS_GLSL}
  void main () {
    v_amount = ringAmount(a_deposit);
    gl_PointSize = 1.0;
    if (ringAmount(a_deposit) == 0.0) {
      gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
      return;
    }
    float turns = (atan(a_deposit.y, a_deposit.x) - u_phase) / 6.2831853;
    float bin = min(floor(fract(turns) * ${RING_BINS}.0), ${RING_BINS - 1}.0);
    gl_Position = vec4((bin + 0.5) / ${RING_BINS}.0 * 2.0 - 1.0, ofSecond(a_deposit) ? 0.5 : -0.5, 0.0, 1.0);
  }
`

export const ringDepositFragmentShaderSource = `#version 300 es
  precision highp float;

  in float v_amount;
  out vec4 light;

  void main () {
    light = vec4(v_amount);
  }
`
