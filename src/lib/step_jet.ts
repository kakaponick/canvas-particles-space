// The jets' field round the main hole (Magnetic Field), which field_step.ts joins and stepSpace calls: the
// table of a general-relativistic simulation of the field and its gas (jet_table.ts) read where a particle in
// orbit stands, and the law that holds what the simulation's flow carries (jetHolds). Its numbers go up
// packed (u_jet), sent only while the field is on, and its table on a texture unit of its own (jetTable), one
// texture of two bands
import { JET_ENERGY_KNEE, JET_ENERGY_SPAN, JET_SIGMA_HIGH, JET_SIGMA_LOW, JET_SPEED_KNEE, JET_SPEED_SPAN, type JetStep } from './jet_table'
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

// The table's texture (sendJetField in field_feedback.ts) holds two bands along its depth, each a block of
// snapshots to a spin: sigma and the gas's speed in the first half, the gas's energy over its rest mass, -u_t,
// in the red of the second. jet_low and jet_high are a layer's place in one band (jetLayer in jet_table.ts), so
// the first band reads it halved and the second halved past the middle; a read between snapshots stays in its
// block, whose last snapshot is its first again, and never reaches the other band
export const JET_GLSL = `${JET.glsl}  uniform highp sampler3D u_jetTable;   // the jets' table: its motion and its energy, two bands of blocks of snapshots to a spin (jet_table.ts)
  const float JET_SIGMA_LOW = ${JET_SIGMA_LOW.toFixed(1)};
  const float JET_SIGMA_HIGH = ${JET_SIGMA_HIGH.toFixed(1)};
  const float JET_SPEED_KNEE = ${JET_SPEED_KNEE};
  const float JET_SPEED_SPAN = ${JET_SPEED_SPAN};
  const float JET_ENERGY_KNEE = ${JET_ENERGY_KNEE};
  const float JET_ENERGY_SPAN = ${JET_ENERGY_SPAN};

  // The table's motion at ln r "lnr" (r in gravitational radii) and "theta" from the axis the disc turns
  // about, between the two spins' tables at this frame's snapshot: sigma and the speed's three parts as
  // shares of a byte's range (jetTexel in jet_table.ts, its first four numbers), from the first band
  vec4 jetTexel (float lnr, float theta) {
    vec2 at = vec2((lnr - jet_inner) / (jet_outer - jet_inner), theta / 3.14159265);
    vec4 low = texture(u_jetTable, vec3(at, 0.5 * jet_low));
    vec4 high = texture(u_jetTable, vec3(at, 0.5 * jet_high));
    return low + (high - low) * jet_mix;
  }

  // The table's gas's energy at infinity over its rest mass, -u_t weighed by its mass, there, read as
  // jetTexel reads (its fifth number in jet_table.ts) from the second band's red: at least 1 where the gas is
  // not bound to the hole
  float jetEnergy (float lnr, float theta) {
    vec2 at = vec2((lnr - jet_inner) / (jet_outer - jet_inner), theta / 3.14159265);
    float low = texture(u_jetTable, vec3(at, 0.5 + 0.5 * jet_low)).x;
    float high = texture(u_jetTable, vec3(at, 0.5 + 0.5 * jet_high)).x;
    return 1.0 + JET_ENERGY_KNEE * sinh((2.0 * (low + (high - low) * jet_mix) - 1.0) * JET_ENERGY_SPAN);
  }

  // Whether the jets' field holds matter "from" the hole, the disc turning about "axis", with "gravitational"
  // the hole's G M / c^2 and "light" light's speed (scene units a 60 Hz frame), and how it moves it.
  // The simulation's flow carries the gas wherever its own laws move it, and the disc's laws (Orbit Drag,
  // Collisions, Pressure) stand in for them only where the gas is the disc's: the field holds what stands
  // where it is stronger than the gas, sigma = b^2 / rho above 1, the funnel, where the gas is frozen into the
  // field and goes up it or into the hole; and below sigma 1 what the table's gas carries away for good, the
  // jet's sheath and the disc's wind: unbound (its energy -u_t at least 1) and moving out. What is held moves
  // at the table's speed, by the far camera's clock ("moving"), its own clock's speed "own". What is bound or
  // falls in is the disc's. Past the table's reach (1 000 r_g) what the field held stays held and goes on
  // along a line of the jet's shape, z as the distance from the axis to the power Jet Shape, the operator's
  // yes of 09.12.2026 (M87's jet keeps z ~ R^1.7 to 10^5 r_g): its speed along the line and round the axis are
  // what it had. No more than its energy over its rest mass, 1 + 1 / Jet Loading, is ever its Lorentz factor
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
      float theta = atan(across, lift);
      vec4 texel = jetTexel(lnr, theta);
      vec3 u = JET_SPEED_KNEE * sinh((2.0 * texel.yzw - 1.0) * JET_SPEED_SPAN);
      // Unbound is the gas's own energy, -u_t, without its heat and its field's share, the Bernoulli number
      // -h u_t and the field's flux, which the averages the table is built from do not keep: the operator's
      // yes of 09.12.2026, taken under the standing word of that day by the agent the operator talks to.
      // It leaves out the hot gas of the funnel's wall and of the wind that its heat or its field would carry
      // out and its own energy does not, and that is most of it nearest the hole: the field's share alone,
      // taken from the averages as sigma times the gas's energy, would hold four times as much below sigma 1
      // within 20 r_g as -u_t does (MAD 0.94: 17% of the volume against 4%) and 6% more from 20 to 200 r_g,
      // where -u_t holds 15%; the heat's share the averages cannot say. Nature's law costs the snapshots
      // fetched again (some 300 GB for the ten models) with those sums added to kharma.py, and no frame time:
      // it is this texture's number (docs/physics_plan.md, E11)
      if (texel.x * (JET_SIGMA_HIGH - JET_SIGMA_LOW) + JET_SIGMA_LOW <= 0.0 && (u.x <= 0.0 || jetEnergy(lnr, theta) < 1.0)) return false;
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
