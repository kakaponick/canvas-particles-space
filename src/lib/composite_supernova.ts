// The composite's SUPERNOVA variant: lays the blast over the scene in two layers, behind its middle, read through the
// holes' lens, and before it, straight, each over what it lets through. supernova_pass.ts draws the layers;
// donor_pass.ts a neighbour star's in their place

export const SUPERNOVA_UNIFORMS = `#ifdef SUPERNOVA
  uniform highp sampler2DArray u_supernovaLayers; // the light and, in the alpha, the share let through: behind the blast's middle, before it
  // The share of the sky's bend the far layer shows, being so near behind the lens (bentShare); 0: its pass bent its rays
  // itself (donor_pass.ts)
  uniform float u_layersBent;
  // A layer at a picture point, y down from the top as the page's; past the edge, mirrored
  vec4 supernovaLayer (vec2 layerPx, float side) {
    vec2 at = 1.0 - abs(1.0 - mod(layerPx / u_resolution, 2.0));
    return texture(u_supernovaLayers, vec3(at.x, 1.0 - at.y, side));
  }
#endif`

// main: over the scene, the sky and the dust's echo, before the exposure
export const SUPERNOVA_FAR_MAIN = `#ifdef SUPERNOVA
    {
      vec4 blastFar = supernovaLayer(mix(layerPoint(frag), layerPx, u_layersBent), 0.0);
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
