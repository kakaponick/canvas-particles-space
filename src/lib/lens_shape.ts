// What every lens of the composite is made of (docs/scene/lens.md, "How a lens joins"): the shapes a lens gives its bend,
// as functions of their arguments alone. They read no uniform, so any lens takes them, at any place, more than once.
//
// Lengths are in the lens's own Einstein ring, "rings", 1 on it.

export const LENS_SHAPE_GLSL = `  // A way "way" across a lens turned about the lens's middle, "turn" radians on the ring, falling as 2 / (1 + rings^2)
  vec2 lensTurned (vec2 way, float turn, float rings) {
    float angle = turn * 2.0 / (1.0 + rings * rings);
    float c = cos(angle);
    float s = sin(angle);
    return vec2(c * way.x - s * way.y, s * way.x + c * way.y);
  }

  // Where the light seen at x comes from past an unseen mass, a thin lens: x - share a(x), a the slope of the elliptical
  // potential of a softened power law (free_lens.ts). "power" is (n + 1) / 2 of a bend that falls as 1 / r^n, "core" its
  // soft middle's square, "stretch" how far the mass is drawn out along x
  vec2 thinLensSource (vec2 x, float share, float power, float core, float stretch) {
    vec2 axes = vec2(1.0 - stretch, 1.0 + stretch);
    // (the floor is precision's: the middle of a point mass, a thousandth of its ring)
    float q2 = max(core + dot(axes, x * x), 0.000001);
    return x - share * pow((1.0 + core) / q2, power) * axes * x;
  }`
