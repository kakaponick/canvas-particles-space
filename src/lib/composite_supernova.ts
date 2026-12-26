// The composite's part that lays a supernova over the scene (SUPERNOVA, a variant of its own): the light of what lies
// behind the blast's middle, read through the holes' lens as the scene is, and of what lies before it, straight, each
// over what it lets through (supernova_pass.ts draws the two layers; donor_pass.ts a neighbour star's in their place).

export const SUPERNOVA_UNIFORMS = `#ifdef SUPERNOVA
  uniform highp sampler2DArray u_supernovaLayers; // the light and, in the alpha, the share let through: behind the blast's middle, before it
  uniform float u_layersBent; // 1: the far layer is read through the holes' lens, 0: its pass bent its rays (donor_pass.ts)
  // A layer at a point of the picture, its y down from the top as the page's; a ray past the picture's edge is read back off it
  vec4 supernovaLayer (vec2 layerPx, float side) {
    vec2 at = 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0));
    return texture(u_supernovaLayers, vec3(at.x, 1.0 - at.y, side));
  }
#endif`

// main: over the scene, the sky and the dust's echo, before the exposure
export const SUPERNOVA_FAR_MAIN = `#ifdef SUPERNOVA
    {
      vec4 blastFar = supernovaLayer(u_layersBent > 0.0 ? layerPx : layerPoint(frag), 0.0);
      color = color * blastFar.a + blastFar.rgb * climbed;
      emitted *= blastFar.a;
    }
#endif`

// main: over the holes, before the particles that stand in front of them
export const SUPERNOVA_NEAR_MAIN = `#ifdef SUPERNOVA
    {
      vec4 blastNear = supernovaLayer(layerPoint(frag), 1.0);
      color = color * blastNear.a + blastNear.rgb * (climbed * u_exposure);
    }
#endif`
