// How a planet's face is drawn (system_pass.ts runs it, planet_turn.ts lays its numbers): the list's lattice and edge
// (system_shaders.ts), and in it each pixel the place of the world its ray left, read from the planet's map and lit by the
// list's stars as any world is. Laws: scripts/laws/system.mjs and light.mjs; docs/scene/planet.md.
import { BODY_CUT_MAIN, BODY_FACE_GLSL, BODY_PLACE_MAIN, BODY_RIM_MAIN, BODY_SENT_MAIN, BODY_TURN_GLSL } from './system_shaders'
import { WORLD_LIGHT_GLSL } from './world_light'
import { PER_WHITE } from './black_body'
import { declareRows, type UniformRows } from './uniform_rows'

export const PLANET_ROWS = {
  // The light its night keeps, how much of its air shows at the rim, and the sines of a star's height the air glows from and
  // glows fully at
  planetSky: ['night', 'air', 'from', 'full']
} as const satisfies UniformRows

export const PLANET_GLSL = `  // The map's colour at "at" on its world (x at 0 degrees east on the equator, z north), as light, over the piece of it a pixel
  // covers: "across" and "down" how "at" changes to the next pixel each way, so the seam where the longitude jumps a whole turn
  // is read as finely as the rest
  vec3 mapAt (vec3 at, vec3 across, vec3 down) {
    // A hair off the pole's own point, where atan has no answer
    float flat2 = max(dot(at.xy, at.xy), 0.0000001);
    vec2 to = vec2(atan(at.y, at.x + 0.0000001) / 6.2831853 + 0.5, 0.5 - asin(clamp(at.z, -1.0, 1.0)) / 3.14159265);
    vec2 per = vec2(1.0 / (6.2831853 * flat2), -inversesqrt(flat2) / 3.14159265);
    vec2 x = clamp(vec2(at.x * across.y - at.y * across.x, across.z) * per, -0.5, 0.5);
    vec2 y = clamp(vec2(at.x * down.y - at.y * down.x, down.z) * per, -0.5, 0.5);
    return pow(textureGrad(u_planetMap, to, x, y).rgb, vec3(SCREEN_GAMMA));
  }

  // The light the list's stars lay on a place of the planet whose zenith is "normal", as the camera sees it given back "doublings"
  // bluer, its night's share under it (litBy of system_shaders.ts), and in "glow" what its air there shines by: each star's light
  // while the star stands higher than Twilight From, whole from Twilight Full up
  vec3 planetLit (vec3 normal, float doublings, out vec3 glow) {
    vec3 sum = vec3(u_planetSky_night * shiftLight(doublings, u_bodyLook_beam));
    glow = vec3(0.0);
    vec3 ground = normal * u_bodyWell_surface;
    for (int j = 0; j < u_bodyCount; j++) {
      if (u_bodyShine[j].x <= 0.0) continue;
      vec3 to = u_bodyOthers[j].xyz - ground;
      float away = length(to);
      to /= away;
      float sine = min(u_bodyOthers[j].w / away, 0.999);
      float high = mix(dot(normal, to), 1.0, u_bodyWell_deep);
      float over = starOver(high, sine);
      float air = u_planetSky_air > 0.0 ? smoothstep(u_planetSky_from, u_planetSky_full, high) : 0.0;
      if (over <= 0.0 && air <= 0.0) continue;
      vec3 star = shiftedHeat(u_bodyShine[j].y, doublings, u_bodyLook_beam) * (u_bodyShine[j].x * starOpen(j, ground, to, away, sine) / (away * away) * ${PER_WHITE});
      sum += star * over;
      glow += star * air;
    }
    return sum;
  }
`

export const planetFragmentShaderSource = BODY_FACE_GLSL + BODY_TURN_GLSL + WORLD_LIGHT_GLSL + `
${declareRows(PLANET_ROWS)}
  uniform vec3 u_planetAir;        // the colour of its air, as light
  uniform sampler2D u_planetMap;   // longitude -180..180 from left to right, latitude 90..-90 from top to bottom

${PLANET_GLSL}
  void main () {
${BODY_RIM_MAIN}${BODY_PLACE_MAIN}
    vec3 across = dFdx(at);
    vec3 down = dFdy(at);
${BODY_CUT_MAIN}
    vec3 glow;
    vec3 sent = mapAt(at, across, down) * planetLit(normal, v_seen.x, glow);
    // Its air tints the rim, where the way out crosses most of it
    sent = mix(sent, u_planetAir * glow, clamp(u_planetSky_air * pow(1.0 - up, 2.5), 0.0, 1.0));
${BODY_SENT_MAIN}  }
`
