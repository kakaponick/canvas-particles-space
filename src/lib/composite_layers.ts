// The composite's SUPERNOVA variant: lays the bodies drawn by passes of their own (body_layer.ts) over the scene: what lies
// beyond the centre, straight and then through a share of the holes' lens, and what lies before it, straight, each over what it
// lets through
import { SCREEN_DIMMED } from './nebula'
import { declareRows, type UniformRows } from './uniform_rows'

export const LAYERS_ROWS = {
  // Whether each part beyond the centre holds a body: the far half of a galaxy or a cluster, one whose pass bent its own rays as
  // theirs did, and one read through the lens; and the share of the sky's bend that shows, being so near behind it (bentShare).
  // "wide" is above 0 where that half is there, and 2 either way where all before the centre is dimmed by dust alone
  bodyFar: ['wide', 'straight', 'bent', 'share']
} as const satisfies UniformRows

export const LAYERS_UNIFORMS = `#ifdef SUPERNOVA
  uniform highp sampler2DArray u_bodyLayers; // light and, in the alpha, the share let through: beyond the centre read straight, the same read bent, before the centre, the far half of what reaches past it
${declareRows(LAYERS_ROWS)}
  // A layer at a picture point, y down from the top as the page's; past the edge, mirrored
  vec4 bodyLayer (vec2 layerPx, float side) {
    vec2 at = 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0));
    return texture(u_bodyLayers, vec3(at.x, 1.0 - at.y, side));
  }
  // Of the light behind dust, by the share of the green it lets through: the red more, the blue less (skyThrough)
  vec3 pastDust (float green) {
    return pow(vec3(clamp(green, 0.0, 1.0)), vec3(${SCREEN_DIMMED.map(times => (times / SCREEN_DIMMED[1]).toFixed(4)).join(', ')}));
  }
#endif`

// main: over the scene, the sky and the dust's echo, before the exposure
export const LAYERS_FAR_MAIN = `#ifdef SUPERNOVA
    // What reaches past the centre and a neighbour's gas there: laid once the lens has taken what Light Absorption takes of the light it
    // bends (LAYERS_WIDE_MAIN), since their passes bent their own; dimmed by what lies before it. The sky alone is dimmed by it, the field's trails
    // are not, as where it is not parted
    vec3 wideLight = vec3(0.0);
    if (u_bodyFar_wide > 0.0) {
      vec4 beyond = bodyLayer(layerPoint(frag), 3.0);
      wideLight = beyond.rgb * climbed;
      emitted *= pastDust(beyond.a);
    }
    if (u_bodyFar_straight > 0.0) {
      vec4 beyond = bodyLayer(layerPoint(frag), 0.0);
      color *= beyond.a;
      emitted *= beyond.a;
      wideLight = wideLight * beyond.a + beyond.rgb * climbed;
    }
    if (u_bodyFar_bent > 0.0) {
      vec4 beyond = bodyLayer(mix(layerPoint(frag), layerPx, u_bodyFar_share), 1.0);
      color = color * beyond.a + beyond.rgb * climbed;
      emitted *= beyond.a;
      wideLight *= beyond.a;
    }
#endif`

// main: past the lens's own look, under the holes
export const LAYERS_WIDE_MAIN = `#ifdef SUPERNOVA
    color += wideLight * u_exposure;
#endif`

// main: over the holes, before the particles that stand in front of them
export const LAYERS_NEAR_MAIN = `#ifdef SUPERNOVA
    {
      vec4 before = bodyLayer(layerPoint(frag), 2.0);
      color = color * (abs(u_bodyFar_wide) > 1.5 ? pastDust(before.a) : vec3(before.a)) + before.rgb * (climbed * u_exposure);
    }
#endif`
