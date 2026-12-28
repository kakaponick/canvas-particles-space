// The ground of a neighbour star (donor.ts) as the bodies of its list are hidden by it (system_pass.ts): its drop on the bodies' own
// lattice, each point carried to where the hole's rays show it as a body's is, into their depth, with no light. So a planet behind it, the
// field's strokes and the lines do not show there; its light and its gas are the pair's own pass's (donor_glsl.ts).
import { BEHIND_GLSL } from './behind_glsl'
import { WELL_GLSL } from './donor_glsl'
import { MODERN_VERTEX } from './gl_program'
import { ORDER_GLSL } from './system_light'
import { SYSTEM_BODY_ROWS } from './system_shaders'
import { declareRows, type UniformRows } from './uniform_rows'

export const GROUND_ROWS = {
  // The neighbour's share of both masses, the first point and the potential of its surface (donor_glsl.ts), and the distance between the two
  dnPair: ['share', 'first', 'level', 'apart']
} as const satisfies UniformRows

export const groundVertexShaderSource = MODERN_VERTEX + `
  precision highp float;
  uniform vec2 u_resolution;
${declareRows(SYSTEM_BODY_ROWS)}
${declareRows(GROUND_ROWS)}
  // The pair's axes along the camera's right, down and ahead: toward the neighbour, a quarter turn on and the orbit's
  uniform vec3 u_dnToward;
  uniform vec3 u_dnAside;
  uniform vec3 u_dnOrbit;
${BEHIND_GLSL}${ORDER_GLSL}${WELL_GLSL}
  void main () {
    // A round of points about the line between the two, from the tip on
    int row = int(u_bodyLattice_along) + 1;
    float turn = 6.2831853 * float(gl_VertexID / row) / u_bodyLattice_around;
    float polar = 3.14159265 * float(gl_VertexID % row) / u_bodyLattice_along;
    vec3 way = vec3(-cos(polar), sin(polar) * cos(turn), sin(polar) * sin(turn));
    float low = 0.0, high = 1.0 - u_dnPair_first;
    for (int k = 0; k < 14; k++) {
      float reach = 0.5 * (low + high);
      if (well(vec3(1.0, 0.0, 0.0) + reach * way) > u_dnPair_level) low = reach; else high = reach;
    }
    vec3 place = u_bodyAt_place + u_dnPair_apart * low * (way.x * u_dnToward + way.y * u_dnAside + way.z * u_dnOrbit);

    imageMass = u_bodyLens_mass > 0.0 ? u_bodyLens_mass : 1.0;
    imageGrowth = u_bodyLens_growth;
    imagePaired = u_bodyMain_radius > 0.0 && u_bodySecond_radius > 0.0 ? 1.0 : 0.0;
    vec3 eye = vec3(u_bodyEye_vanish, u_bodyEye_focal);
    vec4 one = vec4(u_bodyMain_centre, u_bodyMain_radius, u_bodyMain_away);
    vec4 two = vec4(u_bodySecond_centre, u_bodySecond_radius, u_bodySecond_away);
    vec2 at = eye.xy + eye.z * place.xy / place.z;
    bool ofMain = two.z <= 0.0 || (one.z > 0.0 && imagedBy(eye.xy + eye.z * u_bodyAt_place.xy / u_bodyAt_place.z, u_bodyAt_place.z, one, two, eye) == 0);
    vec4 hole = ofMain ? one : two;
    if (hole.z > 0.0 && u_bodyEye_rayImage > 0.0) {
      float seed = 0.0, stretch;
      vec3 leaves;
      vec2 spin = ofMain ? vec2(u_bodyShape_mainSpins, u_bodyShape_mainTurn) : vec2(u_bodyShape_secondSpins, u_bodyShape_secondTurn);
      at += u_bodyEye_rayImage * imageShift(at, place.z, hole, eye, spin, false, seed, true, stretch, leaves);
    }
    gl_Position = vec4(at / u_resolution * 2.0 - 1.0, rayOrder(place.z, u_bodyLens_near), 1.0);
  }
`

export const groundFragmentShaderSource = `#version 300 es
  precision highp float;
  layout(location = 0) out vec4 light;
  layout(location = 1) out vec4 parted;
  void main () { light = parted = vec4(0.0); }
`
