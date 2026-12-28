// What the list's light does to the Earth's print and the Earth's air to the list's bodies, as earth_pass.ts lays both (its header says
// why they are its and not the picture's): the text it joins, which reads its uniforms.
import { EDGE_GLSL } from './air_edge'
import { AIR_KM } from './air_light'
import { WORLD_LIGHT_GLSL } from './world_light'
import { EARTH_KM } from './units'

export const EARTH_LIGHT_GLSL = `${WORLD_LIGHT_GLSL}${EDGE_GLSL}
// What the light of a body behind the edge is multiplied by where the ray of p passes, the layer over it letting "passes" of it by
vec3 tintAt (vec2 p, float passes) {
  vec3 toward = vec3(-p, 1.0) * inversesqrt(1.0 + dot(p, p));
  float back = dot(u_earthNowNewer, toward);
  if (back <= 0.0) return vec3(1.0);
  for (int k = 0; k < u_bodyCount; k++) {
    if (((u_earthBefore >> k) & 1) == 0) continue;
    // From the camera, along its own directions
    vec3 to = u_bodyOthers[k].xyz * vec3(1.0, -1.0, -1.0) - u_earthNowNewer * u_earthDay_unit;
    float along = dot(to, toward);
    if (dot(to, to) - along * along < u_bodyOthers[k].w * u_bodyOthers[k].w * 1.02) return vec3(1.0);
  }
  float low = length(u_earthNowNewer - toward * back) - ${EARTH_KM.toFixed(1)};
  // Behind the ground the layer over it hides it whole; and a light brought to nothing would read as a dark body before the Earth, for
  // the layer tells the two by its sign
  if (low < 0.0 || low > ${AIR_KM.toFixed(1)}) return vec3(1.0);
  return clamp(edgeLeaves(low) / max(passes, 0.0001), 0.001, 1000.0);
}

// A print under "lit" of the light it was made by (developed of globe_shader.ts, its parts undone in their order): what is over half
// of white unrolled, the light parted over middle grey by the contrast's power, and rolled off again
vec3 shaded (vec3 print, vec3 lit) {
  vec3 light = mix(print, 0.5 - 0.5 * log(2.0 * max(1.0 - print, 0.002)), step(0.5, print));
  light *= pow(max(lit, 0.0001), vec3(u_earthDay_contrast));
  return mix(light, 1.0 - 0.5 * exp(1.0 - 2.0 * light), step(0.5, light));
}

// The share of the star's disc open over the place the ray of p meets, or passes nearest
float openAt (vec2 p) {
  vec3 toward = vec3(-p, 1.0) * inversesqrt(1.0 + dot(p, p));
  float back = dot(u_earthNowNewer, toward);
  vec3 lowest = u_earthNowNewer - toward * back;
  float over = ${EARTH_KM.toFixed(1)} * ${EARTH_KM.toFixed(1)} - dot(lowest, lowest);
  vec3 ground = (lowest + toward * sqrt(max(over, 0.0))) * vec3(1.0, -1.0, -1.0) * u_earthDay_unit;
  vec3 to = u_bodyOthers[u_earthStar].xyz - ground;
  float away = length(to);
  return starOpen(u_earthStar, ground, to / away, away, min(u_bodyOthers[u_earthStar].w / away, 0.999));
}
`
