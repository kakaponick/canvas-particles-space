// The jets' field round the main hole (Magnetic Field), which field_step.ts joins and stepSpace calls: the
// table of a general-relativistic simulation of the field and its gas (jet_table.ts) read where a particle in
// orbit stands, and the law that holds what it is stronger than the gas over (jetHolds). Its numbers go up
// packed (u_jet), sent only while the field is on, and its table on a texture unit of its own (jetField)
import { JET_SIGMA_HIGH, JET_SIGMA_LOW, JET_SPEED_KNEE, JET_SPEED_SPAN, type JetStep } from './jet_table'
import { packed } from './step_numbers'

const JET = packed('u_jet', 'jet', ['on', 'low', 'high', 'mix', 'inner', 'outer', 'most', 'shape'] as const)
export const JET_FLOATS = JET.floats

/** The jets' field's numbers into `out` (JET_FLOATS), as the step reads them */
export function fillJet (out: Float32Array, jet: JetStep) {
  const at = JET.slot
  out[at.on] = jet.on
  out[at.low] = jet.low
  out[at.high] = jet.high
  out[at.mix] = jet.mix
  out[at.inner] = jet.inner
  out[at.outer] = jet.outer
  out[at.most] = jet.most
  out[at.shape] = jet.shape
}

export const JET_GLSL = `${JET.glsl}  uniform highp sampler3D u_jetField;   // the jets' table: sigma and the gas's speed, a block of snapshots to a spin (jet_table.ts)
  const float JET_SIGMA_LOW = ${JET_SIGMA_LOW.toFixed(1)};
  const float JET_SIGMA_HIGH = ${JET_SIGMA_HIGH.toFixed(1)};
  const float JET_SPEED_KNEE = ${JET_SPEED_KNEE};
  const float JET_SPEED_SPAN = ${JET_SPEED_SPAN};

  // The table's motion at ln r "lnr" (r in gravitational radii) and "theta" from the axis the disc turns
  // about, between the two spins' tables at this frame's snapshot: sigma and the speed's three parts as
  // shares of a byte's range (jetTexel in jet_table.ts)
  vec4 jetTexel (float lnr, float theta) {
    vec2 at = vec2((lnr - jet_inner) / (jet_outer - jet_inner), theta / 3.14159265);
    vec4 low = texture(u_jetField, vec3(at, jet_low));
    vec4 high = texture(u_jetField, vec3(at, jet_high));
    return low + (high - low) * jet_mix;
  }

  // Whether the jets' field holds matter "from" the hole, the disc turning about "axis", with "gravitational"
  // the hole's G M / c^2 and "light" light's speed (scene units a 60 Hz frame), and how it moves it.
  // The field holds the gas where it is stronger than the gas, where sigma = b^2 / rho is above 1: there the
  // gas is frozen into the field and goes where the field's lines and the simulation's flow take it, so it
  // moves at the table's speed, by the far camera's clock ("moving"), its own clock's speed "own". Below
  // sigma 1 the gas carries the field, and the disc lives by its own laws (Viscosity, Collisions, Pressure).
  // Past the table's reach (1 000 r_g) what the field held stays held and goes on along a line of the jet's
  // shape, z as the distance from the axis to the power Jet Shape, the operator's yes of 09.12.2026 (M87's
  // jet keeps z ~ R^1.7 to 10^5 r_g): its speed along the line and round the axis are what it had. No more
  // than its energy over its rest mass, 1 + 1 / Jet Loading, is ever its Lorentz factor
  bool jetHolds (vec3 from, vec3 axis, float gravitational, float light, bool held, inout vec3 own, out vec3 moving) {
    moving = vec3(0.0);
    float dist = length(from);
    float lift = dot(from, axis);
    vec3 off = from - axis * lift;
    float across = length(off);
    // On the axis there is no way round it to read the speed's parts by
    if (dist <= 0.0 || across <= 0.000001 * dist) return false;
    vec3 outward = off / across;
    vec3 around = cross(axis, outward);
    float lnr = log(dist / gravitational);
    if (lnr <= jet_outer) {
      vec4 texel = jetTexel(lnr, atan(across, lift));
      if (texel.x * (JET_SIGMA_HIGH - JET_SIGMA_LOW) + JET_SIGMA_LOW <= 0.0) return false;
      vec3 u = JET_SPEED_KNEE * sinh((2.0 * texel.yzw - 1.0) * JET_SPEED_SPAN);
      vec3 polar = outward * (lift / dist) - axis * (across / dist);
      own = (from / dist * u.x + polar * u.y + around * u.z) * light;
    } else {
      if (!held) return false;
      float turning = dot(own, around);
      vec3 poloidal = own - around * turning;
      vec3 line = normalize(outward + axis * (jet_shape * lift / across));
      if (dot(line, poloidal) < 0.0) line = -line;
      own = line * length(poloidal) + around * turning;
    }
    float uu = dot(own, own) / (light * light);
    float most = jet_most * jet_most - 1.0;
    if (uu > most) {
      own *= sqrt(most / uu);
      uu = most;
    }
    moving = own * inversesqrt(1.0 + uu);
    return true;
  }
`
